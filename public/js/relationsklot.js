/* Relationsklotet: kollektivets relationer som ett klot man kan snurra på (vretacollective.com/#relationer).
   Direction, Ideas, text and design by MS, editing and generation by AI.
   Relationsklot.html(lang) ger vyns HTML. Relationsklot.start(rot) kopplar in den. Relationsklot.oppna(id) väljer en punkt.
   Data byggs med tools/relationer/bygg.py: en båge mellan två personer är deras kommentarer på varandras inlägg.
   Ritas på canvas med egen 3D-matematik, utan bibliotek. Står stilla vid prefers-reduced-motion. Sparar ingenting. */
(function () {
  'use strict';
  function pl(n, en, fl) { return n === 1 ? en : n + ' ' + fl; }
  var T = {
    sv: {
      loc: 'sv-SE', src: '/data/relationer.json', k: 'Relationer', h: 'Kollektivets väv',
      p: 'Varje punkt är någon i kollektivet, samlad kring sitt team. Ansiktet visas när du väljer någon. En båge betyder att minst en av dem har kommenterat den andras inlägg. Ju fler kommentarer, desto tjockare båge. På håll syns bara de starkaste. Zooma in, så kommer de svagare fram. Romberna är platser, trianglarna band och låtar och rektanglarna arbetsprov. De runda skivorna är Vreta Sound Systems utgivna skivor, och bågarna dit visar vem som har varit med.',
      ai: function (d) { return 'Alla utom Mattias Seger är AI-skapade, och kommentarerna likaså. Räknat till och med ' + d + '.'; },
      s1: 'punkter', s2: 'bågar', s3: 'kommentarer',
      hint: function (t) { return 'Dra för att snurra, zooma ' + (t ? 'med två fingrar' : 'med plus och minus') + '. Tryck på en punkt för att se ansiktet och relationerna, två gånger för att läsa om personen.'; },
      zin: 'Zooma in', zut: 'Zooma ut', pause: 'Stanna klotet', play: 'Låt klotet snurra', reset: 'Visa hela klotet',
      canvas: 'Ett klot med kollektivets medarbetare, team, favoritplatser, skivor, låtar och arbetsprov som punkter, sammanbundna med bågar. Samma innehåll finns som lista längre ned.',
      filt: 'Visa ett team eller ett slag', alla: 'Alla', list: 'Alla punkter som lista', och: 'och', stang: 'Stäng',
      topp: 'Flest kommentarer mellan', ggr: function (n) { return pl(n, 'en kommentar', 'kommentarer'); },
      rel: function (n, a, b) { return !a ? 'De har kommenterat varandras inlägg ' + n + ' gånger.' : a + ' har kommenterat inlägg av ' + b + (n === 1 ? ' en gång.' : ' ' + n + ' gånger.'); }, visas: function (k) { return ' Här är ' + (k === 1 ? 'en' : k === 2 ? 'två' : 'tre') + '.'; },
      till: function (a, b) { return a + ' till ' + b; }, samtal: 'Flest kommentarer med', fler: function (n) { return 'Visa ' + n + ' till'; },
      inga: 'Inga kommentarer i flödet ännu.', ms: 'Mattias är en verklig person. Hans kommentarer visas inte här.', capp: function (n) { return n ? 'kommentarer med ' + pl(n, 'en person', 'personer') : 'inga kommentarer i flödet ännu'; }, capt: function (n) { return pl(n, 'en medlem', 'medlemmar'); }, capo: function (n) { return pl(n, 'en person', 'personer'); },
      las: 'Läs mer', omk: 'Läs om ', prof: 'Till profilen', tprof: 'Till teamet', team: 'Team', med: 'Medlemmar', plats: 'Favoritplatser', musik: 'Band och låtar', prov: 'Arbetsprov',
      delas: 'Favoritplats för', spelar: 'Spelar här', lat: 'Låten hör till', aim: 'AI-skapad musik', paskiva: 'På skivan', skapad: 'Har skapat låten', kor: 'Sjunger i kören', medv: 'Medverkande', latar: 'Låtar', disk: 'Diskografi', tdisk: 'Hela diskografin', tskiva: 'Till skivan', tsang: 'Teamets sång', vss: '/vreta-sound-system', caps: function (l, p) { return pl(l, 'en låt', 'låtar') + ', ' + p + ' medverkande'; }, provav: 'Arbetsprov av', provalt: 'AI-skapat arbetsprov: ', langd: 'Längd ',
      r: { plats: function (a, b) { return b + ' är en av favoritplatserna för ' + a + '.'; }, band: function (a, b) { return a + ' spelar i ' + b + '.'; }, lat: function (a, b) { return 'Låten ”' + b + '” hör till ' + a + '.'; }, prov: function (a, b) { return a + ' har gjort arbetsprovet.'; }, skiva: function (a, b, r) { return a + ' på skivan ' + b + ': ' + r + '.'; }, spar: function (a, b) { return 'Låten ”' + a + '” finns på skivan ' + b + '.'; }, kor: function (a, b) { return a + ' sjunger i kören på ”' + b + '”.'; }, teamlat: function (a, b) { return '”' + b + '” är teamets egen sång.'; } },
      tips: 'Tryck på en annan person för att läsa kommentarerna mellan dem.', q1: '”', q2: '”', intern: 'Kommentaren handlar om internt arbete och citeras inte här.', svnot: '', fel: 'Klotet kunde inte laddas. Prova att ladda om sidan.', laddar: 'Klotet laddas …', ljus: 'Ljuset i kollektivet. Avbildas aldrig som människa.'
    },
    en: {
      loc: 'en-GB', src: '/data/en/relationer.json', k: 'Relations', h: 'The weave of the collective',
      p: 'Each dot is someone in the collective, gathered around their team. The face shows when you select someone. An arc means at least one of them has commented on the other’s posts. The more comments, the thicker the arc. From a distance only the strongest show. Zoom in and the weaker ones appear. Diamonds are places, triangles are bands and songs, and rectangles are work samples. The round discs are the albums released by Vreta Sound System, and their arcs show who took part.',
      ai: function (d) { return 'Everyone except Mattias Seger is AI-created, and so are the comments. Counted up to ' + d + '.'; },
      s1: 'points', s2: 'arcs', s3: 'comments',
      hint: function (t) { return 'Drag to spin, zoom ' + (t ? 'with two fingers' : 'with plus and minus') + '. Press a dot to see the face and its relations, twice to read about the person.'; },
      zin: 'Zoom in', zut: 'Zoom out', pause: 'Stop the globe', play: 'Let the globe spin', reset: 'Show the whole globe',
      canvas: 'A globe with the members, teams, favourite places, albums, songs and work samples of the collective as points, joined by arcs. The same content is available as a list further down.',
      filt: 'Show one team or one kind', alla: 'All', list: 'All points as a list', och: 'and', stang: 'Close',
      topp: 'Most comments between', ggr: function (n) { return pl(n, 'one comment', 'comments'); },
      rel: function (n, a, b) { return !a ? 'They have commented on each other’s posts ' + n + ' times.' : a + ' has commented on posts by ' + b + (n === 1 ? ' once.' : ' ' + n + ' times.'); }, visas: function (k) { return ' Here ' + (k === 1 ? 'is one' : k === 2 ? 'are two' : 'are three') + '.'; },
      till: function (a, b) { return a + ' to ' + b; }, samtal: 'Most comments with', fler: function (n) { return 'Show ' + n + ' more'; },
      inga: 'No comments in the feed yet.', ms: 'Mattias is a real person. His comments are not shown here.', capp: function (n) { return n ? 'comments with ' + pl(n, 'one person', 'people') : 'no comments in the feed yet'; }, capt: function (n) { return pl(n, 'one member', 'members'); }, capo: function (n) { return pl(n, 'one person', 'people'); },
      las: 'Read more', omk: 'Read about ', prof: 'Go to the profile', tprof: 'Go to the team', team: 'Team', med: 'Members', plats: 'Favourite places', musik: 'Bands and songs', prov: 'Work sample',
      delas: 'A favourite place of', spelar: 'Play here', lat: 'The song belongs to', aim: 'AI-created music', paskiva: 'On the album', skapad: 'Made the song', kor: 'Sing in the choir', medv: 'Credits', latar: 'Songs', disk: 'Discography', tdisk: 'The full discography', tskiva: 'Go to the album', tsang: 'The team’s song', vss: '/vreta-sound-system/en', caps: function (l, p) { return pl(l, 'one song', 'songs') + ', ' + p + ' credited'; }, provav: 'Work sample by', provalt: 'AI-created work sample: ', langd: 'Length ',
      r: { plats: function (a, b) { return b + ' is one of the favourite places of ' + a + '.'; }, band: function (a, b) { return a + ' plays in ' + b + '.'; }, lat: function (a, b) { return 'The song “' + b + '” belongs to ' + a + '.'; }, prov: function (a, b) { return a + ' made the work sample.'; }, skiva: function (a, b, r) { return a + ' on the album ' + b + ': ' + r + '.'; }, spar: function (a, b) { return 'The song “' + a + '” is on the album ' + b + '.'; }, kor: function (a, b) { return a + ' sings in the choir on “' + b + '”.'; }, teamlat: function (a, b) { return '“' + b + '” is the team’s own song.'; } },
      tips: 'Press another person to read the comments between them.', q1: '“', q2: '”', intern: 'The comment is about internal work and is not quoted here.', svnot: 'Comments that have not been translated are shown in Swedish.', fel: 'The globe could not be loaded. Try reloading the page.', laddar: 'Loading the globe …', ljus: 'The light of the collective. Never depicted as a human.'
    }
  };
  /* teamfärgerna ur Väven 3.1 (public/css/vaven.css) */
  var LAG = { etern: '#7B2340', kallan: '#1E5A78', myceliet: '#E4572E', blomman: '#F1C9C3', lunden: '#2E4B3C', barken: '#8E9C7E', pollen: '#E8B54A', 'tradgard': '#2F5D3A', 'hantverk': '#9A4A32' };
  var BG = '#141210', INK = '#F4EEE6', RULE = '#3A342D';
  function farg(n) { if (!n.k) return INK; return LAG[n.k] || LAG[String(n.k).split('-')[0]] || INK; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function html(lang) {
    var L = T[lang === 'en' ? 'en' : 'sv'];
    return '<section class="rk" aria-labelledby="rk-h" data-lang="' + (lang === 'en' ? 'en' : 'sv') + '" translate="no" data-innehall><div class="wrap rk-g">' +
      '<div class="rk-txt"><span class="rk-k">' + L.k + '</span><h1 id="rk-h" tabindex="-1">' + L.h + '</h1><p>' + L.p + '</p><p class="rk-meta rk-ai"></p></div><ul class="rk-stat" aria-hidden="true"></ul>' +
      '<div class="rk-filt"><div class="rk-chips" role="group" aria-label="' + L.filt + '"></div></div>' +
      '<div class="rk-desc" hidden></div>' +
      '<div class="rk-stage"><div class="rk-duk"><div class="rk-cw"><canvas class="rk-cv" role="img" aria-label="' + esc(L.canvas) + '"></canvas><div class="rk-lab" aria-hidden="true"></div></div><div class="rk-zoom"><button type="button" class="rk-chip rk-z" data-z="-1" aria-label="' + L.zut + '">−</button><button type="button" class="rk-chip rk-z" data-z="1" aria-label="' + L.zin + '">+</button></div></div>' +
      '<p class="rk-hint">' + L.laddar + '</p><p class="rk-cap" hidden></p>' +
      '<div class="rk-ctl"><button type="button" class="rk-chip rk-spin" aria-pressed="false">' + L.pause + '</button><button type="button" class="rk-chip rk-reset" hidden>' + L.reset + '</button></div></div>' +
      '<div class="rk-pane" tabindex="-1"></div>' +
      '</div><div class="wrap"><details class="rk-list"><summary>' + L.list + '</summary><div class="rk-list-in"></div></details></div></section>';
  }

  var klot = null, vantar = null;

  function Globe(sec, D) {
    var L = T[sec.dataset.lang] || T.sv, $ = function (q) { return sec.querySelector(q); }, cv = $('.rk-cv'), ctx = cv.getContext('2d');
    var N = D.n, E = D.e, idx = {}, i;
    N.forEach(function (n, j) { idx[n.id] = j; n.nb = []; n.kids = []; n.c = 0; n.pr = n.g === 'person'; });
    E.forEach(function (e, j) { N[e[0]].nb.push([e[1], j]); N[e[1]].nb.push([e[0], j]); if (e[3] === 'samtal') { N[e[0]].c += e[2]; N[e[1]].c += e[2]; } });
    N.forEach(function (n, j) { (n.lag || (n.h ? [n.h] : [])).forEach(function (h) { if (idx[h] != null) N[idx[h]].kids.push(j); }); });
    N.forEach(function (n) { n.nb.sort(function (a, b) { return E[b[1]][2] - E[a[1]][2]; }); });
    var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(4711);
    N.forEach(function (n) { var a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), r = 1.7 + rnd() * 1.3; n.s0 = [r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a)]; n.dl = rnd() * 0.35; });
    var maxc = Math.max.apply(null, N.map(function (n) { return n.c; }).concat([1]));
    N.forEach(function (n) { n.r = n.g === 'team' ? 9 : n.g === 'skiva' ? 8.5 : n.pr ? 9.5 + 7 * Math.sqrt(n.c / maxc) : 5; });
    /* Teamen sprids jämnt över klotet och medarbetarna samlas kring sitt första team, de med flest kommentarer närmast mitten.
       Platser, musik, skivor och arbetsprov ligger kvar där underlaget lagt dem. */
    (function () {
      var lag = N.filter(function (n) { return n.g === 'team'; });
      lag.forEach(function (t, i) { var y = 1 - (i + 0.5) / lag.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; t.p = [Math.cos(a) * r, y, Math.sin(a) * r]; t.r = 13; });
      lag.forEach(function (t) {
        var m = N.filter(function (n) { return n.pr && n.h === t.id; }).sort(function (a, b) { return b.c - a.c; }), c = t.p;
        var u = Math.abs(c[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d = u[0] * c[0] + u[1] * c[1] + u[2] * c[2];
        u = [u[0] - c[0] * d, u[1] - c[1] * d, u[2] - c[2] * d]; var ul = Math.hypot(u[0], u[1], u[2]); u = [u[0] / ul, u[1] / ul, u[2] / ul];
        var v = [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]];
        m.forEach(function (n, i) { var w = 0.11 + 0.054 * Math.sqrt(i), f = i * 2.39996, sx = Math.sin(w) * Math.cos(f), sy = Math.sin(w) * Math.sin(f), cw = Math.cos(w);
          n.p = [c[0] * cw + u[0] * sx + v[0] * sy, c[1] * cw + u[1] * sx + v[1] * sy, c[2] * cw + u[2] * sx + v[2] * sy]; });
      });
    })();
    var totalt = E.reduce(function (s, e) { return s + (e[3] === 'samtal' ? e[2] : 0); }, 0);

    var RAD = 0.335, W = 0, H = 0, dpr = 1, k0 = 1, zoom = 1, zt = 1, ZMIN = 0.75, ZMAX = 2.6, yaw = 0, pitch = 0.2, vy = 0, vp = 0, sel = -1, sel2 = -1, hov = -1, filt = null;
    var tgt = null, intro = 0, t0 = 0, last = 0, lastTouch = 0, spin = true, vis = false, dirty = true, raf = 0, hold = 0, slapp = 0;
    var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, calm = mq.matches;
    var pulses = [], lastDraw = 0, draws = 0;
    /* börja med den som har flest kommentarer framåt */
    (function () { var b = N[N.reduce(function (m, n, j) { return n.c > N[m].c ? j : m; }, 0)].p; yaw = Math.atan2(-b[0], b[2]) - 0.3; pitch = Math.max(-0.5, Math.min(0.5, Math.atan2(b[1], Math.hypot(b[0], b[2])) - 0.1)); })();
    var ark = new Image(), arkOk = false; ark.onload = function () { arkOk = true; kick(); }; ark.src = D.ark.src;

    function size() {
      sec.style.setProperty('--rk-hdr', hdr() + 'px'); tona(); var b = cv.getBoundingClientRect(); if (!b.width) return; dpr = Math.min(window.devicePixelRatio || 1, b.width < 500 ? 1.5 : 2);
      W = Math.max(260, Math.round(b.width)); H = W; k0 = Math.max(0.68, Math.min(1.05, W / 620)); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); wcache = {}; lab.classList.toggle('sm', W < 440); dirty = true;
    }
    function rot(p, k) { var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp; z = p[1] * sp + z * cp; return [x * k, y * k, z * k]; }
    function proj(v) { var R = W * RAD * zoom, s = 3.4 / (3.4 - v[2]); return [W / 2 + v[0] * R * s, H / 2 - v[1] * R * s, s, v[2]]; }
    function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3); }
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')'; }
    function iFilt(n) { return !filt || (filt[0] === 'g' ? n.g === filt[1] : (n.g === 'team' && n.id === filt[1]) || (n.pr && (n.h === filt[1] || (n.lag || []).indexOf(filt[1]) >= 0))); }
    var akt = null;
    function setAkt() {
      akt = N.map(function (n, j) { if (sel2 >= 0) return j === sel || j === sel2; if (sel < 0) return iFilt(n); return j === sel; });
      if (sel >= 0 && sel2 < 0) { N[sel].nb.forEach(function (x) { akt[x[0]] = true; }); N[sel].kids.forEach(function (j) { akt[j] = true; }); (N[sel].lag || [N[sel].h]).forEach(function (h) { if (idx[h] != null) akt[idx[h]] = true; }); }
    }
    setAkt();
    function pos(n, k) { var e = ease((k - n.dl) / 0.65); return e >= 1 ? n.p : [n.s0[0] + (n.p[0] - n.s0[0]) * e, n.s0[1] + (n.p[1] - n.s0[1]) * e, n.s0[2] + (n.p[2] - n.s0[2]) * e]; }
    var lab = $('.rk-lab'), els = [], shown = [], wcache = {};
    N.forEach(function (n) { var e = document.createElement('span'); e.className = 'rk-l'; e.textContent = n.name; lab.appendChild(e); els.push(e); shown.push(0); });
    function lw(t, fs) { var w = wcache[fs + t]; if (w) return w; ctx.font = '600 ' + fs + 'px "Instrument Sans", system-ui, sans-serif'; return (wcache[fs + t] = Math.ceil(ctx.measureText(t).width)); }
    function pts(a, b, lift, k, steps) {
      var om = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), so = Math.sin(om) || 1e-6, h = lift * (0.07 + 0.24 * om / Math.PI), out = [], n; steps = Math.round(steps * (0.7 + 0.45 * om)); n = Math.max(2, Math.round(steps * k));
      for (var j = 0; j <= n; j++) { var t = j / steps, s1 = Math.sin((1 - t) * om) / so, s2 = Math.sin(t * om) / so, r = 1 + h * Math.sin(Math.PI * t); out.push(proj(rot([a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2], r))); }
      return out;
    }
    function put(B, key, style, w, p0, p1) { var b = B[key] || (B[key] = { s: style, w: w, d: [] }); b.d.push(p0[0], p0[1], p1[0], p1[1]); }
    function stroke(B) { for (var key in B) { var b = B[key], d = b.d, lx = NaN, ly = NaN; ctx.strokeStyle = b.s; ctx.lineWidth = b.w; ctx.beginPath(); for (var j = 0; j < d.length; j += 4) { if (d[j] !== lx || d[j + 1] !== ly) ctx.moveTo(d[j], d[j + 1]); ctx.lineTo(lx = d[j + 2], ly = d[j + 3]); } ctx.stroke(); } }
    /* så många kommentarer krävs för att en båge ska synas på det här avståndet */
    function thr() { return zoom <= 1 ? 8 + (1 - zoom) * 40 : zoom <= 1.6 ? 8 - (zoom - 1) / 0.6 * 5 : Math.max(1, 3 - (zoom - 1.6) / 0.6 * 2); }
    function syn(e) { return e[3] === 'samtal' ? clamp((e[2] - thr()) / (1 + thr() * 0.2) + 1) : clamp((zoom - 1.2) / 0.3); }
    var nf = new Float32Array(N.length), VB = [0.7, 1.1, 1.7, 2.5, 3.4];
    function vb(w) { return w >= 40 ? 4 : w >= 20 ? 3 : w >= 10 ? 2 : w >= 4 ? 1 : 0; }

    function form(n, x, y, r, a) { /* plats: romb, musik: triangel, arbetsprov: rektangel */
      ctx.fillStyle = rgba(INK, a); ctx.beginPath();
      if (n.g === 'plats') { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r, y); }
      else if (n.g === 'musik') { ctx.moveTo(x - r * 0.8, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x - r * 0.8, y + r); }
      else ctx.rect(x - r, y - r * 0.8, r * 2, r * 1.6);
      ctx.closePath(); ctx.fill();
    }
    function ansikte(j) { return j === hov || j === sel || j === sel2 || (sel >= 0 && akt[j]); }
    function rad(n, q, j) { return (!n.pr || n.s ? 1 : !ansikte(j) ? 0.4 : j === sel || j === sel2 || j === hov ? 1 : 0.62) * n.r * k0 * q[2] * (zoom > 1 ? Math.pow(zoom, n.pr ? 0.55 : 0.2) : zoom) * (j === sel || j === sel2 ? 1.3 : 1) * (j === hov ? 1.12 : 1); }

    function draw(now) {
      var k = intro, j, n, q, s, e, B = {}, R = W * RAD * zoom;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var m, pv, pt, a1;
      for (m = -2; m <= 2; m++) { var la = m * 0.5236, cr = Math.cos(la), sr = Math.sin(la); pv = null; for (s = 0; s <= 28; s++) { a1 = s / 28 * 6.2832; pt = proj(rot([Math.cos(a1) * cr, sr, Math.sin(a1) * cr], 1)); if (pv && pt[3] > 0) put(B, 'g', rgba(INK, 0.07 * k), 1, pv, pt); pv = pt; } }
      stroke(B);
      var P = N.map(function (o) { return proj(rot(pos(o, k), 1)); });
      var ak = ease((k - 0.55) / 0.45);
      for (j = 0; j < N.length; j++) nf[j] = N[j].pr || N[j].g === 'team' || N[j].g === 'skiva' ? 1 : Math.max(0.62, clamp((zoom - 1.2) / 0.3));
      if (ak > 0) {
        B = {}; ctx.lineJoin = 'round';
        for (j = 0; j < E.length; j++) {
          e = E[j]; var par = sel2 >= 0 ? (e[0] === sel && e[1] === sel2) || (e[0] === sel2 && e[1] === sel) : e[0] === sel || e[1] === sel, hi = sel >= 0 && par, fl = syn(e), base;
          if (sel >= 0) { if (!hi) continue; base = sel2 >= 0 ? 0.95 : 0.34 + 0.5 * Math.min(1, e[2] / 20); }
          else { if (!fl) continue; var inne = akt[e[0]] && akt[e[1]], ena = akt[e[0]] || akt[e[1]]; base = (!filt ? 0.24 + 0.4 * Math.min(1, e[2] / 40) : inne || (filt[0] === 'g' && ena) ? 0.6 : 0.03) * fl; }
          if (base < 0.02) continue;
          var a0 = P[e[0]], b0 = P[e[1]]; if (a0[3] < -0.1 && b0[3] < -0.1 && !hi) continue;
          if ((a0[0] < -30 && b0[0] < -30) || (a0[0] > W + 30 && b0[0] > W + 30) || (a0[1] < -30 && b0[1] < -30) || (a0[1] > H + 30 && b0[1] > H + 30)) continue;
          var v = vb(e[2]), bq = Math.round(base * 8) / 8 || 0.06, pp = pts(N[e[0]].p, N[e[1]].p, 1, ak, hi ? 16 : W < 500 && zoom > 1.3 ? 8 : 12), key = v + '_' + bq + (hi ? 'h' : '');
          for (s = 1; s < pp.length; s++) { var fr = pp[s][3] + pp[s - 1][3] > 0; if (!fr && !hi) continue; put(B, key + fr, rgba('#E8B54A', fr ? bq : bq * 0.22), VB[v] * (hi ? 1.25 : 1) * k0, pp[s - 1], pp[s]); }
        }
        stroke(B);
        if (sel >= 0 && sel2 < 0) { B = {}; var hem = N[sel].g === 'team' ? N[sel].kids : (N[sel].lag || [N[sel].h]).map(function (h) { return idx[h]; }); hem.forEach(function (o) { if (o == null) return; var pq = pts(N[sel].p, N[o].p, 0.5, 1, 14); for (var t = 1; t < pq.length; t++) { var f2 = pq[t][3] + pq[t - 1][3] > 0; put(B, f2 ? 'f' : 'b', rgba(INK, f2 ? 0.55 : 0.14), 1.1, pq[t - 1], pq[t]); } }); ctx.setLineDash([2, 5]); stroke(B); ctx.setLineDash([]); }
        if (!calm && k >= 1) { /* ljus som vandrar längs samtalen */
          if (pulses.length < 6 && Math.random() < 0.08) { var ca = []; for (j = 0; j < E.length; j++) if (sel < 0 ? syn(E[j]) === 1 && akt[E[j][0]] && akt[E[j][1]] : sel2 >= 0 ? j === edgeOf(sel, sel2) : E[j][0] === sel || E[j][1] === sel) ca.push(j); if (ca.length) pulses.push({ e: ca[(Math.random() * ca.length) | 0], t: now, d: 1700 + Math.random() * 1500, r: Math.random() < 0.5 }); }
          for (j = pulses.length - 1; j >= 0; j--) { var pu = pulses[j], f = (now - pu.t) / pu.d; if (f >= 1) { pulses.splice(j, 1); continue; } e = E[pu.e]; var pz = pts(N[e[pu.r ? 1 : 0]].p, N[e[pu.r ? 0 : 1]].p, 1, 1, 22); pz = pz[Math.min(pz.length - 1, Math.round(f * (pz.length - 1)))]; if (pz[3] > -0.2) { var al = Math.sin(Math.PI * f) * (pz[3] > 0 ? 1 : 0.35); ctx.fillStyle = rgba(INK, 0.22 * al); ctx.beginPath(); ctx.arc(pz[0], pz[1], 6 * pz[2], 0, 6.2832); ctx.fill(); ctx.fillStyle = rgba(INK, 0.95 * al); ctx.beginPath(); ctx.arc(pz[0], pz[1], 1.8 * pz[2], 0, 6.2832); ctx.fill(); } }
        }
      }
      var ord = N.map(function (_, o) { return o; }).sort(function (a, b) { return P[a][3] - P[b][3]; });
      for (var o = 0; o < ord.length; o++) {
        j = ord[o]; n = N[j]; q = P[j]; var act = akt[j], front = q[3] > 0, a = (front ? 1 : 0.22 + 0.5 * clamp(1 + q[3] * 4)) * (act ? 1 : 0.13) * (act && (sel >= 0 || filt) ? 1 : nf[j]), r = rad(n, q, j), c = farg(n);
        if (a < 0.02 || q[0] < -r || q[0] > W + r || q[1] < -r || q[1] > H + r) continue;
        if (n.pr && !n.s && !ansikte(j)) { /* en punkt i teamets färg; ansiktet visas först när noden väljs */
          ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = rgba(INK, a * 0.9); ctx.lineWidth = 1.5; ctx.stroke(); /* ljus kant, så att också de mörka teamfärgerna syns */
        } else if (n.pr && !n.s) {
          ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(q[0], q[1], r + 2, 0, 6.2832); ctx.fill();
          if (arkOk) { ctx.globalAlpha = a; ctx.fillStyle = BG; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.2832); ctx.fill(); ctx.drawImage(ark, (n.a % D.ark.k) * D.ark.s, ((n.a / D.ark.k) | 0) * D.ark.s, D.ark.s, D.ark.s, q[0] - r, q[1] - r, r * 2, r * 2); ctx.globalAlpha = 1; }
        } else if (n.pr) { ctx.fillStyle = rgba('#E8B54A', 0.25 * a); ctx.beginPath(); ctx.arc(q[0], q[1], r * 1.7, 0, 6.2832); ctx.fill(); ctx.fillStyle = rgba(INK, a); ctx.beginPath(); ctx.arc(q[0], q[1], r * 0.6, 0, 6.2832); ctx.fill(); }
        else if (n.g === 'team') { ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.2832); ctx.fill(); ctx.strokeStyle = rgba(INK, a); ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(q[0], q[1], r + 5, 0, 6.2832); ctx.lineWidth = 1; ctx.stroke(); }
        else if (n.g === 'skiva') { ctx.fillStyle = rgba(BG, a); ctx.strokeStyle = rgba(n.farg, a); ctx.lineWidth = 1.5; [1, 0.72].forEach(function (f) { ctx.beginPath(); ctx.arc(q[0], q[1], r * f, 0, 6.2832); if (f === 1) ctx.fill(); ctx.stroke(); }); ctx.fillStyle = rgba(n.farg, a); ctx.beginPath(); ctx.arc(q[0], q[1], r * 0.42, 0, 6.2832); ctx.fill(); ctx.fillStyle = rgba(BG, a); ctx.beginPath(); ctx.arc(q[0], q[1], r * 0.1, 0, 6.2832); ctx.fill(); }
        else form(n, q[0], q[1], r, a);
        if (j === sel || j === sel2) { ctx.strokeStyle = rgba(INK, 0.95); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], r + 6, 0, 6.2832); ctx.stroke(); }
      }
      /* namn: viktigast först, inga krockar */
      var nu2 = {};
      if (k > 0.75) {
        var la2 = ease((k - 0.75) / 0.25), cand = [], fs = W < 440 ? 12 : 13, boxes = [], max = (W < 440 ? 11 : 17) + (sel >= 0 ? 10 : 0) + (zoom > 1.4 ? 8 : 0);
        for (j = 0; j < N.length; j++) { q = P[j]; if (q[3] < 0.15 || !akt[j] || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H || (sel < 0 && !filt && nf[j] < 0.6) || (zoom > 1.12 && Math.hypot(q[0] - W / 2, q[1] - H / 2) > W * 0.42)) continue; n = N[j]; cand.push([j, (j === sel || j === sel2 ? 1000 : 0) + (j === hov ? 500 : 0) + (n.g === 'team' ? 22 : n.r) + q[3] * 9 + (sel >= 0 && n.pr && sel2 < 0 && edgeOf(sel, j) >= 0 ? E[edgeOf(sel, j)][2] : 0)]); }
        cand.sort(function (a, b) { return b[1] - a[1]; }); [sel, sel2].forEach(function (x) { if (x >= 0) { var g = P[x], gr = rad(N[x], g, x) + 2; boxes.push([g[0] - gr, g[1] - gr, g[0] + gr, g[1] + gr]); max++; } });
        boxes.push([W - 62, H - 106, W, H]); max++; /* zoomknapparna */ var ans = []; for (j = 0; j < N.length; j++) if (akt[j] && P[j][3] > 0.05 && nf[j] > 0.5 && (N[j].pr || N[j].g === 'team' || N[j].g === 'skiva')) ans.push([P[j][0], P[j][1], rad(N[j], P[j], j) * 0.86, j]);
        for (o = 0; o < cand.length && boxes.length < max; o++) {
          j = cand[o][0]; n = N[j]; q = P[j]; var tw = lw(n.name, fs), rr = rad(n, q, j) + 7, hh = fs * 0.8, must = j === sel || j === sel2, bx = null, lx = 0, ly = 0;
          var op = [[q[0] - tw / 2, q[1] + rr + hh], [q[0] + rr, q[1]], [q[0] - rr - tw, q[1]], [q[0] - tw / 2, q[1] - rr - hh]];
          for (var oi = 0; oi < 4 && !bx; oi++) { var cx = Math.max(4, Math.min(W - tw - 4, op[oi][0])), cy = op[oi][1]; if ((Math.abs(cx - op[oi][0]) > 0.5 && oi % 3) || cy < hh || cy > H - hh) continue; var tb = [cx - 4, cy - hh, cx + tw + 4, cy + hh], cl = boxes.some(function (b) { return tb[0] < b[2] && tb[2] > b[0] && tb[1] < b[3] && tb[3] > b[1]; }); if (!cl) cl = ans.some(function (g) { if (g[3] === j) return false; var dx = Math.max(tb[0] + 4 - g[0], 0, g[0] - tb[2] + 4), dy = Math.max(tb[1] + 3 - g[1], 0, g[1] - tb[3] + 3); return dx * dx + dy * dy < g[2] * g[2]; }); if (!cl && zoom > 1.12) cl = [[tb[0], tb[1]], [tb[2], tb[1]], [tb[0], tb[3]], [tb[2], tb[3]]].some(function (z) { return Math.hypot(z[0] - W / 2, z[1] - H / 2) > W * 0.465; }); if (!cl) { bx = tb; lx = cx; ly = cy; } }
          if (!bx && !must) continue; if (!bx) { lx = Math.max(4, Math.min(W - tw - 4, op[0][0])); ly = Math.min(H - hh, op[0][1]); bx = [lx - 4, ly - hh, lx + tw + 4, ly + hh]; }
          boxes.push(bx); var el = els[j]; el.style.transform = 'translate(' + Math.round(lx) + 'px,' + Math.round(ly - 10) + 'px)'; el.style.opacity = ((0.8 + 0.2 * clamp(q[3] * 2)) * la2).toFixed(2); nu2[j] = 1;
        }
      }
      for (j = 0; j < N.length; j++) { var w2 = nu2[j] ? 1 : 0; if (shown[j] !== w2) { els[j].style.visibility = w2 ? 'visible' : 'hidden'; shown[j] = w2; } }
      cv._P = P;
    }

    function frame(now) {
      raf = 0; if (!vis || document.hidden) return;
      var dt = Math.min(64, now - (last || now)); last = now;
      if (mq.matches !== calm) { calm = mq.matches; ctl(); }
      if (intro < 1) { if (calm) intro = 1; else { if (!t0) t0 = now; intro = Math.min(1, (now - t0) / 2600); } dirty = true; }
      if (tgt && now >= hold) { var dy = Math.atan2(Math.sin(tgt[0] - yaw), Math.cos(tgt[0] - yaw)), dp = tgt[1] - pitch, sp = calm ? 1 : Math.min(1, dt / 260); yaw += dy * sp; pitch += dp * sp; dirty = true; if (Math.abs(dy) < 0.002 && Math.abs(dp) < 0.002) tgt = null; }
      else if (Math.abs(vy) > 0.00002 || Math.abs(vp) > 0.00002) { yaw += vy * dt; pitch += vp * dt; var fr = Math.pow(0.9965, dt); vy *= fr; vp *= fr; dirty = true; }
      else if (spin && !calm && sel < 0 && now - lastTouch > 2400 && intro >= 1) { yaw += dt * 0.0001; dirty = true; }
      if (Math.abs(zt - zoom) > 0.0015) { zoom += (zt - zoom) * (calm ? 1 : Math.min(1, dt / 160)); dirty = true; sec.querySelector('.rk-cw').classList.toggle('lins', zoom > 1.12); cv.style.backgroundSize = (zoom * 93) + '% ' + (zoom * 93) + '%'; var zb = sec.querySelectorAll('.rk-z'); zb[0].setAttribute('aria-disabled', String(zt <= ZMIN + 0.001)); zb[1].setAttribute('aria-disabled', String(zt >= ZMAX - 0.001)); }
      pitch = Math.max(-1.15, Math.min(1.15, pitch));
      var busy = drag || (tgt && now >= hold) || intro < 1 || Math.abs(zt - zoom) > 0.0015 || Math.abs(vy) > 0.00002;
      if (!calm) dirty = true;
      if (dirty && W && (busy || now - lastDraw >= 31)) { draw(now); dirty = false; lastDraw = now; draws++; }
      raf = requestAnimationFrame(frame);
    }
    function kick() { dirty = true; if (!raf && vis && !document.hidden) raf = requestAnimationFrame(frame); }
    function setZoom(z) { zt = Math.max(ZMIN, Math.min(ZMAX, z)); lastTouch = performance.now(); kick(); }
    function rulla(y) { if (y) window.scrollBy({ top: y, behavior: calm ? 'auto' : 'smooth' }); }
    function hdr() { var h = document.querySelector('header.top'), p = h && getComputedStyle(h).position; return (p === 'sticky' || p === 'fixed') && h.offsetHeight < window.innerHeight * 0.5 ? h.offsetHeight : 0; }

    function visa(h) { h.focus({ preventScroll: true }); var r = h.getBoundingClientRect(), t = hdr() + 16; if (r.top < t) rulla(r.top - t); else if (r.bottom > window.innerHeight - 60) rulla(Math.min(r.bottom - window.innerHeight + 200, r.top - t)); }
    /* ---------- panel ---------- */
    var pane = $('.rk-pane'), desc = $('.rk-desc'), cap = $('.rk-cap'), hint = $('.rk-hint'), resetBtn = $('.rk-reset'), spinBtn = $('.rk-spin');
    function edgeOf(a, b) { var nb = N[a].nb; for (var j = 0; j < nb.length; j++) if (nb[j][0] === b) return nb[j][1]; return -1; }
    function ctl() { spinBtn.hidden = calm || sel >= 0; }
    function prick(n) { return n.pr && !n.s ? face(n, 28) : '<i class="rk-dot rk-' + n.g + '"' + (n.k || n.farg ? ' style="' + (n.farg ? 'color:' + n.farg : 'background:' + farg(n)) + '"' : '') + '></i>'; }
    function face(n, s) { var f = s / D.ark.s; return '<i class="rk-face" style="width:' + s + 'px;height:' + s + 'px;background-image:url(' + D.ark.src + ');background-size:' + (D.ark.k * D.ark.s * f) + 'px auto;background-position:' + (-(n.a % D.ark.k) * s) + 'px ' + (-((n.a / D.ark.k) | 0) * s) + 'px;border-color:' + farg(n) + '"></i>'; }
    function chip(j, extra) { return '<button type="button" class="rk-chip" data-n="' + j + '"' + (extra || '') + '>' + prick(N[j]) + esc(N[j].name) + '</button>'; }
    function dag(d) { return new Date(d + 'T12:00:00Z').toLocaleDateString(L.loc, { day: 'numeric', month: 'long', year: 'numeric' }); }
    function citat(e, c) { var fr = N[e[c[1]]], ti = N[e[1 - c[1]]]; return '<blockquote><span' + (c[3] ? ' lang="sv"' : '') + '>' + L.q1 + esc(c[0]) + L.q2 + '</span><cite>' + esc(L.till(fr.name, ti.name)) + ' · ' + dag(c[2]) + '</cite></blockquote>'; }
    function topp(n) { var x = '<span class="rk-k">' + (n.g === 'person' ? esc(n.roll) : esc(gnamn(n.g))) + '</span><h2 tabindex="-1">' + esc(n.name) + '</h2>'; return n.pr && !n.s ? '<div class="rk-top">' + face(n, 84) + '<div>' + x + '</div></div>' : x; }
    function gnamn(g) { for (var j = 0; j < D.grp.length; j++) if (D.grp[j][0] === g) return D.grp[j][1]; return ''; }
    function bild(n) { return '<figure class="rk-fig"><img src="' + esc(n.img) + '" alt="' + esc(L.provalt + n.l) + '" width="' + n.wh[0] + '" height="' + n.wh[1] + '" loading="lazy" decoding="async"><figcaption>' + esc(n.l) + '</figcaption></figure>'; }
    function sub(t) { return '<h3 class="rk-sub">' + t + '</h3>'; }
    function grannar(n, slag) { return n.nb.filter(function (x) { return E[x[1]][3] === slag; }); }
    function start() {
      var t = E.filter(function (e) { return e[3] === 'samtal'; }).slice().sort(function (a, b) { return b[2] - a[2]; }).slice(0, 6);
      return sub(L.topp) + '<ol class="rk-topp">' + t.map(function (e) { var A = N[e[0]], B = N[e[1]]; return '<li><button type="button" data-par="' + e[0] + ',' + e[1] + '"><span class="rk-tva">' + face(A, 40) + face(B, 40) + '</span><span><b>' + esc(A.name) + ' ' + L.och + ' ' + esc(B.name) + '</b><small>' + L.ggr(e[2]) + '</small></span></button></li>'; }).join('') + '</ol>';
    }
    function rad2(sj, x) { var e = E[x[1]], n = N[sj], m = N[x[0]]; return '<li><div class="rk-lr">' + chip(x[0]) + '<button type="button" class="rk-ggr" data-rel="' + x[0] + '" aria-label="' + esc(L.ggr(e[2]) + ': ' + n.name + ' ' + L.och + ' ' + m.name) + '">' + L.ggr(e[2]) + ' <span aria-hidden="true">→</span></button></div></li>'; }
    function panel(j) {
      var n = N[j], h = topp(n);
      if (n.g === 'team') return h + (n.om ? '<p>' + esc(n.om[0][1]) + '</p>' : '') + '<p class="rk-go"><a href="#' + esc(n.id) + '">' + L.tprof + ' →</a></p>' + (grannar(n, 'teamlat').length ? sub(L.tsang) + chips(grannar(n, 'teamlat')) : '') + sub(L.med) + '<div class="rk-nb">' + n.kids.map(function (x) { return chip(x); }).join('') + '</div>';
      if (n.pr) {
        h += '<p class="rk-go"><a href="#p-' + esc(n.id) + '">' + L.prof + ' →</a></p>' + (n.s ? '<p>' + L.ljus + '</p>' : '');
        h += '<div class="rk-nb">' + (n.lag || [n.h]).map(function (x) { return chip(idx[x]); }).join('') + (n.om && n.om.length ? '<button type="button" class="rk-chip rk-om">' + L.omk + esc(n.name.split(' ')[0]) + '</button>' : '') + '</div>';
        var s = grannar(n, 'samtal'), f = s.length > 9 ? 7 : s.length;
        if (s.length) { h += '<p class="rk-meta rk-tips">' + L.tips + '</p>' + sub(L.samtal) + '<ul class="rk-rel">' + s.slice(0, f).map(function (x) { return rad2(j, x); }).join('') + '</ul>'; if (s.length > f) h += '<details class="rk-fler"><summary>' + L.fler(s.length - f) + '</summary><ul class="rk-rel">' + s.slice(f).map(function (x) { return rad2(j, x); }).join('') + '</ul></details>'; }
        else if (!n.s) h += '<p class="rk-meta">' + (n.id === 'mattias-seger' ? L.ms : L.inga) + '</p>';
        [['plats', ['plats']], ['musik', ['band', 'lat']]].forEach(function (z) { var l = n.nb.filter(function (x) { return z[1].indexOf(E[x[1]][3]) >= 0; }); if (l.length) h += sub(L[z[0]]) + '<div class="rk-nb">' + l.map(function (x) { return chip(x[0]); }).join('') + '</div>'; });
        var ds = grannar(n, 'skiva'), dk = grannar(n, 'kor');
        if (ds.length || dk.length) h += sub(L.disk) + (ds.length ? '<ul class="rk-rel">' + ds.map(function (x) { return '<li><div class="rk-lr">' + chip(x[0]) + '<span class="rk-meta">' + esc(E[x[1]][5]) + '</span></div></li>'; }).join('') + '</ul>' : '') + (dk.length ? sub(L.kor) + chips(dk) : '') + '<p class="rk-go"><a href="#diskografi-' + esc(n.id) + '">' + L.tdisk + ' →</a></p>';
        grannar(n, 'prov').forEach(function (x) { h += sub(L.prov) + bild(N[x[0]]); });
        return h;
      }
      if (n.g === 'prov') h += bild(n);
      if (n.ljud) h += '<audio controls preload="none" src="' + esc(n.ljud) + '" aria-label="' + esc(n.name) + '"></audio><p class="rk-meta">' + L.langd + esc(n.v) + ' · ' + L.aim + '</p>';
      if (n.g === 'skiva') return h + skivpanel(n);
      if (n.ljud) return h + (n.te ? '<p class="rk-meta">' + esc(n.te) + '</p>' : '') + latpanel(n);
      return h + sub(n.g === 'plats' ? L.delas : n.b ? L.spelar : n.g === 'musik' ? L.lat : L.provav) + '<div class="rk-nb">' + n.nb.map(function (x) { return chip(x[0]); }).join('') + '</div>';
    }
    function rader(l) { return '<dl class="rk-roll">' + l.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd class="rk-nb">' + r[1].map(function (x) { return chip(x); }).join('') + '</dd></div>'; }).join('') + '</dl>'; }
    function chips(l) { return '<div class="rk-nb">' + l.map(function (x) { return chip(x[0]); }).join('') + '</div>'; }
    function skivlank(n, m) { return L.vss + '#' + n.id + (m ? '-lat-' + m : ''); }
    function spar(n) { return grannar(n, 'spar').sort(function (a, b) { return N[a[0]].nr - N[b[0]].nr; }); }
    function medv(n) { var u = {}; n.rol.forEach(function (r) { r[1].forEach(function (x) { u[x] = 1; }); }); return Object.keys(u).length; }
    function skivpanel(n) {
      return '<p class="rk-meta">' + esc(n.kat + ' · ' + n.st + ' · ' + n.band + ' · ' + L.aim) + '</p><figure class="rk-fig rk-oms"><img src="' + esc(n.img) + '" alt="" width="600" height="600" decoding="async"></figure><p class="rk-go"><a href="' + skivlank(n) + '">' + L.tskiva + ' →</a></p>' + sub(L.latar) + chips(spar(n)) + sub(L.medv) + rader(n.rol);
    }
    function latpanel(n) {
      var a = grannar(n, 'spar').map(function (x) { return x[0]; }), s = N[a[0]], agare = n.nb.filter(function (x) { return /^(lat|teamlat)$/.test(E[x[1]][3]); }), kor = grannar(n, 'kor');
      return sub(L.lat) + chips(agare) + (s ? sub(L.paskiva) + '<div class="rk-nb">' + chip(a[0]) + '</div><p class="rk-go"><a href="' + skivlank(s, n.nr) + '">' + L.tskiva + ' →</a></p>' + sub(L.skapad) + rader(s.rol.filter(function (r) { return r[2] > 0; })) : '') + (kor.length ? sub(L.kor) + chips(kor) : '');
    }
    function hideDesc() { desc.hidden = true; desc.innerHTML = ''; }
    function harFokus() { var a = document.activeElement; return !!a && (pane.contains(a) || cap.contains(a) || desc.contains(a) || a === resetBtn); }
    function vrid(p) { var l = Math.hypot(p[0], p[1], p[2]) || 1; tgt = [Math.atan2(-p[0], p[2]), Math.max(-1.1, Math.min(1.1, Math.atan2(p[1] / l, Math.hypot(p[0], p[2]) / l) - 0.1))]; vy = vp = 0; }
    function capt(h) { cap.innerHTML = h + ' <button type="button" class="rk-chip rk-jump">' + L.las + ' <span aria-hidden="true">↓</span></button>'; cap.hidden = false; hint.hidden = true; resetBtn.hidden = false; }
    function select(j, fokus) {
      var had = harFokus(); sel = j; sel2 = -1; pulses.length = 0; lastTouch = performance.now(); hideDesc(); setAkt();
      if (j < 0) { pane.innerHTML = start(); cap.hidden = true; cap.innerHTML = ''; hint.hidden = false; tgt = null; ctl(); if (had) { if (!spinBtn.hidden) spinBtn.focus(); else pane.focus({ preventScroll: true }); } resetBtn.hidden = true; kick(); return; }
      var n = N[j]; vrid(n.p); pane.innerHTML = panel(j);
      capt('<b>' + esc(n.name) + '</b> <span>' + (n.g === 'team' ? L.capt(n.kids.length) : n.pr ? (n.s || n.id === 'mattias-seger' ? '' : L.capp(grannar(n, 'samtal').length)) : n.g === 'skiva' ? L.caps(spar(n).length, medv(n)) : L.capo(n.nb.length)) + '</span>'); ctl();
      if (fokus) visa(pane.querySelector('h2')); kick();
    }
    function relate(a, b, fokus) {
      var ei = edgeOf(a, b); if (ei < 0) { select(b, fokus); return; }
      var e = E[ei], A = N[e[0]], B = N[e[1]], x = N[a], y = N[b], h; sel = a; sel2 = b; pulses.length = 0; lastTouch = performance.now(); hideDesc(); setAkt(); vrid([x.p[0] + y.p[0], x.p[1] + y.p[1], x.p[2] + y.p[2]]);
      h = '<div class="rk-top">' + (A.pr && B.pr ? '<span class="rk-tva">' + face(A, 72) + face(B, 72) + '</span>' : A.pr && !A.s ? face(A, 72) : '') + '<div><h2 tabindex="-1">' + esc(A.name) + ' ' + L.och + ' ' + esc(B.name) + '</h2></div></div>';
      if (e[3] === 'samtal') { var en1 = !e[5][0] ? [B, A] : !e[5][1] ? [A, B] : []; h += '<p>' + L.rel(e[2], en1[0] && esc(en1[0].name), en1[1] && esc(en1[1].name)) + (e[4].length && e[2] > e[4].length ? L.visas(e[4].length) : '') + '</p>' + (!en1.length ? '<p class="rk-meta">' + esc(A.name) + ': ' + e[5][0] + ' · ' + esc(B.name) + ': ' + e[5][1] + '</p>' : '') + (e[4].length ? '' : '<p class="rk-meta">' + L.intern + '</p>') + '<div class="rk-cit">' + e[4].map(function (c) { return citat(e, c); }).join('') + '</div>' + (L.svnot && e[4].some(function (c) { return c[3]; }) ? '<p class="rk-meta">' + L.svnot + '</p>' : ''); }
      else h += '<p>' + esc(L.r[e[3]](A.name, B.name, e[5])) + '</p>' + (B.g === 'prov' ? bild(B) : '') + (B.ljud ? '<audio controls preload="none" src="' + esc(B.ljud) + '" aria-label="' + esc(B.name) + '"></audio><p class="rk-meta">' + L.aim + '</p>' : '');
      pane.innerHTML = h + '<div class="rk-nb">' + chip(a) + chip(b) + '</div>';
      capt('<b>' + esc(A.name) + ' ' + L.och + ' ' + esc(B.name) + '</b> <span>' + (e[3] === 'samtal' ? L.ggr(e[2]) : '') + '</span>'); ctl();
      if (fokus) visa(pane.querySelector('h2')); kick();
    }
    function showDesc(j, fokus) {
      var n = N[j]; if (sel !== j || sel2 >= 0) select(j); if (!n.om || !n.om.length) return;
      desc.innerHTML = topp(n) + '<dl>' + n.om.map(function (x) { return (x[0] ? '<dt>' + esc(x[0]) + '</dt>' : '') + '<dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl><p class="rk-go"><a href="#' + (n.pr ? 'p-' : '') + esc(n.id) + '">' + (n.pr ? L.prof : L.tprof) + ' →</a></p><button type="button" class="rk-chip rk-stang">' + L.stang + '</button>';
      desc.hidden = false; var r = desc.getBoundingClientRect(), top = hdr() + 12, bot = window.innerHeight - 16; if (r.top < top) rulla(r.top - top); else if (r.bottom > bot) rulla(Math.min(r.bottom - bot, r.top - top));
      if (fokus) desc.querySelector('h2').focus({ preventScroll: true });
    }
    function setFilt(v) { filt = v ? [v.slice(0, 1), v.slice(2)] : null; sec.querySelectorAll('.rk-chips .rk-chip').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.f || '') === (v || ''))); }); if (sel >= 0) select(-1); setAkt(); kick(); }

    $('.rk-ai').textContent = L.ai(dag(D.till));
    $('.rk-stat').innerHTML = [[N.length, L.s1], [E.length, L.s2], [totalt, L.s3]].map(function (x) { return '<li><b>' + x[0].toLocaleString(L.loc) + '</b> ' + x[1] + '</li>'; }).join('');
    $('.rk-chips').innerHTML = '<button type="button" class="rk-chip" data-f="" aria-pressed="true">' + L.alla + '</button>' + N.filter(function (n) { return n.g === 'team'; }).map(function (n) { return '<button type="button" class="rk-chip" data-f="t:' + n.id + '" aria-pressed="false">' + prick(n) + esc(n.name) + '</button>'; }).join('') + D.grp.filter(function (g) { return g[0] !== 'team' && g[0] !== 'person'; }).map(function (g) { return '<button type="button" class="rk-chip" data-f="g:' + g[0] + '" aria-pressed="false"><i class="rk-dot rk-' + g[0] + '"></i>' + esc(g[1]) + '</button>'; }).join('');
    $('.rk-list-in').innerHTML = D.grp.map(function (g) { return '<h2 class="rk-sub">' + esc(g[1]) + '</h2><ul class="rk-ul">' + N.map(function (n, j) { return [n, j]; }).filter(function (x) { return x[0].g === g[0]; }).sort(function (a, b) { return a[0].name.localeCompare(b[0].name, L.loc); }).map(function (x) { return '<li><button type="button" data-n="' + x[1] + '" data-lista="1">' + esc(x[0].name) + '</button></li>'; }).join('') + '</ul>'; }).join('');
    var rad3 = $('.rk-chips'); function tona() { rad3.classList.toggle('mer', rad3.scrollWidth - rad3.clientWidth - rad3.scrollLeft > 4); } rad3.addEventListener('scroll', tona, { passive: true });
    rad3.addEventListener('focusin', function (e) { var b = e.target.getBoundingClientRect(), r = rad3.getBoundingClientRect(); if (b.right > r.right - 48) rad3.scrollLeft += b.right - r.right + 48; else if (b.left < r.left + 20) rad3.scrollLeft += b.left - r.left - 20; });
    hint.textContent = L.hint(!!window.matchMedia && matchMedia('(pointer: coarse)').matches); pane.innerHTML = start();

    /* ---------- händelser ---------- */
    function pick(x, y) { var P = cv._P, best = -1, bd = 1e9; if (!P) return -1; for (var j = 0; j < N.length; j++) { var q = P[j]; if (q[3] < -0.02 || (nf[j] < 0.4 && !(akt[j] && (sel >= 0 || filt))) || (sel >= 0 && !akt[j] && nf[j] < 0.4)) continue; var d = Math.hypot(q[0] - x, q[1] - y), r = rad(N[j], q, j), v = d - r * 0.6 - (akt[j] ? 3 : 0) + (1 - Math.min(1, Math.max(0, q[3]))) * 8; /* en nod i klotets kant ska inte ta klicket från en som ligger framför */ if (d < Math.max(r + 5, 20) && v < bd) { bd = v; best = j; } } return best; }
    var drag = null, pt2 = {}, pinch = null, tap = { i: -1, t: 0 };
    function np() { return Object.keys(pt2).length; }
    function pd() { var a = Object.keys(pt2).map(function (q) { return pt2[q]; }); return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); }
    function xy(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    cv.addEventListener('pointerdown', function (e) { if (e.button) return; pt2[e.pointerId] = [e.clientX, e.clientY]; if (np() === 2) { pinch = { d: pd(), z: zt }; drag = null; vy = vp = 0; return; } drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), p: xy(e), moved: false }; tgt = null; vy = vp = 0; lastTouch = drag.t; try { cv.setPointerCapture(e.pointerId); } catch (er) { } kick(); });
    cv.addEventListener('pointermove', function (e) {
      if (pt2[e.pointerId]) pt2[e.pointerId] = [e.clientX, e.clientY];
      if (pinch && np() === 2) { setZoom(pinch.z * pd() / Math.max(20, pinch.d)); return; }
      if (!drag) { if (e.pointerType === 'mouse') { var p = xy(e), h = pick(p[0], p[1]); if (h !== hov) { hov = h; cv.style.cursor = h >= 0 ? 'pointer' : 'grab'; kick(); } } return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(1, now - drag.t); if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) drag.moved = true;
      var s = 2.6 / W / zoom; yaw += dx * s; vy = dx * s / dt; if (e.pointerType !== 'touch' || zoom > 1.3) { pitch += dy * s; vp = dy * s / dt; } else vp = 0; drag.x = e.clientX; drag.y = e.clientY; drag.t = now; lastTouch = now; kick();
    });
    cv.addEventListener('pointerup', function (e) {
      delete pt2[e.pointerId]; if (np() < 2) pinch = null; if (!drag) return; var d = drag; drag = null; lastTouch = performance.now();
      if (d.moved) { if (performance.now() - d.t > 90 || calm) vy = vp = 0; kick(); return; }
      vy = vp = 0; var j = pick(d.p[0], d.p[1]), nu = performance.now(), dbl = j >= 0 && tap.i === j && nu - tap.t < 420; tap = { i: dbl ? -1 : j, t: nu }; hold = dbl || calm ? 0 : nu + 430; clearTimeout(slapp);
      if (j < 0) { if (sel >= 0) select(-1); } else if (dbl) showDesc(j); else if (sel >= 0 && sel2 < 0 && j !== sel && edgeOf(sel, j) >= 0) relate(sel, j);
      else if (j === sel && sel2 < 0) slapp = setTimeout(function () { if (sel === j && sel2 < 0 && desc.hidden) select(-1); }, 430); else select(j);
      if (sel >= 0 && !dbl) { var o = Math.min(cap.getBoundingClientRect().bottom - (window.innerHeight - 12), cv.getBoundingClientRect().top - hdr()); if (o > 0) rulla(o); } kick();
    });
    cv.addEventListener('pointercancel', function (e) { delete pt2[e.pointerId]; if (np() < 2) pinch = null; drag = null; vy = vp = 0; });
    cv.addEventListener('pointerleave', function () { if (hov >= 0) { hov = -1; kick(); } });
    cv.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); setZoom(zt * Math.exp(-e.deltaY * 0.01)); }, { passive: false });
    sec.addEventListener('click', function (e) {
      var c = function (q) { return e.target.closest(q); }, b;
      if ((b = c('[data-n]'))) select(+b.dataset.n, b.dataset.lista ? 1 : 2);
      else if ((b = c('[data-par]'))) { var p = b.dataset.par.split(','); relate(+p[0], +p[1], 2); }
      else if ((b = c('[data-rel]'))) relate(sel, +b.dataset.rel, 1);
      else if (c('.rk-om')) showDesc(sel, true);
      else if (c('.rk-stang')) { hideDesc(); var mus = e.detail > 0, r = cv.getBoundingClientRect(), om = pane.querySelector('.rk-om') || pane; if (mus && r.top < 0) rulla(r.top - hdr() - 12); om.focus({ preventScroll: mus }); }
      else if (c('.rk-jump')) { pane.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); pane.querySelector('h2').focus({ preventScroll: true }); }
      else if ((b = c('.rk-chips .rk-chip'))) setFilt(b.dataset.f);
      else if ((b = c('.rk-z'))) setZoom(zt * (b.dataset.z === '1' ? 1.35 : 1 / 1.35));
      else if (c('.rk-reset')) select(-1);
      else if (c('.rk-spin')) { spin = !spin; spinBtn.setAttribute('aria-pressed', String(!spin)); spinBtn.textContent = spin ? L.pause : L.play; kick(); }
    });
    sec.addEventListener('toggle', function (e) { if (e.target.classList.contains('rk-fler') && e.target.open) { var f = e.target.querySelector('button'); if (f) f.focus(); } }, true);
    sec.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sel >= 0) select(-1); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { size(); kick(); }).observe(cv); else window.addEventListener('resize', function () { size(); kick(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[es.length - 1].isIntersecting; if (vis) { last = 0; kick(); } }, { rootMargin: '80px' }).observe(cv); else vis = true;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { last = 0; kick(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { wcache = {}; kick(); });
    ctl(); size(); kick();
    return { select: select, relate: relate, showDesc: showDesc, setZoom: setZoom, setFilt: setFilt, find: function (id) { return idx[id]; }, state: function () { return { sel: sel, sel2: sel2, intro: intro, zoom: zoom, thr: thr(), draws: draws, calm: calm }; } };
  }

  function start(rot) {
    var sec = rot.querySelector('.rk'); if (!sec || sec.dataset.on) return; sec.dataset.on = '1'; var L = T[sec.dataset.lang];
    fetch(L.src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (D) { klot = Globe(sec, D); sec.querySelector('.rk-cv')._rk = klot; if (vantar) { oppna(vantar); vantar = null; } })
      .catch(function () { delete sec.dataset.on; sec.querySelector('.rk-hint').textContent = L.fel; });
  }
  function oppna(id) { if (!klot) { vantar = id; return; } var j = klot.find(id); if (j != null) klot.select(j); }
  window.Relationsklot = { html: html, start: start, oppna: oppna };
})();
