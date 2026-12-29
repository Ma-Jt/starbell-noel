// A tiny collection of hand-shaped, instanced Christmas ornaments.
// All dimensions below are in local ornament units, +Z facing the viewer.
import * as THREE from 'three'

const PI = Math.PI, TAU = PI*2, {sin,cos} = Math
const GOLD=0, RED=1, LEAF=2, ICE=3, BRONZE=4, SPHERE=5, BELL=6,
      CANE=7, SILK=8, COOKIE=9, FIRE=10, GLASS=11, CAP=12, KNOT=13
const HOOK=.738

// Preserve indexed geometry and a per-part finish in one draw per ornament type.
class Parts {
  p=[]; n=[]; uv=[]; m=[]; ix=[]
  add(m,g) {
    const start=this.m.length, a=g.attributes
    if(!a.normal)g.computeVertexNormals()
    this.p.push(...a.position.array)
    this.n.push(...a.normal.array)
    if(a.uv)this.uv.push(...a.uv.array)
    for(let i=0;i<a.position.count;i++) {
      this.m.push(m)
      if(!a.uv)this.uv.push(0,0)
    }
    if(g.index)for(const i of g.index.array)this.ix.push(start+i)
    else for(let i=0;i<a.position.count;i++)this.ix.push(start+i)
    g.dispose()
  }
  result() {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3))
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2))
    g.setAttribute('finish',new THREE.Float32BufferAttribute(this.m,1))
    g.setIndex(this.ix)
    return g
  }
  oval(m,x,y,z,a,b=a,c=a,tilt=0,s=8,h=5) {
    this.add(m,new THREE.SphereGeometry(1,s,h).scale(a,b,c).rotateZ(tilt).translate(x,y,z))
  }
  rod(m,from,to,r,s=6) {
    const a=new THREE.Vector3(...from), b=new THREE.Vector3(...to)
    const center=a.clone().lerp(b,.5)
    const rot=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())
    this.add(m,new THREE.CylinderGeometry(r,r,a.distanceTo(b),s,1,true)
      .applyQuaternion(rot).translate(...center))
  }
  lathe(m,points,s=20) {
    this.add(m,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),s))
  }
  surface(m,nx,ny,sample,flat=false) {
    const p=[],u=[],i=[],w=nx+1
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++) {
      const a=x/nx,b=y/ny, v=sample(a,b,x,y)
      p.push(v[0],v[1],v[2])
      u.push(v[3]??a,v[4]??b)
      if(x&&y) {
        const h=y*w+x
        i.push(h-w-1,h-w,h-1,h-1,h-w,h)
      }
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2))
    g.setIndex(i)
    this.add(m,flat?g.toNonIndexed():g)
  }
  hanger(y,x=0) {
    this.add(GOLD,new THREE.TorusGeometry(.046,.011,5,12).translate(x,y+.035,0))
    this.rod(GOLD,[x,y+.066,0],[0,HOOK,0],.0065,5)
  }
  holly(x,y,z,k=1) {
    for(const d of [-1,1])this.oval(LEAF,x+d*.103*k,y+.041*k,z,.129*k,.058*k,.026*k,d*.55,7,4)
    for(const [a,b] of [[-.046,0],[.044,-.012],[0,.062]])this.oval(RED,x+a*k,y+b*k,z+.035*k,.049*k,.049*k,.049*k,0,7,4)
  }
}

function bauble(g) {
  g.oval(SPHERE,0,-.027,0,.46,.46,.46,0,24,16)
  g.lathe(CAP,[[.11,.413],[.12,.427],[.107,.437],[.103,.497],[.087,.515],[.001,.518]],18)
  g.hanger(.512)
}

