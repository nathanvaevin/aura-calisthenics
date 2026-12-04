/**
 * Handstand World 2.0, a design exploration (the owner's second brief for the skill tree, 2026-12-04; VISUALS.md §16).
 *
 * The first world hung its stones in an empty sky. This one puts the same stones, from the same data
 * (`src/domain/world.ts`), on one great floating mountain: each branch of the discipline is a district on its flank
 * with a look of its own (a garden of lanterns, a training wall, a way of gates, a pavilion, a spire), each skill a
 * terrace in its district, each prerequisite a path over the rock. Woods low down, bare rock and snow high up, water
 * falling from it into a sea of cloud, birds going round. What is not yet in reach is in cloud, which lifts as the
 * athlete gets there. The camera goes all the way round the mountain and up and down it, and comes in close.
 *
 * A terrace's place is worked out, not chosen: how far round by its chain, how high by its rating, how far out by the
 * mountain's own shape there. Nothing here names a skill.
 *
 * A separate thing from the first world (`../world/`), which it leaves as it was. This file brings in the 3D engine:
 * load it lazily.
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry,
  DirectionalLight, DodecahedronGeometry, DoubleSide, Float32BufferAttribute, FogExp2, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, OctahedronGeometry, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points, PointsMaterial, Quaternion, Scene, ShaderMaterial,
  SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Spot, SpotState, World, WorldState } from '@/domain/world'
import type { SkillStatuses } from '@/domain/scoring/skills'
import type { Actor } from '../character'
import { stand } from '../motions/stand'
import { emptyPose } from '../rig'
import type { WorldSkin } from '../world/skins'

const rnd = (seed: number) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const seedOf = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h) }
const hash2 = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) }
function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t: number) => t * t * (3 - 2 * t), u = f(x - xi), v = f(y - yi)
  return (hash2(xi, yi) * (1 - u) + hash2(xi + 1, yi) * u) * (1 - v) + (hash2(xi, yi + 1) * (1 - u) + hash2(xi + 1, yi + 1) * u) * v
}

/** What a district is built of. A chain takes the next in turn, so a discipline with more chains than kinds goes round again. */
export const DISTRICTS = ['garden', 'wall', 'gate', 'pavilion', 'spire'] as const
export type District = (typeof DISTRICTS)[number]

/** How far round the mountain the chains are spread, either side of its front (radians). */
const SPREAD = 2.05

/** A piece of something built: a plain shape, moved into place and given one colour. */
function piece(g: BufferGeometry, colour: string, at: [number, number, number], turn: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) {
  const out = g.index ? g.toNonIndexed() : g.clone()
  const o = new Object3D()
  o.position.set(...at); o.rotation.set(...turn); o.scale.set(...scale); o.updateMatrix()
  out.applyMatrix4(o.matrix)
  const c = new Color(colour), n = out.getAttribute('position').count, col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
  out.setAttribute('color', new BufferAttribute(col, 3))
  out.deleteAttribute('uv')
  return out
}
const built = (parts: BufferGeometry[]) => { const g = mergeGeometries(parts)!; g.computeVertexNormals(); parts.forEach((p) => p.dispose()); return g }

