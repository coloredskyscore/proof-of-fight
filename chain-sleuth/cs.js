// Chain Sleuth, first playable (Dec 19, 2026). One generated daily case, end to end.
// Design doc: the "Chain Sleuth design" Claude Doc. Everything here is fictional.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const A = 'a/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- storage
const KEY = 'chainSleuth1';
const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
store.played = store.played || {};
store.vol = store.vol || { music: 0.7, sfx: 0.8 };
store.tut = store.tut || {};
store.story = store.story || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

// ---------------------------------------------------------------- data
// Map positions are % of the city map. Scene spots are fractions of the background:
// spot = where a resident stands (x centre, y = counter line that hides the lower body, h = visible height).
// inf = where an informant stands or sits (x centre, y = feet, h = full height of a standing person).
const LOCS = {
  tower: { name: 'Halcyon Tower', type: 'theft', bg: 'halcyon-tower', map: [30, 41], res: 'kenji', spot: { x: .845, y: .642, h: .13 }, vis: .96, sharp: 1, fg: { src: 'halcyon-tower-fg.png', box: [1515, 620, 1730, 715] }, inf: { x: .435, y: .688, h: .165 }, infAt: { agnes: { x: .56, y: .688, h: .165 } }, rain: 0 },
  hotel: { name: 'Starlight Hotel', type: 'theft', bg: 'starlight-hotel', map: [59, 24], res: 'danny', spot: { x: .37, y: .91, h: .6 }, full: { img: 'danny-full', w: 329 }, inf: { x: .66, y: .585, h: .24 }, infAt: { rosie: { x: .614, y: .585, h: .24 }, pip: { x: .66, y: .585, h: .204 }, eddie: { x: .66, y: .585, h: .264 } }, rain: 0 },
  ticker: { name: 'Ticker Bar', type: 'swap', bg: 'ticker-bar', map: [21, 22], res: 'mags', spot: { x: .16, y: .527, h: .2115 }, vis: 1, sharp: 1, inf: { x: .63, y: .92, h: .52 }, infAt: { eddie: { x: .63, y: .92, h: .598 } }, rain: 0 },
  laundromat: { name: 'Ninth St. Laundromat', type: 'wash', bg: 'laundromat', map: [14, 53], res: 'sal', spot: { x: .694, y: .555, h: .221 }, vis: .96, sharp: 1, inf: { x: .4, y: .74, h: .4 }, infAt: { bones: { x: .42, y: .76, h: .42 }, agnes: { x: .4, y: .74, h: .34 } }, rain: 1, depth: true },
  bridge: { name: 'Docks Bridge', type: 'wash', bg: 'docks-bridge', map: [50, 46], res: 'tomas', spot: { x: .805, y: .715, h: .185 }, full: { img: 'tomas-full', w: 378 }, inf: { x: .2, y: .83, h: .4 }, infAt: { hollis: { x: .2, y: .83, h: .368 } }, rain: 2 },
  deli: { name: "Benny's Deli", type: 'off', bg: 'bennys-deli', map: [69, 42], res: 'benny', spot: { x: .55, y: .69, h: .44 }, full: { img: 'benny-full', w: 403 }, inf: { x: .8, y: .82, h: .36 }, infAt: { hollis: { x: .8, y: .835, h: .467 }, eddie: { x: .8, y: .82, h: .59 } }, rain: 0 },
  bank: { name: 'Union Bank', type: 'off', bg: 'union-bank', map: [82, 27], res: 'hale', spot: { x: .384, y: .537, h: .11 }, vis: .96, sharp: 1, fg: { src: 'union-bank-fg.png', box: [660, 515, 800, 582] }, inf: { x: .14, y: .93, h: .56 }, infAt: { pip: { x: .14, y: .93, h: .392 }, agnes: { x: .14, y: .93, h: .476 } }, rain: 0 },
  casino: { name: 'Gilded Ace Casino', type: 'cash', bg: 'gilded-ace-casino', map: [84, 54], res: 'lou', spot: { x: .858, y: .556, h: .15 }, vis: .96, sharp: 1, fg: { src: 'gilded-ace-casino-fg.png', box: [1382, 259, 1900, 621] }, inf: { x: .935, y: .826, h: .374 }, infAt: { eddie: { x: .672, y: .632, h: .24, fg: { src: 'gilded-ace-rope-fg.png', box: [1215, 575, 1395, 820] } } }, rain: 0 },
  pier: { name: 'Pier 9', type: 'cash', bg: 'pier-9', map: [47, 83], res: 'brandt', spot: { x: .36, y: .633, h: .24 }, full: { img: 'brandt-full', w: 403 }, inf: { x: .6, y: .72, h: .3 }, infAt: { hollis: { x: .6, y: .72, h: .324 }, rosie: { x: .09, y: .695, h: .261 }, bones: { x: .56, y: .75, h: .308 } }, rain: 2 }
};
const LOC_IDS = Object.keys(LOCS);
// one line per place for the map hover card
const BLURB = { tower: 'The Halcyon exchange. Big wallets and a night desk.', hotel: 'Rich guests, room safes and laptops left open.', ticker: 'Where coins get swapped. The ticker never sleeps.', laundromat: 'Cleans crypto in little loads. The crypto ATM in back pays out cash.', bridge: 'Carries crypto across to the other side of town.', deli: 'Crypto in, cash out over the counter, no questions asked.', bank: 'Crypto in, cash out. Ms. Hale keeps the books.', casino: 'Chips for cash. Big cash disappears here.', pier: 'The 6 AM ship. Cash leaves town on it.' };
// where each face sits in its portrait (x, top of head), for the small caller portrait
const FACE = { benny: [.457, .111], brandt: [.48, .111], danny: [.413, .111], doyle: [.456, .111], hale: [.503, .11], kenji: [.435, .11], lou: [.439, .111], mags: [.463, .111], nadia: [.6, .111], sal: [.439, .114], theo: [.435, .113], tomas: [.471, .11] };
// w = width of the face images at 1100px tall; pitch = typewriter tick
const CH = {
  sal: { name: 'Sal', w: 746, pitch: 170, greet: "We're closed. Unless you got quarters, beat it." },
  kenji: { name: 'Kenji Mori', w: 763, pitch: 300, greet: 'The tower is closed to visitors. Make it quick.', theftGreet: 'Agent Doyle said someone would come. You are the one he sent?' },
  danny: { name: 'Danny Peele', w: 674, pitch: 430, greet: 'Evening! Luggage, a cab, or trouble? I do all three.', theftGreet: 'You must be the one Agent Doyle sent. Mr. Park has been pacing the lobby all night, poor guy.' },
  mags: { name: 'Mags Delaney', w: 672, pitch: 360, greet: "What'll it be? And don't say information, that's extra." },
  tomas: { name: 'Old Tomas', w: 841, pitch: 135, greet: 'Toll is a nickel, friend. Questions are free. For now.', theftGreet: 'Toll is a nickel, friend. Agent Doyle said you\u2019d come. Ask what you like.' },
  benny: { name: 'Benny Kalinsky', w: 827, pitch: 115, greet: "Kitchen's closed. Pickles I got. What else you want?" },
  hale: { name: 'Ms. Hale', w: 760, pitch: 390, greet: 'The bank is closed. State your business, briefly.', third: 'stern' },
  lou: { name: 'Lou Castellano', w: 721, pitch: 190, greet: 'Friend! Table, drink, or a quiet word?' },
  brandt: { name: 'Capt. Carl Brandt', w: 884, pitch: 95, greet: 'Ship leaves at dawn. Make it quick.' },
  theo: { name: 'Theo Park', w: 704, pitch: 330, greet: '' },
  nadia: { name: 'Nadia Voss', w: 738, pitch: 280, greet: '' },
  doyle: { name: 'Agent Frank Doyle', w: 758, pitch: 160, greet: '' }
};
// sc = height relative to a standing person (sitting, kids, the dog)
const INF = {
  hollis: { name: 'Hollis', price: 10, sc: .58, w: 890, cw: 880, quirk: 'Always right about what happened. Always an hour off on the time.' },
  rosie: { name: 'Rosie', price: 20, sc: 1, w: 378, cw: 795, quirk: 'Knows who went where. Never how much.' },
  pip: { name: 'Pip', price: 20, sc: .72, w: 689, cw: 719, quirk: 'Knows amounts exactly, but always from one stop earlier.' },
  eddie: { name: 'Slick Eddie', price: 20, sc: 1, w: 421, cw: 638, quirk: 'Half his tip is true, half is planted. Pay double and he says which.' },
  agnes: { name: 'Agnes', price: 40, sc: 1, w: 714, cw: 729, quirk: 'Finds what people threw away. Always genuine.' },
  bones: { name: 'Bones', price: 0, sc: .36, w: 591, cw: 793, quirk: 'Free. Finds one thing someone dropped. Always genuine, never explained.' }
};
const COURIERS = ['Vince Marlow', 'Dot Kessler', 'Sonny Abate', 'Lefty Byrne', 'Marty Kowal', 'Edie Novak', 'Rocco Lind', 'Frankie Dale', 'Nell Burrows', 'Nick Petrakis', 'Ivy Calder', 'Moe Tanaka', 'Hank Ruiz', 'Lil Duffy'];
const OBJ = { tower: 'a Halcyon Tower visitor badge', hotel: 'a Starlight Hotel key card', ticker: 'a Ticker Bar coaster', laundromat: 'a laundromat token', bridge: 'a Docks Bridge toll ticket', deli: "a Benny's Deli cash band", bank: 'a Union Bank deposit slip', casino: 'a Gilded Ace chip', pier: 'a Pier 9 cargo tag' };
// getDay(): 0 = Sunday
const DIFF = [
  { day: 'Sunday', h: 10, stops: 6, liars: 2, herr: 2, fake: true, inf: 3 },
  { day: 'Monday', h: 8, stops: 4, liars: 1, herr: 0, inf: 2 },
  { day: 'Tuesday', h: 8, stops: 4, liars: 1, herr: 1, inf: 2 },
  { day: 'Wednesday', h: 8, stops: 5, liars: 1, herr: 1, inf: 2 },
  { day: 'Thursday', h: 8, stops: 5, liars: 2, herr: 1, inf: 2 },
  { day: 'Friday', h: 10, stops: 6, liars: 2, herr: 1, inf: 3 },
  { day: 'Saturday', h: 10, stops: 6, liars: 2, herr: 2, inf: 3 }
];
const PRICE = { ETH: 3000, BTC: 60000, SOL: 150, USDC: 1 };
const NAMES = { ray: ['Ray'], vivian: ['Vivian'] };
const EPOCH = new Date(2026, 11, 19); // Case #1

