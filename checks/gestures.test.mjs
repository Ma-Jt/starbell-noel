// node --test checks/gestures.test.mjs
// Synthetic landmark tests run locally without a camera.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createGestures } from '../src/gestures.js';

const poses = {
  open: 'imrp', point: 'i', victory:'im', horns:'ip', three:'imr',
  thumb:'', call:'p', fist:'', pinch:'imrp'
};
function mock(pose, cx=.5, cy=.53, { scale=.105, mirror=1, roll=0, aspect=4/3, gap=.14 }={}) {
  const h = [[0,.69,0],[-.34,.42,-.04],[-.49,.14,-.11],[-.27,-.08,-.23],[.15,-.21,-.26]];
  if (pose==='thumb' || pose==='call') {
    h[3]=[-.69,-.48,-.13];
    h[4]=[-.89,-1.1,-.14];
  }
  for (const [digit,x,y] of [['i',-.45,-.28],['m',-.14,-.40],['r',.15,-.34],['p',.445,-.21]]) {
    h.push([x,y,0]);
    const n = digit==='p' ? .77 : 1;
    if (poses[pose].includes(digit)) {
      for (const k of [.44,.76,1.04]) h.push([x+x*k*.25,y-n*k,-.09*k]);
    } else h.push([x,y-.27,-.20],[x+.015,y-.09,-.46],[x+.028,y+.09,-.21]);
  }
  if (pose==='pinch') h[4]=[h[8][0]+gap,h[8][1],h[8][2]];
  if (pose==='fist') h[4]=[h[8][0]+.09,h[8][1],h[8][2]];
  const c=Math.cos(roll),s=Math.sin(roll);
  return h.map(([x,y,z]) => ({
    x:cx+scale*mirror*(x*c-y*s),
    y:cy+scale*aspect*(x*s+y*c), z:z*scale
  }));
}

function driver(dt=40, aspect=4/3) {
  let t=0;
  const events=[];
  const g=createGestures(e=>{
    assert.ok([0,1].includes(e.id));
    assert.equal(typeof e.primary,'boolean');
    assert.ok(e.x>=0 && e.x<=1 && e.y>=0 && e.y<=1,e.type+' has invalid coordinates');
    if (e.type==='move') assert.ok(e.progress>=0 && e.progress<=1);
    else if (e.type!=='lost') assert.ok(e.primary,e.type+' must be primary');
    events.push({...e,t});
  });
  function feed(hands,n=1) {
    for(let i=0;i<n;i++,t+=dt) g.update(hands,t,aspect);
  }
  return { feed, reset:g.reset, events, by:key=>events.filter(e=>e.type===key) };
}
const triggered = events => events.filter(e=>!['move','lost','pinchmove','zoom'].includes(e.type)).map(e=>e.type);

test('单手左右镜像、旋腕、距离、帧率、画幅对姿态无影响，保持时不重触',()=>{
  for (const pose of Object.keys(poses)) for (const mirror of [1,-1]) for (const aspect of [4/3,16/9,9/16]) {
    for (const dt of [17,66,125,250]) {
      const d=driver(dt,aspect), roll=pose==='thumb' ? .16 : .72*mirror;
      const marker=mock(pose,.5,.53,{mirror,aspect,roll,scale:mirror>0?.07:.17});
      d.feed([marker],Math.ceil(2300/dt));
      assert.deepEqual(triggered(d.events),[pose==='pinch'?'pinchstart':pose],pose+' '+[mirror,dt,aspect]);
    }
  }
});

test('短暂掠过、跟踪抖动、无效输入不触发手势；松开后可重复',()=>{
  const d=driver();
  d.feed([[]]);
  d.feed([Array(21).fill({x:0,y:0})]);
  d.feed([mock('open')],4);
  d.feed([mock('point')],2);
  d.feed([mock('horns')],4);
  assert.deepEqual(triggered(d.events),[]);
  d.feed([mock('victory')],16);
  d.feed([mock('open')],2);
  d.feed([mock('victory')],23);
  d.feed([mock('open')],5);
  d.feed([mock('victory')],15);
  assert.deepEqual(triggered(d.events),['victory','victory']);
});

test('指尖映射已镜像，指针可触达屏幕四周',()=>{
  const d=driver();
  for(const x of [.95,.75,.6,.45,.3,.1]) d.feed([mock('point',x,x)],14);
  const moves=d.by('move').filter(e=>e.pose==='point');
  assert.ok(moves[0].x<.01 && moves[0].y>.88);
  assert.ok(moves.at(-1).x>.99 && moves.at(-1).y<.01);
  assert.equal(d.by('point').length,1);
});

