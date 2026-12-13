/* Higher or Lower (proofoffight.com/higher-or-lower/): one chain's tier is showing, guess if the other's is higher or lower.
   Data: data/ratings.json (built by tools/sync-ratings.py). Letters only, never the numbers behind them.
   Two chains in the same tier never meet, so there is always a right answer.
   The rules (everything above "The page") also run in Node: node tools/hol-check.js */
(function (root) {
  'use strict';

  var ORDER = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0 };
  var QUANTUM = { 'Ready': 2, 'Partly ready': 1, 'Not ready': 0 };
  var ROUND = 5;                 // daily round: five matchups, stops at the first miss
  var EPOCH = Date.UTC(2026, 11, 12); // Higher or Lower #1 = Dec 12, 2026 (UTC)

  var WIN = ['WAGMI', 'Few understand', 'Up only', 'Called it', 'Diamond hands', 'Giga brain', 'Alpha', 'Based', 'Number go up', 'Bullish'];
  var LOSS = ['LIQUIDATED', 'REKT', 'NGMI', 'Wicked out', 'Rugged', 'Exit liquidity', 'Bought the top', 'Paper hands', 'Down bad', 'Funding flipped'];

  // Small seeded random (mulberry32) so the daily is the same for everyone.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(r, list) { return list[Math.floor(r() * list.length)]; }

  function dayKey(now) { return new Date(now).toISOString().slice(0, 10); }
  function dayNumber(now) { return Math.floor((Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate()) - EPOCH) / 86400000) + 1; }

  // Every question the data can ask: the two overall lists, quantum readiness, and each category.
  function stats(data) {
    var out = [
      { id: 'tradfi', axis: 'tradfi', label: 'TradFi', sub: 'Ready for banks, funds and big money', w: 6 },
      { id: 'ai', axis: 'ai', label: 'AI agents', sub: 'How well an AI agent can use it', w: 6 },
      { id: 'quantum', label: 'Quantum readiness', sub: 'Ready for quantum computers', w: 1 }
    ];
    var first = data.chains[0];
    ['tradfi', 'ai'].forEach(function (ax) {
      Object.keys(first[ax].categories).forEach(function (cat) {
        out.push({ id: ax + ':' + cat, axis: ax, cat: cat, label: cat, sub: ax === 'tradfi' ? 'TradFi category' : 'AI agents category', w: 0.5 });
      });
    });
    return out;
  }

  // The tier (or quantum label) of a chain on a stat, and a number to compare with.
  function value(c, st) {
    if (st.id === 'quantum') return c.quantum in QUANTUM ? { show: c.quantum, n: QUANTUM[c.quantum] } : null;
    var t = st.cat ? (c[st.axis].categories[st.cat] || {}).tier : c[st.axis].tier;
    return t ? { show: t, n: ORDER[t] } : null;
  }

  // One matchup: a stat and two chains with different values on it.
  // easy: only the two overall lists (the daily always opens with one).
  function matchup(data, r, seen, easy) {
    var all = stats(data).filter(function (x) { return !easy || !x.cat && x.id !== 'quantum'; }), total = all.reduce(function (s, x) { return s + x.w; }, 0);
    for (var tries = 0; tries < 200; tries++) {
      var x = r() * total, st = all[0];
      for (var i = 0; i < all.length; i++) { x -= all[i].w; if (x < 0) { st = all[i]; break; } }
      var a = pick(r, data.chains), b = pick(r, data.chains);
      if (a === b) continue;
      var va = value(a, st), vb = value(b, st);
      if (!va || !vb || va.n === vb.n) continue;          // same tier: never matched
      var key = [a.slug, b.slug].sort().join('|');
      if (seen[key]) continue;
      seen[key] = 1;
      return { stat: st, a: a, b: b, va: va, vb: vb, answer: vb.n > va.n ? 'higher' : 'lower' };
    }
    return null;
  }

  function daily(data, now) {
    var r = rng(hash('hol-' + dayKey(now))), seen = {}, out = [];
    while (out.length < ROUND) { var m = matchup(data, r, seen, out.length === 0); if (!m) break; out.push(m); }
    return out;
  }

  function grid(results) {
    var g = '';
    for (var i = 0; i < ROUND; i++) g += results[i] === true ? '🟩' : results[i] === false ? '🟥' : '⬛';
    return g;
  }

  // ---- The daily leaderboard: a round is its guesses, checked again on the score Worker ----
  // Code: hol1.<date>.<guesses>.<sig>.<nonce>
  //   guesses: one letter per answered matchup, h or l; it stops at the first miss or after five.
  //   sig: a hash of that day's matchups, so the server can tell when the tiers changed under the round.
  //   nonce: random per browser and day, so two players with the same guesses are two runs on the board.
  function listSig(list) {
    return hash(list.map(function (m) { return m.a.slug + '>' + m.b.slug + '@' + m.stat.id; }).join(',')).toString(36);
  }
  function dateTime(date) { return Date.parse(date + 'T12:00:00Z'); }
  function guessesFor(list, results) {
    return results.map(function (ok, i) { var a = list[i].answer; return (ok ? a : a === 'higher' ? 'lower' : 'higher').charAt(0); }).join('');
  }
  function encode(date, list, results, nonce) {
    return 'hol1.' + date + '.' + guessesFor(list, results) + '.' + listSig(list) + '.' + nonce;
  }
  function decode(code) {
    var m = /^hol1\.(\d{4}-\d{2}-\d{2})\.([hl]{1,5})\.([0-9a-z]{1,8})\.([0-9a-z]{4,12})$/.exec(String(code || ''));
    if (!m || isNaN(dateTime(m[1])) || dayKey(dateTime(m[1])) !== m[1]) return null;
    return { date: m[1], guesses: m[2], sig: m[3], nonce: m[4] };
  }
  // Plays the guesses against the day's matchups. Returns { score, num } or an error string.
  function replay(data, R) {
    var list = daily(data, dateTime(R.date));
    if (listSig(list) !== R.sig) return 'tiers changed';
    if (R.guesses.length > list.length) return 'bad round';
    var score = 0;
    for (var i = 0; i < R.guesses.length; i++) {
      if (R.guesses.charAt(i) === list[i].answer.charAt(0)) score++;
      else if (i !== R.guesses.length - 1) return 'bad round';      // nothing comes after a miss
    }
    if (score === R.guesses.length && score < ROUND) return 'round not finished';
    return { score: score, num: dayNumber(dateTime(R.date)) };
  }

  var HOL = { ORDER: ORDER, ROUND: ROUND, WIN: WIN, LOSS: LOSS, rng: rng, hash: hash, dayKey: dayKey, dayNumber: dayNumber,
              stats: stats, value: value, matchup: matchup, daily: daily, grid: grid,
              listSig: listSig, encode: encode, decode: decode, replay: replay };
  if (typeof module !== 'undefined' && module.exports) { module.exports = HOL; return; }
  root.POF_HOL = HOL;
  if (typeof document === 'undefined') return;   // on the score Worker only the rules above are needed

  /* ---------------- The page ---------------- */
  var $ = function (id) { return document.getElementById(id); };
  var SAVE = 'pof-hol';
  function load() { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch (e) { return {}; } }
  function store(s) { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  var data, save = load(), game = null, now = Date.now();
  var today = dayKey(now), num = dayNumber(now);

  // ---------- Leaderboard (the score Worker the other games use; the quiz works without it) ----------
  var API = 'https://pof-dip.brianboode.workers.dev';
  var board = null;
  function getBoard(cb, fresh) {
    if (!fresh && board && Date.now() - board.at < 60000) { cb(board); return; }
    // the server lets browsers cache the board for 30 s, so right after a post ask past that cache
    fetch(API + '/hol/scores?board=hol-' + today + '&limit=10', fresh ? { cache: 'reload' } : undefined).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (j) {
      board = { at: Date.now(), top: j.top || [], played: j.played || 0 }; cb(board);
    }).catch(function () { cb(null); });
  }
  function postScore(code, initials, cb) {
    fetch(API + '/hol/scores', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code, initials: initials }) })
      .then(function (r) { return r.json(); }).then(function (j) { cb(j && j.rank ? j : null, j && j.error); }).catch(function () { cb(null); });
  }
  function boardHtml(b, rows, mine) {
    if (!b) return '<p class="bdim">The leaderboard is offline right now.</p>';
    if (!b.top.length) return '<p class="bdim">Nobody has posted today\'s round yet. Be first.</p>';
    var marked = false;
    return '<ol class="lb">' + b.top.slice(0, rows).map(function (r, i) {
      var me = !marked && mine && r.initials === mine.initials && r.score === mine.score; if (me) marked = true;
      return '<li' + (me ? ' class="me"' : '') + '><span class="rk">' + (i + 1) + '</span><span class="in">' + esc(r.initials) + '</span><span class="sc">' + r.score + '/' + ROUND + '</span></li>';
    }).join('') + '</ol>' + (b.played > b.top.length ? '<p class="bdim">' + b.played + ' posted today</p>' : '');
  }
  function showBoard(id, rows, fresh, mine) {
    getBoard(function (b) { var el = $(id); if (el) el.innerHTML = boardHtml(b, rows, mine); }, fresh);
  }
  function nonce() { var s = ''; for (var i = 0; i < 8; i++) s += '0123456789abcdefghijklmnopqrstuvwxyz'.charAt(Math.floor(Math.random() * 36)); return s; }

  function face(c) {
    if (c.fighter) return '<img src="art/' + c.fighter + '-head.webp" alt="" width="96" height="96">';
    var k = c.coin || ['#a29bfe', '#16101f', c.ticker[0]];
    return '<i class="coin" style="--c:' + k[0] + ';--k:' + k[1] + '" aria-hidden="true">' + esc(k[2]) + '</i>';
  }
  function badge(v, hidden) {
    if (hidden) return '<div class="badge hidden">?</div>';
    var cls = v.show.length === 1 ? 't-' + v.show.toLowerCase() : 'q-' + v.n;
    return '<div class="badge ' + cls + (v.show.length > 1 ? ' word' : '') + '">' + esc(v.show) + '</div>';
  }
  function card(c, v, hidden, side) {
    return '<a class="fcard ' + side + '" href="tiers/' + c.slug + '/" target="_blank" rel="noopener" title="' + esc(c.name) + ' fighter card">' +
      '<div class="face">' + face(c) + '</div><b>' + esc(c.name) + '</b><span>' + esc(c.ticker) + '</span>' + badge(v, hidden) + '</a>';
  }

  function show(id) { ['start', 'play', 'over'].forEach(function (s) { $(s).hidden = s !== id; }); window.scrollTo(0, 0); }

  function start(mode) {
    if (mode === 'daily') {
      var d = save.daily && save.daily.date === today ? save.daily : null;
      game = { mode: 'daily', list: daily(data, now), i: d ? d.results.length : 0, results: d ? d.results.slice() : [] };
      if (d && d.done) return over(game.list[d.results.length - 1]);
    } else {
      game = { mode: 'endless', r: rng((Math.random() * 4294967296) >>> 0), seen: {}, i: 0, results: [], streak: 0 };
      game.list = [];
    }
    ask();
  }

  function current() {
    if (game.mode === 'daily') return game.list[game.i];
    if (!game.list[game.i]) { var m = matchup(data, game.r, game.seen); if (!m) { game.seen = {}; m = matchup(data, game.r, game.seen); } game.list[game.i] = m; }
    return game.list[game.i];
  }

  function ask() {
    var m = current();
    if (!m) return over();
    show('play');
    $('count').textContent = game.mode === 'daily' ? 'Daily #' + num + ' · ' + (game.i + 1) + ' of ' + ROUND : 'Endless · streak ' + game.streak;
    $('stat').innerHTML = '<b>' + esc(m.stat.label) + '</b><span>' + esc(m.stat.sub) + '</span>';
    $('q').innerHTML = 'Is <b>' + esc(m.b.name) + '</b> higher or lower than <b>' + esc(m.a.name) + '</b>?';
    $('pair').innerHTML = card(m.a, m.va, false, 'left') + '<div class="vs">VS</div>' + card(m.b, m.vb, true, 'right');
    $('verdict').hidden = true; $('choices').hidden = false;
    $('hi').disabled = $('lo').disabled = false;
  }

  function answer(guess) {
    var m = current(); if (!m || $('hi').disabled) return;
    $('hi').disabled = $('lo').disabled = true;
    var ok = guess === m.answer;
    game.results.push(ok);
    if (game.mode === 'daily') {
      var keep = save.daily && save.daily.date === today && save.daily.nonce;
      save.daily = { date: today, num: num, results: game.results.slice(), done: !ok || game.results.length >= ROUND, nonce: keep || nonce() };
      if (save.daily.done) record();
      store(save);
    } else if (ok) {
      game.streak++;
      if (game.streak > (save.endlessBest || 0)) { save.endlessBest = game.streak; store(save); }
    }
    $('pair').querySelector('.right').outerHTML = card(m.b, m.vb, false, 'right reveal');
    var line = pick(Math.random, ok ? WIN : LOSS);
    var v = $('verdict');
    v.className = 'verdict ' + (ok ? 'win' : 'loss');
    v.innerHTML = '<strong>' + esc(line) + '</strong><span>' + esc(m.b.ticker) + ' is ' + m.answer.toUpperCase() + ' on ' + esc(m.stat.label) + '.</span>';
    v.hidden = false; $('choices').hidden = true;
    var last = !ok || (game.mode === 'daily' && game.results.length >= ROUND);
    $('next').textContent = last ? 'See result' : 'Next';
    $('next').onclick = function () { if (last) over(m); else { game.i++; ask(); } };
    $('next').focus();
  }

  function record() {
    var st = save.stats || (save.stats = { played: 0, perfect: 0, last: '' });
    if (st.last === today) return;
    st.played++; if (save.daily.results.every(Boolean) && save.daily.results.length === ROUND) st.perfect++;
    st.last = today;
  }

  function fighterFor(m) {
    if (!m) return null;
    var win = m.answer === 'higher' ? m.b : m.a, lose = win === m.a ? m.b : m.a;
    return win.fighter || lose.fighter || null;
  }

  function over(lastMatch) {
    show('over');
    var isDaily = game.mode === 'daily', res, score;
    if (isDaily) { res = (save.daily && save.daily.results) || []; score = res.filter(Boolean).length; }
    else { res = game.results; score = game.streak; }
    var perfect = isDaily && score === ROUND;
    var lost = res.length && res[res.length - 1] === false;
    $('o-title').textContent = perfect ? pick(Math.random, WIN) + '!' : lost ? pick(Math.random, LOSS) : 'Done';
    $('o-title').className = perfect || !lost ? 'win' : 'loss';
    if (isDaily) {
      $('o-score').innerHTML = '<span class="grid">' + grid(res) + '</span><b>' + score + '/' + ROUND + '</b>';
      $('o-sub').textContent = perfect ? 'Five for five. Few understand.' : 'Higher or Lower #' + num + '. New matchups tomorrow.';
      leaderboard();
    } else {
      $('o-score').innerHTML = '<b>' + score + '</b><span class="lbl">in a row</span>';
      $('o-sub').textContent = 'Best streak: ' + (save.endlessBest || 0) + '.';
    }
    // The miss sends you to the arena: settle it with fists, as the chain that won (or whoever has a fighter).
    var f = lost ? fighterFor(lastMatch || game.list[game.i]) : null;
    $('arena').hidden = !lost;
    $('arena').href = f ? 'fight/?as=' + f : 'fight/';
    $('lbox').hidden = !isDaily;
    $('share').hidden = !isDaily;
    $('again').textContent = isDaily ? 'Play endless' : 'Go again';
  }

  // The end of a daily: post it with three initials, then show today's top 10.
  function leaderboard() {
    var d = save.daily, posted = d && d.posted;
    $('post').hidden = !!posted || !d || !d.done;
    $('initials').value = save.initials || '';
    $('note').textContent = posted ? 'You are #' + posted + ' today.' : '';
    $('board').innerHTML = '<p class="bdim">Loading…</p>';
    showBoard('board', 10, false, posted ? { initials: save.initials, score: d.results.filter(Boolean).length } : null);
  }
  function post(e) {
    e.preventDefault();
    var d = save.daily, note = $('note'), ini = $('initials').value.toUpperCase().replace(/[^A-Z]/g, '');
    if (!d || !d.done || d.posted || d.date !== today) return;
    if (ini.length !== 3) { note.textContent = 'Three letters, please.'; return; }
    save.initials = ini; store(save); note.textContent = 'Posting…';
    var list = daily(data, now);
    postScore(encode(today, list, d.results, d.nonce || (d.nonce = nonce())), ini, function (j, err) {
      if (!j) {
        note.textContent = err === 'pick other initials' ? 'Pick other initials.' : err === 'slow down' ? 'Too many posts. Wait a minute.' :
          err === 'already posted' ? 'Those initials are already on today\'s board from here.' :
          err === 'tiers changed' ? 'The tiers changed since this round loaded, so it can\'t be posted. Sorry!' : 'The leaderboard is offline right now.';
        return;
      }
      d.posted = j.rank; store(save);
      note.textContent = 'You are #' + j.rank + ' today.'; $('post').hidden = true;
      showBoard('board', 10, true, { initials: ini, score: d.results.filter(Boolean).length });
    });
  }

  function share() {
    var res = (save.daily && save.daily.results) || [];
    var text = 'Higher or Lower #' + num + '  ' + grid(res) + ' ' + res.filter(Boolean).length + '/' + ROUND + '\nproofoffight.com/higher-or-lower/';
    var done = function () { $('share').textContent = 'Copied!'; setTimeout(function () { $('share').textContent = 'Share'; }, 1600); };
    if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { prompt('Copy this:', text); });
    else prompt('Copy this:', text);
  }

  function startScreen() {
    show('start');
    var d = save.daily && save.daily.date === today ? save.daily : null;
    $('go-daily').textContent = d && d.done ? 'Daily #' + num + ': ' + grid(d.results) : d ? 'Continue daily #' + num : 'Daily #' + num;
    $('best').textContent = save.endlessBest ? 'Best endless streak: ' + save.endlessBest : '';
    $('n').textContent = data.chains.length;
    showBoard('s-board', 5);
  }

  function boot() {
    $('go-daily').onclick = function () { start('daily'); };
    $('go-endless').onclick = function () { start('endless'); };
    $('hi').onclick = function () { answer('higher'); };
    $('lo').onclick = function () { answer('lower'); };
    $('share').onclick = share;
    $('post').onsubmit = post;
    $('again').onclick = function () { start('endless'); };
    $('home').onclick = function () { startScreen(); };
    document.addEventListener('keydown', function (e) {
      if ($('play').hidden) return;
      if (e.key === 'ArrowUp' || e.key === 'h') answer('higher');
      if (e.key === 'ArrowDown' || e.key === 'l') answer('lower');
    });
    fetch('data/ratings.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      data = d;
      var mode = new URLSearchParams(location.search).get('mode');
      if (mode === 'endless') start('endless'); else startScreen();
    }).catch(function () { $('start').innerHTML = '<p class="err">Couldn’t load the ratings. Refresh to try again.</p>'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(this);
