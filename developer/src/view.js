import { Software } from './software'
import * as T from 'three'
import {
  group,
  V,
  add,
  box,
  orb,
  pi,
  clamp,
  mosquito,
  person,
  bat,
  batch,
  clear,
  lizard,
  cyl,
  shape,
  glow,
  rod,
} from './model'
import { world, zone, at, center, patch } from './world'
const tmp = V(),
  ray = new T.Ray(),
  axis = V(0, 1, 0)
export class View {
  constructor() {
    const canvas = document.createElement('canvas')
    const options = { antialias: true, powerPreference: 'high-performance', alpha: false }
    const context = canvas.getContext('webgl2', options)
    this.ren = context ? new T.WebGLRenderer({ canvas, context, ...options }) : new Software(canvas)
    this.canvas = canvas
    const scene = (this.scene = new T.Scene())
    scene.fog = new T.FogExp2(0x71455d, 0.041)
    this.cam = new T.PerspectiveCamera(70, innerWidth / innerHeight, 0.021, 98)
    scene.add(this.cam)
    this.light = add(scene, new T.HemisphereLight(0xfff0d9, 0xffb5ba, 1.8))
    this.sun = add(scene, new T.DirectionalLight(0xfff2ce, 2.1), -4, 8, 5)
    this.rim = add(scene, new T.DirectionalLight(0x8bcaff, 1.1), 6, 3, -7)
    this.local = add(this.cam, new T.PointLight(0xffe9d9, 0.65, 3.3), 0, 0.45, -0.1)
    Object.assign(this, world(scene))
    this.people = Array.from({ length: 7 }, (_, i) => person(scene, i))
    this.shadows = this.people.map(() => patch(scene, 0, 0.042, 0, 1.24, 0.82, 0.65))
    this.lizards = Array.from({ length: 3 }, () => lizard(scene))
    this.spider = group(scene)
    orb(this.spider, 0, 0, 0, 0.115, 0.117, 0.143, 0x261830)
    for (let i of [-1, 1]) {
      orb(this.spider, 0.053 * i, 0.036, 0.123, 0.03, 0.033, 0.027, 0xe42728)
      for (let j = 0; j < 4; j++)
        rod(this.spider, [0, 0.01, 0], [i * 0.214, (j - 1.5) * 0.13, 0], 0.017, 0x2e2030)
    }
    batch(this.spider)
    this.pad = shape(scene, new T.TorusGeometry(1, 0.13, 8, 36), glow(0xffdf33), 0, 0, 0)
    this.pad.rotation.x = 1.57
    this.gate = group(scene)
    let torus = new T.TorusGeometry(0.673, 0.035, 8, 56)
    shape(this.gate, torus, glow(0xffcb26), 0, 0, 0)
    shape(this.gate, torus, glow(0xfff3c1), 0, 0, 0, 0.919, 0.919, 0.98)
    for (let i = 0; i < 12; i++)
      box(
        this.gate,
        0.783 * Math.sin((i * pi) / 6),
        0.783 * Math.cos((i * pi) / 6),
        0,
        0.046,
        0.099,
        0.045,
        glow(0xffdf39),
      ).rotation.z = (-i * pi) / 6
    this.aid = mosquito(scene, 1)
    this.aid.scale.setScalar(0.56)
    this.shutters = [3, 9].map((x) => box(scene, x, 3, 0, 0.124, 2.67, 2.48, 0xd64635))
    this.weapon = group(this.cam)
    this.hand = group(this.weapon)
    orb(this.hand, 0, 0, 0, 0.132, 0.168, 0.081, 0xc56039)
    for (let j = 0; j < 4; j++)
      orb(
        this.hand,
        0.029 + j * 0.054 - 0.107,
        0.135 - 0.01 * Math.abs(j - 2),
        0,
        0.028,
        0.15 - 0.016 * Math.abs(j - 2),
        0.038,
        0xd77249,
      )
    orb(this.hand, -0.114, 0.04, 0, 0.057, 0.106, 0.045, 0xd77249).rotation.z = 0.49
    batch(this.hand)
    this.racket = bat(this.weapon)
    this.paper = box(this.weapon, 0, 0.143, 0, 0.327, 0.542, 0.03, 0xffffcc, true)
    this.smoke = new T.Points(
      new T.BufferGeometry(),
      new T.PointsMaterial({ color: 0xd2ff8d, size: 0.074, transparent: true, opacity: 0.67 }),
    )
    this.smoke.geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        Array.from({ length: 240 }, () => Math.random() * 1.5 - 0.75),
        3,
      ),
    )
    scene.add(this.smoke)
    this.rain = new T.LineSegments(
      new T.BufferGeometry(),
      new T.LineBasicMaterial({ color: 0xaadfff, opacity: 0.6, transparent: true }),
    )
    let drops = []
    for (let j = 0; j < 460; j++) {
      let x = Math.random() * 14 + 15,
        y = Math.random() * 6,
        z = Math.random() * 13 - 10
      drops.push(x, y, z, x - 0.03, y - 0.25, z)
    }
    this.rain.geometry.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
    scene.add(this.rain)
    this.sparks = Array.from({ length: 32 }, () =>
      box(scene, 0, 0, 0, 0.031, 0.081, 0.032, glow(0xffe143)),
    )
    this.sparks.forEach((a) => (a.visible = false))
    this.setSkin(0)
    this.resize(1)
    document.querySelector('#scene').append(canvas)
  }
  resize(q) {
    this.quality = q
    this.ratio = Math.min(
      q === 2 ? 1.7 : 1,
      Math.sqrt([490000, 1350000, 3000000][q] / (innerWidth * innerHeight)),
    )
    this.ren.setPixelRatio(this.ratio)
    this.ren.setSize(innerWidth, innerHeight)
    this.cam.aspect = innerWidth / innerHeight
    this.cam.updateProjectionMatrix()
  }
  setSkin(i) {
    if (this.fly) clear(this.fly)
    this.fly = mosquito(this.scene, i)
    this.fly.scale.setScalar(0.326)
  }
  flash(p, col) {
    for (let s of this.sparks) {
      s.position.copy(p)
      s.visible = true
      s.material = glow(col)
      s.userData.v = V(Math.random() - 0.5, Math.random() - 0.42, Math.random() - 0.5).multiplyScalar(
        3.9,
      )
      s.userData.t = 0.16 + Math.random() * 0.31
    }
  }
  raycast(a, b) {
    ray.origin.copy(a)
    ray.direction.subVectors(b, a)
    let d = ray.direction.length()
    if (d < 0.000001) return 0
    ray.direction.normalize()
    for (let box of this.blocks) if (ray.intersectBox(box, tmp)) d = Math.min(d, a.distanceTo(tmp))
    return d
  }
  camera(p, yaw, pitch, mode, shake = 0) {
    let cam = this.cam
    cam.rotation.set(pitch, -yaw, 0, 'YXZ')
    cam.getWorldDirection(tmp)
    if (mode === 1) {
      cam.position.copy(p)
      cam.position.y += shake
      cam.updateMatrixWorld()
      this.fly.visible = false
      return
    }
    let end = p
      .clone()
      .addScaledVector(tmp, mode === 1 ? 0 : mode === 2 ? -2.12 : mode === 3 ? -0.86 : -1.08)
    if (mode !== 1)
      end.add(
        V(0, 1, 0)
          .applyQuaternion(cam.quaternion)
          .multiplyScalar(mode === 2 ? 0.51 : mode === 3 ? 0.035 : 0.287),
      )
    const d = mode === 1 ? 0 : this.raycast(p, end)
    cam.position.copy(p).addScaledVector(end.sub(p).normalize(), Math.max(0, d - 0.098))
    cam.position.y += shake
    this.fly.visible = mode !== 1 && d > 0.39
    cam.updateMatrixWorld()
    this.fly.position.copy(p)
    this.fly.rotation.set(pitch, -yaw, 0, 'YXZ')
  }
  render() {
    this.ren.render(this.scene, this.cam)
  }
}
