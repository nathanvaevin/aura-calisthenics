/**
 * A discipline's world, drawn: the stones of `src/domain/world.ts` hanging in a sky, bridges of light between them,
 * and the athlete's own character standing where they have got to.
 *
 * Everything is made here from the world's data and a skin: no model is loaded but the character. Stones are low
 * rocks with a flat top, a few shapes shared between them; what an athlete has done is shown by what stands on a
 * stone and by its light, never by moving it. The camera looks at the world from in front and a little above, and
 * travels up and down it; turning it a little shows which chains stand nearer.
 *
 * This file brings in the 3D engine: load it lazily.
 */
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DodecahedronGeometry,
  Float32BufferAttribute, FogExp2, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OctahedronGeometry, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, Points, PointsMaterial, QuadraticBezierCurve3, RingGeometry, Scene, ShaderMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { Spot, SpotState, World, WorldState } from '@/domain/world'
import type { SkillStatuses } from '@/domain/scoring/skills'
import type { Actor } from '../character'
import { stand } from '../motions/stand'
import { emptyPose } from '../rig'
import type { WorldSkin } from './skins'

const rnd = (seed: number) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const seedOf = (id: string) => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; return Math.abs(h) }

/** How much of a stone still in the mist can be seen: a shape, and no more. */
const FAR = 0.5

/** How wide a stone's top is. */
export const stoneRadius = (p: Spot) => (p.landmark ? 0.54 : 0.42)

