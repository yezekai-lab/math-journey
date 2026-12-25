(() => {
  'use strict';
  const fragment=location.hash.slice(1);
  if(fragment){
    history.replaceState(null,'','/');
    sessionStorage.setItem('journey-session',fragment);
  }
  const key=sessionStorage.getItem('journey-session');
  const shortError=code=>({403:'请重新启动',413:'存档过大',422:'检查存档',503:'等待 Git 连接'})[code];
  async function call(route,rev,state){
    const response=await fetch('/api/'+route,{method:state?'PUT':'GET',
      headers:{'X-Local-Journey':key||'','Content-Type':'application/json','X-Journey-Revision':rev||''},
      redirect:'error',cache:'no-store',body:state?JSON.stringify(state):undefined});
    if(!response.ok)throw Object.assign(new Error('Git sync'),{code:response.status});
    return response.json();
  }
  function open(popup,btn,status){
    popup('电脑同步','<div class="cloud-summary"><b id="cloud-live">'+status+'</b><p>使用本机 Git 同步到个人私有仓库。</p></div>'+
      '<p>在 iPhone 上连接相同的私有题库后，两端可以继续作答。离开电脑前保存退出，确认显示「已同步」。</p>'+
      '<div class="actions">'+btn('cloud:now','立即同步','primary')+btn('export','导出进度','secondary')+'</div>'+
      '<p>旧版的本地进度需要首次导入。进入旧版头像菜单导出 JSON，再用下面的按钮合并。关闭启动窗口会结束同步服务。</p>'+btn('import','导入旧存档','textbtn'));
  }
  window.PageSync={
    async init(){
      try{const rows=await call('history');if(!Study.addHistory(rows))throw Error();}
      catch{document.body.innerHTML='<main class="wrap"><h2>请重新打开「启动电脑同步版」</h2><p>本机连接已过期，原存档已保留。</p></main>';await new Promise(()=>{});}
    },
    open,act:()=>false,shortError,connected:()=>true,
    questions:async()=> (await call('questions')).value,
    progress:(method,rev,state)=>call('progress',rev,method==='PUT'?state:undefined)
  };
})();
