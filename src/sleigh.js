// Sky show for the transparent canvas above the winter scene. All distances are CSS pixels.
const TAU = Math.PI * 2
const { sin, cos, exp, min, max, abs } = Math
const clamp = (x, a=0, b=1) => min(b, max(a, x))
const rand = (a, b) => a + (b-a)*Math.random()
const pick = arr => arr[Math.floor(Math.random()*arr.length)]
const alpha = (ctx, v) => { ctx.globalAlpha = clamp(v) }
const paths = new Map()
const haloes = new Map()
const light = '#fff7d1', honey = '#ffbc49', gold = '#ffd875'
function shape(c, d, fill, stroke, lw=1) {
  let p = paths.get(d)
  if (!p) { p = new Path2D(d); paths.set(d,p) }
  if (fill) { c.fillStyle = fill; c.fill(p) }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(p) }
}
function wash(c,y0,y1,...colors) {
  const g = c.createLinearGradient(0,y0,0,y1)
  colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x))
  return g
}
function dot(c,x,y,r,color,ry=r) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x,y,r,ry,0,0,TAU)
  c.fill()
}
function halo(c,x,y,r,color,opacity) {
  if (r<.2 || opacity<=.003) return
  let stamp = haloes.get(color)
  if (!stamp) {
    stamp = document.createElement('canvas')
    stamp.width = stamp.height = 96
    const s = stamp.getContext('2d')
    const g = s.createRadialGradient(48,48,0,48,48,48)
    for (const [u,a] of [[0,'ff'],[.065,'ca'],[.17,'69'],[.35,'2e'],[.62,'10'],[1,'00']]) g.addColorStop(u,color+a)
    s.fillStyle=g
    s.fillRect(0,0,96,96)
    haloes.set(color,stamp)
  }
  const old=c.globalAlpha
  alpha(c,old*opacity)
  c.drawImage(stamp,x-r,y-r,r*2,r*2)
  c.globalAlpha=old
}
function shine(c,x,y,r,color=light) {
  c.fillStyle=color
  c.beginPath()
  c.moveTo(x-r*.76,y)
  c.lineTo(x-r*.127,y-r*.134)
  c.lineTo(x,y-r)
  c.lineTo(x+r*.127,y-r*.134)
  c.lineTo(x+r*.76,y)
  c.lineTo(x+r*.127,y+r*.134)
  c.lineTo(x,y+r)
  c.lineTo(x-r*.127,y+r*.134)
  c.closePath()
  c.fill()
}

function parcel(c,body,band) {
  c.fillStyle = body
  c.fillRect(-12,-11,24,22)
  shape(c,'M-12 -5H12V-2H-12ZM4 -2H12V11H-11V9H4Z','#1e092749')
  shape(c,'M-13 -12H13V-5H-13Z',body,light,.6)
  shape(c,'M-9 -11Q-13 -17 -10 -18Q-6 -20 0 -12Q7 -21 10 -18Q13 -14 8 -11H6Q10 -16 9 -16Q7 -17 2 -11V11H-2V-11Q-8 -17 -9 -16Q-10 -15 -7 -11Z',band)
  shape(c,'M-13 -11H13M-11 -4V9M-1 -10V9',null,'#fff7d18a',1.2)
  shape(c,'M12 -4V11H-11',null,'#37162a66',1)
  dot(c,0,-12,2.3,band)
  dot(c,-.6,-13.2,.95,light)
  shape(c,'M-7 0V4M-9 2H-5M7 4V7M5.5 5.5H8.5',null,band,1)
}
function placedParcel(c,x,y,a,s,body,band) {
  c.save()
  c.translate(x,y)
  c.rotate(a)
  c.scale(s,s)
  parcel(c,body,band)
  c.restore()
}