/** A stone: a flat top with an uneven edge, rock tapering to a point under it. Coloured by its faces: top, lip, rock. */
function stone(radius: number, seed: number, skin: WorldSkin): BufferGeometry {
  const N = 11, RINGS = 4, deep = radius * (1.25 + 0.5 * rnd(seed + 9))
  const edge = Array.from({ length: N }, (_, i) => radius * (0.8 + 0.34 * rnd(seed + i * 3.1)))
  const at = (i: number, k: number): [number, number, number] => {
    const a = (i / N) * Math.PI * 2, u = k / RINGS
    const r = k === 0 ? edge[i % N] : edge[i % N] * Math.pow(1 - u, 0.72) * (0.86 + 0.3 * rnd(seed + i * 7.7 + k * 13.3))
    const lean = k === 0 ? 0 : (rnd(seed + 5) - 0.5) * radius * 0.5 * u
    return [Math.cos(a) * r + lean, k === 0 ? 0 : -0.05 * radius - deep * Math.pow(u, 0.85), Math.sin(a) * r]
  }
  const pos: number[] = [], col: number[] = []
  const top = new Color(skin.top[0]), shade = new Color(skin.top[1]), rockA = new Color(skin.rock[0]), rockB = new Color(skin.rock[1])
  const tri = (a: number[], b: number[], c: number[], ca: Color, cb: Color, cc: Color) => { pos.push(...a, ...b, ...c); col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b) }
  const mid = [0, 0.035 * radius, 0]
  for (let i = 0; i < N; i++) {
    const a = at(i, 0), b = at(i + 1, 0)
    tri(mid, b, a, top, rnd(seed + i) > 0.5 ? top : shade, shade)
    for (let k = 0; k < RINGS; k++) {
      const c = at(i, k + 1), d = at(i + 1, k + 1)
      const hi = rockA.clone().lerp(rockB, k / RINGS), lo = rockA.clone().lerp(rockB, (k + 1) / RINGS)
      // The lip of the top hangs a little over the rock.
      const lip = k === 0 ? shade.clone().lerp(rockA, 0.35) : hi
      tri(a, b, c, lip, lip, lo)
      if (k < RINGS - 1) tri(b, d, c, lip, lo, lo)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/** A soft round light, for everything that glows. */
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  x.fillStyle = g; x.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
  return t
}
/** A bank of cloud: a few soft rounds run together. */
function cloudTexture(seed: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  for (let i = 0; i < 9; i++) {
    const cx = 40 + rnd(seed + i) * 176, cy = 54 + rnd(seed + i * 3) * 30, r = 26 + rnd(seed + i * 5) * 34
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r)
    g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    x.fillStyle = g; x.fillRect(0, 0, 256, 128)
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
  return t
}

const SKY_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uLow[3], uHigh[3], uGlow;
  uniform float uAlt, uYaw, uTime, uStars, uAspect;
  varying vec2 vP;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.3 + noise(p * 4.1 + 3.3) * 0.2; }
  // Far islands, as shapes against the sky: a flat top, rock hanging under it.
  float farIsland(vec2 q, float seed) {
    vec2 c = floor(q), f = fract(q) - 0.5;
    float there = step(0.62, hash(c + seed));
    f.x += (hash(c + seed + 3.0) - 0.5) * 0.4; f.y += (hash(c + seed + 5.0) - 0.5) * 0.4;
    float w = 0.16 + 0.14 * hash(c + seed + 7.0);
    float under = -f.y / (w * 1.5);
    float body = step(0.0, -f.y + 0.012) * step(abs(f.x), w * (1.0 - clamp(under, 0.0, 1.0) * (0.9 + 0.2 * noise(f * 30.0))));
    return there * body * step(under, 1.0);
  }
  void main() {
    vec2 uv = vP * vec2(uAspect, 1.0);
    float h = vP.y * 0.5 + 0.5;
    // Low in the world the sky is the end of a day; climbing, it goes to night and the stars come out.
    vec3 low = mix(mix(uLow[0], uLow[1], smoothstep(0.0, 0.55, h)), uLow[2], smoothstep(0.4, 1.0, h));
    vec3 high = mix(mix(uHigh[0], uHigh[1], smoothstep(0.0, 0.55, h)), uHigh[2], smoothstep(0.4, 1.0, h));
    vec3 col = mix(low, high, uAlt);
    // The light on the horizon sinks away below as the world is climbed.
    float sunY = -0.55 - uAlt * 1.4;
    vec2 toSun = uv - vec2(-0.25 - uYaw * 0.5, sunY);
    col += uGlow * exp(-dot(toSun, toSun) * 1.6) * (0.85 - 0.6 * uAlt);
    // Cloud in long bands, drifting.
    float band = fbm(vec2(uv.x * 1.3 + uYaw * 1.2 + uTime * 0.008, uv.y * 4.0 + uAlt * 5.0));
    col = mix(col, mix(uGlow, vec3(1.0), 0.4), smoothstep(0.55, 0.85, band) * 0.16 * (1.0 - uAlt * 0.7));
    // Stars, more of them the higher it is; and a long cloud of them across the top.
    vec2 sp = (uv + vec2(uYaw * 0.35, uAlt * 0.6)) * 26.0, cell = floor(sp);
    vec2 off = fract(sp) - 0.5 - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7;
    float star = smoothstep(0.12, 0.0, length(off)) * step(0.82, hash(cell)) * (0.6 + 0.4 * sin(uTime * (0.8 + 2.0 * hash(cell + 3.0)) + hash(cell + 5.0) * 6.28));
    float night = smoothstep(0.15, 0.85, uAlt + h * 0.45) * uStars;
    col += vec3(1.0, 0.96, 0.9) * star * night;
    float milky = smoothstep(0.45, 0.85, fbm(uv * 2.2 + vec2(uYaw, uAlt * 2.0))) * exp(-pow((uv.y - uv.x * 0.5 - 0.3 + uAlt * 0.2) * 2.4, 2.0));
    col += mix(uHigh[0], vec3(1.0), 0.35) * milky * 0.3 * night;
    // Two ranks of far islands: they slide past more slowly the further off they are.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      vec2 q = vec2(uv.x * (1.3 + 0.7 * k) + uYaw * (0.9 + 0.9 * k) + k * 3.7, uv.y * (1.3 + 0.7 * k) + uAlt * (2.2 + 2.6 * k) + k * 1.3);
      float isl = farIsland(q, 11.0 + k * 17.0);
      col = mix(col, mix(col * 0.55, uGlow * 0.35, 0.25 * (1.0 - uAlt)), isl * (0.34 + 0.22 * k));
    }
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

const BRIDGE_FRAG = /* glsl */ `
  uniform vec3 uColour; uniform float uState, uTime, uSeen;
  varying vec2 vUv;
  void main() {
    // Done: a steady light. Open: light travelling along it towards what it leads to. Not yet: a thread.
    float flow = smoothstep(0.35, 0.5, fract(vUv.x * 7.0 - uTime * 0.9)) * (1.0 - smoothstep(0.5, 0.85, fract(vUv.x * 7.0 - uTime * 0.9)));
    float a = uState > 1.5 ? 0.9 : uState > 0.5 ? 0.22 + 0.9 * flow : 0.13;
    vec3 c = uState > 0.5 ? mix(uColour, vec3(1.0), uState > 1.5 ? 0.35 : 0.55 * flow) : vec3(0.6, 0.64, 0.8);
    float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    gl_FragColor = vec4(c, a * ends * uSeen);
    #include <colorspace_fragment>
  }
`

