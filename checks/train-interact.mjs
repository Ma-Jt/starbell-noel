import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {createTrain} from '../src/train.js'
for (const [W,H,zoom] of [[1440,900,1],[390,844,.5965],[1120,858,1.68]]) {
  const scene=new Scene()
  const train=createTrain(scene)
  const cam=new PerspectiveCamera(26.95,W/H,.25,65)
  cam.zoom=zoom
  cam.position.set(0,3.8,19)
  cam.lookAt(0,zoom>1?1.48:2.94,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const counts={}
  function hit(key){
    const {x,y}=train.screen(key,cam)
    assert.ok(Number.isFinite(x)&&Number.isFinite(y))
    const got=train.hit(2*x-1,1-2*y,cam)
    if(key==="train"&&y>(1-new Vector3(0,.433,2.4).project(cam).y)*.5)assert.equal(got,key)
    if(!counts[key])counts[key]={}
    counts[key][got]=(counts[key][got]||0)+1
    return got
  }
  for(const k of train.keys){
    assert.equal(hit(k),k)
    assert.equal(train.activate(k),true)
  }
  assert.equal(train.activate('unknown'),false)
  assert.equal(train.screen('unknown',cam),null)
  for(let i=0;i<30;i++)train.update(i/60,1/60)
  for(const k of train.keys)assert.equal(hit(k),k)
  for(let i=0;i<1800;i++){
    train.update(.5+i/60,1/60)
    if(!(i%3))for(const k of train.keys)hit(k)
  }
  for(const key of train.keys.slice(1))assert.ok(counts[key][key]===602)
  assert.ok(counts.train.train>325)
  assert.equal(train.hit(0,.4,cam),null)
  let n=0,f=0
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    n++
    f+=o.geometry.index.count/3*(o.count||1)
    for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  })
  assert.ok(n<55)
  console.log(W,H,{n,f,counts})
}
