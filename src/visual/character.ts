/**
 * A master character on stage: the loaded 3D asset, its three visual layers
 * (base look, muscle activation, the body's own charge) and its skeleton.
 *
 * The layers are uniforms on one material, so they change smoothly and
 * independently of each other and of the pose.
 */
import { BackSide, Color, Group, MeshDepthMaterial, MeshStandardMaterial, Quaternion, RGBADepthPacking, ShaderMaterial, SkinnedMesh, Vector3, Vector4, type Bone, type Mesh, type Object3D } from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { BONES, skeletonOf, type BoneName, type BuildId, type CharacterId } from './body/skeleton'
import { logoTexture } from './logo'
import { SLOTS } from './body/muscles'
import { HANG, HANG_FRAMES, HANG_SLOT, SKIN_BLEND, SKIN_DECL, SOFT_SLOT, SOFT_SWING, withSkin } from './body/skinning'
import { Rig, type Pose } from './rig'
import { STYLES, styleOf, type CharacterStyle, type PerformerStyle } from './styles'
import { PATTERNS, type Covers, type WornPiece } from './wear'

const assets = new Map<string, Promise<GLTF>>()

/** The characters are files in public/characters, built by `npm run character:build`: one per build and sex. */
export function loadCharacter(id: CharacterId, build: BuildId = 'aura'): Promise<GLTF> {
  const key = `${build}-${id}`
  let p = assets.get(key)
  if (!p) {
    p = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}characters/${key}.glb`)
    p.catch(() => assets.delete(key))
    assets.set(key, p)
  }
  return p
}

/** What is worn is a file for each thing and each character (`npm run winter:build`). */
export function loadWear(file: string, id: CharacterId): Promise<GLTF> {
  const key = `wear/${file}-${id}`
  let p = assets.get(key)
  if (!p) {
    p = new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}characters/${key}.glb`)
    p.catch(() => assets.delete(key))
    assets.set(key, p)
  }
  return p
}

/** How many parts of the body can be covered at once (`Look.hide`). */
const COVERS = 8

export interface Look {
  /** Activation per muscle slot, 0..1. */
  act: Float32Array
  /** Master level of the muscle layer. */
  muscle: { value: number }
  glowA: { value: Color }
  glowB: { value: Color }
  /** The body's own luminance in the Full Aura state, 0..1. */
  charge: { value: number }
  chargeColor: { value: Color }
  rim: { value: number }
  /** How the body is drawn: 0 modelled by light, 1 flat colour in two tones, 2 ink. */
  shade: { value: number }
  rimColor: { value: Color }
  shadeTint: { value: Vector3 }
  deep: { value: number }
  /** How far the body has become a night sky (0 to 1), its two colours, and the time its stars twinkle by. */
  cosmos: { value: number }
  cosmosA: { value: Color }
  cosmosB: { value: Color }
  clock: { value: number }
  /** Hair that takes the colour of the Aura: the colour, and how far it has turned. */
  hairGlow: { value: Color }
  hairCharge: { value: number }
  /**
   * Winter (`AuraTheme.frost`). `winter`: which way this Aura changes the body, 0 for none, else 1 + its place in
   * `FROSTS`; it also decides how working muscles are drawn, Aura shown or not. `frost`: how far the body has
   * turned, 0 to 1, rising with the Aura. Its three colours are the Aura's first three.
   */
  winter: { value: number }
  frost: { value: number }
  frostA: { value: Color }
  frostB: { value: Color }
  frostC: { value: Color }
  /**
   * The skin that something worn covers, left out so it cannot show through: boxes in the body's own space at rest,
   * each (from and to across the body, measured from its middle line; from and to in height). Unused ones are empty.
   */
  hide: { value: Vector4[] }
}

