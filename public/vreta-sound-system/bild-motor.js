/* Vreta Sound System – bildmotorn: Patchwerk (Anders Bjarby, MIT, se patchwerk/KALLA.md) ritar bilden till sången som spelas.
   Hämtas först när besökaren öppnar bilden (bild.js). Ljudet rörs inte: sidans vanliga spelare spelar, och motorn läser
   bara var i sången den är. Samma fil hämtas en gång till för att analyseras (takt, slag, energi, sektioner).
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
import { Graph } from './patchwerk/graph/graph.js';
import { Renderer } from './patchwerk/engine/renderer.js';
import { createReader } from './patchwerk/audio/features.js';
import * as regi from './bild-regi.js';

export { regi };
const ANALYS_HZ = 32000;   // analysen behöver inte mer än så, och i mono tar en sång då drygt en tredjedel av minnet
const sparade = new Map(); // adress → { reader, mono, sampleRate }: sången som spelas och den före

async function analysera(url, signal, grid) {
  if (sparade.has(url)) return sparade.get(url);
  const svar = await fetch(url, { signal });   // byter besökaren sång avbryts hämtningen
  if (!svar.ok) throw new Error('HTTP ' + svar.status);
  const data = await svar.arrayBuffer();
  if (signal.aborted) return null;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let ctx;
  try { ctx = new OAC(1, 1, ANALYS_HZ); } catch (e) { ctx = new OAC(1, 1, 44100); }
  let buffer = await new Promise((ok, nej) => { const p = ctx.decodeAudioData(data, ok, nej); if (p && p.then) p.then(ok, nej); });
  if (signal.aborted) return null;
  const mono = new Float32Array(buffer.length), kanaler = buffer.numberOfChannels, sampleRate = buffer.sampleRate;
  for (let c = 0; c < kanaler; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) mono[i] += d[i] / kanaler;
  }
  buffer = null;   // stereon behövs inte längre
  const analys = await new Promise((ok, nej) => {
    const arbetare = new Worker(new URL('./patchwerk/audio/worker.js', import.meta.url), { type: 'module' });
    const kopia = mono.slice();
    const slut = () => { arbetare.terminate(); signal.removeEventListener('abort', avbryt); };
    const avbryt = () => { slut(); ok(null); };
    signal.addEventListener('abort', avbryt);
    arbetare.onmessage = (e) => { if (e.data.result) { slut(); ok(e.data.result); } };
    arbetare.onerror = (e) => { slut(); nej(new Error(e.message || 'analysen gick inte att köra')); };
    arbetare.postMessage({ samples: kopia, sampleRate }, [kopia.buffer]);
  });
  if (!analys) return null;
  /* sajtens egen uppmätta takt (mixerns mätning) går före Patchwerks: i långsam dub hör Patchwerk ofta dubbelt tempo */
  if (grid && grid.b && grid.b.length > 8) { analys.beats = Float64Array.from(grid.b); analys.bpm = grid.bpm; analys.downbeat = 0; }
  const ut = { reader: createReader(analys), mono, sampleRate };
  sparade.set(url, ut);
  while (sparade.size > 2) sparade.delete(sparade.keys().next().value);
  return ut;
}

