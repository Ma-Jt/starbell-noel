import * as T from 'three'
import {TAU,PI,clamp,lerp,random,sin,cos,max,min,pow,abs,canvas,texture,glowMap,glow,starPath} from './utils.js'
import {edgeRadius} from './pine.js'
export const themes=[
 {name:"烛光鎏金",colors:[0xffae44,0xffdd85,0xffac36,0xffedaa,0xffc768,0xff8727,0xffb844],glow:"#ffc77a",snow:0,pick:[0,1,0,2,3,0,1,1,4,0,2,1,0]},
 {name:"冰湖月色",colors:[0x81afff,0x4ce4ff,0xb5d8ff,0x6fb6ff,0x58f1ec,0xb09bff,0xc9eeff],glow:"#9ee8ff",snow:1,pick:[2,3,3,2,3,5,1,2,3,3,2,2]},
 {name:"莓果糖霜",colors:[0xf53052,0xff739f,0xfca7a7,0xff5041,0xffb078,0xffd4bf,0xf63785],glow:"#ff9caf",snow:0,pick:[0,4,2,4,0,2,1,4,4,2,0,2]},
 {name:"极光派对",colors:[0xff3555,0x45feb9,0xff9e37,0x3a8aff,0xfa50ca,0x87ff7f,0xffcf37],glow:"#80ffeb",snow:0,pick:[0,2,4,5,1,0,3,1,4,0,3,1]}
]
export const starY=6.34
export function createStar(group){
 let pivot=new T.Group(),star=new T.Group()
 group.add(pivot);pivot.position.y=starY;pivot.add(star);
 let pts=[],cols=[],rand=random(23432),ct=new T.Color()
 const vec=(i,e,z)=>[sin(PI*.2*i)*e,cos(PI*.2*i)*e,z]
 const poly=(a,b,c,...colors)=>{pts.push(...a,...b,...c); for(let i=0;i<3;i++){let rgb=ct.set(colors[i]||colors[0]);cols.push(rgb.r,rgb.g,rgb.b)}}
 const outer=(i,s=1,z=0)=>vec(i,(i%2?.234:.493)*s,z)
 for(let i=0;i<10;i++){
  const a=outer(i),b=outer(i+1),c=outer(i,.88,.036),d=outer(i+1,.88,.036)
  poly(a,b,c,0xffe282,0xfffaf2,0xffb02b);poly(c,d,b,0xffb935,0xffeef4,0xfff4b5)
  poly(c,d,[0,0,.212],i%2?0xda6508:0xffdd4b,i%2?0xffbb17:0xfffbac, i%2?0xffce4d:0xffffe2)
  poly(a,b,[0,0,-.21],0xffdd65,0xffcf37,0xfff3ac)
  poly(outer(i,1,.006),outer(i+1,1,.006),outer(i+1,.966,.022),0xffffd0)
  poly(outer(i,1,.006),outer(i,.966,.022),outer(i+1,.966,.022),0xfffee2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 star.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
 let map=glowMap()
 const g=glow(pivot,map,0xffa525,.72,3.4,0,0,-.23)
 const flare=glow(pivot,map,0xffd037,.42,1.28,0,0,.218)
 const w=canvas(512);w.translate(256,256)
 for(let i=0;i<77;i++){
   w.rotate(TAU/77)
   let r=48+rand()*164
   let grd=w.createLinearGradient(0,0,r,0);grd.addColorStop(0,'#fff4b9c0');grd.addColorStop(1,'#ffe17a00')
   w.fillStyle=grd;w.beginPath();w.moveTo(0,-4);w.lineTo(r,0);w.lineTo(0,4);w.fill()
 }
 for(let j=0;j<5;j++){
   w.rotate(TAU/5)
   const l=w.createLinearGradient(0,0,0,-255)
   l.addColorStop(0,'#ffffe2ff');l.addColorStop(.45,'#fff6b49a');l.addColorStop(1,'#ffcb5400')
   w.fillStyle=l;starPath(w,0,0,220,.013,4);w.fill()
 }
 const rays=glow(pivot,texture(w),0xffcf66,.56,2.32,0,0,-.18)
 const sparkle=canvas(128);sparkle.fillStyle='#fff8d9';starPath(sparkle,64,64,64,.105,4);sparkle.fill()
 const st=glow(star,texture(sparkle),0xfffcda,1,.32,.43,.14,.046)
 let spin=0
 return {pivot,flash:()=>spin=1,update(t,dt){
   spin=max(0,spin-dt*.65)
   let a=sin(t*1.89)*.5+.5
   star.rotation.y=sin(t*1.35)*.23+pow(spin,2)*TAU
   pivot.scale.setScalar(1+.016*a+.23*sin(PI*spin))
   rays.material.rotation=.1*sin(t*.58)+2*spin;rays.material.opacity=.22+.18*a+spin
   st.scale.setScalar(.024+.235*pow((1+sin(4*t))*.5,3)); st.material.rotation=t*.43
   g.material.opacity=.83+.13*a+.5*spin;flare.material.opacity=.26+.15*a+.4*spin
 }}
}

// A continuous swag with a brass filament, pearls at each fold and tiny warm lamps.
// Vertex animation draws every lit bulb off the tree towards the user's fist.
export function createLights(group){
 const rng=random(425940)
 const P=[],S=[],C=[],K=[],wirePoints=[],pearl=[],sphere=new T.SphereGeometry(1,7,5)
 function add(x,y,z,r,k,h){
   P.push(x,y,z);S.push(r,rng()*TAU,.18+.82*rng());C.push(1,1,1);K.push(k)
   if(h)pearl.push([x,y,z,h])
 }
 function curve(t){
   let a=t*TAU*6.35+.35
   let height=5.915-4.963*t, w=.075+.128*t
   let y=height - w*sin(a*3.54+1)+.013*cos(a*7.1+height)-.037*cos(a*1.73)
   let r=edgeRadius(y)+.036+.024*cos(a*3-1)
   return new T.Vector3(sin(a)*r,y,cos(a)*r)
 }
 let d=100, prev=null,progress=0
 for(let j=0;j<=1420;j++){
   let v=curve(j/1420)
   wirePoints.push(v)
   if(prev) d+=v.distanceTo(prev)
   prev=v
   if(d>.11){let size=progress++%4==0?.56:.405
     add(...v.toArray(),size*(.81+rng()*.35),Math.floor(rng()*7),size*.045)
     d=0
   }
 }
 for(let j=0;j<960;j++){
   let p=sqrt(rng()), y=6.02-p*5.325,a=rng()*TAU,d=edgeRadius(y)*(.78+rng()*.244)
   let r=.13+.34*pow(rng(),2.25)
   add(sin(a)*d,y,cos(a)*d,r,Math.floor(7*rng()),r>.45?.025:0)
 }
 function sqrt(x){return Math.sqrt(x)}
 const wire=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(wirePoints),810,.006,4,false),new T.MeshBasicMaterial({color:0xa77032}));group.add(wire)
 const bulbs=new T.InstancedMesh(sphere,new T.MeshBasicMaterial({color:0xffef99}),pearl.length)
 let m=new T.Matrix4()
 for(let i=0;i<pearl.length;i++){
   let [x,y,z,r]=pearl[i];bulbs.setMatrixAt(i,m.makeScale(r,r*1.03,r).setPosition(x,y,z))
 }
 group.add(bulbs)
 const geo=new T.BufferGeometry()
 for(let [name,buf] of [['position',P],['seed',S],['tint',C]])geo.setAttribute(name,new T.Float32BufferAttribute(buf,3))
 const uni={uT:{value:0},uFactor:{value:1},uCollect:{value:0},uHand:{value:new T.Vector3(0,3.1,3)},uWave:{value:-20},uP:{value:new T.Vector3()}}
 const mat=new T.ShaderMaterial({
   uniforms:uni,transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 tint,seed;
   uniform float uT,uFactor,uCollect,uWave;uniform vec3 uHand,uP;
   varying vec3 vColor; varying vec3 vData;
   void main(){
     float s=seed.y;
     float f=smoothstep(seed.z*.19,.77+seed.z*.23,uCollect);
     vec3 p=position;
     float az=s*8.0+uT*(.64+seed.z*.55);
     float ring=sqrt(max(0.,1.-pow(abs(seed.z-.59)*2.41,2.)));
     vec3 q=vec3(sin(az)*ring,(seed.z-.59)*2.45,cos(az)*ring);
     p=mix(p,uHand+q*(.56+.085*cos(uT*3.8+s)),f);
     p.x+=sin(f*3.14159)*1.26*sin(az+s);
     p.y+=sin(f*3.14159)*1.66*cos(az+s);
     vec4 mv=modelViewMatrix*vec4(p,1.);
     float tw=.72+.22*sin(uT*(1.8+seed.z*2.7)+s)+.11*sin(uT*1.57+s*7.12);
     float wave=1.-smoothstep(0.,1.35,abs(distance(position,uP)-uWave));
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(seed.x*uFactor*projectionMatrix[1][1]/(-mv.z)*(.83+tw*.28+wave*.91-.36*f),1.,142.);
     vData=vec3(tw+wave*.58,seed.x,seed.z);
     vColor=tint*tint;
   }`,
   fragmentShader:`varying vec3 vColor,vData;
   void main(){
     vec2 p=2.*gl_PointCoord-1.;
     float d=length(p);
     if(d>1.) discard;
     float a=.38*pow(max(1.-d,0.),3.4)+.72*exp(-d*10.);
     float b=1.0-smoothstep(.052,.135,d);
     float c=vData.y>.47 ? max(0.,vData.x-.68)*pow(1.-d,3.)*(exp(-abs(p.x*p.y)*220.)) : 0.;
     vec3 rgb=(vColor*(a*1.14+c)+mix(vColor,vec3(1.,1.,.96),.84)*b)*vData.x;
     gl_FragColor=vec4(rgb,min(1.,max(max(rgb.r,rgb.g),rgb.b)));
   }`,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor
 })
 const lights=new T.Points(geo,mat);group.add(lights);lights.frustumCulled=false
 let to=new Float32Array(C.length),blend=1,collect=0,x=new T.Color()
 function theme(id=0){
   let colors=themes[id].colors
   for(let i=0;i<K.length;i++){
     x.set(colors[K[i]]).convertLinearToSRGB()
     to.set([x.r,x.g,x.b],3*i)
   }
   bulbs.material.color.set(colors[1]).lerp(new T.Color(0xffffff),.42)
   blend=1
 }
 theme();geo.attributes.tint.array.set(to)
 return {raw:{P,S,K,uni},theme,wave(pt){uni.uP.value.copy(pt||new T.Vector3(0,6.4,0));uni.uWave.value=0},update(t,dt,height,grip){
   uni.uFactor.value=height*.5;uni.uT.value=t; if(uni.uWave.value>=0)uni.uWave.value+=dt*4.4
   collect=lerp(collect,grip?1:0,1-Math.exp(-dt*3.8))
   uni.uCollect.value=collect;bulbs.visible=collect<.25;wire.visible=collect<.77
   if(grip)uni.uHand.value.lerp(grip,1-Math.exp(-dt*9))
   if(blend>0){
     let attr=geo.attributes.tint
     blend=max(0,blend-dt)
     for(let i=0;i<C.length;i++)attr.array[i]=lerp(attr.array[i],to[i],blend>0?clamp(dt*5):1)
     attr.needsUpdate=true
   }
 }}
}
