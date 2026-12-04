/**
 * Where an athlete arrives from the skill tree's world, as shader text for `backdrop.ts` (VISUALS.md §16).
 *
 * 21 · Sky terrace: a round terrace of stone on the mountain of the world, a gate at its back, two fires, the peak
 *      rising behind and a sea of cloud below.
 *
 * Not a place anyone chooses: it is not in `SCENES`, so it is in no list (`ARRIVALS` in `scenes.ts`). It is where the
 * world's own way into an exercise lands, so that the exercise begins in the world it was chosen in. Painted by rule,
 * as every place is.
 */
export const WORLD_PLACES = /* glsl */ `
#if SCENE == 21
  // The evening the world hangs in: the same sky as the world's own, low down.
  vec3 worldSky(vec3 d) {
    float el = asin(clamp(d.y, -1.0, 1.0));
    vec3 c = mix(vec3(0.95, 0.64, 0.42), vec3(0.54, 0.29, 0.47), smoothstep(-0.02, 0.16, el));
    c = mix(c, vec3(0.14, 0.1, 0.28), smoothstep(0.1, 0.5, el));
    float toSun = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z) + 1e-4), normalize(vec3(-0.5, 0.0, -1.0))));
    c += vec3(1.0, 0.6, 0.3) * pow(toSun, 6.0) * exp(-abs(el) * 9.0) * 0.5;
    c += vec3(1.0, 0.96, 0.9) * starsAt(d, 90.0, 0.12) * smoothstep(0.12, 0.4, el);
    return c;
  }
#endif
`