const BEAM_FRAG = /* glsl */ `
  uniform vec3 uColour; uniform float uTime, uPower;
  varying vec2 vUv;
  void main() {
    float up = vUv.y;
    float a = pow(1.0 - up, 1.6) * (0.55 + 0.25 * sin(uTime * 2.0 - up * 9.0)) * uPower;
    gl_FragColor = vec4(mix(uColour, vec3(1.0), 0.4 * (1.0 - up)), a);
    #include <colorspace_fragment>
  }
`

interface StoneView {
  spot: Spot
  group: Group
  rock: Mesh<BufferGeometry, MeshStandardMaterial>
  crystal: Mesh<OctahedronGeometry, MeshStandardMaterial>
  glow: Mesh<PlaneGeometry, MeshBasicMaterial>
  ring: Mesh<TorusGeometry, MeshBasicMaterial>
  arc: Mesh<TorusGeometry, MeshBasicMaterial>
  cairn: Mesh<DodecahedronGeometry, MeshStandardMaterial>
  beam: Mesh<CylinderGeometry, ShaderMaterial>
  state: SpotState
  /** How far it has come out of the mist, 0 to 1. */
  seen: number
}

export class WorldScene {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(50, 1, 0.1, 120)
  /** Where the camera is looking, and where it is going: how far up the world, and how far round it has been turned. */
  readonly view = { y: 0, yaw: 0 }
  private readonly aim = { y: 0, yaw: 0 }
  /** A skill just reached, and how long its light has stood. */
  private risen: { id: string; t: number } | null = null
  /** Going from the foot to the top by itself: how long it has been going, and how long it takes. */
  private tour: { t: number; over: number } | null = null
  private readonly stones = new Map<string, StoneView>()
  private readonly bridges: { mesh: Mesh<TubeGeometry, ShaderMaterial>; from: string; to: string }[] = []
  private readonly sky: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly clouds: Mesh<PlaneGeometry, MeshBasicMaterial>[] = []
  private readonly motes: Points
  private readonly underglow: Mesh<RingGeometry | PlaneGeometry, MeshBasicMaterial>
  private readonly glowMap = glowTexture()
  private hero: Actor | null = null
  private readonly pose = emptyPose()
  private state: WorldState | null = null
  private time = 0
  private distance = 14
  private size = { w: 1, h: 1 }
  private readonly colour: Color