// ---------------------------------------------------------------- helpers
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const dayKey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const caseNo = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5) + 1;
function fmtT(t) { // minutes after 6 PM
  let m = ((18 * 60 + Math.round(t)) % 1440 + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60;
  return `${(h % 12) || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
const money = n => '$' + Math.round(n).toLocaleString('en-US');
function amt(a, c) {
  if (c === 'USDC') return money(a).slice(1) + ' USDC';
  const d = c === 'BTC' ? 2 : c === 'ETH' ? 1 : 0;
  return a.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' ' + c;
}
const rnd = (a, c) => { const d = c === 'BTC' ? 100 : c === 'ETH' ? 10 : 1; return Math.round(a * d) / d; };

// ---------------------------------------------------------------- the case generator
function makeCase(date, practice) {
  const no = caseNo(date), R = rng(no * 7919 + 13);
  const pick = a => a[Math.floor(R() * a.length)], rint = (a, b) => a + Math.floor(R() * (b - a + 1));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hex = () => { let s = ''; for (let i = 0; i < 40; i++) s += '0123456789abcdef'[Math.floor(R() * 16)]; return '0x' + s; };
  const D = DIFF[date.getDay()];
  const start = 720 - D.h * 60; // dawn is 6 AM = 720 minutes after 6 PM
  const coin = pick(['ETH', 'BTC', 'SOL']);
  const theft = pick(['tower', 'hotel']);
  const swap = D.stops >= 5 ? 'ticker' : null;
  const wash = D.stops === 6 ? shuffle(['laundromat', 'bridge']) : [D.stops === 4 ? 'laundromat' : pick(['laundromat', 'bridge'])];
  const offs = ['deli', 'bank'].concat(wash.includes('laundromat') ? [] : ['laundromat']);
  const off = pick(offs), cash = pick(['casino', 'pier']);
  const route = [theft].concat(swap ? [swap] : [], wash, [off, cash]);
  // times: forward with gaps, then shifted so the last payment lands 15-40 min before the night starts
  const gaps = route.map(() => rint(14, 34));
  let tt = 0; const T = route.map((_, i) => (tt += i ? gaps[i] : 0));
  const shift = start - rint(15, 40) - T[T.length - 1];
  for (let i = 0; i < T.length; i++) T[i] += shift;
  const E = []; let eid = 0;
  const add = (loc, o) => { const e = Object.assign({ id: 'e' + (eid++), loc }, o); E.push(e); return e; };
  const usd0 = rint(12, 48) * 100000;
  const victim = theft === 'tower' ? 'the Halcyon exchange' : 'Theo Park';
  const method = theft === 'tower' ? pick(['a night-desk signer who clicked a fake security alert', 'a signer who approved a transaction he never read', 'a fake job offer that put a bad file on a signer\u2019s laptop'])
    : pick(['a fake job offer that had a bad file in it', 'a laptop someone opened while he was at dinner', 'a phony support call that asked for one signature']);
  const hold = coin && D.stops >= 5 ? Math.round(usd0 * 0.12 / 1000) * 1000 : Math.round(usd0 * 0.1 / 1000) * 1000;
  const addr = [hex()];
  const route_in = {}, route_out = {}, links = [];
  // theft
  const victimWallet = hex();
  route_out[theft] = add(theft, { t: T[0], dir: 'out', a: usd0, c: 'USDC', usd: usd0, from: victimWallet, to: addr[0], note: `${victim} hot wallet`, route: 1 });
  let cur = { c: 'USDC', a: usd0, usd: usd0, addr: addr[0] };
  let i = 1, swapLoc = theft, swapEntry;
  const swapped = (usd0 - hold) * 0.997, coinAmt = rnd(swapped / PRICE[coin], coin);
  if (swap) {
    route_in.ticker = add('ticker', { t: T[1], dir: 'in', a: usd0, c: 'USDC', usd: usd0, from: addr[0], to: 'Ticker Bar market', route: 1 });
    addr.push(hex());
    swapEntry = route_out.ticker = add('ticker', { t: T[1] + rint(2, 6), dir: 'out', a: coinAmt, c: coin, usd: swapped, from: 'Ticker Bar market', to: addr[1], note: `swapped ${amt(usd0 - hold, 'USDC')}`, route: 1 });
    swapLoc = 'ticker'; i = 2;
  } else {
    addr.push(hex());
    swapEntry = add(theft, { t: T[0] + rint(3, 7), dir: 'out', a: coinAmt, c: coin, usd: swapped, from: addr[0], to: addr[1], note: `swapped ${amt(usd0 - hold, 'USDC')} on the spot`, route: 1 });
    route_out[theft] = swapEntry;
  }
  cur = { c: coin, a: coinAmt, usd: swapped, addr: addr[1] };
  const loads = pick([40, 48, 50, 60]);
  for (const w of wash) {
    const t = T[i];
    route_in[w] = add(w, { t, dir: 'in', a: cur.a, c: cur.c, usd: cur.usd, from: cur.addr || `${loads} fresh wallets`, to: LOCS[w].name, route: 1, gap: !cur.addr });
    if (w === 'laundromat') {
      route_out[w] = add(w, { t: t + rint(12, 22), dir: 'out', a: cur.a, c: cur.c, usd: cur.usd, from: 'the machines', to: `${loads} fresh wallets`, note: `${loads} loads of ${amt(rnd(cur.a / loads, cur.c), cur.c)}`, route: 1 });
      cur = { c: cur.c, a: cur.a, usd: cur.usd, addr: null };
    } else {
      const c2 = pick(['ETH', 'BTC', 'SOL'].filter(x => x !== cur.c)), usd2 = cur.usd * 0.995, a2 = rnd(usd2 / PRICE[c2], c2), ad = hex();
      route_out[w] = add(w, { t: t + rint(6, 12), dir: 'out', a: a2, c: c2, usd: usd2, from: 'far side of the bridge', to: ad, note: `crossed as ${amt(cur.a, cur.c)}`, route: 1 });
      cur = { c: c2, a: a2, usd: usd2, addr: ad };
    }
    i++;
  }
  // off-ramp
  const pay = Math.round(cur.usd * 0.94 / 1000) * 1000;
  route_in[off] = add(off, { t: T[i], dir: 'in', a: cur.a, c: cur.c, usd: cur.usd, from: cur.addr || `${loads} fresh wallets`, to: LOCS[off].name, note: cur.addr ? '' : `${loads} deposits, one total`, route: 1, gap: !cur.addr });
  route_out[off] = add(off, { t: T[i] + rint(8, 16), dir: 'out', cash: pay, usd: pay, from: LOCS[off].name, to: 'a courier', note: 'paid out in cash', route: 1 });
  i++;
  const payT = route_out[off].t;
  const cashText = l => l === 'casino' ? 'high-roller chips bought for cash' : 'passage and a container booked on the 6:00 AM sailing, paid in cash';
  route_in[cash] = add(cash, { t: Math.max(T[i], payT + rint(12, 25)), dir: 'in', cash: pay, usd: pay, from: 'a courier', to: LOCS[cash].name, note: cashText(cash), route: 1, final: 1 });
  // links between consecutive stops; direct = the next stop names the same wallet
  for (let k = 0; k < route.length - 1; k++) {
    const a = route[k], b = route[k + 1];
    const outE = a === theft ? route_out[theft] : route_out[a], inE = route_in[b];
    links.push({ a, b, out: outE.id, in: inE.id, direct: !!(outE.to && outE.to === inE.from && outE.to.startsWith('0x')) });
  }
  // red herrings: the same kind of place, a believable entry that doesn't fit
  const decoyPool = shuffle([].concat(
    offs.filter(o => o !== off && !(o === 'laundromat' && wash.includes('laundromat'))).map(l => ({ k: 'off', l })),
    [{ k: 'cash', l: cash === 'casino' ? 'pier' : 'casino' }],
    wash.length === 1 ? [{ k: 'wash', l: wash[0] === 'laundromat' ? 'bridge' : 'laundromat' }] : []
  ));
  const decoys = {};
  for (const d of decoyPool.slice(0, D.herr)) {
    if (d.k === 'cash') {
      const early = R() < 0.5;
      decoys[d.l] = add(d.l, { t: early ? payT - rint(25, 55) : payT + rint(10, 30), dir: 'in', cash: early ? pay : Math.round(pay * rint(108, 115) / 100 / 1000) * 1000, usd: pay, from: 'a courier', to: LOCS[d.l].name, note: cashText(d.l), decoy: 1, final: 1 });
    } else if (d.k === 'off') {
      const w = route_out[wash[wash.length - 1]];
      decoys[d.l] = add(d.l, { t: w.t - rint(30, 60), dir: 'in', a: cur.a, c: cur.c, usd: cur.usd, from: hex(), to: LOCS[d.l].name, decoy: 1 });
    } else {
      const prev = swapEntry;
      decoys[d.l] = add(d.l, { t: prev.t - rint(25, 50), dir: 'in', a: rnd(prev.a * 0.98, prev.c), c: prev.c, usd: prev.usd * 0.98, from: hex(), to: LOCS[d.l].name, decoy: 1 });
    }
  }
  // everyday noise, so a ledger never just hands over the answer
  for (const l of LOC_IDS) {
    const n = rint(1, 2);
    for (let k = 0; k < n; k++) {
      const t = start - rint(30, 300), c = pick(['ETH', 'BTC', 'SOL']);
      if (LOCS[l].type === 'cash' || LOCS[l].type === 'off') {
        const c$ = rint(3, 90) * 100;
        add(l, { t, dir: 'in', cash: c$, usd: c$, from: pick(['a regular', 'the late shift payroll', 'a sailor on leave', 'a dentist from uptown']), to: LOCS[l].name, note: LOCS[l].type === 'cash' ? (l === 'casino' ? 'chips bought' : 'cargo fee') : 'cash deposit' });
      } else {
        const usd = rint(2, 60) * 1000, a = rnd(usd / PRICE[c], c) || (c === 'BTC' ? 0.01 : 1);
        add(l, { t, dir: R() < .5 ? 'in' : 'out', a, c, usd, from: hex(), to: hex() });
      }
    }
  }
  E.sort((x, y) => x.t - y.t);
  // who lies tonight (Ms. Hale never lies)
  const liarPool = shuffle(route.slice(1).filter(l => l !== 'bank'));
  const liars = new Set(liarPool.slice(0, D.liars));
  // statements
  const nextOf = l => route[route.indexOf(l) + 1];
  const ofType = l => LOC_IDS.filter(x => LOCS[x].type === LOCS[l].type);
  const typeHint = { swap: 'where a fella swaps coins at this hour', wash: 'somewhere to get crypto cleaned', off: 'where you sell crypto for cash with no questions asked', cash: 'how to make a pile of cash disappear by morning' };
  const S = {};
  for (const l of LOC_IDS) {
    const r = LOCS[l].res, inE = route_in[l];
    if (l === theft) {
      const nx = nextOf(l);
      const hotel = victim === 'Theo Park', watcher = hotel ? 'Mr. Park' : 'Our security desk';
      const parts = [
        { q: '"That\u2019s me. What happened?"', a: `${hotel ? 'It\u2019s Mr. Park in 6B. ' : ''}It started at ${fmtT(T[0])} with ${method}. ${amt(usd0, 'USDC')}, gone, just like that.` },
        { q: '"Where did the crypto go?"', a: `${watcher} watched it leave on the screen. ` + (nx === 'ticker' ? 'First stop was the Ticker Bar market. That is where coins get swapped.' : `It got swapped to ${coin} on the spot. After that, ${hotel ? 'he' : 'we'} lost it. The chain will tell you more than ${hotel ? 'he' : 'we'} can.`) },
        { q: '"Anything left behind?"', a: 'Nothing. Whoever did this never had to set foot in here.' }];
      S[l] = { honest: 1, parts, text: parts[0].a + ' ' + parts[1].a, lead: nx === 'ticker' ? 'ticker' : null, leads: nx === 'ticker' ? ['ticker'] : ofType(nx), leadPart: 1 };
    } else if (route.includes(l)) {
      const nx = nextOf(l);
      if (liars.has(l)) {
        S[l] = { liar: 1, contra: inE.id, text: l === cash ? pick(['Big cash tonight? Not here. Slow as a Monday.', 'Nobody paid anything big in cash tonight. I\u2019d remember.']) : pick(['Nothing that size came through here tonight. I\u2019d know.', 'Quiet night. Small change, regulars. Nothing like what you\u2019re after.', 'Never saw it. Whatever you\u2019re chasing, it didn\u2019t come through me.']),
          confess: l === cash ? `...Fine. ${inE.from} paid ${money(inE.cash)} cash at ${fmtT(inE.t)}. Still here, waiting on dawn.` : `...Okay. It came in at ${fmtT(inE.t)}. ${inE.gap ? 'In little pieces, from wallets nobody ever used before. ' : ''}Then he went to ${LOCS[nx].name}. That's all I know.`, lead: nx };
      } else if (r === 'hale') {
        S[l] = { honest: 1, text: `If there was a deposit, the chain will show it. I do not gossip about customers.${nx ? '' : ''}` };
      } else {
        S[l] = { honest: 1, text: l === cash ? `Plenty of big cash tonight. One I remember came in around ${fmtT(inE.t)}. ${l === 'casino' ? 'Bought chips and never played them.' : 'Paid for a container. Didn\u2019t want a receipt.'}` :
          `Yeah, it came through around ${fmtT(inE.t + rint(-6, 6))}. ${inE.gap ? 'In pieces, from wallets I never saw before. ' : ''}He asked about ${typeHint[LOCS[nx].type] || 'the morning ship'}.`, leads: l === cash ? null : ofType(nx) };
      }
    } else if (decoys[l]) {
      const d = decoys[l];
      S[l] = { honest: 1, herring: 1, text: d.cash ? `A fella paid ${money(d.cash)} cash around ${fmtT(d.t)}. Nervous type. Had to be your man.` : `Somebody moved ${amt(d.a, d.c)} through here around ${fmtT(d.t)}. Looked like your guy, if you ask me.` };
    } else {
      S[l] = { honest: 1, text: pick(['Busy night, but nothing that looked like trouble.', 'Nothing worth your time came through here tonight.', 'Slow night. If your crypto came through here, I\u2019d have noticed.']) };
    }
  }
  if (D.fake) {
    const wrong = cash === 'casino' ? 'pier' : 'casino';
    S[theft].parts[2].a = `This was on the desk: a matchbook from ${LOCS[wrong].name}, with \u201Cdawn\u201D written inside. A little too easy to find, if you ask me.`;
    S[theft].text += ' ' + S[theft].parts[2].a;
  }
  // informants
  const infIds = shuffle(['hollis', 'rosie', 'pip', 'eddie', 'agnes']).slice(0, D.inf);
  if (R() < 0.5) infIds.push('bones');
  // each informant only turns up where they'd plausibly be let in
  const HAUNTS = { hollis: ['bridge', 'pier', 'laundromat', 'deli'], rosie: ['tower', 'hotel', 'casino', 'pier'], pip: ['tower', 'hotel', 'bank', 'deli'],
    eddie: ['ticker', 'casino', 'hotel', 'deli'], agnes: ['tower', 'bank', 'hotel', 'laundromat'], bones: ['bridge', 'pier', 'laundromat', 'deli'] };
  const inf = {};
  infIds.forEach(id => { const free = shuffle(HAUNTS[id]).filter(l => !inf[l]); if (free.length) inf[free[0]] = id; });
  const tip = {}, tipLead = {};
  for (const [l, id] of Object.entries(inf)) {
    const st = route.slice(1), rs = st[Math.floor(R() * st.length)];
    if (id === 'hollis') tipLead[l] = [rs]; tip[l] = `Saw a fella in a gray coat walk out of ${LOCS[rs].name} at ${fmtT(route_in[rs].t + 60)}. Carrying something heavy.`;
    if (id === 'rosie') { const k = rint(1, route.length - 2); tipLead[l] = [route[k], route[k + 1]]; tip[l] = `Drove a fella from ${LOCS[route[k]].name} to ${LOCS[route[k + 1]].name} tonight. Tipped lousy. Don't ask me how much he carried.`; }
    if (id === 'pip') { const k = rint(2, route.length - 2); const pe = route_in[route[k - 1]]; tip[l] = `Fella outside ${LOCS[route[k]].name} kept muttering a number: ${pe.cash ? money(pe.cash) : amt(pe.a, pe.c)}. Over and over.`; }
    if (id === 'eddie') { const tr = st[Math.floor(R() * (st.length - 1))]; const fl = pick(LOC_IDS.filter(x => !route.includes(x))) || 'pier'; const two = R() < .5 ? [tr, fl] : [fl, tr]; tip[l] = { half: `Your trail went through ${LOCS[two[0]].name} or ${LOCS[two[1]].name}. One of those is true.`, full: `It's ${LOCS[tr].name}. The other one I made up.` }; }
    if (id === 'agnes') tip[l] = `Found this in the trash at ${LOCS[off].name}: a cash band, stamped ${money(pay)}, tonight's date.`;
    if (id === 'bones') { tipLead[l] = [rs]; tip[l] = `Bones drops ${OBJ[rs]} at your feet, still wet. Whoever you\u2019re after was at ${LOCS[rs].name} tonight.`; }
  }
  // the courier: a hired hand who carried the cash, named in the off-ramp's payout and the drop's books
  const names = shuffle(COURIERS), courier = names[0];
  route_out[off].to = courier; route_in[cash].from = courier; route_out[off].note = `cash for the ${amt(route_in[off].a, route_in[off].c)}`;
  Object.values(decoys).forEach(d => { if (d.cash != null) d.from = names[1]; });
  // look-alikes: a few other big moves at each stop, so no ledger hands over the answer. They never share the
  // trail's wallets or the courier's name, and their amounts sit well away from the trail's, so a careful look tells them apart.
  const far = (x, ref) => Math.abs(x - ref) / ref >= 0.12;
  const bigUsd = ref => { let u; do u = Math.round(usd0 * rint(35, 160) / 100 / 1000) * 1000; while (!far(u, ref) || !far(u, pay)); return u; };
  const tLo = T[0] - 20, tHi = start - 5, when = () => rint(tLo, tHi);
  const offRole = l => l === 'deli' || l === 'bank' || (l === 'laundromat' && !wash.includes('laundromat'));
  let nx = 2; const twins = [];
  for (const l of LOC_IDS) {
    if (l === theft || LOCS[l].type === 'theft') continue;
    const ref = (route_in[l] || route_out[l] || {}).usd || usd0 * 0.9;
    if (LOCS[l].type === 'cash') continue;
    if (offRole(l)) {
      for (let k = 0, n = rint(1, 2); k < n; k++) {
        const u = bigUsd(ref), c = pick(['ETH', 'BTC', 'SOL']), t = when(), who = names[nx++], paid = Math.round(u * 0.94 / 1000) * 1000;
        const a = rnd(u / PRICE[c], c);
        add(l, { t, dir: 'in', a, c, usd: u, from: hex(), to: LOCS[l].name });
        add(l, { t: t + rint(8, 16), dir: 'out', cash: paid, usd: paid, from: LOCS[l].name, to: who, note: `cash for the ${amt(a, c)}` });
        twins.push({ who, cash: paid, t: t + rint(30, 70) });
      }
    } else {
      for (let k = 0, n = rint(1, 2); k < n; k++) {
        const u = bigUsd(ref), c = pick(['ETH', 'BTC', 'SOL', 'USDC']);
        add(l, { t: when(), dir: R() < .5 ? 'in' : 'out', a: rnd(u / PRICE[c], c), c, usd: u, from: hex(), to: hex() });
      }
    }
  }
  // the casino and the pier: other people's big cash tonight, some of it from people who cashed out at an off-ramp
  const cashLocs = ['casino', 'pier'];
  twins.forEach((tw, k) => add(cashLocs[k % 2], { t: Math.min(tw.t, start - 5), dir: 'in', cash: tw.cash, usd: tw.cash, from: tw.who, to: LOCS[cashLocs[k % 2]].name, note: cashText(cashLocs[k % 2]) }));
  for (const l of cashLocs) {
    const u = bigUsd(pay);
    add(l, { t: when(), dir: 'in', cash: u, usd: u, from: names[nx++], to: LOCS[l].name, note: cashText(l) });
  }
  E.sort((x, y) => x.t - y.t);
  // some nights are the Night Shift's work: a punched time card turns up in the victim's inbox
  const nightShift = R() < 0.4, stamp = T[0];
  if (nightShift) {
    const card = `There was one more thing in the inbox afterward: a punched time card, stamped ${fmtT(stamp)}. The minute the money moved.`;
    S[theft].parts[2].a = D.fake ? S[theft].parts[2].a + ' ' + card : card;
    S[theft].text = S[theft].parts[0].a + ' ' + S[theft].parts[1].a + ' ' + S[theft].parts[2].a;
  }
  return { no, date: dayKey(date), D, start, coin, theft, route, E, links, route_in, route_out, swapLoc, swapEntry, hold, usd0, victim, method, liars, S, inf, tip, tipLead, pay, cash, off, practice, decoys, courier, nightShift, stamp };
}

// ---------------------------------------------------------------- audio
let ac = null, musicBus = null, sfxBus = null, curTrack = null;
const tracks = {};
function audioInit() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    musicBus = ac.createGain(); musicBus.gain.value = store.vol.music; musicBus.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = store.vol.sfx; sfxBus.connect(ac.destination);
    rainNoise(); loadSfx();
  } catch (e) { ac = null; }
}
function track(name, loop) {
  if (tracks[name]) return tracks[name];
  const el = new Audio(A + 'au/' + name + '.mp3'); el.loop = !!loop; el.preload = 'auto'; el.crossOrigin = 'anonymous';
  const t = { el, g: null };
  if (ac) { try { const src = ac.createMediaElementSource(el); t.g = ac.createGain(); t.g.gain.value = 0; src.connect(t.g).connect(musicBus); } catch (e) {} }
  tracks[name] = t; return t;
}
function fadeTo(t, v, s) { if (!t) return; if (t.g) { t.g.gain.cancelScheduledValues(ac.currentTime); t.g.gain.setTargetAtTime(v, ac.currentTime, s / 3); } else t.el.volume = v; }
function music(name) {
  const loops = { 'main-title': 1, 'city-map': 1, interview: 1 };
  if (curTrack && curTrack.name === name) return;
  if (curTrack) { const old = curTrack; fadeTo(old, 0, 1.2); setTimeout(() => { if (curTrack !== old) old.el.pause(); }, 1600); }
  if (!name) { curTrack = null; return; }
  const t = track(name, loops[name]); t.name = name;
  if (!loops[name]) t.el.currentTime = 0;
  t.el.play().catch(() => {});
  fadeTo(t, 1, 1.5); curTrack = t;
}
function sting(name, vol) {
  const t = track(name, false);
  if (curTrack) { fadeTo(curTrack, 0.25, .15); setTimeout(() => curTrack && fadeTo(curTrack, 1, 1.5), 1800); }
  t.el.currentTime = 0; if (t.g) t.g.gain.value = vol == null ? 1 : vol; t.el.play().catch(() => {});
}
function tone(fr, dur, type, vol, when) {
  if (!ac) return; const t0 = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'square'; o.frequency.value = fr; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .004); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g).connect(sfxBus); o.start(t0); o.stop(t0 + dur + .02);
}
// sound effects: recorded files in a/au/sfx-<name>.mp3 when present. Until then the stamp stays silent
// (the code-made paper sound was a harsh slap; it is now a soft tick) and the key tick and button click use small code tones.
const SFX = {};
function loadSfx() { ['paper', 'stamp', 'key', 'click'].forEach(n => fetch(A + 'au/sfx-' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => { SFX[n] = buf; }).catch(() => {})); }
function sfx(n, vol, rate) { if (!ac || !SFX[n]) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = SFX[n]; s.playbackRate.value = rate || 1; g.gain.value = vol == null ? 1 : vol; s.connect(g).connect(sfxBus); s.start(); return true; }
const tick = (p, wob) => sfx('key', .4, (wob ? .9 + Math.random() * .2 : .95 + Math.random() * .1) * p / 240) || tone(p * (wob ? 0.9 + Math.random() * 0.2 : 1), .025, 'square', .025);
const ping = () => sfx('click', .5) || tone(880, .12, 'sine', .05);
const paperSfx = () => sfx('paper', .6) || tone(1250, .035, 'triangle', .035);
// rain: a looping recording (a/au/rain.mp3, light rain, made seamless offline), played gapless from a buffer
let rainG = null;
function rainNoise() {
  rainG = ac.createGain(); rainG.gain.value = 0; rainG.connect(sfxBus);
  fetch(A + 'au/rain.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
    .then(buf => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(rainG); s.start(); }).catch(() => {});
}
const rain = v => { if (rainG) rainG.gain.setTargetAtTime(v * 6, ac.currentTime, .8); };

