/**
 * The places of four universes being sketched, as shader text for `backdrop.ts` (VISUALS.md §17).
 *
 * 22 · The high terrace (The Ascension): a terrace of pale stone on a mountain, columns being raised round it.
 * 23 · The grove (The Grounded): a clearing in an old wood, a great tree at its side and still water behind.
 * 24 · The outpost (The Frontier): a camp on a plateau of red rock, table lands going away under a huge sky.
 * 25 · The ashfield (The Phoenix): ground a fire has been over, a great burnt tree, and what comes back.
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
`
