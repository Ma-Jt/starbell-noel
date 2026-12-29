// Miniature clockwork train and five pop-up presents. Each rigid assembly is one mesh.
import * as THREE from 'three'

const TAU=2*Math.PI, H=Math.PI/2, RAIL=3.25
const gold=0xffcb66, trim=0xb7792d, honey=0xffe69e, cream=0xfff4dc, red=0xe5343d,
      claret=0x922037, pine=0x12604f, ink=0x1d2935, glow=0xffc05e
const clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const v=(...a)=>new THREE.Vector3(...a)
const pack=[
  // x, z, angle, width, depth, height, paper, bow, wrapping pattern
  [-2.38, .78, .35,.74,.63,.77,0xcf2139,0xffd580,0],
  [-1.38,1.98,-.20,.68,.60,.58,0x387898,0xffecb0,1],
  [    0,2.40, .16,.75,.65,.59,0x147863,0xff404d,2],
  [ 1.32,2.04,-.24,.72,.64,.68,0xb02047,0xffdc8e,1],
  [ 2.37, .78,-.34,.74,.61,.78,0xf7c47b,0xd62840,2],
]
const cars=[
  // angle relative to engine, half-length, approximate height
  [0,.53,.70],[-.875/RAIL,.33,.60],[-1.65/RAIL,.41,.65]
]

// Bake small components into vertex-colored geometry without a material group per color.
function builder(){
  const boxGeom=new THREE.BoxGeometry(1,1,1)
  // Soft paper edges and paired twisted satin loops.
  const paperShape=new THREE.BoxGeometry(1,1,1,6,6,6)
  {
    const {position:pt,normal:n}=paperShape.attributes
    const a=v(),core=v(),dir=v()
    for(let i=0;i<pt.count;i++){
      a.fromBufferAttribute(pt,i)
      for(let k of ['x','y','z'])if(Math.abs(a[k])>.3&&Math.abs(a[k])<.49)a[k]=.477*Math.sign(a[k])
      core.copy(a).clampScalar(-.477,.477)
      dir.subVectors(a,core).normalize()
      a.copy(core).addScaledVector(dir,.023)
      pt.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i,dir.x,dir.y,dir.z)
    }
  }
  const loop=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    v(0,.046,0),v(.122,.145,0),v(.225,.177,0),v(.285,.138,0),
    v(.281,.068,0),v(.215,.025,0),v(.149,.012,0),v(.074,.018,0)
  ],true),18,.014,6,true)
  const sphere=new THREE.SphereGeometry(1,10,7)
  const tube=new THREE.CylinderGeometry(1,1,1,10)
  const bulb=new THREE.CylinderGeometry(1,1,1,20)
  const curve=new THREE.Shape()
  for(let i=0;i<10;i++){
    const r=i%2?.485:1
    curve[i?'lineTo':'moveTo'](Math.sin(i*Math.PI/5)*r,Math.cos(i*Math.PI/5)*r)
  }
  curve.closePath()
  const starGeom=new THREE.ShapeGeometry(curve)
  const material=new THREE.MeshPhongMaterial({vertexColors:true,shininess:34,specular:0x493830})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float gleam; varying float vGleam;\n'+
      shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vGleam = gleam;')
    shader.fragmentShader='varying float vGleam;\n'+
      shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGleam;')
  }
  material.customProgramCacheKey=()=> 'star-train-glow'
  const p=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Quaternion(),
        e=new THREE.Euler(),m=new THREE.Matrix4(),nm=new THREE.Matrix3(),c=new THREE.Color()
  let mat=new THREE.Matrix4(),pos=[],normal=[],colors=[],light=[],index=[]
  function move(x,y,z,ax,ay,az,fn){
    const last=mat
    mat=last.clone().multiply(m.makeRotationFromEuler(e.set(ax,ay,az)).setPosition(x,y,z))
    fn(); mat=last
  }
  function add(shape,color,x,y,z,w,h,d,ax=0,ay=0,az=0,lum=0,rot=null){
    m.compose(p.set(x,y,z),rot||q.setFromEuler(e.set(ax,ay,az)),n.set(w,h,d)).premultiply(mat)
    nm.getNormalMatrix(m)
    const a=shape.attributes,first=light.length
    c.setHex(color)
    for(let i=0;i<a.position.count;i++){
      p.fromBufferAttribute(a.position,i).applyMatrix4(m)
      n.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm)
      pos.push(p.x,p.y,p.z); normal.push(n.x,n.y,n.z)
      let strength=1
      if(shape===paperShape) {
        const x=a.position.getX(i),y=a.position.getY(i)
        strength=.91+.25*y-.25*x-.43*Math.abs(y)**3+.18*Math.max(0,1-Math.abs(.19+x)*3)
      }
      colors.push(c.r*strength,c.g*strength,c.b*strength); light.push(lum)
    }
    const ix=shape.index
    if(ix) for(let i=0;i<ix.count;i++)index.push(first+ix.array[i])
    else for(let i=0;i<a.position.count;i++)index.push(first+i)
  }
  const box=(...a)=>add(boxGeom,...a),ball=(...a)=>add(sphere,...a)
  const cyl=(c,x,y,z,r,h,ax=0,ay=0,az=0,l=0,round=false)=>add(round?bulb:tube,c,x,y,z,r,h,r,ax,ay,az,l)
  const star=(c,x,y,z,r,l=.13,az=0)=>add(starGeom,c,x,y,z,r,r,1,0,0,az,l)
  const axis=v(0,1,0)
  function bar(c,x,y,z,x2,y2,z2,r,l=0){
    const length=n.set(x2-x,y2-y,z2-z).length()
    q.setFromUnitVectors(axis,n.normalize())
    add(tube,c,(x+x2)/2,(y+y2)/2,(z+z2)/2,r,length,r,0,0,0,l,q)
  }
  function build(){
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    g.setAttribute('gleam',new THREE.Float32BufferAttribute(light,1))
    g.setIndex(index)
    pos=[];normal=[];colors=[];light=[];index=[]
    return new THREE.Mesh(g,material)
  }
  const paperBox=(...args)=>add(paperShape,...args)
  const bow=(color,w,side)=>add(loop,color,0,.006,0,w,w,w*5.4,0,side<0?Math.PI:0,0,.11)
  return {box,ball,cyl,star,bar,move,add,build,paperBox,bow}
}

