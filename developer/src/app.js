import { ic } from './icons'
document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = ic(e.dataset.icon)))
document.querySelector('.sound').innerHTML = ic('Volume2')
import { View } from './view'
import { Game, config } from './game'
import {
  modes,
  chapters,
  missions,
  skins,
  awards,
  lessons,
  powers,
  rooms,
  roomIcons,
  residents,
  defaults,
  fmt,
  pad,
} from './content'
import { AudioGame } from './sound'
import { HUD } from './hud'
const $ = (s) => document.querySelector(s),
  home = $('#home'),
  scene = $('#scene'),
  hud = $('#hud'),
  overlay = $('#overlay'),
  panel = $('#panel'),
  toast = $('#toast')
const store = 'mosquito-night-1'
let data = JSON.parse(JSON.stringify(defaults)),
  saved = true
try {
  let prev = JSON.parse(localStorage.getItem(store))
  if (prev?.stats && prev.prefs) {
    Object.assign(data.stats, prev.stats)
    Object.assign(data.prefs, prev.prefs)
    Object.assign(data, { ...prev, prefs: data.prefs, stats: data.stats })
  }
} catch {
  saved = false
}
const pref = data.prefs,
  stat = data.stats,
  audio = new AudioGame(pref),
  custom = { ...config }
let frame = 0,
  v,
  g,
  ui,
  run = false,
  pane = '',
  tab = 0,
  chapter = 0,
  notify,
  touch = false,
  loading = false,
  last = 0,
  drag,
  joystick,
  autoTimer = 0,
  avg = 0,
  frames = 0
const save = () => {
  try {
    localStorage.setItem(store, JSON.stringify(data))
  } catch {
    saved = false
  }
}
function message(s) {
  toast.hidden = false
  toast.textContent = s
  clearTimeout(notify)
  notify = setTimeout(() => (toast.hidden = true), 2100)
}
function award(i) {
  if (!data.awards.includes(i)) {
    data.awards.push(i)
    data.coins += 20
    data.xp += 20
    message('Unlocked · ' + awards[i][0] + '   +20')
    save()
  }
}
function icons() {
  $('.sound').innerHTML = ic(pref.sound ? 'Volume2' : 'VolumeX')
  $('.full').innerHTML = ic(document.fullscreenElement ? 'Minimize' : 'Maximize')
  $('.cash').textContent = data.coins
  $('#rank').textContent = ['Rookie', 'Buzz cadet', 'Wing ace', 'Menace', 'Night legend'][
    Math.min(4, Math.floor(data.xp / 420))
  ]
  $('.xp i').style.width = (data.xp >= 1680 ? 100 : (data.xp % 420) / 4.2) + '%'
  $('.player').title = data.xp + ' XP'
  $('#progress').textContent = data.done + ' / 30'
  $('#start').textContent = data.done > 0 && data.done < 30 ? 'Continue' : 'Play'
}
icons()
const btn = (act, label, icon = '', cls = '', disabled = false) =>
  '<button class="' +
  cls +
  '" data-act="' +
  act +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  (icon ? ic(icon) : '') +
  label +
  '</button>'
const item = (act, icon, name, body, color, selected = false, locked = false) =>
  '<button class="item ' +
  (selected ? 'active' : '') +
  '" data-act="' +
  act +
  '" ' +
  (locked ? 'disabled' : '') +
  '><span class="stamp ' +
  (locked ? 'locked' : '') +
  '" style="--c:' +
  color +
  '">' +
  (icon.length <= 2 ? icon : ic(icon)) +
  '</span><span><strong>' +
  name +
  '</strong><small>' +
  body +
  '</small></span>' +
  ic(locked ? 'Lock' : selected ? 'Check' : 'ChevronRight') +
  '</button>'
const tabs = (arr) =>
  '<div class="tabs">' +
  arr.map((s, i) => btn('tab:' + i, s, '', tab === i ? 'active' : '')).join('') +
  '</div>'
const cols = (arr) =>
  '<div class="score">' +
  arr.map(([n, l]) => '<div><b>' + n + '</b><span>' + l + '</span></div>').join('') +
  '</div>'
