/**
 * The winter places, as shader text for `backdrop.ts` (Winter Wonderland, VISUALS.md §15).
 *
 * 13 · North Pole: a village of cottages in the snow, a striped pole, lanterns.
 * 14 · Christmas penthouse: a room high over a snowy city, a fire, a tree, presents.
 * 15 · Alpine retreat: a chalet, mountains at dusk through its gable window, a stone hearth.
 * 16 · Frozen kingdom: a court of ice among giant crystals, a palace, a frozen fall.
 * 17 · Christmas village: a market square, stalls, a great tree, gabled houses.
 * 18 · Winter forest: firs in deep snow, the moon through them.
 * 19 · Frozen lake: open ice under the northern lights.
 * 20 · Snowed-in loft: a timber training loft, frost on the window, a stove.
 *
 * Painted by rule like every place: nothing is loaded, and nothing here is taken from a picture or from an existing
 * work. What stands at a distance stands on a round wall of its own radius (`cylinder`), so near things pass in front
 * of far ones as the camera goes round. A place faces -z.
 *
 * `uGust`: seconds since the place was changed for another (a gust of snow crosses the picture); `uSettle`: how far
 * snow has settled since it was put up, 0 to 1.
 */
export const WINTER = /* glsl */ `
#if SCENE >= 13
  // Stars, each twinkling at its own pace.
  float starsAt(vec3 d, float cells, float share) {
    vec2 sp = d.xz / (1.0 + abs(d.y)) * cells, cell = floor(sp);
    vec2 at = fract(sp) - 0.5 - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7;
    return smoothstep(0.15, 0.0, length(at)) * step(1.0 - share, hash(cell)) * (0.55 + 0.45 * sin(uTime * (0.8 + 2.4 * hash(cell + 3.0)) + hash(cell + 5.0) * 6.28));
  }
  // Northern lights: curtains that hang from a wandering line a little above the horizon, green at the hem and violet above.
  vec3 northern(vec2 ring, float el, float lift) {
    vec3 sum = vec3(0.0);
    if (el < lift - 0.08) return sum;
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float hem = lift + 0.04 * k + 0.1 * (noise(ring * (1.3 + 0.5 * k) + vec2(uTime * 0.02, k * 5.0)) - 0.5);
      float h = el - hem;
      float tall = 0.1 + 0.07 * noise(ring * 3.0 + k * 9.0 - uTime * 0.03);
      float body = smoothstep(0.0, 0.014, h) * exp(-max(h, 0.0) / tall);
      float rays = 0.3 + 0.7 * noise(ring * (24.0 + 9.0 * k) + vec2(uTime * 0.06, k - uTime * 0.04));
      rays *= 0.45 + 0.55 * noise(ring * 4.0 + vec2(-uTime * 0.05, k * 3.0));
      sum += mix(vec3(0.22, 1.0, 0.58), vec3(0.62, 0.34, 1.0), smoothstep(0.0, tall * 1.5, h)) * body * rays * (1.0 - 0.25 * k);
    }
    return sum;
  }
  // Snow coming down between the camera and the place: near flakes large and slow to cross, far ones small.
  float snowfall(vec2 uv, float heavy) {
    float s = 0.0;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      vec2 q = uv + vec2(sin(uv.y * (2.5 + k) + uTime * 0.5 + k * 2.0) * 0.025, 0.0);
      s += specks(q, 3.6 + 3.2 * k, vec2(uTime * 0.03 * (k - 1.2) + k * 3.7, uTime * (0.13 + 0.04 * k)), 0.075 - 0.009 * k, 3.0 + 7.0 * k) * (1.0 - 0.17 * k);
    }
    return min(1.0, s * heavy);
  }
  // A fir with snow on it, seen flat: 'x' from its middle, 'y' up from the ground, 'tall' and half as 'wide' at its
  // skirt. x: how much is tree. y: how much of that is snow.
  vec2 fir(float x, float y, float tall, float wide, float seed, float px) {
    float h = y / tall;
    if (h < 0.0 || h > 1.0) return vec2(0.0);
    // A tall tree has more boughs, not bigger ones.
    float tier = fract(h * max(6.0, floor(tall * 0.8)) + seed);
    // The lowest boughs are short: the skirt draws in again towards the ground.
    float w = wide * (1.0 - h) * (1.0 - 0.42 * tier) * (0.88 + 0.24 * noise(vec2(y * 2.6, seed * 9.0))) * (0.3 + 0.7 * smoothstep(0.06, 0.24, h)) + 0.03;
    float boughs = smoothstep(w + px, w - px, abs(x)) * step(0.07, h);
    float trunk = smoothstep(0.1 * wide + px, 0.1 * wide - px, abs(x)) * step(h, 0.09);
    // Snow lies on the upper side of every bough, and thickest out at its tip.
    float snow = smoothstep(0.3, 0.72, tier + 0.4 * abs(x) / max(w, 0.05) + 0.3 * noise(vec2(x * 5.0 + seed, y * 4.0)));
    return vec2(max(boughs, trunk), snow * boughs);
  }
  // Where a ray meets an upright cone on (c.x, c.z): its skirt 'wide' at height c.y, its tip at 'tip'. -1: not at all.
  float coneHit(vec3 o, vec3 d, vec3 c, float tip, float wide, out vec3 n) {
    float k = wide / (tip - c.y); k *= k;
    vec3 q = o - vec3(c.x, tip, c.z);
    float A = dot(d.xz, d.xz) - k * d.y * d.y, B = dot(q.xz, d.xz) - k * q.y * d.y, C = dot(q.xz, q.xz) - k * q.y * q.y;
    float disc = B * B - A * C;
    if (disc < 0.0 || abs(A) < 1e-6) return -1.0;
    float s = sqrt(disc), t = -1.0;
    float t1 = (-B - s) / A, t2 = (-B + s) / A;
    float y1 = o.y + d.y * t1, y2 = o.y + d.y * t2;
    if (t1 > 0.0 && y1 > c.y && y1 < tip) t = t1;
    if (t2 > 0.0 && y2 > c.y && y2 < tip && (t < 0.0 || t2 < t)) t = t2;
    if (t < 0.0) return -1.0;
    vec3 p = o + d * t;
    n = normalize(vec3(p.x - c.x, k * (tip - p.y), p.z - c.z));
    return t;
  }
  // An upright post on (c.x, c.z), from the ground to 'tall'. -1: not met.
  float post(vec3 o, vec3 d, vec2 c, float r, float tall, out vec3 n) {
    vec2 q = o.xz - c;
    float A = dot(d.xz, d.xz), B = dot(q, d.xz), C = dot(q, q) - r * r;
    float disc = B * B - A * C;
    if (disc < 0.0) return -1.0;
    float t = (-B - sqrt(disc)) / A;
    float y = o.y + d.y * t;
    if (t < 0.0 || y < 0.0 || y > tall) return -1.0;
    n = normalize(vec3(q.x + d.x * t, 0.0, q.y + d.z * t));
    return t;
  }
  // A fire, seen from in front: 'q' across and up from the middle of its bed, about one wide and one high.
  vec3 fire(vec2 q, float seed) {
    float t = uTime;
    float lick = fbm(vec2(q.x * 3.2 + seed, q.y * 2.4 - t * 1.7) + fbm(vec2(q.x * 5.0 + t * 0.3, q.y * 4.0 - t * 2.4 + seed)) * 0.7);
    float shape = 1.0 - length(vec2(q.x * 1.9, max(q.y - 0.05, 0.0) * 0.95));
    float f = shape * 0.7 + lick * 0.75 - 0.42 - max(q.y, 0.0) * 0.3;
    float body = smoothstep(0.0, 0.2, f) * step(0.0, q.y);
    float core = smoothstep(0.16, 0.5, f);
    return (mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.72, 0.22), core) * body + vec3(1.0, 0.94, 0.72) * core * core * 0.6) * step(0.0, q.y);
  }
  // Small lights on a string that hangs in swags: 'u' along it in metres, 'v' above the line it hangs from.
  vec3 garland(float u, float v, float span, float sag, float gap, float px) {
    float s = fract(u / span) - 0.5;
    float hangs = v + sag * (1.0 - 4.0 * s * s);
    float id = floor(u / gap), at = (fract(u / gap) - 0.5) * gap;
    float h = hash(vec2(id, 3.0));
    vec3 c = h < 0.25 ? vec3(1.0, 0.26, 0.18) : h < 0.5 ? vec3(1.0, 0.74, 0.28) : h < 0.75 ? vec3(0.28, 0.9, 0.42) : vec3(0.36, 0.62, 1.0);
    float lit = 0.6 + 0.4 * sin(uTime * (1.2 + 2.6 * h) + h * 31.0);
    float dd = length(vec2(at, hangs + 0.05));
    vec3 bulbs = c * ((1.0 - smoothstep(0.045 - px, 0.045 + px, dd)) * 1.5 + exp(-dd * dd * 60.0) * 0.5) * lit;
    return bulbs + vec3(0.03) * (1.0 - smoothstep(0.008, 0.008 + px, abs(hangs)));
  }
  // Snow on the ground: drifts, a fine grain, and here and there a glint.
  vec3 snowfield(vec2 g, float away, vec3 lit, vec3 shade) {
    float drift = fbm(g * 0.32 + 3.0), grain = noise(g * 4.0);
    vec3 c = mix(shade, lit, 0.3 + 0.7 * drift) * (0.93 + 0.07 * grain);
    // Glints: one crystal in a few of the cells of a grid, round on the screen however flat the ground lies to the eye.
    vec2 q = g * 9.0, cell = floor(q);
    vec2 at = fract(q) - 0.5 - (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 0.7;
    float size = clamp(uPix * away * 9.0 * 1.6, 0.02, 0.2);
    float glint = (1.0 - smoothstep(0.0, size, length(at))) * step(0.9, hash(cell)) * pow(0.5 + 0.5 * sin(uTime * (1.5 + 2.5 * hash(cell + 3.0)) + hash(cell + 7.0) * 40.0), 3.0) * (1.0 - smoothstep(3.0, 12.0, away));
    return c + vec3(1.0) * glint * 0.7;
  }
#endif

#if SCENE == 13
  // ── North Pole ───────────────────────────────────────────────────────────
  // A cottage on the round wall: 'x' from the middle of its plot, 'y' up. rgb, and how much of it there is.
  vec4 cottage(float x, float y, float id, float px) {
    float w = 2.3 + 0.7 * hash(vec2(id, 1.0)), wallH = 2.3 + 0.7 * hash(vec2(id, 2.0)), roofH = 1.7 + 0.9 * hash(vec2(id, 3.0));
    float eave = 0.42, ax = abs(x);
    float roofLine = wallH + roofH * (1.0 - ax / (w + eave));
    float inWall = step(ax, w) * step(y, wallH + 0.01), inGable = step(ax, w + eave) * step(wallH, y) * step(y, roofLine);
    float kind = hash(vec2(id, 4.0));
    vec3 paint = kind < 0.34 ? vec3(0.4, 0.1, 0.09) : kind < 0.67 ? vec3(0.1, 0.24, 0.18) : vec3(0.42, 0.3, 0.2);
    float plank = 0.82 + 0.18 * step(0.1, fract(x / 0.28));
    vec3 c = paint * plank * (0.42 + 0.3 * smoothstep(0.0, 3.0, y));
    // The door, a wreath on it, and a lamp beside.
    float door = step(ax, 0.48) * step(y, 1.95);
    c = mix(c, paint * 0.3 + vec3(0.05, 0.03, 0.02), door);
    float wreath = abs(length(vec2(x, y - 1.42)) - 0.24);
    c = mix(c, vec3(0.1, 0.34, 0.14) * (0.7 + 0.5 * noise(vec2(x, y) * 40.0)), (1.0 - smoothstep(0.07, 0.07 + px, wreath)) * door);
    c = mix(c, vec3(0.85, 0.12, 0.1), (1.0 - smoothstep(0.05, 0.05 + px, length(vec2(x, y - 1.2)))) * door);
    // Windows, lit from inside: one either side of the door, a round one in the gable.
    vec2 win = vec2(ax - w * 0.62, y - 1.42);
    float pane = (1.0 - smoothstep(0.36, 0.36 + px, abs(win.x))) * (1.0 - smoothstep(0.44, 0.44 + px, abs(win.y)));
    float bars = smoothstep(0.02, 0.02 + px, abs(win.x)) * smoothstep(0.02, 0.02 + px, abs(win.y));
    float warm = 0.8 + 0.2 * sin(uTime * 1.3 + id * 9.0 + sign(x));
    vec3 glass = mix(vec3(1.0, 0.62, 0.22), vec3(1.0, 0.86, 0.5), smoothstep(0.5, -0.3, win.y)) * warm;
    c = mix(c, glass * (0.35 + 0.65 * bars), pane * inWall);
    float eye = length(vec2(x, y - wallH - roofH * 0.34));
    c = mix(c, vec3(1.0, 0.8, 0.44) * warm, (1.0 - smoothstep(0.24, 0.24 + px, eye)) * smoothstep(0.02, 0.02 + px, min(abs(x), abs(y - wallH - roofH * 0.34))) * inGable);
    // The light the windows throw on the wall round them.
    c += vec3(1.0, 0.56, 0.2) * exp(-dot(win, win) * 2.2) * 0.2 * inWall;
    float there = max(inWall, inGable);
    // Snow on the roof, thick, hanging over the eaves, with icicles under it; lights strung along its edge.
    float thick = 0.3 + 0.07 * sin(x * 7.0 + id * 3.0) + 0.05 * sin(x * 17.0);
    float snow = step(ax, w + eave + 0.14) * (1.0 - smoothstep(thick, thick + px * 2.0, abs(y - roofLine - 0.1)));
    float ice = step(ax, w + eave) * step(w * 0.55, ax) * step(roofLine - 0.2 - 0.34 * hash(vec2(floor(x * 11.0), id)) * step(0.4, hash(vec2(floor(x * 11.0), id + 5.0))), y) * step(y, roofLine);
    c = mix(c, vec3(0.62, 0.74, 0.92), ice * 0.8);
    c = mix(c, mix(vec3(0.52, 0.64, 0.9), vec3(0.93, 0.96, 1.0), smoothstep(-0.25, 0.3, y - roofLine)), snow);
    there = max(there, max(snow, ice * 0.8));
    float along = ax * 1.5, drop = roofLine - 0.26 - y;
    float bid = floor(along / 0.42), bat = (fract(along / 0.42) - 0.5) * 0.42, bh = hash(vec2(bid, id));
    vec3 bulb = bh < 0.25 ? vec3(1.0, 0.26, 0.18) : bh < 0.5 ? vec3(1.0, 0.74, 0.28) : bh < 0.75 ? vec3(0.28, 0.9, 0.42) : vec3(0.36, 0.62, 1.0);
    float bd = length(vec2(bat, drop));
    c += bulb * ((1.0 - smoothstep(0.06, 0.06 + px, bd)) * 1.4 + exp(-bd * bd * 30.0) * 0.5) * (0.6 + 0.4 * sin(uTime * (1.2 + 2.6 * bh) + bh * 31.0)) * step(ax, w + eave);
    // A chimney, and its smoke going up and over.
    float cx = w * 0.5 * (hash(vec2(id, 6.0)) > 0.5 ? 1.0 : -1.0), top = wallH + roofH * (1.0 - abs(cx) / (w + eave)) + 0.95;
    float stack = step(abs(x - cx), 0.3) * step(roofLine, y) * step(y, top);
    c = mix(c, vec3(0.3, 0.14, 0.11) * (0.6 + 0.4 * step(0.5, fract(y / 0.22 + 0.5 * step(0.5, fract(x / 0.3))))), stack);
    c = mix(c, vec3(0.9, 0.94, 1.0), step(abs(x - cx), 0.36) * step(top, y) * step(y, top + 0.14));
    there = max(there, max(stack, step(abs(x - cx), 0.36) * step(top, y) * step(y, top + 0.14)));
    float up = y - top - 0.14;
    if (up > 0.0 && up < 5.0) {
      float lean = x - cx - up * 0.3 - 0.25 * sin(up * 1.3 + uTime * 0.4 + id);
      float plume = fbm(vec2(lean * 1.6 + id, up * 1.1 - uTime * 0.45));
      float smoke = smoothstep(0.42, 0.75, plume) * smoothstep(0.34 + up * 0.42, 0.0, abs(lean)) * smoothstep(5.0, 0.6, up) * smoothstep(0.0, 0.25, up);
      c = mix(c * there, vec3(0.5, 0.56, 0.7), smoke * 0.5);
      there = max(there, smoke * 0.5);
    }
    return vec4(c, there);
  }
#endif
#if SCENE == 14 || SCENE == 17
  // ── A decorated tree: five skirts of boughs one over the other, lights and glass balls on it, a star at its tip ──
  vec3 xmasTree(vec3 o, vec3 d, vec3 at, float tall, float wide, float snowy, vec3 behind, inout float zb) {
    vec3 col = behind, n, m;
    float best = -1.0, skirt = 0.0;
    for (int i = 0; i < 5; i++) {
      float k = float(i);
      float foot = at.y + tall * (0.13 + 0.165 * k), tip = min(foot + tall * 0.4, at.y + tall);
      float t = coneHit(o, d, vec3(at.x, foot, at.z), tip, wide * (1.0 - 0.17 * k), m);
      if (t > 0.0 && (best < 0.0 || t < best)) { best = t; n = m; skirt = (o.y + d.y * t - foot) / (tip - foot); }
    }
    vec3 tn;
    float tt = post(o, d, at.xz, 0.09 * wide, at.y + tall * 0.2, tn);
    if (tt > 0.0 && tt < zb && (best < 0.0 || tt < best)) { col = vec3(0.12, 0.07, 0.04) * (0.5 + 0.5 * max(0.0, tn.x)); zb = tt; }
    if (best > 0.0 && best < zb) {
      zb = best;
      vec3 p = o + d * best;
      float a = atan(p.x - at.x, p.z - at.z), up = (p.y - at.y) / tall;
      float needles = noise(vec2(a * 26.0, p.y * 30.0)) * 0.6 + noise(vec2(a * 9.0, p.y * 7.0)) * 0.4;
      // Dark up under each skirt, lighter out at the tips of the boughs.
      vec3 green = mix(vec3(0.012, 0.05, 0.03), vec3(0.05, 0.2, 0.1), needles) * (0.35 + 0.75 * (1.0 - skirt)) * (0.6 + 0.4 * max(0.0, dot(n, normalize(vec3(-0.3, 0.6, 0.7)))));
      green = mix(green, vec3(0.7, 0.78, 0.94), snowy * smoothstep(0.55, 0.95, needles * 0.9 + (1.0 - skirt) * 0.35) * 0.8);
      // Glass balls.
      vec2 bq = vec2(a * 2.6 + up * 2.0, up * 9.0), bc = floor(bq), bf = fract(bq) - 0.5;
      float bh = hash(bc + 4.0);
      float ball = length(bf * vec2(1.0, 0.8) - (vec2(hash(bc + 1.0), hash(bc + 2.0)) - 0.5) * 0.4);
      vec3 glass = bh < 0.3 ? vec3(0.8, 0.08, 0.07) : bh < 0.6 ? vec3(0.9, 0.66, 0.2) : bh < 0.8 ? vec3(0.75, 0.8, 0.9) : vec3(0.12, 0.3, 0.8);
      float round_ = 1.0 - smoothstep(0.15, 0.19, ball);
      green = mix(green, glass * (0.45 + 0.55 * smoothstep(0.19, 0.0, ball)) + vec3(1.0) * smoothstep(0.07, 0.0, length(bf * vec2(1.0, 0.8) - (vec2(hash(bc + 1.0), hash(bc + 2.0)) - 0.5) * 0.4 + vec2(0.05, -0.06))) * 0.7, round_ * step(0.45, hash(bc + 9.0)));
      // Lights, wound round it.
      vec2 lq = vec2(a * 5.2 + up * 9.0, up * 19.0), lc = floor(lq), lf = fract(lq) - 0.5;
      float lh = hash(lc + 7.0), ld = length(lf - (vec2(hash(lc + 5.0), hash(lc + 6.0)) - 0.5) * 0.5);
      vec3 bulb = lh < 0.5 ? vec3(1.0, 0.8, 0.42) : lh < 0.7 ? vec3(1.0, 0.3, 0.2) : lh < 0.85 ? vec3(0.3, 0.9, 0.5) : vec3(0.4, 0.65, 1.0);
      float lit = 0.55 + 0.45 * sin(uTime * (1.0 + 2.4 * lh) + lh * 40.0);
      green += bulb * (smoothstep(0.16, 0.0, ld) * 1.6 + exp(-ld * ld * 14.0) * 0.4) * lit * step(0.35, hash(lc + 11.0));
      col = green;
    }
    // The star: a point of light with four rays.
    vec3 to = vec3(at.x, at.y + tall + 0.1 * wide, at.z) - o;
    float al = dot(to, d);
    if (al > 0.0 && al < zb + 0.5) {
      vec3 off = to - d * al;
      vec3 side = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
      vec2 q = vec2(dot(off, side), off.y) / (0.16 * wide);
      float rays = exp(-abs(q.x) * 9.0) * exp(-abs(q.y) * 1.6) + exp(-abs(q.y) * 9.0) * exp(-abs(q.x) * 1.6);
      float tw = 0.85 + 0.15 * sin(uTime * 2.3);
      col += vec3(1.0, 0.86, 0.5) * (rays * 1.3 + exp(-dot(q, q) * 1.4) * 0.8 + exp(-dot(q, q) * 0.12) * 0.12) * tw;
    }
    return col;
  }
#endif

#if SCENE == 14
  // ── Christmas penthouse ──────────────────────────────────────────────────
  const vec3 ROOM = vec3(7.0, 4.4, 9.0);
  // The city outside, from high up: three rows of towers, each further off, their windows lit, snow on their roofs.
  vec3 city(vec3 o, vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0));
    vec3 c = mix(vec3(0.3, 0.19, 0.3), vec3(0.03, 0.04, 0.12), smoothstep(-0.04, 0.3, el));
    c += vec3(0.6, 0.3, 0.22) * exp(-max(el, 0.0) * 13.0) * 0.4;
    if (d.y < 0.0) {
      // Streets, a long way down.
      vec3 st = o + d * ((-150.0 - o.y) / d.y);
      vec2 q = st.xz / 11.0, cell = floor(q);
      float lamp = smoothstep(0.3, 0.0, length(fract(q) - 0.5)) * step(0.55, hash(cell));
      float avenue = exp(-abs(fract(st.x / 66.0) - 0.5) * 30.0) + exp(-abs(fract(st.z / 90.0) - 0.5) * 34.0);
      c = mix(vec3(0.04, 0.045, 0.08) + vec3(1.0, 0.66, 0.32) * (lamp * 0.8 + avenue * 0.5), c, smoothstep(300.0, 1400.0, length(st.xz - o.xz)));
    }
    for (int i = 2; i >= 0; i--) {
      float k = float(i);
      float t = (-70.0 - 55.0 * k - o.z) / min(d.z, -1e-3);
      vec3 p = o + d * t;
      float W = 13.0 + 6.0 * k, lane = p.x / W + 0.37 * k;
      float id = floor(lane), x = (fract(lane) - 0.5) * W;
      float halfw = W * (0.27 + 0.17 * hash(vec2(id, k)));
      float top = -16.0 + (25.0 + 15.0 * k) * pow(hash(vec2(id, k + 5.0)), 1.5);
      float px = uPix * t * 1.5;
      float tower = (1.0 - smoothstep(halfw - px, halfw + px, abs(x))) * (1.0 - smoothstep(top - px, top + px, p.y));
      if (tower > 0.0) {
        vec3 body = mix(vec3(0.045, 0.055, 0.1), vec3(0.1, 0.09, 0.15), hash(vec2(id, k + 2.0)));
        vec2 wq = vec2(x / 1.9, p.y / 3.3), wid = floor(wq), wf = fract(wq);
        float lit = step(0.6, hash(wid + id * 7.0 + k * 13.0));
        float pane = smoothstep(0.18, 0.24, wf.x) * smoothstep(0.82, 0.76, wf.x) * smoothstep(0.24, 0.3, wf.y) * smoothstep(0.78, 0.72, wf.y);
        vec3 lampc = hash(wid + 3.0 + id) > 0.76 ? vec3(0.66, 0.84, 1.0) : vec3(1.0, 0.72, 0.38);
        body += lampc * lit * pane * (0.85 - 0.18 * k);
        body = mix(body, vec3(0.62, 0.7, 0.88), smoothstep(top - 1.0, top - 0.45, p.y));
        // A red light on the tall ones.
        body += vec3(1.0, 0.15, 0.1) * exp(-dot(vec2(x, p.y - top - 0.6), vec2(x, p.y - top - 0.6)) * 3.0) * step(0.75, hash(vec2(id, k + 5.0))) * (0.6 + 0.4 * sin(uTime * 1.6 + id));
        c = mix(c, mix(body, c, 0.16 + 0.2 * k), tower);
      }
    }
    return c;
  }
  // Walls and roof of the room, and what stands in it. The floor is the caller's, which also looks at this in its polish.
  vec3 penthouse(vec3 o, vec3 d) {
    d += vec3(1e-5);
    float tx = ((d.x > 0.0 ? ROOM.x : -ROOM.x) - o.x) / d.x;
    float tz = ((d.z > 0.0 ? ROOM.z : -ROOM.z) - o.z) / d.z;
    float ty = d.y > 0.0 ? (ROOM.y - o.y) / d.y : 1e5;
    float t = min(tx, min(ty, tz));
    vec3 p = o + d * t, col;
    float px = uPix * t * 1.5;
    float flick = 0.86 + 0.14 * sin(uTime * 9.0) * sin(uTime * 5.3 + 1.0);
    vec3 warm = vec3(1.0, 0.62, 0.3);
    if (t == tz && d.z < 0.0) {
      // The wall of glass, and the city through it; snow coming down outside.
      float bay = abs(fract(p.x / 2.8 + 0.5) - 0.5) * 2.8;
      float frame = max(1.0 - smoothstep(0.04, 0.04 + px, bay), max(1.0 - smoothstep(0.14, 0.14 + px, p.y), 1.0 - smoothstep(0.035, 0.035 + px, abs(p.y - 3.55))));
      frame = max(frame, smoothstep(ROOM.y - 0.26, ROOM.y - 0.26 + px, p.y));
      vec3 outside = city(o, d);
      float flakes = specks(p.xy * 0.42, 3.0, vec2(uTime * 0.05, uTime * 0.36), 0.09, 2.0) + specks(p.xy * 0.42, 6.5, vec2(-uTime * 0.03, uTime * 0.5), 0.07, 6.0);
      outside = mix(outside, vec3(0.8, 0.86, 1.0), min(1.0, flakes) * 0.75);
      // The room's own lamps, faint in the glass.
      outside += warm * 0.035 * (0.5 + 0.5 * noise(p.xy * 0.8));
      col = mix(outside, vec3(0.022, 0.022, 0.028), frame);
    } else if (t == tx && d.x < 0.0) {
      // Dark stone in tall slabs, washed by a line of light at its foot.
      float u = p.z, v = p.y;
      vec3 stone = vec3(0.075, 0.07, 0.075) * (0.75 + 0.5 * fbm(vec2(u, v) * 1.2));
      stone += vec3(0.12) * smoothstep(0.03, 0.0, abs(noise(vec2(u * 0.7 + 3.0, v * 1.6)) - 0.5)) * 0.5;
      vec2 slab = abs(fract(vec2(u / 2.4, v / 1.47)) - 0.5);
      stone *= 1.0 - 0.5 * smoothstep(0.492, 0.498, max(slab.x, slab.y));
      col = stone * (0.7 + 0.5 * exp(-v * 1.2)) + warm * exp(-v * 2.6) * 0.3;
    } else if (t == tx) {
      // Walnut slats, a lamp on the wall here and there.
      float slat = fract(p.z / 0.16);
      col = mix(vec3(0.03, 0.02, 0.016), vec3(0.2, 0.12, 0.075) * (0.75 + 0.5 * hash(vec2(floor(p.z / 0.16), 2.0))), smoothstep(0.0, 0.14, slat) * smoothstep(1.0, 0.82, slat));
      float bay = abs(fract(p.z / 4.5 + 0.5) - 0.5) * 4.5;
      vec2 lq = vec2(bay, p.y - 2.3);
      col *= 0.5 + 1.5 * exp(-dot(lq * vec2(1.0, 0.55), lq * vec2(1.0, 0.55)) * 1.1);
      col = mix(col, vec3(1.0, 0.86, 0.6), (1.0 - smoothstep(0.045, 0.045 + px, abs(lq.x))) * (1.0 - smoothstep(0.3, 0.3 + px, abs(lq.y))));
    } else if (t == tz) {
      // Shelves lit from behind, things standing on them.
      col = vec3(0.045, 0.04, 0.042) * (0.7 + 0.3 * smoothstep(0.0, 2.0, p.y));
      float row_ = floor(p.y / 0.82), in_ = fract(p.y / 0.82);
      float shelves = step(abs(p.x), 4.6) * step(0.6, p.y) * step(p.y, 3.6);
      float thing = step(in_, 0.12 + 0.5 * hash(vec2(floor(p.x / 0.22), row_))) * step(0.3, hash(vec2(floor(p.x / 0.22), row_ + 9.0)));
      vec3 lit = warm * (0.5 * exp(-in_ * 2.2) + 0.12);
      col = mix(col, mix(lit, vec3(0.02, 0.018, 0.02) + 0.06 * vec3(hash(vec2(floor(p.x / 0.22), row_ + 3.0)), 0.3, 0.3), thing), shelves);
      col = mix(col, vec3(0.02), shelves * step(in_, 0.05));
    } else {
      // The roof: two long lines of light let into it.
      col = vec3(0.05, 0.047, 0.05);
      float cove = abs(abs(p.x) - 3.6);
      col += vec3(1.0, 0.78, 0.5) * ((1.0 - smoothstep(0.05, 0.07, cove)) * 0.9 + exp(-cove * 2.4) * 0.16);
    }
    float zb = t;
    // The hearth: a pier of dark stone before the glass, a fire in it, a shelf over the fire, stockings, a wreath.
    {
      vec3 n, c = vec3(-1.5, 2.2, -7.5), h = vec3(0.85, 2.2, 0.42);
      float tb = box(o, d, c, h, 0.0, n);
      if (tb > 0.0 && tb < zb) {
        zb = tb;
        vec3 q = o + d * tb - c;
        float v = q.y + 2.2, pq = uPix * tb * 1.5;
        vec3 stone = vec3(0.085, 0.078, 0.082) * (0.75 + 0.5 * fbm(vec2(q.x + q.z, v) * 1.6));
        stone += vec3(0.14) * smoothstep(0.03, 0.0, abs(noise(vec2(q.x * 1.1 + 3.0, v * 1.9)) - 0.5)) * 0.4;
        stone *= 1.0 - 0.45 * smoothstep(0.485, 0.497, abs(fract(v / 1.1) - 0.5));
        col = stone * (0.55 + 0.45 * max(0.0, dot(n, normalize(vec3(0.5, 0.3, 0.8)))));
        if (n.z > 0.5) {
          float opening = (1.0 - smoothstep(0.58, 0.58 + pq, abs(q.x))) * smoothstep(0.42, 0.42 + pq, v) * (1.0 - smoothstep(1.18, 1.18 + pq, v));
          float hgt = (v - 0.46) / 0.7;
          float lick = fbm(vec2(q.x * 3.4, hgt * 2.0 - uTime * 1.5) + fbm(vec2(q.x * 6.0 + uTime * 0.3, hgt * 3.4 - uTime * 2.2)) * 0.7);
          float f = lick * 1.25 - hgt * 0.95 - 0.1 - pow(abs(q.x) / 0.58, 3.0) * 0.25;
          vec3 flames = mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.74, 0.24), smoothstep(0.18, 0.5, f)) * smoothstep(0.0, 0.2, f) + vec3(1.0, 0.94, 0.7) * pow(smoothstep(0.2, 0.6, f), 2.0) * 0.6;
          float near = length(vec2(max(abs(q.x) - 0.58, 0.0), max(v - 1.18, 0.0)));
          col += warm * exp(-near * 2.6) * 0.3 * flick * (1.0 - opening);
          col = mix(col, vec3(0.012, 0.008, 0.006) + flames, opening);
          // Logs, dark against the fire.
          col = mix(col, vec3(0.03, 0.016, 0.01) + vec3(1.0, 0.3, 0.05) * 0.25 * noise(vec2(q.x * 30.0, uTime * 2.0)), opening * (1.0 - smoothstep(0.5, 0.56, v + 0.04 * sin(q.x * 14.0))));
          float shelf = smoothstep(1.46, 1.46 + pq, v) * (1.0 - smoothstep(1.56, 1.56 + pq, v));
          col = mix(col, vec3(0.2, 0.13, 0.08) * (0.5 + 0.4 * flick), shelf);
          float sid = floor(q.x / 0.55 + 0.5), sx = q.x - sid * 0.55, sy = v - 1.46;
          float leg = max(abs(sx) - 0.075, max(sy, -0.26 - sy));
          float toe = length(vec2(sx - 0.06, (sy + 0.23) * 1.3)) - 0.095;
          float sock = (1.0 - smoothstep(0.0, pq, min(leg, toe))) * step(abs(sid), 1.0) * step(0.5, abs(sid));
          vec3 wool = sid < 0.0 ? vec3(0.62, 0.08, 0.07) : vec3(0.12, 0.34, 0.2);
          col = mix(col, mix(wool, vec3(0.9, 0.88, 0.84), step(-0.07, sy)) * (0.5 + 0.4 * flick), sock);
          vec2 wq = vec2(q.x, v - 2.62);
          float ringd = abs(length(wq) - 0.36), leaf = noise(wq * 34.0);
          col = mix(col, vec3(0.04, 0.16, 0.08) * (0.6 + 0.9 * leaf), 1.0 - smoothstep(0.1, 0.14, ringd + (leaf - 0.5) * 0.07));
          float wa = atan(wq.y, wq.x), wl = floor(wa / 0.3927);
          float dot_ = length(vec2((fract(wa / 0.3927) - 0.5) * 0.3927 * 0.36, ringd));
          col += vec3(1.0, 0.78, 0.4) * smoothstep(0.04, 0.0, dot_) * (0.6 + 0.4 * sin(uTime * 2.0 + wl * 2.4)) * 1.4;
          col = mix(col, vec3(0.7, 0.06, 0.06), 1.0 - smoothstep(0.08, 0.1, length((wq - vec2(0.0, -0.36)) * vec2(0.6, 1.0))));
        }
      }
    }
    // Presents under the tree.
    for (int i = 0; i < 4; i++) {
      vec3 c = i == 0 ? vec3(0.8, 0.2, -6.75) : i == 1 ? vec3(1.4, 0.14, -6.35) : i == 2 ? vec3(2.35, 0.25, -6.7) : vec3(1.9, 0.12, -6.05);
      vec3 h = i == 0 ? vec3(0.3, 0.2, 0.24) : i == 1 ? vec3(0.2, 0.14, 0.2) : i == 2 ? vec3(0.28, 0.25, 0.28) : vec3(0.18, 0.12, 0.26);
      float turn = 0.5 * float(i) - 0.4;
      vec3 n;
      float tb = box(o, d, c, h, turn, n);
      if (tb > 0.0 && tb < zb) {
        zb = tb;
        vec3 q = o + d * tb - c;
        q.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q.xz;
        // The face it is seen on, in the box's own directions.
        vec3 m = n; m.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * m.xz;
        vec3 paper = i == 0 ? vec3(0.62, 0.07, 0.07) : i == 1 ? vec3(0.86, 0.84, 0.8) : i == 2 ? vec3(0.08, 0.3, 0.2) : vec3(0.75, 0.56, 0.2);
        vec3 tie = i == 1 ? vec3(0.7, 0.08, 0.08) : vec3(0.9, 0.76, 0.42);
        float ribbon = max((1.0 - smoothstep(0.03, 0.04, abs(q.x))) * (1.0 - step(0.5, abs(m.x))), (1.0 - smoothstep(0.03, 0.04, abs(q.z))) * (1.0 - step(0.5, abs(m.z))));
        col = mix(paper, tie, ribbon) * (0.34 + 0.5 * max(0.0, dot(n, normalize(vec3(-0.5, 0.7, 0.5)))) + 0.2 * n.y);
      }
    }
    col = xmasTree(o, d, vec3(1.55, 0.0, -7.4), 3.25, 1.15, 0.0, col, zb);
    return col;
  }
#endif

#if SCENE == 15
  // ── Alpine retreat ───────────────────────────────────────────────────────
  const vec3 ROOM = vec3(6.8, 5.0, 9.0);
  float ridged(float n) { return 1.0 - abs(2.0 * n - 1.0); }
  // How high the crest of a range stands in a direction: 0 the far range, 1 the nearer.
  float crestOf(float ax, float k) {
    return mix(0.04, 0.012, k) + mix(0.085, 0.045, k) * pow(ridged(noise(vec2(ax * mix(2.1, 3.4, k) + 5.0 + k * 7.0, 1.0))), 1.6) + mix(0.022, 0.012, k) * ridged(noise(vec2(ax * mix(7.0, 11.0, k), 3.0 + k))) + 0.005 * noise(vec2(ax * 31.0, 7.0 + k));
  }
  // The mountains outside as the day ends: the last sun on the high snow, firs close by, the balcony's rail.
  vec3 alps(vec3 o, vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0)), ax = atan(d.x, -d.z);
    vec3 c = mix(vec3(1.0, 0.7, 0.5), vec3(0.78, 0.5, 0.6), smoothstep(0.0, 0.08, el));
    c = mix(c, vec3(0.24, 0.32, 0.6), smoothstep(0.05, 0.22, el));
    c = mix(c, vec3(0.06, 0.1, 0.28), smoothstep(0.18, 0.5, el));
    float cl = fbm(vec2(ax * 3.0 + uTime * 0.004, el * 30.0));
    c = mix(c, vec3(1.0, 0.62, 0.52), smoothstep(0.55, 0.8, cl) * smoothstep(0.03, 0.09, el) * (1.0 - smoothstep(0.2, 0.3, el)) * 0.5);
    // Two ranges, the far one high. The side of each peak that faces the sun still has it; the other is in blue shadow.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      float crest = crestOf(ax, k), under = crest - el;
      if (under > 0.0) {
        float slope = crestOf(ax + 0.012, k) - crestOf(ax - 0.012, k);
        float gully = noise(vec2(ax * 60.0 + el * 24.0, el * 16.0 + k * 5.0));
        float lit = smoothstep(-0.003, 0.004, slope + (gully - 0.5) * 0.006) * (1.0 - 0.75 * k);
        vec3 snow = mix(mix(vec3(0.3, 0.38, 0.68), vec3(0.2, 0.26, 0.52), k), mix(vec3(1.0, 0.66, 0.54), vec3(0.9, 0.62, 0.66), gully), lit * (1.0 - smoothstep(0.0, 0.1, under)));
        snow *= 0.9 + 0.2 * gully;
        // Bare rock where it is too steep for snow to lie.
        snow = mix(snow, vec3(0.14, 0.16, 0.3), smoothstep(0.62, 0.8, noise(vec2(ax * 26.0 + k * 3.0, el * 9.0))) * smoothstep(0.004, 0.02, under) * 0.55);
        c = mix(snow, mix(vec3(0.56, 0.5, 0.74), vec3(0.3, 0.36, 0.62), k), smoothstep(0.0, 0.12, under) * 0.6);
      }
    }
    float rd = 0.004 + 0.022 * noise(vec2(ax * 3.3 + 9.0, 2.0)) + 0.005 * noise(vec2(ax * 70.0, 4.0));
    if (el < rd) c = mix(vec3(0.07, 0.1, 0.2), vec3(0.3, 0.36, 0.58), noise(vec2(ax * 90.0, el * 300.0)) * 0.6 + 0.25 * smoothstep(rd - 0.04, rd, el));
    if (el < -0.01) c = mix(c, vec3(0.3, 0.38, 0.62), smoothstep(-0.01, -0.06, el));
    for (int i = 0; i < 2; i++) {
      float z = i == 0 ? -34.0 : -20.0, W = i == 0 ? 4.4 : 7.5;
      float t = (z - o.z) / min(d.z, -1e-3);
      vec3 p = o + d * t;
      float id = floor(p.x / W), x = (fract(p.x / W) - 0.5) * W - (hash(vec2(id, 5.0 + z)) - 0.5) * W * 0.4;
      float tall = 9.0 + 5.0 * hash(vec2(id, 6.0 + z));
      vec2 tree = fir(x, p.y + 7.5, tall, 2.1, id + z, uPix * t * 1.5);
      c = mix(c, mix(vec3(0.03, 0.06, 0.1), vec3(0.5, 0.56, 0.82), tree.y), tree.x * step(i == 0 ? 0.2 : 0.55, hash(vec2(id, 7.0 + z))));
    }
    float tr = (-ROOM.z - 1.4 - o.z) / min(d.z, -1e-3);
    vec3 pr = o + d * tr;
    float px = uPix * tr * 1.5;
    float bal = (1.0 - smoothstep(0.028, 0.028 + px, abs(fract(pr.x / 0.17) - 0.5) * 0.17)) * step(pr.y, 1.0) * step(0.08, pr.y);
    float rail = max(1.0 - smoothstep(0.045, 0.045 + px, abs(pr.y - 1.0)), 1.0 - smoothstep(0.04, 0.04 + px, abs(pr.y - 0.12)));
    c = mix(c, vec3(0.09, 0.06, 0.05), max(bal, rail));
    float cap = 1.05 + 0.07 + 0.04 * noise(vec2(pr.x * 2.3, 1.0));
    c = mix(c, vec3(0.62, 0.68, 0.9), step(1.04, pr.y) * (1.0 - smoothstep(cap, cap + px * 2.0, pr.y)));
    if (pr.y < 0.08) c = mix(vec3(0.3, 0.36, 0.6), vec3(0.5, 0.56, 0.82), noise(pr.xx * 1.3));
    return c;
  }
  // Round logs, one on another.
  vec3 logs(float u, float v) {
    float lg = fract(v / 0.34), id = floor(v / 0.34);
    float round_ = sqrt(max(0.0, 1.0 - pow(2.0 * lg - 1.0, 2.0)));
    vec3 wood = mix(vec3(0.26, 0.15, 0.08), vec3(0.42, 0.26, 0.14), hash(vec2(id, 1.0))) * (0.8 + 0.3 * noise(vec2(u * 1.4 + id * 7.0, v * 46.0)));
    return wood * (0.25 + 0.75 * round_);
  }
  vec3 chalet(vec3 o, vec3 d) {
    d += vec3(1e-5);
    float tx = ((d.x > 0.0 ? ROOM.x : -ROOM.x) - o.x) / d.x;
    float tz = ((d.z > 0.0 ? ROOM.z : -ROOM.z) - o.z) / d.z;
    float ty = d.y > 0.0 ? (ROOM.y - o.y) / d.y : 1e5;
    float t = min(tx, min(ty, tz));
    vec3 p = o + d * t, col;
    float px = uPix * t * 1.5;
    float flick = 0.86 + 0.14 * sin(uTime * 9.0) * sin(uTime * 5.3 + 1.0);
    vec3 warm = vec3(1.0, 0.62, 0.3);
    if (t == tz && d.z < 0.0) {
      // The gable end, all glass in a frame of timber: the mountains through it, a little snow coming down outside.
      float crest = 4.75 - 0.36 * abs(p.x);
      float glass = step(0.42, p.y) * step(p.y, crest) * step(abs(p.x), 6.3);
      float postd = abs(fract(p.x / 2.3 + 0.5) - 0.5) * 2.3;
      float frame = max(1.0 - smoothstep(0.075, 0.075 + px, postd), 1.0 - smoothstep(0.06, 0.06 + px, abs(p.y - 2.75)));
      frame = max(frame, 1.0 - smoothstep(0.1, 0.1 + px, abs(p.y - crest)));
      vec3 timber = vec3(0.24, 0.14, 0.08) * (0.7 + 0.5 * noise(vec2(p.x * 30.0, p.y * 2.0))) * (0.6 + 0.4 * smoothstep(0.0, 3.0, p.y));
      vec3 outside = alps(o, d);
      float flakes = specks(p.xy * 0.42, 3.0, vec2(uTime * 0.04, uTime * 0.26), 0.085, 2.0) + specks(p.xy * 0.42, 6.5, vec2(-uTime * 0.02, uTime * 0.36), 0.065, 6.0);
      outside = mix(outside, vec3(0.86, 0.9, 1.0), min(1.0, flakes) * 0.6);
      // Frost in the corners of each pane.
      vec2 pane = vec2(postd / 1.15, abs(fract((p.y - 0.42) / 2.33) - 0.5) * 2.0);
      outside = mix(outside, vec3(0.8, 0.87, 1.0), smoothstep(0.86, 1.0, max(1.0 - pane.x, 0.0) * 0.0 + length(vec2(1.0 - pane.x, pane.y)) * 0.72 + 0.2 * noise(p.xy * 9.0)) * 0.5);
      col = mix(timber, outside, glass * (1.0 - frame));
      col = mix(col, timber * 1.1, glass * frame);
    } else if (t == ty) {
      // Planks overhead, heavy beams across them, small lamps strung along the beams.
      float beam = abs(fract(p.z / 2.6 + 0.5) - 0.5) * 2.6;
      col = vec3(0.2, 0.12, 0.07) * (0.6 + 0.4 * step(0.06, fract(p.x / 0.3))) * 0.5;
      col = mix(col, vec3(0.1, 0.06, 0.035), 1.0 - smoothstep(0.2, 0.22, beam));
      float lampAt = abs(fract(p.x / 0.5) - 0.5) * 0.5;
      float ld = length(vec2(lampAt, beam - 0.24));
      col += vec3(1.0, 0.76, 0.4) * (smoothstep(0.05, 0.02, ld) * 1.4 + exp(-ld * ld * 30.0) * 0.4) * (0.75 + 0.25 * sin(uTime * 1.4 + floor(p.x / 0.5) * 2.1 + floor(p.z / 2.6)));
    } else {
      // Log walls. A lantern here and there; a small window on one side, a door on the wall behind.
      bool side = t == tx;
      float u = side ? p.z : p.x, v = p.y;
      col = logs(u, v);
      float bay = abs(fract(u / 4.6 + 0.5) - 0.5) * 4.6;
      vec2 lq = vec2(bay, v - 2.5);
      col *= 0.42 + 1.5 * exp(-dot(lq * vec2(1.0, 0.6), lq * vec2(1.0, 0.6)) * 0.9);
      float lantern = (1.0 - smoothstep(0.1, 0.1 + px, abs(lq.x))) * (1.0 - smoothstep(0.16, 0.16 + px, abs(lq.y)));
      col = mix(col, vec3(1.0, 0.8, 0.46) * (0.8 + 0.2 * flick), lantern * smoothstep(0.012, 0.02, abs(lq.x)) * 0.9 + lantern * 0.1);
      if (!side) {
        float door = (1.0 - smoothstep(0.6, 0.6 + px, abs(p.x - 2.3))) * (1.0 - smoothstep(2.25, 2.25 + px, v));
        col = mix(col, vec3(0.16, 0.09, 0.05) * (0.7 + 0.3 * step(0.05, fract((p.x - 2.3) / 0.24))) * (0.6 + 0.4 * smoothstep(0.0, 2.0, v)), door);
      }
      col *= 0.55 + 0.45 * smoothstep(0.0, 1.4, v);
    }
    float zb = t;
    // The hearth: a breast of fieldstone before the glass, an arched fire in it, a beam for a shelf with green laid along it.
    {
      vec3 n, c = vec3(1.62, 2.5, -7.6), h = vec3(1.02, 2.5, 0.5);
      float tb = box(o, d, c, h, 0.0, n);
      if (tb > 0.0 && tb < zb) {
        zb = tb;
        vec3 q = o + d * tb - c;
        float v = q.y + 2.5, pq = uPix * tb * 1.5;
        vec2 uvs = n.z > 0.5 ? vec2(q.x, v) : vec2(q.z + 3.0, v);
        // Stones, each its own grey, mortar between.
        vec2 sq = uvs * vec2(3.2, 4.4); sq.x += 0.5 * mod(floor(sq.y), 2.0);
        vec2 sc = floor(sq), sf = fract(sq) - 0.5;
        float mortar = smoothstep(0.36, 0.47, max(abs(sf.x), abs(sf.y)) + 0.07 * noise(sq * 3.0));
        vec3 stone = mix(vec3(0.2, 0.18, 0.17), vec3(0.4, 0.36, 0.32), hash(sc)) * (0.8 + 0.3 * noise(sq * 5.0));
        stone = mix(stone, vec3(0.09, 0.08, 0.08), mortar);
        col = stone * (0.5 + 0.5 * max(0.0, dot(n, normalize(vec3(-0.5, 0.3, 0.8)))));
        if (n.z > 0.5) {
          float arch = v - 0.72 - sqrt(max(0.0, 0.3364 - q.x * q.x)) * 0.86;
          float opening = (1.0 - smoothstep(0.0, pq, arch)) * step(abs(q.x), 0.58) * smoothstep(0.2, 0.2 + pq, v);
          vec3 flames = fire(vec2(q.x / 0.62, (v - 0.3) / 0.85), 3.0);
          float near = max(arch, 0.0);
          col += warm * exp(-near * 2.4) * 0.42 * flick * (1.0 - opening);
          col = mix(col, vec3(0.014, 0.009, 0.006) + flames, opening);
          col = mix(col, vec3(0.035, 0.018, 0.01) + vec3(1.0, 0.32, 0.05) * 0.3 * noise(vec2(q.x * 30.0, uTime * 2.0)), opening * (1.0 - smoothstep(0.36, 0.42, v + 0.05 * sin(q.x * 13.0))));
          float shelf = smoothstep(1.7, 1.7 + pq, v) * (1.0 - smoothstep(1.92, 1.92 + pq, v));
          col = mix(col, vec3(0.3, 0.18, 0.1) * (0.55 + 0.3 * noise(vec2(q.x * 3.0, v * 60.0)) + 0.25 * flick), shelf);
          // Green along the shelf, small lamps and berries in it.
          float green = 1.0 - smoothstep(0.12, 0.2, abs(v - 2.02 - 0.05 * sin(q.x * 5.0)) + 0.1 * (noise(vec2(q.x * 20.0, v * 20.0)) - 0.5));
          col = mix(col, vec3(0.04, 0.17, 0.08) * (0.6 + 0.9 * noise(vec2(q.x * 36.0, v * 36.0))), green);
          float gl = length(vec2((fract(q.x / 0.2) - 0.5) * 0.2, v - 2.02 - 0.05 * sin(q.x * 5.0) - 0.05 * sin(floor(q.x / 0.2) * 3.7)));
          float gh = hash(vec2(floor(q.x / 0.2), 4.0));
          col += (gh < 0.6 ? vec3(1.0, 0.78, 0.4) : vec3(1.0, 0.16, 0.12)) * smoothstep(0.045, 0.01, gl) * (gh < 0.6 ? 0.7 + 0.3 * sin(uTime * 1.7 + gh * 30.0) : 0.7) * 1.3;
          // Three candles on the beam.
          float cid = floor(q.x / 0.55 + 0.5), cx = q.x - cid * 0.55;
          float wax = (1.0 - smoothstep(0.04, 0.04 + pq, abs(cx))) * step(2.16, v) * step(v, 2.42 + 0.1 * hash(vec2(cid, 1.0))) * step(abs(cid), 1.0);
          col = mix(col, vec3(0.86, 0.8, 0.7) * (0.6 + 0.3 * flick), wax);
          vec2 fq = vec2(cx, v - 2.5 - 0.1 * hash(vec2(cid, 1.0)));
          col += vec3(1.0, 0.8, 0.4) * (smoothstep(0.05, 0.0, length(fq * vec2(1.6, 0.8))) * 1.5 + exp(-dot(fq, fq) * 30.0) * 0.4) * step(abs(cid), 1.0) * (0.8 + 0.2 * sin(uTime * 7.0 + cid * 2.0));
        }
      }
    }
    return col;
  }
#endif

#if SCENE == 16
  // ── Frozen kingdom ───────────────────────────────────────────────────────
  // Everything above the ice: the sky, the mountains of ice, the palace, the frozen fall, the crystals. The floor is
  // the caller's, which looks at this again in its mirror.
  vec3 kingdom(vec3 o, vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0)), back = atan(d.x, -d.z);
    vec2 ring = vec2(cos(back), sin(back));
    float beat = 0.5 + 0.5 * sin(uTime * 0.6);
    vec3 col = mix(vec3(0.15, 0.17, 0.46), vec3(0.03, 0.03, 0.14), smoothstep(-0.02, 0.4, el));
    col += vec3(0.46, 0.28, 0.74) * exp(-max(el, 0.0) * 8.0) * 0.4;
    col += vec3(0.9, 0.94, 1.0) * starsAt(d, 95.0, 0.14) * step(0.0, el);
    col += northern(ring, el, 0.17).brg * vec3(0.8, 0.9, 1.0) * 0.42;
    // A great pale moon, low behind the palace, a ring of haze round it.
    vec3 moon = normalize(vec3(0.085, 0.16, -1.0));
    float toMoon = dot(d, moon), off = acos(clamp(toMoon, -1.0, 1.0));
    col += vec3(0.6, 0.7, 1.0) * (exp(-off * 9.0) * 0.5 + exp(-pow((off - 0.2) * 34.0, 2.0)) * 0.1);
    col = mix(col, vec3(0.9, 0.95, 1.0) * (0.86 + 0.14 * noise(d.xy * 40.0)), 1.0 - smoothstep(0.052, 0.055, off));
    // Mountains of ice all round.
    float tM = cylinder(o, d, 160.0);
    vec3 pM = o + d * tM;
    vec2 rM = normalize(pM.xz);
    float crest = 10.0 + 30.0 * pow(1.0 - abs(2.0 * noise(rM * 3.1 + 2.0) - 1.0), 1.5) + 7.0 * noise(rM * 11.0) + 2.0 * noise(rM * 37.0);
    if (pM.y < crest) {
      float facet = noise(vec2(atan(rM.x, rM.y) * 38.0, pM.y * 0.22));
      col = mix(vec3(0.1, 0.16, 0.4), vec3(0.36, 0.5, 0.86), facet * 0.7 + 0.3 * smoothstep(crest - 6.0, crest, pM.y));
      col += vec3(0.7, 0.85, 1.0) * smoothstep(crest - 0.8, crest, pM.y) * 0.3;
      col = mix(col, vec3(0.3, 0.3, 0.62), smoothstep(14.0, 0.0, pM.y) * 0.5);
    }
    // The frozen fall: a river that stopped on its way down the cliff to the left.
    float tF = cylinder(o, d, 64.0);
    vec3 pF = o + d * tF;
    float uF = atan(pF.x, -pF.z) * 64.0 + 46.0, pxF = uPix * tF * 1.5;
    float lip = 15.0 + 3.0 * noise(vec2(uF * 0.12, 3.0));
    float cliff = (1.0 - smoothstep(15.0, 20.0, abs(uF))) * (1.0 - smoothstep(lip + 2.0 - 2.5 * smoothstep(5.0, 16.0, abs(uF)) - pxF, lip + 2.0 - 2.5 * smoothstep(5.0, 16.0, abs(uF)), pF.y));
    if (cliff > 0.0 && pF.y > -1.0) {
      vec3 rock = mix(vec3(0.06, 0.08, 0.2), vec3(0.2, 0.26, 0.5), noise(vec2(uF * 0.5, pF.y * 0.35)) * 0.7 + 0.3 * noise(vec2(uF * 2.0, pF.y * 1.3)));
      float wide = 5.4 + 1.8 * smoothstep(lip, 0.0, pF.y) + 0.8 * noise(vec2(pF.y * 0.4, 1.0));
      float fall = (1.0 - smoothstep(wide - 0.5, wide, abs(uF))) * step(pF.y, lip);
      float cord = noise(vec2(uF * 2.6, pF.y * 0.1)) * 0.6 + noise(vec2(uF * 7.0, pF.y * 0.3 + 4.0)) * 0.4;
      vec3 ice = mix(vec3(0.24, 0.5, 0.84), vec3(0.86, 0.96, 1.0), cord) * (0.55 + 0.45 * smoothstep(0.0, lip, pF.y));
      // Light slides slowly down the cords of ice.
      ice += vec3(0.8, 0.95, 1.0) * pow(noise(vec2(uF * 5.0, pF.y * 0.9 + uTime * 0.35)), 5.0) * 1.6;
      ice += vec3(0.4, 0.3, 0.9) * 0.14 * beat;
      col = mix(col, mix(rock, ice, fall), cliff);
    }
    // The palace: towers of ice with spires on them, windows alight, the tallest in the middle; a gate at its foot.
    float tP = cylinder(o, d, 105.0);
    vec3 pP = o + d * tP;
    float uP = atan(pP.x, -pP.z) * 105.0 - 1.6, pxP = uPix * tP * 1.5;
    if (abs(uP) < 34.0 && pP.y > -1.0) {
      float W = 5.4, id = floor(uP / W + 0.5), x = uP - id * W;
      float near = exp(-pow(id * W / 16.0, 2.0));
      float tall = 5.0 + 17.0 * near * (0.72 + 0.28 * hash(vec2(id, 3.0))) + 3.0 * hash(vec2(id, 4.0));
      float halfw = 1.25 + 0.75 * near + 0.3 * hash(vec2(id, 5.0));
      float body = tall * 0.7;
      float spire = halfw * 1.15 * (1.0 - (pP.y - body) / (tall - body));
      float inTower = pP.y < body ? 1.0 - smoothstep(halfw - pxP, halfw + pxP, abs(x)) : (1.0 - smoothstep(spire - pxP, spire + pxP, abs(x))) * step(pP.y, tall);
      // Walls between the towers.
      float wallH = 3.2 + 1.6 * near;
      float inWall = (1.0 - smoothstep(wallH - pxP, wallH + pxP, pP.y - 0.35 * step(0.5, fract(uP / 0.9))));
      float there = max(inTower, inWall) * (1.0 - smoothstep(30.0, 34.0, abs(uP)));
      if (there > 0.0) {
        vec3 ice = mix(vec3(0.16, 0.24, 0.56), vec3(0.6, 0.78, 1.0), smoothstep(0.0, tall, pP.y) * 0.8 + 0.2 * noise(vec2(uP * 1.5, pP.y * 0.8)));
        ice *= 0.72 + 0.28 * smoothstep(-halfw, halfw, x);
        // Windows: tall slits, some violet.
        vec2 wq = vec2(x / 0.62, pP.y / 1.9), wf = fract(wq) - 0.5, wc = floor(wq);
        float slit = (1.0 - smoothstep(0.1, 0.1 + pxP * 2.0, abs(wf.x))) * (1.0 - smoothstep(0.3, 0.33, abs(wf.y))) * step(0.42, hash(wc + id * 9.0)) * step(pP.y, body - 0.6) * step(1.2, pP.y) * inTower;
        vec3 glow = hash(wc + id) > 0.6 ? vec3(0.74, 0.5, 1.0) : vec3(0.5, 0.92, 1.0);
        ice = mix(ice, glow * (1.1 + 0.3 * beat), slit);
        // The gate.
        float gate = 1.0 - smoothstep(0.0, pxP * 2.0, max(abs(uP) - 1.5, pP.y - 2.4 - sqrt(max(0.0, 2.25 - uP * uP)) * 0.8));
        ice = mix(ice, mix(vec3(0.6, 0.95, 1.0), vec3(0.8, 0.6, 1.0), smoothstep(0.0, 4.0, pP.y)) * (1.2 + 0.3 * beat), gate);
        ice += vec3(0.7, 0.9, 1.0) * exp(-abs(abs(x) - (pP.y < body ? halfw : spire)) * 5.0) * 0.25 * inTower;
        col = mix(col, mix(ice, vec3(0.34, 0.34, 0.7), 0.18), there);
      }
    }
    // Crystals round the court, taller than a house: three spires to a cluster, light going up through each.
    float tC = cylinder(o, d, 12.6);
    float thC = atan((o + d * tC).x, -(o + d * tC).z);
    float zb = 1e5;
    for (int j = -1; j <= 1; j++) {
      float cid = floor(thC / 0.2617994) + float(j), a = (cid + 0.5) * 0.2617994;
      vec2 at = vec2(sin(a), -cos(a)) * (12.6 + 0.9 * (hash(vec2(cid, 1.0)) - 0.5));
      float size = 0.55 + 0.4 * hash(vec2(cid, 2.0)) + 0.3 * step(abs(cid + 0.5), 1.0);
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        vec2 lean = vec2(hash(vec2(cid, 3.0 + k)) - 0.5, hash(vec2(cid, 6.0 + k)) - 0.5) * 1.5 * step(0.5, k);
        float tall = size * (k < 0.5 ? 5.4 : 2.2 + 1.8 * hash(vec2(cid, 9.0 + k)));
        vec3 n;
        float t = coneHit(o, d, vec3(at.x + lean.x, 0.0, at.y + lean.y), tall, size * (k < 0.5 ? 0.5 : 0.34), n);
        if (t > 0.0 && t < zb) {
          zb = t;
          vec3 p = o + d * t;
          // Six flat sides.
          float fa = (floor(atan(n.x, n.z) / 1.0471976) + 0.5) * 1.0471976;
          vec3 m = normalize(vec3(sin(fa), 0.22, cos(fa)));
          float facing = 0.5 + 0.5 * dot(m, normalize(vec3(-0.4, 0.5, 0.75)));
          facing = facing * 0.7 + 0.3 * hash(vec2(fa, cid + k));
          // Bright along the line where two sides meet.
          float seam = abs(fract(atan(n.x, n.z) / 1.0471976) - 0.5);
          float edge = pow(1.0 - abs(dot(n, -d)), 5.0) * 0.6 + smoothstep(0.44, 0.5, seam) * 0.5;
          float rise = 0.5 + 0.5 * sin(p.y * 1.7 - uTime * 1.1 + cid * 2.3);
          vec3 ice = mix(vec3(0.07, 0.14, 0.46), vec3(0.42, 0.72, 1.0), facing) + vec3(0.8, 0.92, 1.0) * edge * 0.6;
          ice += mix(vec3(0.3, 0.8, 1.0), vec3(0.66, 0.4, 1.0), hash(vec2(cid, 12.0))) * (0.25 + 0.5 * rise) * exp(-p.y * 0.3);
          ice += vec3(1.0) * pow(max(0.0, dot(reflect(d, m), normalize(vec3(0.085, 0.16, -1.0)))), 24.0) * 0.8;
          col = ice;
        }
      }
    }
    return col;
  }
  // The cracks in a sheet of ice: how near a place is to one (0 on it).
  float cracks(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec2 g = vec2(float(x), float(y));
      vec2 at = g + vec2(hash(i + g), hash(i + g + 17.0)) - f;
      float dd = dot(at, at);
      if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd;
    }
    return sqrt(d2) - sqrt(d1);
  }
#endif

#if SCENE == 17
  // ── Christmas village ────────────────────────────────────────────────────
  // A market stall on the round: 'x' from the middle of its pitch, 'y' up. rgb, and how much of it there is.
  vec4 stall(float x, float y, float id, float px) {
    float ax = abs(x), w = 1.85;
    float roofLine = 2.45 + 0.95 * (1.0 - ax / (w + 0.3));
    float inBody = step(ax, w) * step(y, 2.45);
    float inRoof = step(ax, w + 0.3) * step(2.45, y) * step(y, roofLine);
    vec3 wood = vec3(0.22, 0.13, 0.07) * (0.7 + 0.3 * step(0.08, fract(x / 0.22)));
    vec3 c = wood * (0.5 + 0.3 * smoothstep(0.0, 1.0, y));
    // Open above the counter: lit inside, things laid out, a lamp hung in the middle.
    float open_ = step(ax, w - 0.14) * step(1.02, y) * step(y, 2.2);
    vec3 inside = mix(vec3(1.0, 0.62, 0.26), vec3(0.5, 0.24, 0.1), smoothstep(1.0, 2.3, y)) * (0.75 + 0.25 * sin(uTime * 1.1 + id * 3.0));
    float shelf = step(1.3, y) * step(y, 2.0);
    vec2 gq = vec2(x / 0.2, y / 0.34), gc = floor(gq);
    float thing = smoothstep(0.42, 0.34, length(fract(gq) - 0.5)) * step(0.3, hash(gc + id)) * shelf;
    float gh = hash(gc + id * 3.0);
    vec3 goods = gh < 0.3 ? vec3(0.7, 0.1, 0.08) : gh < 0.55 ? vec3(0.85, 0.62, 0.2) : gh < 0.8 ? vec3(0.14, 0.4, 0.2) : vec3(0.8, 0.76, 0.7);
    inside = mix(inside, goods * 0.8, thing);
    vec2 lq = vec2(x, y - 2.02);
    inside += vec3(1.0, 0.86, 0.56) * (smoothstep(0.1, 0.05, length(lq)) + exp(-dot(lq, lq) * 6.0) * 0.5);
    c = mix(c, inside, open_);
    // A valance in red and white under the roof, scalloped.
    float val = step(ax, w + 0.2) * step(2.2 + 0.07 * abs(sin(x * 9.0)), y) * step(y, 2.5);
    c = mix(c, mix(vec3(0.66, 0.08, 0.07), vec3(0.9, 0.88, 0.84), step(0.5, fract(x / 0.44))) * 0.8, val);
    // The roof under snow; small lamps along its edge.
    float thick = 0.24 + 0.06 * sin(x * 6.0 + id * 2.0);
    float snow = step(ax, w + 0.42) * (1.0 - smoothstep(thick, thick + px * 2.0, abs(y - roofLine - 0.06)));
    c = mix(c, wood * 0.8, inRoof * (1.0 - val));
    c = mix(c, mix(vec3(0.5, 0.6, 0.86), vec3(0.93, 0.96, 1.0), smoothstep(-0.2, 0.26, y - roofLine)), snow);
    float bid = floor(x / 0.3), bat = (fract(x / 0.3) - 0.5) * 0.3, bh = hash(vec2(bid, id));
    float bd = length(vec2(bat, y - 2.16 + 0.04 * abs(sin(x * 9.0))));
    c += (bh < 0.5 ? vec3(1.0, 0.8, 0.42) : bh < 0.75 ? vec3(1.0, 0.28, 0.2) : vec3(0.3, 0.9, 0.46)) * ((1.0 - smoothstep(0.04, 0.04 + px, bd)) * 1.4 + exp(-bd * bd * 40.0) * 0.4) * (0.6 + 0.4 * sin(uTime * (1.2 + 2.6 * bh) + bh * 31.0)) * step(ax, w + 0.2);
    return vec4(c, max(max(inBody, inRoof), max(snow, val)));
  }
  // A tall house of the old town: plaster and dark timbers, windows alight, a steep roof under snow.
  vec4 townhouse(float x, float y, float id, float W, float px) {
    float ax = abs(x), w = W * 0.5;
    float wallH = 5.0 + 2.2 * hash(vec2(id, 2.0)), roofH = 2.4 + 1.2 * hash(vec2(id, 3.0));
    float roofLine = wallH + roofH * (1.0 - ax / w);
    if (y > roofLine + 0.5) return vec4(0.0);
    float kind = hash(vec2(id, 4.0));
    vec3 plaster = kind < 0.25 ? vec3(0.62, 0.5, 0.34) : kind < 0.5 ? vec3(0.56, 0.36, 0.3) : kind < 0.75 ? vec3(0.4, 0.46, 0.5) : vec3(0.62, 0.58, 0.5);
    vec3 c = plaster * (0.3 + 0.16 * smoothstep(0.0, 6.0, y)) * (0.9 + 0.1 * noise(vec2(x, y) * 3.0));
    // Timbers: uprights, a rail at each floor, braces in the gable.
    float floorH = 2.35, fy = fract(y / floorH), fl = floor(y / floorH);
    float beams = max(1.0 - smoothstep(0.07, 0.07 + px, abs(fract(x / 1.45 + 0.5) - 0.5) * 1.45), 1.0 - smoothstep(0.06, 0.06 + px, fy * floorH));
    beams = max(beams, (1.0 - smoothstep(0.06, 0.06 + px, abs(abs(x) * 0.9 - (y - wallH)))) * step(wallH, y));
    c = mix(c, vec3(0.07, 0.045, 0.03), beams);
    // Windows, most of them lit; the shop below wider and brighter.
    vec2 wq = vec2(fract(x / 1.45) - 0.5, fy - 0.52);
    float lit = step(0.32, hash(vec2(floor(x / 1.45), fl) + id * 5.0));
    float pane = (1.0 - smoothstep(0.26, 0.26 + px * 0.7, abs(wq.x))) * (1.0 - smoothstep(0.26, 0.26 + px * 0.4, abs(wq.y))) * step(1.0, fl) * step(y, wallH - 0.3);
    float bars = smoothstep(0.02, 0.02 + px * 0.7, abs(wq.x)) * smoothstep(0.015, 0.015 + px * 0.4, abs(wq.y));
    vec3 glass = mix(vec3(0.05, 0.06, 0.1), mix(vec3(1.0, 0.64, 0.26), vec3(1.0, 0.84, 0.5), hash(vec2(floor(x / 1.45), fl + id))), lit) * (0.4 + 0.6 * bars);
    c = mix(c, glass, pane);
    float shop = (1.0 - smoothstep(w - 0.5, w - 0.5 + px, ax)) * step(0.5, y) * step(y, 1.95);
    c = mix(c, mix(vec3(1.0, 0.7, 0.34), vec3(1.0, 0.86, 0.6), noise(vec2(x * 3.0, y * 5.0 + id))) * (0.55 + 0.45 * smoothstep(0.03, 0.05, abs(fract(x / 0.95) - 0.5) * 0.95)), shop);
    c += vec3(1.0, 0.56, 0.2) * exp(-max(y - 1.95, 0.0) * 1.6) * 0.12;
    float there = step(ax, w) * step(y, roofLine);
    float thick = 0.3 + 0.06 * sin(x * 5.0 + id);
    float snow = step(ax, w + 0.1) * (1.0 - smoothstep(thick, thick + px * 2.0, abs(y - roofLine - 0.1))) * step(wallH - 0.3, y);
    c = mix(c, mix(vec3(0.46, 0.56, 0.84), vec3(0.9, 0.94, 1.0), smoothstep(-0.25, 0.3, y - roofLine)), snow);
    return vec4(c, max(there, snow));
  }
#endif

#if SCENE == 18
  // ── Winter forest ────────────────────────────────────────────────────────
  const vec3 MOON = normalize(vec3(-0.085, 0.105, -1.0));
#endif

#if SCENE == 19
  // ── Frozen lake ──────────────────────────────────────────────────────────
  float lakeCracks(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      vec2 g = vec2(float(x), float(y));
      vec2 at = g + vec2(hash(i + g), hash(i + g + 17.0)) - f;
      float dd = dot(at, at);
      if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd;
    }
    return sqrt(d2) - sqrt(d1);
  }
  // The sky over the lake, and the shore: stars, the long cloud of them, the northern lights, mountains, a star falling now and then.
  vec3 lakeSky(vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0)), back = atan(d.x, -d.z);
    vec2 ring = vec2(cos(back), sin(back));
    vec3 c = mix(vec3(0.03, 0.09, 0.16), vec3(0.008, 0.016, 0.06), smoothstep(-0.02, 0.4, el));
    float stars = starsAt(d, 80.0, 0.2) + starsAt(d.zyx, 150.0, 0.25) * 0.6;
    float milky = smoothstep(0.35, 0.8, fbm(d.xz * 2.4 + d.y * 2.0 + 3.0)) * exp(-pow((d.x * 0.6 + d.y * 0.9 - 0.2) * 2.6, 2.0));
    c += vec3(0.3, 0.34, 0.5) * milky * 0.25 * step(0.0, el);
    c += vec3(0.92, 0.96, 1.0) * stars * (1.0 + milky * 1.5) * step(0.0, el);
    c += northern(ring, el, 0.085) * 1.05;
    // A falling star.
    float turn = floor(uTime / 9.0), since = fract(uTime / 9.0) * 9.0;
    vec2 from = vec2((hash(vec2(turn, 1.0)) - 0.5) * 0.5, 0.2 + 0.12 * hash(vec2(turn, 2.0)));
    vec2 q = vec2(wrap(back - from.x) * cos(el), el - from.y), dir = normalize(vec2(hash(vec2(turn, 3.0)) - 0.3, -0.5));
    float along = dot(q, dir), off = length(q - dir * along), head = since * 0.38;
    c += vec3(0.9, 0.97, 1.0) * smoothstep(0.004, 0.0, off) * smoothstep(head - 0.11, head, along) * step(along, head) * step(since, 0.75) * 1.8;
    // Mountains across the water, snow on them catching the green.
    float crest = 0.022 + 0.06 * pow(1.0 - abs(2.0 * noise(ring * 2.6 + 4.0) - 1.0), 1.4) + 0.014 * noise(ring * 9.0) + 0.004 * noise(ring * 33.0);
    if (el < crest) {
      float face = noise(vec2(back * 34.0 + el * 30.0, el * 60.0));
      c = mix(vec3(0.02, 0.05, 0.1), vec3(0.14, 0.3, 0.34), face * smoothstep(crest - 0.05, crest, el));
      c += vec3(0.2, 0.7, 0.5) * smoothstep(crest - 0.006, crest, el) * 0.16;
    }
    float shore = 0.006 + 0.004 * noise(ring * 60.0) + 0.003 * noise(ring * 190.0);
    if (el < shore) c = vec3(0.012, 0.03, 0.05);
    return c;
  }
#endif

#if SCENE == 20
  // ── Snowed-in loft ───────────────────────────────────────────────────────
  const vec3 ROOM = vec3(6.6, 5.0, 9.0);
  // What the window lets through: 1 in a pane, 0 on a bar. 'q' from the middle of the window.
  float lights20(vec2 q) {
    float inside = step(abs(q.x), 2.5) * step(abs(q.y), 1.55);
    float bars = step(0.035, abs(fract(q.x / 1.0 + 0.5) - 0.5) * 1.0) * step(0.035, abs(fract(q.y / 1.033 + 0.5) - 0.5) * 1.033);
    return inside * bars;
  }
  vec3 loft(vec3 o, vec3 d) {
    d += vec3(1e-5);
    float tx = ((d.x > 0.0 ? ROOM.x : -ROOM.x) - o.x) / d.x;
    float tz = ((d.z > 0.0 ? ROOM.z : -ROOM.z) - o.z) / d.z;
    float ty = d.y > 0.0 ? (ROOM.y - o.y) / d.y : 1e5;
    float t = min(tx, min(ty, tz));
    vec3 p = o + d * t, col;
    float px = uPix * t * 1.5;
    float flick = 0.84 + 0.16 * sin(uTime * 8.0) * sin(uTime * 4.7 + 1.0);
    vec3 warm = vec3(1.0, 0.6, 0.28);
    if (t == ty) {
      // Rafters, boards over them; lamps on a wire from one side to the other.
      float raft = abs(fract(p.x / 1.5 + 0.5) - 0.5) * 1.5;
      col = vec3(0.16, 0.1, 0.06) * (0.5 + 0.3 * step(0.06, fract(p.z / 0.26)));
      col = mix(col, vec3(0.07, 0.045, 0.03), 1.0 - smoothstep(0.1, 0.12, raft));
      float wire = abs(fract(p.z / 3.0 + 0.5) - 0.5) * 3.0, ld = length(vec2((fract(p.x / 0.62) - 0.5) * 0.62, wire));
      col += vec3(1.0, 0.76, 0.4) * (smoothstep(0.06, 0.02, ld) * 1.5 + exp(-ld * ld * 22.0) * 0.45) * (0.8 + 0.2 * sin(uTime * 1.3 + floor(p.x / 0.62) * 2.3 + floor(p.z / 3.0)));
    } else {
      bool side = t == tx;
      float u = side ? p.z : p.x, v = p.y;
      // Old brick, a course of boards along its foot.
      vec2 bq = vec2(u / 0.26, v / 0.085); bq.x += 0.5 * mod(floor(bq.y), 2.0);
      vec2 bc = floor(bq), bf = abs(fract(bq) - 0.5);
      vec3 brick = mix(vec3(0.3, 0.13, 0.09), vec3(0.44, 0.22, 0.14), hash(bc)) * (0.8 + 0.3 * noise(bq * 2.0));
      brick = mix(brick, vec3(0.2, 0.17, 0.15), smoothstep(0.44, 0.47, max(bf.x, bf.y * 1.02)));
      col = brick * (0.34 + 0.3 * smoothstep(0.0, 3.0, v));
      col = mix(col, vec3(0.16, 0.1, 0.06) * (0.7 + 0.3 * step(0.08, fract(u / 0.2))), 1.0 - smoothstep(1.0, 1.0 + px, v));
      if (!side && d.z < 0.0) {
        // The big window: small panes in iron, frost growing in from the corners of each, snow piled on the sill; outside, the blue hour and snow coming down.
        vec2 q = vec2(p.x, v - 2.75);
        float frameAll = step(abs(q.x), 2.58) * step(abs(q.y), 1.63);
        float open_ = lights20(q);
        float el = asin(clamp(d.y, -1.0, 1.0));
        vec3 dusk = mix(vec3(0.3, 0.4, 0.72), vec3(0.07, 0.12, 0.34), smoothstep(-0.05, 0.3, el));
        // Firs outside, dark, snow on them.
        float tt = (-ROOM.z - 9.0 - o.z) / min(d.z, -1e-3);
        vec3 pt = o + d * tt;
        float id = floor(pt.x / 3.4), x = (fract(pt.x / 3.4) - 0.5) * 3.4;
        vec2 tree = fir(x, pt.y + 3.0, 8.0 + 4.0 * hash(vec2(id, 2.0)), 1.7, id, uPix * tt * 1.5);
        dusk = mix(dusk, mix(vec3(0.03, 0.06, 0.12), vec3(0.42, 0.52, 0.8), tree.y), tree.x);
        float flakes = specks(p.xy * 0.5, 3.0, vec2(uTime * 0.04, uTime * 0.3), 0.09, 2.0) + specks(p.xy * 0.5, 6.0, vec2(-uTime * 0.03, uTime * 0.42), 0.07, 6.0);
        dusk = mix(dusk, vec3(0.86, 0.9, 1.0), min(1.0, flakes) * 0.7);
        vec2 pane = vec2(abs(fract(q.x / 1.0 + 0.5) - 0.5) * 2.0, abs(fract(q.y / 1.033 + 0.5) - 0.5) * 2.0);
        // 'pane' is 0 at a bar and 1 in the middle of the glass: frost fills the corners and feathers out along the bars.
        float fern = noise(p.xy * 9.0) * 0.6 + noise(p.xy * 26.0) * 0.4;
        float corner = 1.0 - smoothstep(0.1, 0.42, length(pane) + 0.36 * (fern - 0.5));
        float along = 1.0 - smoothstep(0.0, 0.09, min(pane.x, pane.y) + 0.14 * (fern - 0.5));
        dusk = mix(dusk, vec3(0.76, 0.86, 1.0) * (0.75 + 0.25 * fern), min(1.0, corner + along * 0.5) * 0.8);
        // Snow lying in the bottom of the lowest panes.
        float heap = -1.55 + 0.32 + 0.2 * noise(vec2(p.x * 1.6, 3.0)) + 0.06 * noise(vec2(p.x * 7.0, 1.0));
        dusk = mix(dusk, vec3(0.72, 0.82, 1.0), 1.0 - smoothstep(heap - 0.02, heap + 0.02, q.y));
        col = mix(col, mix(vec3(0.03, 0.03, 0.04), dusk, open_), frameAll);
        // The cold light it throws on the brick round it.
        col += vec3(0.3, 0.44, 0.9) * exp(-max(max(abs(q.x) - 2.58, abs(q.y) - 1.63), 0.0) * 1.8) * 0.1 * (1.0 - frameAll);
      } else if (side && d.x < 0.0 && p.z > -6.4 && p.z < -2.0) {
        // Wall bars.
        float bay = abs(fract((p.z + 6.4) / 1.47) - 0.5) * 1.47;
        float upright = step(0.66, bay) * step(v, 2.8);
        float bar = step(abs(fract(v / 0.21) - 0.5) * 0.21, 0.026) * step(0.2, v) * step(v, 2.7);
        col = mix(col, vec3(0.5, 0.33, 0.19) * (0.4 + 0.5 * smoothstep(0.0, 3.0, v)), max(upright, bar) * 0.95);
      }
      col *= 0.6 + 0.4 * smoothstep(0.0, 1.2, v);
    }
    float zb = t;
    vec3 L = normalize(vec3(0.3, 0.4, 0.8)), steel = vec3(0.06, 0.06, 0.065), hot = vec3(0.5, 0.62, 1.0) * 0.7;
    if (d.z < 0.0) {
      // The rig before the window: two uprights and a bar, a lower bar, rings on straps.
      rod(o, d, vec3(-1.62, 0.0, -6.2), vec3(-1.62, 2.75, -6.2), 0.045, L, steel, hot, col, zb);
      rod(o, d, vec3(1.62, 0.0, -6.2), vec3(1.62, 2.75, -6.2), 0.045, L, steel, hot, col, zb);
      rod(o, d, vec3(-1.62, 2.7, -6.2), vec3(1.62, 2.7, -6.2), 0.03, L, steel, hot, col, zb);
      rod(o, d, vec3(-1.62, 1.25, -6.2), vec3(-2.9, 1.25, -6.2), 0.026, L, steel, hot, col, zb);
      rod(o, d, vec3(-2.9, 0.0, -6.2), vec3(-2.9, 1.25, -6.2), 0.04, L, steel, hot, col, zb);
      for (int i = 0; i < 2; i++) {
        float rx = i == 0 ? -1.2 : -0.72, sw = 0.03 * sin(uTime * 0.8 + rx * 3.0);
        rod(o, d, vec3(rx, 2.7, -6.2), vec3(rx + sw, 1.9, -6.2), 0.011, L, vec3(0.2, 0.17, 0.12), hot * 0.4, col, zb);
      }
      float trg = (-6.2 - o.z) / d.z;
      if (trg > 0.0 && trg < zb) {
        vec2 r = (o + d * trg).xy;
        for (int i = 0; i < 2; i++) {
          float rx = i == 0 ? -1.2 : -0.72, x = rx + 0.03 * sin(uTime * 0.8 + rx * 3.0);
          float ringd = abs(length(r - vec2(x, 1.78)) - 0.115);
          col = mix(col, vec3(0.52, 0.35, 0.2) * 0.85, 1.0 - smoothstep(0.02 - uPix * trg, 0.02 + uPix * trg, ringd));
        }
      }
    }
    // The stove: iron on four feet, a window in its door with the fire behind it, a pipe to the roof.
    {
      vec3 n, c = vec3(1.25, 0.62, -7.6), h = vec3(0.36, 0.44, 0.3);
      float tb = box(o, d, c, h, 0.0, n);
      if (tb > 0.0 && tb < zb) {
        zb = tb;
        vec3 q = o + d * tb - c;
        col = vec3(0.045, 0.042, 0.045) * (0.5 + 0.8 * max(0.0, dot(n, L))) + warm * 0.06 * flick;
        if (n.z > 0.5) {
          float door = 1.0 - smoothstep(0.0, uPix * tb * 2.0, max(abs(q.x) - 0.22, abs(q.y + 0.02) - 0.2));
          vec3 flames = fire(vec2(q.x / 0.3, (q.y + 0.22) / 0.46), 7.0);
          float grate = smoothstep(0.012, 0.02, abs(fract(q.x / 0.11 + 0.5) - 0.5) * 0.11);
          col = mix(col, (vec3(0.5, 0.14, 0.02) * flick + flames) * (0.35 + 0.65 * grate), door);
          col += warm * exp(-length(vec2(q.x, q.y + 0.02)) * 3.0) * 0.14 * flick * (1.0 - door);
        }
      }
      rod(o, d, vec3(1.25, 1.06, -7.7), vec3(1.25, ROOM.y, -7.7), 0.075, L, vec3(0.05, 0.048, 0.05), warm * 0.25, col, zb);
      for (int i = 0; i < 2; i++) rod(o, d, vec3(1.25 + (i == 0 ? -0.28 : 0.28), 0.0, -7.4), vec3(1.25 + (i == 0 ? -0.28 : 0.28), 0.2, -7.4), 0.022, L, steel, warm * 0.3, col, zb);
      // Split logs stacked beside it.
      vec3 nl;
      float tl = box(o, d, vec3(2.2, 0.36, -7.75), vec3(0.42, 0.36, 0.22), 0.0, nl);
      if (tl > 0.0 && tl < zb) {
        zb = tl;
        vec3 q = o + d * tl - vec3(2.2, 0.36, -7.75);
        vec2 lq = vec2(q.x / 0.17, q.y / 0.145); lq.x += 0.5 * mod(floor(lq.y), 2.0);
        float endd = length(fract(lq) - 0.5);
        vec3 wood = mix(vec3(0.5, 0.36, 0.2), vec3(0.3, 0.19, 0.1), smoothstep(0.2, 0.46, endd)) * (0.8 + 0.2 * sin(endd * 50.0));
        col = (nl.z > 0.5 ? mix(wood, vec3(0.05, 0.03, 0.02), smoothstep(0.44, 0.5, endd)) : vec3(0.2, 0.12, 0.07)) * (0.45 + 0.4 * flick);
      }
    }
    return col;
  }
#endif
`