// Small, hand-engraved runners, velvet carriage and a load that moves on the springs.
function carriage(c,t) {
  const brass=wash(c,4,45,'#d87c27',light,'#df8b30','#fff1a8','#b75520')
  const red=wash(c,-46,30,'#ff9e51','#e63031','#b00f27','#610d2c')
  shape(c,'M-85 33Q-73 35 -69 23M-61 34Q-47 30 -49 17M32 33Q43 29 38 19M54 33Q66 26 59 14',null,'#96441f',5)
  shape(c,'M-85 33Q-73 35 -69 23M-61 34Q-47 30 -49 17M32 33Q43 29 38 19M54 33Q66 26 59 14',null,gold,2)
  shape(c,'M-107 34Q-94 42 43 41Q76 41 87 23C99 3 72 -2 72 12C72 20 84 19 81 10C87 21 72 38 40 37L-107 31Z',brass,'#8d411b',1)
  shape(c,'M-99 35Q-74 39 46 39Q74 39 85 22Q94 7 82 6',null,light,1.4)
  shape(c,'M-90 -43C-88 -15 -68 17 -48 17L44 18Q63 15 70 -20Q53 -6 36 -14C10 -20 -48 -12 -90 -43Z','#471123','#da952a',4)
  c.save()
  c.translate(0,1.3*sin(t*7.6))
  placedParcel(c,-9,-36,-.1,2.1,'#00706c',gold)
  placedParcel(c,5,-64,.05,1.34,'#be193c','#ffe17a')
  placedParcel(c,30,-31,.21,1.58,'#f5992e','#ffecb6')
  placedParcel(c,47,-19,.36,1.03,'#2e736b','#ffe792')
  c.save()
  c.translate(-47,-27)
  c.rotate(-.08+.035*sin(t*3.7))
  shape(c,'M-35 -45L-19 -40L-25 -54L-9 -47L-1 -54Q5 -44 -9 -32C25 -29 42 11 16 27H-21Q-50 1 -21 -32Z',wash(c,-53,18,'#fa633e','#dc1b23','#8e0726','#551126'),'#85301c')
  shape(c,'M-18 -31Q-36 -20 -30 3Q-28 -13 -11 -30L-8 -19L-10 -32Z','#ff703e')
  shape(c,'M-22 -34Q-13 -32 -7 -35M-22 -31Q-13 -29 -8 -33M-19 -32Q-36 -30 -26 -12',null,gold,2.1)
  shine(c,-10,-8,6)
  shine(c,2,-17,3.5)
  c.restore()
  c.restore()
  shape(c,'M-96 -45C-77 -64 -53 -20 -29 -13C-7 -6 22 -7 43 -14C62 -20 61 -42 81 -31C98 -21 86 -6 75 -14C86 -1 63 25 40 26H-44Q-85 23 -88 -28Z',red,'#853016',2)
  shape(c,'M-82 -31C-52 -3 -38 2 -7 2C47 2 52 -13 65 -17C47 4 35 6 -6 6Q-55 6 -82 -31Z','#f59442')
  shape(c,'M-69 11Q-58 22 -39 22H40Q57 21 65 10C57 20 50 27 37 28H-36Q-60 28 -69 11Z',brass)
  shape(c,'M-92 -37C-102 -40 -94 -53 -81 -45C-57 -31 -55 -11 -19 -8C20 -4 49 -10 62 -27C78 -46 94 -21 83 -16C76 -12 72 -19 77 -22',null,'#c97221',6.3)
  shape(c,'M-92 -38C-102 -41 -94 -54 -81 -46C-57 -32 -55 -12 -19 -9C20 -5 49 -11 62 -28C78 -47 94 -22 83 -17C76 -13 72 -20 77 -23',null,light,2.2)
  for (let i=0;i<2;i++) {
    c.save()
    c.translate(-2,5)
    c.scale(i?-1:1,1)
    shape(c,'M16 4Q30 1 41 4C64 12 64 -8 53 -6C45 -5 50 2 53 -1M24 3Q34 3 39 10Q34 6 27 6',null,gold,1.45)
    dot(c,19,7,1.8,gold)
    c.restore()
  }
  dot(c,-2,4,17,'#7c2b20')
  dot(c,-2,4,15.7,brass)
  dot(c,-2,4,13.3,'#aa1424')
  c.save()
  c.translate(-2,4)
  for (let i=0;i<6;i++) {
    shape(c,'M0 0V-11M-2.5 -8L0 -5L2.5 -8',null,light,1.5)
    c.rotate(TAU/6)
  }
  c.restore()
  for(let i=0;i<6;i++) {
    const x= [-82,-54,-32,29,52,77][i], y=[-44,-21,-11,-9,-16,-31][i]
    halo(c,x,y,13,honey,.78)
    dot(c,x,y,1.9,light)
    if (i%2) shine(c,x,y,4+4*cos(t*4+i))
  }
  shine(c,-2,4,5+2*sin(t*6))
}

