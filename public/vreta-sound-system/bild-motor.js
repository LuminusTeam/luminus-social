/* Vreta Sound System – bildmotorn: Patchwerk (Anders Bjarby, MIT, se patchwerk/KALLA.md) ritar bilden till sången som spelas.
   Hämtas först när besökaren öppnar bilden (bild.js). Ljudet rörs inte: sidans vanliga spelare spelar, och motorn läser
   bara var i sången den är. Samma fil hämtas en gång till för att analyseras (takt, slag, energi, sektioner).
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
import { Graph } from './patchwerk/graph/graph.js';
import { Renderer } from './patchwerk/engine/renderer.js';
import { createReader } from './patchwerk/audio/features.js';
import * as regi from './bild-regi.js';

export { regi };
const ANALYS_HZ = 32000;   // analysen behöver inte mer, och en sång tar då en tredjedel av minnet
const sparade = new Map(); // fil → { reader, mono, sampleRate }, de tre senaste

async function analysera(url, avbruten, grid) {
  if (sparade.has(url)) return sparade.get(url);
  const svar = await fetch(url);
  if (!svar.ok) throw new Error('HTTP ' + svar.status);
  const data = await svar.arrayBuffer();
  if (avbruten()) return null;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let ctx;
  try { ctx = new OAC(1, 1, ANALYS_HZ); } catch (e) { ctx = new OAC(1, 1, 44100); }
  const buffer = await new Promise((ok, nej) => { const p = ctx.decodeAudioData(data, ok, nej); if (p && p.then) p.then(ok, nej); });
  if (avbruten()) return null;
  const mono = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) mono[i] += d[i] / buffer.numberOfChannels;
  }
  const analys = await new Promise((ok, nej) => {
    const arbetare = new Worker(new URL('./patchwerk/audio/worker.js', import.meta.url), { type: 'module' });
    const kopia = mono.slice();
    arbetare.onmessage = (e) => { if (e.data.result) { ok(e.data.result); arbetare.terminate(); } };
    arbetare.onerror = (e) => { nej(new Error(e.message || 'analysen gick inte att köra')); arbetare.terminate(); };
    arbetare.postMessage({ samples: kopia, sampleRate: buffer.sampleRate }, [kopia.buffer]);
  });
  /* sajtens egen uppmätta takt (mixerns mätning) går före Patchwerks: i långsam dub hör Patchwerk ofta dubbelt tempo */
  if (grid && grid.b && grid.b.length > 8) { analys.beats = Float64Array.from(grid.b); analys.bpm = grid.bpm; analys.downbeat = 0; }
  const ut = { reader: createReader(analys), mono, sampleRate: buffer.sampleRate };
  sparade.set(url, ut);
  while (sparade.size > 3) sparade.delete(sparade.keys().next().value);
  return ut;
}

