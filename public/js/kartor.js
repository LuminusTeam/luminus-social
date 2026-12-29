/* Kartorna på Vreta Collective: Vretas rum, närområdet, Norden och världen.
   Egna kartor (public/data/kartor.json, byggd av scripts/kartor.cjs ur Natural Earth); inget hämtas från någon karttjänst.
   Varje markör är personens porträtt i teamets färg; hovring eller fokus visar vad personen gör.
   Den som är på väg visas på en båge från avreseort till mål, med en glidande punkt.
   AI-skapat (B-051). Direction, Ideas, text and design by MS, editing and generation by AI */
(function (w) {
  'use strict';
  var data = null, laddar = null;
  function ladda() { if (data) return Promise.resolve(data); if (!laddar) laddar = fetch('/data/kartor.json').then(function (r) { return r.json(); }).then(function (j) { data = j; return j; }); return laddar; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var stilla = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Vretas rum: egen illustrerad plan (viewBox 600 × 400) */
  var RUM = {
    motesplatsen: { namn: 'Mötesplatsen', x: 300, y: 120 },
    orangeriet: { namn: 'Orangeriet', x: 300, y: 225 },
    verkstaderna: { namn: 'Verkstäderna', x: 470, y: 110 },
    cafeet: { namn: 'Caféet', x: 150, y: 120 },
    koken: { namn: 'Köket', x: 150, y: 215 },
    odlingen: { namn: 'Odlingen', x: 480, y: 280 },
    dammen: { namn: 'Dammen', x: 120, y: 330 },
    andligheten: { namn: 'Andligheten', x: 300, y: 340 },
    boendet: { namn: 'Boendet', x: 480, y: 200 }
  };
  /* Planen ritas som en skymningsbild sedd uppifrån (Mattias 2026-12-29): tända fönster, glas i orangeriet,
     eld vid tipin, ringar på dammen och ljuspunkter som går längs stigarna. Rummens lägen (RUM) är desamma.
     Färgerna är bildens egna och följer inte dag- och nattläget. Rörelsen ritas bara när besökaren inte har valt minska rörelse. */
  function vretaPlan() {
    var fro = 7, sl = function () { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
    var f = function (v) { return Math.round(v * 10) / 10; };
    var liv = function (attr, varden, dur, start) { return stilla ? '' : '<animate attributeName="' + attr + '" values="' + varden + '" dur="' + dur + 's" begin="' + (start || 0) + 's" repeatCount="indefinite"/>'; };
    var s = '<svg class="km-svg km-plan" viewBox="0 0 600 400" aria-hidden="true"><defs>' +
      '<radialGradient id="kmp-mark" cx="50%" cy="46%" r="78%"><stop offset="0" stop-color="#2d5648"/><stop offset=".58" stop-color="#18352f"/><stop offset="1" stop-color="#0b1b1b"/></radialGradient>' +
      '<radialGradient id="kmp-ljus"><stop offset="0" stop-color="#ffd98a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="kmp-eld"><stop offset="0" stop-color="#fff0b8"/><stop offset=".3" stop-color="#ffab52" stop-opacity=".85"/><stop offset="1" stop-color="#ff7a3c" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="kmp-vatten" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a8fa3"/><stop offset="1" stop-color="#113b52"/></linearGradient>' +
      '<filter id="kmp-mjuk" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<clipPath id="kmp-ram"><rect width="600" height="400" rx="24"/></clipPath></defs><g clip-path="url(#kmp-ram)">';
    s += '<rect width="600" height="400" fill="url(#kmp-mark)"/>';
    /* Ängar och höjdkurvor */
    s += '<g filter="url(#kmp-mjuk)" opacity=".5"><ellipse cx="225" cy="180" rx="70" ry="36" fill="#3f7355"/><ellipse cx="395" cy="318" rx="60" ry="34" fill="#3f7355"/><ellipse cx="70" cy="215" rx="46" ry="60" fill="#35634c"/><ellipse cx="545" cy="290" rx="50" ry="70" fill="#35634c"/></g>';
    s += '<g fill="none" stroke="#9fd6b4" stroke-opacity=".09" stroke-width="1">' + [0, 1, 2, 3, 4].map(function (i) { var k = 60 + i * 46; return '<ellipse cx="' + (300 + i * 6) + '" cy="' + (195 - i * 4) + '" rx="' + (k * 1.45) + '" ry="' + k + '" transform="rotate(-8 300 200)"/>'; }).join('') + '</g>';
    var upptaget = [[240, 60, 360, 150], [415, 50, 525, 140], [100, 62, 200, 160], [100, 187, 200, 243], [435, 153, 525, 225], [240, 168, 360, 260], [410, 232, 555, 318], [50, 285, 195, 395], [255, 295, 360, 395]];
    var ledigt = function (x, y) { return !upptaget.some(function (b) { return x > b[0] - 6 && x < b[2] + 6 && y > b[1] - 6 && y < b[3] + 6; }); };
    /* Ängsblommor */
    s += '<g>'; for (var i = 0; i < 90; i++) { var bx = 10 + sl() * 580, by = 10 + sl() * 380, bf = ['#f1c9c3', '#e8b54a', '#ffffff', '#c9b6f2'][Math.floor(sl() * 4)]; if (ledigt(bx, by)) s += '<circle cx="' + f(bx) + '" cy="' + f(by) + '" r="' + f(0.6 + sl() * 0.7) + '" fill="' + bf + '" opacity="' + f(0.35 + sl() * 0.4) + '"/>'; } s += '</g>';
    /* Ljuset som faller ut ur husen */
    s += [[300, 225, 95], [300, 120, 70], [470, 110, 62], [150, 120, 66], [150, 215, 60], [480, 200, 54]].map(function (l, i) { return '<circle cx="' + l[0] + '" cy="' + l[1] + '" r="' + l[2] + '" fill="url(#kmp-ljus)" opacity=".75">' + liv('opacity', '.75;.6;.8;.7;.75', 5 + i, i * 0.7) + '</circle>'; }).join('');
    /* Stigarna, med ljuspunkter som går mellan rummen */
    var stigar = ['M150 120 C230 120 230 120 300 120', 'M300 120 C370 120 420 110 470 110', 'M300 120 V225', 'M150 120 V215', 'M300 225 C380 225 400 200 480 200', 'M300 225 C380 250 420 280 480 280', 'M300 225 V340', 'M150 215 C140 260 125 300 120 330'];
    var hela = stigar.join(' ');
    s += '<path d="' + hela + '" fill="none" stroke="#081413" stroke-opacity=".55" stroke-width="10" stroke-linecap="round"/><path d="' + hela + '" fill="none" stroke="#cdb98c" stroke-opacity=".5" stroke-width="4.5" stroke-linecap="round"/><path d="' + hela + '" fill="none" stroke="#fff3cf" stroke-opacity=".8" stroke-width="1.3" stroke-dasharray="1 7" stroke-linecap="round"/>';
    s += stilla ? '' : stigar.map(function (p, i) { return '<circle r="2.4" fill="#ffe9a8" opacity="0"><animateMotion dur="' + (5 + (i % 3) * 1.5) + 's" begin="' + (i * 0.9) + 's" repeatCount="indefinite" path="' + p + '" keyPoints="' + (i % 2 ? '1;0' : '0;1') + '" keyTimes="0;1" calcMode="linear"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.88;1" dur="' + (5 + (i % 3) * 1.5) + 's" begin="' + (i * 0.9) + 's" repeatCount="indefinite"/></circle>'; }).join('');
    /* Dammen */
    s += '<path d="M55 332 C50 302 90 289 125 292 C165 296 196 313 190 341 C185 368 140 378 105 374 C75 371 58 357 55 332Z" fill="url(#kmp-vatten)" stroke="#9fe6d8" stroke-opacity=".65" stroke-width="1.5"/>';
    s += '<path d="M72 328 C74 310 100 302 124 304" fill="none" stroke="#d8fbf2" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/><ellipse cx="150" cy="322" rx="13" ry="7" fill="#fff4d6" opacity=".3"/>';
    s += [[105, 345], [150, 322]].map(function (r, i) { return '<ellipse cx="' + r[0] + '" cy="' + r[1] + '" rx="6" ry="3" fill="none" stroke="#d8fbf2" stroke-width="1" opacity="' + (stilla ? '.35' : '0') + '">' + liv('rx', '3;26', 4.5, i * 2.2) + liv('ry', '1.5;13', 4.5, i * 2.2) + liv('opacity', '.7;0', 4.5, i * 2.2) + '</ellipse>'; }).join('');
    s += '<g stroke="#b9d48a" stroke-width="1.3" stroke-linecap="round">' + [[62, 350], [66, 356], [71, 361], [178, 356], [183, 349], [186, 341], [96, 296], [103, 294]].map(function (v) { return '<line x1="' + v[0] + '" y1="' + v[1] + '" x2="' + (v[0] + 1.5) + '" y2="' + (v[1] - 8) + '"/>'; }).join('') + '</g>';
    s += '<rect x="160" y="300" width="26" height="6" rx="1.5" fill="#a9825a" transform="rotate(32 160 300)"/><text class="km-etikett" x="120" y="390">Dammen</text>';
    /* Odlingen */
    s += '<rect x="412" y="246" width="142" height="68" rx="8" fill="none" stroke="#d9c9a0" stroke-opacity=".45" stroke-dasharray="3 4"/>';
    s += [0, 1, 2, 3, 4].map(function (i) { var y = 255 + i * 12, k = ['#8fd07a', '#e8b54a', '#a6d17f', '#f29cb4', '#8fd07a'][i], d = ''; for (var x = 426; x < 544; x += 7) d += '<circle cx="' + x + '" cy="' + f(y + (sl() - 0.5) * 2) + '" r="' + f(1.6 + sl() * 1.2) + '" fill="' + k + '"/>'; return '<rect x="420" y="' + (y - 3.5) + '" width="126" height="7" rx="3.5" fill="#3a2a1f"/>' + d; }).join('') + '<text class="km-etikett" x="482" y="240">Odlingen</text>';
    /* Tipin och elden */
    s += '<circle cx="338" cy="350" r="34" fill="url(#kmp-eld)" opacity=".8">' + liv('r', '30;37;31;35;30', 1.9) + liv('opacity', '.8;.6;.85;.7;.8', 1.3) + '</circle>';
    s += '<g fill="#6f7a80">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var a = i / 8 * Math.PI * 2; return '<circle cx="' + f(338 + Math.cos(a) * 7) + '" cy="' + f(350 + Math.sin(a) * 7) + '" r="1.8"/>'; }).join('') + '</g><circle cx="338" cy="350" r="3.4" fill="#fff0b8"/>';
    s += '<ellipse cx="304" cy="334" rx="26" ry="24" fill="#000" opacity=".3"/><circle cx="300" cy="328" r="24" fill="#e6d3aa" stroke="#8a6b3f" stroke-width="1.2"/><g stroke="#8a6b3f" stroke-width=".9" opacity=".75">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = i / 10 * Math.PI * 2 + 0.2; return '<line x1="300" y1="328" x2="' + f(300 + Math.cos(a) * 24) + '" y2="' + f(328 + Math.sin(a) * 24) + '"/>'; }).join('') + '</g><circle cx="300" cy="328" r="4" fill="#3a2a1f"/><path d="M300 352 L294 344 H306Z" fill="#3a2a1f"/>';
    s += '<g fill="none" stroke="#a9825a" stroke-width="3" stroke-linecap="round"><path d="M352 334 A20 20 0 0 1 358 356"/><path d="M330 372 A20 20 0 0 0 350 368"/></g><text class="km-etikett" x="300" y="390">Andligheten</text>';
    /* Husen: skugga, tak, nock och tända fönster */
    var hus = function (x, y, bw, bh, namn, tak, extra) {
      var x0 = x - bw / 2, y0 = y - bh / 2, fon = '';
      for (var fx = x0 + 10; fx < x0 + bw - 12; fx += 18) fon += '<rect x="' + f(fx) + '" y="' + f(y0 + bh - 3) + '" width="8" height="4.5" rx="1" fill="#ffe2a0"/>';
      return '<g class="km-pl-hus"><rect x="' + (x0 + 5) + '" y="' + (y0 + 7) + '" width="' + bw + '" height="' + bh + '" rx="7" fill="#000" opacity=".38"/>' +
        '<rect x="' + x0 + '" y="' + y0 + '" width="' + bw + '" height="' + bh + '" rx="6" fill="' + tak + '"/>' +
        '<rect x="' + x0 + '" y="' + y + '" width="' + bw + '" height="' + (bh / 2) + '" rx="6" fill="#000" opacity=".16"/>' +
        '<line x1="' + (x0 + 4) + '" y1="' + y + '" x2="' + (x0 + bw - 4) + '" y2="' + y + '" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>' + (extra || '') + fon +
        '<text class="km-etikett" x="' + x + '" y="' + (y0 - 8) + '">' + namn + '</text></g>';
    };
    var rok = function (x, y) { return '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="8" height="8" rx="1.5" fill="#2a2420" stroke="#d9c9a0" stroke-opacity=".5"/>' + (stilla ? '<circle cx="' + (x + 4) + '" cy="' + (y - 9) + '" r="5" fill="#fff" opacity=".2"/>' : [0, 1, 2].map(function (i) { return '<circle cx="' + x + '" cy="' + y + '" r="3" fill="#fff" opacity="0">' + liv('cy', y + ';' + (y - 30), 5, i * 1.7) + liv('cx', x + ';' + (x + 12), 5, i * 1.7) + liv('r', '2.5;9', 5, i * 1.7) + liv('opacity', '.35;0', 5, i * 1.7) + '</circle>'; }).join('')); };
    /* Orangeriet: glas över varmt ljus, med växter innanför */
    var glas = '<g class="km-pl-hus"><rect x="245" y="197" width="120" height="70" rx="7" fill="#000" opacity=".38"/><rect x="240" y="190" width="120" height="70" rx="6" fill="#f6c56a" opacity=".55"/>';
    for (var gi = 0; gi < 26; gi++) glas += '<circle cx="' + f(250 + sl() * 100) + '" cy="' + f(198 + sl() * 54) + '" r="' + f(2.5 + sl() * 3.5) + '" fill="' + (sl() < 0.75 ? '#3f8a55' : '#f29cb4') + '" opacity=".9"/>';
    glas += '<rect class="km-glas" x="240" y="190" width="120" height="70" rx="6" fill="#bff3e6" fill-opacity=".2" stroke="#e3fff7" stroke-width="1.6"/><g stroke="#e3fff7" stroke-opacity=".6" stroke-width=".9">' + [1, 2, 3, 4, 5, 6, 7].map(function (k) { return '<line x1="' + (240 + k * 15) + '" y1="190" x2="' + (240 + k * 15) + '" y2="260"/>'; }).join('') + '<line x1="240" y1="225" x2="360" y2="225" stroke-width="1.6"/></g><text class="km-etikett" x="300" y="182">Orangeriet</text></g>';
    var bord = [[122, 160], [150, 164], [178, 160]].map(function (b) { return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="4.5" fill="#e9dcc0"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="1.2" fill="#ffcf7a"/>'; }).join('');
    var markis = ''; for (var mi = 0; mi < 10; mi++) markis += '<rect x="' + (100 + mi * 10) + '" y="146" width="10" height="7" fill="' + (mi % 2 ? '#f4eee6' : '#c8553d') + '"/>';
    var sedum = ''; for (var si = 0; si < 60; si++) sedum += '<circle cx="' + f(418 + sl() * 104) + '" cy="' + f(83 + sl() * 54) + '" r="' + f(1 + sl() * 1.6) + '" fill="' + (sl() < 0.6 ? '#9ccf86' : '#e8b54a') + '" opacity=".8"/>';
    s += glas + hus(300, 120, 110, 60, 'Mötesplatsen', '#4d566e', '<rect x="285" y="96" width="30" height="12" rx="2" fill="#bff3e6" opacity=".5"/>') +
      '<rect x="409" y="92" width="14" height="36" rx="2" fill="#b5583a"/><rect x="517" y="92" width="14" height="36" rx="2" fill="#b5583a"/>' + hus(470, 110, 110, 60, 'Verkstäderna', '#55824f', sedum) +
      hus(150, 120, 100, 56, 'Caféet', '#b5583a', markis) + bord + hus(150, 215, 100, 56, 'Köket', '#8a5a3c', rok(182, 200)) + hus(480, 200, 90, 50, 'Boendet', '#6b4d7a', '<rect x="452" y="183" width="12" height="9" rx="1.5" fill="#ffe2a0"/><rect x="496" y="183" width="12" height="9" rx="1.5" fill="#ffe2a0"/>');
    /* Träden: skugga och tre lager lövverk */
    s += '<g class="km-pl-trad">' + [[22, 24], [52, 48], [84, 22], [226, 30], [262, 22], [346, 26], [384, 46], [402, 20], [548, 28], [580, 54], [20, 92], [42, 162], [18, 216], [48, 258], [20, 300], [26, 352], [578, 100], [584, 152], [562, 236], [582, 262], [586, 316], [566, 356], [540, 386], [226, 372], [392, 378], [436, 390], [478, 368], [224, 176], [386, 160], [230, 288], [396, 302], [64, 188], [214, 252], [520, 346]].map(function (t) {
      var r = 9 + sl() * 7, x = t[0], y = t[1];
      return '<ellipse cx="' + (x + 4) + '" cy="' + (y + 5) + '" rx="' + f(r) + '" ry="' + f(r * 0.9) + '" fill="#000" opacity=".32"/><circle cx="' + x + '" cy="' + y + '" r="' + f(r) + '" fill="#1d4a33"/><circle cx="' + f(x - r * 0.18) + '" cy="' + f(y - r * 0.2) + '" r="' + f(r * 0.72) + '" fill="#2f6d48"/><circle cx="' + f(x - r * 0.34) + '" cy="' + f(y - r * 0.36) + '" r="' + f(r * 0.4) + '" fill="#58a06a"/>';
    }).join('') + '</g>';
    /* Eldflugor */
    s += '<g fill="#fff6b0">'; for (var e = 0; e < 16; e++) { var ex = 20 + sl() * 560, ey = 20 + sl() * 360; s += '<circle cx="' + f(ex) + '" cy="' + f(ey) + '" r="1.3" opacity="' + (stilla ? '.5' : '0') + '">' + liv('opacity', '0;1;0', f(2.5 + sl() * 4), f(sl() * 5)) + liv('cy', f(ey) + ';' + f(ey - 6) + ';' + f(ey), f(5 + sl() * 4), 0) + '</circle>'; } s += '</g>';
    return s + '</g></svg>';
  }
  /* Grupperar markörer kring en punkt i en spiral så att ingen hamnar helt bakom någon annan */
  function sprid(n, i, r0) { if (n === 1) return [0, 0]; var v = i * 2.399963, r = r0 * Math.sqrt(i + 0.6); return [Math.cos(v) * r, Math.sin(v) * r]; }
  function markor(p, x, y, W, H) {
    var cl = 'km-p' + (p.tk ? '" data-team="' + p.tk : '');
    var st = p.lage;
    var tip = '<span class="km-tip"><b>' + esc(p.namn) + '</b><span>' + esc(st.ortText) + '</span>' + (st.vad ? '<span>' + esc(st.vad) + '</span>' : '') + '<span class="km-tip-rad"><i class="vc-dot ' + st.tillg + '"></i>' + esc(st.tillgText) + ' · ' + esc(st.arbeteText) + '</span></span>';
    var bild = p.foto ? '<img src="' + esc(p.foto) + '" alt="" loading="lazy">' : '<span>' + esc(p.ini) + '</span>';
    return '<a class="' + cl + '" href="#p-' + esc(p.id) + '" style="left:' + (x / W * 100).toFixed(2) + '%;top:' + (y / H * 100).toFixed(2) + '%" aria-label="' + esc(p.namn + ': ' + st.ortText + (st.vad ? ', ' + st.vad : '') + ', ' + st.tillgText) + '"><span class="km-bild ' + st.tillg + '">' + bild + '</span>' + tip + '</a>';
  }
  function ritaKarta(k, lista, ortAv, W, H, vy) {
    var grupper = {}, resor = [], pts = [];
    lista.forEach(function (p) {
      var L = p.lage;
      if (L.rorelse) { var a = ortAv(L.fran), b = ortAv(L.till); if (a && b && k.orter[a] && k.orter[b]) { resor.push({ p: p, a: k.orter[a], b: k.orter[b] }); pts.push(k.orter[a], k.orter[b]); return; } }
      var o = ortAv(L.ortNamn); if (o && k.orter[o]) { (grupper[o] = grupper[o] || []).push(p); pts.push(k.orter[o]); }
    });
    /* Världskartan zoomar in på det område där någon är, med samma proportioner som rutan */
    var vx = 0, vyy = 0, vw = W, vh = H;
    if (vy === 'varlden' && pts.length) {
      var x0 = Math.min.apply(null, pts.map(function (q) { return q[0]; })), x1 = Math.max.apply(null, pts.map(function (q) { return q[0]; }));
      var y0 = Math.min.apply(null, pts.map(function (q) { return q[1]; })), y1 = Math.max.apply(null, pts.map(function (q) { return q[1]; }));
      vw = Math.max(240, (x1 - x0) * 1.5 + 80); vh = vw * H / W;
      if ((y1 - y0) * 1.5 + 80 > vh) { vh = (y1 - y0) * 1.5 + 80; vw = vh * W / H; }
      vw = Math.min(vw, W); vh = Math.min(vh, H);
      vx = Math.max(0, Math.min(W - vw, (x0 + x1) / 2 - vw / 2)); vyy = Math.max(0, Math.min(H - vh, (y0 + y1) / 2 - vh / 2));
    }
    var sk = vw / W, P = function (x, y) { return [(x - vx) / vw * W, (y - vyy) / vh * H]; };
    var svg = '<svg class="km-svg" viewBox="' + vx.toFixed(1) + ' ' + vyy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1) + '" aria-hidden="true"><rect class="km-hav" x="' + vx + '" y="' + vyy + '" width="' + vw + '" height="' + vh + '"/><path class="km-land" vector-effect="non-scaling-stroke" d="' + k.land + '"/>';
    var html = '', namnlappar = '';
    Object.keys(grupper).forEach(function (o) {
      var c = k.orter[o], ps = grupper[o];
      namnlappar += '<text class="km-ort" style="--sk:' + sk.toFixed(3) + '" x="' + c[0] + '" y="' + (c[1] - (18 + Math.min(ps.length, 12) * 1.6) * sk) + '">' + esc(o) + (ps.length > 1 ? ' · ' + ps.length : '') + '</text>';
      ps.forEach(function (p, i) { var d = sprid(ps.length, i, (vy === 'varlden' ? 8 : 9) * sk); var q = P(c[0] + d[0], c[1] + d[1]); html += markor(p, q[0], q[1], W, H); });
    });
    resor.forEach(function (r, i) {
      var a = r.a, b = r.b, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var bo = Math.min(60 * sk, len * 0.35), cx = mx - dy / len * bo, cy = my + dx / len * bo;
      var d = 'M' + a[0] + ' ' + a[1] + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b[0] + ' ' + b[1];
      svg += '<path class="km-resa" vector-effect="non-scaling-stroke" d="' + d + '"/><circle class="km-resmal" cx="' + b[0] + '" cy="' + b[1] + '" r="' + (4 * sk).toFixed(2) + '"/><circle class="km-resstart" cx="' + a[0] + '" cy="' + a[1] + '" r="' + (3 * sk).toFixed(2) + '"/>';
      if (!stilla) svg += '<circle class="km-glid" r="' + (3.5 * sk).toFixed(2) + '"><animateMotion dur="' + (4 + i % 3) + 's" repeatCount="indefinite" path="' + d + '"/></circle>';
      namnlappar += '<text class="km-ort" style="--sk:' + sk.toFixed(3) + '" x="' + b[0] + '" y="' + (b[1] + 16 * sk) + '">' + esc(r.p.lage.till) + '</text>';
      var t = Math.max(0.05, Math.min(0.95, r.p.lage.frac)), u = 1 - t;
      var q = P(u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]);
      html += markor(r.p, q[0], q[1], W, H);
    });
    return '<div class="km-yta" style="aspect-ratio:' + W + '/' + H + '">' + svg + namnlappar + '</svg>' + html + '</div>';
  }
  function ritaVreta(lista) {
    var g = {}; lista.forEach(function (p) { var r = p.lage.rum || 'motesplatsen'; (g[r] = g[r] || []).push(p); });
    var html = '';
    Object.keys(g).forEach(function (r) { var c = RUM[r] || RUM.motesplatsen; g[r].forEach(function (p, i) { var d = sprid(g[r].length, i, 11); html += markor(p, c.x + d[0], c.y + d[1], 600, 400); }); });
    var paus = stilla ? '' : '<p class="km-pausrad"><button type="button" class="km-paus" onclick="var s=this.parentNode.previousElementSibling.querySelector(\'svg\'),p=s.animationsPaused();p?s.unpauseAnimations():s.pauseAnimations();this.textContent=p?\'Pausa rörelsen i bilden\':\'Starta rörelsen i bilden\'">Pausa rörelsen i bilden</button></p>';
    return '<div class="km-yta" style="aspect-ratio:600/400">' + vretaPlan() + html + '</div>' + paus;
  }
  /* lista: [{id, namn, foto, ini, tk, lage:{rum, ortNamn, ortText, rorelse, fran, till, frac, vad, tillg, tillgText, arbeteText, paVreta}}] */
  function rita(el, lista, vy) {
    return ladda().then(function (d) {
      var alias = d.alias || {};
      var ortAv = function (namn) {
        if (!namn) return null; namn = String(namn);
        if (alias[namn]) return alias[namn];
        for (var a in alias) if (namn.indexOf(a) === 0) return alias[a];
        var bas = namn.replace(/\s*\(.*?\)\s*/g, '').split(',')[0].trim();
        if (d.kartor.varlden.orter[bas] || d.kartor.norden.orter[bas]) return bas;
        var keys = Object.keys(d.kartor.varlden.orter).sort(function (x, y) { return y.length - x.length; });
        for (var i = 0; i < keys.length; i++) if (namn.indexOf(keys[i]) >= 0) return keys[i];
        return null;
      };
      var k = d.kartor;
      var paVreta = lista.filter(function (p) { return p.lage.paVreta; });
      var borta = lista.filter(function (p) { return !p.lage.paVreta; });
      var nara = [], norr = [], varld = [], okand = [];
      borta.forEach(function (p) {
        var L = p.lage, o = ortAv(L.rorelse ? L.till : L.ortNamn), o2 = L.rorelse ? ortAv(L.fran) : o;
        if (o && o2 && k.narheten.orter[o] && k.narheten.orter[o2]) nara.push(p);
        else if (o && o2 && k.norden.orter[o] && k.norden.orter[o2]) norr.push(p);
        else if (o && k.varlden.orter[o]) varld.push(p);
        else okand.push(p);
      });
      var del = function (rubrik, inne, n, id) { return '<section class="km-del" id="' + id + '"><h2>' + rubrik + ' <small>' + n + (n === 1 ? ' person' : ' personer') + '</small></h2>' + inne + '</section>'; };
      var s = '';
      s += del('På Vreta', ritaVreta(paVreta), paVreta.length, 'karta-vreta');
      s += del('I närområdet', ritaKarta(k.narheten, nara, ortAv, k.narheten.w, k.narheten.h, 'narheten'), nara.length, 'karta-nara');
      s += del('I Norden', ritaKarta(k.norden, norr, ortAv, k.norden.w, k.norden.h, 'norden'), norr.length, 'karta-norden');
      s += del('I världen', ritaKarta(k.varlden, varld, ortAv, k.varlden.w, k.varlden.h, 'varlden'), varld.length, 'karta-varlden');
      if (okand.length) s += '<p class="hint">Utan plats på kartan: ' + okand.map(function (p) { return '<a href="#p-' + esc(p.id) + '">' + esc(p.namn) + '</a> (' + esc(p.lage.ortText) + ')'; }).join(', ') + '</p>';
      s += '<p class="hint km-kalla">Kartorna ritas av sajten själv utifrån Natural Earth. Inget hämtas från någon karttjänst.</p>';
      if (el && el.isConnected) el.innerHTML = s;
      return s;
    });
  }
  w.VCKartor = { rita: rita, ladda: ladda, RUM: RUM };
})(window);