function parcel(b,w,d,h,paper,ribbon,pattern,part='all'){
  const {box,ball,move,star}=b
  const bw=.145*w,lip=.17*w
  const shell=pattern>=0?b.paperBox:box
  if(part!=='lid'){
    const wall=h-lip
    shell(paper,0,wall/2,0,w,wall,d)
    // A darker inner lining visible when the lid pops open.
    box(0x532635,0,wall+.001,0,w*.89,.005,d*.89)
    box(ribbon,0,wall/2,0,bw,wall,d+.009)
    box(ribbon,0,wall/2,0,w+.009,wall,bw)
    box(trim,0,wall-.016,0,w+.003,.014,d+.003)
    if(pattern>=0){
      for(const sign of [-1,1])box(honey,.384*sign*bw,wall/2,d*.5+.005,.009*w,wall,.002,0,0,0,.08)
      for(let face=0;face<3;face++)move(0,0,0,0,[0,H,-H][face],0,()=>{
        const fw=face?d:w,z=(face?w:d)/2+.002
        for(let i of [-1,1])for(let j=0;j<3;j++){
          const x=i*(j===1?.32:.18)*fw,y=wall*(.19+.28*j)
          if(pattern===0)star(gold,x,y,z,.058*fw,.08,j*.3)
          else if(pattern===1)box(honey,x,y,z,.055*fw,.055*fw,.003,0,0,H/2,.08)
          else{
            box(ribbon,x,y,z,.025*fw,.165*fw,.003)
            box(ribbon,x,y,z,.165*fw,.025*fw,.003)
            if(!face)for(const sign of [-1,1])box(ribbon,x,y,z,.016*fw,.131*fw,.003,0,0,sign*H*.5)
          }
        }
      })
    }
  }
  if(part!=='body'){
    move(0,part==='lid'?0:h,0,0,0,0,()=>{
      shell(paper,0,-lip/2,0,w*1.05,lip,d*1.05)
      for(let edge of [-.1,-.88])box(ribbon,0,lip*edge,0,w*1.054,.016*w,d*1.054)
      box(ribbon,0,-lip*.47,0,bw,lip*1.08,d*1.064)
      box(ribbon,0,-lip*.46,0,w*1.064,lip*1.08,bw)
      // Two folded satin loops and streamers.
      for(let sign of [-1,1]){
        move(0,.012,0,0,sign*.16,sign*.05,()=>b.bow(ribbon,w,sign))
        box(ribbon,.115*w*sign,.043*w,.15*d,.078*w,.024*w,.43*d,.19,sign*.72,0,.03)
      }
      ball(ribbon,0,.065*w,0,.095*w,.08*w,.109*w,0,0,0,.12)
    })
  }
}

