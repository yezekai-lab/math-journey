// This adapter is bundled into the public static edition only. Keep private
// records in this device's IndexedDB; no credentials in URLs or SW responses.
(() => {
  'use strict';
  let api=null,db,historyRows=[],pending=false;
  const domain='yezekai-lab.github.io';
  const openDB=()=>db??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('math-journey-private-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('vault');
    req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
  });
  async function box(...args){
    const store=await openDB();
    return new Promise((resolve,reject)=>{
      const tx=store.transaction('vault',args.length?'readwrite':'readonly');
      const vault=tx.objectStore('vault');
      const req=!args.length?vault.get('connection'):args[0]?vault.put(args[0],'connection'):vault.delete('connection');
      tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
    });
  }
  async function keep(token,history){
    const alg={name:'AES-GCM',iv:crypto.getRandomValues(new Uint8Array(12))};
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const sealed=await crypto.subtle.encrypt(alg,key,new TextEncoder().encode(token));
    await box({key,alg,sealed,history});
  }
  async function init(){
    try{
      const saved=await box();
      if(!saved)return;
      if(!Study.addHistory(saved.history))return;
      historyRows=saved.history;
      if(saved.key){
        const token=new TextDecoder().decode(await crypto.subtle.decrypt(saved.alg,saved.key,saved.sealed));
        api=GitStore.create(token);
      }
    }catch{}
  }
  const shortError=code=>({401:'凭据已失效',403:'请检查权限',404:'仓库不可用',408:'连接超时',503:'网络待重试',429:'稍后同步'})[code];
  function explain(e){
    if(e.code===401)return '凭据无效或已过期。请重新生成专用凭据。';
    if([403,404].includes(e.code))return '请检查仓库选择和 Contents 读写权限，确认数据仓库仍为私有。';
    if(e.code===422)return '题库或存档格式不正确，未替换本机数据。';
    if(e.code===413)return '文件过大，请先导出进度备份。';
    if(e.code===408||e.code===503)return '无法连接 api.github.com。请尝试可访问 GitHub API 的网络。已保留本机进度。';
    return '无法保存在本机，请检查浏览器的站点存储权限。';
  }
  const importTip=()=>historyRows.length?'':'旧存档含历史题的草稿或进度时，请先连接私有题库，再导入文件。';
  function needsHistory(study){
    if(historyRows.length||!study)return false;
    return [study.latest,...Object.keys(study.notes||{})].some(id=>
      typeof id==='string'&&/^(dialog|core|ce|mid|la)-[a-z0-9-]{1,53}$/i.test(id));
  }
  function open(popup,btn,status=''){
    const extra=api?'<section class="cloud-summary"><b id="cloud-live">'+status+'</b><p>已载入 '+historyRows.length+' 道个人历史题。联网时自动同步，离线练习会在下次联网后补传。</p></section><div class="actions">'+
      btn('cloud:now','立即同步','primary')+btn('export','备份进度','secondary')+'</div>':'<p>可直接练习全部公开题。连接后，个人题库、进度和草稿会在已配对的设备间同步。</p>';
    popup(api?'个人同步':'连接私有题库',extra+
      '<details class="gh-setup" '+(api?'':'open')+'><summary>'+(api?'更换专用凭据':'首次在这台设备连接')+'</summary>'+
      '<ol><li><a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new?name=Math+Journey&target_name=yezekai-lab&contents=write">打开 GitHub 生成细粒度令牌</a>。每台设备使用不同的名称。</li>'+
      '<li>选择 <b>Only select repositories</b>，只勾选 <b>math-journey-data</b>。确认 <b>Contents</b> 为 <b>Read and write</b>，保留默认只读 Metadata。</li>'+
      '<li>生成后只在本机填写。不要把令牌发到聊天或放入网址。</li></ol>'+
      '<label>仓库专用令牌<input id="gh-key" type="password" autocapitalize="none" maxlength="255" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></label>'+
      '<p class="caption">限个人设备使用。凭据保存在当前浏览器，仅用于访问 GitHub API。私有仓库的提交历史会保留历次存档。</p>'+
      '<p role="status" id="gh-result"></p>'+btn('cloud:connect',api?'验证并替换':'连接并加载题库','primary wide')+'</details>'+
      '<h3>iPhone 安装</h3><p>在 Safari 中点「分享 → 添加到主屏幕」，从主屏幕打开后再连接一次。请在换设备前确认显示「已同步」。</p>'+
      (importTip()?'<p class="caption">'+importTip()+'</p>':'')+
      '<div class="actions">'+btn('import','导入旧存档','textbtn')+(api?btn('cloud:detach','断开此设备','textbtn'):'')+'</div>');
  }
  async function connect(){
    const input=document.getElementById('gh-key'),result=document.getElementById('gh-result');
    if(!input||pending)return;
    if(![domain,'127.0.0.1','localhost'].includes(location.hostname)||!isSecureContext){result.textContent='请从正式站点打开。';return;}
    const token=input.value.trim();
    input.value='';
    if(!/^github_pat_[A-Za-z0-9_]{20,240}$/.test(token)){result.textContent='请使用 github_pat_ 开头的细粒度令牌。';return;}
    pending=true;
    const button=document.querySelector('[data-act="cloud:connect"]');
    button.disabled=true;
    try{
      result.textContent='正在验证私有仓库…';
      const client=GitStore.create(token);
      await client.verify();
      result.textContent='正在读取个人历史题…';
      const history=await client.file('history.json');
      if(!input.isConnected)return;
      // Only mount history at startup, after the vault transaction succeeds.
      if(!Array.isArray(history)||!history.length||!Study.addHistory(history,{validateOnly:true}))throw {code:422};
      await keep(token,history);
      location.reload();
    }catch(e){result.textContent=explain(e);}
    finally{pending=false;button.disabled=false;}
  }
  function act(key,popup,btn,note){
    if(key==='connect'){connect();return true;}
    if(key==='detach'){
      popup('断开此设备','<p>移除此浏览器中的令牌，已缓存的练习和本地存档将保留。若要彻底清除离线数据，请清理该站点的浏览器存储。可在 GitHub 中撤销令牌。</p>'+btn('cloud:forget','断开同步','primary wide'));
      return true;
    }
    if(key==='forget'){
      box({history:historyRows}).then(()=>location.reload()).catch(()=>note('请手动清理站点数据'));
      return true;
    }
    return false;
  }
  window.PageSync={init,open,act,shortError,importTip,needsHistory,connected:()=>!!api,questions:()=>api?.file('questions.json'),
    progress:(...args)=>api.progress(...args)};
})();
