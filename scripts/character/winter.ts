/**
 * Builds what the Aura characters can wear in winter into public/characters/wear/<item>-<male|female>.glb
 * (Winter Wonderland, VISUALS.md §15).
 *
 *   npm run winter:build                 everything, both characters
 *   npm run winter:build -- male         one character
 *   npm run winter:build -- santa boots  some of it
 *   npm run winter:build -- --draft      coarser and quicker
 *
 * Each thing is a file of its own on the shared skeleton, so the app loads only what someone has on. Two ways of
 * making one:
 *
 *   · worn close (a sweater, gloves, socks): the body's own surface inside the garment's outline, raised by the
 *     thickness of the cloth and held by the bones exactly as the skin under it is. It moves as the body does in
 *     every exercise; the app leaves out the skin it covers (`hides` in `src/theme/wear.ts`), so nothing shows through.
 *   · made to a shape (a hat, antlers, a bell): modelled, and held by one bone, or by the bones of the skin it sits on.
 *
 * What hangs (the tail of a hat, the ends of a scarf) is built lying straight, and says where it hangs from: the app
 * bends it the way gravity pulls (`HANG` in `src/visual/body/skinning.ts`), so it falls the right way upside down.
 * The original characters' own files are not touched by any of this.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { BONES, type BoneName, type CharacterId, type V3 } from '../../src/visual/body/skeleton'
import { CHANNELS } from '../../src/visual/body/muscles'
import { HANG_FRAMES } from '../../src/visual/body/skinning'
import { anatomyOf } from './anatomy'
import { writeGlb, type Part } from './glb'
import { extract, mirrored, normals, settle, simplify, type Mesh } from './mesh'
import { Field, type Fn, type Shape } from './sdf'
import { muscles, skin } from './skin'

const args = process.argv.slice(2)
const draft = args.includes('--draft')
const who = (['male', 'female'] as CharacterId[]).filter((id) => !args.some((a) => a === 'male' || a === 'female') || args.includes(id))
const q = draft ? 1.6 : 1

interface Piece { name: string; material: string; pos: Float32Array; nrm: Float32Array; idx: Uint32Array; joints: Uint8Array; weights: Uint8Array; muscle?: Uint8Array; soft?: Uint8Array; hang0?: Float32Array; hang1?: Float32Array }
interface Hang { from: V3; along: V3; over: number; frame: (typeof HANG_FRAMES)[number]; within: Fn }

const smooth = (a: number, b: number, v: number) => { const u = Math.min(1, Math.max(0, (v - a) / (b - a))); return u * u * (3 - 2 * u) }
/** The union of two solids, melted together over `k`. */
const smin = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - (h * h) / (4 * k) : Math.min(a, b) }
const hash3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
/** Value noise, for fur: 0..1. */
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const f = (v: number) => v * v * (3 - 2 * v)
  const u = f(x - xi), v = f(y - yi), w = f(z - zi)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  return l(
    l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w)
}
const swapSide = (i: number) => {
  const b = BONES[i]
  const other = b.endsWith('L') ? `${b.slice(0, -1)}R` : b.endsWith('R') ? `${b.slice(0, -1)}L` : b
  return BONES.indexOf(other as BoneName)
}
/** The same piece on the other side of the body. */
function otherSide(p: Piece): Piece {
  const m = mirrored(p)
  const joints = new Uint8Array(p.joints.length)
  for (let i = 0; i < joints.length; i++) joints[i] = p.weights[i] > 0 ? swapSide(p.joints[i]) : 0
  const muscle = p.muscle && new Uint8Array(p.muscle)
  if (muscle) for (let i = 0; i < muscle.length; i += 2) if (muscle[i + 1] > 0) muscle[i] ^= 1
  return { ...m, nrm: m.nrm!, joints, muscle }
}
function join(name: string, material: string, pieces: Piece[]): Piece {
  const total = (key: 'pos' | 'idx' | 'joints') => pieces.reduce((s, p) => s + p[key].length, 0)
  const verts = total('pos') / 3
  const out: Piece = { name, material, pos: new Float32Array(verts * 3), nrm: new Float32Array(verts * 3), idx: new Uint32Array(total('idx')), joints: new Uint8Array(verts * 4), weights: new Uint8Array(verts * 4) }
  if (pieces.some((p) => p.muscle)) out.muscle = new Uint8Array(verts * 4)
  if (pieces.some((p) => p.soft)) out.soft = new Uint8Array(verts)
  if (pieces.some((p) => p.hang0)) { out.hang0 = new Float32Array(verts * 4); out.hang1 = new Float32Array(verts * 4) }
  let v = 0, i = 0
  for (const p of pieces) {
    out.pos.set(p.pos, v * 3); out.nrm.set(p.nrm, v * 3); out.joints.set(p.joints, v * 4); out.weights.set(p.weights, v * 4)
    if (p.muscle) out.muscle!.set(p.muscle, v * 4)
    if (p.soft) out.soft!.set(p.soft, v)
    if (p.hang0) { out.hang0!.set(p.hang0, v * 4); out.hang1!.set(p.hang1!, v * 4) }
    for (let k = 0; k < p.idx.length; k++) out.idx[i + k] = p.idx[k] + v
    v += p.pos.length / 3; i += p.idx.length
  }
  return out
}

