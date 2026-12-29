import {makeDuet} from './duets.js'
import {createScene} from './scene.js'
import {createCamera} from './camera.js'
import {createGestures} from './gestures.js'
import {createMagic} from './magic.js'
import {createSounds} from './sounds.js'
import {createUI,createCard,$,icon} from './ui.js'
import {themes} from './lights.js'
import {TAU,PI,lerp,abs,pow,min,max,sin,cos,clamp} from './utils.js'

const town=$('#town'),stage=$('#scene'),surface=$('#tree'),camBox=$('#cameraBox'),monitor=$('#video'),bones=$('#skeleton'),name=$('#reading')
const status=$('#status'),msg=$('#status span'),debug=__TEST__?{events:[],poses:[],ticks:0,results:0}:null
const ui=createUI(demo),fx=createMagic($('#sky'),$('#dust')),sounds=createSounds()
const duo=makeDuet($("#dust"),surface)
const card=createCard(text=>{ui.wish(text);trigger('heart',.5,.46,true);world.tap('star')})
let world,W,H,dpr,quality=1,clock=0,then,paused=false,cardPending=false,hot=null,handKey=null,perf=[],soundsOn=true
let liveHands=[null,null],grip=null,palm=null,holdZoom=1,grab=null,hover=null,pointPath=[],lastLoop=-20
let pointers=new Map(),touchZoom=null,mouse=null,screenGrip=0,restUntil=0,lastCamera=0
let pending=[]
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let cameraState='',lastPose='',lastPoseT=0
let hintClock=0,hintId=0
const hints=['食指停留触发 · 捏住移动挂饰','单手比 V 召唤雪橇，双手比 V 开启巡游','双手握拳，托起一颗水晶球','双手各伸一根食指，牵起星星灯串','竖起大拇指，变换灯光颜色','两掌慢慢拉开，放大欣赏圣诞树','张开手掌，左右挥动来旋转','双掌快速靠拢，点亮夜空烟花','把双手比成心，送出圣诞祝福','食指慢慢画个大圈，召来流星雨']
const camera=createCamera({video:monitor,onHands,onState}),gestures=createGestures(onGesture)
const messages={garland:'星星灯串',globe:'双拳水晶球',parade:'双手比 V',open:'张开手掌',point:'食指指向',fist:'握拳聚光',pinch:'正在捏合',victory:'剪刀手',thumb:'竖起拇指',horns:'摇滚手势',call:'打电话',three:'三根手指',heart:'双手比心',pair:'双掌缩放',swipe:'挥手旋转',clap:'双掌合拢',zoom:'双掌缩放',neutral:'已识别到手'}
const snowNames=['雪停','轻雪','大雪'], names=['小驯鹿','姜饼人','小雪人','小熊','胡桃夹子']
function syncMenu(){
 $('#snow span').textContent=snowNames[fx.snow]
 $('#aur span').textContent=fx.aurora?'开':'关'
 $('#spin span').textContent=world.auto?'开':'关'
}
function later(delay,fn){pending.push({t:clock+delay,fn})}
function sound(k,x=.5,strength=1){sounds.play(k,x*2-1,strength)}
function resize(){
 W=innerWidth;H=innerHeight
 dpr=clamp(min(devicePixelRatio||1,1.85,Math.sqrt(3100000/(W*H)))*quality,.72,2)
 if(!world)return
 const width=W/H<=.9?max(W,min(W*1.085,H*.543)):max(W,min(H*1.36,W*1.28))
 town.style.width=width+'px'
 world.resize(W,H,dpr);fx.resize(W,H,min(dpr,1.5),width)
 if(!camera.live&&'ontouchstart' in window)$('#tiptext').textContent='拖动旋转 · 双指缩放 · 轻点挂饰'
}
function hit(x,y,s=1){
 if(fx.sky.hit(x,y))return 'sleigh'
 if(Math.hypot((fx.moon.x-x)*W,(fx.moon.y-y)*H)<max(22,H*.062)*s)return 'moon'
 return world.hit(x,y,s)
}
function locate(k,x,y){
 if(k==='moon')return fx.moon
 if(k==='sleigh'||k==null)return {x,y}
 return world.screen(k)||{x,y}
}
function shine(k,x,y){
 if(k==null)return null
 let target=locate(k,x,y),size=typeof k==='number'?world.items[k].size:k==='star'?1:.61
 target.r=max(17,H*.069*world.zoom*world.fit*size)
 return target
}
function palette(id){
 world.theme(id);ui.palette(id);sound('magic')
 ui.note(themes[id].name);world.wave()
}
function snow(){
 fx.snow=(fx.snow+1)%3
 sound('snow');syncMenu();ui.note(['雪停了','轻雪飘落','大雪纷飞'][fx.snow])
}
function fire(x,y){
 fx.sky.start('fireworks',x,y);sound('fireworks',x)
 later(.98,()=>sound('fireworks',.24,.55));later(2.1,()=>sound('fireworks',.72,.65));later(3.53,()=>sound('fireworks',.27,.66))
 world.wave()
}
function starTap(){
 world.tap('star');sound('star')
 const p=world.screen('star')
 fx.ring(p.x,p.y,'star',.34);fx.burst(p.x,p.y,'star',68)
 fx.meteorShower(.74,.22,11);ui.wish(card.text)
}
function openBox(i,silent=false){
 const k='gift'+i;world.tap(k)
 const p=world.screen(k);sound('gift',p.x)
 later(.31,()=>{
   let q=world.screen(k)
   fx.burst(q.x,q.y,['star','ribbon','ice','heart','star'][i],23)
 })
 if(!silent)ui.note('拆出了'+names[i])
}
function clickObject(k,x,y){
 if(k==null){
   if(world.onTree(x,y)){
     world.wave();fx.ring(x,y,'star',.115)
   }else if(y<.73)fx.meteorShower(x,y,1)
   else fx.ring(x,y,'ice',.095)
   sound('magic',x,.65);fx.burst(x,y,y<.74?'star':'ice',21);return
 }
 if(k==='sleigh'){fx.sky.drop();sound('gift',x);ui.note('礼物从天而降');return}
 if(k==='star'){starTap();return}
 if(k==='moon'){fx.meteorShower(x,y);sound('star',x);ui.note('流星雨');return}
 if(k==='train'){trigger('call',x,y);return}
 if(typeof k==='string'&&k.startsWith('gift')){openBox(+k.slice(-1));return}
 const o=world.items[k],p=world.screen(k)
 world.tap(k);sound(o.type,p.x)
 switch(o.type){
   case 'ball':world.recolor(k);fx.burst(p.x,p.y,'star',24);break
   case 'bell':world.shake();fx.ring(p.x,p.y,'star',.24);break
   case 'candy':fx.burst(p.x,p.y,'ribbon',55);break
   case 'lantern':fx.launch(p.x,p.y,13);break
   case 'flake':fx.burst(p.x,p.y,'ice',26);snow();break
   case 'ginger':fx.spiral(p.x,p.y,27);later(.29,()=>openBox(Math.floor(Math.random()*5)));break
   case 'bow':fx.burst(p.x,p.y,'heart',32);break
 }
}
function trigger(key,x=.5,y=.35,quiet=false,dx=1){
 if(debug)debug.events.push([clock,key,x,y])
 switch(key){
   case 'point':break
   case 'garland':case 'globe':
     duo.play(key,clock,quiet)
     sound(key==='globe'?'flake':'bell')
     ui.note(key==='globe'?'双拳拉开 · 水晶球长大了':'移动两根食指，牵起星星灯串')
     break
   case 'parade':{
     const keep=fx.aurora;fx.aurora=true;syncMenu()
     world.setZoom(1);world.wave();world.shake()
     trigger('victory',x,y,true);ui.note('圣诞巡游开始了')
     later(.41,()=>trigger('call',.5,.5,true))
     later(1.34,()=>trigger('three',.5,.5,true))
     later(3.21,()=>fire(.24,.28))
     later(6.6,()=>{world.wave();ui.wish(card.text)})
     later(10,()=>{fx.aurora=keep;syncMenu()});break
   }
   case 'open':
    grip=null;world.wave();fx.ring(x,y,'star',.41);fx.spiral(x,y,54);sound('open',x)
    if(!quiet)ui.note('掌心亮起了星光');break
   case 'fist':
    grip={x,y};screenGrip=clock+(quiet?3.25:1.1);fx.ring(x,y,'star',.1);sound('fist',x)
    ui.note('星光聚拢 · 松开手让它们回家');break
   case 'victory':
    fx.sky.start('sleigh');document.body.classList.add('flight');later(4.5,()=>document.body.classList.remove('flight'));sound('sleigh',.25)
    later(2.75,()=>sound('sleigh',.6,.71));ui.note('点一下飞过的驯鹿，接住礼物');break
   case 'thumb':palette((world.palette+1)%themes.length);break
   case 'horns':fx.aurora=!fx.aurora;syncMenu();ui.note(fx.aurora?'北极光漫过山谷':'极光隐去了');sound('magic');break
   case 'swipe':world.throwTurn(Math.sign(dx)*clamp(abs(dx)*16,4.9,9.3));fx.gust(Math.sign(dx));sound('swipe',dx<0?.3:.7)
    world.shake();ui.note('转到另一面');break
   case 'call':{
    let p=world.screen('train')
    world.tap('train');sound('train',clamp(p.x))
    ui.note('圣诞快车出发');break}
   case 'three':
    for(let i=0;i<5;i++)later(i*.39,()=>openBox(i,true))
    ui.note('五份礼物，五个小伙伴');break
   case 'clap':fire(x,min(y,.354));ui.note('星夜烟花');break
   case 'heart':fx.love(x,y);fx.burst(x,y,'heart',22);world.wave();sound('star',x)
    if(!quiet)ui.wish(card.text);break
   case 'loop':fx.meteorShower(x,y,17);sound('star',x);ui.note('画了一个圈 · 流星雨');break
 }
}
function demo(key){
 let x=.425,y=.465
 if(key==='moon'||key==='star')return clickObject(key,.65,.23)
 if(key==='point'||key==='loop'){fx.trace(.46,.52,false);for(let i=0;i<=38;i++)later(i*.024,()=>fx.trace(.5+.11*H/W*sin(TAU*i/38),.45+.11*cos(TAU*i/38)))
   later(.94,()=>trigger('loop',.5,.45));return}
 if(key==='pinch'){
   if(world.dragging!=null)return
   let k=world.hit(.5,.49,2)
   if(typeof k!=='number'){k=world.items.findIndex(o=>Math.cos(o.angle+world.angle)>.91&&o.y>2&&o.y<4)}
   if(k<0)return
   let pt=world.screen(k);world.tap(k);fx.ring(pt.x,pt.y);sound('pinch',pt.x)
   ui.note('捏住挂饰，移到另一根枝头松开')
   if(camera.live)return
   if(!world.beginDrag(k,pt.x,pt.y))return
   for(let i=0;i<=38;i++)later(.04+i*.031,()=>{
     if(world.dragging!==k)return
     const x=pt.x+.061*H/W*sin(i/38*PI),y=pt.y-.097*sin(i/38*PI)
     world.moveDrag(x,y);fx.trace(x,y,i>0)
     if(i===38){world.endDrag(x,y,true);world.tap(k);sound('place',x)}
   })
   return
 }
 if(key==='zoom'){world.setZoom(world.zoom>1.13?1:1.6);ui.note('双掌拉开或靠近来缩放');return}
 let choices=world.items.map((o,i)=>({o,i,vis:cos(o.angle+world.angle)})).filter(v=>v.o.type===key).sort((a,b)=>b.vis-a.vis)
 if(choices.length){let id=choices[0].i,p=world.screen(id)
   if((p.x<.02||p.y<.03||p.y>.95||p.x>.98)||choices[0].vis<0)world.setZoom(1)
   clickObject(id,p.x,p.y);return}
 trigger(key,x,y,true)
}
function cancelGrab(){
 if(grab?.picked)world.endDrag(0,0,true)
 grab=null
}
function startGrab(x,y,cam=false){
 cancelGrab()
 const key=hit(x,y,cam?1.68:1.08)
 grab={key,x,y,cam,picked:false,slid:false,first:clock,lastX:x,lastY:y}
 if(cam){
   if(typeof key==='number')grab.picked=world.beginDrag(key,x,y)
   sound('pinch',x);fx.ring(x,y,'star',.055)
 }
}
function motion(x,y){
 if(!grab)return
 if(Math.hypot((x-grab.x)*W,(y-grab.y)*H)>(grab.cam?16:6))grab.slid=true
 if(!grab.slid&&!grab.cam)return
 if(typeof grab.key==='number'){
   if(!grab.picked){grab.picked=world.beginDrag(grab.key,x,y);sound('pinch',x)}
   if(grab.picked)world.moveDrag(x,y)
 }else if(!grab.cam){
   world.rotate((x-grab.lastX)*W/H*4.79)
 }
 if(grab.cam||grab.picked)fx.trace(x,y,!!grab.touched)
 grab.touched=true;grab.lastX=x;grab.lastY=y
}
function releaseGrab(x,y,cancel=false){
 if(!grab)return
 let {cam,picked,slid,key}=grab;grab=null
 if(cancel){if(picked)world.endDrag(x,y,true);return}
 if(picked){
   let ok=world.endDrag(x,y,!slid)
   if(!slid){clickObject(key,x,y);return}
   if(ok){fx.burst(x,y,'star',17);sound('place',x);ui.note('挂饰已换位置')}
   else ui.note('松开时对准树枝，挂饰就能留下')
 }else if(cam&&key==null){
   if(world.hang(x,y)){fx.burst(x,y,'star',32);sound('place',x);ui.note('挂上了一件新饰品')}
   else if(!world.onTree(x,y)){fx.launch(x,y,4);fx.spiral(x,y,26);sound('lantern',x)}
   else clickObject(hit(x,y,1.3),x,y)
 }else if(cam||!slid)clickObject(key,x,y)
}
function pointMove(x,y,now){
 fx.trace(x,y,pointPath.length>0)
 let k=hit(x,y,1.58)
 if(hover&&hover.key!==k&&hover.key!==null){
   let old=locate(hover.key,x,y)
   if(Math.hypot((old.x-x)*W,(old.y-y)*H)<max(25,H*.043))k=hover.key
 }
 if(!hover||hover.key!==k)hover={key:k,from:now,done:false}
 handKey=k
 if(k!=null&&!hover.done&&now-hover.from>=(k==='sleigh'?145:475)){
   hover.done=true;clickObject(k,x,y)
 }
 let p={x:x*W/H,y,t:now};pointPath.push(p)
 while(pointPath.length>88||now-pointPath[0].t>2450)pointPath.shift()
 if(clock-lastLoop<2.29||pointPath.length<11)return
 for(let i=0;i<pointPath.length-9;i++){
   let a=pointPath[i]
   if(now-a.t<445||Math.hypot(a.x-p.x,a.y-p.y)>.072)continue
   let pts=pointPath.slice(i),xs=pts.map(v=>v.x),ys=pts.map(v=>v.y)
   let w=max(...xs)-min(...xs),h=max(...ys)-min(...ys)
   if(min(w,h)<.124||w/h>2.18||h/w>2.18)continue
   let area=0
   pts.forEach((v,j)=>{let q=pts[(j+1)%pts.length];area+=v.x*q.y-v.y*q.x})
   if(abs(area)>.92*w*h){
     lastLoop=clock;ui.seen('loop');trigger('loop',x,y);pointPath=[];break
   }
 }
}
function onGesture(e){
 const {x,y,type,id,pose,primary}=e
 if(type==='lost'){
   liveHands[id]=null
   if(primary){pointPath=[];hover=null;handKey=null;palm=null;grip=null;if(grab?.cam)cancelGrab()}
   return
 }
 if(type==='move'){
   if(primary&&pose!=='neutral'){lastPose=pose;lastPoseT=performance.now()}
   liveHands[id]=e
   if(!primary||card.active||pointers.size)return
   palm=pose==='open'?e:null
   if(pose==='point')pointMove(x,y,lastCamera)
   else{hover=null;handKey=null;pointPath=[]}
   if(grip&&pose==='fist'){grip={x,y};screenGrip=clock+.32}
   if(grip&&pose!=='fist'&&pose!=='neutral')grip=null
   return
 }
 if(card.active||pointers.size)return
 if(debug)debug.poses.push([clock,type,x,y,e.ratio,e.cancelled])
 if(type==='pinchend'){if(grab?.cam)releaseGrab(x,y,e.cancelled);return}
 if(type==='pinchmove'){if(grab?.cam)motion(x,y);return}
 if(type==='zoomend'){if(e.cancelled)world.setZoom(holdZoom);return}
 if(type==='zoomstart'){holdZoom=world.zoom;return}
 ui.seen(type==='pinchstart'?'pinch':type)
 if(type==='pinchstart'){startGrab(x,y,true);return}
 if(type==='zoom'){
   world.setZoom(holdZoom*pow(e.ratio,.79),x,y)
   ui.note('缩放  '+Math.round(world.zoom*100)+'%',700);return
 }
 trigger(type,x,y,false,e.dx)
}
function skeleton(hands){
 let ctx=bones.getContext('2d')
 ctx.clearRect(0,0,bones.width,bones.height)
 if(camBox.classList.contains('compact')||document.body.classList.contains('clean'))return
 let lines=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]
 hands.forEach((ls,j)=>{
   let pts=ls.map(p=>[(1-p.x)*bones.width,p.y*bones.height])
   ctx.strokeStyle=j?'#7cf6ffdc':'#ffdb87ed';ctx.lineWidth=2.8
   for(let line of lines){ctx.beginPath();line.forEach(i=>ctx.lineTo(...pts[i]));ctx.stroke()}
   for(let [i,p] of pts.entries()){ctx.fillStyle=(i===8||i===4)?'#fff7ce':'#ffffff';ctx.beginPath();ctx.arc(...p,(i===8||i===4)?5:3.4,0,TAU);ctx.fill()}
 })
}
function onHands(hands,t){
 if(debug)debug.results++
 lastCamera=t;skeleton(hands)
 if(!card.active)gestures.update(hands,t,monitor.videoWidth/(monitor.videoHeight||480)||4/3)
 if(cameraState!=='live')return
 name.textContent=!hands.length?'请让整只手入镜':card.active?'已暂停互动':performance.now()-lastPoseT<435?messages[lastPose]:'已识别到手'
}
function onState(st,message){
 cameraState=st
 hintClock=clock;hintId=0
 const on=st==='live',running=on||st==='starting'||st==='loading'
 document.body.classList.toggle('live',on)
 const txt=$('#tiptext')
 txt.textContent=on?'食指停留触发 · 捏住移动挂饰':('ontouchstart' in window?'拖动旋转 · 双指缩放 · 轻点挂饰':'拖动旋转 · 滚轮缩放 · 点击挂饰')
 icon('#tip i',on?'point':'move')
 const btn=$('#start');btn.querySelector('span').textContent=on?'关闭摄像头':running?'取消开启':'开启手势'
 btn.title=on?'停止摄像头并关闭识别':running?'取消摄像头授权请求':'允许摄像头后即可用手势互动，画面仅在本机识别'
 btn.setAttribute('aria-pressed',String(running))
 icon(btn.querySelector('i'),running?'videooff':'video')
 camBox.hidden=!running;name.textContent=message
 if(!running){
   duo.clear();gestures.reset();liveHands=[null,null];grip=null;lastPoseT=0
   if(st==='error')ui.toast(message,9500)
   else ui.note(message)
 }else if(on){$('#toast').hidden=true;ui.note('试试张开手掌，或比个 V',3200)}
}
function drawHands(){
 const c=$('#dust').getContext('2d')
 c.save()
 const hands=liveHands.filter(Boolean)
 if(hands.length===2&&hands.every(e=>e.pose==='pair'||e.pose==='heart')){
   c.strokeStyle='#ffe6a5a1';c.lineWidth=1.4;c.setLineDash([4,7])
   c.beginPath();c.moveTo(hands[0].x*W,hands[0].y*H);c.lineTo(hands[1].x*W,hands[1].y*H);c.stroke();c.setLineDash([])
 }
 for(let hand of hands){
   let {pose,x,y,progress,primary}=hand
   let pinch=pose==='pinch',point=pose==='point',r=pinch?11:point?14:19
   if(point&&primary)progress=hover?.key!=null?clamp((lastCamera-hover.from)/475):0
   const u=x*W,v=y*H,col=primary?'#ffe39c':'#acf3ff'
   let glow=c.createRadialGradient(u,v,2,u,v,r*2.23);glow.addColorStop(0,col+'9c');glow.addColorStop(1,col+'00')
   c.fillStyle=glow;c.fillRect(u-r*2.3,v-r*2.3,r*4.6,r*4.6)
   c.lineWidth=1.1;c.strokeStyle=col+'b3';c.beginPath();c.arc(u,v,r,0,TAU);c.stroke()
   c.lineWidth=2.7;c.strokeStyle=col;c.beginPath();c.arc(u,v,r,-PI/2,-PI/2+progress*TAU);c.stroke()
   c.fillStyle='#fffdeb';c.beginPath();c.arc(u,v,pinch?4.6:3.2,0,TAU);c.fill()
   if(pose==='open'){
     for(let j=0;j<9;j++){let a=clock*1.7+j*TAU/9,z=28+9*sin(j*3+a);c.fillStyle=col;c.beginPath();c.arc(u+cos(a)*z,v+sin(a)*z,1.3+sin(a),0,TAU);c.fill()}
   }
 }
 c.restore()
}
function reset(){
 gestures.reset();cancelGrab();pending=[];hot=handKey=null;grip=null
 document.body.classList.remove('flight');fx.clear();duo.clear();world.reset();ui.palette(0);ui.close();syncMenu();$('#wishFloat').hidden=true
 ui.note('圣诞树已还原');sound('star')
}
function bind(){
 const unlock=()=>{if(soundsOn)sounds.unlock()}
 window.addEventListener('pointerdown',unlock,{passive:true,capture:true})
 window.addEventListener('keydown',unlock,{passive:true,capture:true})
 $('#start').onclick=()=>{if(camera.active)camera.stop();else {ui.clean(false);camera.start()}}
 $('#eye').onclick=()=>{let closed=camBox.classList.toggle('compact');icon('#eye',closed?'eye':'eyeoff',closed?'显示预览':'隐藏预览')}
 $('#sound').onclick=async()=>{
   soundsOn=!soundsOn
   icon('#sound',soundsOn?'sound':'muted',soundsOn?'关闭音效':'开启音效')
   $('#sound').setAttribute('aria-pressed',String(soundsOn))
   let ok=await sounds.enable(soundsOn)
   if(ok&&soundsOn)sound('bell')
   ui.note(soundsOn?(ok?'音效已开启':'浏览器未能播放音效'):'音效已关闭')
 }
 $('#snow').onclick=snow;$('#aur').onclick=()=>trigger('horns')
 $('#reset').onclick=reset;$('#spin').onclick=()=>{world.toggle();syncMenu()}
 $('#mail').onclick=()=>{gestures.reset();cardPending=true;hot=handKey=null}
 document.querySelectorAll('.swatches button').forEach((b,i)=>b.onclick=()=>palette(i))
 window.addEventListener('keydown',e=>{
   if(card.active||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
   let k=e.key.toLowerCase()
   if(k==='escape'){ui.close();ui.clean(false);$('#toast').hidden=true;world.setZoom(1)}
   if(k==='h')ui.clean(!document.body.classList.contains('clean'))
   if(k==='r')reset()
   if(k==='g')$('#guide').click()
   if(k==='m')$('#sound').click()
   if(k==='f')$('#full').click()
   if(k==='arrowleft'||k==='arrowright')world.rotate((k==='arrowleft'?-1:1)*PI/3)
   if(k==='arrowup'||k==='arrowdown')world.setZoom(world.zoom*(k==='arrowup'?1.14:.875))
 })
 function get(e){return {x:e.clientX/W,y:e.clientY/H}}
 function info(){
   let [a,b]=pointers.values()
   return {gap:Math.max(6,Math.hypot((a.x-b.x)*W,(a.y-b.y)*H)),x:(a.x+b.x)*.5,y:(a.y+b.y)*.5}
 }
 stage.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   const {x,y}=get(e)
   stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x,y})
   mouse=null;hot=null
   if(pointers.size===2){cancelGrab();touchZoom={...info(),z:world.zoom};return}
   if(pointers.size!==1)return
   startGrab(x,y);stage.style.cursor='grabbing'
 })
 stage.addEventListener('pointermove',e=>{
   let p=get(e),{x,y}=p
   if(pointers.has(e.pointerId)){
     pointers.set(e.pointerId,p)
     if(touchZoom&&pointers.size===2){world.setZoom(touchZoom.z*info().gap/touchZoom.gap,touchZoom.x,touchZoom.y);return}
     if(grab&&!grab.cam){motion(x,y)}
     return
   }
   if(e.pointerType!=='touch'&&!pointers.size&&!grab?.cam){
     let k=hit(x,y)
     stage.style.cursor=k!=null?'pointer':'grab'
     mouse=k!=null?{k,x,y,until:clock+1.56}:null
     if(!reduced&&clock>restUntil){fx.trace(x,y,clock<restUntil+.09);restUntil=clock+.021}
   }
 })
 const up=e=>{
   if(!pointers.has(e.pointerId))return
   pointers.delete(e.pointerId)
   let {x,y}=get(e)
   if(!touchZoom&&!grab?.cam)releaseGrab(x,y,e.type!=='pointerup')
   if(!pointers.size){touchZoom=null;stage.style.cursor='grab';syncMenu()}
 }
 for(let type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,up)
 stage.addEventListener('pointerleave',()=>{mouse=null})
 stage.addEventListener('wheel',e=>{
   e.preventDefault();const {x,y}=get(e)
   world.setZoom(world.zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?22:1)*.00176,-.28,.28)),x,y)
 },{passive:false})
 window.addEventListener('resize',resize)
 window.addEventListener('blur',()=>{pointers.clear();touchZoom=null;cancelGrab();mouse=null})
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){gestures.reset();pointers.clear();touchZoom=null;cancelGrab()}
   else then=performance.now()
 })
}
function loop(now){
 let dt=clamp((now-then)*.001,0,.09)||.001
 then=now
 if(!paused&&!card.active){
   clock+=dt
   if(camera.live&&clock-hintClock>6.5){
     hintClock=clock;hintId=(hintId+1)%hints.length
     $('#tiptext').textContent=hints[hintId]
   }
   if(grip&&clock>screenGrip)grip=null
   if(camera.live&&performance.now()-lastCamera>690&&liveHands.some(Boolean))gestures.reset()
   if(pending.length){let entries=pending;pending=[];for(let e of entries){if(e.t<=clock)e.fn();else pending.push(e)}}
   world.update(clock,dt,grip)
   let hand=liveHands.find(e=>e?.primary)
   hot=hand&&handKey!=null?shine(handKey,hand.x,hand.y):mouse&&mouse.until>clock?shine(mouse.k,mouse.x,mouse.y):null
   fx.paint(clock,dt,palm,hot)
   duo.draw(clock,dt,liveHands,W,H)
   if(cardPending){
     cardPending=false
     try{card.open()}catch(err){console.error(err);ui.toast('当前浏览器无法生成贺卡，请用 Chrome 重试。')}
   }
   drawHands()
   if(debug)debug.ticks++
   if(clock>1.25&&quality>.56&&dpr>.74&&!document.hidden)perf.push(dt)
   if(perf.length>=42){
     let avg=perf.reduce((a,b)=>a+b,0)/perf.length;perf=[]
     if(avg>.034&&dpr>.74){quality=max(.55,quality*.85);resize()}
   }
 }
 requestAnimationFrame(loop)
}
async function start(){
 try{
   await Promise.all([town.decode().catch(()=>{}),document.fonts.load('64px Vibes').catch(()=>{})])
   world=createScene(surface,lost=>{paused=lost;status.hidden=!lost;msg.textContent='显卡连接中断，正在恢复画面…'})
   bind();resize();syncMenu();then=performance.now()
   if(world.perf.mode==="canvas")ui.note("已启用轻量画面，手势仍可使用",4400)
   if(__TEST__)window.lab={world,fx,debug,camera,trigger,demo,hit,clickObject,onGesture,get pose(){return name.textContent},ui,get dpr(){return dpr}}
   $('#start').title='开启摄像头识别手势，画面只在本机处理'
   status.hidden=true
   loop(then)
   document.body.dataset.ready='true'
 }catch(err){
   console.error(err);status.hidden=false
   msg.textContent='场景未能启动。请在已开启图形加速的新版 Chrome 中打开完整文件。'
 }
}
start()