const VERT_DECL = /* glsl */ `
attribute vec4 _muscle;
uniform float uAct[${SLOTS}];
varying vec2 vMus;
varying vec3 vRest;
varying float vFront;
`
const VERT_MAIN = /* glsl */ `
{
  float a0 = uAct[int(_muscle.x + 0.5)], a1 = uAct[int(_muscle.z + 0.5)];
  float m0 = _muscle.y / 255.0, m1 = _muscle.w / 255.0;
  vMus = a0 * m0 >= a1 * m1 ? vec2(a0, m0) : vec2(a1, m1);
  vRest = position;
  vFront = normal.z;
}
`
const FRAG_DECL = /* glsl */ `
varying vec2 vMus;
varying vec3 vRest;
varying float vFront;
uniform float uMuscle, uCharge, uRim, uCloth, uShade, uHair, uHairCharge;
uniform vec3 uGlowA, uGlowB, uChargeColor, uHairGlow, uRimColor, uShadeTint, uCosmosA, uCosmosB;
uniform float uDeep, uCosmos, uClock;
float skyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float skyNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(skyHash(i), skyHash(i + vec3(1, 0, 0)), f.x), mix(skyHash(i + vec3(0, 1, 0)), skyHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(skyHash(i + vec3(0, 0, 1)), skyHash(i + vec3(1, 0, 1)), f.x), mix(skyHash(i + vec3(0, 1, 1)), skyHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// Stars that stay where they are on the body: one, perhaps, in each cell of a grid laid through it.
float skyStars(vec3 p, float cells, float share, float size) {
  vec3 g = p * cells, id = floor(g);
  float h = skyHash(id);
  vec3 at = vec3(skyHash(id + 3.1), skyHash(id + 7.7), skyHash(id + 5.3)) * 0.6 + 0.2;
  float d = length(fract(g) - at);
  float twinkle = 0.65 + 0.35 * sin(uClock * (1.0 + 3.0 * h) + h * 40.0);
  return step(1.0 - share, h) * pow(max(0.0, 1.0 - d / size), 2.5) * twinkle;
}
uniform sampler2D uLogo;
uniform vec4 uLogoRect;
uniform float uWinter, uFrost;
uniform vec3 uFrostA, uFrostB, uFrostC;
uniform vec4 uHide[${COVERS}];
#ifdef AURA_WORN
// Something worn: how its cloth is drawn (see PATTERNS), its second colour, and where the bands of a patterned
// sweater lie: (height of the chest band, half its depth, where along the arm the sleeve band is, the height of the arm).
uniform float uPattern, uTucked;
uniform vec3 uTrim;
uniform vec4 uBands;
// A band of knitted pattern: 'u' along it and 'v' across it (-1 to 1), in metres and in its own depth 'deep'.
float knitBand(float u, float v, float deep) {
  float av = abs(v);
  float edge = step(0.8, av) * step(av, 0.93);
  float zig = step(abs(av - 0.58 - (abs(fract(u / 0.028) - 0.5) - 0.25) * 0.3), 0.055);
  // Eight-pointed stars along the middle, as snowflakes are knitted.
  vec2 c = vec2((fract(u / 0.052) - 0.5) * 0.052, v * deep);
  float arms = min(min(abs(c.x), abs(c.y)), abs(abs(c.x) - abs(c.y)) * 0.7071);
  float star = step(arms, 0.0026) * step(length(c), deep * 0.36) * step(av, 0.4);
  return max(edge, max(zig, star));
}
#endif
// Ice in facets: how near this point is to the crack between two of them (0 on the crack), and a number of its own for the facet it is in.
vec2 iceCells(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0, id = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = vec3(skyHash(i + g + 1.3), skyHash(i + g + 5.1), skyHash(i + g + 9.7));
    float d = length(g + o - f);
    if (d < d1) { d2 = d1; d1 = d; id = skyHash(i + g + 2.2); } else if (d < d2) d2 = d;
  }
  return vec2(d2 - d1, id);
}
`
const FRAG_MAIN = /* glsl */ `
{
  // Skin under something worn is not drawn.
  if (uCloth < 0.5 && uHair < 0.5) {
    float across = abs(vRest.x);
    for (int i = 0; i < ${COVERS}; i++) if (across > uHide[i].x && across < uHide[i].y && vRest.y > uHide[i].z && vRest.y < uHide[i].w) discard;
  }
#ifdef AURA_WORN
  // Tucked into a boot: what is inside the boot is not drawn.
  if (vRest.y < uTucked) discard;
  {
    // Rows of knitting run round the body, and round each arm.
    float onArm = step(uBands.z > 0.0 ? uBands.z - 0.34 : 1e3, abs(vRest.x));
    float run = mix(vRest.y, abs(vRest.x), onArm);
    if (uPattern > 0.5) diffuseColor.rgb *= 0.9 + 0.1 * sin(run * 1140.0) + 0.05 * sin(mix(atan(vRest.x, vRest.z), atan(vRest.y - uBands.w, vRest.z), onArm) * 110.0);
    if (uPattern > 1.5 && uPattern < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, uTrim * (0.92 + 0.08 * sin(run * 1140.0)), step(0.5, fract(run / 0.036)));
    if (uPattern > 2.5) {
      float chest = (vRest.y - uBands.x) / uBands.y;
      float sleeve = (abs(vRest.x) - uBands.z) / (uBands.y * 0.62);
      float on = max((1.0 - onArm) * step(abs(chest), 1.0) * knitBand(atan(vRest.x, vRest.z) * 0.13, chest, uBands.y), onArm * step(abs(sleeve), 1.0) * knitBand(atan(vRest.y - uBands.w, vRest.z) * 0.045, sleeve, uBands.y * 0.62));
      diffuseColor.rgb = mix(diffuseColor.rgb, uTrim * (0.92 + 0.08 * sin(run * 1140.0)), on);
    }
    // Fur: soft to the eye, lighter where it turns away.
    if (uPattern < -0.5) {
      float tuft = skyNoise(vRest * 420.0) * 0.6 + skyNoise(vRest * 170.0) * 0.4;
      diffuseColor.rgb *= 0.8 + 0.34 * tuft;
      totalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 1.6) * 0.16;
    }
  }
#endif
  float fres = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4);
  // Muscle layer: the working muscle takes on the colour and gives off light, with a brighter contour.
  // Through clothing only the middle of a muscle shows: the cloth is a coarser surface than the skin.
  float fill = smoothstep(mix(0.08, 0.3, uCloth), mix(0.5, 0.8, uCloth), vMus.y);
  float line = smoothstep(0.03, 0.22, vMus.y) * (1.0 - smoothstep(0.26, 0.6, vMus.y));
  // Clamped: at the very edge of a triangle the interpolated value can dip below zero.
  float level = pow(max(vMus.x, 0.0), 0.8) * uMuscle * mix(1.0, 0.5, uCloth);
  float lit = level * fill;
  float edge = level * line * (1.0 - uCloth);
  // The lit skin takes the colour and stops mirroring the room, so it stays a colour; the studio light still models it.
  diffuseColor.rgb = mix(diffuseColor.rgb, uGlowA * 0.62, saturate(lit * 0.95 + edge * 0.5));
  roughnessFactor = mix(roughnessFactor, 0.8, saturate(lit));
  metalnessFactor *= 1.0 - saturate(lit);
  totalEmissiveRadiance += uGlowA * lit * (0.3 + 0.5 * fres) + uGlowB * (edge * 0.7 + lit * fres * 0.5);
  // Under a winter Aura the working muscle is not only lit: it turns, each Aura its own way.
  if (uWinter > 0.5 && level > 0.004) {
    if (uWinter < 2.5) {
      // Ice: the muscle crystallises into facets, with light in the cracks between them, and frost creeps out past its edge.
      vec2 c = iceCells(vRest * 30.0);
      float crack = smoothstep(0.09, 0.0, c.x);
      totalEmissiveRadiance += (uGlowB * crack * 1.15 + uGlowA * (c.y - 0.5) * 0.55) * lit;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.68 + 0.64 * c.y) + vec3(0.14) * crack, saturate(lit));
      float creep = skyNoise(vRest * 46.0) * skyNoise(vRest * 17.0 + 3.0);
      totalEmissiveRadiance += uGlowB * edge * smoothstep(0.1, 0.36, creep) * 1.1;
    } else if (uWinter < 3.5) {
      // Northern light: it flows through the muscle in bands.
      float flow = 0.5 + 0.5 * sin(vRest.y * 26.0 + skyNoise(vRest * 7.0 + vec3(0.0, uClock * 0.4, 0.0)) * 6.0 - uClock * 2.2);
      totalEmissiveRadiance += mix(uFrostB, uFrostC, flow) * lit * (0.2 + 0.8 * flow);
    } else {
      // Lights: small ones come on across the muscle.
      float pts = skyStars(vRest, 46.0, 0.5, 0.3) + skyStars(vRest + 2.3, 24.0, 0.35, 0.3);
      totalEmissiveRadiance += mix(uGlowB, vec3(1.0), 0.4) * pts * lit * 2.2;
    }
  }
  // Base: a quiet rim of light. Charge: the body itself glows.
  totalEmissiveRadiance += uRimColor * fres * min(uRim, 0.6) * mix(1.0, 0.35, uCloth);
  // A drawn body keeps its colours: the charge shows at its edge only.
  float drawnBody = step(0.5, uShade);
  totalEmissiveRadiance += uChargeColor * uCharge * mix(0.1 + 1.5 * fres, 0.9 * pow(fres, 1.6), drawnBody) * mix(1.0, 0.5, uCloth);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(1.0), 0.35) , uCharge * (1.0 - uCloth) * (1.0 - drawnBody));
  // Hair that turns the colour of the Aura.
  float turned = uHair * uHairCharge;
  diffuseColor.rgb = mix(diffuseColor.rgb, uHairGlow, turned * 0.9);
  totalEmissiveRadiance += uHairGlow * turned * (0.35 + 0.9 * fres);
  if (uCloth > 0.5 && vFront > 0.35) {
    vec2 uv = (vRest.xy - uLogoRect.xy) / uLogoRect.zw + 0.5;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      vec4 mark = texture2D(uLogo, uv);
      diffuseColor.rgb = mix(diffuseColor.rgb, mark.rgb, mark.a * smoothstep(0.35, 0.6, vFront));
    }
  }
}
`