async function build(id: CharacterId, only: string[]) {
  const an = anatomyOf(id, 'aura')
  const sk = an.sk, S = sk.scale, J = sk.joints
  const F = id === 'female'
  const field = new Field(an.body)
  /** The body without the lines between its muscles: what thick cloth lies on. */
  const plain = new Field(an.body.filter((x) => !x.relief))
  const hairField = an.hair.length ? new Field(an.hair) : null
  const bodyFn: Fn = (x, y, z) => field.value(x, y, z)
  const plainFn: Fn = (x, y, z) => plain.value(x, y, z)
  /** The head with whatever hair is on it: what a hat sits on. */
  const headFn: Fn = hairField ? (x, y, z) => Math.min(plain.value(x, y, z), hairField.value(x, y, z)) : plainFn
  const reaches = an.body.some((x) => x.soft) ? [0.02, 0.07] : [0.02]
  const t = (x: number, y: number, z: number): V3 => [x * S, y * S, z * S]
  const bone = (b: BoneName) => BONES.indexOf(b)

  /** Soft tissue under cloth gives as it does under the skin (see `build.ts`). */
  const firm = an.body.some((x) => x.soft) ? new Field(an.body.filter((x) => !x.soft)) : null
  const most = Math.max(0, ...an.body.map((x) => x.soft ?? 0))
  const softOf = (p: { pos: Float32Array }): Uint8Array | undefined => {
    if (!firm) return undefined
    const adds = Float32Array.from({ length: p.pos.length / 3 }, (_, v) => firm.value(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]) - field.value(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]))
    // The fullest it is anywhere on the body, so cloth gives exactly as the skin under it does.
    const fullest = Math.max(0.004 * S, softFullest)
    const out = Uint8Array.from(adds, (o) => { const u = Math.min(1, Math.max(0, (o - 0.002 * S) / (fullest * 0.8 - 0.002 * S))); return Math.round(255 * most * u * u * (3 - 2 * u)) })
    return out.some((v) => v > 0) ? out : undefined
  }
  let softFullest = 0
  if (firm) for (let y = 1.2 * S; y < 1.5 * S; y += 0.006) for (let x = 0; x < 0.2 * S; x += 0.006) for (let z = 0; z < 0.22 * S; z += 0.006) {
    if (Math.abs(field.value(x, y, z)) < 0.004) softFullest = Math.max(softFullest, firm.value(x, y, z) - field.value(x, y, z))
  }

  /** Something worn close: the surface `on`, raised by `thickness`, inside `region`. Held as the skin under it. */
  async function worn(name: string, material: string, o: { on?: Fn; thickness: Fn; region: Fn; box: [V3, V3]; h?: number; triangles: number; symmetric?: boolean; muscle?: boolean }): Promise<Piece> {
    const base = o.on ?? plainFn
    const surface: Fn = (x, y, z) => base(x, y, z) - o.thickness(x, y, z)
    const solid: Fn = (x, y, z) => Math.max(surface(x, y, z), o.region(x, y, z))
    const h = (o.h ?? 0.0035) * q
    let mesh: Mesh = extract(solid, o.box[0], o.box[1], h, o.symmetric ?? false)
    settle(mesh, surface, o.region, h)
    ;({ mesh } = await simplify(mesh, Math.round(o.triangles / q), 0.0016 * S))
    const kinds = settle(mesh, surface, o.region, h)
    const nrm = normals(mesh, surface, o.region, kinds)
    const piece: Piece = { name, material, ...mesh, nrm, ...skin(mesh, field, sk, undefined, nrm, o.thickness, reaches) }
    if (o.muscle !== false) {
      const m = muscles(mesh, nrm, field, 0.006 * S)
      kinds.forEach((k, v) => { if (k === 1) m.fill(0, v * 4, v * 4 + 4) })
      piece.muscle = m
    }
    piece.soft = softOf(piece)
    return piece
  }

  /** The bones a point of the skin follows, for a small thing that sits on it and goes where it goes. */
  const heldAs = (at: V3) => skin({ pos: new Float32Array(at), idx: new Uint32Array(0) }, field, sk, undefined, undefined, 0, reaches)

  /** Something made to a shape. Held by one bone, or as the skin at a place. `hang`: the parts of it that hang. */
  async function made(name: string, material: string, o: { fn: Fn; box: [V3, V3]; h?: number; triangles: number; bone?: BoneName; as?: V3; hang?: Hang[] }): Promise<Piece> {
    const h = (o.h ?? 0.0028) * q
    let mesh: Mesh = extract(o.fn, o.box[0], o.box[1], h)
    settle(mesh, o.fn, null, h)
    ;({ mesh } = await simplify(mesh, Math.round(o.triangles / q), 0.0012 * S))
    const kinds = settle(mesh, o.fn, null, h)
    const nrm = normals(mesh, o.fn, null, kinds)
    const n = mesh.pos.length / 3
    const joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4)
    const held = o.as ? heldAs(o.as) : null
    for (let v = 0; v < n; v++) {
      if (held) { joints.set(held.joints, v * 4); weights.set(held.weights, v * 4) }
      else { joints[v * 4] = bone(o.bone ?? 'head'); weights[v * 4] = 255 }
    }
    const piece: Piece = { name, material, ...mesh, nrm, joints, weights }
    if (o.hang?.length) {
      piece.hang0 = new Float32Array(n * 4); piece.hang1 = new Float32Array(n * 4)
      for (let v = 0; v < n; v++) {
        const p: V3 = [mesh.pos[v * 3], mesh.pos[v * 3 + 1], mesh.pos[v * 3 + 2]]
        for (const hg of o.hang) {
          const far = (p[0] - hg.from[0]) * hg.along[0] + (p[1] - hg.from[1]) * hg.along[1] + (p[2] - hg.from[2]) * hg.along[2]
          if (far <= 0 || hg.within(p[0], p[1], p[2]) > 0) continue
          piece.hang0.set([hg.over, ...hg.from], v * 4)
          piece.hang1.set([...hg.along, HANG_FRAMES.indexOf(hg.frame)], v * 4)
          // What hangs is held by the one bone it hangs from.
          joints.set([bone(hg.frame), 0, 0, 0], v * 4); weights.set([255, 0, 0, 0], v * 4)
          break
        }
      }
    }
    return piece
  }

  const shapes = (list: Partial<Shape>[]) => new Field(list.map((x) => ({ k: 0.006 * S, bones: {}, mirror: false, ...x }) as Shape))
  const unit = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l] }
  const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
  /** How far the skin stands forward at a place on the front of the body. */
  const frontAt = (x: number, y: number) => { let lo = 0, hi = 0.3 * S; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (bodyFn(x, y, m) < 0) lo = m; else hi = m } return lo }
  const fur = (fn: Fn, deep = 0.0035): Fn => (x, y, z) => fn(x, y, z) - deep * S * (noise3(x * 260, y * 260, z * 260) * 0.6 + noise3(x * 90, y * 90, z * 90) * 0.4)

  // ── The head ─────────────────────────────────────────────────────────────
  // Where a hat's edge runs: over the brow in front, lower behind. Positive below it.
  const slope = 0.416, norm = Math.hypot(1, slope)
  const brim: Fn = (_x, y, z) => ((1.68 * S + slope * z) - y) / norm
  const headBox: [V3, V3] = [t(-0.14, 1.6, -0.15), t(0.14, 1.9, 0.15)]
  const top = sk.tips.headTop[1]
  const cap = (thick: number, cuff: number, tall: number): Fn => (x, y, z) => {
    const up = -brim(x, y, z)
    const fold = up < tall ? cuff * S * Math.sqrt(Math.max(0, 1 - Math.pow((up - tall / 2) / (tall / 2), 2))) : 0
    return headFn(x, y, z) - thick * S - fold
  }
  const items: Record<string, () => Promise<Piece[]>> = {
    beanie: async () => {
      // Ribbed, a little slack at the back of the crown.
      const slack = shapes([{ kind: 'ell', c: t(0, 1.795, -0.035), r: t(0.066, 0.05, 0.07) }])
      const body = cap(0.009, 0.006, 0.045 * S)
      const fn: Fn = (x, y, z) => Math.max(smin(body(x, y, z), slack.value(x, y, z), 0.03 * S), brim(x, y, z))
      return [await made('beanie', 'wear', { fn, box: headBox, triangles: 4200 })]
    },
    'beanie-pom': async () => {
      const body = cap(0.0085, 0.008, 0.05 * S)
      const fn: Fn = (x, y, z) => Math.max(body(x, y, z), brim(x, y, z))
      const ball = shapes([{ kind: 'ell', c: [0, top + 0.03 * S, -0.004 * S], r: t(0.037, 0.035, 0.037) }])
      return [
        await made('beanie', 'wear', { fn, box: headBox, triangles: 3800 }),
        await made('pompom', 'trim', { fn: fur((x, y, z) => ball.value(x, y, z)), box: [t(-0.06, 1.78, -0.06), t(0.06, 1.9, 0.06)], h: 0.0022, triangles: 1400 }),
      ]
    },
    ...Object.fromEntries((['santa', 'santa-long'] as const).map((name) => [name, async () => {
      const long = name === 'santa-long'
      // A band of fur, the cap rising out of it to a point that falls over to one side, a ball of fur on the point.
      const band: Fn = (x, y, z) => Math.max(cap(0.006, 0.014, 0.05 * S)(x, y, z), brim(x, y, z), -brim(x, y, z) - 0.05 * S)
      const from = t(0.06, 1.925, -0.028), along = unit([0.78, 0.56, -0.28]), far = (long ? 0.3 : 0.14) * S
      const end = add(from, along, far)
      const cone = shapes([
        { kind: 'cone', a: t(0, 1.775, -0.004), b: t(0.022, 1.87, -0.018), r1: 0.079 * S, r2: 0.052 * S, k: 0.02 * S },
        { kind: 'cone', a: t(0.022, 1.87, -0.018), b: from, r1: 0.052 * S, r2: 0.037 * S, k: 0.02 * S },
        { kind: 'cone', a: from, b: end, r1: 0.037 * S, r2: 0.019 * S, k: 0.02 * S },
      ])
      const body: Fn = (x, y, z) => Math.max(smin(headFn(x, y, z) - 0.008 * S, cone.value(x, y, z), 0.02 * S), brim(x, y, z) + 0.02 * S)
      const at = add(end, along, 0.022 * S)
      const ball = shapes([{ kind: 'ell', c: at, r: t(0.034, 0.034, 0.034) }])
      const tail: Hang = { from, along, over: (long ? 0.075 : 0.06) * S, frame: 'head', within: () => -1 }
      const reach = Math.max(...[end, at].map((p) => Math.max(Math.abs(p[0]), Math.abs(p[2])))) + 0.06 * S
      const box: [V3, V3] = [[-0.14 * S, 1.6 * S, -reach], [reach, Math.max(end[1], at[1]) + 0.06 * S, 0.15 * S]]
      return [
        await made('cap', 'wear', { fn: body, box, triangles: long ? 5200 : 4400, hang: [tail] }),
        await made('band', 'trim', { fn: fur(band), box: headBox, h: 0.0024, triangles: 4600 }),
        await made('pompom', 'trim', { fn: fur((x, y, z) => ball.value(x, y, z)), box: [add(at, [-1, -1, -1], 0.06 * S), add(at, [1, 1, 1], 0.06 * S)], h: 0.0022, triangles: 1300, hang: [tail] }),
      ]
    }])),
    crown: async () => {
      // A circlet of ice with points of crystal on it: the tallest at the brow, each with two small barbs like the arm of a snowflake.
      const ring: Fn = (x, y, z) => Math.max(headFn(x, y, z) - 0.0065 * S, brim(x, y, z) + 0.012 * S, -brim(x, y, z) - 0.03 * S)
      const list: Partial<Shape>[] = []
      const rim = (a: number): V3 => {
        // The place on the circlet in a direction round the head.
        const dir: V3 = [Math.sin(a), 0, Math.cos(a)]
        let lo = 0, hi = 0.2 * S
        const y = (r: number) => 1.68 * S + slope * dir[2] * r + 0.03 * S * norm
        for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (headFn(dir[0] * m, y(m), dir[2] * m) - 0.0065 * S < 0) lo = m; else hi = m }
        return [dir[0] * lo, y(lo), dir[2] * lo]
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, foot = rim(a)
        const out: V3 = [Math.sin(a), 0, Math.cos(a)]
        const tall = (i === 0 ? 0.075 : i % 2 ? 0.034 : 0.05) * S
        const tip = add(add(foot, [0, 1, 0], tall), out, tall * 0.22)
        list.push({ kind: 'cone', a: add(foot, [0, -1, 0], 0.004 * S), b: tip, r1: (i === 0 ? 0.0085 : 0.007) * S, r2: 0.0012 * S, k: 0.003 * S })
        if (i % 2 === 0) {
          const mid = add(foot, add([0, 1, 0], out, 0.22), tall * 0.45), side: V3 = [Math.cos(a), 0, -Math.sin(a)]
          for (const s of [-1, 1]) list.push({ kind: 'cone', a: mid, b: add(add(mid, side, s * tall * 0.24), [0, 1, 0], tall * 0.2), r1: 0.0042 * S, r2: 0.001 * S, k: 0.002 * S })
        }
      }
      const points = shapes(list)
      const fn: Fn = (x, y, z) => smin(ring(x, y, z), points.value(x, y, z), 0.004 * S)
      return [await made('crown', 'ice', { fn, box: [t(-0.15, 1.6, -0.15), t(0.15, 1.86, 0.17)], h: 0.0019, triangles: 6500 })]
    },
    antlers: async () => {
      // A band over the head, antlers on it, a pair of soft ears beside them.
      const band: Fn = (x, y, z) => Math.max(headFn(x, y, z) - 0.007 * S, Math.abs(z - 0.012 * S) - 0.009 * S, 1.665 * S - y)
      const beam = (list: Partial<Shape>[], a: V3, b: V3, r1: number, r2: number) => list.push({ kind: 'cone', a, b, r1: r1 * S, r2: r2 * S, k: 0.005 * S, mirror: true })
      const horn: Partial<Shape>[] = []
      beam(horn, t(0.043, 1.79, 0.01), t(0.078, 1.875, 0.004), 0.0115, 0.009)
      beam(horn, t(0.078, 1.875, 0.004), t(0.092, 1.955, -0.012), 0.009, 0.0045)
      beam(horn, t(0.062, 1.835, 0.008), t(0.098, 1.86, 0.04), 0.0078, 0.0038)
      beam(horn, t(0.078, 1.875, 0.004), t(0.125, 1.915, 0.012), 0.0075, 0.0038)
      beam(horn, t(0.086, 1.915, -0.004), t(0.066, 1.95, -0.03), 0.0062, 0.0035)
      const antler = shapes(horn)
      const ear = shapes([
        { kind: 'ell', c: t(0.083, 1.783, -0.02), r: t(0.034, 0.017, 0.011), axes: [unit([0.82, 0.57, 0]), unit([-0.57, 0.82, 0]), [0, 0, 1]], mirror: true },
        { kind: 'ell', c: t(0.086, 1.785, -0.008), r: t(0.026, 0.011, 0.01), axes: [unit([0.82, 0.57, 0]), unit([-0.57, 0.82, 0]), [0, 0, 1]], mirror: true, sub: true, k: 0.004 * S },
      ])
      const box: [V3, V3] = [t(-0.16, 1.64, -0.08), t(0.16, 2.0, 0.09)]
      return [
        await made('band', 'wear', { fn: band, box: headBox, triangles: 1500 }),
        await made('antlers', 'horn', { fn: (x, y, z) => antler.value(x, y, z), box, h: 0.002, triangles: 4200 }),
        await made('ears', 'fur', { fn: fur((x, y, z) => ear.value(x, y, z), 0.0018), box, h: 0.002, triangles: 1600 }),
      ]
    },
    earmuffs: async () => {
      const band: Fn = (x, y, z) => Math.max(headFn(x, y, z) - 0.0062 * S, Math.abs(z + 0.012 * S) - 0.007 * S, 1.67 * S - y)
      const pad = shapes([{ kind: 'ell', c: t(0.087, 1.672, 0.0), r: t(0.022, 0.041, 0.04), mirror: true }])
      return [
        await made('band', 'wear', { fn: band, box: headBox, triangles: 1300 }),
        await made('pads', 'trim', { fn: fur((x, y, z) => pad.value(x, y, z)), box: [t(-0.13, 1.61, -0.06), t(0.13, 1.74, 0.06)], h: 0.0022, triangles: 2600 }),
      ]
    },

    // ── The neck ───────────────────────────────────────────────────────────
    ...Object.fromEntries((['scarf', 'scarf-long'] as const).map((name) => [name, async () => {
      const long = name === 'scarf-long'
      // Wound once round the neck, knotted to one side of the front, its two ends hanging from the knot.
      const lo = 1.487 * S, hi = 1.575 * S
      const wound = await worn('scarf', 'wear', {
        thickness: (_x, y) => (0.011 + 0.008 * Math.sqrt(Math.max(0, 1 - Math.pow((y - (lo + hi) / 2) / ((hi - lo) / 2), 2)))) * S,
        region: (x, y, z) => Math.max(lo - y, y - hi, Math.hypot(x, z + 0.012 * S) - 0.105 * S),
        box: [t(0, 1.47, -0.14), t(0.14, 1.6, 0.13)], h: 0.003, triangles: 2600, symmetric: true, muscle: false,
      })
      const kx = 0.034 * S, ends = [{ x: 0.066, far: long ? 0.38 : 0.16, wide: long ? 0.036 : 0.031 }, { x: 0.0, far: long ? 0.3 : 0.115, wide: long ? 0.034 : 0.029 }]
      const slabs: { c: V3; r: V3 }[] = []
      // Clear of the chest all the way down, so they hang plumb.
      let stand = 0
      for (const e of ends) for (let d = 0; d <= e.far; d += 0.01) stand = Math.max(stand, frontAt(e.x * S, (1.48 - d) * S))
      const zk = Math.max(stand + 0.014 * S, frontAt(kx, 1.5 * S) + 0.02 * S)
      const list: Partial<Shape>[] = [{ kind: 'ell', c: [kx, 1.497 * S, zk - 0.004 * S], r: t(0.031, 0.027, 0.024), k: 0.012 * S }]
      // The knot is joined to what is wound round the neck.
      list.push({ kind: 'cone', a: [kx, 1.5 * S, zk - 0.004 * S], b: [0.02 * S, 1.52 * S, frontAt(0.02 * S, 1.52 * S)], r1: 0.024 * S, r2: 0.02 * S, k: 0.012 * S })
      const hang: Hang[] = []
      ends.forEach((e, i) => {
        const from: V3 = [e.x * S, 1.482 * S, zk + (i ? -0.004 : 0.004) * S]
        const mid = add(from, [0, -1, 0], e.far * S * 0.5)
        slabs.push({ c: mid, r: [e.wide * S, e.far * S * 0.5 + 0.012 * S, 0.0062 * S] })
        hang.push({ from, along: [0, -1, 0], over: 0.05 * S, frame: 'upperChest', within: (x, _y, z) => Math.max(Math.abs(x - mid[0]) - e.wide * S - 0.002, Math.abs(z - mid[2]) - 0.0082 * S) })
      })
      const f = shapes(list)
      /** A flat length of cloth, its corners a little rounded. */
      const slab = (b: { c: V3; r: V3 }, x: number, y: number, z: number) => {
        const round = 0.005 * S
        const dx = Math.abs(x - b.c[0]) - b.r[0] + round, dy = Math.abs(y - b.c[1]) - b.r[1] + round, dz = Math.abs(z - b.c[2]) - b.r[2] + round
        return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - round
      }
      const all: Fn = (x, y, z) => { let d = f.value(x, y, z); for (const b of slabs) d = smin(d, slab(b, x, y, z), 0.008 * S); return d }
      const tied = await made('ends', 'wear', { fn: all, box: [[-0.06 * S, (1.44 - ends[0].far) * S, zk - 0.06 * S], [0.13 * S, 1.56 * S, zk + 0.05 * S]], h: 0.0024, triangles: long ? 3400 : 2400, bone: 'upperChest', hang })
      return [wound, tied]
    }])),
    shawl: async () => [await worn('shawl', 'wear', {
      // Over the shoulders and round the neck, a point of it down the front.
      thickness: (x, y, z) => (0.0105 + 0.0025 * Math.sin((y * 0.7 + Math.abs(x) * 0.8 + z * 0.3) * (Math.PI * 2 / (0.032 * S)))) * S,
      region: (x, y, z) => Math.max(y - 1.556 * S, (1.392 - 0.085 * Math.exp(-Math.pow(x / (0.075 * S), 2)) * smooth(-0.02 * S, 0.05 * S, z)) * S - y, Math.abs(x) - 0.247 * S),
      box: [t(0, 1.28, -0.2), t(0.27, 1.58, 0.21)], triangles: 6500, symmetric: true,
    })],
    bell: async () => {
      // A ribbon round the neck with a small bell at the front.
      const ribbon = await worn('ribbon', 'wear', {
        thickness: () => 0.0048 * S, region: (x, y, z) => Math.max(1.499 * S - y, y - 1.521 * S, Math.hypot(x, z + 0.012 * S) - 0.1 * S),
        box: [t(0, 1.48, -0.13), t(0.13, 1.54, 0.12)], h: 0.0026, triangles: 1100, symmetric: true, muscle: false,
      })
      const zf = frontAt(0, 1.49 * S), at: V3 = [0, 1.486 * S, zf + 0.017 * S]
      const bell = shapes([
        { kind: 'ell', c: at, r: t(0.0175, 0.0175, 0.0175) },
        { kind: 'ell', c: add(at, [0, 1, -0.3], 0.019 * S), r: t(0.006, 0.008, 0.006), k: 0.004 * S },
        { kind: 'ell', c: add(at, [0, -1, 0.35], 0.013 * S), r: t(0.012, 0.0035, 0.0035), sub: true, k: 0.002 * S },
      ])
      return [ribbon, await made('bell', 'gold', { fn: (x, y, z) => bell.value(x, y, z), box: [add(at, [-1, -1, -1], 0.035 * S), add(at, [1, 1, 1], 0.035 * S)], h: 0.0014, triangles: 1300, as: [0, 1.505 * S, zf] })]
    },

    // ── The body ───────────────────────────────────────────────────────────
    sweater: async () => {
      const waist = (F ? 1.05 : 1.032) * S, cuff = J.handL[0] - 0.03 * S, collar = 1.538 * S
      return [await worn('sweater', 'wear', {
        // Thick knit, ribbed at the hem, the cuffs and the collar.
        thickness: (x, y) => (0.0088 + 0.003 * Math.max(smooth(waist + 0.022 * S, waist + 0.016 * S, y), smooth(cuff - 0.04 * S, cuff - 0.034 * S, Math.abs(x)), smooth(collar - 0.026 * S, collar - 0.02 * S, y) * smooth(0.11 * S, 0.09 * S, Math.abs(x)))) * S,
        region: (x, y) => Math.max(waist - 0.016 * S - y, y - collar - 0.9 * Math.max(0, Math.abs(x) - 0.085 * S), Math.abs(x) - cuff),
        box: [[0, waist - 0.04 * S, -0.22 * S], [cuff + 0.02 * S, collar + 0.1 * S, 0.24 * S]], triangles: 15000, symmetric: true,
      })]
    },
    ...Object.fromEntries((['gloves', 'mittens'] as const).map((name) => [name, async () => {
      const mitt = name === 'mittens', wrist = J.handL[0]
      const from = wrist - 0.058 * S
      const box: [V3, V3] = [[from - 0.012 * S, J.handL[1] - 0.06 * S, J.handL[2] - 0.085 * S], [sk.tips.fingertipL[0] + 0.03 * S, J.handL[1] + 0.05 * S, J.handL[2] + 0.11 * S]]
      const left = await worn(name, 'wear', {
        on: bodyFn,
        // A glove follows every finger. A mitten is thick enough that the four fingers become one.
        thickness: (x) => ((mitt ? 0.0058 + 0.0042 * smooth(wrist + 0.07 * S, wrist + 0.1 * S, x) : 0.0027) + (mitt ? 0 : 0.0026 * smooth(wrist - 0.022 * S, wrist - 0.028 * S, x))) * S,
        region: (x) => (mitt ? wrist - 0.03 * S : from) - x,
        box, h: mitt ? 0.0024 : 0.0017, triangles: mitt ? 3600 : 5600, muscle: false,
      })
      const out = [join(name, 'wear', [left, otherSide(left)])]
      if (mitt) {
        const cuffL = await worn('cuff', 'trim', {
          on: fur(bodyFn, 0.003), thickness: () => 0.0125 * S, region: (x) => Math.max(from - x, x - (wrist - 0.022 * S)),
          box: [box[0], [wrist, box[1][1], box[1][2]]], h: 0.0024, triangles: 1500, muscle: false,
        })
        out.push(join('cuffs', 'trim', [cuffL, otherSide(cuffL)]))
      }
      return out
    }])),

    // ── The legs and feet ──────────────────────────────────────────────────
    'leg-warmers': async () => {
      const lo = J.footL[1] + 0.03 * S, hi = J.lowerLegL[1] - 0.085 * S
      return [await worn('leg-warmers', 'wear', {
        // Loose knit: it lies in folds, more of them towards the ankle.
        thickness: (_x, y) => (0.0092 + (0.0014 + 0.0022 * smooth(hi, lo, y)) * Math.sin(y * (Math.PI * 2 / (0.021 * S))) + 0.003 * smooth(lo + 0.1 * S, lo, y)) * S,
        region: (_x, y) => Math.max(lo - y, y - hi),
        box: [[0, lo - 0.02 * S, -0.13 * S], [0.22 * S, hi + 0.02 * S, 0.1 * S]], h: 0.003, triangles: 5200, symmetric: true,
      })]
    },
    socks: async () => {
      const hi = J.footL[1] + 0.2 * S
      return [await worn('socks', 'wear', {
        on: bodyFn,
        // Over the foot and half way up the shin, the toes together inside it, a rib at the top.
        thickness: (_x, y, z) => (0.003 + 0.0034 * smooth(0.1 * S, 0.14 * S, z) * smooth(0.06 * S, 0.035 * S, y) + 0.002 * smooth(hi - 0.03 * S, hi - 0.024 * S, y)) * S,
        region: (_x, y) => y - hi,
        box: [[0, -0.02 * S, -0.11 * S], [0.22 * S, hi + 0.02 * S, 0.24 * S]], h: 0.0026, triangles: 6500, symmetric: true,
      })]
    },
    boots: async () => {
      const hi = J.footL[1] + 0.15 * S
      const box: [V3, V3] = [[0, -0.02 * S, -0.12 * S], [0.23 * S, hi + 0.04 * S, 0.26 * S]]
      const flat: Fn = (_x, y) => -0.004 * S - y
      const shaft = await worn('boots', 'wear', {
        on: (x, y, z) => Math.max(plainFn(x, y, z), flat(x, y, z) - 0.0085 * S), thickness: (_x, y) => (0.0058 + 0.0034 * smooth(J.footL[1] + 0.07 * S, J.footL[1] + 0.03 * S, y)) * S, region: (_x, y) => y - hi,
        box, h: 0.003, triangles: 6000, symmetric: true, muscle: false,
      })
      const sole = await worn('soles', 'dark', {
        on: (x, y, z) => Math.max(plainFn(x, y, z), flat(x, y, z) - 0.014 * S), thickness: () => 0.014 * S, region: (_x, y) => y - 0.015 * S,
        box: [box[0], [box[1][0], 0.03 * S, box[1][2]]], h: 0.003, triangles: 1800, symmetric: true, muscle: false,
      })
      const cuff = await worn('cuffs', 'trim', {
        on: fur(plainFn, 0.0032), thickness: () => 0.0155 * S, region: (_x, y) => Math.max(hi - 0.042 * S - y, y - hi - 0.006 * S),
        box: [[0, hi - 0.07 * S, box[0][2]], [box[1][0], hi + 0.04 * S, 0.12 * S]], h: 0.0028, triangles: 2600, symmetric: true, muscle: false,
      })
      return [shaft, sole, cuff]
    },

    // ── Small things ───────────────────────────────────────────────────────
    snowflake: async () => {
      // A snowflake of ice pinned to the waistband, to one side.
      const waist = (F ? 1.05 : 1.032) * S, x0 = 0.072 * S, y0 = waist - 0.02 * S
      const zf = frontAt(x0, y0) + 0.0095 * S
      const list: Partial<Shape>[] = [{ kind: 'ell', c: [x0, y0, zf], r: t(0.0048, 0.0048, 0.0032) }]
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, dir: V3 = [Math.sin(a), Math.cos(a), 0], side: V3 = [Math.cos(a), -Math.sin(a), 0]
        const tip = add([x0, y0, zf], dir, 0.019 * S)
        list.push({ kind: 'cone', a: [x0, y0, zf], b: tip, r1: 0.0024 * S, r2: 0.0014 * S, k: 0.0015 * S })
        const mid = add([x0, y0, zf], dir, 0.011 * S)
        for (const s of [-1, 1]) list.push({ kind: 'cone', a: mid, b: add(add(mid, dir, 0.006 * S), side, s * 0.0055 * S), r1: 0.0017 * S, r2: 0.001 * S, k: 0.001 * S })
      }
      const f = shapes(list)
      return [await made('snowflake', 'ice', { fn: (x, y, z) => f.value(x, y, z), box: [[x0 - 0.03 * S, y0 - 0.03 * S, zf - 0.012 * S], [x0 + 0.03 * S, y0 + 0.03 * S, zf + 0.012 * S]], h: 0.0009, triangles: 2200, as: [x0, y0, zf - 0.0095 * S] })]
    },
    ornament: async () => {
      // A knitted band on one wrist, a glass ball hung from it.
      const wrist = J.handL[0], a = wrist - 0.062 * S, b = wrist - 0.034 * S
      const band = await worn('band', 'wear', {
        on: bodyFn, thickness: () => 0.0052 * S, region: (x) => Math.max(a - x, x - b),
        box: [[a - 0.01 * S, J.handL[1] - 0.06 * S, J.handL[2] - 0.06 * S], [b + 0.01 * S, J.handL[1] + 0.06 * S, J.handL[2] + 0.06 * S]], h: 0.002, triangles: 900, muscle: false,
      })
      const cx = (a + b) / 2
      let under = J.handL[1]
      while (bodyFn(cx, under, J.handL[2]) < 0) under -= 0.001
      const at: V3 = [cx, under - 0.0052 * S - 0.019 * S, J.handL[2]]
      const ball = shapes([
        { kind: 'ell', c: at, r: t(0.0145, 0.0145, 0.0145) },
        { kind: 'cone', a: add(at, [0, 1, 0], 0.012 * S), b: add(at, [0, 1, 0], 0.021 * S), r1: 0.0042 * S, r2: 0.0036 * S, k: 0.002 * S },
      ])
      return [band, await made('ball', 'glass', { fn: (x, y, z) => ball.value(x, y, z), box: [add(at, [-1, -1, -1], 0.03 * S), add(at, [1, 1, 1], 0.03 * S)], h: 0.0013, triangles: 1100, as: [cx, under, J.handL[2]] })]
    },
  }

  const dir = resolve(import.meta.dirname, '../../public/characters/wear')
  mkdirSync(dir, { recursive: true })
  for (const [name, make] of Object.entries(items)) {
    if (only.length && !only.includes(name)) continue
    const t0 = Date.now()
    const parts = (await make()) as Part[]
    const glb = writeGlb(sk, parts, { character: id, wear: name, height: sk.height, scale: S, channels: CHANNELS, generator: 2 })
    writeFileSync(resolve(dir, `${name}-${id}${draft ? '.draft' : ''}.glb`), glb)
    console.log(`${id} ${name.padEnd(12)} ${String(parts.reduce((s, p) => s + p.idx.length / 3, 0)).padStart(6)} triangles in ${parts.map((p) => p.name).join(', ')}, ${(glb.length / 1e3).toFixed(0)} kB, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  }
}

const KNOWN = ['beanie', 'beanie-pom', 'santa', 'santa-long', 'crown', 'antlers', 'earmuffs', 'scarf', 'scarf-long', 'shawl', 'bell', 'sweater', 'gloves', 'mittens', 'leg-warmers', 'socks', 'boots', 'snowflake', 'ornament']
const only = args.filter((a) => KNOWN.includes(a))
for (const id of who) await build(id, only)
