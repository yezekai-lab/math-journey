'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const {execFile}=require('node:child_process');

const root=path.resolve(__dirname,'..');
// The published desktop launcher is inside the public checkout. Never write
// private Git objects into that checkout, even for users without a .gitignore.
const base=path.basename(root)==='desktop'
  ? path.join(require('node:os').homedir(),'.math-journey-sync')
  : path.join(root,'.sync-state');
const cache=path.join(base,'desktop.git');
const destination='https://github.com/yezekai-lab/math-journey-data.git';
const files=['questions.json','progress.json','history.json'];
const branch='refs/heads/main',progress='progress.json';
const sha=/^[0-9a-f]{40}$/;
const limit=64*1024*1024;
const failure=(code,message)=>Object.assign(new Error(message),{code});
const conflict=()=>failure(409,'云端进度已更新，请重新读取后合并。');

async function directory(dir){
  try{await fs.mkdir(dir,{mode:0o700});}
  catch(e){if(e.code!=='EEXIST')throw e;}
  const stat=await fs.lstat(dir);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw failure(500,'Git 缓存目录无效。');
}
async function ensureCache(){
  for(const dir of [base,cache,...['objects','objects/pack','objects/info','refs','refs/heads'].map(p=>path.join(cache,p))])
    await directory(dir);
  for(const name of ['alternates','http-alternates']){
    try{await fs.lstat(path.join(cache,'objects/info',name));throw failure(500,'禁止引用其他 Git 缓存。');}
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  for(const [name,data] of [['HEAD','ref: '+branch+'\n'],['config','[core]\n\tbare = true\n']]){
    try{await fs.writeFile(path.join(cache,name),data,{flag:'wx',mode:0o600});}
    catch(e){if(e.code!=='EEXIST')throw e;}
  }
}

// Only the object database is reused. Never launch Git with the existing
// repository's config, hooks, index, refs, or includes. No working tree.
function client(dir){
  const env={};
  for(const [k,v] of Object.entries(process.env))if(!/^(?:GIT|GH_|GCM_|.*PROXY$)/i.test(k))env[k]=v;
  Object.assign(env,{
    GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:path.join(dir,'no-global-config'),
    GIT_DIR:dir,GIT_OBJECT_DIRECTORY:path.join(cache,'objects'),
    GIT_ALLOW_PROTOCOL:'https',GIT_NO_REPLACE_OBJECTS:'1',GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never',
    GIT_AUTHOR_NAME:'Math Journey',GIT_AUTHOR_EMAIL:'math-journey@users.noreply.github.com',
    GIT_COMMITTER_NAME:'Math Journey',GIT_COMMITTER_EMAIL:'math-journey@users.noreply.github.com'
  });
  const options=['-c','credential.helper=manager','-c','credential.interactive=false',
    '-c','http.followRedirects=false','-c','http.proxy=','-c','http.version=HTTP/1.1',
    '-c','http.lowSpeedLimit=100','-c','http.lowSpeedTime=12','-c','gc.auto=0',
    '-c','core.hooksPath='+path.join(dir,'no-hooks')];
  function git(args,input,attempt=0){
    return new Promise((resolve,reject)=>{
      const child=execFile('git',options.concat(args),{
        env,cwd:dir,timeout:45000,maxBuffer:limit,windowsHide:true,encoding:'buffer'
      },(error,stdout,stderr)=>{
        if(!error)resolve(stdout);
        else if(attempt<2&&['fetch','ls-remote','push'].includes(args[0])&&/timed? out|timeout|failed to connect|could not connect|connection.*reset|SSL|TLS|EOF|could not resolve host/i.test(String(stderr))){
          setTimeout(()=>resolve(git(args,input,attempt+1)),600*(attempt+1));
        }
        else if(args[0]==='push')resolve(null);
        else {
          const msg=String(stderr);
          const why=/timed? out|timeout|failed to connect/i.test(msg)?'连接超时':
            /reset|SSL|TLS|EOF/i.test(msg)?'连接中断':/authentication failed|read Username|403|401/i.test(msg)?'凭据不可用':
            /not a git repository|bad object|not a valid object|could not fetch/i.test(msg)?'缓存读取失败':'请求失败';
          reject(failure(502,'Git '+args[0]+' '+why));
        }
      });
      child.stdin.on('error',()=>reject(failure(502,'无法将进度交给 Git。')));
      child.stdin.end(input);
    });
  }
  async function oid(args,input){
    const value=(await git(args,input)).toString().trim();
    if(!sha.test(value))throw failure(502,'无法验证 Git 对象。');
    return value;
  }
  async function remember(head){
    const temp=path.join(dir,'observed-head');
    await fs.writeFile(temp,head+'\n',{flag:'wx'});
    await fs.rename(temp,path.join(cache,branch));
  }
  async function markComplete(head){
    const next=path.join(dir,'new-complete');
    await fs.writeFile(next,head,{flag:'wx'});
    await fs.rename(next,path.join(cache,'complete'));
  }
  async function inspect(head){
    // A marker alone cannot guarantee that the commit, tree and blobs still
    // exist. -l checks object sizes in the same process and reports missing
    // blobs as BAD even if ls-tree itself exits successfully.
    const entries=(await git(['ls-tree','-l',head,'--',...files])).toString().trim().split('\n');
    const revs=new Map();
    for(const line of entries){
      const match=/^100644 blob ([a-f0-9]{40}) +(\S+)\t([^\t]+)$/.exec(line);
      if(!match||!files.includes(match[3]))continue;
      if(!/^\d+$/.test(match[2]))throw failure(502,'本机缺少 Git 缓存对象。');
      revs.set(match[3],match[1]);
    }
    return {head,revs};
  }
  async function fetchHead(){
    const marker=path.join(cache,'complete');
    const previous=await fs.readFile(marker,'utf8').catch(()=>'');
    let cached=null;
    if(sha.test(previous)){
      try{cached=await inspect(previous);}
      catch(e){if(e.code!==502)throw e;}
    }
    if(cached){
      const latest=(await git(['ls-remote','--heads','origin',branch])).toString().split(/\s/)[0];
      await fs.writeFile(path.join(dir,'shallow'),previous+'\n');
      if(latest===previous){
        await remember(previous);
        return cached;
      }
      // Advertise the old snapshot only if all of its data is still present.
      await fs.writeFile(path.join(dir,branch),previous+'\n');
    }
    // Cold or incomplete cache: request one full snapshot. Never loop on a
    // failed repair or mistake a bad remote JSON document for a lost object.
    await git(['fetch','--depth=1',...(cached?[]:['--refetch']),'--no-tags','--no-recurse-submodules','origin',branch]);
    const head=await oid(['rev-parse','--verify','FETCH_HEAD^{commit}']);
    const snapshot=await inspect(head);
    await remember(head);
    await markComplete(head);
    return snapshot;
  }
  function revOf(snapshot,name){
    const rev=snapshot.revs.get(name);
    if(!rev)throw failure(502,'私有仓库缺少所需的常规文件。');
    return rev;
  }
  async function readBlob(snapshot,name){
    const rev=revOf(snapshot,name);
    const bytes=await git(['cat-file','blob',rev]);
    try{return {rev,value:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};}
    catch{throw failure(502,'私有仓库中的数据格式无效。');}
  }
  async function save(expected,bytes){
    let snapshot=await fetchHead();
    if(revOf(snapshot,progress)!==expected)throw conflict();
    const rev=await oid(['hash-object','-w','--stdin'],bytes);
    const ok={rev,value:{ok:true}};
    if(rev===expected)return ok;
    for(let i=0;i<3;i++){
      const {head}=snapshot;
      await git(['read-tree',head]);
      await git(['update-index','--cacheinfo','100644,'+rev+','+progress]);
      const tree=await oid(['write-tree','--missing-ok']);
      const commit=await oid(['commit-tree',tree,'-p',head,'-m','Save math practice progress']);
      const pushed=await git(['push','--porcelain','--no-verify','origin',commit+':'+branch]);
      if(pushed!==null){
        await remember(commit);
        await markComplete(commit);
        return ok;
      }
      snapshot=await fetchHead();
      if(snapshot.head===commit)return ok; // successful push with a lost reply
      if(revOf(snapshot,progress)!==expected)throw conflict();
      if(head===snapshot.head)break;
      // The branch advanced only in unrelated files. Rebuild on its new tree.
    }
    throw failure(502,'未能推送进度，请稍后重试。');
  }
  async function init(){
    await git(['init','--bare','--quiet','--template=','--initial-branch=main']);
    await git(['remote','add','origin',destination]);
  }
  return {init,fetchHead,readBlob,save};
}

let tail=Promise.resolve(),batch=null;
function enqueue(work){
  async function run(){
    let dir;
    try{
      await ensureCache();
      dir=await fs.mkdtemp(path.join(base,'desktop-session-'));
      const git=client(dir);
      await git.init();
      return await work(git);
    }catch(e){
      if(typeof e.code==='number'&&[409,500,502].includes(e.code))throw e;
      throw failure(500,'无法使用本机 Git 缓存。');
    }finally{if(dir)await fs.rm(dir,{recursive:true,force:true,maxRetries:3}).catch(()=>{});}
  }
  const job=tail.then(run);
  tail=job.catch(()=>{});
  return job;
}
async function read(name){
  if(arguments.length!==1||!files.includes(name))throw failure(400,'不支持的读取请求。');
  // A burst of startup requests sees one coherent snapshot and one fetch.
  if(!batch){
    const group={names:new Set()};
    batch=group;
    group.job=enqueue(async git=>{
      const snapshot=await git.fetchHead();
      if(batch===group)batch=null;
      const rows=new Map();
      for(const key of group.names)rows.set(key,await git.readBlob(snapshot,key));
      return rows;
    });
    group.job.catch(()=>{if(batch===group)batch=null;});
  }
  batch.names.add(name);
  return (await batch.job).get(name);
}
async function write(expectedSha,state){
  if(arguments.length!==2||typeof expectedSha!=='string'||!sha.test(expectedSha)||
    !state||typeof state!=='object'||Array.isArray(state))throw failure(400,'不支持的进度写入请求。');
  let bytes;
  try{bytes=Buffer.from(JSON.stringify(state));}catch{throw failure(400,'进度不是有效 JSON。');}
  if(bytes.length>limit)throw failure(413,'单份进度不能超过 64 MiB。');
  batch=null;
  return enqueue(git=>git.save(expectedSha,bytes));
}
module.exports={read,write};
