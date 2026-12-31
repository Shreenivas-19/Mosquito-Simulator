import { ic } from './icons'
import { V, clamp } from './model'
import { zone, center } from './world'
import { rooms, residents, powers, fmt, pad } from './content'
const $ = (id) => document.getElementById(id)
const txt = (id, str) => {
  let o = $(id)
  if (o.textContent !== str) o.textContent = str
}
const action = (key, icon, name, letter) =>
  '<button data-key="' +
  key +
  '" id="act' +
  key +
  '" aria-label="' +
  name +
  '">' +
  ic(icon) +
  '<strong>' +
  name +
  '</strong><small>' +
  letter +
  '</small><i></i></button>'
const meter = (i, k, c) =>
  '<div class="meter" style="--c:' +
  c +
  '">' +
  ic(k) +
  '<div><i id="bar' +
  i +
  '"></i></div><b id="num' +
  i +
  '"></b></div>'
const mouseKeys = [
  ['KeyG', 'Navigation', 'Guide', 'G'],
  ['KeyQ', 'Eye', 'Vision', 'Q'],
  ['KeyV', 'Star', 'Power', 'V'],
  ['KeyE', 'MapPin', 'Land', 'E'],
  ['KeyX', 'Zap', 'Dodge', 'X'],
  ['KeyB', 'Waves', 'Buzz', 'B'],
  ['KeyF', 'Droplet', 'Feed', 'F'],
]
const humanKeys = [
  ['KeyG', 'Navigation', 'Aim', 'G'],
  ['KeyQ', 'Lightbulb', 'Light', 'Q'],
  ['KeyV', 'Shield', 'Net', 'V'],
  ['KeyB', 'Fan', 'Fan', 'B'],
  ['KeyE', 'RotateCcw', 'Swap', 'E'],
  ['KeyF', 'Hand', 'Swat', 'F'],
]
const project = (v, p) => {
  let point = p.clone().project(v.cam),
    behind = point.z > 1
  if (behind) {
    point.x = point.x > 0 ? -5 : 5
    point.y = 0
  }
  return { x: (point.x * 0.5 + 0.5) * innerWidth, y: (0.5 - 0.5 * point.y) * innerHeight, behind }
}
function position(id, x, y) {
  $(id).style.left = Math.round(x) + 'px'
  $(id).style.top = Math.round(y) + 'px'
}
export class HUD {
  constructor(el) {
    this.el = el
    this.room = zone
  }
  clear() {
    this.el.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
    let s = $('stick')
    if (s) s.firstChild.style.transform = ''
  }
  setup(g, touch) {
    this.touch = touch
    this.el.className = (touch ? 'touch ' : '') + (g.reverse ? 'human' : '')
    this.el.innerHTML =
      '<div id="vignette"></div><div id="netFX" hidden></div><div id="strikeFX" hidden></div><div id="bars" class="plate">' +
      (g.reverse
        ? '<b id="tool"></b><div id="hits"></div>'
        : meter(0, 'Heart', '#ff4b39') + meter(1, 'Zap', '#ffcb23') + meter(2, 'Droplet', '#fb4167')) +
      '</div>' +
      '<div id="timePlate" class="plate">' +
      ic('MapPin') +
      '<b id="location"></b><span id="clock"></span></div>' +
      '<div id="radar"><button data-act="map" aria-label="Map" id="minimap"><canvas width="340" height="152"></canvas></button><button data-act="pause" class="square" aria-label="Pause">' +
      ic('Pause') +
      '</button></div>' +
      '<div class="objective plate"><div><strong>' +
      (g.story ? pad(g.id + 1) + ' • ' : '') +
      g.name +
      '</strong><span id="progressHUD"></span></div><span id="description">' +
      g.desc +
      '</span><div id="advice"></div></div>' +
      '<div id="danger"></div><div id="timer"></div><div id="mark"><span></span><i>' +
      ic('ChevronRight') +
      '</i></div><div id="reticle"></div><div id="notice"></div><div id="cmd"></div><div id="talk"></div><div id="warning"><b></b><div><i></i></div></div><div id="ripples"></div>' +
      '<div id="actions">' +
      (g.reverse ? humanKeys : mouseKeys).map((a) => action(...a)).join('') +
      '</div>' +
      (touch && !g.reverse
        ? '<div id="stick"><i></i></div><div id="vertical">' +
          action('Space', 'ArrowUp', 'Up', '') +
          action('KeyZ', 'ArrowDown', 'Down', '') +
          action('ShiftLeft', 'Feather', 'Sprint', '') +
          '</div>'
        : '') +
      g.people.map((_, i) => '<div class="npc" hidden id="npc' + i + '"></div>').join('')
    this.ctx = $('minimap').firstChild.getContext('2d')
    this.draw(g)
  }
  map(g) {
    let c = this.ctx
    c.clearRect(0, 0, 340, 152)
    let target = g.goal ? zone(g.goal) : -1
    this.goalRoom = target
    for (let i = 0; i < 10; i++) {
      let x = (i % 5) * 67 + 4,
        y = i < 5 ? 77 : 5
      c.fillStyle = target === i ? '#f7b839' : g.room === i ? '#53c8be' : '#956e64'
      c.fillRect(x, y, 62, 67)
      c.fillStyle = '#a78a74'
      if (i % 5) c.fillRect(x - 6, y + 22, 7, 23)
      if (i < 5) c.fillRect(x + 21, y - 6, 22, 7)
    }
    function dot(p, color, r) {
      c.beginPath()
      c.arc(35 + p.x * 11.16, 110 + p.z * 12, r, 0, 6.29)
      c.fillStyle = color
      c.fill()
      c.strokeStyle = '#241823'
      c.lineWidth = 2
      c.stroke()
    }
    for (let h of g.people) if (h.active) dot(h.pos, h.alert > 0 ? '#ff4740' : '#82dbff', 7)
    if (g.reverse) dot(g.enemy, '#fb525f', 6)
    if (g.vision) {
      for (let f of g.v.fans) if (f.visible) dot(f.position, '#e42751', 10)
      for (let n of g.v.nectar) if (n.visible) dot(n.position, '#ffff77', 5)
    }
    if (g.goal) dot(g.goal, '#fff3a6', 8)
    c.save()
    c.translate(35 + g.pos.x * 11.16, Math.min(140, 110 + g.pos.z * 12))
    c.rotate(g.yaw)
    c.fillStyle = 'white'
    c.lineWidth = 3
    c.strokeStyle = '#171528'
    c.beginPath()
    c.moveTo(0, -16)
    c.lineTo(12, 13)
    c.lineTo(0, 8)
    c.lineTo(-12, 13)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  mark(g) {
    let dest = g.guide,
      el = $('mark')
    el.hidden = !dest || !!g.web || g.reverse
    if (el.hidden) return
    let w = innerWidth,
      h = innerHeight,
      { x, y } = project(g.v, dest),
      d = dest.distanceTo(g.pos),
      side = x < w * 0.5 ? -1 : 1
    let X = clamp(x, 67, w - 67),
      Y = clamp(y - Math.max(49, h * 0.098), h * 0.242, h * 0.69)
    let title = (g.label || 'Target') + ' · ' + d.toFixed(1) + ' m'
    el.querySelector('span').textContent = title
    let pin = el.lastChild
    pin.style.rotate = (Math.abs(x - X) > 3 ? (side < 0 ? 180 : 0) : y < h * 0.21 ? -90 : 90) + 'deg'
    el.classList.toggle('edge', Math.abs(x - X) > 3)
    position('mark', X, Y)
  }
  draw(g) {
    this.map(g)
    this.mark(g)
    $('netFX').hidden = !(g.net > 10 || g.web > 0)
    let flash = $('strikeFX')
    flash.hidden = true
    if (g.strikeTimer && g.pref.motion) {
      let a = project(g.v, g.strikePos)
      flash.hidden = false
      position(
        'strikeFX',
        clamp(a.x, innerWidth * 0.28, innerWidth * 0.72),
        clamp(a.y, innerHeight * 0.26, innerHeight * 0.65),
      )
      flash.textContent = g.shock ? 'ZAP!' : 'WHACK!'
      flash.style.scale = 1.6 - g.strikeTimer * 2.2
      flash.style.opacity = Math.min(1, g.strikeTimer * 6)
    }
    let reverse = g.reverse,
      room = g.room,
      view = g.v,
      q = g.type
    if (!reverse) {
      ;[g.hp, g.energy, g.blood].forEach((n, j) => {
        $('bar' + j).style.width = n + '%'
        txt('num' + j, String(Math.ceil(n)))
      })
    } else {
      txt('tool', ['Bare hand', 'Electric bat', 'Newspaper'][g.tool])
      txt('hits', g.count + ' / 3 hits')
    }
    txt('location', g.pos.z > 3 ? 'Window' : rooms[room])
    txt('clock', g.clock)
    txt('progressHUD', g.progress)
    let prompt = '',
      adv = ''
    if (g.reverse) {
      let d = g.pos.distanceTo(g.enemy),
        a = project(view, g.enemy)
      let dx = a.x - innerWidth / 2,
        dy = a.y - innerHeight / 2
      let ok =
        !a.behind &&
        Math.hypot(dx, dy) < [0.124, 0.19, 0.155][g.tool] * innerHeight &&
        d < [2.18, 3.12, 2.62][g.tool]
      $('reticle').classList.toggle('ok', ok)
      if (ok) prompt = 'Swat!'
      else adv = this.touch ? 'Drag to aim · Tap Swat' : 'Drag to aim · Click to swat'
      if (g.net > 10) adv = 'Net active'
    } else {
      if (g.web > 0)
        prompt = 'Trapped! Tap ' + (this.touch ? 'Dodge' : 'X') + ' × ' + Math.ceil(g.web / 0.18)
      else if (g.rest) prompt = 'Resting · Move to fly'
      else if (q === 'land' && g.goal?.distanceTo(g.pos) < 0.76)
        prompt = this.touch ? 'Tap Land' : 'Press E to land'
      else if (q === 'rescue' && g.goal?.distanceTo(g.pos) < 1.34)
        prompt = this.touch ? 'Hold Feed to rescue' : 'Hold F to rescue'
      else if (g.energy <= 5) prompt = 'Low energy · Find nectar'
      else if (g.range < 2.06)
        prompt =
          residents[g.near.i] +
          ' · ' +
          (g.range < 1.34
            ? this.touch
              ? 'Feed or buzz'
              : 'F Feed   /   B Buzz'
            : this.touch
              ? 'Buzz'
              : 'B Buzz')
      if (q === 'rings')
        adv = this.touch ? 'Left stick to fly · Swipe to steer' : 'WASD to fly · Drag or arrows to steer'
      else if (q === 'land')
        adv = this.touch ? 'Use the arrows to rise or dive' : 'Space to rise · Z to dive'
      else if (q === 'buzz' || q === 'evade' || q === 'lizard' || q === 'boss' || q === 'duo')
        adv = this.touch ? 'Tap Buzz · Dodge' : 'B to buzz · X to dodge'
      else if (q === 'shutter')
        adv =
          g.pos.x < 3
            ? 'First door closes in ' + Math.max(0, Math.ceil(9 - g.t)) + 's'
            : 'Get to the living room!'
      else if (!g.story)
        adv = this.touch
          ? 'Swipe to look · Tap the map for rooms'
          : 'WASD fly · Space / Z altitude · Tab map'
      if (g.power >= 0) adv = powers[g.power][0] + ' · ' + Math.ceil(g.powerTime) + 's'
      if (g.vision) adv = 'Vision · Red fans / gold nectar'
      if (q === 'boss' && g.count >= 5) prompt = 'Bats drained! Buzz Ramesh!'
      if (g.keys.has('KeyG')) adv = g.guide ? 'Assisted flight' : 'Fly freely until your energy drops'
      else if (g.guide && !adv)
        adv = this.touch ? 'Hold Guide for assisted flight' : 'Hold G to follow the marker'
    }
    txt('advice', adv)
    txt('cmd', prompt)
    $('cmd').hidden = !prompt
    $('cmd').style.setProperty('--pct', g.feed * 100 + '%')
    let attack = g.attack
    $('warning').hidden = !attack
    $('cmd').hidden = !!attack || !prompt
    if (attack) {
      let source = attack.i > 6 ? 'Lizard' : residents[attack.i]
      $('warning').firstChild.textContent =
        source + '!  ' + (this.touch ? 'Dodge' : 'X • Dodge') + '  ' + attack.wind.toFixed(1)
      $('warning').lastChild.firstChild.style.width = (attack.wind / attack.duration) * 100 + '%'
    }
    txt('notice', g.said > 0 ? g.msg : '')
    $('notice').hidden = g.said <= 0 || !!attack
    txt('danger', g.alarm > 0.95 ? 'Spotted' : g.alarm > 0.27 ? 'Suspicious' : '')
    $('danger').hidden = g.alarm <= 0.27
    txt('timer', g.limit ? fmt(Math.ceil(g.seconds)) : g.mode === 2 ? fmt(g.t) : '')
    $('timer').hidden = !g.limit && g.mode !== 2
    $('timer').classList.toggle('urgent', g.limit > 0 && g.seconds < 10)
    $('ripples').style.opacity = g.fx * 2.4
    $('ripples').style.scale = 1.45 - g.fx * 2
    $('vignette').className = g.hit > 0 ? 'ouch' : g.vision ? 'sense' : g.power >= 0 ? 'powered' : ''
    let talk = $('talk')
    talk.hidden = true
    for (let h of g.people) {
      let el = $('npc' + h.i)
      el.hidden = true
      if (!h.active || h.pos.distanceTo(g.pos) > (g.vision ? 10 : 4.5)) continue
      let a = h.pos.clone().add(V(0, h.asleep && h.i === 5 ? 1.68 : 2.145, 0)),
        { x, y, behind } = project(view, a)
      if (behind || x < 32 || x > innerWidth - 32 || y < 50 || y > innerHeight * 0.82) continue
      if (!g.vision && view.raycast(g.pos, a) < g.pos.distanceTo(a) - 0.16) continue
      if (h === g.sayWho && g.speakTime > 0) {
        talk.hidden = false
        txt('talk', g.words)
        position('talk', clamp(x, 112, innerWidth - 112), Math.max(y - 14, innerHeight * 0.25))
      } else if (g.vision || g.focus !== h || g.alarm > 0.7) {
        el.hidden = false
        el.className = 'npc ' + (h.alert > 0 ? 'angry' : '')
        txt(
          'npc' + h.i,
          residents[h.i] + (h.asleep ? '  zZ' : h.rage ? '  ' + Math.round(h.rage) + '%' : ''),
        )
        position('npc' + h.i, x, y)
      }
    }
    let cds = reverse
      ? { KeyV: g.net, KeyB: g.fanTimer, KeyF: g.swing }
      : { KeyV: g.chill, KeyX: g.cool, KeyB: g.buzzCd, KeyF: g.prep }
    for (let k in cds) {
      let b = $('act' + k),
        cd = cds[k]
      b.lastChild.textContent = cd > 0 ? Math.ceil(cd) + '' : ''
      b.classList.toggle('charging', cd > 0)
    }
    $('actKeyQ').classList.toggle('active', reverse ? !g.lamp : g.vision)
    $('actKeyX')?.classList.toggle('alert', !!attack || !!g.web)
    $('actKeyF').classList.toggle('ready', !!g.feed || (!reverse && g.range < 1.34))
  }
}
