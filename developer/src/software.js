// Lightweight perspective rasterizer for mobile WebViews and browsers with WebGL disabled.
// Uses the same camera, articulated meshes, textures, animation and hit tests as WebGL.
import * as T from 'three'
const near = 0.025,
  M = new T.Matrix4(),
  N = new T.Matrix3(),
  P = new T.Matrix4(),
  frustum = new T.Frustum()
const tx = new WeakMap()
function texture(mat) {
  const c = mat.map?.image
  if (!c) return null
  if (!tx.has(c))
    tx.set(c, {
      pix: new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer),
      width: c.width,
      height: c.height,
    })
  return tx.get(c)
}
const pack = (r, g, b) =>
  0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)
const vtx = () => ({ x: 0, y: 0, z: 0, u: 0, v: 0, l: 0, r: 0, g: 0, b: 0, sx: 0, sy: 0, iz: 0 })
const verts = [],
  q1 = vtx(),
  q2 = vtx(),
  poly = []
function project(a, scale, w, h) {
  a.iz = 1 / a.z
  a.sx = w * 0.5 + a.x * a.iz * scale
  a.sy = h * 0.5 - a.y * a.iz * scale
}
function edge(p, q, r, scale, w, h) {
  const t = (near - p.z) / (q.z - p.z)
  r.x = p.x + t * (q.x - p.x)
  r.y = p.y + t * (q.y - p.y)
  r.z = near
  r.u = p.u + t * (q.u - p.u)
  r.v = p.v + t * (q.v - p.v)
  r.l = p.l + t * (q.l - p.l)
  project(r, scale, w, h)
  return r
}
function triangle(a, b, c, s, tex, opacity, col) {
  const w = s.w,
    h = s.h
  let ax = a.sx,
    ay = a.sy,
    bx = b.sx,
    by = b.sy,
    cx = c.sx,
    cy = c.sy
  const A = by - cy,
    B = cx - bx,
    D = cy - ay,
    E = ax - cx,
    area = (ax - cx) * A + (ay - cy) * B
  if ((s.cull && area >= 0) || Math.abs(area) < 0.048) return
  let left = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
    right = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx)))
  let top = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
    bottom = Math.min(h - 1, Math.floor(Math.max(ay, by, cy)))
  if (right < left || bottom < top) return
  let dx = A / area,
    dy = B / area,
    ex = D / area,
    ey = E / area
  const za = a.iz - c.iz,
    zb = b.iz - c.iz,
    zz = c.iz
  const l = (a.l + b.l + c.l) / 3
  const buf = s.buf,
    depth = s.depth
  const r = col.r * l,
    g = col.g * l,
    blue = col.b * l
  const flat = pack(r, g, blue),
    mul = l / 255
  const u0 = c.u * c.iz,
    ux = a.u * a.iz - u0,
    uy = b.u * b.iz - u0,
    v0 = c.v * c.iz,
    vx = a.v * a.iz - v0,
    vy = b.v * b.iz - v0
  for (let y = top; y <= bottom; y++) {
    // Clip each scanline to the three edge half-planes before visiting pixels.
    let m = (left - cx) * dx + (y - cy) * dy
    let n = (left - cx) * ex + (y - cy) * ey
    let lo = 0,
      hi = right - left
    if (dx > 0) lo = Math.max(lo, (-m - 0.0000001) / dx)
    else if (dx < 0) hi = Math.min(hi, (-m - 0.0000001) / dx)
    else if (m < -0.0000001) continue
    if (ex > 0) lo = Math.max(lo, (-n - 0.0000001) / ex)
    else if (ex < 0) hi = Math.min(hi, (-n - 0.0000001) / ex)
    else if (n < -0.0000001) continue
    if (dx + ex > 0) hi = Math.min(hi, (1.0000001 - m - n) / (dx + ex))
    else if (dx + ex < 0) lo = Math.max(lo, (1.0000001 - m - n) / (dx + ex))
    else if (m + n > 1.0000001) continue
    lo = Math.ceil(lo)
    if (hi < lo) continue
    let j = y * w + left + lo,
      end = j + Math.floor(hi) - lo
    m += lo * dx
    n += lo * ex
    let z = m * za + n * zb + zz,
      dz = dx * za + ex * zb
    if (!tex && opacity >= 0.998) {
      for (; j <= end; j++, z += dz)
        if (z > depth[j]) {
          buf[j] = flat
          depth[j] = z
        }
      continue
    }
    for (; j <= end; j++, m += dx, n += ex, z += dz) {
      if (z <= depth[j]) continue
      let color = flat,
        alpha = opacity
      if (tex) {
        let i = Math.max(0, Math.min(tex.width - 1, (((u0 + m * ux + n * uy) / z) * tex.width) | 0))
        let k = Math.max(
          0,
          Math.min(tex.height - 1, ((1 - (v0 + m * vx + n * vy) / z) * tex.height) | 0),
        )
        let t = tex.pix[i + k * tex.width]
        color = pack((t & 255) * mul, ((t >> 8) & 255) * mul, ((t >> 16) & 255) * mul)
        alpha *= (t >>> 24) / 255
      }
      if (alpha >= 0.998) {
        buf[j] = color
        depth[j] = z
      } else if (alpha > 0.006) {
        let prev = buf[j],
          inv = 1 - alpha
        buf[j] = pack(
          (color & 255) * alpha + (prev & 255) * inv,
          ((color >> 8) & 255) * alpha + ((prev >> 8) & 255) * inv,
          ((color >> 16) & 255) * alpha + ((prev >> 16) & 255) * inv,
        )
      }
    }
  }
}
function face(a, b, c, s, tex, op) {
  if (a.z >= near && b.z >= near && c.z >= near) {
    triangle(a, b, c, s, tex, op, a)
    return
  }
  if (a.z < near && b.z < near && c.z < near) return
  let j = 0,
    f = q1
  if (a.z >= near) poly[j++] = a
  if (a.z >= near !== b.z >= near) {
    poly[j++] = edge(a, b, f, s.scale, s.w, s.h)
    f = q2
  }
  if (b.z >= near) poly[j++] = b
  if (b.z >= near !== c.z >= near) {
    poly[j++] = edge(b, c, f, s.scale, s.w, s.h)
    f = q2
  }
  if (c.z >= near) poly[j++] = c
  if (c.z >= near !== a.z >= near) poly[j++] = edge(c, a, f, s.scale, s.w, s.h)
  if (j >= 3) triangle(poly[0], poly[1], poly[2], s, tex, op, a)
  if (j === 4) triangle(poly[0], poly[2], poly[3], s, tex, op, a)
}
export class Software {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.canvas = canvas
    this.ratio = 1
    this.software = true
  }
  setPixelRatio(r) {
    this.ratio = r
    if (this.width) this.setSize(this.width, this.height)
  }
  setSize(w, h) {
    this.width = w
    this.height = h
    let r = Math.min(this.ratio, Math.sqrt(414000 / (w * h))),
      x = Math.max(1, Math.floor(w * r)),
      y = Math.max(1, Math.floor(h * r))
    this.canvas.style.width = w + 'px'
    this.canvas.style.height = h + 'px'
    if (this.w === x && this.h === y) return
    this.w = this.canvas.width = x
    this.h = this.canvas.height = y
    this.frame = this.ctx.createImageData(x, y)
    this.buf = new Uint32Array(this.frame.data.buffer)
    this.depth = new Float32Array(x * y)
  }
  render(scene, cam) {
    scene.updateMatrixWorld(true)
    cam.updateMatrixWorld(true)
    this.scale = this.h * 0.5 * cam.projectionMatrix.elements[5]
    frustum.setFromProjectionMatrix(P.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    let opaque = [],
      glass = [],
      points = [],
      light = 1,
      day = 0
    scene.traverseVisible((o) => {
      if (o.isHemisphereLight) light = o.intensity < 1 ? 0.36 : 1
      if (o.material?.isShaderMaterial) {
        day = o.material.uniforms.day.value
        return
      }
      if (o.isMesh && frustum.intersectsObject(o)) (o.material.transparent ? glass : opaque).push(o)
      if (o.isPoints || o.isLineSegments) points.push(o)
    })
    for (let y = 0; y < this.h; y++) {
      let k = y / this.h
      this.buf.fill(
        pack(28 + k * 108 + 114 * day, 20 + k * 38 + 114 * day, 73 + k * 69 + 70 * day),
        y * this.w,
        (y + 1) * this.w,
      )
    }
    this.depth.fill(0)
    for (let arr of [opaque, glass]) {
      for (let mesh of arr) {
        const geo = mesh.geometry,
          mat = mesh.material,
          tex = texture(mat)
        const pos = geo.attributes.position,
          uv = geo.attributes.uv?.array,
          norm = geo.attributes.normal?.array,
          colors = geo.attributes.color?.array,
          idx = geo.index?.array
        let m = M.multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld).elements,
          n = N.getNormalMatrix(mesh.matrixWorld).elements
        this.cull = mat.side !== T.DoubleSide
        const p = pos.array,
          r = mat.color.r,
          g = mat.color.g,
          b = mat.color.b
        while (verts.length < pos.count) verts.push(vtx())
        for (let j = 0, k = 0; j < pos.count; j++, k += 3) {
          let x = p[k],
            y = p[k + 1],
            z = p[k + 2],
            a = verts[j]
          a.x = m[0] * x + m[4] * y + m[8] * z + m[12]
          a.y = m[1] * x + m[5] * y + m[9] * z + m[13]
          a.z = -(m[2] * x + m[6] * y + m[10] * z + m[14])
          if (a.z >= near) project(a, this.scale, this.w, this.h)
          if (tex && uv) {
            a.u = uv[j * 2]
            a.v = uv[j * 2 + 1]
          }
          if (mat.isMeshBasicMaterial || !norm) a.l = 255
          else {
            let nx = n[0] * norm[k] + n[3] * norm[k + 1] + n[6] * norm[k + 2],
              ny = n[1] * norm[k] + n[4] * norm[k + 1] + n[7] * norm[k + 2],
              nz = n[2] * norm[k] + n[5] * norm[k + 1] + n[8] * norm[k + 2]
            let inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + 0.0000001)
            a.l =
              (199 + Math.max(0, (-nx * 0.42 + ny * 0.78 + nz * 0.47) * inv) * 69 + ny * inv * 14) *
              light
          }
          a.r = Math.sqrt(colors ? colors[k] : r)
          a.g = Math.sqrt(colors ? colors[k + 1] : g)
          a.b = Math.sqrt(colors ? colors[k + 2] : b)
        }
        if (idx) {
          for (let k = 0; k < idx.length; k += 3)
            face(verts[idx[k]], verts[idx[k + 1]], verts[idx[k + 2]], this, tex, mat.opacity)
        } else
          for (let k = 0; k < pos.count; k += 3)
            face(verts[k], verts[k + 1], verts[k + 2], this, tex, mat.opacity)
      }
    }
    let pt = new T.Vector3()
    for (let mesh of points) {
      let attr = mesh.geometry.attributes.position
      M.multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld)
      for (let j = 0; j < attr.count; j += mesh.isLineSegments ? 2 : 1) {
        pt.fromBufferAttribute(attr, j).applyMatrix4(M)
        let z = -pt.z
        if (z < 0.1) continue
        let x = Math.round(this.w / 2 + (pt.x * this.scale) / z),
          y = Math.round(this.h / 2 - (pt.y * this.scale) / z)
        if (x < 0 || x >= this.w || y < 0 || y >= this.h) continue
        let k = x + y * this.w
        if (this.depth[k] < 1 / z)
          this.buf[k] = mesh.isLineSegments ? 0xfffbe5bc : z > 35 ? 0xffffffff : 0xff92edb7
      }
    }
    this.ctx.putImageData(this.frame, 0, 0)
  }
}