/**
 * Drawn shading, after the lights: the body as flat tones instead of a
 * modelled surface. The key light decides where the tones fall, shadows cast
 * by the body on itself included.
 */
const FRAG_SHADE = /* glsl */ `
if (uShade > 0.5) {
  #if NUM_DIR_LIGHTS > 0
    float ndl = dot(normal, directionalLights[0].direction);
  #else
    float ndl = normal.y;
  #endif
  float open = 1.0;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow keyShadow = directionalLightShadows[0];
    open = receiveShadow ? getShadow(directionalShadowMap[0], keyShadow.shadowMapSize, keyShadow.shadowIntensity, keyShadow.shadowBias, keyShadow.shadowRadius, vDirectionalShadowCoord[0]) : 1.0;
  #endif
  float lightv = (ndl * 0.5 + 0.5) * mix(0.62, 1.0, open);
  float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  vec3 base = diffuseColor.rgb;
  vec3 drawn;
  if (uShade < 1.5) {
    // Cel: light and shade, a small highlight, and a cool tint in the shade.
    float lit = smoothstep(0.6, 0.62, lightv);
    float hot = smoothstep(0.9, 0.925, lightv);
    drawn = mix(base * uShadeTint, base, lit) + base * 0.14 * hot;
    // A third tone where the light does not reach at all: black, as a brush would leave it.
    drawn = mix(drawn, base * 0.06, uDeep * (1.0 - smoothstep(0.3, 0.32, lightv)));
    // Light from behind catches the edge that is turned away from the key.
    drawn += uRimColor * smoothstep(0.62, 0.66, edge) * (1.0 - lit) * uRim * 0.5;
  } else {
    // Ink: black, a hatched middle tone, and bare paper where the light lands.
    float mid = smoothstep(0.36, 0.375, lightv);
    float lit = smoothstep(0.6, 0.615, lightv);
    float hatch = step(0.5, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.16));
    float tone = mix(0.05, mix(0.34 + 0.2 * hatch, 1.0, lit), mid);
    // The lines between muscles: wherever the surface folds inward.
    vec3 px = -dFdx(vViewPosition), py = -dFdy(vViewPosition);
    float bend = (dot(dFdx(normal), px) + dot(dFdy(normal), py)) / max(dot(px, px) + dot(py, py), 1e-9);
    float groove = smoothstep(7.0, 22.0, -bend) * (1.0 - uCloth);
    drawn = base * tone * (1.0 - 0.8 * groove);
    drawn += vec3(1.0, 0.36, 0.24) * smoothstep(0.7, 0.74, edge) * (1.0 - mid) * 0.22;
  }
  outgoingLight = drawn + totalEmissiveRadiance;
}
// A body that has become a piece of night sky: cloud in two colours, stars near and far, and light at its edge.
if (uCosmos > 0.001) {
  vec3 p = vRest;
  float cloud = skyNoise(p * 3.2 + vec3(0.0, uClock * 0.05, 0.0)) * 0.6 + skyNoise(p * 8.5 - vec3(uClock * 0.03)) * 0.4;
  vec3 sky = mix(uCosmosA, uCosmosB, smoothstep(0.42, 0.8, cloud)) * (0.2 + 0.5 * cloud);
  float stars = skyStars(p, 30.0, 0.34, 0.24) + skyStars(p + 4.7, 13.0, 0.26, 0.3) * 1.3 + skyStars(p + 9.1, 64.0, 0.45, 0.34) * 0.7;
  float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.2);
  vec3 night = sky + vec3(1.0, 0.97, 1.0) * stars * 2.4 + mix(uCosmosA, vec3(1.0), 0.8) * rim * 1.1;
  outgoingLight = mix(outgoingLight, night, uCosmos);
}
// Winter: the body itself turns as the Aura rises. It spreads in patches, from the edges of the figure inward.
if (uWinter > 0.5 && uFrost > 0.001) {
  vec3 p = vRest;
  vec3 V = normalize(vViewPosition);
  float fresW = pow(1.0 - saturate(dot(normal, V)), 2.6);
  float patches = skyNoise(p * 7.0) * 0.6 + skyNoise(p * 19.0 + 4.0) * 0.4;
  float cover = smoothstep(0.0, 0.3, uFrost * 1.4 - (1.0 - patches) * 0.9 + fresW * 0.35) * (1.0 - 0.55 * uCloth);
  vec3 turned = outgoingLight;
  if (uWinter < 1.5) {
    // Crystal: clear ice in facets. Each catches the light at its own angle; the cracks and the edge of the figure are bright.
    vec2 c = iceCells(p * 20.0);
    float crack = smoothstep(0.07, 0.0, c.x);
    vec3 tilt = normalize(normal + (vec3(skyHash(vec3(c.y * 91.0)), skyHash(vec3(c.y * 47.0 + 3.0)), skyHash(vec3(c.y * 13.0 + 7.0))) - 0.5) * 0.9);
    float glint = pow(saturate(dot(tilt, normalize(V + vec3(0.3, 0.8, 0.4)))), 26.0);
    float facing = 0.5 + 0.5 * saturate(dot(tilt, normalize(vec3(0.3, 0.8, 0.5))));
    turned = mix(uFrostB * 0.4, uFrostA * 0.82, c.y) * facing + vec3(1.0) * (crack * 0.5 + glint * 1.7) + mix(uFrostA, vec3(1.0), 0.6) * fresW * 1.2;
  } else if (uWinter < 2.5) {
    // Rime: hoar frost settles where a surface faces up, fine-grained and matt, and glitters.
    float settled = smoothstep(-0.25, 0.55, normal.y + patches - 0.5);
    float grain = skyNoise(p * 95.0);
    float glitter = skyStars(p, 90.0, 0.5, 0.3) + skyStars(p + 3.3, 44.0, 0.3, 0.3);
    vec3 white = mix(uFrostB, vec3(1.0), 0.72) * (0.7 + 0.3 * grain);
    turned = mix(outgoingLight * 0.62 + uFrostB * 0.12, white, settled) + vec3(1.0) * glitter * 1.9 + mix(uFrostA, vec3(1.0), 0.5) * fresW * 0.9;
  } else if (uWinter < 3.5) {
    // Northern light: bands of it move through the body, which goes dark between them.
    float wave = skyNoise(p * 4.0 + vec3(0.0, uClock * 0.25, 0.0));
    float bandA = 0.5 + 0.5 * sin(p.y * 15.0 + wave * 6.0 - uClock * 1.4);
    float bandB = 0.5 + 0.5 * sin(p.y * 6.0 - wave * 4.0 + uClock * 0.6 + 1.7);
    vec3 light = mix(mix(uFrostA, uFrostB, bandB), uFrostC, pow(bandA, 3.0) * 0.6);
    turned = outgoingLight * 0.3 + light * (0.2 + 0.75 * pow(bandA, 1.6)) + mix(light, vec3(1.0), 0.5) * fresW * 1.3;
  } else {
    // Lights: the body keeps its own colour, warmed, and small lights come on over it in the Aura's three colours.
    float l1 = skyStars(p, 34.0, 0.3, 0.3), l2 = skyStars(p + 3.1, 34.0, 0.3, 0.3), l3 = skyStars(p + 7.4, 34.0, 0.3, 0.3);
    turned = outgoingLight * 0.9 + uFrostA * 0.16 + (uFrostA * l1 + uFrostB * l2 * 1.3 + uFrostC * l3 * 1.3) * 2.6 + uFrostA * fresW * 0.8;
  }
  outgoingLight = mix(outgoingLight, turned, cover * 0.94);
}
`

