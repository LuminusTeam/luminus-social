// F101 Kontrastkoll för de sju teamfärgerna i Väven 3.1 (Produktrytm 2026-12-08).
// Mäter WCAG 2-kontrast för text på teamfärgerna i mörkt och ljust läge. Kräver 4,5:1 för text, 3:1 för fokusringen.
// AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const CSS_FIL = path.join(__dirname, '..', 'public', 'css', 'vaven.css');
const TEAM = ['etern', 'kallan', 'myceliet', 'blomman', 'lunden', 'barken', 'pollen'];
const FASTA = { etern: '#7B2340', kallan: '#1E5A78', myceliet: '#E4572E', blomman: '#F1C9C3', lunden: '#2E4B3C', barken: '#8E9C7E', pollen: '#E8B54A' };
const F101_RAD = /\n*\/\* F101:[^*]*\*\/\s*\n\.post\[data-team="myceliet"\],\.post\[data-team="barken"\]\{--ts:[^}]*\}/;

function utanKommentarer(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }

// Alla regler i ordning: { sel: [...], decl: {namn: värde} }
function regler(css) {
  const ut = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  for (const del of [utanKommentarer(css)]) {
    while ((m = re.exec(del))) {
      const sel = m[1].trim().replace(/^@media[^{]*$/, '').split(',').map(s => s.trim()).filter(Boolean);
      const decl = {};
      for (const d of m[2].split(';')) {
        const i = d.indexOf(':');
        if (i > 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).trim();
      }
      ut.push({ sel, decl });
    }
  }
  return ut;
}

function hex(h) {
  const s = String(h).trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
  return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
}
function farg(v, vars) {
  v = String(v || '').trim();
  const ref = v.match(/^var\((--[\w-]+)(?:,\s*([^)]+))?\)$/);
  if (ref) return farg(vars[ref[1]] !== undefined ? vars[ref[1]] : ref[2], vars);
  const r = v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/);
  if (r) return { rgb: [+r[1], +r[2], +r[3]], a: +r[4] };
  const h = hex(v);
  return h ? { rgb: h, a: 1 } : null;
}
function blanda(fg, bg) { return fg.rgb.map((c, i) => Math.round(c * fg.a + bg[i] * (1 - fg.a))); }
function lum(rgb) {
  const [r, g, b] = rgb.map(c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function kontrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const tva = n => Math.round(n * 100) / 100;

function mat(css) {
  const R = regler(css);
  const mork = {}, ljus = {};
  for (const r of R) {
    if (r.sel.includes(':root') && r.sel.includes(':root[data-theme="dark"]')) Object.assign(mork, r.decl);
  }
  Object.assign(ljus, mork);
  for (const r of R) if (r.sel.length === 1 && r.sel[0] === ':root[data-theme="light"]') Object.assign(ljus, r.decl);

  const matt = {};
  const krav = {};

  // 1 farger
  const tf = {}, am = {}, al = {};
  krav.farger = true;
  for (const t of TEAM) {
    tf[t] = hex(mork['--t-' + t]);
    am[t] = farg(mork['--a-' + t], mork);
    al[t] = farg(ljus['--a-' + t], ljus);
    if (!tf[t] || !am[t] || !al[t]) krav.farger = false;
  }
  if (!krav.farger) return { krav, matt };

  // Vilka plattor har ljus text
  const ljusRegel = R.find(r => r.decl['--ti'] === 'var(--ink-ljus)' && r.sel.every(s => /^\.post\[data-team="\w+"\]$/.test(s)));
  const ljusa = ljusRegel ? ljusRegel.sel.map(s => s.match(/"(\w+)"/)[1]) : [];
  const traffar = (sel, t) => sel.includes('.post[data-team]') || sel.includes(`.post[data-team="${t}"]`);
  const senast = (t, namn) => { let v; for (const r of R) if (r.decl[namn] !== undefined && traffar(r.sel, t)) v = r.decl[namn]; return v; };

  krav.brodtext = true; krav.sekundartext = true; krav.knappar = true; krav.accentMork = true; krav.accentLjus = true;
  const pMork = hex(mork['--paper']), pLjus = hex(ljus['--paper']);
  for (const t of TEAM) {
    const ti = farg(senast(t, '--ti'), mork);
    const ts = farg(senast(t, '--ts'), mork);
    const brod = kontrast(blanda(ti, tf[t]), tf[t]);
    const sek = kontrast(blanda(ts, tf[t]), tf[t]);
    const knappText = ljusa.includes(t) ? hex('#141210') : hex('#F7EDE6');
    const knapp = kontrast(knappText, blanda(ti, tf[t]));
    const aM = kontrast(blanda(am[t], pMork), pMork);
    const aL = kontrast(blanda(al[t], pLjus), pLjus);
    matt[t] = { brodtext: tva(brod), sekundartext: tva(sek), knapp: tva(knapp), accentMork: tva(aM), accentLjus: tva(aL) };
    if (brod < 4.5) krav.brodtext = false;
    if (sek < 4.5) krav.sekundartext = false;
    if (knapp < 4.5) krav.knappar = false;
    if (aM < 4.5) krav.accentMork = false;
    if (aL < 4.5) krav.accentLjus = false;
  }
  krav.ljusaPlattor = ljusa.join(',');

  // 7 grundtext
  const g = {};
  for (const [lage, v] of [['mork', mork], ['ljus', ljus]]) {
    for (const f of ['--ink', '--ink-soft']) for (const b of ['--bg', '--paper']) g[`${lage} ${f} på ${b}`] = tva(kontrast(hex(v[f]), hex(v[b])));
  }
  g['ljus --gold-text på #FFFFFF'] = tva(kontrast(hex(ljus['--gold-text']), hex('#FFFFFF')));
  matt.grundtext = g;
  krav.grundtext = Object.values(g).every(x => x >= 4.5);

  // 8 fokus
  const fk = { mork: tva(kontrast(hex(mork['--gold']), hex(mork['--bg']))), ljus: tva(kontrast(hex(ljus['--gold']), hex(ljus['--bg']))) };
  matt.fokus = fk;
  krav.fokus = fk.mork >= 3 && fk.ljus >= 3;

  // 9 oforandradeFarger
  krav.oforandradeFarger = TEAM.every(t => String(mork['--t-' + t]).toUpperCase() === FASTA[t]);
  return { krav, matt };
}

const css = fs.readFileSync(CSS_FIL, 'utf8');
const egen = fs.readFileSync(__filename, 'utf8');
const { krav, matt } = mat(css);

// 10 testetFangar: utan F101-raden ska den mindre texten falla
const utan = css.replace(F101_RAD, '');
const kopia = mat(utan);
const ut = {
  farger: krav.farger,
  brodtext: !!krav.brodtext,
  sekundartext: !!krav.sekundartext,
  knappar: !!krav.knappar,
  accentMork: !!krav.accentMork,
  accentLjus: !!krav.accentLjus,
  grundtext: !!krav.grundtext,
  fokus: !!krav.fokus,
  oforandradeFarger: !!krav.oforandradeFarger,
  testetFangar: utan !== css && kopia.krav.sekundartext === false && !!kopia.matt.myceliet && kopia.matt.myceliet.sekundartext < 4.5,
  ingetNat: ![['ht', 'tp'].join(''), ['fet', 'ch('].join(''), ['requ', "ire('ht", "tps')"].join('')].some(o => egen.includes(o)),
  aiMarkt: egen.includes('AI-skapat (B-051)') && egen.includes('Direction, Ideas, text and design by MS, editing and generation by AI'),
};
ut.matt = matt;
ut.ok = Object.entries(ut).filter(([k]) => k !== 'matt').every(([, v]) => v === true);
console.log(JSON.stringify(ut));
process.exit(ut.ok ? 0 : 1);
