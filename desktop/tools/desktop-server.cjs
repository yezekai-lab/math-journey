'use strict';
// This is the desktop game itself, with three fixed local data operations.
// No client-supplied paths or Git arguments. Static assets must occur in the public page.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {randomBytes,createHash}=require('node:crypto');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const packaged=path.basename(root)==='desktop';
const webRoot=packaged?path.dirname(root):path.join(root,'github-public');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n?/g,'\n');
const token=randomBytes(32).toString('hex');
function publicMedia(page){
  const assets=new Map(),dir=path.join(webRoot,'media');
  if(!fs.existsSync(dir))return assets;
  for(const folder of [webRoot,dir]){
    const stat=fs.lstatSync(folder);
    if(!stat.isDirectory()||stat.isSymbolicLink())return assets;
  }
  // Keep verified bytes in memory: a request never opens a file on disk.
  const pattern=/\/media\/(hero|land[1-8]|avatar[0-8]|KaTeX_[A-Za-z0-9_-]{1,48})-([a-f0-9]{12})\.(webp|woff2)\b/g;
  for(const [url,base,hash,ext] of page.matchAll(pattern)){
    const font=ext==='woff2';
    if(assets.has(url)||font!==base.startsWith('KaTeX_'))continue;
    const file=path.join(dir,base+'-'+hash+'.'+ext);
    let fd;
    try{
      const before=fs.lstatSync(file);
      if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size>1024*1024)continue;
      fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
      const stat=fs.fstatSync(fd);
      if(!stat.isFile()||stat.nlink!==1||stat.ino!==before.ino||stat.dev!==before.dev||stat.size!==before.size)continue;
      const bytes=fs.readFileSync(fd);
      if(createHash('sha256').update(bytes).digest('hex').slice(0,12)!==hash)continue;
      if(font){
        if(bytes.length<48||bytes.toString('latin1',0,4)!=='wOF2'||bytes.readUInt32BE(8)!==bytes.length)continue;
      }else if(bytes.length<20||bytes.toString('latin1',0,4)!=='RIFF'||bytes.toString('latin1',8,12)!=='WEBP'||
        bytes.readUInt32LE(4)+8!==bytes.length||!['VP8 ','VP8L','VP8X'].includes(bytes.toString('latin1',12,16)))continue;
      assets.set(url,{bytes,type:font?'font/woff2':'image/webp'});
    }catch{ /* Missing optional assets must not block local practice. */ }
    finally{if(fd!==undefined)fs.closeSync(fd);}
  }
  return assets;
}
function view(){
  let shell=fs.readFileSync(path.join(webRoot,'index.html'),'utf8').replace(/\r\n?/g,'\n');
  const original=read('pages/connect.js');
  if(!shell.includes(original))throw Error('请先重新生成 GitHub Pages 离线包。');
  shell=shell.replace(original,()=>read('pages/desktop-connect.js'))
    .replace("if('serviceWorker' in navigator)navigator.serviceWorker.register", "if(false)navigator.serviceWorker.register")
    .replace('<link rel="manifest" href="./manifest.webmanifest">','')
    .replace('<title>数境奇旅','<title>数境奇旅 · 电脑同步版');
  const hashes=[...shell.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>"'sha256-"+createHash('sha256').update(m[1]).digest('base64')+"'");
  return shell.replace(/script-src [^;]+;/,'script-src '+hashes.join(' ')+';').replace("connect-src 'self' https://api.github.com","connect-src 'self'");
}
function openDesktop(serverPort){
  const target='http://127.0.0.1:'+serverPort+'/#'+token;
  spawn('rundll32.exe',['url.dll,FileProtocolHandler',target],{windowsHide:true,stdio:'ignore',detached:true}).unref();
}
function build(store,port=38671){
  const page=view(),media=publicMedia(page);
  const server=http.createServer(async(req,res)=>{
    const addr='127.0.0.1:'+server.address().port;
    const send=(status,value,type='application/json; charset=utf-8')=>{
      res.writeHead(status,{'Cache-Control':'no-store','Content-Type':type,'X-Content-Type-Options':'nosniff',
        'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'"});
      res.end(type.startsWith('application/json')?JSON.stringify(value):value);
    };
    if(req.headers.host!==addr||req.headers.origin&&req.headers.origin!=='http://'+addr)return send(403,null);
    if(req.url==='/'&&req.method==='GET')return send(200,page,'text/html; charset=utf-8');
    if(req.url.startsWith('/media/')){
      const asset=media.get(req.url);
      if(!asset||req.method!=='GET')return send(404,null);
      return send(200,asset.bytes,asset.type);
    }
    if(['/icon-192.png','/apple-touch-icon.png'].includes(req.url)&&req.method==='GET')
      return send(200,fs.readFileSync(path.join(webRoot,req.url.slice(1))),'image/png');
    if(req.headers['x-local-journey']!==token||req.headers['sec-fetch-site']==='cross-site')return send(403,null);
    try{
      if(req.method==='GET'){
        if(req.url==='/api/history'){
          const history=packaged?(await store.read('history.json')).value:JSON.parse(read('github-private/history.json'));
          return send(200,history);
        }
        if(req.url==='/api/questions')return send(200,await store.read('questions.json'));
        if(req.url==='/api/progress')return send(200,await store.read('progress.json'));
      }
      if(req.method==='PUT'&&req.url==='/api/progress'){
        if(req.headers.origin!=='http://'+addr)return send(403,null);
        let size=0,parts=[];
        for await(const chunk of req){
          if((size+=chunk.length)>64*1024*1024)return send(413,null);
          parts.push(chunk);
        }
        const data=JSON.parse(Buffer.concat(parts).toString('utf8'));
        if(!data||data.version!==1||!Array.isArray(data.owned)||!Number.isSafeInteger(data.xp)||!data.daily||!data.best||!data.wrong)return send(422,null);
        return send(200,await store.write(req.headers['x-journey-revision'],data));
      }
      return send(404,null);
    }catch(e){return send([409,422,413].includes(e.code)?e.code:503,null);}
  });
  return {server,token,listen:cb=>server.listen(port,'127.0.0.1',cb)};
}
if(require.main===module){
  const instance=build(require('./desktop-git.cjs'));
  instance.server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'电脑同步版已启动，请回到原窗口。':'无法启动，请检查电脑环境。');process.exitCode=1;});
  instance.listen(()=>{
    console.log('数境奇旅 · 电脑同步版已启动。请保留此窗口，关闭窗口即退出同步服务。');
    openDesktop(instance.server.address().port);
  });
}
module.exports={build};