let shadow: MeshDepthMaterial | null = null
function shadowMaterial() {
  if (shadow) return shadow
  shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  shadow.onBeforeCompile = (shader) => { shader.vertexShader = withSkin(shader.vertexShader) }
  shadow.customProgramCacheKey = () => 'aura-shadow'
  return shadow
}

type Kind = 'skin' | 'cloth' | 'hair' | 'accent'

/** How a part of something worn is drawn. `pattern`: one of PATTERNS by its place, or -1 for fur. */
interface WornLook { colour: string; trim: string; pattern: number; roughness: number; metalness: number; glow?: string; bands: Vector4; tucked: number }

function material(kind: Kind, look: Look, logo: { x: number; y: number; width: number; height: number }, worn?: WornLook) {
  const mat = new MeshStandardMaterial(
    worn ? { color: worn.colour, roughness: worn.roughness, metalness: worn.metalness, emissive: worn.glow ?? '#000000', emissiveIntensity: worn.glow ? 0.55 : 0 }
      : kind === 'cloth' ? { color: 0x121216, roughness: 0.78, metalness: 0 }
      : kind === 'hair' ? { color: 0xb9b9c2, roughness: 0.5, metalness: 0.3 }
      : kind === 'accent' ? { color: 0xecc77f, roughness: 0.7, metalness: 0 }
      : { color: 0xc6c6ce, roughness: 0.4, metalness: 0.32 },
  )
  if (worn) { const m = mat as unknown as { defines: Record<string, unknown> }; m.defines = { ...m.defines, AURA_WORN: 1 } }
  mat.onBeforeCompile = (shader) => {
    if (worn) Object.assign(shader.uniforms, { uPattern: { value: worn.pattern }, uTrim: { value: new Color(worn.trim) }, uBands: { value: worn.bands }, uTucked: { value: worn.tucked } })
    Object.assign(shader.uniforms, { uHide: look.hide })
    Object.assign(shader.uniforms, {
      uAct: { value: look.act }, uMuscle: look.muscle, uGlowA: look.glowA, uGlowB: look.glowB,
      uCharge: look.charge, uChargeColor: look.chargeColor, uRim: look.rim, uRimColor: look.rimColor, uShadeTint: look.shadeTint, uDeep: look.deep, uCosmos: look.cosmos, uClock: look.clock, uCosmosA: look.cosmosA, uCosmosB: look.cosmosB,
      uWinter: look.winter, uFrost: look.frost, uFrostA: look.frostA, uFrostB: look.frostB, uFrostC: look.frostC,
      uCloth: { value: kind === 'cloth' || kind === 'accent' ? 1 : 0 },
      uShade: look.shade, uHair: { value: kind === 'hair' ? 1 : 0 }, uHairGlow: look.hairGlow, uHairCharge: look.hairCharge,
      uLogo: { value: logoTexture() }, uLogoRect: { value: [logo.x, logo.y, logo.width, logo.height] },
    })
    shader.vertexShader = withSkin(shader.vertexShader)
      .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_DECL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAG_MAIN}`)
      .replace('#include <opaque_fragment>', `${FRAG_SHADE}\n#include <opaque_fragment>`)
  }
  mat.customProgramCacheKey = () => `aura-${kind}${worn ? '-worn' : ''}`
  return mat
}

