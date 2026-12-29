/* Burger DeFi: the coin's chart and the money math, with no drawing or sound. The same file runs in the
   browser (window.POF_BD_CORE) and on the leaderboard server, which works a Daily Run's escape out again
   from its record and only posts it if the numbers come out the same.

   A record is the run's money story, in order: every paycheck ('s', dollars) and every quit ('q', the moment
   on the chart, and whether you let it ride a week). The last quit is the escape. The server can't see the
   burgers, so a paycheck only has to be possible (PAY_CAP), and the days have to follow the game's rules:
   a paycheck buys at the next day's price and moves you a day on; a quit that came up short sends you back
   the next morning, or a week on if you rode it. The chart uses Math.exp and Math.sin, which can differ in
   the last digit between browsers, so the server allows a dollar or so (SLACK) and stores its own number. */
(function (root) {
  'use strict';
  var START_USD = 10000, GOAL = 40000, MAX_SHIFTS = 20, PAY_CAP = 600, SLACK = 0.001;

  function rng(seed) {
    var a = 0; for (var i = 0; i < seed.length; i++) a = (Math.imul(a ^ seed.charCodeAt(i), 2654435761) + i) | 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // Streaks of 2 to 6 days, each a mood: pump, moon, chop, bleed or dump. Far up likes to dump, far down likes to bounce.
  function makeChart(seed, days) {
    var r = rng(seed), p = [1], lp = 0, regime = 'chop', left = 0;
    var RG = { pump: [0.16, 0.10], moon: [0.32, 0.15], chop: [0, 0.09], bleed: [-0.05, 0.05], dump: [-0.22, 0.12] };
    for (var d = 1; d < days; d++) {
      if (left <= 0) {
        var x = r(); regime = x < 0.34 ? 'pump' : x < 0.46 ? 'moon' : x < 0.66 ? 'chop' : x < 0.84 ? 'bleed' : 'dump'; left = 2 + Math.floor(r() * 5);
        if (lp > 2.3 && r() < 0.6) regime = 'dump'; if (lp < -1.2 && r() < 0.5) regime = 'pump';
      }
      left--; var g = RG[regime], z = (r() + r() + r() - 1.5) * 1.4; lp += g[0] + g[1] * z; p.push(Math.exp(lp));
    }
    return p;
  }
  // Every run's chart must give you a real shot: it has to reach 4.5x the start price at some
  // point in the first 20 shifts. Charts that never do are rerolled (same seed, so dailies stay shared).
  function fairChart(seed) {
    for (var n = 0; n < 60; n++) {
      var c = makeChart(seed + '-chart' + (n ? '-' + n : ''), 120);
      if (Math.max.apply(0, c.slice(1, MAX_SHIFTS + 1)) >= 4.5) return c;
    }
    return c;
  }
  function startPrice(seed) { return 0.0042 * (0.5 + rng(seed)() * 2); }
  // The price at a moment inside a day (shift), smooth and wiggly.
  function price(chart, p0, dayFloat) {
    var d = Math.floor(dayFloat), f = dayFloat - d, a = chart[d] || chart[chart.length - 1], b = chart[d + 1] || a;
    var wig = 1 + 0.025 * Math.sin(dayFloat * 37.1) + 0.015 * Math.sin(dayFloat * 91.7);
    return p0 * (a + (b - a) * f) * wig;
  }
  function round4(x) { return Math.round(x * 10000) / 10000; }
  function cents(x) { return Math.round(x * 100) / 100; }
  function dailySeed(date) { return 'bd2-' + date; }

  // record: { d: 'YYYY-MM-DD', v: the dollars the game showed, ev: [['s', pay], ['q', at, ride], ...] }
  function encode(rec) { return 'bd1.' + rec.d + '.' + Math.round(rec.v) + '.' + rec.ev.map(function (e) { return e[0] === 's' ? 's' + e[1] : 'q' + e[1] + (e[2] ? 'r' : ''); }).join('_'); }
  function decode(code) {
    var m = /^bd1\.(\d{4}-\d{2}-\d{2})\.(\d{1,12})\.([sq0-9._r]{1,2000})$/.exec(code || '');
    if (!m) return null;
    var ev = [], parts = m[3].split('_');
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], k = /^s(\d{1,4}(?:\.\d{1,2})?)$/.exec(p), q = /^q(\d{1,4}(?:\.\d{1,4})?)(r?)$/.exec(p);
      if (k) ev.push(['s', +k[1]]); else if (q) ev.push(['q', +q[1], q[2] ? 1 : 0]); else return null;
    }
    return { d: m[1], v: +m[2], ev: ev };
  }
  // Works the run out again. Returns { v, shift } for a real escape, or a reason it isn't one.
  function replay(rec) {
    var seed = dailySeed(rec.d), chart = fairChart(seed), p0 = startPrice(seed);
    var coins = START_USD / p0, day = 0, shift = 1, ev = rec.ev;
    if (!ev.length || ev[ev.length - 1][0] !== 'q') return 'no escape';
    for (var i = 0; i < ev.length; i++) {
      var e = ev[i], last = i === ev.length - 1;
      if (shift > MAX_SHIFTS) return 'too many shifts';
      if (e[0] === 's') {
        if (!(e[1] >= 0 && e[1] <= PAY_CAP)) return 'paycheck too big';
        coins += e[1] / price(chart, p0, day + 1); day++; shift++;
        continue;
      }
      var at = e[1]; if (!(at >= day && at <= day + 1)) return 'quit on the wrong day';
      var end = Math.floor(at) + 7, v = e[2] ? coins * price(chart, p0, end) : coins * price(chart, p0, at);
      if (last) {
        if (v < GOAL * (1 - SLACK)) return 'not enough to quit';
        if (Math.abs(v - rec.v) > Math.max(2, v * SLACK)) return 'numbers do not add up';
        return { v: Math.round(v), shift: shift, rode: !!e[2] };
      }
      if (v >= GOAL * (1 + SLACK)) return 'numbers do not add up';   // you'd have won right there
      day = e[2] ? end : Math.floor(at) + 1; shift++;
    }
    return 'no escape';
  }

  var C = { START_USD: START_USD, GOAL: GOAL, MAX_SHIFTS: MAX_SHIFTS, rng: rng, makeChart: makeChart, fairChart: fairChart, startPrice: startPrice,
    price: price, round4: round4, cents: cents, dailySeed: dailySeed, encode: encode, decode: decode, replay: replay };
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.POF_BD_CORE = C;
})(typeof window !== 'undefined' ? window : this);
