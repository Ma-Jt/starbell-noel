import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const js=await build({stdin:{contents:`
import {createScene} from './src/scene.js'
const canvas=document.createElement('canvas')
document.body.appendChild(canvas)
document.body.style='margin:0;background:radial-gradient(ellipse at 50% 36%,#224846,#132735 70%,#081222);'
const scene=createScene(canvas)
scene.resize(1250,1000,1)
scene.update(1,.016)
window.sc=scene
window.summary=()=>{
 let front=0, recognized=0, errors=[],types={}
 scene.items.forEach((e,i)=>{
   if(Math.cos(e.angle+scene.angle)<0)return
   front++
   const {x,y}=scene.screen(i),hit=scene.hit(x,y)
   types[e.type]=(types[e.type]||0)+1
   if(hit===i)recognized++
   else errors.push([i,hit])
 })
 return {front,recognized,errors,types,perf:scene.perf}
}
window.drag=()=>{
 const before=scene.items[0]
 const {x,y}=scene.screen(0)
 const next=scene.screen(20)
 const picked=scene.beginDrag(0,x,y)
 scene.moveDrag(next.x,next.y)
 const placed=scene.endDrag(next.x,next.y)
 const changed=scene.items[0].angle!==before.angle
 scene.reset()
 const restored=scene.items[0].angle===before.angle
 return {picked,placed,changed,restored}
}
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1250,height:1000}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setContent('<html><body></body></html>')
  await page.addScriptTag({content:js.outputFiles[0].text})
  const summary=await page.evaluate(()=>window.summary())
  console.log(summary)
  await page.screenshot({path:'checks/ornaments-joined.png'})
  const drag=await page.evaluate(()=>window.drag())
  console.log(drag)
  assert(Object.values(drag).every(Boolean))
  assert.deepEqual(errors,[])
  assert.equal(Object.keys(summary.types).length,7)
  assert(summary.recognized>=summary.front*.94)
  await page.evaluate(()=>{window.sc.setZoom(2,.5,.52);window.sc.update(1.5,.5)})
  await page.screenshot({path:'checks/ornaments-zoom.png'})
}finally{await browser.close()}
