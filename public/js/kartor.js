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
  function vretaPlan() {
    var hus = function (x, y, bw, bh, namn, extra) { return '<g class="km-hus"><rect x="' + (x - bw / 2) + '" y="' + (y - bh / 2) + '" width="' + bw + '" height="' + bh + '" rx="10"' + (extra || '') + '/><text x="' + x + '" y="' + (y - bh / 2 - 8) + '">' + namn + '</text></g>'; };
    var s = '<svg class="km-svg" viewBox="0 0 600 400" aria-hidden="true">';
    s += '<rect class="km-mark" x="0" y="0" width="600" height="400" rx="24"/>';
    s += '<path class="km-stig" d="M150 120 C230 120 230 120 300 120 S420 110 470 110 M300 120 V225 M150 120 V215 M300 225 C380 225 400 200 480 200 M300 225 C380 250 420 280 480 280 M300 225 V340 M150 215 C140 260 125 300 120 330"/>';
    s += '<ellipse class="km-damm" cx="120" cy="335" rx="70" ry="40"/><text class="km-etikett" x="120" y="388">Dammen</text>';
    s += '<g class="km-odling">' + [0, 1, 2, 3, 4].map(function (i) { return '<line x1="420" y1="' + (255 + i * 12) + '" x2="545" y2="' + (255 + i * 12) + '"/>'; }).join('') + '</g><text class="km-etikett" x="482" y="244">Odlingen</text>';
    s += '<path class="km-tipi" d="M300 300 L330 360 L270 360 Z M300 300 L300 290"/><text class="km-etikett" x="300" y="384">Andligheten</text>';
    s += hus(300, 225, 120, 70, 'Orangeriet', ' class="km-glas"') + hus(300, 120, 110, 60, 'Mötesplatsen') + hus(470, 110, 110, 60, 'Verkstäderna') + hus(150, 120, 100, 56, 'Caféet') + hus(150, 215, 100, 56, 'Köket') + hus(480, 200, 90, 50, 'Boendet');
    s += '<g class="km-trad">' + [[40, 60], [70, 40], [560, 40], [575, 360], [30, 250], [230, 380], [380, 380], [545, 150]].map(function (t) { return '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="14"/>'; }).join('') + '</g>';
    return s + '</svg>';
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
    return '<div class="km-yta" style="aspect-ratio:600/400">' + vretaPlan() + html + '</div>';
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