function bell(g) {
  g.lathe(BELL,[[.01,-.21],[.29,-.288],[.375,-.368],[.403,-.364],[.414,-.344],[.408,-.314],
    [.362,-.301],[.306,-.222],[.27,-.11],[.253,.14],[.233,.231],[.185,.305],
    [.109,.359],[.058,.369],[.045,.412],[.002,.418]],20)
  g.rod(BRONZE,[0,-.16,0],[0,-.4,0],.035)
  g.oval(GOLD,0,-.396,0,.103,.1,.103,0,12,7)
  g.holly(0,.281,.207,1.17)
  g.hanger(.411)
}

function candy(g) {
  // Each ring stores center, tangent, radius and arc length. Arc-length UVs
  // keep the peppermint stripe width constant all the way around the bend.
  const rings=[], r=.168, thick=.076, a=-.21, stem=.666, tail=.133
  for(let i=0;i<=3;i++) {
    const t=(i/3-1)*PI*.5
    rings.push([-.116,-.401+sin(t)*thick,0,thick*cos(t),thick*sin(t)])
  }
  for(let i=0;i<=15;i++) {
    const t=PI*i/15
    rings.push([-.116+r*(1-cos(t)),-.401+stem+r*sin(t),t,thick,stem+t*r])
  }
  for(let i=0;i<=3;i++) {
    const t=i*PI/6
    rings.push([-.116+2*r,-.401+stem-tail-sin(t)*thick,PI,thick*cos(t),stem+PI*r+tail+thick*sin(t)])
  }
  g.surface(CANE,12,rings.length-1,(u,v,i,j)=>{
    const [x,y,t,b,s]=rings[j],o=b*cos(TAU*u)
    const X=x+cos(t)*o,Y=y-sin(t)*o
    return [X*cos(a)-Y*sin(a),X*sin(a)+Y*cos(a),b*sin(TAU*u),u,s]
  })
  g.holly(-.108,.038,.084,.78)
  g.rod(GOLD,[.139,.46,0],[.139,HOOK,0],.007)
}

function flake(g) {
  for(let i=0;i<6;i++) {
    const a=i*PI/3
    const blade=(x,y,u,v,w,h,m=ICE,z=0)=>{
      const length=Math.hypot(u-x,v-y),dx=(u-x)/length,dy=(v-y)/length
      g.surface(m,4,1,(s,t)=>{
        const b=cos(TAU*s)*(t?h:w), X=x+(u-x)*t+dy*b,Y=y+(v-y)*t-dx*b
        return [X*cos(a)-Y*sin(a),X*sin(a)+Y*cos(a),z+sin(TAU*s)*w*.58]
      },true)
    }
    blade(0,.025,0,.452,.037,.024)
    for(const d of [-1,1]) {
      blade(0,.216,d*.13,.333,.029,.002)
      blade(0,.311,d*.092,.405,.022,.001)
      blade(0,.163,d*.132,.077,.019,.016,GOLD,.018)
      blade(0,.085,d*.114,.202,.018,.012,ICE,-.004)
    }
    g.add(ICE,new THREE.OctahedronGeometry(.056).scale(.71,1,.55).translate(0,.44,0).rotateZ(a))
  }
  g.add(GOLD,new THREE.CylinderGeometry(.122,.128,.056,6).rotateX(PI/2))
  g.add(GLASS,new THREE.OctahedronGeometry(.1,1).translate(0,0,.042))
  g.hanger(.474)
}