export const WINTER_MAIN = /* glsl */ `
#elif SCENE == 13
  o = within(o, 8.6);
  o.y = max(o.y, 0.05);
  {
    vec3 moon = normalize(vec3(-0.42, 0.115, -1.0));
    float back = atan(d.x, -d.z);
    // The sky: deep, a little green low down where the lights of the north show, the moon and its ring of haze.
    col = mix(vec3(0.075, 0.13, 0.3), vec3(0.016, 0.03, 0.1), smoothstep(-0.02, 0.36, el));
    col += vec3(0.9, 0.95, 1.0) * starsAt(d, 90.0, 0.14) * step(0.0, el);
    col += northern(ring, el, 0.13) * 0.34;
    float toMoon = dot(d, moon);
    col += vec3(0.6, 0.74, 1.0) * (pow(max(toMoon, 0.0), 90.0) * 0.3 + pow(max(toMoon, 0.0), 900.0) * 0.5);
    col = mix(col, vec3(1.0, 0.98, 0.9), smoothstep(0.99962, 0.99974, toMoon));
    // Hills, far off under the moon.
    float tH = cylinder(o, d, 150.0);
    vec3 pH = o + d * tH;
    vec2 rH = normalize(pH.xz);
    float hill = 5.0 + 14.0 * noise(rH * 2.2 + 4.0) + 4.0 * noise(rH * 7.0);
    if (pH.y < hill) col = mix(vec3(0.2, 0.3, 0.52), vec3(0.42, 0.54, 0.78), smoothstep(hill - 9.0, hill, pH.y) * (0.5 + 0.5 * noise(rH * 30.0 + pH.y * 0.2)));
    // Two rows of firs behind the village.
    for (int i = 0; i < 2; i++) {
      float R = i == 0 ? 52.0 : 41.0, W = i == 0 ? 3.4 : 4.6;
      float t = cylinder(o, d, R);
      vec3 p = o + d * t;
      float u = atan(p.x, -p.z) * R, id = floor(u / W);
      float x = (fract(u / W) - 0.5) * W - (hash(vec2(id, 11.0 + R)) - 0.5) * W * 0.4;
      float tall = 6.0 + 4.5 * hash(vec2(id, 12.0 + R));
      vec2 tree = fir(x, p.y, tall, 1.7 + 0.5 * hash(vec2(id, 13.0)), id, uPix * t * 1.5);
      vec3 tone = mix(vec3(0.03, 0.08, 0.1), vec3(0.06, 0.13, 0.14), float(i));
      col = mix(col, mix(tone, vec3(0.55, 0.68, 0.9) * (0.75 + 0.25 * float(i)), tree.y), tree.x * step(0.25, hash(vec2(id, 14.0 + R))));
    }
    // The village, round the green.
    float tV = cylinder(o, d, 30.0);
    vec3 pV = o + d * tV;
    float uV = atan(pV.x, -pV.z) * 30.0, idV = floor(uV / 8.2 + 0.5);
    float lot = step(0.22, hash(vec2(idV, 9.0)));
    if (lot > 0.5 && pV.y > 0.0) {
      vec4 house = cottage(uV - idV * 8.2, pV.y, idV, uPix * tV * 1.5);
      col = mix(col, house.rgb, house.a);
    }
    // Snow banked up against the walls.
    float bank = 0.34 + 0.3 * noise(vec2(uV * 0.7, 2.0)) + 0.1 * noise(vec2(uV * 3.1, 5.0));
    if (pV.y < bank) col = mix(vec3(0.34, 0.45, 0.72), vec3(0.6, 0.72, 0.95), smoothstep(0.0, bank, pV.y));
    if (down) {
      // Snow, a trodden path through it to the pole, and the windows' light lying on it before each door.
      float tg = -o.y / d.y, r = length(g.xz);
      vec3 snow = snowfield(g.xz, tg, vec3(0.62, 0.74, 0.96), vec3(0.2, 0.3, 0.56));
      float path = 1.0 - smoothstep(0.22, 0.55, abs(g.x - 0.3 * sin(g.z * 0.5) + 0.75 * smoothstep(-1.5, -4.3, g.z)));
      path *= smoothstep(-0.9, -2.2, g.z) * (1.0 - 0.75 * uSettle);
      snow = mix(snow, vec3(0.3, 0.4, 0.66) * (0.8 + 0.3 * noise(g.xz * vec2(7.0, 3.0))), path * 0.55);
      float gid = floor(atan(g.x, -g.z) * 30.0 / 8.2 + 0.5);
      float before = exp(-pow((r - 26.5) * 0.3, 2.0)) * step(0.22, hash(vec2(gid, 9.0))) * smoothstep(4.1, 1.0, abs(atan(g.x, -g.z) * 30.0 - gid * 8.2));
      snow += vec3(1.0, 0.56, 0.22) * before * 0.42;
      // Snow heaped round the foot of the pole.
      snow = mix(snow, vec3(0.74, 0.84, 1.0), 1.0 - smoothstep(0.2, 0.6, length(g.xz - vec2(-1.08, -4.3))));
      snow = mix(snow, vec3(0.3, 0.42, 0.7), smoothstep(12.0, 30.0, r) * 0.55);
      if (r < 30.0) col = snow;
    }
    // Lamp posts round the green, striped like sweets, a string of lights from each to the next.
    float zb = 1e5;
    for (int i = 0; i < 18; i++) {
      float a = (float(i) + 0.5) * 0.3490659;
      // Only the ones this look could meet.
      if (abs(wrap(a - back)) > 0.5 && length(o.xz) < 6.0) continue;
      vec2 c = vec2(sin(a), -cos(a)) * 9.6;
      vec3 n;
      float t = post(o, d, c, 0.06, 3.1, n);
      vec3 head = vec3(c.x, 3.3, c.y);
      vec3 toHead = head - o;
      float along = dot(toHead, d);
      float miss = length(toHead - d * along);
      if (t > 0.0 && t < zb) {
        vec3 p = o + d * t;
        float stripe = step(0.5, fract(p.y / 0.5 + atan(n.x, n.z) / 6.28318));
        col = mix(vec3(0.72, 0.1, 0.1), vec3(0.9, 0.92, 0.96), stripe) * (0.35 + 0.45 * max(0.0, dot(n, normalize(vec3(-0.4, 0.5, 0.6)))) + 0.4 * smoothstep(1.4, 3.1, p.y));
        zb = t;
      }
      if (along > 0.0) {
        float lamp = 1.0 - smoothstep(0.17, 0.17 + uPix * along * 1.5, miss);
        col = mix(col, vec3(1.0, 0.86, 0.56), lamp);
        col += vec3(1.0, 0.6, 0.24) * exp(-miss * miss * 2.6) * 0.32;
      }
    }
    float tL = cylinder(o, d, 9.6);
    vec3 pL = o + d * tL;
    if (pL.y > 1.8 && pL.y < 3.4) col += garland(atan(pL.x, -pL.z) * 9.6, pL.y - 3.12, 3.3510326, 0.42, 0.37, uPix * tL * 1.5);
    // The pole itself: red and white, a gold ball on it, a lantern hung from an arm.
    {
      vec3 n;
      vec2 c = vec2(-1.08, -4.3);
      float t = post(o, d, c, 0.1, 2.05, n);
      if (t > 0.0) {
        vec3 p = o + d * t;
        float stripe = step(0.5, fract(p.y / 0.42 - atan(n.x, n.z) / 6.28318));
        col = mix(vec3(0.8, 0.1, 0.1), vec3(0.94, 0.95, 0.98), stripe) * (0.4 + 0.6 * max(0.0, dot(n, normalize(vec3(0.5, 0.4, 0.8)))));
      }
      vec3 ball = vec3(c.x, 2.2, c.y) - o;
      float al = dot(ball, d), ms = length(ball - d * al);
      float px = uPix * al * 1.5;
      if (al > 0.0 && ms < 0.2) {
        float lit = sqrt(max(0.0, 1.0 - ms * ms / 0.0324));
        col = mix(col, mix(vec3(0.5, 0.3, 0.06), vec3(1.0, 0.82, 0.4), lit) + vec3(1.0, 0.95, 0.8) * pow(lit, 9.0) * 0.6, 1.0 - smoothstep(0.18 - px, 0.18 + px, ms));
      }
    }
    col = mix(col, vec3(0.9, 0.95, 1.0), snowfall(uv, 1.0) * 0.85);
  }

#elif SCENE == 14
  o.xz = clamp(o.xz, -ROOM.xz + 0.4, ROOM.xz - 0.4);
  o.y = clamp(o.y, 0.05, ROOM.y - 0.3);
  {
    float tf = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 pf = o + d * tf;
    float flick = 0.86 + 0.14 * sin(uTime * 9.0) * sin(uTime * 5.3 + 1.0);
    if (d.y < 0.0 && abs(pf.x) < ROOM.x && abs(pf.z) < ROOM.z) {
      // Dark polished stone, the room and the fire mirrored in it; a round rug where the athlete stands.
      vec2 slab = abs(fract(pf.xz / 1.4) - 0.5) * 1.4;
      float joint = smoothstep(0.692 - uPix * tf, 0.697, max(slab.x, slab.y));
      vec3 stone = vec3(0.06, 0.055, 0.06) * (0.8 + 0.4 * fbm(pf.xz * 1.5)) * (0.9 + 0.2 * hash(floor(pf.xz / 1.4)));
      stone *= 1.0 - 0.4 * joint;
      float graze = pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0);
      vec3 seen = penthouse(pf + vec3(0.0, 0.002, 0.0), vec3(d.x, -d.y, d.z));
      col = stone + seen * (0.12 + 0.5 * graze) * (1.0 - 0.5 * joint);
      // The fire's light along the floor.
      col += vec3(1.0, 0.5, 0.2) * exp(-length(pf.xz - vec2(-1.5, -7.0)) * 0.5) * 0.3 * flick;
      float rr = length(pf.xz);
      float rug = 1.0 - smoothstep(2.7 - uPix * tf * 2.0, 2.7 + uPix * tf * 2.0, rr);
      vec3 wool = vec3(0.5, 0.46, 0.42) * (0.9 + 0.14 * noise(pf.xz * 70.0)) * (0.92 + 0.08 * noise(pf.xz * 2.0)) * (0.96 + 0.04 * sin(rr * 46.0));
      wool = mix(wool, vec3(0.34, 0.1, 0.09), (1.0 - smoothstep(0.05, 0.07, abs(rr - 2.4))) * 0.8);
      wool *= 0.66 + 0.26 * exp(-length(pf.xz - vec2(-1.5, -7.0)) * 0.22) * flick + 0.2 * exp(-rr * rr * 0.2);
      col = mix(col, wool, rug);
    } else col = penthouse(o, d);
    // Warmth hanging in the air towards the fire.
    col += vec3(1.0, 0.56, 0.24) * pow(max(0.0, dot(d, normalize(vec3(-1.5, 0.8, -7.0) - o))), 14.0) * 0.08 * flick;
  }

#elif SCENE == 15
  o.xz = clamp(o.xz, -ROOM.xz + 0.4, ROOM.xz - 0.4);
  o.y = clamp(o.y, 0.05, ROOM.y - 0.3);
  {
    float tf = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 pf = o + d * tf;
    float flick = 0.86 + 0.14 * sin(uTime * 9.0) * sin(uTime * 5.3 + 1.0);
    if (d.y < 0.0 && abs(pf.x) < ROOM.x && abs(pf.z) < ROOM.z) {
      // Wide boards, waxed; a woven rug where the athlete stands; the fire's light along them.
      float board = floor(pf.x / 0.24);
      float seam = smoothstep(0.106, 0.118, abs(fract(pf.x / 0.24) - 0.5) * 0.24);
      vec3 wood = mix(vec3(0.3, 0.17, 0.085), vec3(0.44, 0.27, 0.14), hash(vec2(board, 3.0))) * (0.8 + 0.3 * noise(vec2(pf.x * 30.0, pf.z * 1.2 + board)));
      wood *= 1.0 - 0.45 * seam;
      float graze = pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0);
      vec3 seen = chalet(pf + vec3(0.0, 0.002, 0.0), vec3(d.x, -d.y, d.z));
      float toFire = length(pf.xz - vec2(1.62, -7.0));
      col = wood * (0.5 + 0.7 * exp(-toFire * 0.3) * flick) + seen * (0.03 + 0.22 * graze) + vec3(1.0, 0.5, 0.2) * exp(-toFire * 0.6) * 0.22 * flick;
      // The blue of the evening comes in over the boards before the glass.
      col += vec3(0.2, 0.3, 0.6) * 0.1 * smoothstep(-4.0, -9.0, pf.z);
      vec2 r = abs(pf.xz) - vec2(2.5, 1.9);
      float rug = 1.0 - smoothstep(-uPix * tf * 2.0, uPix * tf * 2.0, max(r.x, r.y));
      // Deep red wool, two pale lines and a fine zigzag between them along its edge.
      float in_ = -max(r.x, r.y);
      float lines = (1.0 - smoothstep(0.018, 0.026, abs(in_ - 0.16))) + (1.0 - smoothstep(0.018, 0.026, abs(in_ - 0.4)));
      float along = r.x > r.y ? pf.z : pf.x;
      float zig = 1.0 - smoothstep(0.014, 0.024, abs(in_ - 0.28 - (abs(fract(along / 0.16) - 0.5) - 0.25) * 0.26));
      vec3 weave = mix(vec3(0.36, 0.075, 0.07), vec3(0.72, 0.66, 0.56), min(1.0, lines + zig) * 0.85);
      weave *= (0.9 + 0.14 * noise(pf.xz * 70.0)) * (0.94 + 0.06 * sin(pf.z * 150.0)) * (0.55 + 0.5 * exp(-toFire * 0.22) * flick);
      col = mix(col, weave, rug);
    } else col = chalet(o, d);
    col += vec3(1.0, 0.56, 0.24) * pow(max(0.0, dot(d, normalize(vec3(1.62, 0.8, -7.0) - o))), 14.0) * 0.09 * flick;
    col += vec3(1.0, 0.82, 0.6) * (specks(uv, 5.0, vec2(uTime * 0.018, uTime * 0.03), 0.05, 1.0)) * 0.1;
  }

#elif SCENE == 16
  o = within(o, 8.6);
  o.y = max(o.y, 0.05);
  {
    float beat = 0.5 + 0.5 * sin(uTime * 0.6);
    if (down) {
      // A court of ice, clear and dark, the sky and the crystals standing in it; cracks through it, frost blown over it.
      float tg = -o.y / d.y, r = length(g.xz);
      vec3 n = normalize(vec3((noise(g.xz * 2.3) - 0.5) * 0.05, 1.0, (noise(g.xz * 2.3 + 9.0) - 0.5) * 0.05));
      vec3 seen = kingdom(g + vec3(0.0, 0.002, 0.0), reflect(d, n));
      float graze = pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0);
      vec3 ice = vec3(0.02, 0.05, 0.14) + vec3(0.04, 0.1, 0.24) * fbm(g.xz * 0.6);
      float c1 = cracks(g.xz * 0.55), c2 = cracks(g.xz * 1.9 + 4.0);
      float px = uPix * tg;
      ice += vec3(0.6, 0.85, 1.0) * ((1.0 - smoothstep(0.0, 0.02 + px * 0.6, c1)) * 0.55 + (1.0 - smoothstep(0.0, 0.03 + px * 2.0, c2)) * 0.16);
      // The crack goes down into the ice: seen again, fainter, a little further along the look.
      ice += vec3(0.3, 0.5, 0.9) * (1.0 - smoothstep(0.0, 0.03 + px * 0.6, cracks((g.xz + normalize(d.xz) * 0.12) * 0.55))) * 0.18;
      float frost = smoothstep(0.52, 0.8, fbm(g.xz * vec2(0.5, 1.4) + 5.0));
      col = ice + seen * (0.2 + 0.6 * graze);
      col = mix(col, vec3(0.5, 0.62, 0.9), frost * 0.3);
      // Light under the ice, breathing; the rim of the court, and mist lying beyond it.
      col += mix(vec3(0.2, 0.6, 1.0), vec3(0.5, 0.3, 1.0), 0.5 + 0.5 * sin(r * 0.5 - uTime * 0.4)) * exp(-r * r * 0.02) * (0.07 + 0.05 * beat);
      col += vec3(0.5, 0.8, 1.0) * (1.0 - smoothstep(0.03, 0.09, abs(r - 11.6))) * (0.4 + 0.3 * beat);
      col = mix(col, vec3(0.3, 0.34, 0.7), smoothstep(13.0, 40.0, r) * 0.7);
    } else col = kingdom(o, d);
    // Mist low on the horizon, and motes of ice adrift, going up.
    col = mix(col, vec3(0.42, 0.44, 0.84), exp(-abs(el) * 26.0) * 0.28 * (0.6 + 0.4 * fbm(vec2(ring.x * 3.0 + uTime * 0.02, ring.y * 3.0))));
    float motes = specks(uv, 5.0, vec2(sin(uTime * 0.2) * 0.1, -uTime * 0.035), 0.045, 4.0) + specks(uv, 9.0, vec2(0.0, -uTime * 0.05), 0.04, 9.0) + specks(uv, 14.0, vec2(uTime * 0.01, -uTime * 0.06), 0.04, 2.0);
    col += vec3(0.7, 0.9, 1.0) * motes * 0.55;
  }

#elif SCENE == 17
  o = within(o, 8.4);
  o.y = max(o.y, 0.05);
  {
    float back = atan(d.x, -d.z);
    col = mix(vec3(0.16, 0.14, 0.26), vec3(0.03, 0.04, 0.12), smoothstep(-0.02, 0.34, el));
    col += vec3(0.6, 0.34, 0.2) * exp(-max(el, 0.0) * 12.0) * 0.3;
    col += vec3(0.9, 0.95, 1.0) * starsAt(d, 90.0, 0.08) * step(0.0, el);
    // The church behind the roofs: a tower, a spire, a clock with a light in it.
    float tC = cylinder(o, d, 90.0);
    vec3 pC = o + d * tC;
    float uC = atan(pC.x, -pC.z) * 90.0 - 15.0, pxC = uPix * tC * 1.5;
    float spire = 3.0 * (1.0 - (pC.y - 17.0) / 11.0);
    float church = pC.y < 17.0 ? 1.0 - smoothstep(3.0 - pxC, 3.0 + pxC, abs(uC)) : (1.0 - smoothstep(spire - pxC, spire + pxC, abs(uC))) * step(pC.y, 28.0);
    vec3 stone = vec3(0.1, 0.1, 0.16) * (0.7 + 0.5 * smoothstep(0.0, 26.0, pC.y));
    stone = mix(stone, vec3(0.5, 0.6, 0.86), smoothstep(-0.9, -0.2, abs(uC) - spire) * step(17.0, pC.y) * step(0.0, uC) * 0.6);
    float face = length(vec2(uC, pC.y - 13.6));
    stone = mix(stone, vec3(1.0, 0.86, 0.56), 1.0 - smoothstep(1.3, 1.3 + pxC, face));
    stone = mix(stone, vec3(0.1, 0.08, 0.06), (1.0 - smoothstep(0.1, 0.1 + pxC, abs(uC))) * step(13.6, pC.y) * step(pC.y, 14.7) + (1.0 - smoothstep(1.16, 1.16 + pxC, abs(face - 0.0))) * 0.0);
    col = mix(col, stone, church);
    // The houses of the old town, shoulder to shoulder.
    float tH = cylinder(o, d, 38.0);
    vec3 pH = o + d * tH;
    float uH = atan(pH.x, -pH.z) * 38.0, WH = 6.82, idH = floor(uH / WH + 0.5);
    if (pH.y > 0.0) {
      vec4 house = townhouse(uH - idH * WH, pH.y, idH, WH, uPix * tH * 1.5);
      col = mix(col, house.rgb, house.a);
    }
    float bank = 0.3 + 0.24 * noise(vec2(uH * 0.7, 2.0));
    if (pH.y < bank) col = mix(vec3(0.3, 0.36, 0.6), vec3(0.56, 0.64, 0.9), smoothstep(0.0, bank, pH.y));
    float zb = 1e5;
    if (down) {
      // The square: cobbles, snow lying between them and in drifts, the stalls' light on it.
      float tg = -o.y / d.y, r = length(g.xz);
      vec2 cq = g.xz * vec2(7.0, 9.0); cq.x += 0.5 * mod(floor(cq.y), 2.0);
      vec2 cf = abs(fract(cq) - 0.5);
      // Small setts, snow trodden into the joints between them; fading to a plain tone where they are too far to tell apart.
      float joint = smoothstep(0.36, 0.48, max(cf.x, cf.y) + 0.08 * noise(cq * 2.0)) * (1.0 - smoothstep(3.0, 11.0, tg));
      vec3 sett = mix(vec3(0.15, 0.15, 0.19), vec3(0.24, 0.23, 0.27), hash(floor(cq))) * (0.85 + 0.2 * noise(cq * 3.0));
      vec3 snow = snowfield(g.xz, tg, vec3(0.62, 0.7, 0.92), vec3(0.24, 0.3, 0.52));
      vec3 paved = mix(sett, snow * 0.8, joint * 0.75);
      // Bare where feet have kept it so, round where the athlete stands and along the way to the tree; snow over the rest, and over more of it as it settles.
      float trodden = max(exp(-dot(g.xz, g.xz) * 0.09), exp(-pow(g.x * 0.5, 2.0)) * step(g.z, 0.0) * 0.8) * (0.6 + 0.6 * fbm(g.xz * 0.7 + 2.0));
      float cover = 1.0 - smoothstep(0.34 + 0.3 * uSettle, 0.6 + 0.3 * uSettle, trodden);
      vec3 ground = mix(paved, snow, cover);
      float warmth = exp(-pow((r - 12.6) * 0.34, 2.0)) * (1.0 - smoothstep(0.1, 0.3, 0.2 - abs(wrap(atan(g.x, -g.z))) * 0.0));
      ground += vec3(1.0, 0.56, 0.22) * warmth * 0.36 + vec3(1.0, 0.7, 0.36) * exp(-length(g.xz - vec2(0.4, -21.0)) * 0.22) * 0.24;
      ground = mix(ground, vec3(0.26, 0.3, 0.52), smoothstep(16.0, 38.0, r) * 0.5);
      if (r < 38.0) { col = ground; zb = tg; }
    }
    // The great tree in the middle of the square, snow on its boughs.
    col = xmasTree(o, d, vec3(0.4, 0.0, -21.0), 6.6, 2.5, 0.55, col, zb);
    // Stalls either side of the way to it.
    float tS = cylinder(o, d, 14.4);
    vec3 pS = o + d * tS;
    float uS = atan(pS.x, -pS.z) * 14.4, WS = 5.4, idS = floor(uS / WS);
    if (pS.y > 0.0 && tS < zb && hash(vec2(idS, 21.0)) > 0.2) {
      vec4 st = stall(uS - (idS + 0.5) * WS, pS.y, idS, uPix * tS * 1.5);
      col = mix(col, st.rgb, st.a);
    }
    // Lamps round the square on iron posts, a string of lights from one to the next.
    for (int i = 0; i < 18; i++) {
      float a = (float(i) + 0.5) * 0.3490659;
      if (abs(wrap(a - back)) > 0.5 && length(o.xz) < 6.0) continue;
      vec2 c = vec2(sin(a), -cos(a)) * 9.4;
      vec3 n;
      float t = post(o, d, c, 0.05, 3.0, n);
      if (t > 0.0) col = vec3(0.03, 0.035, 0.045) + vec3(1.0, 0.6, 0.3) * 0.1 * max(0.0, n.z) + vec3(0.2, 0.26, 0.4) * pow(1.0 - abs(dot(n, -d)), 2.0);
      vec3 head = vec3(c.x, 3.18, c.y) - o;
      float along = dot(head, d), miss = length(head - d * along);
      if (along > 0.0) {
        col = mix(col, vec3(1.0, 0.88, 0.6), 1.0 - smoothstep(0.14, 0.14 + uPix * along * 1.5, miss));
        col += vec3(1.0, 0.62, 0.26) * exp(-miss * miss * 2.4) * 0.34;
      }
    }
    float tL = cylinder(o, d, 9.4);
    vec3 pL = o + d * tL;
    if (pL.y > 1.8 && pL.y < 3.4) col += garland(atan(pL.x, -pL.z) * 9.4, pL.y - 3.02, 3.2812189, 0.4, 0.36, uPix * tL * 1.5);
    col = mix(col, vec3(0.92, 0.95, 1.0), snowfall(uv, 0.8) * 0.8);
  }

#elif SCENE == 18
  o = within(o, 8.4);
  o.y = max(o.y, 0.05);
  {
    float back = atan(d.x, -d.z);
    float toMoon = dot(d, MOON), off = acos(clamp(toMoon, -1.0, 1.0));
    col = mix(vec3(0.07, 0.13, 0.28), vec3(0.012, 0.03, 0.09), smoothstep(-0.02, 0.4, el));
    col += vec3(0.9, 0.95, 1.0) * starsAt(d, 90.0, 0.1) * step(0.0, el);
    float cloud = smoothstep(0.5, 0.8, band(ring, el, 2.0, uTime * 0.006)) * smoothstep(0.02, 0.1, el);
    col = mix(col, vec3(0.2, 0.28, 0.46), cloud * 0.4);
    col += vec3(0.56, 0.7, 1.0) * (exp(-off * 7.0) * 0.6 + exp(-off * 26.0) * 0.5);
    col = mix(col, vec3(1.0, 0.99, 0.94), 1.0 - smoothstep(0.03, 0.032, off));
    // Low ground far off, then the trees: four rounds of them, each nearer and darker, mist between.
    float hills = 0.012 + 0.03 * noise(ring * 3.0 + 6.0);
    if (el < hills) col = mix(vec3(0.06, 0.11, 0.22), vec3(0.14, 0.22, 0.4), smoothstep(hills - 0.03, hills, el));
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float R = i == 0 ? 46.0 : i == 1 ? 30.0 : i == 2 ? 19.0 : 11.5, W = i == 0 ? 3.3 : i == 1 ? 4.2 : i == 2 ? 5.2 : 6.02;
      float t = cylinder(o, d, R);
      vec3 p = o + d * t;
      float th = atan(p.x, -p.z), u = th * R, id = floor(u / W);
      float x = (fract(u / W) - 0.5) * W - (hash(vec2(id, 11.0 + R)) - 0.5) * W * 0.16;
      float tall = (i == 3 ? 12.0 : 8.5) + 4.0 * hash(vec2(id, 12.0 + R));
      vec2 tree = fir(x, p.y, tall, W * (0.3 + 0.07 * hash(vec2(id, 13.0 + R))), id + R, uPix * t * 1.5);
      // The nearest stand apart, and leave the way to the moon open.
      float present = step(i == 3 ? 0.42 : i == 2 ? 0.3 : 0.12, hash(vec2(id, 14.0 + R)));
      if (i >= 2) present *= step(i == 3 ? 0.3 : 0.14, abs(th + 0.085));
      float mist = 0.62 - 0.19 * k;
      vec3 dark = mix(vec3(0.016, 0.04, 0.06), vec3(0.1, 0.18, 0.34), mist);
      // Snow on the boughs, bright on the side the moon is.
      vec3 white = mix(vec3(0.5, 0.62, 0.9), vec3(0.2, 0.3, 0.54), mist * 0.8) * (0.8 + 0.4 * smoothstep(0.3, -0.3, x * sign(wrap(th + 0.085))));
      col = mix(col, mix(dark, white, tree.y), tree.x * present);
      // The cabin among the far trees: one window alight, smoke from its chimney.
      if (i == 1) {
        vec2 q = vec2(u + 15.5, p.y);
        float pq = uPix * t * 1.5;
        float roof = 2.5 + 1.5 * (1.0 - abs(q.x) / 3.1);
        float cabin = (1.0 - smoothstep(2.7 - pq, 2.7 + pq, abs(q.x))) * step(q.y, 2.5) + step(abs(q.x), 3.1) * step(2.5, q.y) * (1.0 - smoothstep(roof - pq, roof + pq, q.y));
        vec3 wall = vec3(0.05, 0.05, 0.07) + vec3(0.06, 0.04, 0.03) * step(0.5, fract(q.y / 0.34));
        wall = mix(wall, vec3(0.42, 0.54, 0.84), step(2.5, q.y) * smoothstep(roof - 0.45, roof - 0.3, q.y));
        vec2 w = vec2(q.x - 0.9, q.y - 1.45);
        float pane = (1.0 - smoothstep(0.42, 0.42 + pq, abs(w.x))) * (1.0 - smoothstep(0.36, 0.36 + pq, abs(w.y)));
        wall = mix(wall, vec3(1.0, 0.72, 0.32) * (0.85 + 0.15 * sin(uTime * 1.7)) * (0.4 + 0.6 * smoothstep(0.03, 0.05, abs(w.x)) * smoothstep(0.03, 0.05, abs(w.y))), pane);
        col = mix(col, wall, min(1.0, cabin) * step(0.0, q.y));
        col += vec3(1.0, 0.56, 0.2) * exp(-dot(w, w) * 0.5) * 0.16;
        float up = q.y - 4.3;
        if (up > 0.0) col = mix(col, vec3(0.3, 0.38, 0.56), smoothstep(0.45, 0.75, fbm(vec2((q.x + 1.6 - up * 0.2) * 1.4, up * 1.0 - uTime * 0.3))) * smoothstep(0.4 + up * 0.35, 0.0, abs(q.x + 1.6 - up * 0.2)) * smoothstep(5.0, 0.5, up) * 0.45);
      }
      // Mist lying between this round and the next.
      col = mix(col, vec3(0.2, 0.3, 0.52), exp(-abs(p.y - 0.4) * 0.5) * (0.07 + 0.05 * k) * (0.6 + 0.4 * fbm(vec2(u * 0.12 + uTime * 0.03, k * 3.0))));
    }
    if (down) {
      // Deep snow. The moon is behind the trees, so their shadows come long across it towards us, all one way.
      float tg = -o.y / d.y, r = length(g.xz);
      vec2 m = normalize(MOON.xz);
      float across = g.x * m.y - g.z * m.x, alongM = dot(g.xz, m);
      float trunks = smoothstep(0.52, 0.66, noise(vec2(across * 0.9 + 3.0, alongM * 0.04))) * 0.75 + smoothstep(0.6, 0.72, noise(vec2(across * 2.3, alongM * 0.07 + 9.0))) * 0.4;
      vec3 snow = snowfield(g.xz, tg, vec3(0.6, 0.72, 0.98), vec3(0.26, 0.36, 0.64));
      snow = mix(snow, vec3(0.11, 0.17, 0.38), min(1.0, trunks) * 0.62);
      // The moon's road on the snow.
      snow += vec3(0.6, 0.72, 1.0) * exp(-pow(wrap(back - atan(MOON.x, -MOON.z)) * 5.0, 2.0)) * smoothstep(4.0, 30.0, tg) * 0.2 * (1.0 - min(1.0, trunks));
      snow = mix(snow, vec3(0.16, 0.24, 0.44), smoothstep(9.0, 30.0, r) * 0.6);
      if (r < 46.0) col = snow;
    }
    // The moon's light hanging in the cold air between the trees.
    col += vec3(0.5, 0.64, 1.0) * exp(-off * 5.0) * 0.14;
    // Now and then the wind takes the snow off the boughs and carries it across.
    float turn = floor(uTime / 11.0), since = fract(uTime / 11.0) * 11.0;
    float gust = smoothstep(0.0, 1.0, since) * (1.0 - smoothstep(2.4, 4.6, since));
    float blown = smoothstep(0.5, 0.85, fbm(vec2(uv.x * 1.4 - uTime * 0.9 + turn * 5.0, uv.y * 5.0 + sin(uv.x * 2.0 + uTime) * 0.2))) * (0.5 + 0.5 * noise(vec2(uv.x * 9.0 - uTime * 3.0, uv.y * 30.0)));
    col = mix(col, vec3(0.74, 0.82, 1.0), blown * gust * 0.5);
    col += vec3(0.8, 0.9, 1.0) * (specks(uv, 6.0, vec2(-uTime * (0.03 + 0.5 * gust), uTime * 0.04), 0.04, 3.0) + specks(uv, 11.0, vec2(-uTime * (0.02 + 0.6 * gust), uTime * 0.05), 0.035, 8.0)) * (0.25 + 0.6 * gust);
  }

#elif SCENE == 19
  o = within(o, 8.4);
  o.y = max(o.y, 0.05);
  {
    float back = atan(d.x, -d.z);
    float zb = 1e5;
    if (down) {
      // Black ice, clear to the water under it: the sky lies in it, cracks run through it, snow has blown across it in streaks.
      float tg = -o.y / d.y, r = length(g.xz), px = uPix * tg;
      vec3 n = normalize(vec3((noise(g.xz * 1.7) - 0.5) * 0.035, 1.0, (noise(g.xz * 1.7 + 9.0) - 0.5) * 0.035));
      vec3 seen = lakeSky(reflect(d, n));
      float graze = pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0);
      vec3 ice = vec3(0.008, 0.028, 0.045) + vec3(0.01, 0.04, 0.05) * fbm(g.xz * 0.5);
      float c1 = lakeCracks(g.xz * 0.42), c2 = lakeCracks(g.xz * 1.5 + 4.0);
      ice += vec3(0.62, 0.9, 0.95) * ((1.0 - smoothstep(0.0, 0.016 + px * 0.5, c1)) * 0.5 + (1.0 - smoothstep(0.0, 0.024 + px * 1.6, c2)) * 0.12);
      ice += vec3(0.2, 0.5, 0.56) * (1.0 - smoothstep(0.0, 0.03 + px * 0.5, lakeCracks((g.xz + normalize(d.xz) * 0.16) * 0.42))) * 0.2;
      // Bubbles caught in it as it froze, one over another.
      vec2 bq = g.xz * 3.0, bc = floor(bq);
      float bub = step(0.9, hash(bc)) * (1.0 - smoothstep(0.0, 0.13, length(fract(bq) - 0.5 - (vec2(hash(bc + 1.0), hash(bc + 2.0)) - 0.5) * 0.5))) * (1.0 - smoothstep(2.0, 9.0, tg));
      ice += vec3(0.5, 0.7, 0.76) * bub * 0.28;
      col = ice + seen * (0.3 + 0.62 * graze);
      float blown = smoothstep(0.56, 0.84, fbm(vec2(g.x * 0.22 + g.z * 0.1, g.z * 0.9 - g.x * 0.3) + 5.0));
      col = mix(col, vec3(0.5, 0.64, 0.74) * (0.8 + 0.2 * noise(g.xz * 9.0)), blown * 0.55);
      col = mix(col, lakeSky(normalize(vec3(d.x, 0.004, d.z))) * 0.9 + vec3(0.03, 0.06, 0.07), smoothstep(40.0, 260.0, tg));
      zb = tg;
      // The lanterns' light on the ice.
      for (int i = 0; i < 5; i++) {
        vec2 at = i == 0 ? vec2(-1.32, -4.6) : i == 1 ? vec2(1.5, -5.8) : i == 2 ? vec2(-3.6, -2.2) : i == 3 ? vec2(3.9, -1.0) : vec2(0.6, 6.4);
        float dl = length(g.xz - at);
        col += vec3(1.0, 0.6, 0.24) * (exp(-dl * dl * 1.6) * 0.42 + exp(-dl * 0.9) * 0.1) * (0.85 + 0.15 * sin(uTime * 6.0 + float(i) * 2.0));
      }
    } else col = lakeSky(d);
    // Lanterns of ice, a candle in each.
    for (int i = 0; i < 5; i++) {
      vec2 at = i == 0 ? vec2(-1.32, -4.6) : i == 1 ? vec2(1.5, -5.8) : i == 2 ? vec2(-3.6, -2.2) : i == 3 ? vec2(3.9, -1.0) : vec2(0.6, 6.4);
      vec3 n, c = vec3(at.x, 0.19, at.y);
      float tb = box(o, d, c, vec3(0.15, 0.19, 0.15), 0.5 + float(i), n);
      float fl = 0.85 + 0.15 * sin(uTime * 6.0 + float(i) * 2.0);
      if (tb > 0.0 && tb < zb) {
        vec3 q = o + d * tb - c;
        // The candle is seen through the ice: brightest where the look passes nearest the middle of the block.
        vec3 toMid = c - o;
        float nearMid = length(toMid - d * dot(toMid, d));
        float heart = exp(-nearMid * nearMid * 90.0);
        float edge = smoothstep(0.11, 0.165, max(abs(q.y), max(abs(q.x), abs(q.z)) * 1.05));
        vec3 ice = mix(vec3(0.24, 0.42, 0.5), vec3(0.6, 0.82, 0.9), edge) * (0.8 + 0.2 * noise(q.xy * 22.0 + q.z * 17.0));
        col = ice * (0.5 + 0.3 * max(0.0, n.y)) + vec3(1.0, 0.6, 0.22) * (0.34 + 1.5 * heart) * fl * (1.0 - 0.6 * edge);
      }
      vec3 to = vec3(at.x, 0.2, at.y) - o;
      float al = dot(to, d), ms = length(to - d * al);
      if (al > 0.0) col += vec3(1.0, 0.58, 0.22) * exp(-ms * ms * 4.0) * 0.22 * fl;
    }
    // A breath of mist low over the ice.
    col = mix(col, vec3(0.12, 0.22, 0.26), exp(-abs(el) * 40.0) * 0.3);
    col += vec3(0.7, 0.95, 0.9) * specks(uv, 7.0, vec2(uTime * 0.012, uTime * 0.01), 0.03, 5.0) * 0.12;
  }

#elif SCENE == 20
  o.xz = clamp(o.xz, -ROOM.xz + 0.4, ROOM.xz - 0.4);
  o.y = clamp(o.y, 0.05, ROOM.y - 0.3);
  {
    float tf = d.y < 0.0 ? -o.y / d.y : 1e5;
    vec3 pf = o + d * tf;
    float flick = 0.84 + 0.16 * sin(uTime * 8.0) * sin(uTime * 4.7 + 1.0);
    if (d.y < 0.0 && abs(pf.x) < ROOM.x && abs(pf.z) < ROOM.z) {
      // Old boards, worn pale where people train. The window lies on them in cold light, the stove in warm.
      float board = floor(pf.x / 0.19);
      float seam = smoothstep(0.08, 0.092, abs(fract(pf.x / 0.19) - 0.5) * 0.19);
      vec3 wood = mix(vec3(0.24, 0.15, 0.085), vec3(0.36, 0.24, 0.14), hash(vec2(board, 3.0))) * (0.8 + 0.3 * noise(vec2(pf.x * 34.0, pf.z * 1.1 + board)));
      wood = mix(wood, wood * 1.25 + 0.03, smoothstep(0.45, 0.75, fbm(pf.xz * 0.6)) * exp(-dot(pf.xz, pf.xz) * 0.04));
      wood *= 1.0 - 0.5 * seam;
      // Chalk, where hands have been.
      wood = mix(wood, vec3(0.7, 0.68, 0.64), smoothstep(0.62, 0.9, fbm(pf.xz * 2.2 + 7.0)) * exp(-pow(length(pf.xz - vec2(-0.2, -5.4)) * 0.6, 2.0)) * 0.35);
      vec3 toSky = normalize(vec3(0.05, 0.95, -1.0));
      vec3 q = pf + toSky * ((-ROOM.z - pf.z) / toSky.z);
      float pane = lights20(vec2(q.x, q.y - 2.75));
      float soft = mix(pane, 0.62, 0.7) * (1.0 - smoothstep(2.2, 2.7, abs(q.x))) * (1.0 - smoothstep(1.2, 1.7, abs(q.y - 2.75)));
      float toStove = length(pf.xz - vec2(1.25, -7.0));
      float graze = pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0);
      vec3 seen = loft(pf + vec3(0.0, 0.002, 0.0), vec3(d.x, -d.y, d.z));
      col = wood * (0.42 + 0.6 * exp(-toStove * 0.32) * flick) + wood * vec3(0.4, 0.56, 1.0) * soft * 0.7 + seen * (0.01 + 0.07 * graze);
      col += vec3(1.0, 0.5, 0.2) * exp(-toStove * 0.7) * 0.2 * flick;
    } else col = loft(o, d);
    col += vec3(1.0, 0.56, 0.24) * pow(max(0.0, dot(d, normalize(vec3(1.25, 0.6, -7.3) - o))), 16.0) * 0.08 * flick;
    col += vec3(0.5, 0.64, 1.0) * pow(max(0.0, dot(d, normalize(vec3(0.0, 2.75, -ROOM.z) - o))), 9.0) * 0.05;
    col += vec3(0.9, 0.9, 1.0) * (specks(uv, 5.0, vec2(uTime * 0.016, uTime * 0.026), 0.05, 1.0) + specks(uv, 9.0, vec2(-uTime * 0.012, uTime * 0.02), 0.04, 5.0)) * 0.1;
  }
`
