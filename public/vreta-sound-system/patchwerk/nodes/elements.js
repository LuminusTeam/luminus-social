// Elements: fire, water, earth and air. Four generators, each with the knobs its element
// asks for, written to CONTRACT.md like every other node. Added for vretasound.com
// (Mattias Seger, 2026-12-24); not part of Anders Bjarby's Patchwerk as published.
// Direction, Ideas, text and design by MS, editing and generation by AI
//
// colorA is the element's body and colorB its light, so a patch can dress them in its own
// palette. Fire, and nothing else here, is a layer (alpha 0 where there is no flame).
// Nothing in this file flashes: flare and the three triggers (drop, quake, gust) swell and fade.

const SS = `
// smoothstep is undefined when its edges come in falling order; this one takes them either way
float el_ss(float a, float b, float x) { return a < b ? smoothstep(a, b, x) : 1.0 - smoothstep(b, a, x); }
`;

// F1, the distance to the nearest cell edge, and a number per cell
const VORONOI = `
vec3 el_voronoi(vec2 x) {
  vec2 n = floor(x), f = fract(x);
  vec2 mg = vec2(0.0), mr = vec2(0.0);
  float md = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 r = g + hash22(n + g) - f;
    float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  float ed = 8.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(float(i), float(j));
    vec2 r = g + hash22(n + g) - f;
    if (dot(mr - r, mr - r) > 0.00001) ed = min(ed, dot(0.5 * (mr + r), normalize(r - mr)));
  }
  return vec3(sqrt(md), ed, hash12(n + mg));
}`;

