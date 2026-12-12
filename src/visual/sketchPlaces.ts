/**
 * The places of the universes being sketched, as shader text for `backdrop.ts` (VISUALS.md §17).
 *
 * 22 · The high terrace (The Ascension): a terrace of pale stone on a mountain, columns being raised round it.
 * 23 · The grove (The Grounded): a clearing in an old wood, a great tree at its side and still water behind.
 * 24 · The outpost (The Frontier): a camp on a plateau of red rock, table lands going away under a huge sky.
 * 25 · The ashfield (The Phoenix): ground a fire has been over, a great burnt tree, and what comes back.
 * 26 · The river (The Flow, added 2026-12-12): smooth rock, and water that finds its course and runs down to the sea.
 * 27 · The lake (The Stillness, added 2026-12-12): a jetty on wide water, which settles until it holds the night sky.
 * 28 · The park (The Circle, added 2026-12-12): bars in a park at dusk; lamps come on, people arrive, a fire is lit.
 * 29 · The hall (The Arena, added 2026-12-12): one lamp over a bare floor; the floor is marked, the stands fill, every light comes on.
 * 30 · The yard (The Playground, added 2026-12-12): a walled yard with one bar; it is painted, and given bars, rings, boxes and flags.
 * 31 · The spotlight (The Stage, added 2026-12-12): a rehearsal room with a mirror; a black floor and one lamp, a curtain and colour, a full stage.
 * 32 · The studio (The Atelier, added 2026-12-12): a block of stone in a bare room with a north window; each stage takes more of the stone off a figure.
 * 33 · The roof garden (The Daybreak, added 2026-12-12): a garden on a roof before dawn; colour in the sky, the sun over the town, full morning.
 * 34 · The skyline (The Rooftops, added 2026-12-12): one flat roof with a bar before sunrise; a plank and a ladder, a water tower and washing, the whole city lit.
 *
 * What is new about them: each changes with how far its athlete has come. `uStage` runs from 0 (the first day) to 3,
 * and the place is painted for that point: the mountain's summit sinks from overhead to underfoot and the sun comes
 * up; the wood comes into leaf and then into its evening; lands that were not known show themselves and are lit; the
 * burnt ground greens over and the tree is in leaf again. One place, not four pictures: moving along it is something
 * to watch (`Backdrop.progress`).
 *
 * Sketches, for the owner to judge (Prompt 03 of the Master Pack, 2026-12-08): they stand in no list an athlete has
 * (`SKETCH_PLACES` in `scenes.ts`). Painted by rule, as every place is, and taken from no existing work.
 */
export const SKETCH_PLACES_GLSL = /* glsl */ `
#if SCENE == 22
  // A mountain morning. 's': how far up the athlete is, from the foot before dawn (0) to the top at sunrise (3).
  vec3 ascentSky(vec3 d, float s) {
    float el = asin(clamp(d.y, -1.0, 1.0));
    float day = smoothstep(0.0, 3.0, s);
    vec3 c = mix(mix(vec3(0.3, 0.32, 0.54), vec3(0.98, 0.7, 0.46), day), mix(vec3(0.09, 0.12, 0.3), vec3(0.42, 0.56, 0.86), day), smoothstep(-0.02, 0.11, el));
    c = mix(c, mix(vec3(0.02, 0.03, 0.11), vec3(0.16, 0.34, 0.76), day), smoothstep(0.1, 0.46, el));
    float toSun = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(0.035, 0.0, -1.0))));
    c += vec3(1.0, 0.7, 0.4) * pow(toSun, 24.0) * exp(-abs(el) * 9.0) * (0.16 + 0.2 * day);
    c += vec3(0.9, 0.95, 1.0) * starsAt(d, 90.0, 0.1) * smoothstep(0.08, 0.3, el) * (1.0 - smoothstep(0.0, 1.6, s));
    return c;
  }
#endif
#if SCENE == 23
  // Leaves seen flat: heaps of them, with gaps the light comes through.
  float leafage(vec2 q) { return noise(q) * 0.55 + noise(q * 2.7 + 3.1) * 0.3 + noise(q * 6.3 + 9.2) * 0.15; }
#endif
#if SCENE == 24
  // Table land: rock that goes up in steps, level on top of each.
  float tableLand(vec2 ring, float f, float seed) {
    float n = noise(ring * f + seed) * 0.7 + noise(ring * f * 2.3 + seed * 3.0) * 0.3;
    return (floor(n * 4.0) + smoothstep(0.0, 0.22, fract(n * 4.0))) / 4.0;
  }
#endif
#if SCENE == 25
  // Where the ground has split: thin lines that wander.
  float veins(vec2 p) { return 1.0 - smoothstep(0.0, 0.03, abs(fbm(p) - 0.5)); }
#endif
#if SCENE == 26
  // Where the river's middle lies, for how far down the valley one is. It never runs straight.
  float riverMid(float z) { return 2.6 * sin(z * 0.32 + 0.9) + 0.35 * sin(z * 1.1 + 2.0); }
#endif
#if SCENE == 27
  // The far shore of the lake: a low line of hills.
  float lakeCrest(vec2 ring) { return 0.018 + 0.034 * noise(ring * 2.2 + 5.0) + 0.012 * noise(ring * 6.0 + 1.0) + 0.004 * noise(ring * 23.0); }
  // What stands over the lake, for any direction above the horizon: the water is given the same to hold.
  // 's': an overcast dusk with rain in it (0), the rain over and mist lying (1), a clear evening (2), night with the moon up (3).
  vec3 lakeView(vec3 d, float s) {
    float el = asin(clamp(d.y, -1.0, 1.0));
    float az = atan(d.z, d.x);
    vec2 ring = vec2(cos(az), sin(az));
    float back = atan(d.x, -d.z);
    float clear = smoothstep(0.4, 1.9, s), night = smoothstep(1.2, 3.0, s);
    vec3 low = mix(mix(vec3(0.5, 0.52, 0.6), vec3(0.78, 0.52, 0.62), clear), vec3(0.11, 0.13, 0.36), night);
    vec3 high = mix(mix(vec3(0.33, 0.35, 0.45), vec3(0.26, 0.26, 0.54), clear), vec3(0.02, 0.025, 0.1), night);
    vec3 c = mix(low, high, smoothstep(0.0, 0.34, el));
    float cover = smoothstep(0.3, 0.75, band(ring, el, 2.0, 0.0)) * (1.0 - clear);
    c = mix(c, vec3(0.42, 0.44, 0.54), cover * 0.6);
    c += vec3(0.95, 0.96, 1.0) * (starsAt(d, 85.0, 0.13) + 0.6 * starsAt(d, 170.0, 0.1)) * smoothstep(0.02, 0.12, el) * night;
    // The moon comes up behind the far shore, and stands clear of it at the last.
    float crest = lakeCrest(ring);
    float up = smoothstep(1.1, 1.7, s);
    vec2 mq = vec2(wrap(back - 0.07) * cos(el), el - (mix(-0.05, 0.05, smoothstep(1.2, 2.0, s)) + 0.045 * smoothstep(2.0, 3.0, s)));
    float md = length(mq);
    // Nothing of it shows through the hills.
    float clearOf = smoothstep(crest, crest + 0.003, el);
    c = mix(c, vec3(0.98, 0.96, 0.9) * (0.86 + 0.14 * noise(mq * 120.0)), smoothstep(0.03, 0.027, md) * up * clearOf);
    c += vec3(0.75, 0.8, 1.0) * (exp(-md * md * 110.0) * 0.3 * clearOf + exp(-md * md * 14.0) * 0.07) * up;
    if (el < crest) {
      vec3 land = mix(mix(vec3(0.3, 0.32, 0.4), vec3(0.3, 0.24, 0.42), clear), vec3(0.05, 0.06, 0.16), night);
      land += vec3(0.5, 0.55, 0.8) * smoothstep(crest - 0.012, crest, el) * 0.22 * night;
      c = mix(c, land, 0.92);
    }
    // Mist where the water ends, until the evening clears.
    float mist = (1.0 - smoothstep(1.0, 2.4, s)) * exp(-abs(el - 0.012) * 40.0);
    c = mix(c, vec3(0.7, 0.72, 0.8), mist * 0.75);
    return c;
  }
#endif
#if SCENE == 28
  // Where the park's lamps stand, going back into it, and the stage each is lit from: x, z, stage.
  vec3 parkLamp(float k) {
    if (k < 0.5) return vec3(1.55, -7.5, -1.0);
    if (k < 1.5) return vec3(-1.65, -8.0, 0.4);
    if (k < 2.5) return vec3(2.7, -11.0, 0.9);
    if (k < 3.5) return vec3(-2.8, -11.5, 1.5);
    if (k < 4.5) return vec3(0.9, -13.5, 2.0);
    if (k < 5.5) return vec3(-1.1, -14.5, 2.3);
    return vec3(3.5, -15.0, 2.5);
  }
  // Warm bulbs on a string that hangs in swags: 'u' along it, 'v' above the line it hangs from.
  float parkBulbs(float u, float v, float span, float sag, float gap, float px) {
    float q = fract(u / span) - 0.5;
    float hangs = v + sag * (1.0 - 4.0 * q * q);
    float at = (fract(u / gap) - 0.5) * gap;
    float dd = length(vec2(at, hangs + 0.04));
    return (1.0 - smoothstep(0.04 - px, 0.04 + px, dd)) * 1.3 + exp(-dd * dd * 70.0) * 0.5;
  }
  // Someone standing there, as a shape and no more: legs, trunk, shoulders, head. 'grow' 0 to 1 as they arrive.
  void parkFigure(vec3 o, vec3 d, vec2 at, float tall, float lean, float grow, vec3 L, vec3 base, vec3 hot, inout vec3 col, inout float zb) {
    if (grow <= 0.0) return;
    float h = tall * grow;
    vec3 hip = vec3(at.x + lean * 0.3, 0.5 * h, at.y), neck = vec3(at.x + lean, 0.83 * h, at.y);
    rod(o, d, vec3(at.x - 0.1, 0.08, at.y), hip - vec3(0.06, 0.0, 0.0), 0.08, L, base, hot, col, zb);
    rod(o, d, vec3(at.x + 0.1, 0.08, at.y), hip + vec3(0.06, 0.0, 0.0), 0.08, L, base, hot, col, zb);
    rod(o, d, hip, neck - vec3(0.0, 0.06, 0.0), 0.14, L, base, hot, col, zb);
    rod(o, d, neck - vec3(0.17, 0.03, 0.0), neck + vec3(0.17, -0.03, 0.0), 0.085, L, base, hot, col, zb);
    rod(o, d, neck + vec3(lean * 0.2, 0.125 * h, 0.0), neck + vec3(lean * 0.2, 0.14 * h, 0.0), 0.1, L, base, hot, col, zb);
  }
#endif
#if SCENE == 29
  // How near a ray passes to a beam of light from 'a' to 'b', and how far along the beam that is.
  float hallBeam(vec3 o, vec3 d, vec3 a, vec3 b, out float along) {
    vec3 ab = b - a, ao = a - o;
    float bb = dot(ab, ab), bd = dot(ab, d), ad = dot(ao, d), aab = dot(ao, ab);
    along = clamp((bd * ad - aab) / max(bb - bd * bd, 1e-5), 0.0, 1.0);
    float t = ad + bd * along;
    return t > 0.0 ? length((o + d * t) - (a + ab * along)) : 1e3;
  }
#endif
#if SCENE == 30
  // The four paints of the yard.
  vec3 yardPaint(float k) {
    k = mod(k, 4.0);
    return k < 0.5 ? vec3(0.98, 0.78, 0.2) : k < 1.5 ? vec3(0.16, 0.44, 0.82) : k < 2.5 ? vec3(0.96, 0.4, 0.34) : vec3(0.12, 0.66, 0.6);
  }
  // Flags on a line that hangs in swags: 'u' along it, 'v' above the line it hangs from. The colour, and how much of a flag is there.
  vec4 yardFlags(float u, float v, float span, float sag, float gap, float px) {
    float q = fract(u / span) - 0.5;
    float hangs = v + sag * (1.0 - 4.0 * q * q);
    float id = floor(u / gap), at = (fract(u / gap) - 0.5) * gap;
    float deep = gap * 0.95;
    float wide = 0.46 * gap * (1.0 + hangs / deep);
    float flag = step(hangs, 0.0) * step(-deep, hangs) * (1.0 - smoothstep(wide - px, wide + px, abs(at)));
    float line = 1.0 - smoothstep(0.01, 0.014 + px, abs(hangs));
    return vec4(mix(vec3(0.16, 0.16, 0.18), yardPaint(id), flag), max(flag, line * 0.7));
  }
  // The wall round the yard: 'q' along it and up. Bare concrete at first; then it is painted, a little more each stage.
  vec3 yardWall(vec2 q, float s, float px) {
    float x = mod(q.x + 5.236, 10.472) - 5.236, y = q.y;
    vec3 c = vec3(0.47, 0.47, 0.49) * (0.8 + 0.28 * fbm(q * vec2(0.9, 1.4) + 3.0));
    c *= 0.86 + 0.14 * noise(vec2(q.x * 3.0, q.y * 0.35));
    c *= 1.0 - 0.16 * (1.0 - smoothstep(0.012, 0.025 + px, (0.5 - abs(fract(q.x / 2.4 + 0.5) - 0.5)) * 2.4));
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    // At the last the bare wall is painted over, pale, and the shapes stand on that.
    c = mix(c, vec3(0.74, 0.68, 0.57) * (0.92 + 0.1 * noise(q * 5.0)), three);
    // A band along the foot, its edge a wave.
    c = mix(c, yardPaint(1.0), (1.0 - smoothstep(0.0, 0.02 + px, y - 0.95 - 0.16 * sin(q.x * 1.5))) * one);
    // A disc, high on the left.
    c = mix(c, yardPaint(0.0), (1.0 - smoothstep(0.95, 0.97 + px, length(vec2(x + 1.85, y - 3.2)))) * one);
    // An arch on the right, and a zigzag between.
    float arch = length(vec2(x - 1.95, y - 1.9));
    c = mix(c, yardPaint(2.0), (1.0 - smoothstep(0.0, 0.02 + px, abs(arch - 1.25) - 0.22)) * step(1.9, y) * two);
    c = mix(c, yardPaint(3.0), (1.0 - smoothstep(0.0, 0.02 + px, abs(arch - 0.7) - 0.16)) * step(1.9, y) * two);
    float zig = abs(fract(x / 0.9) - 0.5) * 0.9;
    c = mix(c, vec3(0.95, 0.94, 0.9), (1.0 - smoothstep(0.06, 0.08 + px, abs(y - 3.85 - zig * 0.7))) * step(abs(x), 1.2) * two);
    // And at the last, the rest of it: a disc over the middle, spots, a stair of blocks.
    c = mix(c, yardPaint(1.0), (1.0 - smoothstep(0.55, 0.57 + px, length(vec2(x, y - 3.05)))) * three);
    vec2 sp = vec2(mod(x, 0.7) - 0.35, mod(y, 0.7) - 0.35);
    c = mix(c, yardPaint(2.0), (1.0 - smoothstep(0.11, 0.13 + px, length(sp))) * step(3.3, abs(x)) * step(abs(x), 4.8) * step(1.3, y) * step(y, 4.0) * three);
    float stair = floor((x + 1.3) / 0.5);
    c = mix(c, yardPaint(3.0), step(-3.2, x) * step(x, -1.3) * step(1.25, y) * step(y, 1.25 - stair * 0.28) * three);
    return c;
  }
#endif
#if SCENE == 31
  // How near a ray passes to the middle of a spotlight's beam from 'a' to 'b', and how far along the beam that is.
  float spotBeam(vec3 o, vec3 d, vec3 a, vec3 b, out float along) {
    vec3 ab = b - a, ao = a - o;
    float bb = dot(ab, ab), bd = dot(ab, d), ad = dot(ao, d), aab = dot(ao, ab);
    along = clamp((bd * ad - aab) / max(bb - bd * bd, 1e-5), 0.0, 1.0);
    float t = ad + bd * along;
    return t > 0.0 ? length((o + d * t) - (a + ab * along)) : 1e3;
  }
  // Where the lamps hang, where each points, and the stage it is lit from. The last four move.
  vec3 spotFrom(float k) { return k < 0.5 ? vec3(-2.0, 6.4, -7.5) : k < 1.5 ? vec3(2.4, 6.4, -7.5) : k < 2.5 ? vec3(-0.6, 6.4, -8.0) : k < 3.5 ? vec3(1.4, 6.4, -8.0) : k < 4.5 ? vec3(-2.6, 6.4, -7.0) : vec3(0.4, 6.4, -8.2); }
  vec3 spotTo(float k) {
    if (k < 0.5) return vec3(0.3, 0.0, -0.5);
    if (k < 1.5) return vec3(-0.9, 0.0, -2.0);
    if (k < 2.5) return vec3(1.3, 0.0, -3.0);
    return vec3(1.7 * sin(uTime * 0.35 + k * 2.1), 0.0, -2.6 + 1.6 * cos(uTime * 0.28 + k * 1.3));
  }
  vec3 spotTint(float k) { return k < 0.5 ? vec3(1.0, 0.95, 0.86) : k < 1.5 ? vec3(1.0, 0.3, 0.72) : k < 2.5 ? vec3(0.55, 0.36, 1.0) : k < 3.5 ? vec3(1.0, 0.76, 0.34) : k < 4.5 ? vec3(1.0, 0.36, 0.8) : vec3(0.62, 0.45, 1.0); }
  float spotOn(float k, float s) { return k < 0.5 ? smoothstep(0.5, 1.0, s) : k < 2.5 ? smoothstep(1.5, 2.0, s) : smoothstep(2.4, 2.9, s); }
  // The wall at the back: 'q' across it and up. A mirror and a rail in a rehearsal room; then the curtain closes over it.
  vec3 spotBack(vec2 q, float s, float px) {
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float work = 1.0 - 0.86 * one;
    vec3 c = vec3(0.34, 0.33, 0.35) * (0.86 + 0.2 * fbm(q * 1.1 + 2.0)) * (0.1 + 0.9 * work);
    c = mix(c, vec3(0.16, 0.14, 0.14) * (0.3 + 0.7 * work), step(q.y, 0.22));
    // The mirror: what it shows is the room, greyer, and the work lamp as a blur.
    float glass = (1.0 - smoothstep(3.6, 3.62 + px, abs(q.x))) * smoothstep(0.34, 0.36 + px, q.y) * (1.0 - smoothstep(2.75, 2.77 + px, q.y));
    vec3 mir = mix(vec3(0.2, 0.22, 0.26), vec3(0.4, 0.43, 0.48), smoothstep(0.3, 2.7, q.y)) * (0.1 + 0.9 * work);
    mir += vec3(1.0, 0.88, 0.7) * exp(-dot(q - vec2(-1.5, 2.5), q - vec2(-1.5, 2.5)) * 1.4) * 0.4 * work;
    mir += vec3(0.9, 0.86, 0.8) * exp(-dot(q - vec2(0.0, 1.2), q - vec2(0.0, 1.2)) * 0.9) * 0.2 * one;
    mir *= 1.0 - 0.45 * (1.0 - smoothstep(0.008, 0.02 + px, (0.5 - abs(fract(q.x / 1.2 + 0.5) - 0.5)) * 1.2));
    c = mix(c, mir, glass);
    // The curtain, drawn across from both sides.
    float gap = 4.6 * (1.0 - two) - 0.2;
    float cur = smoothstep(gap, gap + 0.06, abs(q.x)) * step(0.001, two);
    float fold = sin(q.x * 6.5 + 1.4 * sin(q.x * 2.1 + 0.6)) * 0.5 + 0.5;
    vec3 drape = mix(vec3(0.16, 0.02, 0.13), vec3(0.55, 0.09, 0.38), fold * fold) * (0.42 + 0.14 * two + 0.1 * three);
    // Lamps at its foot, at the last, each laying a fan of light up the folds.
    float fan = (fract(q.x / 1.5 + 0.5) - 0.5) * 1.5;
    float lift = exp(-fan * fan * (1.6 + 2.2 / (0.3 + q.y))) * exp(-q.y * 0.42);
    drape += mix(vec3(1.0, 0.72, 0.36), vec3(1.0, 0.36, 0.7), fold) * lift * (0.1 + 0.22 * fold) * three;
    // And a pelmet over it, its edge in swags, with a gold cord.
    float edge = 3.1 + 0.24 * abs(sin(q.x * 1.9));
    vec3 pel = mix(vec3(0.22, 0.03, 0.2), vec3(0.5, 0.08, 0.4), 0.5 + 0.5 * sin(q.x * 11.0)) * (0.6 + 0.4 * three);
    drape = mix(drape, pel, smoothstep(edge, edge + 0.02 + px, q.y) * three);
    drape = mix(drape, vec3(0.95, 0.74, 0.34), (1.0 - smoothstep(0.03, 0.045 + px, abs(q.y - edge))) * three);
    return mix(c, drape, cur);
  }
#endif
#if SCENE == 32
  // A standing figure, one arm raised, as a sculptor would block it in: 'at' its feet, 'tall' its height, 'thick' how much stone is still on it.
  void studioFigure(vec3 o, vec3 d, vec3 at, float tall, float thick, vec3 L, vec3 base, vec3 hot, inout vec3 col, inout float zb) {
    float h = tall, r = tall * thick;
    vec3 kneeL = at + vec3(-0.065, 0.27, 0.02) * h, kneeR = at + vec3(0.075, 0.28, -0.025) * h;
    vec3 hip = at + vec3(0.0, 0.52, 0.0) * h, chest = at + vec3(-0.012, 0.74, 0.0) * h, neck = at + vec3(-0.018, 0.83, 0.0) * h;
    rod(o, d, at + vec3(-0.07, 0.0, 0.0) * h, kneeL, 0.032 * r, L, base, hot, col, zb);
    rod(o, d, kneeL, hip + vec3(-0.05, 0.0, 0.0) * h, 0.044 * r, L, base, hot, col, zb);
    rod(o, d, at + vec3(0.09, 0.0, 0.0) * h, kneeR, 0.032 * r, L, base, hot, col, zb);
    rod(o, d, kneeR, hip + vec3(0.05, 0.0, 0.0) * h, 0.044 * r, L, base, hot, col, zb);
    rod(o, d, hip, chest, 0.074 * r, L, base, hot, col, zb);
    rod(o, d, chest + vec3(-0.1, 0.035, 0.0) * h, chest + vec3(0.1, 0.035, 0.0) * h, 0.042 * r, L, base, hot, col, zb);
    rod(o, d, neck + vec3(0.0, 0.05, 0.0) * h, neck + vec3(0.0, 0.065, 0.0) * h, 0.056 * r, L, base, hot, col, zb);
    vec3 elbowU = chest + vec3(0.165, 0.15, 0.0) * h, elbowD = chest + vec3(-0.15, -0.14, 0.0) * h;
    rod(o, d, chest + vec3(0.12, 0.035, 0.0) * h, elbowU, 0.03 * r, L, base, hot, col, zb);
    rod(o, d, elbowU, chest + vec3(0.12, 0.34, 0.0) * h, 0.026 * r, L, base, hot, col, zb);
    rod(o, d, chest + vec3(-0.12, 0.035, 0.0) * h, elbowD, 0.03 * r, L, base, hot, col, zb);
    rod(o, d, elbowD, chest + vec3(-0.13, -0.3, 0.02) * h, 0.026 * r, L, base, hot, col, zb);
  }
  // How far a place on a sheet is from a stroke drawn from 'a' to 'b'.
  float studioStroke(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  }
  // The wall at the back: 'q' across it and up. A tall window to the north, and what is pinned up beside it.
  vec3 studioBack(vec2 q, float s, float px) {
    float full = smoothstep(0.0, 3.0, s), day = 0.3 + 0.7 * full;
    vec3 c = vec3(0.6, 0.58, 0.54) * (0.88 + 0.16 * fbm(q * 1.3 + 1.0)) * (0.4 + 0.26 * day);
    // Lighter by the window, where the day comes in.
    c *= 1.0 + 0.25 * day * exp(-abs(q.x + 1.45) * 0.5);
    c = mix(c, vec3(0.3, 0.27, 0.24) * (0.4 + 0.4 * day), step(q.y, 0.18));
    vec2 w = q - vec2(-1.45, 2.55);
    float inW = (1.0 - smoothstep(0.95, 0.96 + px, abs(w.x))) * (1.0 - smoothstep(1.65, 1.66 + px, abs(w.y)));
    float reveal = (1.0 - smoothstep(1.03, 1.04 + px, abs(w.x))) * (1.0 - smoothstep(1.73, 1.74 + px, abs(w.y)));
    c = mix(c, vec3(0.74, 0.72, 0.68) * (0.4 + 0.5 * day), reveal);
    // North light: no sun in it, only sky, and the roofs across the way.
    vec3 sky = mix(vec3(0.6, 0.64, 0.68), vec3(0.78, 0.82, 0.85), smoothstep(-1.65, 1.65, w.y)) * (0.4 + 0.4 * day);
    float roofs = 1.25 + 0.3 * step(0.5, fract(q.x * 0.9 + 0.2)) + 0.16 * step(0.6, fract(q.x * 2.3 + 0.3));
    sky = mix(sky, vec3(0.36, 0.37, 0.41) * (0.45 + 0.55 * day), step(q.y, roofs) * 0.85);
    float bx = (0.5 - abs(fract((w.x + 0.95) / 0.633) - 0.5)) * 0.633, by = (0.5 - abs(fract((w.y + 1.65) / 0.66) - 0.5)) * 0.66;
    sky = mix(sky, vec3(0.17, 0.17, 0.18), 1.0 - smoothstep(0.02, 0.03 + px, min(bx, by)));
    c = mix(c, sky, inW);
    // Drawings pinned up, more of them as the work goes on: a sheet, and a few lines of charcoal.
    for (int i = 0; i < 6; i++) {
      float k = float(i);
      vec2 at = i == 0 ? vec2(0.55, 3.45) : i == 1 ? vec2(1.15, 3.3) : i == 2 ? vec2(1.72, 3.5) : i == 3 ? vec2(1.7, 2.62) : i == 4 ? vec2(0.05, 3.55) : vec2(2.3, 3.2);
      float from = i < 1 ? 0.5 : i < 3 ? 1.5 : 2.4;
      float there = smoothstep(from, from + 0.4, s);
      if (there <= 0.0) continue;
      float lean = 0.06 * sin(k * 2.7);
      vec2 e = q - at; e = vec2(e.x + e.y * lean, e.y - e.x * lean);
      float sheet = (1.0 - smoothstep(0.2, 0.205 + px, abs(e.x))) * (1.0 - smoothstep(0.28, 0.285 + px, abs(e.y)));
      vec3 paper = vec3(0.84, 0.81, 0.74) * (0.5 + 0.4 * day);
      // A study of a figure, each a little different: head, trunk, legs, an arm.
      float sway = 0.03 * sin(k * 1.9);
      float near = abs(length(e - vec2(sway, 0.19)) - 0.03);
      near = min(near, abs(length((e - vec2(sway * 0.5, 0.075)) * vec2(1.0, 0.55)) - 0.048));
      near = min(near, studioStroke(e, vec2(-0.025, -0.01), vec2(-0.055 - sway, -0.22)));
      near = min(near, studioStroke(e, vec2(0.025, -0.01), vec2(0.06 - sway, -0.22)));
      near = min(near, studioStroke(e, vec2(0.045, 0.13), vec2(0.1 + sway, 0.2 + 0.05 * cos(k * 2.3))));
      near = min(near, studioStroke(e, vec2(-0.045, 0.13), vec2(-0.09, 0.02)));
      float mark = 1.0 - smoothstep(0.006, 0.013 + px, near);
      paper = mix(paper, vec3(0.24, 0.22, 0.21), mark * 0.7);
      c = mix(c, paper, sheet * there);
    }
    return c;
  }
#endif
#if SCENE == 33
  // Where the sun is at a stage: under the roofs, then at them, then over them. A little to the right of straight ahead.
  vec3 gardenSun(float s) {
    float up = -0.075 + 0.05 * smoothstep(0.5, 1.0, s) + 0.07 * smoothstep(1.5, 2.0, s) + 0.08 * smoothstep(2.4, 2.9, s);
    return vec3(sin(0.105) * cos(up), sin(up), -cos(0.105) * cos(up));
  }
  // The sky of a morning, from the dark to the clear day.
  vec3 gardenSky(vec3 d, float s) {
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float el = asin(clamp(d.y, -1.0, 1.0)), ax = atan(d.x, -d.z);
    vec3 sun = gardenSun(s);
    float toSun = acos(clamp(dot(d, sun), -1.0, 1.0)), side = ax - 0.105;
    float h = smoothstep(0.0, 0.3, el);
    vec3 high = mix(mix(mix(vec3(0.03, 0.045, 0.12), vec3(0.1, 0.14, 0.32), one), vec3(0.24, 0.38, 0.62), two), vec3(0.2, 0.42, 0.76), three);
    vec3 low = mix(mix(mix(vec3(0.09, 0.11, 0.22), vec3(0.62, 0.36, 0.36), one), vec3(0.86, 0.62, 0.44), two), vec3(0.58, 0.7, 0.84), three);
    vec3 c = mix(low, high, pow(h, 0.7));
    // Where it is coming up, the colour gathers along the roofs.
    float glow = exp(-side * side * (2.5 - 1.2 * two)) * exp(-max(el, 0.0) * (16.0 - 7.0 * two));
    c += mix(vec3(0.5, 0.2, 0.12), vec3(0.6, 0.42, 0.2), two) * glow * (0.15 + 0.85 * one) * (1.0 - 0.8 * three);
    // Thin cloud, lit from under while the sun is low.
    float cloud = smoothstep(0.52, 0.8, fbm(vec2(ax * 3.0 + uTime * 0.004, el * 26.0))) * smoothstep(0.03, 0.09, el) * (1.0 - smoothstep(0.2, 0.32, el));
    c = mix(c, mix(mix(vec3(0.12, 0.13, 0.24), vec3(0.9, 0.5, 0.46), one), vec3(0.95, 0.9, 0.84), three), cloud * (0.5 - 0.2 * three));
    c += vec3(0.9, 0.92, 1.0) * starsAt(d, 80.0, 0.12) * smoothstep(0.08, 0.2, el) * (1.0 - one) * 0.8;
    // The sun itself, kept small.
    vec3 disc = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.95, 0.82), three);
    c = mix(c, disc, (1.0 - smoothstep(0.015, 0.018, toSun)) * two);
    c += disc * exp(-toSun * toSun * 90.0) * 0.25 * two;
    return c;
  }
  // A row of the town at a distance: 'u' along it, 'y' the height there. Whether a house is in the way, whether it is a window (and which), whether it is the roof.
  vec3 gardenRow(float u, float y, float wide, float low, float tall, float seed, float calm) {
    float id = floor(u / wide), q = fract(u / wide);
    float h1 = hash(vec2(id, seed)), h2 = hash(vec2(id + 7.0, seed * 3.0));
    float top = low + tall * h1 * calm;
    // Some have a gable, some are flat; a chimney on a few.
    float roof = top + (h2 < 0.6 ? (0.5 - abs(q - 0.5)) * wide * 0.55 * calm : 0.0);
    roof = max(roof, top + (h2 > 0.45 && q > 0.7 && q < 0.8 ? 0.9 : 0.0));
    float inside = step(y, roof) * step(0.03, q) * step(q, 0.97);
    vec2 cell = vec2(fract(u / (wide / 3.0)), fract(y / 1.5));
    float win = step(0.3, cell.x) * step(cell.x, 0.7) * step(0.3, cell.y) * step(cell.y, 0.78) * step(y, top - 0.3);
    float lit = hash(vec2(floor(u / (wide / 3.0)) + seed * 11.0, floor(y / 1.5)));
    return vec3(inside, win * lit, step(top, y));
  }
  // A ball of leaves. -1: not met.
  float gardenBall(vec3 o, vec3 d, vec3 c, float r, out vec3 n) {
    vec3 q = o - c;
    float b = dot(q, d), disc = b * b - dot(q, q) + r * r;
    if (disc < 0.0) return -1.0;
    float t = -b - sqrt(disc);
    if (t < 0.0) return -1.0;
    n = normalize(q + d * t);
    return t;
  }
#endif
#if SCENE == 34
  // The sky over the city: navy, and a band of orange along the roofs that is wider every stage.
  vec3 skylineSky(vec3 d, float s) {
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float lift = 0.2 + 0.2 * one + 0.25 * two + 0.35 * three;
    float el = asin(clamp(d.y, -1.0, 1.0)), e = max(el, 0.0), ax = atan(d.x, -d.z), side = ax - 0.05;
    vec3 high = mix(vec3(0.02, 0.03, 0.09), vec3(0.06, 0.1, 0.27), lift);
    vec3 mid = mix(vec3(0.05, 0.06, 0.16), vec3(0.44, 0.2, 0.32), lift);
    vec3 low = mix(vec3(0.2, 0.1, 0.1), vec3(1.0, 0.5, 0.16), lift);
    vec3 c = mix(low, mid, smoothstep(0.0, 0.03 + 0.1 * lift, e));
    c = mix(c, high, smoothstep(0.03 + 0.07 * lift, 0.16 + 0.2 * lift, e));
    c += vec3(1.0, 0.45, 0.12) * exp(-side * side * (7.0 - 4.0 * lift)) * exp(-e * (28.0 - 14.0 * lift)) * lift * 0.5;
    float cloud = smoothstep(0.55, 0.8, fbm(vec2(ax * 2.5 + uTime * 0.003, el * 30.0 + 2.0))) * smoothstep(0.04, 0.1, el) * (1.0 - smoothstep(0.22, 0.34, el));
    c = mix(c, mix(vec3(0.06, 0.07, 0.15), vec3(0.95, 0.42, 0.3), lift), cloud * 0.5);
    c += vec3(0.9, 0.92, 1.0) * starsAt(d, 80.0, 0.12) * smoothstep(0.1, 0.22, el) * (1.0 - 0.85 * three) * 0.8;
    // At the last the sun is on the edge of the city.
    vec3 sun = normalize(vec3(sin(0.05), 0.05, -cos(0.05)));
    float toSun = acos(clamp(dot(d, sun), -1.0, 1.0));
    c = mix(c, vec3(1.0, 0.82, 0.5), (1.0 - smoothstep(0.015, 0.018, toSun)) * three);
    c += vec3(1.0, 0.6, 0.25) * exp(-toSun * toSun * 60.0) * 0.3 * three;
    return c;
  }
  // The side of a building: 'p' where it is met, 'n' the face. Windows, and a share of them with a lamp on.
  vec3 skylineFront(vec3 p, vec3 n, float seed, float lamps, vec3 wall) {
    float u = abs(n.x) > 0.5 ? p.z : p.x;
    vec2 cell = vec2(fract(u / 0.95), fract(p.y / 1.3)), id = vec2(floor(u / 0.95), floor(p.y / 1.3));
    float win = step(0.32, cell.x) * step(cell.x, 0.68) * step(0.3, cell.y) * step(cell.y, 0.72) * (1.0 - 0.6 * step(abs(cell.x - 0.5), 0.02));
    float lit = step(hash(id + seed), lamps);
    vec3 c = wall * (0.9 + 0.2 * noise(vec2(u * 0.7, p.y * 3.0)));
    return mix(c, mix(wall * 0.5, vec3(0.95, 0.66, 0.34) * (0.6 + 0.4 * hash(id * 1.7 + seed)), lit), win);
  }
  // Bulbs on a string that hangs in swags: 'u' along it, 'v' above the line it hangs from.
  float skylineBulbs(float u, float v, float span, float sag, float gap, float px) {
    float q = fract(u / span) - 0.5;
    float hangs = v + sag * (1.0 - 4.0 * q * q);
    float at = (fract(u / gap) - 0.5) * gap;
    float dd = length(vec2(at, hangs + 0.05));
    return (1.0 - smoothstep(0.045 - px, 0.045 + px, dd)) * 1.3 + exp(-dd * dd * 60.0) * 0.5;
  }
#endif
`