test('捏合阈值有迟滞，短时遮挡不中断，松开时保留最后抓取点',()=>{
  const d=driver();
  d.feed([mock('pinch',.38)],6);
  d.feed([],2);
  for(let k=0;k<10;k++) d.feed([mock('pinch',.38+.021*k,.53,{gap:.34})]);
  d.feed([mock('open',.7)],4);
  assert.deepEqual(triggered(d.events),['pinchstart','pinchend']);
  const tail=d.by('pinchmove').at(-1), end=d.by('pinchend')[0];
  assert.ok(d.by('pinchstart')[0].x-tail.x>.18);
  assert.equal(end.cancelled,false);
  assert.deepEqual([end.x,end.y],[tail.x,tail.y]);
});

test('捏合后收拳只释放挂件，丢手和重置取消拖动并清理光标',()=>{
  const d=driver();
  d.feed([mock('pinch')],5);
  d.feed([mock('fist')],20);
  d.feed([mock('pinch')],5);
  d.feed([mock('open')],4);
  d.feed([mock('fist')],20);
  d.feed([mock('pinch')],6);
  d.feed([],7);
  d.feed([mock('pinch')],5);
  d.reset();
  d.reset();
  assert.deepEqual(d.by('pinchend').map(e=>e.cancelled),[false,false,true,true]);
  assert.equal(d.by('lost').length,2);
  assert.equal(d.by('fist').length,0);
});

test('横扫方向与镜像画面一致，慢移与纵向移动不触发横扫',()=>{
  for(const direction of [-1,1]) {
    const d=driver();
    const x=i=>.5+direction*(.27-i*.054);
    d.feed([mock('open',x(0))],12);
    for(let i=1;i<=10;i++) d.feed([mock('open',x(i))]);
    d.feed([mock('open',x(10))],34);
    assert.deepEqual(triggered(d.events),['swipe']);
    assert.equal(d.by('swipe')[0].direction,direction>0?'right':'left');
  }
  const d=driver();
  for(let i=0;i<60;i++) d.feed([mock('open',.25+i/120)]);
  for(let i=0;i<10;i++) d.feed([mock('open',.75,.27+i*.05)]);
  assert.equal(d.by('swipe').length,0);
});

test('双掌重排不交换身份，平缓拉近、拉远是一次连续缩放',()=>{
  const d=driver();
  for(let i=0;i<=60;i++) {
    const span=i<=20 ? .17+.009*i : .35-.0065*(i-20);
    const pair=[mock('open',.5-span),mock('open',.5+span)];
    d.feed(i%2?pair:pair.reverse());
  }
  d.feed([],8);
  assert.deepEqual(triggered(d.events),['zoomstart','zoomend']);
  assert.ok(Math.max(...d.by('zoom').map(e=>e.ratio))>1.95);
  assert.ok(Math.min(...d.by('zoom').map(e=>e.ratio))<.72);
  assert.ok(d.by('move').filter(e=>e.primary).every(e=>e.id===0));
  assert.equal(d.by('lost').length,2);
});

test('高速合掌，含合拢途中一手被遮挡，只触发一次击掌',()=>{
  for(const occluded of [false,true]) {
    const d=driver(50);
    for(let i=0;i<8;i++) {
      const span=.31-i*.038;
      d.feed([mock('open',.5-span),...(occluded&&i>=6?[]:[mock('open',.5+span)])]);
    }
    d.feed([],7);
    assert.deepEqual(triggered(d.events),['clap']);
  }
});

test('双手分腕，拇指和食指分别相接比心，只有一次爱心事件',()=>{
  const d=driver();
  const a=mock('open',.34),b=mock('open',.66);
  for(const h of [a,b]) {
    h[4]={x:.5,y:.56,z:-.08};
    h[8]={x:.5,y:.4,z:-.06};
  }
  d.feed([a,b],52);
  d.reset();
  assert.deepEqual(triggered(d.events),['heart']);
});

test('两指牵灯、双拳水晶球、双 V 巡游分别触发，单手动作不叠加',()=>{
  for (const [kind,action] of [['point','garland'],['victory','parade'],['fist','globe']]){
    const d=driver(73)
    d.feed([mock(kind,.24),mock(kind,.76)],19)
    d.feed([],5)
    assert.deepEqual(triggered(d.events),[action])
  }
})
