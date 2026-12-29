// Capture the HTML's built-in gesture demonstrations; never request a camera.
const {chromium}=require('playwright-core')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const {spawnSync}=require('node:child_process')
const url=pathToFileURL(path.resolve('docs/index.html')).href
const spin=async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 const dest=path.resolve('showcase')
 fs.mkdirSync(dest,{recursive:true})
 let frames=[]
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,offline:true})
  page.on('pageerror',e=>{throw e})
  await page.addInitScript(()=>{
   let q=[],t=0
   window.requestAnimationFrame=fn=>{q.push(fn);return q.length}
   window.advance=n=>{
     if(!t)t=performance.now()
     for(let i=0;i<n;i++){
       const pending=q;q=[];t+=1000/48
       pending.forEach(fn=>fn(t))
     }
   }
   window.choose=(tab,name)=>{
     document.querySelectorAll('.sections button')[tab].click()
     document.querySelector('[data-key="'+name+'"]').click()
     document.querySelector('#bookClose').click()
   }
  })
  async function open(width=1440,height=900){
   await page.setViewportSize({width,height})
   await page.goto(url)
   await page.waitForFunction(()=>document.body.dataset.ready==='true',null,{polling:60})
   await page.addStyleTag({content:'#announcement,#restore{display:none!important} *{transition:none!important}'})
   await page.evaluate(()=>{advance(24)})
  }
  async function shot(name){
   await page.screenshot({path:path.join(dest,name+'.jpg'),type:'jpeg',quality:94})
  }
  const tick=n=>page.evaluate(n=>advance(n),n)
  const effect=(tab,k)=>page.evaluate(([tab,k])=>choose(tab,k),[tab,k])
  const hide=()=>page.evaluate(()=>document.querySelector('#hide').click())
  await open();await tick(14);await shot('cover')
  await hide()
  await effect(0,'horns');await tick(42);await effect(1,'garland');await tick(41);await shot('lights')
  await effect(1,'globe');await tick(41);await shot('globe')
  await open();await hide()
  await effect(0,'three');await tick(98);await shot('toys')
  await effect(0,'thumb');await tick(82);await effect(2,'lantern');await tick(112);await shot('lanterns')
  await open(390,844);await tick(40);await shot('mobile')
  await open(960,600);await hide();await effect(1,'parade')
  for(let i=0;i<110;i++){
    await tick(4)
    frames.push(await page.screenshot({type:'jpeg',quality:88}))
  }
 }finally{await browser.close()}
 const proc=spawnSync('ffmpeg',['-v','error','-f','image2pipe','-framerate','12','-vcodec','mjpeg','-i','pipe:0','-vf','scale=800:500:flags=lanczos','-pix_fmt','yuv420p','-c:v','libwebp_anim','-quality','68','-compression_level','4','-loop','0','-y',path.join(dest,'parade.webp')],{input:Buffer.concat(frames)})
 if(proc.status!==0)throw Error(String(proc.stderr||proc.error))
}
spin().catch(e=>{console.error(e);process.exit(1)})
