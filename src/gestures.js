// MediaPipe 的 x/y 为不同长度的单位，z 与 x 同尺度。先在相同单位下
// 判断关节与动作，最后才把指针镜像到显示区域。时间一律用毫秒。
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const screenX = x => clamp(0.5 + (0.5 - x) * 1.48);
const screenY = y => clamp(0.5 + (y - 0.47) * 1.47);
const dwell = { point: 175, open: 365, fist: 255, victory: 285, thumb: 300, horns: 310, three: 300, call: 300 };
const lostAfter = 205;

function describe(hand, aspect) {
  if (!hand || hand.length !== 21 || hand.some(p => !Number.isFinite(p?.x + p?.y + (p?.z || 0)))) return;
  const dx = (i, j) => hand[i].x - hand[j].x;
  const dy = (i, j) => (hand[i].y - hand[j].y) / aspect;
  const dz = (i, j) => ((hand[i].z || 0) - (hand[j].z || 0)) * .84;
  const d = (i, j) => Math.hypot(dx(i,j), dy(i,j), dz(i,j));
  const flat = (i, j) => Math.hypot(dx(i,j), dy(i,j));
  const size = .54 * d(0,9) + .46 * d(5,17);
  if (size < .025 || size > 1.1) return;
  const palm = axis => .34 * hand[0][axis] + .165 * (hand[5][axis] + hand[9][axis] + hand[13][axis] + hand[17][axis]);
  const cx = palm('x'), cy = palm('y');

  // 一根伸直的手指在三维中指尖到掌指关节的距离接近总指长，
  // 且指尖比近端关节离腕部更远。这样横转、左右手及镜像可共用阈值。
  const finger = base => {
    const tip = base + 3, joint = base + 1;
    const straight = d(base,tip) / Math.max(.001, d(base,joint) + d(joint,tip-1) + d(tip-1,tip));
    const reach = (d(0,tip) - d(0,joint)) / size;
    if (straight > .845 && reach > .10) return 1;
    if (straight < .765 || reach < .025) return -1;
    return 0;
  };
  const i = finger(5), m = finger(9), r = finger(13), p = finger(17);
  const count = (i > 0) + (m > 0) + (r > 0) + (p > 0);
  const closed = (i < 0) + (m < 0) + (r < 0) + (p < 0);
  const out = d(4,5) > .47 * size && d(4,9) > .66 * size && d(2,4) > .85 * (d(2,3) + d(3,4));
  const thumb = out && dy(2,4) > .34 * size && dy(5,4) > .14 * size;
  // 指尖在握拳时也会相互投影重合。要求至少一指伸展或捏合点位于掌外。
  const gap = flat(4,8) / size;
  const outside = d(0,8) > 1.09 * size && d(5,8) > .365 * size &&
    Math.hypot(hand[8].x - cx, (hand[8].y - cy) / aspect) > .56 * size;
  const mayPinch = (count >= 1 || outside) && Math.abs(dz(4,8)) < .55 * size;
  let pose = 'neutral';
  if (mayPinch && gap < .265) pose = 'pinch';
  else if (count === 0 && closed >= 3) pose = thumb ? 'thumb' : (out && d(4,5) > .72*size ? 'neutral' : 'fist');
  else if (count === 4 || (count === 3 && closed === 0)) pose = 'open';
  else if (i > 0 && m > 0 && r > 0 && p < 0) pose = 'three';
  else if (out && p > 0 && count===1 && closed>=2 && d(4,20) > 1.13*size) pose = 'call';
  else if (i > 0 && m > 0 && r <= 0 && p <= 0 && closed >= 1) pose = 'victory';
  else if (i > 0 && p > 0 && m <= 0 && r <= 0 && closed >= 1) pose = 'horns';
  else if (i > 0 && count === 1 && closed >= 2) pose = 'point';
  return { hand, cx, cy, size, pose, count, gap, hold: mayPinch && gap < .445 };
}

// 两只手形成心形时手腕仍然分开，两对指尖分别相接。
// 同时要求食指在上、拇指在下，排除合掌及一般的双手缩放。
function heartShape(a,b,aspect) {
  const size = (a.size+b.size)/2;
  const gap = i => Math.hypot(a.hand[i].x-b.hand[i].x, (a.hand[i].y-b.hand[i].y)/aspect);
  const rise = h => (h.hand[4].y-h.hand[8].y)/aspect;
  return Math.abs(a.hand[0].x-b.hand[0].x) > size*1.84 &&
    Math.abs(a.cx-b.cx) > size*1.1 && gap(4) < .59*size && gap(8) < .65*size &&
    rise(a) > .28*size && rise(b) > .28*size && rise(a)+rise(b) > .95*size;
}

