const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const runtime=require('@sparticuz/chromium');
(async()=>{
 const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:[...runtime.args,'--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const server=spawn('python3',['serve.py','--no-browser'],{stdio:['ignore','pipe','ignore']});
 const [address]=await once(server.stdout,'data');
 const page=await browser.newPage({viewport:{width:800,height:500}});
 const faults=[],movies=[];
 page.on('pageerror',e=>faults.push(e.message));
 page.on('request',r=>{if(/\.mp4(?:\?|$)/i.test(r.url()))movies.push(r.url())});
 try{
  await page.goto(String(address).trim());
  await page.locator('#gate-call').click();
  const canvas=page.locator('#walk-canvas');
  await page.locator('#walk-canvas[data-astra=ready]').waitFor({timeout:60000});
  assert.equal(await page.evaluate(()=>museumWalk.metrics.joints),1203);
  await page.waitForFunction(()=>+document.querySelector('#walk-canvas').dataset.animationTime>=5.3);
  console.log('gate and flight',await canvas.getAttribute('data-z'));
  await page.waitForFunction(()=>+document.querySelector('#walk-canvas').dataset.animationTime===15.4,{},{timeout:35000});
  assert.equal(await canvas.getAttribute('data-z'),'15.350');
  await page.locator('#walk-tea-art').click();
  assert(await page.locator('#tea-preview').isVisible());
  await page.locator('#tea-preview img').evaluate(img=>img.decode());
  await page.keyboard.press('Escape');
  await page.screenshot({path:'qa/r11-tea-court.jpg',type:'jpeg'});
  await page.locator('#walk-follow-forest').click();
  await page.waitForFunction(()=>+document.querySelector('#walk-canvas').dataset.z<6.45,{},{timeout:35000});
  assert.equal(await page.evaluate(()=>museumWalk.metrics.glError),0);
  await page.locator('[data-room="2"]').click();
  assert.equal(await page.locator('[data-room="2"]').getAttribute('aria-pressed'),'true');
  assert.deepEqual(faults,[]);assert.deepEqual(movies,[]);
  console.log('PASS: R10 phoenix → tea courtyard → foyer route → classic gallery navigation; WebGL error=0; MP4 requests=0');
 }finally{server.kill();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
