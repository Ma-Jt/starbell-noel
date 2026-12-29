// Canvas renderer for machines with GPU acceleration disabled. Interaction,
// projections, hit testing and motion are shared with the WebGL renderer.
import * as THREE from 'three'
import {TAU,canvas,clamp,abs,cos,sin,lerp,min,max} from './utils.js'
import {themes} from './lights.js'
function gleam(tone){
 const c=canvas(60)
 let col='#'+tone.toString(16).padStart(6,'0')
 let g=c.createRadialGradient(30,30,0,30,30,30)
 g.addColorStop(0,'#fffdea');g.addColorStop(.102,'#fff3ad');g.addColorStop(.156,col+'bf');g.addColorStop(.37,col+'47');g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(0,0,60,60);return c.canvas
}
export function compatibility(surface){
 const c=surface.getContext('2d')
 if(!c)throw Error('Canvas unavailable')
 const imgs=JSON.parse(document.querySelector('#sprites').textContent)
 for(let name of Object.keys(imgs)){let el=new Image();el.src=imgs[name];imgs[name]=el}
 const sparks=themes.map(t=>t.colors.map(gleam)),scratch=new THREE.Vector3()
 const pos=new THREE.Vector3()
 let W,H,ratio=1
 function setSize(w,h){
   W=w;H=h
   surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio)
   c.setTransform(ratio,0,0,ratio,0,0)
 }
 function draw(name,x,y,side,scaleX=1,rotation=0){
   const a=imgs[name];if(!a?.complete||a.naturalWidth<1||side<=0)return
   c.save();c.translate(x,y);if(rotation)c.rotate(rotation);c.scale(scaleX,1)
   c.drawImage(a,-side/2,-side/2,side,side);c.restore()
 }
 function renderFlat({t,cam,root,top,lights,items,train,palette,screen,drag}){
   let U=H*cam.zoom,unit=U/9.11
   const project=(x,y,z)=>{
     scratch.set(x,y,z).project(cam)
     return [(scratch.x+1)*.5*W,(1-scratch.y)*.5*H]
   }
   c.clearRect(0,0,W,H)
   const [x,y]=project(0,2.94,0)
   const [fx,fy]=project(0,0,0)
   const a=train.motion.angle-.241,front=cos(a)>0
   const drawCars=()=>{
     let [px,py]=project(3.25*sin(a),.37,3.25*cos(a))
     let j=(a*40/TAU+40)%40
     draw('car'+(Math.round(j)%40),px,py,U*344/900)
     for(let p of train.motion.puffs){
       if(p.age>=p.span)continue
       const u=p.age/p.span,l=p.size*(.24+u)*unit*.38
       let [x,y]=project(p.x+u*p.vx,.77+u*.802,p.z+u*p.vz)
       c.fillStyle='rgba(234,242,255,'+(1-u)*.24+')';c.beginPath();c.arc(x,y,l,0,TAU);c.fill()
     }
   }
   draw('tracks',x,y,U)
   if(!front)drawCars()
   let shadow=c.createRadialGradient(fx,fy,0,fx,fy,U*.38)
   shadow.addColorStop(0,'#081431ee');shadow.addColorStop(.67,'#0e1c3999');shadow.addColorStop(1,'#152d5500')
   c.save();c.translate(0,fy*.816);c.scale(1,.184);c.fillStyle=shadow;c.fillRect(fx-U*.4,fy-U*.4,U*.8,U*.8);c.restore()
   draw('pine',x,y,U)
   const s=screen('star')
   draw('star',s.x*W,s.y*H,unit*3.137*top.pivot.scale.x,1,.075*sin(t*1.5))
   const {P,S,K,uni}=lights.raw
   let glows=sparks[palette],f=uni.uCollect.value,angle=root.rotation.y
   c.globalCompositeOperation='lighter'
   let xx=0,yy=0
   for(let i=0;i<K.length;i++){
     let j=i*3
     pos.fromArray(P,j)
     let wave=max(0,1-abs(uni.uWave.value-pos.distanceTo(uni.uP.value))*.7)
     let phase=S[j+1]+t*(.58+S[j+2]*.72)
     if(f>0.001){
       pos.lerp(uni.uHand.value,f)
       pos.x+=f*.63*sin(phase*1.71);pos.y+=f*(S[j+2]-.59)*1.29
     }
     pos.applyMatrix4(root.matrixWorld)
     if(f<.05&&pos.z<0)continue
     let [u,v]=project(pos.x,pos.y,pos.z)
     let d=unit*S[j]*(.64+.137*sin(phase+1.46*t)+wave*.515-.37*f)
     if(i>0&&i<K.length-960&&f<.03&&abs(u-xx)<unit*.23){
       c.strokeStyle='#fcb65483';c.lineWidth=max(.72,unit*.012);c.beginPath();c.moveTo(xx,yy);c.lineTo(u,v);c.stroke()
     }
     xx=u;yy=v
     c.globalAlpha=.86+.14*cos(phase+t)
     c.drawImage(glows[K[i]],u-d/2,v-d/2,d,d)
   }
   c.globalAlpha=1;c.globalCompositeOperation='source-over'
   const piece=i=>{
     let o=items[i],k=cos(o.angle+angle)
     if(k<-.16)return
     let pt=screen(i),side=o.size*unit*1.60*19/(19-o.z*cos(angle)+o.x*sin(angle))
     draw(o.type+(o.type==='ball'?o.style:''),pt.x*W,pt.y*H,side,o.type==='ball'?1:.52+.48*max(0,k),.049*sin(t*2+i)+.41*max(0,1-(t-(flashes.get(i)??-10)))*sin(t*12))
   }
   for(let i=0;i<items.length;i++)if(i!==drag?.id)piece(i)
   draw('base',x,y,U)
   train.motion.gifts.forEach(({figure},i)=>{
     if(!figure.visible)return
     const p=screen('gift'+i)
     draw('doll'+i,p.x*W,p.y*H,figure.scale.x*1.6*unit,1,sin(t*6.5)*.075)
   })
   if(front)drawCars()
   if(drag)piece(drag.id)
   last=t
 }
 const flashes=new Map()
 let last=0
 return {domElement:surface,info:{render:{mode:'canvas'}},setPixelRatio(dpr){ratio=dpr},setSize,renderFlat,blink(i){flashes.set(i,last)}}
}