// ---------------------------------------------------------------- crypto layer: cipher roll
const GLY = '0123456789abcdef#$%&*+=?';
function roll(el, final, ms) {
  const n = final.length, t0 = performance.now(); ms = ms || 700;
  const step = now => { const k = Math.min(1, (now - t0) / ms); let s = '';
    for (let i = 0; i < n; i++) s += (i < k * n || final[i] === ' ' || final[i] === '\u2026') ? final[i] : GLY[Math.floor(Math.random() * GLY.length)];
    el.textContent = s; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const short = a => a && a.startsWith('0x') ? a.slice(0, 6) + '\u2026' + a.slice(-4) : a;
function rollAll(root) { root.querySelectorAll('[data-roll]').forEach((el, i) => setTimeout(() => roll(el, el.dataset.roll, 600), i * 90)); }
const ad = a => a && a.startsWith('0x') ? `<b data-roll="${short(a)}">${short(a)}</b>` : esc(a);

// ---------------------------------------------------------------- state
let C = null; // the case
let G = null; // play state
const det = () => store.det ? { id: store.det, name: NAMES[store.det][0], he: store.det === 'ray' ? 'he' : 'she', sir: store.det === 'ray' ? 'Mister' : 'Miss' } : null;
const hoursLeft = () => C.D.h - G.used;
const nowT = () => C.start + G.used * 60;

// ---------------------------------------------------------------- screens
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
function toast(t, ms) { const el = $('toast'); el.innerHTML = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms || 3200); }
function hud(on) { $('hud').classList.toggle('on', on); if (on) updHud(); }
function updHud() {
  const h = hoursLeft();
  $('clock').innerHTML = `${fmtT(nowT())} \u00B7 <b>${h}h</b> to dawn`;
  $('cash').textContent = money(G.cash);
}

// ---------------------------------------------------------------- title screen
const CLIPS = [
  ['DOCKS BRIDGE TOLLS DRAINED OVERNIGHT', 'Harbor authority "baffled" as passes appear from nowhere.'],
  ['TOWER EXCHANGE CLERK "GOT A CALL FROM IT"', 'Night desk handed over a login. Firm says funds are "safe".'],
  ['TELLER\'S KEY OPENS MORE THAN ONE VAULT', 'Union Bank reviews who signed what, and when.'],
  ['CASINO CHIP TOKEN GOES TO ZERO IN AN HOUR', 'Holders left with "souvenirs", says one.'],
  ['FAKE JOB OFFER COSTS DEVELOPER EVERYTHING', 'The file looked like a coding test.'],
  ['LAUNDROMAT OWNER: "I JUST WASH SHIRTS"', 'Police note unusual traffic at 3 AM.'],
  ['MILLIONS MOVE AT NIGHT, CITY SLEEPS', 'Who signs the time cards? Nobody will say.'],
  ['MORNING SHIP SAILS WITH MYSTERY CARGO', 'Harbor master: "Paperwork was in order."']
];
let clipTimer = null;
// the detective's head and neck in the title art (fractions of the 1920x1080 image, Ray and Vivian together), kept clear of clippings
const HEAD = [.555, .04, .815, .43];
function clipSpot(w, h) {
  const W = innerWidth, H = innerHeight, phone = W < 640, s = Math.max(W / 1920, H / 1080), dw = 1920 * s * 1.05, dh = 1080 * s * 1.05;
  const ox = (W - dw) * (phone ? .72 : .7), oy = (H - dh) * .5, pad = 14;
  const keep = [[ox + HEAD[0] * dw - pad, oy + HEAD[1] * dh - pad, ox + HEAD[2] * dw + pad, oy + HEAD[3] * dh + pad]];
  const side = document.querySelector('.tside').getBoundingClientRect(); keep.push([side.left - pad, side.top - pad, side.right + pad, side.bottom + pad]);
  document.querySelectorAll('#clips .clip.on').forEach(c => { const r = c.getBoundingClientRect(); keep.push([r.left, r.top, r.right, r.bottom]); });
  const hit = (x, y) => keep.some(([a, b, c, d]) => x < c && x + w + 30 > a && y < d && y + h + 30 > b);
  for (let i = 0; i < 60; i++) { const x = 8 + Math.random() * Math.max(1, W - w - 46), y = 50 + Math.random() * Math.max(1, H - h - 90); if (!hit(x, y)) return [x, y]; }
  return null;
}
function startClips() {
  const box = $('clips'); box.innerHTML = ''; let k = 0;
  const one = () => {
    const solved = Object.values(store.played).filter(p => p.solved && !p.practice).slice(-3);
    const useLedger = solved.length && Math.random() < .35;
    const el = document.createElement('div'); el.className = 'clip' + (useLedger ? ' ledger' : '');
    if (useLedger) { const p = solved[Math.floor(Math.random() * solved.length)]; el.innerHTML = `<i>THE LEDGER \u00B7 CASE #${p.no}</i><b>${esc(p.headline || 'Case closed')}</b>${esc(p.sub || 'Doyle made the arrest at dawn.')}`; }
    else { const c = CLIPS[k++ % CLIPS.length]; el.innerHTML = `<i>THE EVENING LEDGER \u00B7 ${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][k % 7]}</i><b>${esc(c[0])}</b>${esc(c[1])}`; }
    el.style.rotate = (Math.random() * 8 - 4) + 'deg'; el.style.visibility = 'hidden'; box.appendChild(el);
    const spot = clipSpot(el.offsetWidth, el.offsetHeight);
    if (!spot) { el.remove(); return; }
    el.style.left = spot[0] + 'px'; el.style.top = spot[1] + 'px'; el.style.visibility = '';
    requestAnimationFrame(() => { el.classList.add('on'); el.style.transform = `translate(${Math.random() * 30 - 15}px,${10 + Math.random() * 20}px)`; });
    setTimeout(() => el.classList.remove('on'), 6500); setTimeout(() => el.remove(), 9500);
  };
  one(); setTimeout(one, 2600); clearInterval(clipTimer); clipTimer = setInterval(one, 4200);
}
// title rain, with a few drops that carry faint characters
let trainOn = false;
function titleRain() {
  const cv = $('train'), x = cv.getContext('2d'); trainOn = true;
  const drops = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), v: .6 + Math.random() * .8, l: .02 + Math.random() * .04, g: Math.random() < .05 ? GLY[Math.floor(Math.random() * 16)] : '' }));
  const fr = () => {
    if (!trainOn) return;
    const W = cv.width = innerWidth, H = cv.height = innerHeight; x.clearRect(0, 0, W, H);
    x.strokeStyle = 'rgba(220,220,230,.22)'; x.lineWidth = 1; x.font = '11px "Special Elite", monospace'; x.fillStyle = 'rgba(212,168,67,.35)';
    for (const d of drops) {
      d.y += d.v * .012; d.x -= d.v * .0015; if (d.y > 1.05) { d.y = -.05; d.x = Math.random() * 1.1; }
      if (d.g) x.fillText(d.g, d.x * W, d.y * H);
      else { x.beginPath(); x.moveTo(d.x * W, d.y * H); x.lineTo(d.x * W - 3, d.y * H + d.l * H); x.stroke(); }
    }
    requestAnimationFrame(fr);
  };
  fr();
}
let artTimer = null;
function titleArt() {
  clearInterval(artTimer);
  const d = store.det;
  if (d) { $('tRay').classList.toggle('show', d === 'ray'); $('tViv').classList.toggle('show', d === 'vivian'); return; }
  let r = true; $('tRay').classList.add('show'); $('tViv').classList.remove('show');
  artTimer = setInterval(() => { r = !r; $('tRay').classList.toggle('show', r); $('tViv').classList.toggle('show', !r); }, 7000);
}
function todayStatus() { const p = store.played[dayKey(new Date())]; return p ? (p.solved ? 'Solved' : 'Gone cold') : ''; }
function titleScreen() {
  hud(false); closeBox(); $('board').classList.remove('on'); $('panel').classList.remove('on');
  show('title'); titleArt(); startClips(); if (!trainOn) titleRain(); music('main-title'); rain(.03);
  const d = new Date(), D = DIFF[d.getDay()], st = todayStatus();
  const items = [
    { t: "Tonight's Case", s: `#${caseNo(d)} \u00B7 ${D.day}${st ? ' \u00B7 ' + st : ''}`, f: () => storyFirst() ? startStory() : startCase(!!st), gold: 1, s2: storyFirst() ? 'Starts with Story Case 1' : '' },
    { t: 'Story', s: store.story.c1 ? 'Case 1 done' : 'Case 1: The Toll', f: storyMenu },
    { t: 'The Board', s: 'Your record', f: boardRecord },
    { t: 'How to Play', s: '1 minute', f: howTo },
    { t: 'Settings', s: '', f: settings }
  ];
  const m = $('menu'); m.innerHTML = '';
  items.forEach((it, k) => { const b = document.createElement('button'); if (it.gold) b.className = 'gold'; b.innerHTML = `<span></span><small>${esc(it.s2 || it.s)}</small>`; b.onclick = () => { ping(); it.f(); }; m.appendChild(b); setTimeout(() => roll(b.firstChild, it.t, 500), 300 + k * 160); });
}
function info(h, html, after) {
  const p = $('pin'); p.innerHTML = `<h2>${h}</h2>${html}<div class="row"><button class="gold" id="pOk">Close</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; $('pOk').onclick = () => { $('panel').classList.remove('on'); after && after(); };
}
function howTo() {
  info('How to Play', `<p>Earlier tonight someone stole a pile of crypto. By the time you start, it\u2019s all done: the crypto has been moved, sold for cash, and a courier has dropped that cash at the <b>Gilded Ace Casino</b> or <b>Pier 9</b>. The courier is lying low there until 6 AM, when the cash leaves town for good.</p>
  <h3>Your goal</h3><p class="muted">Retrace what already happened on the chain, stop by stop, and find the courier\u2019s cash drop: the place, the time and the amount. Then <b>call Doyle</b>. He picks up the courier and the cash before dawn.</p>
  <h3>The trail, in three parts</h3><p class="muted"><b>1. The crypto moved.</b> From the theft it hopped across town: swapped for other coins at the Ticker Bar, cleaned at the laundromat or the Docks Bridge. Follow the wallet: the wallet the crypto went <i>to</i> at one stop is the wallet it comes <i>from</i> at the next. Once you\u2019ve checked two places, a shared wallet is tagged \u201Calso at\u201D. The laundromat breaks that, because it splits the crypto into dozens of fresh wallets. Past the laundromat, look for about the same total, a little later.<br><b>2. It got sold for cash.</b> At Benny\u2019s Deli, Union Bank or the laundromat\u2019s ATM, the crypto came in and cash went out to a courier. The payout names the courier.<br><b>3. The courier dropped the cash.</b> The courier took that same cash to the Gilded Ace (for high-roller chips) or Pier 9 (for a spot on the 6 AM ship). Cash isn\u2019t on the chain, so there you <b>check the books</b> and look for the courier\u2019s name. That drop is what you give Doyle.</p>
  <h3>Each hour</h3><p class="muted">You\u2019re racing dawn, not the courier. Travel is free. <b>Checking the chain</b> or <b>talking to someone</b> costs one hour. Street informants cost cash instead.</p>
  <h3>Leads</h3><p class="muted">Witnesses point you to places, and those show as gold <b>LEAD</b> tags on the map. Check the chain there before you trust them.</p>
  <h3>People lie. The chain doesn't.</h3><p class="muted">When a statement doesn't match the chain, show them the transaction. Catch a lie and you get the hour back plus a lead. A wrong challenge costs an extra hour, and they stop talking.</p>
  <h3>The board</h3><p class="muted">Everything you find lands on your case board. When you\u2019ve checked the chain at two stops on the trail, gold string joins them on the board and the map. Tap any two cards to compare amounts and times yourself.</p>
  <h3>Call Doyle</h3><p class="muted">The casino and the pier took in cash from lots of people tonight. Pick the one entry that was the courier: the same name and the same cash amount that was paid out in part 2, a little after it. One call. Wrong, and the case goes cold.</p>
  <h3>Your informants</h3><p class="muted">${Object.values(INF).map(i => `<b>${i.name}</b>: ${i.quirk}`).join('<br>')}</p>
  ${inCase() ? '' : '<h3>The Ledger</h3><p class="muted">Who you are, and why you do this.</p><div class="row"><button id="opReplay">Replay the opening</button></div>'}`);
  if ($('opReplay')) $('opReplay').onclick = () => { $('panel').classList.remove('on'); ping(); if (!store.det) return pickDet(() => opening(titleScreen)); opening(titleScreen); };
}
function boardRecord() {
  const all = Object.values(store.played).filter(p => !p.practice), solved = all.filter(p => p.solved);
  const best = all.reduce((m, p) => Math.max(m, p.score || 0), 0);
  const cards = all.filter(p => p.card).length;
  info('The Board', `<p>Played ${all.length} \u00B7 Solved ${solved.length} \u00B7 Streak ${streak()} \u00B7 Best score ${best}</p>
  ${cards ? `<p class="muted">Night Shift time cards taken off couriers: <b>${cards}</b>. Somebody signs every one of them.</p>` : ''}
  <p class="muted">${all.slice(-10).reverse().map(p => `Case #${p.no}: ${p.solved ? 'closed, ' + p.score + ' points' : 'gone cold'}`).join('<br>') || 'No cases yet.'}</p>
  <p class="muted">The online board with everyone's initials comes in the next build.</p>`);
}
function streak() { let s = 0; const d = new Date(); for (;;) { const p = store.played[dayKey(d)]; if (p && p.solved && !p.practice) { s++; d.setDate(d.getDate() - 1); } else break; } return s; }
function settings() {
  const p = $('pin');
  p.innerHTML = `<h2>Settings</h2>
  <label>Music <input type="range" min="0" max="1" step="0.05" id="vM" value="${store.vol.music}"></label>
  <label>Sound <input type="range" min="0" max="1" step="0.05" id="vS" value="${store.vol.sfx}"></label>
  <label>Text <select id="tSp"><option value="n">Normal speed</option><option value="f">Fast</option></select></label>
  <div class="row">${inCase() ? '' : '<button id="chDet">Change detective</button>'}<button class="gold" id="pOk">Done</button></div>`;
  $('tSp').value = store.fast ? 'f' : 'n';
  $('panel').classList.add('on');
  $('vM').oninput = e => { store.vol.music = +e.target.value; if (musicBus) musicBus.gain.value = store.vol.music; save(); };
  $('vS').oninput = e => { store.vol.sfx = +e.target.value; if (sfxBus) sfxBus.gain.value = store.vol.sfx; save(); };
  $('tSp').onchange = e => { store.fast = e.target.value === 'f'; save(); };
  if ($('chDet')) $('chDet').onclick = () => { $('panel').classList.remove('on'); pickDet(titleScreen); };
  $('pOk').onclick = () => $('panel').classList.remove('on');
}

// ---------------------------------------------------------------- detective pick
function pickDet(then) {
  show('pick'); let d = store.det || null;
  const draw = () => { document.querySelectorAll('.det').forEach(b => b.classList.toggle('sel', b.dataset.d === d)); $('pickGo').disabled = !d; };
  document.querySelectorAll('.det').forEach(b => b.onclick = () => { d = b.dataset.d; paperSfx(); draw(); });
  $('pickGo').onclick = () => { store.det = d; save(); ping(); then(); };
  draw();
}