export class Actor {
  readonly id: CharacterId
  readonly group = new Group()
  readonly rig: Rig
  readonly look: Look = {
    act: new Float32Array(SLOTS),
    muscle: { value: 1 },
    glowA: { value: new Color(0xff2f8f) },
    glowB: { value: new Color(0xd9b8ff) },
    charge: { value: 0 },
    chargeColor: { value: new Color(0xa78bff) },
    rim: { value: 0.22 },
    shade: { value: 0 },
    rimColor: { value: new Color('#cfdaff') },
    shadeTint: { value: new Vector3(0.5, 0.48, 0.66) },
    deep: { value: 0 },
    cosmos: { value: 0 },
    cosmosA: { value: new Color('#7a4dff') },
    cosmosB: { value: new Color('#ff7ad9') },
    clock: { value: 0 },
    hairGlow: { value: new Color(0xffffff) },
    hairCharge: { value: 0 },
    winter: { value: 0 },
    frost: { value: 0 },
    frostA: { value: new Color('#9fe8ff') },
    frostB: { value: new Color('#2f9dff') },
    frostC: { value: new Color('#ffffff') },
    hide: { value: Array.from({ length: COVERS }, () => new Vector4(0, 0, 0, 0)) },
  }
  style: CharacterStyle = STYLES.aura
  /** The skinned meshes, for effects that need to draw the body again (an outline of light). */
  readonly meshes: Mesh[] = []
  private readonly bones = {} as Record<BoneName, Bone>
  private readonly materials: MeshStandardMaterial[] = []
  private readonly kinds = new Map<MeshStandardMaterial, Kind>()
  private readonly outlines: SkinnedMesh[] = []
  /** The skeletons of the parts that have soft tissue (none on a character without any). */
  private readonly soft: SkinnedMesh['skeleton'][] = []
  /** What is worn that hangs: the skeleton it is on, to be told which way is down. */
  private hangs: SkinnedMesh['skeleton'] | null = null
  private readonly worn: { mesh: SkinnedMesh; mat: MeshStandardMaterial }[] = []