function position(frame, pose) {
  const { hand: h, cx, cy } = frame;
  if (pose === 'point') return [screenX(h[8].x), screenY(h[8].y)];
  if (pose === 'pinch') return [screenX(.7*h[8].x + .3*h[4].x), screenY(.7*h[8].y + .3*h[4].y)];
  return [screenX(cx), screenY(cy)];
}

function newTrack(id, frame, now) {
  return { id, frame, seen: now, x: null, y: null, vx: 0, vy: 0, raw: '', from: now,
    fired: '', leftAt: null, pose: 'neutral', pinching: false, release: null, trail: [], block: 0, noFistUntil: 0 };
}

// 识别器通常按置信度而非按左右手排列。只保留两条轨迹，以短时
// 速度预测最小化重排时的光标跳变。暂时遮挡时也不转移抓取权。
function match(slots, frames, t, aspect) {
  const cost = (a, b) => {
    const dt = clamp(t-a.seen, 0, 90);
    return Math.hypot(b.cx-a.frame.cx-a.vx*dt, (b.cy-a.frame.cy-a.vy*dt)/aspect)
      + .065 * Math.abs(Math.log(b.size/a.frame.size));
  };
  const [a,b] = slots, [f,g] = frames;
  if (!f || (!a && !b)) return [f,g];
  if (f && g && a && b) return cost(a,f)+cost(b,g) <= cost(a,g)+cost(b,f) ? [f,g] : [g,f];
  if (a && b) return cost(a,f) <= cost(b,f) ? [f,null] : [null,f];
  const single = a || b;
  const first = !g || cost(single,f) <= cost(single,g);
  const near = first ? f : g, other = first ? g : f;
  if (!other && cost(single,near) > .48 && t-single.seen < 160) return a ? [null,near] : [near,null];
  return a ? [near,other] : [other,near];
}