function show(which, title, html, narrow = false, bar = '', canClose = true) {
  home.inert = hud.inert = true
  let top = panel.querySelector('article')?.scrollTop || 0,
    same = pane === which
  pane = which
  panel.className = narrow ? 'narrow' : ''
  panel.innerHTML =
    '<header><h1>' +
    title +
    '</h1>' +
    (canClose
      ? '<button class="square" data-act="back" aria-label="Back">' + ic('X') + '</button>'
      : '') +
    '</header>' +
    bar +
    '<article>' +
    html +
    '</article>'
  if (same) panel.querySelector('article').scrollTop = top
  overlay.hidden = false
}
function modeMenu() {
  show(
    'modes',
    'Game modes',
    '<div class="grid">' +
      modes
        .map(([name, icon, desc], i) =>
          item(
            'mode:' + i,
            icon,
            name,
            desc,
            ['#ff784a', '#6ae0ca', '#fbc845', '#ed737c', '#c5a3ff', '#ff9735', '#6ad1ed', '#95d666'][i],
          ),
        )
        .join('') +
      '</div>',
  )
}
function missionMenu() {
  let list = missions.slice(chapter * 5, chapter * 5 + 5)
  show(
    'missions',
    'Missions',
    '<div class="pager">' +
      btn('prev', '', 'ChevronLeft', 'square', !chapter) +
      '<div><small>Chapter ' +
      (chapter + 1) +
      ' of 6</small><h2>' +
      chapters[chapter] +
      '</h2></div>' +
      btn('next', '', 'ChevronRight', 'square', chapter === 5) +
      '</div><div class="list">' +
      list
        .map(([n, d], j) => {
          let i = j + 5 * chapter
          return item(
            'mission:' + i,
            pad(i + 1),
            n,
            d,
            i < data.done ? '#76e1bd' : '#ffc233',
            i < data.done,
            i > data.done,
          )
        })
        .join('') +
      '</div>',
  )
}
function bugSvg(i) {
  let [, , b, r, w] = skins[i]
  return (
    '<svg viewBox="0 0 120 80" class="skin" stroke="#241925" stroke-width="3" stroke-linecap="round" fill="' +
    b +
    '"><path d="M55 48Q23 -5 49 4Q62 8 59 34Q89 -6 99 11Q106 28 55 48" fill="' +
    w +
    '"/><g transform="rotate(15 80 44)"><ellipse cx="80" cy="44" rx="30" ry="14" /><path d="M73 31V57M86 31V57M99 34V54" stroke="' +
    r +
    '" stroke-width="6"/></g><path d="M55 47L34 65L41 72M61 47L60 66L78 74M67 47L90 64L104 65M36 44L7 72M33 30Q13 3 8 25M39 30Q28 2 22 8" fill="none"/><circle cx="52" cy="42" r="14"/><circle cx="34" cy="40" r="18"/><ellipse cx="25" cy="38" rx="9" ry="12" fill="' +
    r +
    '"/><ellipse cx="41" cy="37" rx="11" ry="13" fill="' +
    r +
    '"/><path d="M19 32L26 40L29 37M34 36L38 42L49 31" fill="white" stroke-width="2"/></svg>'
  )
}
function wardrobe() {
  show(
    'skins',
    'Skins & powers',
    '<div class="row" style="margin-bottom:1em"><h2>' +
      (tab ? 'Choose one active power' : 'Choose your look') +
      '</h2><div class="flex"><span class="drop"></span><b>' +
      data.coins +
      '</b></div></div>' +
      (tab
        ? '<div class="grid">' +
          powers
            .map(([n, icon, desc, len, cool], i) =>
              item(
                'power:' + i,
                icon,
                n,
                desc + ' · ' + cool + 's cooldown',
                data.power === i ? '#56dcae' : '#ffcf56',
                i === data.power,
              ),
            )
            .join('') +
          '</div>'
        : '<div class="skinGrid">' +
          skins
            .map(([n, c], i) =>
              btn(
                'skin:' + i,
                bugSvg(i) +
                  n +
                  '<span class="tag">' +
                  (data.skin === i
                    ? ic('Check') + ' Equipped'
                    : data.own.includes(i)
                      ? 'Equip'
                      : '<span class="drop"></span> ' + c) +
                  '</span>',
                '',
                i === data.skin ? 'active' : '',
              ),
            )
            .join('') +
          '</div><p class="hint">Earn drops in missions and challenges. Unlocking a skin equips it immediately. Skins are cosmetic.</p>'),
    false,
    tabs(['Skins', 'Powers']),
  )
}
function awardsMenu() {
  show(
    'awards',
    'Achievements',
    tab
      ? cols([
          [data.xp, 'XP'],
          [stat.plays, 'Launches'],
          [stat.deaths, 'Defeats'],
          [stat.feeds, 'Bites'],
          [stat.buzz, 'Buzz hits'],
          [stat.bat, 'Bat dodges'],
          [stat.rooms.length + '/10', 'Zones'],
          [stat.streak, 'Win streak'],
          [stat.human, 'Human wins'],
        ]) +
          '<h2>Personal bests</h2><br>' +
          cols([
            [fmt(stat.survival), 'Survival'],
            [stat.chaos, 'Chaos'],
            [stat.time ? fmt(stat.time) : '—', 'Time attack'],
          ])
      : '<p>' +
          data.awards.length +
          ' of 12 unlocked. Each badge earns 20 drops.</p><div class="grid">' +
          awards
            .map(
              ([n, d, icon], i) =>
                '<div class="item"><span class="stamp ' +
                (data.awards.includes(i) ? '' : 'locked') +
                '">' +
                ic(icon) +
                '</span><span><strong>' +
                n +
                '</strong><small>' +
                d +
                '</small></span>' +
                ic(data.awards.includes(i) ? 'Check' : 'Lock') +
                '</div>',
            )
            .join('') +
          '</div>',
    false,
    tabs(['Badges', 'Statistics']),
  )
}
function help() {
  let rows = lessons
  show(
    'help',
    'How to play',
    tab === 2
      ? '<h2>60 seconds to save your sleep</h2><br><p>Land three hits. Drag to aim, or hold Guide for a little help. Wait for the reticle to turn green. The fly must be close enough for your weapon.</p>' +
          [
            ['Space / F', 'Swat', 'Strike with the chosen weapon.'],
            ['E', 'Switch', 'Hand is quick. Bat has the longest reach. Newspaper covers a wide arc.'],
            ['B', 'Fan', 'Turn on a gust to push the mosquito lower.'],
            ['V', 'Net', 'Trap the mosquito close to you for four seconds.'],
            ['Q', 'Light', 'Toggle the lights. Listen for the mosquito in the dark.'],
          ]
            .map(
              ([a, b, c]) =>
                '<div class="spec"><b>' +
                b +
                '</b><div><kbd>' +
                a +
                '</kbd></div><span>' +
                c +
                '</span></div>',
            )
            .join('')
      : '<p>Gold markers guide you through the house. Blue dots are people. Red means danger. Get close to buzz or feed, then dash before the strike lands.</p>' +
          rows
            .map(
              ([n, a, b, d]) =>
                '<div class="spec"><b>' +
                n +
                '</b><div><kbd>' +
                (tab ? b : a) +
                '</kbd></div><span>' +
                d +
                '</span></div>',
            )
            .join('') +
          '<p class="hint">Direct hits from an electric bat are lethal. Avoid fan blades, green spray and spider webs. If trapped, tap Dodge six times. Change your special power in Skins.</p>',
    false,
    tabs(['Keyboard', 'Touch', 'Human']),
  )
}
function opt(k, n, opts, source = pref) {
  let a = source[k],
    range = typeof opts[0] === 'number'
  return (
    '<label class="row option"><span class="optname">' +
    n +
    (range ? ' <output>' + a + '</output>' : '') +
    '</span>' +
    (range
      ? '<input type="range" data-opt="' +
        k +
        '" value="' +
        a +
        '" min="' +
        opts[0] +
        '" max="' +
        opts[1] +
        '" step="' +
        (opts[2] || 1) +
        '">'
      : '<select data-opt="' +
        k +
        '">' +
        opts
          .map(
            (s, i) =>
              '<option value="' + i + '" ' + (i === +a ? 'selected' : '') + '>' + s + '</option>',
          )
          .join('') +
        '</select>') +
    '</label>'
  )
}
function settings() {
  show(
    'settings',
    'Settings',
    opt('sound', 'Sound', ['Muted', 'On']) +
      opt('volume', 'Volume', [0, 100]) +
      opt('music', 'Music', [0, 100]) +
      opt('quality', 'Graphics', ['Performance', 'Adaptive', 'High']) +
      opt('camera', 'Camera', ['Chase', 'First person', 'Wide', 'Orbit']) +
      opt('sensitivity', 'Look speed', [10, 100]) +
      opt('motion', 'Camera shake', ['Off', 'On']) +
      opt('touch', 'Controls', ['Auto', 'Touch', 'Keyboard']) +
      '<p class="hint">' +
      (saved
        ? 'Progress saves on this device.'
        : 'Storage unavailable. Progress lasts for this session.') +
      ' Best played in landscape.</p><div class="vertical" style="margin-top:1em">' +
      btn('full', document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen', 'Maximize', 'small') +
      btn('back', 'Done', 'Check', 'primary') +
      '</div>',
    true,
  )
}
function sandbox() {
  let options = [
    ['humans', 'People', [0, 7]],
    ['fans', 'Fans', [0, 5]],
    ['lizards', 'Lizards', [0, 3]],
    ['bats', 'Electric bats', ['Off', 'On']],
    ['wind', 'Fan speed %', [0, 180, 5]],
    ['speed', 'Flight speed %', [50, 180, 5]],
    ['intelligence', 'Human reflexes', ['Sleepy', 'Relaxed', 'Normal', 'Quick', 'Relentless']],
    ['gravity', 'Gravity', [0, 100, 5]],
    ['hour', 'Start hour', [0, 23]],
    ['rain', 'Weather', ['Clear', 'Rain']],
  ]
  show(
    'sandbox',
    'Sandbox',
    '<div class="form">' +
      [0, 5]
        .map(
          (n) =>
            '<div>' +
            options
              .slice(n, n + 5)
              .map((a) => opt(...a, custom))
              .join('') +
            '</div>',
        )
        .join('') +
      '</div><br><div class="pair">' +
      btn('defaults', 'Reset', 'RotateCcw') +
      btn('launch', 'Start', 'Play', 'primary') +
      '</div>',
  )
}
function map() {
  show(
    'map',
    'House map',
    '<div id="mapGrid">' +
      [5, 6, 7, 8, 9, 0, 1, 2, 3, 4]
        .map(
          (i) =>
            '<span class="mapTile ' +
            (i === g.room ? 'me' : '') +
            ' ' +
            (i === ui.goalRoom ? 'go' : '') +
            '">' +
            ic(roomIcons[i]) +
            rooms[i] +
            '<small>' +
            g.people
              .filter((h) => h.active && ui.room(h.pos) === i)
              .map((h) => residents[h.i])
              .join(', ') +
            '</small></span>',
        )
        .join('') +
      '</div><p>Mint shows your position. An orange frame marks your destination. Every neighbouring pair has an open doorway or railing.</p><div class="pair">' +
      btn('pause', 'Pause menu', 'Pause') +
      btn('resume', 'Resume', 'Play', 'primary') +
      '</div>',
  )
}
function pause(which = 'pause') {
  if (!g || g.done) return
  freeze()
  if (which === 'map') {
    map()
    return
  }
  show(
    'pause',
    'Paused',
    '<div class="result"><div class="headline">' +
      g.name +
      '</div><p>' +
      g.desc +
      '</p></div><div class="vertical">' +
      btn('resume', 'Resume', 'Play', 'primary') +
      '<div class="pair">' +
      btn('restart', 'Restart', 'RotateCcw') +
      btn('map', 'Map', 'Map') +
      '</div><div class="pair">' +
      btn('help', 'Controls', 'BookOpen') +
      btn('settings', 'Settings', 'Settings') +
      '</div>' +
      btn('home', 'Main menu', 'Home') +
      '</div>',
    true,
  )
}
function result() {
  freeze()
  save()
  icons()
  let win = g.done === 1,
    next = win && g.story && g.id < 29
  if (win && g.story && g.id === 29) {
    let night = data.night || {}
    show(
      'result',
      '6 AM • You survived!',
      '<div class="result"><div class="sunrise" role="img" aria-label="The mosquito triumphs as the sleepy household collapses on the sofa"></div><div class="headline">Good morning, Karnataka!</div><p>Seven humans. Nine hours. Nobody slept. Just as the house falls silent, another mosquito flies in.</p>' +
        cols([
          [fmt(night.time || 0), 'Winning flights'],
          [night.buzz || 0, 'Buzz hits'],
          [night.evade || 0, 'Escapes'],
          [night.feeds || 0, 'Bites'],
          [night.score || 0, 'Night score'],
          ['+' + g.reward, 'Final drops'],
        ]) +
        '<div class="pair">' +
        btn('home', 'Main menu', 'Home') +
        btn('allmodes', 'Try a mode', 'Gamepad2', 'primary') +
        '</div></div>',
      false,
      '',
      false,
    )
    return
  }
  let title = win
    ? g.story
      ? g.id === 29
        ? 'Sunrise!'
        : 'Mission clear!'
      : 'Victory!'
    : g.type === 'endless'
      ? 'Run over'
      : g.cause || 'Game over!'
  show(
    'result',
    title,
    '<div class="result"><div class="emblem" style="background:' +
      (win ? '#6ce1c9' : '#fa875f') +
      '">' +
      ic(win ? 'Trophy' : 'Skull') +
      '</div><div class="headline">' +
      g.name +
      '</div><p>' +
      g.endText() +
      '</p>' +
      cols([
        [fmt(g.t), 'Flight time'],
        [g.score, 'Score'],
        ['+' + g.reward, 'Drops'],
      ]) +
      (next ? '<p><span class="tag">Up next</span> &nbsp; ' + missions[g.id + 1][0] + '</p>' : '') +
      '<div class="vertical">' +
      btn(
        next ? 'advance' : 'restart',
        next ? 'Next mission' : g.mode === 4 ? 'New run' : 'Play again',
        next ? 'ArrowRight' : 'RotateCcw',
        'primary',
      ) +
      '<div class="pair">' +
      btn('home', 'Main menu', 'Home') +
      (next && g.mode !== 4
        ? btn('restart', 'Replay', 'RotateCcw')
        : btn('allmodes', 'Modes', 'Gamepad2')) +
      '</div></div></div>',
    true,
    '',
    false,
  )
}
function resetInput() {
  g?.keys.clear()
  if (g) g.stick = { x: 0, y: 0 }
  drag = joystick = null
  held.clear()
  ui?.clear()
}
function freeze() {
  run = false
  cancelAnimationFrame(frame)
  document.exitPointerLock?.()
  resetInput()
  audio.tick(null)
}
function goHome() {
  freeze()
  g = null
  home.inert = false
  pane = ''
  save()
  icons()
  home.hidden = false
  scene.hidden = hud.hidden = overlay.hidden = true
}
function resume() {
  pane = ''
  overlay.hidden = true
  hud.inert = false
  run = true
  touch = pref.touch === 1 || (!pref.touch && matchMedia('(pointer:coarse)').matches)
  ui.setup(g, touch)
  last = performance.now()
  frame = requestAnimationFrame(loop)
}
async function start(mode, id = 0) {
  if (loading) return
  loading = true
  freeze()
  if (!v)
    show(
      'loading',
      'Mosquito Simulator',
      '<div class="result"><div class="loader"></div><br><br>Waking up the neighbours…</div>',
      true,
      '',
      false,
    )
  try {
    await new Promise((r) => setTimeout(r, 35))
    if (!v) {
      v = new View()
      ui = new HUD(hud)
      v.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault()
        if (run) pause()
        message('Graphics paused. Wait for recovery or reload.')
      })
      v.canvas.addEventListener('webglcontextrestored', () =>
        message('Graphics ready. Resume to continue.'),
      )
    }
    v.resize(pref.quality)
    g = new Game(v, data, { award, audio }, mode, id, custom)
    scene.hidden = hud.hidden = false
    home.hidden = true
    save()
    autoTimer = avg = frames = 0
    resume()
  } catch (e) {
    console.error(e)
    show(
      'error',
      'Flight unavailable',
      '<p>Couldn’t open the 3D scene. Open the game directly in a WebGL 2 browser with hardware acceleration enabled, then reload.</p>' +
        btn('home', 'Main menu', 'Home'),
      true,
      '',
      false,
    )
  } finally {
    loading = false
  }
}
function loop(now) {
  if (!run) return
  let gap = (now - last) / 1000,
    dt = Math.min(0.105, Math.max(0.001, gap))
  last = now
  for (let left = dt; left > 0.00001 && !g.done; left -= 1 / 60) g.step(Math.min(left, 1 / 60))
  g.draw(dt)
  ui.draw(g)
  audio.tick(g)
  if (pref.quality === 1 && v.ratio > (v.ren.software ? 0.36 : 0.56)) {
    autoTimer += gap
    frames++
    if (autoTimer > 2.5) {
      if (frames / autoTimer < 36) {
        v.ratio = Math.max(v.ren.software ? 0.35 : 0.55, v.ratio * 0.79)
        v.ren.setPixelRatio(v.ratio)
      }
      frames = autoTimer = 0
    }
  }
  if (g.done) result()
  else frame = requestAnimationFrame(loop)
}
function back() {
  switch (pane) {
    case 'pause':
    case 'map':
      resume()
      break
    case 'sandbox':
      modeMenu()
      break
    case 'error':
    case 'result':
      goHome()
      break
    case 'loading':
      break
    default:
      if (g && !g.done) pause()
      else {
        home.inert = false
        pane = ''
        overlay.hidden = true
        save()
        icons()
      }
  }
}
function act(s) {
  let [a, b] = s.split(':'),
    i = +b
  if (loading) return
  audio.wake()
  audio.fx('click')
  if (a === 'home') goHome()
  if (a === 'back') back()
  if (a === 'sound') {
    pref.sound = !pref.sound
    audio.apply()
    icons()
    save()
  }
  if (a === 'full') {
    let op = document.fullscreenElement
      ? document.exitFullscreen?.()
      : document.documentElement.requestFullscreen?.()
    if (!op) message('Fullscreen is unavailable in this browser')
    else op.catch(() => message('Open directly in a browser for fullscreen'))
  }
  if (a === 'play') start(0, data.done % 30)
  if (a === 'mission') start(0, i)
  if (a === 'mode') {
    if (i === 6) sandbox()
    else start(i, i === 0 ? data.done % 30 : 0)
  }
  if (a === 'modes') modeMenu()
  if (a === 'allmodes') {
    goHome()
    modeMenu()
  }
  if (a === 'missions') {
    chapter = Math.min(5, Math.floor(data.done / 5))
    missionMenu()
  }
  if (a === 'prev' || a === 'next') {
    chapter += a === 'prev' ? -1 : 1
    missionMenu()
  }
  if (a === 'settings') settings()
  if (a === 'skins') {
    tab = 0
    wardrobe()
  }
  if (a === 'skin') {
    if (!data.own.includes(i)) {
      if (data.coins < skins[i][1]) {
        message('Earn ' + (skins[i][1] - data.coins) + ' more drops')
        return
      }
      data.coins -= skins[i][1]
      data.own.push(i)
      audio.fx('power')
    }
    data.skin = i
    icons()
    save()
    wardrobe()
  }
  if (a === 'power') {
    data.power = i
    save()
    wardrobe()
  }
  if (a === 'tab') {
    tab = i
    ;({ skins: wardrobe, help, awards: awardsMenu })[pane]()
  }
  if (a === 'awards') {
    tab = 0
    awardsMenu()
  }
  if (a === 'help') {
    tab = g?.reverse
      ? 2
      : pref.touch === 1 || (!pref.touch && matchMedia('(pointer:coarse)').matches)
        ? 1
        : 0
    help()
  }
  if (a === 'launch') start(6)
  if (a === 'defaults') {
    Object.assign(custom, config)
    sandbox()
  }
  if (a === 'pause' || a === 'map') pause(a)
  if (a === 'resume') resume()
  if (a === 'restart') start(g.mode, g.mode === 4 ? 0 : g.id)
  if (a === 'advance') start(g.mode, g.id + 1)
}
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-act]')
  if (b) {
    b.blur()
    act(b.dataset.act)
  } else if (e.target === overlay) back()
})
panel.addEventListener('input', (e) => {
  let el = e.target,
    k = el.dataset.opt
  if (!k) return
  let o = pane === 'sandbox' ? custom : pref
  o[k] = +el.value
  if (el.type === 'range') el.parentNode.querySelector('output').textContent = el.value
  if (k === 'quality' && v) v.resize(pref.quality)
  save()
  icons()
  audio.apply()
})
document.addEventListener('fullscreenchange', () => {
  icons()
  if (pane === 'settings') settings()
})
addEventListener('resize', () => {
  if (v) {
    v.resize(pref.quality)
    if (g && !run) g.draw(0)
  }
})
addEventListener('blur', () => {
  if (run) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && run) pause()
})
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && run && !drag) pause()
})
document.addEventListener('keydown', (e) => {
  let k = e.code
  if (k === 'Escape') {
    e.preventDefault()
    if (e.repeat) return
    if (run) pause()
    else if (pane) back()
    return
  }
  if (!run) {
    if (!e.repeat && k === 'Enter' && !e.target.closest('button,select,input')) {
      if (!pane) act('play')
      else if (pane === 'result') panel.querySelector('.primary').click()
      else if (pane === 'pause' || pane === 'map') act('resume')
    }
    return
  }
  if (e.metaKey || e.altKey || (e.ctrlKey && k !== 'ControlLeft' && k !== 'KeyW')) return
  e.preventDefault()
  if (e.repeat) return
  if (k === 'Tab' || k === 'KeyM') {
    pause('map')
    return
  }
  if (k === 'KeyP') {
    pause()
    return
  }
  g.keys.add(k)
  g.key(k)
})
addEventListener('keyup', (e) => g?.keys.delete(e.code))
const held = new Map()
hud.addEventListener('pointerdown', (e) => {
  if (!run || e.target.closest('[data-act]')) return
  e.preventDefault()
  audio.wake()
  let button = e.target.closest('[data-key]')
  if (button) {
    button.setPointerCapture(e.pointerId)
    let code = button.dataset.key
    held.set(e.pointerId, [code, button])
    button.classList.add('held')
    g.keys.add(code)
    g.key(code)
    return
  }
  if (e.target.closest('#stick')) {
    let b = $('#stick').getBoundingClientRect()
    joystick = { id: e.pointerId, x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width * 0.38 }
    hud.setPointerCapture(e.pointerId)
    onMove(e)
    return
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
  hud.setPointerCapture(e.pointerId)
})
function onMove(e) {
  if (!run) return
  if (joystick?.id === e.pointerId) {
    let x = e.clientX - joystick.x,
      y = e.clientY - joystick.y,
      l = Math.max(joystick.r, Math.hypot(x, y))
    g.stick = { x: x / l, y: y / l }
    $('#stick i').style.transform =
      'translate(' + (x / l) * joystick.r + 'px,' + (y / l) * joystick.r + 'px)'
    return
  }
  let locked = document.pointerLockElement
  if (!locked && drag?.id !== e.pointerId) return
  let dx = locked ? e.movementX : e.clientX - drag.x,
    dy = locked ? e.movementY : e.clientY - drag.y
  if (drag) {
    drag.x = e.clientX
    drag.y = e.clientY
    if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true
  }
  let mul = ((e.pointerType === 'touch' ? 0.0072 : 0.004) * pref.sensitivity) / 50
  g.look(dx * mul, dy * mul)
}
document.addEventListener('pointermove', onMove)
function release(e) {
  let id = e.pointerId
  if (held.has(id)) {
    let [code, b] = held.get(id)
    b.classList.remove('held')
    g?.keys.delete(code)
    held.delete(id)
  }
  if (!run) return
  if (joystick?.id === id) {
    joystick = null
    g.stick = { x: 0, y: 0 }
    $('#stick i').style.transform = ''
  }
  if (drag?.id === id) {
    if (!drag.moved && e.type === 'pointerup') {
      if (g.reverse) g.swat()
      else if (!touch && e.pointerType === 'mouse' && !document.pointerLockElement)
        hud.requestPointerLock?.()?.catch(() => g.message('Drag to look around'))
    }
    drag = null
  }
}
addEventListener('pointerup', release)
addEventListener('pointercancel', release)
if (
  !document.documentElement.hasAttribute('data-portable') &&
  location.protocol.startsWith('http') &&
  'serviceWorker' in navigator
)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