/** What stands on a terrace, by its district. Built facing out from the mountain (+z), its foot at the terrace's top. */
function prop(kind: District, big: boolean): BufferGeometry {
  const s = big ? 1.25 : 1, box = new BoxGeometry(1, 1, 1), cyl = new CylinderGeometry(1, 1, 1, 7), cone = new ConeGeometry(1, 1, 4)
  const stone = '#8d8494', dark = '#5a5266', wood = '#7a5238', roof = '#3c3550', pale = '#c9c2cf'
  switch (kind) {
    case 'garden': return built([
      // A stone lantern, and two stones set beside it.
      piece(cyl, dark, [-0.3, 0.04, -0.1], [0, 0, 0], [0.09 * s, 0.08, 0.09 * s]),
      piece(cyl, stone, [-0.3, 0.2, -0.1], [0, 0, 0], [0.035 * s, 0.26, 0.035 * s]),
      piece(box, pale, [-0.3, 0.4 * s, -0.1], [0, 0.6, 0], [0.13 * s, 0.12 * s, 0.13 * s]),
      piece(cone, dark, [-0.3, 0.52 * s, -0.1], [0, 0.6, 0], [0.16 * s, 0.1 * s, 0.16 * s]),
      piece(new DodecahedronGeometry(1, 0), stone, [0.28, 0.07, -0.18], [0.4, 0.3, 0], [0.12, 0.09, 0.1]),
      piece(new DodecahedronGeometry(1, 0), dark, [0.36, 0.04, 0.05], [0.1, 1.3, 0], [0.07, 0.05, 0.07]),
    ])
    case 'wall': return built([
      // A wall to train against: stone, capped, a little worn at one end.
      piece(box, stone, [0, 0.36 * s, -0.3], [0, 0, 0], [0.86 * s, 0.72 * s, 0.09]),
      piece(box, dark, [0, 0.74 * s, -0.3], [0, 0, 0], [0.92 * s, 0.05, 0.13]),
      piece(box, dark, [-0.36 * s, 0.1, -0.3], [0, 0, 0], [0.12, 0.2, 0.12]),
      piece(box, dark, [0.36 * s, 0.1, -0.3], [0, 0, 0], [0.12, 0.2, 0.12]),
    ])
    case 'gate': return built([
      // A gate on the way up: two posts, a beam across, a lesser beam under it.
      piece(cyl, wood, [-0.3 * s, 0.34 * s, -0.22], [0, 0, 0], [0.04, 0.68 * s, 0.04]),
      piece(cyl, wood, [0.3 * s, 0.34 * s, -0.22], [0, 0, 0], [0.04, 0.68 * s, 0.04]),
      piece(box, roof, [0, 0.7 * s, -0.22], [0, 0, 0], [0.84 * s, 0.055, 0.09]),
      piece(box, wood, [0, 0.58 * s, -0.22], [0, 0, 0], [0.66 * s, 0.035, 0.05]),
    ])
    case 'pavilion': return built([
      // A roof on four posts over a wooden floor.
      piece(box, wood, [0, 0.03, -0.05], [0, 0, 0], [0.62 * s, 0.05, 0.5 * s]),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => piece(cyl, wood, [x * 0.27 * s, 0.26 * s, -0.05 + z * 0.21 * s], [0, 0, 0], [0.022, 0.46 * s, 0.022]))),
      piece(cone, roof, [0, 0.6 * s, -0.05], [0, Math.PI / 4, 0], [0.56 * s, 0.24 * s, 0.56 * s]),
      piece(cone, roof, [0, 0.76 * s, -0.05], [0, Math.PI / 4, 0], [0.2 * s, 0.14 * s, 0.2 * s]),
    ])
    default: return built([
      // A spire of pale stone on a foot of dark.
      piece(cyl, dark, [0, 0.05, -0.2], [0, 0, 0], [0.16 * s, 0.1, 0.16 * s]),
      piece(new CylinderGeometry(0.4, 1, 1, 5), pale, [0, 0.52 * s, -0.2], [0, 0.3, 0], [0.085 * s, 0.86 * s, 0.085 * s]),
      piece(new ConeGeometry(1, 1, 5), pale, [0, 1.02 * s, -0.2], [0, 0.3, 0], [0.036 * s, 0.16 * s, 0.036 * s]),
    ])
  }
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
  return t
}
function cloudTexture(seed: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  for (let i = 0; i < 10; i++) {
    const cx = 44 + rnd(seed + i) * 168, cy = 56 + rnd(seed + i * 3) * 26, r = 26 + rnd(seed + i * 5) * 36
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 256, 128)
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
  return t
}

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.3 + noise(p * 4.1 + 3.3) * 0.2; }
`
const SKY_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uLow[3], uHigh[3], uGlow;
  uniform float uAlt, uYaw, uTime, uStars, uAspect;
  varying vec2 vP;
  ${NOISE}
  float farIsland(vec2 q, float seed) {
    vec2 c = floor(q), f = fract(q) - 0.5;
    float there = step(0.62, hash(c + seed));
    f.x += (hash(c + seed + 3.0) - 0.5) * 0.4; f.y += (hash(c + seed + 5.0) - 0.5) * 0.4;
    float w = 0.16 + 0.14 * hash(c + seed + 7.0);
    float under = -f.y / (w * 1.5);
    return there * step(0.0, -f.y + 0.012) * step(abs(f.x), w * (1.0 - clamp(under, 0.0, 1.0) * (0.9 + 0.2 * noise(f * 30.0)))) * step(under, 1.0);
  }
  void main() {
    vec2 uv = vP * vec2(uAspect, 1.0);
    float h = vP.y * 0.5 + 0.5;
    vec3 low = mix(mix(uLow[0], uLow[1], smoothstep(0.0, 0.55, h)), uLow[2], smoothstep(0.4, 1.0, h));
    vec3 high = mix(mix(uHigh[0], uHigh[1], smoothstep(0.0, 0.55, h)), uHigh[2], smoothstep(0.4, 1.0, h));
    vec3 col = mix(low, high, uAlt);
    // The sun is down in one direction: turning the mountain turns towards it and away.
    float toSun = 0.5 + 0.5 * cos(uYaw + 0.6);
    vec2 sun = uv - vec2(sin(uYaw + 0.6) * 0.9, -0.5 - uAlt * 1.3);
    col += uGlow * exp(-dot(sun, sun) * 1.4) * (0.9 - 0.6 * uAlt) * (0.35 + 0.65 * toSun);
    float band = fbm(vec2(uv.x * 1.3 + uYaw * 1.6 + uTime * 0.008, uv.y * 4.0 + uAlt * 5.0));
    col = mix(col, mix(uGlow, vec3(1.0), 0.4), smoothstep(0.55, 0.85, band) * 0.18 * (1.0 - uAlt * 0.7));
    vec2 sp = (uv + vec2(uYaw * 0.9, uAlt * 0.6)) * 26.0, cell = floor(sp);
    vec2 off = fract(sp) - 0.5 - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7;
    float star = smoothstep(0.12, 0.0, length(off)) * step(0.82, hash(cell)) * (0.6 + 0.4 * sin(uTime * (0.8 + 2.0 * hash(cell + 3.0)) + hash(cell + 5.0) * 6.28));
    float night = smoothstep(0.15, 0.85, uAlt + h * 0.45) * uStars;
    col += vec3(1.0, 0.96, 0.9) * star * night;
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      vec2 q = vec2(uv.x * (1.3 + 0.7 * k) + uYaw * (1.6 + 1.2 * k) + k * 3.7, uv.y * (1.3 + 0.7 * k) + uAlt * (2.2 + 2.6 * k) + k * 1.3);
      float isl = farIsland(q, 11.0 + k * 17.0);
      col = mix(col, mix(col * 0.55, uGlow * 0.35, 0.25 * (1.0 - uAlt)), isl * (0.34 + 0.22 * k));
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`
/** The sea of cloud the mountain floats over: it goes past slowly, and thins away towards its edge. */
const SEA_FRAG = /* glsl */ `
  uniform vec3 uLit, uShade; uniform float uTime;
  varying vec2 vAt;
  ${NOISE}
  void main() {
    float cl = fbm(vAt * 0.07 + vec2(uTime * 0.012, 0.0)) * 0.6 + fbm(vAt * 0.19 - vec2(0.0, uTime * 0.02)) * 0.4;
    float body = smoothstep(0.26, 0.7, cl);
    float edge = 1.0 - smoothstep(26.0, 52.0, length(vAt));
    gl_FragColor = vec4(mix(uShade, uLit, body), (0.55 + 0.45 * body) * edge);
    #include <colorspace_fragment>
  }
`
/** Water falling: streaks going down, breaking up towards the bottom. */
const FALL_FRAG = /* glsl */ `
  uniform float uTime; uniform vec3 uColour;
  varying vec2 vUv;
  ${NOISE}
  void main() {
    float streak = noise(vec2(vUv.x * 9.0, vUv.y * 5.0 + uTime * 1.7)) * 0.6 + noise(vec2(vUv.x * 22.0, vUv.y * 13.0 + uTime * 2.6)) * 0.4;
    float across = 1.0 - pow(abs(vUv.x - 0.5) * 2.0, 2.0);
    float a = smoothstep(0.3, 0.72, streak) * across * smoothstep(0.0, 0.1, vUv.y) * (0.35 + 0.65 * vUv.y);
    gl_FragColor = vec4(mix(uColour, vec3(1.0), streak * 0.6), a * 0.85);
    #include <colorspace_fragment>
  }
`
const PATH_FRAG = /* glsl */ `
  uniform vec3 uColour; uniform float uState, uTime, uSeen;
  varying vec2 vUv;
  void main() {
    // Stepping stones up the rock. Reached, they are alight; open, light walks up them; not yet, they are bare stone.
    float stone = step(0.28, fract(vUv.x * 34.0));
    float walk = smoothstep(0.3, 0.5, fract(vUv.x * 3.0 - uTime * 0.5)) * (1.0 - smoothstep(0.5, 0.8, fract(vUv.x * 3.0 - uTime * 0.5)));
    vec3 bare = vec3(0.36, 0.33, 0.4);
    vec3 c = uState > 1.5 ? mix(uColour, vec3(1.0), 0.45) * 1.25 : uState > 0.5 ? mix(bare, mix(uColour, vec3(1.0), 0.5) * 1.3, walk) : bare * 0.8;
    gl_FragColor = vec4(c, stone * uSeen);
    #include <colorspace_fragment>
  }
`
const BEAM_FRAG = /* glsl */ `
  uniform vec3 uColour; uniform float uTime, uPower;
  varying vec2 vUv;
  void main() {
    float a = pow(1.0 - vUv.y, 1.6) * (0.55 + 0.25 * sin(uTime * 2.0 - vUv.y * 9.0)) * uPower;
    gl_FragColor = vec4(mix(uColour, vec3(1.0), 0.4 * (1.0 - vUv.y)), a);
    #include <colorspace_fragment>
  }
`
const UV_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'