export default [
  {
    type: 'fire',
    title: 'Fire',
    category: 'element',
    description: 'Flames: how high, how hot, how the wind leans them, and the embers they throw',
    tags: ['element', 'eld', 'flame', 'ember', 'bonfire', 'heat', 'glow'],
    params: [
      { name: 'height', label: 'Flame height', min: 0.05, max: 1.2, default: 0.55 },
      { name: 'heat', label: 'Heat', min: 0, max: 1, default: 0.5 },
      { name: 'spread', label: 'Spread', min: 0, max: 1, default: 0.6 },
      { name: 'wind', label: 'Wind', min: -1, max: 1, default: 0 },
      { name: 'turbulence', label: 'Turbulence', min: 0, max: 1, default: 0.45 },
      { name: 'embers', label: 'Embers', min: 0, max: 1, default: 0.35 },
      { name: 'coals', label: 'Bed of coals', min: 0, max: 1, default: 0.4 },
      { name: 'flare', label: 'Flare', min: 0, max: 1, default: 0 },
      { name: 'speed', label: 'Speed', min: -2, max: 2, default: 0.5, integrate: true },
      { name: 'colorA', label: 'Core', type: 'color', default: '#ffd27a' },
      { name: 'colorB', label: 'Flame', type: 'color', default: '#e0531c' },
    ],
    glsl: `${SS}
vec4 render(vec2 uv) {
  vec2 p = centered(uv);
  float y = uv.y;
  float t = p_speed_t;
  float lean = p_wind * 0.55 * y * y;
  float x = p.x - lean;
  vec2 q = vec2(x * (2.2 + p_turbulence * 3.0), y * 2.1 - t * 1.5);
  float n1 = fbm(vec3(q, t * 0.35), 5) * 0.5 + 0.5;
  float n2 = fbm(vec3(q * 2.3 + 7.1, t * 0.6), 3) * 0.5 + 0.5;
  float n = mix(n1, n1 * 0.55 + n2 * 0.45, p_turbulence);
  float h = max(0.03, p_height + p_flare * 0.3);
  float half_w = mix(0.12, 0.62 * u_aspect, p_spread);
  float side = 1.0 - el_ss(half_w * 0.55, half_w + 0.08, abs(x) + y * 0.12 * (1.0 - p_spread));
  float f = clamp((n * 1.3 + 0.22 - y / h) * side, 0.0, 1.0);
  f = el_ss(0.0, 0.62, f);
  vec3 white = mix(p_colorA, vec3(1.0), 0.65);
  vec3 col = mix(p_colorB * 0.45, p_colorB, el_ss(0.0, 0.35, f));
  col = mix(col, p_colorA, el_ss(0.3, 0.75, f));
  // the core only whitens where the flame is deep, and the noise keeps tongues in it
  float deep = clamp((n * 1.3 + 0.22 - y / h) * side - 0.62, 0.0, 1.0);
  col = mix(col, white, el_ss(0.1, 0.9, deep) * (0.15 + 0.6 * p_heat));
  col *= (0.6 + 0.55 * p_heat) * (0.72 + 0.4 * n2);

  // embers: three sheets of sparks, each cell holds one or none
  float em = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec2 g = vec2(x * (7.0 + fi * 3.0) + fi * 13.7, y * (5.0 + fi * 2.0) - t * (0.9 + fi * 0.35));
    vec2 id = floor(g);
    vec2 r = hash22(id + fi * 31.0);
    if (r.x < p_embers * 0.8) {
      vec2 c = fract(g) - 0.5 - (r - 0.5) * 0.6;
      c.x += sin(t * 2.0 + r.y * TAU) * 0.12;
      em += el_ss(0.035 + r.y * 0.05, 0.0, length(c)) * (1.0 - el_ss(h * 0.4, h * 1.6 + 0.3, y));
    }
  }
  float bed = exp(-y * 9.0) * p_coals * (0.75 + 0.25 * n2);
  vec3 outc = col * f + p_colorA * em * (0.6 + 0.4 * p_heat) + p_colorB * bed;
  float a = clamp(max(f, max(em, bed)), 0.0, 1.0);
  return vec4(outc, a);
}`,
  },

  {
    type: 'water',
    title: 'Water',
    category: 'element',
    description: 'A surface seen from above: swell, current, depth, light on the bottom, rain and single drops',
    tags: ['element', 'vatten', 'sea', 'ripple', 'caustics', 'rain', 'wave', 'river'],
    params: [
      { name: 'waves', label: 'Waves', min: 0, max: 1, default: 0.4 },
      { name: 'flow', label: 'Current', min: -2, max: 2, default: 0.25, integrate: true },
      { name: 'direction', label: 'Direction', min: -180, max: 180, default: 20, unit: '°' },
      { name: 'depth', label: 'Depth', min: 0, max: 1, default: 0.5 },
      { name: 'caustics', label: 'Light on the bottom', min: 0, max: 1, default: 0.6 },
      { name: 'rain', label: 'Rain', min: 0, max: 2, default: 0.3, integrate: true },
      { name: 'drop', label: 'Drop', min: 0, max: 1, default: 0, trigger: true, raw: true },
      { name: 'scale', label: 'Scale', min: 0.5, max: 6, default: 2 },
      { name: 'colorA', label: 'Deep', type: 'color', default: '#0b3a4a' },
      { name: 'colorB', label: 'Light', type: 'color', default: '#9fe8dc' },
    ],
    glsl: `${SS}
float el_ring(float d, float age, float reach) {
  float r = age * reach;
  float w = 0.02 + age * 0.03;
  return sin((d - r) * 60.0) * el_ss(w * 2.5, 0.0, abs(d - r)) * exp(-age * 2.2);
}
vec4 render(vec2 uv) {
  vec2 p0 = centered(uv);
  float a = radians(p_direction);
  vec2 dir = vec2(cos(a), sin(a));
  float t = u_time * 0.25;

  // rain: one ring per cell, again and again; and the single drop the trigger lets fall
  float rip = 0.0;
  vec2 g = p0 * 2.5;
  vec2 id = floor(g);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = id + vec2(float(i), float(j));
    vec3 r = hash32(c);
    float age = fract(p_rain_t * (0.35 + r.z * 0.4) + r.x);
    float on = step(0.02, abs(p_rain)) * step(r.y, 0.75);
    rip += el_ring(length(g - c - 0.2 - r.xy * 0.6) / 2.5, age, 0.32) * on;
  }
  if (p_drop_count > 0.5) {
    vec2 c = (hash22(vec2(p_drop_count, 3.7)) - 0.5) * vec2(u_aspect, 1.0) * 0.7;
    rip += el_ring(length(p0 - c), p_drop_since * 0.7, 0.9) * 1.6 * exp(-p_drop_since * 0.6);
  }

  vec2 p = p0 * p_scale - dir * p_flow_t;
  vec2 w = vec2(snoise(vec3(p * 0.9, t)), snoise(vec3(p * 0.9 + 5.2, t)));
  float swell = sin(dot(p, dir) * 2.2 + t * 3.0 + w.x * 1.5);
  p += w * (0.15 + p_waves * 0.55) + dir * swell * p_waves * 0.12 + rip * 0.25;
  float c1 = 1.0 - abs(snoise(vec3(p * 1.6, t * 1.3)));
  float c2 = 1.0 - abs(snoise(vec3(p * 2.7 + 3.7, t * 1.7)));
  float caust = pow(max(0.0, c1 * c2), 3.0 - p_waves * 1.2);

  float shade = 0.5 + 0.5 * swell * p_waves;
  vec3 body = mix(p_colorB * 0.42, p_colorA, 0.35 + p_depth * 0.65);
  body *= 0.55 + 0.45 * shade;
  vec3 col = body + p_colorB * caust * p_caustics * (1.3 - p_depth * 0.8);
  col += p_colorB * max(0.0, rip) * 0.55 + mix(p_colorB, vec3(1.0), 0.5) * pow(max(0.0, rip), 3.0) * 0.5;
  col -= body * max(0.0, -rip) * 0.35;
  return vec4(max(col, 0.0), 1.0);
}`,
  },

  {
    type: 'earth',
    title: 'Earth',
    category: 'element',
    description: 'Ground: layers of rock that fold, cracks, things growing out of them, glints of mineral, and a quake',
    tags: ['element', 'jord', 'rock', 'strata', 'crack', 'moss', 'root', 'soil', 'stone'],
    params: [
      { name: 'layers', label: 'Layers', min: 1, max: 24, default: 8 },
      { name: 'fold', label: 'Folding', min: 0, max: 1, default: 0.45 },
      { name: 'cracks', label: 'Cracks', min: 0, max: 1, default: 0.45 },
      { name: 'growth', label: 'Growth', min: 0, max: 1, default: 0.3 },
      { name: 'minerals', label: 'Minerals', min: 0, max: 1, default: 0.3 },
      { name: 'drift', label: 'Drift', min: -1, max: 1, default: 0.08, integrate: true },
      { name: 'quake', label: 'Quake', min: 0, max: 1, default: 0, trigger: true, raw: true },
      { name: 'scale', label: 'Scale', min: 1, max: 12, default: 4 },
      { name: 'colorA', label: 'Rock', type: 'color', default: '#8a6a4a' },
      { name: 'colorB', label: 'Growth', type: 'color', default: '#a6d17f' },
    ],
    glsl: `${SS}${VORONOI}
vec4 render(vec2 uv) {
  vec2 p = centered(uv);
  float shake = p_quake_count > 0.5 ? exp(-p_quake_since * 3.5) : 0.0;
  p += vec2(sin(p_quake_since * 46.0), cos(p_quake_since * 39.0)) * 0.012 * shake;
  p.y += p_drift_t * 0.12;
  float n = fbm(vec3(p * 0.8, 1.7), 4);
  float bend = n * p_fold * 0.9 + sin(p.x * 1.3 + n * 2.0) * p_fold * 0.25;
  float band = (p.y + bend) * p_layers;
  float tone = 0.5 + 0.5 * sin(band * PI);
  float seam = el_ss(0.92, 1.0, abs(cos(band * PI * 0.5)));
  float grain = snoise(vec3(p * 22.0, 4.0)) * 0.5 + 0.5;
  float layerHue = hash11(floor(band * 0.5) + 2.0);
  vec3 rock = p_colorA * (0.22 + 0.5 * tone) * (0.8 + 0.4 * layerHue) * (0.85 + 0.3 * grain);
  rock *= 1.0 - seam * 0.35;

  vec3 v = el_voronoi(p * p_scale + n * 0.6);
  float w = 0.004 + p_cracks * 0.09 + shake * 0.03;
  float crack = (1.0 - el_ss(0.0, w, v.y)) * step(0.01, p_cracks + shake);
  rock *= 1.0 - crack * 0.8;

  // growth creeps out from the cracks, further where the noise lets it
  float reach = p_growth * (0.28 + 0.22 * (snoise(vec3(p * 3.0, 9.0)) * 0.5 + 0.5));
  float moss = (1.0 - el_ss(reach * 0.4, reach + 0.001, v.y)) * el_ss(0.0, 0.05, p_growth);
  float leaf = 0.55 + 0.45 * snoise(vec3(p * 30.0, 2.0));
  vec3 col = mix(rock, p_colorB * (0.25 + 0.45 * leaf), moss * 0.85);
  col += p_colorB * crack * (0.12 + shake * 0.5) * (1.0 - moss);

  vec2 gp = p * 60.0, cell = floor(gp);
  float glint = pow(hash12(cell), 30.0) * (0.5 + 0.5 * sin(u_time * 1.3 + hash12(cell + 7.0) * TAU));
  glint *= el_ss(0.32, 0.0, length(fract(gp) - 0.5 - (hash22(cell + 3.0) - 0.5) * 0.4));
  col += mix(p_colorA, vec3(1.0), 0.7) * glint * p_minerals * 2.2 * (1.0 - moss);
  return vec4(max(col, 0.0), 1.0);
}`,
  },

  {
    type: 'air',
    title: 'Air',
    category: 'element',
    description: 'Sky in motion: wind and where it blows, cloud, eddies, streaks of moving air, haze, and a gust',
    tags: ['element', 'luft', 'wind', 'cloud', 'sky', 'breath', 'mist', 'gust'],
    params: [
      { name: 'wind', label: 'Wind', min: -2, max: 2, default: 0.3, integrate: true },
      { name: 'direction', label: 'Direction', min: -180, max: 180, default: 10, unit: '°' },
      { name: 'clouds', label: 'Cloud', min: 0, max: 1, default: 0.5 },
      { name: 'swirl', label: 'Eddies', min: 0, max: 1, default: 0.35 },
      { name: 'streaks', label: 'Streaks', min: 0, max: 1, default: 0.35 },
      { name: 'haze', label: 'Haze', min: 0, max: 1, default: 0.3 },
      { name: 'gust', label: 'Gust', min: 0, max: 1, default: 0, trigger: true, raw: true },
      { name: 'scale', label: 'Scale', min: 0.4, max: 5, default: 1.5 },
      { name: 'colorA', label: 'Sky', type: 'color', default: '#1c2a5a' },
      { name: 'colorB', label: 'Light', type: 'color', default: '#dfe8ff' },
    ],
    glsl: `${SS}
vec4 render(vec2 uv) {
  vec2 p = centered(uv) * p_scale;
  float a = radians(p_direction);
  vec2 dir = vec2(cos(a), sin(a));
  vec2 across = vec2(-dir.y, dir.x);
  float gust = p_gust_count > 0.5 ? exp(-p_gust_since * 1.4) * el_ss(0.0, 0.25, p_gust_since) : 0.0;
  float tt = u_time * 0.04;
  vec2 adv = dir * p_wind_t;
  vec2 w = vec2(snoise(vec3(p * 0.8 - adv * 0.3, tt)), snoise(vec3(p * 0.8 + 9.0 - adv * 0.3, tt))) * p_swirl * 0.7;
  vec2 q = p + w;

  float c = fbm(vec3(q * 1.1 - adv * 0.5, tt), 5) * 0.5 + 0.5;
  float cover = el_ss(1.0 - p_clouds, 1.45 - p_clouds, c + 0.18);
  float soft = el_ss(0.75 - p_clouds * 0.6, 1.3 - p_clouds * 0.6, c + 0.18);

  float along = dot(q, dir), side = dot(q, across);
  float s1 = snoise(vec3(along * 0.8 - p_wind_t * 2.2, side * 13.0, 3.0));
  float s2 = snoise(vec3(along * 1.5 - p_wind_t * 3.1, side * 29.0, 8.0));
  float st = pow(max(0.0, s1 * 0.6 + s2 * 0.4), 3.0) * p_streaks * (1.0 + gust * 1.5) * 1.6;

  vec3 sky = p_colorA * (0.45 + 0.35 * uv.y + p_haze * 0.3);
  vec3 col = mix(sky, mix(p_colorA, p_colorB, 0.55), soft * 0.5);
  col = mix(col, p_colorB * (0.7 + 0.3 * c), cover * 0.75);
  col += p_colorB * st * 0.6;
  col = mix(col, mix(p_colorA, p_colorB, 0.5), p_haze * 0.45 * (1.0 - uv.y * 0.6));
  return vec4(max(col, 0.0), 1.0);
}`,
  },
];
