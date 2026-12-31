import * as T from 'three'
import { V, add, group, box, orb, shape, rod, cyl, batch, glow, pi, clamp } from './model'
import { rooms } from './content'
export const center = (i) => V(6 * (i % 5), 0, i < 5 ? 0 : -6)
export const at = (i, x, y, z) => center(i).add(V(x, y, z))
export const zone = (p) => clamp(Math.floor((p.x + 3) / 6), 0, 4) + (p.z < -3 ? 5 : 0)
let cache = {}
export function surface(key, draw, w = 512, h = w) {
  if (cache[key]) return cache[key]
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  let tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return (cache[key] = tex)
}
const rand = (s) => {
  let a = Math.sin(s * 6791.5) * 13191
  return a - Math.floor(a)
}
export function patch(g, x, y, z, w, d, alpha = 0.52) {
  let key = 'shade' + alpha
  let tex = surface('soft', (c) => {
    let grad = c.createRadialGradient(256, 256, 0, 256, 256, 256)
    grad.addColorStop(0, '#180d26')
    grad.addColorStop(0.53, '#32172899')
    grad.addColorStop(1, '#32172800')
    c.fillStyle = grad
    c.fillRect(0, 0, 512, 512)
  })
  if (!cache[key])
    cache[key] = new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: alpha,
    })
  let o = shape(g, (cache.plane ??= new T.PlaneGeometry(1, 1)), cache[key], x, y, z, w, d, 1)
  o.rotation.x = -pi / 2
  return o
}
export function label(g, x, y, z, w, h, text, angle = 0) {
  let tex = surface(
    text,
    (c, W, H) => {
      c.fillStyle = '#342234'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#ffca56'
      c.fillRect(6, 6, W - 12, H - 12)
      c.fillStyle = '#2d2232'
      c.textAlign = 'center'
      c.font = '88px Bang, sans-serif'
      c.fillText(text.toUpperCase(), W / 2, 94, W - 42)
    },
    512,
    128,
  )
  let o = shape(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }), x, y, z)
  o.rotation.y = angle
}
function floor(g, i) {
  let outdoor = [4, 8, 9].includes(i),
    tile = i === 5 || i === 0 || i === 3 || i === 9
  let map = surface(
    'floor' + i,
    (c, W) => {
      let pal = tile
        ? ['#e6aa77', '#e8bd8b', '#ffd699']
        : outdoor
          ? ['#649373', '#7da767', '#73a578']
          : ['#a25439', '#c26e3d', '#d07846']
      if (i === 5) pal = ['#58b5bf', '#82d5d2', '#52a5b1']
      if (i === 3 || i === 9) pal = ['#727385', '#79798e', '#85879a']
      c.fillStyle = outdoor ? '#618467' : '#713d34'
      c.fillRect(0, 0, W, W)
      let d = W / (tile ? 9 : 17)
      for (let y = 0; y < 18; y++)
        for (let j = -1; j < 10; j++) {
          c.fillStyle = pal[Math.floor(rand(y * 10 + j) * 3)]
          c.fillRect(
            (j + (y % 2 && !tile ? 0.5 : 0)) * d * (tile ? 1 : 5),
            y * d,
            d * (tile ? 1 : 5) - 1,
            d - 1,
          )
        }
      for (let j = 0; j < 3000; j++) {
        c.fillStyle = j % 2 ? '#fff6ce19' : '#531d2314'
        c.fillRect(rand(j) * W, rand(j + 19) * W, tile ? 2 : outdoor ? 4 : 24, 1)
      }
      let grad = c.createRadialGradient(0.45 * W, 0.4 * W, 12, W / 2, W / 2, 0.68 * W)
      grad.addColorStop(0, '#ffdc6e44')
      grad.addColorStop(0.69, '#6a281f1a')
      grad.addColorStop(1, '#210c2a99')
      c.fillStyle = grad
      c.fillRect(0, 0, W, W)
    },
    768,
  )
  shape(g, new T.PlaneGeometry(6.01, 6.01), new T.MeshLambertMaterial({ map }), 0, 0, 0).rotation.x =
    -pi / 2
}
const wood = 0x93442c,
  trim = 0x613037,
  cream = 0xffe3ae,
  teal = 0x159688,
  red = 0xef4f32,
  blue = 0x256080,
  gold = 0xffb622,
  black = 0x282139