// ---------------------------------------------------------------- the opening (backstory, plays before the first case, replay from How to Play)
function opening(done) {
  clearInterval(clipTimer); clearInterval(artTimer); hud(false); closeBox();
  show('opening'); music('main-title'); rain(.06);
  const dd = det(), st = $('opStage'), cap = $('opCap');
  const hx = n => { let s = ''; for (let i = 0; i < n; i++) s += '0123456789abcdef'[Math.floor(Math.random() * 16)]; return s; };
  const sigLines = Array.from({ length: 14 }, (_, i) => ['approve(spender=0x' + hx(10) + '\u2026, amount=MAX)', 'setApprovalForAll(0x' + hx(8) + '\u2026, true)', 'transferFrom(you \u2192 0x' + hx(8) + '\u2026)', 'nonce ' + (4100 + i) + ' \u00B7 gas ' + (21000 + i * 917)][i % 4]).join('\n');
  const P = [
    { html: `<img class="full" src="${A}bg/city-map.webp" alt="">`, t: 'This city runs on two things: rain, and other people\u2019s money.' },
    { html: `<div class="opnews"><i>THE EVENING LEDGER \u00B7 CITY DESK</i><b>Local resident loses life savings in four minutes</b><p>Police say the call came from \u201Csupport\u201D.</p><div class="sig"><pre>${sigLines}</pre><span class="ok">APPROVED</span></div></div>`,
      t: 'A friendly voice from \u201Csupport\u201D. One signature I didn\u2019t read. Four minutes.', after: el => setTimeout(() => { const ok = el.querySelector('.ok'); ok && ok.classList.add('on'); sfx('stamp', .8); }, 3300) },
    { html: `<img class="full" src="${A}bg/docks-bridge.webp" alt="">`, t: 'The police shrugged, and the exchange sent a canned reply. So I learned to read the chain myself. I followed the crypto all the way here, and then I lost it.' },
    { html: `<div class="oppair"><div class="photo"><img src="${A}det/${dd.id}-column.webp" alt=""></div><div class="opnews"><i>THE LEDGER \u00B7 A NEW COLUMN</i><b>Neighbor gets her savings back</b><p>Followed it through the laundromat and out the other side. Agent Doyle made the arrest, and took the credit.</p></div></div>`,
      t: 'Then the woman next door got hit the same way. That time I didn\u2019t lose it. Now people pay me ten percent to find what\u2019s theirs. They call me the Ledger.' },
    { html: `<div class="opb"><svg viewBox="0 0 1000 562" preserveAspectRatio="none"></svg><div class="clip" style="left:6%;top:8%;width:19%;rotate:-3deg"><i>EVENING LEDGER</i><b>LIFE SAVINGS GONE IN FOUR MINUTES</b></div><div class="pc" style="left:31%;top:5%;width:17%;rotate:2deg">LEDGER<br>0x9f1c\u20262a0e \u2192 Ticker Bar</div><div class="pc" style="left:55%;top:12%;width:17%;rotate:-2deg">LEDGER<br>swapped to ETH, 21:44</div><div class="pc" style="left:10%;top:44%;width:18%;rotate:3deg">LEDGER<br>Ninth St. Laundromat<br>40 loads, one total</div><div class="pc" style="left:34%;top:52%;width:17%;rotate:-3deg">\u201CNever saw it.\u201D<br><i>lie caught</i></div><div class="pc" style="left:57%;top:47%;width:17%;rotate:2deg">LEDGER<br>Docks Bridge<br>crossed as BTC</div><div class="pc" style="left:36%;top:79%;width:17%;rotate:-1deg">TRAIL LOST<br>far side of the bridge</div><div class="tcard" style="left:79%;top:26%;width:16%;rotate:6deg"><b>TIME CARD</b>NIGHT SHIFT<br>no name<u>02:14 \u00B7 BLOCK 18,402,117</u></div></div>`,
      after: el => { const P = [[155,45],[395,28],[635,67],[190,247],[425,292],[655,264],[445,444],[870,146]], O = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]], sv = el.querySelector('svg');
        sv.innerHTML = O.map(([a, b], i) => { const p = P[a], q = P[b], sag = Math.abs(p[0] - q[0]) * .1 + 22; return `<path pathLength="1" class="${b === 7 ? 'gold' : ''}" d="M${p[0]},${p[1]} Q${(p[0] + q[0]) / 2},${Math.max(p[1], q[1]) + sag} ${q[0]},${q[1]}" style="transition-delay:${.9 + i * .55}s"/>`; }).join('');
        setTimeout(() => sv.classList.add('go'), 60); },
      t: 'And every case I solve gets me a little closer to the one who took mine.' }
  ];
  let k = -1, typing = null, auto = null, over = false;
  const end = () => { if (over) return; over = true; $('opNext').classList.remove('on'); clearInterval(typing); clearTimeout(auto); st.innerHTML = ''; cap.textContent = ''; store.opened = 1; save(); done(); };
  const capSet = x => { cap.innerHTML = esc(x).replace(/Ledger/g, '<span class="gold">Ledger</span>'); };
  const typeOut = (t, then) => {
    let i = 0; cap.textContent = ''; clearInterval(typing);
    typing = setInterval(() => { i += store.fast ? 3 : 1; capSet(t.slice(0, i)); if (i % 3 === 0) tick(dd.id === 'ray' ? 200 : 330); if (i >= t.length) { clearInterval(typing); typing = null; then(); } }, 38);
  };
  const next = () => {
    clearTimeout(auto); k++;
    if (k >= P.length) return end();
    const old = st.querySelector('.op.on'); if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 1500); }
    const el = document.createElement('div'); el.className = 'op'; el.innerHTML = P[k].html; st.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    if (P[k].after) P[k].after(el);
    paperSfx();
    $('opNext').classList.remove('on');
    setTimeout(() => !over && typeOut(P[k].t, () => $('opNext').classList.add('on')), 700);
  };
  $('opening').onclick = e => { if (e.target.id === 'opSkip') return; if (typing) { clearInterval(typing); typing = null; capSet(P[k].t); $('opNext').classList.add('on'); } else next(); };
  $('opSkip').onclick = e => { e.stopPropagation(); ping(); end(); };
  next();
}

// ---------------------------------------------------------------- start a case
function startCase(practice) {
  if (!store.det) return pickDet(() => startCase(practice));
  if (!store.opened) return opening(() => startCase(practice));
  clearInterval(clipTimer); clearInterval(artTimer); trainOn = false;
  C = makeCase(window.__csDate || new Date(), practice);
  G = { used: 0, cash: 100, pulled: new Set(), talked: new Set(), clammed: new Set(), caught: new Set(), tipped: new Set(), cards: [], theory: [], frozen: 0, tiles: [], wrong: 0, lies: 0, ended: false, seen: new Set(), leads: new Map() };
  hud(true); showMap(true);
  const dd = det();
  setTimeout(() => {
    const go = [{ t: 'Head to ' + LOCS[C.theft].name, f: () => goScene(C.theft) }, { t: 'Look at the map first', f: () => {} }];
    say('Agent Frank Doyle', `${dd.name}, it's Doyle. Yeah, I know, nobody's supposed to know who the Ledger really is. Your secret's safe with me. ${C.victim === 'Theo Park' ? 'A developer named Theo Park' : 'The Halcyon exchange'} got hit earlier tonight at ${LOCS[C.theft].name}. ${amt(C.usd0, 'USDC')}, gone. By now it\u2019s been sold for cash and handed to a courier, and at 6 that cash leaves town for good.`,
      [{ t: '"What do you need from me?"', f: () => say('Agent Frank Doyle', `Follow the crypto. Check the chain at each stop and follow the wallet it went to. Somewhere along the way somebody sold it for cash, and a courier took that cash to the Gilded Ace or Pier 9. The courier's lying low there until dawn. Find the courier's name in the books there, <b>call me with the place and the time</b>, and I'll pick him up before 6.`, go, null, 'doyle') }], null, 'doyle');
  }, 500);
}

// ---------------------------------------------------------------- map
let mapRaf = 0;
function showMap(first) {
  if (G.ended) return;
  sceneOff(); show('map'); music('city-map'); rain(.05); updHud();
  const iw = 1920, ih = 1080, sc = Math.max(innerWidth / iw, innerHeight / ih) * 1.0, fit = Math.min(innerWidth / iw, (innerHeight - 10) / ih);
  const s = innerWidth < 700 ? sc : Math.max(fit, sc * .9);
  const w = iw * s, h = ih * s, mw = $('mapwrap'); mw.style.width = w + 'px'; mw.style.height = h + 'px';
  const mk = $('marks'); mk.innerHTML = '';
  for (const l of LOC_IDS) {
    const L = LOCS[l], b = document.createElement('button'); b.className = 'mk';
    const seen = G.seen.has(l), todo = seen && (!G.pulled.has(l) || (!G.talked.has(l) && !G.clammed.has(l)));
    const lead = G.leads.has(l) && !G.pulled.has(l);
    if (seen) b.classList.add('seen'); if (todo) b.classList.add('todo'); if (lead) b.classList.add('lead');
    b.style.left = L.map[0] + '%'; b.style.top = L.map[1] + '%';
    const iid = C.inf[l], st = [G.pulled.has(l) ? 'Chain checked' : '', G.caught.has(l) ? 'Lie caught' : G.clammed.has(l) ? 'Not talking' : G.talked.has(l) ? 'Talked' : ''].filter(Boolean).join(' \u00B7 ') || (seen ? 'Visited' : 'Not visited yet');
    if (L.map[1] < 30) b.classList.add('below'); if (L.map[0] > 75) b.classList.add('right'); if (L.map[0] < 22) b.classList.add('left');
    b.innerHTML = `<i></i><span>${esc(L.name)}</span><div class="tip"><b>${esc(L.name)}</b><p>${esc(BLURB[l])}</p><p class="who">${esc(CH[L.res].name)}${iid ? ` \u00B7 ${esc(INF[iid].name)} is around` : ''}</p><p class="st">${st}</p>${lead ? `<p class="st">Lead from ${esc(G.leads.get(l))}</p>` : ''}</div>${lead ? '<em class="ltag">LEAD</em>' : ''}`;
    b.onclick = () => { ping(); goScene(l); };
    mk.appendChild(b);
  }
  drawTrail();
  if (!first && [...G.leads.keys()].some(l => !G.pulled.has(l))) coach('lead', 'Those gold <b>LEAD</b> tags come from what people told you. Witnesses lie sometimes, so check the chain there before you trust it.');
}
// a lead: somebody pointed at a place on the map
function addLeads(ls, who) {
  const fresh = (ls || []).filter(x => x && LOCS[x] && !G.pulled.has(x) && !G.leads.has(x));
  fresh.forEach(x => G.leads.set(x, who));
  if (fresh.length) toast(`New lead on your map: ${fresh.map(x => LOCS[x].name).join(' or ')}`);
}
// Doyle's pointers on a player's first case, each shown once ever
function coach(key, text, then) {
  if (store.tut[key]) { if (then) then(); return false; }
  store.tut[key] = 1; save();
  say('Agent Frank Doyle', text, null, then, 'doyle'); return true;
}
function coachSeq(list) { const next = list.find(([k, ok]) => ok && !store.tut[k]); if (next) coach(next[0], next[2], () => coachSeq(list)); }
function goldLinks() {
  return C.links.filter(k => G.pulled.has(k.a) && G.pulled.has(k.b));
}
function drawTrail() {
  const svg = $('trail'), mw = $('mapwrap'), W = mw.clientWidth, H = mw.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  let s = '';
  goldLinks().forEach((k, i) => {
    const a = LOCS[k.a].map, b = LOCS[k.b].map, x1 = a[0] / 100 * W, y1 = a[1] / 100 * H, x2 = b[0] / 100 * W, y2 = b[1] / 100 * H;
    const mx = (x1 + x2) / 2 + (y2 - y1) * .12, my = (y1 + y2) / 2 - (x2 - x1) * .12;
    let hx = ''; for (let j = 0; j < 60; j++) hx += '0123456789abcdef'[Math.floor(Math.random() * 16)];
    s += `<path id="tp${i}" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#d4a843" stroke-width="2.5" fill="none" opacity=".85" stroke-linecap="round"/>
    <text><textPath href="#tp${i}" startOffset="0">${hx}</textPath></text>`;
  });
  svg.innerHTML = s;
  cancelAnimationFrame(mapRaf); let off = 0;
  const step = () => { off = (off + .4) % 100; svg.querySelectorAll('textPath').forEach(t => t.setAttribute('startOffset', (off - 60) + '%')); if ($('map').classList.contains('on')) mapRaf = requestAnimationFrame(step); };
  if (s) step();
}

// ---------------------------------------------------------------- scene (WebGL background with depth, rain, flicker)
const cv = $('gl'), gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
let U = {}, sceneLoc = null, sceneRaf = 0, depthData = null, DW = 0, DH = 0;
const IW = 1920, IH = 1080;
if (gl) {
  const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}';
  const fs = `precision mediump float;varying vec2 v;
  uniform sampler2D img,dep;uniform vec2 c,s,par;uniform float t,blur,dark,flick,rmode;
  float h(float n){return fract(sin(n)*43758.5453);}
  vec2 map(vec2 q){vec2 u=c+(q-.5)*s;float d=texture2D(dep,u).r;return u+par*(d-.3);}
  float win(vec2 u){float a=step(.384,u.x)*step(u.x,.53)*step(.28,u.y)*step(u.y,.55);float b=step(.292,u.x)*step(u.x,.375)*step(.28,u.y)*step(u.y,.62);return max(a,b);}
  float rain(vec2 u,float dens){vec2 g=u*vec2(420.,14.);float col=floor(g.x);float sp=1.4+h(col)*1.2;
    float y=fract(g.y*.35-t*sp+h(col*7.));float streak=smoothstep(.0,.02,y)*smoothstep(.12,.0,y);
    return streak*step(dens,h(col*3.1))*(1.-smoothstep(.05,.2,abs(fract(g.x)-.5)));}
  void main(){vec2 q=vec2(v.x,1.-v.y);vec2 u=map(q);
    vec3 col=texture2D(img,u).rgb;
    if(blur>0.01){vec3 acc=col;float r=blur*.0045;
      for(int i=0;i<20;i++){float a=float(i)*2.39996;float rr=r*sqrt(float(i+1)/20.);acc+=texture2D(img,u+vec2(cos(a),sin(a))*rr*vec2(1.,1.78)).rgb;}
      col=acc/21.;}
    if(rmode>.5&&rmode<1.5)col+=win(u)*rain(u,.6)*.35*(1.-blur*.6);
    if(rmode>1.5)col+=rain(q+vec2(q.y*.05,0.),.72)*.22*(1.-blur*.6);
    col*=mix(.7,1.,flick);
    vec2 vq=q-.5;col*=1.-dot(vq,vq)*1.1;
    col*=1.-dark;
    float gr=h(dot(q*vec2(913.,577.),vec2(1.,1.3))+t*17.)-.5;col+=gr*.045;
    gl_FragColor=vec4(col,1.);}`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pl = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
  ['img', 'dep', 'c', 's', 'par', 't', 'blur', 'dark', 'flick', 'rmode'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  gl.uniform1i(U.img, 0); gl.uniform1i(U.dep, 1);
}
function tex(unit, im) {
  const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
}
const imgCache = {};
const load = src => imgCache[src] || (imgCache[src] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));
function genDepth() { // far at the top, near at the bottom: enough for a gentle sense of room
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#202020'); g.addColorStop(.45, '#4a4a4a'); g.addColorStop(1, '#dcdcdc'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
}
const cam = { cx: .5, cy: .5, tx: .5, ty: .5, px: 0, py: 0, zoom: 1.08, tz: 1.08, blur: 0, tb: 0, dark: 0, td: 0 };
let W = 0, H = 0, sw = 1, shh = 1, mx = 0, my = 0, lastInput = 0, drag = null, interview = false;
function resize() { if (!gl) return; const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height); layoutOwner(); }
addEventListener('resize', () => { resize(); if ($('map').classList.contains('on')) showMap(); });
function frameCam() { const Ar = W / H, I = IW / IH; if (Ar < I) { sw = Ar / I; shh = 1; } else { sw = 1; shh = I / Ar; } sw /= cam.zoom; shh /= cam.zoom;
  cam.tx = Math.min(1 - sw / 2 - .01, Math.max(sw / 2 + .01, cam.tx)); cam.ty = Math.min(1 - shh / 2 - .01, Math.max(shh / 2 + .01, cam.ty)); }
function depthAt(u, v) { if (!depthData) return Math.min(1, Math.max(0, .16 + v * .7)); const x = Math.max(0, Math.min(DW - 1, u * DW | 0)), y = Math.max(0, Math.min(DH - 1, v * DH | 0)); return depthData[(y * DW + x) * 4] / 255; }
function place(el, u, v, w, h, du, dv) {
  const d = depthAt(du, dv), sx = cam.px * (d - .3), sy = cam.py * (d - .3);
  el.style.left = ((u - sx - cam.cx) / sw + .5) * W + 'px'; el.style.top = ((v - sy - cam.cy) / shh + .5) * H + 'px';
  el.style.width = (w / sw * W) + 'px'; el.style.height = (h / shh * H) + 'px';
}
const scene = $('scene');
scene.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, cx: cam.tx, cy: cam.ty }; lastInput = performance.now(); });
addEventListener('pointermove', e => { mx = e.clientX / W - .5; my = e.clientY / H - .5; lastInput = performance.now();
  if (drag && !interview) { cam.tx = drag.cx - (e.clientX - drag.x) / W * sw * 1.2; cam.ty = drag.cy - (e.clientY - drag.y) / H * shh * 1.2; } });