function toy(b,type){
  const {box,ball,bar,cyl,star}=b
  const brown=0xbb6839,cookie=0xd68a4d,ivory=0xffdb9a,black=0x2b1322
  const eyes=(size,y,z,dist)=>{
    for(let s of [-1,1]){
      ball(black,s*dist,y,z,size,size*1.13,size*.76)
      ball(cream,s*dist-size*.25,y+.005,z+.012,size*.32,size*.32,size*.28,0,0,0,.3)
    }
  }
  // Jack-in-the-box spring
  let last=[.044,0,0]
  for(let i=1;i<=21;i++){
    const t=i/21*TAU*3
    const next=[.044*Math.cos(t),.14*i/21,.044*Math.sin(t)]
    bar(gold,...last,...next,.011,.13); last=next
  }
  if(type===0||type===3){
    const deer=type===0,fur=deer?cookie:brown
    ball(fur,0,.263,0,.135,.156,.123)
    ball(ivory,0,.245,.061,.104,.117,.079)
    for(let s of [-1,1]){
      ball(fur,.146*s,.315,0,.059,.118,.06,0,0,-s*.96)
      ball(fur,.112*s,.183,.06,.073,.072,.084)
      ball(deer?black:ivory,.119*s,.18,.128,.045,.044,.025)
      if(deer){
        bar(trim,.09*s,.57,0,.156*s,.755,-.01,.022)
        bar(trim,.13*s,.687,0,.222*s,.745,-.01,.019)
        bar(trim,.19*s,.724,0,.194*s,.79,-.01,.017)
        ball(fur,.184*s,.556,0,.05,.095,.038,0,0,-s*.95)
      }else{
        ball(fur,.142*s,.604,-.02,.077,.08,.071)
        ball(ivory,.148*s,.607,.018,.047,.047,.043)
      }
    }
    ball(fur,0,.492,0,.192,.171,.168)
    ball(ivory,0,.443,.135,.105,.078,.056)
    eyes(.022,.51,.153,.082)
    ball(deer?red:black,0,.47,.196,.048,.039,.032,0,0,0,deer?.55:0)
    cyl(deer?pine:red,0,.364,0,.122,.043)
    for(let s of [-1,1])ball(deer?pine:red,s*.06,.336,.132,.053,.029,.032,0,0,s*.38)
    ball(gold,0,.335,.147,.03,.031,.028,0,0,0,.32)
  }else if(type===1){
    ball(cookie,0,.346,0,.131,.159,.062)
    ball(cookie,0,.576,0,.167,.164,.067)
    for(let s of [-1,1]){
      bar(cookie,.056*s,.294,0,.132*s,.17,0,.064)
      bar(cookie,.079*s,.39,0,.226*s,.44,0,.06)
      ball(cookie,.132*s,.17,0,.064,.064,.064)
      ball(cookie,.226*s,.44,0,.060,.060,.060)
      bar(cream,.135*s,.235,.061,.075*s,.206,.061,.012)
      bar(cream,.19*s,.46,.057,.21*s,.396,.057,.012)
      ball(red,.089*s,.54,.058,.022,.02,.014)
      bar(cream,0,.516,.069,.045*s,.534,.069,.01)
      ball(pine,.045*s,.441,.078,.052,.039,.015,0,0,s*.19)
    }
    eyes(.017,.602,.065,.062)
    for(let i=0;i<3;i++)ball([red,cream,red][i],0,.372-i*.058,.066,.022,.022,.012)
  }else if(type===2){
    ball(cream,0,.296,0,.184,.181,.18)
    ball(cream,0,.547,0,.151,.15,.148)
    for(let s of [-1,1]){
      bar(brown,.1*s,.32,0,.25*s,.49,0,.018)
      bar(brown,.2*s,.441,0,.27*s,.445,0,.012)
      ball(0xff877e,.088*s,.526,.128,.023,.021,.017)
    }
    cyl(red,0,.429,0,.153,.067)
    box(red,.079,.33,.166,.071,.202,.026,0,0,.23)
    eyes(.019,.576,.138,.058)
    bar(0xf5781b,0,.539,.126,.03,.531,.218,.024)
    for(let y of [.338,.262,.197]) ball(ink,0,y,.174,.022,.022,.011)
    cyl(ink,0,.669,0,.172,.024,.0,0,.095,0,true)
    cyl(ink,-.01,.734,0,.114,.143,0,0,.095,0,true)
    cyl(red,-.007,.711,0,.117,.042,0,0,.095,0,true)
    star(gold,.016,.708,.121,.032)
  }else{
    box(red,0,.347,0,.243,.284,.176)
    for(let s of [-1,1]){
      cyl(ink,s*.066,.173,0,.059,.135)
      box(ink,s*.066,.122,.031,.117,.067,.141)
      cyl(red,s*.153,.369,0,.047,.202,0,0,s*.18)
      cyl(gold,s*.149,.449,0,.059,.049)
      ball(cream,s*.17,.268,0,.049,.05,.051)
      for(let j=0;j<3;j++)ball(gold,s*.067,.434-j*.055,.091,.022,.021,.014)
      ball(cream,s*.129,.547,0,.051,.077,.071)
    }
    cyl(ivory,0,.563,0,.141,.185,0,0,0,0,true)
    eyes(.017,.583,.132,.057)
    box(ink,0,.256,0,.251,.041,.184)
    box(gold,0,.256,.101,.065,.052,.012)
    for(let s of [-1,1])ball(black,s*.035,.527,.142,.063,.019,.01,0,0,s*.22)
    cyl(ink,0,.731,0,.157,.183,0,0,0,0,true)
    cyl(gold,0,.651,0,.162,.031,0,0,0,.12,true)
    cyl(gold,0,.813,0,.159,.018,0,0,0,.12,true)
    star(gold,0,.738,.162,.063,.32)
  }
  return b.build()
}