interface Station {
  spot: Spot
  /** How far round the mountain it is, and where it stands. */
  angle: number
  at: Vector3
  out: Vector3
  group: Group
  ledge: Mesh<BufferGeometry, MeshStandardMaterial>
  built: Mesh<BufferGeometry, MeshStandardMaterial>
  lamp: Mesh<OctahedronGeometry, MeshBasicMaterial>
  glow: Mesh<PlaneGeometry, MeshBasicMaterial>
  ring: Mesh<TorusGeometry, MeshBasicMaterial>
  arc: Mesh<TorusGeometry, MeshBasicMaterial>
  beam: Mesh<CylinderGeometry, ShaderMaterial>
  veil: Mesh<PlaneGeometry, MeshBasicMaterial>
  state: SpotState
  seen: number
  radius: number
}

export class PeakScene {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(48, 1, 0.1, 200)
  /** Where the camera is and where it is going: how far round, how high, and how near (0 the whole flank, 1 a district, above that an arrival). */
  readonly view = { round: 0, y: 0, near: 0 }
  private readonly aim = { round: 0, y: 0, near: 0 }
  private readonly stations = new Map<string, Station>()
  private readonly paths: { mesh: Mesh<TubeGeometry, ShaderMaterial>; from: string; to: string }[] = []
  private readonly sky: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly sea: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly falls: Mesh<PlaneGeometry, ShaderMaterial>[] = []
  private readonly puffs: { mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; angle: number; far: number; y: number; speed: number }[] = []
  private readonly birds: { group: Group; wings: Mesh[]; angle: number; far: number; y: number; speed: number }[] = []
  private readonly motes: Points
  private readonly underglow: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly glowMap = glowTexture()
  private hero: Actor | null = null
  /** The stone the character stands on, when that is not where the athlete has got to (it has gone ahead to a place being entered). */
  private heroAt: string | null = null
  private readonly pose = emptyPose()
  private state: WorldState | null = null
  private time = 0
  private size = { w: 1, h: 1 }
  private readonly colour: Color
  private readonly top: number