export function world(scene) {
  let blocks = [],
    fans = [],
    nectar = [],
    webs = [],
    drops = [],
    clouds = [],
    groups = [],
    lights = [],
    curtains = [],
    props = []
  let sky = new T.Mesh(
    new T.SphereGeometry(65, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { day: { value: 0 } },
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 dir; uniform float day;void main(){vec3 d=normalize(dir);float f=smoothstep(-0.06,.55,d.y);vec3 night=mix(vec3(.39,.22,.44),vec3(.046,.046,.215),f);vec3 morn=mix(vec3(1.,.69,.31),vec3(.26,.66,.89),f);gl_FragColor=vec4(mix(night,morn,day),1.);}',
    }),
  )
  scene.add(sky)
  let back = group(scene)
  for (let j = 0; j < 52; j++) {
    let a = (j * pi) / 26,
      x = 12 + 27 * Math.sin(a),
      z = -3 + 18 * Math.cos(a),
      h = 2 + rand(j) * 5
    box(back, x, h / 2 - 2, z, 3, h, 2, 0x383359)
    for (let k = 0; k < 3; k++)
      box(
        back,
        x - 0.7 + 0.54 * k,
        h - 2.65,
        z + Math.sign(-3 - z) * 1.01,
        0.29,
        0.42,
        0.03,
        rand(j + k) > 0.4 ? 0xffb73c : 0x2c2448,
      )
  }
  batch(back)
  let stars = []
  for (let i = 0; i < 800; i++)
    stars.push(
      ...V(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(56)
        .toArray(),
    )
  let night = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(stars, 3)),
    new T.PointsMaterial({ color: 0xfff4d6, size: 0.095 }),
  )
  scene.add(night)
  orb(scene, 22, 10, -30, 1.2, 1.2, 1.2, glow(0xffefb2))
  let floorpad = box(scene, 0, -0.08, 4.45, 6, 0.14, 3, 0x69677e)
  let ext = group(scene)
  for (let j = 0; j < 10; j++) box(ext, -2.75 + j * 0.61, 0.43, 5.8, 0.07, 0.86, 0.07, blue)
  box(ext, 0, 0.88, 5.8, 6, 0.09, 0.1, blue)
  // The sill doubles as the first obstacle and frames the tutorial.
  box(ext, 0, 3.52, 3.166, 6.18, 0.193, 0.562, trim)
  box(ext, 0, 3.43, 3.22, 6.12, 0.044, 0.55, gold)
  for (let i = -5; i <= 5; i++) {
    let x = 0.469 * i,
      y = 3.08 + 0.009 * i * i
    if (i < 5) rod(ext, [x, y, 3.241], [x + 0.469, 3.08 + 0.009 * (i + 1) * (i + 1), 3.241], 0.01, black)
    cyl(ext, x, y - 0.037, 3.24, 0.029, 0.089, trim)
    orb(
      ext,
      x,
      y - 0.102,
      3.24,
      0.039,
      0.069,
      0.039,
      glow([0xffeb84, 0xff9457, 0xffebe0][Math.abs(i) % 3]),
      true,
    )
  }
  for (let s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      let x = s * (1.61 + rand(j + 1) * 1.1),
        y = 0.34 + rand(j + 11) * 2.96
      box(ext, x, y, 3.011, 0.241 + rand(j) * 0.17, 0.137, 0.01, j % 2 ? 0xe58a4a : 0xf89a51)
    }
    let pot = group(ext, s * 1.86, 0, 3.51)
    shape(pot, new T.CylinderGeometry(0.339, 0.231, 0.581, 12), 0xc94828, 0, 0.34, 0)
    cyl(pot, 0, 0.626, 0, 0.378, 0.102, 0xf36931)
    cyl(pot, 0, 0.564, 0, 0.353, 0.041, cream)
    for (let j = 0; j < 15; j++) {
      let a = 2.4 * j,
        h = 0.9 + 0.871 * rand(j + 1)
      let x = 0.37 * Math.sin(a),
        z = 0.27 * Math.cos(a)
      rod(pot, [0, 0.62, 0], [x, h, z], 0.017, 0x387e4c)
      orb(pot, x, h, z, 0.138, 0.314, 0.089, [0x26916a, 0x599330, 0xa4cc39][j % 3], true).rotation.set(
        Math.cos(a) * 0.94,
        0,
        -Math.sin(a) * 0.84,
      )
      if (j % 4 === 0) {
        for (let k = 0; k < 5; k++)
          orb(
            pot,
            x + 0.091 * Math.sin(k * 1.26),
            h + 0.1 + 0.091 * Math.cos(k * 1.26),
            z + 0.09,
            0.071,
            0.077,
            0.073,
            j % 3 ? red : gold,
            true,
          )
        orb(pot, x, h + 0.1, z + 0.16, 0.064, 0.064, 0.044, cream, true)
      }
    }
    for (let j = 0; j < 6; j++) {
      let x = s * (2.51 + 0.066 * Math.sin(j)),
        y = 3.414 - j * 0.247
      rod(ext, [s * 2.51, y, 3.17], [x, y - 0.25, 3.18], 0.02, 0x35875b)
      orb(
        ext,
        x + 0.084 * (j % 2 ? 1 : -1),
        y - 0.19,
        3.196,
        0.144,
        0.2,
        0.089,
        j % 2 ? 0x319452 : 0x71b531,
        true,
      ).rotation.z = j % 2 ? 0.71 : -0.71
    }
  }
  for (let j = -2; j <= 2; j++) box(ext, 0, 0.53 + j * 0.144, 3.023, 2.31, 0.036, 0.035, 0xd1784b)
  batch(ext)
  function obstacle(x, y, z, w, h, d) {
    blocks.push(new T.Box3(V(x - w / 2, y - h / 2, z - d / 2), V(x + w / 2, y + h / 2, z + d / 2)))
  }
  for (let i = 0; i < 10; i++) {
    const g = group(scene, ...center(i).toArray()),
      o = g.position
    groups.push(g)
    floor(g, i)
    const solid = (x, y, z, w, h, d, c, r = false) => {
      obstacle(o.x + x, y, o.z + z, w, h, d)
      return box(g, x, y, z, w, h, d, c, r)
    }
    const wallColor = [
        0xffbc67, 0xffd591, 0x62b9b4, 0x8796af, 0xa7b671, 0xa0e2ec, 0xe9ab74, 0x7cb8c9, 0xd6a491,
        0x9084ab,
      ][i],
      outside = [4, 8, 9].includes(i)
    function wall(axis, s, kind, other) {
      let side = axis === 'x',
        z = s * 2.95,
        yaw = side ? (-s * pi) / 2 : s > 0 ? pi : 0
      function part(a, y, w, h, c, depth = 0.11, offset = 0, has = true) {
        let k = z - s * offset,
          args = side ? [k, y, a, depth, h, w, c] : [a, y, k, w, h, depth, c]
        if (has) solid(...args)
        else box(g, ...args)
      }
      if (kind === 'rail') {
        part(0, 0.42, 6, 0.84, wallColor)
        part(0, 0.88, 6, 0.09, cream, 0.24)
        return
      }
      let gap = kind === 'wall' ? 0 : 1.28,
        bottom = kind === 'window' ? 1 : 0,
        top = 2.67
      for (let sign of [-1, 1]) {
        let t = ((3 + gap) / 2) * sign,
          w = 3 - gap
        part(t, 1.8, w, 3.6, wallColor)
        part(t, 0.1, w, 0.2, trim, 0.09, 0.065, false)
        part(t, 1.05, w, 0.045, cream, 0.09, 0.067, false)
        part(t, 0.56, w, 0.85, i === 5 ? teal : wallColor, 0.02, 0.058, false)
        if (gap) part(sign * 1.29, top / 2, 0.125, top, trim, 0.21, 0.04, false)
      }
      if (gap) {
        part(0, 3.135, 2.56, 0.945, wallColor)
        part(0, 2.68, 2.8, 0.13, trim, 0.2, 0.035, false)
        if (bottom) {
          part(0, 0.5, 2.56, 1, wallColor)
          part(0, 0.998, 2.82, 0.085, wood, 0.36, 0, false)
        } else label(g, side ? s * 2.858 : 0, 3.04, side ? 0 : s * 2.858, 1.42, 0.355, rooms[other], yaw)
      }
      part(0, 3.51, 6, 0.14, cream, 0.2, 0.05, false)
    }
    for (let s of [-1, 1]) {
      if (s < 0 ? i % 5 > 0 : i % 5 < 4)
        wall('x', s, outside && [4, 8, 9].includes(i + s) ? 'rail' : 'door', i + s)
      else wall('x', s, outside ? 'rail' : 'wall')
    }
    wall('z', i < 5 ? -1 : 1, i % 5 === 4 ? 'rail' : 'door', i < 5 ? i + 5 : i - 5)
    wall('z', i < 5 ? 1 : -1, outside ? 'rail' : i === 0 ? 'window' : 'wall')
    if (!outside) {
      box(g, 0, 3.63, 0, 6, 0.06, 6, 0xffe0be)
      box(g, 0, 3.44, 2.15, 1.35, 0.08, 0.23, trim)
      box(g, 0, 3.39, 2.15, 1.29, 0.068, 0.18, glow(0xffefac))
    }
    function plant(x, z, s = 1) {
      cyl(g, x, 0.205 * s, z, 0.205 * s, 0.41 * s, red)
      cyl(g, x, 0.393 * s, z, 0.233 * s, 0.08 * s, cream)
      for (let j = 0; j < 8; j++) {
        let a = j * 0.79
        orb(
          g,
          x + 0.18 * s * Math.cos(a),
          (0.62 + 0.13 * rand(j)) * s,
          z + 0.16 * s * Math.sin(a),
          0.104 * s,
          0.32 * s,
          0.104 * s,
          j % 2 ? 0x218763 : 0x68b14d,
          true,
        ).rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.78)
      }
      patch(g, x, 0.009, z, 0.96 * s, 0.77 * s)
    }
    function desk(x, z, w, d, h, col = wood) {
      solid(x, h - 0.055, z, w, 0.11, d, col, true)
      patch(g, x, 0.013, z, w * 1.46, d * 1.68)
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          solid(x + a * (w / 2 - 0.097), h / 2, z + b * (d / 2 - 0.09), 0.108, h, 0.108, trim)
    }
    function cup(x, y, z, c = cream) {
      cyl(g, x, y + 0.105, z, 0.094, 0.21, c)
      cyl(g, x, y + 0.214, z, 0.078, 0.006, trim)
      shape(g, new T.TorusGeometry(0.067, 0.019, 5, 12), c, x + 0.091, y + 0.111, z)
    }
    function art(x, z, y, side = false) {
      let frame = group(g, x, y, z)
      frame.rotation.y = side ? pi / 2 : z > 0 ? pi : 0
      box(frame, 0, 0, 0, 1.46, 0.975, 0.079, trim)
      box(frame, 0, 0, 0.045, 1.34, 0.86, 0.025, cream)
      box(frame, 0, 0, 0.066, 1.22, 0.755, 0.02, 0xf87557)
      orb(frame, 0.28, 0.133, 0.076, 0.145, 0.145, 0.02, gold)
      for (let j = 0; j < 3; j++)
        orb(
          frame,
          0.29 * (j - 1),
          -0.28,
          0.087 + 0.01 * j,
          0.32,
          0.205 + 0.075 * Math.cos(j * 3),
          0.02,
          [0x764779, 0x397c99, 0x234964][j],
          true,
        )
    }
    function books(x, y, z, n) {
      for (let j = 0; j < n; j++)
        box(
          g,
          x + 0.115 * j,
          y + 0.18,
          z,
          0.098,
          0.3 + 0.11 * rand(j),
          0.226,
          [red, gold, teal, blue, cream][j % 5],
          true,
        )
    }
    function lamp(x, y, z) {
      cyl(g, x, y + 0.25, z, 0.035, 0.5, trim)
      cyl(g, x, y + 0.033, z, 0.176, 0.061, gold)
      shape(g, new T.CylinderGeometry(0.147, 0.23, 0.34, 12), glow(0xffb632), x, y + 0.51, z)
      let l = add(scene, new T.PointLight(0xff8532, 2, 3.5), x + o.x, y + 0.4, z + o.z)
      lights.push(l)
    }
    function rug(x, z, col) {
      box(g, x, 0.007, z, 3.4, 0.012, 2.63, col, true)
      box(g, x, 0.016, z, 3.28, 0.01, 2.5, cream, true)
      box(g, x, 0.024, z, 3.17, 0.009, 2.39, col, true)
      for (let j = -2; j <= 2; j++)
        box(g, x + j * 0.57, 0.031, z, 0.29, 0.006, 0.29, gold).rotation.y = 0.785
    }
    function fan(x, z) {
      let a = group(scene, o.x + x, 2.986, o.z + z)
      cyl(g, x, 3.3, z, 0.042, 0.59, trim)
      cyl(a, 0, 0, 0, 0.263, 0.2, trim)
      cyl(a, 0, -0.077, 0, 0.26, 0.062, gold)
      orb(a, 0, -0.12, 0, 0.168, 0.083, 0.168, cream)
      for (let j = 0; j < 3; j++) {
        let m = group(a)
        m.rotation.y = (j * 2 * pi) / 3
        box(m, 0.75, 0, 0, 1.24, 0.056, 0.254, wood, true)
        box(m, 1.268, 0.002, 0, 0.041, 0.061, 0.252, cream)
      }
      batch(a)
      fans.push(a)
    }
    function screen(x, y, z, w, yaw) {
      let a = group(g, x, y, z)
      a.rotation.y = yaw
      box(a, 0, 0, 0, w, w * 0.58, 0.104, black, true)
      let t = surface(
        'match' + i,
        (c, W, H) => {
          c.fillStyle = i === 2 ? '#2c8e5b' : '#1c2e55'
          c.fillRect(0, 0, W, H)
          c.fillStyle = '#ffc441'
          c.fillRect(0, 0, W, 45)
          c.fillStyle = '#26182f'
          c.font = '34px Bang'
          c.fillText(
            i === 2 ? 'LIVE    IND   184 / 4     19.2 OV' : 'ONLINE CLASS    |    CS 101',
            14,
            36,
          )
          c.fillStyle = '#ffeeb5'
          c.font = '76px Bang'
          c.fillText(i === 2 ? 'SIX!' : 'HELLO, WORLD', 45, 170)
          c.fillRect(45, 211, W - 90, 6)
        },
        512,
        276,
      )
      shape(a, new T.PlaneGeometry(w * 0.935, w * 0.5), new T.MeshBasicMaterial({ map: t }), 0, 0, 0.056)
    }
    if ([2, 1, 7, 0, 6].includes(i)) fan(0, 0)
    if (i === 0) {
      solid(-2.47, 0.48, -0.15, 0.84, 0.96, 5.23, teal)
      solid(-2.46, 1, -0.15, 0.93, 0.1, 5.32, cream, true)
      for (let j = -2; j <= 2; j++) {
        box(g, -2.038, 0.53, j, 0.035, 0.756, 0.894, 0x43b4a4, true)
        box(g, -1.996, 0.78, j, 0.054, 0.061, 0.35, trim)
        box(g, -2.836, 1.495, j, 0.038, 0.888, 0.996, 0xf5cd90)
        for (let k = -1; k <= 1; k++)
          box(g, -2.811, 1.62, j + 0.31 * k, 0.023, 0.168, 0.168, k ? 0x1c8b8b : 0xe25a2e).rotation.x =
            0.786
        box(g, -2.267, 1.177, j, 0.043, 0.101, 0.176, cream, true)
        patch(g, -2.401, 1.061, j, 0.5, 0.52, 0.38)
        solid(-2.635, 2.435, j, 0.49, 0.955, 0.964, wood, true)
        box(g, -2.375, 2.42, j, 0.03, 0.825, 0.826, 0xf1923c, true)
        box(g, -2.35, 2.13, j, 0.066, 0.061, 0.322, cream)
        cyl(g, -2.43, 1.208, j, 0.139, 0.321, [red, cream, gold, blue, teal][j + 2])
        cyl(g, -2.43, 1.377, j, 0.156, 0.043, trim)
      }
      solid(2.145, 1.095, -2.141, 1.2, 2.19, 1.127, 0x409693, true)
      for (let j of [0, 1])
        box(g, 2.15, 0.718 + j * 1.093, -1.54, 1.169, j ? 0.723 : 1.396, 0.154, 0x87e2cf, true)
      box(g, 1.751, 1.17, -1.433, 0.062, 0.431, 0.083, cream, true)
      box(g, 2.32, 1.795, -1.434, 0.322, 0.307, 0.013, gold).rotation.z = 0.15
      desk(2.14, 2.13, 1.18, 1.23, 0.96)
      cup(2.11, 0.96, 1.89)
      plant(1.8, 2.42, 0.72)
      for (let s of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          let d = cyl(
            scene,
            s * (1.34 + j * 0.101),
            1.841,
            2.716,
            0.078,
            1.92,
            j % 2 ? 0xc83c30 : 0xec5535,
          )
          curtains.push(d)
        }
      }
    } else if (i === 1) {
      rug(0, 1.12, 0xb9363a)
      desk(0, 1.51, 2.55, 1.22, 0.82)
      for (let s of [-1, 1]) {
        desk(s * 1.6, 1.65, 0.57, 0.57, 0.49)
        solid(s * 1.84, 0.77, 1.65, 0.12, 0.67, 0.59, trim, true)
        cyl(g, s * 0.72, 0.84, 1.38, 0.264, 0.036, cream)
        cup(s * 0.83, 0.83, 1.89, teal)
      }
      cyl(g, 0, 0.92, 1.48, 0.266, 0.17, blue)
      for (let j = 0; j < 6; j++)
        orb(
          g,
          0.182 * Math.sin(j),
          1.023 + 0.082 * rand(j),
          1.5 + 0.14 * Math.cos(j),
          0.107,
          0.095,
          0.1,
          j % 2 ? red : gold,
          true,
        )
      art(0, 2.854, 2.143)
      plant(-2.33, -2.25, 1.43)
    } else if (i === 2) {
      rug(0, 0, 0x25708a)
      solid(0, 0.365, -1.955, 2.989, 0.54, 1.052, 0xb43037, true)
      solid(0, 0.811, -2.386, 2.97, 0.862, 0.361, 0xeb5337, true)
      for (let j = -1; j <= 1; j++) box(g, j * 0.956, 0.627, -1.816, 0.944, 0.218, 0.793, 0xfa7750, true)
      for (let s of [-1, 1]) {
        solid(s * 1.479, 0.53, -1.91, 0.319, 0.817, 1.158, 0xe74833, true)
        box(g, s * 0.92, 0.92, -2.064, 0.551, 0.58, 0.241, gold, true).rotation.z = s * 0.19
      }
      desk(0, 2.399, 3.51, 0.792, 0.587, wood)
      screen(0, 1.613, 2.757, 2.83, pi)
      desk(-2.21, -2.07, 0.65, 0.65, 0.653)
      lamp(-2.21, 0.653, -2.07)
      plant(2.21, 2.02, 1.29)
      desk(0, 0.83, 1.57, 0.741, 0.457)
      cup(0.28, 0.457, 0.77, 0xec4433)
    } else if (i === 3) {
      solid(0.3, 0.486, 1.6, 3.679, 0.782, 1.393, blue, true)
      solid(0.56, 1, 1.6, 1.971, 0.573, 1.196, 0x222f4a, true)
      box(g, 0.565, 1.314, 1.6, 1.832, 0.101, 1.144, blue, true)
      for (let a of [-1, 1])
        for (let b of [-1, 1]) {
          cyl(g, 0.26 + a * 1.227, 0.355, 1.6 + b * 0.684, 0.342, 0.143, black).rotation.x = pi / 2
          cyl(g, 0.26 + a * 1.227, 0.355, 1.6 + b * 0.763, 0.183, 0.029, cream).rotation.x = pi / 2
          box(g, 0.3 + a * 1.864, 0.613, 1.6 + b * 0.461, 0.041, 0.133, 0.261, gold, true)
        }
      for (let j = 0; j < 3; j++) solid(-2.18, 0.333 + j * 0.67, -2.18, 0.944, 0.644, 0.951, wood)
    } else if (i === 5) {
      solid(2.024, 0.361, -0.5, 1.329, 0.722, 3.258, 0xebfffc, true)
      box(g, 2.024, 0.729, -0.5, 1.019, 0.052, 2.951, 0x259cba, true)
      rod(g, [2.184, 1, -2.812], [2.184, 2.676, -2.812], 0.04, blue)
      rod(g, [2.184, 2.676, -2.812], [2.184, 2.676, -1.5], 0.04, blue)
      cyl(g, 2.184, 2.643, -1.5, 0.235, 0.08, blue)
      solid(-2.353, 0.51, 0, 0.994, 1, 1.56, cream, true)
      box(g, -2.796, 1.92, 0, 0.079, 1.341, 1.48, 0x71ccd5, true)
      plant(-2.165, -2.16)
    } else if (i === 6) {
      desk(0.24, -2.18, 2.946, 1.096, 0.782)
      screen(0, 1.33, -2.23, 1.34, 0)
      lamp(1.28, 0.782, -2.1)
      box(g, 0, 0.805, -1.893, 1.17, 0.044, 0.424, black)
      solid(-2.032, 1.36, -2.326, 1.293, 2.725, 0.663, trim)
      for (let j = 0; j < 5; j++) {
        box(g, -2.031, 0.3 + j * 0.497, -1.976, 1.3, 0.051, 0.313, wood)
        books(-2.577, 0.332 + j * 0.497, -1.886, 10)
      }
      art(1.78, -2.862, 2.253)
      plant(-2.13, 2.078, 1.4)
    } else if (i === 7) {
      rug(0, -0.421, 0xa73540)
      solid(0, 0.325, -1.32, 2.82, 0.544, 2.807, wood, true)
      solid(0, 0.675, -1.35, 2.88, 0.351, 2.88, cream, true)
      box(g, 0, 1.037, -2.72, 2.992, 1.526, 0.191, trim, true)
      for (let s of [-1, 1]) {
        box(g, s * 0.67, 0.96, -2.19, 1.19, 0.26, 0.62, 0xffebb8, true)
        desk(2.031 * s, -2.27, 0.725, 0.75, 0.737)
        lamp(s * 2.033, 0.737, -2.273)
      }
      box(g, 0, 0.853, -0.756, 2.916, 0.236, 1.883, 0x138899, true)
      for (let j = -3; j <= 3; j++) box(g, 0.368 * j, 0.976, -0.75, 0.071, 0.01, 1.629, 0x4bbfb9)
      art(0, -2.853, 2.452)
      plant(2.193, 2.259, 1.45)
    } else {
      for (let j = 0; j < 5; j++) plant(-2.25 + j * 1.102, i === 4 ? 2.39 : -2.32, 1 + rand(j) * 0.7)
      if (i === 8) {
        desk(1.992, 0.548, 1.27, 1.174, 0.806)
        cup(1.923, 0.81, 0.446, red)
      }
      if (i === 9) {
        solid(1.92, 0.746, 0.621, 1.61, 1.497, 1.81, 0x355584, true)
        for (let j = 0; j < 4; j++) cyl(g, 1.92, 0.292 + j * 0.34, 0.621, 0.914, 0.05, 0x94b5be)
      }
      if (i === 4)
        for (let s of [-1, 1]) {
          cyl(g, s * 2.11, 1.342, -1.959, 0.226, 2.67, wood)
          for (let j = 0; j < 5; j++)
            orb(
              g,
              s * 2.11 + Math.cos(j) * 0.514,
              2.8 + rand(j) * 0.5,
              -1.959 + Math.sin(j) * 0.467,
              0.84,
              0.795,
              0.78,
              j % 2 ? 0x359261 : 0x618a3b,
              true,
            )
        }
    }
    if ([0, 1, 2, 5, 6, 7].includes(i)) {
      let c = group(g, 2.083, 2.285, i < 5 ? 2.82 : -2.82)
      if (i < 5) c.rotation.y = pi
      cyl(c, 0, 0, 0, 0.314, 0.075, trim).rotation.x = pi / 2
      cyl(c, 0, 0, 0.046, 0.279, 0.034, cream).rotation.x = pi / 2
      for (let j = 0; j < 12; j++)
        box(
          c,
          0.23 * Math.sin((j * pi) / 6),
          0.23 * Math.cos((j * pi) / 6),
          0.069,
          0.018,
          0.043,
          0.009,
          black,
        ).rotation.z = (-j * pi) / 6
      let h = group(scene, 2.083 + o.x, 2.285, o.z + (i < 5 ? 2.741 : -2.741))
      let h1 = box(h, 0, 0.071, 0, 0.03, 0.187, 0.015, black),
        h2 = box(h, 0, 0.09, 0, 0.02, 0.231, 0.018, red)
      props.push([h1, h2, i])
    }
    if (i === 7) {
      // Gossamer canopy with an open edge along the foot of the bed.
      let net = new T.MeshBasicMaterial({
        color: 0xb5faf8,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: T.DoubleSide,
      })
      for (let s of [-1, 1]) {
        cyl(g, s * 1.426, 1.77, -0.09, 0.023, 2.1, wood)
        box(g, s * 1.42, 1.789, -1.35, 0.017, 1.939, 2.6, net)
      }
      box(g, 0, 2.75, -1.35, 2.87, 0.024, 2.64, net)
      box(g, 0, 2.78, -0.087, 2.886, 0.044, 0.044, cream)
    }
    if (i === 5) {
      for (let j = 0; j < 14; j++) {
        let a = orb(
          scene,
          o.x + 2.184 + rand(j) * 0.35 - 0.19,
          1.22 + rand(j) * 1.28,
          o.z - 1.47 + rand(j + 12) * 0.23,
          0.034,
          0.077,
          0.034,
          0x87e8ff,
          true,
        )
        drops.push(a)
      }
    }
    if ([8, 3, 5].includes(i)) {
      let w = group(scene, o.x - 1.77, 1.85, o.z + (i === 5 ? -1.44 : 1.86))
      for (let j = 0; j < 9; j++) {
        let pt = (n, r) => [r * Math.sin((n * 2 * pi) / 9), r * Math.cos((n * 2 * pi) / 9), 0]
        rod(w, [0, 0, 0], pt(j, 1.02), 0.014, 0xdfecff)
        for (let k = 1; k < 5; k++) rod(w, pt(j, k * 0.19), pt(j + 1, k * 0.19), 0.009, 0xddeeff)
      }
      batch(w)
      webs.push(w)
    }
    let n = group(scene, o.x + 1.57, 1.43, o.z + 0.426)
    orb(n, 0, 0, 0, 0.112, 0.124, 0.113, glow(0xffcf14))
    cyl(n, 0, 0.146, 0, 0.088, 0.188, glow(0xfff284), true)
    for (let j = 0; j < 4; j++)
      orb(
        n,
        0.078 * Math.cos(j * 1.57),
        -0.084,
        0.079 * Math.sin(j * 1.57),
        0.081,
        0.049,
        0.082,
        0xff8d23,
        true,
      )
    batch(n)
    nectar.push(n)
    batch(g, true)
  }
  return { blocks, groups, fans, nectar, webs, sky, night, lights, clocks: props, curtains, drops }
}
