/* Vreta Sound System – regissören för bilden till musiken (Mattias 2026-12-24 kl. 14.10–14.15).
   Läser en sång (text, arrangemang, tonart, tempo, band, version) och det Patchwerk hör i ljudet, och gör av det
   en patch med de fyra elementen och ett partitur som säger vad som händer när. Samma sång på samma språk ger samma
   bild varje gång (den engelska texten kan ge ett annat element än den svenska); "Ny tolkning" byter frö. Rena funktioner utan webbläsare, så att de går att prova i Node.
   Bildmotorn är Patchwerk av Anders Bjarby (MIT), se patchwerk/KALLA.md.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */

export const ELEMENT = ['eld', 'vatten', 'jord', 'luft'];
const NOD = { eld: 'fire', vatten: 'water', jord: 'earth', luft: 'air', hav: 'epic-waters' };
/* Epic Waters: scenerna i den ordning modulen har dem, och orden i en sångtext som pekar på var och en */
export const HAV = ['Fiskstim', 'Delfiner', 'Val', 'Brottsjöar', 'Dykande fåglar', 'Sälar', 'Korallrev', 'Maneter', 'Djuphav', 'Mantor', 'Lagun'];
export const SEA = ['Shoal', 'Dolphins', 'Whale', 'Breakers', 'Diving birds', 'Seals', 'Reef', 'Jellyfish', 'The deep', 'Mantas', 'Lagoon'];
const HAVSORD = {
  sv: [['fisk', 'stim'], ['delfin'], ['val ', 'valar', 'valen'], ['bränning', 'brottsjö', 'storm', 'dyning'], ['mås', 'tärn', 'dyk'], ['säl ', 'sälar', 'sälen'], ['korall', 'rev ', 'revet'], ['manet'], ['haj', 'avgrund', 'djuphav'], ['manta', 'rocka'], ['vattenfall', 'lagun', 'fors']],
  en: [['fish', 'shoal'], ['dolphin'], ['whale'], ['breaker', 'surf', 'storm'], ['gull', 'dive', 'diving'], ['seal ', 'seals'], ['coral', 'reef'], ['jellyfish'], ['shark', 'abyss'], ['manta', 'ray '], ['waterfall', 'lagoon']],
};

