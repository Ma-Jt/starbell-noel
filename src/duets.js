// The fairy-light chain follows two moving fingertips. The globe uses the
// current uncomposited WebGL scene as a live miniature, never the video.
import {TAU,PI,starPath,clamp,smooth,lerp,min,max,sin,cos,abs,sqrt,random} from './utils.js'

const twinkles=['#fff5bc','#ff4762','#ffe779','#72eeff','#ffb25f','#ff6ab8']
export function makeDuet(overlay,tree){
 const c=overlay.getContext('2d'),rng=random(6425),powder=Array.from({length:134},()=>[rng(),rng(),rng(),rng()])
 let type='',hands=null,fade=0,last=0,age=0
 function play(key,clock,preview=false){
   if(type!==key){last=clock;fade=0;hands=null}
   type=key;age=0
   if(preview)last=clock+5.35
 }
 function glint(x,y,r,color='#ffe18b'){
   const g=c.createRadialGradient(x,y,.1,x,y,max(.25,r))
   g.addColorStop(0,color+'ae');g.addColorStop(.28,color+'59');g.addColorStop(1,color+'00')
   c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function line(a,b,t,w,h){
   let X=a.x*w,Y=a.y*h,D=(b.x-a.x)*w,F=(b.y-a.y)*h,width=Math.hypot(D,F)
   let slack=min(h*.251,74+width*.13)*(1.3-clamp(width/(w*.8))*.72)+5*sin(t*2.6)
   const sample=f=>[X+D*f,Y+F*f+f*(1-f)*4*slack+sin(t*3.6+f*12)*5*sin(f*PI)]
   c.beginPath()
   for(let k=0;k<=58;k++)c.lineTo(...sample(k/58))
   c.lineWidth=3.8;c.strokeStyle='#211013bf';c.stroke()
   c.lineWidth=1.47;c.strokeStyle='#f9ce76';c.stroke()
   let count=20,unit=clamp(width/610,.625,1.49)
   for(let j=1;j<count;j++){
     let [px,py]=sample(j/count)
     let ball=j%4!==2,col=ball?twinkles[j%6]:'#ffd562'
     c.save();c.translate(px,py);c.rotate(.195*sin(t*3.22+j*.65)*sin(j*PI/count))
     let y=ball?8*unit:unit*(26+9*sin(j))
     c.lineWidth=1.15;c.strokeStyle='#ffcf75';c.beginPath();c.moveTo(0,0);c.lineTo(0,y);c.stroke()
     if(ball){
       c.fillStyle='#855321';c.fillRect(-2.9*unit,0,5.8*unit,6*unit)
       glint(0,y+3,unit*(20+5*sin(t*3+j)),col)
       c.fillStyle=col;c.beginPath();c.ellipse(0,y+3,unit*4.7,unit*6.51,0,0,TAU);c.fill()
       c.fillStyle='#ffffde';c.beginPath();c.arc(-.8,y+2,2.5*unit,0,TAU);c.fill()
     }else{
       let r=unit*15.5
       glint(0,y,r*2.2)
       let gold=c.createLinearGradient(-r,-r+y,r,r+y);gold.addColorStop(0,'#ffffde');gold.addColorStop(.56,'#ffd568');gold.addColorStop(1,'#df7827')
       c.fillStyle=gold;c.strokeStyle='#fff3b8';starPath(c,0,y,r,.48);c.fill();c.stroke()
       c.fillStyle='#ffffcf';starPath(c,0,y,5*unit,.26,4);c.fill()
     }
     c.restore()
   }
 }
 function globe(a,b,t,w,h){
   const x=(a.x+b.x)*w*.5,y=(a.y+b.y)*h*.5
   let r=clamp(Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)*.435,.063*h,min(w,h)*.258)
   c.save()
   c.translate(x,y)
   const disk=()=>{
     c.beginPath();c.arc(0,0,r,0,TAU)
   }
   glint(0,0,r*1.38,'#59bbff')
   disk();c.save();c.clip()
   let inner=c.createRadialGradient(r*.27,-r*.35,0,0,0,r)
   inner.addColorStop(0,'#0b275eec');inner.addColorStop(.58,'#0b1f41ed');inner.addColorStop(.87,'#406096f2');inner.addColorStop(1,'#bcedffef')
   c.fillStyle=inner;c.fillRect(-r,-r,2*r,2*r)
   // Snow settled along the inside of the glass.
   c.fillStyle='#a5d5ea';c.beginPath();c.ellipse(0,r*.984,r*.91,r*.26,0,0,TAU);c.fill()
   let scale=r*1.87/h
   c.drawImage(tree,-w*scale*.5,-h*scale*.5,w*scale,h*scale)
   for(const [u,v,s,q] of powder){
     let y=((v+t*(.071+.17*q))%1*2-1)*r,x=((u-.5)*2+sin(t*2+q*17)*.09)*r
     c.fillStyle=s>.25?'#effdffcc':'#ffe9a9'
     c.beginPath();c.arc(x,y,r*(.0026+.0071*s),0,TAU);c.fill()
   }
   let gloss=c.createRadialGradient(0,0,.75*r,0,0,r)
   gloss.addColorStop(0,'#eaf6ff00');gloss.addColorStop(.81,'#daedff24');gloss.addColorStop(1,'#b1e8ffdb');disk();c.fillStyle=gloss;c.fill()
   c.lineCap='round'
   for(const [start,end,width,radius,color] of [[3.53,4.04,.059,.84,'#ffffffbf'],[4.18,4.46,.029,.84,'#ffffff86'],[.02,.92,.026,.92,'#dcfaff9c'],[1.4,1.96,.073,.847,'#dcfaff7c']]){
     c.beginPath();c.arc(0,0,r*radius,start,end);c.lineWidth=r*width;c.strokeStyle=color;c.stroke()
   }
   c.restore();disk();c.lineWidth=1.68;c.strokeStyle='#fffbe6';c.stroke()
   glint(-r*.76,-r*.64,.29*r,'#ddebff');c.fillStyle='#fffded';starPath(c,-r*.76,-r*.64,r*.134,.13,4,t*.2);c.fill()
   c.restore()
 }
 function draw(clock,dt,input,w,h){
   if(!type)return
   const live=input.filter(e=>e?.pose===type)
   let sample=live.length===2
   if(sample){last=clock;hands=live}
   if(!sample&&clock<=last){
     const gap=type==='globe'?.165+.069*sin(age*2):.215+.108*sin(age*1.67)
     const x=type==='globe'?.32:.48,y=type==='globe'?.438:.27
     hands=[{x:x-gap,y:y+sin(age*1.4)*.05},{x:x+gap,y:y+cos(age*1.2)*.06}]
   }
   let show=clock<last+.22
   fade=clamp(fade+(show?4.5:-3.3)*dt)
   if(!show&&!fade){clear();return}
   age+=dt
   if(!hands)return
   c.save();c.globalAlpha=smooth(fade)
   if(type==='globe')globe(...hands,clock,w,h);else line(...hands,clock,w,h)
   c.restore()
 }
 function clear(){type='';hands=null;fade=0;age=0}
 return {play,draw,clear}
}