addEventListener('pointerup', () => drag = null); addEventListener('pointercancel', () => drag = null);
let actors = [];
async function goScene(l) {
  if (G.ended) return;
  closeBox(); sceneLoc = l; G.seen.add(l); const L = LOCS[l];
  scene.classList.add('loading'); show('scene'); $('placename').textContent = L.name; $('placename').classList.add('on');
  music('city-map'); rain(L.rain === 2 ? .14 : L.rain === 1 ? .08 : .03);
  $('dock').innerHTML = ''; $('actors').innerHTML = ''; actors = [];
  $('owner').classList.remove('in'); interview = false; cam.tb = 0; cam.td = 0; cam.tz = 1.08;
  try {
    const [bg, dp] = await Promise.all([load(A + 'bg/' + L.bg + '.webp'), L.depth ? load(A + 'bg/laundromat-depth.png') : Promise.resolve(null)]);
    if (sceneLoc !== l || !gl) return;
    tex(0, bg); const dimg = dp || genDepth(); tex(1, dimg);
    if (dp) { const c2 = document.createElement('canvas'); DW = c2.width = dp.width; DH = c2.height = dp.height; const x = c2.getContext('2d'); x.drawImage(dp, 0, 0); depthData = x.getImageData(0, 0, DW, DH).data; } else depthData = null;
  } catch (e) { toast('This place could not load. Check your connection.'); }
  resize(); cam.tx = cam.cx = L.spot.x > .6 ? .6 : L.spot.x < .4 ? .4 : .5; cam.ty = cam.cy = .5;
  gl && gl.uniform1f(U.rmode, L.rain || 0);
  // the resident, behind their counter at room scale
  // (or, with L.full, standing full height on the floor with spot.y = feet)
  const r = L.res, R = CH[r], F = L.full, vis = F ? 1 : L.vis || .74, hv = L.spot.h / vis, wu = hv * ((F ? F.w : R.w) / 1100) * (IH / IW);
  const ra = document.createElement('button'); ra.className = F ? 'actor res full' : 'actor res'; ra.setAttribute('aria-label', 'Talk to ' + R.name);
  ra.innerHTML = `<img src="${A}ch/${F ? F.img : r + '-neutral'}.webp" alt="">${L.grille ? '<div class="grille"></div>' : ''}`;
  if (L.cut) { // a sloped counter edge: cut along the line through two points of the room
    const top = L.spot.y - L.spot.h, x0 = L.spot.x - wu / 2, at = x => { const [[ax, ay], [bx, by]] = L.cut; return ((ay + (by - ay) * (x - ax) / (bx - ax)) - top) / hv * 100; };
    ra.style.clipPath = `polygon(0 -40px, 100% -40px, 100% ${at(x0 + wu)}%, 0 ${at(x0)}%)`;
  } else if (!F) ra.style.clipPath = `inset(-40px 0 ${(1 - vis) * 100}% 0)`;
  ra.onclick = e => { e.stopPropagation(); talk(); };
  $('actors').appendChild(ra); actors.push({ el: ra, u: L.spot.x - wu / 2, v: L.spot.y - L.spot.h, w: wu, h: hv, du: L.spot.x, dv: L.spot.y });
  if (L.sharp) ra.classList.add('sharp');
  // bits of the room that sit in front of the resident (a lamp, a name plate on the ledge)
  if (L.fg) { const [x0, y0, x1, y1] = L.fg.box, fe = document.createElement('div'); fe.className = 'fg'; fe.innerHTML = `<img src="${A}bg/${L.fg.src}" alt="">`; $('actors').appendChild(fe); actors.push({ el: fe, u: x0 / 1920, v: y0 / 1080, w: (x1 - x0) / 1920, h: (y1 - y0) / 1080, du: L.spot.x, dv: L.spot.y }); }
  if (extraHere(l)) addExtra(l);
  // an informant, if one is here tonight
  const iid = C.inf[l];
  if (iid) {
    const I = INF[iid], P = (L.infAt && L.infAt[iid]) || L.inf, hh = P.h * I.sc, iw = hh * (I.w / 1100) * (IH / IW);
    const ia = document.createElement('button'); ia.className = 'actor'; ia.setAttribute('aria-label', I.name);
    ia.innerHTML = `<img src="${A}inf/${iid}-scene.webp" alt="">`;
    ia.onclick = e => { e.stopPropagation(); tipTalk(); };
    $('actors').appendChild(ia); actors.push({ el: ia, u: P.x - iw / 2, v: P.y - hh, w: iw, h: hh, du: P.x, dv: Math.min(.98, P.y) });
    if (P.fg) { const [x0, y0, x1, y1] = P.fg.box, fe = document.createElement('div'); fe.className = 'fg'; fe.innerHTML = `<img src="${A}bg/${P.fg.src}" alt="">`; $('actors').appendChild(fe); actors.push({ el: fe, u: x0 / 1920, v: y0 / 1080, w: (x1 - x0) / 1920, h: (y1 - y0) / 1080, du: P.x, dv: Math.min(.98, P.y) }); }
  }
  dock();
  cancelAnimationFrame(sceneRaf); sceneRaf = requestAnimationFrame(loop);
  // fade the whole scene in once the people are loaded too, so nobody pops in after the room
  await Promise.all([...$('actors').querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 2500); })));
  if (sceneLoc === l) requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.remove('loading')));
  if (sceneLoc === l && !$('box').classList.contains('on')) setTimeout(() => { if (sceneLoc === l && !$('box').classList.contains('on') && !interview) coach('scene', 'Two ways to dig here. <b>Check the chain</b> shows every transaction at this place. <b>Talk</b> to whoever runs the place for their story, but people lie. Each one costs an hour of your night.'); }, 700);
}
function dock() {
  const l = sceneLoc, L = LOCS[l], R = CH[L.res], d = $('dock'); d.innerHTML = '';
  const btn = (t, s, f, done) => { const b = document.createElement('button'); b.innerHTML = `${t}<small>${s}</small>`; if (done) b.classList.add('done'); b.onclick = e => { e.stopPropagation(); ping(); f(); }; d.appendChild(b); return b; };
  btn(L.type === 'cash' ? 'Check the books' : 'Check the chain', G.pulled.has(l) ? 'On your board' : '1 hour', ledger, G.pulled.has(l));
  btn('Talk to ' + R.name.split(' ')[0].replace('Capt.', 'the Captain').replace('Ms.', 'Ms. Hale').replace('Old', 'Tomas'), G.clammed.has(l) ? 'Not talking' : G.talked.has(l) ? 'Talk again' : '1 hour', talk, G.clammed.has(l));
  if (extraHere(l)) btn('Talk to Fenwick', G.fen >= 2 ? 'Talk again' : G.fen ? 'Talk again' : '1 hour', fenTalk);
  const iid = C.inf[l]; if (iid) btn(iid === 'bones' ? 'Pet Bones' : 'Tip ' + INF[iid].name, G.tipped.has(l) ? 'Done' : iid === 'bones' ? 'Free' : (iid === 'eddie' ? '$20 or $40' : money(INF[iid].price)), tipTalk, G.tipped.has(l));
  btn('Back to the map', '', showMap);
}
function sceneOff() { cancelAnimationFrame(sceneRaf); sceneLoc = null; }
let t0 = performance.now(), flick = 1, nextFlick = 0;
function loop(now) {
  if (!sceneLoc || !gl) return;
  const t = (now - t0) / 1000, k = .06;
  const idle = now - lastInput > 2500; const ix = idle ? Math.sin(t * .35) * .25 : mx, iy = idle ? Math.sin(t * .27) * .12 : my;
  cam.zoom += (cam.tz - cam.zoom) * k; frameCam(); cam.cx += (cam.tx - cam.cx) * k; cam.cy += (cam.ty - cam.cy) * k;
  const ps = interview ? .0012 : .003; cam.px += (-ix * ps - cam.px) * k; cam.py += (-iy * ps * .6 - cam.py) * k;
  cam.blur += (cam.tb - cam.blur) * .05; cam.dark += (cam.td - cam.dark) * .05;
  if (now > nextFlick) { flick = Math.random() < .25 ? .4 + Math.random() * .3 : 1; nextFlick = now + (flick < 1 ? 40 + Math.random() * 90 : 400 + Math.random() * 3000); }
  gl.uniform2f(U.c, cam.cx, cam.cy); gl.uniform2f(U.s, sw, shh); gl.uniform2f(U.par, cam.px, cam.py); gl.uniform1f(U.t, t); gl.uniform1f(U.blur, cam.blur); gl.uniform1f(U.dark, cam.dark); gl.uniform1f(U.flick, flick);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  for (const a of actors) { place(a.el, a.u, a.v, a.w, a.h, a.du, a.dv); a.el.style.opacity = interview ? 0 : 1; }
  $('owner').style.transform = `translate(${ix * -4}px,${iy * -1.5}px)`;
  sceneRaf = requestAnimationFrame(loop);
}
// interview portrait
let ownerAR = .68;
function layoutOwner() { const o = $('owner'); const h = W < 700 ? Math.min(H * .7, W * 1.3) : H * .92; const w = h * ownerAR; o.style.height = h + 'px'; o.style.width = w + 'px'; o.style.left = (W < 700 ? (W - w) / 2 : Math.min(W * .55, W - w - 10)) + 'px'; }
function ownerShow(srcs, ar) {
  $('owner').classList.remove('shadow');
  ownerAR = ar; const b = $('owner').querySelector('.body'); b.innerHTML = '';
  srcs.forEach((s, i) => { const im = document.createElement('img'); im.src = s; im.alt = ''; im.style.opacity = i ? 0 : 1; im.dataset.f = i; b.appendChild(im); });
  layoutOwner(); $('owner').classList.add('in'); scene.classList.add('talking'); interview = true; cam.tz = 1.2; cam.tb = 1; cam.td = .3;
}
function face(i) { $('owner').querySelectorAll('img').forEach(im => im.style.opacity = +im.dataset.f === i ? 1 : 0); }
function ownerHide() { $('owner').classList.remove('in'); scene.classList.remove('talking'); interview = false; cam.tz = 1.08; cam.tb = 0; cam.td = 0; music('city-map'); }

// ---------------------------------------------------------------- dialogue
let typer = null;
function closeBox() { $('box').classList.remove('on'); clearInterval(typer); }
function say(who, text, choices, after, pitchKey, opt) {
  opt = opt || {};
  const box = $('box'); box.classList.add('on'); $('who').textContent = who; const pic = $('pic'), pk = CH[pitchKey] && !interview ? pitchKey : null; pic.classList.toggle('on', !!pk); box.classList.toggle('haspic', !!pk);
  if (pk) { const [fx, fy] = FACE[pk] || [.46, .11], hh = 2.1 * 1100 / CH[pk].w; pic.style.backgroundImage = `url(${A}ch/${pk}-neutral.webp)`;
    pic.style.backgroundPosition = `${(2.1 * fx - .5) / 1.1 * 100}% ${((fy + .075) * hh - .5) / (hh - 1) * 100}%`; } const line = $('line'), ch = $('choices'); ch.innerHTML = '';
  clearInterval(typer); let i = 0; const plain = text; line.innerHTML = '';
  const p = (CH[pitchKey] && CH[pitchKey].pitch) || 240;
  const finish = () => { clearInterval(typer); typer = null; line.innerHTML = plain; showChoices(); };
  const showChoices = () => {
    ch.innerHTML = '';
    const list = choices && choices.length ? choices : [{ t: 'Continue', f: () => after && after() }];
    list.forEach(c => { const b = document.createElement('button'); b.innerHTML = c.t; if (c.ev) b.className = 'ev'; if (c.dis) b.disabled = true;
      b.onclick = e => { e.stopPropagation(); ping(); if (!c.keep) closeBox(); c.f(); }; ch.appendChild(b); });
    rollAll(ch);
  };
  const sp = store.fast ? 4 : 2;
  typer = setInterval(() => {
    i += sp; if (i >= plain.length) return finish();
    let s = plain.slice(0, i); if (s.lastIndexOf('<') > s.lastIndexOf('>')) return;
    line.innerHTML = s; if (i % 4 < sp) tick(p, opt.wobble);
  }, 24);
  line.onclick = () => typer && finish();
}
function stutter(s) { const w = s.split(' '); if (w[0] && /^[A-Za-z]/.test(w[0])) w[0] = w[0][0] + '-' + w[0]; return w.join(' '); }

// spend an hour; dawn ends the investigation
function spend(n) { G.used += n; updHud(); }
function afterAction() { updHud(); if (hoursLeft() <= 0 && !G.ended) { setTimeout(lastCall, 400); return true; } return false; }

