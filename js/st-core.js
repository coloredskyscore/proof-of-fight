/* Shor Thing: the rules, with no drawing or sound. The same file runs in the browser (window.POF_ST_CORE), in node
   (tools/st-sim.js) and on the leaderboard server, which runs every submitted Daily Chase again from its recorded
   button presses and only accepts the score if Keybee gets caught on the same tick with the same blocks.
   For that to hold on every machine the rules use only + - * / and Math.floor/abs/min/max: no sin, cos or pow.
   Nothing here depends on the screen size, so a phone and a wide monitor play the same course the same way.

   Keybee runs right; the Shor Thing follows. Clean running gains ground, hazards and the weight of post-quantum
   armor give it back. The run is a six-part B-movie (400 blocks a part); each part opens with a title card that
   waits for a tap. The game reads S.ev after each tick for the sounds and the lines Keybee says. */
(function (root) {
  'use strict';
  var TPS = 60, DT = 1 / TPS, CHAPLEN = 16000, AHEAD = 340, MAX_N = TPS * 60 * 30;
  var POOLS = [['puddle', 'barrel'], ['puddle', 'barrel', 'peel'], ['puddle', 'peel', 'hook'], ['barrel', 'hook', 'wallet'], ['puddle', 'hands', 'barrel'], ['laser', 'puddle', 'hook']];
  var NPARTS = POOLS.length;
  // [width, from height, to height] of each hazard's danger zone
  var BOX = { puddle: [48, 0, 5], barrel: [26, 0, 34], peel: [20, 0, 10], wallet: [24, 0, 24], hands: [22, 0, 30], hook: [14, 82, 124], laserLow: [56, 4, 14], laserHigh: [56, 84, 94] };

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function makeRng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function speedAt(x) { return Math.min(520, 230 + x / 40 * 0.28); }
  function isEnd(c) { return c > 0 && c % NPARTS === 0; }

  // mode 'daily' (seed = the UTC date, YYYY-MM-DD) or 'free' (seed = a short random string)
  function newRun(mode, seed) {
    return {
      mode: mode, seed: seed, rng: makeRng(hash('shor-' + seed)), n: 0, tog: [], lastHold: false, held: false, phase: 'run',
      t: 0, dist: 0, gap: 150, armor: 0, h: 0, vy: 0, ground: true, hold: false, holdT: 0,
      stumble: 0, slow: 0, spin: 0, daze: 0, squash: 0, run: 0, pq: 0, flash: 0, regain: 0,
      ents: [], nextX: 560, idx: 0, nextTunnel: 0, nextGrab: 0, spawnCh: 0, bonus: 0, intro: 1.0,
      card: { c: 0, age: 0 }, lastHit: null, chapter: 0, started: false, ev: []
    };
  }
  function blocks(S) { return Math.floor(S.dist / 40) + S.bonus; }

  function spawn(S) {
    var r = S.rng, x = S.nextX, sp = speedAt(x), d = Math.min(1, x / 40 / 900), i = S.idx++;
    var c = Math.floor(x / CHAPLEN);
    if (c !== S.spawnCh) { S.spawnCh = c; S.nextX = Math.max(x, c * CHAPLEN + sp * 1.6); return; } // breathing room after a title card
    var gapMul = 0.95 + r() * 0.9;
    if (c >= 1 && i >= S.nextTunnel) {
      if (!S.nextTunnel) S.nextTunnel = i;
      S.ents.push({ type: 'tunnel', x: x, real: r() < 0.5 ? 'low' : 'high', state: 'wait', collapsed: false });
      S.nextTunnel = i + (c >= 3 ? 7 : 9) + Math.floor(r() * 6);
      gapMul += 2.2; // room for the hover
    } else if (c >= 3 && i >= S.nextGrab) {
      if (!S.nextGrab) S.nextGrab = i;
      S.ents.push({ type: 'grab', x: x });
      S.nextGrab = i + 6 + Math.floor(r() * 5);
      gapMul += 0.8;
    } else if (i % 5 === 2 && r() < 0.75) {
      S.ents.push({ type: 'crystal', x: x, y: r() < 0.5 ? 22 : 94 });
    } else {
      var pool = i < 3 ? ['puddle', 'barrel'] : POOLS[c % NPARTS], type = pool[Math.floor(r() * pool.length)];
      var e = { type: type, x: x };
      if (type === 'laser') e.high = r() < 0.45;
      if (type === 'hook' || e.high) { e.x += sp * 0.5; S.nextX += sp * 0.5; } // things you must NOT jump into get extra room before them
      S.ents.push(e);
      if (i > 6 && type !== 'laser' && type !== 'hook' && r() < 0.15 + d * 0.35) {
        if (r() < 0.5) S.ents.push({ type: 'barrel', x: x + 38 });            // two close together: one long jump
        else { S.ents.push({ type: r() < 0.5 ? 'puddle' : 'peel', x: x + sp * 0.92 }); gapMul += 0.9; } // land, then jump again
      }
    }
    S.nextX += Math.max(sp * 0.85, sp * gapMul * (1 - 0.25 * d));
  }

  // The button went down. On a title card it dismisses the card (once the card has been up a moment).
  function press(S) {
    if (S.card) {
      var a = S.card.age;
      if (isEnd(S.card.c) && a < 1.6) { if (a > 0.6) S.card.age = 1.6; }    // "THE END...?" first, then the new part
      else if (a > (isEnd(S.card.c) ? 2.0 : 0.6)) { S.card = null; S.ev.push(['go']); }
      return;
    }
    if (S.intro > 0.6) return;
    S.hold = true;
    if (S.ground && S.stumble <= 0) { S.vy = 620 * (1 - 0.04 * S.armor); S.ground = false; S.holdT = 0; S.squash = -0.6; S.ev.push(['sfx', 'jump']); }
  }
  function input(S, hold) {
    if (hold && !S.held) press(S);
    if (!hold) S.hold = false;
    S.held = hold;
  }

  function hitBox(S) { var f = 1 + S.armor * 0.2; return { x0: S.dist - 10 * f, x1: S.dist + 10 * f, y0: S.h, y1: S.h + 72 + S.armor * 6 }; }
  function overlap(b, x0, x1, y0, y1) { return b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0; }
  function damage(S, kind) {
    S.lastHit = kind;
    if (S.armor > 0) { S.armor--; S.gap -= 12; S.flash = 0.25; S.ev.push(['sfx', 'clang'], ['say', 'armorHit', true]); return; }
    S.stumble = 0.55; S.gap -= kind === 'tunnel' ? 50 : 38; S.ev.push(['sfx', 'thud'], ['say', kind === 'peel' ? 'slip' : 'hurt', true]);
  }

  // One tick (1/60 s).
  function step(S) {
    var dt = DT;
    if (S.phase !== 'run') return;
    S.t += dt;
    if (S.card) { S.card.age += dt; return; }   // title card: the film waits for a tap

    var sp = speedAt(S.dist), ramp = 1;
    if (S.intro > 0) {
      S.intro -= dt; ramp = Math.max(0, 1 - S.intro / 1.0);
      if (S.intro <= 0.9 && !S.started) { S.started = true; S.ev.push(['say', 'start', true], ['cap', '[A WOBBLY THING APPROACHES]'], ['sfx', 'kazoo']); }
    }
    var moved = sp * ramp * dt * (S.stumble > 0 ? 0.55 : 1);
    S.dist += moved;
    S.run += moved * 0.09;
    if (S.stumble > 0) S.stumble -= dt;
    if (S.slow > 0) S.slow -= dt;
    if (S.spin > 0) S.spin -= dt;
    if (S.daze > 0) S.daze -= dt;
    if (S.pq > 0) S.pq -= dt;
    S.squash *= 0.8913; // eases back to 0 (drawing only)

    // jump physics: holding while rising floats a bit longer
    if (!S.ground) {
      if (S.hold && S.vy > 0) S.holdT += dt;
      var grav = (S.hold && S.vy > 0 && S.holdT < 0.25) ? 1150 : 2300;
      S.vy -= grav * dt; S.h += S.vy * dt;
      if (S.h <= 0) { S.h = 0; S.vy = 0; S.ground = true; S.squash = 0.8; S.ev.push(['sfx', 'land']); }
    }

    // course
    while (S.nextX < S.dist + 800) spawn(S);
    var b = hitBox(S);
    for (var i = 0; i < S.ents.length; i++) {
      var e = S.ents[i];
      if (e.type === 'grab' && e.fired && e.ft < 1) e.ft += e.done ? dt : 0;
      if (e.done) continue;
      if (e.type === 'tunnel') {
        // it floats in front of Keybee, undecided, for a moment; then it collapses and only the real copy stays
        if (e.state === 'wait' && e.x - S.dist < AHEAD + 40) { e.state = 'hover'; e.ht = 0; e.ax = e.x - S.dist; S.ev.push(['sfx', 'hiccup'], ['cap', '[THE THING IS IN SUPERPOSITION]'], ['say', 'tunnel', true]); }
        if (e.state === 'hover') {
          e.ht += dt;
          var A0 = AHEAD - 80;
          e.x = S.dist + A0 + (e.ax - A0) * Math.max(0, 1 - e.ht / 0.35);
          if (e.ht >= 1.3) { e.state = 'real'; e.collapsed = true; e.pt = 0; S.flash = 0.12; S.ev.push(['sfx', 'zap']); }
        }
        if (e.collapsed) {
          e.pt += dt;
          var y0 = e.real === 'low' ? 0 : 82, y1 = e.real === 'low' ? 44 : 130;
          if (overlap(b, e.x - 22, e.x + 22, y0, y1)) { e.done = true; damage(S, 'tunnel'); S.ev.push(['cap', '[QUANTUM GIGGLE]']); }
        }
      } else if (e.type === 'grab') {
        // the Thing winds up, then shoots a long arm along the floor: be in the air when it arrives
        var ahead = e.x - S.dist;
        if (!e.warn && ahead < sp * 0.8) { e.warn = true; e.wt = 0; S.ev.push(['sfx', 'kazoo', true]); }
        if (e.warn) e.wt += dt;
        if (!e.fired && ahead <= 0) { e.fired = true; e.ft = 0; S.ev.push(['sfx', 'slip']); }
        if (e.fired) {
          e.ft += dt;
          if (e.ft < 0.3 && S.h < 14) { e.done = true; damage(S, 'grab'); S.ev.push(['cap', '[GRABBY NOISES]']); }
          if (e.ft >= 0.3) e.done = true;
        }
      } else if (e.type === 'crystal') {
        if (overlap(b, e.x - 10, e.x + 10, e.y - 10, e.y + 10)) {
          e.done = true; S.ev.push(['sfx', 'chime']);
          if (S.armor < 2) { S.armor++; S.pq = 0.6; S.ev.push(['say', S.armor === 2 ? 'armor2' : 'armor1', true]); }
          else { S.bonus += 25; S.ev.push(['say', 'bonus', true]); }
        }
      } else {
        if (e.type === 'wallet' && e.x - S.dist < AHEAD + 60) { e.x -= 140 * dt; e.roll = (e.roll || 0) + dt * 9; }
        if (e.type === 'hands') { if (e.x - S.dist < 170) e.rise = Math.min(1, (e.rise || 0) + dt * 5); if (e.rise > 0 && !e.popped) { e.popped = true; S.ev.push(['hands']); } if (!(e.rise > 0.5)) continue; }
        var bx = BOX[e.type === 'laser' ? (e.high ? 'laserHigh' : 'laserLow') : e.type];
        if (overlap(b, e.x - bx[0] / 2, e.x + bx[0] / 2, bx[1], bx[2])) {
          e.done = true;
          if (e.type === 'puddle') {
            S.lastHit = 'puddle';
            if (S.armor >= 2) S.ev.push(['pqPuddle']);
            else { S.gap -= 24; S.slow = 0.4; S.ev.push(['sfx', 'splat'], ['puddle']); }
          } else {
            if (e.type === 'peel') { S.spin = 0.6; S.ev.push(['sfx', 'slip']); }
            if (e.type === 'laser') S.ev.push(['sfx', 'zap']);
            damage(S, e.type);
          }
        }
      }
    }
    while (S.ents.length && S.ents[0].x < S.dist - 520) S.ents.shift();

    // the chase: running clean gains ground, armor weight and stumbles give it back
    if (S.intro <= 0) {
      var regain = Math.max(2.5, 14 - blocks(S) * 0.011) - S.armor * 4.5;
      if (S.stumble > 0) regain = -45; else if (S.slow > 0) regain = -30;
      if (S.daze > 0) regain = Math.max(regain, 30);
      S.regain = regain;
      S.gap = Math.min(170, S.gap + regain * dt);
      if (S.gap <= 24) {
        if (S.armor > 0) {
          S.armor = 0; S.gap = 130; S.daze = 1.3; S.flash = 0.3;
          S.ev.push(['sfx', 'boing'], ['sfx', 'clang'], ['say', 'bounce', true], ['cap', '[CONFUSED WOBBLING]']);
        } else { S.phase = 'caught'; S.ev.push(['caught']); return; }
      }
    }

    var ch = Math.floor(S.dist / CHAPLEN);
    if (ch !== S.chapter) { S.chapter = ch; S.card = { c: ch, age: 0 }; S.ev.push(['card', ch]); }
  }

  // ---------- Recording: the ticks on which the button changed, packed as base64 numbers ----------
  var A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // The game calls this once a tick instead of step().
  function play(S, hold) {
    if (S.phase !== 'run') return;
    hold = !!hold;
    if (hold !== S.lastHold) { S.tog.push(S.n); S.lastHold = hold; }
    S.n++;
    input(S, hold);
    step(S);
  }
  function encode(S) {
    var out = '', prev = 0, i, v;
    for (i = 0; i < S.tog.length; i++) { v = S.tog[i] - prev; prev = S.tog[i]; while (v >= 32) { out += A64[32 + (v & 31)]; v = Math.floor(v / 32); } out += A64[v]; }
    return ['st1', S.mode === 'daily' ? 'd' : 'f', S.seed, blocks(S), S.n, out].join('.');
  }
  function decode(code) {
    if (typeof code !== 'string') return null;
    var p = code.split('.'), tog = [], i, c, v = 0, sh = 1, at = 0;
    if (p.length !== 6 || p[0] !== 'st1' || (p[1] !== 'd' && p[1] !== 'f')) return null;
    if (p[1] === 'd' ? !/^\d{4}-\d{2}-\d{2}$/.test(p[2]) : !/^[a-z0-9]{1,12}$/.test(p[2])) return null;
    if (!/^\d{1,6}$/.test(p[3]) || !/^\d{1,6}$/.test(p[4]) || +p[4] > MAX_N || p[5].length > 19000) return null;
    for (i = 0; i < p[5].length; i++) {
      c = A64.indexOf(p[5][i]); if (c < 0) return null;
      if (c >= 32) { v += (c - 32) * sh; sh *= 32; if (sh > 32768) return null; }
      else { v += c * sh; at += v; if (at > MAX_N) return null; tog.push(at); v = 0; sh = 1; }
    }
    if (sh !== 1) return null;
    return { mode: p[1] === 'd' ? 'daily' : 'free', seed: p[2], blocks: +p[3], n: +p[4], tog: tog };
  }
  function replay(R) {
    var S = newRun(R.mode, R.seed), ti = 0, hold = false, n;
    for (n = 0; n < R.n && S.phase === 'run'; n++) {
      while (ti < R.tog.length && R.tog[ti] <= n) { hold = !hold; ti++; }
      input(S, hold); step(S); S.ev.length = 0;
    }
    S.n = n;
    return S;
  }

  // ---------- A bot, for balance checks and demos. Returns whether to hold the button this tick. ----------
  function bot(S) {
    var B = S.bot || (S.bot = { hold: 0, tapped: false });
    if (S.card) { B.tapped = !B.tapped && S.card.age > 1 && (!isEnd(S.card.c) || S.card.age < 1.6 || S.card.age > 2.1); return B.tapped; }
    if (B.hold > 0) { B.hold -= DT; return true; }
    if (!S.ground) return false;
    var sp = speedAt(S.dist);
    for (var i = 0; i < S.ents.length; i++) {
      var e = S.ents[i];
      if (e.done || e.x < S.dist - 8) continue;
      var dx = e.x - S.dist, lead = sp * 0.17;
      if (dx > sp * 0.6) return false;
      var stay = e.type === 'hook' || (e.type === 'laser' && e.high) || (e.type === 'tunnel' && (!e.collapsed || e.real === 'high'));
      if (stay) { if (dx < 60) return false; continue; }       // don't jump into it, but look past it if it's still far
      if (e.type === 'crystal') { if (e.y > 40 && S.armor < 2 && dx < lead) { B.hold = 0.02; return true; } return false; }
      if (e.type === 'grab') { if (dx < sp * 0.12) { B.hold = 0.1; return true; } return false; }
      if (e.type === 'wallet') lead += 140 * 0.17;
      var far = e.type === 'barrel' && S.ents.some(function (o) { return o !== e && o.type === 'barrel' && o.x - e.x < 50 && o.x > e.x; });
      if (dx < lead + (far ? 10 : 0) + (e.type === 'laser' ? 16 : 0)) { B.hold = far || e.type === 'tunnel' ? 0.22 : 0.06; return true; }
      return false;
    }
    return false;
  }

  function today() { return new Date().toISOString().slice(0, 10); }
  function dayNum(date) { return Math.max(1, Math.floor((Date.parse(date) - Date.parse('2026-12-12')) / 864e5) + 1); }

  var C = { TPS: TPS, DT: DT, CHAPLEN: CHAPLEN, NPARTS: NPARTS, AHEAD: AHEAD, MAX_N: MAX_N, speedAt: speedAt, isEnd: isEnd, hash: hash,
    newRun: newRun, blocks: blocks, press: press, step: step, play: play, encode: encode, decode: decode, replay: replay, bot: bot, today: today, dayNum: dayNum };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.POF_ST_CORE = C;
})(typeof window !== 'undefined' ? window : this);