  constructor(id: CharacterId, gltf: GLTF) {
    this.id = id
    this.rig = new Rig(id)
    const scene = clone(gltf.scene) as Object3D
    const logo = (gltf.scene.userData.logo ?? gltf.scenes[0]?.userData.logo ?? { x: 0, y: 0, width: 0.001, height: 0.001 }) as { x: number; y: number; width: number; height: number }
    scene.traverse((o) => {
      if ((o as Bone).isBone && BONES.includes(o.name as BoneName)) this.bones[o.name as BoneName] = o as Bone
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const name = (mesh.material as MeshStandardMaterial).name
      const kind: Kind = name === 'cloth' || name === 'hair' || name === 'accent' ? name : 'skin'
      const mat = material(kind, this.look, logo)
      this.kinds.set(mat, kind)
      // Hair and anything without muscle data still runs the same shader: give it empty data.
      if (!mesh.geometry.getAttribute('_muscle')) {
        mesh.geometry = mesh.geometry.clone()
        mesh.geometry.setAttribute('_muscle', mesh.geometry.getAttribute('skinIndex').clone())
        ;(mesh.geometry.getAttribute('_muscle').array as Uint8Array).fill(0)
      }
      mesh.material = mat
      mesh.frustumCulled = false
      mesh.castShadow = true
      // The shadow is cast by the body as it is drawn, not as the usual skinning would have it.
      mesh.customDepthMaterial = shadowMaterial()
      this.materials.push(mat)
      this.meshes.push(mesh)
      if (mesh.geometry.getAttribute('_soft') && (mesh as SkinnedMesh).skeleton && !this.soft.includes((mesh as SkinnedMesh).skeleton)) this.soft.push((mesh as SkinnedMesh).skeleton)
    })
    this.group.add(scene)
  }

  /**
   * Puts things on the character (`wear.ts`): each is its own file, bound to the body's skeleton so it moves as the
   * body does, and counted among the meshes so the Aura's outline goes round it too. The skin it covers is left out.
   * Replaces whatever was on.
   */
  wear(pieces: WornPiece[], files: GLTF[]) {
    for (const w of this.worn) { w.mesh.removeFromParent(); w.mat.dispose(); const i = this.meshes.indexOf(w.mesh); if (i >= 0) this.meshes.splice(i, 1) }
    this.worn.length = 0
    this.hangs = null
    const body = this.meshes.find((m) => (m as SkinnedMesh).isSkinnedMesh) as SkinnedMesh | undefined
    const sk = skeletonOf(this.id), S = sk.scale, J = sk.joints
    const waist = (this.id === 'female' ? 1.05 : 1.032) * S, cuff = J.handL[0] - 0.03 * S
    // Each a little inside the edge of what covers it, so skin and cloth overlap along the hem.
    const box: Record<Covers, [number, number, number, number][]> = {
      hands: [[J.handL[0] - 0.05 * S, 9, -9, 9]],
      shins: [[0, 9, J.footL[1] + 0.038 * S, J.lowerLegL[1] - 0.093 * S]],
      feet: [[0, 9, -9, J.footL[1] + 0.192 * S]],
      ankles: [[0, 9, -9, J.footL[1] + 0.142 * S]],
      // A sweater: the trunk up to its collar, and the shoulders and arms beside the neck, which stand higher than the collar.
      torso: [[0, cuff - 0.008 * S, waist - 0.008 * S, 1.53 * S], [0.1 * S, cuff - 0.008 * S, 1.5 * S, 1.7 * S]],
      shoulders: [[0, 0.239 * S, 1.4 * S, 1.548 * S]],
    }
    const covers = [...new Set(pieces.flatMap((p) => p.covers ?? []))]
    const boxes = covers.flatMap((c) => box[c]).slice(0, COVERS)
    this.look.hide.value.forEach((v, i) => (boxes[i] ? v.set(...boxes[i]) : v.set(0, 0, 0, 0)))
    // What is worn on the leg goes into a boot: it is not drawn below the boot's fur.
    const tucked = covers.includes('ankles') ? J.footL[1] + 0.125 * S : -9
    // Her own top is under a sweater: it is not drawn.
    for (const m of this.meshes) if (m.name === 'top') m.visible = !covers.includes('torso')
    if (!body) return
    const bands = new Vector4(1.335 * S, 0.062 * S, cuff - 0.1 * S, J.upperArmL[1])
    pieces.forEach((piece, n) => {
      files[n]?.scene.traverse((o) => {
        const src = o as SkinnedMesh
        if (!src.isMesh) return
        const role = (src.material as MeshStandardMaterial).name
        const knit = PATTERNS.indexOf(piece.pattern)
        const how: WornLook =
          role === 'trim' || role === 'fur' ? { colour: role === 'fur' ? '#7a5638' : piece.trim, trim: piece.trim, pattern: -1, roughness: 1, metalness: 0, bands, tucked: -9 }
          : role === 'gold' ? { colour: '#e6b450', trim: piece.trim, pattern: 0, roughness: 0.26, metalness: 1, bands, tucked: -9 }
          : role === 'horn' ? { colour: '#9c7852', trim: piece.trim, pattern: 0, roughness: 0.62, metalness: 0, bands, tucked: -9 }
          : role === 'ice' ? { colour: '#d8f2ff', trim: piece.trim, pattern: 0, roughness: 0.1, metalness: 0.25, glow: '#58bcff', bands, tucked: -9 }
          : role === 'glass' ? { colour: piece.main, trim: piece.trim, pattern: 0, roughness: 0.08, metalness: 0.75, bands, tucked: -9 }
          : role === 'dark' ? { colour: '#17171c', trim: piece.trim, pattern: 0, roughness: 0.8, metalness: 0, bands, tucked: -9 }
          : { colour: piece.main, trim: piece.trim, pattern: knit, roughness: knit === 0 ? 0.74 : 0.95, metalness: 0, bands, tucked: piece.covers?.includes('shins') || piece.covers?.includes('feet') ? tucked : -9 }
        const mat = material('cloth', this.look, { x: 0, y: 0, width: 0.001, height: 0.001 }, how)
        const geometry = src.geometry.clone()
        if (!geometry.getAttribute('_muscle')) {
          geometry.setAttribute('_muscle', geometry.getAttribute('skinIndex').clone())
          ;(geometry.getAttribute('_muscle').array as Uint8Array).fill(0)
        }
        const mesh = new SkinnedMesh(geometry, mat)
        mesh.name = `worn:${piece.file}:${src.name}`
        mesh.bind(body.skeleton, body.bindMatrix)
        mesh.frustumCulled = false
        mesh.castShadow = true
        mesh.receiveShadow = body.receiveShadow
        mesh.customDepthMaterial = shadowMaterial()
        body.parent!.add(mesh)
        this.worn.push({ mesh, mat })
        this.meshes.push(mesh)
        if (geometry.getAttribute('_hang0')) this.hangs = body.skeleton
      })
    })
  }

