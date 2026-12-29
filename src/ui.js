import {Video,VideoOff,Hand,Check,Heart,Mail,RotateCcw,Volume2,VolumeX,Maximize,Minimize,Orbit,MoveHorizontal,Star,SlidersHorizontal,Eye,EyeOff,Snowflake,MountainSnow,ChevronRight,HandFist,Pointer,HandMetal,HandGrab,Sparkles,Gift,MoveDiagonal,ThumbsUp,TrainFront,PartyPopper,Sparkle,HandHeart,MoonStar,X,WandSparkles,Cookie,CandyCane,Download,Bell,Flame,MousePointer2,TreePine} from "lucide"
import {themes} from './lights.js'
import {PI,TAU,clamp,min,max,sin,cos,canvas,starPath} from './utils.js'
export const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const shapes={garland:Sparkles,parade:PartyPopper,globe:Snowflake,loop:Orbit,sound:Volume2,muted:VolumeX,mail:Mail,settings:SlidersHorizontal,full:Maximize,small:Minimize,snow:Snowflake,mountains:MountainSnow,spin:Orbit,reset:RotateCcw,hide:EyeOff,eye:Eye,eyeoff:EyeOff,close:X,move:MoveHorizontal,video:Video,videooff:VideoOff,hand:Hand,spark:Sparkles,star:Star,save:Download,arrow:ChevronRight,ok:Check,magic:WandSparkles,point:Pointer,pinch:HandGrab,open:Hand,fist:HandFist,victory:Sparkle,thumb:ThumbsUp,horns:HandMetal,swipe:MoveHorizontal,three:Gift,call:TrainFront,clap:PartyPopper,heart:HandHeart,zoom:MoveDiagonal,moon:MoonStar,bell:Bell,lantern:Flame,flake:Snowflake,candy:CandyCane,ginger:Cookie,bow:Heart,ball:Sparkle,tree:TreePine,tap:MousePointer2}
function svg(name){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+shapes[name].map(([tag,opts])=>'<'+tag+' '+Object.entries(opts).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
}
export function icon(el,name,label){
 if(typeof el==='string')el=$(el)
 el.innerHTML=svg(name)
 if(label)el.title=label
 if(el.title)el.setAttribute('aria-label',el.title)
}
export const tutorial=[
 [
  ['point','食指指向','指向挂饰、星星或礼物，停留半秒触发惊喜。'],
  ['pinch','拇指与食指捏合','在挂饰上捏住再移动。也可从空中捏一件新饰品，松在空枝上。'],
  ['loop','食指画圈','在空中慢慢画个完整的大圈，唤来流星雨。'],
  ['open','张开手掌','让灯光逐层亮起，移动手掌拨开飘雪。'],
  ['fist','握起拳头','把灯串吸入掌心，带着它移动。松手让星光归位。'],
  ['swipe','左右挥手','伸开五指快速横扫，转到树的另一面。'],
  ['victory','比个 V','伸出食指和中指召唤雪橇，点中驯鹿会掉礼物。'],
  ['thumb','竖起大拇指','给圣诞树换一组灯光和玻璃球。'],
  ['three','伸出三根手指','食指、中指、无名指一起竖起，依次打开五个礼盒。'],
  ['call','打电话的手势','只伸出拇指和小指，吹响小火车的汽笛。'],
  ['horns','摇滚手势','只竖起食指和小指，让极光在夜空出现或隐去。']
 ],
 [
  ['zoom','张开双掌','两手同时入镜，慢慢拉开或靠近来缩放。'],
  ['clap','双掌快速合拢','双掌朝向镜头，从两侧快速靠拢，点燃烟花。'],
  ['garland','两手各伸一根食指','两指之间牵出星星灯串，试着左右移动手指。'],
  ['globe','双手握拳','托起装着迷你圣诞树的水晶球，两拳拉开让它变大。'],
  ['parade','双手比 V','让雪橇、礼物、极光和烟花一起登场。'],
  ['heart','双手比心','两根食指在上、拇指在下，指尖相接，送出心形祝福。']
 ],
 [
  ['star','树顶星愿','点亮金星，读出贺卡上的祝福。右上角信封可改写。'],
  ['moon','月牙与流星','点月牙或在星空里画个圈，许下一场流星雨。'],
  ['ball','水晶彩球','拨动彩球，让它变色，洒下一串金粉。'],
  ['bell','金色铃铛','敲响一圈声波，晃动其他挂饰。'],
  ['flake','冰晶雪花','在轻雪、大雪与雪停之间切换。'],
  ['lantern','小小灯笼','送一群心愿灯飞向远处的群山。'],
  ['candy','拐杖糖','轻触糖果，撒出糖纸和彩屑。'],
  ['ginger','姜饼人','跟着它的笑脸去找一份礼物。'],
  ['bow','丝带蝴蝶结','让缎带变成一捧跳动的小爱心。']
 ]
]
const swatches=[['linear-gradient(135deg,#ffef91,#f89425)','#ffad4e55'],['linear-gradient(125deg,#c7f7ff,#4382f7)','#77d6fb44'],['linear-gradient(125deg,#ff9eaa,#ea2260)','#ff3c7755'],['conic-gradient(#90eacc,#7f9fff,#ea6bb2,#ffa83e,#74dbb0)','#63efdd33']]
export function createUI(preview){
 for(let el of all('[data-icon]'))icon(el,el.dataset.icon)
 const pages=all('.sections button'), cards=$('#cards'), guide=$('#book'), panels=$('#view'), cta=$('#guide')
 let seen=new Set()
 function refresh(){
   $('#total').textContent='已识别 '+seen.size+' / '+(tutorial[0].length+tutorial[1].length)+' 种手势'
   for(let el of all('.entry')){
     let on=seen.has(el.dataset.key)
     if(on===el.classList.contains('done'))continue
     el.classList.toggle('done',on);el.lastChild.outerHTML=svg(on?'ok':'arrow')
   }
 }
 function render(k){
   pages.forEach((b,j)=>{b.classList.toggle('chosen',k===j);b.setAttribute('aria-pressed',k===j)})
   cards.innerHTML=tutorial[k].map(([name,title,desc])=>'<button class="entry" data-key="'+name+'"><i>'+svg(name)+'</i><span><b>'+title+'</b><small>'+desc+'</small></span>'+svg('arrow')+'</button>').join('')
   for(let el of all('.entry'))el.onclick=()=>{if(innerWidth<1110)close();preview(el.dataset.key)}
   cards.scrollTop=0;refresh()
 }
 function close(){
   panels.hidden=guide.hidden=true
   cta.setAttribute('aria-expanded','false');$('#settings').setAttribute('aria-expanded','false')
 }
 function show(panel){
   let hidden=panel.hidden;close()
   if(hidden){
     panel.hidden=false
     if(panel===guide)cta.setAttribute('aria-expanded','true')
     else $('#settings').setAttribute('aria-expanded','true')
   }
 }
 cta.onclick=()=>show(guide);$('#bookClose').onclick=close;$('#settings').onclick=()=>show(panels)
 pages.forEach((b,i)=>b.onclick=()=>render(i))
 render(0)
 let toastTimer,annTimer,wishTimer
 function note(text,d=2100){
   const el=$('#announcement');el.textContent=text;el.classList.add('visible')
   clearTimeout(annTimer);annTimer=setTimeout(()=>el.classList.remove('visible'),d)
 }
 function toast(text,d=6200){
   const el=$('#toast');el.firstElementChild.textContent=text;el.hidden=false
   clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,d)
 }
 function wish(text){
   const el=$('#wishFloat');el.textContent=text;el.hidden=true;void el.offsetWidth;el.hidden=false
   clearTimeout(wishTimer);wishTimer=setTimeout(()=>el.hidden=true,5100)
 }
 $('#toast button').onclick=()=>$('#toast').hidden=true
 function clean(off){
   close();document.body.classList.toggle('clean',off);$('#restore').hidden=!off
 }
 $('#hide').onclick=()=>clean(true);$('#restore').onclick=()=>clean(false)
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#book,#guide,#settings,#view'))close()},{capture:true})
 $('#full').onclick=async()=>{
   try{
     if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
     else{const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
   }catch{clean(true);toast('此浏览器不支持全屏，已切到纯净画面')}
 }
 function fs(){
   const f=document.fullscreenElement||document.webkitFullscreenElement
   icon('#full',f?'small':'full',f?'退出全屏':'进入全屏')
 }
 document.addEventListener('fullscreenchange',fs);document.addEventListener('webkitfullscreenchange',fs)
 $('.swatches').innerHTML=swatches.map(([g,h],i)=>'<button title="'+themes[i].name+'" aria-label="'+themes[i].name+'" style="--gem:'+g+';--flare:'+h+'"></button>').join('')
 function palette(id){
   $('#theme').textContent=themes[id].name
   all('.swatches button').forEach((b,i)=>b.setAttribute('aria-pressed',i===id))
 }
 palette(0)
 return {note,toast,wish,close,clean,palette,seen(name){if(!seen.has(name)&&tutorial.slice(0,2).some(list=>list.some(v=>v[0]===name))){seen.add(name);refresh()}}}
}

const wishDefault='愿你岁岁平安，心中常有星光'
export function createCard(onWish){
 let card=$('#postcard'),proof=$('#proof'),wish=$('#wish'),snap,committed=''
 function paint(text){
   const w=proof.width,h=proof.height,c=proof.getContext('2d'),u=Math.min(w,h)
   c.drawImage(snap,0,0,w,h)
   let g=c.createLinearGradient(0,.8*h,0,h);g.addColorStop(0,'rgba(4,13,33,0)');g.addColorStop(1,'#03132bda');c.fillStyle=g;c.fillRect(0,.8*h,w,.2*h)
   c.strokeStyle='#ffdd9ba8';c.lineWidth=u*.00136;c.strokeRect(.021*u,.021*u,w-.042*u,h-.042*u)
   for(let x of [u*.021,w-u*.021])for(let y of [u*.021,h-u*.021]){
     c.fillStyle='#ffe2a8';starPath(c,x,y,u*.0102,.24,4);c.fill()
   }
   c.fillStyle='#ffe9ad';c.textAlign='center';c.textBaseline='middle'
   c.shadowColor='#13254e';c.shadowBlur=6
   let title=w>h*1.12
   c.font=(title?.062:.098)*u+'px Vibes, serif'
   c.fillText('Merry Christmas',title?w*.181:w*.50,title?h*.171:h*.089,w*(title?.29:.68))
   c.font='500 '+u*.025+'px "Songti SC","SimSun",serif'
   c.fillStyle='#fff0cb'
   c.fillText(text||wishDefault,w*.5,h*.949,w*.83)
   c.shadowBlur=0
 }
 function open(){
   const town=$('#town'),sky=$('#sky'),box=town.getBoundingClientRect()
   const d=clamp(1.85,1,Math.max(1,3200/Math.max(innerWidth,innerHeight)))
   let ctx=canvas(Math.floor(innerWidth*d),Math.floor(innerHeight*d))
   proof.width=ctx.canvas.width;proof.height=ctx.canvas.height;snap=ctx.canvas
   ctx.scale(d,d)
   ctx.drawImage(town,box.left,box.top,box.width,box.height)
   for(const el of [sky,$('#tree'),$('#dust')])ctx.drawImage(el,0,0,innerWidth,innerHeight)
   paint(wish.value.trim())
   card.showModal()
 }
 function save(){
   proof.toBlob(blob=>{
     if(!blob)return
     let a=document.createElement('a'),url=URL.createObjectURL(blob)
     a.href=url;a.download='星铃之夜 · 圣诞贺卡.png';a.click()
     setTimeout(()=>URL.revokeObjectURL(url),15000)
   },'image/png')
 }
 wish.oninput=()=>paint(wish.value.trim())
 $('#cardform').onsubmit=e=>{e.preventDefault();committed=wish.value.trim()||wishDefault;card.close();onWish(committed)}
 $('#save').onclick=save;$('#cardClose').onclick=()=>card.close()
 card.onclick=e=>{if(e.target===card&&e.clientX>0){let r=card.getBoundingClientRect();if(e.clientX<r.x||e.clientY<r.y||e.clientX>r.right||e.clientY>r.bottom)card.close()}}
 return {open,get text(){return committed||wishDefault},get active(){return card.open}}
}