function bow(g) {
  for(const d of [-1,1]) {
    // Curved silk loop with a pinched pleat close to the knot.
    g.surface(SILK,10,20,(u,v)=>{
      const t=v*TAU, f=.5-.5*cos(t), w=2*u-1
      const bend=sin(t),fold=sin(w*5.7+f*1.5)
      return [d*(.041+.409*f+.044*w*f+.047*w*w*bend),
              .046+.087*f+w*(.061+.137*f)+.043*bend+.011*sin(2*t)*w,
              -.032+.143*bend-.042*w*w+.054*fold*(1-.81*f),u,v]
    })
    g.surface(SILK,8,10,(u,v)=>{
      const w=u*2-1
      return [d*(.024+v*.23+w*(.065+.046*v)-.036*sin(v*TAU)),
              .023-v*(.43-.085*(1-Math.abs(w)))+.053*v*w,
              -.043+.06*sin(5.6*v+.7*w)+.015*sin(w*5+v),u,v]
    })
  }
  g.surface(KNOT,12,8,(u,v)=>{
    const s=sin(PI*v),a=TAU*u
    return [(.085+.009*cos(6*v))*sin(a)*Math.pow(s,.54),
            .052-.099*cos(PI*v)+.012*sin(a),.093+.071*cos(a)*Math.pow(s,.48)]
  })
  g.rod(GOLD,[0,.097,-.035],[0,HOOK,0],.008)
}

function ginger(g) {
  const s=new THREE.Shape()
  s.moveTo(-.138,.15)
  s.bezierCurveTo(-.30,.336,-.184,.51,0,.51)
  s.bezierCurveTo(.184,.51,.30,.336,.138,.15)
  s.quadraticCurveTo(.128,.128,.17,.13)
  s.lineTo(.319,.14)
  s.bezierCurveTo(.475,.14,.488,-.044,.348,-.069)
  s.lineTo(.21,-.089)
  s.quadraticCurveTo(.152,-.095,.197,-.161)
  s.lineTo(.303,-.338)
  s.bezierCurveTo(.393,-.476,.179,-.577,.097,-.44)
  s.lineTo(.028,-.328)
  s.quadraticCurveTo(0,-.29,-.028,-.328)
  s.lineTo(-.097,-.44)
  s.bezierCurveTo(-.179,-.577,-.393,-.476,-.303,-.338)
  s.lineTo(-.197,-.161)
  s.quadraticCurveTo(-.152,-.095,-.21,-.089)
  s.lineTo(-.348,-.069)
  s.bezierCurveTo(-.488,-.044,-.475,.14,-.319,.14)
  s.lineTo(-.17,.13)
  s.quadraticCurveTo(-.128,.128,-.138,.15)
  const cookie=new THREE.ExtrudeGeometry(s,{depth:.083,bevelSegments:2,bevelSize:.019,
    bevelThickness:.023,curveSegments:7})
  g.add(COOKIE,cookie.translate(0,0,-.0415))
  for(const k of [-1,1])g.oval(RED,k*.069,.113,.082,.076,.044,.027,k*.21)
  g.oval(GOLD,0,.11,.103,.033,.033,.024)
  for(let j=0;j<2;j++)g.oval(j?LEAF:RED,0,-.022-.136*j,.07,.046,.046,.026)
  g.hanger(.519)
}

function lantern(g) {
  g.lathe(BRONZE,[[0,-.456],[.22,-.456],[.253,-.417],[.222,-.371],
    [.218,-.336],[.255,-.304],[.253,-.275],[0,-.274]],12)
  g.lathe(GOLD,[[.002,.202],[.332,.202],[.339,.231],[.283,.258],
    [.136,.365],[.10,.418],[.103,.458],[.001,.462]],12)
  g.lathe(RED,[[.224,-.379],[.221,-.339]],12)
  const R=.248
  // A faceted glowing glass insert behind an antique brass lattice.
  g.surface(FIRE,6,1,(u,v)=>[sin(TAU*u+PI/6)*(R+.024*v),-.275+.49*v,
    cos(TAU*u+PI/6)*(R+.024*v)],true)
  for(let i=0;i<6;i++){
    const a=i*PI/3+PI/6, b=a+PI/3
    const at=(t,y,r)=>[sin(t)*r,y,cos(t)*r]
    const lo=at(a,-.282,R),hi=at(a,.222,R+.025)
    g.rod(BRONZE,lo,hi,.025,6)
    g.rod(GOLD,lo,at(b,.217,R+.041),.01,4)
    g.rod(GOLD,hi,at(b,-.28,R+.014),.01,4)
  }
  g.hanger(.46)
}

