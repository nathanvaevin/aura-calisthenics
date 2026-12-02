/**
 * How the skin follows the bones.
 *
 * The usual way averages the places each bone would carry a point to. Where
 * two bones are turned far apart (an arm raised overhead, a hand turned palm
 * up) that average falls inside the limb: the shoulder cap caves in and a
 * forearm thins to a ribbon. Here the bones' movements themselves are
 * blended (as dual quaternions) into one rigid movement per point, so a point
 * turns part of the way with each bone and keeps its distance from the joint.
 * The limb keeps its girth however far it turns.
 *
 * Shader text only, shared by everything that draws the body: the body's own
 * materials, its drawn outline, its shadow and the Aura's shells. Put
 * `SKIN_DECL` after `#include <skinning_pars_vertex>` and `SKIN_BLEND` after
 * `#include <skinbase_vertex>`; the rest of three.js's skinning then works
 * on the one blended movement.
 */
import { BONES } from './skeleton'

/**
 * Where the app tells the shaders how far soft tissue has swung with the last movement: the translation of one more
 * "bone" after the real ones. three.js keeps the bones' matrices in a texture with room to spare (34 bones, room
 * for 36), every shader that draws the body already reads that texture, and it belongs to one character: so the
 * swing reaches the body, its outline, its shadow and the Aura alike, with nothing to pass to each of them.
 */
export const SOFT_SLOT = BONES.length

/** How far soft tissue may swing from where it rests, in metres, and how it springs back (cycles a second; 1 would not swing at all). */
export const SOFT_SWING = { most: 0.012, rate: 3.2, damping: 0.42 }

/** How far soft tissue gives, in metres, for each unit that gravity has turned against the chest (upside down is two). She wears a sports top: it is little. */
export const SOFT_GIVE = 0.005

/**
 * What hangs from something worn (the tail of a hat, the ends of a scarf) falls the way gravity pulls, so it is right
 * upside down too. Such a part is built lying straight and carries, per point, where it hangs from, which way it lies
 * at rest, and over what length it bends (`_hang0`, `_hang1`; see `scripts/character/winter.ts`). The app tells the
 * shaders which way is down for each bone something can hang from, as that bone sees it: one more spare "bone" after
 * `SOFT_SLOT`, its first columns one direction each, in the order of `HANG_FRAMES`. A direction of no length (nothing
 * told yet) bends nothing; so does a body with nothing hanging on it, whose points carry no such data.
 */
export const HANG_FRAMES = ['head', 'upperChest'] as const
export const HANG_SLOT = BONES.length + 1
/** How limp it is (1 hangs dead plumb), the furthest it bends from how it was made (radians), and how it swings: cycles a second, and damping. */
export const HANG = { limp: 0.97, most: 3.0, rate: 1.9, damping: 0.5 }

export const SKIN_DECL = /* glsl */ `
#ifdef USE_SKINNING
  // How far this point gives to gravity (soft tissue). Absent from a character that has none, and then it reads 0.
  attribute float _soft;
  // A part that hangs: (the length it bends over, where it hangs from) and (which way it lies at rest, whose gravity it answers to).
  // Absent from everything that does not hang: the first number then reads 0, and nothing is bent.
  attribute vec4 _hang0;
  attribute vec4 _hang1;
  vec4 auraQuat(mat3 m) {
    float t = m[0][0] + m[1][1] + m[2][2];
    if (t > 0.0) { float s = sqrt(t + 1.0) * 2.0; return vec4((m[1][2] - m[2][1]) / s, (m[2][0] - m[0][2]) / s, (m[0][1] - m[1][0]) / s, 0.25 * s); }
    if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) { float s = sqrt(1.0 + m[0][0] - m[1][1] - m[2][2]) * 2.0; return vec4(0.25 * s, (m[1][0] + m[0][1]) / s, (m[2][0] + m[0][2]) / s, (m[1][2] - m[2][1]) / s); }
    if (m[1][1] > m[2][2]) { float s = sqrt(1.0 + m[1][1] - m[0][0] - m[2][2]) * 2.0; return vec4((m[1][0] + m[0][1]) / s, 0.25 * s, (m[2][1] + m[1][2]) / s, (m[2][0] - m[0][2]) / s); }
    float s = sqrt(1.0 + m[2][2] - m[0][0] - m[1][1]) * 2.0;
    return vec4((m[2][0] + m[0][2]) / s, (m[2][1] + m[1][2]) / s, 0.25 * s, (m[0][1] - m[1][0]) / s);
  }
  vec4 auraMul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
  // One bone's movement, as a turn and (in the second half) where it carries things to.
  void auraDual(mat4 m, float w, vec4 like, inout vec4 turn, inout vec4 carry, inout float size) {
    if (w <= 0.0) return;
    float s = length(m[0].xyz);
    vec4 q = auraQuat(mat3(m[0].xyz / s, m[1].xyz / s, m[2].xyz / s));
    // The same turn can be written two ways; take the one on the side of the first bone, or the blend goes the long way round.
    if (dot(q, like) < 0.0) q = -q;
    turn += w * q;
    carry += w * 0.5 * auraMul(vec4(m[3].xyz, 0.0), q);
    size += w * s;
  }
  mat4 auraBlend(mat4 a, mat4 b, mat4 c, mat4 d, vec4 w) {
    float sa = length(a[0].xyz);
    vec4 like = auraQuat(mat3(a[0].xyz / sa, a[1].xyz / sa, a[2].xyz / sa));
    vec4 turn = vec4(0.0), carry = vec4(0.0);
    float size = 0.0;
    auraDual(a, w.x, like, turn, carry, size);
    auraDual(b, w.y, like, turn, carry, size);
    auraDual(c, w.z, like, turn, carry, size);
    auraDual(d, w.w, like, turn, carry, size);
    float n = length(turn);
    if (n < 1e-6) return a;
    turn /= n; carry /= n;
    float total = w.x + w.y + w.z + w.w;
    size /= max(total, 1e-6);
    float x = turn.x, y = turn.y, z = turn.z, r = turn.w;
    vec3 at = 2.0 * auraMul(carry, vec4(-turn.xyz, turn.w)).xyz;
    return mat4(
      vec4(1.0 - 2.0 * (y * y + z * z), 2.0 * (x * y + z * r), 2.0 * (x * z - y * r), 0.0) * size,
      vec4(2.0 * (x * y - z * r), 1.0 - 2.0 * (x * x + z * z), 2.0 * (y * z + x * r), 0.0) * size,
      vec4(2.0 * (x * z + y * r), 2.0 * (y * z - x * r), 1.0 - 2.0 * (x * x + y * y), 0.0) * size,
      vec4(at, 1.0));
  }
#endif
`