export const SKETCH_PLACES_MAIN = /* glsl */ `
#elif SCENE == 22
  o = within(o, 8.6);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, day = smoothstep(0.0, 3.0, s), sunUp = smoothstep(0.4, 1.5, s);
    float back = atan(d.x, -d.z);
    vec3 gold = vec3(1.0, 0.8, 0.46);
    col = ascentSky(d, s);
    // The sun comes up behind the summit as the climb goes on.
    vec2 sq = vec2(wrap(back - 0.035) * cos(el), el - mix(-0.07, 0.075, day));
    col += vec3(1.0, 0.92, 0.74) * (smoothstep(0.03, 0.022, length(sq)) + exp(-dot(sq, sq) * 160.0) * 0.5 + exp(-dot(sq, sq) * 30.0) * 0.14) * sunUp;
    // Ranges a long way off. The higher the athlete stands, the lower they lie.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float crest = mix(0.08, 0.024, day) * (1.0 - 0.35 * k) + (0.055 - 0.02 * k) * mix(1.0, 0.5, day) * (noise(ring * (2.2 + 1.6 * k) + 4.0 + 7.0 * k) - 0.35) + 0.009 * noise(ring * (11.0 + 7.0 * k));
      if (el < crest) {
        vec3 rock = mix(mix(vec3(0.2, 0.22, 0.4), vec3(0.13, 0.14, 0.29), k), mix(vec3(0.66, 0.6, 0.74), vec3(0.44, 0.44, 0.64), k), day);
        float snowy = smoothstep(0.35, 0.8, el / max(crest, 0.004) + 0.3 * noise(ring * 30.0));
        rock = mix(rock, mix(vec3(0.5, 0.56, 0.78), vec3(1.0, 0.9, 0.84), day), snowy * 0.8);
        col = mix(rock, col, 0.3 - 0.14 * k);
      }
    }
    // The summit. From the foot of the mountain it stands over everything; from its last terrace there is only sky above.
    float tall = mix(0.2, 0.0, smoothstep(0.0, 2.7, s));
    float ax = wrap(back + 0.1);
    float crestS = tall * (exp(-ax * ax * 110.0) * (0.86 + 0.14 * noise(vec2(ax * 40.0, 2.0))) + 0.46 * exp(-pow(ax - 0.16, 2.0) * 60.0) + 0.38 * exp(-pow(ax + 0.2, 2.0) * 34.0) + 0.2 * exp(-ax * ax * 4.0)) + 0.008 * noise(ring * 60.0) * step(0.02, tall);
    if (el < crestS && tall > 0.01) {
      float up = el / max(crestS, 0.004);
      float face = noise(vec2(ax * 46.0 - el * 150.0, el * 34.0)) * 0.55 + noise(vec2(ax * 130.0 + el * 320.0, el * 90.0)) * 0.3 + noise(vec2(ax * 400.0, el * 700.0)) * 0.15;
      vec3 rock = mix(vec3(0.1, 0.11, 0.22), vec3(0.3, 0.3, 0.46), face) * (0.7 + 0.5 * day);
      float snowy = smoothstep(0.42, 0.7, up + 0.35 * (face - 0.5));
      rock = mix(rock, mix(vec3(0.42, 0.5, 0.76), vec3(0.98, 0.93, 0.9), day), snowy);
      // The first light takes its top.
      rock += vec3(1.0, 0.56, 0.4) * smoothstep(0.75, 1.0, up) * sunUp * 0.5;
      col = mix(rock, col, 0.1);
      // The way up it: a light at every station, lit as far as the athlete has come.
      for (int i = 0; i < 9; i++) {
        float k = float(i) / 8.0;
        float sx = 0.045 * sin(k * 7.0) * (1.0 - k);
        vec2 off = vec2((ax - sx) * cos(el), el - tall * exp(-sx * sx * 110.0) * (0.1 + 0.8 * k));
        col += gold * exp(-dot(off, off) * 90000.0) * (0.25 + 1.3 * step(k, s / 3.0 + 0.02));
      }
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float r = length(g.xz);
    if (down && r < 9.0) {
      // The terrace: flags of pale stone, and a ring of gold let into it that is filled in as the climb goes on.
      vec2 q = g.xz / 1.15 + 0.5, cell = floor(q);
      vec3 stone = mix(vec3(0.3, 0.3, 0.4), vec3(0.46, 0.45, 0.54), hash(cell)) * (0.82 + 0.3 * fbm(g.xz * 2.2));
      float edge = (0.5 - max(abs(fract(q.x) - 0.5), abs(fract(q.y) - 0.5))) * 1.15;
      stone *= 1.0 - 0.45 * (1.0 - smoothstep(0.012, 0.03 + uPix * tg, edge));
      stone = mix(stone, stone * vec3(1.6, 1.42, 1.2), day * 0.7);
      float ang = atan(g.x, -g.z);
      float filled = step(fract(ang / 6.28318 + 0.5), (s + 0.02) / 3.0);
      float inlay = (1.0 - smoothstep(0.06, 0.08 + uPix * tg, abs(r - 2.2))) * (0.3 + 0.7 * filled);
      float spoke = (1.0 - smoothstep(0.02, 0.035 + uPix * tg, abs(fract(ang / 6.28318 * 12.0 + 0.5) - 0.5) / 12.0 * 6.28318 * r)) * step(2.2, r) * step(r, 3.1) * filled;
      stone = mix(stone, gold * (0.45 + 0.95 * day), min(1.0, inlay + spoke) * 0.85);
      // The more it has been trodden, the more of the sky it holds.
      stone = mix(stone, ascentSky(reflect(d, vec3(0.0, 1.0, 0.0)), s), 0.1 + 0.16 * day);
      stone += vec3(1.0, 0.7, 0.45) * pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0) * 0.2 * sunUp;
      stone *= 0.55 + 0.45 * smoothstep(9.0, 6.0, r);
      col = stone; zb = tg;
    } else if (down) {
      // Beyond its edge: the valley in the dark, and later a sea of cloud a long way down with the morning on it.
      float ts = -(o.y + mix(5.0, 22.0, day)) / d.y;
      vec3 w = o + d * ts;
      float cl = fbm(w.xz * 0.05 + vec2(uTime * 0.01, 0.0)) * 0.65 + fbm(w.xz * 0.14 - vec2(0.0, uTime * 0.016)) * 0.35;
      vec3 below = mix(mix(vec3(0.05, 0.06, 0.14), vec3(0.16, 0.18, 0.34), cl), mix(vec3(0.36, 0.3, 0.52), vec3(0.98, 0.78, 0.62), smoothstep(0.3, 0.7, cl)), smoothstep(0.6, 2.2, s));
      col = mix(below, ascentSky(normalize(vec3(d.x, 0.02, d.z)), s), smoothstep(120.0, 700.0, ts));
    }
    // Columns round the terrace. They stand as stumps at first; each stage of the climb raises a pair to its height.
    vec3 Ls = normalize(vec3(0.1, 0.28, -1.0)), nb;
    for (int i = 0; i < 6; i++) {
      float pair = floor(float(i) / 2.0), side = mod(float(i), 2.0) * 2.0 - 1.0;
      float a = side * (0.2 + 0.31 * pair);
      float built = smoothstep(0.0, 1.0, s - pair * 0.75 - 0.15);
      float tallC = mix(0.7 + 0.9 * hash(vec2(float(i), 4.0)), 4.7, built);
      float t = post(o, d, vec2(sin(a), -cos(a)) * 7.7, 0.36, tallC, nb);
      if (t > 0.0 && t < zb) {
        zb = t; vec3 p = o + d * t;
        float flute = 0.9 + 0.1 * cos(atan(nb.x, nb.z) * 20.0);
        float drum = 1.0 - 0.25 * step(0.47, abs(fract(p.y / 0.92) - 0.5));
        vec3 marble = mix(vec3(0.36, 0.38, 0.54), vec3(0.86, 0.8, 0.74), day) * flute * drum * (0.9 + 0.2 * noise(p.xy * 3.0 + p.z));
        col = marble * (0.72 + 0.28 * max(0.0, dot(nb, Ls))) + mix(vec3(0.4, 0.46, 0.8), vec3(1.0, 0.72, 0.44), day) * pow(1.0 - abs(dot(nb, d)), 2.0) * 0.7;
        col = mix(col, gold * (0.4 + 0.8 * day), step(tallC - 0.22, p.y) * built * 0.7);
      }
    }
    // And at the top, a beam across the first pair: a gate.
    float span = smoothstep(2.1, 2.7, s);
    if (span > 0.0) {
      float t = box(o, d, vec3(0.0, 4.98, -7.7 * cos(0.2)), vec3(1.95 * span, 0.28, 0.42), 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; vec3 p = o + d * t; col = mix(vec3(0.9, 0.86, 0.8), gold, 0.25) * (0.55 + 0.45 * max(0.0, dot(nb, Ls))) * (0.9 + 0.15 * noise(p.xy * 4.0)) + vec3(1.0, 0.72, 0.44) * 0.18; }
    }
    // Two bowls of fire, lit once the first stage is behind.
    float kindled = smoothstep(0.5, 1.2, s);
    for (int i = 0; i < 2; i++) {
      float x = i == 0 ? -1.0 : 1.0;
      rod(o, d, vec3(x, 0.0, -5.4), vec3(x, 0.95, -5.4), 0.06, Ls, mix(vec3(0.2, 0.2, 0.28), vec3(0.6, 0.5, 0.36), day), gold * (0.3 + 0.7 * day), col, zb);
      vec3 to = vec3(x, 1.2, -5.4) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 1.0) {
        vec3 across = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
        col += fire(vec2(dot(off, across) / -0.46, (0.2 - off.y) / 0.56), float(i) * 3.0) * 0.95 * kindled;
        col += vec3(1.0, 0.55, 0.22) * exp(-dot(off, off) * 2.4) * 0.28 * kindled;
      }
      if (down && r < 9.0) { float dl = length(g.xz - vec2(x, -5.4)); col += vec3(1.0, 0.5, 0.2) * exp(-dl * dl * 0.5) * 0.14 * kindled * (0.85 + 0.15 * sin(uTime * 7.0 + float(i))); }
    }
    col += mix(vec3(0.7, 0.8, 1.0), gold, day) * specks(uv, 6.0, vec2(sin(uTime * 0.3) * 0.06, -uTime * 0.04), 0.035, 4.0) * (0.18 + 0.2 * day);
  }
#elif SCENE == 23
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, grown = smoothstep(0.0, 3.0, s), inLeaf = smoothstep(0.2, 1.3, s), evening = smoothstep(2.0, 3.0, s);
    float back = atan(d.x, -d.z);
    vec3 warm = mix(vec3(0.86, 0.94, 0.9), vec3(1.0, 0.82, 0.52), grown);
    // A grey morning over a wood not yet in leaf; then summer; then a long golden evening.
    vec3 lowSky = mix(vec3(0.78, 0.84, 0.82), vec3(1.0, 0.88, 0.62), grown);
    vec3 highSky = mix(vec3(0.56, 0.66, 0.7), vec3(0.46, 0.66, 0.82), grown);
    col = mix(lowSky, highSky, smoothstep(0.0, 0.3, el));
    float toSun = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(0.1, 0.0, -1.0))));
    float opening = exp(-pow(wrap(back - 0.1), 2.0) * 40.0);
    col += warm * pow(toSun, 10.0) * exp(-abs(el - 0.05) * 9.0) * (0.3 + 0.5 * grown);
    float hills = 0.03 + 0.03 * noise(ring * 2.4 + 3.0);
    if (el < hills) col = mix(col, mix(vec3(0.5, 0.6, 0.6), vec3(0.42, 0.56, 0.42), grown), 0.6);
    // The wood, in three depths, opening where the sun stands. It comes into leaf, deepens, and takes the evening on its crowns.
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      // Far trees stand highest in the picture and palest; the nearest are a dark line of bushes at their feet.
      float tops = pow(abs(sin(az * (17.0 + 13.0 * k) + 3.0 * noise(ring * 4.0 + k))), 0.7) * 0.6 + pow(abs(sin(az * (41.0 + 23.0 * k) + k * 2.0)), 0.7) * 0.4;
      float crown = (0.135 - 0.048 * k + (0.03 - 0.008 * k) * noise(ring * (5.0 + 4.0 * k) + 2.0 + 5.0 * k) + (0.022 - 0.006 * k) * tops + 0.012 * grown) * (1.0 - 0.6 * opening * (1.0 - k / 2.0));
      if (el < crown) {
        float lf = leafage(vec2(az * (120.0 + 60.0 * k), el * (300.0 + 120.0 * k)));
        vec3 tree = mix(mix(vec3(0.42, 0.44, 0.4), vec3(0.3, 0.3, 0.27), lf), mix(vec3(0.1, 0.24, 0.12), vec3(0.34, 0.56, 0.22), lf), inLeaf);
        tree = mix(tree, mix(vec3(0.16, 0.26, 0.1), vec3(0.9, 0.72, 0.26), lf * lf), evening * 0.75);
        // Each crown is lit on top and dark underneath.
        tree *= (1.0 - 0.26 * k) * (0.6 + 0.4 * smoothstep(crown - 0.05, crown, el));
        tree += warm * pow(toSun, 6.0) * smoothstep(0.62, 0.9, lf) * 0.5;
        col = mix(tree, col, (1.0 - k / 2.0) * mix(0.6, 0.34, grown));
      }
    }
    // Trunks of the nearest trees.
    float gapT = 2.0 * PI / 26.0;
    float idT = floor(az / gapT + 0.5), tx = (az - idT * gapT) + (hash(vec2(idT, 2.0)) - 0.5) * gapT * 0.5;
    float wideT = 0.006 + 0.008 * hash(vec2(idT, 5.0));
    float trunk = (1.0 - smoothstep(wideT, wideT + uPix * 1.5 + 0.001, abs(tx))) * step(-0.02, el) * step(el, 0.07 + 0.04 * hash(vec2(idT, 8.0))) * step(0.3, hash(vec2(idT, 11.0))) * (1.0 - opening);
    col = mix(col, mix(vec3(0.2, 0.17, 0.14), vec3(0.34, 0.3, 0.24), noise(vec2(idT, el * 90.0))) * (0.7 + 0.3 * grown), trunk * 0.9);
    // Boughs overhead, in leaf from the first summer.
    float over = smoothstep(0.16, 0.34, el + 0.12 * noise(ring * 7.0)) * step(0.42, leafage(vec2(az * 30.0, el * 60.0)));
    col = mix(col, mix(vec3(0.08, 0.2, 0.1), vec3(0.3, 0.5, 0.2), leafage(vec2(az * 90.0, el * 150.0))) * (0.7 + 0.5 * evening), over * inLeaf * 0.9);
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    if (down) {
      // Bare earth and last year's leaves; then moss; then a lawn of it with flowers in.
      float lay = fbm(g.xz * 0.45 + 2.0);
      vec3 earth = mix(vec3(0.24, 0.2, 0.16), vec3(0.36, 0.31, 0.24), noise(g.xz * 3.0));
      vec3 moss = mix(vec3(0.14, 0.3, 0.12), vec3(0.4, 0.58, 0.2), lay) * (0.86 + 0.28 * noise(g.xz * vec2(14.0, 11.0)));
      vec3 ground = mix(earth, moss, smoothstep(0.75 - 0.3 * s, 1.05 - 0.3 * s, lay + 0.25));
      vec2 fc = floor(g.xz * 3.2);
      float fl = smoothstep(0.11, 0.035, length(fract(g.xz * 3.2) - 0.5 - (vec2(hash(fc), hash(fc + 4.0)) - 0.5) * 0.6)) * step(1.0 - 0.09 * s, hash(fc + 9.0));
      ground = mix(ground, hash(fc + 2.0) > 0.5 ? vec3(1.0, 0.97, 0.88) : vec3(0.98, 0.8, 0.36), fl * smoothstep(15.0, 4.0, away));
      // Sun through the leaves, moving a little.
      float dapple = smoothstep(0.52, 0.72, noise(g.xz * 0.8 + vec2(uTime * 0.05, 0.0)) * 0.6 + noise(g.xz * 2.1 - vec2(0.0, uTime * 0.04)) * 0.4);
      ground *= 0.72 + 0.28 * mix(1.0, dapple, 0.5 + 0.5 * grown);
      ground += warm * dapple * (0.05 + 0.16 * grown);
      // Stepping stones up to the water.
      vec2 sp = vec2(g.x - 0.5 * sin(g.z * 0.9), g.z);
      float stIdx = floor(sp.y / 1.1 + 0.5);
      vec2 so = vec2(sp.x - (hash(vec2(stIdx, 3.0)) - 0.5) * 0.3, sp.y - stIdx * 1.1);
      float stone = (1.0 - smoothstep(0.3, 0.34 + uPix * tg, length(so * vec2(1.0, 1.25)))) * step(sp.y, -1.6) * step(-5.4, sp.y);
      ground = mix(ground, mix(vec3(0.42, 0.42, 0.4), vec3(0.58, 0.57, 0.52), noise(g.xz * 5.0)) * (0.8 + 0.3 * grown), stone);
      // Still water behind: the sky and the wood stand in it, and lilies come.
      float shore = length((g.xz - vec2(0.9, -7.8)) / vec2(4.6, 2.1)) + 0.08 * noise(g.xz * 1.3);
      if (shore < 1.0) {
        vec3 rd = reflect(d, vec3(0.0, 1.0, 0.0));
        rd.y += (noise(g.xz * 3.0 + uTime * 0.3) - 0.5) * 0.02;
        float rel = asin(clamp(rd.y, -1.0, 1.0));
        vec3 mirror = mix(lowSky, highSky, smoothstep(0.0, 0.3, rel));
        mirror = mix(mix(vec3(0.2, 0.22, 0.2), mix(vec3(0.08, 0.2, 0.1), vec3(0.3, 0.3, 0.1), evening), inLeaf), mirror, smoothstep(0.05, 0.12, rel));
        mirror += warm * pow(toSun, 12.0) * 0.5;
        vec3 water = mix(vec3(0.05, 0.1, 0.09), mirror, 0.78);
        vec2 lc = floor(g.xz * 2.4);
        float pad = (1.0 - smoothstep(0.2, 0.24 + uPix * tg, length(fract(g.xz * 2.4) - 0.5 - (vec2(hash(lc + 1.0), hash(lc + 2.0)) - 0.5) * 0.5))) * step(1.0 - 0.1 * max(s - 1.0, 0.0), hash(lc + 5.0));
        water = mix(water, mix(vec3(0.2, 0.42, 0.18), vec3(1.0, 0.86, 0.9), step(0.8, hash(lc + 8.0)) * step(0.13, 0.2 - length(fract(g.xz * 2.4) - 0.5 - (vec2(hash(lc + 1.0), hash(lc + 2.0)) - 0.5) * 0.5))), pad * 0.9);
        ground = mix(water, ground, smoothstep(0.9, 1.0, shore));
      }
      ground = mix(ground, mix(vec3(0.5, 0.58, 0.56), vec3(0.42, 0.5, 0.3), grown), smoothstep(9.0, 40.0, away));
      col = ground; zb = tg;
    }
    // The old tree at the side of the clearing: its foot spreading into the ground, moss climbing it year by year.
    vec3 Ls = normalize(vec3(0.16, 0.3, -1.0)), nb;
    for (int i = 0; i < 3; i++) {
      vec2 c = i < 2 ? vec2(-1.25, -6.3) : vec2(2.9, -8.8);
      float t = i == 0 ? coneHit(o, d, vec3(c.x, 0.0, c.y), 1.5, 0.92, nb) : post(o, d, c, i == 1 ? 0.5 : 0.3, 40.0, nb);
      if (t > 0.0 && t < zb) {
        zb = t; vec3 p = o + d * t;
        float turnA = atan(nb.x, nb.z);
        float ridge = pow(abs(sin(turnA * 9.0 + noise(vec2(p.y * 0.8, 1.0)) * 4.0)), 0.6);
        vec3 bark = mix(vec3(0.13, 0.1, 0.08), vec3(0.36, 0.3, 0.24), ridge * (0.6 + 0.4 * noise(vec2(turnA * 5.0, p.y * 1.4))));
        float mossy = smoothstep(0.62, 0.8, noise(vec2(turnA * 2.4, p.y * 1.6) + 4.0) * 0.7 + noise(vec2(turnA * 9.0, p.y * 6.0)) * 0.3 + 0.34 * grown - 0.12 * p.y) * (0.2 + 0.7 * grown);
        bark = mix(bark, mix(vec3(0.16, 0.32, 0.12), vec3(0.42, 0.6, 0.22), noise(p.xy * 9.0)), mossy);
        col = bark * (0.55 + 0.45 * max(0.0, dot(nb, Ls))) * mix(vec3(0.9, 0.96, 0.94), vec3(1.1, 0.96, 0.8), grown) + warm * pow(1.0 - abs(dot(nb, d)), 2.5) * (0.12 + 0.4 * grown);
      }
    }
    // A cairn by the path: a stone is laid on it at every stage.
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      if (k <= s + 0.2) {
        float t = box(o, d, vec3(1.15, 0.1 + 0.19 * k, -4.7), vec3(0.3 - 0.055 * k, 0.09, 0.24 - 0.04 * k), k * 0.9 + 0.3, nb);
        if (t > 0.0 && t < zb) { zb = t; vec3 p = o + d * t; col = mix(vec3(0.34, 0.34, 0.33), vec3(0.6, 0.58, 0.54), noise(p.xz * 7.0 + k)) * (0.6 + 0.4 * max(0.0, dot(nb, normalize(vec3(0.3, 1.0, 0.4))))) * mix(vec3(0.9, 0.96, 0.94), vec3(1.12, 0.98, 0.8), grown); }
      }
    }
    // Lanterns in the old tree, from the third stage on.
    float lanterns = smoothstep(1.8, 2.5, s);
    for (int i = 0; i < 3; i++) {
      vec3 at = i == 0 ? vec3(-0.62, 2.05, -5.7) : i == 1 ? vec3(-1.9, 2.5, -5.6) : vec3(-1.0, 2.9, -6.0);
      at.x += 0.03 * sin(uTime * 0.8 + float(i) * 2.0);
      vec3 to = at - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 2.0) {
        col = mix(col, vec3(1.0, 0.84, 0.5), (1.0 - smoothstep(0.075, 0.095, length(off * vec3(1.0, 0.78, 1.0)))) * lanterns);
        col += vec3(1.0, 0.62, 0.26) * exp(-dot(off, off) * 9.0) * 0.5 * lanterns;
      }
    }
    // Mist lying low, on the first mornings; fireflies, on the last evenings; seeds on the air between.
    col = mix(col, vec3(0.82, 0.88, 0.86), (1.0 - grown) * 0.34 * exp(-abs(el + 0.01) * 20.0) * smoothstep(7.0, 14.0, min(zb, 60.0)));
    col += vec3(0.8, 1.0, 0.45) * specks(uv, 7.0, vec2(sin(uTime * 0.2) * 0.12, cos(uTime * 0.17) * 0.1), 0.03, 3.0) * (0.5 + 0.5 * sin(uTime * 1.7 + uv.x * 9.0)) * smoothstep(1.5, 2.4, s) * 0.9;
    col += vec3(1.0, 1.0, 0.9) * specks(uv, 5.0, vec2(uTime * 0.03, sin(uTime * 0.3) * 0.04), 0.03, 6.0) * 0.3 * inLeaf;
  }
#elif SCENE == 24
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, night = smoothstep(0.0, 1.1, s), dawning = smoothstep(2.1, 3.0, s);
    float back = atan(d.x, -d.z);
    // Dusk on the first evening out; the deep night of the crossing; the hour before dawn on the far side.
    vec3 low = mix(mix(vec3(0.98, 0.52, 0.3), vec3(0.14, 0.2, 0.42), night), vec3(0.98, 0.6, 0.52), dawning);
    vec3 mid = mix(mix(vec3(0.42, 0.26, 0.46), vec3(0.05, 0.07, 0.2), night), vec3(0.3, 0.36, 0.62), dawning);
    vec3 high = mix(mix(vec3(0.1, 0.1, 0.28), vec3(0.015, 0.02, 0.08), night), vec3(0.08, 0.14, 0.36), dawning);
    col = mix(low, mid, smoothstep(-0.01, 0.1, el));
    col = mix(col, high, smoothstep(0.08, 0.4, el));
    // Stars, and the river of them.
    float starry = night * (1.0 - 0.6 * dawning);
    float river = smoothstep(0.35, 0.8, fbm(vec2(back * 2.2 - el * 5.0, el * 9.0 + back * 1.2) + 3.0)) * exp(-pow((el - 0.16 - 0.5 * wrap(back + 0.4)) * 4.0, 2.0));
    col += vec3(0.6, 0.66, 0.9) * river * 0.22 * starry * step(0.0, el);
    col += vec3(1.0, 0.97, 0.92) * (starsAt(d, 80.0, 0.14) + starsAt(d, 170.0, 0.1) * 0.6 * (0.5 + river)) * smoothstep(0.03, 0.14, el) * (0.25 + 0.75 * starry);
    // The moon comes up on the second night.
    vec2 mq = vec2(wrap(back - 0.09) * cos(el), el - mix(-0.08, 0.135, smoothstep(0.6, 2.4, s)));
    float moonD = length(mq);
    col = mix(col, vec3(0.96, 0.92, 0.82) * (0.8 + 0.2 * noise(mq * 90.0)) * (0.88 + 0.12 * noise(mq * 260.0)), smoothstep(0.036, 0.033, moonD));
    col += vec3(0.8, 0.82, 0.9) * exp(-moonD * moonD * 60.0) * 0.25 * night;
    // Table lands, three deep. The nearest is known; each of the others shows itself when the athlete has come that far,
    // and a beacon is lit on it.
    for (int i = 0; i < 3; i++) {
      float k = 2.0 - float(i);
      float crest = 0.018 + 0.016 * k + (0.03 + 0.022 * k) * tableLand(ring, 2.6 + 1.7 * k, 3.0 + 9.0 * k) + 0.004 * noise(ring * 40.0);
      float shown = k < 0.5 ? 1.0 : smoothstep(k - 0.45, k + 0.35, s);
      if (el < crest) {
        float strata = 0.9 + 0.1 * smoothstep(0.35, 0.65, noise(vec2(el * (420.0 - 90.0 * k), dot(ring, vec2(3.0, 5.0)))));
        vec3 land = mix(mix(mix(vec3(0.5, 0.22, 0.2), vec3(0.74, 0.4, 0.3), k / 2.0), mix(vec3(0.05, 0.06, 0.13), vec3(0.1, 0.13, 0.27), k / 2.0), night), mix(vec3(0.36, 0.2, 0.26), vec3(0.82, 0.5, 0.46), k / 2.0), dawning) * strata;
        land += mix(vec3(0.3, 0.34, 0.5), vec3(1.0, 0.6, 0.4), dawning) * smoothstep(crest - 0.006, crest, el) * 0.35 * night;
        col = mix(col, land, shown * (1.0 - 0.18 * k));
      }
      if (k > 0.5) {
        float ba = k < 1.5 ? -0.085 : 0.055;
        float bEl = 0.018 + 0.016 * k + (0.03 + 0.022 * k) * tableLand(vec2(sin(ba), -cos(ba)), 2.6 + 1.7 * k, 3.0 + 9.0 * k);
        vec2 bo = vec2(wrap(back - ba) * cos(el), el - bEl - 0.004);
        float lit = smoothstep(k - 0.1, k + 0.5, s);
        col += vec3(0.3, 0.95, 0.85) * (exp(-dot(bo, bo) * 30000.0) * 1.6 + exp(-dot(bo, bo) * 2500.0) * 0.4 + exp(-bo.x * bo.x * 90000.0) * exp(-max(bo.y, 0.0) * 22.0) * step(0.0, bo.y) * 0.5) * lit * (0.8 + 0.2 * sin(uTime * 2.0 + k));
      }
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float r = length(g.xz);
    vec3 hour = mix(mix(vec3(1.0, 0.72, 0.6), vec3(0.2, 0.26, 0.5), night), vec3(0.9, 0.62, 0.6), dawning);
    vec2 fireAt = vec2(1.05, -5.2);
    if (down) {
      // Red sand, rippled by the wind, and a shelf of rock the camp stands on.
      float ripple = noise(vec2(g.x * 1.2 + noise(g.xz * 0.4) * 3.0, g.z * 7.0));
      vec3 sand = mix(vec3(0.5, 0.24, 0.16), vec3(0.72, 0.4, 0.24), fbm(g.xz * 0.3) * 0.6 + ripple * 0.4);
      float shelf = smoothstep(3.6, 3.2, r + 0.9 * noise(g.xz * 0.7 + 5.0));
      vec3 rock = mix(vec3(0.34, 0.2, 0.17), vec3(0.5, 0.31, 0.24), noise(g.xz * 2.4)) * (0.85 + 0.25 * noise(g.xz * 11.0));
      vec3 ground = mix(sand, rock, shelf) * hour;
      float fd = length(g.xz - fireAt);
      ground += vec3(1.0, 0.5, 0.2) * exp(-fd * fd * 0.32) * 0.42 * (0.85 + 0.15 * sin(uTime * 7.0)) * mix(sand, vec3(1.0), 0.4);
      ground = mix(ground, mix(low, mid, 0.3) * 0.8, smoothstep(14.0, 70.0, away));
      col = ground; zb = tg;
    }
    // The camp: one tent on the first night, a lamp in it from the second, another tent beside it by the third.
    vec3 nb;
    for (int i = 0; i < 2; i++) {
      vec3 c = i == 0 ? vec3(-1.2, 0.0, -6.4) : vec3(2.7, 0.0, -8.0);
      float there = i == 0 ? 1.0 : smoothstep(1.5, 2.1, s);
      float t = there > 0.0 ? coneHit(o, d, c, i == 0 ? 2.1 : 1.7, i == 0 ? 1.35 : 1.1, nb) : -1.0;
      if (t > 0.0 && t < zb) {
        zb = t; vec3 p = o + d * t;
        float turnA = atan(nb.x, nb.z);
        float seam = 1.0 - smoothstep(0.0, 0.04, abs(fract(turnA / 6.28318 * 8.0 + 0.5) - 0.5));
        vec3 canvas = mix(vec3(0.62, 0.52, 0.4), vec3(0.8, 0.72, 0.58), noise(p.xy * 6.0)) * (1.0 - 0.25 * seam) * hour;
        float lamp = smoothstep(0.6, 1.3, s);
        canvas += vec3(1.0, 0.62, 0.26) * lamp * (0.25 + 0.6 * exp(-pow(p.y - 0.7, 2.0) * 1.4)) * (1.0 - 0.5 * seam);
        // The way in, towards the fire.
        float door = smoothstep(0.24, 0.2, abs(wrap(turnA - 0.9)) * (0.4 + p.y)) * step(p.y, 1.25);
        canvas = mix(canvas, vec3(0.06, 0.04, 0.05) + vec3(1.0, 0.6, 0.25) * lamp * 0.35, door);
        float fd = length(p.xz - fireAt);
        canvas += vec3(1.0, 0.5, 0.2) * exp(-fd * fd * 0.12) * 0.3 * max(0.0, nb.x);
        col = mix(col, canvas, there);
      }
    }
    // The fire, on two logs.
    vec3 Lf = normalize(vec3(0.2, 0.6, 0.6));
    rod(o, d, vec3(fireAt.x - 0.34, 0.07, fireAt.y + 0.1), vec3(fireAt.x + 0.34, 0.07, fireAt.y - 0.1), 0.07, Lf, vec3(0.12, 0.07, 0.05), vec3(1.0, 0.45, 0.12), col, zb);
    rod(o, d, vec3(fireAt.x - 0.2, 0.09, fireAt.y - 0.28), vec3(fireAt.x + 0.24, 0.09, fireAt.y + 0.26), 0.065, Lf, vec3(0.12, 0.07, 0.05), vec3(1.0, 0.45, 0.12), col, zb);
    {
      vec3 to = vec3(fireAt.x, 0.34, fireAt.y) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 1.0) {
        vec3 across = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
        col += fire(vec2(dot(off, across) / -0.6, (0.28 - off.y) / 0.8), 2.0) * 1.05;
        col += vec3(1.0, 0.55, 0.22) * exp(-dot(off, off) * 1.6) * 0.3;
      }
    }
    col += vec3(1.0, 0.6, 0.25) * specks(uv, 7.0, vec2(sin(uTime * 0.3) * 0.06, -uTime * 0.07), 0.03, 4.0) * 0.4;
  }
#elif SCENE == 25
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, risen = smoothstep(0.0, 3.0, s), light = smoothstep(0.5, 3.0, s), inLeaf = smoothstep(1.3, 2.7, s);
    float back = atan(d.x, -d.z);
    // The night after the fire; the grey before morning; and a sunrise the colour of the fire itself.
    vec3 low = mix(vec3(0.3, 0.1, 0.07), vec3(1.0, 0.66, 0.3), light);
    vec3 mid = mix(vec3(0.09, 0.06, 0.08), vec3(0.92, 0.42, 0.4), light);
    col = mix(low, mid, smoothstep(-0.01, 0.1, el));
    col = mix(col, mix(vec3(0.03, 0.03, 0.05), vec3(0.3, 0.28, 0.56), light), smoothstep(0.08, 0.42, el));
    vec2 sq = vec2(wrap(back - 0.075) * cos(el), el - mix(-0.09, 0.06, smoothstep(0.8, 3.0, s)));
    col += vec3(1.0, 0.86, 0.6) * (smoothstep(0.036, 0.03, length(sq)) + exp(-dot(sq, sq) * 40.0) * 0.8 + exp(-dot(sq, sq) * 5.0) * 0.3) * smoothstep(0.8, 1.6, s);
    // Smoke, lit from under. It thins as the days go.
    float smoke = smoothstep(0.38, 0.72, band(ring, el, 2.2, uTime * 0.012)) * smoothstep(0.0, 0.08, el);
    vec3 smokeCol = mix(vec3(0.16, 0.09, 0.08), vec3(0.98, 0.56, 0.4), light) * (0.7 + 0.5 * smoothstep(0.3, 0.8, band(ring, el + 0.03, 2.2, uTime * 0.012)));
    col = mix(col, smokeCol, smoke * mix(0.9, 0.35, risen));
    // The burnt wood on the ridge: black poles, some of them broken off.
    float ridge = 0.016 + 0.022 * noise(ring * 3.4 + 2.0) + 0.006 * noise(ring * 17.0);
    float gapT = 2.0 * PI / 46.0;
    float idT = floor(az / gapT + 0.5), tx = az - idT * gapT + (hash(vec2(idT, 2.0)) - 0.5) * gapT * 0.6;
    float pole = (1.0 - smoothstep(0.0025, 0.004 + uPix, abs(tx + 0.004 * sin(el * 90.0 + idT)))) * step(el, ridge + 0.02 + 0.07 * hash(vec2(idT, 6.0))) * step(0.35, hash(vec2(idT, 9.0)));
    col = mix(col, mix(vec3(0.03, 0.025, 0.03), vec3(0.2, 0.1, 0.1), light), pole);
    if (el < ridge) col = mix(mix(vec3(0.04, 0.03, 0.035), vec3(0.24, 0.13, 0.12), light), mix(vec3(0.3, 0.36, 0.16), vec3(0.74, 0.5, 0.22), noise(ring * 60.0)), smoothstep(1.6, 3.0, s) * 0.7);
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    if (down) {
      // Ash, with the fire still in the ground under it, in the cracks. It sinks as things grow.
      float lay = fbm(g.xz * 0.5 + 4.0);
      vec3 ash = mix(vec3(0.1, 0.095, 0.1), vec3(0.3, 0.28, 0.28), lay) * (0.85 + 0.3 * noise(g.xz * 9.0)) * mix(vec3(0.8, 0.8, 1.0), vec3(1.25, 1.0, 0.86), light);
      float crack = max(veins(g.xz * 0.9), veins(g.xz * 2.1 + 7.0) * 0.6);
      float hot = crack * (0.55 + 0.45 * sin(uTime * 1.3 + lay * 20.0)) * smoothstep(0.2, 0.7, noise(g.xz * 0.35 + vec2(uTime * 0.02, 3.0)));
      vec3 ground = mix(ash, vec3(0.02), crack * 0.6) + vec3(1.0, 0.36, 0.08) * hot * mix(1.4, 0.2, risen) * smoothstep(20.0, 3.0, away);
      // Green comes back: in the hollows first, then everywhere, and fireweed after it.
      float cover = smoothstep(1.25 - 0.42 * s, 1.5 - 0.42 * s, lay + 0.4 * noise(g.xz * 1.7));
      vec3 green = mix(vec3(0.1, 0.24, 0.08), vec3(0.36, 0.52, 0.16), noise(g.xz * vec2(13.0, 9.0)) * 0.5 + fbm(g.xz * 1.3) * 0.5) * mix(vec3(0.7, 0.8, 0.9), vec3(1.1, 0.98, 0.78), light);
      green *= 0.84 + 0.3 * smoothstep(0.35, 0.7, noise(g.xz * 4.0)) * smoothstep(14.0, 3.0, away);
      // Some of the ash stays, where it lay deepest.
      ground = mix(ground, green, cover * (0.62 + 0.32 * smoothstep(0.3, 0.6, noise(g.xz * 0.8 + 9.0))));
      vec2 fc = floor(g.xz * 3.4);
      float fl = smoothstep(0.17, 0.06, length(fract(g.xz * 3.4) - 0.5 - (vec2(hash(fc), hash(fc + 4.0)) - 0.5) * 0.6)) * step(1.0 - 0.2 * max(s - 1.2, 0.0), hash(fc + 9.0)) * cover;
      ground = mix(ground, mix(vec3(0.9, 0.3, 0.62), vec3(1.0, 0.62, 0.3), hash(fc + 2.0)), fl * smoothstep(16.0, 4.0, away));
      float toSun = max(0.0, dot(normalize(d.xz + 1e-4), normalize(vec2(0.075, -1.0))));
      ground += vec3(1.0, 0.6, 0.3) * pow(toSun, 5.0) * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0) * 0.35 * light;
      ground = mix(ground, mix(low, mid, 0.4) * 0.7, smoothstep(12.0, 60.0, away));
      col = ground; zb = tg;
    }
    // The great tree: burnt black with fire still in its bark; then in leaf again, the colour of flame.
    vec3 Ls = normalize(vec3(0.075, 0.25, -1.0)), nb;
    vec3 charred = mix(vec3(0.035, 0.03, 0.035), vec3(0.2, 0.12, 0.1), light);
    vec3 glowing = mix(vec3(1.0, 0.3, 0.05) * 1.3, vec3(1.0, 0.76, 0.46), light);
    vec3 fork = vec3(-1.5, 1.5, -8.5);
    rod(o, d, vec3(-1.6, 0.0, -8.5), vec3(-1.56, 0.8, -8.5), 0.27, Ls, charred, glowing, col, zb);
    rod(o, d, vec3(-1.56, 0.8, -8.5), fork, 0.2, Ls, charred, glowing, col, zb);
    for (int i = 0; i < 5; i++) {
      float k = float(i);
      vec3 elbow = i == 0 ? vec3(-2.25, 2.1, -8.6) : i == 1 ? vec3(-1.0, 2.3, -8.4) : i == 2 ? vec3(-1.65, 2.6, -8.8) : i == 3 ? vec3(-0.55, 1.75, -8.5) : vec3(-2.05, 1.6, -8.4);
      vec3 tip = i == 0 ? vec3(-2.7, 3.2, -8.7) : i == 1 ? vec3(-0.55, 3.45, -8.3) : i == 2 ? vec3(-1.55, 3.9, -9.0) : i == 3 ? vec3(0.2, 2.65, -8.6) : vec3(-2.95, 2.2, -8.3);
      rod(o, d, i == 3 ? vec3(-1.52, 1.2, -8.5) : fork, elbow, 0.13 - 0.012 * k, Ls, charred, glowing, col, zb);
      rod(o, d, elbow, tip, 0.075 - 0.006 * k, Ls, charred, glowing, col, zb);
      rod(o, d, elbow, elbow + vec3(0.42 - 0.2 * k, 0.66, 0.1), 0.035, Ls, charred, glowing, col, zb);
      // Its leaves: a few heaps of them at the end of every bough.
      for (int j = 0; j < 3; j++) {
        float m = float(j);
        vec3 to = tip + vec3(0.42 * cos(k * 2.1 + m * 2.3), 0.3 * sin(k * 1.3 + m * 1.9) + 0.1, 0.0) * step(0.5, m) - o;
        float al = dot(to, d);
        vec3 off = to - d * al;
        float R = (0.62 - 0.05 * k) * (1.0 - 0.22 * m);
        float lf = noise(off.xy * 9.0 + tip.x * 3.0 + m * 5.0) * 0.6 + noise(off.xy * 24.0 + tip.y) * 0.4;
        float heap = smoothstep(0.4, 0.56, lf * 0.7 + (1.0 - length(off) / R) * 0.75) * step(length(off), R) * smoothstep(1.3 + 0.25 * m, 2.5 + 0.15 * m, s);
        if (al > 0.0) col = mix(col, mix(vec3(0.74, 0.22, 0.06), vec3(1.0, 0.82, 0.36), lf * (0.6 + 0.4 * smoothstep(-R, R, off.y))) * (0.7 + 0.5 * light), heap * 0.95);
      }
    }
    // A stump near by, and the shoot that comes out of it.
    {
      float t = post(o, d, vec2(1.2, -5.2), 0.2, 0.5, nb);
      if (t > 0.0 && t < zb) { zb = t; vec3 p = o + d * t; col = charred * (0.7 + 0.6 * noise(vec2(atan(nb.x, nb.z) * 6.0, p.y * 9.0))) + glowing * pow(1.0 - abs(dot(nb, d)), 2.0) * 0.4 + vec3(1.0, 0.36, 0.08) * smoothstep(0.42, 0.5, p.y) * (1.0 - risen) * 0.8; }
      float shoot = smoothstep(0.7, 2.4, s);
      if (shoot > 0.0) {
        rod(o, d, vec3(1.2, 0.5, -5.2), vec3(1.27, 0.5 + 0.75 * shoot, -5.2), 0.016, Ls, vec3(0.2, 0.5, 0.14), vec3(0.9, 0.9, 0.4), col, zb);
        rod(o, d, vec3(1.27, 0.5 + 0.75 * shoot, -5.2), vec3(1.27 + 0.2 * shoot, 0.56 + 0.8 * shoot, -5.2), 0.03 * shoot, Ls, vec3(0.3, 0.62, 0.16), vec3(1.0, 0.9, 0.4), col, zb);
        rod(o, d, vec3(1.25, 0.5 + 0.5 * shoot, -5.2), vec3(1.25 - 0.18 * shoot, 0.55 + 0.56 * shoot, -5.2), 0.026 * shoot, Ls, vec3(0.3, 0.62, 0.16), vec3(1.0, 0.9, 0.4), col, zb);
      }
    }
    // Embers going up, while there is fire in the ground; leaves coming down, once the tree has them.
    col += vec3(1.0, 0.5, 0.15) * (specks(uv, 6.0, vec2(sin(uTime * 0.3) * 0.1, -uTime * 0.1), 0.035, 4.0) + specks(uv, 11.0, vec2(0.0, -uTime * 0.16), 0.03, 9.0)) * mix(0.75, 0.12, risen);
    col = mix(col, vec3(1.0, 0.8, 0.36), min(1.0, specks(uv + vec2(sin(uTime * 0.5 + uv.y * 3.0) * 0.03, 0.0), 4.5, vec2(uTime * 0.03, uTime * 0.09), 0.045, 3.0)) * smoothstep(2.2, 3.0, s) * 0.8);
  }
#elif SCENE == 26
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s), morning = smoothstep(0.3, 2.4, s), sea = smoothstep(2.0, 2.9, s);
    float back = atan(d.x, -d.z);
    // The grey before sunrise; then a clear, bright morning over water.
    vec3 low = mix(vec3(0.56, 0.64, 0.66), vec3(0.9, 0.74, 0.56), morning);
    vec3 high = mix(vec3(0.34, 0.43, 0.5), vec3(0.2, 0.47, 0.72), morning);
    col = mix(low, high, smoothstep(0.0, 0.3, el));
    float toSun = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(0.02, 0.0, -1.0))));
    col += vec3(1.0, 0.82, 0.56) * pow(toSun, 40.0) * exp(-abs(el - 0.03) * 14.0) * (0.08 + 0.2 * morning);
    vec2 sq = vec2(wrap(back - 0.02) * cos(el), el - mix(-0.04, 0.07, morning));
    col += vec3(1.0, 0.95, 0.8) * (smoothstep(0.026, 0.022, length(sq)) + exp(-dot(sq, sq) * 260.0) * 0.3 + exp(-dot(sq, sq) * 40.0) * 0.07) * smoothstep(0.2, 1.2, s);
    // High cloud drawn out by the wind, always on the move: there is more of it as the river runs.
    float streak = smoothstep(0.58, 0.82, fbm(vec2(ring.x * 1.5 + uTime * 0.02, el * 30.0 + ring.y * 1.5)));
    col = mix(col, mix(vec3(0.7, 0.76, 0.8), vec3(1.0, 0.9, 0.8), morning), streak * smoothstep(0.05, 0.16, el) * (0.12 + 0.1 * full));
    // Hills, three deep, worn round; and a gap in them straight ahead, which is where the water is going.
    float gap = exp(-pow(wrap(back), 2.0) * 30.0);
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float crest = (0.085 - 0.022 * k) + (0.04 - 0.008 * k) * (noise(ring * (1.8 + 1.3 * k) + 3.0 + 6.0 * k) - 0.4) + 0.006 * noise(ring * (9.0 + 5.0 * k));
      crest *= 1.0 - gap * (0.96 - 0.14 * k);
      if (el < crest) {
        vec3 hill = mix(mix(vec3(0.46, 0.54, 0.58), vec3(0.26, 0.34, 0.38), k / 2.0), mix(vec3(0.62, 0.78, 0.8), vec3(0.3, 0.52, 0.42), k / 2.0), morning);
        hill += vec3(1.0, 0.9, 0.7) * smoothstep(crest - 0.012, crest, el) * 0.25 * morning;
        col = mix(hill, col, 0.34 - 0.12 * k);
      }
    }
    // Through the gap, at the last: the sea, with the sun on it.
    float seaShow = sea * smoothstep(0.3, 0.75, gap) * step(0.0, el) * (1.0 - smoothstep(0.009, 0.013, el));
    col = mix(col, mix(vec3(0.14, 0.44, 0.58), vec3(1.0, 0.92, 0.74), 0.55 * smoothstep(0.6, 0.9, noise(vec2(back * 160.0, el * 5000.0 + uTime * 0.5))) * exp(-pow(wrap(back - 0.02), 2.0) * 60.0)), seaShow);
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    if (down) {
      // Rock that water has smoothed: pale, and banded the way the water once went.
      float grain = noise(vec2(g.x * 0.5 + 1.4 * sin(g.z * 0.4), g.z * 2.6)) * 0.6 + noise(g.xz * vec2(1.3, 6.0) + 4.0) * 0.4;
      vec3 hour = mix(vec3(0.8, 0.88, 0.94), vec3(1.0, 0.93, 0.82), morning);
      vec3 rock = mix(vec3(0.42, 0.4, 0.38), vec3(0.72, 0.68, 0.6), grain) * (0.86 + 0.2 * fbm(g.xz * 0.4)) * hour;
      float mid = riverMid(g.z);
      // A thread at first; then a stream; then a river, wider the further down it has run.
      float wide = mix(0.09, 1.15, full) * (1.0 + 0.25 * noise(vec2(g.z * 0.5, 3.0))) + smoothstep(12.0, 60.0, -g.z) * 2.2 * full;
      float off = abs(g.x - mid);
      // Green comes along it, further out the more water there is.
      float bank = (1.0 - smoothstep(wide, wide + 0.5 + 1.6 * full, off)) * smoothstep(0.4, 1.6, s);
      vec3 grass = mix(vec3(0.16, 0.34, 0.2), vec3(0.44, 0.6, 0.28), noise(g.xz * vec2(9.0, 7.0)) * 0.6 + noise(g.xz * vec2(34.0, 26.0)) * 0.4) * hour;
      rock = mix(rock, grass, bank * (0.45 + 0.4 * smoothstep(0.35, 0.7, noise(g.xz * 1.4 + 2.0))));
      rock *= 1.0 - 0.3 * (1.0 - smoothstep(wide, wide + 0.35, off));
      vec3 ground = rock;
      float inWater = 1.0 - smoothstep(wide - 0.02, wide + 0.02 + uPix * tg, off);
      if (inWater > 0.0) {
        float deep = 1.0 - smoothstep(0.0, wide, off);
        // It runs away from here, faster in its middle: lines of light drawn along it.
        float along = g.z * 1.4 + uTime * (0.5 + 1.1 * full) * (0.5 + 0.5 * deep);
        float lines = noise(vec2((g.x - mid) * 5.0 + 0.6 * sin(g.z * 1.3), along)) * 0.6 + noise(vec2((g.x - mid) * 11.0, along * 1.8 + 3.0)) * 0.4;
        vec3 water = mix(mix(vec3(0.42, 0.62, 0.6), vec3(0.5, 0.9, 0.84), morning), mix(vec3(0.1, 0.24, 0.3), vec3(0.06, 0.42, 0.56), morning), deep * (0.4 + 0.6 * full));
        vec3 rd = reflect(d, vec3(0.0, 1.0, 0.0));
        water = mix(water, mix(low, high, smoothstep(0.0, 0.3, asin(clamp(rd.y, 0.0, 1.0)))), 0.3 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 2.0) + 0.08);
        water += vec3(1.0, 1.0, 0.96) * smoothstep(0.62, 0.8, lines) * (0.18 + 0.4 * full);
        float glint = pow(max(0.0, dot(normalize(d.xz + 1e-4), normalize(vec2(0.02, -1.0)))), 6.0);
        water += vec3(1.0, 0.92, 0.72) * glint * smoothstep(0.7, 0.9, lines + 0.2 * noise(g.xz * 9.0 + uTime)) * morning * 0.9;
        // White where it meets the rock.
        water = mix(water, vec3(0.94, 0.98, 1.0), smoothstep(wide - 0.12, wide, off) * (0.3 + 0.5 * smoothstep(0.5, 0.8, noise(vec2(g.z * 3.0 + uTime * 1.2, 1.0)))) * full);
        ground = mix(ground, water, inWater);
      }
      // Stepping stones across it, behind: laid once there is something to cross.
      {
        float zs = -3.4;
        float sx = g.x - riverMid(zs);
        float idx = floor(sx / 0.62 + 0.5);
        vec2 so = vec2(sx - idx * 0.62, g.z - zs - 0.12 * sin(idx * 2.3));
        float laid = (1.0 - smoothstep(0.2, 0.23 + uPix * tg, length(so * vec2(1.0, 1.2)))) * step(abs(idx), 2.5) * smoothstep(0.6, 1.2, s);
        ground = mix(ground, mix(vec3(0.5, 0.5, 0.48), vec3(0.74, 0.72, 0.66), noise(g.xz * 6.0)) * hour, laid);
      }
      ground += vec3(1.0, 0.86, 0.6) * pow(toSun, 5.0) * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0) * 0.3 * morning;
      ground = mix(ground, mix(low, high, 0.2) * 0.9, smoothstep(14.0, 70.0, away));
      col = ground; zb = tg;
    }
    // Currents in the air, from the third stage: long lines of light that go the way the wind goes.
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float yy = 0.07 + 0.035 * k + 0.02 * sin(back * (2.0 + k) + uTime * (0.25 + 0.1 * k) + k * 2.0) + 0.008 * sin(back * 9.0 - uTime * 0.6 + k);
      float rib = exp(-pow((el - yy) / (0.004 + 0.003 * k), 2.0)) * (0.5 + 0.5 * sin(back * 5.0 - uTime * 0.8 + k * 1.7));
      col += mix(vec3(0.6, 1.0, 0.95), vec3(1.0, 0.95, 0.85), k / 2.0) * rib * smoothstep(1.6 + 0.4 * k, 2.4 + 0.3 * k, s) * 0.35;
    }
    // Spray and seed on the air, going with it.
    col += vec3(0.9, 1.0, 1.0) * specks(uv, 6.0, vec2(-uTime * 0.05, sin(uTime * 0.25) * 0.05), 0.03, 5.0) * (0.15 + 0.3 * full);
  }
#elif SCENE == 27
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, calm = smoothstep(0.0, 2.6, s), night = smoothstep(1.2, 3.0, s), rain = 1.0 - smoothstep(0.25, 0.9, s), lit = smoothstep(0.6, 1.3, s);
    col = lakeView(d, s);
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 warmL = vec3(1.0, 0.72, 0.38);
    vec3 hour = mix(vec3(0.95, 0.97, 1.08), vec3(0.5, 0.54, 0.86), night);
    if (down) {
      if (g.z > 7.0) {
        // The shore the jetty leaves from: shingle, dark.
        col = mix(vec3(0.16, 0.16, 0.18), vec3(0.3, 0.29, 0.3), noise(g.xz * 5.0)) * hour;
      } else if (abs(g.x) < 2.1 && g.z > -2.9) {
        // The jetty: boards laid across, wet from the rain at first.
        float plank = floor(g.z / 0.42);
        float seam = 1.0 - smoothstep(0.008, 0.02 + uPix * tg, (0.5 - abs(fract(g.z / 0.42) - 0.5)) * 0.42);
        vec3 wood = mix(vec3(0.2, 0.17, 0.16), vec3(0.34, 0.29, 0.26), hash(vec2(plank, 2.0))) * (0.8 + 0.3 * noise(vec2(g.x * 1.2, g.z * 14.0)));
        wood *= 1.0 - 0.5 * seam;
        wood = mix(wood * hour, lakeView(reflect(d, vec3(0.0, 1.0, 0.0)), s), 0.24 * (1.0 - calm) + 0.06);
        for (int i = 0; i < 2; i++) {
          float dl = length(g.xz - vec2(i == 0 ? -1.95 : 1.95, -2.75));
          wood += warmL * exp(-dl * dl * 0.5) * 0.3 * lit;
        }
        col = wood;
      } else {
        // The water. Wind and rain trouble it at first; stage by stage it settles, until it is a second sky.
        vec3 rd = reflect(d, vec3(0.0, 1.0, 0.0));
        vec2 rp = g.xz * vec2(0.9, 2.6);
        vec2 push = vec2(noise(rp + vec2(uTime * 0.5, 0.0)), noise(rp + vec2(4.0, uTime * 0.4))) - 0.5;
        rd.xz += push * (0.03 + 0.27 * (1.0 - calm));
        rd.y = abs(rd.y + push.x * 0.1 * (1.0 - calm)) + 0.002;
        rd = normalize(rd);
        vec3 water = mix(vec3(0.03, 0.04, 0.09), lakeView(rd, s), 0.72 + 0.1 * calm);
        // Rain on it: rings that open and are gone.
        vec2 rc = floor(g.xz * 1.4);
        vec2 rq = fract(g.xz * 1.4) - 0.5 - (vec2(hash(rc), hash(rc + 3.0)) - 0.5) * 0.5;
        float age = fract(uTime * 0.7 + hash(rc + 7.0));
        float ringW = (1.0 - smoothstep(0.0, 0.03, abs(length(rq) - age * 0.42))) * (1.0 - age);
        water += vec3(0.5, 0.52, 0.6) * ringW * rain * 0.5 * (1.0 - smoothstep(4.0, 40.0, away));
        // Lights set on the water, one more company of them at every stage. They hardly drift.
        vec2 lp = g.xz - vec2(uTime * 0.015, 0.0);
        vec2 lc = floor(lp / 2.6);
        vec2 lq = lp - (lc + 0.5) * 2.6 - (vec2(hash(lc + 1.0), hash(lc + 2.0)) - 0.5) * 1.5;
        float there = step(1.0 - 0.15 * max(s - 0.7, 0.0), hash(lc + 5.0)) * step(3.6, length(g.xz * vec2(1.0, 0.8)));
        float ld = length(lq);
        water = mix(water, vec3(1.0, 0.86, 0.56), (1.0 - smoothstep(0.1, 0.13 + uPix * tg, ld)) * there);
        water += warmL * exp(-ld * ld * 5.0) * 0.45 * there;
        for (int i = 0; i < 2; i++) {
          float dl = length(g.xz - vec2(i == 0 ? -1.95 : 1.95, -2.75));
          water += warmL * exp(-dl * dl * 0.35) * 0.16 * lit;
        }
        col = mix(water, lakeView(normalize(vec3(d.x, 0.004, d.z)), s), smoothstep(60.0, 400.0, tg));
      }
      zb = tg;
    }
    // Two posts at the jetty's end, and a lantern on each from the second stage.
    vec3 nb;
    for (int i = 0; i < 2; i++) {
      float x = i == 0 ? -1.95 : 1.95;
      float t = post(o, d, vec2(x, -2.75), 0.07, 1.2, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.17, 0.15, 0.15) * (0.6 + 0.4 * max(0.0, 0.7 + 0.3 * nb.x)) * hour + warmL * 0.14 * lit; }
      vec3 to = vec3(x, 1.42, -2.75) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 2.0) {
        col = mix(col, vec3(1.0, 0.86, 0.56), (1.0 - smoothstep(0.1, 0.12, length(off * vec3(1.0, 0.75, 1.0)))) * lit);
        col += warmL * exp(-dot(off, off) * 7.0) * 0.5 * lit;
      }
    }
    // Rain in the air on the first evening; then mist lying on the water; then nothing at all.
    col += vec3(0.7, 0.74, 0.84) * specks(uv * vec2(1.0, 0.22), 14.0, vec2(uTime * 0.04, uTime * 1.5), 0.035, 2.0) * rain * 0.4;
    float lying = smoothstep(0.2, 0.9, s) * (1.0 - smoothstep(1.2, 2.2, s)) + rain * 0.4;
    col = mix(col, vec3(0.74, 0.76, 0.84), lying * exp(-abs(el + 0.012) * 18.0) * smoothstep(8.0, 20.0, min(zb, 80.0)) * 0.5);
  }
#elif SCENE == 28
  o = within(o, 9.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s), night = smoothstep(0.0, 2.6, s);
    vec3 warmL = vec3(1.0, 0.7, 0.38);
    vec2 fireAt = vec2(1.4, -6.3);
    float fireOn = smoothstep(1.5, 2.1, s);
    // Dusk, and then the dark: the later it is, the more the lights are what there is.
    vec3 low = mix(vec3(0.8, 0.46, 0.34), vec3(0.3, 0.19, 0.34), night);
    vec3 high = mix(vec3(0.2, 0.22, 0.42), vec3(0.035, 0.045, 0.13), night);
    col = mix(low, high, smoothstep(0.0, 0.3, el));
    col += vec3(0.9, 0.92, 1.0) * starsAt(d, 90.0, 0.1) * smoothstep(0.1, 0.26, el) * night * 0.7;
    // Trees round the park, two deep: dark heads against the sky, and the light of the square on the nearer ones.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float crest = (0.075 + 0.045 * k) + (0.03 + 0.03 * k) * noise(ring * (4.0 + 5.0 * k) + 2.0 + 7.0 * k) + 0.012 * noise(ring * (24.0 + 9.0 * k));
      if (el < crest) {
        vec3 tree = mix(vec3(0.13, 0.12, 0.19), vec3(0.06, 0.07, 0.1), k) * (1.0 - 0.5 * night);
        tree += warmL * 0.1 * full * k * smoothstep(crest, 0.0, el);
        col = tree;
      }
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    if (down) {
      // Worn ground: packed earth, and dark matting under the bars.
      vec3 hour = mix(vec3(1.0, 0.84, 0.78), vec3(0.4, 0.42, 0.62), night);
      vec3 earth = mix(vec3(0.2, 0.17, 0.17), vec3(0.34, 0.28, 0.25), fbm(g.xz * 1.6)) * (0.8 + 0.3 * noise(g.xz * 9.0));
      float mat = (1.0 - smoothstep(2.3, 2.36 + uPix * tg, abs(g.x))) * (1.0 - smoothstep(1.1, 1.16 + uPix * tg, abs(g.z + 5.0)));
      earth = mix(earth, vec3(0.15, 0.15, 0.18) * (0.85 + 0.3 * noise(g.xz * 22.0)), mat);
      vec3 ground = earth * hour;
      // Chalk, once there are people to draw it: a ring round where you stand, and marks on the matting.
      float r = length(g.xz), turnA = atan(g.x, g.z);
      float chalk = (1.0 - smoothstep(0.035, 0.06 + uPix * tg, abs(r - 2.7 - 0.06 * noise(vec2(turnA * 3.0, 1.0))))) * smoothstep(0.3, 0.6, noise(vec2(turnA * 16.0, r * 3.0)) + 0.25);
      chalk += (1.0 - smoothstep(0.1, 0.2, abs(noise(g.xz * 2.4 + 9.0) - 0.5) * 3.0)) * smoothstep(0.62, 0.8, noise(g.xz * 0.9 + 4.0)) * mat * 0.8;
      ground = mix(ground, vec3(0.86, 0.86, 0.82) * (0.5 + 0.5 * hour), min(1.0, chalk) * 0.6 * smoothstep(1.3, 1.9, s));
      // Each lamp that is lit lays its light down.
      for (int i = 0; i < 7; i++) {
        vec3 lamp = parkLamp(float(i));
        float dl = length(g.xz - lamp.xy);
        ground += warmL * earth * exp(-dl * dl * 0.14) * 1.5 * smoothstep(0.0, 0.4, s - lamp.z);
      }
      float fd = length(g.xz - fireAt);
      ground += vec3(1.0, 0.5, 0.2) * earth * exp(-fd * fd * 0.25) * 2.0 * fireOn * (0.85 + 0.15 * sin(uTime * 7.0));
      ground = mix(ground, mix(low, high, 0.4) * 0.5, smoothstep(16.0, 70.0, away));
      col = ground; zb = tg;
    }
    vec3 Lr = normalize(vec3(0.25, 0.7, -0.45)), nb;
    vec3 steel = mix(vec3(0.26, 0.26, 0.3), vec3(0.13, 0.13, 0.17), night), glint = warmL * (0.25 + 0.5 * full);
    // The bars: a high one, and from the second stage a low pair beside it.
    rod(o, d, vec3(-1.3, 0.0, -5.0), vec3(-1.3, 2.45, -5.0), 0.05, Lr, steel, glint, col, zb);
    rod(o, d, vec3(1.3, 0.0, -5.0), vec3(1.3, 2.45, -5.0), 0.05, Lr, steel, glint, col, zb);
    rod(o, d, vec3(-1.38, 2.4, -5.0), vec3(1.38, 2.4, -5.0), 0.03, Lr, steel, glint, col, zb);
    float pair = smoothstep(0.5, 1.0, s);
    if (pair > 0.0) {
      for (int i = 0; i < 2; i++) {
        float z = -3.6 - 0.5 * float(i);
        rod(o, d, vec3(-1.75, 0.0, z), vec3(-1.75, 1.1 * pair, z), 0.035, Lr, steel, glint, col, zb);
        rod(o, d, vec3(-0.85, 0.0, z), vec3(-0.85, 1.1 * pair, z), 0.035, Lr, steel, glint, col, zb);
        rod(o, d, vec3(-1.85, 1.1 * pair, z), vec3(-0.75, 1.1 * pair, z), 0.028, Lr, steel, glint, col, zb);
      }
    }
    // The lamps. One is lit when you first come; the others come on as the place fills.
    for (int i = 0; i < 7; i++) {
      vec3 lamp = parkLamp(float(i));
      float lit = smoothstep(0.0, 0.4, s - lamp.z);
      float t = post(o, d, lamp.xy, 0.05, 3.3, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.07, 0.07, 0.1) + warmL * 0.1 * lit; }
      vec3 to = vec3(lamp.x, 3.4, lamp.y) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 2.0) {
        col = mix(col, vec3(1.0, 0.9, 0.7), (1.0 - smoothstep(0.13, 0.16, length(off))) * max(lit, 0.1));
        col += warmL * (exp(-dot(off, off) * 5.0) * 0.5 + exp(-dot(off, off) * 0.5) * 0.1) * lit;
      }
    }
    // A fire in a drum, from the third stage.
    if (fireOn > 0.0) {
      float t = post(o, d, fireAt, 0.3, 0.5 * fireOn, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.1, 0.08, 0.08) * (0.6 + 0.4 * max(0.0, dot(nb, Lr))) + vec3(1.0, 0.4, 0.12) * 0.14; }
      vec3 to = vec3(fireAt.x, 0.8, fireAt.y) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 1.0) {
        vec3 across = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
        col += fire(vec2(dot(off, across) / -0.5, (0.27 - off.y) / 0.72), 5.0) * fireOn;
        col += vec3(1.0, 0.55, 0.22) * exp(-dot(off, off) * 1.8) * 0.26 * fireOn;
      }
    }
    // The others. Nobody on the first evening; then they come, a few more each stage: at the bars, round the fire, under the lamps.
    vec3 body = vec3(0.06, 0.055, 0.09), edge = warmL * (0.45 + 0.4 * full);
    parkFigure(o, d, vec2(-1.05, -5.6), 1.74, 0.05, smoothstep(0.45, 0.9, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(1.0, -7.3), 1.66, -0.04, smoothstep(0.6, 1.0, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(2.0, -6.7), 1.8, -0.08, smoothstep(1.5, 1.9, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(0.8, -6.0), 1.6, 0.07, smoothstep(1.6, 2.0, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(-1.9, -7.0), 1.7, 0.03, smoothstep(1.3, 1.8, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(-0.75, -8.6), 1.78, 0.05, smoothstep(2.2, 2.6, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(2.4, -9.4), 1.68, -0.03, smoothstep(2.3, 2.7, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(-2.3, -9.8), 1.72, 0.04, smoothstep(2.4, 2.8, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(0.7, -10.6), 1.8, -0.05, smoothstep(2.5, 2.9, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(-1.5, -11.6), 1.64, 0.02, smoothstep(2.6, 3.0, s), Lr, body, edge, col, zb);
    parkFigure(o, d, vec2(1.9, -12.2), 1.7, 0.03, smoothstep(2.6, 3.0, s), Lr, body, edge, col, zb);
    // And at the last, bulbs strung across the square, twice.
    float strung = smoothstep(2.3, 2.9, s);
    if (strung > 0.0 && d.z < -0.01) {
      for (int i = 0; i < 2; i++) {
        float zs = i == 0 ? -7.8 : -11.3;
        float tL = (zs - o.z) / d.z;
        vec3 pL = o + d * tL;
        if (tL > 0.0 && tL < zb && abs(pL.x) < 4.2 && pL.y > 2.3 && pL.y < 3.6) col += vec3(1.0, 0.82, 0.5) * parkBulbs(pL.x + 4.2 + 0.4 * float(i), pL.y - 3.3, 1.6, 0.42, 0.4, uPix * tL * 1.5) * strung;
      }
    }
    col += warmL * specks(uv, 7.0, vec2(sin(uTime * 0.3) * 0.05, -uTime * 0.05), 0.03, 4.0) * 0.3 * fireOn;
  }
#elif SCENE == 29
  o = within(o, 9.0);
  o.y = clamp(o.y, 0.05, 7.0);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s);
    vec3 red = vec3(0.92, 0.2, 0.16), white = vec3(0.92, 0.9, 0.88);
    // How much light the hall has: one lamp at first, then the house lights, a row at a time.
    float house = 0.14 + 0.86 * smoothstep(0.3, 2.6, s);
    float tw = cylinder(o, d, 14.0);
    float tc = d.y > 0.0 ? (9.0 - o.y) / d.y : 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float zb = min(tw, min(tc, tg));
    vec3 p = o + d * zb;
    float px = uPix * zb;
    if (zb == tg) {
      // The floor: dark boards, and from the second stage the lines of a contest on them.
      vec3 boards = mix(vec3(0.1, 0.11, 0.14), vec3(0.16, 0.17, 0.21), noise(vec2(p.x * 0.7, p.z * 9.0)));
      float r = length(p.xz), sq = max(abs(p.x), abs(p.z));
      float pool = exp(-r * r * 0.4);
      float marked = smoothstep(0.5, 1.1, s);
      boards = mix(boards, red * 0.34, smoothstep(3.42, 3.46 + px, sq) * (1.0 - smoothstep(4.9, 4.94 + px, sq)) * marked * 0.7);
      vec3 lit = boards * (0.1 + 3.2 * pool * (1.0 - 0.6 * full) + 1.15 * house);
      float line = 1.0 - smoothstep(0.035, 0.05 + px, abs(sq - 3.4));
      line = max(line, 1.0 - smoothstep(0.03, 0.045 + px, abs(r - 1.3)));
      line = max(line, (1.0 - smoothstep(0.03, 0.045 + px, abs(p.z))) * step(abs(p.x), 3.4));
      lit = mix(lit, white * (0.25 + 0.6 * house + 0.5 * pool), line * marked * 0.85);
      // It is polished: the light of the stands lies in it.
      lit += vec3(1.0, 0.95, 0.9) * pow(1.0 - clamp(-d.y, 0.0, 1.0), 5.0) * 0.12 * house;
      col = lit;
    } else if (zb == tc) {
      // The roof: dark, with its trusses, and lamps in rows. The one over the floor is on from the start.
      float truss = step(0.9, abs(fract(p.x / 3.0) - 0.5) * 2.0) + step(0.92, abs(fract(p.z / 3.0) - 0.5) * 2.0);
      col = vec3(0.03, 0.033, 0.045) * (1.0 + 0.6 * min(1.0, truss)) * (0.5 + 0.5 * house);
      vec2 cell = floor(p.xz / 3.0 + 0.5), lq = p.xz - cell * 3.0;
      float rank = length(cell);
      float on = rank < 0.5 ? 1.0 : smoothstep(0.0, 0.4, s - 0.4 - rank * 0.45);
      col = mix(col, vec3(1.0, 0.97, 0.9), (1.0 - smoothstep(0.22, 0.26, length(lq))) * max(on, 0.06));
      col += vec3(1.0, 0.95, 0.85) * exp(-dot(lq, lq) * 2.0) * 0.5 * on;
    } else {
      float u = atan(p.x, -p.z) * 14.0, v = p.y;
      vec3 wall;
      if (v < 0.8) {
        // The board round the floor.
        wall = mix(vec3(0.1, 0.1, 0.12), red * 0.6, step(0.5, v) * step(v, 0.66));
      } else if (v < 5.0) {
        // The stands: seven rows, each a step higher. They fill from the front, a few rows more at every stage.
        float row = floor((v - 0.8) / 0.6), rv = fract((v - 0.8) / 0.6) * 0.6;
        float seat = u / 0.56 + row * 0.5;
        float id = floor(seat), su = (fract(seat) - 0.5) * 0.56;
        vec3 tread = vec3(0.075, 0.08, 0.105) * (0.8 + 0.25 * mod(row, 2.0)) * (1.0 - 0.5 * smoothstep(0.5, 0.6, rv));
        float fill = smoothstep(0.0, 0.5, s - 0.45 - row * 0.3) * 0.94;
        float h = hash(vec2(id, row * 7.0 + 1.0)), h2 = hash(vec2(id * 3.0 + 2.0, row));
        float there = step(h, fill) * step(0.001, fill);
        float bob = 0.025 * sin(uTime * (1.5 + 3.0 * h) + h * 40.0) * smoothstep(2.0, 3.0, s);
        float head = 1.0 - smoothstep(0.1, 0.11 + px, length(vec2(su, rv - 0.42 - bob)));
        float trunk = 1.0 - smoothstep(0.96, 1.0 + px * 4.0, length(vec2(su / 0.215, (rv - 0.1 - bob) / 0.24)));
        vec3 coat = h2 < 0.28 ? red * 0.55 : h2 < 0.44 ? vec3(0.58, 0.57, 0.58) : h2 < 0.72 ? vec3(0.15, 0.19, 0.3) : vec3(0.22, 0.2, 0.21);
        vec3 face = mix(vec3(0.86, 0.68, 0.54), vec3(0.34, 0.23, 0.17), hash(vec2(id, row + 3.0)));
        wall = mix(tread, mix(coat, face, head), max(head, trunk) * there);
        // At the last, a camera goes off here and there.
        wall += white * step(0.997, hash(vec2(id, row) + floor(uTime * 5.0))) * there * smoothstep(2.4, 3.0, s) * 3.0 * head;
      } else {
        // Above the stands: ribbed wall, and banners let down from the third stage. Plain shapes on them, nothing written.
        wall = vec3(0.05, 0.055, 0.075) * (0.8 + 0.2 * step(0.5, fract(u / 1.1)));
        float bay = u / 3.4, bid = floor(bay), bu = (fract(bay) - 0.5) * 3.4;
        float len = 2.3 * smoothstep(1.4, 2.0, s);
        float inB = (1.0 - smoothstep(0.62, 0.63 + px, abs(bu))) * step(7.9 - len, v) * step(v, 7.9) * step(0.01, len);
        float third = mod(bid, 3.0), kind = mod(bid, 4.0);
        vec3 cloth = third < 0.5 ? red * 0.8 : third < 1.5 ? white * 0.82 : vec3(0.13, 0.14, 0.19);
        vec3 mark = third < 0.5 ? white * 0.88 : third < 1.5 ? red * 0.85 : white * 0.8;
        vec2 q = vec2(bu, v - 6.85);
        float shape = kind < 0.5 ? 1.0 - smoothstep(0.3, 0.31 + px, length(q))
          : kind < 1.5 ? (1.0 - smoothstep(0.1, 0.11 + px, abs(q.y + abs(q.x) * 0.9 - 0.2))) * step(abs(q.x), 0.42)
          : kind < 2.5 ? (1.0 - smoothstep(0.1, 0.11 + px, abs(q.x))) * step(abs(q.y), 0.6)
          : 1.0 - smoothstep(0.28, 0.29 + px, max(abs(q.x), abs(q.y)));
        wall = mix(wall, mix(cloth, mark, shape) * (0.92 + 0.08 * sin(bu * 9.0 + uTime * 0.8)), inB);
      }
      col = wall * (0.2 + 0.72 * house);
    }
    // The one lamp's light, standing in the air over the floor; with the house lights up it is lost in them.
    float along;
    float near = hallBeam(o, d, vec3(0.0, 9.0, 0.0), vec3(0.0, 0.0, 0.0), along);
    float wide = 0.35 + 1.5 * along;
    col += vec3(1.0, 0.96, 0.86) * exp(-near * near / (wide * wide)) * 0.24 * (1.0 - 0.75 * full);
    // At the final, four more cross over it, and move.
    float show = smoothstep(2.3, 2.9, s);
    if (show > 0.0) {
      for (int i = 0; i < 4; i++) {
        float k = float(i), sx = mod(k, 2.0) * 2.0 - 1.0;
        vec3 from = vec3(sx * (3.0 + 2.5 * step(1.5, k)), 9.0, -9.0 - 2.0 * step(1.5, k));
        vec3 to = vec3(-sx * 1.2 + 1.6 * sin(uTime * 0.4 + k * 1.7), 0.0, -2.5 + 1.5 * cos(uTime * 0.33 + k));
        near = hallBeam(o, d, from, to, along);
        wide = 0.25 + 1.3 * along;
        col += mix(white, red, step(1.5, k)) * exp(-near * near / (wide * wide)) * 0.17 * show;
      }
    }
    col += white * specks(uv, 8.0, vec2(uTime * 0.01, -uTime * 0.012), 0.02, 9.0) * 0.1 * house;
  }
#elif SCENE == 30
  o = within(o, 7.5);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s);
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    // A grey morning at first; by the last stage it is midday, and clear.
    vec3 skyLow = mix(vec3(0.6, 0.62, 0.64), vec3(0.66, 0.78, 0.86), full);
    vec3 skyHigh = mix(vec3(0.46, 0.49, 0.54), vec3(0.24, 0.48, 0.8), full);
    col = mix(skyLow, skyHigh, smoothstep(0.0, 0.34, el));
    float cloud = smoothstep(0.42 + 0.14 * full, 0.75, band(ring, el, 2.2, uTime * 0.01)) * smoothstep(0.03, 0.12, el);
    col = mix(col, mix(vec3(0.7, 0.71, 0.73), vec3(0.94, 0.94, 0.92), full), cloud * (0.8 - 0.2 * full));
    // Trees beyond the wall.
    float tt = cylinder(o, d, 17.0);
    float ty = o.y + d.y * tt;
    float crest = 5.2 + 2.6 * noise(ring * 5.0 + 2.0) + 0.7 * noise(ring * 19.0 + 4.0);
    if (ty < crest) col = mix(vec3(0.14, 0.24, 0.16), vec3(0.3, 0.46, 0.22), fbm(vec2(az * 40.0, ty * 2.2)) * (0.6 + 0.4 * full)) * (0.75 + 0.25 * full);
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float tw = cylinder(o, d, 10.0);
    vec3 pw = o + d * tw;
    if (pw.y < 4.3 && pw.y > 0.0) {
      float u = atan(pw.x, -pw.z) * 10.0;
      vec3 wall = yardWall(vec2(u, pw.y), s, uPix * tw);
      // A coping along its top, and the damp at its foot.
      wall = mix(wall, vec3(0.34, 0.34, 0.36), step(4.14, pw.y));
      wall *= 0.72 + 0.28 * smoothstep(0.0, 0.5, pw.y);
      col = wall * (0.7 + 0.22 * full); zb = tw;
    }
    if (down && tg < zb) {
      // Asphalt, patched and cracked. What is painted on it comes with the stages.
      float px = uPix * tg;
      vec3 tar = vec3(0.2, 0.2, 0.22) * (0.82 + 0.3 * noise(g.xz * 16.0)) * (0.9 + 0.2 * fbm(g.xz * 0.7));
      tar = mix(tar, vec3(0.15, 0.15, 0.17), smoothstep(0.62, 0.66, noise(g.xz * 0.55 + 7.0)));
      tar *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.03, abs(fbm(g.xz * 0.8 + 2.0) - 0.5))) * (1.0 - 0.6 * full);
      float r = length(g.xz), turnA = atan(g.x, g.z);
      // Fields of colour from the middle outwards, at the last.
      float wedge = floor(turnA / (PI / 4.0) + 0.5);
      tar = mix(tar, yardPaint(wedge) * 0.62, smoothstep(3.3, 3.34 + px, r) * (1.0 - smoothstep(8.4, 8.44 + px, r)) * three * 0.55);
      // A ring to stand in.
      tar = mix(tar, yardPaint(0.0), (1.0 - smoothstep(0.05, 0.065 + px, abs(r - 1.45))) * one * 0.9);
      // Spots to step on, round it.
      float seg = floor(turnA / (PI / 6.0) + 0.5), sa = seg * PI / 6.0;
      tar = mix(tar, yardPaint(seg + 1.0), (1.0 - smoothstep(0.24, 0.255 + px, length(g.xz - 2.4 * vec2(sin(sa), cos(sa))))) * two * 0.9);
      // A line that winds away to the wall.
      tar = mix(tar, vec3(0.93, 0.92, 0.88), (1.0 - smoothstep(0.045, 0.06 + px, abs(g.x - 0.9 * sin(g.z * 0.8)))) * smoothstep(2.9, 3.0, r) * one * 0.85);
      col = tar * (0.8 + 0.5 * full) * (0.65 + 0.35 * smoothstep(10.0, 8.6, r)); zb = tg;
    }
    vec3 Lr = normalize(vec3(0.3, 0.75, 0.55)), nb;
    vec3 steel = vec3(0.34, 0.35, 0.38), shine = vec3(0.5) * (0.4 + 0.6 * full);
    // The one bar there is at first. It is painted with the rest.
    vec3 c0 = mix(steel, yardPaint(0.0), one);
    rod(o, d, vec3(0.85, 0.0, -5.0), vec3(0.85, 1.3, -5.0), 0.045, Lr, c0, shine, col, zb);
    rod(o, d, vec3(1.6, 0.0, -5.0), vec3(1.6, 1.3, -5.0), 0.045, Lr, c0, shine, col, zb);
    rod(o, d, vec3(0.77, 1.25, -5.0), vec3(1.68, 1.25, -5.0), 0.032, Lr, c0, shine, col, zb);
    // Wall bars to climb, from the second stage.
    if (one > 0.0) {
      float h = 2.75 * one;
      rod(o, d, vec3(-1.85, 0.0, -6.0), vec3(-1.85, h, -6.0), 0.045, Lr, yardPaint(1.0), shine, col, zb);
      rod(o, d, vec3(-1.1, 0.0, -6.0), vec3(-1.1, h, -6.0), 0.045, Lr, yardPaint(1.0), shine, col, zb);
      for (int i = 1; i < 7; i++) {
        float y = 0.42 * float(i);
        if (y < h) rod(o, d, vec3(-1.85, y, -6.0), vec3(-1.1, y, -6.0), 0.024, Lr, vec3(0.9, 0.88, 0.82), shine, col, zb);
      }
    }
    // From the third: a high frame with rings, and boxes to jump from.
    if (two > 0.0) {
      float h = 3.35 * two;
      rod(o, d, vec3(-1.95, 0.0, -7.2), vec3(-1.95, h, -7.2), 0.06, Lr, yardPaint(2.0), shine, col, zb);
      rod(o, d, vec3(1.95, 0.0, -7.2), vec3(1.95, h, -7.2), 0.06, Lr, yardPaint(2.0), shine, col, zb);
      rod(o, d, vec3(-2.05, h, -7.2), vec3(2.05, h, -7.2), 0.05, Lr, yardPaint(2.0), shine, col, zb);
      for (int i = 0; i < 2; i++) {
        float x = i == 0 ? -0.72 : 0.72;
        float sway = 0.05 * sin(uTime * 0.9 + float(i) * 2.0);
        rod(o, d, vec3(x, h, -7.2), vec3(x + sway, h - 0.85, -7.2), 0.012, Lr, vec3(0.8, 0.76, 0.66), vec3(0.0), col, zb);
        // The ring itself, flat to the eye.
        float tr = (-7.2 - o.z) / min(d.z, -1e-4);
        vec2 at = (o + d * tr).xy - vec2(x + sway, h - 0.97);
        if (tr > 0.0 && tr < zb) col = mix(col, vec3(0.93, 0.9, 0.82), 1.0 - smoothstep(0.02, 0.026 + uPix * tr, abs(length(at) - 0.12)));
      }
      for (int i = 0; i < 3; i++) {
        vec3 c = i == 0 ? vec3(1.6, 0.3, -8.3) : i == 1 ? vec3(-2.05, 0.5, -8.4) : vec3(-1.25, 0.22, -8.9);
        vec3 hh = i == 0 ? vec3(0.5, 0.3, 0.45) : i == 1 ? vec3(0.42, 0.5, 0.42) : vec3(0.36, 0.22, 0.36);
        float grow = i == 2 ? three : two;
        if (grow <= 0.0) continue;
        hh.y *= grow; c.y = hh.y;
        float t = box(o, d, c, hh, 0.3 - 0.35 * float(i), nb);
        if (t > 0.0 && t < zb) { zb = t; col = yardPaint(float(i) + 2.0) * (0.42 + 0.5 * max(0.0, dot(nb, Lr)) + 0.25 * max(0.0, nb.y)); }
      }
    }
    // At the last, flags over it all, on two lines.
    if (three > 0.0 && d.z < -0.01) {
      for (int i = 0; i < 2; i++) {
        float zs = i == 0 ? -7.2 : -4.2, top = i == 0 ? 3.35 : 3.3;
        float tL = (zs - o.z) / d.z;
        vec3 pL = o + d * tL;
        if (tL > 0.0 && tL < zb && abs(pL.x) < (i == 0 ? 2.0 : 5.0) && pL.y > top - 1.0 && pL.y < top + 0.05) {
          vec4 fl = yardFlags(pL.x + 2.0 + 0.3 * float(i), pL.y - top, i == 0 ? 4.0 : 3.3, 0.36, 0.3, uPix * tL);
          col = mix(col, fl.rgb * (0.75 + 0.2 * sin(pL.x * 7.0 + uTime * 2.0)), fl.a * three);
        }
      }
    }
    // Colour comes with the stages: the first morning is nearly grey.
    col = mix(vec3(dot(col, vec3(0.3, 0.5, 0.2))), col, 0.5 + 0.5 * smoothstep(0.0, 1.2, s));
  }
#elif SCENE == 31
  o = within(o, 6.5);
  o.y = clamp(o.y, 0.05, 5.5);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s);
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float work = 1.0 - 0.86 * one;
    // A room: a wall at the back, two at the sides, one behind you, a roof.
    float tb = d.z < 0.0 ? (-8.5 - o.z) / d.z : 1e5;
    float tf = d.z > 0.0 ? (8.5 - o.z) / d.z : 1e5;
    float tx = abs(d.x) > 1e-5 ? ((d.x > 0.0 ? 7.5 : -7.5) - o.x) / d.x : 1e5;
    float tc = d.y > 0.0 ? (6.4 - o.y) / d.y : 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float zb = min(min(tb, tf), min(tx, min(tc, tg)));
    vec3 p = o + d * zb;
    float px = uPix * zb;
    if (zb == tg) {
      // Boards while it is a room to practise in; then a black floor that shines.
      vec3 wood = mix(vec3(0.3, 0.22, 0.16), vec3(0.42, 0.32, 0.23), noise(vec2(p.x * 7.0, p.z * 0.6))) * (0.9 + 0.1 * step(0.06, fract(p.x * 3.5)));
      wood *= 0.55 + 0.25 * exp(-dot(p.xz - vec2(-1.2, -5.0), p.xz - vec2(-1.2, -5.0)) * 0.05);
      vec3 black = vec3(0.035, 0.03, 0.045) * (0.9 + 0.2 * noise(p.xz * 3.0));
      // What stands at the back lies in it, blurred.
      vec3 rd = vec3(d.x, -d.y, d.z);
      float t2 = rd.z < 0.0 ? (-8.5 - p.z) / rd.z : 1e5;
      vec3 p2 = p + rd * t2;
      vec3 seen = p2.y < 6.4 && abs(p2.x) < 7.5 ? spotBack(p2.xy + vec2(0.05 * sin(p.z * 9.0), 0.0), s, 0.06) : vec3(0.02);
      float fres = 0.1 + 0.9 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0);
      black += seen * fres * 0.4;
      // Each lamp that is on lays its pool down.
      for (int i = 0; i < 6; i++) {
        float k = float(i), lit = spotOn(k, s);
        if (lit <= 0.0) continue;
        vec2 off = p.xz - spotTo(k).xz;
        black += spotTint(k) * exp(-dot(off, off) * (k < 0.5 ? 0.8 : 1.1)) * (k < 0.5 ? 0.42 : 0.22) * lit;
      }
      // Tape on the floor, to say where to stand.
      float tape = max((1.0 - smoothstep(0.02, 0.03 + px, abs(p.z - 1.2))) * step(abs(p.x), 0.22), (1.0 - smoothstep(0.02, 0.03 + px, abs(p.x))) * step(abs(p.z - 1.05), 0.16));
      black = mix(black, vec3(0.8, 0.8, 0.76) * 0.6, tape);
      col = mix(wood, black, one);
    } else if (zb == tc) {
      // The roof. Bars to hang lamps from come with the first lamp.
      col = vec3(0.2, 0.2, 0.22) * (0.25 + 0.75 * work) * (0.9 + 0.1 * noise(p.xz * 2.0));
      float bars = max(1.0 - smoothstep(0.05, 0.07, abs(fract(p.z / 1.5 + 0.5) - 0.5) * 1.5), (1.0 - smoothstep(0.05, 0.07, abs(fract(p.x / 2.5) - 0.5) * 2.5)) * 0.7);
      col = mix(col, vec3(0.03, 0.03, 0.04), bars * one);
    } else if (zb == tb) {
      col = spotBack(p.xy, s, px);
    } else {
      // The walls at the sides: plaster, and then black cloth, as the wings of a stage.
      float u = zb == tf ? p.x : p.z;
      vec3 plaster = vec3(0.32, 0.31, 0.33) * (0.86 + 0.2 * fbm(vec2(u, p.y) * 1.1)) * (0.1 + 0.9 * work);
      plaster = mix(plaster, vec3(0.16, 0.14, 0.14) * (0.3 + 0.7 * work), step(p.y, 0.22));
      vec3 wing = vec3(0.03, 0.025, 0.04) * (0.6 + 0.6 * (0.5 + 0.5 * sin(u * 5.0 + sin(u * 1.7))));
      col = mix(plaster, wing, two);
    }
    vec3 Lr = normalize(vec3(-0.2, 0.75, 0.6));
    // The rail along the mirror, until the curtain covers it.
    if (two < 0.5) {
      vec3 brass = vec3(0.5, 0.4, 0.26) * (0.35 + 0.65 * work) * (1.0 - two), glint = vec3(0.6, 0.5, 0.36) * work * (1.0 - two);
      rod(o, d, vec3(-3.5, 1.02, -8.2), vec3(3.5, 1.02, -8.2), 0.028, Lr, brass, glint, col, zb);
      for (int i = 0; i < 4; i++) {
        float x = -3.3 + 2.2 * float(i);
        rod(o, d, vec3(x, 1.02, -8.2), vec3(x, 1.02, -8.5), 0.02, Lr, brass, glint, col, zb);
      }
    }
    // The work lamp: a bulb on a cord, the only light there is at first. It is taken down when the curtain goes up.
    if (two < 0.5) {
      vec3 at = vec3(-1.5, 3.05, -6.4);
      rod(o, d, at + vec3(0.0, 0.1, 0.0), vec3(at.x, 6.4, at.z), 0.008, Lr, vec3(0.03), vec3(0.0), col, zb);
      vec3 to = at - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb) {
        col = mix(col, mix(vec3(0.25, 0.22, 0.2), vec3(1.0, 0.92, 0.76), work), 1.0 - smoothstep(0.075, 0.09, length(off)));
        col += vec3(1.0, 0.82, 0.58) * (exp(-dot(off, off) * 9.0) * 0.45 + exp(-dot(off, off) * 0.7) * 0.12) * work;
      }
    }
    // The lamps of the stage: each is a head on the bars, and its light stands in the air.
    for (int i = 0; i < 6; i++) {
      float k = float(i), lit = spotOn(k, s);
      if (lit <= 0.0) continue;
      vec3 from = spotFrom(k), tint = spotTint(k);
      float along;
      float near = spotBeam(o, d, from, spotTo(k), along);
      float wide = 0.08 + (k < 0.5 ? 0.8 : 0.7) * along;
      col += tint * exp(-near * near / (wide * wide)) * (k < 0.5 ? 0.4 - 0.16 * two : 0.2) * (1.0 - 0.45 * along) * lit;
      vec3 to = from - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0) col += tint * (exp(-dot(off, off) * 40.0) * 1.2 + exp(-dot(off, off) * 3.0) * 0.2) * lit;
    }
    // Smoke in the light, a little, once there is a show; and dust in the work lamp before it.
    col += vec3(0.16, 0.06, 0.16) * (0.06 + 0.1 * fbm(vec2(uv.x * 1.4 + uTime * 0.03, uv.y * 2.2))) * (two * 0.5 + three * 0.5);
    col += vec3(1.0, 0.9, 0.8) * specks(uv, 6.0, vec2(uTime * 0.012, -uTime * 0.016), 0.03, 3.0) * (0.12 * work + 0.16 * full);
  }
#elif SCENE == 32
  o = within(o, 6.5);
  o.y = clamp(o.y, 0.05, 5.5);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s), day = 0.3 + 0.7 * full;
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float tb = d.z < 0.0 ? (-8.5 - o.z) / d.z : 1e5;
    float tf = d.z > 0.0 ? (8.5 - o.z) / d.z : 1e5;
    float tx = abs(d.x) > 1e-5 ? ((d.x > 0.0 ? 7.5 : -7.5) - o.x) / d.x : 1e5;
    float tc = d.y > 0.0 ? (6.2 - o.y) / d.y : 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float zb = min(min(tb, tf), min(tx, min(tc, tg)));
    vec3 p = o + d * zb;
    float px = uPix * zb;
    vec3 stoneAt = vec3(1.1, 0.3, -6.2);
    // The way the day falls in through the window: down, into the room, and across it.
    vec3 sun = normalize(vec3(0.3, -0.52, 0.8));
    if (zb == tg) {
      // Boards, pale with dust.
      vec3 wood = mix(vec3(0.34, 0.27, 0.2), vec3(0.5, 0.41, 0.31), noise(vec2(p.x * 0.5, p.z * 6.0))) * (0.92 + 0.08 * step(0.05, fract(p.z * 2.6)));
      wood = mix(wood, vec3(0.6, 0.58, 0.54), 0.25 + 0.2 * noise(p.xz * 1.3));
      vec3 lit = wood * (0.36 + 0.42 * day);
      // What comes in through the panes lies on the floor, more clearly as the day grows.
      float t2 = (p.z + 8.5) / sun.z;
      vec2 q = (p - sun * t2).xy - vec2(-1.45, 2.55);
      float bx = (0.5 - abs(fract((q.x + 0.95) / 0.633) - 0.5)) * 0.633, by = (0.5 - abs(fract((q.y + 1.65) / 0.66) - 0.5)) * 0.66;
      float pane = (1.0 - smoothstep(0.9, 0.98, abs(q.x))) * (1.0 - smoothstep(1.6, 1.68, abs(q.y))) * smoothstep(0.03, 0.09, min(bx, by));
      lit += wood * vec3(1.0, 0.98, 0.94) * pane * (0.1 + 0.5 * full);
      // Chips of stone round the block, once the cutting has begun.
      vec2 off = p.xz - stoneAt.xz;
      float chips = step(0.7, noise(p.xz * 26.0)) * step(0.45, noise(p.xz * 9.0 + 3.0)) * exp(-dot(off, off) * 0.5) * one;
      lit = mix(lit, vec3(0.8, 0.79, 0.76) * (0.45 + 0.5 * day), chips * 0.9);
      lit *= 1.0 - 0.3 * exp(-dot(off, off) * 2.2);
      col = lit;
    } else if (zb == tc) {
      col = vec3(0.5, 0.48, 0.45) * (0.3 + 0.4 * day) * (0.85 + 0.15 * step(0.08, fract(p.x / 1.6)));
    } else if (zb == tb) {
      col = studioBack(p.xy, s, px);
    } else {
      float u = zb == tf ? p.x : p.z;
      col = vec3(0.6, 0.58, 0.54) * (0.88 + 0.16 * fbm(vec2(u, p.y) * 1.3)) * (0.36 + 0.34 * day);
      col = mix(col, vec3(0.3, 0.27, 0.24) * (0.4 + 0.4 * day), step(p.y, 0.18));
    }
    vec3 Lr = normalize(vec3(-0.55, 0.6, 0.55)), nb;
    vec3 marble = mix(vec3(0.62, 0.61, 0.59), vec3(0.88, 0.86, 0.82), three) * (0.5 + 0.5 * day);
    // The figure. It is all there from the start; the stone still on it is what the stages take away.
    float top = 2.3 - 0.95 * one - 0.72 * two - 0.5 * three;
    studioFigure(o, d, stoneAt + vec3(0.0, 0.1, 0.0), 1.7, 1.45 - 0.45 * three, Lr, marble, vec3(0.5, 0.48, 0.44) * three * day, col, zb);
    {
      float t = box(o, d, stoneAt + vec3(0.0, top * 0.5, 0.0), vec3(0.4, top * 0.5, 0.34), 0.22, nb);
      if (t > 0.0 && t < zb) {
        vec3 hp = o + d * t;
        float tooth = noise(vec2(hp.x * 9.0 + hp.z * 7.0, hp.y * 22.0)) * 0.6 + noise(hp.xy * 3.0 + hp.z) * 0.4;
        vec3 stone = mix(vec3(0.58, 0.57, 0.55), vec3(0.8, 0.79, 0.76), tooth);
        // The top of the block is where the chisel has been.
        stone = mix(stone, vec3(0.86, 0.85, 0.82), step(0.5, nb.y) * one);
        col = stone * (0.3 + 0.5 * max(0.0, dot(nb, Lr)) + 0.2 * max(0.0, nb.y)) * (0.45 + 0.55 * day); zb = t;
      }
      // What it stands on.
      t = box(o, d, vec3(stoneAt.x, 0.15, stoneAt.z), vec3(0.52, 0.15, 0.46), 0.22, nb);
      if (t > 0.0 && t < zb) { col = vec3(0.3, 0.23, 0.17) * (0.35 + 0.5 * max(0.0, dot(nb, Lr)) + 0.25 * max(0.0, nb.y)) * (0.45 + 0.55 * day); zb = t; }
    }
    // From the third stage: a bench with small studies in plaster on it, and a mallet left on the floor.
    if (two > 0.0) {
      float t = box(o, d, vec3(-1.3, 0.4 * two, -6.0), vec3(0.42, 0.4 * two, 0.26), -0.12, nb);
      if (t > 0.0 && t < zb) {
        vec3 hp = o + d * t;
        col = mix(vec3(0.26, 0.2, 0.15), vec3(0.4, 0.31, 0.23), noise(vec2(hp.x * 2.0, hp.y * 14.0))) * (0.35 + 0.5 * max(0.0, dot(nb, Lr)) + 0.3 * max(0.0, nb.y)) * (0.45 + 0.55 * day); zb = t;
      }
      vec3 plaster = vec3(0.86, 0.84, 0.8) * (0.5 + 0.5 * day);
      studioFigure(o, d, vec3(-1.56, 0.8, -6.0), 0.3 * two, 1.5, Lr, plaster, vec3(0.0), col, zb);
      studioFigure(o, d, vec3(-1.3, 0.8, -5.95), 0.38 * two, 1.25, Lr, plaster, vec3(0.0), col, zb);
      studioFigure(o, d, vec3(-1.04, 0.8, -6.0), 0.33 * three, 1.1, Lr, plaster, vec3(0.0), col, zb);
      rod(o, d, vec3(0.62, 0.05, -5.3), vec3(0.9, 0.05, -5.2), 0.02, Lr, vec3(0.42, 0.32, 0.22) * day, vec3(0.0), col, zb);
      rod(o, d, vec3(0.9, 0.07, -5.26), vec3(0.9, 0.07, -5.12), 0.06, Lr, vec3(0.5, 0.4, 0.28) * day, vec3(0.0), col, zb);
    }
    // Dust in the light of the window.
    col += vec3(1.0, 0.98, 0.94) * specks(uv, 6.0, vec2(uTime * 0.008, -uTime * 0.012), 0.03, 6.0) * (0.06 + 0.16 * full);
    col += vec3(0.9, 0.92, 0.95) * exp(-pow(uv.x + 0.55, 2.0) * 3.0) * smoothstep(-0.6, 0.6, uv.y) * 0.05 * full;
  }
#elif SCENE == 33
  o = within(o, 6.5);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s);
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float ax = atan(d.x, -d.z);
    vec3 sun = gardenSun(s);
    // How light it is, and what colour the light has.
    float day = 0.16 + 0.24 * one + 0.3 * two + 0.3 * three;
    vec3 hour = mix(mix(mix(vec3(0.5, 0.6, 1.0), vec3(0.9, 0.72, 0.8), one), vec3(1.0, 0.84, 0.68), two), vec3(1.0, 0.97, 0.92), three);
    col = gardenSky(d, s);
    vec3 haze = gardenSky(normalize(vec3(d.x, 0.02, d.z)), s);
    // The town, three rows of it, lower where the sun comes up. Lamps in the windows before it is light; fewer as the day comes.
    float calm = 1.0 - 0.75 * exp(-(ax - 0.105) * (ax - 0.105) * 30.0);
    for (int i = 0; i < 3; i++) {
      float k = float(2 - i), R = 20.0 + 17.0 * k;
      float t = cylinder(o, d, R);
      float y = o.y + d.y * t;
      vec3 row = gardenRow(atan(d.x, -d.z) * R + 40.0 * k, y, 3.2 + 1.3 * k, 1.2 + 1.4 * k, 2.4 + 1.3 * k, 3.0 + k, calm);
      if (row.x > 0.5) {
        vec3 house = mix(vec3(0.26, 0.24, 0.27), vec3(0.42, 0.38, 0.37), hash(vec2(floor((atan(d.x, -d.z) * R + 40.0 * k) / (3.2 + 1.3 * k)), k))) * hour * (0.25 + 0.75 * day);
        house = mix(house, vec3(0.44, 0.26, 0.2) * hour * (0.25 + 0.75 * day), row.z * 0.7);
        house = mix(house, haze, 0.22 + 0.2 * k);
        float lamps = (0.14 + 0.26 * one - 0.2 * two) * (1.0 - three);
        float glass = step(1.0 - lamps, row.y);
        house = mix(house, vec3(1.0, 0.76, 0.42) * (1.0 - 0.3 * k), glass * 0.9);
        // By full morning the glass has the sky in it instead.
        house = mix(house, haze * 1.1, step(0.001, row.y) * (1.0 - glass) * 0.35 * three);
        col = house;
      }
    }
    // Smoke from two chimneys, once the town is up.
    for (int i = 0; i < 2; i++) {
      float at = i == 0 ? -0.1 : 0.045, from = i == 0 ? 0.075 : 0.05;
      float rise = el - from;
      if (rise > 0.0 && rise < 0.14) {
        float lean = ax - at - rise * 0.9 - 0.02 * sin(rise * 40.0 + uTime * 0.6);
        float wide = 0.006 + rise * 0.22;
        col = mix(col, mix(haze, vec3(1.0, 0.9, 0.82), 0.5) * 1.05, exp(-lean * lean / (wide * wide)) * (1.0 - rise / 0.14) * (0.35 + 0.3 * fbm(vec2(ax * 60.0, el * 50.0 - uTime * 0.2))) * two);
      }
    }
    // Birds over it, in the morning.
    for (int i = 0; i < 6; i++) {
      float k = float(i), there = i < 3 ? two : three;
      if (there <= 0.0) continue;
      vec2 at = vec2(0.115 * sin(k * 2.4 + uTime * 0.05 * (0.6 + 0.2 * k)), 0.085 + 0.017 * k + 0.008 * sin(uTime * 0.5 + k));
      vec2 q = (vec2(ax, el) - at) / (0.0055 + 0.0008 * k);
      float wing = abs(q.y - abs(q.x) * (0.5 + 0.45 * sin(uTime * 6.0 + k * 2.0)));
      col = mix(col, vec3(0.12, 0.12, 0.16), (1.0 - smoothstep(0.12, 0.3, wing)) * step(abs(q.x), 1.0) * there * 0.7);
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    // The wall round the roof: waist high, with a stone on top that takes the first light.
    float tw = cylinder(o, d, 7.6);
    vec3 pw = o + d * tw;
    if (pw.y < 0.95) {
      float along = atan(pw.x, -pw.z) * 7.6;
      vec3 wall = vec3(0.46, 0.43, 0.41) * (0.94 + 0.08 * fbm(vec2(along * 0.7, pw.y * 1.6)));
      wall *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.03, abs(pw.y - 0.8)));
      wall = mix(wall, vec3(0.7, 0.67, 0.62), step(0.84, pw.y));
      col = wall * hour * (0.3 + 0.7 * day) * (0.75 + 0.25 * smoothstep(0.0, 0.4, pw.y));
      col += mix(vec3(0.6, 0.25, 0.14), vec3(0.6, 0.48, 0.3), two) * step(0.84, pw.y) * 0.3 * one * exp(-(ax - 0.105) * (ax - 0.105) * 3.0);
      zb = tw;
    }
    if (down && tg < zb && length(g.xz) < 7.6) {
      // Boards, wet with the night: the sky lies in them, and the dew catches the first light.
      // (Past the wall there is no floor: what is seen over it is the town.)
      float px = uPix * tg;
      vec3 wood = mix(vec3(0.3, 0.26, 0.23), vec3(0.44, 0.38, 0.33), noise(vec2(g.x * 7.0, g.z * 0.5))) * (0.9 + 0.1 * step(0.05 + px, fract(g.x * 2.8)));
      vec3 deck = wood * hour * (0.3 + 0.75 * day);
      float fres = pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0);
      deck += gardenSky(normalize(vec3(d.x, max(0.03, -d.y), d.z)), s) * fres * (0.5 - 0.3 * three);
      float dew = step(0.975, hash(floor(g.xz * 34.0))) * (0.5 + 0.5 * sin(uTime * 2.0 + hash(floor(g.xz * 34.0) + 3.0) * 40.0));
      deck += hour * dew * one * (1.0 - 0.75 * three) * 0.5 * smoothstep(9.0, 2.0, tg);
      col = deck; zb = tg;
    }
    vec3 Lr = normalize(vec3(0.25, 0.6, 0.5)), nb;
    vec3 lightOn = hour * (0.3 + 0.75 * day), rim = mix(vec3(0.9, 0.4, 0.3), vec3(1.0, 0.8, 0.5), two) * one * (1.0 - 0.4 * three);
    // A frame to train on, and to grow things up.
    vec3 timber = vec3(0.34, 0.26, 0.2) * lightOn;
    rod(o, d, vec3(-1.5, 0.0, -6.6), vec3(-1.5, 2.5, -6.6), 0.06, Lr, timber, rim * 0.5, col, zb);
    rod(o, d, vec3(1.5, 0.0, -6.6), vec3(1.5, 2.5, -6.6), 0.06, Lr, timber, rim * 0.5, col, zb);
    rod(o, d, vec3(-1.7, 2.5, -6.6), vec3(1.7, 2.5, -6.6), 0.045, Lr, timber, rim * 0.5, col, zb);
    // A lantern on it: the only light there is before dawn, and put out by the morning.
    {
      vec3 at = vec3(0.86, 2.02, -6.6);
      rod(o, d, at + vec3(0.0, 0.1, 0.0), at + vec3(0.0, 0.46, 0.0), 0.008, Lr, vec3(0.05), vec3(0.0), col, zb);
      vec3 to = at - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      float lit = 1.0 - two;
      if (al > 0.0 && al < zb) {
        col = mix(col, mix(vec3(0.3, 0.27, 0.24) * lightOn, vec3(1.0, 0.82, 0.5), lit), 1.0 - smoothstep(0.09, 0.105, max(abs(off.x), abs(off.y) * 0.75)));
        col += vec3(1.0, 0.66, 0.3) * (exp(-dot(off, off) * 14.0) * 0.5 + exp(-dot(off, off) * 1.2) * 0.14) * lit;
      }
    }
    // Planters down both sides, and what grows in them. It flowers from the third stage.
    for (int i = 0; i < 2; i++) {
      float x = i == 0 ? -1.28 : 1.3;
      float t = box(o, d, vec3(x, 0.24, -5.3), vec3(0.3, 0.24, 1.15), 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.46, 0.3, 0.22) * (0.4 + 0.45 * max(0.0, dot(nb, Lr)) + 0.25 * max(0.0, nb.y)) * lightOn; }
    }
    for (int i = 0; i < 6; i++) {
      float k = float(i);
      vec3 c = i == 0 ? vec3(-1.26, 0.72, -4.45) : i == 1 ? vec3(-1.3, 0.82, -5.2) : i == 2 ? vec3(-1.22, 0.7, -6.0) : i == 3 ? vec3(1.3, 0.74, -4.6) : i == 4 ? vec3(1.26, 0.86, -5.35) : vec3(1.32, 0.72, -6.1);
      float r = 0.3 + 0.08 * mod(k * 1.7, 1.0) + 0.04 * full;
      float t = gardenBall(o, d, c, r, nb);
      if (t > 0.0 && t < zb) {
        zb = t;
        float leaf = noise(nb.xy * 17.0 + k * 5.0) * 0.55 + noise(nb.zy * 36.0 + k) * 0.45;
        vec3 green = mix(vec3(0.1, 0.2, 0.12), vec3(0.3, 0.46, 0.2), leaf) * (0.45 + 0.55 * max(0.0, dot(nb, Lr))) * lightOn;
        green += rim * pow(1.0 - abs(dot(nb, d)), 2.0) * 0.5;
        float bloom = smoothstep(0.74, 0.8, noise(nb.xy * 13.0 + k * 9.0 + 2.0)) * smoothstep(1.5, 2.6, s);
        vec3 petal = mod(k, 3.0) < 0.5 ? vec3(1.0, 0.66, 0.56) : mod(k, 3.0) < 1.5 ? vec3(1.0, 0.9, 0.62) : vec3(0.98, 0.94, 0.92);
        col = mix(green, petal * (0.35 + 0.5 * day), bloom);
      }
    }
    // The cold of the night still in the air at first; then the light itself, low and from the side.
    col += vec3(0.5, 0.6, 0.9) * 0.03 * (1.0 - one);
    col += mix(vec3(0.9, 0.45, 0.3), vec3(1.0, 0.85, 0.6), two) * exp(-(ax - 0.105) * (ax - 0.105) * 2.0) * exp(-abs(el - sun.y) * 5.0) * 0.07 * one * (1.0 - 0.5 * three);
  }
#elif SCENE == 34
  o = within(o, 6.0);
  o.y = max(o.y, 0.05);
  {
    float s = uStage, full = smoothstep(0.0, 3.0, s);
    float one = smoothstep(0.5, 1.0, s), two = smoothstep(1.5, 2.0, s), three = smoothstep(2.4, 2.9, s);
    float lift = 0.2 + 0.2 * one + 0.25 * two + 0.35 * three;
    float ax = atan(d.x, -d.z);
    vec3 navy = vec3(0.045, 0.06, 0.13), ember = vec3(1.0, 0.5, 0.18);
    // How many windows have a lamp on: the city wakes with the stages.
    float lamps = 0.05 + 0.09 * one + 0.12 * two + 0.16 * three;
    col = skylineSky(d, s);
    vec3 haze = skylineSky(normalize(vec3(d.x, 0.012, d.z)), s);
    // Below the roofs, the streets: dark, with the lamps still on.
    if (down) {
      col = mix(navy * 0.5, haze * 0.3, exp(d.y * 16.0));
      col += ember * step(0.994, hash(floor(vec2(ax * 300.0, el * 500.0)))) * 0.5;
    }
    // The city itself, two rows deep, lower where the light comes from.
    float calm = 1.0 - 0.7 * exp(-(ax - 0.05) * (ax - 0.05) * 40.0);
    for (int i = 0; i < 2; i++) {
      float k = float(1 - i), R = 48.0 + 34.0 * k;
      float t = cylinder(o, d, R);
      float y = o.y + d.y * t;
      float u = ax * R + 31.0 * k, wide = 5.0 + 3.0 * k;
      float id = floor(u / wide), q = fract(u / wide), h = hash(vec2(id, 5.0 + k));
      float base = 1.2 + 2.2 * k;
      float top = base + (6.3 + 3.7 * k) * h * h * calm;
      float roof = q > 0.04 && q < 0.96 ? top : base;
      // A mast on a few of the tall ones.
      if (h > 0.8 && abs(q - 0.5) < 0.012) roof = top + 2.5;
      if (y < roof) {
        vec3 c = mix(navy * (1.1 + 0.6 * h), haze, 0.28 + 0.3 * k);
        vec2 cell = vec2(fract(u / 1.6), fract(y / 1.9));
        float win = step(0.3, cell.x) * step(cell.x, 0.7) * step(0.3, cell.y) * step(cell.y, 0.72) * step(y, top - 0.4) * step(0.0, y);
        float lit = step(hash(vec2(floor(u / 1.6), floor(y / 1.9)) + k * 9.0), lamps * 1.4);
        c = mix(c, vec3(1.0, 0.72, 0.38) * (0.9 - 0.3 * k), win * lit);
        col = c;
      }
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 nb;
    vec3 wallC = navy * (1.5 + 1.2 * lift) + ember * 0.03 * lift, roofC = vec3(0.07, 0.08, 0.12) * (1.0 + 1.2 * lift) + ember * 0.14 * lift;
    // The roofs to cross: the next one, a little higher; a tall block to the right behind it; another beyond.
    for (int i = 0; i < 3; i++) {
      vec3 c = i == 0 ? vec3(-1.5, -14.5, -13.25) : i == 1 ? vec3(3.9, -11.8, -22.75) : vec3(-2.6, -14.1, -23.25);
      vec3 hh = i == 0 ? vec3(4.5, 15.0, 3.75) : i == 1 ? vec3(2.5, 15.0, 3.25) : vec3(2.4, 15.0, 3.75);
      float t = box(o, d, c, hh, 0.0, nb);
      if (t > 0.0 && t < zb) {
        vec3 hp = o + d * t;
        if (nb.y > 0.5) col = roofC * (0.85 + 0.3 * noise(hp.xz * 5.0));
        else {
          col = skylineFront(hp, nb, 3.0 + float(i) * 7.0, i == 0 ? 0.0 : lamps * 2.0, wallC);
          // The edge of the roof, a course of stone.
          col = mix(col, wallC * 1.6 + ember * 0.1 * lift, step(c.y + hh.y - 0.14, hp.y));
        }
        col = mix(col, haze, 0.06 + 0.012 * t);
        zb = t;
      }
    }
    if (down && tg < zb && g.z > -7.0 && abs(g.x) < 8.0) {
      // Your own roof: felt and grit, wet in places, and the sky in the wet.
      vec3 felt = vec3(0.075, 0.085, 0.12) * (0.9 + 0.2 * noise(g.xz * 18.0)) * (0.9 + 0.2 * fbm(g.xz * 0.8));
      felt *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.03 + uPix * tg, (0.5 - abs(fract(g.x / 1.9 + 0.5) - 0.5)) * 1.9));
      vec3 roof = felt * (1.0 + 1.6 * lift) + ember * felt * 1.4 * lift;
      float wet = smoothstep(0.56, 0.62, noise(g.xz * 0.55 + 3.0));
      float fres = 0.12 + 0.88 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0);
      roof = mix(roof, skylineSky(normalize(vec3(d.x, max(0.02, -d.y), d.z)), s) * 0.8, wet * fres);
      col = roof; zb = tg;
    }
    {
      // Its edge.
      float t = box(o, d, vec3(0.0, 0.13, -7.12), vec3(8.0, 0.13, 0.12), 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; col = nb.y > 0.5 ? wallC * 1.25 + ember * 0.2 * lift : wallC * 0.9; }
    }
    vec3 Lr = normalize(vec3(0.1, 0.5, 0.6));
    vec3 steel = vec3(0.1, 0.11, 0.15) * (1.0 + lift), hot = ember * (0.25 + 0.75 * lift);
    // The bar there is from the start.
    rod(o, d, vec3(-1.3, 0.0, -5.2), vec3(-1.3, 2.45, -5.2), 0.05, Lr, steel, hot, col, zb);
    rod(o, d, vec3(1.3, 0.0, -5.2), vec3(1.3, 2.45, -5.2), 0.05, Lr, steel, hot, col, zb);
    rod(o, d, vec3(-1.38, 2.4, -5.2), vec3(1.38, 2.4, -5.2), 0.03, Lr, steel, hot, col, zb);
    // From the second stage: a plank to the next roof, and a ladder from it up to the block behind.
    if (one > 0.0) {
      float t = box(o, d, vec3(-1.6, 0.42, -6.9 - 1.4 * one), vec3(0.26, 0.03, 1.4 * one), 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.3, 0.21, 0.14) * (0.5 + lift) * (nb.y > 0.5 ? 1.0 : 0.6) + ember * 0.1 * lift * step(0.5, nb.y); }
      vec3 a = vec3(2.55, 0.5, -16.9), b = mix(a, vec3(2.55, 3.3, -19.5), one);
      rod(o, d, a, b, 0.04, Lr, steel * 1.6, hot, col, zb);
      rod(o, d, a + vec3(0.5, 0.0, 0.0), b + vec3(0.5, 0.0, 0.0), 0.04, Lr, steel * 1.6, hot, col, zb);
      for (int i = 1; i < 9; i++) {
        vec3 r = mix(a, vec3(2.55, 3.3, -19.5), float(i) / 9.0);
        if (float(i) / 9.0 < one) rod(o, d, r, r + vec3(0.5, 0.0, 0.0), 0.028, Lr, steel * 1.6, hot, col, zb);
      }
      // A mast on the block, with a light on it.
      rod(o, d, vec3(3.1, 3.2, -21.0), vec3(3.1, 3.2 + 2.4 * one, -21.0), 0.03, Lr, steel, hot, col, zb);
      vec3 to = vec3(3.1, 3.2 + 2.4 * one, -21.0) - o;
      vec3 off = to - d * dot(to, d);
      col += vec3(1.0, 0.2, 0.12) * exp(-dot(off, off) * 30.0) * (0.5 + 0.5 * sin(uTime * 2.0)) * one;
    }
    // From the third: a water tower on the next roof, and washing on a line.
    if (two > 0.0) {
      vec2 at = vec2(-2.15, -13.5);
      float up = 0.5, legs = 1.4 * two;
      for (int i = 0; i < 4; i++) {
        vec2 q = at + vec2(i < 2 ? -0.5 : 0.5, mod(float(i), 2.0) < 0.5 ? -0.5 : 0.5);
        rod(o, d, vec3(q.x, up, q.y), vec3(mix(q.x, at.x, 0.15), up + legs, mix(q.y, at.y, 0.15)), 0.04, Lr, steel * 1.4, hot, col, zb);
      }
      float t = post(o - vec3(0.0, up + legs, 0.0), d, at, 0.72, 1.25 * two, nb);
      if (t > 0.0 && t < zb) {
        vec3 hp = o + d * t;
        // Staves, and two hoops round them.
        vec3 tank = vec3(0.2, 0.15, 0.13) * (0.8 + 0.3 * step(0.5, fract(atan(nb.x, nb.z) * 5.0))) * (0.6 + 1.2 * lift);
        tank = mix(tank, steel * 1.5, step(0.9, fract((hp.y - up - legs) / 0.5 + 0.2)));
        col = tank * (0.5 + 0.5 * max(0.0, dot(nb, Lr))) + hot * pow(1.0 - abs(dot(nb, d)), 2.0) * 0.5; zb = t;
      }
      t = coneHit(o, d, vec3(at.x, up + legs + 1.25 * two, at.y), up + legs + 1.75 * two, 0.82, nb);
      if (t > 0.0 && t < zb) { col = steel * 1.3 * (0.5 + 0.5 * max(0.0, dot(nb, Lr))) + hot * pow(1.0 - abs(dot(nb, d)), 2.0) * 0.6; zb = t; }
      // The line: two poles, and what hangs between them, moving a little.
      rod(o, d, vec3(0.6, 0.5, -11.5), vec3(0.6, 0.5 + 2.7 * two, -11.5), 0.03, Lr, steel * 1.4, hot, col, zb);
      rod(o, d, vec3(2.35, 0.5, -11.5), vec3(2.35, 0.5 + 2.7 * two, -11.5), 0.03, Lr, steel * 1.4, hot, col, zb);
      float tl = d.z < -0.01 ? (-11.5 - o.z) / d.z : -1.0;
      vec3 pl = o + d * tl;
      float along = (pl.x - 0.6) / 1.75;
      if (tl > 0.0 && tl < zb && along > 0.0 && along < 1.0) {
        float line = 3.12 - 0.5 * along * (1.0 - along);
        float px = uPix * tl;
        col = mix(col, vec3(0.75, 0.72, 0.7) * (0.3 + lift), (1.0 - smoothstep(0.008, 0.012 + px, abs(pl.y - line))) * two);
        float n = floor(along * 4.0), mid = (n + 0.5) / 4.0;
        float len = (0.42 + 0.22 * hash(vec2(n, 4.0))) * two;
        float sway = 0.04 * sin(uTime * 1.3 + n * 1.7) * (line - pl.y) / max(len, 0.01);
        float cloth = (1.0 - smoothstep(0.15, 0.155 + px, abs((along - mid) * 1.75 - sway))) * step(pl.y, line) * step(line - len, pl.y);
        vec3 dye = n < 0.5 ? vec3(0.86, 0.84, 0.8) : n < 1.5 ? vec3(0.95, 0.5, 0.22) : n < 2.5 ? vec3(0.2, 0.6, 0.62) : vec3(0.36, 0.48, 0.86);
        col = mix(col, dye * (0.22 + 0.7 * lift) * (0.9 + 0.1 * sin((along - mid) * 60.0 + uTime)), cloth * two);
      }
    }
    // At the last: a plank on to the roof beyond, and bulbs strung from roof to roof.
    if (three > 0.0) {
      float t = box(o, d, vec3(-2.6, 0.72, -16.9 - 1.35 * three), vec3(0.26, 0.03, 1.35 * three), 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; col = vec3(0.3, 0.21, 0.14) * (0.5 + lift) + ember * 0.12; }
      if (d.z < -0.01) {
        for (int i = 0; i < 2; i++) {
          float zs = i == 0 ? -9.6 : -19.4, top = i == 0 ? 3.3 : 3.5, span = i == 0 ? 2.4 : 3.6;
          float tL = (zs - o.z) / d.z;
          vec3 pL = o + d * tL;
          if (tL > 0.0 && tL < zb && pL.y > top - 1.2 && pL.y < top + 0.1) col += vec3(1.0, 0.8, 0.5) * skylineBulbs(pL.x + 1.2 + 0.6 * float(i), pL.y - top, span, 0.55, 0.45 + 0.2 * float(i), uPix * tL * 1.5) * three;
        }
      }
    }
    // The light itself, low over the roofs, in the air between them.
    col += ember * exp(-(ax - 0.05) * (ax - 0.05) * 3.0) * exp(-abs(el - 0.03) * 7.0) * 0.07 * lift;
  }
`