  /** Draws the character the way a universe does, in the colours the athlete chose. */
  setStyle(spec: PerformerStyle | undefined) {
    const style = styleOf(spec)
    this.style = style
    this.look.rimColor.value.set(style.rimColour)
    this.look.shadeTint.value.set(...(style.shadeTint ?? [0.5, 0.48, 0.66]))
    this.look.deep.value = style.deep ?? 0
    const drawn = style.shading !== 'studio'
    this.look.shade.value = style.shading === 'cel' ? 1 : style.shading === 'ink' ? 2 : 0
    this.look.rim.value = style.rim
    if (!style.hairGlow) this.look.hairCharge.value = 0
    for (const mat of this.materials) {
      const kind = this.kinds.get(mat)!
      if (kind === 'skin') { mat.color.set(spec?.skin ?? '#c6c6ce'); if (style.skinWash) mat.color.lerp(new Color(style.skinWash.colour), style.skinWash.amount); mat.roughness = style.roughness; mat.metalness = style.metalness }
      else if (kind === 'hair') { mat.color.set(spec?.hair ?? '#b9b9c2'); mat.roughness = drawn ? 1 : 0.5; mat.metalness = drawn ? 0 : 0.3 }
      else if (kind === 'accent') mat.color.set(spec?.accent ?? '#ecc77f')
      else mat.color.set(style.cloth)
      mat.envMapIntensity = drawn ? 0 : 1
    }
    for (const m of this.meshes) m.receiveShadow = drawn

    // The drawn line round the figure: the body again, slightly larger, seen from inside.
    for (const o of this.outlines) { o.removeFromParent(); (o.material as ShaderMaterial).dispose() }
    this.outlines.length = 0
    if (style.outline > 0) {
      for (const src of this.meshes as SkinnedMesh[]) {
        const m = new SkinnedMesh(src.geometry, new ShaderMaterial({
          side: BackSide,
          uniforms: { uWidth: { value: style.outline * this.rig.body.scale }, uColour: { value: new Color(style.outlineColour) }, uCosmos: this.look.cosmos },
          vertexShader: /* glsl */ `
            #include <common>
            #include <skinning_pars_vertex>
            ${SKIN_DECL}
            uniform float uWidth;
            void main() {
              vec3 objectNormal = normal;
              #include <skinbase_vertex>
              ${SKIN_BLEND}
              #include <skinnormal_vertex>
              vec3 transformed = position;
              #include <skinning_vertex>
              transformed += normalize(objectNormal) * uWidth;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
            }`,
          // The drawn line turns to light when the body turns to sky.
          fragmentShader: 'uniform vec3 uColour; uniform float uCosmos; void main() { gl_FragColor = vec4(mix(uColour, vec3(1.0), uCosmos), 1.0); }',
        }))
        m.bind(src.skeleton, src.bindMatrix)
        m.frustumCulled = false
        src.parent!.add(m)
        this.outlines.push(m)
      }
    }
  }