export const SKIN_BLEND = /* glsl */ `
#ifdef USE_SKINNING
  {
    mat4 auraSkin = auraBlend(boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight);
    // Soft tissue hangs the way gravity pulls it. Standing is how the body was made, so only the difference from
    // standing is added: nothing upright, towards the head when upside down, a little flatter lying on the back.
    // The upper chest is bone 3; its second column is which way "up along the chest" points now.
    // On top of that, how far it has swung with the last movement (worked out by the app, a spring: Actor.sway).
    if (_soft > 0.0) auraSkin[3].xyz += _soft * (${SOFT_GIVE.toFixed(4)} * (vec3(0.0, -1.0, 0.0) + normalize(getBoneMatrix(3.0)[1].xyz)) + getBoneMatrix(${SOFT_SLOT}.0)[3].xyz);
    if (_hang0.x > 0.0) {
      mat4 downs = getBoneMatrix(${HANG_SLOT}.0);
      vec3 down = _hang1.w < 0.5 ? downs[0].xyz : downs[1].xyz;
      float heavy = length(down);
      vec3 lie = _hang1.xyz, from = _hang0.yzw;
      float far = max(0.0, dot(position - from, lie));
      if (heavy > 0.5 && far > 0.0) {
        down /= heavy;
        // It bends in the plane of how it lies and which way is down, towards down; made pointing straight up, it falls forward.
        vec3 across = down - lie * dot(lie, down);
        float wide = length(across);
        vec3 fore = abs(lie.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
        vec3 toward = wide > 1e-3 ? across / wide : normalize(fore - lie * dot(lie, fore));
        float angle = min(acos(clamp(dot(lie, down), -1.0, 1.0)) * ${HANG.limp.toFixed(2)}, ${HANG.most.toFixed(2)});
        if (angle > 0.002) {
          // An even curve over the first stretch, straight from there on.
          float curved = min(far, _hang0.x), turn = angle * curved / _hang0.x;
          vec3 k = cross(lie, toward);
          float c = cos(turn), s = sin(turn), ic = 1.0 - c;
          mat3 spin = mat3(
            c + k.x * k.x * ic, k.y * k.x * ic + k.z * s, k.z * k.x * ic - k.y * s,
            k.x * k.y * ic - k.z * s, c + k.y * k.y * ic, k.z * k.y * ic + k.x * s,
            k.x * k.z * ic + k.y * s, k.y * k.z * ic - k.x * s, c + k.z * k.z * ic);
          vec3 line = from + (_hang0.x / angle) * (lie * sin(turn) + toward * (1.0 - cos(turn))) + (far - curved) * (lie * cos(angle) + toward * sin(angle));
          auraSkin = auraSkin * mat4(vec4(spin[0], 0.0), vec4(spin[1], 0.0), vec4(spin[2], 0.0), vec4(line - spin * (from + lie * far), 1.0));
        }
        // It cannot hang through the floor: lying down, it lies on it.
        float low = (modelMatrix * (auraSkin * vec4(position, 1.0))).y;
        if (low < 0.012) auraSkin[3].y += 0.012 - low;
      }
    }
    boneMatX = auraSkin; boneMatY = auraSkin; boneMatZ = auraSkin; boneMatW = auraSkin;
  }
#endif
`

/** For a three.js material's own vertex shader. */
export const withSkin = (vertexShader: string) => vertexShader
  .replace('#include <skinning_pars_vertex>', `#include <skinning_pars_vertex>\n${SKIN_DECL}`)
  .replace('#include <skinbase_vertex>', `#include <skinbase_vertex>\n${SKIN_BLEND}`)