  /** How wide the mountain is at a height. */
  private girth(y: number) { const u = Math.max(0, Math.min(1, (y + 1.5) / (this.top + 1.5))); return 0.55 + 5.3 * Math.pow(1 - u, 0.72) }
  /** Its surface, a way round and a height: the girth there, roughened into ridges and gullies. */
  private rock(angle: number, y: number) { return this.girth(y) * (0.86 + 0.2 * noise(angle * 1.9 + 3, y * 0.24) + 0.1 * noise(angle * 5.3, y * 0.7 + 9) + 0.05 * noise(angle * 13, y * 1.9)) }
  private onRock(angle: number, y: number, off = 0) { const r = this.rock(angle, y) + off; return new Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r) }

  constructor(canvas: HTMLCanvasElement, readonly world: World, private readonly skin: WorldSkin, colour: string, foreign: (discipline: string) => string) {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.outputColorSpace = SRGBColorSpace
    this.renderer = renderer
    this.colour = new Color(colour)
    this.top = world.height + 3.4
    const scene = this.scene
    scene.fog = new FogExp2(new Color(skin.mist).getHex(), 0.016)
    const pmrem = new PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.3
    pmrem.dispose()
    const sun = new DirectionalLight(skin.key, 2.5)
    sun.position.set(-7, 6, 9)
    scene.add(sun, new HemisphereLight(skin.ambient[0], skin.ambient[1], 0.9))
    const plane = new PlaneGeometry(1, 1)

    this.sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      depthTest: false, depthWrite: false, fog: false,
      uniforms: {
        uLow: { value: skin.low.map((c) => new Color(c)) }, uHigh: { value: skin.high.map((c) => new Color(c)) }, uGlow: { value: new Color(skin.glow) },
        uAlt: { value: 0 }, uYaw: { value: 0 }, uTime: { value: 0 }, uStars: { value: skin.stars }, uAspect: { value: 1 },
      },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }', fragmentShader: SKY_FRAG,
    }))
    this.sky.frustumCulled = false; this.sky.renderOrder = -100
    scene.add(this.sky)

    // ── The mountain: rock in rings from its point underneath to its summit, grass low, snow high ──
    {
      const N = 60, pos: number[] = [], col: number[] = []
      const grass = new Color(skin.top[0]), moss = new Color(skin.top[1]), rockA = new Color(skin.rock[0]), rockB = new Color(skin.rock[1]), snow = new Color('#efe9f6')
      const ys: number[] = []
      for (let y = -8; y < -1.5; y += 0.8) ys.push(y)
      for (let y = -1.5; y <= this.top; y += 0.5) ys.push(y)
      ys.push(this.top + 0.5)
      const at = (i: number, j: number) => {
        const a = (i / N) * Math.PI * 2, y = ys[j]
        // Underneath, the rock draws in to a point; at the very top it closes.
        const under = y < -1.5 ? Math.pow(Math.max(0, (y + 8.4) / 6.9), 1.5) : 1
        const r = j === ys.length - 1 ? 0.02 : this.rock(a, Math.max(y, -1.5)) * under
        return new Vector3(Math.sin(a) * r, y, Math.cos(a) * r)
      }
      const ease = (lo: number, hi: number, v: number) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t) }
      // Each corner has its own colour, so the faces shade into one another: meadow lying in the rock in broad patches, not a chequer.
      const tone = (p: Vector3) => {
        const a = Math.atan2(p.x, p.z), u = (p.y + 1.5) / (this.top + 1.5), grain = noise(a * 9 + 1, p.y * 1.3), patch = noise(a * 2.4, p.y * 0.36 + 4)
        if (p.y < -1.5) return rockB.clone().lerp(rockA, 0.25 * grain).multiplyScalar(0.7 + 0.3 * (p.y + 8) / 6.5)
        const c = rockA.clone().lerp(rockB, 0.25 + 0.5 * grain)
        // Green where it is low and the rock is not too steep to hold it; snow from four fifths of the way up.
        c.lerp(moss.clone().lerp(grass, grain), 0.9 * ease(0.4, 0.56, patch - u * 0.42 + 0.14) * (1 - ease(0.5, 0.66, u)))
        c.lerp(snow, ease(0.72, 0.86, u + 0.08 * patch))
        return c
      }
      for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1)
        for (const [p, q, r] of [[a, b, c], [b, d, c]] as const) for (const v of [p, q, r]) { pos.push(v.x, v.y, v.z); const k = tone(v); col.push(k.r, k.g, k.b) }
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.computeVertexNormals()
      scene.add(new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 })))
    }

    // ── Woods on its lower slopes, and boulders ──
    {
      const tree = built([
        piece(new CylinderGeometry(1, 1, 1, 5), '#4a3628', [0, 0.1, 0], [0, 0, 0], [0.03, 0.2, 0.03]),
        piece(new ConeGeometry(1, 1, 6), '#ffffff', [0, 0.36, 0], [0, 0, 0], [0.16, 0.34, 0.16]),
        piece(new ConeGeometry(1, 1, 6), '#ffffff', [0, 0.58, 0], [0, 0.5, 0], [0.11, 0.28, 0.11]),
      ])
      const count = 190, woods = new InstancedMesh(tree, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), count)
      const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0), dark = new Color(skin.top[1]).multiplyScalar(0.62), light = new Color(skin.top[0]).multiplyScalar(0.8)
      const taken = world.spots.map((p) => ({ a: (p.x / world.half) * SPREAD, y: p.y }))
      let n = 0
      for (let i = 0; i < count * 4 && n < count; i++) {
        const a = rnd(i * 1.7) * Math.PI * 2, y = -1.2 + Math.pow(rnd(i * 3.3), 1.5) * (this.top * 0.6)
        if (noise(a * 2.4, y * 0.36 + 4) - ((y + 1.5) / (this.top + 1.5)) * 0.42 + 0.14 < 0.44 || taken.some((s) => Math.abs(s.y - y) < 0.7 && Math.abs(Math.atan2(Math.sin(s.a - a), Math.cos(s.a - a))) * this.girth(y) < 0.8)) continue
        const p = this.onRock(a, y, -0.06), size = 0.8 + rnd(i * 5.1) * 0.9
        m.compose(p, q.setFromAxisAngle(up, rnd(i) * 6), new Vector3(size, size * (0.9 + rnd(i * 7) * 0.5), size))
        woods.setMatrixAt(n, m); woods.setColorAt(n, dark.clone().lerp(light, rnd(i * 9.7))); n++
      }
      woods.count = n
      scene.add(woods)
      const boulders = new InstancedMesh(new DodecahedronGeometry(1, 0), new MeshStandardMaterial({ color: skin.rock[0], flatShading: true, roughness: 1 }), 46)
      for (let i = 0; i < 46; i++) {
        const a = rnd(i * 2.9 + 40) * Math.PI * 2, y = -1 + rnd(i * 4.1 + 40) * this.top * 0.9, size = 0.1 + rnd(i * 6.3) * 0.22
        m.compose(this.onRock(a, y, -0.04), q.setFromAxisAngle(up, rnd(i) * 6), new Vector3(size, size * 0.8, size))
        boulders.setMatrixAt(i, m)
      }
      scene.add(boulders)
    }

    // ── The terraces: one for each skill, in its chain's district, at its rating's height ──
    const kinds = new Map<string, BufferGeometry>()
    world.islands.forEach((island, at) => {
      const kind = DISTRICTS[at % DISTRICTS.length]
      for (const id of island.spots) {
        const spot = world.byId[id], seed = seedOf(id), radius = spot.landmark ? 0.62 : 0.5
        const angle = (spot.x / world.half) * SPREAD
        const out = new Vector3(Math.sin(angle), 0, Math.cos(angle))
        const foot = this.onRock(angle, spot.y, radius * 0.42)
        const group = new Group()
        group.position.copy(foot)
        group.rotation.y = angle
        // The terrace itself: a slab of stone standing out from the rock, held up from below.
        const slab = built([
          piece(new CylinderGeometry(1, 0.9, 1, 9), '#a79fae', [0, -0.06, 0], [0, rnd(seed) * 3, 0], [radius, 0.12, radius]),
          piece(new CylinderGeometry(0.92, 0.12, 1, 7), '#5d5468', [0, -0.12 - radius * 0.55, -radius * 0.25], [0.18, rnd(seed + 2) * 3, 0], [radius * 0.9, radius * 1.1, radius * 0.9]),
        ])
        const ledge = new Mesh(slab, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }))
        const key = `${kind}${spot.landmark ? 'L' : 'S'}`
        if (!kinds.has(key)) kinds.set(key, prop(kind, spot.landmark))
        const builtOn = new Mesh(kinds.get(key)!, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }))
        // Its light: what burns in the lantern, hangs in the gate, stands on the spire.
        const lampAt: Record<District, [number, number, number]> = { garden: [-0.3, 0.4, -0.1], wall: [0, 0.92, -0.3], gate: [0, 0.46, -0.22], pavilion: [0, 0.3, -0.05], spire: [0, 1.22, -0.2] }
        const s = spot.landmark ? 1.25 : 1
        const lamp = new Mesh(new OctahedronGeometry(1, 0), new MeshBasicMaterial({ color: this.colour.clone().lerp(new Color('#ffffff'), 0.55), fog: false }))
        lamp.position.set(lampAt[kind][0], lampAt[kind][1] * s, lampAt[kind][2])
        lamp.scale.set(0.05, 0.085, 0.05)
        const glow = new Mesh(plane, new MeshBasicMaterial({ map: this.glowMap, color: this.colour, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))
        const ring = new Mesh(new TorusGeometry(radius * 0.8, 0.014, 6, 40), new MeshBasicMaterial({ color: this.colour, transparent: true, fog: false }))
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.03
        const arc = new Mesh(new TorusGeometry(radius * 0.8, 0.03, 6, 40, 0.001), new MeshBasicMaterial({ color: this.colour.clone().lerp(new Color('#ffffff'), 0.35), fog: false }))
        arc.rotation.x = Math.PI / 2; arc.position.y = 0.035
        const beam = new Mesh(new CylinderGeometry(0.02, 0.13, 3.6, 12, 1, true), new ShaderMaterial({
          transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: DoubleSide,
          uniforms: { uColour: { value: new Color(skin.goal) }, uTime: { value: 0 }, uPower: { value: 1 } }, vertexShader: UV_VERT, fragmentShader: BEAM_FRAG,
        }))
        beam.position.set(0, 1.8, 0.1)
        group.add(ledge, builtOn, lamp, glow, ring, arc, beam)
        scene.add(group)
        // Cloud lying over what is not yet in reach.
        const veil = new Mesh(plane, new MeshBasicMaterial({ map: cloudTexture(seed % 97), color: skin.cloud, transparent: true, opacity: 0, depthWrite: false, fog: false }))
        veil.position.copy(foot).addScaledVector(out, 0.75).setY(foot.y + 0.35)
        veil.scale.set(3.4, 1.9, 1)
        veil.renderOrder = 4
        scene.add(veil)
        this.stations.set(id, { spot, angle, at: foot, out, group, ledge, built: builtOn, lamp, glow, ring, arc, beam, veil, state: 'locked', seen: 0, radius })
      }
    })

    // ── The paths: stepping stones over the rock from each terrace to the next ──
    for (const b of world.bridges) {
      const to = this.stations.get(b.to)!
      const from = b.abroad ? null : this.stations.get(b.from)!
      const a0 = from ? from.angle : to.angle + Math.sign(to.angle || 1) * 0.9, y0 = from ? from.spot.y : to.spot.y - 1.6
      const pts: Vector3[] = []
      for (let i = 0; i <= 14; i++) {
        const t = i / 14, e = t * t * (3 - 2 * t)
        pts.push(this.onRock(a0 + (to.angle - a0) * t, y0 + (to.spot.y - y0) * e, 0.09))
      }
      pts[pts.length - 1] = to.at.clone().addScaledVector(to.out, -to.radius * 0.5)
      if (from) pts[0] = from.at.clone().addScaledVector(from.out, -from.radius * 0.5)
      const mesh = new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 60, 0.045, 5), new ShaderMaterial({
        transparent: true, fog: false,
        uniforms: { uColour: { value: b.abroad ? new Color(foreign(b.abroad)) : this.colour }, uState: { value: 0 }, uTime: { value: 0 }, uSeen: { value: 1 } }, vertexShader: UV_VERT, fragmentShader: PATH_FRAG,
      }))
      scene.add(mesh)
      this.paths.push({ mesh, from: b.from, to: b.to })
    }

    // ── Water falling from the mountain into the cloud ──
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 1.55 + 0.75, y = this.top * (0.2 + 0.14 * i), tall = y + 5.5, p = this.onRock(a, y, 0.22)
      const fall = new Mesh(new PlaneGeometry(0.42 + 0.1 * i, tall), new ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: DoubleSide, uniforms: { uTime: { value: i * 3 }, uColour: { value: new Color(skin.cloud).lerp(new Color('#ffffff'), 0.5) } }, vertexShader: UV_VERT, fragmentShader: FALL_FRAG }))
      fall.position.set(p.x, y - tall / 2, p.z); fall.rotation.y = a
      scene.add(fall); this.falls.push(fall)
    }

    // ── The sea of cloud under it, and cloud going round it at every height ──
    this.sea = new Mesh(new PlaneGeometry(120, 120), new ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: { uLit: { value: new Color(skin.cloud).lerp(new Color(skin.glow), 0.45) }, uShade: { value: new Color(skin.mist) }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SEA_FRAG,
    }))
    this.sea.rotation.x = -Math.PI / 2; this.sea.position.y = -5.2
    scene.add(this.sea)
    for (let i = 0; i < 26; i++) {
      const mesh = new Mesh(plane, new MeshBasicMaterial({ map: cloudTexture(i * 9 + 1), color: skin.cloud, transparent: true, opacity: 0.34 + 0.2 * rnd(i), depthWrite: false, fog: false }))
      mesh.scale.set(5 + rnd(i * 11) * 5, 2 + rnd(i * 13) * 2, 1)
      mesh.renderOrder = -5
      scene.add(mesh)
      this.puffs.push({ mesh, angle: rnd(i * 3.1) * Math.PI * 2, far: 7.5 + rnd(i * 5.7) * 9, y: -3 + rnd(i * 7.3) * (this.top + 5), speed: (rnd(i * 17) - 0.5) * 0.03 })
    }

    // ── Birds, going round ──
    const wing = new BufferGeometry()
    wing.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0.16, 0.02, -0.03, 0.05, 0, 0.07], 3)); wing.computeVertexNormals()
    for (let i = 0; i < 7; i++) {
      const group = new Group(), mat = new MeshBasicMaterial({ color: '#241a2e', side: DoubleSide, fog: false })
      const l = new Mesh(wing, mat), r = new Mesh(wing, mat); r.scale.x = -1
      group.add(l, r); scene.add(group)
      this.birds.push({ group, wings: [l, r], angle: rnd(i * 4.4) * 6.28, far: 6.5 + rnd(i * 2.2) * 4, y: 2 + rnd(i * 8.8) * (this.top * 0.7), speed: 0.12 + rnd(i * 6.6) * 0.1 })
    }

    const N = 160, at = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) { const a = rnd(i * 2.1) * 6.28, r = 3 + rnd(i * 5.3) * 6; at[i * 3] = Math.sin(a) * r; at[i * 3 + 1] = rnd(i * 3.7) * (this.top + 4) - 2; at[i * 3 + 2] = Math.cos(a) * r }
    const mg = new BufferGeometry(); mg.setAttribute('position', new BufferAttribute(at, 3))
    this.motes = new Points(mg, new PointsMaterial({ map: this.glowMap, color: new Color(skin.glow).lerp(new Color('#ffffff'), 0.4), size: 0.11, transparent: true, opacity: 0.7, depthWrite: false, blending: AdditiveBlending, fog: false }))
    scene.add(this.motes)

    this.underglow = new Mesh(plane, new MeshBasicMaterial({ map: this.glowMap, color: '#ffffff', transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))
    this.underglow.rotation.x = -Math.PI / 2
    this.underglow.visible = false
    scene.add(this.underglow)
  }

  setState(state: WorldState, statuses: SkillStatuses, now = false) {
    this.state = state
    for (const [id, s] of this.stations) {
      s.state = state.states[id]
      const progress = s.state === 'available' ? statuses[id]?.progress ?? 0 : 0
      s.arc.geometry.dispose()
      s.arc.geometry = new TorusGeometry(s.radius * 0.8, 0.03, 6, 40, Math.max(0.001, progress * Math.PI * 2))
      s.arc.visible = progress > 0.01
      s.lamp.userData.faint = s.state === 'mastered' && (statuses[id]?.implied || statuses[id]?.tier === 'estimated')
      if (now) s.seen = s.state === 'far' ? 0 : 1
    }
    for (const p of this.paths) {
      const from = statuses[p.from]?.state === 'mastered', to = state.states[p.to]
      p.mesh.material.uniforms.uState.value = from && to === 'mastered' ? 2 : from && to === 'available' ? 1 : 0
    }
  }

  setHero(actor: Actor | null, glow?: string) {
    if (this.hero && this.hero !== actor) this.hero.group.removeFromParent()
    this.hero = actor
    if (actor) { actor.group.scale.setScalar(0.4); this.scene.add(actor.group); if (glow) this.underglow.material.color.set(glow) }
    this.underglow.visible = !!actor
  }
  /** The character goes ahead to a terrace that is being entered (or, with nothing, back to where the athlete has got to). */
  sendHero(id: string | null) { this.heroAt = id }

  resize(w: number, h: number) {
    this.size = { w, h: Math.max(1, h) }
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / this.size.h
    this.camera.updateProjectionMatrix()
    this.sky.material.uniforms.uAspect.value = this.camera.aspect
  }

  /** How far off the camera stands from the rock. On a narrow screen it stands further back to see as much. */
  private distance(near: number) {
    const narrow = Math.max(0, Math.min(1, (1 - this.camera.aspect) / 0.55))
    const whole = 15 + 17 * narrow, close = 6.2 + 1.6 * narrow
    return near <= 1 ? whole + (close - whole) * near : close + (2.7 - close) * Math.min(1, near - 1)
  }
  get span() { return 2 * this.distance(this.view.near) * Math.tan((this.camera.fov * Math.PI) / 360) }

  /** A finger moved across it: round the mountain, and up and down it. */
  pan(dx: number, dy: number) {
    this.aim.round -= (dx / this.size.w) * 2.6 * (1 - 0.45 * Math.min(1, this.aim.near))
    this.aim.y = Math.max(-1, Math.min(this.world.height + 1.5, this.aim.y + (dy / this.size.h) * this.span))
  }
  /** Nearer or further: fingers spread or pinched, or a wheel. */
  zoom(by: number) { this.aim.near = Math.max(0, Math.min(1, this.aim.near + by)) }
  toggleZoom() { this.aim.near = this.aim.near > 0.5 ? 0 : 1 }
  /** Goes to a terrace, the short way round, and comes in close to it. */
  lookAt(id: string, now = false, near = 1) {
    const s = this.stations.get(id)
    if (!s) return
    const turn = Math.atan2(Math.sin(s.angle - this.aim.round), Math.cos(s.angle - this.aim.round))
    this.aim.round += turn
    this.aim.y = s.spot.y + 0.35
    this.aim.near = near
    if (now) Object.assign(this.view, this.aim)
  }
  /** Arriving: the camera goes right in to a terrace, as the way into its exercise. Resolves when it is there. */
  arrive(id: string): Promise<void> {
    this.lookAt(id, false, 2)
    this.sendHero(id)
    return new Promise((done) => window.setTimeout(done, 1150))
  }

  place(id: string, out = { x: 0, y: 0, seen: 0, near: 0 }) {
    const s = this.stations.get(id)
    if (!s) return out
    const v = s.at.clone().project(this.camera)
    out.x = (v.x * 0.5 + 0.5) * this.size.w
    out.y = (-v.y * 0.5 + 0.5) * this.size.h
    // Only what is on this side of the mountain.
    const facing = s.out.dot(this.camera.position.clone().sub(s.at).normalize())
    out.seen = v.z < 1 && Math.abs(v.y) < 1.15 && facing > 0.12 ? s.seen * Math.min(1, (facing - 0.12) * 4) : 0
    out.near = this.size.h / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * Math.max(1, this.camera.position.distanceTo(s.at)))
    return out
  }
  pick(x: number, y: number): string | null {
    let best: string | null = null, bestD = 50
    const at = { x: 0, y: 0, seen: 0, near: 0 }
    for (const id of this.stations.keys()) {
      this.place(id, at)
      if (at.seen < 0.3) continue
      const d = Math.hypot(at.x - x, at.y - at.near * 0.25 - y)
      if (d < bestD) { bestD = d; best = id }
    }
    return best
  }

  render(dt: number) {
    this.time += dt
    const k = dt > 0 ? 1 - Math.exp(-dt * 5.5) : 1
    this.view.round += (this.aim.round - this.view.round) * k
    this.view.y += (this.aim.y - this.view.y) * k
    this.view.near += (this.aim.near - this.view.near) * (dt > 0 ? 1 - Math.exp(-dt * 4) : 1)
    const { round, y, near } = this.view
    const far = this.girth(y) + this.distance(near), lift = this.distance(near) * (0.2 - 0.06 * Math.min(1, near))
    this.camera.position.set(Math.sin(round) * far, y + lift, Math.cos(round) * far)
    const mid = this.girth(y) * (0.5 + 0.42 * Math.min(1.6, near) / 1.6)
    this.camera.lookAt(Math.sin(round) * mid, y + 0.25, Math.cos(round) * mid)
    const sky = this.sky.material.uniforms
    sky.uAlt.value = Math.max(0, Math.min(1, y / Math.max(1, this.world.height)))
    sky.uYaw.value = round
    sky.uTime.value = this.time
    this.sea.material.uniforms.uTime.value = this.time
    for (const f of this.falls) f.material.uniforms.uTime.value += dt

    const horizon = new Set(this.state?.horizon), goals = new Set(this.state?.goals)
    for (const [id, s] of this.stations) {
      const farOff = s.state === 'far', open = s.state === 'available', done = s.state === 'mastered'
      // Out of the cloud as it comes into reach.
      s.seen += ((farOff ? 0 : 1) - s.seen) * (dt > 0 ? 1 - Math.exp(-dt * 1.4) : 1)
      s.veil.material.opacity = (1 - s.seen) * 0.92
      s.veil.quaternion.copy(this.camera.quaternion)
      s.veil.visible = s.seen < 0.98
      s.group.visible = s.seen > 0.03
      const tint = done ? 1.12 : open ? 0.98 : 0.5
      s.ledge.material.color.setScalar(tint)
      s.built.material.color.setScalar(tint)
      s.built.material.emissive.copy(this.colour).multiplyScalar(done ? 0.1 : 0)
      const faint = !!s.lamp.userData.faint
      s.lamp.visible = done || open
      s.lamp.rotation.y = this.time * 0.9 + s.spot.y
      s.lamp.scale.set(0.05, 0.085, 0.05).multiplyScalar(done ? (s.spot.landmark ? 1.5 : 1.2) : 0.75)
      s.glow.visible = done || open
      s.glow.position.copy(s.lamp.position)
      s.glow.quaternion.copy(this.camera.quaternion).premultiply(s.group.quaternion.clone().invert())
      s.glow.scale.setScalar(done ? (faint ? 0.75 : 1.5) + 0.1 * Math.sin(this.time * 1.7 + s.spot.y) : 0.5)
      s.glow.material.opacity = done ? 0.9 : 0.45
      s.ring.visible = open
      s.ring.scale.setScalar(1 + 0.06 * Math.sin(this.time * 2.4 + s.spot.y * 2))
      s.ring.material.opacity = 0.6 + 0.3 * Math.sin(this.time * 2.4 + s.spot.y * 2)
      const isGoal = goals.has(id) && !done, next = horizon.has(id)
      s.beam.visible = isGoal || next
      if (s.beam.visible) {
        s.beam.material.uniforms.uTime.value = this.time
        s.beam.material.uniforms.uPower.value = isGoal ? 1 : 0.55
        ;(s.beam.material.uniforms.uColour.value as Color).set(isGoal ? this.skin.goal : this.colour)
      }
    }
    for (const p of this.paths) { p.mesh.material.uniforms.uTime.value = this.time; p.mesh.material.uniforms.uSeen.value = this.stations.get(p.to)?.seen ?? 1 }
    for (const c of this.puffs) {
      c.angle += c.speed * dt
      c.mesh.position.set(Math.sin(c.angle) * c.far, c.y, Math.cos(c.angle) * c.far)
      c.mesh.quaternion.copy(this.camera.quaternion)
    }
    for (const b of this.birds) {
      b.angle += b.speed * dt
      b.group.position.set(Math.sin(b.angle) * b.far, b.y + Math.sin(this.time * 0.4 + b.far) * 0.6, Math.cos(b.angle) * b.far)
      b.group.rotation.y = b.angle + Math.PI / 2
      const flap = Math.sin(this.time * 7 + b.far * 3) * 0.6
      b.wings[0].rotation.z = flap; b.wings[1].rotation.z = -flap
    }
    const at = this.motes.geometry.getAttribute('position') as BufferAttribute
    for (let i = 0; i < at.count; i++) { let v = at.getY(i) + dt * (0.12 + 0.1 * rnd(i)); if (v > this.top + 2) v = -2; at.setY(i, v) }
    at.needsUpdate = true

    const stand_ = this.stations.get(this.heroAt ?? this.state?.here ?? '')
    if (this.hero && stand_) {
      stand(this.hero.rig.body, this.pose, (this.time / 5) % 1)
      this.hero.pose(this.pose, dt)
      const p = stand_.at.clone().addScaledVector(stand_.out, 0.12)
      // It goes from one terrace to another in a moment, not by popping there.
      if (this.hero.group.position.distanceTo(p) > 6 || dt === 0) this.hero.group.position.copy(p)
      else this.hero.group.position.lerp(p, 1 - Math.exp(-dt * 6))
      this.hero.group.rotation.y = stand_.angle + (round - stand_.angle) * 0.5
      this.underglow.position.copy(this.hero.group.position).setY(this.hero.group.position.y + 0.02)
      this.underglow.scale.setScalar(stand_.radius * 2.8)
      this.underglow.material.opacity = 0.7 + 0.2 * Math.sin(this.time * 1.6)
    }
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.hero?.group.removeFromParent()
    this.scene.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh && !(o as Points).isPoints) return
      m.geometry.dispose()
      ;(Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { (x as MeshBasicMaterial).map?.dispose(); x.dispose() })
    })
    this.glowMap.dispose()
    this.scene.environment?.dispose()
    this.renderer.dispose()
  }
}
