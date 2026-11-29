// Procedural, self-drawn desert rocks: faceted boulders with directional light, speckle, cast shadow and sand drift.
(function () {
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var PAL = {
    stone: { base: [176, 160, 136], hi: 1.22, lo: .55, speck: [[96, 84, 68], [226, 212, 184]] },
    sand:  { base: [196, 168, 124], hi: 1.18, lo: .6,  speck: [[120, 92, 58], [236, 214, 170]] },
    dark:  { base: [92, 88, 92],    hi: 1.5,  lo: .5,  speck: [[40, 38, 44], [150, 146, 150]] },
    ore:   { base: [84, 78, 84],    hi: 1.55, lo: .5,  speck: [[34, 32, 38], [140, 134, 140]] }
  };
  function shade(b, k) { return 'rgb(' + Math.max(0, Math.min(255, Math.round(b[0] * k))) + ',' + Math.max(0, Math.min(255, Math.round(b[1] * k))) + ',' + Math.max(0, Math.min(255, Math.round(b[2] * k))) + ')'; }

  // draw one boulder with its base centre at (cx, cy); w = approx width
  function boulder(c, cx, cy, w, h, r, pal, gold) {
    var n = 9 + Math.floor(r() * 4), pts = [], i;
    for (i = 0; i < n; i++) {
      var a = Math.PI + (i / n) * Math.PI * 2 * 1.0; // start at left, go over the top
      var ang = (i / n) * Math.PI * 2;
      var rr = .78 + r() * .32;
      var px = Math.cos(ang) * w / 2 * rr, py = Math.sin(ang) * h * rr;
      if (py > 0) py *= .22; // flat-ish bottom
      pts.push([cx + px, cy - h * .3 + py]);
    }
    // soft cast shadow to lower right + sand drift
    c.save();
    c.fillStyle = 'rgba(70,45,15,.28)';
    c.beginPath(); c.ellipse(cx + w * .18, cy + h * .02, w * .62, h * .2, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(70,45,15,.18)';
    c.beginPath(); c.ellipse(cx + w * .3, cy + h * .06, w * .62, h * .17, 0, 0, 7); c.fill();
    c.restore();
    // facets: fan from an off-centre light point
    var mx = cx - w * .08, my = cy - h * .75;
    c.save();
    c.beginPath(); pts.forEach(function (p, j) { j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.clip();
    for (i = 0; i < n; i++) {
      var p1 = pts[i], p2 = pts[(i + 1) % n];
      var nx = ((p1[0] + p2[0]) / 2 - mx), ny = ((p1[1] + p2[1]) / 2 - my);
      var len = Math.sqrt(nx * nx + ny * ny) || 1;
      // light from upper-left: dot with (-0.6,-0.8)
      var lit = (nx / len) * -.6 + (ny / len) * -.8;
      var k = pal.lo + (pal.hi - pal.lo) * (lit * .5 + .5) + (r() - .5) * .08;
      c.fillStyle = shade(pal.base, k);
      c.beginPath(); c.moveTo(mx, my); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,20,10,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx, my); c.lineTo(p1[0], p1[1]); c.stroke();
    }
    // top highlight + bottom shading
    var gr = c.createLinearGradient(0, cy - h * 1.1, 0, cy);
    gr.addColorStop(0, 'rgba(255,245,220,.28)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(40,25,10,.38)');
    c.fillStyle = gr; c.fillRect(cx - w, cy - h * 1.3, w * 2, h * 1.4);
    // speckle
    var cnt = Math.round(w * h / 28);
    for (i = 0; i < cnt; i++) {
      var sp = pal.speck[r() < .5 ? 0 : 1];
      c.fillStyle = 'rgba(' + sp[0] + ',' + sp[1] + ',' + sp[2] + ',' + (.18 + r() * .3).toFixed(2) + ')';
      c.fillRect(cx + (r() - .5) * w, cy - h * 1.0 + r() * h * 1.0, 1 + r() * 1.6, 1 + r() * 1.2);
    }
    // cracks
    c.strokeStyle = 'rgba(30,20,10,.35)'; c.lineWidth = 1;
    for (i = 0; i < 2; i++) { var sx = cx + (r() - .5) * w * .6, sy = cy - h * (.3 + r() * .6); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (r() - .5) * w * .3, sy + h * .25); c.lineTo(sx + (r() - .5) * w * .3, sy + h * .45); c.stroke(); }
    if (gold) {
      for (i = 0; i < 7; i++) {
        var gx = cx + (r() - .5) * w * .7, gy = cy - h * (.15 + r() * .75), gs = 2 + r() * 3.5;
        c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(gx, gy - gs); c.lineTo(gx + gs, gy); c.lineTo(gx, gy + gs * .7); c.lineTo(gx - gs * .8, gy); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(gx - gs * .3, gy - gs * .6, gs * .5, gs * .4);
      }
    }
    c.restore();
    c.strokeStyle = 'rgba(40,28,14,.55)'; c.lineWidth = 1.4;
    c.beginPath(); pts.forEach(function (p, j) { j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.closePath(); c.stroke();
    // sand drift at the foot
    c.fillStyle = 'rgba(232,208,158,.75)';
    c.beginPath(); c.ellipse(cx - w * .1, cy + h * .02, w * .5, h * .09, 0, 0, 7); c.fill();
  }

  // cluster of boulders in a sprite: variant 0..4
  var cache = {};
  function sprite(kind, variant, scale) {
    var key = kind + variant + '@' + (scale || 1);
    if (cache[key]) return cache[key];
    var pal = PAL[kind === 'ore' ? 'ore' : (variant % 3 === 2 ? 'sand' : 'stone')];
    var gold = kind === 'ore';
    var S = (scale || 1) * 2, W = 120 * S, H = 80 * S;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'); c.scale(S, S);
    var r = rng(900 + variant * 77 + (gold ? 5000 : 0));
    var layouts = [
      [[60, 70, 52, 38]],
      [[44, 70, 46, 34], [80, 68, 34, 24], [64, 74, 22, 14]],
      [[62, 70, 60, 42], [28, 72, 24, 16]],
      [[40, 66, 38, 28], [72, 72, 40, 30], [96, 70, 18, 12], [58, 76, 14, 9]],
      [[60, 72, 40, 46], [90, 72, 22, 16]]
    ];
    layouts[variant % layouts.length].sort(function (a, b) { return a[1] - b[1]; }).forEach(function (b, idx) {
      boulder(c, b[0], b[1], b[2], b[3], r, pal, gold && idx === 0 || (gold && r() < .5));
    });
    // a few loose pebbles
    for (var i = 0; i < 5; i++) {
      var px = 10 + r() * 100, py = 70 + r() * 8, ps = 3 + r() * 5;
      boulder(c, px, py, ps * 2, ps * 1.2, r, pal, false);
    }
    var url = cv.toDataURL('image/png');
    cache[key] = url; return url;
  }

  // scatter on a ground canvas (world coordinates)
  function scatter(c, x, y, size, seed, kind) {
    var r = rng(seed), pal = PAL[kind || 'stone'];
    boulder(c, x, y, size, size * .68, r, pal, false);
  }
  window.NKRocks = { sprite: sprite, scatter: scatter, rng: rng, PAL: PAL };
})();