function leg(c,x,y,front,near,stride) {
  const a=front ? .56+.81*stride : -.11-1.04*stride
  const b=front ? -.28+1.40*stride : -1.05-.32*stride
  const fur=near?'#ae5627':'#6f3124'
  c.save()
  c.translate(x,y)
  c.rotate(-a)
  if (front) shape(c,'M-6 -2Q-6 9 -3 18L3 19Q6 9 6 -3Z',fur)
  else shape(c,'M-8 -3Q-9 12 -3 19L3 19Q11 2 8 -5Z',fur)
  shape(c,'M-5 4L-3 18H-1Z',near?'#e68e46':'#9a4925')
  dot(c,0,18,3.3,fur)
  c.translate(0,18)
  c.rotate(a-b)
  shape(c,'M-3 0L-2 15H2L3 0Z',fur)
  shape(c,'M-2.5 8L2.5 9L3 16H-2.7Z',near?'#ffdda4':'#c37d52')
  shape(c,'M-2.9 15H3Q7 16 7 19Q7 21 -3 20Z','#321724','#b16439',.6)
  shape(c,'M-2 14H2',null,light,1)
  c.restore()
}
function deer(c,t,i) {
  const phase=7.5*t + i*1.23
  const crest=cos(phase)
  const fur=wash(c,-22,15,'#f6ba6d','#c26d33','#9f4623','#7e301d')
  const trim=wash(c,-32,12,'#fffddc','#ffde9f','#e69650')
  const scarf=['#bd152f','#007976','#d72037'][i], stripe=i===1?'#90e3cd':'#ff9153'
  c.save()
  c.rotate(.04*sin(phase)-.037)
  leg(c,-29,2,false,false,cos(phase+.93))
  leg(c,10,5,true,false,cos(phase-.95))
  c.save()
  c.translate(-39,-6)
  c.rotate(.26*sin(phase+.8))
  shape(c,'M4 -5Q-7 -15 -22 -11Q-18 -3 1 2Z',fur,'#d9904b')
  shape(c,'M-20 -10Q-16 -2 1 2Q-6 -1 -12 -8Z',light)
  c.restore()
  shape(c,'M-41 -6C-36 -24 -12 -12 -2 -14Q9 -15 21 -31L37 -19C27 9 21 18 1 16C-20 11 -47 23 -41 -6Z',fur,'#a14d24',1)
  shape(c,'M-39 -8C-34 -18 -15 -12 -7 -12Q-28 -10 -32 -7Z','#f8b16c')
  shape(c,'M-42 -5Q-42 12 -32 11Q-23 8 -12 13Q5 17 12 12C-4 15 -11 6 -30 6Q-36 4 -39 -7Z',trim)
  shape(c,'M34 -21Q29 13 9 17Q25 7 20 -18Z',trim)
  shape(c,'M-25 -11Q-14 -11 -8 -12L-10 1Q-17 4 -26 -1Z','#943028','#ffc661',1.1)
  shape(c,'M-17 4L-18 14M-23 3L-24 12',null,'#853a1d',2.7)
  for(const [x,y] of [[-34,-5],[-29,-7],[-31,-1],[-4,-6],[1,-9],[-1,-2]]) dot(c,x,y,1.1,light)
  leg(c,-32,1,false,true,cos(phase-.15))
  leg(c,14,4,true,true,cos(phase+.05))
  // Collar and two ribbon ends.
  c.save()
  c.translate(10,-21)
  c.rotate(.13*sin(t*5.1+i))
  shape(c,'M1 -4Q-12 -14 -32 -7Q-42 -5 -51 -13L-48 -6L-55 -4Q-44 1 -33 -1Q-12 -8 1 6Z',scarf)
  shape(c,'M0 -3Q-12 -16 -24 -18Q-33 -19 -43 -15L-38 -13L-42 -9Q-19 -15 -1 5Z',scarf)
  shape(c,'M0 -1Q-19 -18 -35 -14M-9 -3Q-24 -9 -43 -4',null,stripe,1.2)
  c.restore()
  shape(c,'M9 -22L14 -28Q27 -20 36 -17L33 -9Q17 -13 9 -22Z',scarf,'#73231b')
  shape(c,'M12 -22Q20 -16 33 -12',null,gold,1.7)
  dot(c,14,-21,4.1,'#834121')
  dot(c,14,-21,3.2,gold)
  dot(c,14,-21,1.5,'#7a211c')
  dot(c,28,-8,4.8,honey)
  shape(c,'M26 -10Q27 -12 30 -11M24 -7H32',null,light,1.6)
  dot(c,28,-5.6,1,'#7a211c')
  // Side-profile ears, two forked antlers, a small illuminated nose.
  c.save()
  c.translate(30,-26)
  c.rotate(.065*sin(phase+.82))
  shape(c,'M7 -11C14 -16 14 -26 11 -31C19 -35 21 -41 20 -43M12 -26Q8 -28 7 -34M13 -20Q20 -22 22 -28',null,'#bc7337',3.1)
  shape(c,'M-1 -8C-7 -16 -17 -18 -22 -26C-24 -31 -24 -37 -21 -42M-22 -28Q-32 -32 -31 -40M-15 -19Q-28 -18 -36 -27M-10 -17Q-15 -26 -11 -33M-4 -12Q1 -22 -2 -29',null,'#9b491f',5.2)
  shape(c,'M-1 -8C-7 -16 -17 -18 -22 -26C-24 -31 -24 -37 -21 -42M-22 -28Q-32 -32 -31 -40M-15 -19Q-28 -18 -36 -27M-10 -17Q-15 -26 -11 -33M-4 -12Q1 -22 -2 -29',null,'#ffca73',3.2)
  shape(c,'M-21 -42Q-25 -35 -22 -29M-36 -27Q-29 -20 -22 -20M-11 -33Q-14 -28 -11 -20M-2 -29L-2 -24',null,light,1.3)
  shine(c,-21,-42,3.4+2.5*sin(7*t+i))
  shape(c,'M-5 -8Q-13 -18 -26 -16Q-23 -4 -6 -2Z',fur,'#edab53',1)
  shape(c,'M-9 -7Q-12 -11 -22 -14Q-17 -8 -9 -7Z','#ffd4ab')
  shape(c,'M-12 3C-11 -19 9 -18 15 -9Q20 -2 27 -1L27 7Q15 18 0 10Z',wash(c,-13,12,'#ffd28d','#d68239','#a34b24'),'#ab552b',.8)
  shape(c,'M10 6Q12 1 24 -1L27 4Q24 17 1 10Q7 11 10 6Z',trim)
  shape(c,'M14 8Q18 11 22 7',null,'#5a291a',1.2)
  dot(c,6,-4,3.25,'#3e1f25',4)
  dot(c,7,-5.7,1.25,light)
  dot(c,2,2,3.8,'#f68a59',1.9)
  halo(c,27,.8,16+3*crest,i===2?'#ff702d':honey,.75)
  dot(c,26,1,4.2,i===2?'#ff682c':'#ffab36',3.8)
  dot(c,27,0,2.1,light)
  c.restore()
  c.restore()
}

