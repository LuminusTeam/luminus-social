// Epic Waters: eleven sea scenes drawn in the shader. Shoals, dolphins, a whale, breakers,
// diving birds, seals, a reef, jellyfish, the deep with sharks, mantas and a lagoon with
// waterfalls. The animals are silhouettes in light and water, not a nature film.
// Added for vretasound.com (Mattias Seger, 2026-12-24); not part of Anders Bjarby's
// Patchwerk as published. Written to CONTRACT.md.
// Direction, Ideas, text and design by MS, editing and generation by AI

export const SCENES = ['Shoal', 'Dolphins', 'Whale', 'Breakers', 'Diving birds', 'Seals', 'Reef', 'Jellyfish', 'Deep', 'Mantas', 'Lagoon'];

const GLSL = `
// smoothstep is undefined when its edges come in falling order; this one takes them either way
float ew_ss(float a, float b, float x) { return a < b ? smoothstep(a, b, x) : 1.0 - smoothstep(b, a, x); }
// t is the scene clock (Swim), w the slower water clock
float ew_t, ew_w;

// A body seen from the side, heading +x, len long. thick is the belly, wag the tail's swing,
// fluke the height of the tail fin and dorsal the height of the back fin (0: none).
float ew_swimmer(vec2 p, float len, float thick, float wag, float ph, float fluke, float dorsal) {
  float x = p.x / len;                              // -0.5 tail .. 0.5 nose
  float tailw = ew_ss(0.35, -0.5, x);
  p.y += sin(x * 5.0 - ph) * wag * len * tailw;
  float prof = pow(max(0.0, 1.0 - pow(abs(x * 2.0 + 0.16), 2.1)), 0.62) * ew_ss(-0.52, -0.3, x) * 1.0;
  prof = max(prof, 0.16 * ew_ss(-0.5, -0.36, x) * step(x, 0.0));
  float d = abs(p.y) - thick * len * prof;
  d = max(d, abs(x) - 0.5);
  // tail fin: a fork at the tail end
  float back = clamp((-0.4 - x) / 0.16, 0.0, 1.0);          // 0 where the fin starts, 1 at its tips
  float hy = fluke * 0.15 * back;
  float notch = fluke * 0.07 * ew_ss(0.55, 1.0, back);
  float tf = max(max(abs(p.y) / len - hy, notch - abs(p.y) / len), max(-0.56 - x, x + 0.4));
  d = min(d, tf * len);
  // back fin
  if (dorsal > 0.0) {
    vec2 f = vec2(x - 0.02, p.y / len - thick * 0.8);
    float df = max(f.y - dorsal * (0.09 - abs(f.x + 0.03)) * 2.2, -f.y - 0.05);
    df = max(df, -f.x - 0.1);
    d = min(d, df * len);
  }
  return d;
}
float ew_fill(float d, float soft) { return 1.0 - ew_ss(-soft, soft, d); }

// light from above: slanted shafts that drift
float ew_rays(vec2 p, float amount) {
  float a = p.x * 3.0 + p.y * 1.1;
  float r = snoise(vec3(a, ew_w * 0.35, 1.0)) * 0.6 + snoise(vec3(a * 2.7, ew_w * 0.5, 4.0)) * 0.4;
  return pow(max(0.0, r), 1.6) * ew_ss(-0.55, 0.5, p.y) * amount;
}
// what drifts in the water
float ew_snow(vec2 p, float n) {
  float s = 0.0;
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    vec2 g = p * (14.0 + fi * 9.0) + vec2(ew_w * 0.3, ew_w * (0.25 + fi * 0.2));
    vec2 id = floor(g);
    vec2 r = hash22(id + fi * 17.0);
    if (r.x < n) s += ew_ss(0.12, 0.0, length(fract(g) - 0.5 - (r - 0.5) * 0.6)) * (0.4 + 0.6 * r.y);
  }
  return s;
}
// the water column: dark below, light above
vec3 ew_column(vec2 p, float depth, float light) {
  float up = ew_ss(-0.6, 0.6, p.y);
  vec3 c = mix(p_colorA * (0.5 - 0.3 * depth), mix(p_colorA, p_colorB, 0.55 - 0.3 * depth), up);
  c += p_colorB * ew_rays(p, 0.5 * light * (1.0 - 0.5 * depth));
  return c;
}
float ew_surface(float x, float amp) {
  return sin(x * 3.1 + ew_w * 1.3) * 0.5 * amp + sin(x * 7.3 - ew_w * 1.9) * 0.22 * amp + sin(x * 13.0 + ew_w * 2.6) * 0.08 * amp;
}
vec3 ew_sky(vec2 p) {
  vec3 c = mix(mix(p_colorB, vec3(1.0), 0.25), mix(p_colorA, p_colorB, 0.45), ew_ss(-0.1, 0.55, p.y));
  float sun = length(p - vec2(0.42, 0.3));
  return c + mix(p_colorB, vec3(1.0), 0.6) * (exp(-sun * 9.0) * 0.6 + exp(-sun * 2.5) * 0.18) * p_light;
}
// many small fish: one to a cell, the cells sliding by
vec4 ew_fishfield(vec2 p, float size, float speed, float amount, float seed) {
  vec2 g = p / size;
  g.x -= ew_t * speed;
  g.y += hash11(floor(g.x) + seed) * 0.9;                   // no rows: every column sits at its own height
  vec2 id = floor(g);
  vec3 r = hash32(id + seed);
  if (r.x > amount) return vec4(0.0);
  vec2 c = fract(g) - 0.5 - (r.xy - 0.5) * 0.45;
  c.y += sin(ew_t * 1.3 + r.z * TAU) * 0.08;
  float d = ew_swimmer(c, 0.5 + r.z * 0.25, 0.3, 0.1, ew_t * 9.0 + r.y * TAU, 1.0, 0.0);
  return vec4(r, ew_fill(d, 0.03));
}

vec4 render(vec2 uv) {
  vec2 p = centered(uv);
  ew_t = p_swim_t;
  ew_w = u_time * 0.8;                 // never times a knob: a moving Swell would make the water jump (CONTRACT.md)
  int scene = p_scene;
  float beat = p_pulse;
  vec3 col;

  if (scene == 0) {            // ── a shoal turning in open water
    col = ew_column(p, p_depth, p_light);
    vec2 centre = vec2(sin(ew_t * 0.23) * 0.35, sin(ew_t * 0.31) * 0.14);
    vec2 q = p - centre;
    float ang = sin(ew_t * 0.2) * 0.5;
    q = rot2(ang) * q;
    float blob = length(q * vec2(0.7, 1.5)) + snoise(vec3(q * 2.0, ew_t * 0.25)) * 0.13 - beat * 0.04;
    float inside = ew_ss(0.42 + p_life * 0.25, 0.2, blob);
    vec2 bend = vec2(0.0, sin(q.x * 5.0 + ew_t * 1.4) * 0.035);
    vec4 a = ew_fishfield(q + bend, 0.07, 0.6, 0.9, 1.0);
    vec4 b = ew_fishfield(q * 1.35 + bend + 3.3, 0.07, 0.75, 0.8, 9.0);
    float glint = pow(max(0.0, sin(a.z * 40.0 + ew_t * 3.0 + q.x * 6.0)), 6.0);
    col = mix(col, p_colorA * 0.25, b.w * inside * 0.55);
    col = mix(col, mix(p_colorA * 0.4, p_colorB, 0.35 + glint * 0.65), a.w * inside);
  } else if (scene == 1) {     // ── dolphins riding the surface
    float sy = 0.02 + ew_surface(p.x, 0.05 + p_swell * 0.08);
    float under = ew_ss(0.004, -0.004, p.y - sy);
    col = mix(ew_sky(p), ew_column(vec2(p.x, p.y - sy + 0.3), p_depth * 0.6, p_light), under);
    float body = 0.0, splash = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      if (fi > 0.5 + p_life * 3.5) break;
      float ph = ew_t * 0.55 + fi * 1.9;
      float k = fract(ph / TAU * 1.0 + fi * 0.13);
      float x0 = (fract(fi * 0.37 + ew_t * 0.045 * (1.0 + fi * 0.2)) - 0.5) * 2.4 * u_aspect * 0.6;
      float arc = sin(k * TAU);
      vec2 c = vec2(x0 + k * 0.5 - 0.25, sy + arc * (0.13 + 0.03 * fi) - 0.03);
      float slope = cos(k * TAU) * 0.9;
      vec2 l = rot2(-atan(slope * 0.6)) * (p - c);
      float d = ew_swimmer(l, 0.3 - fi * 0.02, 0.15, 0.05, ew_t * 5.0 + fi, 0.8, 0.9);
      body = max(body, ew_fill(d, 0.003));
      float k1 = (k - 0.5) * 9.0, k2 = k * 9.0, k3 = (k - 1.0) * 9.0;
      float hit = exp(-k1 * k1) + exp(-k2 * k2) + exp(-k3 * k3);
      splash += hit * ew_ss(0.09, 0.0, length((p - vec2(c.x, sy + 0.02)) * vec2(1.0, 2.2))) * (0.6 + 0.4 * snoise(vec3(p * 60.0, ew_w * 4.0)));
    }
    vec3 skin = mix(p_colorA * 0.35, p_colorA * 0.12, under);
    col = mix(col, skin, body);
    col += mix(p_colorB, vec3(1.0), 0.6) * splash * 0.8;
    col += mix(p_colorB, vec3(1.0), 0.5) * ew_ss(0.012, 0.0, abs(p.y - sy)) * 0.5;
  } else if (scene == 2) {     // ── a whale rolling slowly through the light
    col = ew_column(p, p_depth, p_light);
    float roll = sin(ew_t * 0.22);
    vec2 c = vec2(sin(ew_t * 0.07) * 0.25, sin(ew_t * 0.11) * 0.08 - 0.02);
    vec2 l = rot2(roll * 0.35) * (p - c);
    float len = 0.95 + p_life * 0.3;
    float d = ew_swimmer(l, len, 0.14 + 0.03 * roll, 0.035, ew_t * 0.9, 0.35 + 0.5 * abs(roll), 0.12);
    // the long flipper swings as it rolls
    vec2 f = rot2(-1.0 - roll * 0.6) * (l - vec2(len * 0.16, -len * 0.06));
    float fl = max(abs(f.y) - 0.03 * ew_ss(0.2, 0.0, f.x) * ew_ss(-0.02, 0.05, f.x), max(-f.x, f.x - 0.2));
    d = min(d, fl);
    float m = ew_fill(d, 0.004);
    float belly = ew_ss(-0.02, -0.12, l.y - roll * 0.06);
    vec3 skin = mix(p_colorA * 0.2, mix(p_colorA, p_colorB, 0.45), belly * 0.5);
    skin += p_colorB * pow(max(0.0, snoise(vec3(l * vec2(5.0, 14.0), ew_w * 0.6))), 2.0) * 0.25 * ew_ss(-0.05, 0.1, l.y);
    col = mix(col, skin, m);
    col += p_colorB * ew_snow(p + vec2(0.0, ew_t * 0.05), 0.25 + p_life * 0.3) * 0.35;
  } else if (scene == 3) {     // ── breakers: rows of swell, the near ones curling over
    col = ew_sky(p);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float near = fi / 5.0;
      float base = 0.12 - near * 0.52;
      float amp = (0.03 + near * 0.11) * (0.4 + p_swell * 1.2) * (1.0 + beat * 0.25);
      float x = p.x * (2.2 - near * 1.1) + fi * 1.7;
      float ph = x - ew_w * (0.35 + near * 0.5);
      float h = base + (pow(0.5 + 0.5 * sin(ph), 2.2) - 0.3) * amp * 2.0 + snoise(vec3(x * 2.0, ew_w * 0.3, fi)) * amp * 0.35;
      float m = ew_ss(0.004, -0.004, p.y - h);
      float crest = ew_ss(0.55, 1.0, 0.5 + 0.5 * sin(ph - 0.35));
      float foam = crest * ew_ss(0.06 + near * 0.05, 0.0, h - p.y) * (0.55 + 0.45 * snoise(vec3(p * vec2(30.0, 60.0), ew_w * 2.0 + fi)));
      float spray = crest * near * ew_ss(0.1, 0.0, p.y - h) * step(h, p.y) * pow(max(0.0, snoise(vec3(p * 45.0 + vec2(0.0, -ew_w * 2.0), fi))), 2.0);
      vec3 water = mix(mix(p_colorA, p_colorB, 0.5 - near * 0.3), p_colorA * 0.35, ew_ss(0.0, 0.3, h - p.y));
      water += p_colorB * pow(max(0.0, snoise(vec3(p.x * 9.0 - ew_w, (h - p.y) * 30.0, fi))), 3.0) * 0.25;
      col = mix(col, water, m);
      col = mix(col, mix(p_colorB, vec3(1.0), 0.7), clamp(foam * m * 1.2, 0.0, 1.0));
      col += mix(p_colorB, vec3(1.0), 0.7) * spray * 0.8;
    }
  } else if (scene == 4) {     // ── birds wheeling, folding their wings and going in
    float sy = -0.12 + ew_surface(p.x, 0.03 + p_swell * 0.05);
    float under = ew_ss(0.004, -0.004, p.y - sy);
    col = mix(ew_sky(p), ew_column(vec2(p.x, p.y - sy + 0.25), p_depth * 0.7, p_light), under);
    float ink = 0.0, white = 0.0;
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      if (fi > 1.5 + p_life * 5.5) break;
      vec2 r = hash22(vec2(fi, 7.0));
      float k = fract(ew_t * (0.09 + r.x * 0.05) + r.y);
      vec2 c;
      float fold = 0.0;
      if (k < 0.62) {            // wheeling
        float a = k * TAU * 1.6 + fi;
        c = vec2(cos(a) * (0.3 + r.x * 0.35), 0.28 + sin(a * 1.3) * 0.08 + r.y * 0.1);
      } else {                   // the dive
        float dk = (k - 0.62) / 0.38;
        float a0 = 0.62 * TAU * 1.6 + fi;
        vec2 from = vec2(cos(a0) * (0.3 + r.x * 0.35), 0.28 + sin(a0 * 1.3) * 0.08 + r.y * 0.1);
        c = from + vec2(0.12 * dk, -(from.y - sy + 0.3) * dk * dk);
        fold = ew_ss(0.0, 0.3, dk);
        float hitk = (from.y - sy) / (from.y - sy + 0.3);
        float since = dk * dk - hitk;
        if (since > 0.0) {
          vec2 e = p - vec2(from.x + 0.12 * sqrt(hitk), sy);
          white += ew_ss(0.05, 0.0, abs(length(e * vec2(1.0, 3.0)) - since * 0.5)) * exp(-since * 9.0) * step(sy - 0.01, p.y + 0.02);
          white += ew_ss(0.02, 0.0, abs(e.x - 0.04 * since)) * step(p.y, sy) * step(c.y, p.y) * 0.5 * (0.5 + 0.5 * snoise(vec3(p * 80.0, ew_w)));
        }
      }
      vec2 l = p - c;
      float flap = sin(ew_t * 6.0 + fi * 2.0) * (1.0 - fold);
      float wing = abs(l.y - abs(l.x) * (0.35 * flap + 0.1) - fold * abs(l.x) * 2.5) - 0.004;
      float span = 0.045 * (1.0 - fold * 0.7);
      ink = max(ink, ew_fill(max(wing, abs(l.x) - span), 0.002) * step(sy, c.y + 0.02) + ew_fill(length(l * vec2(1.0, 0.35)) - 0.006, 0.002));
    }
    col = mix(col, p_colorA * 0.12, clamp(ink, 0.0, 1.0));
    col += mix(p_colorB, vec3(1.0), 0.7) * white;
    col += mix(p_colorB, vec3(1.0), 0.5) * ew_ss(0.01, 0.0, abs(p.y - sy)) * 0.4;
  } else if (scene == 5) {     // ── seals looping under the surface
    col = ew_column(p, p_depth * 0.7, p_light);
    float top = 0.36 + ew_surface(p.x, 0.02 + p_swell * 0.03);
    col += p_colorB * exp(-abs(top - p.y) * 26.0) * 0.5 * (0.6 + 0.4 * snoise(vec3(p.x * 9.0, ew_w, 0.0)));
    col += p_colorB * ew_ss(top, top + 0.03, p.y) * 0.3;
    float body = 0.0;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      if (fi > 0.5 + p_life * 3.5) break;
      float ph = ew_t * (0.5 + fi * 0.13) + fi * 2.1;
      vec2 c = vec2(sin(ph * 0.7 + fi) * 0.5 * u_aspect * 0.55, sin(ph * 1.1) * 0.2 + cos(ph * 0.5 + fi) * 0.08);
      vec2 vel = vec2(cos(ph * 0.7 + fi) * 0.7 * 0.5, cos(ph * 1.1) * 1.1 * 0.2 - sin(ph * 0.5 + fi) * 0.04);
      vec2 l = rot2(-atan(vel.y, vel.x)) * (p - c);
      float d = ew_swimmer(l, 0.24 + fi * 0.015, 0.21, 0.07, ew_t * 4.0 + fi, 0.7, 0.0);
      vec2 f = rot2(0.9) * (l - vec2(0.035, -0.02));
      d = min(d, max(abs(f.y) - 0.008, max(-f.x, f.x - 0.05)));
      body = max(body, ew_fill(d, 0.003));
    }
    col = mix(col, p_colorA * 0.14, body);
    col += p_colorB * ew_snow(p, 0.2) * 0.3;
  } else if (scene == 6) {     // ── a reef: coral swaying, bright fish over it
    col = ew_column(p, p_depth * 0.5, p_light);
    float sway = sin(ew_w * 0.9 + p.x * 3.0) * (0.02 + p_swell * 0.04);
    float ground = -0.33 + snoise(vec3(p.x * 1.3, 2.0, 0.0)) * 0.06;
    for (int i = 0; i < 3; i++) {    // three rows of coral, far to near
      float fi = float(i);
      float lift = ew_ss(ground, ground + 0.5, p.y);
      vec2 q = vec2(p.x + sway * lift * (1.0 + fi) + fi * 3.1, p.y);
      float cellw = 0.16 + fi * 0.05;
      float id = floor(q.x / cellw);
      vec3 r = hash32(vec2(id, fi + 3.0));
      float lx = (fract(q.x / cellw) - 0.5) * cellw;
      float hgt = (0.1 + r.x * 0.2) * (0.7 + fi * 0.3);
      float y = q.y - (ground - fi * 0.05);
      float shape;
      if (r.y < 0.4) {               // branching: forks that widen
        float br = abs(abs(lx) - y * 0.35) - 0.012 - 0.01 * sin(y * 60.0);
        shape = max(min(br, abs(lx) - 0.012), y - hgt);
      } else if (r.y < 0.75) {       // a dome
        shape = length(vec2(lx, y - hgt * 0.25) * vec2(1.0, 1.4)) - cellw * 0.42 + snoise(vec3(q * 40.0, fi)) * 0.008;
      } else {                       // fronds
        shape = max(abs(lx + sin(y * 25.0 + ew_w * 2.0 + id) * 0.012 * lift * 6.0) - 0.009 * (1.0 - y / hgt), y - hgt);
      }
      shape = max(shape, -y - 0.05);
      vec3 cc = hsv2rgb(vec3(fract(rgb2hsv(p_colorC).x + (r.z - 0.5) * 0.35), 0.75, 0.55 + 0.4 * fi / 2.0));
      cc *= 0.5 + 0.5 * ew_ss(0.0, hgt, y);
      col = mix(col, cc, ew_fill(shape, 0.003));
    }
    col = mix(col, p_colorA * 0.2, ew_ss(0.01, -0.01, p.y - ground + 0.1));
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      vec2 q = p * (1.0 + fi * 0.4) + vec2(0.0, sin(ew_t * 0.7 + p.x * 4.0) * 0.02);
      if (i == 1) q.x = -q.x;
      vec4 f = ew_fishfield(q, 0.12, 0.3 + fi * 0.2, 0.1 + p_life * 0.3, 20.0 + fi * 9.0);
      vec3 fc = hsv2rgb(vec3(fract(rgb2hsv(p_colorC).x + (f.z - 0.5) * 0.3 + 0.45 * fi), 0.7, 1.0));
      fc = mix(fc, vec3(1.0), 0.3 * step(0.5, fract(f.y * 7.0)));
      float near = ew_ss(ground + 0.02, ground + 0.12, p.y) * ew_ss(0.42, 0.05, p.y);
      col = mix(col, fc, f.w * near);
    }
  } else if (scene == 7) {     // ── jellyfish pulsing upward
    col = ew_column(p, 0.5 + p_depth * 0.5, p_light * 0.6);
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      if (fi > 1.5 + p_life * 5.5) break;
      vec3 r = hash32(vec2(fi, 11.0));
      float size = 0.07 + r.x * 0.08;
      float beatk = ew_t * (1.1 + r.y * 0.5) + fi * 1.7;
      float sq = 0.5 + 0.5 * sin(beatk);                    // 0 open … 1 squeezed
      sq = mix(sq, 1.0, beat * 0.6);
      float rise = fract(ew_t * (0.03 + r.z * 0.02) + r.y + 0.02 * sin(beatk - 1.2));
      vec2 c = vec2((r.x - 0.5) * 1.5 * u_aspect * 0.6 + sin(ew_t * 0.2 + fi) * 0.05, rise * 1.5 - 0.75);
      vec2 l = (p - c) / size;
      float wide = 1.0 - 0.28 * sq, tall = 0.75 + 0.3 * sq;
      float bell = length(vec2(l.x / wide, max(l.y, 0.0) / tall)) - 1.0;
      bell = max(bell, -l.y - 0.12);
      float inner = length(vec2(l.x / (wide * 0.8), (l.y + 0.25) / (tall * 0.8))) - 1.0;
      float rim = max(bell, -inner);
      float glow = exp(-max(bell, 0.0) * 4.0) * 0.35 + ew_fill(bell * size, 0.004) * 0.35 + ew_fill(rim * size, 0.004) * 0.5;
      float tent = 0.0;
      for (int j = 0; j < 5; j++) {
        float fj = float(j) - 2.0;
        float tx = fj * 0.36 * wide + sin(l.y * 3.0 + ew_t * 2.0 + fj + fi) * 0.14 * ew_ss(0.0, -2.5, l.y);
        tent += ew_ss(0.05, 0.0, abs(l.x - tx)) * ew_ss(-2.6 - r.x, -1.0, l.y) * step(l.y, -0.05);
      }
      vec3 jc = mix(p_colorB, hsv2rgb(vec3(fract(rgb2hsv(p_colorC).x + r.z * 0.25), 0.55, 1.0)), 0.6);
      col += jc * (glow + tent * 0.3) * (0.55 + 0.45 * r.y);
    }
    col += p_colorB * ew_snow(p, 0.3) * 0.25;
  } else if (scene == 8) {     // ── the deep: shards of light from far above, and sharks
    vec2 pd = p;
    col = p_colorA * (0.42 - 0.2 * p_depth) + mix(p_colorA, p_colorB, 0.3) * ew_ss(-0.4, 0.7, p.y) * 0.35;
    float a = pd.x * 5.0 + pd.y * 0.9;
    float sh = pow(max(0.0, snoise(vec3(a, ew_w * 0.2, 2.0)) * 0.6 + snoise(vec3(a * 3.1, ew_w * 0.3, 6.0)) * 0.4), 2.4);
    col += p_colorB * sh * ew_ss(-0.5, 0.5, p.y) * (0.35 + 0.5 * p_light);
    float body = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      if (fi > 0.5 + p_life * 2.5) break;
      float ph = ew_t * (0.22 + fi * 0.05) + fi * 2.3;
      float dirx = cos(ph) > 0.0 ? 1.0 : -1.0;
      vec2 c = vec2(sin(ph) * 0.55 * u_aspect * 0.6, -0.08 + fi * 0.13 + sin(ph * 1.7) * 0.05);
      vec2 l = p - c; l.x *= dirx;
      l = rot2(-cos(ph * 1.7) * 0.12) * l;
      float d = ew_swimmer(l, 0.34 - fi * 0.06, 0.15, 0.06, ew_t * 2.6 + fi, 1.3, 1.5);
      vec2 f = rot2(0.7) * (l - vec2(0.06, -0.015) * (1.0 - fi * 0.15));
      d = min(d, max(abs(f.y) - 0.012 * ew_ss(0.09, 0.0, f.x), max(-f.x, f.x - 0.09)));
      body = max(body, ew_fill(d, 0.003) * (1.0 - fi * 0.22));
    }
    col = mix(col, p_colorA * 0.04, body);
    col += p_colorB * ew_snow(p, 0.5) * 0.3;
  } else if (scene == 9) {     // ── mantas sailing overhead
    col = ew_column(p, p_depth * 0.6, p_light);
    col += p_colorB * ew_ss(0.2, 0.6, p.y) * 0.2;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      if (fi > 0.5 + p_life * 3.5) break;
      vec3 r = hash32(vec2(fi, 23.0));
      float size = 0.2 + r.x * 0.14;
      float k = fract(ew_t * (0.035 + r.y * 0.02) + r.z);
      vec2 c = vec2((k - 0.5) * 2.6 * u_aspect * 0.62, (r.x - 0.5) * 0.6 + sin(k * TAU + fi) * 0.08);
      vec2 l = rot2(-0.12 + sin(k * TAU + fi) * 0.1) * (p - c) / size;
      float flap = sin(ew_t * 1.6 + fi * 2.0);
      float span = 1.0 - 0.2 * (0.5 + 0.5 * flap);
      float ax = abs(l.y) / span;                     // wings spread along y, the animal heads +x
      float front = 0.32 - ax * 0.42 - ax * ax * 0.3;
      float back = -0.3 + ax * 0.55;
      float wing = max(max(l.x - front, back - l.x), ax - 1.0);
      float horns = max(abs(abs(l.y) - 0.1) - 0.035, max(l.x - 0.46, 0.25 - l.x));
      float tail = max(abs(l.y + sin(l.x * 6.0 + ew_t * 2.0) * 0.02) - 0.012, max(l.x + 0.25, -l.x - 1.1));
      float m = ew_fill(min(min(wing, horns), tail) * size, 0.004);
      float shade = 0.5 + 0.5 * flap * sign(l.y) * ew_ss(0.2, 1.0, ax);
      vec3 skin = mix(p_colorA * 0.1, p_colorA * 0.3, shade * 0.6);
      skin = mix(skin, mix(p_colorB, vec3(1.0), 0.3) * 0.7, ew_ss(0.35, 0.0, ax) * ew_ss(-0.25, 0.1, l.x) * 0.35);
      col = mix(col, skin, m);
    }
    col += p_colorB * ew_snow(p, 0.25) * 0.3;
  } else {                     // ── a lagoon, cliffs, and the falls coming down into it
    col = ew_sky(p);
    float pool = -0.2;
    float cliffL = -0.32 * u_aspect + snoise(vec3(p.y * 3.0, 1.0, 0.0)) * 0.05 + (p.y - pool) * 0.25;
    float cliffR = 0.36 * u_aspect + snoise(vec3(p.y * 3.0, 5.0, 0.0)) * 0.05 - (p.y - pool) * 0.2;
    float top = 0.22 + snoise(vec3(p.x * 2.0, 3.0, 0.0)) * 0.05;
    float rock = max(step(p.x, cliffL), step(cliffR, p.x)) * step(pool, p.y);
    float back = step(p.y, top) * step(pool, p.y) * (1.0 - rock);
    vec3 stone = mix(p_colorA * 0.12, p_colorA * 0.3, snoise(vec3(p * vec2(8.0, 3.0), 2.0)) * 0.5 + 0.5);
    vec3 leaf = mix(p_colorA, vec3(0.2, 0.5, 0.26), 0.65);
    vec3 green = mix(stone, leaf * (0.5 + 0.3 * snoise(vec3(p * 24.0, 4.0))), ew_ss(0.1, 0.6, snoise(vec3(p * 6.0, 9.0)) + (p.y - pool) * 0.6));
    col = mix(col, mix(stone, green, 0.5) * 0.8, back);
    col = mix(col, green, rock);
    float falls = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      if (fi > 0.5 + p_life * 2.5) break;
      float cx = (fi - 1.0) * 0.17 * u_aspect + 0.02;
      float wdt = 0.035 + 0.02 * fract(fi * 0.37) + p_swell * 0.02;
      float inside = ew_ss(wdt, wdt * 0.6, abs(p.x - cx)) * step(pool, p.y) * step(p.y, top - 0.02 - fi * 0.03);
      float streak = snoise(vec3((p.x - cx) * 70.0, p.y * 5.0 + ew_w * (2.5 + fi * 0.4), fi)) * 0.5 + 0.5;
      falls = max(falls, inside * (0.55 + 0.45 * streak));
      float mist = exp(-length((p - vec2(cx, pool + 0.02)) * vec2(3.5, 6.0)) * 3.0) * (0.6 + 0.4 * snoise(vec3(p * 10.0 + vec2(0.0, -ew_w), fi)));
      falls = max(falls, mist * 0.8);
    }
    falls *= 1.0 - rock * 0.9;
    col = mix(col, mix(p_colorB, vec3(1.0), 0.75), clamp(falls, 0.0, 1.0));
    if (p.y < pool) {
      float dpt = pool - p.y;
      vec2 rp = vec2(p.x + snoise(vec3(p.x * 6.0, dpt * 30.0 - ew_w, 0.0)) * 0.02 * (0.5 + p_swell), pool + dpt);
      vec3 water = mix(mix(p_colorB, p_colorA, 0.3), p_colorA * 0.7, ew_ss(0.0, 0.3, dpt) * (0.5 + 0.5 * p_depth));
      float ring = 0.0;
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        vec2 e = (p - vec2((fi - 1.0) * 0.17 * u_aspect + 0.02, pool)) * vec2(1.0, 3.2);
        ring += sin(length(e) * 60.0 - ew_w * 5.0) * exp(-length(e) * 5.0);
      }
      water += p_colorB * ring * 0.18 + mix(p_colorB, vec3(1.0), 0.5) * ew_ss(0.3, 0.0, abs(rp.x - 0.02)) * exp(-dpt * 5.0) * 0.25;
      col = water;
    }
  }
  col *= 1.0 + beat * 0.08;
  return vec4(max(col, 0.0), 1.0);
}`;

