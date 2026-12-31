import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { skins } from './content'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  pi = Math.PI,
  clamp = (a, b, c) => Math.max(b, Math.min(c, a))
const cube = new T.BoxGeometry(),
  rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.13),
  ball = new T.SphereGeometry(1, 14, 10),
  pipe = new T.CylinderGeometry(1, 1, 1, 12),
  point = new T.CylinderGeometry(0.015, 1, 1, 12),
  low = new T.SphereGeometry(1, 8, 6),
  up = V(0, 1, 0),
  mats = new Map()
export function mat(c) {
  if (c?.isMaterial) return c
  if (!mats.has(c)) mats.set(c, new T.MeshLambertMaterial({ color: c }))
  return mats.get(c)
}
export function add(p, m, x = 0, y = 0, z = 0) {
  m.position.set(x, y, z)
  p.add(m)
  return m
}
export const group = (p, ...a) => add(p, new T.Group(), ...a)
export function shape(p, g, c, x, y, z, w = 1, h = 1, d = 1) {
  let o = add(p, new T.Mesh(g, mat(c)), x, y, z)
  o.scale.set(w, h, d)
  return o
}
export const box = (p, x, y, z, w, h, d, c, r = false) =>
  shape(p, r ? rounded : cube, c, x, y, z, w, h, d)
export const orb = (p, x, y, z, w, h, d, c, l = false) => shape(p, l ? low : ball, c, x, y, z, w, h, d)
export const cyl = (p, x, y, z, w, h, c, cone = false) =>
  shape(p, cone ? point : pipe, c, x, y, z, w, h, w)