const redSky=['#ff3b52','#ff8051','#ffce75']
const blueSky=['#35d7ff','#5c99ff','#aff7ff']
const goldSky=['#ffb52e','#ffe39a','#fff3cf']
const roseSky=['#fd5981','#f474b1','#ffc465']
const cluster=(colors,kind='sphere')=>{
  const p=[]
  function spray(x,y,color,life,span=.12,weight=1) {
    p.push({x,y,color,life,span,weight,phase:rand(0,TAU)})
  }
  if (kind==='heart' || kind==='star') {
    for(let i=0;i<110;i++) {
      const t=TAU*i/110
      let x,y
      if(kind==='heart') {
        x=sin(t)**3
        y=(-13*cos(t)+5*cos(2*t)+2*cos(3*t)+cos(4*t)-2)/16
      } else {
        const a=TAU*Math.floor(i/11)/10-Math.PI*.5
        const b=a+TAU/10, u=i%11/11
        const r=i%22<11?1:.44
        x=cos(a)*r*(1-u)+cos(b)*(1.44-r)*u
        y=sin(a)*r*(1-u)+sin(b)*(1.44-r)*u
      }
      const r=i%3===0?.79:1
      spray(x*r+rand(-.01,.01),y*r+rand(-.01,.01),r<1?2:i%2,rand(1.21,1.73),.055,rand(.75,1.15))
    }
  } else {
    const willow=kind==='willow'
    const n=willow?68:99
    for(let i=0;i<n;i++) {
      const a=TAU*(i+rand(-.35,.35))/n
      const r=rand(.74,1.15)*(i%3===0?.58:1)
      const x=cos(a)*r,y=sin(a)*r*(willow?.82:1)
      const life=willow?rand(1.44,2.21):rand(1.08,1.72)
      spray(x,y,i%3===0?1:0,life,willow?.59:rand(.16,.28))
      if(i%2===0) spray(x*.97,y*.97,2,life*.76,.08,.58)
    }
  }
  for(let i=0;i<32;i++) {
    const a=TAU*i/32,r=rand(.11,.45)
    spray(cos(a)*r,sin(a)*r,2,rand(.64,1.4),rand(.04,.12),rand(.48,.89))
  }
  return p
}
function shell(delay,x,y,radius,colors,kind,side) {
  return {
    x,y,radius,colors,particles:cluster(colors,kind),age:-delay-.41,
    side,gravity:kind==='willow'?.54:.25,
    end:kind==='willow'?2.28:1.74
  }
}
const expansion=(t)=>1.085*(1-exp(-2.55*t))
function fire(c,s,w,h) {
  const u=s.age, x=s.x*w,y=s.y*h
  const r=s.radius*min(w,h)
  const size=clamp(r/134,.72,1.8)
  if(u<0) {
    if(u<-.41) return
    for(let i=0;i<26;i++) {
      const p=1-clamp((u+.41-i*.005)/.41)
      const qx=x+r*s.side*p,qy=y+r*p*(.93+.82*p)
      alpha(c,(1-i/26)*min(1,(.41+u)*19))
      if(i===0) {
        halo(c,qx,qy,size*26,honey,.85)
        shine(c,qx,qy,size*7)
      }
      dot(c,qx+sin(i*43)*i*.049,qy+cos(i*81)*i*.074,size*(1.9-i*.055),i<10?light:honey)
    }
    return
  }
  alpha(c,1)
  const rad=expansion(u)*r, g=r*s.gravity
  if(u<.72) {
    halo(c,x,y,r*(.46+u*2.8),s.colors[0],(1-u/.72)**2*.8)
    halo(c,x,y,r*(.54+u*.5),light,(1-u/.72)**5)
  }
  // Batch the translucent trails by colour. Their endpoints decelerate in the air.
  const pts=s.particles
  const fall=u*u*g
  for(let k=0;k<3;k++) {
    c.beginPath()
    for(const b of pts) {
      if(b.color!==k || u>b.life*.88) continue
      const t=max(0,u-min(u*.35,b.span*(1-.72*u/b.life)))
      const t2=(u+t)*.5,d=expansion(t)*r,d2=expansion(t2)*r
      c.moveTo(x+d*b.x,y+d*b.y+t*t*g)
      c.lineTo(x+d2*b.x,y+d2*b.y+t2*t2*g)
      c.lineTo(x+rad*b.x,y+rad*b.y+fall)
    }
    c.strokeStyle=s.colors[k]
    c.lineWidth=size*2.65
    alpha(c,min(1,u*8)*max(0,.22-u/s.end*.27))
    c.stroke()
    c.lineWidth=.96*size
    alpha(c,max(0,.79-u/s.end*.89))
    c.stroke()
  }
  for(const b of pts) {
    if(u>b.life) continue
    const phase=u/b.life
    const glow=clamp((1-phase)*2.3)*(.82+.18*sin(u*22+b.phase))
    const xx=x+rad*b.x,yy=y+rad*b.y+fall
    const unit=b.weight*size
    const color=s.colors[b.color]
    alpha(c,glow)
    halo(c,xx,yy,unit*(b.color===2?8:13),color,.97)
    if(b.phase>4.65 && phase>.32) {
      shine(c,xx,yy,(1.77+sin(39*u+b.phase*7))*1.13*unit,light)
    } else dot(c,xx,yy,unit*(1.48-.77*phase),b.color===2 || b.phase<2.44?light:color)
    if(b.phase>3.1 && phase<.75 && u>.16) {
      for(let j=1;j<=3;j++) {
        const t=max(.02,u-b.span*(j*.36+sin(j*3+b.phase)*.17))
        const d=expansion(t)*r
        alpha(c,.46+.41*sin(12*t+b.phase*4))
        dot(c,x+d*b.x+sin(j*45+b.phase)*2,y+d*b.y+g*(t*t+.1)+cos(j*77+b.phase)*2,unit*.7,gold)
      }
    }
  }
}
function ride(u,w,h) {
  const wave=.056*cos(TAU*u)+.018*sin(TAU*2*u)+.01*sin(TAU*3*u)
  return .206*h + min(h,1.17*w)*wave
}
function team(t,w,h) {
  const s=min(h/936,w/800)
  const pos=(w+709*s)*(t/9)-544*s
  return [0,173,314,455].map((v,i)=>{
    const x=pos+v*s
    const u=x/w
    const a=clamp(Math.atan2(ride(u+.003,w,h)-ride(u-.003,w,h),.006*w),-.26,.26)
    const lift=i===0?sin(t*4)*2:-5*cos(7.5*t+(i-1)*1.23)
    return {x,y:ride(u,w,h)+lift*s,a,s}
  })
}
function harness(c,from,to,t) {
  const s=from.s,ax=from.x+from.front*s,ay=from.y-17*s+from.front*s*sin(from.a)
  const bx=to.x+14*s,by=to.y-21*s
  const mx=(ax+bx)/2,my=max(ay,by)+(32+5*sin(7.5*t))*s
  c.strokeStyle='#854120'
  c.lineWidth=2.5*s
  c.beginPath()
  c.moveTo(ax,ay)
  c.quadraticCurveTo(mx,my,bx,by)
  c.stroke()
  c.strokeStyle=gold
  c.lineWidth=1.1*s
  c.stroke()
  for(let i=1;i<6;i++) {
    const u=i/6,v=1-u
    const x=v*ax+u*bx,y=ay*v*v+2*u*v*my+by*u*u
    halo(c,x,y,7*s,honey,.74)
    dot(c,x,y,1.36*s,light)
  }
}
function flight(c,group,t,w,h) {
  const rear=group[0],s=rear.s
  c.save()
  c.globalCompositeOperation='lighter'
  // A continuous pair of wavering light trails with a slowly sinking dust cloud.
  for(let band=0;band<2;band++) {
    const x0=rear.x-74*s
    if(x0<0) continue
    const trail=s*338
    const line=c.createLinearGradient(x0,0,x0-trail,0)
    line.addColorStop(0,'#ffc764c4')
    line.addColorStop(.45,'#ffc7643a')
    line.addColorStop(1,'#ffc76400')
    c.strokeStyle=line
    c.lineWidth=1.65*s
    c.beginPath()
    for(let i=0;i<=48;i++) {
      const u=i/48,x=x0-u*trail
      const y=ride((x+74*s)/w,w,h)+s*(34-74*sin(rear.a)*(1-u)+u*15+sin(11*u+4*t+band*3.14)*u*23)
      if(i===0) c.moveTo(x,y)
      else c.lineTo(x,y)
    }
    c.stroke()
  }
  for(let i=0;i<163;i++) {
    const u=(t*.59+i*.07439)%1
    const x=rear.x-s*(72+u*(262+83*sin(i*79)))
    if(x<0 || x>w) continue
    const y=ride((x+72*s)/w,w,h)+s*(31-72*sin(rear.a)*(1-u)+u*(24+44*sin(i*45))+7*cos(i*7+u*7))
    const v=.65+.35*cos(i*25+t*9),r=(1-u)*v
    alpha(c,r)
    if(i%7===0) {
      halo(c,x,y,s*17,honey,.9)
      shine(c,x,y,s*(4.3+v*4),light)
    } else dot(c,x,y,s*(.45+v*1.47),i%3===0?light:honey)
  }
  alpha(c,1)
  for(const d of group) {
    halo(c,d.x,d.y,119*s,'#ffbb4a',.31)
    for(let i=0;i<15;i++) {
      const u=(t*1.7+i*.311)%1
      const xx=d.x-s*(21+94*u),yy=d.y+s*(34+u*22*cos(i*13)+3*sin(i*34))
      alpha(c,(1-u)*.72)
      dot(c,xx,yy,s*(1.55-u),i%2?gold:light)
    }
    alpha(c,1)
  }
  c.restore()
  for(let i=1;i<4;i++) harness(c,{...group[i-1],front:i===1?76:14},group[i],t)
  for(let i=0;i<4;i++) {
    const d=group[i]
    if(d.x<-120*s || d.x>w+120*s) continue
    c.save()
    c.translate(d.x,d.y)
    c.rotate(d.a)
    c.scale(s,s)
    if(i===0) carriage(c,t)
    else deer(c,t,i-1)
    c.restore()
  }
}
const wrap=['#c82232','#008477','#1d5a96','#ed8e24','#d83b5d']
function rain(c,p,w,h) {
  if(p.age<0) return
  const u=p.age/p.life
  const x=(p.x+p.dx*(1-exp(-3*u))+.02*sin(p.phase+u*6)*u)*w
  const y=(p.y+u*(u*1.1-p.v))*h
  const s=clamp(min(w,h)/770,.73,1.67)*p.size
  alpha(c,clamp((1-u)*5)*clamp(u*15))
  for(let j=8;j>=1;j--) {
    const t=max(0,u-.011*j)
    const xx=(p.x+p.dx*(1-exp(-3*t))+.02*sin(p.phase+t*6)*t)*w
    const yy=(p.y+t*(t*1.1-p.v))*h
    const r=(9-j)*s
    halo(c,xx,yy,r*1.4,honey,.38)
    if(j%2===0) shine(c,xx+sin(p.phase+j)*5,yy,r*.7,light)
  }
  halo(c,x,y,s*37,honey,.72)
  placedParcel(c,x,y,.3*sin(9*u+p.phase)+3.6*u*p.spin,s,p.color,light)
  shine(c,x+4*s,y-16*s,(5+4*sin(u*32+p.phase))*s)
}

