// Offline export of our original models for computers without WebGL 2.
const {chromium}=require('playwright-core'),fs=require('fs'),esbuild=require('esbuild')
;(async()=>{
const code=(await esbuild.build({stdin:{contents:`
import * as T from 'three'
import {createPine} from './src/pine.js'
import {createTrain} from './src/train.js'
import {createStar} from './src/lights.js'
import {createOrnaments} from './src/ornaments.js'
const r=new T.WebGLRenderer({antialias:true,alpha:true})
const scene=new T.Scene()
let cam=new T.PerspectiveCamera(26.95,1,.25,65);cam.position.set(0,3.8,19);cam.lookAt(0,2.94,0)
const light=new T.DirectionalLight(0xffdfb1,2);light.position.set(-5,8,6)
const rim=new T.DirectionalLight(0x88baff,2.2);rim.position.set(5,7,-4)
scene.add(light,rim,new T.HemisphereLight(0xfff5e6,0x97a9ce,1.15))
const pics={}
function snap(k,size,quality=.935){
 r.setSize(size,size)
 r.render(scene,cam)
 pics[k]=r.domElement.toDataURL('image/webp',quality)
}
const g=new T.Group();scene.add(g);createPine(g);snap('pine',1312,.926);g.visible=false
const t=createTrain(scene),root=scene.children.at(-1)
root.children[1].visible=root.children[2].visible=root.children[3].visible=false
root.children[0].visible=false
snap('base',1380)
for(let j=0;j<root.children.length;j++)root.children[j].visible=j===0
snap('tracks',1272)
const train=root.children[1]
train.visible=true;root.children[0].visible=false
for(let j=0;j<40;j++){
 const a=2*Math.PI*j/40
 train.rotation.y=a+.241
 const p=new T.Vector3(3.25*Math.sin(a),.37,3.25*Math.cos(a)).project(cam)
 cam.setViewOffset(900,900,(1+p.x)*450-172,(1-p.y)*450-172,344,344)
 snap('car'+j,300,.91)
 cam.clearViewOffset();cam.updateProjectionMatrix()
}
root.visible=false
cam=new T.OrthographicCamera(-.8,.8,.8,-.8,.1,30);cam.position.set(0,0,5)
const mini=new T.Group();scene.add(mini)
const top=createStar(mini);cam.zoom=.51;cam.updateProjectionMatrix()
top.pivot.position.y=0;top.update(1,0);snap('star',352)
mini.visible=false
const orna=createOrnaments(scene,[{x:0,y:0,z:0,angle:0,type:'ball',size:1,style:0}])
cam.zoom=1;cam.updateProjectionMatrix()
for(let type of ['ball','candy','bell','ginger','flake','lantern','bow']){
 for(let j=0;j<(type==='ball'?6:1);j++){
   orna.set(0,{type,style:j});orna.update(.21,.016)
   snap(type+(type==='ball'?j:''),157)
 }
}
orna.dispose()
for(let j=0;j<5;j++){
 const a=root.children[7+j*2];a.position.set(0,-.47,0);a.visible=true
 scene.add(a.clone());snap('doll'+j,180);scene.remove(scene.children.at(-1))
}
window.baked=pics`,resolveDir:process.cwd()},write:false,bundle:true})).outputFiles[0].text
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage()
try{
 p.on('pageerror',e=>console.error(e));await p.addScriptTag({content:code})
 const data=await p.evaluate(()=>window.baked)
 fs.writeFileSync('assets/atlas.json',JSON.stringify(data));console.log(Object.keys(data),fs.statSync('assets/atlas.json').size)
}finally{await b.close()}
})()