function railway(b){
  const {move,box,cyl,star,ball,bar,add,build}=b
  // Two brass rails on lacquered walnut sleepers.
  for(let i=0;i<92;i++){
    const a=i/92*TAU
    move(RAIL*Math.sin(a),0,RAIL*Math.cos(a),0,a,0,()=>{
      box(0x5c4042,0,.016,0,.091,.032,.405)
      if(!(i%4))box(0xe6a257,0,.034,.171,.057,.018,.035,0,0,0,.2)
    })
  }
  for(let offset of [-.122,.122]){
    add(new THREE.TorusGeometry(RAIL+offset,.022,6,140),0x65404a,0,.036,0,1,1,1,H)
    add(new THREE.TorusGeometry(RAIL+offset,.011,6,140),gold,0,.055,0,1,1,1,H,0,0,.17)
  }
  const rail=build(),slots=[]
  function axle(angle,x,r){
    slots.push({
      r,base:new THREE.Matrix4().makeRotationY(angle).multiply(new THREE.Matrix4().makeTranslation(x,.066+r,RAIL)),
      scale:new THREE.Matrix4().makeScale(r,r,1)
    })
  }
  const couplers=[]
  cars.forEach(([angle,len],i)=>{
    move(Math.sin(angle)*RAIL,0,Math.cos(angle)*RAIL,0,angle,0,()=>{
      box(ink,0,.229,0,2*len-.033,.077,.372)
      box(red,0,.268,0,2*len-.023,.056,.4)
      box(gold,0,.292,0,2*len-.02,.013,.408,0,0,0,.19)
      for(let s of [-1,1])box(trim,s*(len-.023),.19,0,.043,.091,.315)
      if(i===0){
        // Locomotive. The cab is at the rear, the headlight at +X.
        for(let x of [-.335,-.064,.19])axle(angle,x,.107)
        axle(angle,.398,.068)
        box(red,-.332,.465,0,.337,.355,.355)
        box(gold,-.332,.394,0,.343,.022,.372)
        box(ink,-.332,.639,0,.416,.048,.423)
        box(gold,-.332,.659,0,.437,.025,.433,0,0,0,.12)
        box(pine,-.332,.679,0,.436,.036,.439)
        box(pine,-.332,.699,0,.436,.024,.3)
        for(let s of [-1,1]){
          box(trim,-.332,.511,s*.181,.28,.208,.018)
          box(glow,-.332,.511,s*.194,.254,.18,.011,0,0,0,1.29)
          box(ink,-.332,.511,s*.204,.025,.19,.019)
          box(trim,-.332,.546,s*.202,.26,.012,.014)
          box(glow,-.502,.511,s*.085,.011,.148,.115,0,0,0,1)
          box(glow,-.159,.567,s*.096,.011,.089,.115,0,0,0,1)
          star(gold,-.333,.345,s*.182,.045,.27)
        }
        cyl(0xda2039,.116,.407,0,.14,.565,0,0,H,.10,true)
        for(let x of [-.126,-.018,.202,.325])cyl(gold,x,.407,0,.146,.027,0,0,H,.11,true)
        cyl(ink,.404,.407,0,.149,.084,0,0,H,0,true)
        cyl(gold,.448,.407,0,.121,.018,0,0,H,.12,true)
        cyl(ink,.463,.407,0,.098,.024,0,0,H,0,true)
        cyl(cream,.482,.407,0,.065,.025,0,0,H,1.3,true)
        ball(cream,.496,.407,0,.028,.061,.061,0,0,0,.95)
        cyl(ink,.318,.612,0,.053,.193)
        cyl(gold,.318,.556,0,.079,.031)
        cyl(ink,.318,.692,0,.087,.065)
        cyl(gold,.318,.722,0,.091,.029,0,0,0,.16)
        cyl(ink,.318,.738,0,.068,.009)
        cyl(gold,.086,.553,0,.07,.087)
        ball(gold,.086,.597,0,.07,.053,.07)
        ball(cream,.086,.642,0,.019,.023,.019)
        cyl(trim,-.064,.589,0,.021,.114)
        cyl(gold,-.064,.644,0,.037,.034)
        for(let s of [-1,1]){
          bar(gold,-.153,.394,s*.16,.423,.394,s*.16,.012,.1)
          bar(gold,-.149,.428,s*.162,-.149,.33,s*.162,.011)
          box(0x8d2032,.544,.164,s*.096,.031,.12,.141,0,0,.45)
          bar(gold,.535,.225,s*.164,.575,.111,s*.164,.011)
        }
      }else{
        for(let s of [-1,1])axle(angle,len*.585*s,.087)
        if(i===1){
          // Flatbed carrying the Christmas post.
          box(pine,0,.354,0,.61,.12,.363)
          box(gold,0,.412,0,.628,.019,.377)
          for(let k=0;k<3;k++)move((k-1)*.189,.413,0,0,[.09,-.15,.16][k],0,()=>{
            parcel(b,.174,.219,[.159,.221,.175][k],[gold,red,0x5f94bc][k],[red,gold,cream][k],-1)
          })
          for(let k of [-1,0,1])star(honey,k*.183,.356,.186,.038,.23)
        }else{
          // Observation coach with illuminated sash windows and a snowy roof.
          box(claret,0,.425,0,.761,.265,.354)
          box(gold,0,.342,0,.774,.026,.361)
          box(gold,0,.537,0,.775,.024,.365)
          for(let s of [-1,1]){
            for(let j=-2;j<=2;j++){
              box(ink,j*.144,.441,s*.181,.127,.16,.009)
              box(glow,j*.144,.443,s*.188,.105,.135,.009,0,0,0,1.21)
              box(trim,j*.144,.47,s*.195,.106,.013,.007)
            }
            box(glow,s*.384,.441,0,.014,.15,.178,0,0,0,1)
            ball(red,-.398,.297,s*.144,.018,.033,.033,0,0,0,.98)
          }
          box(pine,0,.569,0,.815,.058,.409)
          box(cream,0,.599,0,.818,.026,.394)
          box(cream,0,.621,0,.807,.023,.294)
        }
      }
    })
    if(i>0)couplers.push([(cars[i-1][0]+angle)*.5,(cars[i-1][1]-len)*-.46])
  })
  for(const [a,off] of couplers)move(RAIL*Math.sin(a),0,RAIL*Math.cos(a),0,a,0,()=>{
    box(trim,off,.223,.015,.202,.036,.055)
  })
  const carriage=build()
  // One instanced set of rolling wheel pairs. Radius varies between axles.
  for(let s of [-1,1]){
    cyl(ink,0,0,s*.139,1,.056,H,0,0,0,true)
    cyl(gold,0,0,s*.169,.865,.012,H,0,0,.11,true)
    cyl(claret,0,0,s*.177,.781,.011,H,0,0,0,true)
    for(let i=0;i<4;i++)box(red,0,0,s*.186,1.54,.108,.012,0,0,i*H*.5,.14)
    cyl(gold,0,0,s*.194,.282,.027,H,0,0,.3)
  }
  cyl(ink,0,0,0,.21,.26,H)
  const baseWheels=build()
  const wheels=new THREE.InstancedMesh(baseWheels.geometry,baseWheels.material,slots.length)
  wheels.frustumCulled=false
  wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  for(let s of [-1,1]){
    box(gold,-.073,.173,s*.21,.559,.029,.019,0,0,0,.15)
    for(let x of [-.335,-.064,.19])cyl(cream,x,.173,s*.224,.023,.019,H,0,0,.12)
  }
  const rod=build()
  rod.position.z=RAIL
  const train=new THREE.Group()
  train.add(carriage,wheels,rod)
  const matrix=new THREE.Matrix4()
  function roll(angle){
    train.rotation.y=angle
    slots.forEach(({r,base,scale},i)=>{
      matrix.makeRotationZ(-angle*RAIL/r).multiply(scale).premultiply(base)
      wheels.setMatrixAt(i,matrix)
    })
    wheels.instanceMatrix.needsUpdate=true
    rod.position.x=.044*Math.cos(-angle*RAIL/.107)
    rod.position.y=.044*Math.sin(-angle*RAIL/.107)
  }
  return {rail,train,roll}
}