  /** `dt`: how long ago the last pose was, in seconds of the clock on the wall. Left out (a jump to another moment), nothing swings. */
  pose(p: Pose, dt = 0) {
    const rig = this.rig
    rig.solve(p)
    for (const b of BONES) rig.local(b, this.bones[b].quaternion)
    this.bones.hips.position.copy(rig.pos.hips)
    this.sway(dt)
    this.hang(dt)
  }

  private readonly downs = HANG_FRAMES.map(() => ({ at: new Vector3(0, -1, 0), speed: new Vector3(), live: false }))

  /**
   * What hangs is told which way is down, as the bone it hangs from sees it. It is told a moment late and overshoots a
   * little, as a weight on a string would: so the tail of a hat swings when the head moves and comes to rest.
   */
  private hang(dt: number) {
    const sk = this.hangs
    if (!sk) return
    if (!sk.boneTexture) sk.computeBoneTexture()
    const w = Math.PI * 2 * HANG.rate, k = w * w, c = 2 * HANG.damping * w
    const turn = new Quaternion(), want = new Vector3()
    HANG_FRAMES.forEach((frame, i) => {
      want.set(0, -1, 0).applyQuaternion(turn.copy(this.rig.rot[frame]).invert())
      // What hangs down the front of the chest cannot fall back through it: lying on the back, it lies along the body.
      if (frame === 'upperChest') { want.z = Math.max(0, want.z); if (want.length() < 0.35) want.y -= 0.35 - want.length(); want.normalize() }
      const d = this.downs[i]
      if (!d.live || dt <= 0 || dt > 0.1) { d.at.copy(want); d.speed.set(0, 0, 0); d.live = true }
      else {
        const steps = Math.ceil(dt / 0.008), h = dt / steps
        for (let n = 0; n < steps; n++) {
          d.speed.addScaledVector(want.clone().sub(d.at), k * h).multiplyScalar(Math.max(0, 1 - c * h))
          d.at.addScaledVector(d.speed, h)
        }
        if (d.at.length() < 0.2) d.at.copy(want)
        d.at.normalize()
      }
      const at = HANG_SLOT * 16 + i * 4
      if (sk.boneMatrices.length >= at + 3) { sk.boneMatrices[at] = d.at.x; sk.boneMatrices[at + 1] = d.at.y; sk.boneMatrices[at + 2] = d.at.z }
    })
  }

  private readonly swing = { mass: new Vector3(), speed: new Vector3(), chest: new Vector3(), off: new Vector3(), live: false }

  /**
   * Soft tissue has weight: when the chest moves off quickly it stays behind for a moment, and it swings a little
   * past where it settles. A weight on a spring fixed to the upper chest; how far it is from its place goes to the
   * shaders (`SOFT_SLOT`). Slow movements, which is most of them, hardly move it. A character with no soft tissue skips this.
   */
  private sway(dt: number) {
    if (!this.soft.length) return
    const s = this.swing, chest = this.rig.pos.upperChest
    if (!s.live || dt <= 0 || dt > 0.1 || chest.distanceTo(s.chest) > 0.12) {
      // The first pose, or a jump to another moment: it is simply in its place.
      s.mass.copy(chest); s.speed.set(0, 0, 0); s.live = true
    } else {
      const w = Math.PI * 2 * SOFT_SWING.rate, k = w * w, c = 2 * SOFT_SWING.damping * w
      const steps = Math.ceil(dt / 0.006), h = dt / steps
      const carried = chest.clone().sub(s.chest).divideScalar(dt)
      for (let i = 1; i <= steps; i++) {
        const at = s.chest.clone().lerp(chest, i / steps)
        s.speed.addScaledVector(at.sub(s.mass), k * h).addScaledVector(s.speed.clone().sub(carried), -c * h)
        s.mass.addScaledVector(s.speed, h)
      }
    }
    s.chest.copy(chest)
    s.off.copy(s.mass).sub(chest)
    const most = SOFT_SWING.most * this.rig.body.scale
    if (s.off.length() > most) { s.off.setLength(most); s.mass.copy(chest).add(s.off) }
    for (const sk of this.soft) {
      if (!sk.boneTexture) sk.computeBoneTexture()
      const at = SOFT_SLOT * 16 + 12
      if (sk.boneMatrices.length >= at + 3) { sk.boneMatrices[at] = s.off.x; sk.boneMatrices[at + 1] = s.off.y; sk.boneMatrices[at + 2] = s.off.z }
    }
  }

  dispose() {
    for (const w of this.worn) { w.mesh.geometry.dispose(); w.mat.dispose() }
    for (const o of this.outlines) { o.removeFromParent(); (o.material as ShaderMaterial).dispose() }
    this.materials.forEach((m) => m.dispose())
    this.group.removeFromParent()
  }
}

/** `wear`: what it has on. A thing whose file cannot be had is left off; the character still arrives. */
export async function createActor(id: CharacterId, build: BuildId = 'aura', wear: WornPiece[] = []): Promise<Actor> {
  const [body, ...files] = await Promise.all([loadCharacter(id, build), ...wear.map((w) => loadWear(w.file, id).catch(() => null))])
  const actor = new Actor(id, body as GLTF)
  const got = wear.filter((_, i) => files[i])
  if (got.length) actor.wear(got, files.filter(Boolean) as GLTF[])
  return actor
}
