// Chain Sleuth: the Daily Trace (Dec 20, 2026).
// One screen, a short ledger of transactions, follow the stolen crypto to the cash payout that names the courier.
// About two minutes. No places, no characters, nothing to write: every puzzle is generated from the date.
// Three rules, shown in the game:
//   1. Follow the wallet: each step starts from the wallet (or mixer batch) the last one went to.
//   2. At the swap pool or the cash desk, match the payout to what came in: its note names the amount.
//   3. Time runs forward: each step comes after the last.
// Exactly one transaction fits at each step (checked by solvable() below; a seed that fails is skipped).
(() => {
const K = window.__csKit; if (!K) return;
const $ = id => document.getElementById(id);
const esc = K.esc;

// ---------------------------------------------------------------- save
const KEY = 'chainSleuthTrace1';
const st = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
st.days = st.days || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

// ---------------------------------------------------------------- dates
const EPOCH = new Date(2026, 11, 20); // Daily Trace #1
const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const traceNo = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
let today = () => new Date();
const q = new URLSearchParams(location.search).get('trace'); // test hook: ?trace=YYYY-MM-DD
if (q && /^\d{4}-\d\d-\d\d$/.test(q)) { const [y, m, d] = q.split('-').map(Number); today = () => new Date(y, m - 1, d, 12); }

// ---------------------------------------------------------------- generator
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// getDay(): 0 = Sunday. plan = the steps the stolen crypto takes; d = decoys per step; same = look-alike wallets send the exact same amount
const DAYS = [
  { day: 'Sunday', tag: 'Medium', plan: ['hop', 'swap', 'cash'], d: 2, same: 0 },
  { day: 'Monday', tag: 'Easy', plan: ['hop', 'cash'], d: 1, same: 0 },
  { day: 'Tuesday', tag: 'Easy', plan: ['hop', 'swap', 'cash'], d: 1, same: 0 },
  { day: 'Wednesday', tag: 'Medium', plan: ['hop', 'hop', 'swap', 'cash'], d: 1, same: 1 },
  { day: 'Thursday', tag: 'Medium', plan: ['hop', 'mix', 'cash'], d: 2, same: 1 },
  { day: 'Friday', tag: 'Tricky', plan: ['swap', 'hop', 'mix', 'cash'], d: 2, same: 1 },
  { day: 'Saturday', tag: 'Hard', plan: ['hop', 'swap', 'hop', 'mix', 'cash'], d: 2, same: 1 }
];
// only used to size coin amounts so they look sensible; never shown as dollars
const SIZE = { ETH: 3000, BTC: 60000, SOL: 150 };
const COURIERS = ['Vince Marlow', 'Dot Kessler', 'Sonny Abate', 'Lefty Byrne', 'Marty Kowal', 'Edie Novak', 'Rocco Lind', 'Frankie Dale', 'Nell Burrows', 'Ivy Calder', 'Moe Tanaka', 'Hank Ruiz', 'Lil Duffy', 'Dutch Varga'];
const POOL = 'Swap pool', DESK = 'Cash desk', VICTIM = 'Victim';
const HUB = { [POOL]: 1, [DESK]: 1 };
const LOOK = { 0: '8', 8: '0', 1: '7', 7: '1', 3: '8', 5: '6', 6: '5', b: '6', e: 'c', c: 'e', a: '4', 4: 'a', f: '7', 9: '0', 2: '7', d: '0' };

function amt(a, c) {
  if (c === 'cash') return '$' + Math.round(a).toLocaleString('en-US');
  const d = c === 'BTC' ? 2 : c === 'ETH' ? 1 : 0;
  return a.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' ' + c;
}
const round = (a, c) => { const d = c === 'BTC' ? 100 : c === 'ETH' ? 10 : c === 'USDC' ? .001 : 1; return Math.round(a * d) / d; };
const short = a => a && a.startsWith('0x') ? a.slice(0, 6) + '\u2026' + a.slice(-4) : a;
const isBatch = s => /^Mixer batch /.test(s || '');

function makeTrace(date, seed) {
  const D = DAYS[date.getDay()];
  for (let tries = 0; tries < 60; tries++) {
    const T = build(D, (seed + tries * 7919) | 0);
    if (T && solvable(T)) return Object.assign(T, { D });
  }
  return null;
}

function build(D, seed) {
  const R = rng(seed), rint = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const used = new Set();
  const hex = () => { for (;;) { let s = '0x'; for (let i = 0; i < 40; i++) s += '0123456789abcdef'[Math.floor(R() * 16)]; const k = short(s); if (!used.has(k)) { used.add(k); return s; } } };
  const look = (w, n) => { // same wallet to a quick glance: one or two visible characters swapped for look-alikes
    for (let g = 0; g < 50; g++) {
      const c = w.split(''), spots = [2, 3, 4, 5, 38, 39, 40, 41].filter(i => LOOK[c[i]]);
      for (let k = 0; k < n && spots.length; k++) { const i = spots.splice(Math.floor(R() * spots.length), 1)[0]; c[i] = LOOK[c[i]]; }
      const s = c.join(''), key = short(s); if (s !== w && !used.has(key)) { used.add(key); return s; }
    }
    return hex();
  };
  const lookBatch = b => { const s = String(b), i = rint(0, 2); const t = s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2); return t === s ? String(b + rint(1, 8) * 10) : t; };
  const otherAmt = (a, c) => { // a believable wrong amount for a payout note
    const opts = [a / 10, a * (1 + rint(1, 4) / 10), a * (1 - rint(1, 3) / 10)];
    const s = String(round(a, c)); if (s.replace('.', '').length >= 3) { const ds = s.split(''), i = ds.findIndex((x, j) => x !== '.' && ds[j + 1] && ds[j + 1] !== '.' && x !== ds[j + 1]); if (i >= 0) { [ds[i], ds[i + 1]] = [ds[i + 1], ds[i]]; opts.push(+ds.join('')); } }
    for (let g = 0; g < 20; g++) { const v = round(pick(opts), c); if (v > 0 && amt(v, c) !== amt(a, c)) return v; }
    return round(a * 1.5, c);
  };
  const couriers = COURIERS.slice(); for (let i = couriers.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [couriers[i], couriers[j]] = [couriers[j], couriers[i]]; }
  const courier = couriers.pop();

  const E = []; let id = 0;
  const add = o => { const e = Object.assign({ id: id++ }, o); E.push(e); return e; };
  const stolen = rint(15, 90) * 10000;
  const route = [];
  let t = rint(55, 95), cur = add({ t, from: VICTIM, to: hex(), a: stolen, c: 'USDC', note: 'stolen', start: 1 });
  route.push(cur);
  const step = (o, link) => { t += rint(5, 19); const e = add(Object.assign({ t, link }, o)); route.push(e); cur = e; return e; };
  for (const s of D.plan) {
    if (s === 'hop') step({ from: cur.to, to: hex(), a: cur.a, c: cur.c }, 'wallet');
    if (s === 'swap') {
      const inn = step({ from: cur.to, to: POOL, a: cur.a, c: cur.c }, 'wallet');
      const c = pick(['ETH', 'BTC', 'SOL'].filter(x => x !== inn.c));
      const out = inn.c === 'USDC' ? inn.a / SIZE[c] : inn.a * SIZE[inn.c] / (SIZE[c] || 1);
      step({ from: POOL, to: hex(), a: round(out * (.994 + R() * .004), c), c, note: 'for ' + amt(inn.a, inn.c), ref: amt(inn.a, inn.c) }, 'receipt');
    }
    if (s === 'mix') {
      const b = rint(1200, 9800), n = rint(12, 40);
      step({ from: cur.to, to: 'Mixer batch ' + b, a: cur.a, c: cur.c, note: `split into ${n} fresh wallets` }, 'wallet');
      step({ from: cur.to, to: DESK, a: cur.a, c: cur.c, note: `${n} deposits, one total` }, 'wallet');
    }
    if (s === 'cash') {
      if (cur.to !== DESK) step({ from: cur.to, to: DESK, a: cur.a, c: cur.c }, 'wallet');
      const usdc = cur.c === 'USDC' ? cur.a : cur.a * SIZE[cur.c];
      step({ from: DESK, to: courier, a: Math.round(usdc * (.88 + R() * .06) / 1000) * 1000, c: 'cash', note: 'cash for the ' + amt(cur.a, cur.c), ref: amt(cur.a, cur.c), final: 1 }, 'receipt');
    }
  }
  // decoys, built against each real step so every one of them is wrong for exactly one reason
  for (let k = 1; k < route.length; k++) {
    const P = route[k - 1], N = route[k], win = () => rint(P.t + 1, N.t + 20);
    const kinds = N.link === 'receipt' ? ['amount', 'early'] : isBatch(N.from) ? ['look', 'look'] : ['look', 'early'];
    const n = Math.min(D.d, kinds.length);
    for (let j = 0; j < n; j++) {
      const kind = kinds[(j + k) % kinds.length];
      if (N.link === 'receipt') {
        const ra = kind === 'amount' ? otherAmt(P.a, P.c) : P.a, ref = amt(ra, P.c), tt = kind === 'early' ? P.t - rint(6, 40) : win();
        if (N.final) { const usd = (P.c === 'USDC' ? ra : ra * SIZE[P.c]); add({ t: tt, from: DESK, to: couriers.pop(), a: Math.round(usd * (.88 + R() * .06) / 1000) * 1000, c: 'cash', note: 'cash for the ' + ref, ref, decoy: kind }); }
        else { const c = N.c, out = round((P.c === 'USDC' ? ra / SIZE[c] : ra * SIZE[P.c] / SIZE[c]) * (.994 + R() * .004), c); add({ t: tt, from: POOL, to: hex(), a: out, c, note: 'for ' + ref, ref, decoy: kind }); }
      } else if (kind === 'look') {
        const from = isBatch(N.from) ? 'Mixer batch ' + lookBatch(+N.from.slice(12)) : look(N.from, D.same ? 1 : 2);
        add({ t: win(), from, to: N.to === DESK || N.to === POOL ? N.to : isBatch(N.to) ? 'Mixer batch ' + lookBatch(+N.to.slice(12)) : hex(), a: D.same ? N.a : round(N.a * (R() < .5 ? .6 + R() * .3 : 1.15 + R() * .4), N.c), c: N.c, note: isBatch(from) ? N.note : undefined, decoy: 'look' });
      } else {
        const c = pick(['USDC', 'ETH', 'SOL']), a = c === 'USDC' ? rint(2, 40) * 25 : c === 'ETH' ? round(.1 + R() * .8, c) : rint(3, 30);
        add({ t: P.t - rint(6, 45), from: N.from, to: R() < .5 ? hex() : POOL, a, c, decoy: 'early' });
      }
    }
  }
  // a little everyday traffic
  const t0 = route[0].t - 30, t1 = route[route.length - 1].t + 15;
  for (let j = 0; j < 2; j++) {
    const kind = pick(['in', 'pay', 'p2p']), tt = rint(t0, t1), c = pick(['ETH', 'BTC', 'SOL', 'USDC']);
    const a = c === 'USDC' ? rint(2, 80) * 1000 : round(rint(2, 60) * 1000 / SIZE[c], c);
    if (kind === 'in') add({ t: tt, from: hex(), to: pick([POOL, DESK]), a, c, noise: 1 });
    else if (kind === 'pay') add({ t: tt, from: DESK, to: couriers.pop(), a: rint(4, 60) * 1000, c: 'cash', note: 'cash for the ' + amt(a, c), ref: amt(a, c), noise: 1 });
    else add({ t: tt, from: hex(), to: hex(), a, c, noise: 1 });
  }
  E.sort((x, y) => x.t - y.t || x.id - y.id);
  return { E, route, courier, stolen };
}

// the rule, in code: what counts as the next step after P
function fits(e, P) {
  if (e.t <= P.t || e.from !== P.to) return false;
  if (HUB[P.to]) return e.ref === amt(P.a, P.c);
  return true;
}
function solvable(T) {
  for (let k = 1; k < T.route.length; k++) {
    const P = T.route[k - 1], ok = T.E.filter(e => e !== P && fits(e, P));
    if (ok.length !== 1 || ok[0] !== T.route[k]) return false;
  }
  const ts = new Set(T.E.map(e => e.t)); return ts.size >= T.E.length - 2; // no pile-ups of same-minute entries
}

// ---------------------------------------------------------------- formatting
function fmtT(t) { // minutes after 6 PM
  const m = ((18 * 60 + Math.round(t)) % 1440 + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60;
  return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
const who = s => s && s.startsWith('0x') ? `<b class="w" data-roll="${short(s)}">${short(s)}</b>` : `<b>${esc(s)}</b>`;
function why(e, P) { // why a wrong pick is wrong, in one line
  if (e.from === P.to && e.t <= P.t) return `Right ${isBatch(P.to) ? 'batch' : HUB[P.to] ? 'desk' : 'wallet'}, wrong time. That was ${fmtT(e.t)}, before the stolen crypto got there at ${fmtT(P.t)}.`;
  if (e.from === P.to && HUB[P.to]) return `That payout was for ${esc(e.ref || 'something else')}. The stolen crypto came in as ${amt(P.a, P.c)}.`;
  const alike = P.to.startsWith('0x') && e.from.startsWith('0x') && (e.from.slice(0, 6) === P.to.slice(0, 6) || e.from.slice(-4) === P.to.slice(-4));
  if (alike) return `Look closer: that\u2019s ${short(e.from)}. The stolen crypto went to ${short(P.to)}.`;
  if (isBatch(e.from) && isBatch(P.to)) return `Look closer: that\u2019s ${esc(e.from)}. The stolen crypto went into ${esc(P.to)}.`;
  if (T.route.indexOf(e) > G.k) return 'That\u2019s on the trail, but further along. Find the step that comes right after the last one.';
  return `The stolen crypto went to ${HUB[P.to] || isBatch(P.to) ? esc(P.to) : short(P.to)}. That one starts somewhere else.`;
}
function nextHint(P) {
  if (P.to === POOL) return `The ${amt(P.a, P.c)} went into the swap pool at ${fmtT(P.t)}. Find the swap that names it.`;
  if (P.to === DESK) return `The ${amt(P.a, P.c)} went to the cash desk at ${fmtT(P.t)}. Find the cash it paid out for it.`;
  if (isBatch(P.to)) return `It went into ${esc(P.to)} at ${fmtT(P.t)}. Find where that batch went next.`;
  return `It went to ${short(P.to)} at ${fmtT(P.t)}. Find where that wallet sent it next.`;
}

// ---------------------------------------------------------------- play
let T = null, G = null;
const MISSES = 3;
function rules(after) {
  K.info('The Daily Trace', `<p>Someone stole crypto tonight. It hopped from wallet to wallet, maybe got swapped for another coin or split up in a mixer, and was finally sold for cash at a cash desk. The cash went to a courier. Tap the transactions in order to follow it, and find the courier.</p>
  <h3>Three rules</h3>
  <p class="muted"><b>1. Follow the wallet.</b> Each step starts from the wallet (or mixer batch) the last one went to. Watch for wallets that only look the same.<br>
  <b>2. Match the payout.</b> At the swap pool or the cash desk, lots of people get paid. The right payout names the amount that went in.<br>
  <b>3. Time runs forward.</b> Each step happens after the last one.</p>
  <p class="muted">Three misses and the trail goes cold. Mondays are easy, Saturdays are hard, and there\u2019s a new trace every day at midnight.</p>`, after);
}
function status() { const p = st.days[dayKey(today())]; return p && p.done ? (p.won ? 'Solved' : 'Gone cold') : p && p.picks.length ? 'In progress' : ''; }
function menuLine() { const d = today(), s = status(); return `#${traceNo(d)} \u00B7 ${DAYS[d.getDay()].day}${s ? ' \u00B7 ' + s : ' \u00B7 2 minutes'}`; }

function open(practice) {
  const d = today();
  T = practice ? makeTrace(d, (Math.random() * 2 ** 31) | 0) : makeTrace(d, dayKey(d) * 31 + 7);
  if (!T) { K.toast('No trace tonight. Try again tomorrow.'); return; }
  T.no = traceNo(d); T.key = dayKey(d); T.practice = !!practice;
  const rec = practice ? null : (st.days[T.key] = st.days[T.key] || { picks: [], t0: Date.now() });
  G = { k: 0, picks: [], misses: 0, tiles: [], done: false, rec, why: {} };
  K.leaveTitle(); $('panel').classList.remove('on'); K.show('trace'); K.music('interview'); K.rain(.04);
  draw(true);
  if (rec) for (const i of rec.picks) tap(T.E.find(e => e.id === i), true); // resume today's trace
  if (!st.seen) { st.seen = 1; save(); rules(); }
  if (rec && rec.done) setTimeout(() => result(true), 300);
}

function draw(first) {
  const P = T.route[G.k], left = MISSES - G.misses;
  $('trace').innerHTML = `<div class="trin"><div class="trhead">
    <div class="trtop"><button id="trBack" aria-label="Back to the title">\u2190</button><h2>Daily Trace <span>#${T.no}${T.practice ? ' \u00B7 practice' : ''}</span></h2><small>${T.D.day} \u00B7 ${T.D.tag}</small><button id="trHelp" aria-label="How to play">?</button></div>
    <p class="trgoal">Stolen tonight: <b>${amt(T.stolen, 'USDC')}</b>. Follow it to the cash, and the courier.</p>
    <div class="trtrail" id="trTrail"></div>
    <div class="trnext">${G.done ? (G.won ? `Paid out to the courier: <b>${esc(T.courier)}</b>.` : 'The trail went cold. The real route is marked in gold.') : nextHint(P)}</div>
    <div class="trmiss" aria-label="${left} misses left">${Array.from({ length: MISSES }, (_, i) => `<i class="${i < G.misses ? 'x' : ''}"></i>`).join('')}<span>${G.done ? '' : left === 1 ? 'Last chance' : `${left} misses left`}</span></div></div>
    <div class="trlist" id="trList"></div>
    ${G.done ? `<div class="trend"><button class="gold" id="trRes">See the result</button></div>` : ''}
  </div>`;
  const tr = $('trTrail');
  tr.innerHTML = T.route.slice(0, G.k + 1).map((e, i) => (i === 0 ? `<span class="chip v">${esc(VICTIM)}</span>` : '') + `<span class="arr">\u2192</span><span class="chip">${e.final ? esc(e.to) : e.to.startsWith('0x') ? short(e.to) : esc(e.to)}</span>`).join('') + (G.done ? '' : '<span class="arr">\u2192</span><span class="chip q">?</span>');
  const L = $('trList');
  for (const e of T.E) {
    const b = document.createElement('button'); b.className = 'tx';
    const ri = T.route.indexOf(e);
    if (e.start) b.classList.add('start');
    if (ri > 0 && ri <= G.k) b.classList.add('hit');
    if (G.why[e.id]) b.classList.add('miss');
    if (G.done && !G.won && ri > G.k) b.classList.add('reveal');
    b.innerHTML = `<span class="tt">${fmtT(e.t)}</span><span class="ta">${amt(e.a, e.c)}${e.c === 'cash' ? ' cash' : ''}</span>
      <span class="tw">${who(e.from)} <i>\u2192</i> ${who(e.to)}</span>${e.note ? `<span class="tn">${esc(e.note)}</span>` : ''}${G.why[e.id] ? `<span class="ty">${G.why[e.id]}</span>` : ''}`;
    b.disabled = G.done || e.start || (ri > 0 && ri <= G.k) || !!G.why[e.id];
    b.onclick = () => tap(e);
    L.appendChild(b);
  }
  if (first) L.querySelectorAll('[data-roll]').forEach((el, i) => i < 40 && setTimeout(() => K.roll(el, el.dataset.roll, 500), i * 25));
  $('trBack').onclick = () => { K.ping(); K.titleScreen(); };
  $('trHelp').onclick = () => { K.ping(); rules(); };
  if ($('trRes')) $('trRes').onclick = () => { K.ping(); result(); };
}

function tap(e, replay) {
  if (!e || G.done) return;
  const P = T.route[G.k];
  if (fits(e, P)) {
    G.k++; G.tiles.push('\uD83D\uDFE9');
    if (!replay) { K.paperSfx(); }
  } else {
    G.misses++; G.tiles.push('\uD83D\uDFE5'); G.why[e.id] = why(e, P);
    if (!replay) { K.sfx('stamp', .5); }
  }
  if (!replay && G.rec) { G.rec.picks.push(e.id); save(); }
  const won = G.k === T.route.length - 1, lost = G.misses >= MISSES;
  if (won || lost) {
    G.done = true; G.won = won;
    if (G.rec && !G.rec.done) { G.rec.done = 1; G.rec.won = won ? 1 : 0; G.rec.misses = G.misses; G.rec.tiles = G.tiles.join(''); G.rec.t1 = Date.now(); save(); }
  }
  if (replay) return draw();
  const y = $('trList') ? $('trList').scrollTop : 0, py = $('trace').scrollTop;
  draw();
  $('trace').scrollTop = py; if ($('trList')) $('trList').scrollTop = y;
  const el = [...$('trList').children][T.E.indexOf(e)];
  if (el) { el.classList.add(fits(e, P) ? 'pop' : 'shake'); }
  if (G.done) finishFx();
}

function finishFx() {
  const s = $('stamp');
  if (G.won) { K.music(null); K.sting('sting-long', .9); s.textContent = 'COURIER FOUND'; }
  else { K.music('case-cold'); s.textContent = 'GONE COLD'; }
  s.classList.add('on');
  setTimeout(() => { s.classList.remove('on'); if (G.won) K.music('case-solved'); result(); }, 2200);
}

function stats() {
  const all = Object.entries(st.days).filter(([, p]) => p.done).sort((a, b) => a[0] - b[0]);
  const won = all.filter(([, p]) => p.won), dist = [0, 0, 0];
  won.forEach(([, p]) => dist[Math.min(2, p.misses || 0)]++);
  // streak: consecutive solved days, ending today (or yesterday, if today isn't played yet)
  let s = 0; const d = today(); if (!(st.days[dayKey(d)] || {}).done) d.setDate(d.getDate() - 1);
  for (;;) { const p = st.days[dayKey(d)]; if (p && p.done && p.won) { s++; d.setDate(d.getDate() - 1); } else break; }
  let best = 0, run = 0, prev = null;
  for (const [k, p] of all) { const dt = new Date(+String(k).slice(0, 4), +String(k).slice(4, 6) - 1, +String(k).slice(6)); run = p.won && prev && Math.round((dt - prev) / 864e5) === 1 ? run + 1 : p.won ? 1 : 0; best = Math.max(best, run); prev = dt; }
  return { played: all.length, won: won.length, s, best, dist, cold: all.length - won.length };
}
function untilMidnight() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const mins = Math.max(1, Math.round((m - n) / 6e4)); return `${Math.floor(mins / 60)}h ${mins % 60}m`; }

function result(quiet) {
  const S = stats(), mx = Math.max(1, ...S.dist, S.cold), P = T.route[T.route.length - 1];
  const tiles = G.tiles.join('');
  const share = `Chain Sleuth Daily #${T.no} \u00B7 ${T.D.day}\n${tiles}\n${G.won ? `Courier found${G.misses ? `, ${G.misses} miss${G.misses === 1 ? '' : 'es'}` : ', no misses'}` : 'Gone cold'}\nproofoffight.com/chain-sleuth/`;
  const bar = (label, n, on) => `<div class="trbar${on ? ' on' : ''}"><span>${label}</span><i style="width:${Math.max(8, n / mx * 100)}%">${n}</i></div>`;
  const myBar = G.won ? Math.min(2, G.misses) : -1;
  const route = T.route.map((e, i) => i === 0 ? `${esc(VICTIM)} \u2192 ${short(e.to)}` : e.final ? `${esc(e.to)}` : (e.to.startsWith('0x') ? short(e.to) : esc(e.to))).join(' \u2192 ');
  const p = $('pin');
  p.innerHTML = `<h2>${G.won ? 'Courier found' : 'Gone cold'}</h2>
    <div class="paper"><div class="mast">The Ledger</div><div class="by">Daily Trace #${T.no} \u00B7 ${T.D.day}${T.practice ? ' \u00B7 practice' : ''}</div>
    <p>${G.won ? `<b>${amt(T.stolen, 'USDC')} traced.</b> At ${fmtT(P.t)} the cash desk paid out ${amt(P.a, 'cash')} in cash to the courier, <b>${esc(T.courier)}</b>.` : `<b>${amt(T.stolen, 'USDC')} got away.</b> At ${fmtT(P.t)} the cash desk paid ${amt(P.a, 'cash')} in cash to ${esc(T.courier)}, and nobody was watching.`}</p>
    <p class="trroute">${route}</p></div>
    <div class="tiles">${tiles}</div>
    ${T.practice ? '<p class="muted">Practice trace, not counted.</p>' : `
    <div class="trstats"><div><b>${S.played}</b>Played</div><div><b>${S.played ? Math.round(S.won / S.played * 100) : 0}%</b>Solved</div><div><b>${S.s}</b>Streak</div><div><b>${S.best}</b>Best streak</div></div>
    <h3>Misses</h3>${bar('0', S.dist[0], myBar === 0)}${bar('1', S.dist[1], myBar === 1)}${bar('2', S.dist[2], myBar === 2)}${bar('Cold', S.cold, !G.won)}
    <p class="muted">Next trace in ${untilMidnight()}.</p>`}
    <div class="row"><button class="gold" id="trShare">Share</button><button id="trLook">Look at the trail</button><button id="trPrac">Practice trace</button><button id="trHome">Back to the title</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0;
  $('trShare').onclick = async () => { K.ping(); try { if (navigator.share) await navigator.share({ text: share }); else { await navigator.clipboard.writeText(share); K.toast('Copied. Paste it anywhere.'); } } catch (err) {} };
  $('trLook').onclick = () => { K.ping(); $('panel').classList.remove('on'); };
  $('trPrac').onclick = () => { K.ping(); open(true); };
  $('trHome').onclick = () => { K.ping(); K.titleScreen(); };
}

window.__csDaily = { open: () => open(false), practice: () => open(true), status, menuLine, makeTrace, solvable, get T() { return T; }, get G() { return G; } };
// a shared link with #daily goes straight to the trace once the player taps in
$('enterBtn').addEventListener('click', () => { if (location.hash === '#daily') setTimeout(() => open(false), 50); });
})();