/* ---- frö och slump ---- */
export function fro(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function slump(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const kl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/* ---- ordlistor: ordets början räknas. Svenska och engelska hålls isär, annars läses engelskans "have" som hav. ---- */
const ORD = {
  eld: { sv: ['eld', 'låga', 'lågor', 'gnist', 'glöd', 'brinn', 'brand', 'bränn', 'sol', 'värm', 'het', 'flamm', 'aska', 'fackl', 'tänd', 'ljus', 'härd', 'blixt'],
    en: ['fire', 'flame', 'spark', 'ember', 'burn', 'sun', 'heat', 'warm', 'blaze', 'ash', 'torch', 'candle', 'light', 'glow', 'hearth'] },
  vatten: { sv: ['vatt', 'hav', 'sjö', 'flod', 'regn', 'våg', 'ström', 'käll', 'dropp', 'tår', 'snö', 'flyt', 'djup', 'strand', 'bäck', 'dagg', 'brunn', 'älv', 'isen', 'tö'],
    en: ['water', 'sea', 'ocean', 'river', 'rain', 'wave', 'stream', 'spring', 'drop', 'tear', 'ice', 'snow', 'flow', 'deep', 'shore', 'tide', 'well', 'dew', 'lake'] },
  jord: { sv: ['jord', 'mark', 'sten', 'berg', 'rötter', 'roten', 'rot ', 'skog', 'träd', 'löv', 'frö', 'mull', 'gräs', 'stig', 'väg', 'kart', 'åker', 'mycel', 'svamp', 'bark', 'lund', 'blom', 'väx', 'gren', 'stam'],
    en: ['earth', 'ground', 'stone', 'rock', 'mountain', 'root', 'forest', 'tree', 'leaf', 'leaves', 'seed', 'soil', 'grass', 'path', 'road', 'map', 'field', 'moss', 'grove', 'bloom', 'grow', 'branch', 'garden'] },
  luft: { sv: ['luft', 'vind', 'anda', 'ande', 'himmel', 'himl', 'moln', 'fågel', 'fågl', 'ving', 'flyg', 'storm', 'bris', 'dis', 'eter', 'rymd', 'stjärn', 'fjäd', 'sväv', 'viss'],
    en: ['air', 'wind', 'breath', 'sky', 'cloud', 'bird', 'wing', 'fly', 'breeze', 'mist', 'ether', 'space', 'star', 'heaven', 'feather', 'float', 'whisper'] },
};
const KANSLA = {
  ljus: { sv: ['ljus', 'gläd', 'glad', 'kärlek', 'älsk', 'hopp', 'skratt', 'dans', 'fri', 'värm', 'hem', 'tillsamman', 'gryning', 'lek', 'tack', 'frid', 'ler'],
    en: ['light', 'joy', 'love', 'hope', 'laugh', 'danc', 'free', 'warm', 'home', 'together', 'dawn', 'play', 'thank', 'peace', 'smil'] },
  mork: { sv: ['mörk', 'natt', 'sorg', 'ensam', 'kall', 'skugg', 'rädd', 'förlor', 'grå', 'död', 'tung', 'sår', 'saknad'],
    en: ['dark', 'night', 'sorrow', 'alone', 'cold', 'shadow', 'fear', 'afraid', 'lost', 'grey', 'gray', 'dead', 'heavy', 'wound'] },
  stilla: { sv: ['still', 'tyst', 'vila', 'lugn', 'långsam', 'vänta', 'sov', 'andas', 'sakta', 'ro ', 'varsam', 'paus'],
    en: ['quiet', 'silen', 'rest', 'calm', 'slow', 'wait', 'sleep', 'breath', 'gentl', 'pause'] },
  driv: { sv: ['spring', 'dansa', 'slå', 'rus', 'snabb', 'storm', 'ropa', 'hopp', 'kraft', 'puls', 'rörelse', 'fram'],
    en: ['run', 'dance', 'beat', 'rush', 'fast', 'shout', 'jump', 'power', 'pulse', 'move', 'forward'] },
};
const INSTRUMENT = {
  didgeridoo: ['didgeridoo'], harmonium: ['harmoni'], tabla: ['tabla'], sitar: ['sitar'], bas: ['bas ', 'bas,', 'bass'], gitarr: ['gitarr', 'guitar'],
  kor: ['kör', 'choir'], klapp: ['handklapp', 'clap', 'stamp'], orgel: ['orgel', 'organ', 'hammond'], kora: ['kora'], trummor: ['trum', 'drum', 'kick'], rost: ['röst', 'voice', 'sång'],
};
/* rubrikerna i texten blir delar i arrangemanget */
export function delTyp(rubrik) {
  const r = (rubrik || '').toLowerCase();
  if (/dub|break|paus/.test(r)) return 'dub';
  if (/solo/.test(r)) return 'solo';
  if (/refr|chorus|mantra/.test(r)) return 'refrang';
  if (/bro|bridge|höjning|key change|förstärk|reinforce/.test(r)) return 'bro';
  if (/kör|kall|choir|call|försång|lead|klapp|clap/.test(r)) return 'kor';
  if (/intro/.test(r)) return 'intro';
  if (/outro|slut(?!refr)/.test(r)) return 'outro';
  if (/vers|verse/.test(r)) return 'vers';
  return 'vers';
}
function rakna(text, lista) {
  const ord = (' ' + text.toLowerCase().replace(/[^\p{L}]+/gu, ' ') + ' ').split(' ').filter(Boolean);
  let n = 0;
  for (const o of ord) for (const s of lista) { if ((o + ' ').startsWith(s)) { n++; break; } }
  return n;
}

/* Sångtexten och arrangemanget: vilka element och känslor orden bär, vilka delar sången har och vilka instrument som nämns. */
export function lasText(lyr, sprak = 'sv') {
  const sp = sprak === 'en' ? 'en' : 'sv';
  const teman = { eld: 0, vatten: 0, jord: 0, luft: 0 };
  const kansla = { ljus: 0, mork: 0, stilla: 0, driv: 0 };
  const instrument = {};
  const delar = [];
  const hav = HAVSORD[sp].map(() => 0);
  let ord = 0;
  for (const d of lyr || []) {
    const typ = delTyp(d.h);
    const rader = (d.l || []).join(' ');
    const vikt = typ === 'refrang' ? 2 : 1;   // det som upprepas väger tyngst
    for (const e of ELEMENT) teman[e] += rakna(rader, ORD[e][sp]) * vikt + rakna(d.d || '', ORD[e][sp]);
    for (const k of Object.keys(kansla)) kansla[k] += rakna(rader, KANSLA[k][sp]) * vikt + rakna(d.d || '', KANSLA[k][sp]);
    const anv = ' ' + (d.d || '').toLowerCase() + ' ' + (d.h || '').toLowerCase() + ' ';
    for (const [namn, stammar] of Object.entries(INSTRUMENT)) if (stammar.some((s) => anv.includes(s))) instrument[namn] = (instrument[namn] || 0) + 1;
    HAVSORD[sp].forEach((lista, n) => { hav[n] += rakna(rader + ' ' + (d.d || ''), lista); });
    ord += rader.split(/\s+/).filter(Boolean).length;
    delar.push({ typ, rubrik: d.h || '', rader: (d.l || []).length, vikt: Math.max(2, (d.l || []).length) });
  }
  return { teman, kansla, instrument, delar, ord, hav };
}

/* ---- stil och typ ---- */
const BAND = {
  Solvarv: { stil: 'dub reggae', style: 'dub reggae', driv: 0, element: { jord: 0.12, vatten: 0.1 }, accent: 'ringar' },
  Karavanen: { stil: 'världsmusik och gospel', style: 'world music and gospel', driv: 0.1, element: { luft: 0.22, eld: 0.1 }, accent: 'ringar' },
  'Ek & Lin': { stil: 'akustiskt', style: 'acoustic', driv: -0.15, element: { jord: 0.25, luft: 0.06 }, accent: 'strangar' },
  Leonid: { stil: 'techno och trance', style: 'techno and trance', driv: 0.35, element: { eld: 0.14, luft: 0.14 }, accent: 'tunnel' },
};
const VERSION = {
  Remix: { driv: 0.05 }, Unplugged: { driv: -0.2, element: { jord: 0.1 }, mjuk: true }, 'Julsång': { driv: -0.05, valens: 0.12, element: { eld: 0.2, vatten: 0.08 }, accent: 'stjarnor' },
  Mashup: { driv: 0.12 }, 'Teamsång': { valens: 0.1 }, 'Lång version': {}, 'Fyra i en': { driv: 0.05 }, Initiation: { driv: -0.1 }, Original: {},
};
/* samma versioner under sina engelska namn (den engelska sidan) */
VERSION['Christmas Song'] = VERSION['Julsång']; VERSION['Team Song'] = VERSION['Teamsång']; VERSION['Long Version'] = VERSION['Lång version']; VERSION['Four in One'] = VERSION['Fyra i en'];
const TONER = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/* Profilen: allt regissören vet om sången innan ljudet är analyserat.
   lat = { titel, fil, bpm, version, band, album: { ac, bg, bg2 }, lyr, sprak: 'sv' | 'en', grid: { root, minor } | null }, variant = 0 för grundtolkningen. */
export function profil(lat, variant = 0) {
  const text = lasText(lat.lyr, lat.sprak);
  const band = BAND[lat.band] || BAND.Solvarv;
  const ver = VERSION[lat.version] || {};
  const rnd = slump(fro(lat.fil + '#' + variant));
  const moll = lat.grid ? !!lat.grid.minor : null;
  const k = text.kansla;
  const valens = kl((k.ljus - k.mork) / (k.ljus + k.mork + 3) * 0.7 + (moll === null ? 0 : moll ? -0.18 : 0.2) + (ver.valens || 0), -1, 1);
  const driv = kl((lat.bpm - 55) / 75 * 0.55 + 0.15 + band.driv + (ver.driv || 0) + (k.driv - k.stilla) / (k.driv + k.stilla + 3) * 0.25);
  const summa = ELEMENT.reduce((s, e) => s + text.teman[e], 0);
  const element = {};
  for (const e of ELEMENT) {
    const kanslan = e === 'eld' ? driv * 0.14 + Math.max(0, valens) * 0.05 : e === 'vatten' ? (1 - driv) * 0.1 + Math.max(0, -valens) * 0.06
      : e === 'jord' ? (1 - driv) * 0.07 : Math.max(0, valens) * 0.05 + 0.02;
    element[e] = text.teman[e] / (summa + 4) + (band.element[e] || 0) + ((ver.element || {})[e] || 0) + kanslan + rnd() * (variant ? 0.45 : 0.06);
  }
  const ordning = [...ELEMENT].sort((a, b) => element[b] - element[a]);
  return {
    fil: lat.fil, titel: lat.titel, band: lat.band || 'Solvarv', version: lat.version, bpm: lat.bpm, variant,
    stil: band.stil, style: band.style, accent: ver.accent || band.accent, mjuk: !!ver.mjuk || lat.band === 'Ek & Lin',
    tonart: lat.grid ? TONER[lat.grid.root % 12] + (moll ? ' moll' : ' dur') : '', key: lat.grid ? TONER[lat.grid.root % 12] + (moll ? ' minor' : ' major') : '',
    valens, driv, element, ordning, text,
    farg: { ac: lat.album.ac || '#D9B36A', bg: lat.album.bg || '#120E1C', bg2: lat.album.bg2 || '#2B2242', guld: '#D9B36A', ben: '#F4EDE0' },
  };
}
/* stämningen i ord, för panelen */
export function stamning(p, en) {
  const a = p.driv < 0.38 ? (en ? 'still' : 'stilla') : p.driv < 0.62 ? (en ? 'steady' : 'jämn') : (en ? 'driving' : 'drivande');
  const b = p.valens < -0.12 ? (en ? 'dark' : 'mörk') : p.valens > 0.12 ? (en ? 'bright' : 'ljus') : (en ? 'dusky' : 'skymning');
  return a + ', ' + b;
}

/* ---- färg ---- */
const b2 = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
export function blanda(a, b, t) { return '#' + [0, 1, 2].map((i) => Math.round(b2(a, i) + (b2(b, i) - b2(a, i)) * t).toString(16).padStart(2, '0')).join(''); }
function farger(el, f) {
  if (el === 'eld') return { colorA: blanda(f.guld, f.ben, 0.3), colorB: blanda(f.ac, '#e0531c', 0.6) };
  if (el === 'vatten') return { colorA: blanda(f.bg2, '#0b3a4a', 0.5), colorB: blanda(f.ac, '#9fe8dc', 0.5) };
  if (el === 'jord') return { colorA: blanda(f.ac, '#8a6a4a', 0.6), colorB: blanda(f.ac, '#a6d17f', 0.55) };
  if (el === 'hav') return { colorA: blanda(f.bg2, '#0a3550', 0.55), colorB: blanda(f.ac, '#8fe3e8', 0.5), colorC: f.ac };
  return { colorA: blanda(f.bg2, '#1c2a5a', 0.4), colorB: blanda(f.ben, f.ac, 0.3) };
}

/* Elementets läge vid styrkan q (0 stilla … 1 fullt). u är elementets egna slumptal, så att det håller formen mellan delarna. */
export function elementLage(el, q, p, u) {
  const v = p.valens;
  if (el === 'eld') return { height: 0.22 + 0.6 * q, heat: 0.3 + 0.55 * q, spread: kl(0.3 + 0.45 * q + (u[0] - 0.5) * 0.3), wind: (u[1] - 0.5) * 0.7, turbulence: 0.25 + 0.5 * q, embers: 0.12 + 0.6 * q, coals: 0.5 - 0.2 * q, speed: 0.22 + 0.5 * q };
  if (el === 'vatten') return { waves: 0.15 + 0.6 * q, flow: 0.06 + 0.45 * q, direction: u[0] * 360 - 180, depth: kl(0.72 - 0.35 * q - 0.15 * v), caustics: 0.35 + 0.5 * q, rain: 0.08 + 0.7 * q * (0.5 + u[1]), scale: 1.5 + u[2] * 1.2 };
  if (el === 'jord') return { layers: Math.round(5 + u[0] * 8), fold: 0.25 + 0.5 * q, cracks: 0.12 + 0.5 * q, growth: kl(0.2 + 0.3 * Math.max(0, v) + 0.2 * (1 - q)), minerals: 0.15 + 0.5 * q, drift: 0.03 + 0.12 * q, scale: 3 + u[1] * 3 };
  if (el === 'hav') return { life: 0.3 + 0.55 * q, swim: 0.45 + 0.9 * q, swell: 0.2 + 0.6 * q, light: kl(0.55 + 0.25 * v + 0.15 * q), depth: kl(0.45 - 0.25 * v) };
  return { wind: 0.1 + 0.65 * q, direction: u[0] * 70 - 35, clouds: kl(0.4 - 0.15 * v + (u[1] - 0.5) * 0.2), swirl: 0.2 + 0.55 * q, streaks: 0.12 + 0.6 * q, haze: 0.42 - 0.25 * q, scale: 1.1 + u[2] * 0.9 };
}
/* Kablarna från ljudet: vad i musiken som rör vad i elementet. m är hur hårt (0–1), puls är slaget som bär sången. */
function kablar(el, m, puls, glitter) {
  if (el === 'eld') return [['bass', 'height', 0.22 * m], [puls, 'flare', 0.55 * m], ['energy', 'heat', 0.28], [glitter, 'embers', 0.3 * m]];
  if (el === 'vatten') return [[puls, 'drop', 1], ['bass', 'waves', 0.3 * m], ['energy', 'caustics', 0.3], ['high', 'rain', 0.08 * m]];
  if (el === 'hav') return [[puls, 'pulse', 0.5 * m], ['energy', 'life', 0.2], ['bass', 'swell', 0.25 * m]];
  if (el === 'jord') return [['downbeat', 'quake', 1], ['bass', 'cracks', 0.2 * m], ['energy', 'growth', 0.25], [glitter, 'minerals', 0.4 * m]];
  return [['downbeat', 'gust', 1], ['energy', 'wind', 0.12], ['mid', 'swirl', 0.25 * m], ['high', 'streaks', 0.3 * m]];
}

/* ---- patchen ----
   Automatiskt: a = stilla (näst starkaste elementet), b = grund (sångens element), c = lyft (samma element, hårdare, med bandets
   accent över), d = särskild (tredje elementet: bro, solo, dubpaus, kör). Ordningen gör att vanliga byten går mellan grannar.
   Manuellt: a–d är eld, vatten, jord, luft, och besökaren väljer. */
export function valjHav(p, rnd) {
  const mest = Math.max(...p.text.hav);
  if (mest > 0) return p.text.hav.indexOf(mest);
  const val = p.driv > 0.6 ? [3, 1, 4] : p.valens < -0.12 ? [8, 7, 2] : p.valens > 0.12 ? [6, 9, 10, 1] : [0, 2, 5, 9];
  return val[Math.floor(rnd() * val.length)];
}
export function byggPatch(p, { manuell = false, lugn = false, havsscen = null } = {}) {
  const rnd = slump(fro(p.fil + '#patch#' + p.variant));
  const nodes = [], links = [];
  let ln = 0;
  const nod = (id, type, params = {}, depth = {}) => { nodes.push({ id, type, x: 0, y: 0, params, depth }); return id; };
  const kabel = (from, fromPort, to, toPort) => links.push({ id: 'l' + (++ln), from, fromPort, to, toPort });
  const m = lugn ? 0.25 : kl(0.45 + 0.55 * p.driv);
  const i = p.text.instrument;
  const puls = p.mjuk || !(i.tabla || i.bas || i.trummor || p.driv > 0.5) ? 'beat' : 'kick';
  const glitter = i.tabla ? 'snare' : 'hat';
  /* slagets efterklang måste hinna under 0,2 före nästa slag, annars laddas elementens avtryckare (droppe, skalv, vindpust) aldrig om */
  nod('T', 'track', { gain: 1, smooth: 0.4, decay: kl(Math.min(p.mjuk ? 0.42 : 0.3, 0.5 * 60 / (p.bpm || 66)), 0.05, 1) });

  /* är sången en vattensång får lyftet en havsscen ur Epic Waters: den texten nämner, annars den stämningen pekar på */
  const havScen = typeof havsscen === 'number' ? havsscen : valjHav(p, rnd);
  const platser = manuell
    ? [{ el: manuell, roll: 'grund', q: 0.55 }]
    : [{ el: p.ordning[1], roll: 'stilla', q: 0.2 }, { el: p.ordning[0], roll: 'grund', q: 0.5 }, { el: p.ordning[0] === 'vatten' ? 'hav' : p.ordning[0], roll: 'lyft', q: 0.85 }, { el: p.ordning[2], roll: 'sarskild', q: 0.45 }];
  const egna = {};
  for (const el of [...ELEMENT, 'hav']) egna[el] = [rnd(), rnd(), rnd()];
  const bokstav = ['a', 'b', 'c', 'd'];
  platser.forEach((pl, n) => {
    const id = 'e' + n;
    const depth = {};
    const kab = kablar(pl.el, m * (pl.roll === 'stilla' ? 0.5 : 1), puls, glitter);
    for (const [, port, d] of kab) depth[port] = d;
    nod(id, NOD[pl.el], { ...elementLage(pl.el, pl.q, p, egna[pl.el]), ...farger(pl.el, p.farg), ...(pl.el === 'hav' ? { scene: havScen } : {}) }, depth);
    for (const [fran, port] of kab) {
      /* manuellt: avtryckarna tar bara emot kabeln, så besökarens knapp går in genom en max-nod bredvid musikens slag */
      if (manuell && REGLAGE[pl.el].sla[0] === port && ['drop', 'quake', 'gust'].includes(port)) {
        nod('h', 'math', { a: 0, b: 0, op: 5 }, { a: 0.25 });
        kabel('T', fran, 'h', 'a'); kabel('h', 'out', id, port);
      } else kabel('T', fran, id, port);
    }
    let ut = id;
    if (pl.el === 'eld') {   // elden är ett lager: natten bakom den kommer från skivans färger
      nod('g' + n, 'gradient', { mode: 1, colorA: p.farg.bg2, colorB: blanda(p.farg.bg, '#000000', 0.4) });
      nod('m' + n, 'blend', { mode: 0, opacity: 1 });
      kabel('g' + n, 'out', 'm' + n, 'base'); kabel(id, 'out', 'm' + n, 'top');
      ut = 'm' + n;
    }
    if (pl.roll === 'lyft' && !lugn) {   // bandets accent över lyftet
      const a = 'x' + n;
      if (p.accent === 'strangar') { nod(a, 'scope', { mode: 1, gain: 1.4, width: 0.003, glow: 0.4, window: 0.6, color: p.farg.ben }, { gain: 0.25 }); kabel('T', 'level', a, 'gain'); }
      else if (p.accent === 'tunnel') { nod(a, 'tunnel', { texture: 0, shape: 0, speed: 0.3, spin: 0.02, twist: 0.2, density: 1.5, segments: 12, width: 0.03, glow: 0.35, fog: 1.6, colorA: p.farg.ac, colorB: p.farg.guld }, { speed: 0.1, glow: 0.25 }); kabel('T', 'energy', a, 'speed'); kabel('T', puls, a, 'glow'); }
      else if (p.accent === 'stjarnor') nod(a, 'starfield', { speed: 0.08, density: 0.35, streak: 0, size: 1.1, hue: 0.1, color: p.farg.ben });
      else { nod(a, 'rings', { count: 3 + Math.floor(rnd() * 5), radius: 0.07, spacing: 0.075, pulse: 0, speed: 0.1, width: 0.003, glow: 0.3, shape: 0, colorA: p.farg.guld, colorB: p.farg.ac }, { pulse: 0.45 * m }); kabel('T', puls, a, 'pulse'); }
      nod('y' + n, 'blend', { mode: 2, opacity: 0.6 });
      kabel(ut, 'out', 'y' + n, 'base'); kabel(a, 'out', 'y' + n, 'top');
      ut = 'y' + n;
    }
    kabel(ut, 'out', 's', bokstav[n]);
    pl.id = id;
  });
  nod('s', 'switch', { index: manuell ? 0 : 1, mode: 1, count: 2 });
  nod('k', 'kaleidoscope', { segments: 6 + 2 * Math.floor(rnd() * 3), spin: (rnd() - 0.5) * 0.06, zoom: 1, offset: 0.1, amount: 0, mode: 0 });
  nod('f', 'feedback', { decay: 0.02, zoom: 1 + 0.008 * rnd(), rotate: (rnd() - 0.5) * 0.01, hue: 0, mode: 0 });
  nod('c', 'color-adjust', { brightness: 1, contrast: 1.05, saturation: 1, hue: 0, gamma: 1 });
  nod('v', 'vignette', { amount: 0.55, radius: 0.8, softness: 0.5, mode: 0, color: blanda(p.farg.bg, '#000000', 0.5) });
  nod('o', 'output', { brightness: 1, fade: 0 });
  kabel('s', 'out', 'k', 'src'); kabel('k', 'out', 'f', 'src'); kabel('f', 'out', 'c', 'src'); kabel('c', 'out', 'v', 'src'); kabel('v', 'out', 'o', 'src');
  return { patch: { version: 1, nodes, links }, platser, egna, m, manuell, lugn, havScen };
}

/* ---- partituret ----
   Varje händelse bär hela läget, så att ett hopp i sången landar rätt. analys är Patchwerks analys av ljudet (eller null
   innan den är klar): sektionerna med energi och etikett läggs mot textens delar, i den ordning de står. */
const ROLL = { stilla: 0, grund: 1, lyft: 2, sarskild: 3 };
export function partitur(p, bygge, analys, { styrka = 1 } = {}) {
  const rnd = slump(fro(p.fil + '#partitur#' + p.variant));
  const langd = analys ? analys.duration : 240;
  const takt = 240 / (p.bpm || 66);                       // sajtens uppmätta tempo: Patchwerk hör ofta dubbelt i långsam dub
  const steg = kl(takt * 4, 8, 20);                       // fyra takter i taget
  const sekt = analys && analys.sections ? analys.sections : [];
  const etikettVid = (t) => { const s = sekt.find((x) => t >= x.start && t < x.end); return s ? s.label : 'groove'; };
  const energiVid = (a, b) => {
    if (!analys) return p.driv;
    const i0 = Math.max(0, Math.floor(a * analys.frameRate)), i1 = Math.min(analys.frames, Math.floor(b * analys.frameRate));
    let sum = 0; for (let i = i0; i < i1; i++) sum += analys.energy[i];
    return i1 > i0 ? sum / (i1 - i0) : p.driv;
  };
  /* textens delar längs tiden, efter hur mycket text de bär; ett mellanspel räknas som en vers */
  const delar = p.text.delar.length ? p.text.delar : [{ typ: 'vers', vikt: 1, rubrik: '' }];
  const vikt = (d) => (d.typ === 'dub' || d.typ === 'solo' ? Math.max(4, d.vikt) : d.vikt);
  const total = delar.reduce((s, d) => s + vikt(d), 0);
  let lopande = 0;
  const granser = delar.map((d) => { const fran = lopande / total; lopande += vikt(d); return { ...d, fran, till: lopande / total }; });
  const delVid = (andel) => granser.find((d) => andel >= d.fran && andel < d.till) || granser[granser.length - 1];

  const bitar = [];
  for (let t = 0; t < langd - 2; t += steg) bitar.push({ t, energi: energiVid(t, Math.min(langd, t + steg)), etikett: etikettVid(t + steg / 2), del: delVid((t + steg / 2) / langd) });
  const sorterad = bitar.map((b) => b.energi).sort((a, b) => a - b);
  const median = sorterad[Math.floor(sorterad.length / 2)] || 0.5;

  let forra = null;
  return bitar.map((b, n) => {
    const { del, etikett, energi } = b;
    let roll;
    if (del.typ === 'intro' || (del.typ === 'outro' && energi < 0.6) || (n === 0 && etikett === 'intro') || n === bitar.length - 1) roll = 'stilla';
    else if (['dub', 'solo', 'bro', 'kor'].includes(del.typ)) roll = 'sarskild';
    else if (['breakdown', 'build'].includes(etikett) || energi < 0.25) roll = del.typ === 'refrang' && energi > 0.55 ? 'lyft' : 'stilla';
    else if (etikett === 'drop' || (del.typ === 'refrang' && energi >= median * 0.8) || energi > 0.8) roll = 'lyft';
    else roll = 'grund';
    const nyans = !!forra && forra.roll === roll && forra.del === del.typ;
    const q = kl((0.2 + 0.8 * energi) * styrka);
    const plats = bygge.manuell ? null : bygge.platser[ROLL[roll]];
    const satt = {
      T: { gain: kl(0.55 + 0.9 * q * bygge.m, 0, 2) },
      c: { brightness: 0.82 + 0.26 * q + p.valens * 0.07, saturation: 0.88 + 0.3 * q, hue: (rnd() - 0.5) * 0.05 },
      v: { amount: 0.68 - 0.28 * q },
      /* kalejdoskopet i bryggor och dubpauser, men aldrig över elden: den brinner längs bildens nederkant, och speglad runt mitten blir det bara mörker kvar */
      k: { amount: !bygge.lugn && roll === 'sarskild' && (plats ? plats.el : bygge.manuell) !== 'eld' && (p.band === 'Karavanen' || p.band === 'Leonid' || rnd() < 0.4) ? 1 : 0 },
      f: { decay: bygge.lugn ? 0.02 : del.typ === 'dub' ? 0.86 : roll === 'stilla' ? 0.5 : 0.02 + 0.25 * q },   // dubpausen får långa ekon, som i ljudet
    };
    if (plats) {
      const u = bygge.egna[plats.el].map((x) => kl(x + (nyans ? (rnd() - 0.5) * 0.25 : 0)));
      const lage = elementLage(plats.el, kl(roll === 'lyft' ? q * 1.15 : roll === 'stilla' ? q * 0.6 : q), p, u);
      delete lage.layers; delete lage.scale;   // formen ligger fast, annars hoppar bilden
      satt[plats.id] = lage;
      satt.s = { index: ROLL[roll] };
    }
    forra = { roll, del: del.typ };
    return { t: b.t, glid: nyans ? takt * 2 : Math.max(1.2, takt), roll, del: del.typ, rubrik: del.rubrik, etikett, energi, nyans, satt };
  });
}

/* Besökarens egna reglage i manuellt läge: fyra per element och en knapp för det som händer en gång. */
export const REGLAGE = {
  eld: { nod: 'fire', reglage: [['height', 'Flamhöjd', 'Flame height'], ['heat', 'Hetta', 'Heat'], ['wind', 'Vind', 'Wind'], ['embers', 'Gnistor', 'Embers']], sla: ['flare', 'Flamma upp', 'Flare up'] },
  vatten: { nod: 'water', reglage: [['waves', 'Vågor', 'Waves'], ['flow', 'Ström', 'Current'], ['depth', 'Djup', 'Depth'], ['rain', 'Regn', 'Rain']], sla: ['drop', 'Droppe', 'Drop'] },
  jord: { nod: 'earth', reglage: [['cracks', 'Sprickor', 'Cracks'], ['growth', 'Växtlighet', 'Growth'], ['minerals', 'Mineraler', 'Minerals'], ['fold', 'Veckning', 'Folding']], sla: ['quake', 'Skalv', 'Quake'] },
  hav: { nod: 'epic-waters', reglage: [['life', 'Liv', 'Life'], ['swell', 'Dyning', 'Swell'], ['light', 'Ljus', 'Light'], ['depth', 'Djup', 'Depth']], sla: ['pulse', 'Puls', 'Pulse'] },
  luft: { nod: 'air', reglage: [['wind', 'Vind', 'Wind'], ['clouds', 'Moln', 'Cloud'], ['swirl', 'Virvlar', 'Eddies'], ['streaks', 'Stråk', 'Streaks']], sla: ['gust', 'Vindpust', 'Gust'] },
};
export const NAMN = { eld: ['Eld', 'Fire'], vatten: ['Vatten', 'Water'], jord: ['Jord', 'Earth'], luft: ['Luft', 'Air'], hav: ['Epic Waters', 'Epic Waters'] };
