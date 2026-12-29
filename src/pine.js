import * as T from 'three'
import {TAU,PI,clamp,lerp,random,sin,cos,max,min,pow,abs,canvas,texture,glowMap,glow} from './utils.js'

export const TIPPY=6.07
export const edgeRadius=(y)=>.077+max(0,TIPPY-y)*.409+sin(clamp((6.1-y)/5.45)*PI)*.06
// Four individual sprays, in shadow and snow. Every branch has a centre stem,
// alternating shoots and a fine second layer of lit and shaded needles.
function firAtlas(){
 const rng=random(1225), s=512, c=canvas(2*s,2*s)
 c.lineCap='round'
 for(let k=0;k<4;k++){
  c.save(); c.translate(k%2*s,Math.floor(k/2)*s);c.beginPath();c.rect(0,0,s,s);c.clip();
  c.translate(s/2,s*.98)
  const snow=k===3?.96:k===2?.58:k===1?.19:.025
  function twig(x0,y0,angle,len,width,lum,icy,level){
   const dx=sin(angle),dy=-cos(angle), bend=(rng()-.5)*.29*len
   function coord(t){return [x0+t*len*dx+t*t*bend*(-dy),y0+t*len*dy+t*t*bend*dx]}
   let [x,y]=coord(1)
   c.strokeStyle=level?'#233e30':'#3e4833'
   c.lineWidth=width;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x0+len*.5*dx,y0+len*.5*dy,x,y);c.stroke()
   if(level<2){
    let n=level===0?15:6
    for(let j=0;j<n;j++)for(let side of [-1,1]){
     let f=(j+rng()*.5)/n*.92+.025, [u,v]=coord(f)
     let a=angle+side*(1.04-.56*f+.23*(rng()-.5))
     let l=len*(level===0?.405:.39)*(.78+rng()*.38)*pow(1-f,.52)
     twig(u,v,a,l,width*.46,lum*(.69+.45*f+rng()*.26),clamp(icy*(.2+f*.65+rng()*.64)),level+1)
    }
   }
   if(level){
    const n=Math.ceil(len*.84),b=level===1?1.2:1
    let iceLayer=icy>.58 && rng()<icy*.95
    for(let j=0;j<n;j++){
     const f=j/n,[x,y]=coord(f),a=angle+(j%2?-1:1)*(.45+.9*rng())*(1-f*.60)+2*f*bend/len
     let d=(16+rng()*19)*b*(.9-.16*f),l=clamp(lum*(.65+f*.61+rng()*.5),.12,1.9)
     let m=iceLayer&&rng()<.78? .29+.64*rng():rng()<.1*icy? .35:0
     let warm=rng()*18,hi=rng()<.065?32:0
     let red=lerp((11+warm)*l+hi,199,m),green=lerp((60+warm)*l+hi,231,m),blue=lerp((53+warm*.7)*l+hi,246,m)
     c.strokeStyle='rgb('+red.toFixed()+','+green.toFixed()+','+blue.toFixed()+')'
     c.lineWidth=(1.5+rng()*2.9)*b+(iceLayer?2:0); c.beginPath();c.moveTo(x,y);c.lineTo(x+d*sin(a),y-d*cos(a));c.stroke()
    }
   }
  }
  twig(0,0,(rng()-.5)*.05,447,11,.96,snow,0)
  c.restore()
 }
 return texture(c)
}
export function createPine(group){
 const rng=random(63243)
 let pos=[],col=[],uv=[],idx=[]
 const atlas=firAtlas(), base=new T.Color()
 function spray(a,outer,y,inner,width,drop,curve,twist,light,snow,skew,tilt=0){
   const n=pos.length/3, steps=5, x=sin(a),z=cos(a)
   for(let j=0;j<=steps;j++){
    let f=j/steps
    for(let side=-1;side<=1;side++){
     const d=lerp(inner,outer,f),h=y+drop*(1-f)-curve*Math.sin(PI*f),l=side*width+skew*f*f
     const off=l*cos(twist+tilt*f)
     pos.push(x*d+z*off,min(6.04-.39*d,h-(.035+width*.145)*abs(side)+l*sin(twist+tilt*f)),z*d-x*off)
     const luma=light*lerp(.27,1.05,f)*(.92+.08*side)
     col.push(luma*.98,luma,luma*(.98+snow*.025))
     uv.push((snow%2+.5+side*.496)*.5,(1-Math.floor(snow/2)+.003+f*.994)*.5)
     if(j&&side<1){let b=n+j*3+side+1;idx.push(b-3,b-2,b,b,b-2,b+1)}
    }
   }
 }
 // Uneven concentric whorls. Curving sprays reach out, then curl upwards at the tips.
 for(let i=0;i<20;i++){
   let p=i/20, elev=.67+5.22*p, radius=edgeRadius(elev),n=Math.round(8+12*pow(1-p,.72))
   for(let j=0;j<n;j++){
    let theta=(j+rng()*.49)/n*TAU+i*2.397, y=elev+(rng()-.46)*(.18+.14*(1-p))+.08*sin(theta*4+i*.7),
    r=radius*(.91+rng()*.17+sin(theta*7+i*1.2)*.034),sz=.28+.84*(1-p), w=sz*(.47+rng()*.17),drop=sz*(.7+rng()*.38)
    let lights=.79+rng()*.45,ice=rng(),s=ice<.19?3:ice<.39?2:ice<.68?1:0
    spray(theta,r,y,.14*r,w,drop*.9,.22*sz,(rng()-.5)*.65,lights*.92,s,(rng()-.5)*.35*sz)
    for(let sign of [-1,1]){
     let style=rng();
     spray(theta+sign*(.048+rng()*.085),r*(.88+rng()*.12),y+.06+rng()*.19,r*.34,w*.68,drop*.71,.2*sz,sign*(.90+rng()*.58),lights,style<.07?3:style<.34?2:1,sign*sz*rng()*.22,-sign*.44)
    }
    if(rng()<.81) spray(theta+(rng()-.5)*.19,r*(.88+rng()*.09),y+.09,r*.37,w*.57,sz*.69,.22*sz,rng()*1.4-.7,lights*1.04,rng()<.49?2:0,(rng()-.5)*sz*.2)
   }
 }
 // Drooping secondary growth fills gaps left between the main tiers.
 for(let i=0;i<19;i++){
   let p=i/19,h=.62+5.05*p,r=edgeRadius(h),n=Math.floor(r*7+9)
   for(let j=0;j<n;j++){
     let a=(j+.5*rng())*TAU/n+i*1.41,y=h+(rng()-.55)*.27,s=.32+.85*(1-p),d=r*(.865+rng()*.15)
     let shade=.68+rng()*.49
     spray(a,d,y,r*.57,.45*s,.94*s,.11*s,(rng()-.5)*.8,shade,rng()<.6?1:2,(rng()-.5)*.42*s)
     spray(a+.083,d*.858,y+.04,r*.62,.55*s,1.08*s,.045*s,(rng()-.5)*.84,shade*.74,1,(rng()-.38)*.63*s)
     spray(a-.05,d*.848,y-.041,r*.66,.44*s,.84*s,.095*s,(rng()-.43)*.78,shade*.87,0,(rng()-.45)*.55*s)
   }
 }
 for(let j=0;j<31;j++){
   let y=5.63+j/31*.46
   spray(j*2.39,edgeRadius(y)*1.13,y,.013,.19-.002*j,-.36,-.064,j*.75,1.3,j%3,0)
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 for(let [name,arr,stride] of [['position',pos,3],['color',col,3],['uv',uv,2]]) g.setAttribute(name,new T.Float32BufferAttribute(arr,stride))
 const mat=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,alphaTest:.31,vertexColors:true})
 const branches=new T.Mesh(g,mat);group.add(branches)
 const core=new T.Mesh(new T.ConeGeometry(1.04,4.94,32),new T.MeshBasicMaterial({color:0x09271e}))
 core.position.y=3.32;group.add(core)
 const trunk=new T.Mesh(new T.CylinderGeometry(.16,.25,1.45,24),new T.MeshLambertMaterial({color:0x603924}))
 trunk.position.y=.71;group.add(trunk)
 return {mat}
}