export function createGestures(emit) {
  let slots = [null,null], lead = -1, pair = null, last = null, cooldown = {};
  const send = (s, type, extra) => emit({ type, id:s.id, primary:s.id === lead, x:s.x, y:s.y, ...extra });
  const finishPinch = (s, cancelled) => {
    if (!s?.pinching) return;
    send(s, 'pinchend', { cancelled });
    s.pinching = false;
    s.release = null;
  };
  const finishPair = (reason, now) => {
    if (!pair) return;
    if (pair.zooming) {
      const cancelled = reason === 'clap' || reason === 'heart' || reason === 'reset';
      send(slots[lead], 'zoomend', { ...pair.center, ratio:cancelled ? 1 : pair.ratio, cancelled, reason });
    }
    pair = null;
    for (const s of slots) if (s) {
      s.trail.length = 0;
      s.block = now + 410;
      s.from = now;
    }
  };
  const lose = s => {
    finishPinch(s, true);
    send(s, 'lost', {});
    slots[s.id] = null;
  };
  function reset() {
    finishPair('reset', last || 0);
    for (const s of slots) if (s) lose(s);
    lead = -1;
    last = null;
    cooldown = {};
  }

  function clap(t) {
    const z = pair;
    finishPair('clap',t);
    send(slots[lead],'clap',z.center);
    cooldown.clap = t + 1450;
    pair = { ...z, clapped:true, zooming:false };
  }

  function twoHands(a,b,t,aspect,heart) {
    const distance = Math.hypot(a.cx-b.cx, (a.cy-b.cy)/aspect);
    const center = { x:screenX((a.cx+b.cx)/2), y:screenY((a.cy+b.cy)/2), distance };
    if (!pair) pair = { start:t, seen:t, center, origin:Math.max(.075,distance), ratio:1, smooth:distance,
      history:[], zooming:false, clapped:false, lastOpen:t };
    const z = pair;
    const dt = Math.max(1,t-z.seen);
    z.center = center;
    z.seen = t;
    z.smooth += (distance-z.smooth)*(1-Math.exp(-dt/62));
    if (heart || (z.heartAt != null && t-z.heartSeen < 160)) {
      if (z.zooming) {
        finishPair('heart', t);
        pair = z;
        z.zooming = false;
      }
      z.heartAt ??= t;
      if (heart) z.heartSeen = t;
      if (heart && !z.loved && t-z.heartAt>=300 && t >= (cooldown.heart || 0)) {
        z.loved = true;
        cooldown.heart = t+1450;
        send(slots[lead],'heart',center);
      }
      return;
    }
    if (z.heartAt != null) {
      finishPair('released',t);
      return;
    }
    if (a.count >= 3 && b.count >= 3) z.lastOpen = t;
    z.history.push({ t, distance });
    while (z.history[0].t < t-510) z.history.shift();
    // 从分开状态快速靠拢，慢慢缩小画面不算击掌。
    const close = clamp(.68 * (a.size + b.size), .074, .235);
    const approaching = speed => z.history.some(k => k.distance > close*1.55 &&
      k.distance - distance > .115 && k.distance - distance > (t-k.t)*speed);
    const fast = approaching(.00074);
    z.mayOverlap = fast && distance < close*1.8;
    const strike = (distance < close*1.14 && approaching(.00059)) || (distance < close*1.35 && fast);
    if (!z.clapped && strike && t >= (cooldown.clap || 0)) {
      clap(t);
      return;
    }
    if (t-z.lastOpen > 360 || (z.clapped && distance > close*1.85)) {
      finishPair('released', t);
      return;
    }
    if (z.clapped || t-z.start < 100 || fast) return;
    // 击掌后手掌分开时重新测基准，避免误把回弹当成放大。
    if (t < (cooldown.clap || 0)-290 || (!z.zooming && distance < .085)) {
      z.origin = z.smooth = Math.max(.075,distance);
      z.changeAt = null;
      return;
    }
    if (!z.zooming) {
      if (Math.abs(z.smooth-z.origin) < Math.max(.012,.046*z.origin)) {
        z.changeAt = null;
        return;
      }
      z.changeAt ??= t;
      if (t-z.changeAt < 74) return;
      z.zooming = true;
      send(slots[lead],'zoomstart',{ ...center, ratio:1 });
    }
    z.ratio = clamp(z.smooth/z.origin, .3, 3.5);
    if (Math.abs(z.ratio-1) < .025) z.ratio = 1;
    send(slots[lead],'zoom',{ ...center, ratio:z.ratio });
  }

  function swipe(s,t) {
    const { cx, cy } = s.frame;
    const trail = s.trail;
    if (s.raw !== 'open' || t < (cooldown.swipe || 0) || t < s.block) {
      trail.length = 0;
      return false;
    }
    trail.push({ t, cx, cy });
    while (trail[0].t < t-380) trail.shift();
    if (trail.length < 2) return false;
    const start = trail.find(k => {
      const delta = Math.abs(k.cx-cx);
      const enough = trail.length >= 3 || (t-k.t >= 180 && delta > .24);
      return enough && t-k.t >= 80 && delta > .178 && delta > .00072*(t-k.t) && delta > Math.abs(k.cy-cy)*1.55;
    });
    if (!start) return false;
    const dx = (start.cx-cx)*1.48;
    send(s,'swipe',{ dx, direction:dx > 0 ? 'right' : 'left' });
    s.fired = 'open';
    s.leftAt = null;
    cooldown.swipe = t + 925;
    trail.length = 0;
    return true;
  }

  function update(hands, timeMs, aspect = 4/3) {
    const t = timeMs;
    if (!Number.isFinite(t)) return;
    if (last != null && t < last) reset();
    if (last === t) return;
    const sinceLast = last == null ? 0 : t-last;
    last = t;
    if (!(aspect > 0 && Number.isFinite(aspect))) aspect = 4/3;
    const frames = (hands || []).slice(0,2).map(h => describe(h,aspect)).filter(Boolean);
    // 低帧率时相邻两次有效识别可能间隔超过 200 毫秒。若中间确有
    // 空帧，仍按正常时限取消抓取，不能让新出现的手继续旧的拖动。
    const expiry = frames.length ? clamp(sinceLast+1,lostAfter,425) : lostAfter;
    if (slots.some(s => s && t - s.seen > expiry)) finishPair('lost', t);
    for (const s of slots) if (s && t-s.seen > expiry) lose(s);
    const assignment = match(slots,frames,t,aspect);
    for (let id=0; id<2; id++) {
      const f = assignment[id];
      if (!f) continue;
      const s = slots[id] ||= newTrack(id,f,t);
      s.dt = Math.max(1,t-s.seen);
      s.vx = .62*s.vx + .38*(f.cx-s.frame.cx)/s.dt;
      s.vy = .62*s.vy + .38*(f.cy-s.frame.cy)/s.dt;
      s.seen = t;
      s.frame = f;
      const raw = s.pinching && f.hold ? 'pinch' : f.pose;
      if (s.raw !== raw) {
        s.raw = raw;
        s.from = t;
      }
      if (s.fired && s.fired !== raw) {
        s.leftAt ??= t;
        if (t-s.leftAt > 125) s.fired = '';
      } else s.leftAt = null;
    }
    if (!slots[lead]) lead = slots.findIndex(Boolean);
    if (lead < 0) return;
    const main = slots[lead];
    const [a,b] = assignment;
    const heart = a && b && heartShape(a,b,aspect);
    // Matching poses have a separate dwell so a second hand that is just
    // passing through cannot trigger a show or cancel a one-handed grab.
    const duet = a && b && !main.pinching && !heart && a.pose===b.pose &&
      ({point:'garland',fist:'globe',victory:'parade'})[a.pose];
    if (pair?.duet && duet!==pair.duet && t-pair.seen>142) finishPair('released',t);
    if (duet && (!pair || pair.duet===duet)) {
      if (!pair) pair = {duet,start:t,delay:duet==='parade'?425:215};
      pair.seen = t;
      if (!pair.played && t-pair.start>=pair.delay && t>=(cooldown[duet]||0)) {
        const [x,y]=position(a,a.pose),[u,v]=position(b,b.pose);
        send(main,duet,{x:(x+u)*.5,y:(y+v)*.5});
        pair.played=true;
        cooldown[duet]=t+(duet==='parade'?9100:660);
      }
    } else if (!pair?.duet && a && b && !main.pinching && (pair || heart || (a.count>=3 && b.count>=3 && a.pose!=='pinch' && b.pose!=='pinch'))) {
      twoHands(a,b,t,aspect,heart);
    } else if (pair?.mayOverlap && !pair.clapped && t-pair.seen<=lostAfter && t >= (cooldown.clap || 0)) {
      // 两掌靠得很近时，模型可能只看到前面一只手。
      clap(t);
    }

    for (const s of slots) {
      if (!s || s.seen !== t) continue;
      const {raw,frame:f} = s;
      const age = t-s.from;
      const active = s === main && !pair;
      const begin = active && !s.pinching && raw==='pinch' && age >= (f.count===0 && f.gap>.16 ? 90 : 52);
      if (s.pinching) {
        if (raw==='pinch') s.release = null;
        else {
          s.release ??= t;
          if (t-s.release >= 55) {
            finishPinch(s,false);
            s.block = t+380;
            s.noFistUntil = t+275;
          }
        }
      }
      // 松开捏合时手指可能顺势收拢，途中还可能短暂被判成中性姿势。
      if (raw==='fist' && t<s.noFistUntil) { s.fired='fist'; s.leftAt=null; }
      if (begin) s.pinching = true;
      const keepPoint = s.pose==='point' && raw==='neutral' && age<95;
      const pose = pair ? (pair.duet || (pair.heartAt!=null ? 'heart' : 'pair')) : s.pinching ? 'pinch' :
        keepPoint ? 'point' : (raw!=='pinch' && age>=65 ? raw : 'neutral');
      const [x,y] = position(f,s.pinching ? 'pinch' : pose==='garland' ? 'point' : pair ? 'pair' : keepPoint ? 'point' : raw);
      // 低速时抑制细微抖动，横扫或快速绘制时降低延迟。开始松手时
      // 保留最后一个捏合位置，防止手指弹开令挂件突然移动。
      if (s.x == null) { s.x=x; s.y=y; }
      if (s.release == null) {
        const travel = Math.hypot(x-s.x,y-s.y);
        const alpha = 1-Math.exp(-s.dt/(14 + 64/(1+travel*40)));
        s.x += (x-s.x)*alpha;
        s.y += (y-s.y)*alpha;
      }
      s.pose = pose;
      // 横扫通常从画面边缘开始，留出起手时间，避免先触发静态张掌。
      const delay = pose==='open' && Math.abs(f.cx-.5)>.19 ? 945 : dwell[pose];
      const progress = pair?.duet ? clamp((t-pair.start)/pair.delay) : pose==='heart' ? clamp((t-pair.heartAt)/300) : s.pinching ? 1 : (active && delay ? clamp(age/delay) : 0);
      send(s,'move',{ pose, progress, palmX:screenX(f.cx), palmY:screenY(f.cy), size:f.size });
      if (!active) continue;
      if (s.pinching) {
        if (begin) send(s,'pinchstart');
        else if (s.release == null) send(s,'pinchmove');
        s.trail.length = 0;
        continue;
      }
      if (swipe(s,t) || t < s.block || progress < 1 || s.fired===pose || t < (cooldown[pose] || 0)) continue;
      if (pose === 'open' && Math.hypot(s.vx,s.vy/aspect) > .00038) continue;
      s.fired = pose;
      s.leftAt = null;
      cooldown[pose] = t + (pose==='point' ? 375 : 1050);
      send(s,pose);
    }
  }
  return { update, reset };
}
