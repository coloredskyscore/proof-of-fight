/* Shor Thing: the two characters, drawn in code. Used by the game (js/st.js) and the arcade cabinet (js/arcade.js).
   Keybee: a little brass house key (round bow with a face, cut teeth down the blade) with stubby legs. Post-quantum armor makes it chunkier.
   The Shor Thing: a wobbly purple blob with mismatched googly eyes, a qubit antenna and flailing arms. */
(function () {
  var TAU = Math.PI * 2;

  // Keybee, standing on (x, y) = the point between its feet. s = scale (1 = about 74 px tall).
  // A classic brass house key standing on its tip: a round bow on top (with the keyring hole and the face),
  // a collar, then a long blade with cut teeth down one side, and two stubby legs at the tip. Two little arms wave.
  // o: { t: seconds, run: leg phase in radians, armor: 0-2, scared: 0-1, air: bool, look: -1 (back) to 1 (ahead), squash: 0-1, mouth: 'o'|'smile'|'yell' }
  function keybee(g, x, y, s, o) {
    o = o || {};
    var t = o.t || 0, armor = o.armor || 0, fat = 1 + armor * 0.2, scared = o.scared || 0;
    var sq = o.squash || 0;
    g.save();
    g.translate(x, y);
    g.scale(s * (1 + sq * 0.12), s * (1 - sq * 0.12));
    var bob = o.air ? 0 : Math.abs(Math.sin(o.run || 0)) * 2.2;
    var shake = scared > 0.6 ? Math.sin(t * 60) * 0.8 : 0;
    g.translate(shake, -bob);
    g.lineCap = 'round'; g.lineJoin = 'round';

    var INK = '#3a2608';
    var bcy = -60, brx = 15 * fat, bry = 14 * fat;   // bow
    var top = -46, tip = -10, bw = 5 * fat;           // blade from the collar down to the tip, half-width bw

    // Armor shell behind the key so the face stays readable; a thin rim is drawn again on top
    var ary = 36 * (1 + armor * 0.08), acy = -40;
    if (armor === 1) {
      g.fillStyle = 'rgba(110,200,255,.22)';
      g.beginPath(); g.ellipse(0, bcy, brx + 6, bry + 6, 0, 0, TAU); g.fill();
      hexes(g, 0, bcy, brx + 6, 7, 'rgba(150,220,255,.6)', bry + 6);
    } else if (armor >= 2) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 5);
      g.save(); g.shadowColor = '#4dfcff'; g.shadowBlur = 12 + pulse * 8;
      g.fillStyle = 'rgba(77,252,255,.28)';
      g.beginPath(); g.ellipse(0, acy, brx + 9, ary, 0, 0, TAU); g.fill(); g.restore();
      hexes(g, 0, acy, brx + 9, 6, 'rgba(160,255,255,.6)', ary);
    }

    // Legs: two stubby lines with round shoes, out of the tip of the blade
    var ph = o.run || 0;
    for (var k = 0; k < 2; k++) {
      var a = o.air ? (k ? 0.5 : -0.4) : Math.sin(ph + k * Math.PI) * 0.7;
      var lx = (k ? 2.5 : -2.5), hx = lx + Math.sin(a) * 8, hy = -Math.cos(a) * 8 + bob;
      g.strokeStyle = INK; g.lineWidth = 3.6;
      g.beginPath(); g.moveTo(lx, tip + 1); g.lineTo(hx, hy - 1); g.stroke();
      g.fillStyle = '#ff5a6e'; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(hx + 2, hy, 4.2, 2.8, 0, 0, TAU); g.fill(); g.stroke();
    }

    // Arms: thin lines from the blade, flailing when scared
    var wave = Math.sin(t * (scared > 0.5 ? 22 : 8)) * (scared > 0.5 ? 0.9 : 0.4);
    g.strokeStyle = INK; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-bw, -36); g.quadraticCurveTo(-bw - 8, -34 + wave * 6, -bw - 11, -42 - wave * 8); g.stroke();
    g.beginPath(); g.moveTo(bw + 4, -36); g.quadraticCurveTo(bw + 12, -34 - wave * 6, bw + 15, -42 + wave * 8); g.stroke();
    g.fillStyle = '#fff'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(-bw - 11, -42 - wave * 8, 2.6, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(bw + 15, -42 + wave * 8, 2.6, 0, TAU); g.fill(); g.stroke();

    // Blade: straight back on the left, cut teeth down the right, a rounded tip
    var grad = g.createLinearGradient(-bw, 0, bw + 5, 0);
    grad.addColorStop(0, '#f6cf63'); grad.addColorStop(1, '#b67d1d');
    g.fillStyle = grad; g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-bw, top);
    g.lineTo(bw, top);
    var cuts = [[top + 4, 5], [top + 9, 1], [top + 13, 6], [top + 18, 2], [top + 22, 5.5], [top + 27, 1.5], [top + 31, 3]];
    cuts.forEach(function (c) { g.lineTo(bw + c[1] * fat, c[0]); });
    g.lineTo(bw, tip - 3);
    g.quadraticCurveTo(bw * 0.2, tip + 1, -bw, tip - 2);
    g.closePath(); g.fill(); g.stroke();
    // the groove down the blade
    g.strokeStyle = 'rgba(90,55,8,.55)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-bw * 0.25, top + 3); g.lineTo(-bw * 0.25, tip - 4); g.stroke();

    // Collar (the shoulder between bow and blade)
    g.fillStyle = '#d9a338'; g.strokeStyle = INK; g.lineWidth = 2;
    rrect(g, -bw - 4, top - 4, (bw + 4) * 2, 5, 2); g.fill(); g.stroke();

    // Bow: a round head with the keyring hole near the top
    var hg = g.createRadialGradient(-5, bcy - 6, 2, 0, bcy, brx);
    hg.addColorStop(0, '#ffe9a0'); hg.addColorStop(0.55, '#e9b443'); hg.addColorStop(1, '#a96e15');
    g.fillStyle = hg; g.lineWidth = 2.2;
    g.beginPath(); g.ellipse(0, bcy, brx, bry, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#0b0a12';
    g.beginPath(); g.ellipse(0, bcy - bry + 5, 4.2, 3, 0, 0, TAU); g.fill(); g.stroke();

    if (armor === 1) { g.strokeStyle = 'rgba(140,215,255,.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, bcy, brx + 6, bry + 6, 0, 0, TAU); g.stroke(); }
    else if (armor >= 2) { g.strokeStyle = 'rgba(125,252,255,.95)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(0, acy, brx + 9, ary, 0, 0, TAU); g.stroke(); }

    // Face on the bow. Eyes look back at the monster when scared.
    var look = o.look == null ? (scared > 0.3 ? -1 : 0.4) : o.look;
    var ex = 5.6 * fat, ey = bcy + 1, er = 4.6 + scared * 1.2;
    for (var e = -1; e <= 1; e += 2) {
      g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 1.5;
      g.beginPath(); g.ellipse(e * ex, ey, er, er * 1.15, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#16101f';
      var pr = scared > 0.6 ? 1.6 : 2.4;
      g.beginPath(); g.arc(e * ex + look * 1.8, ey + 0.6, pr, 0, TAU); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(e * ex + look * 1.8 + 0.8, ey - 0.5, 0.8, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,110,120,.45)';
    g.beginPath(); g.ellipse(-ex - 3.5, ey + 6, 2.6, 1.6, 0, 0, TAU); g.ellipse(ex + 3.5, ey + 6, 2.6, 1.6, 0, 0, TAU); g.fill();
    var m = o.mouth || (scared > 0.5 ? 'o' : 'smile');
    g.strokeStyle = INK; g.fillStyle = '#5a1020'; g.lineWidth = 1.5;
    if (m === 'smile') { g.beginPath(); g.arc(0, ey + 5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
    else if (m === 'yell') { g.beginPath(); g.ellipse(0, ey + 7.5, 3, 3.6, 0, 0, TAU); g.fill(); g.stroke(); }
    else { g.beginPath(); g.ellipse(0, ey + 7, 1.9, 2.4, 0, 0, TAU); g.fill(); g.stroke(); }
    if (scared > 0.4) {
      var dy = (t * 40) % 12, sx = brx * 0.85;
      g.fillStyle = 'rgba(140,210,255,.9)';
      g.beginPath(); g.moveTo(sx, bcy - 9 + dy); g.quadraticCurveTo(sx + 3, bcy - 3 + dy, sx, bcy - 2 + dy); g.quadraticCurveTo(sx - 3, bcy - 3 + dy, sx, bcy - 9 + dy); g.fill();
    }
    g.restore();
  }

  function hexes(g, cx, cy, rx, step, col, ry) {
    ry = ry || rx;
    g.save();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip();
    g.strokeStyle = col; g.lineWidth = 0.9;
    for (var yy = cy - ry; yy < cy + ry + step; yy += step * 0.87) {
      var row = Math.round((yy - cy) / (step * 0.87));
      for (var xx = cx - rx - step; xx < cx + rx + step; xx += step) {
        var px = xx + (row & 1 ? step / 2 : 0);
        g.beginPath();
        for (var i = 0; i < 6; i++) { var a = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * step * 0.5, yy + Math.sin(a) * step * 0.5); }
        g.closePath(); g.stroke();
      }
    }
    g.restore();
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  // Googly-eye pupils that slosh around: call eyes.step(dt, jolt) each frame, pass eyes to thing().
  function googly() {
    var P = [{ x: 0, y: 0, vx: 0, vy: 0 }, { x: 0, y: 0, vx: 0, vy: 0 }];
    return {
      p: P,
      step: function (dt, ax, ay) {
        P.forEach(function (q, i) {
          // gravity pulls pupils down, the body's motion throws them around, a soft rim keeps them inside
          q.vx += (ax || 0) * (i ? 1.3 : 1) * dt; q.vy += (90 + (ay || 0)) * dt;
          q.x += q.vx * dt; q.y += q.vy * dt;
          var d = Math.hypot(q.x, q.y), lim = 6.2;
          if (d > lim) { var nx = q.x / d, ny = q.y / d; q.x = nx * lim; q.y = ny * lim; var dot = q.vx * nx + q.vy * ny; q.vx -= 1.7 * dot * nx; q.vy -= 1.7 * dot * ny; q.vx *= 0.8; q.vy *= 0.8; }
          q.vx *= 1 - 1.2 * dt; q.vy *= 1 - 1.2 * dt;
        });
      }
    };
  }

  // The Shor Thing, sitting on (x, y) = the ground under its middle. s = scale (1 = about 70 px tall).
  // o: { t, eyes: googly(), ghost: bool, alpha, dazed: bool, reach: 0-1, chomp: 0-1 }
  function thing(g, x, y, s, o) {
    o = o || {};
    var t = o.t || 0, R = 34, cy = -32;
    g.save();
    g.translate(x, y); g.scale(s, s);
    g.globalAlpha = o.alpha == null ? 1 : o.alpha;
    var ghost = !!o.ghost;

    // Arms reaching to the right
    g.lineCap = 'round';
    for (var k = 0; k < 2; k++) {
      var w = Math.sin(t * (7 + k * 2) + k) * 9, reach = (o.reach || 0) * 14;
      g.strokeStyle = ghost ? 'rgba(200,170,255,.7)' : '#5a22a8'; g.lineWidth = 7 - k;
      g.beginPath();
      g.moveTo(16, cy + 4 + k * 12);
      g.bezierCurveTo(34 + reach, cy - 12 + w + k * 14, 40 + reach, cy + 14 - w + k * 8, 54 + reach * 1.4, cy + w * 0.6 + k * 16);
      g.stroke();
      g.fillStyle = ghost ? 'rgba(220,200,255,.8)' : '#7d3ff0';
      g.beginPath(); g.arc(54 + reach * 1.4, cy + w * 0.6 + k * 16, 4.5, 0, TAU); g.fill();
    }

    // Body: a wobbling blob, flattened where it meets the floor, with drips
    var N = 30;
    g.beginPath();
    for (var i = 0; i <= N; i++) {
      var a = i / N * TAU;
      var rr = R + Math.sin(a * 3 + t * 4.2) * 3.2 + Math.sin(a * 5 - t * 6.1) * 2 + Math.sin(a * 2 + t * 2.3) * 2.4;
      var px = Math.cos(a) * rr * 1.08, py = cy + Math.sin(a) * rr;
      if (py > 0) py = 0 + Math.sin(a * 9 + t * 8) * 1.2;
      g[i ? 'lineTo' : 'moveTo'](px, py);
    }
    g.closePath();
    if (ghost) {
      g.fillStyle = 'rgba(170,140,255,.35)'; g.fill();
      g.setLineDash([5, 4]); g.lineDashOffset = -t * 30;
      g.strokeStyle = 'rgba(230,210,255,.95)'; g.lineWidth = 2.4; g.stroke(); g.setLineDash([]);
    } else {
      var bg = g.createRadialGradient(-10, cy - 14, 4, 0, cy, R + 8);
      bg.addColorStop(0, '#c08bff'); bg.addColorStop(0.5, '#8a3df5'); bg.addColorStop(1, '#4a168f');
      g.fillStyle = bg; g.fill();
      g.strokeStyle = '#1b0638'; g.lineWidth = 3; g.stroke();
      // shine and spots
      g.fillStyle = 'rgba(255,255,255,.35)';
      g.beginPath(); g.ellipse(-16, cy - 18, 7, 4, -0.5, 0, TAU); g.fill();
      g.fillStyle = 'rgba(60,10,120,.45)';
      g.beginPath(); g.arc(-22, cy + 10, 3.5, 0, TAU); g.arc(-8, cy + 22, 2.5, 0, TAU); g.arc(20, cy - 22, 2.8, 0, TAU); g.fill();
      // drips
      g.fillStyle = '#6a2bd0';
      for (var d = 0; d < 3; d++) {
        var dx = -22 + d * 20, dl = 3 + ((t * 0.9 + d * 0.37) % 1) * 7;
        g.beginPath(); g.ellipse(dx, dl, 2.4, 3, 0, 0, TAU); g.fill();
      }
    }

    // Antenna with a qubit ball that flips color (superposition)
    var aw = Math.sin(t * 3) * 6;
    g.strokeStyle = ghost ? 'rgba(230,210,255,.9)' : '#1b0638'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(2, cy - R + 1); g.quadraticCurveTo(6 + aw * 0.5, cy - R - 12, 4 + aw, cy - R - 20); g.stroke();
    var flip = (Math.sin(t * 9) + 1) / 2;
    g.fillStyle = 'rgb(' + Math.round(80 + 175 * flip) + ',' + Math.round(250 - 150 * flip) + ',' + Math.round(255 - 60 * flip) + ')';
    g.save(); g.shadowColor = g.fillStyle; g.shadowBlur = 10;
    g.beginPath(); g.arc(4 + aw, cy - R - 22, 4.5, 0, TAU); g.fill(); g.restore();

    // Mouth: wide, one tooth, a tongue that flops
    var ch = o.chomp || 0, mo = 7 + Math.sin(t * 5) * 2 + ch * 10;
    g.fillStyle = ghost ? 'rgba(40,0,60,.5)' : '#2a0612';
    g.beginPath(); g.ellipse(8, cy + 12, 17, mo, 0.08, 0, TAU); g.fill();
    if (!ghost) {
      g.fillStyle = '#ff6f9d';
      g.beginPath(); g.ellipse(13 + Math.sin(t * 6) * 3, cy + 12 + mo * 0.55, 7, 4.5, 0.3, 0, TAU); g.fill();
      g.fillStyle = '#fffbe8'; g.strokeStyle = '#1b0638'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-1, cy + 12 - mo + 1); g.lineTo(5, cy + 12 - mo + 1); g.lineTo(2, cy + 12 - mo + 8); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(15, cy + 12 - mo + 1.5); g.lineTo(20, cy + 12 - mo + 2.5); g.lineTo(17, cy + 12 - mo + 7); g.closePath(); g.fill(); g.stroke();
    }

    // Googly eyes: one big, one small, at different heights
    var E = [{ x: -9, y: cy - 10, r: 12 }, { x: 15, y: cy - 15, r: 8 }];
    var pp = o.eyes ? o.eyes.p : [{ x: Math.sin(t * 7) * 4.5, y: 3 + Math.cos(t * 9) * 2 }, { x: Math.cos(t * 6) * 4, y: 3 + Math.sin(t * 8) * 2 }];
    E.forEach(function (e, i) {
      g.fillStyle = ghost ? 'rgba(255,255,255,.7)' : '#fff'; g.strokeStyle = '#1b0638'; g.lineWidth = 2;
      g.beginPath(); g.arc(e.x, e.y, e.r, 0, TAU); g.fill(); g.stroke();
      if (ghost) {
        g.fillStyle = '#4a168f'; g.font = 'bold ' + Math.round(e.r * 1.5) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('?', e.x, e.y + 1);
      } else if (o.dazed) {
        g.strokeStyle = '#1b0638'; g.lineWidth = 1.6; g.beginPath();
        for (var j = 0; j < 22; j++) { var aa = j * 0.6 + t * 8 * (i ? -1 : 1), rd = j / 22 * e.r * 0.8; g[j ? 'lineTo' : 'moveTo'](e.x + Math.cos(aa) * rd, e.y + Math.sin(aa) * rd); }
        g.stroke();
      } else {
        var q = pp[i], pr = e.r * 0.48;
        var qx = q.x / 6.2 * (e.r - pr), qy = q.y / 6.2 * (e.r - pr);
        g.fillStyle = '#0d0716';
        g.beginPath(); g.arc(e.x + qx, e.y + qy, pr, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)';
        g.beginPath(); g.arc(e.x + qx - pr * 0.35, e.y + qy - pr * 0.35, pr * 0.28, 0, TAU); g.fill();
      }
    });
    if (o.dazed) {
      for (var st = 0; st < 3; st++) {
        var sa = t * 4 + st * TAU / 3;
        star(g, Math.cos(sa) * 26, cy - R - 6 + Math.sin(sa) * 6, 4, '#ffe14a');
      }
    }
    g.restore();
  }

  function star(g, x, y, r, col) {
    g.fillStyle = col; g.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i & 1 ? r * 0.45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fill();
  }

  window.STArt = { keybee: keybee, thing: thing, googly: googly, rrect: rrect, star: star };
})();