// A single dynamic quad cloud each for soft ground shadows, light and drifting steam.
function quads(root,limit,kind){
  const plus=kind==='lights',shade=kind==='shadows'
  const N=64,rgba=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){
    const d=Math.hypot((i%N+.5)*2/N-1,((i/N|0)+.5)*2/N-1)
    let falloff=plus?clamp(1-d)**3:shade?1-smooth((d-.16)/.82):1-smooth((d-.07)/.88)
    rgba.set([255,255,255,Math.round(255*falloff)],i*4)
  }
  const tex=new THREE.DataTexture(rgba,N,N)
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearFilter;tex.needsUpdate=true
  const g=new THREE.BufferGeometry()
  const p=new THREE.BufferAttribute(new Float32Array(limit*12),3).setUsage(THREE.DynamicDrawUsage)
  const colors=new THREE.BufferAttribute(new Float32Array(limit*16),4).setUsage(THREE.DynamicDrawUsage)
  const uv=[],ix=[]
  for(let i=0;i<limit;i++){
    const j=i*4
    uv.push(0,0,1,0,1,1,0,1)
    ix.push(j,j+1,j+2,j,j+2,j+3)
  }
  g.setAttribute('position',p);g.setAttribute('color',colors)
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix)
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,vertexColors:true,
    blending:plus?THREE.AdditiveBlending:THREE.NormalBlending
  }))
  mesh.renderOrder=shade?-4:plus?4:3; mesh.frustumCulled=false
  root.add(mesh)
  let count=0
  const color=new THREE.Color()
  function put(x,y,z,w,h,colorHex,alpha,a=0,flat=shade){
    const c=Math.cos(a),s=Math.sin(a)
    color.setHex(colorHex)
    for(let i=0;i<4;i++){
      const X=(i===0||i===3?-.5:.5)*w,Y=(i<2?-.5:.5)*h
      if(flat)p.setXYZ(count,x+X*c-Y*s,y,z-X*s-Y*c)
      else p.setXYZ(count,x+X*c-Y*s,y+X*s+Y*c,z)
      colors.setXYZW(count++,color.r,color.g,color.b,alpha)
    }
  }
  function end(){
    g.setDrawRange(0,count/4*6)
    p.needsUpdate=colors.needsUpdate=true;count=0
  }
  return {put,end}
}

