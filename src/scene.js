import * as T from 'three'
import {compatibility} from './compat.js'
import {edgeRadius,createPine} from './pine.js'
import {createStar,createLights,themes} from './lights.js'
import {createTrain} from './train.js'
import {createOrnaments} from './ornaments.js'
import {PI,TAU,sin,cos,clamp,lerp,max,min,pow,random,glowMap} from './utils.js'

const bits="ball bell ball bow ball candy ball flake ball lantern ball ginger".split(' ')
const sizes={ball:.325,bell:.41,bow:.505,candy:.47,flake:.42,ginger:.425,lantern:.412}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function position(ori,y,angle){
 const distance=edgeRadius(y)+ori.size*.109
 return {...ori,y,angle,x:sin(angle)*distance,z:cos(angle)*distance}
}
function arrangement(){
 const rng=random(33),items=[],rows=[4,6,8,10,11,13,15,16,17]
 rows.forEach((count,i)=>{
   for(let j=0;j<count;j++){
     const k=items.length,y=5.495-i*.552+(rng()-.5)*.262,
      a=((j+([.03,.48,-.19,.28,.66,-.31,.1,.59,-.16][i])+rng()*.29-.145)/count)*TAU,
      type=(['ball bow ball bell','bow ball candy ball bell ball','bell ball ginger ball candy ball bow ball','ball candy ball bell ball bow ball flake ball lantern','flake ball bow ball bell ball ginger ball candy ball ball','ball ginger ball bell ball candy ball bow ball bell ball flake ball','bow ball flake ball candy ball lantern ball bell ball bow ball ginger ball bell','ball candy ball lantern ball ginger ball bell ball bow ball flake ball ball bow ball','bell ball bow ball ginger ball candy ball flake ball lantern ball candy ball bow ball ginger'][i]).split(' ')[j],style=themes[0].pick[(k*3+i)%13]
     let size=sizes[type]*(.864+.208*rng())*(i<2?.82:1)
     items.push(position({type,style,size,base:k*3+i},y,a))
   }
 })
 return items
}
export function createScene(canvas,onRenderError) {
 const opts={canvas,alpha:true,antialias:true,powerPreference:'high-performance',stencil:false}
 let gl=null
 try{gl=canvas.getContext('webgl2',opts)}catch{}
 const renderer=gl?new T.WebGLRenderer({...opts,context:gl}):compatibility(canvas)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(26.95,1,.25,65)
 const root=new T.Group();scene.add(root)
 const top=createStar(scene);createPine(root)
 const lights=createLights(root),initial=arrangement()
 const items=initial.map(e=>({...e})), ornaments=createOrnaments(root,items),train=createTrain(scene)
 const light=new T.DirectionalLight(0xffdfb1,2);light.position.set(-5,8,6)
 const rim=new T.DirectionalLight(0x88baff,2.2);rim.position.set(5,7,-4)
 scene.add(light,rim,new T.HemisphereLight(0xfff5e6,0x97a9ce,1.15))
 const floor=new T.Mesh(new T.PlaneGeometry(7.9,6.7),new T.MeshBasicMaterial({color:0x051027,transparent:true,depthWrite:false,opacity:.94,map:glowMap([[0,1],[.5,.94],[.68,.65],[.86,.15],[1,0]])}))
 floor.rotation.x=-PI/2;floor.position.y=-.014;scene.add(floor)
 const cursor=new T.Raycaster(),xy=new T.Vector2()
 let W=1,H=1,fit=1,zoom=1,target=1,turn=0,spin=0,baseTurn=0,auto=0,focusY=2.94,focusX=0
 let stopped=false,drag=null,color=0
 function resize(w,h,dpr){
   W=w;H=h
   cam.aspect=w/h
   fit=min(1,cam.aspect*1.219)*(h<500?.905:1)
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
   updateView()
 }
 function updateView(){
   cam.zoom=zoom*fit;cam.position.set(0,3.8,19)
   let v=clamp((zoom-1)*2.25)
   let base=2.94+max(0,1-fit)*.24
   cam.lookAt(focusX*v,lerp(base,focusY,v),0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function project(pos){
   let a=pos.clone().project(cam)
   return {x:(1+a.x)*.5,y:(1-a.y)*.5}
 }
 function source(i){
   let b=items[i];return vec(b.x,b.y,b.z)
 }
 function screen(key){
   if(typeof key==='number') return project(root.localToWorld(source(key)))
   if(key==='star') return project(top.pivot.position)
   if(key==='base') return project(vec())
   return train.screen(key,cam)
 }
 function pointAt(x,y,z=0){
   cursor.setFromCamera(xy.set(x*2-1,1-y*2),cam)
   const {origin:o,direction:d}=cursor.ray
   return d.clone().multiplyScalar((z-o.z)/d.z).add(o)
 }
 function onTree(x,y,expand=0){
   let p=pointAt(x,y), r=edgeRadius(p.y)
   for(let i=0;i<4;i++){
     p=pointAt(x,y,Math.sqrt(max(0,r*r-p.x*p.x)))
     r=edgeRadius(p.y)
   }
   if(p.y<.69-expand||p.y>5.88+expand||Math.abs(p.x)>r+.115+expand)return null
   return {angle:Math.asin(clamp(p.x/r,-.977,.977))-turn,y:clamp(p.y,.87,5.675)}
 }
 function hit(x,y,magnet=1){
   let d=pos=>Math.hypot((pos.x-x)*W,(pos.y-y)*H),unit=H*zoom*fit/9.11
   if(d(screen('star'))<max(.49*unit,18)*magnet)return 'star'
   const toy=y>.53&&train.hit(x*2-1,1-y*2,cam)
   if(toy)return toy
   let chosen=null,best=1e5
   for(let i=0;i<items.length;i++){
      let b=items[i],face=cos(b.angle+turn)
      if(face<-.16||i===drag?.id)continue
      let dist=d(screen(i)),edge=max(14,unit*b.size*.61)*magnet
      if(dist<edge&&dist-(face*4)<best){best=dist-face*4;chosen=i}
   }
   return chosen
 }
 function set(i,options){items[i]={...items[i],...options};ornaments.set(i,items[i])}
 function theme(id=0){
   color=id;lights.theme(id)
   for(let i=0;i<items.length;i++){
     const b=items[i],options=themes[id].pick
     if(b.type==='ball')set(i,{style:options[b.base%options.length]})
   }
 }
 function recolor(i){
   const b=items[i]
   if(b?.type==='ball')set(i,{style:(b.style+1)%6})
 }
 function hang(x,y){
   let p=onTree(x,y,.097)
   if(!p||items.length>=125)return false
   let s={type:bits[items.length%bits.length],style:(items.length+1)%6,base:items.length+3}
   let n=position({...s,size:sizes[s.type]*.84},p.y,p.angle)
   let pt=vec(n.x,n.y,n.z)
   if(items.some((b,i)=>source(i).distanceTo(pt)<(b.size+n.size)*.423))return false
   let id=items.length;set(id,n);ornaments.hide(id,false);tap(id);return true
 }
 function swing(i,power){ornaments.swing(i,power);renderer.blink?.(i)}
 function tap(key){
   if(key==='star'){top.flash();lights.wave()}
   else if(typeof key==='number'){swing(key,1.3);lights.wave(source(key))}
   else if(key){train.activate(key)}
 }
 function beginDrag(id,x,y){
   if(typeof id!=='number'||drag)return false
   drag={id,before:{...items[id]}};spin=0;baseTurn=turn;auto=0;moveDrag(x,y);return true
 }
 function moveDrag(x,y){
   if(!drag)return
   let pt=root.worldToLocal(pointAt(x,y,3.04))
   set(drag.id,{x:pt.x,y:pt.y,z:pt.z,angle:-turn,size:drag.before.size*1.27})
 }
 function endDrag(x,y,cancel=false){
   if(!drag)return false
   let {id,before}=drag,p=!cancel&&onTree(x,y,.24)
   if(p){
     let next=position(before,p.y,p.angle)
     let closest=-1,ds=1
     for(let i=0;i<items.length;i++){
       if(i===id)continue
       const b=items[i],d=source(i).distanceTo(vec(next.x,next.y,next.z))/(next.size+b.size)
       if(d<.57&&d<ds){closest=i;ds=d}
     }
     if(closest!==-1){
       let b=items[closest]
       next=position(before,b.y,b.angle)
       set(closest,position(b,before.y,before.angle));swing(closest,.85)
     }
     set(id,next);tap(id)
   }else set(id,before)
   drag=null;return !!p
 }
 function reset(){
   endDrag(0,0,true)
   for(let i=initial.length;i<items.length;i++)ornaments.hide(i,true)
   items.length=initial.length
   for(let i=0;i<items.length;i++)set(i,initial[i])
   target=1;spin=0;auto=0;baseTurn=Math.round(turn/TAU)*TAU;theme();lights.wave()
 }
 function setZoom(value,x=.5,y=.48){
   if(target<=1.015&&value>1.015){
     let focus=pointAt(x,y,1.45);focusY=clamp(focus.y,1.48,4.65);focusX=clamp(focus.x,-1.3,1.3)
   }
   target=clamp(value,.78,max(1.88,1.36/fit))
 }
 function update(t,dt,grip=null){
   if(stopped)return
   zoom=lerp(zoom,target,1-Math.exp(-dt*9));updateView()
   spin*=Math.exp(-dt*2.8)
   if(!drag)baseTurn+=(spin+auto)*dt
   turn=lerp(turn,baseTurn,1-Math.exp(-dt*11))
   root.rotation.y=turn;root.updateMatrixWorld()
   let p=grip?root.worldToLocal(pointAt(grip.x,grip.y,3.7)):null
   top.update(t,dt);lights.update(t,dt,renderer.domElement.height,p)
   ornaments.update(t,dt);train.update(t,dt)
   if(renderer.renderFlat) renderer.renderFlat({t,cam,root,top,lights,items,train,palette:color,screen,drag})
   else renderer.render(scene,cam)
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;onRenderError?.(true)})
 canvas.addEventListener('webglcontextrestored',()=>{stopped=false;onRenderError?.(false)})
 return {resize,update,hit,screen,onTree,items,theme,get palette(){return color},tap,
   beginDrag,moveDrag,endDrag,recolor,hang,reset,setZoom,get zoom(){return target},get angle(){return turn},
   rotate(v){baseTurn+=v;spin=0}, throwTurn(v){spin=v},
   wave(){lights.wave();top.flash()},shake(){items.forEach((_,i)=>swing(i,.5+Math.random()))},
   toggle(){auto=auto?0:.154;return !!auto},
   switchToy:key=>train.activate(key),get auto(){return !!auto},
   get perf(){return renderer.info.render},get dragging(){return drag?.id},get fit(){return fit}
 }
}