export const WORLD_PLACES_MAIN = /* glsl */ `
#elif SCENE == 21
  o = within(o, 8.2);
  o.y = max(o.y, 0.05);
  {
    float back = atan(d.x, -d.z);
    col = worldSky(d);
    // Islands adrift far off, each a flat top with rock hanging under it.
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      vec2 q = vec2(back * (2.2 + k) + k * 2.1, el * (9.0 + 4.0 * k) + 0.4 + k);
      vec2 c = floor(q), f = fract(q) - 0.5;
      float w = 0.2 + 0.16 * hash(c + 3.0 + k);
      float under = -f.y / (w * 1.4);
      float body = step(0.0, -f.y + 0.03) * step(abs(f.x), w * (1.0 - clamp(under, 0.0, 1.0))) * step(under, 1.0) * step(0.6, hash(c + 7.0 + k)) * step(-0.02, el);
      col = mix(col, mix(vec3(0.3, 0.2, 0.36), vec3(0.72, 0.46, 0.44), 0.3 + 0.4 * k), body * (0.7 - 0.25 * k));
      col = mix(col, vec3(0.5, 0.66, 0.44), body * step(-0.035, f.y) * 0.5);
    }
    // The peak, close behind: its flank going up out of sight, terraces on it with a light on each.
    float tP = cylinder(o, d, 26.0);
    vec3 pP = o + d * tP;
    float uP = atan(pP.x, -pP.z) * 26.0;
    float flank = 34.0 - abs(uP + 3.0) * 1.15 + 5.0 * noise(vec2(uP * 0.16, 2.0)) + 1.6 * noise(vec2(uP * 0.7, 5.0));
    if (pP.y < flank && abs(uP + 3.0) < 30.0) {
      float ledge = fract((pP.y + 2.0 * noise(vec2(uP * 0.12, 1.0))) / 4.2);
      vec3 rock = mix(vec3(0.2, 0.15, 0.27), vec3(0.5, 0.38, 0.46), noise(vec2(uP * 0.6, pP.y * 0.5)) * 0.6 + 0.4 * smoothstep(0.0, 30.0, pP.y));
      rock = mix(rock, vec3(0.36, 0.5, 0.4), smoothstep(0.86, 0.95, ledge) * 0.8);
      rock *= 0.72 + 0.28 * smoothstep(0.0, 0.12, ledge);
      vec2 lq = vec2(fract(uP / 3.1 + floor(pP.y / 4.2) * 0.37) - 0.5, ledge - 0.97);
      rock += vec3(1.0, 0.72, 0.4) * exp(-dot(lq * vec2(3.1, 4.2), lq * vec2(3.1, 4.2)) * 9.0) * (0.7 + 0.3 * sin(uTime * 2.0 + floor(uP / 3.1)));
      col = mix(rock, col, smoothstep(flank - 1.5, flank, pP.y) * 0.0 + 0.12);
    }
    float zb = 1e5;
    float tg = d.y < 0.0 ? -o.y / d.y : 1e5;
    float r = length(g.xz);
    if (down && r < 9.0) {
      // The terrace: stone in rings, moss in the joints, the evening lying across it.
      float ringN = floor(r / 1.3), blocks = 7.0 + 6.0 * ringN;
      float bl = (atan(g.x, -g.z) / 6.28318 + 0.5) * blocks + 0.5 * mod(ringN, 2.0);
      vec3 stone = mix(vec3(0.3, 0.25, 0.3), vec3(0.47, 0.4, 0.42), hash(vec2(mod(floor(bl), blocks), ringN))) * (0.8 + 0.3 * fbm(g.xz * 2.0));
      float jr = abs(fract(r / 1.3 + 0.5) - 0.5) * 1.3, jt = abs(fract(bl + 0.5) - 0.5) / blocks * 6.28318 * max(r, 0.4);
      float joint = 1.0 - smoothstep(0.014, 0.03 + uPix * tg, min(jr, jt));
      stone = mix(stone, vec3(0.2, 0.3, 0.2), joint * 0.75);
      stone += vec3(1.0, 0.56, 0.3) * pow(1.0 - clamp(-d.y, 0.0, 1.0), 3.0) * 0.16;
      stone *= 0.6 + 0.4 * smoothstep(9.0, 6.5, r);
      col = stone; zb = tg;
    } else if (down) {
      // Beyond its edge, a sea of cloud a long way down, going past slowly.
      float ts = -(o.y + 14.0) / d.y;
      vec3 w = o + d * ts;
      float cl = fbm(w.xz * 0.045 + vec2(uTime * 0.012, 0.0)) * 0.65 + fbm(w.xz * 0.13 - vec2(0.0, uTime * 0.02)) * 0.35;
      vec3 sea = mix(vec3(0.3, 0.19, 0.36), vec3(0.98, 0.7, 0.58), smoothstep(0.3, 0.75, cl));
      col = mix(sea, worldSky(normalize(vec3(d.x, 0.02, d.z))), smoothstep(60.0, 320.0, ts));
    }
    // A gate at the back of the terrace, and a fire either side of the way to it.
    vec3 L = normalize(vec3(-0.5, 0.35, -1.0)), nb;
    for (int i = 0; i < 3; i++) {
      vec3 c = i == 0 ? vec3(-1.7, 1.6, -7.4) : i == 1 ? vec3(1.7, 1.6, -7.4) : vec3(0.0, 3.35, -7.4);
      vec3 h = i == 2 ? vec3(2.25, 0.2, 0.3) : vec3(0.26, 1.6, 0.26);
      float t = box(o, d, c, h, 0.0, nb);
      if (t > 0.0 && t < zb) { zb = t; vec3 p = o + d * t; col = mix(vec3(0.2, 0.15, 0.2), vec3(0.42, 0.34, 0.38), fbm(p.xy * 2.4 + p.z)) * (0.55 + 0.6 * max(0.0, dot(nb, -L))) + vec3(1.0, 0.56, 0.26) * 0.12 * step(p.y, 2.0); }
    }
    for (int i = 0; i < 2; i++) {
      float x = i == 0 ? -2.6 : 2.6;
      rod(o, d, vec3(x, 0.0, -5.2), vec3(x, 1.05, -5.2), 0.07, -L, vec3(0.16, 0.12, 0.14), vec3(1.0, 0.6, 0.3), col, zb);
      vec3 to = vec3(x, 1.32, -5.2) - o;
      float al = dot(to, d);
      vec3 off = to - d * al;
      if (al > 0.0 && al < zb + 1.0) {
        vec3 side = normalize(cross(d, vec3(0.0, 1.0, 0.0)));
        col += fire(vec2(dot(off, side) / -0.5, (0.22 - off.y) / 0.62), float(i) * 3.0) * 0.95;
        col += vec3(1.0, 0.55, 0.22) * exp(-dot(off, off) * 2.2) * 0.3;
      }
    }
    if (down && r < 9.0) for (int i = 0; i < 2; i++) { float dl = length(g.xz - vec2(i == 0 ? -2.6 : 2.6, -5.2)); col += vec3(1.0, 0.5, 0.2) * exp(-dl * dl * 0.5) * 0.16 * (0.85 + 0.15 * sin(uTime * 7.0 + float(i))); }
    col += vec3(1.0, 0.8, 0.6) * (specks(uv, 6.0, vec2(sin(uTime * 0.3) * 0.06, -uTime * 0.05), 0.035, 4.0)) * 0.3;
  }
`
