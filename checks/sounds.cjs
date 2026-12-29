// Run with: node checks/sounds.cjs  (requires local Chrome, playwright-core and esbuild)
const { chromium } = require('playwright-core')
const { buildSync } = require('esbuild')
const assert = require('node:assert/strict')
const path = require('node:path')
const code = buildSync({
  entryPoints: [path.join(__dirname, '../src/sounds.js')],
  bundle: true, globalName: 'soundTest', format: 'iife', write: false
}).outputFiles[0].text
const names = 'ball bell candy flake bow ginger lantern train gift star pinch place open fist swipe magic sleigh fireworks snow'.split(' ')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
  try {
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    await page.setContent('<button id="start">Play</button>')
    await page.addScriptTag({ content: code })
    await page.evaluate(() => {
      window.nativeAudio = AudioContext
      window.managed = []
      window.AudioContext = class extends window.nativeAudio {
        constructor() { super(); window.managed.push(this) }
      }
      window.engine = soundTest.createSounds()
      document.getElementById('start').onclick = () => {
        window.boot = window.engine.unlock()
        window.started = window.engine.play('ball')
      }
    })
    assert.equal(await page.evaluate(() => window.engine.play('train')), false)
    await page.click('#start')
    assert.deepEqual(await page.evaluate(async () => {
      const ready = await window.boot
      const wasMuted = await window.engine.enable(false)
      const muted = window.engine.play('bell')
      const on = await window.engine.enable(true)
      const test = window.engine.play('bell')
      const duplicate = window.engine.play('bell')
      window.engine.dispose()
      return [ready, window.started, wasMuted, muted, on, test, duplicate, window.engine.play('snow')]
    }), [true, true, false, false, true, true, false, false])
    const results = await page.evaluate(async names => {
      // Evaluate Web Audio rendering of each actual effect in a fresh graph.
      const output = []
      window.AudioContext = class extends OfflineAudioContext {
        constructor() {
          super(2, 48000 * 2.6, 48000)
          window.lastContext = this
          Object.defineProperty(this, 'state', { value: 'running' })
        }
        close() { return Promise.resolve() }
      }
      function stats(buffer, start = 0) {
        let power = 0, peak = 0
        for (let i = start; i < buffer.length; ++i) {
          const v = buffer[i]
          power += v * v
          peak = Math.max(peak, Math.abs(v))
        }
        return { peak, power }
      }
      for (const name of [...names, 'worst', 'fade']) {
        const s = soundTest.createSounds()
        if (!await s.unlock()) throw Error('unlock failed')
        const t = performance.now()
        let count = 0
        if (name === 'worst') {
          for (const k of names) if (s.play(k, 1, 30)) count++
        } else {
          if (!s.play(name === 'fade' ? 'bell' : name, 1)) throw Error('refused ' + name)
        }
        const ms = performance.now() - t
        if (name === 'fade') s.enable(false)
        const buffer = await lastContext.startRendering()
        const right = stats(buffer.getChannelData(1)), left = stats(buffer.getChannelData(0))
        const tail = stats(buffer.getChannelData(1), Math.ceil(buffer.sampleRate * .03))
        output.push({ name, count, ms, right, left, tail })
        s.dispose()
      }
      return output
    }, names)
    for (const r of results) {
      const { name, count, ms, right, left, tail } = r
      console.log(name.padEnd(10), 'peak', right.peak.toFixed(3), 'power', right.power.toFixed(2), 'ms', ms.toFixed(1))
      assert(right.peak < .87 && right.peak > .008, name + ' peak')
      assert(right.power > 0.1 && right.power > left.power * 6, name + ' stereo')
      if (name === 'fade') assert.equal(tail.peak, 0)
      if (name === 'worst') assert(count <= 10)
    }
    assert.deepEqual(await page.evaluate(async () => {
      window.AudioContext = undefined
      window.webkitAudioContext = undefined
      const s = soundTest.createSounds()
      return [await s.unlock(), await s.enable(true), s.play('bell'), s.play('not-a-sound')]
    }), [false, false, false, false])
    assert.deepEqual(await page.evaluate(async () => {
      window.AudioContext = window.nativeAudio
      const s = soundTest.createSounds()
      const ready = await s.unlock()
      await new Promise(ok => setTimeout(ok, 180))
      const ok = s.play('train', NaN)
      const invalid = s.play('swipe', 1, Infinity)
      const empty = s.play('fireworks', 0, 0)
      const unknown = s.play('__proto__')
      s.dispose()
      s.dispose()
      return [ready, ok, invalid, empty, unknown, await s.unlock()]
    }), [true, true, false, false, false, false])
    assert.deepEqual(errors, [])
    assert.equal(await page.evaluate(() => window.managed[0].state), 'closed')
    console.log('All 19 effects, mute, unlock, stereo, polyphony, unavailable audio fallback and disposal passed.')
  } finally { await browser.close() }
})().catch(e => { console.error(e); process.exitCode = 1 })