export function rod(p, a, b, w, c, taper = false) {
  let u = V(...b).sub(V(...a)),
    o = cyl(
      p,
      ...V(...a)
        .addScaledVector(u, 0.5)
        .toArray(),
      w,
      u.length(),
      c,
      taper,
    )
  o.quaternion.setFromUnitVectors(up, u.normalize())
  return o
}
export const glow = (c) => {
  let key = 'glow' + c
  if (!mats.has(key)) mats.set(key, new T.MeshBasicMaterial({ color: c }))
  return mats.get(key)
}
const shared = new T.MeshLambertMaterial({ vertexColors: true })
// Flatten static parts into a single vertex-coloured draw call. Tint room edges for soft contact lighting.
export function batch(g, shade = false) {
  let items = [],
    remove = []
  g.updateWorldMatrix(true, true)
  let inv = g.matrixWorld.clone().invert()
  g.traverse((m) => {
    if (
      !m.isMesh ||
      m.material.transparent ||
      m.material.map ||
      m.material.vertexColors ||
      m.material.isMeshBasicMaterial
    )
      return
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    let v = geo.attributes.position,
      arr = new Float32Array(v.count * 3),
      c = m.material.color
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i),
        s = shade
          ? 0.68 + 0.27 * Math.min(1, Math.abs(y) * 2) + 0.12 * Math.cos(x * 1.1) * Math.cos(z * 1.1)
          : 1
      arr[i * 3] = c.r * s
      arr[i * 3 + 1] = c.g * s
      arr[i * 3 + 2] = c.b * s
    }
    geo.setAttribute('color', new T.BufferAttribute(arr, 3))
    items.push(geo)
    remove.push(m)
  })
  if (!items.length) return
  remove.forEach((m) => m.removeFromParent())
  let mesh = new T.Mesh(mergeGeometries(items), shared)
  mesh.userData.batched = true
  g.add(mesh)
  return mesh
}
export function clear(g) {
  g.traverse((m) => {
    if (m.userData.batched) m.geometry.dispose()
  })
  g.removeFromParent()
}
const glass = new T.MeshPhongMaterial({
  color: 0xb8fbff,
  transparent: true,
  opacity: 0.6,
  shininess: 100,
  depthWrite: false,
  side: T.DoubleSide,
})
const ink = 0x221926
export function mosquito(p, index = 0) {
  const g = group(p),
    body = group(g),
    belly = group(g, 0, -0.03, 0.11),
    [, , black, red, wing] = skins[index],
    wings = [],
    legs = []
  orb(body, 0, 0, 0, 0.17, 0.16, 0.18, black)
  orb(body, 0, 0.06, -0.19, 0.207, 0.19, 0.18, black)
  orb(belly, 0, -0.025, 0.2, 0.15, 0.142, 0.283, black)
  for (let j = 0; j < 3; j++) {
    let t = j * 0.12 - 0.11,
      r = 0.156 * Math.sqrt(1 - (t * t) / 0.09)
    cyl(
      belly,
      0,
      -0.025,
      0.2 + t,
      r,
      0.071,
      index === 6 ? ['#f72b4c', '#ffda37', '#12ddd9'][j] : red,
    ).rotation.x = pi / 2
  }
  rod(body, [0, 0, -0.29], [0, -0.12, -0.71], 0.027, ink, true)
  for (let s of [-1, 1]) {
    orb(body, s * 0.137, 0.082, -0.247, 0.118, 0.14, 0.127, red)
    orb(body, s * 0.187, 0.133, -0.306, 0.038, 0.043, 0.039, 0xfffce5)
    orb(body, s * 0.198, 0.095, -0.319, 0.024, 0.048, 0.055, ink)
    rod(body, [s * 0.077, 0.174, -0.35], [s * 0.22, 0.242, -0.28], 0.026, ink)
    rod(body, [s * 0.07, 0.2, -0.16], [s * 0.17, 0.42, -0.3], 0.011, black)
    rod(body, [s * 0.17, 0.42, -0.3], [s * 0.22, 0.37, -0.35], 0.012, black, true)
    let a = group(g, s * 0.055, 0.087, 0.011)
    wings.push(a)
    let w = orb(a, s * 0.337, 0, 0, 0.36, 0.017, 0.136, glass)
    w.rotation.x = 0.47
    for (let i of [-1, 1]) rod(a, [0, 0, 0], [s * 0.6, 0.042 * i, -0.075 * i], 0.009, glow(wing), true)
    rod(a, [0, 0, 0], [s * 0.691, 0, 0], 0.009, wing)
    for (let j = 0; j < 3; j++) {
      let leg = group(g, s * 0.08, 0, (j - 1) * 0.085),
        x = s * (0.32 + (j === 1 ? 0.1 : 0)),
        z = (j - 1) * 0.25
      rod(leg, [0, 0, 0], [x, -0.032, z], 0.018, black)
      rod(leg, [x, -0.032, z], [x * 1.2, -0.292, z * 1.45], 0.014, black)
      rod(leg, [x * 1.2, -0.292, z * 1.45], [x * 1.38, -0.32, z * 1.64], 0.019, black, true)
      batch(leg)
      legs.push(leg)
    }
  }
  if (index === 11 || index === 9) {
    cyl(body, 0, 0.257, -0.19, 0.142, 0.06, 0xffb72c)
    for (let i = 0; i < 6; i++)
      cyl(
        body,
        0.12 * Math.sin(i * 1.047),
        0.32,
        -0.19 + 0.12 * Math.cos(i * 1.047),
        0.047,
        0.122,
        0xffd035,
        true,
      )
  }
  batch(body)
  batch(belly)
  g.userData.animate = (t, rest, full) => {
    wings.forEach((a, i) => {
      a.rotation.z = (i ? 1 : -1) * (rest ? 0.08 : 0.44 + Math.sin(t * 48) * 0.5)
      a.rotation.y = (i ? -1 : 1) * (rest ? 1.23 : 0.48)
    })
    legs.forEach((a, i) => {
      a.rotation.x = rest ? 0 : -0.45 + 0.23 * Math.sin(t * 4 + i)
      a.rotation.z = rest ? 0 : (i < 3 ? -1 : 1) * 0.15
    })
    belly.rotation.x = 0.21 + 0.12 * Math.sin(t * 4)
    belly.scale.set(1 + full * 0.32, 1 + full * 0.32, 1)
  }
  return g
}
const brown = 0x39202a,
  white = 0xfff5d5