const builders={ball:bauble,bell,candy,flake,bow,ginger,lantern}

// Mipmapped enamel masks. One strip per finish, plus the cookie's piped icing.
function enamelAtlas() {
  const c=document.createElement('canvas');c.width=c.height=1024
  const ctx=c.getContext('2d')
  ctx.fillStyle='black';ctx.fillRect(0,0,1024,1024)
  ctx.fillStyle=ctx.strokeStyle='white';ctx.lineCap=ctx.lineJoin='round'
  const dot=(x,y,r,color='white')=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=color;ctx.fill()
  }
  const star=(x,y,a,b,n=4)=>{
    ctx.beginPath()
    for(let i=0;i<=n*2;i++){
      const r=i%2?b:a,t=PI*i/n
      ctx.lineTo(x+sin(t)*r,y+cos(t)*r)
    }
    ctx.fillStyle='white';ctx.fill()
  }
  function line(w,pts,color='white') {
    ctx.lineWidth=w;ctx.strokeStyle=color;ctx.beginPath()
    for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
    ctx.stroke()
  }
  for(let k=0;k<6;k++){
    ctx.save();ctx.translate(0,128*k)
    ctx.beginPath();ctx.rect(0,0,1024,128);ctx.clip()
    for(let i=0;i<=8;i++){
      const x=i*128
      if(!k) {
        star(x,61,30,6)
        star(x+34,41,9,3)
        star(x+63,72,18,5)
        star(x+100,79,7,2)
        dot(x+29,93,3);dot(x+75,29,4)
      } else if(k===1) {
        for(let m=-1;m<=1;m+=2){
          line(4,[x-64,64,x,64+m*38,x+64,64])
          for(let j=0;j<8;j++)dot(x+j*16,64+m*48,2.5)
        }
        star(x,64,22,6,4);dot(x+64,64,7)
      } else if(k===2) {
        for(let m=0;m<2;m++){
          const px=x+m*58,r=m?.57:1
          for(let j=0;j<3;j++){
            const y=98-r*(46-j*19),h=(18+j*6)*r
            ctx.beginPath();ctx.moveTo(px,y-25*r);ctx.lineTo(px+h,y+8*r);ctx.lineTo(px-h,y+8*r);ctx.fill()
          }
          line(6,[px,88,px,107])
        }
        star(x+49,38,15,4)
        dot(x+98,59,3);dot(x+19,17,2)
      } else if(k===3) {
        ctx.save();ctx.translate(x,64)
        for(let j=0;j<6;j++){
          ctx.rotate(PI/3)
          line(5,[0,0,0,-41]);line(4,[-10,-34,0,-22,10,-34])
        }
        ctx.restore();star(x+64,64,16,4);dot(x+55,34,3)
      } else if(k===4) {
        star(x,43,24,11,5)
        star(x+64,84,22,9,5)
        for(let j=0;j<16;j++)dot(x+j*8,64+15*cos(j*PI/8),2.4)
      } else {
        line(4.5,[x-64,37,x-32,75,x,37,x+32,75,x+64,37])
        star(x,74,17,5,4);star(x+64,74,17,5,4)
        for(let j=0;j<8;j++)dot(x+j*16,104,2)
      }
    }
    if(k===1||k===5)for(const y of [14,114])line(k===1?3:6,[0,y,1024,y])
    if(k===2)line(6,[0,105,1024,105])
    ctx.restore()
  }
  // Cookie icing and baked edge. Coordinates match the local silhouette.
  ctx.save();ctx.translate(128,896);ctx.scale(220,-220)
  ctx.fillStyle='#d48138';ctx.fillRect(-.59,-.59,1.18,1.18)
  const icing='#fff6df', choco='#461e13'
  for(const d of [-1,1]){
    ctx.save();ctx.scale(d,1)
    dot(.082,.341,.027,choco);dot(.075,.349,.008)
    dot(.136,.279,.027,'#ff6952')
    line(.028,[.286,.163,.317,.113,.276,.05,.314,.003,.277,-.077],icing)
    line(.027,[.066,-.407,.142,-.4,.154,-.337,.222,-.356,.264,-.298,.325,-.302],icing)
    ctx.restore()
  }
  ctx.beginPath();ctx.lineWidth=.021;ctx.strokeStyle=icing
  ctx.arc(0,.312,.087,PI*1.17,PI*1.83);ctx.stroke()
  ctx.beginPath();ctx.lineWidth=.018;ctx.strokeStyle=icing
  ctx.arc(0,.313,.187,PI*.16,PI*.84);ctx.stroke()
  ctx.restore()
  const t=new THREE.CanvasTexture(c)
  t.flipY=false;t.anisotropy=4
  return t
}

