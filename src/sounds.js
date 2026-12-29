// Original sound effects. Each object has a short modal or filtered-noise
// impulse response, generated on first use, then reused as one mono buffer.
const TAU = 2 * Math.PI, SR = 44100
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const effects = new Map(Object.entries({
  // duration, minimum retrigger interval, target rms, peak limit
  ball:      [.72, .094, .036, .31],
  bell:      [1.3, .150, .043, .34],
  candy:     [.26, .094, .036, .29],
  flake:     [.79, .140, .023, .21],
  bow:       [.42, .130, .031, .23],
  ginger:    [.52, .135, .042, .34],
  lantern:   [.61, .154, .035, .31],
  train:     [1.61,.650, .059, .30],
  gift:      [1.03,.195, .046, .35],
  star:      [1.74,.395, .043, .29],
  pinch:     [.21, .091, .029, .23],
  place:     [.42, .110, .036, .30],
  open:      [1.33,.310, .043, .29],
  fist:      [.72, .270, .048, .28],
  swipe:     [.47, .168, .039, .26],
  magic:     [.63, .188, .021, .20],
  sleigh:    [2.23,.690, .037, .30],
  fireworks: [2.28,.510, .059, .38],
  snow:      [1.70,.375, .034, .24],
}))

function render(ctx, name) {
  const [length, , target, peakLimit] = effects.get(name)
  const out = ctx.createBuffer(1, Math.ceil(length * SR), SR)
  const v = out.getChannelData(0)
  let seed = 8739502 + name.charCodeAt(0)
  function rnd() {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5
    return (seed >>> 0) * (1 / 4294967296)
  }

  // A damped resonator. The frequency can relax at impact or during a puff.
  function mode(at, freq, amp, decay, attack = .001, end = freq, glide = .04, flutter = 0) {
    const start = Math.round(at * SR)
    const n = Math.min(v.length - start, Math.ceil((decay * 5 + attack) * SR))
    const up = 1 / (SR * attack), damp = Math.exp(-1 / (SR * decay))
    // A complex rotation preserves phase through glides. Recompute its
    // incremental angle on a 1.45 ms grid instead of for every sample.
    const w = end * TAU / SR, delta = (freq - end) * TAU / SR
    const stride = end === freq && !flutter ? n : 64
    let x = 0, y = 1, envelope = amp
    for (let j = 0; j < n; j += stride) {
      const time = j / SR
      const pitch = (w + delta * Math.exp(-time / glide)) * (1 + flutter * Math.sin(time * 39))
      const cs = Math.cos(pitch), sn = Math.sin(pitch), stop = Math.min(j + stride, n)
      for (let i = j; i < stop; ++i) {
        v[start + i] += envelope * Math.min(1, i * up, (n - i) / 320) * x
        const next = x * cs + y * sn
        y = y * cs - x * sn
        x = next
        if (i * up > 1) envelope *= damp
      }
    }
  }
  // A soft band-pass noise burst with separate attack and fall.
  function air(at, duration, freq, q, amp, rise = .07) {
    const start = Math.round(at * SR)
    const n = Math.min(v.length - start, Math.ceil(duration * SR))
    const w = freq * TAU / SR, a = Math.sin(w) / (2 * q)
    const b0 = a / (1 + a), a1 = 2 * Math.cos(w) / (1 + a), a2 = (1 - a) / (1 + a)
    const gain = amp / Math.sqrt(b0)
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0
    for (let i = 0; i < n; ++i) {
      const x = 2 * rnd() - 1
      const y = b0 * (x - x2) + a1 * y1 - a2 * y2
      x2 = x1; x1 = x; y2 = y1; y1 = y
      const t = i / n, p = t < rise ? t / rise : (1 - t) / (1 - rise)
      v[start + i] += gain * y * p * p * (3 - 2 * p)
    }
  }
  function chime(at, base, amp, decay, attack = .002) {
    mode(at, base, amp, decay, attack)
    mode(at, base * 1.0081, amp * .43, decay * .81, attack)
    mode(at, base * 2.384, amp * .47, decay * .46, attack)
    mode(at, base * 3.113, amp * .19, decay * .24, attack)
    mode(at, base * 4.219, amp * .095, decay * .12, attack)
  }
  function frost(at, duration, count) {
    for (let i = 0; i < count; ++i) {
      const t = at + duration * rnd(), f = 2600 + 3900 * rnd()
      mode(t, f, .11 + rnd() * .13, .03 + .05 * rnd(), .004)
      air(t, .022, f * .78, 2.5, .08)
    }
  }
  function rustle(at, duration, count, amp) {
    for (let i = 0; i < count; ++i) {
      air(at + duration * rnd(), .006 + .057 * rnd(), 980 + 4920 * rnd(), 1.7, amp * (.27 + rnd()))
    }
  }

  switch (name) {
    case 'ball':
      chime(0, 1291, 1, .133)
      mode(0, 538, .34, .015)
      air(0, .026, 3150, 1.6, .22)
      break
    case 'bell':
      for (const [t, a] of [[0, 1], [.113, .51]]) {
        chime(t, 867, a, .266)
        mode(t, 426, a * .47, .196)
        mode(t, 1033, a * .27, .235)
        air(t, .033, 1580, 1.5, a * .24)
      }
      break
    case 'candy':
      for (const [t, a] of [[0, 1], [.072, .62]]) {
        mode(t, 1608, a, .023)
        mode(t, 3287, a * .52, .012)
        mode(t, 732, a * .88, .014)
        air(t, .03, 2380, 1.4, a * .55)
      }
      break
    case 'flake':
      frost(0, .32, 11)
      mode(.01, 2231, .32, .112, .009)
      break
    case 'bow':
      air(0, .28, 1850, .64, .76, .38)
      air(.12, .3, 3360, 1.45, .43, .51)
      rustle(.025, .18, 18, .26)
      break
    case 'ginger':
      for (const [t, a] of [[0, 1], [.179, .57], [.294, .37], [.365, .18]]) {
        mode(t, 620, a, .036, .0012, 441, .016)
        mode(t, 1187, a * .42, .019)
        mode(t, 277, a * .38, .022)
        air(t, .048, 980, .96, .5 * a)
      }
      break
    case 'lantern':
      mode(0, 947, .62, .015)
      mode(.046, 519, .43, .019)
      air(.039, .056, 3232, .8, .6)
      air(.042, .53, 430, .91, .72, .24)
      rustle(.07, .32, 11, .16)
      break
    case 'train':
      air(0, 1.04, 1370, 1.42, .24, .29)
      air(.24, 1.34, 690, 1.21, .19, .5)
      // A small steam whistle. Unequal chambers start and vent together.
      for (const [f, a] of [[485, 1], [594, .61], [970, .29], [1188, .12]]) {
        mode(.041, .87 * f, a, .389, .121, f, .039, .005)
        mode(.081, .92 * f, .27 * a, .36, .114, f * 1.009, .063, .003)
      }
      for (let i = 0; i < 4; ++i) air(.73 + .176 * i, .175, 750, .92, .27 * (1 - .21 * i), .24)
      break
    case 'gift':
      air(.006, .345, 1070, 1.23, .29, .23)
      rustle(0, .264, 33, .32)
      mode(.278, 365, 1.13, .079, .004, 132, .024)
      mode(.277, 601, .51, .046, .003, 245, .032)
      air(.265, .29, 558, .88, .47)
      rustle(.272, .47, 14, .19)
      frost(.286, .3, 7)
      break
    case 'star':
      air(0, 1.09, 2012, 1.8, .17, .24)
      chime(.019, 742, 1, .38, .032)
      mode(.02, 1473, .44, .41, .07)
      frost(.08, .79, 23)
      break
    case 'pinch':
      mode(0, 446, 1, .031, .008, 954, .029)
      mode(0, 1186, .36, .016, .004, 2109, .022)
      break
    case 'place':
      mode(0, 531, .98, .024, .002, 422)
      air(0, .047, 2612, 1.45, .47)
      chime(.012, 1374, .51, .077)
      break
    case 'open':
      air(0, 1.11, 854, .84, .49, .31)
      air(.021, .82, 2920, 2, .22, .54)
      mode(.018, 270, .63, .19, .22, 606, .081)
      chime(.056, 904, .34, .19, .19)
      frost(.174, .647, 18)
      break
    case 'fist':
      air(0, .419, 1446, 1.06, .42, .76)
      air(.082, .431, 398, .92, .61, .67)
      mode(.08, 900, .43, .051, .266, 233, .16)
      mode(.34, 223, .89, .073, .004, 121, .04)
      break
    case 'swipe':
      air(0, .352, 834, .91, .74, .49)
      air(.074, .38, 1510, 1.74, .49, .33)
      air(.056, .297, 408, .94, .54, .53)
      break
    case 'magic':
      frost(.005, .262, 13)
      air(0, .414, 2048, 1.38, .13, .34)
      break
    case 'sleigh':
      for (let i = 0; i < 7; ++i) {
        const t = i * .244 + .037 * rnd(), a = 1 - .094 * i
        air(t, .147, 3600, .89, .27 * a, .31)
        for (const f of [1639, 1972, 2673]) {
          const onset = t + rnd() * .061
          mode(onset, f, a * (.36 + .51 * rnd()), .107 + .063 * rnd())
          mode(onset, f * 1.654, a * .23, .039)
          mode(onset + .048 + .047 * rnd(), f, a * .34, .082)
        }
      }
      break
    case 'fireworks':
      for (const [t, a] of [[0, 1], [.613, .64], [.863, .73]]) {
        air(t, .73, 136, .87, .95 * a)
        air(t, .346, 721, .85, .41 * a)
        mode(t, 202, .83 * a, .135, .008, 84, .048)
        rustle(t + .112, .634, 45, .205 * a)
        air(t + .157, 1.23, 315, .72, .19 * a)
      }
      break
    case 'snow':
      air(0, 1.7, 685, 2.7, .54, .39)
      air(.042, 1.33, 1275, 2, .28, .54)
      air(.218, 1.37, 2730, .73, .12, .36)
      frost(.167, 1.08, 19)
      break
  }

  // Short, quiet reflections and a consistent loudness across materials.
  let power = 0, peak = 0
  for (let i = v.length - 1; i >= 0; --i) {
    let s = v[i]
    if (i >= 1257) s += .124 * v[i - 1257]
    if (i >= 2089) s -= .079 * v[i - 2089]
    s *= Math.min(1, (v.length - 1 - i) / 742)
    v[i] = s
    power += s * s
    peak = Math.max(peak, Math.abs(s))
  }
  const gain = Math.min(peakLimit / peak, target / Math.sqrt(power / v.length))
  for (let i = 0; i < v.length; ++i) v[i] *= gain
  return out
}