export function bat(p) {
  let g = group(p)
  cyl(g, 0, 0.12, 0, 0.035, 0.33, 0xff5c18)
  orb(g, 0, 0.25, 0, 0.06, 0.07, 0.036, 0xffbb27)
  for (let a = 0; a < 20; a++) {
    let pt = (n) => [0.19 * Math.sin((n * pi) / 10), 0.49 - 0.238 * Math.cos((n * pi) / 10), 0]
    rod(g, pt(a), pt(a + 1), 0.021, a % 5 === 0 ? 0xffc51a : 0xff6114)
  }
  for (let i = -4; i <= 4; i++) {
    let k = Math.sqrt(1 - (i * i) / 25)
    rod(g, [i * 0.038, 0.49 - 0.23 * k, 0], [i * 0.038, 0.49 + 0.23 * k, 0], 0.004, 0x58ffff)
    rod(g, [-0.185 * k, 0.49 + 0.047 * i, 0], [0.185 * k, 0.49 + 0.047 * i, 0], 0.004, 0x58ffff)
  }
  batch(g)
  return g
}
export function person(p, i) {
  let weapons = []
  let root = group(p),
    torso = group(root),
    head = group(root, 0, 1.65, 0),
    face = group(head),
    arms = [],
    feet = [],
    brows = [],
    eyes = []
  let skin = [0xb95f3a, 0xbb693d, 0xbc744a, 0x9d4f31, 0xce7542, 0xa85a36, 0xb76136][i],
    shirt = [0xfa4970, 0xffbc25, 0xffebca, 0x6856c7, 0x1ebea7, 0xa75cb5, white][i],
    hair = [2, 5].includes(i) ? 0xd6d5c8 : 0x271d28,
    female = [0, 4, 5].includes(i),
    fat = i === 6 || i === 1
  let waist = fat ? 0.322 : 0.239
  orb(torso, 0, 1.055, 0, waist, 0.396, 0.19 + (fat ? 0.09 : 0), shirt)
  cyl(torso, 0, 1.36, 0, 0.097, 0.18, skin)
  orb(torso, 0, 1.276, 0.003, 0.247, 0.14, 0.18, shirt)
  let pants = female ? (i === 4 ? 0x316277 : 0xb3325c) : i === 6 ? 0x168485 : 0x263657
  if (female || i === 6) {
    shape(torso, new T.CylinderGeometry(0.205, 0.295, 0.68, 16), pants, 0, 0.53, 0)
    cyl(torso, 0, 0.245, 0, 0.291, 0.045, 0xffb832)
    if (female)
      box(torso, 0, 1.1, 0.19, 0.14, 0.635, 0.053, i === 5 ? 0xffbf32 : 0xffb245, true).rotation.z = -0.6
    if (i === 6)
      for (let j = 0; j < 4; j++) cyl(torso, 0, 0.32 + 0.12 * j, 0, 0.282 - j * 0.015, 0.016, 0x95e4db)
  }
  orb(face, 0, 0, 0, 0.256, 0.272, 0.239, skin)
  orb(face, 0, -0.08, 0.045, 0.235, 0.177, 0.209, skin)
  orb(face, 0, 0.04, 0.228, 0.045, 0.054, 0.065, skin)
  if (female) orb(face, 0, 0.108, 0.226, 0.017, 0.017, 0.016, 0xcb1423)
  orb(face, 0, 0.119, -0.039, 0.277, 0.211, 0.234, hair)
  if (i !== 2) {
    for (let j = -2; j <= 2; j++)
      orb(face, 0.091 * j, 0.217 + 0.029 * Math.sin(j + 1), 0.081, 0.113, 0.105, 0.132, hair)
    if (female) orb(face, 0, 0.153, -0.242, 0.184, 0.181, 0.168, hair)
  }
  if (i === 3) {
    box(face, 0, 0.236, 0.135, 0.498, 0.058, 0.394, 0x9c75fd, true)
    orb(face, 0, 0.209, -0.023, 0.294, 0.164, 0.264, 0x7e52ea)
  }
  for (let s of [-1, 1]) {
    orb(face, s * 0.247, -0.01, 0, 0.06, 0.072, 0.04, skin)
    if (female) orb(face, s * 0.256, -0.075, 0.014, 0.022, 0.032, 0.021, 0xffdb2f)
    let eye = group(head, s * 0.095, 0.031, 0.201)
    eyes.push(eye)
    orb(eye, 0, 0, 0, 0.07, 0.079, 0.052, white)
    orb(eye, -s * 0.01, 0, 0.042, 0.032, 0.046, 0.022, brown)
    orb(eye, 0.002, 0.019, 0.064, 0.012, 0.012, 0.008, white)
    batch(eye)
    let brow = box(head, s * 0.103, 0.119, 0.218, 0.156, 0.037, 0.045, hair, true)
    brows.push(brow)
    if (i === 2 || i === 5 || i === 4) {
      shape(face, new T.TorusGeometry(0.082, 0.009, 6, 20), brown, s * 0.098, 0.031, 0.263)
      box(face, 0, 0.036, 0.266, 0.041, 0.011, 0.015, brown)
    }
    if (fat || i === 2)
      orb(face, s * 0.062, -0.046, 0.252, 0.09, 0.036, 0.035, hair).rotation.z = -s * 0.36
    let arm = group(root, s * 0.21, 1.272, 0)
    arms.push(arm)
    orb(arm, s * 0.058, -0.084, 0, 0.095, 0.152, 0.091, i === 6 ? skin : shirt)
    rod(arm, [s * 0.079, -0.1, 0], [s * 0.15, -0.34, 0], 0.069, skin)
    rod(arm, [s * 0.15, -0.34, 0], [s * 0.16, -0.488, 0.147], 0.064, skin)
    orb(arm, s * 0.16, -0.51, 0.168, 0.08, 0.089, 0.077, skin)
    orb(arm, s * 0.117, -0.476, 0.222, 0.044, 0.049, 0.034, skin, true)
    if (i === 1 || i === 4 || i === 2) {
      if (s === 1) {
        let paper = group(arm, s * 0.16, -0.51, 0.168)
        paper.rotation.x = -2.2
        box(paper, 0, 0.14, 0, 0.32, 0.48, 0.039, i === 4 ? 0xe43849 : 0xede8df)
        box(paper, 0, 0.28, 0.025, 0.27, 0.059, 0.01, brown)
        for (let l = 0; l < 6; l++) box(paper, 0, 0.06 + l * 0.03, 0.024, 0.24, 0.012, 0.011, 0x83635a)
      }
    }
    batch(arm)
    if (i === 6 || (i === 3 && s === 1)) {
      let b = bat(arm)
      b.position.set(s * 0.16, -0.51, 0.18)
      b.rotation.x = 2.18
      b.rotation.z = s * 0.34
      weapons.push(b)
    }
    let foot = group(root, s * 0.118, 0.79, 0)
    feet.push(foot)
    cyl(foot, 0, -0.344, 0, 0.102, 0.691, pants)
    box(foot, 0, -0.711, 0.055, 0.186, 0.145, 0.315, brown, true)
    batch(foot)
  }
  let mouth = orb(head, 0, -0.12, 0.246, 0.067, 0.019, 0.012, 0x52182b)
  batch(torso)
  batch(face)
  root.userData.weapons = weapons
  root.userData.animate = (t, state, swing, walk) => {
    let sleepy = state === 'Asleep',
      mad = state === 'Strike' || state === 'Hunt'
    head.rotation.z = sleepy ? 0.29 : 0.043 * Math.sin(2 * t)
    head.rotation.x = sleepy ? 0.3 : 0.07 * Math.sin(t * 2.5) - 0.16 * swing
    head.position.y = 1.65 + 0.012 * Math.sin(t * 3) + 0.027 * walk * Math.sin(t * 12)
    mouth.scale.y = mad ? 0.051 : sleepy ? 0.036 : 0.016
    torso.scale.z = 1 + 0.022 * Math.sin(t * 3)
    for (let j = 0; j < 2; j++) {
      let s = j ? 1 : -1
      arms[j].rotation.x =
        -0.07 +
        0.05 * Math.cos(2 * t + j) -
        0.33 * s * walk * Math.sin(t * 6) -
        (mad ? 0.69 : 0) -
        (j || i === 6 ? 1.73 : 0.78) * swing
      arms[j].rotation.z = s * (0.065 + 0.18 * swing)
      feet[j].rotation.x = s * 0.53 * walk * Math.sin(t * 6)
      eyes[j].scale.y = sleepy || Math.sin(t * 2) > 0.994 ? 0.07 : 1
      brows[j].rotation.z = s * (mad ? 0.44 : -0.09)
    }
  }
  return root
}
export function lizard(p) {
  let g = group(p),
    m = group(g),
    green = 0x6fb438
  orb(m, 0, 0.03, 0, 0.15, 0.105, 0.31, green)
  orb(m, 0, 0.054, 0.274, 0.189, 0.112, 0.163, 0x9dd33a)
  rod(m, [0, 0.053, -0.19], [0.19, 0.01, -0.74], 0.114, green, true)
  for (let s of [-1, 1]) {
    orb(m, s * 0.113, 0.136, 0.34, 0.057, 0.07, 0.057, 0xffd645)
    orb(m, s * 0.111, 0.151, 0.382, 0.023, 0.045, 0.026, ink)
    for (let i of [-1, 1]) {
      rod(m, [0, 0.028, i * 0.14], [s * 0.24, 0.017, i * 0.22], 0.042, green)
      for (let k = -1; k <= 1; k++)
        rod(
          m,
          [s * 0.24, 0.02, i * 0.22],
          [s * (0.32 - 0.01 * k), 0, i * 0.26 + k * 0.043],
          0.013,
          0xaadd38,
        )
    }
  }
  batch(m)
  return g
}