/* skapa({ canvas, audio, lugn, vidAndring }) → styrningen som bild.js talar med */
export function skapa({ canvas, audio, lugn = false, vidAndring = () => {} }) {
  const graph = new Graph();
  const renderer = new Renderer(canvas, graph);   // kastar om WebGL 2 saknas; bild.js visar då varför
  const st = {
    lat: null, profil: null, bygge: null, partitur: [], ljud: null, variant: 0,
    auto: true, manuell: 'eld', havsscen: null, styrka: 1, igang: false, raf: 0,
    glid: new Map(), nu: -1, laddar: false, fel: '', bildrutor: 0, ms: 0, skala: 1, bredd: 1280, hojd: 720,
  };
  let senast = performance.now(), klockaLjud = 0, klockaVagg = senast, token = 0;

  function sattDirekt(satt) {
    for (const [id, par] of Object.entries(satt)) for (const [namn, v] of Object.entries(par)) { graph.setParam(id, namn, v); st.glid.delete(id + '.' + namn); }
  }
  function glidTill(satt, sek, nu) {
    for (const [id, par] of Object.entries(satt)) for (const [namn, till] of Object.entries(par)) {
      const nod = graph.nodes.get(id); if (!nod) continue;
      const fran = nod.params[namn];
      if (typeof fran !== 'number' || Math.abs(fran - till) < 1e-4) continue;
      st.glid.set(id + '.' + namn, { id, namn, fran, till, t0: nu, sek: Math.max(0.05, sek) });
    }
  }
  function byggOm({ behallLjud = true } = {}) {
    if (!st.lat) return;
    st.profil = regi.profil(st.lat, st.variant);
    st.bygge = regi.byggPatch(st.profil, { manuell: st.auto ? false : st.manuell, lugn, havsscen: st.auto ? null : st.havsscen });
    graph.load(st.bygge.patch);
    st.glid.clear(); st.nu = -1;
    if (!behallLjud) st.ljud = null;
    skrivPartitur();
    vidAndring();
  }
  function skrivPartitur() {
    st.partitur = st.auto && st.bygge ? regi.partitur(st.profil, st.bygge, st.ljud ? st.ljud.reader.analysis : null, { styrka: lugn ? 0.5 : st.styrka }) : [];
    st.nu = -1;
    if (!st.auto) graph.setParam('T', 'gain', lugn ? 0.3 : Math.min(2, 0.4 + st.styrka * st.bygge.m));
  }

  /* var i sången: spelarens klocka står stilla mellan sina uppdateringar, så bilden räknar själv vidare däremellan */
  function tid(nu) {
    const t = audio.currentTime || 0;
    if (t !== klockaLjud) { klockaLjud = t; klockaVagg = nu; }
    return audio.paused ? t : t + Math.min(0.25, (nu - klockaVagg) / 1000) * (audio.playbackRate || 1);
  }
  function ruta(nu) {
    st.raf = st.igang ? requestAnimationFrame(ruta) : 0;
    if (document.hidden) { senast = nu; return; }
    const wallDt = Math.min(0.1, (nu - senast) / 1000); senast = nu;
    const spelar = !audio.paused && !!st.lat;
    const t = st.lat ? tid(nu) : nu / 1000;

    if (st.partitur.length) {
      let n = 0;
      for (let i = 0; i < st.partitur.length; i++) if (st.partitur[i].t <= t + 0.05) n = i; else break;
      if (n !== st.nu) {
        const h = st.partitur[n];
        if (st.nu < 0 || Math.abs(n - st.nu) > 1 || n < st.nu) sattDirekt(h.satt); else glidTill(h.satt, h.glid, nu);   // ett hopp i sången landar direkt
        st.nu = n; vidAndring();
      }
    }
    for (const [k, g] of st.glid) {
      const x = Math.min(1, (nu - g.t0) / 1000 / g.sek), e = x * x * (3 - 2 * x);
      graph.setParam(g.id, g.namn, g.fran + (g.till - g.fran) * e);
      if (x >= 1) st.glid.delete(k);
    }
    const rate = audio.playbackRate || 1;
    const dt = st.lat ? (spelar ? wallDt * rate : 0) : wallDt;
    try {
      renderer.frame({ time: t, dt: lugn ? dt * 0.5 : dt, wallDt, playing: spelar || !st.lat, reader: st.ljud ? st.ljud.reader : null, mono: st.ljud ? st.ljud.mono : null, sampleRate: st.ljud ? st.ljud.sampleRate : 44100 });
    } catch (e) { st.fel = String(e.message || e); st.igang = false; vidAndring(); return; }

    /* håll bilden flytande: blir rutorna för långa ritas den mindre och skalas upp */
    st.ms = st.ms * 0.95 + wallDt * 1000 * 0.05; st.bildrutor++;
    if (st.bildrutor > 150 && st.ms > 30 && st.skala > 0.4) { st.skala *= 0.75; st.bildrutor = 0; st.ms = 16; storlek(st.bredd, st.hojd); }
  }
  function storlek(b, h) {
    st.bredd = b; st.hojd = h;
    const w = Math.max(320, Math.round(b * st.skala / 2) * 2), hh = Math.max(180, Math.round(h * st.skala / 2) * 2);
    if (renderer.w !== w || renderer.h !== hh) renderer.setResolution(w, hh);
  }

  return {
    st, regi, graph, renderer,
    start() { if (st.igang || st.fel) return; st.igang = true; senast = performance.now(); st.raf = requestAnimationFrame(ruta); },
    stopp() { st.igang = false; cancelAnimationFrame(st.raf); },
    storlek(b, h) { st.bildrutor = 0; storlek(b, h); },
    /* lat = { titel, fil, url, bpm, version, band, album, lyr, grid } eller null när inget spelas */
    async laddaLat(lat) {
      const min = ++token;
      if (!lat) { st.lat = null; return; }
      if (st.lat && st.lat.fil === lat.fil) { st.lat = lat; return; }
      st.lat = lat; st.variant = 0; st.ljud = sparade.get(lat.url) || null; st.fel = '';
      byggOm();
      if (st.ljud) return;
      st.laddar = true; vidAndring();
      try {
        const ljud = await analysera(lat.url, () => min !== token, lat.grid);
        if (min !== token || !ljud) return;
        st.ljud = ljud; st.laddar = false;
        skrivPartitur(); vidAndring();
      } catch (e) { if (min === token) { st.laddar = false; st.analysfel = String(e.message || e); vidAndring(); } }
    },
    nyTolkning() { st.variant++; byggOm(); },
    sattAuto(pa) { st.auto = !!pa; byggOm(); },
    sattManuell(el, havsscen) { st.manuell = el; if (typeof havsscen === 'number') st.havsscen = havsscen; if (!st.auto) byggOm(); },
    sattStyrka(v) { st.styrka = v; if (st.bygge) skrivPartitur(); },
    /* manuellt läge: ett reglage på elementet, eller det som händer en gång (droppe, skalv, vindpust, flamma) */
    sattReglage(namn, andel) {
      const nod = graph.nodes.get('e0'); if (!nod || st.auto) return;
      const def = graph.def(nod).params.find((q) => q.name === namn); if (!def) return;
      graph.setParam('e0', namn, def.min + (def.max - def.min) * andel);
    },
    reglage(namn) {
      const nod = graph.nodes.get('e0'); if (!nod) return 0.5;
      const def = graph.def(nod).params.find((q) => q.name === namn); if (!def) return 0.5;
      return (nod.params[namn] - def.min) / (def.max - def.min);
    },
    sla(namn) {
      if (st.auto || !graph.nodes.get('e0')) return;
      graph.setParam('e0', namn, 1);
      st.glid.set('e0.' + namn, { id: 'e0', namn, fran: 1, till: 0, t0: performance.now() + 120, sek: namn === 'flare' || namn === 'pulse' ? 1.2 : 0.2 });
    },
    lage() {
      const h = st.partitur[st.nu] || null;
      const pl = st.bygge ? (st.auto ? (h ? st.bygge.platser[{ stilla: 0, grund: 1, lyft: 2, sarskild: 3 }[h.roll]] : st.bygge.platser[1]) : st.bygge.platser[0]) : null;
      return { profil: st.profil, handelse: h, element: pl ? pl.el : null, havScen: st.bygge ? st.bygge.havScen : 0, laddar: st.laddar, analyserad: !!st.ljud, fel: st.fel, auto: st.auto };
    },
  };
}