  constructor(canvas: HTMLCanvasElement, readonly world: World, private readonly skin: WorldSkin, colour: string, private readonly foreign: (discipline: string) => string) {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.outputColorSpace = SRGBColorSpace
    this.renderer = renderer
    this.colour = new Color(colour)
    const scene = this.scene
    scene.fog = new FogExp2(new Color(skin.mist).getHex(), 0.03)
    const pmrem = new PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.35
    pmrem.dispose()
    const key = new DirectionalLight(skin.key, 2.3)
    key.position.set(-4, 7, 6)
    scene.add(key, new HemisphereLight(skin.ambient[0], skin.ambient[1], 0.95))

    // The sky: one sheet behind everything.
    this.sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      depthTest: false, depthWrite: false, fog: false,
      uniforms: {
        uLow: { value: skin.low.map((c) => new Color(c)) }, uHigh: { value: skin.high.map((c) => new Color(c)) }, uGlow: { value: new Color(skin.glow) },
        uAlt: { value: 0 }, uYaw: { value: 0 }, uTime: { value: 0 }, uStars: { value: skin.stars }, uAspect: { value: 1 },
      },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: SKY_FRAG,
    }))
    this.sky.frustumCulled = false
    this.sky.renderOrder = -100
    scene.add(this.sky)

    // The stones. A few shapes are shared between them; each is turned its own way.
    const shapes = new Map<string, BufferGeometry>()
    const crystalGeo = new OctahedronGeometry(1, 0), cairnGeo = new DodecahedronGeometry(1, 0), plane = new PlaneGeometry(1, 1)
    for (const spot of world.spots) {
      const seed = seedOf(spot.skill.id), r = stoneRadius(spot), key = `${spot.landmark ? 'L' : 'S'}${seed % 5}`
      if (!shapes.has(key)) shapes.set(key, stone(r, (seed % 5) * 17 + (spot.landmark ? 100 : 0), skin))
      const group = new Group()
      group.position.set(spot.x, spot.y, spot.z)
      const rock = new Mesh(shapes.get(key)!, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0, transparent: true }))
      rock.rotation.y = rnd(seed) * Math.PI * 2
      const crystal = new Mesh(crystalGeo, new MeshStandardMaterial({ color: '#ffffff', emissive: this.colour, emissiveIntensity: 1.4, roughness: 0.25, metalness: 0.1, flatShading: true }))
      crystal.scale.set(0.1, 0.19, 0.1).multiplyScalar(spot.landmark ? 1.35 : 1)
      const glow = new Mesh(plane, new MeshBasicMaterial({ map: this.glowMap, color: this.colour, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))
      const ring = new Mesh(new TorusGeometry(r * 0.78, 0.012, 6, 40), new MeshBasicMaterial({ color: this.colour, transparent: true, fog: false }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.05
      const arc = new Mesh(new TorusGeometry(r * 0.78, 0.028, 6, 40, 0.001), new MeshBasicMaterial({ color: this.colour.clone().lerp(new Color('#ffffff'), 0.35), fog: false }))
      arc.rotation.x = Math.PI / 2
      arc.position.y = 0.055
      const cairn = new Mesh(cairnGeo, new MeshStandardMaterial({ color: skin.rock[1], roughness: 1, flatShading: true, transparent: true }))
      cairn.scale.setScalar(0.07)
      cairn.position.y = 0.06
      // A light standing on a stone the athlete is making for.
      const beam = new Mesh(new CylinderGeometry(0.02, 0.11, 3.2, 12, 1, true), new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, side: 2,
        uniforms: { uColour: { value: new Color(skin.goal) }, uTime: { value: 0 }, uPower: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: BEAM_FRAG,
      }))
      beam.position.y = 1.6
      group.add(rock, crystal, glow, ring, arc, cairn, beam)
      scene.add(group)
      this.stones.set(spot.skill.id, { spot, group, rock, crystal, glow, ring, arc, cairn, beam, state: 'locked', seen: 0 })
    }

    // The bridges: a line of light from the top of one stone to the top of the next, lifted in the middle.
    for (const b of world.bridges) {
      const to = world.byId[b.to]
      const a = b.abroad
        ? new Vector3(Math.sign(to.x || 1) * (world.half + 0.55), to.y - 0.7, to.z - 0.5)
        : new Vector3(world.byId[b.from].x, world.byId[b.from].y + 0.04, world.byId[b.from].z)
      const c = new Vector3(to.x, to.y + 0.04, to.z)
      const mid = a.clone().lerp(c, 0.5); mid.y += 0.22 + a.distanceTo(c) * 0.12
      const colour = b.abroad ? new Color(this.foreign(b.abroad)) : this.colour
      const mesh = new Mesh(new TubeGeometry(new QuadraticBezierCurve3(a, mid, c), 24, 0.016, 5), new ShaderMaterial({
        transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
        uniforms: { uColour: { value: colour }, uState: { value: 0 }, uTime: { value: 0 }, uSeen: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: BRIDGE_FRAG,
      }))
      scene.add(mesh)
      this.bridges.push({ mesh, from: b.from, to: b.to })
      if (b.abroad) {
        // What it needs from another world: a small light of that world's colour at the edge of this one.
        const gate = new Mesh(plane, new MeshBasicMaterial({ map: this.glowMap, color: colour, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }))
        gate.position.copy(a); gate.scale.setScalar(0.5)
        gate.userData.billboard = true
        scene.add(gate)
        this.clouds.push(gate as Mesh<PlaneGeometry, MeshBasicMaterial>)
      }
    }

    // Cloud between the chains and behind them, and a little before them: it is what gives the world its depth.
    for (let i = 0; i < 16; i++) {
      const front = i % 5 === 0
      const m = new Mesh(plane, new MeshBasicMaterial({ map: cloudTexture(i * 9 + 1), color: skin.cloud, transparent: true, opacity: front ? 0.2 : 0.42, depthWrite: false, fog: false }))
      m.position.set((rnd(i * 3 + 1) - 0.5) * 11, rnd(i * 5 + 2) * (world.height + 6) - 2, front ? 1.6 + rnd(i) * 1.4 : -2.2 - rnd(i * 7) * 5)
      m.scale.set(4.5 + rnd(i * 11) * 4, 2 + rnd(i * 13) * 1.6, 1)
      m.userData.drift = (rnd(i * 17) - 0.5) * 0.06
      m.renderOrder = front ? 5 : -5
      scene.add(m)
      this.clouds.push(m)
    }

    // Motes of light going up through the world.
    const N = 150, at = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) { at[i * 3] = (rnd(i * 2.1) - 0.5) * 8; at[i * 3 + 1] = rnd(i * 3.7) * (world.height + 6) - 2; at[i * 3 + 2] = (rnd(i * 5.3) - 0.5) * 6 }
    const mg = new BufferGeometry(); mg.setAttribute('position', new BufferAttribute(at, 3))
    this.motes = new Points(mg, new PointsMaterial({ map: this.glowMap, color: new Color(skin.glow).lerp(new Color('#ffffff'), 0.4), size: 0.09, transparent: true, opacity: 0.7, depthWrite: false, blending: AdditiveBlending, fog: false }))
    scene.add(this.motes)

    // The light the athlete's character stands in.
    this.underglow = new Mesh(plane, new MeshBasicMaterial({ map: this.glowMap, color: '#ffffff', transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, opacity: 0.9 }))
    this.underglow.rotation.x = -Math.PI / 2
    this.underglow.visible = false
    scene.add(this.underglow)
  }

  /** What the athlete has done, as the world shows it. Stones that have just come into reach come out of the mist by themselves. */
  setState(state: WorldState, statuses: SkillStatuses, now = false) {
    this.state = state
    for (const [id, s] of this.stones) {
      s.state = state.states[id]
      const st = statuses[id]
      const progress = s.state === 'available' ? st?.progress ?? 0 : 0
      s.arc.geometry.dispose()
      s.arc.geometry = new TorusGeometry(stoneRadius(s.spot) * 0.78, 0.028, 6, 40, Math.max(0.001, progress * Math.PI * 2))
      s.arc.visible = progress > 0.01
      // Estimated or implied, a skill is counted, and its light is fainter than one that was shown.
      const faint = s.state === 'mastered' && (st?.implied || st?.tier === 'estimated')
      s.crystal.material.emissiveIntensity = faint ? 0.55 : 1.4
      s.crystal.userData.faint = faint
      if (now) s.seen = s.state === 'far' ? FAR : 1
    }
    for (const b of this.bridges) {
      const from = statuses[b.from]?.state === 'mastered', to = state.states[b.to]
      b.mesh.material.uniforms.uState.value = from && to === 'mastered' ? 2 : from && to === 'available' ? 1 : 0
    }
    this.placeHero()
  }

  /** The athlete's own character, standing on the stone they have reached. */
  setHero(actor: Actor | null, glow?: string) {
    if (this.hero && this.hero !== actor) this.hero.group.removeFromParent()
    this.hero = actor
    if (actor) {
      actor.group.scale.setScalar(0.36)
      this.scene.add(actor.group)
      if (glow) this.underglow.material.color.set(glow)
    }
    this.underglow.visible = !!actor
    this.placeHero()
  }

  private placeHero() {
    const s = this.state && this.stones.get(this.state.here)
    if (!s || !this.hero) return
    this.hero.group.position.set(s.spot.x, s.spot.y + 0.03, s.spot.z)
    this.underglow.position.set(s.spot.x, s.spot.y + 0.045, s.spot.z)
    this.underglow.scale.setScalar(stoneRadius(s.spot) * 2.6)
  }

  resize(w: number, h: number) {
    this.size = { w, h: Math.max(1, h) }
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / this.size.h
    // Far enough off to see the world from side to side; never so near that only one stone is in sight.
    const across = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect
    this.distance = Math.min(17, Math.max(8.5, (this.world.half + 0.5) / across))
    this.camera.updateProjectionMatrix()
    this.sky.material.uniforms.uAspect.value = this.camera.aspect
  }

  /** How much of the world's height is in sight at once. */
  get span() { return 2 * this.distance * Math.tan((this.camera.fov * Math.PI) / 360) }

  /** A finger moved across it: up and down the world, and a little round it. */
  pan(dx: number, dy: number) {
    this.tour = null
    this.aim.y = Math.max(-1, Math.min(this.world.height + 1.5, this.aim.y + (dy / this.size.h) * this.span))
    this.aim.yaw = Math.max(-0.55, Math.min(0.55, this.aim.yaw - (dx / this.size.w) * 1.5))
  }
  /** Goes to a stone. */
  lookAt(id: string, now = false) {
    const p = this.world.byId[id]
    if (!p) return
    this.aim.y = p.y + this.span * 0.1
    if (now) { this.view.y = this.aim.y; this.view.yaw = this.aim.yaw }
  }

  /** A skill just reached: goes to its stone and stands a light on it for a moment. */
  ascend(id: string) {
    if (!this.stones.has(id)) return
    this.tour = null
    this.risen = { id, t: 0 }
    this.lookAt(id)
  }
  /** From the foot of the world to its top, slowly enough to look. A finger on it stops it. */
  climb(over = 6.5) {
    this.tour = { t: 0, over }
    this.aim.y = this.view.y = 0
  }

  /** Where a stone is on the screen, in the units given to `resize`; and whether it is in sight. */
  place(id: string, out = { x: 0, y: 0, seen: 0, near: 0 }) {
    const s = this.stones.get(id)
    if (!s) return out
    const v = new Vector3(s.spot.x, s.spot.y - 0.02, s.spot.z).project(this.camera)
    out.x = (v.x * 0.5 + 0.5) * this.size.w
    out.y = (-v.y * 0.5 + 0.5) * this.size.h
    out.seen = v.z < 1 && Math.abs(v.y) < 1.15 ? s.seen : 0
    // How many screen units a stride is there: for sizing what is written under it.
    out.near = this.size.h / (2 * Math.tan((this.camera.fov * Math.PI) / 360) * Math.max(1, this.camera.position.distanceTo(s.group.position)))
    return out
  }
  /** The stone nearest to a point of the screen, if one is within a finger's width of it. */
  pick(x: number, y: number): string | null {
    let best: string | null = null, bestD = 46
    const at = { x: 0, y: 0, seen: 0, near: 0 }
    for (const [id, s] of this.stones) {
      this.place(id, at)
      if (at.seen < 0.2) continue
      const d = Math.hypot(at.x - x, at.y - at.near * stoneRadius(s.spot) * 0.2 - y)
      if (d < bestD) { bestD = d; best = id }
    }
    return best
  }

  render(dt: number) {
    this.time += dt
    const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 1
    if (this.tour) {
      this.tour.t += dt
      const g = Math.min(1, Math.max(0, (this.tour.t - 0.7) / this.tour.over))
      this.aim.y = (g < 0.5 ? 2 * g * g : 1 - (-2 * g + 2) ** 2 / 2) * (this.world.height + 0.5)
      if (g >= 1) this.tour = null
    }
    if (this.risen && (this.risen.t += dt) > 2.8) this.risen = null
    this.view.y += (this.aim.y - this.view.y) * k
    this.view.yaw += (this.aim.yaw - this.view.yaw) * k
    const { y, yaw } = this.view
    this.camera.position.set(Math.sin(yaw) * this.distance, y + this.distance * 0.3, Math.cos(yaw) * this.distance)
    this.camera.lookAt(0, y + 0.3, 0)
    const sky = this.sky.material.uniforms
    sky.uAlt.value = Math.max(0, Math.min(1, y / Math.max(1, this.world.height)))
    sky.uYaw.value = yaw
    sky.uTime.value = this.time
    ;(this.scene.fog as FogExp2).density = 0.03

    const horizon = new Set(this.state?.horizon), goals = new Set(this.state?.goals), path = this.state?.path
    for (const [id, s] of this.stones) {
      const far = s.state === 'far', locked = s.state === 'locked', open = s.state === 'available', done = s.state === 'mastered'
      // Out of the mist as it comes into reach.
      s.seen += ((far ? FAR : 1) - s.seen) * (dt > 0 ? 1 - Math.exp(-dt * 1.6) : 1)
      const bob = Math.sin(this.time * 0.7 + s.spot.x * 3 + s.spot.y) * 0.035
      s.group.position.y = s.spot.y + bob
      s.rock.material.opacity = s.seen
      s.rock.material.color.set(done || open ? '#ffffff' : this.skin.locked).multiplyScalar(done ? 1.08 : open ? 0.94 : far ? 0.5 : 0.62)
      s.rock.material.emissive.copy(this.colour).multiplyScalar(done ? 0.07 : 0)
      s.crystal.visible = done || open
      s.crystal.position.y = (done ? 0.32 : 0.22) + Math.sin(this.time * 1.4 + s.spot.y) * 0.025
      s.crystal.rotation.y = this.time * (done ? 0.7 : 0.3) + s.spot.x
      if (open) { s.crystal.material.emissiveIntensity = 0.28 + 0.12 * Math.sin(this.time * 2.2 + s.spot.y); s.crystal.scale.set(0.055, 0.1, 0.055) }
      else if (done) { s.crystal.material.emissiveIntensity = s.crystal.userData.faint ? 0.55 : 1.4; s.crystal.scale.set(0.1, 0.19, 0.1).multiplyScalar(s.spot.landmark ? 1.35 : 1) }
      s.glow.visible = done || open
      s.glow.position.copy(s.crystal.position)
      s.glow.quaternion.copy(this.camera.quaternion)
      // Just reached: its light swells and settles.
      const lift = this.risen?.id === id ? Math.sin(Math.min(1, this.risen.t / 2.8) * Math.PI) : 0
      s.glow.scale.setScalar((done ? (s.crystal.userData.faint ? 0.7 : 1.25) + 0.08 * Math.sin(this.time * 1.7 + s.spot.y) : 0.5) + lift * 1.7)
      s.glow.material.opacity = done ? 0.85 : 0.5
      s.ring.visible = open
      const pulse = 1 + 0.07 * Math.sin(this.time * 2.4 + s.spot.y * 2)
      s.ring.scale.setScalar(pulse)
      s.ring.material.opacity = 0.55 + 0.3 * Math.sin(this.time * 2.4 + s.spot.y * 2)
      s.cairn.visible = locked || far
      s.cairn.material.opacity = s.seen
      // A beam on a destination; a softer one on what comes next.
      const isGoal = goals.has(id) && !done, next = horizon.has(id), onWay = !!path?.has(id) && !done
      s.beam.visible = isGoal || next || lift > 0
      if (s.beam.visible) {
        s.beam.material.uniforms.uTime.value = this.time
        s.beam.material.uniforms.uPower.value = lift > 0 ? 0.5 + lift * 1.3 : isGoal ? 1 : 0.55
        ;(s.beam.material.uniforms.uColour.value as Color).set(isGoal || lift > 0 ? this.skin.goal : this.colour)
      }
      if (onWay && !open) { s.ring.visible = true; s.ring.material.opacity = 0.3; s.ring.scale.setScalar(1) }
    }
    for (const b of this.bridges) {
      b.mesh.material.uniforms.uTime.value = this.time
      b.mesh.material.uniforms.uSeen.value = this.stones.get(b.to)?.seen ?? 1
    }
    for (const c of this.clouds) {
      if (c.userData.billboard) { c.quaternion.copy(this.camera.quaternion); c.scale.setScalar(0.5 + 0.08 * Math.sin(this.time * 2)); continue }
      c.position.x += (c.userData.drift as number) * dt
      if (c.position.x > 8) c.position.x = -8
      if (c.position.x < -8) c.position.x = 8
      c.quaternion.copy(this.camera.quaternion)
    }
    const at = this.motes.geometry.getAttribute('position') as BufferAttribute
    for (let i = 0; i < at.count; i++) { let v = at.getY(i) + dt * (0.12 + 0.1 * rnd(i)); if (v > this.world.height + 4) v = -2; at.setY(i, v) }
    at.needsUpdate = true

    if (this.hero) {
      // At ease, breathing, turned a little towards whoever is looking.
      stand(this.hero.rig.body, this.pose, (this.time / 5) % 1)
      this.hero.pose(this.pose, dt)
      const s = this.state && this.stones.get(this.state.here)
      if (s) { this.hero.group.position.y = s.group.position.y + 0.03; this.underglow.position.y = s.group.position.y + 0.045 }
      this.hero.group.rotation.y = yaw * 0.8 + 0.25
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
