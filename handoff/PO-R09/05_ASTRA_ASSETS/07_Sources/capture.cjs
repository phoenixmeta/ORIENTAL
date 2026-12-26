// Run from this directory. Use "node capture.cjs 0 25 98" for selected frames.
const fs=require('node:fs'),{chromium}=require('playwright'),path=require('node:path'),http=require('node:http');
const frames=process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:173},(_,n)=>n);
const dir=process.env.OUTPUT||'frames';
const server=http.createServer((req,res)=>{
 const key=new URL(req.url,'http://127.0.0.1').pathname.slice(1);
 if(!/^(scene\.html|stage\.js|art\/(gate|forest|foyer)\.png|rgba\/\d{4}\.png)$/.test(key)){
  res.writeHead(key==='favicon.ico'?204:404);return res.end();
 }
 res.writeHead(200,{'Content-Type':{'.png':'image/png','.js':'text/javascript','.html':'text/html'}[path.extname(key)]});
 fs.createReadStream(path.join(__dirname,key)).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,args:['--disable-gpu','--disable-background-timer-throttling']});
 try{
  fs.mkdirSync(dir,{recursive:true});let index=0;
  async function run(){
   let p=await b.newPage({viewport:{width:1280,height:720}});
   await p.goto('http://127.0.0.1:'+server.address().port+'/scene.html?w=1280');
   await p.evaluate(()=>window.ready);
   await p.evaluate(m=>window.motion=m,JSON.parse(fs.readFileSync(path.join(__dirname,'track.json'))));
   while(index<frames.length){
    let n=frames[index++];
    if(!Number.isInteger(n)||n<0||n>172)throw Error('Invalid frame');
    const data=await p.evaluate(async frame=>{await window.frame(frame,false);return document.getElementById('view').toDataURL('image/png').split(',')[1]},n);
    fs.writeFileSync(path.join(dir,String(n).padStart(3,'0')+'.png'),Buffer.from(data,'base64'));
   }
  }
  await Promise.all(Array.from({length:Math.min(frames.length,2)},run));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