export default [
  {
    type: 'epic-waters',
    title: 'Epic Waters',
    category: 'element',
    description: 'Eleven sea scenes: a shoal, dolphins, a whale, breakers, diving birds, seals, a reef, jellyfish, the deep with sharks, mantas, a lagoon with waterfalls',
    tags: ['element', 'water', 'vatten', 'sea', 'ocean', 'fish', 'dolphin', 'whale', 'wave', 'bird', 'seal', 'coral', 'reef', 'jellyfish', 'shark', 'manta', 'waterfall', 'lagoon', 'nature'],
    params: [
      { name: 'scene', label: 'Scene', type: 'select', options: SCENES, default: 0 },
      { name: 'life', label: 'Life', min: 0, max: 1, default: 0.6 },
      { name: 'swim', label: 'Swim', min: -2, max: 2, default: 1, integrate: true },
      { name: 'swell', label: 'Swell', min: 0, max: 1, default: 0.4 },
      { name: 'light', label: 'Light', min: 0, max: 1, default: 0.6 },
      { name: 'depth', label: 'Depth', min: 0, max: 1, default: 0.4 },
      { name: 'pulse', label: 'Pulse', min: 0, max: 1, default: 0 },
      { name: 'colorA', label: 'Deep', type: 'color', default: '#0a3550' },
      { name: 'colorB', label: 'Light', type: 'color', default: '#8fe3e8' },
      { name: 'colorC', label: 'Colour', type: 'color', default: '#ff7a59' },
    ],
    glsl: GLSL,
  },
];
