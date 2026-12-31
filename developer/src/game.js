import { V, clamp, pi } from './model'
import { zone, center, at } from './world'
import { missions, modes, rooms, residents, quotes, powers, pad, fmt } from './content'
const homes = [0, 2, 1, 3, 6, 7, 7],
  coords = [
    [-0.94, -1.16],
    [0.74, -0.79],
    [-1.37, -0.69],
    [1.42, -0.916],
    [0.578, -1.21],
    [-1.832, -0.976],
    [0.589, 0.86],
  ]
const dist = (a, b) => a.distanceTo(b),
  d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const temp = V(),
  head = (h) => (h.asleep && h.i === 5 ? at(7, 0.34, 1.24, -1.37) : h.pos.clone().add(V(0, 1.48, 0)))
const vents = [0, 1, 2, 3, 4, 7, 8, 9]
export const config = {
  humans: 7,
  fans: 5,
  lizards: 1,
  bats: 1,
  speed: 100,
  wind: 100,
  intelligence: 2,
  gravity: 0,
  hour: 21,
  rain: 0,
}
export function destination(a, b) {
  let i = zone(a),
    j = zone(b)
  if (i === j) return b
  let c = center(i),
    sx = Math.sign((j % 5) - (i % 5)),
    sz = Math.sign(i - j)
  // Approach a doorway along its normal instead of cutting through the frame.
  if (sx) {
    if (Math.abs(a.z - c.z) > 1.01 && Math.abs(a.x - c.x) > 2.22) return c.add(V(sx * 1.44, 1.87, 0))
    return c.add(V(3.44 * sx, 1.85, 0))
  }
  if (Math.abs(a.x - c.x) > 1.01 && Math.abs(a.z - c.z) > 2.22) return c.add(V(0, 1.87, 1.44 * sz))
  return c.add(V(0, 1.85, 3.37 * sz))
}
const goalName = {
  rings: 'Window run',
  land: 'Landing pad',
  explore: 'Explore',
  fans: 'Flight path',
  maxfan: 'Slalom',
  rescue: 'Wingman',
  blackout: 'Power cell',
  night: 'Night route',
  roof: 'Terrace',
  shutter: 'Shutters',
  web: 'Garden',
  lizard: 'Lizard',
  race: 'Time trial',
}
const causes = {
  Newspaper: 'You made the headlines.',
  'Electric bat': 'A shocking turn of events.',
  Fan: 'You believed you could fly.',
  Lizard: 'You are now part of the food chain.',
  Slap: 'A round of applause for your last flight.',
  Spider: 'You got caught on the web.',
  Timeout: 'Time flies. You should too.',
  Spray: 'That was one spicy cloud.',
  Grounded: 'Your wings called it a night.',
  Shutters: 'Next time, take the express lane.',
  Mosquito: 'One bug. Zero sleep.',
}
export class Game {
  constructor(v, save, api, mode = 0, id = 0, custom = {}) {
    this.v = v
    this.data = save
    this.pref = save.prefs
    this.stats = save.stats
    this.api = api
    this.mode = mode
    this.id = id
    this.story = mode === 0 || mode === 4
    this.sandbox = mode === 6
    this.reverse = mode === 7
    let [name, desc, type, r, t = 0, num = 0] = this.story
      ? missions[id]
      : [
          ...modes[mode].slice(0, 1),
          modes[mode][2],
          ['', 'free', 'endless', 'chaos', '', 'race', 'custom', 'human'][mode],
          mode === 5 ? 0 : 2,
        ]
    this.type = type
    this.name = name
    this.desc = desc
    this.target = t
    this.num = num
    this.conf = this.sandbox ? { ...config, ...custom } : { ...config }
    this.dodges = 0
    this.hits = 0
    this.t = 0
    this.anim = 0
    this.done = false
    this.count = 0
    this.total = 0
    this.score = 0
    this.buzzed = new Set()
    this.visited = new Set([r])
    this.hp = 100
    this.energy = type === 'low' ? 8 : 100
    this.blood = 0
    this.fed = 0
    this.alarm = 0
    this.hidden = 0
    this.restTime = 0
    this.limit = type === 'race' ? 90 : type === 'chaos' ? 300 : this.reverse ? 60 : num >= 10 ? num : 0
    this.dark = ['blackout', 'night'].includes(type) || id === 8
    this.wakeAll = ['hunt', 'final', 'endless'].includes(type)
    this.roomsLocked = ['evade', 'lizard', 'duo', 'boss', 'fans', 'maxfan', 'meeting'].includes(type)
    this.keys = new Set()
    this.stick = { x: 0, y: 0 }
    this.vel = V()
    this.rest = false
    this.feed = 0
    this.cool = 0
    this.buzzCd = 0
    this.dash = 0
    this.powerTime = 0
    this.chill = 0
    this.immune = 0
    this.web = 0
    this.freeTime = 0
    this.hit = 0
    this.vision = false
    this.msg = ''
    this.said = 0
    this.fx = 0
    this.startRoom = r
    this.attack = null
    this.collect = 0
    this.action = ''
    this.prep = 0
    this.aggro = 0
    this.mist = 0
    this.misses = 0
    this.pos = at(r, 0, 1.65, 1.86)
    this.pitch = 0
    this.yaw = 0
    this.heading = 0
    this.path = []
    this.goal = null
    this.near = null
    const P = (...a) => this.path.push(at(...a))
    switch (type) {
      case 'rings':
        this.pos = V(0, 1.768, 4.83)
        P(0, 0, 1.76, 2.66)
        P(0, 0.15, 1.61, 0.23)
        break
      case 'land':
        this.pos = V(0.1, 1.45, 1.49)
        P(0, -2.04, 1.17, 0.34)
        break
      case 'explore':
        P(1, 0, 1.64, 0)
        P(2, 0, 1.64, 0)
        break
      case 'fans':
      case 'maxfan':
        for (let j = 0; j < (type === 'fans' ? 6 : 10); j++) {
          let a = j * pi * 0.56
          P(2, 1.72 * Math.sin(a), 1.78 + 0.55 * Math.cos(j * 2), 1.45 * Math.cos(a))
        }
        this.pos = at(2, -1.83, 1.75, 1.38)
        break
      case 'web':
        this.pos = v.webs[0].position.clone()
        this.web = 1
        P(4, 0, 1.56, 0)
        break
      case 'blackout':
        P(1, -1.44, 1.5, 0.144)
        P(6, 1.71, 1.25, 0)
        P(7, -1.076, 1.77, 0.471)
        break
      case 'night':
        P(6, 0, 1.82, 0.4)
        P(7, -0.45, 1.19, 1.34)
        P(8, 1.383, 1.81, 0)
        break
      case 'roof':
        P(9, 0, 2, 0)
        break
      case 'rescue':
        this.pos = at(8, 1.375, 1.5, -0.91)
        this.path.push(v.webs[0].position.clone())
        break
      case 'shutter':
        P(1, 0, 1.82, 0)
        P(2, 0, 1.758, 0)
        break
      case 'race':
        for (let [k, x, y, z] of [
          [0, -1, 2, 0],
          [5, 0, 1.28, 0],
          [6, 1.25, 2, -1.52],
          [1, -0.64, 1.51, 1.58],
          [2, 1.353, 2, 0.44],
          [7, -1.17, 1.23, 1.26],
          [8, 0.54, 1.61, -1.17],
          [9, 1, 2, 1],
          [4, 0, 1.17, 1],
          [3, 0, 1.83, -1],
          [2, 0, 2, 0],
          [1, 0, 1.3, 0],
        ])
          P(k, x, y, z)
        break
      case 'human':
        this.pos = at(2, 0, 1.47, 1.75)
        this.enemy = at(2, 0.1, 1.61, -1)
        this.lamp = true
        this.tool = 0
        this.swing = 0
        this.net = 0
        this.fanTimer = 0
        this.hp = 3
        break
    }
    this.people = v.people.map((model, i) => {
      let h = homes[i],
        [x, z] = coords[i]
      if (type === 'meeting' && i < 4) {
        h = 1
        x = [-1.2, -0.4, 0.4, 1.2][i]
        z = -0.85
      }
      if (type === 'duo' && i === 6) {
        h = 3
        x = -1
        z = -0.66
      }
      if (type === 'hunt' || type === 'final' || type === 'endless') {
        h = [1, 2, 2, 3, 6, 7, 7][i]
        x = i === 2 ? -1 : x
      }
      let asleep =
        (i === 6 || i === 5 || id === 25 || id === 20) &&
        !this.wakeAll &&
        !['duo', 'boss'].includes(type)
      let active = i < this.conf.humans && !this.reverse
      for (let b of model.userData.weapons) b.visible = !!this.conf.bats
      model.visible = active
      v.shadows[i].visible = active
      let pos = at(h, x, 0, z)
      return {
        i,
        model,
        pos,
        base: pos.clone(),
        memory: pos.clone(),
        home: h,
        active,
        asleep,
        state: asleep ? 'Asleep' : 'Idle',
        rage: 0,
        alert: 0,
        cd: 1,
        wind: 0,
        recover: 0,
        look: 0,
        walk: 0,
        facing: 0,
        lock: null,
        taunt: 0,
        det: 0,
        nap: 0,
      }
    })
    this.lizards = v.lizards.map((m, i) => {
      m.visible = i < this.conf.lizards && !this.reverse
      return {
        m,
        i: i + 7,
        pos: at([4, 5, 8][i], 1.67, 0.14, -0.84),
        active: m.visible,
        wind: 0,
        cd: 1.25,
        recover: 0,
        lock: null,
      }
    })
    this.hazards = [...this.people, ...this.lizards]
    for (let [i, f] of v.fans.entries()) f.visible = i < this.conf.fans
    v.nectar.forEach((n) => {
      n.visible = !this.reverse
      n.userData.cd = 0
    })
    v.webs.forEach((w) => (w.visible = true))
    v.shutters.forEach((a) => (a.visible = type === 'shutter'))
    v.sparks.forEach((a) => (a.visible = false))
    v.rain.visible = !!this.conf.rain
    v.aid.visible = type === 'rescue'
    v.aid.position.copy(v.webs[0].position)
    v.setSkin(save.skin)
    v.fly.scale.setScalar(this.reverse ? 0.46 : 0.326)
    this.updateGoal()
    if (this.guide && !this.web) this.aim(this.guide, 1)
    if (this.reverse) this.aim(this.enemy, 1)
    if (this.type === 'boss') this.message('Ramesh Uncle · Destroyer of mosquitoes', 2.7)
    if (this.type === 'final') this.message('Last stand! Keep moving until 6 AM.', 2.7)
    this.stats.plays++
    this.stats.rooms.includes(r) || this.stats.rooms.push(r)
    if (this.stats.rooms.length === 10) this.unlock(9)
    this.draw(0)
  }
  get room() {
    return zone(this.pos)
  }
  get seconds() {
    return Math.max(0, this.limit - this.t)
  }
  get power() {
    return this.powerTime > 0 ? this.data.power : -1
  }
  get hour() {
    return this.story
      ? (21 + this.id * 0.3 + Math.min(1, this.t / (this.limit || 65)) * 0.3) % 24
      : (this.conf.hour + this.t / 60) % 24
  }
  get clock() {
    let h = this.hour + 0.000001
    return (Math.floor(h) % 12 || 12) + ':' + pad(Math.floor(h * 60) % 60) + (h >= 12 ? ' PM' : ' AM')
  }
  get darkness() {
    return (this.dark && !this.vision) || (this.reverse && !this.lamp)
  }
  message(str, life = 2) {
    this.msg = str
    this.said = life
  }
  sfx(name, pan = 0) {
    this.api.audio.fx(name, pan)
  }
  unlock(i) {
    this.api.award(i)
  }
  aim(b, f) {
    let a = b.clone().sub(this.pos)
    if (a.lengthSq() < 0.002) return
    let yaw = Math.atan2(a.x, -a.z)
    this.yaw += angle(yaw - this.yaw) * f
    this.pitch += (clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -1.28, 1.28) - this.pitch) * f
  }
  look(dx, dy) {
    this.yaw += dx
    this.pitch = clamp(this.pitch - dy, -1.35, 1.35)
  }
  updateGoal() {
    let q = this.type,
      p = this.pos,
      g = this.path[this.count],
      i = this.target
    this.focus = null
    this.label = goalName[q] || ''
    if (['many', 'meeting', 'final'].includes(q)) {
      let choices = this.people
        .filter((h) => !this.buzzed.has(h.i) && (q !== 'meeting' || h.i < 4))
        .sort((a, b) => dist(p, a.pos) - dist(p, b.pos))
      i = choices[0]?.i
    } else if (q === 'duo') i = dist(p, this.people[3].pos) < dist(p, this.people[6].pos) ? 3 : 6
    else if (!['evade', 'buzz', 'feed', 'low', 'escape', 'boss'].includes(q)) i = undefined
    if (i !== undefined) {
      this.focus = this.people[i]
      g = head(this.focus)
      this.label = residents[i]
    }
    if (q === 'escape' && this.count) {
      this.focus = null
      g = at(2, 0, 1.8, 0)
      this.label = 'Living room'
    }
    if (q === 'lizard') g = this.lizards[0].pos.clone().add(V(0, 0.86, 0))
    if (
      (['free', 'custom', 'endless', 'chaos', 'hunt'].includes(q) && this.keys.has('KeyG')) ||
      (q === 'air' && this.energy < 74) ||
      (q === 'final' && !g && this.keys.has('KeyG'))
    ) {
      if (q === 'chaos' && this.people.some((h) => h.active)) {
        this.focus = this.people
          .filter((h) => h.active)
          .sort(
            (a, b) =>
              (this.buzzed.has(a.i) ? 25 : 0) +
              dist(p, a.pos) -
              ((this.buzzed.has(b.i) ? 25 : 0) + dist(p, b.pos)),
          )[0]
        g = head(this.focus)
        this.label = residents[this.focus.i]
      } else {
        let fruits = this.v.nectar
          .filter((m) => m.visible)
          .sort((a, b) => dist(a.position, p) - dist(b.position, p))
        g = fruits[0]?.position
        this.label = 'Nectar'
      }
    }
    this.goal = g
    this.guide = g ? destination(p, g) : null
    if (q === 'explore' && this.visited.has(zone(g || p))) {
      let next = [1, 2, 5, 6, 7].find((j) => !this.visited.has(j))
      if (next !== undefined) {
        this.goal = at(next, 0, 1.64, 0)
        this.guide = destination(p, this.goal)
      }
    }
    if (g && zone(g) !== this.room) this.label = rooms[zone(this.guide)] || this.label
  }
  nearest() {
    let best = Infinity,
      who = null
    for (let h of this.people)
      if (h.active) {
        let a = head(h),
          d = dist(this.pos, a)
        if (d < best && d < 2.4 && this.v.raycast(this.pos, a) > d - 0.03) {
          who = h
          best = d
        }
      }
    this.near = who
    this.range = best
  }
  key(code) {
    if (this.done) return
    if (this.reverse) {
      if (['KeyF', 'Space', 'Hit'].includes(code)) this.swat()
      if (code === 'KeyQ') this.lamp = !this.lamp
      if (code === 'KeyE') this.tool = (this.tool + 1) % 3
      if (code === 'KeyB' && this.fanTimer <= 0) this.fanTimer = 9
      if (code === 'KeyV' && this.net <= 0) this.net = 14
      return
    }
    if (this.web > 0) {
      if (['KeyX', 'KeyE', 'KeyB', 'Space'].includes(code)) {
        this.web = Math.max(0, this.web - 0.18)
        this.sfx('pop')
        if (!this.web) {
          this.freeTime = 4
          this.vel.set(0, 1, -1)
          this.message('Free! Fly away!')
          this.v.spider.visible = false
        }
      }
      return
    }
    switch (code) {
      case 'KeyC':
        this.pref.camera = (this.pref.camera + 1) % 4
        this.message(
          ['Chase cam', 'First person', 'Wide cam', 'Orbit • drag to inspect'][this.pref.camera],
        )
        break
      case 'KeyE':
      case 'KeyR':
        this.land()
        break
      case 'KeyB':
        if (this.buzzCd <= 0) this.buzz()
        break
      case 'KeyQ':
        if (this.energy > 1 || this.vision) this.vision = !this.vision
        break
      case 'KeyX':
        this.dodge()
        break
      case 'KeyV':
        if (this.chill <= 0) {
          let i = this.data.power,
            a = powers[i]
          this.powerTime = a[3]
          this.chill = a[4]
          this.message(a[0])
          this.sfx('power')
          if (i === 2) this.buzz(true)
          if (i === 5) this.energy = 100
          if (i === 6)
            this.decoy = this.pos
              .clone()
              .add(V(-Math.cos(this.yaw) * 1.85, 0, -Math.sin(this.yaw) * 1.85))
        }
        break
    }
  }
  dodge() {
    if (this.cool > 0 || this.web > 0) return
    this.rest = false
    this.dash = 0.18
    this.immune = 0.84
    this.cool = 0.94
    let a = this.keys.has('KeyA') ? -1 : 1
    this.dashDir = V(a * Math.cos(this.yaw), 0.205, a * Math.sin(this.yaw))
    if (this.attack) this.dashDir = this.pos.clone().sub(this.attack.pos).setY(0.27).normalize()
    this.sfx('dash')
  }
  land() {
    if (this.rest) {
      this.rest = false
      return
    }
    if (this.type === 'air' || this.type === 'low') {
      this.message('No landing in this mission')
      return
    }
    let p = this.pos,
      closest = V(p.x, 0.15, p.z),
      d = Math.abs(p.y - 0.15)
    for (let b of this.v.blocks) {
      let s = b.clampPoint(p, V()),
        k = dist(s, p)
      if (k < d) {
        d = k
        closest = s.addScaledVector(p.clone().sub(s).normalize(), 0.124)
      }
    }
    if (d > 0.62) {
      this.message('Move closer to a surface')
      return
    }
    p.copy(closest)
    this.rest = true
    this.vel.set(0, 0, 0)
    this.sfx('pop')
    if (this.type === 'land' && dist(p, this.goal) < 1.12) this.finish(true)
  }
  speak(h) {
    this.sayWho = h
    this.speakTime = 2.32
    this.words = quotes[h.i][h.taunt++ % 3]
    this.sfx('grunt', clamp((h.pos.x - this.pos.x) * 0.36, -1, 1))
  }
  buzz(bomb = false) {
    this.rest = false
    this.buzzCd = 0.86
    this.fx = 0.41
    this.sfx('buzz')
    let hits = 0
    for (let h of this.people)
      if (
        h.active &&
        dist(head(h), this.pos) < (bomb ? 4 : 2.06) &&
        this.v.raycast(this.pos, head(h)) >= dist(this.pos, head(h)) - 0.03
      ) {
        this.provoke(h, bomb ? 83 : 48)
        if (this.type === 'boss' && this.count >= 5 && h.i === 6) {
          this.finish(true)
          return
        }
        hits++
        this.hits++
        this.stats.buzz++
        this.score += this.buzzed.has(h.i) ? 15 : 100
        this.buzzed.add(h.i)
        if (this.buzzed.size === 7) this.unlock(4)
        if (this.type === 'escape' && h.i === this.target) {
          this.count = 1
          this.dark = false
        }
        if (this.type === 'buzz' && h.i === this.target) this.count++
      }
    if (!hits) this.message('Get within 2 m of a human', 1.25)
  }
  provoke(h, strength) {
    if (h.asleep && h.i === 5) {
      h.pos.copy(at(7, -0.35, 0, 0.54))
      h.base.copy(h.pos)
    }
    h.asleep = false
    h.rage = Math.min(100, h.rage + strength)
    h.det = 1
    h.alert = 6
    h.memory.copy(this.pos)
    if (h.rage >= 100) this.unlock(3)
    this.speak(h)
    h.cd = Math.min(h.cd, 0.16)
  }
  move(dt) {
    const p = this.pos,
      k = this.keys,
      held = (a) => (k.has(a) ? 1 : 0)
    let forward = held('KeyW') - held('KeyS') - this.stick.y,
      side = held('KeyD') - held('KeyA') + this.stick.x,
      up = held('Space') - Math.max(held('ControlLeft'), held('KeyZ'))
    let assist = k.has('KeyG') && this.guide,
      fast = k.has('ShiftLeft') || k.has('ShiftRight') || this.power === 1
    if (this.web > 0) {
      this.vel.set(0, 0, 0)
      return
    }
    let vec = V(),
      y = this.yaw,
      b = this.pitch
    if (assist) {
      let tgt = this.guide.clone()
      if (zone(tgt) !== this.room && Math.abs(tgt.z - p.z) > 2 && Math.abs(tgt.x - p.x) < 2) tgt.y = 1.95
      if (this.v.raycast(p, tgt) < dist(p, tgt) - 0.1 && this.type !== 'land')
        tgt.y = Math.max(2.18, tgt.y)
      this.aim(tgt, 1 - Math.exp(-dt * 7))
      vec.subVectors(tgt, p)
      let n = vec.length(),
        stop =
          this.guide === this.goal
            ? this.focus
              ? 0.87
              : this.type === 'land'
                ? 0.24
                : this.type === 'rescue'
                  ? 0.69
                  : this.type === 'lizard'
                    ? 0.75
                    : 0
            : 0
      vec.normalize().multiplyScalar(clamp((n - stop) * 1.87, 0, 1))
    } else
      vec.set(
        Math.sin(y) * Math.cos(b) * forward + Math.cos(y) * side,
        Math.sin(b) * forward + up,
        -Math.cos(y) * Math.cos(b) * forward + Math.sin(y) * side,
      )
    if (vec.length() > 1) vec.normalize()
    if (vec.length() > 0.05) this.rest = false
    if (this.rest) {
      this.energy = Math.min(100, this.energy + 18 * dt)
      this.restTime += dt
      if (this.restTime >= 300) this.unlock(5)
      return
    }
    this.restTime = 0
    let speed =
      ((this.wet > 0 ? 0.48 : 1) *
        (fast ? 5.45 : 3.12) *
        (1 - 0.00165 * this.blood) *
        (this.energy <= 0 ? 0.48 : 1) *
        this.conf.speed) /
      100
    vec.multiplyScalar(speed)
    vec.y -= this.conf.gravity * 0.012
    this.energy = clamp(
      this.energy -
        dt * (this.power === 1 ? 0 : this.vision ? 4.5 : fast ? 7.18 : vec.length() > 0.3 ? 1.18 : 0.48),
      0,
      100,
    )
    if (this.energy <= 0) {
      this.vision = false
      if (this.type === 'air' || this.type === 'low') {
        this.finish(false, 'Grounded')
        return
      }
    }
    if (this.room >= 8 || this.room === 4) vec.x += this.conf.wind * 0.005 * Math.sin(this.anim * 1.5)
    for (let f of this.v.fans)
      if (f.visible && d2(p, f.position) < 1.34 && p.y > 1.04) {
        let s = this.type === 'maxfan' ? 1.8 : 0.67
        vec.y -= s * this.conf.wind * 0.008
        vec.x += Math.sin(this.anim * 4) * s * 0.33
      }
    if (this.dash > 0) this.vel.copy(this.dashDir).multiplyScalar(6.5)
    else this.vel.lerp(vec, 1 - Math.exp(-dt * (assist ? 13 : 9)))
    let old = p.clone()
    for (let a of ['x', 'y', 'z']) {
      let val = p[a]
      p[a] += this.vel[a] * dt
      for (let b of this.v.blocks)
        if (b.distanceToPoint(p) < 0.101 && b.distanceToPoint(p) < b.distanceToPoint(old)) {
          p[a] = val
          this.vel[a] = 0
          break
        }
      old.copy(p)
    }
    p.x = clamp(p.x, -2.83, 26.83)
    p.z = clamp(p.z, -8.83, p.x < 2.79 && this.type === 'rings' ? 5.48 : 2.83)
    p.y = clamp(p.y, 0.134, 3.39)
    if (this.roomsLocked) {
      let c = center(this.startRoom)
      p.x = clamp(p.x, c.x - 2.73, c.x + 2.73)
      p.z = clamp(p.z, c.z - 2.73, c.z + 2.73)
    }
    if (this.type === 'hunt') p.x = Math.min(p.x, 20.74)
    if (this.type === 'shutter' && this.t > 9 && p.x >= 3) p.x = Math.max(p.x, 3.18)
    for (let h of this.people)
      if (h.active && p.y < 1.95 && d2(p, h.pos) < 0.35) {
        let dir = p.clone().sub(h.pos).setY(0).normalize()
        p.x = h.pos.x + dir.x * 0.35
        p.z = h.pos.z + dir.z * 0.35
      }
    this.visited.add(this.room)
    if (!this.stats.rooms.includes(this.room)) {
      this.stats.rooms.push(this.room)
      if (this.stats.rooms.length === 10) this.unlock(9)
    }
  }
  handleFeed(dt) {
    let rescue = this.type === 'rescue' && dist(this.pos, this.goal) < 1.33
    if (this.keys.has('KeyF') && (this.range < 1.34 || rescue) && this.prep <= 0) {
      this.rest = false
      this.feed += dt / 0.9
      if (this.feed >= 1) {
        this.feed = 0
        this.prep = 0.81
        if (rescue) {
          this.finish(true)
          return
        }
        this.blood = Math.min(100, this.blood + 25)
        this.hp = Math.min(100, this.hp + 23)
        this.score += 65
        this.stats.feeds++
        this.fed++
        this.unlock(0)
        this.sfx('power')
        this.provoke(this.near, 71)
        if (this.power === 7) this.powerTime = 0
        if (['feed', 'low'].includes(this.type) && this.near.i === this.target) this.finish(true)
      }
    } else this.feed = 0
  }
  damage(n, why) {
    if (this.immune > 0 || this.power === 5 || this.done) return
    this.hp = Math.max(0, this.hp - n)
    this.hit = 0.49
    this.immune = 1.48
    this.rest = false
    this.sfx('hit')
    if (this.hp === 1) this.unlock(6)
    this.message(why + '  −' + n + ' HP', 1.3)
    if (!this.hp) {
      if (this.mode === 1 || this.sandbox) {
        this.hp = 100
        this.pos.copy(at(this.startRoom, 0, 1.65, 0))
        this.energy = 100
        this.web = 0
        this.message(why + '  •  Respawned')
      } else this.finish(false, why)
    }
  }
  hitCheck(h, dt) {
    let rept = h.i > 6,
      bat = [3, 6].includes(h.i) && this.conf.bats
    h.wind -= dt
    if (this.power === 4 && h.wind < 0.36) this.dodge()
    if (h.wind <= 0) {
      h.wind = 0
      h.cd = 1.6
      h.recover = 0.63
      let why = rept ? 'Lizard' : bat ? 'Electric bat' : [1, 2, 4].includes(h.i) ? 'Newspaper' : 'Slap'
      this.strikePos = h.lock
      this.shock = bat
      this.strikeTimer = 0.31
      this.v.flash(h.lock, bat ? 0x66ffff : 0xffbc34)
      this.sfx(bat ? 'zap' : 'swoosh')
      if (dist(this.pos, h.lock) < (bat ? 0.99 : 0.78) && this.immune <= 0 && this.power !== 5)
        this.damage(bat ? 100 : rept ? 46 : 33, why)
      else {
        this.dodges++
        this.score += 35
        if (bat && ++this.stats.bat >= 10) this.unlock(2)
        if (
          (this.type === 'lizard' && rept) ||
          (['evade', 'boss'].includes(this.type) && this.target === h.i) ||
          (this.type === 'duo' && bat)
        )
          this.count++
        this.message('Missed!  +35', 0.93)
      }
    } else if (!this.attack || h.wind < this.attack.wind) this.attack = h
  }
  startStrike(h) {
    h.lock = this.pos.clone()
    h.duration = h.wind =
      (this.type === 'boss' ? Math.max(0.72, 1.2 - 0.11 * this.count) : h.i === 2 ? 0.97 : 1.22) /
      (this.conf.intelligence * 0.22 + 0.56)
    this.sfx('warn')
    if (this.type === 'boss' && this.count === 3) this.speak(h)
  }
  think(dt) {
    let p = this.pos,
      seen = 0,
      alarm = 0
    this.attack = null
    for (let h of this.people)
      if (h.active) {
        let d = dist(head(h), p),
          force = this.wakeAll && (this.type !== 'endless' || h.i < 2 + this.t / 13)
        let arena =
          this.roomsLocked &&
          (h.i === this.target || (this.type === 'duo' && h.i === 6)) &&
          this.type !== 'meeting'
        let dir = h.pos.clone().sub(p).setY(0),
          visible = d < 4.3 && this.v.raycast(head(h), p) > d - 0.04
        let front = dir.normalize().dot(V(-Math.sin(h.facing), 0, -Math.cos(h.facing))) > 0.16
        let hear = d < (this.power === 0 || this.rest ? 0.42 : this.vel.length() > 3.5 ? 2.9 : 1.56)
        let watch =
          !(this.story && this.id <= 2) &&
          visible &&
          !h.asleep &&
          this.power !== 7 &&
          (hear || (front && d < 3 && (!this.rest || d < 1.2)))
        h.alert = Math.max(0, h.alert - dt)
        h.cd -= dt
        h.recover = Math.max(h.recover - dt, 0)
        h.det = clamp(
          h.det +
            dt * (watch ? (0.32 + Math.max(0, 2 - d) * 0.31) * this.conf.intelligence * 0.55 : -0.4),
          0,
          1,
        )
        if (h.det >= 1 || force) {
          h.alert = 4
          h.asleep = false
        }
        if (force || (watch && h.alert > 0)) h.memory.copy(p)
        if (this.power === 6 && h.alert > 0) h.memory.copy(this.decoy)
        if (h.alert > 0) seen++
        if (d < 4.3) alarm = Math.max(alarm, h.det, h.alert > 0 ? 1 : 0)
        let state = h.asleep ? 'Asleep' : h.alert > 0 ? 'Hunt' : h.det > 0.24 ? 'Alert' : 'Idle'
        if (h.wind > 0) {
          this.hitCheck(h, dt)
          state = 'Strike'
        } else if (h.recover > 0) state = 'Recover'
        else if (
          h.alert > 0 &&
          d < 2.19 &&
          visible &&
          h.cd <= 0 &&
          this.power !== 6 &&
          this.power !== 7 &&
          !(this.story && this.id <= 3) &&
          !(this.type === 'boss' && this.count >= 5)
        ) {
          // Leave time to recover between independent telegraphs in multi-hunter fights.
          let ready = this.people.every((o) => o === h || (!o.wind && o.recover < 0.58))
          if (ready) {
            this.startStrike(h)
            state = 'Strike'
          }
          if (ready && h.i === 0 && h.rage > 65 && this.type !== 'evade') {
            this.mist = 4
            this.v.smoke.position.copy(h.lock)
          }
        }
        h.state = state
        let dest = h.alert > 0 ? h.memory : h.base
        if (!h.alert && !h.asleep && this.t > 5 && !arena) {
          dest = h.base.clone()
          dest.x += Math.sin(this.anim * 0.75 + h.i) * 0.41
        }
        let target = destination(h.pos, dest),
          step = target.clone().sub(h.pos).setY(0)
        let facing = watch || h.alert > 0 ? (h.alert > 0 ? step : p.clone().sub(h.pos)) : null
        h.facing +=
          angle(
            (facing ? Math.atan2(facing.x, facing.z) : Math.sin(this.anim * 0.63) * 0.63) - h.facing,
          ) * Math.min(1, dt * 5)
        h.walk = 0
        if (
          (state === 'Hunt' || state === 'Idle') &&
          step.length() > (state === 'Hunt' ? 0.71 : 0.052)
        ) {
          let speed =
            (state === 'Hunt' ? (force ? 1.28 + Math.min(0.88, this.t * 0.006) : 0.96) : 0.42) *
            (0.54 + this.conf.intelligence * 0.23)
          let delta = step.normalize().multiplyScalar(speed * dt)
          for (let a of ['x', 'z']) {
            let val = h.pos[a]
            h.pos[a] += delta[a]
            if (
              this.v.blocks.some(
                (b) =>
                  b.min.y < 1.81 &&
                  b.max.y > 0.21 &&
                  h.pos.x > b.min.x - 0.24 &&
                  h.pos.x < b.max.x + 0.24 &&
                  h.pos.z > b.min.z - 0.24 &&
                  h.pos.z < b.max.z + 0.24,
              )
            )
              h.pos[a] = val
          }
          h.walk = 1
        }
      }
    this.alarm = alarm
    this.aggro = seen
    if (seen === 7) this.unlock(11)
    if (alarm < 0.01) {
      this.hidden += dt
      if (this.hidden >= 300) this.unlock(1)
    } else this.hidden = 0
    for (let l of this.lizards)
      if (l.active) {
        l.cd -= dt
        l.recover = Math.max(0, l.recover - dt)
        if (l.wind > 0) this.hitCheck(l, dt)
        else if (zone(l.pos) === this.room) {
          if (dist(l.pos, p) < 2.7 && l.cd <= 0) this.startStrike(l)
          else if (d2(p, l.pos) > 0.67)
            l.pos.addScaledVector(p.clone().sub(l.pos).setY(0).normalize(), dt * 0.9)
        }
      }
  }
  hazardsTick(dt) {
    let p = this.pos,
      v = this.v
    if (this.room === 5 && this.freeTime <= 0 && v.drops.some((a) => dist(a.position, p) < 0.21)) {
      this.vel.y = -3
      this.wet = 3
      this.freeTime = 2
      this.message('Wet wings! Slowed for 3 seconds.')
      this.sfx('pop')
    }
    if (this.web > 0) {
      this.trapped = (this.trapped || 0) + dt
      if (this.trapped > 6) {
        this.web = 0
        this.damage(100, 'Spider')
        this.freeTime = 3
      }
    } else if (this.freeTime <= 0 && this.type !== 'rescue') {
      for (let w of v.webs)
        if (dist(w.position, p) < 0.67 && Math.abs(p.z - w.position.z) < 0.25) {
          this.web = 1
          this.trapped = 0
          this.sfx('warn')
          break
        }
    }
    for (let n of v.nectar) {
      if (n.visible && dist(n.position, p) < 0.51) {
        this.energy = Math.min(100, this.energy + 48)
        this.hp = Math.min(100, this.hp + 9)
        this.score += 10
        n.visible = false
        n.userData.cd = 12
        this.sfx('pop')
        this.message('Nectar! +48 energy', 1.1)
      } else if (!n.visible && (n.userData.cd -= dt) <= 0) n.visible = true
    }
    for (let f of v.fans)
      if (f.visible) {
        if (d2(p, f.position) < 1.37 && Math.abs(p.y - f.position.y) < 0.166) this.damage(51, 'Fan')
      }
    if (this.mist > 0 && dist(v.smoke.position, p) < 0.88) this.damage(21, 'Spray')
  }
  mission() {
    let q = this.type,
      p = this.pos,
      g = this.goal
    if (
      this.path.length &&
      q !== 'explore' &&
      q !== 'land' &&
      q !== 'rescue' &&
      g &&
      dist(p, g) < (q === 'rings' ? 0.61 : 0.76)
    ) {
      this.count++
      this.score += 50
      this.v.flash(g, 0xffc81a)
      this.sfx('pop')
      if (this.count === this.path.length) {
        this.finish(true)
        return
      }
    }
    if ((q === 'explore' && this.visited.size >= 3) || (q === 'escape' && this.count && this.room === 2))
      this.finish(true)
    if (['evade', 'duo', 'buzz', 'lizard'].includes(q) && this.count >= this.num) this.finish(true)
    if (['many', 'meeting'].includes(q) && this.buzzed.size >= this.target) {
      if (this.id === 20) this.unlock(7)
      this.finish(true)
    }
    if (q === 'shutter' && this.t >= 9 && p.x < 3) this.finish(false, 'Shutters')
    if (this.limit && this.seconds <= 0) {
      if (['air', 'hunt', 'chaos'].includes(q) || (q === 'final' && this.buzzed.size >= 7))
        this.finish(true)
      else this.finish(false, q === 'human' ? 'Mosquito' : 'Timeout')
    }
  }
  get progress() {
    let q = this.type
    if (q === 'explore') return this.visited.size + ' / 3'
    if (['many', 'meeting', 'final'].includes(q)) return this.buzzed.size + ' / ' + this.target
    if (['evade', 'duo', 'lizard', 'buzz', 'boss'].includes(q))
      return Math.min(this.count, this.num) + ' / ' + this.num
    if (this.path.length > 1) return this.count + ' / ' + this.path.length
    if (this.reverse) return this.count + ' / 3'
    if (!this.story) return this.score + ' pts'
    return ''
  }
  endText() {
    if (this.reverse)
      return this.done === 1 ? 'Finally. Eight hours of peace.' : 'The mosquito has renewed its lease.'
    if (this.type === 'final' && this.done === 1)
      return 'The sun rises on seven exhausted humans. A second mosquito slips through the window…'
    return this.done === 1
      ? [
          'One tiny step for a mosquito.',
          'The house will remember this.',
          'Still flying. Still annoying.',
          'Sleep is officially cancelled.',
        ][this.id % 4]
      : causes[this.cause] || 'Even legends need another run.'
  }
  finish(win, why) {
    if (this.done) return
    this.cause = why
    this.done = win ? 1 : -1
    let s = this.stats,
      save = this.data
    this.reward = win
      ? this.story
        ? 35 + Math.floor(this.id / 5) * 5
        : 50
      : Math.min(24, Math.floor(this.score / 40))
    if (win) {
      if (this.story) {
        if (this.id === 0 || !save.night) save.night = { time: 0, evade: 0, buzz: 0, score: 0, feeds: 0 }
        let night = save.night
        night.time += this.t
        night.evade += this.dodges
        night.buzz += this.hits
        night.score += this.score
        night.feeds += this.fed
        if (this.id === 29) this.unlock(10)
        if (++s.streak >= 10) this.unlock(8)
        save.done = Math.max(save.done, this.id + 1)
      }
      if (this.reverse) s.human++
    } else {
      s.deaths++
      s.streak = 0
    }
    if (this.mode === 2) s.survival = Math.max(s.survival, Math.floor(this.t))
    if (this.mode === 3) s.chaos = Math.max(s.chaos, this.score)
    if (this.mode === 5 && win) s.time = Math.min(s.time || 10000, Math.ceil(this.t))
    save.coins += this.reward
    save.xp += this.reward + (win ? 25 : 0)
    this.sfx(win ? 'win' : 'lose')
  }
  swat() {
    if (this.swing > 0 || this.done) return
    this.swing = [0.39, 0.76, 0.62][this.tool]
    this.sfx(this.tool === 1 ? 'zap' : 'swoosh')
    let to = this.enemy.clone().sub(this.pos),
      range = to.length()
    let view = V(
      Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    if (
      to.normalize().angleTo(view) < [0.172, 0.26, 0.213][this.tool] &&
      range < [2.18, 3.12, 2.62][this.tool]
    ) {
      this.v.flash(this.enemy, 0x67ffff)
      this.count++
      this.score += 150
      this.sfx('pop')
      this.message('Direct hit!', 0.75)
      this.anim += 2.6
      if (this.count >= 3) this.finish(true)
    } else {
      this.misses++
      this.message(range > 3.12 ? 'Out of reach' : 'Miss!', 0.43)
    }
  }
  human(dt) {
    this.swing = Math.max(0, this.swing - dt)
    this.net -= dt
    this.fanTimer -= dt
    let t = this.anim * 0.94
    let dst = at(
      2,
      Math.sin(t * 1.7) * 1.37 + Math.cos(t * 3.6) * 0.316,
      1.69 + 0.61 * Math.cos(t * 2.21),
      0.18 + 1.15 * Math.cos(t),
    )
    if (this.net > 10) dst = at(2, 0.24, 1.63, 0.61)
    if (this.fanTimer > 5) dst.y = 1.27
    this.enemy.lerp(dst, Math.min(1, dt * (this.fanTimer > 5 ? 1.46 : 5)))
    if (this.keys.has('KeyG')) this.aim(this.enemy, dt * 3.5)
    this.mission()
  }
  step(dt) {
    if (this.done) return
    this.t += dt
    let sim = dt * (this.power === 3 ? 0.36 : 1)
    this.anim += sim
    for (let a of [
      'strikeTimer',
      'wet',
      'cool',
      'dash',
      'chill',
      'powerTime',
      'immune',
      'hit',
      'said',
      'fx',
      'speakTime',
      'buzzCd',
      'prep',
      'freeTime',
      'mist',
    ])
      if (this[a] > 0) this[a] = Math.max(0, this[a] - dt)
    let k = this.keys
    this.look(
      (+k.has('ArrowRight') - k.has('ArrowLeft')) * dt * 2.3,
      (+k.has('ArrowDown') - k.has('ArrowUp')) * dt * 1.66,
    )
    if (this.reverse) {
      this.human(dt)
      return
    }
    this.updateGoal()
    this.move(dt)
    this.nearest()
    this.handleFeed(dt)
    if (this.done) return
    this.think(sim)
    this.hazardsTick(dt)
    this.mission()
    this.updateGoal()
  }
  draw(dt) {
    let v = this.v,
      p = this.pos,
      t = this.anim,
      q = this.type,
      room = this.room,
      dark = this.darkness
    let dawn =
      this.hour >= 7 && this.hour <= 17
        ? 1
        : this.type === 'final'
          ? clamp((this.t - 124) / 56, 0, 1)
          : 0
    v.sky.material.uniforms.day.value = dawn
    v.night.visible = dawn < 0.5
    v.light.intensity = dark ? 0.18 : 1.72 + dawn * 0.32
    v.sun.intensity = dark ? 0.19 : 1.98 + dawn * 0.62
    v.rim.intensity = dark ? 0.57 : 1.24
    v.local.intensity = this.vision ? 2.2 : dark ? 0.24 : 0.9
    for (let l of v.lights) l.intensity = dark || this.pref.quality === 0 ? 0 : 2
    v.rain.position.y = -((t * 4) % 2)
    for (let [j, d] of v.drops.entries()) {
      d.position.y = 2.536 - ((t * 2.56 + 0.641 * j) % 1.78)
      d.visible = room === 5
    }
    for (let [j, d] of v.curtains.entries()) d.rotation.x = 0.042 * Math.sin(t * 2 + j * 0.24)
    for (let [a, b, i] of v.clocks) {
      let x = i < 5 ? 1 : -1
      a.rotation.z = (x * this.hour * pi) / 6
      b.rotation.z = x * this.hour * 2 * pi
      a.position.x = -0.071 * Math.sin(a.rotation.z)
      a.position.y = 0.071 * Math.cos(a.rotation.z)
      b.position.x = -0.09 * Math.sin(b.rotation.z)
      b.position.y = 0.09 * Math.cos(b.rotation.z)
    }
    v.smoke.visible = this.mist > 0
    v.smoke.rotation.y = t * 2
    v.spider.visible = this.web > 0
    if (this.web > 0)
      v.spider.position.copy(p).add(V(0, 0.18 + 0.8 * (1 - (this.trapped || 0) / 6), -0.41))
    v.shutters.forEach((a, i) => (a.position.y = 1.335 + clamp(((i + 1) * 9 - this.t) / 3, 0, 1) * 2.68))
    for (let i = 0; i < 10; i++) {
      v.groups[i].visible = dist(center(i), p) < (v.ren.software || this.pref.quality === 0 ? 9.3 : 14.5)
      v.nectar[i].position.y = 1.45 + 0.085 * Math.sin(t * 2.6 + i)
    }
    v.fans.forEach(
      (f) =>
        (f.rotation.y = (t * (q === 'maxfan' ? 15 : this.fanTimer > 5 ? 18 : 7) * this.conf.wind) / 100),
    )
    for (let h of this.people)
      if (h.active) {
        let swing = h.wind > 0 ? 1 - h.wind / h.duration : h.recover / 0.63
        let m = h.model
        m.visible = d2(h.pos, p) < (v.ren.software ? 7.4 : 12)
        m.position.copy(h.pos)
        m.rotation.y = h.facing
        if (h.asleep && h.i === 5) {
          m.rotation.z = -pi / 2
          m.position.copy(at(7, -1.31, 1.242, -1.37))
        } else m.rotation.z = 0
        if (m.visible) m.userData.animate(t + h.i, h.state, swing, h.walk)
        v.shadows[h.i].position.set(h.pos.x, 0.047, h.pos.z)
      }
    for (let l of this.lizards)
      if (l.active) {
        l.m.position.copy(l.pos)
        l.m.rotation.y = Math.atan2(p.x - l.pos.x, p.z - l.pos.z)
        if (l.recover) l.m.position.lerp(l.lock, l.recover / 0.63)
      }
    v.aid.userData.animate(t, false, 0)
    v.weapon.visible = this.reverse
    let camera = this.reverse ? 1 : this.pref.camera
    if (camera !== 3 || this.vel.length() > 0.24) this.heading = this.yaw
    v.camera(p, this.yaw, this.pitch, camera, this.pref.motion ? 0.065 * this.hit * Math.sin(67 * t) : 0)
    this.cam = v.cam
    if (this.reverse) {
      v.fly.visible = true
      v.fly.position.copy(this.enemy)
      v.fly.rotation.y = t * 3
      v.weapon.position.set(
        0.314,
        0.058 -
          0.36 * (this.swing <= 0 ? 1 : 1 - Math.sin((pi * this.swing) / [0.39, 0.76, 0.62][this.tool])),
        -0.64,
      )
      v.weapon.position.x *= Math.abs(v.weapon.position.y) / 0.31
      v.weapon.rotation.z = -0.42 + this.swing
      ;[v.hand, v.racket, v.paper].forEach((m, i) => (m.visible = this.tool === i))
    } else {
      if (camera === 3 && this.vel.length() <= 0.24) v.fly.rotation.set(0, -this.heading, 0, 'YXZ')
      if (this.feed > 0 && this.near) {
        let dst = head(this.near)
        v.fly.position.lerp(dst, this.feed * 0.33)
        v.fly.lookAt(v.fly.position.clone().multiplyScalar(2).sub(dst))
      }
      v.fly.rotation.z = clamp(
        -(this.vel.x * Math.cos(this.yaw) + this.vel.z * Math.sin(this.yaw)) * 0.1,
        -0.61,
        0.61,
      )
      v.fly.position.y += this.rest ? 0 : 0.011 * Math.sin(this.t * 6)
    }
    v.fly.userData.animate(this.t, this.rest, this.blood / 100)
    v.pad.visible = q === 'land'
    v.pad.position.set(-2.28, 1.073, 0.34)
    v.pad.scale.setScalar(0.241 + Math.sin(t * 6) * 0.022)
    v.sun.position.set(-4, 8, 5)
    let g = this.goal
    v.gate.visible = !!(g && this.path.length && q !== 'rescue' && q !== 'land' && zone(g) === room)
    if (v.gate.visible) {
      v.gate.position.copy(g)
      v.gate.quaternion.copy(v.cam.quaternion)
      v.gate.rotateZ(t * 0.87)
    }
    for (let a of v.sparks)
      if (a.visible) {
        a.position.addScaledVector(a.userData.v, dt)
        a.rotation.z += dt * 8
        a.visible = (a.userData.t -= dt) > 0
      }
    v.render()
  }
}