const vert=/*glsl*/`
attribute float finish;
attribute vec3 style;
varying vec3 n, v, p, look;
varying vec2 st;
varying float m;
void main(){
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
  n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  v=-mv.xyz;
  p=position;
  m=finish;
  st=uv;
  look=style;
  gl_Position=projectionMatrix*mv;
}`

const frag=/*glsl*/`
varying vec3 n,v,p,look;
varying vec2 st;
varying float m;
uniform sampler2D enamel;
uniform float seconds;
const vec3 gold=vec3(1.,.496,.086);
const vec3 red=vec3(.77,.014,.026);
const vec3 pearl=vec3(.759,.741,.707);
const vec3 ice=vec3(.65,.881,1.);

float gleam(vec3 r,vec3 dir,float w){vec3 q=r-dir;return exp(-w*dot(q,q));}
float stripe(float edge,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(edge));}
void main(){
  float style=look.x;
  vec3 N=normalize(n),V=normalize(v);
  if(dot(N,V)<0.)N=-N;
  vec3 R=reflect(-V,N);
  float facing=clamp(dot(N,V),0.,1.);
  vec3 base=gold;
  float gloss=1.;
  float metal=.9;
  float warmth=0.;
  vec3 emit=vec3(0.);
  int id=int(m+.5);
  if(id==1)base=red;
  if(id==2)base=vec3(.007,.29,.085);
  if(id==3){base=ice;emit=base*.2;}
  if(id==4)base=vec3(.313,.11,.017);
  if(id==5){
    // Gold foil on lacquer, with a separate equatorial mask for each colour.
    base=style<.5?red:style<1.5?gold:style<2.5?pearl:
      style<3.5?vec3(.008,.345,.51):style<4.5?vec3(.72,.014,.153):vec3(.01,.333,.133);
    if(style<.5||style>2.5)metal=.71;
    float y=.5+(0.5-st.y)*3.6;
    float u=fract(st.x+.244+look.z*.032);
    float pattern=style;
    if(style<.5&&look.z>3.93)pattern=look.z>5.14?5.:3.;
    if(style>.5&&style<1.5&&look.z>3.21)pattern=look.z>4.72?0.:2.;
    float art=texture2D(enamel,vec2(u,(pattern+clamp(y,.01,.99))*.125)).r;
    art*=1.-smoothstep(.47,.5,abs(y-.5));
    vec3 foil=(style>2.5&&style<3.5)?ice:((style>.5&&style<1.5)?pearl:gold);
    base=mix(base,foil,art);
    emit=foil*art*.38;
    warmth=.068;
  }
  if(id==6) {
    float a=abs(atan(p.x,p.z))*5.;
    float y=p.y,aa=max(.0001, fwidth(y)*.7);
    float ribbon=stripe(y+.138,.053,aa);
    float diamond=1.-smoothstep(.7,1.35,abs(sin(a))+abs(y+.138)*28.);
    base=mix(gold,red,ribbon*(1.-diamond));
    base+=vec3(.45,.32,.2)*(stripe(y+.219,.007,aa)+stripe(y+.069,.007,aa));
    if(y<-.23&&length(p.xz)<.28)base*=.27;
  }
  if(id==7){
    float a=st.y*5.25+st.x,aa=min(.16,max(.005,fwidth(a)*.55));
    float tint=stripe(fract(a)-.5,.20,aa)+stripe(fract(a+.33)-.5,.039,aa);
    base=mix(vec3(1.,.93,.819),red,min(1.,tint));
    metal=.2;gloss=.85;
  }
  if(id==8||id==13) {
    float border=1.-smoothstep(.026,.066,min(st.x,1.-st.x));
    if(id==13)border=.0;
    base=mix(vec3(.72,.004,.019),gold,border);
    metal=.10+.57*border;gloss=.21+.66*border;
    emit=base*.049;
  }
  if(id==9){
    vec3 biscuit=texture2D(enamel,vec2(.125,.875)+vec2(p.x,-p.y)*.21484375).rgb;
    base=biscuit*biscuit*mix(.56,1.,smoothstep(.028,.062,abs(p.z)));
    metal=.0;gloss=.035;emit=base*.12;
    base*=.91+.075*sin(dot(p,vec3(186.,107.,50.)))*cos(p.y*235.)+.049*cos(dot(p,vec3(-264.,245.,12.)));
  }
  if(id==10){
    float fire=.93+.04*sin(seconds*6.+look.z)+.03*sin(seconds*14.);
    float heart=1.-smoothstep(.04,.37,length(vec2(p.x,p.y+.062)));
    base=vec3(.3,.05,.006);
    gloss=.1;emit=fire*mix(vec3(1.,.278,.006),vec3(1.93,1.59,.633),heart);
  }
  if(id==11){base=vec3(.048,.702,1.);emit=base*.25;}
  if(id==12){base=gold*(.794+.192*cos(100.53*st.x));}
  // Reflections of the cold winter sky, distant windows and a second row
  // of fairy lights. These stay in view space as the decoration turns.
  float D=max(dot(N,vec3(-.529,.599,.602)),0.);
  float B=max(dot(N,vec3(.642,.686,-.32)),0.);
  float rim=pow(1.-facing,3.);
  float ground=1.-smoothstep(-.82,-.12,R.y);
  float skyline=.16+.07*sin(R.x*9.)+.023*sin(R.x*49.);
  float sky=smoothstep(skyline-.05,skyline+.13,R.y);
  vec3 ambient=mix(vec3(.088,.061,.054),vec3(.89,1.,1.13),sky);
  ambient+=ground*vec3(.615,.5,.478);
  ambient+=vec3(1.36,.828,.329)*gleam(R,vec3(.76,-.38,.55),18.);
  ambient+=vec3(1.14,.809,.44)*gleam(R,vec3(-.79,-.45,.408),34.);
  ambient+=vec3(.331,.614,1.4)*gleam(R,vec3(.86,.425,-.25),12.);
  if(id==5){
    // A dark treeline and a ribbon of little windows mirrored in each ball.
    float horizon=.3+.087*sin(8.*R.x)+.05*cos(21.*R.x);
    float forest=smoothstep(horizon-.10,horizon+.11,R.y);
    ambient*=.66+.32*forest;
    float glints=
      .51*gleam(R,vec3(-.441,-.558,.703),395.)
      +.79*gleam(R,vec3(-.297,-.637,.712),193.)
      +.47*gleam(R,vec3(.16,-.61,.774),244.)
      +.25*gleam(R,vec3(.278,-.585,.763),367.)
      +.82*gleam(R,vec3(.61,-.378,.694),258.);
    emit+=vec3(1.,.69,.267)*glints;
  }
  vec3 color=base*mix(vec3(.25+.87*D+.265*B),ambient+.255*D,metal);
  color+=base*warmth+emit+gloss*rim*vec3(.32,.401,.57);
  vec3 lamps=vec3(1.,.867,.673)*
    (1.94*gleam(R,vec3(-.496,.612,.615),53.)
    +.92*gleam(R,vec3(-.73,.51,.447),173.)
    +.88*gleam(R,vec3(.75,-.386,.534),178.)
    +.68*gleam(R,vec3(-.79,-.441,.41),228.));
  lamps+=vec3(.67,.834,1.)*(.88*gleam(R,vec3(.866,.44,-.238),35.)+.17*B);
  if(id==5) {
    // Broad curved softbox and its narrow rim.
    float side=1.-smoothstep(.028,.093,abs(R.x+.647-.173*R.y));
    float bright=smoothstep(.48,.671,R.y)*(1.-smoothstep(.72,.94,R.y))*smoothstep(.26,.48,R.z);
    lamps+=side*bright*vec3(.41,.371,.328);
    lamps+=gleam(R,vec3(-.228,.739,.629),88.)*vec3(.48,.421,.36);
  }
  color+=lamps*gloss;
  color+=look.y*(.22+.77*gleam(R,vec3(.1,.45,.884),5.))*vec3(1.,.784,.374);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const haloVert=/*glsl*/`