/* skapa({ canvas, audio, lugn, vidAndring }) → styrningen som bild.js talar med */
export function skapa({ canvas, audio, lugn = false, vidAndring = () => {} }) {
  const graph = new Graph();
  const renderer = new Renderer(canvas, graph);   // kastar om WebGL 2 saknas; bild.js visar då varför
  const st = {
    lat: null, profil: null, bygge: null, partitur: [], ljud: null, variant: 0,
    auto: true, manuell: 'eld', havsscen: null, styrka: 1, egna: {}, igang: false, raf: 0,
    glid: new Map(), nu: -1, mjukt: false, laddar: false, fel: '', analysfel: '', bildrutor: 0, ms: 16, skala: 1, bredd: 1280, hojd: 720, hoppa: 0,
  };
  let senast = performance.now(), klockaLjud = 0, klockaVagg = senast, avbrytare = null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st.fel = 'grafiken tappades'; st.igang = false; cancelAnimationFrame(st.raf); vidAndring(); });

  function sattDirekt(satt) {
    for (const [id, par] of Object.entries(satt)) for (const [namn, v] of Object.entries(par)) { graph.setParam(id, namn, v); st.glid.delete(id + '.' + namn); }
    st.glid.delete('o.brightness'); graph.setParam('o', 'brightness', 1);
  }
  function glid(id, namn, till, sek, nu, efter) {
    const nod = graph.nodes.get(id); if (!nod) return;
    const fran = nod.params[namn];
    if (typeof fran !== 'number') return;
    if (Math.abs(fran - till) < 1e-4 && !efter) return;
    st.glid.set(id + '.' + namn, { id, namn, fran, till, t0: nu, sek: Math.max(0.05, sek), efter });
  }
  /* Scenbytet: mellan grannar i växeln tonas bilden över. Längre hopp skulle visa scenerna däremellan på vägen, så då
     tonas bilden ned, växeln byter, och bilden tonas upp igen (drygt en sekund, ingen blinkning). */
  function glidTill(satt, sek, nu) {
    const s = satt.s, nod = graph.nodes.get('s');
    const langt = s && nod && Math.abs(nod.params.index - s.index) > 1.01;
    for (const [id, par] of Object.entries(satt)) {
      if (id === 's' && langt) continue;
      for (const [namn, till] of Object.entries(par)) glid(id, namn, till, sek, nu);
    }
    if (langt) glid('o', 'brightness', 0, 0.7, nu, (da) => { st.glid.delete('s.index'); graph.setParam('s', 'index', s.index); glid('o', 'brightness', 1, 0.9, da); });
  }
  function byggOm() {
    if (!st.lat) return;
    st.profil = regi.profil(st.lat, st.variant);
    st.bygge = regi.byggPatch(st.profil, { manuell: st.auto ? false : st.manuell, lugn, havsscen: st.auto ? null : st.havsscen });
    graph.load(st.bygge.patch);
    st.glid.clear(); st.nu = -1; st.mjukt = false;
    if (!st.auto) for (const [namn, andel] of Object.entries(st.egna[st.manuell] || {})) sattAndel(namn, andel);   // besökarens reglage ligger kvar över sångbyten
    skrivPartitur(false);
    vidAndring();
  }
  /* mjukt: partituret skrivs om mitt i bilden (analysen blev klar, styrkan ändrades), och läget glider dit i stället för att hoppa */
  function skrivPartitur(mjukt) {
    st.partitur = st.auto && st.bygge ? regi.partitur(st.profil, st.bygge, st.ljud ? st.ljud.reader.analysis : null, { styrka: lugn ? 0.5 : st.styrka }) : [];
    st.mjukt = !!mjukt && st.nu >= 0; st.nu = -1;
    if (!st.auto && st.bygge) graph.setParam('T', 'gain', lugn ? 0.3 : Math.min(2, 0.4 + st.styrka * st.bygge.m));
  }
  function sattAndel(namn, andel) {
    const nod = graph.nodes.get('e0'); if (!nod) return;
    const def = graph.def(nod).params.find((q) => q.name === namn); if (!def || def.min === undefined) return;
    graph.setParam('e0', namn, def.min + (def.max - def.min) * Math.max(0, Math.min(1, andel)));
  }

  /* var i sången: spelarens klocka står stilla mellan sina uppdateringar, så bilden räknar själv vidare däremellan */
  function tid(nu) {
    const t = audio.currentTime || 0;
    if (t !== klockaLjud) { klockaLjud = t; klockaVagg = nu; }
    return audio.paused ? t : t + Math.max(0, Math.min(0.25, (nu - klockaVagg) / 1000)) * (audio.playbackRate || 1);
  }
  function ruta(nu) {
    st.raf = st.igang ? requestAnimationFrame(ruta) : 0;
    if (document.hidden) { senast = nu; return; }
    const spelar = !audio.paused && !!st.lat;
    /* en pausad sång ger en nästan stilla bild: var fjärde ruta räcker */
    if (st.lat && !spelar && !st.glid.size && (st.hoppa = (st.hoppa + 1) % 4)) return;
    const wallDt = Math.max(0.001, Math.min(0.1, (nu - senast) / 1000)); senast = nu;
    const t = st.lat ? tid(nu) : nu / 1000;

    if (st.partitur.length) {
      let n = 0;
      for (let i = 0; i < st.partitur.length; i++) if (st.partitur[i].t <= t + 0.05) n = i; else break;
      if (n !== st.nu) {
        const h = st.partitur[n];
        if (st.mjukt) glidTill(h.satt, 2, nu);
        else if (st.nu < 0 || n !== st.nu + 1) sattDirekt(h.satt);   // första läget, och ett hopp i sången, landar direkt
        else glidTill(h.satt, h.glid, nu);
        st.mjukt = false; st.nu = n; vidAndring();
      }
    }
    for (const [k, g] of [...st.glid]) {
      const x = Math.max(0, Math.min(1, (nu - g.t0) / 1000 / g.sek)), e = x * x * (3 - 2 * x);
      graph.setParam(g.id, g.namn, g.fran + (g.till - g.fran) * e);
      if (x >= 1) { if (st.glid.get(k) === g) st.glid.delete(k); if (g.efter) g.efter(nu); }
    }
    const rate = audio.playbackRate || 1;
    const dt = st.lat ? (spelar ? wallDt * rate : 0) : wallDt;
    try {
      renderer.frame({ time: t, dt: lugn ? dt * 0.5 : dt, wallDt, playing: spelar || !st.lat, reader: st.ljud ? st.ljud.reader : null, mono: st.ljud ? st.ljud.mono : null, sampleRate: st.ljud ? st.ljud.sampleRate : 44100 });
    } catch (e) { st.fel = String(e.message || e); st.igang = false; vidAndring(); return; }

    /* håll bilden flytande: först under ungefär 22 rutor i sekunden ritas den mindre (en skärm som går i 30 ska inte räknas som trög) */
    if (spelar || !st.lat) { st.ms = st.ms * 0.95 + wallDt * 1000 * 0.05; st.bildrutor++; }
    if (st.bildrutor > 150 && st.ms > 45 && st.skala > 0.45) { st.skala *= 0.75; st.bildrutor = 0; st.ms = 16; storlek(st.bredd, st.hojd); }
  }
  function storlek(b, h) {
    st.bredd = b; st.hojd = h;
    const w = Math.max(320, Math.round(b * st.skala / 2) * 2), hh = Math.max(180, Math.round(h * st.skala / 2) * 2);
    if (renderer.w !== w || renderer.h !== hh) renderer.setResolution(w, hh);
  }

  return {
    st, regi, graph, renderer,
    start() { if (st.igang || st.fel) return; st.igang = true; senast = performance.now(); st.raf = requestAnimationFrame(ruta); },
    /* stängd panel: rutorna stannar, en pågående hämtning avbryts och bara sången som spelas ligger kvar i minnet */
    stopp() {
      st.igang = false; cancelAnimationFrame(st.raf);
      if (avbrytare) { avbrytare.abort(); avbrytare = null; st.laddar = false; }
      for (const k of [...sparade.keys()]) if (!st.lat || k !== st.lat.url) sparade.delete(k);
    },
    storlek(b, h) { st.bildrutor = 0; storlek(b, h); },
    /* en ruta vid klockslaget nu (ms), utan att starta slingan: för prov och för att filma bilden ruta för ruta */
    ruta(nu) { const var_ = st.igang; st.igang = false; ruta(nu); st.igang = var_; },
    /* lat = { titel, fil, url, bpm, version, band, album, lyr, sprak, grid } eller null när inget spelas */
    async laddaLat(lat) {
      if (avbrytare) { avbrytare.abort(); avbrytare = null; }
      st.laddar = false;
      if (!lat) { st.lat = null; vidAndring(); return; }
      const samma = st.lat && st.lat.fil === lat.fil;
      st.lat = lat;
      if (!samma) { st.variant = 0; st.ljud = sparade.get(lat.url) || null; st.fel = ''; st.analysfel = ''; byggOm(); }
      if (st.ljud) { vidAndring(); return; }
      const min = avbrytare = new AbortController();
      st.laddar = true; st.analysfel = ''; vidAndring();
      try {
        const ljud = await analysera(lat.url, min.signal, lat.grid);
        if (min.signal.aborted || !ljud) return;
        st.ljud = ljud; st.laddar = false; avbrytare = null;
        skrivPartitur(true); vidAndring();
      } catch (e) {
        if (min.signal.aborted) return;
        st.laddar = false; avbrytare = null; st.analysfel = String(e.message || e); vidAndring();
      }
    },
    nyTolkning() { st.variant++; byggOm(); },
    sattAuto(pa) { st.auto = !!pa; byggOm(); },
    sattManuell(el, havsscen) { st.manuell = el; if (typeof havsscen === 'number') st.havsscen = havsscen; if (!st.auto) byggOm(); },
    sattStyrka(v) { st.styrka = v; if (st.bygge) skrivPartitur(true); },
    /* manuellt läge: ett reglage på elementet (0–1), eller det som händer en gång (droppe, skalv, vindpust, flamma, puls) */
    sattReglage(namn, andel) { if (st.auto) return; (st.egna[st.manuell] = st.egna[st.manuell] || {})[namn] = andel; sattAndel(namn, andel); },
    reglage(namn) {
      const nod = graph.nodes.get('e0'); if (!nod) return 0.5;
      const def = graph.def(nod).params.find((q) => q.name === namn); if (!def) return 0.5;
      return (nod.params[namn] - def.min) / (def.max - def.min);
    },
    sla(namn) {
      if (st.auto || !graph.nodes.get('e0')) return;
      /* avtryckarna (droppe, skalv, vindpust) nås genom max-noden h bredvid musikens slag; flamma och puls är vanliga reglage */
      const [id, par, sek] = graph.nodes.get('h') && ['drop', 'quake', 'gust'].includes(namn) ? ['h', 'b', 0.25] : ['e0', namn, 1.2];
      const nu = performance.now();
      graph.setParam(id, par, 1);
      st.glid.set(id + '.' + par, { id, namn: par, fran: 1, till: 0, t0: nu + 150, sek });
    },
    lage() {
      const h = st.partitur[st.nu] || null;
      const pl = st.bygge ? (st.auto ? (h ? st.bygge.platser[{ stilla: 0, grund: 1, lyft: 2, sarskild: 3 }[h.roll]] : st.bygge.platser[1]) : st.bygge.platser[0]) : null;
      return { profil: st.profil, handelse: h, element: pl ? pl.el : null, havScen: st.bygge ? st.bygge.havScen : 0, laddar: st.laddar, analyserad: !!st.ljud, fel: st.fel, analysfel: st.analysfel, auto: st.auto };
    },
  };
}