export function createTrain(scene){
  const root=new THREE.Group()
  root.name='Winter train & pop-up presents'
  scene.add(root)
  const b=builder()
  const {rail,train,roll}=railway(b)
  root.add(rail,train)
  const shadows=quads(root,32,'shadows'),lights=quads(root,20,'lights'),smoke=quads(root,24,'smoke')
  const extras=[
    [-2.045,1.59,-.28,.38,.36,.363,pine,gold,0],
    [-.724,2.23,.23,.437,.404,.4,0xf7c57f,red,1],
    [.676,2.31,-.3,.387,.383,.345,0x4a7e96,gold,3],
    [2.05,1.56,.22,.39,.36,.41,pine,cream,4]
  ]
  for(const [x,z,a,w,d,h,paper,ribbon,pattern] of pack){
    b.move(x,0,z,0,a,0,()=>parcel(b,w,d,h,paper,ribbon,pattern,'body'))
  }
  for(const [x,z,a,w,d,h,paper,ribbon] of extras){
    b.move(x,0,z,0,a,0,()=>parcel(b,w,d,h,paper,ribbon,-1))
  }
  root.add(b.build())
  const gifts=pack.map(([x,z,a,w,d,h,paper,ribbon,pattern],i)=>{
    parcel(b,w,d,h,paper,ribbon,pattern,'lid')
    const lid=b.build(),figure=toy(b,i)
    root.add(lid,figure)
    return {lid,figure,x,z,a,w,d,h,t:10}
  })
  const allBoxes=pack.concat(extras)
  const keys=['train',...pack.map((_,i)=>'gift'+i)]
  let speed=0,angle=-.1,power=0,steamClock=0
  const puffs=Array.from({length:22},()=>({age:2,span:1}))
  let nextPuff=0
  function update(time,delta){
    const dt=clamp(delta||0)
    power=Math.max(0,power-dt)
    const rush=smooth(power/1.45)
    speed+=(rush*.68+.229+.126*(1-Math.cos(angle)) - speed)*(1-Math.exp(-dt*6))
    angle+=speed*dt
    roll(angle)
    for(const [x,z,a,w,d] of allBoxes){
      shadows.put(x,.006,z+.09,w*2.47,d*2.97,0x172241,.53,a)
      shadows.put(x,.007,z+.07,w*1.74,d*2.23,0x1f2337,.57,a)
    }
    for(const [phase,len] of cars){
      const a=angle+phase,x=RAIL*Math.sin(a),z=RAIL*Math.cos(a)
      shadows.put(x,.009,z,3.42*len,.97,0x1e2642,.64,a)
      shadows.put(x,.009,z+.04,2.9*len,.77,0x10162c,.48,a)
    }
    shadows.end()
    // Warm windows, a headlamp and its reflection in the snow.
    const sn=Math.sin(angle),cs=Math.cos(angle)
    const px=RAIL*sn,pz=RAIL*cs
    const lampX=px+.536*cs,lampZ=pz-.536*sn
    lights.put(lampX,.41,lampZ,.71+rush*.57,.71+rush*.57,0xffc158,.84+rush*.2)
    lights.put(lampX,.41,lampZ,.3,.3,0xffedb8,.95)
    lights.put(lampX+.454*cs,.011,lampZ-.454*sn,1.75+rush,1.14,0xffb63a,.63+rush*.3,angle,true)
    for(let i of [0,2]){
      const a=angle+cars[i][0],x=i===0?-.332:0
      const r=RAIL+(Math.cos(a)>0?.22:-.22)
      lights.put(r*Math.sin(a)+x*Math.cos(a),i?.441:.513,r*Math.cos(a)-x*Math.sin(a),i?1.22:.72,.6,0xff9d2b,.37+rush*.28)
    }
    steamClock+=dt*(8+20*rush)
    while(steamClock>=1){
      steamClock--
      const p=puffs[nextPuff++%puffs.length]
      p.x=px+.318*cs;p.z=pz-.318*sn;p.age=0;p.span=1.13-.38*rush
      p.vx=(Math.random()-.5)*.17-cs*.058
      p.vz=(Math.random()-.5)*.19+sn*.058
      p.size=.38+Math.random()*.27+rush*.21
    }
    for(const p of puffs){
      p.age+=dt
      const u=p.age/p.span
      if(u>=1)continue
      const w=.127+u*p.size,alpha=(1-u)**1.45*.66
      smoke.put(p.x+u*p.vx,.75+u*.87,p.z+u*p.vz,w,w*.88,0xe7efff,alpha)
    }
    smoke.end()
    gifts.forEach(g=>{
      const {lid,figure,x,z,a,w,d,h}=g
      g.t+=dt
      const t=g.t
      const openness=smooth(t/.39)*smooth((3.19-t)/.45)
      const arc=Math.sin(openness*Math.PI)
      lid.position.set(x-Math.sin(a)*openness*d*.64,h+arc*.38-openness*.154,z-Math.cos(a)*openness*d*.64)
      lid.rotation.set(-openness*1.35,a,.145*openness,'YXZ')
      figure.visible=t>.132 && t<2.856
      if(!figure.visible){
        const glint=clamp(Math.sin((time||0)*1.81+x*2))**21
        if(glint>.005)lights.put(lid.position.x-.37*w*Math.cos(a)+.55*d*Math.sin(a),lid.position.y+.003,
          lid.position.z+.55*d*Math.cos(a)+.37*w*Math.sin(a),.37,.37,honey,.65*glint)
        return
      }
      const b=smooth((t-.132)/.346)*smooth((2.856-t)/.344)
      const spring=Math.sin(Math.max(0,t-.233)*14.7)*Math.exp(-Math.max(0,t-.233)*3.18)
      const scale=b*(1.15+.27*spring)
      figure.scale.setScalar(Math.max(.001,scale))
      figure.position.set(x,h-.11+b*(.083+spring*.23+.045*Math.sin(t*8)),z+.044)
      figure.rotation.set(0,a*.32+.35*Math.sin(t*4.5),.12*Math.sin(t*6.5))
      lights.put(x,h+.14,z+.19,1.54,1.54,0xffaa3b,b*(.23+.42*Math.max(0,.9-t)))
    })
    lights.end()
  }
  function activate(key){
    if(key==='train'){power=3.45;steamClock+=2;return true}
    const g=gifts[keys.indexOf(key)-1]
    if(!g)return false
    g.t=0
    return true
  }
  const center=v(),test=v()
  function screen(key,camera,part=''){
    if(key==='train'){
      if(part==='chimney')center.set(.315,.74,RAIL)
      else center.set(.083,.433,RAIL)
      center.applyAxisAngle(up,angle)
    }
    else{
      const g=gifts[keys.indexOf(key)-1]
      if(!g)return null
      if(g.figure.visible)center.set(0,.52,0).applyQuaternion(g.figure.quaternion).multiplyScalar(g.figure.scale.x).add(g.figure.position)
      else center.set(g.x,g.h+.074,g.z)
    }
    root.localToWorld(center).project(camera)
    return {x:.5+center.x*.5,y:.5-center.y*.5}
  }
  const picker=new THREE.Raycaster(),ray=new THREE.Ray(),rayBox=new THREE.Box3()
  const inverse=new THREE.Matrix4(),turn=new THREE.Matrix4(),ndc=new THREE.Vector2()
  function hit(nx,ny,camera){
    root.updateWorldMatrix(true,false)
    let best=1,choice=null
    // Resolve overlapping train and presents front to back, then allow forgiving edge taps.
    picker.setFromCamera(ndc.set(nx,ny),camera)
    picker.ray.applyMatrix4(inverse.copy(root.matrixWorld).invert())
    let distance=Infinity
    function frame(x,z,a){
      ray.copy(picker.ray)
      ray.origin.x-=x;ray.origin.z-=z
      ray.applyMatrix4(turn.makeRotationY(-a))
    }
    function block(key,x0,x1,y0,y1,halfDepth){
      rayBox.min.set(x0,y0,-halfDepth);rayBox.max.set(x1,y1,halfDepth)
      if(!ray.intersectBox(rayBox,test))return
      const d=test.distanceToSquared(ray.origin)
      if(d<distance){choice=key;distance=d}
    }
    for(let i=0;i<allBoxes.length;i++){
      const [x,z,a,w,d,h,,,alt]=allBoxes[i],key=keys[1+(i<pack.length?i:alt)]
      frame(x,z,a);block(key,-.52*w,.52*w,.01,h+.057,d*.535)
      if(gifts[i]&&!gifts[i].figure.visible)block(key,-.22,.22,h,h+.135,.13)
      if(gifts[i]?.figure.visible)block(key,-.29,.29,h-.04,h+.91,.235)
    }
    for(let i=0;i<cars.length;i++){
      const [a,len,h]=cars[i],t=a+angle,s=Math.sin(t),c=Math.cos(t)
      if(c<0&&Math.abs(s)<.755)continue
      frame(RAIL*s,RAIL*c,t)
      if(i===0){
        block('train',-.55,-.114,.09,.716,.214)
        block('train',-.114,.564,.09,.56,.204)
        block('train',.22,.416,.56,.743,.101)
      }else block('train',-len,len,.089,h,.205)
    }
    if(choice)return choice
    function score(key,x,y,z,hw,hh,bias=0){
      center.set(x,y,z).applyMatrix4(root.matrixWorld).project(camera)
      if(center.z<-1||center.z>1) return
      test.set(x+hw,y+hh,z).applyMatrix4(root.matrixWorld).project(camera)
      const dx=(nx-center.x)/Math.max(.009,Math.abs(test.x-center.x))
      const dy=(ny-center.y)/Math.max(.009,Math.abs(test.y-center.y))
      const s=dx*dx+dy*dy+bias
      if(s<best){best=s;choice=key}
    }
    for(let i=0;i<gifts.length;i++){
      const g=gifts[i],key=keys[i+1]
      score(key,g.x,g.h*.54,g.z,g.w*.69,g.h*.74+.044)
      if(g.figure.visible)score(key,g.x,g.h+.425,g.z,.35,.541)
    }
    for(const [x,z,,w,,h,,,k] of extras)score(keys[k+1],x,h*.5,z,w*.73,h*.76,.067)
    for(const [a,len,h] of cars){
      const t=a+angle,s=Math.sin(t),c=Math.cos(t)
      if(c<0&&Math.abs(s)<.755)continue // hidden behind the tree and parcels
      score('train',RAIL*s,h*.54,RAIL*c,Math.abs(c)*len+.214*Math.abs(s)+.103,h*.6+.034,c>0?-.093:.14)
    }
    return choice
  }
  const up=v(0,1,0)
  update(0,0)
  return {update,hit,activate,screen,keys,motion:{get angle(){return angle},gifts,puffs}}
}