// ---------------------------------------------------------------- ledger
function seenAt(x, e) {
  if (!G || !x || !(x.startsWith('0x') || COURIERS.includes(x) || (C.people || []).includes(x))) return '';
  const at = [...new Set(C.E.filter(o => o.loc !== e.loc && G.pulled.has(o.loc) && (o.from === x || o.to === x)).map(o => LOCS[o.loc].name))];
  return at.length ? ` <span class="seen">also at ${esc(at.join(', '))}</span>` : '';
}
function entryLine(e, withLoc) {
  const what = e.cash != null ? `<b>${money(e.cash)} cash</b>` : `<b>${amt(e.a, e.c)}</b>`;
  return `${fmtT(e.t)} \u00B7 ${what}${withLoc ? ' \u00B7 ' + esc(LOCS[e.loc].name) : ''}<br>${ad(e.from)}${seenAt(e.from, e)} \u2192 ${ad(e.to)}${seenAt(e.to, e)}${e.note ? `<br><em>${esc(e.note)}</em>` : ''}`;
}
function ledger() {
  const l = sceneLoc;
  if (G.pulled.has(l)) return showLedger(l, false);
  spend(1); G.pulled.add(l);
  const es = C.E.filter(e => e.loc === l);
  es.forEach(e => G.cards.push({ id: e.id, kind: 'led', loc: l, e }));
  const routeHit = C.route.includes(l);
  G.tiles.push(routeHit ? '\uD83D\uDFE8' : '\u2B1B');
  paperSfx(); showLedger(l, true); dock();
}
function showLedger(l, fresh) {
  const es = C.E.filter(e => e.loc === l);
  const early = l === C.swapLoc && G.used <= 2;
  let extra = '';
  if (l === C.swapLoc) {
    if (G.frozen) extra = `<div class="slip"><b>FROZEN</b> \u00B7 ${amt(C.hold, 'USDC')} held by the issuer on your call.</div>`;
    else if (early && !G.freezeMissed) extra = `<div class="slip">Not swapped yet: <b>${amt(C.hold, 'USDC')}</b> sitting in ${ad(C.swapEntry.from === 'Ticker Bar market' ? C.route_in.ticker.from : C.swapEntry.from)}, not yet turned into ${C.coin}.</div>`;
    else { G.freezeMissed = true; extra = `<div class="slip"><em>The last batch was swapped before you got here. Nothing left to freeze.</em></div>`; }
  }
  const p = $('pin');
  p.innerHTML = `<h2>${esc(LOCS[l].name)} \u00B7 ${LOCS[l].type === 'cash' ? 'the books' : 'on the chain'}</h2><p class="muted">${fresh ? 'Pinned to your case board.' : 'Already on your case board.'} ${LOCS[l].type === 'cash' ? 'Cash isn\u2019t on the chain, so this is the house\u2019s own record of who paid what.' : 'The chain never lies, but it has gaps.'}</p>
    ${es.map(e => `<div class="slip">${entryLine(e)}</div>`).join('')}${extra}
    <div class="row">${early && !G.frozen && l === C.swapLoc ? '<button class="gold" id="frz">Call the issuer: freeze it</button>' : ''}<button id="pOk" class="gold">Back to the scene</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
  const f = $('frz'); if (f) f.onclick = () => { G.frozen = C.hold; ping(); toast(`Frozen: ${amt(C.hold, 'USDC')}. The issuer owes you one.`); showLedger(l, false); };
  $('pOk').onclick = () => { $('panel').classList.remove('on'); if (afterAction()) return;
    coachSeq([
      ['chain', true, 'Those are the moves at this place tonight. See where the stolen crypto went? The wallet it went to turns up again at the next stop. Follow the wallet.'],
      ['gold', goldLinks().length > 0, 'See the gold string? The trail really passed through both places, and the chain proves it. It\u2019s on your map and your board. Keep following it.'],
      ['off', LOCS[l].type === 'off', 'This is where crypto gets sold for cash. If the stolen crypto came in here, the cash paid out right after names the courier. Remember that name.'],
      ['cash', LOCS[l].type === 'cash', 'Couriers drop cash here. Lots of people paid cash here tonight. You want the courier\u2019s name, with the same amount they were paid at the off-ramp. Found it? Hit <b>Call Doyle</b> and give me the place and the time.']]); };
}

// ---------------------------------------------------------------- interviews
function talk() {
  const l = sceneLoc, L = LOCS[l], r = L.res, R = CH[r], st = C.S[l];
  if (G.clammed.has(l)) return say(R.name, `${R.name.split(' ')[0]} looks right through you. Not another word tonight.`, [], null, r);
  const first = !G.talked.has(l);
  if (first) { spend(1); G.talked.add(l); }
  const faces = ['neutral', 'nervous', R.third || 'smug'].map(f => `${A}ch/${r}-${f}.webp`);
  ownerShow(faces, R.w / 1100); music('interview');
  const dd = det();
  const caught = G.caught.has(l);
  const asked = new Set();
  const ask = (i) => {
    asked.add(i); face(0);
    say(R.name, st.parts[i].a, questions().concat(choicesAfter()), null, r);
    if (i === st.leadPart) addLeads(st.leads, R.name);
  };
  const questions = () => st.parts.map((p, i) => asked.has(i) ? null : { t: p.q, f: () => ask(i) }).filter(Boolean);
  const statement = () => {
    if (st.parts) { asked.add(0); return asked.size === 1 && first ? ask(0) : say(R.name, 'Anything else?', st.parts.map((p, i) => ({ t: i ? p.q : '"Tell me again what happened."', f: () => ask(i) })).concat(choicesAfter()), null, r); }
    if (caught) { face(1); return say(R.name, stutter(st.confess), choicesAfter(), null, r, { wobble: 1 }); }
    face(st.liar ? 2 : 0);
    say(R.name, st.text, choicesAfter(), null, r);
    addLeads(st.leads, R.name);
  };
  const choicesAfter = () => {
    const list = [];
    if (!caught) list.push({ t: 'Show them a transaction\u2026', ev: 1, f: present });
    list.push({ t: 'Thank them and leave', f: endTalk });
    return list;
  };
  const record = () => { if (!G.cards.find(c => c.kind === 'stmt' && c.loc === l)) G.cards.push({ id: 's' + l, kind: 'stmt', loc: l, who: R.name, text: st.text }); };
  setTimeout(() => {
    if (first) { record(); say(R.name, st.parts ? R.theftGreet : R.greet, [{ t: st.parts ? st.parts[0].q : '"Somebody moved stolen crypto through town tonight. Seen anything?"', f: statement }], null, r); }
    else statement();
  }, 600);
  if (first && !st.liar && C.route.includes(l)) G.tiles.push('\uD83D\uDFE8'); else if (first && !st.liar) G.tiles.push('\u2B1B');
}
function present() {
  const l = sceneLoc, st = C.S[l], R = CH[LOCS[l].res];
  const mine = G.cards.filter(c => c.kind === 'led');
  if (!mine.length) return say('You', 'You have no transactions to show yet. Check the chain first.', [{ t: 'Back', f: () => talkBack() }], null);
  const here = mine.filter(c => c.loc === l), other = mine.filter(c => c.loc !== l);
  const opts = here.concat(other).slice(0, 10).map(c => ({ t: `<span class="slip">${entryLine(c.e, c.loc !== l)}</span>`, ev: 1, f: () => challenge(c.e) }));
  opts.push({ t: 'Never mind', f: () => talkBack() });
  say('Present evidence', 'Which transaction proves the statement wrong?', opts, null);
}
function talkBack() { const l = sceneLoc, st = C.S[l], R = CH[LOCS[l].res]; if (st.parts) return talk(); say(R.name, st.text, [{ t: 'Show them a transaction\u2026', ev: 1, f: present }, { t: 'Thank them and leave', f: endTalk }], null, LOCS[l].res); }
async function challenge(e) {
  const l = sceneLoc, st = C.S[l], r = LOCS[l].res, R = CH[r];
  if (st.liar && st.contra === e.id) {
    G.caught.add(l); G.lies++; G.used = Math.max(0, G.used - 1); updHud(); G.tiles.push('\uD83D\uDFE8');
    sting('sting-short', .55); face(1);
    $('stamp').textContent = 'LIE CAUGHT'; $('stamp').classList.add('on'); setTimeout(() => $('stamp').classList.remove('on'), 1500);
    const dc = $('decode'); dc.innerHTML = ''; const sp = document.createElement('div'); dc.appendChild(sp); dc.classList.add('on');
    roll(sp, `${fmtT(e.t)} \u00B7 ${e.cash != null ? money(e.cash) + ' cash' : amt(e.a, e.c)} \u00B7 ${LOCS[e.loc].name}`, 900);
    setTimeout(() => dc.classList.remove('on'), 2300);
    const c = G.cards.find(c => c.kind === 'stmt' && c.loc === l); if (c) { c.caught = 1; c.text = st.confess; }
    toast('Lie caught. The hour is refunded.');
    await sleep(1300);
    say(R.name, stutter(st.confess), [{ t: 'Thank them and leave', f: endTalk }], null, r, { wobble: 1 });
    addLeads([st.lead], R.name);
  } else {
    G.wrong++; G.clammed.add(l); spend(1); G.tiles.push('\uD83D\uDFE5'); face(R.third === 'stern' ? 2 : 2);
    toast('Wrong challenge. One more hour gone.');
    say(R.name, st.liar ? 'That? That proves nothing. We\u2019re done talking.' : 'I told you the truth. We\u2019re done here.', [{ t: 'Leave', f: endTalk }], null, r);
  }
}
function endTalk() { ownerHide(); dock(); if (afterAction()) return; }

// ---------------------------------------------------------------- informants
function tipTalk() {
  const l = sceneLoc, id = C.inf[l], I = INF[id], tp = C.tip[l];
  ownerShow([`${A}inf/${id}-closeup.webp`], I.cw / 1100);
  if (G.tipped.has(l)) return say(I.name, id === 'bones' ? 'Bones thumps his tail. That was his one find tonight.' : 'Already told you what I know.', [{ t: 'Leave', f: endTip }], null);
  if (id === 'bones') {
    G.tipped.add(l); G.cards.push({ id: 't' + l, kind: 'tip', loc: l, who: 'Bones', text: tp }); addLeads(C.tipLead[l], 'Bones');
    return say('Bones', tp, [{ t: 'Good boy', f: endTip }], null);
  }
  const ch = [];
  if (id === 'eddie') {
    ch.push({ t: 'Pay $20', dis: G.cash < 20, f: () => payTip(20, tp.half) });
    ch.push({ t: 'Pay $40 (tell me which half)', dis: G.cash < 40, f: () => payTip(40, tp.half + ' ' + tp.full) });
  } else ch.push({ t: `Pay ${money(I.price)}`, dis: G.cash < I.price, f: () => payTip(I.price, tp) });
  ch.push({ t: 'Not tonight', f: endTip });
  say(I.name, `${['For a little something, I\u2019ll tell you what I saw.', 'Information ain\u2019t free, pal.', 'You buying?'][id.length % 3]} <i>(${I.quirk})</i>`, ch, null);
}
function payTip(p, text) {
  const l = sceneLoc, id = C.inf[l]; G.cash -= p; G.tipped.add(l); updHud();
  G.cards.push({ id: 't' + l, kind: 'tip', loc: l, who: INF[id].name, text, quirk: INF[id].quirk }); addLeads(C.tipLead[l], INF[id].name);
  say(INF[id].name, text, [{ t: 'Leave', f: endTip }], null);
}
function endTip() { ownerHide(); dock(); }

// ---------------------------------------------------------------- case board
let bSel = null;
function board() {
  $('board').classList.add('on'); bSel = null; calcMsg();
  const cols = $('bcols'); cols.innerHTML = '';
  const locs = [...new Set(G.cards.filter(c => c.kind !== 'tip').map(c => c.loc))];
  const order = [...G.pulled]; locs.sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
  const gold = new Set(); goldLinks().forEach(k => { gold.add(k.out); gold.add(k.in); });
  const mkCard = c => {
    const b = document.createElement('button'); b.className = 'card ' + (c.kind === 'stmt' ? 'stmt' : c.kind === 'tip' ? 'tip' : ''); b.dataset.id = c.id;
    if (c.kind === 'led') { if (gold.has(c.id)) b.classList.add('gold'); b.innerHTML = `<span class="k">chain</span>${entryLine(c.e)}`; }
    else if (c.kind === 'stmt') b.innerHTML = `<span class="k">${esc(c.who)}${c.caught ? ' \u00B7 lie caught' : ''}</span>\u201C${esc(c.text)}\u201D`;
    else b.innerHTML = `<span class="k">${esc(c.who)} \u00B7 tip</span>${esc(c.text)}`;
    b.onclick = () => selCard(c, b); return b;
  };
  locs.forEach(l => { const col = document.createElement('div'); col.className = 'bcol'; col.innerHTML = `<h3>${esc(LOCS[l].name)}</h3>`;
    G.cards.filter(c => c.loc === l && c.kind !== 'tip').sort((a, b) => (a.e ? a.e.t : 99999) - (b.e ? b.e.t : 99999)).forEach(c => col.appendChild(mkCard(c))); cols.appendChild(col); });
  const tips = G.cards.filter(c => c.kind === 'tip');
  if (tips.length) { const col = document.createElement('div'); col.className = 'bcol'; col.innerHTML = '<h3>The street</h3>'; tips.forEach(c => col.appendChild(mkCard(c))); cols.appendChild(col); }
  if (!G.cards.length) cols.innerHTML = '<p style="font:14px var(--type);color:#d9d2c2">Nothing yet. Check the chain or talk to someone, and it lands here.</p>';
  requestAnimationFrame(strings);
}
function strings() {
  const svg = $('bsvg'), wrap = $('bwrap'), cols = $('bcols');
  svg.setAttribute('width', cols.scrollWidth + 28); svg.setAttribute('height', cols.scrollHeight + 28);
  const pos = id => { const el = cols.querySelector(`[data-id="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(), w = wrap.getBoundingClientRect(); return [r.left - w.left + wrap.scrollLeft + r.width / 2, r.top - w.top + wrap.scrollTop + 6]; };
  let s = '';
  const line = (a, b, col, wd) => { const p = pos(a), q = pos(b); if (!p || !q) return; const sag = Math.abs(p[0] - q[0]) * .12 + 18; s += `<path d="M${p[0]},${p[1]} Q${(p[0] + q[0]) / 2},${Math.max(p[1], q[1]) + sag} ${q[0]},${q[1]}" stroke="${col}" stroke-width="${wd}" fill="none" opacity=".9"/>`; };
  G.theory.forEach(([a, b]) => line(a, b, '#f4f1ea', 1.6));
  goldLinks().forEach(k => line(k.out, k.in, '#d4a843', 2.6));
  svg.innerHTML = s;
}
function selCard(c, el) {
  ping();
  if (!bSel) { bSel = c; el.classList.add('sel'); calcMsg(c); return; }
  if (bSel.id === c.id) { el.classList.remove('sel'); bSel = null; calcMsg(); return; }
  const a = bSel, b = c; document.querySelectorAll('.card.sel').forEach(x => x.classList.remove('sel')); bSel = null;
  const k = G.theory.findIndex(([x, y]) => (x === a.id && y === b.id) || (x === b.id && y === a.id));
  if (k >= 0) G.theory.splice(k, 1); else G.theory.push([a.id, b.id]);
  calcMsg(null, a, b); strings();
}
function calcMsg(one, a, b) {
  const el = $('bcalc');
  if (one) { el.innerHTML = 'Now tap a second card to pin them together. The board does the math.'; return; }
  if (a && b && a.e && b.e) {
    const [x, y] = a.e.t <= b.e.t ? [a.e, b.e] : [b.e, a.e];
    if (C.story && (x.cash != null ? 'cash' : x.c) !== (y.cash != null ? 'cash' : y.c)) { const dt = y.t - x.t; el.innerHTML = `${dt === 0 ? 'Same minute' : dt + ' min apart'}. Different coins, so the board can\u2019t compare the amounts. Follow the wallets, and the note on each entry.`; return; }
    const dv = (y.usd - x.usd) / x.usd * 100, dt = y.t - x.t;
    const sameW = x.to && y.from && x.to === y.from && x.to.startsWith('0x');
    el.innerHTML = `${money(x.usd)} \u2192 ${money(y.usd)} <b>(${dv >= 0 ? '+' : ''}${dv.toFixed(1)}%)</b> \u00B7 ${dt === 0 ? 'same minute' : dt + ' min later'}${sameW ? ' \u00B7 <b>same wallet</b>' : ''}. ${Math.abs(dv) < 7 ? 'The totals match. Whether it\u2019s really the stolen amount is your call.' : 'The totals don\u2019t match.'}`;
    return;
  }
  if (a && b) { el.innerHTML = 'Pinned in white string. Compare what they say with what the chain shows.'; return; }
  el.innerHTML = `${goldLinks().length} proven link${goldLinks().length === 1 ? '' : 's'} so far. Tap two cards to compare them.`;
}

// ---------------------------------------------------------------- accusation and endings
function accuse(forced) {
  const cands = G.cards.filter(c => c.kind === 'led' && LOCS[c.loc].type === 'cash' && c.e.cash != null).sort((a, b) => a.e.t - b.e.t);
  const p = $('pin');
  p.innerHTML = `<h2>${forced ? 'Dawn. Last call to Doyle.' : 'Call Doyle'}</h2>
  <p class="muted">${forced ? 'No more digging. ' : ''}Tell Doyle <b>where and when</b> the courier dropped the cash: pick the courier who was paid for the stolen crypto. The courier is still there until dawn. You get one call.</p>
  <div class="pickrow">${cands.map(c => `<button class="ev call" data-id="${c.id}"><b>${esc(LOCS[c.loc].name)} \u00B7 ${fmtT(c.e.t)}</b><span>${money(c.e.cash)} cash from ${esc(c.e.from)}${c.e.note ? ' \u00B7 ' + esc(c.e.note) : ''}</span></button>`).join('') || '<p class="muted">You haven\u2019t checked the chain at the Gilded Ace Casino or Pier 9 yet. The courier dropped the cash at one of those.</p>'}</div>
  <div class="row">${forced ? '<button id="giveup">I don\u2019t know</button>' : '<button id="pOk">Not yet</button>'}</div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
  p.querySelectorAll('.pickrow button').forEach(b => b.onclick = () => { const c = G.cards.find(x => x.id === b.dataset.id); confirmAccuse(c.e, forced); });
  if ($('pOk')) $('pOk').onclick = () => $('panel').classList.remove('on');
  if ($('giveup')) $('giveup').onclick = () => finish(null);
}
function confirmAccuse(e, forced) {
  const p = $('pin');
  p.innerHTML = `<h2>Your call to Doyle</h2><div class="slip"><b>${esc(LOCS[e.loc].name)} \u00B7 ${fmtT(e.t)}</b><br>${money(e.cash)} cash from ${esc(e.from)}</div>
  <p class="muted">Doyle goes to ${esc(LOCS[e.loc].name)} and picks up ${esc(e.from)}, who paid ${money(e.cash)} cash at ${fmtT(e.t)}. If you\u2019re wrong, the real courier leaves at dawn.</p>
  <div class="row"><button class="gold" id="yes">Make the call</button><button id="no">Let me look again</button></div>`;
  rollAll(p); $('yes').onclick = () => finish(e); $('no').onclick = () => accuse(forced);
}
function lastCall() { if (G.ended) return; closeBox(); ownerHide(); toast('Dawn is coming. Last call.'); accuse(true); }
function score(ok) { if (!ok) return 0; return 1000 + Math.max(0, hoursLeft()) * 100 + G.lies * 100 + (G.frozen ? 150 : 0) - G.wrong * 100; }
function finish(e) {
  if (C.story) return storyFinish(e);
  G.ended = true; closeBox(); sceneOff(); hud(false);
  const ok = !!(e && e.route && e.final);
  G.tiles.push(ok ? '\u2705' : '\u274C');
  const sc = score(ok), dd = det(), route = C.route.map(l => LOCS[l].name);
  const headline = ok ? `${money(C.pay)} STOPPED AT ${LOCS[C.cash].name.toUpperCase()}` : `${money(C.pay)} SAILS AT DAWN`;
  const sub = ok ? `Followed from ${route[0]} through ${route.slice(1, -1).join(', ')}.` : 'The trail went cold.';
  if (!C.practice && !store.played[C.date]) { store.played[C.date] = { no: C.no, solved: ok, score: sc, tiles: G.tiles.join(''), headline, sub, card: ok && C.nightShift ? 1 : 0 }; save(); }
  const share = `Chain Sleuth #${C.no} \u00B7 ${C.D.day}\n${G.tiles.join('')}\n${ok ? `Case closed with ${hoursLeft()}h to spare` : 'Gone cold'}\nproofoffight.com/chain-sleuth/`;
  const why = !e ? 'Nobody called Doyle.' : !e.route && !e.decoy && e.cash != null ? (COURIERS.includes(e.from) ? `Doyle picked up ${e.from}, who cashed out their own crypto. Somebody else\u2019s cash.` : 'Doyle grabbed a regular on a night out. Somebody else\u2019s cash.') : !e.final ? 'That wasn\u2019t the courier\u2019s drop at all.' : e.decoy ? (e.t < C.route_out[C.off].t ? 'That cash showed up before the stolen crypto had even been sold. Wrong time.' : 'That amount doesn\u2019t match the cash the courier was paid.') : 'That was somebody else\u2019s cash.';
  const routeHtml = C.route.map((l, i) => { const ent = i === 0 ? C.route_out[l] : C.route_in[l]; return `<div class="slip"><b>${i + 1}. ${esc(LOCS[l].name)}</b><br>${entryLine(ent)}</div>`; }).join('');
  show('title'); $('clips').innerHTML = '';
  const p = $('pin');
  const go = () => {
    p.innerHTML = ok ? `<h2>Case closed</h2>
      <div class="paper"><div class="mast">The Ledger</div><div class="by">Case #${C.no} \u00B7 by the Ledger</div>
      <p><b>${esc(headline)}.</b> ${esc(C.victim.replace(/^the/, 'The'))} lost ${amt(C.usd0, 'USDC')} tonight to ${esc(C.method)}. The trail ran ${route.join(' \u2192 ')}. ${G.frozen ? `${amt(C.hold, 'USDC')} was frozen before it could be swapped. ` : ''}Before dawn, Agent Doyle walked into ${esc(LOCS[C.cash].name)} and picked up the courier, ${esc(C.courier)}, who paid in cash at ${fmtT(C.route_in[C.cash].t)}, cash and all. ${C.nightShift ? `${esc(C.courier.split(' ')[0])} wouldn\u2019t say who hired the job. In the coat pocket: a punched time card, stamped ${fmtT(C.stamp)}. The Night Shift.` : `${esc(C.courier.split(' ')[0])} was hired for the night and never met the thief.`} As usual, he took the credit.</p></div>
      <p>Score <b>${sc}</b> \u00B7 ${hoursLeft()}h to spare \u00B7 ${G.lies} lie${G.lies === 1 ? '' : 's'} caught${G.wrong ? ` \u00B7 ${G.wrong} wrong challenge${G.wrong === 1 ? '' : 's'}` : ''}${C.practice ? ' \u00B7 practice, not counted' : ''}</p>`
      : `<h2>Gone cold</h2>
      <div class="paper"><div class="mast">The Evening Gazette</div><div class="by">Case #${C.no}</div>
      <p>At 6:00 AM ${C.cash === 'pier' ? 'the morning ship slipped out past the breakwater' : 'the high-roller cage at the Gilded Ace cashed out its chips'}, and ${money(C.pay)} went with it. ${esc(why)}</p></div>
      <h3>The real route</h3>${routeHtml}`;
    p.innerHTML += `<div class="tiles">${G.tiles.join('')}</div>
      ${!store.ini && !C.practice ? `<label>Your initials <input class="ini" id="ini" maxlength="3" autocomplete="off"></label>` : ''}
      <div class="row"><button class="gold" id="shr">Share</button><button id="rt">${ok ? 'See the route' : 'Back to the title'}</button></div>`;
    $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
    const ini = $('ini'); if (ini) ini.oninput = () => { ini.value = ini.value.replace(/[^a-z]/gi, '').toUpperCase(); if (ini.value.length === 3) { store.ini = ini.value; save(); toast('Saved, ' + ini.value + '.'); } };
    $('shr').onclick = async () => { try { if (navigator.share) await navigator.share({ text: share }); else { await navigator.clipboard.writeText(share); toast('Copied. Paste it anywhere.'); } } catch (err) {} };
    $('rt').onclick = () => { if (ok && $('rt').textContent === 'See the route') { p.querySelector('.row').insertAdjacentHTML('beforebegin', `<h3>The route</h3>${routeHtml}`); $('rt').textContent = 'Back to the title'; rollAll(p); } else { $('panel').classList.remove('on'); titleScreen(); } };
  };
  if (ok) { music(null); sting('sting-long', .9); $('stamp').textContent = 'CASE CLOSED'; $('stamp').classList.add('on'); setTimeout(() => { $('stamp').classList.remove('on'); music('case-solved'); go(); }, 2600); }
  else { music('case-cold'); go(); }
}

// ---------------------------------------------------------------- story mode
// Story Case 1, "The Toll". A hand-written case fed through the same play code as the daily,
// plus a cold open, a second suspect at the laundromat (Gus Fenwick, the Plumber), his deal, and story endings.
// Script: the "Chain Sleuth Story Case 1: The Toll" Claude Doc. Everything here is fictional.
const FEN_ART = false; // flip to true once a/ch/fenwick-{neutral,nervous,smug}.webp and a/ch/fenwick-scene.webp exist
CH.fenwick = { name: 'Gus Fenwick', w: FEN_ART ? 760 : 827, pitch: 210 };
const CREW = [['plumber', 'The Plumber', 'Builds the routes. Splits everything into little pieces.'], ['voice', 'The Voice', 'Makes the calls. Never in the room.'], ['inside', 'The Inside Man', 'Whoever got bought this time.'], ['dealer', 'The Dealer', 'Runs the casino side.'], ['foreman', 'The Foreman', 'Signs every time card. Nobody has seen him.']];
const STORY = [['The Toll', 'Docks Bridge'], ['Wrong Number', 'Halcyon Tower'], ["Teller's Window", 'Union Bank'], ['House Edge', 'Gilded Ace Casino'], ['Time Card', 'All over town']];
function storyCase1() {
  const E = []; let eid = 0;
  const add = (loc, o) => { const e = Object.assign({ id: 'e' + (eid++), loc }, o); E.push(e); return e; };
  const W = { thief: '0x7c1e40b9d2a3f6e81c55b0a9d4e7f2c3a1b8e2d4', swapped: '0x3b9a0c77e1d24f58ab0c9e3d16f7a2b4c5d8e9f1', fen: '0x5e11c3a8f0b7d2e94a6c1b3d5e7f9a0b2c4d6e8f' };
  const hx = s => '0x' + s.repeat(8).slice(0, 40);
  const V = 'Docks Bridge vault', R = {}, O = {};
  // Docks Bridge: the theft. Times are minutes after 6 PM; the night starts at 8 PM (120).
  add('bridge', { t: -946, dir: 'out', a: 1, c: 'USDC', usd: 1, from: V, to: W.thief, note: 'booth test pass, last night' });
  add('bridge', { t: -205, dir: 'out', a: 12000, c: 'USDC', usd: 12000, from: V, to: hx('a41c'), note: 'toll pass, paid in on the far side' });
  const inv = add('bridge', { t: -110, dir: 'out', a: 0.2, c: 'ETH', usd: 600, from: 'Harbor Authority', to: W.fen, note: 'Fenwick Plumbing & Heating, booth heater repair' });
  add('bridge', { t: -62, dir: 'out', a: 45000, c: 'USDC', usd: 45000, from: V, to: hx('9d07'), note: 'toll pass, paid in on the far side' });
  O.bridge = add('bridge', { t: -9, dir: 'out', a: 2400000, c: 'USDC', usd: 2400000, from: V, to: W.thief, note: '30 toll passes of 80,000 USDC, 5:36 to 5:51 PM. Nothing paid in on the far side.', route: 1 });
  // Ticker Bar: the swap; 300,000 USDC still waiting
  add('ticker', { t: -140, dir: 'in', a: 64000, c: 'USDC', usd: 64000, from: hx('2be5'), to: 'Ticker Bar market' });
  R.ticker = add('ticker', { t: 4, dir: 'in', a: 2100000, c: 'USDC', usd: 2100000, from: W.thief, to: 'Ticker Bar market', route: 1 });
  O.ticker = add('ticker', { t: 9, dir: 'out', a: 697.9, c: 'ETH', usd: 2093700, from: 'Ticker Bar market', to: W.swapped, note: 'swapped 2,100,000 USDC', route: 1 });
  add('ticker', { t: 66, dir: 'out', a: 1.85, c: 'BTC', usd: 111000, from: 'Ticker Bar market', to: hx('c3f0') });
  // the laundromat: the wash. Fenwick's wallet pays the fees for the fresh wallets.
  add('laundromat', { t: -90, dir: 'in', a: 22.4, c: 'ETH', usd: 67200, from: hx('71aa'), to: 'Ninth St. Laundromat' });
  R.laundromat = add('laundromat', { t: 31, dir: 'in', a: 697.9, c: 'ETH', usd: 2093700, from: W.swapped, to: 'Ninth St. Laundromat', route: 1 });
  const gas = add('laundromat', { t: 48, dir: 'out', a: 0.4, c: 'ETH', usd: 1200, from: W.fen, to: '50 fresh wallets', note: 'network fees for 50 fresh wallets' });
  O.laundromat = add('laundromat', { t: 50, dir: 'out', a: 697.9, c: 'ETH', usd: 2093700, from: 'the machines', to: '50 fresh wallets', note: '50 loads of 13.96 ETH', route: 1 });
  // Benny's Deli: the off-ramp. Only 8 of the 50 loads get sold tonight.
  add('deli', { t: -160, dir: 'in', cash: 2400, usd: 2400, from: 'a regular', to: "Benny's Deli", note: 'cash deposit' });
  add('deli', { t: 35, dir: 'in', a: 120.6, c: 'ETH', usd: 361800, from: hx('e08b'), to: "Benny's Deli" });
  add('deli', { t: 47, dir: 'out', cash: 340000, usd: 340000, from: "Benny's Deli", to: 'Edie Novak', note: 'cash for the 120.6 ETH' });
  R.deli = add('deli', { t: 72, dir: 'in', a: 111.7, c: 'ETH', usd: 335100, from: '8 fresh wallets', to: "Benny's Deli", note: '8 deposits, one total', route: 1, gap: 1 });
  O.deli = add('deli', { t: 84, dir: 'out', cash: 315000, usd: 315000, from: "Benny's Deli", to: 'Dutch Varga', note: 'cash for the 111.7 ETH', route: 1 });
  // Pier 9: the drop. The Gilded Ace has a look-alike from before the payout.
  add('pier', { t: -70, dir: 'in', cash: 1800, usd: 1800, from: 'a sailor on leave', to: 'Pier 9', note: 'cargo fee' });
  R.pier = add('pier', { t: 101, dir: 'in', cash: 315000, usd: 315000, from: 'Dutch Varga', to: 'Pier 9', note: 'passage and a container booked on the 6:00 AM sailing, paid in cash', route: 1, final: 1 });
  add('pier', { t: 115, dir: 'in', cash: 340000, usd: 340000, from: 'Edie Novak', to: 'Pier 9', note: 'passage and a container booked on the 6:00 AM sailing, paid in cash', final: 1 });
  add('casino', { t: -40, dir: 'in', cash: 6500, usd: 6500, from: 'a dentist from uptown', to: 'Gilded Ace Casino', note: 'chips bought' });
  const look = add('casino', { t: 58, dir: 'in', cash: 315000, usd: 315000, from: 'Lefty Byrne', to: 'Gilded Ace Casino', note: 'high-roller chips bought for cash', decoy: 1, final: 1 });
  add('casino', { t: 96, dir: 'in', cash: 48000, usd: 48000, from: 'the late shift payroll', to: 'Gilded Ace Casino', note: 'chips bought' });
  // the rest of town: a quiet night
  add('tower', { t: -30, dir: 'out', a: 14, c: 'ETH', usd: 42000, from: hx('60d2'), to: hx('b7e4') });
  add('hotel', { t: -55, dir: 'in', a: 0.4, c: 'BTC', usd: 24000, from: hx('19fc'), to: hx('d3a8') });
  add('bank', { t: -15, dir: 'in', cash: 9000, usd: 9000, from: 'a regular', to: 'Union Bank', note: 'cash deposit' });
  E.sort((x, y) => x.t - y.t);
  const route = ['bridge', 'ticker', 'laundromat', 'deli', 'pier'];
  const route_in = Object.assign({ bridge: O.bridge }, R), route_out = Object.assign({ pier: R.pier }, O);
  const links = [];
  for (let k = 0; k < route.length - 1; k++) { const a = route[k], b = route[k + 1], outE = route_out[a], inE = route_in[b]; links.push({ a, b, out: outE.id, in: inE.id, direct: !!(outE.to && outE.to === inE.from && outE.to.startsWith('0x')) }); }
  const S = {
    bridge: { honest: 1, leadPart: 1, leads: ['ticker'], parts: [
      { q: '"Doyle sent me. What happened?"', a: 'Thirty passes went through my booth between 5:36 and 5:51. Every one stamped, every one paid out on this side. Nothing came in on the far side to pay for them. 2,400,000 in USDC, walked right across my bridge.' },
      { q: '"Where did the crypto go?"', a: 'All thirty paid out to the same wallet. I swear the booth logs are clean, friend. Check every line on the chain if you like. Folks who cross with a pile like that usually head for the Ticker Bar to swap it.' },
      { q: '"Anyone in the booth today?"', a: 'Only Gus Fenwick, this afternoon. Fixed my heater. Good man, Gus.' }] },
    ticker: { honest: 1, leads: ['laundromat'], text: 'Fella swapped most of a big USDC pile for ETH right after six. One go, no haggling. Left the rest sitting in the wallet, like he didn\u2019t care. Then he asked where a fella gets crypto cleaned at this hour.' },
    laundromat: { liar: 1, contra: R.laundromat.id, lead: 'deli', text: 'I just wash shirts. Nothing that size came through here tonight.', confess: '...Okay. It came in at 6:31 and went out in fifty little loads. Every time a big one comes through, Gus is here \u201Cfixing\u201D number seven. Some of the loads went to Benny\u2019s. That\u2019s all I know.' },
    deli: { honest: 1, leads: ['casino', 'pier'], text: 'Eight deposits from wallets I never saw before, one total. Paid a kid cash for it at 7:24. He asked if the casino or the docks stay open all night. I didn\u2019t ask why.' },
    pier: { liar: 1, contra: R.pier.id, text: 'Big cash tonight? Not on my pier. Slow as a Monday.', confess: '...Fine. Fella called Dutch paid $315,000 cash at 7:41 for a bunk and a container. He\u2019s below deck, waiting on dawn.' },
    casino: { honest: 1, herring: 1, text: 'Plenty of big cash tonight. Fella named Lefty bought $315,000 in chips around 6:58 and never played a hand. If that\u2019s your man, you\u2019re welcome.' },
    tower: { honest: 1, text: 'Quiet night at the tower. Whatever you\u2019re chasing, it isn\u2019t ours.' },
    hotel: { honest: 1, text: 'Slow night. If your crypto came through here, I\u2019d have noticed.' },
    bank: { honest: 1, text: 'If there was a deposit, the chain will show it. I do not gossip about customers.' }
  };
  const inf = { bridge: 'hollis', laundromat: 'agnes', pier: 'bones' };
  const tip = { bridge: 'Fella in work overalls came out of the toll booth at 5:10 this afternoon. Toolbag, flat cap. Whistling.', laundromat: 'Found this in the bin out back: a Fenwick Plumbing work order. \u201CMachine 7. Standing job.\u201D No date, no price.', pier: 'Bones drops a Benny\u2019s Deli cash band at your feet, still wet. Whoever you\u2019re after came from Benny\u2019s.' };
  const tipLead = { pier: ['deli'] };
  return { story: 1, no: 'S1', date: null, D: { day: 'Story', h: 10 }, start: 120, coin: 'ETH', theft: 'bridge', route, E, links, route_in, route_out, swapLoc: 'ticker', swapEntry: O.ticker, hold: 300000, usd0: 2400000,
    victim: 'the Harbor Authority', method: 'thirty fake toll passes', liars: new Set(['laundromat', 'pier']), S, inf, tip, tipLead, pay: 315000, cash: 'pier', off: 'deli', decoys: { casino: look },
    courier: 'Dutch Varga', people: ['Dutch Varga', 'Edie Novak', 'Lefty Byrne'], nightShift: 1, stamp: -24, inv, gas, extra: { laundromat: 'fenwick' } };
}
// a new player plays Case 1 before their first daily
const storyFirst = () => !store.story.c1 && !Object.keys(store.played).length;
function startStory() {
  if (!store.det) return pickDet(startStory);
  if (!store.opened) return opening(startStory);
  clearInterval(clipTimer); clearInterval(artTimer); trainOn = false;
  C = storyCase1();
  G = { used: 0, cash: 100, pulled: new Set(), talked: new Set(), clammed: new Set(), caught: new Set(), tipped: new Set(), cards: [], theory: [], frozen: 0, tiles: [], wrong: 0, lies: 0, ended: false, seen: new Set(), leads: new Map(), fen: 0 };
  // cold open: the clipping, then Doyle's call
  show('title'); $('clips').innerHTML = ''; music('main-title'); rain(.06);
  const p = $('pin');
  p.innerHTML = `<h2>Story \u00B7 Case 1</h2><div class="paper"><div class="mast">The Evening Gazette</div><div class="by">City desk</div>
    <p><b>DOCKS BRIDGE TOLLS DRAINED OVERNIGHT.</b> Harbor Authority \u201Cbaffled\u201D as thirty toll passes appear from nowhere. Found in the harbor master\u2019s inbox afterward: a punched time card.</p>
    <div class="scard"><b>TIME CARD</b>NIGHT SHIFT<br>no name<u>5:36 PM</u></div></div>
    <p class="muted">Same kind of card as the one pinned over my desk. I\u2019d know it anywhere.</p>
    <div class="row"><button class="gold" id="sGo">Take Doyle\u2019s call</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; paperSfx();
  $('sGo').onclick = () => { ping(); $('panel').classList.remove('on'); hud(true); showMap(true); setTimeout(storyCall, 400); };
}
function storyCall() {
  const dd = det(), D = 'Agent Frank Doyle';
  const go = [{ t: 'Head to the Docks Bridge', f: () => goScene('bridge') }, { t: 'Look at the map first', f: () => {} }];
  say(D, `${dd.name}, it\u2019s Doyle. The Harbor Authority\u2019s bridge vault got cleaned out at 5:36 tonight. ${amt(2400000, 'USDC')}, paid out across the Docks Bridge on thirty toll passes nobody paid for. Whoever did it left a time card in the harbor master\u2019s inbox.`,
    [{ t: '"The Night Shift."', f: () => say(D, 'That\u2019s what the papers call them. A crew. Somebody plans the job, somebody builds the route, and none of them ever touches the cash. They hire a courier to carry it. A courier\u2019s a nobody who doesn\u2019t even know who hired him. But the cash in his bag is real, and so is the proof.',
      [{ t: '"So what do you need?"', f: () => say(D, 'It all happened before you got my call. By now some of that crypto\u2019s been sold for cash, and a courier\u2019s sitting on it somewhere until the 6 AM ship. Follow the crypto, wallet to wallet. Find the courier\u2019s name in the books at the Gilded Ace or Pier 9, <b>call me with the place and the time</b>, and I\u2019ll pick him up before 6.', go, null, 'doyle') }], null, 'doyle') }], null, 'doyle');
}
// the second suspect at the laundromat
const extraHere = l => !!(C && C.extra && C.extra[l] && !G.fenGone);
function addExtra(l) {
  const P = { x: .535, y: .83, h: .46 }, hh = P.h, iw = hh * (FEN_ART ? 600 : 403) / 1100 * (IH / IW);
  const b = document.createElement('button'); b.className = 'actor' + (FEN_ART ? '' : ' shadow'); b.setAttribute('aria-label', 'Gus Fenwick');
  b.innerHTML = `<img src="${A}ch/${FEN_ART ? 'fenwick-scene' : 'benny-full'}.webp" alt="">`;
  b.onclick = e => { e.stopPropagation(); fenTalk(); };
  $('actors').appendChild(b); actors.push({ el: b, u: P.x - iw / 2, v: P.y - hh, w: iw, h: hh, du: P.x, dv: P.y });
}
const FEN_LIE = 'I fix pipes, friend. Been on my knees behind number seven since five. I get paid in cash. Don\u2019t even own a wallet.';
function fenFaces() { ownerShow(['neutral', 'nervous', 'smug'].map(f => `${A}ch/${FEN_ART ? 'fenwick-' + f : 'benny-' + f}.webp`), CH.fenwick.w / 1100); $('owner').classList.toggle('shadow', !FEN_ART); music('interview'); }
function fenTalk() {
  const F = 'Gus Fenwick', first = !G.fen;
  fenFaces();
  if (first) { spend(1); G.fen = 1; G.cards.push({ id: 'sfen', kind: 'stmt', loc: 'laundromat', who: F, text: FEN_LIE }); }
  const after = [{ t: 'Show him a transaction\u2026', ev: 1, f: fenPresent }, { t: 'Thank him and leave', f: endTalk }];
  setTimeout(() => {
    if (G.fen >= 2) return fenDeal(true);
    if (first) say(F, 'Machine seven\u2019s acting up again. Don\u2019t mind me.', [{ t: '"Somebody moved stolen crypto through here tonight. Seen anything?"', f: () => { face(2); say(F, FEN_LIE, after, null, 'fenwick'); } }], null, 'fenwick');
    else { face(2); say(F, FEN_LIE, after, null, 'fenwick'); }
  }, 600);
}
function fenPresent() {
  const mine = G.cards.filter(c => c.kind === 'led');
  if (!mine.length) return say('You', 'You have no transactions to show yet. Check the chain first.', [{ t: 'Back', f: fenTalk }], null);
  const opts = mine.slice().sort((a, b) => (a.loc === 'laundromat' ? 0 : 1) - (b.loc === 'laundromat' ? 0 : 1)).slice(0, 14).map(c => ({ t: `<span class="slip">${entryLine(c.e, c.loc !== 'laundromat')}</span>`, ev: 1, f: () => fenChallenge(c.e) }));
  opts.push({ t: 'Never mind', f: fenTalk });
  say('Present evidence', 'Which transaction proves him wrong?', opts, null);
}
async function fenChallenge(e) {
  const F = 'Gus Fenwick';
  if (e.id === C.inv.id) {
    G.fen = 2; G.lies++; G.used = Math.max(0, G.used - 1); updHud(); G.tiles.push('\uD83D\uDFE8');
    sting('sting-short', .55); face(1);
    $('stamp').textContent = 'LIE CAUGHT'; $('stamp').classList.add('on'); setTimeout(() => $('stamp').classList.remove('on'), 1500);
    const c = G.cards.find(c => c.id === 'sfen'); if (c) { c.caught = 1; c.text = 'That\u2019s my wallet. It paid the fees for those fifty fresh wallets. The town calls me the Plumber.'; }
    toast('Lie caught. The hour is refunded.');
    await sleep(1300);
        say(F, stutter(`...You read the whole chain, didn\u2019t you. Most people stop at the big numbers. The Harbor Authority paid my wallet for that heater. And yeah, the same wallet paid the network fees for those fifty fresh wallets.`), [{ t: '"You built the route."', f: () => { face(2); say(F, 'Somebody\u2019s got to lay the pipe. The town calls me the Plumber. I kind of like it.', [{ t: 'Continue', f: () => { toast('Night Shift unmasked: <b>the Plumber</b>', 3800); fenDeal(false); } }], null, 'fenwick'); } }], null, 'fenwick', { wobble: 1 });
  } else {
    G.wrong++; spend(1); G.tiles.push('\uD83D\uDFE5'); face(2);
    toast('Wrong challenge. One more hour gone.');
    say(F, 'That? That\u2019s got nothing to do with me, friend. Try again some other night.', [{ t: 'Leave', f: endTalk }], null, 'fenwick');
  }
}
function fenDeal(again) {
  const F = 'Gus Fenwick';
  const offer = G.frozen ? 1620000 : 1920000;
  const opts = () => [{ t: 'Take the deal', f: () => say('You', `Take the deal? Fenwick sends ${amt(offer, 'USDC')} back tonight${G.frozen ? ', on top of the 300,000 USDC you froze' : ''}, and he walks out the door.`, [{ t: 'Yes, take it', f: () => storyFinish(null, 'deal') }, { t: 'Let me think', f: () => fenDeal(true) }], null) },
    { t: 'Call Doyle first', f: () => say('Agent Frank Doyle', `Can\u2019t hold him on your word, ${det().name}. Get me the courier with the cash before 6, and that cash ties straight back to Gus\u2019s wallets. Then I freeze every one of them and take him in. Miss, and he\u2019s gone with all of it. Your call.`, [{ t: 'Back to Fenwick', f: () => fenDeal(true) }], null, 'doyle') },
    { t: 'Turn it down', f: () => { face(2); say(F, 'Suit yourself. Forty-two loads, and by six they\u2019re gone. So is your courier.', [{ t: 'Continue', f: () => { G.fenGone = 1; G.refused = 1; ownerHide(); goScene('laundromat').then(() => say('Agent Frank Doyle', 'Good. Now find me that courier before 6, and we take Gus too.', null, null, 'doyle')); } }], null, 'fenwick'); } }];
  fenFaces(); face(0);
  say(F, again ? 'Well, Ledger? Clock\u2019s running.' : `Here\u2019s how it goes, Ledger. Forty-two loads are still sitting in fresh wallets, 586.3 ETH${G.frozen ? '' : ', plus 300,000 USDC nobody got around to swapping'}, and I hold the keys. I swap it back and send ${amt(offer, 'USDC')} to the Harbor Authority right now. ${G.frozen ? 'With what you froze, that\u2019s eighty' : 'Eighty'} cents on the dollar, tonight. You let me walk out that door, and you never heard of me.`, opts(), null, 'fenwick');
}
// endings
function storyFinish(e, how) {
  G.ended = true; closeBox(); ownerHide(); sceneOff(); hud(false); $('board').classList.remove('on');
  const ok = how === 'deal' ? false : !!(e && e.route && e.final);
  const end = how === 'deal' ? 'deal' : ok ? 'caught' : 'cold', known = G.fen >= 2;
  const fr = G.frozen ? 300000 : 0;
  const first = !store.story.c1;
  store.story.c1 = first ? { end, frozen: !!fr } : store.story.c1; store.story.c1last = end; save();
  const why = !e ? 'Nobody called Doyle.' : e.from === 'Lefty Byrne' ? 'Lefty Byrne bought his chips at 6:58, before Benny paid anyone a dime. Somebody else\u2019s cash.' : e.from === 'Edie Novak' ? 'Edie Novak was paid at Benny\u2019s for somebody else\u2019s 120.6 ETH. Wrong courier.' : 'That was somebody else\u2019s cash.';
  const route = C.route.map(l => LOCS[l].name).join(' \u2192 ');
  const H = { deal: '80 CENTS ON THE DOLLAR', caught: 'THE PLUMBER IN CUFFS', cold: 'THE TOLL WENT UNPAID' }[end];
  const body = {
    deal: `That night, ${amt(fr ? 1620000 : 1920000, 'USDC')} landed back in the Harbor Authority vault from wallets nobody could name. The man who sent it walked out of the Ninth St. Laundromat with his toolbag and into the fog. \u201CPleasure doing business,\u201D said Gus Fenwick. \u201CWe\u2019ll run into each other.\u201D${fr ? ' With the 300,000 USDC frozen at the Ticker Bar, that made eighty cents on the dollar.' : ''} At 6:00 AM the courier, Dutch Varga, sailed from Pier 9 with $315,000 cash. Agent Doyle had words for the Ledger: \u201CYou let the plumber walk out the back door.\u201D`,
    caught: `Before dawn, Agent Doyle walked onto Pier 9 and took the courier, Dutch Varga, off the 6:00 AM ship with $315,000 cash in his bag. ${known ? 'That cash tied straight back to Gus Fenwick\u2019s wallets.' : 'In the bag, under the cash: a Fenwick Plumbing work order. The same wallet that took the Harbor Authority\u2019s heater payment had paid the fees for fifty fresh wallets.'} With that proof, Doyle froze every wallet Fenwick held: the 42 loads still sitting in fresh wallets, 586.3 ETH${fr ? '' : ', and the 300,000 USDC nobody had swapped'}. Then he arrested Fenwick, the Plumber, at the laundromat. Apart from the fees the crew paid along the way, the Harbor Authority gets all of it back: the ETH, the USDC${fr ? ' you froze at the Ticker Bar' : ''} and the $315,000 cash. As usual, Doyle took the credit.`,
    cold: `At 6:00 AM the morning ship slipped out past the breakwater with the courier, Dutch Varga, and $315,000 cash aboard. ${esc(why)} By noon the 42 loads waiting in fresh wallets were gone too, and so was Gus Fenwick, ${known ? 'the Plumber, who had offered eighty cents on the dollar the night before' : 'the repairman at the laundromat. The heater payment at the bridge went to his wallet, and the same wallet paid the fees for the fifty fresh wallets: he was the Plumber'}.${fr ? ' Only the 300,000 USDC frozen at the Ticker Bar came back.' : ''}`
  }[end];
  const cardTxt = end === 'caught' ? 'In Dutch\u2019s coat pocket, Doyle found a punched time card, stamped 5:36 PM. Signed with one letter: <b>F</b>.' : 'The next morning another time card turned up in the harbor master\u2019s inbox, stamped 5:36 PM. Signed with one letter: <b>F</b>.';
  const fenLine = end === 'caught' ? '<p class="muted">Fenwick, in cuffs: \u201CYou think I\u2019m the top? I just lay the pipe. The Foreman signs the cards.\u201D</p>' : '';
  const routeHtml = C.route.map((l, i) => { const ent = i === 0 ? C.route_out[l] : C.route_in[l]; return `<div class="slip"><b>${i + 1}. ${esc(LOCS[l].name)}</b><br>${entryLine(ent)}</div>`; }).join('');
  show('title'); $('clips').innerHTML = '';
  const p = $('pin');
  const go = () => {
    p.innerHTML = `<h2>${end === 'cold' ? 'Gone cold' : end === 'deal' ? 'Deal made' : 'Case closed'}</h2>
      <div class="paper"><div class="mast">${end === 'cold' ? 'The Evening Gazette' : 'The Ledger'}</div><div class="by">Story \u00B7 Case 1: The Toll${end === 'cold' ? '' : ' \u00B7 by the Ledger'}</div>
      <p><b>${H}.</b> ${body}</p></div>
      ${end === 'caught' ? '' : `<h3>The real route</h3><p class="muted">${esc(route)}</p>${routeHtml}`}
      <h3>One more thing</h3><p class="muted">${cardTxt}</p>${fenLine}
      <div class="row"><button class="gold" id="sNext">Continue</button></div>`;
    $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
    $('sNext').onclick = () => { ping(); storyCoda(end, first); };
  };
  if (end === 'cold') { music('case-cold'); go(); }
  else { music(null); sting('sting-long', .9); $('stamp').textContent = end === 'deal' ? 'DEAL MADE' : 'CASE CLOSED'; $('stamp').classList.add('on'); setTimeout(() => { $('stamp').classList.remove('on'); music('case-solved'); go(); }, 2600); }
}
function crewBoard() {
  const c1 = store.story.c1;
  return `<div class="crew">${CREW.map(([k, n, d], i) => { const got = k === 'plumber' && c1; const st = got ? { caught: 'Caught', deal: 'Walked', cold: 'Got away' }[c1.end] : '';
    return `<div class="crewslot${got ? ' on' : ''}"><i>${got ? 'GUS FENWICK' : '?'}</i><b>${n}</b><span>${got ? esc(d) : i === 4 ? esc(d) : 'Unknown'}</span>${st ? `<u>${st}</u>` : ''}</div>`; }).join('')}</div>`;
}
function storyCoda(end, first) {
  const p = $('pin');
  p.innerHTML = `<h2>The Docks Bridge, dawn</h2><p>Fog on the water. The toll booth lamp is still lit. Old Tomas tips his cap as you pass.</p>
    <p><i>\u201CToll\u2019s a nickel, friend. Always will be.\u201D</i></p>
    <h3>The Night Shift</h3><p class="muted">Pinned over your desk, next to your own old time card.</p>${crewBoard()}
    <div class="row">${first && !Object.keys(store.played).length ? '<button class="gold" id="sDaily">Play tonight\u2019s case</button>' : ''}<button${first && !Object.keys(store.played).length ? '' : ' class="gold"'} id="sTitle">Back to the title</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; paperSfx();
  $('sTitle').onclick = () => { ping(); $('panel').classList.remove('on'); titleScreen(); };
  if ($('sDaily')) $('sDaily').onclick = () => { ping(); $('panel').classList.remove('on'); startCase(false); };
}
function storyMenu() {
  const c1 = store.story.c1, E = { caught: 'Closed: the Plumber in cuffs', deal: 'Deal made: the Plumber walked', cold: 'Gone cold: the Plumber got away' };
  info('Story', `<p class="muted">Five cases. Each one is a Night Shift job, and each one unmasks one of the crew.</p>
    <div class="pickrow">${STORY.map(([n, w], i) => `<button class="ev call${i ? '' : ' gold'}" ${i ? 'disabled' : 'id="sc1"'}><b>Case ${i + 1}: ${esc(n)}</b><span>${esc(w)} \u00B7 ${i ? 'Coming soon' : c1 ? esc(E[c1.end]) + ' \u00B7 play again' : 'Start here'}</span></button>`).join('')}</div>
    ${c1 ? `<h3>The Night Shift</h3>${crewBoard()}${store.story.c1last && store.story.c1last !== c1.end ? '<p class="muted">Replays don\u2019t change your first ending. That one counts for the cases to come.</p>' : ''}` : ''}`);
  $('sc1').onclick = () => { ping(); $('panel').classList.remove('on'); startStory(); };
}

// ---------------------------------------------------------------- wiring
const inCase = () => !!(G && !G.ended && $('hud').classList.contains('on'));
function pauseMenu() {
  const p = $('pin');
  p.innerHTML = `<h2>Menu</h2>
  <div class="pickrow"><button class="gold" id="pRes">Back to the case</button><button id="pHow">How to Play</button><button id="pSet">Settings</button><button id="pQuit">Quit to the title screen</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0;
  $('pRes').onclick = () => { ping(); $('panel').classList.remove('on'); };
  $('pHow').onclick = () => { ping(); howTo(); };
  $('pSet').onclick = () => { ping(); settings(); };
  $('pQuit').onclick = () => { ping();
    p.innerHTML = `<h2>Quit tonight's case?</h2><p class="muted">${C && C.practice ? 'This is a practice run, so nothing is lost.' : 'Your progress on this case won\u2019t be saved. You can start tonight\u2019s case again from the beginning.'}</p>
    <div class="row"><button class="gold" id="qYes">Quit to the title screen</button><button id="qNo">Keep playing</button></div>`;
    $('qYes').onclick = () => { ping(); G.ended = true; sceneOff(); ownerHide(); closeBox(); $('board').classList.remove('on'); titleScreen(); };
    $('qNo').onclick = () => { ping(); $('panel').classList.remove('on'); };
  };
}
$('bMenu').onclick = () => { ping(); pauseMenu(); };
$('bMap').onclick = () => { ping(); closeBox(); ownerHide(); showMap(); };
$('bBoard').onclick = () => { ping(); board(); };
$('bAccuse').onclick = () => { ping(); accuse(false); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $(b.dataset.close).classList.remove('on'));
$('enterBtn').onclick = () => { audioInit(); titleScreen(); };
resize();
// warm the cache for the title art
load(A + 'det/ray-title.webp'); load(A + 'det/vivian-title.webp');
// test hook: ?case=YYYY-MM-DD plays that day's case
const q = new URLSearchParams(location.search).get('case');
if (q) { const [y, m, d] = q.split('-').map(Number); const real = Date; window.__csDate = new real(y, m - 1, d); }
window.__cs = { makeCase, startStory: () => startStory(), storyFinish: (e, h) => storyFinish(e, h), fenTalk: () => fenTalk(), fenChallenge: e => fenChallenge(e), goScene: l => goScene(l), showMap: () => showMap(), board: () => board(), accuse: () => accuse(), ledger: l => ledger(l), talk: l => talk(l), get C() { return C; }, get G() { return G; } };
})();