export function createSounds() {
  let ctx, master, enabled = true, disposed = false, unlocking = -Infinity
  const buffers = new Map(), last = new Map(), voices = new Set()

  const warm = ['star', 'sleigh', 'fireworks', 'open', 'bell', 'train']
  let idle = null
  function prepare() {
    if (idle !== null || !warm.length || !window.requestIdleCallback) return
    idle = window.requestIdleCallback(slot => {
      idle = null
      if (disposed || !enabled || ctx.state !== 'running') return
      if (slot.timeRemaining() < 6) return
      const key = warm.pop()
      if (!buffers.has(key)) buffers.set(key, render(ctx, key))
      prepare()
    })
  }

  async function unlock() {
    if (!enabled || disposed) return false
    try {
      if (!ctx || ctx.state === 'closed') {
        const AC = window.AudioContext || window.webkitAudioContext
        if (!AC) return false
        ctx = new AC()
        master = ctx.createGain()
        master.gain.value = .32
        // The sum of simultaneous transients approaches the ceiling gently.
        const curve = new Float32Array(2049)
        for (let i = 0; i < curve.length; ++i) curve[i] = .86 * Math.tanh((i / 1024 - 1) * 3.1)
        const limiter = ctx.createWaveShaper()
        limiter.curve = curve
        master.connect(limiter)
        limiter.connect(ctx.destination)
        const silent = ctx.createBufferSource()
        silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate)
        silent.connect(master)
        silent.start()
      }
      if (ctx.state !== 'running') {
        unlocking = performance.now()
        await ctx.resume()
      }
      if (!enabled || disposed || ctx?.state !== 'running') return false
      prepare()
      return true
    } catch {
      return false
    }
  }

  function fade(voice) {
    if (voice.stopping) return
    voice.stopping = true
    if (ctx.state !== 'running') {
      voice.gain.disconnect()
      voice.source.stop()
      return
    }
    const t = ctx.currentTime
    voice.gain.gain.setValueAtTime(voice.gain.gain.value, t)
    voice.gain.gain.linearRampToValueAtTime(0, t + .021)
    voice.source.stop(t + .022)
  }
  function enable(on) {
    enabled = !!on && !disposed
    if (enabled) return unlock()
    for (const v of voices) fade(v)
    last.clear()
    return Promise.resolve(false)
  }

  function play(name, pan = 0, strength = 1) {
    if (!enabled || disposed || !ctx || ctx.state === 'closed' || !effects.has(name)) return false
    if (ctx.state !== 'running' && performance.now() - unlocking > 350) return false
    if (!Number.isFinite(strength) || strength <= 0) return false
    const t = ctx.currentTime
    if (t - (last.get(name) ?? -Infinity) < effects.get(name)[1] || voices.size >= 10) return false
    if (voices.size >= 7) {
      for (const v of voices) if (!v.stopping) { fade(v); break }
    }
    last.set(name, t)
    if (!buffers.has(name)) buffers.set(name, render(ctx, name))
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    const panner = ctx.createStereoPanner?.()
    const voice = { source, gain, stopping: false }
    source.buffer = buffers.get(name)
    source.playbackRate.value = .972 + .056 * Math.random()
    gain.gain.value = clamp(strength, 0, 1.28)
    source.connect(gain)
    if (panner) {
      panner.pan.value = Number.isFinite(pan) ? clamp(pan, -1, 1) * .8 : 0
      gain.connect(panner)
      panner.connect(master)
    } else {
      gain.connect(master)
    }
    source.onended = () => {
      voices.delete(voice)
      source.disconnect()
      gain.disconnect()
      panner?.disconnect()
    }
    voices.add(voice)
    source.start()
    return true
  }

  function dispose() {
    if (disposed) return
    enable(false)
    disposed = true
    if (idle !== null) window.cancelIdleCallback?.(idle)
    buffers.clear()
    if (ctx && ctx.state !== 'closed') {
      const old = ctx
      setTimeout(() => { if (old.state !== 'closed') old.close().catch(() => {}) }, 60)
    }
  }
  return { enable, play, unlock, dispose }
}
