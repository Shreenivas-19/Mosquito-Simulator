// Synthesised on the device. No network or microphone is required.
export class AudioGame {
  constructor(prefs) {
    this.p = prefs
    this.step = 0
    this.last = 0
  }
  wake() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      let c = (this.ctx = new AudioContext())
      this.out = c.createGain()
      this.out.connect(c.destination)
      this.buzz = c.createOscillator()
      this.buzz.type = 'sawtooth'
      this.volume = c.createGain()
      this.volume.gain.value = 0
      this.pan = c.createStereoPanner()
      let filter = c.createBiquadFilter()
      filter.frequency.value = 1230
      this.buzz.connect(filter).connect(this.volume).connect(this.pan).connect(this.out)
      this.buzz.start()
      const buf = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate))
      let d = buf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    this.ctx.resume().catch(() => {})
    this.apply()
  }
  apply() {
    if (this.ctx)
      this.out.gain.setTargetAtTime(this.p.sound ? this.p.volume * 0.008 : 0, this.ctx.currentTime, 0.03)
  }
  tone(f, f2, s, len, vol, wave = 'sine', pan = 0) {
    if (!this.ctx || !this.p.sound) return
    const c = this.ctx,
      t = c.currentTime + s,
      a = c.createGain(),
      lr = c.createStereoPanner()
    lr.pan.value = pan
    let osc
    if (wave === 'noise') {
      osc = c.createBufferSource()
      osc.buffer = this.noise
      let b = c.createBiquadFilter()
      b.type = 'bandpass'
      b.frequency.setValueAtTime(f, t)
      b.frequency.exponentialRampToValueAtTime(f2, t + len)
      osc.connect(b).connect(a)
    } else {
      osc = c.createOscillator()
      osc.type = wave
      osc.frequency.setValueAtTime(f, t)
      osc.frequency.exponentialRampToValueAtTime(f2, t + len)
      osc.connect(a)
    }
    a.gain.setValueAtTime(0, t)
    a.gain.linearRampToValueAtTime(vol, t + 0.009)
    a.gain.exponentialRampToValueAtTime(0.0001, t + len)
    a.connect(lr).connect(this.out)
    osc.start(t)
    osc.stop(t + len + 0.02)
  }
  fx(key, pan = 0) {
    if (!this.ctx || !this.p.sound) return
    const n = (...a) => this.tone(...a)
    switch (key) {
      case 'win':
      case 'lose':
      case 'power':
        ;(key === 'win'
          ? [392, 494, 587, 784, 988, 1174]
          : key === 'lose'
            ? [294, 277, 247, 196, 147]
            : [523, 659, 784]
        ).forEach((f, i) => n(f, f, i * 0.079, 0.31, 0.18, 'triangle'))
        break
      case 'hit':
        n(140, 41, 0, 0.29, 0.43)
        n(1400, 124, 0, 0.31, 0.47, 'noise')
        break
      case 'zap':
        for (let j = 0; j < 6; j++) n(4430, 150, 0.012 * j, 0.082, 0.18, 'sawtooth')
        break
      case 'buzz':
        n(472, 952, 0, 0.32, 0.16, 'sawtooth')
        n(973, 459, 0.24, 0.19, 0.095, 'triangle')
        break
      case 'dash':
      case 'swoosh':
        n(3000, 132, 0, 0.38, 0.42, 'noise')
        break
      case 'grunt':
        n(214, 98, 0, 0.17, 0.16, 'triangle', pan)
        n(148, 211, 0.114, 0.21, 0.22, 'triangle', pan)
        break
      case 'warn':
        n(770, 780, 0, 0.21, 0.1, 'square')
        n(822, 838, 0.18, 0.21, 0.09, 'square')
        break
      case 'pop':
        n(456, 1632, 0, 0.155, 0.21)
        break
      default:
        n(293, 610, 0, 0.121, 0.2, 'triangle')
        n(106, 66, 0, 0.09, 0.25)
    }
  }
  tick(g) {
    if (!this.ctx) return
    let t = this.ctx.currentTime
    if (!g || !this.p.sound) {
      this.volume.gain.setTargetAtTime(0, t, 0.032)
      return
    }
    let hum = g.reverse ? g.enemy.distanceTo(g.pos) : 0
    this.volume.gain.setTargetAtTime(
      g.rest ? 0 : g.reverse ? 0.065 / Math.max(0.6, hum) : 0.016,
      t,
      0.043,
    )
    this.pan.pan.setTargetAtTime(
      g.reverse ? (g.enemy.x - g.pos.x) * 0.47 : Math.sin(t * 1.8) * 0.18,
      t,
      0.05,
    )
    this.buzz.frequency.setTargetAtTime(
      (g.reverse ? 413 : 344) + Math.sin(t * 19) * 9 + g.vel.length() * 23,
      t,
      0.03,
    )
    if (t < this.last) return
    let danger = g.attack || g.type === 'boss',
      speed = danger ? 0.141 : 0.19,
      v = this.p.music * 0.00092,
      j = this.step++ % 16
    this.last = t + speed
    let root = danger ? 98 : 110,
      notes = [0, 7, 10, 7, 12, 10, 15, 7, 3, 10, 12, 15, 14, 10, 7, 5],
      f = root * 2 ** (notes[j] / 12)
    if (j % 2 === 0) this.tone(f, f, 0, 0.33, v * 2, 'triangle')
    if (j % 4 === 0) this.tone(166, 42, 0, 0.23, v * 3)
    if (j % 2) this.tone(6713, 1881, 0, 0.089, v * 0.8, 'noise')
    if ([2, 5, 9, 10, 14].includes(j)) this.tone(f * 3, f * 3.004, 0, 0.15, v * 0.75, 'triangle')
    if (j % 4 === 0) {
      let outdoors = g.room === 4 || g.room >= 8
      if (g.conf.rain && outdoors) this.tone(4755, 4820, 0, 0.94, 0.055, 'noise')
      if (g.v.fans.some((f) => f.visible && f.position.distanceTo(g.pos) < 4))
        this.tone(265, 187, 0, 0.86, 0.035, 'noise')
      if (g.room === 2 && !g.reverse) this.tone(1300 + j * 26, 2130, 0, 0.56, 0.014, 'noise', 0.44)
      if (g.people.some((h) => h.active && h.asleep && h.pos.distanceTo(g.pos) < 3) && j === 0)
        this.tone(96, 136, 0, 0.91, 0.049, 'sawtooth', -0.5)
      if (outdoors && g.hour > 4 && g.hour < 12) this.tone(1630, 2570, 0, 0.17, 0.07, 'sine', 0.8)
    }
    if (j % 8 === 0) this.tone(330, 440, 0, 0.93, g.room === 4 || g.room >= 8 ? 0.012 : 0.007, 'noise')
  }
}