varying vec2 r;
void main(){
  mat4 mv=modelViewMatrix*instanceMatrix;
  vec4 center=mv*vec4(0.,-.035,0.,1.);
  float size=length(mv[0].xyz);
  center.xy+=position.xy*size*2.13;
  center.z+=size*.285;
  r=uv*2.-1.;
  gl_Position=projectionMatrix*center;
}`
const haloFrag=/*glsl*/`
varying vec2 r;
void main(){
  float q=dot(r,r);
  float density=max(0.,exp(-q*5.54)-.004);
  gl_FragColor=vec4(1.,.337,.041,density*.34);
  #include <colorspace_fragment>
}`

export function createOrnaments(group,source=[]) {
  let capacity=Math.max(128,source.length+16), attrs={},meshes={}
  const items=[],state=[],batches={}
  const mat=new THREE.ShaderMaterial({
    vertexShader:vert,fragmentShader:frag,side:THREE.DoubleSide,
    uniforms:{enamel:{value:enamelAtlas()},seconds:{value:0}}
  })
  const glow=new THREE.ShaderMaterial({
    vertexShader:haloVert,fragmentShader:haloFrag,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending
  })
  const kinds=Object.keys(builders)
  function allocate(){
    for(const type of [...kinds,'halo']){
      const old=meshes[type]
      if(old){group.remove(old);old.dispose();old.geometry.dispose()}
      const parts=new Parts()
      if(type!=='halo'){
        builders[type](parts)
        // A short return thread reaches the bough behind the hook.
        const x=type==='candy'?.139:0
        const tie=[[x,HOOK,0],[x,HOOK+.057,-.048],[x,HOOK+.08,-.139],
                   [x,HOOK+.045,-.36],[x,HOOK-.068,-.82]]
        for(let j=1;j<tie.length;j++)parts.rod(BRONZE,tie[j-1],tie[j],.005,4)
      }
      const geom=type==='halo'?new THREE.PlaneGeometry():parts.result()
      if(type!=='halo'){
        const attr=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
        geom.setAttribute('style',attr.setUsage(THREE.DynamicDrawUsage))
        attrs[type]=attr
      }
      const mesh=new THREE.InstancedMesh(geom,type==='halo'?glow:mat,capacity)
      mesh.name='ornament-'+type
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.count=0;mesh.frustumCulled=false
      meshes[type]=mesh;group.add(mesh)
    }
  }
  function set(i,data) {
    if(!Number.isInteger(i)||i<0||!data)return
    if(i>=capacity){capacity=Math.max(capacity*2,i+16);allocate()}
    if(!state[i]){
      state[i]={angle:0,velocity:0,flash:0,hidden:false,phase:(i*2.399+.45)%TAU}
      items[i]={x:0,y:0,z:0,size:.3,angle:0,type:'ball',style:0}
    }
    Object.assign(items[i],data)
    if(!kinds.includes(items[i].type))items[i].type='ball'
  }
  function hide(i,hidden=true){if(state[i])state[i].hidden=Boolean(hidden)}
  function swing(i,power=1) {
    const a=state[i];if(!a)return
    const sign=Math.abs(a.velocity)>.1?Math.sign(a.velocity):cos(a.phase)>.0?1:-1
    a.velocity=Math.max(-10,Math.min(10,a.velocity*.5+power*5.12*sign))
    a.flash=Math.min(1,Math.abs(power))
  }
  const matrix=new THREE.Matrix4(),rot=new THREE.Euler(0,0,0,'YXZ'),offset=new THREE.Vector3()
  const scale=new THREE.Vector3()
  function update(t=0,dt=0){
    mat.uniforms.seconds.value=t
    const h=Math.min(Math.max(0,dt),.075)
    for(const k of kinds)batches[k]=0
    for(let i=0;i<items.length;i++) {
      const item=items[i],motion=state[i]
      if(!item||motion.hidden||!(item.size>0))continue
      const {type,angle,x,y,z,size}=item
      const phase=motion.phase,w=8.2+.78*sin(phase)
      // Exact damped pendulum step. The gold thread's tip never translates.
      if(motion.flash>0||motion.angle!==0||motion.velocity!==0){
        const decay=Math.exp(-2.63*h),a=motion.angle,b=(motion.velocity+2.63*a)/w
        const C=cos(w*h),S=sin(w*h)
        motion.angle=(a*C+b*S)*decay
        motion.velocity=w*(-a*S+b*C)*decay-2.63*motion.angle
        motion.flash*=Math.exp(-3.13*h)
        if(Math.abs(motion.angle)+Math.abs(motion.velocity)+motion.flash<.0002)
          motion.angle=motion.velocity=motion.flash=0
      }
      const sway=.017*sin(1.71*t+phase)+motion.angle
      rot.set(.038*sin(t+phase)+sway*.21,angle+.046*sin(t*.6+phase)+sway*.36,sway)
      matrix.makeRotationFromEuler(rot).scale(scale.setScalar(size))
      offset.setFromMatrixColumn(matrix,1).multiplyScalar(HOOK)
      if(type==='candy'){
        // This hanger attaches above the curved side, away from the center.
        const attach=.139
        offset.x+=attach*(matrix.elements[0]-size*cos(angle))
        offset.y+=attach*matrix.elements[1]
        offset.z+=attach*(matrix.elements[2]+size*sin(angle))
      }
      matrix.setPosition(x-offset.x,y+HOOK*size-offset.y,z-offset.z)
      const j=batches[type]++
      meshes[type].setMatrixAt(j,matrix)
      attrs[type].setXYZ(j,((Math.round(item.style)%6)+6)%6,motion.flash,phase)
      if(type==='lantern')meshes.halo.setMatrixAt(j,matrix)
    }
    for(const k of kinds) {
      const o=meshes[k];o.count=batches[k];o.visible=o.count>0
      if(o.visible)o.instanceMatrix.needsUpdate=attrs[k].needsUpdate=true
    }
    const halo=meshes.halo
    halo.count=batches.lantern;halo.visible=halo.count>0
    if(halo.visible)halo.instanceMatrix.needsUpdate=true
  }
  function dispose(){
    for(const o of Object.values(meshes)){group.remove(o);o.geometry.dispose();o.dispose()}
    mat.uniforms.enamel.value.dispose();mat.dispose();glow.dispose()
  }
  allocate()
  source.forEach((v,i)=>set(i,v))
  update()
  return {items,set,swing,hide,update,dispose}
}
