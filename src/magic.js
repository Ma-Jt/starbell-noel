import {TAU,PI,random,lerp,smooth,clamp,sin,cos,abs,pow,min,max,sqrt,canvas,starPath} from './utils.js'
import {createSkyShow} from './sleigh.js'
const gold=['#ffe191','#ffcd68','#fff6da','#ffac42'],candy=['#ff567b','#ffe19a','#90ecff','#fff5dc','#5ee8b0']
const frosty=['#a9e8ff','#fffaff','#72bfff','#f6f9ff'],love=['#ffb7bd','#ff345f','#ffe4ac','#ff879e']
const rnd=Math.random,pick=a=>a[Math.floor(rnd()*a.length)]
function grad(c,x,y,r,col,amt=1){
 let g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col+'00');c.globalAlpha=amt;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function spark(c,x,y,size,col,a=1,turn=0){
 c.fillStyle=col;c.globalAlpha=a;starPath(c,x,y,size,.17,4,turn);c.fill()
}
function heartPath(c,x,y,s){
 c.beginPath();c.moveTo(x,y+s*.95)
 c.bezierCurveTo(x-s*2.35,y-s*.58,x-.62*s,y-1.62*s,x,y-.65*s)
 c.bezierCurveTo(x+.62*s,y-1.62*s,x+s*2.35,y-s*.58,x,y+s*.95);c.fill()
}
function lanternPic(){
 let c=canvas(160);c.translate(80,80)
 grad(c,0,0,80,'#ff7627',.49);c.globalAlpha=1
 let g=c.createLinearGradient(0,-29,0,27)
 g.addColorStop(0,'#ff7641');g.addColorStop(.46,'#ff9b31');g.addColorStop(.99,'#ffed9c')
 c.fillStyle=g
 c.beginPath();c.moveTo(-19,24);c.lineTo(-23,-18);c.quadraticCurveTo(0,-36,23,-18);c.lineTo(19,24);c.lineTo(0,30);c.closePath();c.fill()
 c.strokeStyle='#ffc058';c.lineWidth=1.1;c.beginPath()
 c.moveTo(0,-26);c.lineTo(0,26);c.moveTo(22,-16);c.lineTo(0,-10);c.lineTo(-22,-16);c.stroke()
 c.fillStyle='#a43f20';c.beginPath();c.ellipse(0,24,18.5,4.7,0,0,TAU);c.fill()
 c.fillStyle='#ffea86';c.beginPath();c.ellipse(0,21,4.7,7.6,0,0,TAU);c.fill()
 grad(c,0,19,26,'#ffef78',.95)
 return c.canvas
}
function flakes(c,x,y,r,theta){
 c.save();c.translate(x,y);c.rotate(theta)
 c.beginPath();for(let i=0;i<6;i++){
   c.rotate(TAU/6);c.moveTo(0,0);c.lineTo(0,r)
   c.moveTo(-r*.27,r*.74);c.lineTo(0,r*.52);c.lineTo(r*.27,r*.74)
 }
 c.lineWidth=max(.8,r*.125);c.stroke();c.restore()
}
function meteor(c,x,y,dx,dy,progress,alpha,unit){
 let a=x+dx*progress,b=y+dy*progress,k=min(progress,.235),l=a-k*dx,h=b-k*dy
 let g=c.createLinearGradient(l,h,a,b)
 g.addColorStop(0,'#9aecff00');g.addColorStop(.84,'#ffdc8cbb');g.addColorStop(1,'#fffacd')
 c.globalAlpha=alpha;c.strokeStyle=g;c.lineWidth=1.6;c.beginPath();c.moveTo(l,h);c.lineTo(a,b);c.stroke()
 grad(c,a,b,unit*16,'#ffd688',alpha*.56);spark(c,a,b,6*unit,'#ffefba',alpha)
}
export function createMagic(back,fore){
 const b=back.getContext('2d'),c=fore.getContext('2d'),sky=createSkyShow(),lantern=lanternPic()
 let W=1,H=1,U=1,D=1,stars=[],snow=[],bits=[],rings=[],shooting=[],ink=[],lamps=[],aur=false,aurV=0,wind=0,last=0,heart=0,heartPt={},weather=1,next=6,magnet=null
 let moon={x:.762,y:.199},drag=0
 const rand=random(19961225)
 const ps=canvas(64),pg=ps.createRadialGradient(32,32,0,32,32,32)
 pg.addColorStop(0,'#fff');pg.addColorStop(.22,'#e3f4ffed');pg.addColorStop(.4,'#cbe9ff47');pg.addColorStop(1,'#aadeff00');ps.fillStyle=pg;ps.fillRect(0,0,64,64)
 for(let i=0;i<115;i++)stars.push([rand(),rand()*.59,rand(),rand()*TAU,.4+rand()*2.4])
 for(let i=0;i<820;i++)snow.push({x:rand(),y:rand(),p:rand()*TAU,v:rand(),d:rand(),vx:0,vy:0})
 function resize(w,h,dpr,skyWidth){
   W=w;H=h;D=dpr;U=clamp(Math.sqrt(w*h/1160000),.58,1.68)
   moon.x=.5+(W/H<=.9?.328:.262)*skyWidth/W;moon.y=W/H<=.9?.183:.199
   for(let k of [c,b]){
     k.canvas.width=w*D;k.canvas.height=h*D;k.setTransform(D,0,0,D,0,0)
   }
 }
 function clear(){sky.reset();bits=[];rings=[];lamps=[];ink=[];shooting=[];heart=0;weather=1;aur=false;wind=0}
 function spiral(x,y,n=72){
   for(let j=0;j<n;j++)bits.push({x,y,vx:0,vy:0,s:3+rnd()*6,age:-.32*rnd(),d:1.1+rnd()*.82,a:j%2?PI:0,k:j/n*TAU*1.7,col:pick(gold),style:'twist'})
 }
 function burst(x,y,style='star',n=28){
   if(bits.length>670)bits.splice(0,bits.length-590)
   let confetti=style==='ribbon',ice=style==='ice',heart=style==='heart'
   for(let i=0;i<n;i++){
     let a=rnd()*TAU,v=.034+pow(rnd(),1.6)*(confetti?.295:.152)
     bits.push({x,y,vx:cos(a)*v,vy:sin(a)*v-(confetti?.144:.082),a,k:rnd()*PI*2,
       age:-rnd()*.116,d:.57+rnd()*.73+(ice||heart||confetti?.64:0),
       s:ice||heart?4+rnd()*8:confetti?4+rnd()*6:1.7+pow(rnd(),2)*6,col:pick(ice?frosty:confetti?candy:heart?love:gold),style})
   }
 }
 function ring(x,y,type='star',radius=.16){
   for(let i=0;i<3;i++)rings.push({x,y,type,r:radius,age:-.13*i})
 }
 function meteorShower(x,y,num=16){
   for(let i=0;i<num;i++){
     let dx=-.26-.38*rnd(),dy=.22+.16*rnd()
     shooting.push({x:i===0?x-.67*dx:rnd()+.11,y:i===0?y-.67*dy:rnd()*.27-.08,dx,dy,age:i===0?0:-rnd()*2.97,d:.59+rnd()*.95})
   }
 }
 function launch(x,y,n=9){
   for(let i=0;i<n;i++)lamps.push({x,y,dx:rnd()*.41-.205,dy:-.27-rnd()*.38,k:rnd()*PI,age:-rnd()*.65,d:3.6+rnd()*3.8,s:52+56*rnd()})
   if(lamps.length>48)lamps=lamps.slice(-48)
 }
 function loveShow(x=.5,y=.4){
   heart=4.65;heartPt={x:clamp(x,.22,.78),y:clamp(y,.21,.77)}
   burst(x,y,'heart',48)
 }
 function trace(x,y,connect=true){
   let prev=ink.at(-1)
   if(prev&&Math.hypot((prev.x-x)*W,(prev.y-y)*H)<1.6&&prev.t>.2)return
   ink.push({x,y,t:.77,connect})
   let a=rnd()*TAU
   bits.push({x,y,vx:.034*cos(a),vy:.038*sin(a),age:0,d:.39+rnd()*.44,s:1.8+rnd()*3.8,col:pick(gold),k:12*rnd(),a,style:'dust'})
 }
 // Render moving folds at a lower resolution, then feather them into the night sky.
 const curtain=canvas(620,240),rays=curtain.createImageData(620,240)
 let curtainTime=-1
 function aurora(ctx,t){
   if(aurV<.008)return
   if(t-curtainTime>.045){
     curtainTime=t
     const n=620,h=240,data=rays.data
     data.fill(0)
     for(let i=0;i<n;i++){
       let u=i/n,a=TAU*u
       let f1=sin(a*1.9+t*.42),f2=sin(a*3.6-t*.58+f1*1.18)
       let y0=147+f1*27+f2*15+17*cos(a*.77-t*.26)+5*sin(a*7.5+t*.5)
       let y1=146+sin(a*1.57-t*.31+2.31)*24+6.63*cos(6*a+t*.37)+.09*y0
       let ca=sin(45*a+t*.4+4*f2),cb=sin(93*a-t*.56+2*f2)
       let gain=(.48+.14*f2+.212*cos(a*3.3+t*.3)+.061*ca+.031*cb+.082*sin(a*12+t*.51))*(.79+.22*cos(a*1.6))
       let gain2=(.235+.09*cos(a*2.5+t*.2)+.05*f2+.024*cb)
       let height=50+12*f1+12*f2+8*sin(12*a+t*.48)+3*ca
       for(let y=3;y<h-1;y++){
         let ix=(y*n+i)*4,d1=y-y0,d2=y-y1
         const l1=d1>0?d1/6:d1/height,l2=d2>0?d2/7:d2/46
         let green=255*gain*Math.exp(-l1*l1),blue=255*gain2*Math.exp(-l2*l2)
         let alpha=min(222,max(0,green+blue))*min(1,y/52,(h-y)/29)
         if(alpha<1)continue
         data[ix]=47+118*blue/(blue+green)
         data[ix+1]=238-119*blue/(blue+green)
         data[ix+2]=201+54*blue/(blue+green)
         data[ix+3]=alpha
       }
     }
     curtain.putImageData(rays,0,0)
   }
   ctx.save();ctx.globalAlpha=.925*aurV
   ctx.transform(1,0,-.12,1,.06*H,0)
   ctx.drawImage(curtain.canvas,-.082*H,-H*.003,W+.15*H,H*.554)
   ctx.restore()
 }
 function background(t,dt,palm){
   let k=b
   k.clearRect(0,0,W,H)
   aurV=lerp(aurV,aur?1:0,1-Math.exp(-dt*1.42));aurora(k,t)
   k.globalCompositeOperation='lighter'
   for(const [x,y,f,ph,r] of stars){
     let a=pow(.5+.5*sin(t*(f+.61)+ph),3),l=U*r
     if(a>.022)spark(k,W*x,H*y,l*(.6+2.3*a),'#d9ebff',.82*a)
   }
   if(t>next){meteorShower(.06+rnd()*.88,.15+rnd()*.23,1);next=t+9+rnd()*17}
   shooting=shooting.filter(o=>{
     o.age+=dt
     if(o.age<0)return true
     let u=o.age/o.d;if(u>1)return false
     meteor(k,W*o.x,H*o.y,W*o.dx,H*o.dy,u,sin(u*PI),U);return true
   })
   k.globalCompositeOperation='source-over';k.globalAlpha=1
   wind*=Math.exp(-dt*1.13)
   let count=[0,232,615][weather]*clamp(W*H/1050000,.43,1.31)
   for(let i=0;i<count;i++){
     let f=snow[i],d=pow(f.d,3),speed=.017+.047*d+.012*f.v
     if(weather===2)speed*=1.5
     if(palm){
       let dx=(f.x-palm.x)*W/H,dy=f.y-palm.y,r=Math.hypot(dx,dy)
       if(r<.205){
         let force=(.205-r)/(r+.002)*dt*6
         f.vx+=(dx-dy*.52)*force;f.vy+=(dy+dx*.52)*force
       }
     }
     f.vx*=Math.exp(-dt*3.86);f.vy*=Math.exp(-dt*3.86)
     f.x+=(.012*sin(f.p+t*(.34+f.v))+.004+(.2+d)*wind+f.vx)*dt*H/W
     f.y+=(speed+f.vy)*dt
     if(f.y>1.025||f.y<-.032){f.y=-.02;f.x=rnd();f.vx=f.vy=0}
     if(f.x>1.02)f.x=-.02;else if(f.x<-.02)f.x=1.02
     let l=(3.05+d*10.01+f.v*3)*U
     let ctx=f.d<.71?b:c
     ctx.globalAlpha=.34+.25*f.v+.17*sin(f.p+t*1.43)
     if(i%58===0){
       ctx.strokeStyle='#dcefff';flakes(ctx,f.x*W,f.y*H,6*U,t*.61+f.p)
     }else ctx.drawImage(ps.canvas,W*f.x-l*.5,H*f.y-l*.5,l,l)
   }
   b.globalAlpha=c.globalAlpha=1
 }
 function paint(t,dt,palm,hot){
   c.clearRect(0,0,W,H)
   background(t,dt,palm)
   c.save()
   if(hot){
     let x=hot.x*W,y=hot.y*H,r=hot.r||25*U
     c.strokeStyle='#ffe4a4';c.lineWidth=1.18
     c.globalAlpha=.77;c.beginPath();c.arc(x,y,r+sin(t*4)*1.9,0,TAU);c.stroke()
     for(let i=0;i<2;i++){let a=t*.95+i*PI;spark(c,x+cos(a)*r,y+sin(a)*r,4.8,'#ffffc9',.96)}
     c.globalAlpha=1
   }
   sky.draw(c,W,H,t,dt)
   lamps=lamps.filter(l=>{
     if((l.age+=dt)<0)return true
     let u=l.age/l.d
     if(u>1)return false
     let x=l.x*W+l.dx*H*pow(u,.46)+H*(sin(l.k+l.age*1.91)-sin(l.k))*.023,y=(l.y+l.dy*u)*H,s=(1-.58*u)*U*l.s
     c.globalAlpha=smooth(u*9)*smooth((1-u)*4);c.drawImage(lantern,x-s*.5,y-s*.5,s,s);return true
   })
   c.globalCompositeOperation='lighter'
   rings=rings.filter(r=>{
     if((r.age+=dt)<0)return true
     let u=r.age/1.18;if(u>1)return false
     let l=H*(.012+r.r*(1-(1-u)**2))
     c.globalAlpha=(1-u)**2*.78;c.strokeStyle=r.type==='ice'?'#92e6ff':'#ffdb79';c.lineWidth=1.62
     c.beginPath();c.arc(r.x*W,r.y*H,l,0,TAU);c.stroke();return true
   })
   let prev=null
   ink=ink.filter(p=>{
     if((p.t-=dt)<0)return false
     if(prev&&p.connect&&Math.hypot((p.x-prev.x)*W,(p.y-prev.y)*H)<H*.21){
       c.strokeStyle='#ffce58';c.lineCap='round';c.lineWidth=p.t*3.64;c.globalAlpha=p.t*.76
       c.beginPath();c.moveTo(p.x*W,p.y*H);c.lineTo(prev.x*W,prev.y*H);c.stroke()
     }
     prev=p;return true
   })
   if(heart>0){
     heart=max(0,heart-dt)
     const q=4.65-heart,R=min(H,W)*(.157+.008*sin(q*6)),X=heartPt.x*W,Y=(heartPt.y-.042*q)*H
     for(let i=0;i<192;i++){
       let a=i/192*TAU+q*.21,h=i%2?1:.93
       let x=pow(sin(a),3),y=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16
       let f=h*smooth(q*1.65)*(1+.02*sin(i+q*4))*(1+pow(clamp(1-heart),2)*.8),alpha=smooth(heart)*(.89+.11*sin(a*3+t*7.3))
       spark(c,X+x*R*f,Y+y*R*f,(3.4+cos(a*15+q*6.7)*2.36)*U,love[i%4],alpha,a+q)
     }
   }
   bits=bits.filter(p=>{
     if((p.age+=dt)<0)return true
     let u=p.age/p.d;if(u>=1)return false
     let r=p.s*U*(1-pow(u,1.7)),a=p.a+u*4,alpha=min(1,3*(1-u)), x=p.x*W+p.vx*H*p.age,y=p.y*H+(p.vy*p.age+(p.style==='dust'?.015:.102)*p.age**2)*H
     if(p.style==='twist'){let z=p.k+u*6.3+p.a;x=p.x*W+cos(z)*H*(.015+.102*u);y=p.y*H+sin(z)*H*.042-H*u*.27}
     if(p.style==='ice'){c.strokeStyle=p.col;c.globalAlpha=alpha;flakes(c,x,y,r,a)}
     else if(p.style==='heart'){c.fillStyle=p.col;c.globalAlpha=alpha;heartPath(c,x,y,r)}
     else if(p.style==='ribbon'){
       c.globalCompositeOperation='source-over';c.save();c.translate(x,y);c.rotate(a+p.k*u);c.fillStyle=p.col;c.globalAlpha=alpha
       c.fillRect(-r*.41,-r*.76,r*.82*sin(14*u+p.k),r*1.52);c.restore();c.globalCompositeOperation='lighter'
     }else spark(c,x,y,r,p.col,alpha,a)
     return true
   })
   c.restore()
 }
 return {paint,resize,burst,trace,ring,spiral,meteorShower,love:loveShow,launch,clear,sky,get moon(){return moon},
   gust(dx){wind=dx*.34},get snow(){return weather},set snow(n){weather=n},get aurora(){return aur},set aurora(v){aur=v}}
}