export function createSkyShow() {
  let W=1,H=1,airtime=-1,group=null,lastTime
  let gifts=[],shells=[]
  function reset() {
    airtime=-1
    group=null
    lastTime=undefined
    gifts.length=shells.length=0
  }
  function start(type,x=.5,y=.3) {
    if(type==='sleigh') {
      if(group && drop()) return
      airtime=0
      group=null
    }
    if(type!=='fireworks') return
    // Preserve flashes already on screen, replace the delayed part of a previous show.
    shells=shells.filter(s=>s.age>-.35).slice(-7)
    const first=clamp(x,.115,.885)
    shells.push(
      shell(0,first,clamp(y,.14,.69),.156,goldSky,'sphere',.24),
      shell(.62,.211,.31,.148,redSky,'sphere',.38),
      shell(1.06,.785,.24,.164,blueSky,'sphere',-.35),
      shell(1.61,.306,.175,.117,roseSky,'heart',-.23),
      shell(2.06,.716,.383,.127,goldSky,'star',.19),
      shell(2.61,.125,.243,.103,blueSky,'sphere',-.44),
      shell(2.82,.857,.351,.107,redSky,'sphere',.53),
      shell(3.39,.763,.211,.17,goldSky,'willow',-.38),
      shell(3.62,.23,.236,.171,goldSky,'willow',.37)
    )
  }
  function drop() {
    if(!group) return false
    const source=group.find(d=>d.x>=0 && d.x<=W) ||
      group.find(d=>d.x>=-max(42,100*d.s) && d.x<=W+max(42,130*d.s))
    if(!source) return false
    gifts=gifts.slice(-32)
    for(let i=0;i<15;i++) {
      const x=clamp((source.x+(W+709*source.s)*i*.046/9)/W,.025,.975)
      const y=(ride(x,W,H)-source.s*14)/H
      const dir=x<.3?1:x>.7?-1:0
      gifts.push({x,y,dx:rand(-.26,.26)+dir*.21,v:rand(.06,.38),
        spin:rand(-1,1),size:rand(.62,1.22),phase:rand(0,TAU),life:rand(1.67,2.63),
        age:-i*.046,color:pick(wrap)})
    }
    return true
  }
  function hit(x,y) {
    if(!group) return null
    return group.some((d,i)=> {
      const a=max(32,(i===0?119:87)*d.s),b=max(34,(i===0?82:70)*d.s)
      return ((x*W-d.x)/a)**2+((y*H-d.y+15*d.s)/b)**2<=1.15
    })?'sleigh':null
  }
  function draw(c,w,h,timeSec,dtSec) {
    const dt=clamp(dtSec??(lastTime==null?0:timeSec-lastTime),0,.135)
    lastTime=timeSec
    W=w
    H=h
    if(w<=1 || h<=1 || (!shells.length && airtime<0 && !gifts.length)) return
    c.save()
    c.lineCap=c.lineJoin='round'
    c.globalCompositeOperation='lighter'
    if(shells.length) {
      shells=shells.filter(s=>(s.age+=dt)<s.end)
      for(const s of shells) fire(c,s,w,h)
    }
    c.globalCompositeOperation='source-over'
    if(gifts.length) {
      gifts=gifts.filter(p=>(p.age+=dt)<p.life)
      for(const p of gifts) rain(c,p,w,h)
    }
    alpha(c,1)
    if(airtime>=0) {
      airtime+=dt
      group=team(airtime,w,h)
      if(group[0].x>w+464*group[0].s) {
        group=null
        airtime=-1
      } else flight(c,group,airtime,w,h)
    }
    c.restore()
  }
  return {start,draw,drop,hit,reset}
}
