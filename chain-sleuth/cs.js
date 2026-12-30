// Chain Sleuth story engine (PR 1, Dec 2026). Story data lives in story.js; this file only knows how to play it.
// Design doc: the "Chain Sleuth design" Claude Doc. Everything here is fictional.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const A = 'a/';
const S = window.CS_STORY;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const Q = new URLSearchParams(location.search);

// The room depth effect is on trial. Set DEPTH_ON to false to turn it off everywhere
// (?depth=0 or the Settings switch also turn it off, for side-by-side testing).
const DEPTH_ON = true;

// ---------------------------------------------------------------- storage
const KEY = 'chainSleuth2';
let store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
store.vol = store.vol || { music: 0.7, sfx: 0.8 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
const depthOn = () => DEPTH_ON && Q.get('depth') !== '0' && store.depth !== false;
function freshGame() {
  return { ch: 0, flags: [], cards: [], pos: {}, theory: [], proven: [], verdicts: {}, cash: 0, paid: [], visited: [], opened: [], asked: [], tipped: [], doyle: [], done: [], started: [] };
}
let G = null; // the saved story state, live
let F = new Set(); // flags, mirrored into G.flags on save
const saveG = () => { if (!G) return; G.flags = [...F]; store.game = G; save(); };
const has = f => !f || (Array.isArray(f) ? f.every(x => F.has(x)) : F.has(f));

// ---------------------------------------------------------------- places and people
// Map positions are % of the city map. Scene spots are fractions of the background:
// spot = where a resident stands (x centre, y = counter line that hides the lower body, h = visible height).
// inf = where an informant stands or sits (x centre, y = feet, h = full height of a standing person).
const LOCS = {
  tower: { name: 'Halcyon Tower', bg: 'halcyon-tower', map: [30, 41], spot: { x: .845, y: .642, h: .13 }, vis: .96, sharp: 1, fg: { src: 'halcyon-tower-fg.png', box: [1515, 620, 1730, 715] }, inf: { x: .435, y: .688, h: .165 }, infAt: { agnes: { x: .56, y: .688, h: .165 } }, rain: 0, blurb: 'The Halcyon exchange. Glass, marble and a night desk.' },
  hotel: { name: 'Starlight Hotel', bg: 'starlight-hotel', map: [59, 24], spot: { x: .37, y: .91, h: .6 }, full: { danny: { img: 'danny-full', w: 329 } }, inf: { x: .66, y: .585, h: .24 }, infAt: { rosie: { x: .614, y: .585, h: .24 }, pip: { x: .66, y: .585, h: .204 }, eddie: { x: .66, y: .585, h: .264 } }, rain: 0, blurb: 'A faded art-deco lobby and a bell desk.' },
  ticker: { name: 'Ticker Bar', bg: 'ticker-bar', map: [21, 22], spot: { x: .16, y: .527, h: .2115 }, vis: 1, sharp: 1, inf: { x: .63, y: .92, h: .52 }, infAt: { eddie: { x: .685, y: .67, h: .341 } }, rain: 0, blurb: 'Where coins get swapped. The ticker never sleeps.' },
  laundromat: { name: 'Ninth St. Laundromat', bg: 'laundromat', map: [14, 53], spot: { x: .694, y: .555, h: .221 }, vis: .96, sharp: 1, inf: { x: .4, y: .74, h: .4 }, infAt: { bones: { x: .42, y: .76, h: .42 }, agnes: { x: .4, y: .74, h: .34 } }, rain: 1, depth: true, blurb: 'Washes shirts, and crypto, in little loads.' },
  bridge: { name: 'Docks Bridge', bg: 'docks-bridge', map: [50, 46], spot: { x: .805, y: .715, h: .185 }, full: { tomas: { img: 'tomas-full', w: 378 } }, inf: { x: .2, y: .83, h: .4 }, infAt: { hollis: { x: .2, y: .83, h: .368 } }, rain: 2, blurb: 'Iron drawbridge, a toll booth and fog.' },
  deli: { name: "Benny's Deli", bg: 'bennys-deli', map: [69, 42], spot: { x: .55, y: .69, h: .44 }, full: { benny: { img: 'benny-full', w: 403 } }, inf: { x: .8, y: .82, h: .36 }, infAt: { hollis: { x: .8, y: .835, h: .467 }, eddie: { x: .8, y: .82, h: .59 } }, rain: 0, blurb: 'Pickles up front. A cash desk in the back.' },
  bank: { name: 'Union Bank', bg: 'union-bank', map: [82, 27], spot: { x: .384, y: .537, h: .11 }, vis: .96, sharp: 1, fg: { src: 'union-bank-fg.png', box: [660, 515, 800, 582] }, inf: { x: .14, y: .93, h: .56 }, infAt: { pip: { x: .14, y: .93, h: .392 }, agnes: { x: .14, y: .93, h: .476 } }, rain: 0, blurb: 'Teller cages, brass bars, and a sign asking for ID.' },
  casino: { name: 'Gilded Ace Casino', bg: 'gilded-ace-casino', map: [84, 54], spot: { x: .858, y: .556, h: .15 }, vis: .96, sharp: 1, fg: { src: 'gilded-ace-casino-fg.png', box: [1382, 259, 1900, 621] }, inf: { x: .935, y: .826, h: .374 }, infAt: { eddie: { x: .672, y: .632, h: .24, fg: { src: 'gilded-ace-rope-fg.png', box: [1215, 575, 1395, 820] } } }, rain: 0, blurb: 'Felt tables, a chandelier and a cage window.' },
  pier: { name: 'Pier 9', bg: 'pier-9', map: [47, 83], spot: { x: .36, y: .633, h: .24 }, full: { brandt: { img: 'brandt-full', w: 403 } }, inf: { x: .6, y: .72, h: .3 }, infAt: { hollis: { x: .6, y: .72, h: .324 }, rosie: { x: .09, y: .695, h: .261 }, bones: { x: .56, y: .75, h: .308 } }, rain: 2, blurb: 'Cranes, containers, and Thursday’s ship.' }
};
const LOC_IDS = Object.keys(LOCS);
// where each face sits in its portrait (x, top of head), for the small caller portrait
const FACE = { benny: [.457, .111], brandt: [.48, .111], danny: [.413, .111], doyle: [.48, .08], hale: [.503, .11], kenji: [.435, .11], lou: [.439, .111], mags: [.463, .111], nadia: [.6, .111], sal: [.439, .114], theo: [.435, .113], tomas: [.471, .11], dutch: [.47, .2] };
// w = width of the face images at 1100px tall; pitch = typewriter tick
const CH = {
  sal: { name: 'Sal', w: 746, pitch: 170 },
  kenji: { name: 'Kenji Mori', short: 'Kenji', w: 763, pitch: 300 },
  danny: { name: 'Danny Peele', short: 'Danny', w: 674, pitch: 430 },
  mags: { name: 'Mags Delaney', short: 'Mags', w: 672, pitch: 360 },
  tomas: { name: 'Old Tomas', short: 'Tomas', w: 841, pitch: 135, faces: ['neutral', 'nervous', 'smug', 'weary'] }, // weary: the confession at the gathering
  benny: { name: 'Benny Kalinsky', short: 'Benny', w: 827, pitch: 115 },
  hale: { name: 'Ms. Hale', w: 760, pitch: 390, third: 'stern' },
  lou: { name: 'Lou Castellano', short: 'Lou', w: 721, pitch: 190 },
  brandt: { name: 'Capt. Carl Brandt', short: 'the Captain', w: 884, pitch: 95 },
  dutch: { name: 'Dutch Varga', short: 'Dutch', w: 756, pitch: 85, third: 'sullen' }, // a witness: neutral, nervous, sullen
  theo: { name: 'Theo Park', short: 'Theo', w: 704, pitch: 330, second: 'ashamed' }, // Theo's lie comes from shame, not nerves
  nadia: { name: 'Nadia Voss', short: 'Nadia', w: 738, pitch: 280 },
  doyle: { name: 'Agent Frank Doyle', short: 'Doyle', w: 699, pitch: 160, second: 'annoyed' }, // Doyle is never nervous: his second face is annoyed
  ray: { name: 'Ray', pitch: 200 }
};
// sc = height relative to a standing person (sitting, kids, the dog)
const INF = {
  hollis: { name: 'Hollis', sc: .58, w: 890, cw: 880, quirk: 'Always right about what happened. Always an hour off on the time.' },
  rosie: { name: 'Rosie', sc: 1, w: 378, cw: 795, quirk: 'Knows who went where. Never how much.' },
  pip: { name: 'Pip', sc: .72, w: 689, cw: 719, quirk: 'Knows amounts exactly, but always from the stop before. He overhears them.' },
  eddie: { name: 'Slick Eddie', sc: 1, w: 421, cw: 638, quirk: 'Half his tip is true, half is planted. Pay double and he says which.' },
  agnes: { name: 'Agnes', sc: 1, w: 714, cw: 729, quirk: 'Finds what people threw away. Always genuine.' },
  bones: { name: 'Bones', sc: .36, w: 591, cw: 793, quirk: 'Free. Finds one thing someone dropped each chapter. Always genuine, never explained.' }
};
const nameOf = w => (CH[w] && CH[w].name) || (INF[w] && INF[w].name) || w;
const shortOf = w => (CH[w] && (CH[w].short || CH[w].name)) || (INF[w] && INF[w].name) || w;
const money = n => '$' + Math.round(n).toLocaleString('en-US');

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
  const loops = { 'main-title': 1, 'city-map': 1, interview: 1, casino: 1 };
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
// recorded effects in a/au/sfx-<name>.mp3 when present, small code tones until then
const SFX = {};
function loadSfx() { ['paper', 'stamp', 'key', 'click', 'pencil', 'pin'].forEach(n => fetch(A + 'au/sfx-' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(buf => { SFX[n] = buf; }).catch(() => {})); }
function sfx(n, vol, rate) { if (!ac || !SFX[n]) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = SFX[n]; s.playbackRate.value = rate || 1; g.gain.value = vol == null ? 1 : vol; s.connect(g).connect(sfxBus); s.start(); return true; }
const tick = (p, wob) => sfx('key', .4, (wob ? .9 + Math.random() * .2 : .95 + Math.random() * .1) * p / 240) || tone(p * (wob ? 0.9 + Math.random() * 0.2 : 1), .025, 'square', .025);
const ping = () => sfx('click', .5) || tone(880, .12, 'sine', .05);
// filtered noise bursts for the fallbacks: paper, pins and pencil sound like things, not beeps
let noiseBuf = null;
function hiss(dur, vol, freq, q, when, type) {
  if (!ac) return;
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = ac.currentTime + (when || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.01, dur / 4)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  s.connect(f).connect(g).connect(sfxBus); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
}
const paperSfx = () => sfx('paper', .6) || (hiss(.16, .12, 2600, .7), hiss(.12, .08, 4200, .9, .1));
const pinSfx = () => sfx('pin', .6) || (hiss(.025, .16, 3500, 1.2), hiss(.07, .14, 260, 1.5));
// pencil: a few soft scratches
function pencil() { if (sfx('pencil', .5)) return; for (let i = 0; i < 5; i++) hiss(.05, .035, 5000 + Math.random() * 1500, 2, i * .07 + Math.random() * .02); }
// Rain beds, all mastered to the same loudness: two outdoor tracks (one picked at random each time
// we step outside, for variety) and an indoor one (rain heard through a window). rain(level, 'in'|'out').
let rainG = null, rainRoom = null, rainPick = 0;
const RAIN = { out: ['rain', 'rain-2'], in: ['rain-in'] }, rainBeds = {};
function rainNoise() {
  rainG = ac.createGain(); rainG.gain.value = 0; rainG.connect(sfxBus);
  [...RAIN.out, ...RAIN.in].forEach(n => {
    const g = ac.createGain(); g.gain.value = 0; g.connect(rainG); rainBeds[n] = g;
    fetch(A + 'au/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)))
      .then(buf => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(g); s.start(); }).catch(() => {});
  });
}
function rain(v, room) {
  room = room || 'out';
  if (room !== rainRoom) { if (room === 'out') rainPick = Math.floor(Math.random() * RAIN.out.length); rainRoom = room; }
  if (!rainG) return;
  const on = room === 'out' ? RAIN.out[rainPick] : RAIN.in[0], t = ac.currentTime;
  Object.entries(rainBeds).forEach(([n, g]) => g.gain.setTargetAtTime(n === on ? 1 : 0, t, .5));
  rainG.gain.setTargetAtTime(v * 6, t, .8);
}

// ---------------------------------------------------------------- cipher roll for addresses
const GLY = '0123456789abcdef#$%&*+=?';
function roll(el, final, ms) {
  const n = final.length, t0 = performance.now(); ms = ms || 700;
  const step = now => { const k = Math.min(1, (now - t0) / ms); let s = '';
    for (let i = 0; i < n; i++) s += (i < k * n || final[i] === ' ' || final[i] === '\u2026') ? final[i] : GLY[Math.floor(Math.random() * GLY.length)];
    el.textContent = s; if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const short = a => a && a.startsWith('0x') ? a.slice(0, 6) + '\u2026' + a.slice(-4) : a && a.startsWith('bc1') ? a.slice(0, 4) + '\u2026' + a.slice(-4) : a;
function rollAll(root) { root.querySelectorAll('[data-roll]').forEach((el, i) => setTimeout(() => roll(el, el.dataset.roll, 600), i * 90)); }

// ---------------------------------------------------------------- story helpers
const chap = () => S.chapters[G.ch];
const card = id => S.cards[id];
const sceneOf = l => { // the scene data for this place in the current chapter, or the latest earlier chapter that had one
  // a return visit (scene.need) only takes over once its flag is set; until then the place keeps its earlier scene
  for (let i = G.ch; i >= 0; i--) { const s = S.chapters[i].scenes[l]; if (s && (!s.need || has(s.need))) return s; }
  return null;
};
const unlocked = () => { const u = new Set(); S.chapters.slice(0, G.ch + 1).forEach(c => { c.opens.forEach(l => u.add(l)); Object.entries(c.after || {}).forEach(([h, a]) => F.has('after:' + h) && (a.opens || []).forEach(l => u.add(l))); }); G.done.forEach(id => { const c = S.chapters.find(x => x.id === id); if (c) (c.next || []).forEach(l => u.add(l)); }); return u; };
const onBoard = id => G.cards.includes(id);
const wallet = w => S.wallets[w];
function pinCard(id, quiet) {
  if (!card(id) || onBoard(id)) return false;
  G.cards.push(id); F.add('seen:' + id); saveG();
  if (!quiet) { pinSfx(); toast('Pinned to your board.'); }
  return true;
}
// which places show what in the current chapter
// scene.books can be a list: two sets of records in one place, each with its own button (Pier 9: the crane log, then Brandt's manifest)
const booksOf = s => [].concat(s.books || []);
const viewers = l => { const s = sceneOf(l); if (!s) return []; const v = []; if (s.chain) v.push({ k: 'chain', cards: s.chain, name: 'on the chain' }); booksOf(s).forEach((b, i) => has(b.need) && v.push({ k: i ? 'books' + i : 'books', kind: 'books', cards: b.cards, name: b.name, btn: b.btn })); return v; };
const topicsFor = (l, who) => { const s = sceneOf(l); const T = s && s.talk && s.talk[who]; return T ? T.topics.filter(t => has(t.need)) : []; };
// something left to do here: records not yet read, an unasked question, a question that hasn't opened up yet,
// or a lie told here that isn't caught. A place only reads Done once all of that is finished.
function todo(l) {
  const s = sceneOf(l); if (!s) return false;
  if (viewers(l).some(v => !G.opened.includes(l + ':' + v.k))) return true;
  if (booksOf(s).some(b => !has(b.need))) return true;
  return Object.values(s.talk || {}).some(T => T.topics.some(t => !has(t.need) || !G.asked.includes(t.id) ||
    t.lines.some(x => x.stmt && card(x.stmt) && card(x.stmt).lie && !F.has('caught:' + x.stmt))));
}
const provenHops = () => new Set(G.proven.map(p => p.hop));
// a chapter with two hops shows one goal at a time: the first hop not yet proven
// once every hop is proven, goalLast says what's still left before the chapter can close (chapter.need)
const goalOf = c => { const h = c.hops.find(x => !provenHops().has(x)); if (h == null && c.goalLast && !has(c.need)) return c.goalLast; return (h != null && c.goals && c.goals[h]) || c.goal; };

// ---------------------------------------------------------------- screens
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
// Notices appear where the player is already looking: just above the dialogue box when it's open,
// else just above the buttons at the bottom; on the case board they go in the board's own message line.
// They stay long enough to read (longer for longer text).
function toast(t, ms) {
  if ($('board').classList.contains('on') && !$('box').classList.contains('on')) { $('bcalc').innerHTML = t; return; }
  const el = $('toast'); el.innerHTML = t;
  // placed a moment later, so a dialogue line opening in the same step is already there to sit above
  const at = () => { const box = $('box'), dock = $('dock'); let bottom = 24;
    // with a dialogue line open, the notice goes inside the box, on top, until the next line
    if (box.classList.contains('on')) { $('bnote').innerHTML = t; $('bnote').classList.add('on'); el.classList.remove('on'); return; }
    else if ($('scene').classList.contains('on') && dock.offsetHeight && !interview) bottom = innerHeight - dock.getBoundingClientRect().top + 10;
    el.style.bottom = bottom + 'px'; el.classList.add('on'); };
  setTimeout(at, 40); clearTimeout(toast.t);
  const read = Math.max(ms || 0, 3500 + el.textContent.length * 55);
  toast.t = setTimeout(() => el.classList.remove('on'), read);
}
function hud(on) { $('hud').classList.toggle('on', on); if (on) updHud(); }
// a proof the player can make right now: its witness is resolved and both cards are on the board
// a proof can be made from its main pair or from any `alt` pair (e.g. the record onto the books that explain it)
const proofPairs = p => [[p.a, p.b], ...(p.alt || [])];
function readyProof() {
  const hops = chap().hops || [];
  return S.proofs.find(p => (!hops.length || hops.includes(p.hop)) && !G.proven.find(x => x.hop === p.hop) && has(p.need) && proofPairs(p).some(([a, b]) => G.cards.includes(a) && G.cards.includes(b)));
}
// when the next step is on the board, the Board button lights up and Ray says so, once per hop per visit
const nudged = new Set();
function nudgeBoard() {
  // a chapter that still had a step after its last hop (chapter.need): once that's done, Ray says to close it on the board
  if (chapterReady() && chap().readyRay && !nudged.has('end')) { nudged.add('end'); return toast(`<b>Ray</b> · ${esc(chap().readyRay)}`, 7000); }
  const p = readyProof(); if (!p || nudged.has(p.hop)) return; nudged.add(p.hop);
  toast(`<b>Ray</b> · ${esc(p.ready || 'Two of my cards fit together now. Time for the case board.')}`, 7000);
}
function updHud() {
  if (!G) return; const c = chap();
  $('hud').classList.toggle('gather', !!c.gather);
  $('bBoard').classList.toggle('ready', !!readyProof() || chapterReady());
  $('chapter').innerHTML = `${esc(c.title)} <b>${esc(c.sub || '')}</b>`;
  $('cash').textContent = money(G.cash);
  $('bDoyle').classList.toggle('used', G.doyle.includes(c.id));
}

// ---------------------------------------------------------------- title screen
const CLIPS = [
  ['DOCKS BRIDGE TOLLS DRAINED OVERNIGHT', 'Harbor authority "baffled" as passes appear from nowhere.'],
  ['TOWER EXCHANGE CLERK "GOT A CALL FROM IT"', 'Night desk handed over a login. Firm says funds are "safe".'],
  ['TELLER\'S KEY OPENS MORE THAN ONE VAULT', 'Union Bank reviews who signed what, and when.'],
  ['CASINO CHIP TOKEN GOES TO ZERO IN AN HOUR', 'Holders left with "souvenirs", says one.'],
  ['FAKE JOB OFFER COSTS DEVELOPER EVERYTHING', 'The file looked like a coding test.'],
  ['LAUNDROMAT OWNER: "I JUST WASH SHIRTS"', 'Police note unusual traffic at 3 AM.'],
  ['FOG CLOSES HARBOR FOR A NIGHT', 'Only the toll booth stayed lit, say dock workers.'],
  ['THURSDAY SHIP SAILS WITH MYSTERY CARGO', 'Harbor master: "Paperwork was in order."']
];
let clipTimer = null;
const HEAD = [.555, .04, .815, .43]; // Ray's head in the title art, kept clear of clippings
function clipSpot(w, h) {
  // phones have no free space beside Ray: clippings take turns in one fixed slot, top left, above the title and clear of his face
  if (innerWidth < 640) return document.querySelector('#clips .clip.on') ? null : [12, 64];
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
    const el = document.createElement('div'); el.className = 'clip';
    // each finished chapter adds the Ledger's own column to the mix
    const done = store.game ? S.chapters.filter(ch => store.game.done.includes(ch.id) && ch.end) : [];
    if (done.length && Math.random() < .35) { const ch = done[Math.floor(Math.random() * done.length)]; el.classList.add('ledger'); el.innerHTML = `<i>THE LEDGER \u00B7 ${esc(ch.title.toUpperCase())}</i><b>${esc(ch.end.title)}</b>${esc(ch.end.text.split('. ')[0])}.`; }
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
function titleScreen() {
  hud(false); closeBox(); sceneOff(); $('board').classList.remove('on'); $('panel').classList.remove('on');
  $('grow').classList.remove('on'); $('evid').classList.remove('on'); $('click').classList.remove('on', 'over'); $('credits').classList.remove('on');
  show('title'); startClips(); if (!trainOn) titleRain(); music('main-title'); rain(.03);
  const g = store.game, c = g && S.chapters[g.ch];
  const items = [
    { t: g ? 'Continue the story' : 'Story', s: c ? (c.gather && g.done.includes(c.id) ? 'Case closed' : `${c.title}${g.done.includes(c.id) ? ' \u00B7 done' : ''}`) : 'Start', f: startStory, gold: 1 },
    { t: 'How to Play', s: '1 minute', f: howTo },
    { t: 'Settings', s: '', f: settings }
  ];
  if (g) items.push({ t: 'Start over', s: 'Clears your save', f: startOver });
  const m = $('menu'); m.innerHTML = '';
  items.forEach((it, k) => { const b = document.createElement('button'); if (it.gold) b.className = 'gold'; b.innerHTML = `<span></span><small>${esc(it.s)}</small>`; b.onclick = () => { ping(); it.f(); }; m.appendChild(b); setTimeout(() => roll(b.firstChild, it.t, 500), 300 + k * 160); });
}
function info(h, html, after) {
  const p = $('pin'); p.innerHTML = `<h2>${h}</h2>${html}<div class="row"><button class="gold" id="pOk">Close</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; $('pOk').onclick = () => { $('panel').classList.remove('on'); after && after(); };
}
function howTo() {
  info('How to Play', `<p>Three years ago someone drained your savings with one phone call. Your old wallet just woke up. Follow the crypto across town, prove every hop, and work out who helped.</p>
  <h3>No clock</h3><p class="muted">Visiting places, checking the chain and talking are free, as often as you like. There are no penalties.</p>
  <h3>Check the chain, check the books</h3><p class="muted">The chain shows every transaction at a place: amount, time, from and to. The books are the records that aren’t on the chain, like the hotel switchboard. Everything you read lands on your case board.</p>
  <h3>People lie. The chain doesn’t.</h3><p class="muted">When a statement doesn’t match the chain or the books, show them the proof, in the interview or by dragging the statement onto the card on your board. A wrong challenge just gets a shrug.</p>
  <h3>The case board</h3><p class="muted">Cards sit in lanes by type. Pick up a card and the cards it connects to light up; anything else won’t connect. Drop what someone said onto the record that breaks it to catch a lie. Tie the records of a hop together and the string turns gold: the hop is proven and its records fold into one gold hop card. Tap that card to see them. Ray’s thoughts go in his notebook. Pencil in a verdict for each person: accomplice, patsy or clean.</p>
  <h3>Ray’s thoughts</h3><p class="muted">The gray pencil lines are Ray thinking. Pin one to the board if it helps. Ray isn’t always right.</p>
  <h3>Help</h3><p class="muted">Informants sell what they saw for cash. You get ${money(S.cashPerChapter)} each chapter, and what you don’t spend carries over. Once a chapter, Doyle leans on a contact for a free tip.</p>
  <h3>Your informants</h3><p class="muted">${Object.values(INF).map(i => `<b>${i.name}</b>: ${i.quirk}`).join('<br>')}</p>
  ${$('hud').classList.contains('on') ? '' : '<h3>The Ledger</h3><p class="muted">Who Ray is, and why the chain matters to him.</p><div class="row"><button id="opReplay">Replay the opening</button></div>'}`);
  if ($('opReplay')) $('opReplay').onclick = () => { ping(); $('panel').classList.remove('on'); opening(titleScreen); };
}
function settings() {
  const p = $('pin');
  p.innerHTML = `<h2>Settings</h2>
  <label>Music <input type="range" min="0" max="1" step="0.05" id="vM" value="${store.vol.music}"></label>
  <label>Sound <input type="range" min="0" max="1" step="0.05" id="vS" value="${store.vol.sfx}"></label>
  <label>Text <select id="tSp"><option value="n">Normal speed</option><option value="f">Fast</option></select></label>
  ${DEPTH_ON ? `<label><input type="checkbox" id="dep" ${depthOn() ? 'checked' : ''}> Room depth effect (on trial)</label>` : ''}
  <div class="row"><button class="gold" id="pOk">Done</button></div>`;
  $('tSp').value = store.fast ? 'f' : 'n';
  $('panel').classList.add('on');
  $('vM').oninput = e => { store.vol.music = +e.target.value; if (musicBus) musicBus.gain.value = store.vol.music; save(); };
  $('vS').oninput = e => { store.vol.sfx = +e.target.value; if (sfxBus) sfxBus.gain.value = store.vol.sfx; save(); };
  $('tSp').onchange = e => { store.fast = e.target.value === 'f'; save(); };
  if ($('dep')) $('dep').onchange = e => { store.depth = e.target.checked; save(); };
  $('pOk').onclick = () => $('panel').classList.remove('on');
}
function startOver() {
  const p = $('pin');
  p.innerHTML = `<h2>Start over?</h2><p class="muted">This clears your board, your verdicts and your progress. Settings stay.</p>
  <div class="row"><button class="gold" id="yes">Start over</button><button id="no">Keep my save</button></div>`;
  $('panel').classList.add('on');
  $('yes').onclick = () => { ping(); delete store.game; save(); G = null; $('panel').classList.remove('on'); titleScreen(); };
  $('no').onclick = () => { ping(); $('panel').classList.remove('on'); };
}

// ---------------------------------------------------------------- the opening: Ray's backstory, 14 shots in three parts
// Plays once when the story first starts; How to Play can replay it. Tap moves on, Skip is always there.
// Caption kinds: ray (narration), voice (the phone "support" voice), think (Ray's pencil thought), doyle.
const lowNote = () => { if (!ac) return; [[65.4, .2], [130.8, .08], [196.2, .035]].forEach(([f, v]) => { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 4); o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 4.1); }); };
const clockTick = () => tone(2600, .015, 'square', .03);
const buzz = () => { for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) tone(150, .03, 'triangle', .09, i * .55 + k * .045); };
const dialTone = () => { tone(350, 1.1, 'sine', .04); tone(440, 1.1, 'sine', .04); };
function opening(done) {
  clearInterval(clipTimer); trainOn = false; hud(false); closeBox(); sceneOff();
  show('opening'); music('main-title'); rain(.06);
  const st = $('opStage'), cap = $('opCap'), part = $('opPart');
  const img = (src, fx, fy, cls) => `<img class="full ${cls || ''}" src="${A}${src}" alt="" style="--fx:${fx || 50}%;--fy:${fy || 50}%">`;
  const hx = n => { let s = ''; for (let i = 0; i < n; i++) s += '0123456789abcdef'[Math.floor(Math.random() * 16)]; return s; };
  const sigLines = Array.from({ length: 16 }, (_, i) => ['approve(spender=0x' + hx(10) + '\u2026, amount=MAX)', 'permit(owner=you, deadline=\u221E)', 'transferFrom(you \u2192 0x' + hx(8) + '\u2026)', 'nonce ' + (4100 + i) + ' \u00B7 gas ' + (21000 + i * 917)][i % 4]).join('\n');
  const addr = '0x7a3e9b54c0d2f18e6a7b3c9d1e0f2a4b6c8dc91f';
  let timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const P = [
    { part: 'Three years ago', html: `<div class="black"></div>`, caps: [{ k: 'ray', t: 'Three years ago, something awful happened to me.' }],
      next: { html: img('bg/city-map.webp', 50, 45), caps: [{ k: 'ray', t: 'This city runs on two things: rain, and other people\u2019s money.' }] } },
    { html: img('det/ray-call.webp', 62, 30) + `<div class="sig"><div class="tb"><i>HALCYON \u00B7 SECURE CHECK</i><b><s>\u2013</s><s>\u25A1</s><s>\u00D7</s></b></div><div class="sb"><pre>${sigLines}</pre></div><span class="ok">APPROVED</span></div>`, room: [.08, 'in'], caps: [{ k: 'ray', t: 'Two in the morning, the phone rang. Halcyon, where I kept my life savings. Suspicious activity on my account, they said. Could I verify a few details?' }, { k: 'voice', t: 'Just sign right there, friend. Easy does it.',
        on: el => { el.querySelector('.sig').classList.add('on'); later(() => { const ok = el.querySelector('.ok'); ok && ok.classList.add('on'); sfx('stamp', .8); }, 3600); } }],
    },
    { html: `<div class="laptop"><div class="scr"><i>HALCYON \u00B7 YOUR ACCOUNT</i><b class="bal">140,000.00</b><span class="cur">USDC</span><u class="clk">2:14 AM</u></div></div>`, caps: [], hold: 5200,
      on: el => { music(null); const b = el.querySelector('.bal'), c = el.querySelector('.clk'), t0 = performance.now(), dur = 4200;
        const step = now => { const k = Math.min(1, (now - t0) / dur), v = 140000 * Math.pow(1 - k, 1.6); b.textContent = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); c.textContent = `2:${14 + Math.min(4, Math.floor(k * 4.2))} AM`; if (k < 1 && el.isConnected) requestAnimationFrame(step); else b.classList.add('zero'); };
        requestAnimationFrame(step); for (let i = 0; i < 5; i++) later(clockTick, i * 1000); } },
    { html: img('det/ray-shock.webp', 60, 30, 'slow'), caps: [{ k: 'ray', t: 'My stomach dropped forty floors. Four minutes, and everything I\u2019d saved was gone.' }], on: () => lowNote() },
    { html: `<div class="opnews"><i>THE EVENING LEDGER \u00B7 CITY DESK</i><b>Local resident loses life savings in four minutes</b><p>Police say the call came from \u201Csupport\u201D. Halcyon declined to comment.</p></div>`, caps: [{ k: 'ray', t: 'The police shrugged. Halcyon sent an automated email: \u201CWe\u2019re sorry for any inconvenience.\u201D' }], on: () => paperSfx() },
    { html: img('det/ray-couch.webp', 30, 40), caps: [{ k: 'ray', t: 'For a month I didn\u2019t leave that couch.' }], on: () => { music('case-cold'); rain(.1, 'in'); }, fade: 1 },
    { html: `<div class="black"></div>`, caps: [{ k: 'ray', t: 'But sitting there wasn\u2019t going to bring it back. Somebody out there had my savings. Somebody had to go find them.' }] },
    { part: 'Learning the chain', html: img('det/ray-title.webp', 66, 30), caps: [{ k: 'ray', t: 'Then I got angry. I learned to read the chain, one transaction at a time.' }], on: () => { music('city-map'); rain(.06, 'out'); } },
    // a mock case board: three records tied with gold string, so the player meets hops and the board before the game uses them
    { html: (() => {
        const cards = [['2:14 AM', 'Wallet A', 'Wallet B'], ['2:20 AM', 'Wallet B', 'Wallet C'], ['2:31 AM', 'Wallet C', 'Wallet D']]
          .map(([t, a, b], i) => `<div class="obc c${i}"><u></u><i>CHAIN \u00B7 3 yrs ago \u00B7 ${t}</i><b>140,000 USDC</b><span>${a} \u2192 ${b}</span></div>`).join('');
        const tie = (d, cls) => `<path class="${cls}" pathLength="1" d="${d}"/>`;
        return `<div class="opboard">${cards}
          <svg class="wide" viewBox="0 0 100 32">${tie('M17,13.4 C28,1.5 39,1.5 50,13.4', 's1')}${tie('M50,13.4 C61,1.5 72,1.5 83,13.4', 's2')}</svg>
          <svg class="tall" viewBox="0 0 75 100">${tie('M66,15 C73.5,24 73.5,39 66,48', 's1')}${tie('M66,48 C73.5,57 73.5,72 66,81', 's2')}</svg>
          <em class="h1">HOP 1</em><em class="h2">HOP 2</em></div>`;
      })(),
      room: [.06, 'in'], caps: [{ k: 'ray', t: 'Every time crypto moves from one wallet to the next, that\u2019s a hop.' }, { k: 'ray', t: 'Pin up each record, tie them together with string, and the hops line up into a trail. Follow it far enough and it leads to whoever has your crypto.' }],
      on: () => { pinSfx(); later(pinSfx, 450); later(pinSfx, 900); } },
    { html: img('bg/docks-bridge.webp', 55, 50) + `<svg class="optrail" viewBox="0 0 1000 562" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="otg" x1="0" x2="1"><stop offset="0" stop-color="#d4a843"/><stop offset=".7" stop-color="#d4a843"/><stop offset="1" stop-color="#d4a843" stop-opacity="0"/></linearGradient></defs><path pathLength="1" d="M-20,520 C160,470 260,430 380,400 S560,360 640,350"/></svg>`,
      room: [.1, 'out'], caps: [{ k: 'ray', t: 'I followed my crypto all the way here. And here I lost it.' }] },
    { html: `<div class="oppair"><div class="photo"><img src="${A}det/ray-column.webp" alt=""></div><div class="opnews"><i>THE LEDGER \u00B7 A NEW COLUMN</i><b>Neighbor gets her savings back</b><p>Mrs. Pell got the same call. This time the trail didn\u2019t go cold. Agent Doyle made the arrest.</p></div></div>`,
      room: [.06, 'out'], caps: [{ k: 'ray', t: 'Months later, Mrs. Pell next door got the same call. That time I didn\u2019t lose it.' }, { k: 'ray', t: 'Now people pay me ten percent to find what\u2019s theirs. They call me the Ledger.' }], on: () => pinSfx() },
    { html: `<div class="opface">${img('ch/doyle-neutral.webp', 50, 20, 'portrait')}</div>`, room: [.06, 'in'], caps: [{ k: 'ray', t: 'Agent Frank Doyle came knocking after that. He has the badge, I have the chain.' }, { k: 'ray', t: 'He gets the arrest. I get people their savings back. It works for both of us.' }], fade: 1, onEnd: () => music(null) },
    { part: 'Back to today', html: `<div class="opcard"><b>Back to today.</b><span>Monday, 10:15 PM.</span></div>`, caps: [], hold: 2600, on: () => { rain(.08, 'in'); for (let i = 0; i < 3; i++) later(clockTick, 400 + i * 1000); },
      next: { html: img('det/ray-desk.webp', 50, 35), caps: [], hold: 3400, on: () => { for (let i = 0; i < 3; i++) later(clockTick, i * 1000); } } },
    { html: img('det/ray-desk.webp', 50, 35, 'dim') + `<div class="alert"><div class="ph"><s class="spk"></s><p class="lt">10:15</p><p class="ld">Monday</p><div class="nt"><i>WATCH ALERT</i><b>Old wallet \u00B7 Sent 12 USDC</b><span class="ad"></span><u>Mon 10:15 PM</u></div></div></div>`, caps: [{ k: 'think', t: 'That wallet\u2019s been dead for three years\u2026 and it just moved!' }],
      on: el => { buzz(); later(() => sting('sting-short', .55), 500); later(() => roll(el.querySelector('.ad'), short(addr).replace('\u2026', '\u2026'), 1600), 700); later(() => el.querySelector('.alert').classList.add('on'), 50); } },
    { html: img('det/ray-scent.webp', 58, 40, 'close'), caps: [{ k: 'think', t: 'Somebody\u2019s still out there. And they just got careless.' }], on: () => lowNote() },
    { html: `<div class="opface">${img('ch/doyle-smug.webp', 50, 20, 'portrait')}<div class="phone">\u260E</div></div>`, caps: [{ k: 'ray', who: 'Ray', t: 'Doyle, it\u2019s Ray. The wallet that took my savings three years ago just moved.' }, { k: 'doyle', who: 'Doyle', t: 'Moved where? \u2026Forget it, I wouldn\u2019t follow it anyway. My office. Eight sharp.' }], on: () => dialTone(), onEnd: () => sting('sting-short', .4) }
  ];
  // flatten "next" shots (a second picture inside the same beat)
  const shots = []; P.forEach(p => { shots.push(p); if (p.next) shots.push(p.next); });
  let k = -1, c = 0, typing = null, over = false, autoT = null;
  const end = () => { if (over) return; over = true; timers.forEach(clearTimeout); clearInterval(typing); clearTimeout(autoT); $('opNext').classList.remove('on'); st.innerHTML = ''; cap.innerHTML = ''; part.classList.remove('on'); store.opened = 1; save(); done(); };
  const capHtml = (cp, t) => `${cp.who ? `<em>${esc(cp.who)}</em>` : cp.k === 'voice' ? '<em>\u201CSupport\u201D, on the phone</em>' : ''}<span>${esc(t).replace(/Ledger/g, '<b>Ledger</b>')}</span>`;
  const typeCap = (cp, then) => {
    let i = 0; cap.className = 'k-' + cp.k; clearInterval(typing);
    typing = setInterval(() => { i += store.fast ? 3 : 1; cap.innerHTML = capHtml(cp, cp.t.slice(0, i)); if (i >= cp.t.length) { clearInterval(typing); typing = null; then(); } }, cp.k === 'voice' ? 52 : 40);
  };
  const ready = () => $('opNext').classList.add('on');
  const showCap = () => { const s = shots[k], cp = s.caps[c]; $('opNext').classList.remove('on'); if (cp.on) cp.on(st.querySelector('.op.on') || st.lastChild); typeCap(cp, ready); };
  const nextShot = () => {
    clearTimeout(autoT); const prev = shots[k]; if (prev && prev.onEnd) prev.onEnd();
    k++; c = 0;
    if (k >= shots.length) return end();
    const s = shots[k];
    if (s.part) { part.textContent = s.part; part.classList.remove('on'); void part.offsetWidth; part.classList.add('on'); }
    const old = st.querySelector('.op.on'); if (old) { old.classList.remove('on'); old.classList.add(prev && prev.fade ? 'out-slow' : 'out'); setTimeout(() => old.remove(), 2200); }
    const el = document.createElement('div'); el.className = 'op'; el.innerHTML = s.html; st.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
    if (s.room) rain(...s.room);
    if (s.on) s.on(el);
    cap.innerHTML = ''; $('opNext').classList.remove('on');
    if (!s.caps.length) { autoT = setTimeout(() => !over && nextShot(), s.hold || 3000); return; }
    later(() => !over && k === shots.indexOf(s) && showCap(), prev && prev.fade ? 1600 : 800);
  };
  const advance = () => {
    const s = shots[k];
    if (typing) { clearInterval(typing); typing = null; cap.innerHTML = capHtml(s.caps[c], s.caps[c].t); ready(); return; }
    if (!s.caps.length) return nextShot();
    if (!cap.innerHTML) return; // caption hasn't started yet
    if (c < s.caps.length - 1) { c++; return showCap(); }
    nextShot();
  };
  $('opening').onclick = e => { if (e.target.id === 'opSkip') return; advance(); };
  $('opSkip').onclick = e => { e.stopPropagation(); ping(); end(); };
  nextShot();
}

// ---------------------------------------------------------------- start or continue the story
function startStory() {
  clearInterval(clipTimer); trainOn = false;
  // saves from the old sample case start over at Chapter 1 (the opening stays watched)
  if (store.game && (store.game.started || []).includes('sample')) store.game = Object.assign(freshGame(), { intro: store.game.intro });
  if (!store.game) store.game = freshGame();
  G = store.game; F = new Set(G.flags);
  while (G.done.includes(chap().id) && S.chapters[G.ch + 1]) G.ch++;
  showMap.panned = 0;
  if (!G.intro) return opening(() => { G.intro = 1; saveG(); hud(true); beginChapter(); });
  hud(true); beginChapter();
}
function beginChapter() {
  const c = chap(); F.add('ch:' + c.id);
  const first = !G.started.includes(c.id);
  if (first) { G.started.push(c.id); if (!c.noCash) G.cash += S.cashPerChapter; (c.gloss || []).forEach(g => F.add('gl:' + g)); }
  saveG();
  const toMap = () => { showMap(); setTimeout(() => { $('stamp').textContent = (c.sub || c.title).toUpperCase(); flashStamp(1600); setTimeout(() => toast(esc(goalOf(c)), 6000), 1500); }, 400); };
  if (c.gather) return gathering(c); // the last chapter is one scene, played from the top each time
  if (!first) return showMap();
  // the briefing: in Doyle's office when the chapter has one, else over the map
  if (c.office) return office(c, toMap);
  showMap(); setTimeout(() => { $('stamp').textContent = (c.sub || c.title).toUpperCase(); flashStamp(1400); setTimeout(() => run(c.intro, () => toast(esc(goalOf(c)), 5000)), 900); }, 400);
}

// ---------------------------------------------------------------- Doyle's office: each chapter's briefing
// The empty office with Doyle seated at his desk. His seated cut-outs share one crop; the forearm line rests on the blotter.
// Sizes are fractions of the 16:9 background (approved by Brian, Dec 22): figure 44.8% of its height, top at 25.3%, centred.
const OFFICE_FACES = ['neutral', 'pleased', 'smug', 'annoyed'], OFFICE_FILE = { smug: 'steepled' }; // Brian calls the steepled pose smug
let officeOn = false;
function layoutOffice() {
  const wrap = $('ofwrap'), w = innerWidth, h = innerHeight, phone = w < 700;
  // phones: sized so Doyle's elbows fit the width, with his desk above the dialogue box
  const cw = phone ? Math.max(w / .34, w) : Math.max(w, h * 16 / 9), chh = cw * 9 / 16;
  wrap.style.width = cw + 'px'; wrap.style.height = chh + 'px'; wrap.style.left = (w - cw) / 2 + 'px';
  wrap.style.top = (phone ? h * .56 - chh * .7 : (h - chh) / 2) + 'px';
}
function officeFace(f) { const i = faceIdx(f, OFFICE_FACES); document.querySelectorAll('#ofdoyle img').forEach((im, k) => im.style.opacity = k === i ? 1 : 0); }
function office(c, done) {
  closeBox(); sceneOff(); hud(false); show('office'); music('interview'); rain(.07, 'in');
  const o = $('office'); o.classList.remove('room', 'done');
  o.querySelector('.obg').src = `${A}bg/${c.office.bg || 'doyle-office'}.webp`; // a chapter can bring its own picture of the office
  $('ofdoyle').innerHTML = OFFICE_FACES.map((f, i) => `<img src="${A}ch/doyle-sit-${OFFICE_FILE[f] || f}.webp" alt="" style="opacity:${i ? 0 : 1}">`).join('');
  $('ofcard').innerHTML = `<b>${esc(c.office.when)}</b><span>${esc(c.office.where)}</span>`;
  layoutOffice(); for (let i = 0; i < 3; i++) setTimeout(clockTick, 300 + i * 1000);
  setTimeout(() => {
    o.classList.add('room'); officeOn = true;
    setTimeout(() => run(c.intro, () => { officeOn = false; o.classList.add('done'); o.classList.remove('room'); setTimeout(() => { hud(true); done(); }, 700); }, 'doyle'), 1500);
  }, 2600);
}
function flashStamp(ms) { $('stamp').classList.add('on'); setTimeout(() => $('stamp').classList.remove('on'), ms || 1500); }

// ---------------------------------------------------------------- map
let mapRaf = 0;
const CASH = '#8fbf6f'; // a muted dollar-bill green for the cash trail; gold on the map stays for the chain
function showMap() {
  if (!G) return;
  sceneOff(); closeBox(); show('map'); music('city-map'); rain(.05); updHud(); setTimeout(nudgeBoard, 600); setTimeout(afterCheck, 700);
  const iw = 1920, ih = 1080, sc = Math.max(innerWidth / iw, innerHeight / ih), fit = Math.min(innerWidth / iw, (innerHeight - 10) / ih);
  const s = innerWidth < 700 ? sc : Math.max(fit, sc * .9);
  const w = iw * s, h = ih * s, mw = $('mapwrap'); mw.style.width = w + 'px'; mw.style.height = h + 'px';
  const open = unlocked();
  // bigger than the screen (phones): the map scrolls, and starts centred on the open places
  const pan = w > innerWidth + 1 || h > innerHeight + 1; $('map').classList.toggle('pan', pan);
  if (pan) {
    const pts = [...open].map(l => LOCS[l].map), cx = pts.reduce((a, p) => a + p[0], 0) / pts.length / 100 * w, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length / 100 * h;
    if (!showMap.panned) { $('map').scrollLeft = cx - innerWidth / 2; $('map').scrollTop = cy - innerHeight / 2; showMap.panned = 1; }
  }
  const mk = $('marks'); mk.innerHTML = '';
  for (const l of LOC_IDS) {
    const L = LOCS[l], b = document.createElement('button'); b.className = 'mk';
    b.style.left = L.map[0] + '%'; b.style.top = L.map[1] + '%';
    if (L.map[1] < 30) b.classList.add('below'); if (L.map[0] > 75) b.classList.add('right'); if (L.map[0] < 22) b.classList.add('left');
    if (!open.has(l)) {
      b.classList.add('fog'); b.disabled = true; b.setAttribute('aria-label', 'A place not on the trail yet');
      b.innerHTML = '<i></i><span>?</span>'; mk.appendChild(b); continue;
    }
    // on the map but its chapter isn't written yet (the end of the last released chapter)
    if (!sceneOf(l)) {
      b.classList.add('soon'); b.innerHTML = `<i></i><span>${esc(L.name)}</span><em class="state s-soon">Coming soon</em><div class="tip"><b>${esc(L.name)}</b><p>${esc(L.blurb)}</p><p class="st">The trail picks up here in the next chapter.</p></div>`;
      b.onclick = () => { ping(); toast('The trail picks up at the ' + esc(L.name) + ' in the next chapter.', 4000); };
      mk.appendChild(b); continue;
    }
    const seen = G.visited.includes(l), td = seen && todo(l), fresh = !seen;
    if (seen && !td) b.classList.add('checked'); if (td) b.classList.add('todo'); if (fresh) b.classList.add('new');
    const s = sceneOf(l), who = s ? (s.cast || []).map(c => nameOf(c.who)).join(' \u00B7 ') : '';
    const st = fresh ? 'Not visited yet' : td ? 'Something left to do here' : 'Checked';
    // the state in plain words under the name: New, More to do, or Done
    const tag = fresh ? '<em class="state s-new">New</em>' : td ? '<em class="state s-todo">More to do</em>' : '<em class="state s-done">\u2713 Done</em>';
    b.innerHTML = `<i></i><span>${esc(L.name)}</span>${tag}<div class="tip"><b>${esc(L.name)}</b><p>${esc(L.blurb)}</p>${who ? `<p class="who">${esc(who)}</p>` : ''}<p class="st">${st}</p></div>`;
    b.onclick = () => { ping(); goScene(l); };
    mk.appendChild(b);
  }
  drawTrail();
}
function drawTrail() {
  const svg = $('trail'), mw = $('mapwrap'), W = mw.clientWidth, H = mw.clientHeight;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  let s = '';
  // in hop order (theft, swap, wash...), so the crypto's route reads start to finish: gold strings for the chain.
  // After the last gold string, the cash legs follow in time order as a dashed green cash trail (cash isn't on the chain):
  // the deli to Pier 9 once hop 6 is proven (Monday 11:30 PM), and the deli to Union Bank once Ms. Hale's report is pinned (Tuesday 9:02 AM).
  const ph = provenHops(), legs = [...ph].sort((a, b) => a - b).filter(h => S.hops[h] && !S.hops[h].cash).map(h => ({ a: S.hops[h].a, b: S.hops[h].b }));
  [...ph].sort((a, b) => a - b).filter(h => S.hops[h] && S.hops[h].cash).forEach(h => legs.push({ a: S.hops[h].a, b: S.hops[h].b, cash: 1 }));
  if (F.has('seen:b_report')) legs.push({ a: 'deli', b: 'bank', cash: 1 });
  legs.forEach((g, i) => {
    const a = LOCS[g.a].map, b = LOCS[g.b].map, x1 = a[0] / 100 * W, y1 = a[1] / 100 * H, x2 = b[0] / 100 * W, y2 = b[1] / 100 * H;
    const mx = (x1 + x2) / 2 + (y2 - y1) * .12, my = (y1 + y2) / 2 - (x2 - x1) * .12;
    let hx = ''; for (let j = 0; j < 60; j++) hx += g.cash ? (j % 3 ? '\u00A0' : '$') : '0123456789abcdef'[Math.floor(Math.random() * 16)];
    s += g.cash ? `<path id="tp${i}" class="cash" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="${CASH}" stroke-width="3" stroke-dasharray="8 6" fill="none" opacity="1" stroke-linecap="round"/>
    <text class="cash"><textPath href="#tp${i}" startOffset="0">${hx}</textPath></text>`
      : `<path id="tp${i}" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#d4a843" stroke-width="2.5" fill="none" opacity=".85" stroke-linecap="round"/>
    <text><textPath href="#tp${i}" startOffset="0">${hx}</textPath></text>`;
  });
  svg.innerHTML = s;
  cancelAnimationFrame(mapRaf);
  // the hex runs along one string at a time: hop 1 finishes, then hop 2 starts where it ended, so you can follow the crypto
  const runs = [...svg.querySelectorAll('path')].map((p, i) => { const tp = svg.querySelectorAll('textPath')[i], txt = tp.parentNode;
    return { tp, txt, len: p.getTotalLength(), tl: txt.getComputedTextLength() || 300 }; });
  const SPEED = 240, GAP = 250, REST = 1200; // px per second, pause between hops, pause before the loop starts over
  runs.forEach(r => { r.ms = (r.len + r.tl) / SPEED * 1000; });
  const cycle = runs.reduce((a, r) => a + r.ms + GAP, 0) + REST;
  const t0 = performance.now();
  const step = now => {
    let t = (now - t0) % cycle;
    runs.forEach(r => {
      const on = t >= 0 && t < r.ms;
      r.txt.style.visibility = on ? 'visible' : 'hidden';
      if (on) r.tp.setAttribute('startOffset', (t / r.ms * (r.len + r.tl) - r.tl).toFixed(1));
      t -= r.ms + GAP;
    });
    if ($('map').classList.contains('on')) mapRaf = requestAnimationFrame(step);
  };
  if (runs.length) mapRaf = requestAnimationFrame(step);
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
function genDepth() { // far at the top, near at the bottom: a gentle sense of room
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#202020'); g.addColorStop(.45, '#4a4a4a'); g.addColorStop(1, '#dcdcdc'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
}
const cam = { cx: .5, cy: .5, tx: .5, ty: .5, px: 0, py: 0, zoom: 1.08, tz: 1.08, blur: 0, tb: 0, dark: 0, td: 0 };
let W = 0, H = 0, sw = 1, shh = 1, mx = 0, my = 0, lastInput = 0, drag = null, interview = false;
function resize() { if (!gl) return; const dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height); layoutOwner(); }
addEventListener('resize', () => { resize(); if ($('office').classList.contains('on')) layoutOffice(); if ($('gather').classList.contains('on')) gLayout(); if ($('map').classList.contains('on')) showMap(); if ($('board').classList.contains('on')) strings(); });
function frameCam() { const Ar = W / H, I = IW / IH; if (Ar < I) { sw = Ar / I; shh = 1; } else { sw = 1; shh = I / Ar; } sw /= cam.zoom; shh /= cam.zoom;
  cam.tx = Math.min(1 - sw / 2 - .01, Math.max(sw / 2 + .01, cam.tx)); cam.ty = Math.min(1 - shh / 2 - .01, Math.max(shh / 2 + .01, cam.ty)); }
function depthAt(u, v) { if (!depthData) return Math.min(1, Math.max(0, .16 + v * .7)); const x = Math.max(0, Math.min(DW - 1, u * DW | 0)), y = Math.max(0, Math.min(DH - 1, v * DH | 0)); return depthData[(y * DW + x) * 4] / 255; }
// each actor moves with the depth of the floor it stands on, so it can't slide against the room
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
function addActor(el, box, foot) { $('actors').appendChild(el); actors.push({ el, u: box[0], v: box[1], w: box[2], h: box[3], du: foot[0], dv: foot[1] }); }
// a chapter that redraws a room (scene.bg) brings cut-outs cut from its own picture: scene.fgSwap maps the usual file to its own
let fgSwap = {};
function addFg(fg, foot) { const [x0, y0, x1, y1] = fg.box, fe = document.createElement('div'); fe.className = 'fg'; fe.innerHTML = `<img src="${A}bg/${fgSwap[fg.src] || fg.src}" alt="">`; addActor(fe, [x0 / 1920, y0 / 1080, (x1 - x0) / 1920, (y1 - y0) / 1080], foot); }
// A place can open on a street view first (scene.street): a background, its own cast and a door to go in.
// It shows until everything out there is done (Bones's find), then the place opens straight inside.
let outside = false;
const streetOf = l => { const s = sceneOf(l); return s && s.street; };
const streetDone = st => (st.cast || []).every(c => !c.tip || G.tipped.includes(c.tip.card));
async function goScene(l, inside) {
  if (!G) return;
  const st0 = streetOf(l); outside = !!(st0 && !inside && !streetDone(st0));
  closeBox(); sceneLoc = l; const L = LOCS[l], s0 = sceneOf(l), s = outside ? st0 : s0;
  if (!G.visited.includes(l)) { G.visited.push(l); saveG(); }
  scene.classList.add('loading'); show('scene'); $('placename').textContent = L.name; $('placename').classList.add('on');
  // scene.rainVol: this chapter's own rain level for the room (0 = none, the casino)
  music(roomMusic()); rain(s && s.rainVol != null ? s.rainVol : L.rain === 2 ? .14 : L.rain === 1 ? .09 : .07, L.rain === 2 ? 'out' : 'in');
  fgSwap = (!outside && s && s.fgSwap) || {};
  $('dock').innerHTML = ''; $('actors').innerHTML = ''; actors = [];
  $('owner').classList.remove('in'); interview = false; cam.tb = 0; cam.td = 0; cam.tz = 1.08;
  try {
    const [bg, dp] = await Promise.all([load(A + 'bg/' + ((s && s.bg) || L.bg) + '.webp'), L.depth && !outside ? load(A + 'bg/laundromat-depth.png') : Promise.resolve(null)]);
    if (sceneLoc !== l || !gl) return;
    tex(0, bg); tex(1, dp || genDepth());
    if (dp) { const c2 = document.createElement('canvas'); DW = c2.width = dp.width; DH = c2.height = dp.height; const x = c2.getContext('2d'); x.drawImage(dp, 0, 0); depthData = x.getImageData(0, 0, DW, DH).data; } else depthData = null;
  } catch (e) { toast('This place could not load. Check your connection.'); }
  resize(); cam.tx = cam.cx = outside ? (s.cx || .5) : L.spot.x > .6 ? .6 : L.spot.x < .4 ? .4 : .5; cam.ty = cam.cy = .5;
  gl && gl.uniform1f(U.rmode, outside ? (s.rain != null ? s.rain : 2) : L.rain || 0);
  if (outside) rain(.14, 'out');
  (s ? s.cast || [] : []).forEach(c => placeCast(l, c));
  if (outside && s.door) placeSpot(s.door, 'Go inside', () => goScene(l, true));
  dock();
  cancelAnimationFrame(sceneRaf); sceneRaf = requestAnimationFrame(loop);
  // fade in once the people are loaded too, so nobody pops in after the room
  await Promise.all([...$('actors').querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 2500); })));
  if (sceneLoc === l) requestAnimationFrame(() => requestAnimationFrame(() => scene.classList.remove('loading')));
  if (!s) setTimeout(() => sceneLoc === l && toast('Nobody here yet. The trail will bring you back.'), 600);
}
// a tap spot over something painted into the background (a door, or someone baked into the room): box = [x0, y0, x1, y1] as fractions
function placeSpot(box, tag, f, who) {
  const b = document.createElement('button'); b.className = 'actor spot'; if (who) b.dataset.who = who;
  b.setAttribute('aria-label', tag); b.innerHTML = `<p class="tag">${esc(tag)}</p>`;
  b.onclick = e => { e.stopPropagation(); ping(); f(); };
  addActor(b, [box[0], box[1], box[2] - box[0], box[3] - box[1]], [(box[0] + box[2]) / 2, Math.min(.98, box[3])]);
}
// one cast member into the room: main characters behind their counter (or standing full height), informants at their spot
function placeCast(l, c) {
  if (c.baked) return placeSpot(c.baked, nameOf(c.who), () => talk(c.who), c.who);
  const L = LOCS[l], who = c.who, b = document.createElement('button');
  b.className = 'actor'; b.dataset.who = who; b.setAttribute('aria-label', (INF[who] ? '' : 'Talk to ') + nameOf(who));
  if (INF[who]) {
    const I = INF[who], P = c.at || (L.infAt && L.infAt[who]) || L.inf, hh = P.img ? P.h : P.h * I.sc, iw = hh * (P.img ? P.ar : I.w / 1100) * (IH / IW);
    b.innerHTML = `<img src="${A}inf/${P.img || who + '-scene'}.webp" alt=""><p class="tag">${esc(I.name)}</p>`;
    b.onclick = e => { e.stopPropagation(); ping(); tipTalk(c); };
    addActor(b, [P.x - iw / 2, P.y - hh, iw, hh], [P.x, Math.min(.98, P.y)]);
    if (P.fg) addFg(P.fg, [P.x, Math.min(.98, P.y)]);
    return;
  }
  const R = CH[who], sp = c.at || L.spot, Fu = c.full || (L.full && L.full[who]), vis = Fu ? 1 : (c.vis || L.vis || .74), hv = sp.h / vis, wu = hv * ((Fu ? Fu.w : R.w) / 1100) * (IH / IW);
  b.classList.add('res'); if (Fu) b.classList.add('full'); if (L.sharp && !c.at) b.classList.add('sharp');
  b.innerHTML = `<img src="${A}ch/${Fu ? Fu.img : who + '-neutral'}.webp" alt=""><p class="tag">${esc(R.name)}</p>`;
  if (!Fu) b.style.clipPath = `inset(-60px -300px ${(1 - vis) * 100}% -300px)`;
  b.onclick = e => { e.stopPropagation(); ping(); talk(who); };
  addActor(b, [sp.x - wu / 2, sp.y - sp.h, wu, hv], [sp.x, sp.y]);
  if (L.fg && !c.at) {
    addFg(L.fg, [sp.x, sp.y]);
    // the cut-out in front (cage bars, a teller window) would hide the name tag: draw the tag again on top of it
    const t = document.createElement('div'); t.className = 'actor tagonly'; t.innerHTML = `<p class="tag">${esc(R.name)}</p>`;
    b.querySelector('.tag').style.visibility = 'hidden'; addActor(t, [sp.x - wu / 2, sp.y - sp.h, wu, hv], [sp.x, sp.y]);
  }
}
function dock() {
  const l = sceneLoc, d = $('dock'); d.innerHTML = ''; const s = outside ? streetOf(l) : sceneOf(l);
  const btn = (t, sub, f, done) => { const b = document.createElement('button'); b.innerHTML = `${t}<small>${sub}</small>`; if (done) b.classList.add('done'); b.onclick = e => { e.stopPropagation(); ping(); f(); }; d.appendChild(b); return b; };
  if (outside) {
    (s.cast || []).forEach(c => { if (INF[c.who]) { const done = G.tipped.includes(c.tip && c.tip.card); btn(c.who === 'bones' ? 'Pet Bones' : 'Tip ' + INF[c.who].name, done ? 'Done' : c.tip && c.tip.price ? money(c.tip.price) : 'Free', () => tipTalk(c), done); } });
    btn('Go inside', '', () => goScene(l, true)); btn('Back to the map', '', showMap); return;
  }
  viewers(l).forEach(v => { const seen = G.opened.includes(l + ':' + v.k); btn(v.k === 'chain' ? 'Check the chain' : v.btn || 'Check the books', seen ? 'Read' : 'New', () => viewer(l, v), seen); });
  (s ? s.cast || [] : []).forEach(c => {
    if (INF[c.who]) { const tp = c.tip || {}, base = G.tipped.includes(tp.card), done = base && (!tp.more || G.tipped.includes(tp.more.card));
      btn(c.who === 'bones' ? 'Pet Bones' : tp.label || 'Tip ' + INF[c.who].name, done ? 'Done' : base ? money(tp.more.price) + ' more' : tp.price ? money(tp.price) + (tp.more ? ' or ' + money(tp.price + tp.more.price) : '') : 'Free', () => tipTalk(c), done); return; }
    const left = topicsFor(l, c.who).some(t => !G.asked.includes(t.id));
    btn('Talk to ' + shortOf(c.who), left ? (G.asked.some(a => topicsFor(l, c.who).some(t => t.id === a)) ? 'New question' : 'New') : 'Talk again', () => talk(c.who), !left);
  });
  btn('Back to the map', '', showMap);
}
function sceneOff() { cancelAnimationFrame(sceneRaf); sceneLoc = null; }
let t0 = performance.now(), flick = 1, nextFlick = 0;
function loop(now) {
  if (!sceneLoc || !gl) return;
  const t = (now - t0) / 1000, k = .06, dep = depthOn();
  const idle = now - lastInput > 2500; const ix = idle ? Math.sin(t * .35) * .25 : mx, iy = idle ? Math.sin(t * .27) * .12 : my;
  cam.zoom += (cam.tz - cam.zoom) * k; frameCam(); cam.cx += (cam.tx - cam.cx) * k; cam.cy += (cam.ty - cam.cy) * k;
  const ps = !dep ? 0 : interview ? .0012 : .003; cam.px += (-ix * ps - cam.px) * k; cam.py += (-iy * ps * .6 - cam.py) * k;
  cam.blur += (cam.tb - cam.blur) * .05; cam.dark += (cam.td - cam.dark) * .05;
  if (now > nextFlick) { flick = Math.random() < .25 ? .4 + Math.random() * .3 : 1; nextFlick = now + (flick < 1 ? 40 + Math.random() * 90 : 400 + Math.random() * 3000); }
  gl.uniform2f(U.c, cam.cx, cam.cy); gl.uniform2f(U.s, sw, shh); gl.uniform2f(U.par, cam.px, cam.py); gl.uniform1f(U.t, t); gl.uniform1f(U.blur, cam.blur); gl.uniform1f(U.dark, cam.dark); gl.uniform1f(U.flick, flick);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  for (const a of actors) { place(a.el, a.u, a.v, a.w, a.h, a.du, a.dv); a.el.style.opacity = interview ? 0 : 1; }
  $('owner').style.transform = dep ? `translate(${ix * -4}px,${iy * -1.5}px)` : '';
  sceneRaf = requestAnimationFrame(loop);
}
// interview portrait. Faces are named (neutral, nervous, smug, ashamed...); a line picks one by name or by place in the list.
let ownerAR = .68, faceList = [];
const facesOf = who => { const R = CH[who] || {}; return R.faces || ['neutral', R.second || 'nervous', R.third || 'smug']; };
const faceIdx = (f, list) => typeof f === 'string' ? Math.max(0, list.indexOf(f)) : (f || 0);
function layoutOwner() { const o = $('owner'); const h = W < 700 ? Math.min(H * .7, W * 1.3) : H * .92; const w = h * ownerAR; o.style.height = h + 'px'; o.style.width = w + 'px'; o.style.left = (W < 700 ? (W - w) / 2 : Math.min(W * .55, W - w - 10)) + 'px'; }
function ownerShow(srcs, ar) {
  ownerAR = ar; const b = $('owner').querySelector('.body'); b.innerHTML = '';
  srcs.forEach((s, i) => { const im = document.createElement('img'); im.src = s; im.alt = ''; im.style.opacity = i ? 0 : 1; im.dataset.f = i; b.appendChild(im); });
  layoutOwner(); $('owner').classList.add('in'); scene.classList.add('talking'); interview = true; cam.tz = 1.2; cam.tb = 1; cam.td = .3;
}
function face(f) { const i = faceIdx(f, faceList); $('owner').querySelectorAll('img').forEach(im => im.style.opacity = +im.dataset.f === i ? 1 : 0); }
function ownerHide() { $('owner').classList.remove('in'); scene.classList.remove('talking'); interview = false; cam.tz = 1.08; cam.tb = 0; cam.td = 0; if (sceneLoc) music(roomMusic()); }
// a room can have its own track while you look around (scene.music, e.g. the casino); talks always switch to the interview track
const roomMusic = () => { const s = sceneLoc && !outside && sceneOf(sceneLoc); return (s && s.music) || 'city-map'; };

// ---------------------------------------------------------------- dialogue
let typer = null;
function closeBox() { $('box').classList.remove('on'); clearInterval(typer); clearDecode(); }
// the gold evidence line from a caught lie: up through the confession, gone the moment anything else happens
function clearDecode() { $('decode').classList.remove('on'); }
// one line in the box. opt: { pic: caller portrait key, wobble, ray: thought, pitch }
function say(who, text, choices, after, opt) {
  opt = opt || {};
  const box = $('box'); box.classList.add('on'); $('who').textContent = who; $('bnote').classList.remove('on');
  const pic = $('pic'), pk = opt.pic && CH[opt.pic] && FACE[opt.pic] && !interview ? opt.pic : null; pic.classList.toggle('on', !!pk); box.classList.toggle('haspic', !!pk);
  if (pk) { pic.style.backgroundImage = `url(${A}ch/${pk}-${faceFile(pk, opt.picF)}.webp)`; pic.style.backgroundPosition = facePos(pk); }
  const bh = $('bhop'); bh.innerHTML = opt.hop ? miniHop(opt.hop, opt.held) : ''; bh.classList.toggle('on', !!opt.hop);
  const line = $('line'), ch = $('choices'), th = $('thought'); ch.innerHTML = ''; th.innerHTML = ''; th.classList.remove('on');
  clearInterval(typer); let i = 0; const plain = text; line.innerHTML = '';
  const p = opt.pitch || 240;
  const finish = () => { clearInterval(typer); typer = null; line.innerHTML = plain; thought(); showChoices(); };
  const thought = () => {
    if (!opt.ray) return;
    th.innerHTML = `<span>${esc(opt.ray)}</span>${opt.nopin ? '' : '<button class="pinbtn">Note it</button>'}`; th.classList.add('on'); pencil();
    const pb = th.querySelector('button'), id = 'note:' + opt.ray; if (!pb) return;
    if (G && G.cards.includes(id)) { pb.disabled = true; pb.textContent = 'Noted'; }
    pb.onclick = e => { e.stopPropagation(); pinNote(opt.ray); pb.disabled = true; pb.textContent = 'Noted'; };
  };
  const showChoices = () => {
    ch.innerHTML = '';
    const list = choices && choices.length ? choices : [{ t: 'Continue', f: () => after && after() }];
    list.forEach(c => { const b = document.createElement('button'); b.innerHTML = c.t; if (c.ev) b.className = 'ev'; if (c.dim) b.classList.add('dim'); if (c.dis) b.disabled = true;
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
// a face in the small portrait: the line's named face (any file the character has), else by number from their face list
const faceFile = (w, f) => typeof f === 'string' ? f : facesOf(w)[f || 0] || 'neutral';
// the background position that puts a face in a small square portrait (background-size 210%)
const facePos = w => { const [fx, fy] = FACE[w] || [.47, .11], hh = 2.1 * 1100 / CH[w].w; return `${(2.1 * fx - .5) / 1.1 * 100}% ${((fy + .075) * hh - .5) / (hh - 1) * 100}%`; };
function stutter(s) { const w = s.split(' '); const k = w.findIndex(x => /^[A-Za-z]/.test(x)); if (k >= 0) w[k] = w[k][0] + '-' + w[k]; return w.join(' '); }
// play a list of lines one after another. Lines may switch faces, pin cards, set flags, and carry Ray's thoughts.
function run(lines, done, speaker) {
  let k = 0;
  const next = () => {
    if (k >= lines.length) { saveG(); return done && done(); }
    const L = lines[k++], who = L.who || speaker;
    if (who !== 'ray') { if (officeOn) officeFace(L.f); else if (interview) face(L.f); }
    let ray = L.ray;
    if (L.stmt) { pinCard(L.stmt, true); const sc = card(L.stmt);
      // a lie pinned before the record that beats it: Ray says where to look
      if (sc.hint && !F.has('caught:' + L.stmt) && !sc.lie.contra.some(onBoard)) ray = ray || sc.hint; }
    if (L.card) pinCard(L.card);
    (L.set || []).forEach(f => F.add(f));
    say(nameOf(who), L.nerv ? stutter(L.t) : L.t, null, next, { pic: officeOn || who === 'ray' ? null : who, wobble: L.nerv, ray, pitch: CH[who] && CH[who].pitch });
  };
  next();
}
function pinNote(text) {
  const id = 'note:' + text;
  if (G.cards.includes(id)) return;
  G.cards.push(id); saveG(); pencil(); toast('Saved to Ray’s notebook, on the case board.');
}

// ---------------------------------------------------------------- the chain and the books
function walletHtml(w, here) {
  const W = wallet(w); if (!W) return esc(w);
  const also = alsoAt(w, here);
  return `<span class="wn">${esc(W.n)}</span> <b data-roll="${short(W.a)}">${short(W.a)}</b>${also ? ` <span class="seen">also at ${esc(also)}</span>` : ''}`;
}
// a wallet you've seen at another place
function alsoAt(w, here) {
  const at = new Set();
  G.cards.forEach(id => { const c = card(id); if (c && c.kind === 'chain' && (c.from === w || c.to === w)) at.add(c.loc); });
  if (at.size < 2) return '';
  at.delete(here);
  return [...at].map(l => LOCS[l].name).join(', ');
}
// a short name for a record, for the line on a gold hop card that says what it ties together
function shortName(id) {
  const c = card(id); if (!c) return '';
  if (c.kind === 'chain') return `chain ${c.amt}`;
  if (c.kind === 'books') return c.book ? c.book.toLowerCase() : 'the books';
  if (c.kind === 'stmt') return nameOf(c.who) + '\u2019s statement';
  if (c.kind === 'tip') return nameOf(c.who) + '\u2019s tip';
  if (c.kind === 'fact') return shortOf(c.who) + '\u2019s admission';
  return 'a note';
}
function cardBody(id) {
  if (id.startsWith('note:')) return `<span class="k">Ray’s thought</span>${esc(id.slice(5))}`;
  if (id.startsWith('hop:')) { const p = G.proven.find(x => x.hop === +id.slice(4)), hp = S.hops[p.hop], pr = S.proofs.find(x => x.hop === p.hop);
    const subs = [p.a, p.b, ...((pr && pr.with) || [])].filter(onBoard);
    return `<svg class="tie" viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M9,2 Q50,14 91,2"/></svg><span class="k">${esc(hp.label)} · proven</span><span class="tied">${subs.length} records tied in gold string: ${subs.map(x => esc(shortName(x))).join(' + ')}</span>${esc(pr ? pr.why : '')}${hopOpen.has(id) ? subs.map(x => `<div class="sub">${cardBody(x)}</div>`).join('<i class="knot"></i>') + '<small>Tap to fold</small>' : `<small>Tap to see the ${subs.length} tied records</small>`}`; }
  if (id.startsWith('folder:')) { const c = S.chapters.find(x => x.id === id.slice(7)), inside = G.cards.filter(x => BL.alias[x] === id);
    const inHop = new Set(); G.proven.filter(p => (c.hops || []).includes(p.hop)).forEach(p => { const pr = S.proofs.find(q => q.hop === p.hop); [p.a, p.b, ...((pr && pr.with) || [])].forEach(x => inHop.add(x)); });
    const subs = [...(c.hops || []).filter(h => provenHops().has(h)).map(h => 'hop:' + h), ...inside.filter(x => !inHop.has(x))];
    return `<span class="k">${esc(c.title)} · ${esc(c.sub || '')} · closed</span>${inside.length} cards from this chapter.${hopOpen.has(id) ? subs.map(x => `<div class="sub">${x.startsWith('hop:') ? `<span class="k">${esc(S.hops[+x.slice(4)].label)} · proven</span>${esc((S.proofs.find(q => q.hop === +x.slice(4)) || {}).why || '')}` : cardBody(x)}</div>`).join('') + '<small>Tap to fold</small>' : '<small>Tap to open</small>'}`; }
  const c = card(id);
  if (c.kind === 'chain') return `<span class="k">Chain \u00B7 ${esc(LOCS[c.loc].name)}</span>${esc(c.t)} \u00B7 <u>${esc(c.amt)}</u><br>${walletHtml(c.from, c.loc)} \u2192 ${walletHtml(c.to, c.loc)}${c.note ? `<br><em>${esc(c.note)}</em>` : ''}`;
  if (c.kind === 'books') return `<span class="k">Books \u00B7 ${esc(LOCS[c.loc].name)} \u00B7 ${esc(c.book)}</span>${esc(c.t)}<br>${esc(c.text)}`;
  if (c.kind === 'stmt') { const caught = F.has('caught:' + id);
    if (!caught) return `<span class="k">${esc(nameOf(c.who))} says</span>\u201C${esc(c.text)}\u201D`;
    // a caught lie: struck through, with what they admitted underneath
    const folded = (c.lie.fold || []).filter(onBoard).map(f => `<span class="adm">${esc(card(f).text)}</span>`).join('');
    return `<span class="k">${esc(nameOf(c.who))} said \u00B7 lie caught</span><s>\u201C${esc(c.text)}\u201D</s><span class="adm"><i>Admits:</i> ${esc(c.lie.admit || '')}</span>${folded}`; }
  if (c.kind === 'fact') return `<span class="k">${esc(nameOf(c.who))} ${esc(c.verb || 'admits')}</span>${esc(c.text)}`;
  if (c.kind === 'tip') return `<span class="k">${esc(nameOf(c.who))} \u00B7 tip</span>${esc(c.text)}${INF[c.who] ? `<small>${esc(INF[c.who].quirk)}</small>` : ''}`;
  return esc(c.text || '');
}
function viewer(l, v) {
  const key = l + ':' + v.k, fresh = !G.opened.includes(key);
  if (fresh) { G.opened.push(key); }
  let pinned = 0; v.cards.forEach(id => { if (pinCard(id, true)) pinned++; });
  saveG(); paperSfx();
  const p = $('pin');
  p.innerHTML = `<h2>${esc(LOCS[l].name)} \u00B7 ${esc(v.name)}</h2>
    <p class="muted">${pinned ? 'Pinned to your case board.' : 'Already on your case board.'} ${v.k === 'chain' ? 'The chain never lies, but it has gaps.' : 'Cash and phone calls aren’t on the chain. These are the house’s own records.'}</p>
    ${v.cards.map(id => `<div class="slip ${v.kind || v.k}">${cardBody(id)}</div>${card(id).ray ? `<p class="think" data-n="${esc(card(id).ray)}"><span>${esc(card(id).ray)}</span><button class="pinbtn">${G.cards.includes('note:' + card(id).ray) ? 'Noted' : 'Note it'}</button></p>` : ''}`).join('')}
    <div class="row"><button id="pOk" class="gold">Back to the scene</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
  p.querySelectorAll('.think').forEach(t => { const b = t.querySelector('button'); if (b.textContent === 'Noted') b.disabled = true; b.onclick = () => { pinNote(t.dataset.n); b.disabled = true; b.textContent = 'Noted'; }; });
  if (v.cards.some(id => card(id).ray)) pencil();
  $('pOk').onclick = () => { $('panel').classList.remove('on'); dock(); updHud(); nudgeBoard(); };
}

// ---------------------------------------------------------------- interviews
let talking = null;
function talk(who) {
  const l = sceneLoc, s = sceneOf(l), T = s && s.talk && s.talk[who]; if (!T) return;
  const R = CH[who]; talking = who;
  faceList = facesOf(who); ownerShow(faceList.map(f => `${A}ch/${who}-${f}.webp`), R.w / 1100); music('interview');
  const gk = 'greet:' + l + ':' + who + (G.ch ? ':' + chap().id : ''), met = G.asked.includes(gk);
  setTimeout(() => { if (!met) { G.asked.push(gk); run(T.greet || [], () => menu(who), who); } else menu(who); }, 500);
}
function menu(who) {
  clearDecode();
  const l = sceneLoc, s = sceneOf(l), T = s.talk[who];
  face(0);
  const ts = topicsFor(l, who), fresh = ts.filter(t => !G.asked.includes(t.id)), old = ts.filter(t => G.asked.includes(t.id));
  const list = fresh.map(t => ({ t: t.q, f: () => ask(who, t) }));
  old.forEach(t => list.push({ t: t.q + ' <small>(asked)</small>', dim: 1, f: () => ask(who, t) }));
  if (G.cards.some(id => card(id) && (card(id).kind === 'chain' || card(id).kind === 'books'))) list.push({ t: 'Show a transaction or record\u2026', ev: 1, f: () => present(who) });
  list.push({ t: 'Thank them and leave', f: endTalk });
  // before the first question they wait for it; after that they ask if there's more
  const any = ts.some(t => G.asked.includes(t.id));
  say(R(who), !any ? (T.open || 'What do you want to know?') : fresh.length ? 'Something else?' : 'That’s all I’ve got.', list, null, { pitch: CH[who].pitch });
  function R(w) { return nameOf(w); }
}
function ask(who, t) {
  if (!G.asked.includes(t.id)) G.asked.push(t.id);
  run(t.lines, () => menu(who), who);
}
function present(who) {
  // records packed away in a closed chapter's folder stay off this list, so it only shows what's in play
  const packed = boardLayout().alias, ev = G.cards.filter(id => card(id) && (card(id).kind === 'chain' || card(id).kind === 'books') && !String(packed[id] || '').startsWith('folder:'));
  const opts = ev.map(id => ({ t: `<span class="slip">${cardBody(id)}</span>`, ev: 1, f: () => challenge(who, id) }));
  opts.push({ t: 'Never mind', f: () => menu(who) });
  say('Show them proof', 'Which transaction or record proves them wrong?', opts, null);
}
// a statement of theirs on your board that this card contradicts
function contradicted(who, evId) {
  return G.cards.find(id => { const c = card(id); return c && c.kind === 'stmt' && c.who === who && c.lie && !F.has('caught:' + id) && c.lie.contra.includes(evId); });
}
function challenge(who, evId, fromBoard) {
  const st = contradicted(who, evId);
  if (st) return caught(st, evId, fromBoard);
  const s = sceneOf(sceneLoc), T = s && s.talk && s.talk[who];
  if (interview) face(T && T.shrugFace != null ? T.shrugFace : 2);
  const shrug = (T && T.shrug) || 'So? That doesn’t change what I told you.';
  if (fromBoard) { toast(`${esc(shortOf(who))} would just shrug at that. It doesn’t touch what they said.`); return; }
  say(nameOf(who), shrug, null, () => menu(who), { pitch: CH[who].pitch });
}
async function caught(stId, evId, fromBoard) {
  if (F.has('caught:' + stId)) return; // a double tap must not catch the same lie twice
  const st = card(stId); F.add('caught:' + stId); saveG();
  sting('sting-short', .55); if (interview) face(st.lie.face || 1);
  $('stamp').textContent = 'LIE CAUGHT'; flashStamp(1500);
  const e = card(evId), dc = $('decode'); dc.innerHTML = ''; const sp = document.createElement('div'); dc.appendChild(sp); dc.classList.add('on');
  roll(sp, e.kind === 'chain' ? `${e.t} \u00B7 ${e.amt} \u00B7 ${LOCS[e.loc].name}` : `${e.book} \u00B7 ${e.t} \u00B7 ${e.text}`, 900);
  // the evidence stays up through the whole confession, so there's time to read it
  (st.lie.set || []).forEach(f => F.add(f)); (st.lie.cards || []).forEach(id => pinCard(id, true));
  if (fromBoard) renderBoard();
  await sleep(1300);
  const back = () => { dc.classList.remove('on'); updHud(); if (fromBoard) { renderBoard(); toast('New questions open up. Go talk to ' + esc(shortOf(st.who)) + ' again.'); } else menu(st.who); };
  run(st.lie.confess, back, st.who);
}
function endTalk() { clearDecode(); talking = null; ownerHide(); dock(); updHud(); nudgeBoard(); }

// ---------------------------------------------------------------- informants and Doyle
function tipTalk(c) {
  const id = c.who, I = INF[id], tp = c.tip || {}, l = sceneLoc;
  ownerShow([`${A}inf/${id}-closeup.webp`], I.cw / 1100);
  const M = tp.more, base = G.tipped.includes(tp.card);
  if (base && (!M || G.tipped.includes(M.card))) return say(I.name, id === 'bones' ? 'Bones thumps his tail. That was his one find this chapter.' : 'Already told you what I know.', [{ t: 'Leave', f: endTip }]);
  if (!tp.price) { // Bones, or anyone free. line: what he does (shown first), ray: Ray's thought on the find
    G.tipped.push(tp.card); pinCard(tp.card, true); saveG();
    const find = () => { say(I.name, card(tp.card).text, [{ t: id === 'bones' ? 'Good boy' : 'Thanks', f: endTip }], null, { ray: tp.ray }); toast('Pinned to your board.'); };
    if (tp.say) return say(nameOf('ray'), esc(tp.say), null, find);
    return tp.line ? say(I.name, `<i>${esc(tp.line)}</i>`, null, find) : find();
  }
  // pay for the tip; an informant with a second price (Eddie) says which half is true for the extra
  const buy = (cost, ids) => () => { G.cash -= cost; ids.forEach(c => { G.tipped.push(c); pinCard(c, true); }); updHud(); saveG();
    const lines = ids.map(c => card(c).text), rays = ids.map(c => card(c).ray); const next = () => lines.length ? say(I.name, lines.shift(), lines.length ? null : [{ t: 'Leave', f: endTip }], next, { ray: rays.shift() }) : endTip(); next(); toast('Pinned to your board.'); };
  const opt = (t, cost, ids) => ({ t: `${t}${G.cash < cost ? ' (not enough cash)' : ''}`, dis: G.cash < cost, f: buy(cost, ids) });
  const ch = base ? [opt(`Pay ${money(M.price)} more: ${esc(M.ask || 'which half is true?')}`, M.price, [M.card])]
    : [opt(`${esc(tp.buy || 'Pay')} (${money(tp.price)})`, tp.price, [tp.card])].concat(M ? [opt(`Pay ${money(tp.price + M.price)}: ${esc(M.ask || 'and which half is true')}`, tp.price + M.price, [tp.card, M.card])] : []);
  ch.push({ t: 'Not now', f: endTip });
  if (base) return say(I.name, 'Back for the rest? It’ll cost you.', ch);
  say(I.name, `${tp.open ? esc(tp.open) : ['For a little something, I’ll tell you what I saw.', 'Information ain’t free, pal.', 'You buying?'][id.length % 3]} <i>(${esc(I.quirk)})</i>`, ch);
  void l;
}
function endTip() { ownerHide(); dock(); }
function askDoyle() {
  const c = chap(); closeBox();
  if (G.doyle.includes(c.id) || !c.doyle) return say(nameOf('doyle'), 'I already leaned on my guy this week. Work the chain, Ray.', null, null, { pic: 'doyle', pitch: CH.doyle.pitch });
  G.doyle.push(c.id); saveG(); updHud();
  run(c.doyle.lines, () => { pinCard(c.doyle.card, true); say(nameOf('doyle'), card(c.doyle.card).text, null, () => toast('Pinned to your board.'), { pic: 'doyle', pitch: CH.doyle.pitch }); }, 'doyle');
}

// ---------------------------------------------------------------- mid-chapter turns (chapter.after)
// Once a hop is proven and the board is closed (never mid-drag): a new record is pinned, Ray phones Doyle on the
// code-drawn phone from the opening, and new places show on the map as NEW.
const afterDue = () => { const c = chap(), h = Object.keys(c.after || {}).find(x => provenHops().has(+x) && !F.has('after:' + x)); return h == null ? null : +h; };
let afterOn = false;
function afterCheck() {
  if (!G || afterOn || $('board').classList.contains('on') || $('panel').classList.contains('on')) return false;
  const h = afterDue(); if (h == null) return false;
  afterOn = true; const T = chap().after[h], cd = T.card && card(T.card);
  closeBox(); clearDecode(); talking = null; if (interview) ownerHide();
  const call = () => phoneCall(T.call, T.lines, () => {
    F.add('after:' + h); afterOn = false; saveG(); updHud();
    if ($('map').classList.contains('on')) showMap(); else if (sceneLoc) dock();
    setTimeout(() => toast(esc(goalOf(chap())), 6000), 300);
  });
  if (!cd) { call(); return true; } // no new record this time: straight to the phone
  pinCard(T.card, true); pinSfx();
  const p = $('pin');
  p.innerHTML = `<h2>${esc(T.head || 'New on your board')}</h2><p class="muted">Pinned to your case board.</p><div class="slip ${cd.kind}">${cardBody(T.card)}</div>
    ${cd.ray ? `<p class="think" data-n="${esc(cd.ray)}"><span>${esc(cd.ray)}</span><button class="pinbtn">${G.cards.includes('note:' + cd.ray) ? 'Noted' : 'Note it'}</button></p>` : ''}
    <div class="row"><button id="pOk" class="gold">${esc(T.go || 'Continue')}</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p); if (cd.ray) pencil();
  p.querySelectorAll('.think').forEach(t => { const b = t.querySelector('button'); if (b.textContent === 'Noted') b.disabled = true; b.onclick = () => { pinNote(t.dataset.n); b.disabled = true; b.textContent = 'Noted'; }; });
  $('pOk').onclick = () => { ping(); $('panel').classList.remove('on'); call(); };
  return true;
}
// Ray on the phone: the handset shows who he's calling, the lines play in the dialogue box with the caller's small portrait
function phoneCall(who, lines, done) {
  const el = $('call'), pk = FACE[who], hh = 2.1 * 1100 / CH[who].w;
  const pos = pk ? `${(2.1 * pk[0] - .5) / 1.1 * 100}% ${((pk[1] + .075) * hh - .5) / (hh - 1) * 100}%` : '50% 20%';
  el.innerHTML = `<div class="alert"><div class="ph"><s class="spk"></s><div class="cav" style="background-image:url(${A}ch/${who}-neutral.webp);background-position:${pos}"></div><b>${esc(nameOf(who))}</b><u class="cst">Calling\u2026</u></div></div>`;
  el.classList.add('on'); cam.td = .45;
  requestAnimationFrame(() => requestAnimationFrame(() => el.querySelector('.alert').classList.add('on')));
  let secs = 0, clock = null;
  setTimeout(() => {
    const st = el.querySelector('.cst'), tickc = () => { st.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`; secs++; };
    tickc(); clock = setInterval(tickc, 1000);
    run(lines, () => { clearInterval(clock); st.textContent = 'Call ended'; closeBox();
      setTimeout(() => { el.querySelector('.alert').classList.remove('on'); el.classList.remove('on'); cam.td = 0; done(); }, 900); }, who);
  }, 1600);
}

// ---------------------------------------------------------------- case board
// Cards sit where you drag them. Drop a card on another: a statement on a transaction or record is a challenge,
// two pieces of evidence pin a theory in white string, and a proof in the story data turns it gold.
let bSel = null, glossOn = null;
function board() {
  clearDecode();
  $('board').classList.add('on'); bSel = null; glossOn = null;
  if ((G.lanes || 0) < 2) { G.pos = {}; G.lanes = 2; } // saves with cards dragged by hand: everything goes back into its lane once
  G.theory = G.theory.filter(k => S.proofs.some(p => proofPairs(p).some(([x, y]) => pairKey(x, y) === k))); // only real links keep a string // saves from before the lanes: cards dragged by hand go back into their lanes once
  renderBoard(); calcMsg();
  // a white string the player already tied between the right two cards turns gold
  // as soon as the witness in the way is dealt with: no need to tie it twice
  const p = readyProof(), tied = p && proofPairs(p).find(([a, b]) => G.theory.includes(pairKey(a, b)));
  if (tied) setTimeout(() => combine(tied[0], tied[1]), 700);
  // a proof is ready but not tied yet: its two records glow for a moment, so they're easy to find among everything else
  else if (p) { const pair = proofPairs(p).find(([a, b]) => onBoard(a) && onBoard(b)), cv = $('bcanvas');
    if (pair) setTimeout(() => { const els = pair.map(id => cv.querySelector(`[data-id="${CSS.escape(vis(id))}"]`)).filter(Boolean); if (!els.length) return;
      els.forEach(el => { el.classList.add('hintglow'); setTimeout(() => el.classList.remove('hintglow'), 4500); });
      // scroll so both are in view (they can sit lanes apart)
      const w = $('bwrap'), l = Math.min(...els.map(e => e.offsetLeft)), r = Math.max(...els.map(e => e.offsetLeft + e.offsetWidth)), t = Math.min(...els.map(e => e.offsetTop)), b = Math.max(...els.map(e => e.offsetTop + e.offsetHeight));
      const fit = r - l <= w.clientWidth, e0 = els[0]; // too far apart for the screen (phones): show the first one
      w.scrollTo({ left: fit ? (l + r) / 2 - w.clientWidth / 2 : e0.offsetLeft - 20, top: Math.max(0, (t + b) / 2 - w.clientHeight / 2), behavior: 'smooth' }); }, 500); }
  // the chapter's last step happened away from the board (chapter.need): the close button waits here
  else if (chapterReady()) { $('bcalc').innerHTML = `Everything this chapter needs is on the board. <button class="gold" id="bFinish">Close the chapter \u25B8</button>`; $('bFinish').onclick = () => { ping(); checkChapter(); }; }
}
// the board sorts cards into lanes by type, so it's clear what ties to what:
// chain records and books tie together, and what someone said drops onto a record to catch a lie
const LANES = [
  { k: 'closed', name: 'Closed chapters', hint: 'Tap to open' },
  { k: 'chain', name: 'On the chain', hint: 'Ties to its matching record' },
  { k: 'books', name: 'Books & tickets', hint: 'Ties to a chain record' },
  { k: 'said', name: 'What people said', hint: 'Drop on the record that breaks it' },
  { k: 'tips', name: 'Tips', hint: 'Leads only. Nothing to tie' }];
function colOf(id) {
  if (id.startsWith('folder:')) return 'closed';
  if (id.startsWith('hop:')) return 'chain';
  const k = card(id).kind;
  return k === 'chain' ? 'chain' : k === 'books' ? 'books' : k === 'tip' ? 'tips' : 'said';
}
// which chapter a card comes from (its place in the story data), so each lane can put this chapter's cards first
let CARD_CH = null;
function chOfCard(id) {
  if (!CARD_CH) { CARD_CH = {}; const ids = Object.keys(S.cards);
    // the first chapter whose data names the card; cards handed over in a confession (lie.cards) go with their statement
    S.chapters.forEach((c, ci) => { const t = JSON.stringify(c); ids.forEach(x => { if (CARD_CH[x] == null && t.includes('"' + x + '"')) CARD_CH[x] = ci; }); });
    ids.forEach(x => { const c = S.cards[x]; if (c.lie && CARD_CH[x] != null) [...(c.lie.cards || []), ...(c.lie.fold || [])].forEach(y => { if (CARD_CH[y] == null) CARD_CH[y] = CARD_CH[x]; }); }); }
  if (id.startsWith('hop:')) { const h = +id.slice(4); return S.chapters.findIndex(c => (c.hops || []).includes(h)); }
  return CARD_CH[id] != null ? CARD_CH[id] : -1;
}
let boardRO = null;
// lanes, top to bottom with even gaps; a lane whose cards outgrow the board's height wraps into another column,
// so the laptop board needs no scrolling. Every card has its place in its lane: drags always come back.
function flowBoard(cols, list, els) {
  const cv = $('bcanvas'), phone = innerWidth < 700, CW = phone ? 172 : 198, GAP = phone ? 22 : 24, TOP = 54, H = Math.max(360, $('bwrap').clientHeight - 24);
  cv.querySelectorAll('h3.bh, .lane').forEach(e => e.remove());
  let x = 14, maxX = 0, maxY = 0;
  const lanes = [];
  cols.forEach(k => {
    const L = LANES.find(l => l.k === k), h = document.createElement('h3'); h.className = 'bh ' + k; h.innerHTML = `${esc(L.name)}<small>${esc(L.hint)}</small>`; h.style.left = x + 'px'; cv.appendChild(h);
    const lane = { k, x0: x }; lanes.push(lane);
    let y = TOP;
    // this chapter's cards lead each lane, so what you can tie now sits at the top
    list.filter(id => colOf(id) === k).map((id, i) => [id, i]).sort((x, y) => (chOfCard(y[0]) - chOfCard(x[0])) || (x[1] - y[1])).map(x => x[0]).forEach(id => {
      const p = G.pos[id] = G.pos[id] || {}, eh = els[id].offsetHeight;
      if (p.moved) return;
      if (y > TOP && y + eh > H) { x += CW + GAP; y = TOP; }
      p.x = x; p.y = y; y += eh + 16;
    });
    lane.x1 = x + CW; x += CW + GAP;
  });
  // a faint tinted strip behind each lane
  lanes.forEach(l => { const d = document.createElement('div'); d.className = 'lane ' + l.k; d.style.left = (l.x0 - 7) + 'px'; d.style.width = (l.x1 - l.x0 + 14) + 'px'; cv.prepend(d); });
  list.forEach(id => { const p = G.pos[id], el = els[id]; p.h = el.offsetHeight; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; maxX = Math.max(maxX, p.x + CW); maxY = Math.max(maxY, p.y + p.h); });
  cv.style.width = Math.max(maxX + 40, $('bwrap').clientWidth - 2) + 'px'; cv.style.height = Math.max(maxY + 60, $('bwrap').clientHeight - 2) + 'px';
}
function renderBoard() {
  const cv = $('bcanvas'); cv.innerHTML = '';
  const CW = innerWidth < 700 ? 172 : 198;
  BL = boardLayout(); const list = BL.shown;
  const cols = LANES.map(l => l.k).filter(k => list.some(id => colOf(id) === k));
  const els = {};
  list.forEach(id => {
    const el = document.createElement('div'); el.className = 'card ' + cardKind(id); el.dataset.id = id; el.style.width = CW + 'px';
    el.innerHTML = cardBody(id); cv.appendChild(el); els[id] = el; cardEvents(el);
  });
  flowBoard(cols, list, els);
  // a card can still grow after this (the web font arriving, an address finishing its roll): reflow then too, so no card ever sits on another
  if (boardRO) boardRO.disconnect();
  if (window.ResizeObserver) { let t = 0; boardRO = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (!document.querySelector('#bcanvas .card.drag')) { flowBoard(cols, list, els); strings(); } }, 30); });
    Object.values(els).forEach(el => boardRO.observe(el)); }
  if (!G.cards.length) cv.innerHTML = '<p class="bempty">Nothing yet. Check the chain, check the books, or talk to someone, and it lands here.</p>';
  const ab = $('bArch'); ab.textContent = `Archive (${BL.archived.length})`; ab.style.display = BL.archived.length ? 'inline-block' : 'none';
  const nb = $('bNote'), nn = G.cards.filter(id => id.startsWith('note:')).length; nb.textContent = `Notebook (${nn})`; nb.style.display = nn ? 'inline-block' : 'none';
  saveG(); rollAll(cv); strings(); glossary(); verdicts(); highlight();
}
const cardKind = id => id.startsWith('note:') ? 'note' : id.startsWith('hop:') ? 'hop' : id.startsWith('folder:') ? 'hop folder' : card(id).kind;
// Board tidy-up. A caught lie folds its admissions into itself, a proven hop folds its two cards into one gold card,
// and the noise around a proven hop goes to the archive drawer. Returns which card stands in for each hidden one.
const hopOpen = new Set();
function boardLayout() {
  const alias = {}, archived = [];
  G.cards.forEach(id => { const c = card(id); if (c && c.kind === 'stmt' && F.has('caught:' + id)) (c.lie.fold || []).forEach(f => { if (onBoard(f)) alias[f] = id; }); });
  G.proven.forEach(p => { const pr = S.proofs.find(x => x.hop === p.hop); [p.a, p.b, ...((pr && pr.with) || [])].forEach(id => { if (onBoard(id)) alias[id] = 'hop:' + p.hop; }); });
  const ph = provenHops();
  G.cards.forEach(id => { const c = card(id); if (c && c.noise && ph.has(c.noise) && !alias[id]) { alias[id] = null; archived.push(id); } });
  // a chapter you've moved past packs its finished cards into one folder (its folder list, its proven hops, and what folded into them)
  const folded = new Set();
  S.chapters.slice(0, G.ch).forEach(c => { if (!c.folder || !G.done.includes(c.id)) return; const fid = 'folder:' + c.id;
    const hops = (c.hops || []).map(h => 'hop:' + h);
    G.cards.forEach(id => { if (c.folder.includes(id) || hops.includes(alias[id])) { alias[id] = fid; } });
    hops.forEach(h => folded.add(h)); });
  const shown = [];
  G.cards.forEach(id => { const a = alias[id];
    if (id.startsWith('note:')) return; // Ray's thoughts live in his notebook, not on the board
    if (!(id in alias)) shown.push(id);
    else if (typeof a === 'string' && a.startsWith('hop:') && !folded.has(a) && !shown.includes(a)) shown.push(a); });
  G.proven.forEach(p => { const h = 'hop:' + p.hop; if (!folded.has(h) && !shown.includes(h)) shown.push(h); });
  archived.splice(0, archived.length, ...archived.filter(id => alias[id] === null)); // noise packed into a folder isn't in the drawer
  S.chapters.slice(0, G.ch).forEach(c => { if (c.folder && G.done.includes(c.id)) shown.unshift('folder:' + c.id); });
  return { alias, archived, shown };
}
let BL = { alias: {}, archived: [], shown: [] };
const vis = id => (id in BL.alias ? BL.alias[id] : id);
function cardEvents(el) {
  el.onpointerdown = e => {
    if (e.button) return; e.preventDefault();
    const id = el.dataset.id, cvr = $('bcanvas').getBoundingClientRect(), p = G.pos[id];
    const st = { x: e.clientX, y: e.clientY, ox: p.x, oy: p.y, moved: false, wasMoved: p.moved };
    el.setPointerCapture(e.pointerId);
    el.onpointermove = ev => {
      const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) < 7) return;
      if (!st.moved) { st.moved = true; el.classList.add('drag'); canDrop(id); }
      p.moved = 1;
      p.x = Math.max(0, st.ox + dx); p.y = Math.max(30, st.oy + dy); el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      let over = dropTarget(ev, el); if (over && !match(id, over.dataset.id)) over = null; document.querySelectorAll('#bcanvas .card.over').forEach(c => c !== over && c.classList.remove('over')); if (over) over.classList.add('over');
      strings(); void cvr;
    };
    el.onpointerup = ev => {
      el.onpointermove = el.onpointerup = null; el.classList.remove('drag'); canDrop(null);
      document.querySelectorAll('#bcanvas .card.over').forEach(c => c.classList.remove('over'));
      if (!st.moved) return tapCard(el);
      const over = dropTarget(ev, el);
      // cards always go back into their lane, like solitaire: a drop on a match ties them, a drop anywhere else just returns it
      p.x = st.ox; p.y = st.oy; delete p.moved; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      if (over) combine(id, over.dataset.id); else pinSfx();
      saveG(); strings(); growCanvas();
    };
  };
}
function dropTarget(ev, self) { const els = document.elementsFromPoint(ev.clientX, ev.clientY); const c = els.find(x => x.classList && x.classList.contains('card') && x !== self); return c || null; }
function growCanvas() { const cv = $('bcanvas'); let mX = 0, mY = 0; cv.querySelectorAll('.card').forEach(c => { mX = Math.max(mX, c.offsetLeft + c.offsetWidth); mY = Math.max(mY, c.offsetTop + c.offsetHeight); }); cv.style.width = Math.max(mX + 40, parseFloat(cv.style.width) || 0) + 'px'; cv.style.height = Math.max(mY + 60, parseFloat(cv.style.height) || 0) + 'px'; }
function tapCard(el) {
  ping(); const id = el.dataset.id;
  if (id.startsWith('hop:') || id.startsWith('folder:')) { hopOpen.has(id) ? hopOpen.delete(id) : hopOpen.add(id); renderBoard();
    // an opened card can grow into the next column, so keep it in view
    const n = $('bcanvas').querySelector(`[data-id="${CSS.escape(id)}"]`); if (n) n.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); return; }
  if (!bSel) { bSel = id; el.classList.add('sel'); canDrop(id); calcMsg('one', id); return; }
  if (bSel === id) { el.classList.remove('sel'); bSel = null; canDrop(null); calcMsg(); return; }
  const a = bSel; bSel = null; canDrop(null); document.querySelectorAll('#bcanvas .card.sel').forEach(x => x.classList.remove('sel'));
  combine(a, id);
}
const isEv = id => !!card(id) && ['chain', 'books'].includes(card(id).kind);
// while a card is held: the cards it can go onto light up, the rest fade (by type only, never by the answer)
// Like solitaire: two cards only connect when the link is right. A held card lights only its true matches.
// 'lie' = a statement and the record that breaks it; 'proof' = two records that prove a hop not yet proven.
function match(a, b) {
  if (!a || !b || a === b || !card(a) || !card(b)) return null;
  const st = isStmt(a) ? a : isStmt(b) ? b : null, ev = st === a ? b : a;
  if (st && isEv(ev)) return !F.has('caught:' + st) && card(st).lie && card(st).lie.contra.includes(ev) ? 'lie' : null;
  const k = pairKey(a, b);
  return S.proofs.some(p => !G.proven.find(x => x.hop === p.hop) && proofPairs(p).some(([x, y]) => pairKey(x, y) === k)) ? 'proof' : null;
}
function canDrop(held) {
  document.querySelectorAll('#bcanvas .card').forEach(c => { const t = c.dataset.id, on = held && t !== held, ok = on && match(held, t);
    c.classList.toggle('can', !!ok); c.classList.toggle('fade', !!(on && !ok)); });
}
const isStmt = id => !!card(id) && card(id).kind === 'stmt';
const pairKey = (a, b) => [a, b].sort().join('|');
function combine(a, b) {
  if (a.startsWith('folder:') || b.startsWith('folder:')) { $('bcalc').innerHTML = 'That chapter is closed and packed away. Tap it to open it.'; return; }
  if (a.startsWith('hop:') || b.startsWith('hop:')) { $('bcalc').innerHTML = 'That hop is proven and folded away. Tap it to open it.'; return; }
  // wrong pairs don't connect: the card just goes back
  if (!match(a, b)) { $('bcalc').innerHTML = 'Those two don’t connect. Pick up a card and the cards it connects to light up.'; return; }
  // a statement on the record that breaks it: a challenge
  if ((isStmt(a) && isEv(b)) || (isStmt(b) && isEv(a))) {
    const st = isStmt(a) ? a : b, ev = st === a ? b : a, who = card(st).who;
    if (F.has('caught:' + st)) { toast('You already caught that lie.'); return; }
    $('board').classList.add('dim');
    return challengeBoard(who, ev);
  }
  // a proof in the story: gold string, the hop is proven
  const pr = S.proofs.find(p => proofPairs(p).some(([x, y]) => pairKey(x, y) === pairKey(a, b)));
  // the right pair, but the story isn't ready to prove it yet (a witness still stands in the way)
  if (pr && !has(pr.need)) {
    const k = pairKey(a, b); if (!G.theory.includes(k)) G.theory.push(k); saveG(); strings(); pinSfx();
    $('bcalc').innerHTML = `Pinned in white string. ${esc(pr.blocked || 'Something still doesn’t add up. Keep digging.')}`;
    return;
  }
  if (pr) {
    if (!G.proven.find(x => x.hop === pr.hop)) {
      // proven from an alt pair: pin the rest of the hop's records so they all fold into the gold card
      [pr.a, pr.b, ...(pr.with || [])].filter(isEv).forEach(id => pinCard(id, true));
      G.proven.push({ hop: pr.hop, a: pr.a, b: pr.b }); G.theory = G.theory.filter(k => k !== pairKey(a, b)); saveG();
      sting('sting-short', .45); $('stamp').textContent = 'HOP ' + pr.hop + ' PROVEN'; flashStamp(1600);
      $('bcalc').innerHTML = `<b>${esc(S.hops[pr.hop].label)} proven.</b> ${esc(pr.why)}`;
      tieGold(pr, () => {
        $('bcalc').innerHTML = `<b>${esc(S.hops[pr.hop].label)} proven.</b> The records are tied in gold string and pinned as one gold card. Tap it to see them.`;
        if (pr.ray) $('bcalc').innerHTML += ` <span class="rt"><b>Ray</b> \u00B7 <i>${esc(pr.ray)}</i></span>`;
        updHud();
        if (chapterReady()) setTimeout(() => { $('bcalc').innerHTML += ` <button class="gold" id="bFinish">Close the chapter \u25B8</button>`; $('bFinish').onclick = () => { ping(); checkChapter(); }; }, 1200);
      });
    } else $('bcalc').innerHTML = `Already proven. ${esc(pr.why)}`;
    return;
  }
  // otherwise: pin or unpin a theory in white string, and do the arithmetic
  const k = pairKey(a, b), i = G.theory.indexOf(k);
  if (i >= 0) { G.theory.splice(i, 1); $('bcalc').innerHTML = 'String removed.'; }
  else { G.theory.push(k); pinSfx(); calcMsg('pair', a, b); }
  saveG(); strings();
}
function challengeBoard(who, ev) {
  const st = contradicted(who, ev);
  if (!st) { $('board').classList.remove('dim'); return challenge(who, ev, true); }
  caught(st, ev, true).then(() => {});
  // the confession plays in the dialogue box over the board; un-dim after it closes
  const watch = setInterval(() => { if (!$('box').classList.contains('on')) { clearInterval(watch); $('board').classList.remove('dim'); } }, 400);
}
// a proof lands: gold string runs between the records (and any extra records the proof folds in), holds long enough to see,
// then the cards slide together into the gold hop card, which glows for a moment
function tieGold(pr, done) {
  const cv = $('bcanvas'), svg = $('bsvg'), ids = [];
  [pr.a, pr.b, ...(pr.with || [])].filter(onBoard).map(vis).forEach(id => { if (id && !ids.includes(id) && cv.querySelector(`[data-id="${CSS.escape(id)}"]`)) ids.push(id); });
  const el = id => cv.querySelector(`[data-id="${CSS.escape(id)}"]`);
  const finish = () => { cv.style.pointerEvents = ''; renderBoard(); const h = el('hop:' + pr.hop); if (h) { h.classList.add('fresh'); h.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); setTimeout(() => h.classList.remove('fresh'), 3200); } done(); };
  if (ids.length < 2) return finish();
  cv.style.pointerEvents = 'none';
  ids.forEach(id => el(id).classList.add('gold'));
  for (let i = 1; i < ids.length; i++) { const s = strPath(ids[i - 1], ids[i]); if (s) svg.insertAdjacentHTML('beforeend', s.replace('class=""', 'class="gold tie" pathLength="1"')); }
  // the card the others fold into: whichever of them comes first in the board's own order
  const first = BL.shown.find(id => ids.includes(id)), t = el(first);
  setTimeout(() => {
    svg.querySelectorAll('path.tie').forEach(p => p.classList.add('fade'));
    ids.filter(id => id !== first).forEach(id => { const e = el(id); e.classList.add('merge'); e.style.left = t.style.left; e.style.top = t.style.top; });
  }, 1700);
  setTimeout(finish, 2300);
}
function strPath(a, b) {
  const cv = $('bcanvas'), pos = id => { const el = cv.querySelector(`[data-id="${CSS.escape(id)}"]`); if (!el) return null; return [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + 4]; };
  const p = pos(a), q = pos(b); if (!p || !q) return '';
  // across columns the string sags; within a column it bows out to the right so it doesn't hide under the cards
  const same = Math.abs(p[0] - q[0]) < 60, sag = Math.abs(p[0] - q[0]) * .12 + 22;
  const c = same ? [Math.max(p[0], q[0]) + 70 + Math.abs(p[1] - q[1]) * .35, (p[1] + q[1]) / 2] : [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + sag];
  return `<path class="" d="M${p[0]},${p[1]} Q${c[0]},${c[1]} ${q[0]},${q[1]}"/>`;
}
function strings() {
  const svg = $('bsvg'), cv = $('bcanvas');
  svg.setAttribute('width', cv.offsetWidth); svg.setAttribute('height', cv.offsetHeight);
  let s = '';
  const line = (a, b, cls) => { s += strPath(a, b).replace('class=""', `class="${cls}"`); };
  G.theory.forEach(k => { const [a, b] = k.split('|').map(vis); if (a && b && a !== b) line(a, b, 'white'); });
  svg.innerHTML = s;
}
function calcMsg(mode, a, b) {
  const el = $('bcalc');
  if (mode === 'one' && card(a) && card(a).kind === 'tip') { el.innerHTML = 'Tips are leads. They tell you where to look, but they don’t tie to anything.'; return; }
  if (mode === 'one' && isStmt(a) && F.has('caught:' + a)) { el.innerHTML = 'You already caught that lie.'; return; }
  if (mode === 'one') { el.innerHTML = document.querySelector('#bcanvas .card.can') ? 'Now tap a card that lights up.' : 'Nothing on the board connects to that card right now.'; return; }
  if (mode === 'pair') {
    const x = card(a), y = card(b); const bits = [];
    if (x && y && x.num != null && y.num != null) {
      if (x.coin === y.coin) { const d = y.num - x.num; bits.push(d === 0 ? `<b>same amount</b>, ${esc(x.amt)}` : `${esc(x.amt)} vs ${esc(y.amt)}: <b>${d > 0 ? '+' : ''}${(d / x.num * 100).toFixed(1)}%</b>`); }
      else bits.push(`${esc(x.amt)} vs ${esc(y.amt)}: different coins, so the board can’t compare amounts`);
    }
    if (x && y && x.min != null && y.min != null) { const d = Math.abs(y.min - x.min); bits.push(d === 0 ? 'the <b>same minute</b>' : `<b>${d} min</b> apart`); }
    if (x && y && x.kind === 'chain' && y.kind === 'chain') { const wa = [x.from, x.to], shared = [y.from, y.to].find(w => wa.includes(w) && wallet(w)); if (shared) bits.push(`<b>same wallet</b>: ${esc(wallet(shared).n)}`); }
    el.innerHTML = 'Pinned in white string. ' + (bits.length ? bits.join(' \u00B7 ') + '. ' : '') + 'Whether it’s proof is your call. Gold string means the case agrees.';
    return;
  }
  const n = G.proven.length, need = chap().hops.length;
  el.innerHTML = `${n} hop${n === 1 ? '' : 's'} proven. ${chap().hops.every(h => provenHops().has(h)) ? '' : esc(goalOf(chap())) + ' '}Pick up a card: the cards it connects to light up.`;
  void need;
}
// the glossary strip: terms appear once the story uses them. Tap one to light its hops.
function glossary() {
  const g = $('gloss'); g.innerHTML = '';
  S.glossary.filter(t => F.has('gl:' + t.id)).forEach(t => {
    const b = document.createElement('button'); b.className = 'gl' + (glossOn === t.id ? ' on' : '') + (t.verdict ? ' v' : '');
    b.innerHTML = `<b>${esc(t.term)}:</b> ${esc(t.text)}`;
    b.onclick = () => { ping(); glossOn = glossOn === t.id ? null : t.id; glossary(); strings(); highlight(); };
    g.appendChild(b);
  });
}
const glossHops = () => { const t = S.glossary.find(x => x.id === glossOn); return t ? t.hops : []; };
function highlight() {
  const hs = glossHops(), lit = new Set(); G.proven.filter(p => hs.includes(p.hop)).forEach(p => lit.add('hop:' + p.hop));
  const gold = new Set(); G.proven.forEach(p => gold.add('hop:' + p.hop));
  document.querySelectorAll('#bcanvas .card').forEach(el => { el.classList.toggle('lit', lit.has(el.dataset.id)); el.classList.toggle('gold', gold.has(el.dataset.id)); });
  if (glossOn && !lit.size) $('bcalc').innerHTML = 'No proven hop of that kind yet.';
}
// the archive drawer: noise from proven hops, out of the way but never gone
function archive() {
  ping(); const p = $('pin');
  p.innerHTML = `<h2>Archive</h2><p class="muted">Records that turned out to be noise once their hop was proven.</p>${BL.archived.map(id => `<div class="slip ${card(id).kind}">${cardBody(id)}</div>`).join('')}<div class="row"><button class="gold" id="pOk">Back to the board</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p);
  $('pOk').onclick = () => { ping(); $('panel').classList.remove('on'); };
}
// Ray's notebook: the thoughts the player kept, newest last
function notebook() {
  ping(); const p = $('pin'), notes = G.cards.filter(id => id.startsWith('note:'));
  p.innerHTML = `<h2>Ray’s notebook</h2><p class="muted">Thoughts you kept. They’re hunches, not proof, so they stay off the board.</p>${notes.map(id => `<p class="nbline">${esc(id.slice(5))}</p>`).join('')}<div class="row"><button class="gold" id="pOk">Back to the board</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0;
  $('pOk').onclick = () => { ping(); $('panel').classList.remove('on'); };
}
// verdicts: pencil one in for each suspect, change any time. Only the gathering checks them.
// someone shows up in the verdicts once Ray has been to a place where they appear
function met(w) {
  const at = []; S.chapters.forEach(c => Object.entries(c.scenes || {}).forEach(([l, sc]) => (sc.cast || []).some(x => x.who === w) && at.push(l)));
  return !at.length || at.some(l => G.visited.includes(l));
}
function verdicts() {
  const box = $('sus'), list = []; S.chapters.slice(0, G.ch + 1).forEach(c => (c.suspects || []).forEach(s => !list.includes(s) && met(s) && list.push(s)));
  box.innerHTML = '<h3>Verdicts</h3><p class="muted">Pencil one in. You can change it any time.</p>';
  list.forEach(w => {
    const row = document.createElement('div'); row.className = 'vrow';
    row.innerHTML = `<div class="vface" style="background-image:url(${A}ch/${w}-neutral.webp)"></div><span>${esc(nameOf(w))}</span><div class="vopts">${['accomplice', 'patsy', 'clean'].map(v => `<button data-v="${v}" class="${G.verdicts[w] === v ? 'on' : ''}">${v}</button>`).join('')}</div>`;
    row.querySelectorAll('button').forEach(b => b.onclick = () => { pencil(); G.verdicts[w] = G.verdicts[w] === b.dataset.v ? undefined : b.dataset.v; saveG(); verdicts(); });
    box.appendChild(row);
  });
}

// ---------------------------------------------------------------- Chapter 6: the gathering
// One scene in the Starlight lobby, with everyone drawn into the picture (no tap spots, no name tags).
// Ray walks the trail beat by beat: the hop's gold card sits in the dialogue box, the room dims around that stop's people,
// and a row of portrait cards takes the verdicts. Then the culprit, three evidence cards, the confession,
// the wrap-up in Doyle's office, the last column and the rating.
const GW = 2688, GH = 1512;
const gBoxes = b => Array.isArray(b[0]) ? b : [b]; // a person's place in the picture: one box, or a few for someone half hidden
let gat = null; // this run of the gathering: wrong picks, bonus cards, the people lit
const gX = () => chap().gather;
function gLayout() {
  const wrap = $('gawrap'), w = innerWidth, h = innerHeight, phone = w < 700;
  // phones: the lobby fills the top of the screen and pans to whoever the beat is about; wider screens: the whole room, edge to edge
  const ch = phone ? Math.min(h * .6, w * 1.3) : Math.max(h, w * 9 / 16), cw = ch * 16 / 9;
  wrap.style.width = cw + 'px'; wrap.style.height = ch + 'px';
  wrap.style.top = (phone ? Math.max(48, h * .07) : (h - ch) / 2) + 'px';
  gFocus();
}
function gFocus() {
  const wrap = $('gawrap'), w = innerWidth, cw = parseFloat(wrap.style.width) || w, P = gX().people, lit = (gat && gat.lit) || [], sp = gat && gat.speaker;
  let cx = .5;
  // a narrow screen can't show the whole room: it turns to whoever is talking, else to the people the beat is about
  if (sp && P[sp] && cw > w) { const xs = gBoxes(P[sp]).flatMap(r => [r[0], r[2]]); cx = (Math.min(...xs) + Math.max(...xs)) / 2 / GW; }
  else if (lit.length) { const xs = lit.flatMap(k => gBoxes(P[k]).flatMap(r => [r[0], r[2]])); cx = (Math.min(...xs) + Math.max(...xs)) / 2 / GW; }
  wrap.style.left = (cw <= w ? (w - cw) / 2 : Math.min(0, Math.max(w - cw, w / 2 - cx * cw))) + 'px';
}
// the shade: the room dims a little everywhere but the people named (an empty list lifts it).
// Two shade layers take turns, so moving the light from one group to the next is a cross-fade, never a flash of the whole room.
let gLayer = 0;
function gLit(list) {
  list = list || []; if (gat.lit && gat.lit.join() === list.join()) return;
  gat.lit = list; gFocus();
  const P = gX().people, old = $('gdim' + gLayer); gLayer = 1 - gLayer; const nu = $('gdim' + gLayer);
  old.style.opacity = 0;
  if (!list.length) return;
  $('gholes' + gLayer).innerHTML = list.flatMap(k => gBoxes(P[k])).map(([x0, y0, x1, y1]) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="50" fill="#000"/>`).join('');
  nu.style.opacity = .7;
}
// lines at the gathering: each speaker's portrait and face in the box; Ray when no one is named
function gRun(lines, done) {
  let k = 0;
  const next = () => {
    if (k >= lines.length) return done && done();
    const L = lines[k++]; if (L.need && !has(L.need)) return next();
    const who = L.who || 'ray';
    gat.speaker = who; if (L.lit) gLit(L.lit); else gFocus();
    if (L.stab) sting('sting-short', .5); // a quick stab; the case-solved finish waits for the last column
    say(nameOf(who), L.t, null, next, { pic: who === 'ray' ? null : who, picF: L.f, ray: L.ray, pitch: CH[who] && CH[who].pitch, hop: L.hop, held: L.held, nopin: 1 });
  };
  next();
}
// a proven hop's gold card, small, for the dialogue box
function miniHop(h, held) {
  const pr = S.proofs.find(x => x.hop === h) || {}, p = G.proven.find(x => x.hop === h) || { a: pr.a, b: pr.b };
  const subs = [p.a, p.b, ...(pr.with || [])].filter(Boolean);
  return `<div class="card hop mini${held ? ' held' : ''}"><svg class="tie" viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M9,2 Q50,14 91,2"/></svg><span class="k">${esc(S.hops[h].label)} · proven</span><span class="tied">${subs.length} records tied in gold string: ${subs.map(x => esc(shortName(x))).join(' + ')}</span></div>`;
}
function gathering(c) {
  const X = c.gather; gat = { wrong: 0, bonus: [], lit: [], slot: 0, nick: 0 };
  closeBox(); sceneOff(); ownerHide(); $('board').classList.remove('on'); $('panel').classList.remove('on'); $('grow').classList.remove('on'); $('evid').classList.remove('on');
  hud(false); show('gather'); music('interview'); rain(.07, 'in');
  const g = $('gather'); g.classList.remove('room', 'black'); $('gimg').src = `${A}bg/${X.bg}.webp`;
  [0, 1].forEach(k => { $('gholes' + k).innerHTML = ''; $('gdim' + k).style.opacity = 0; });
  $('gacard').innerHTML = `<b>${esc(X.when)}</b><span>${esc(X.where)}</span>`;
  gLayout();
  setTimeout(() => {
    g.classList.add('room');
    setTimeout(() => { hud(true); gRun(X.open, () => { toast(esc(X.goal), 5000); gBeat(0); }); }, 1500);
  }, 2600);
}
// the portrait row
const gFace = w => `<div class="gface" style="background-image:url(${A}ch/${w}-neutral.webp);background-position:${facePos(w)}"></div>`;
function gRowShow(html) { const r = $('grow'); r.innerHTML = html; r.classList.add('on'); closeBox(); }
const gRowHide = () => $('grow').classList.remove('on');
function gBeat(i) {
  const X = gX(), B = X.beats[i]; if (!B) return gCulprit();
  gLit(B.held ? [] : (B.lit || B.who));
  gRun(B.lines.map(L => Object.assign({ hop: B.hop, held: B.held }, L)), () => {
    if (!B.who.length) return gBeat(i + 1);
    const picks = {}, done = new Set();
    B.who.forEach(w => { if (G.verdicts[w]) picks[w] = G.verdicts[w]; }); // the board's pencilled verdicts come picked
    const row = final => {
      gRowShow(`<div class="gcards">${B.who.map(w => `<div class="gcard${done.has(w) ? ' stamped' : ''}" data-w="${w}">${gFace(w)}<b>${esc(shortOf(w))}</b>
        ${done.has(w) ? `<i class="gstamp">${esc(B.right[w])}</i>` : `<div class="gopts">${['accomplice', 'patsy', 'clean'].map(v => `<button data-v="${v}" class="${picks[w] === v ? 'on' : ''}">${v}</button>`).join('')}</div>`}</div>`).join('')}</div>
        <div class="gfoot"><span>${final ? esc(S.hops[B.hop].label) + ': settled.' : 'Say who helped, and whether they knew.'}</span>${final ? '' : '<button class="gold" id="gSay">Say it</button>'}</div>`);
      if (final) return;
      const sayBtn = $('gSay'), ready = () => { sayBtn.disabled = !B.who.every(w => done.has(w) || picks[w]); };
      $('grow').querySelectorAll('.gopts button').forEach(b => b.onclick = () => { ping(); const w = b.closest('.gcard').dataset.w; picks[w] = b.dataset.v;
        b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); ready(); });
      ready();
      sayBtn.onclick = () => { ping(); gRowHide(); const q = B.who.filter(w => !done.has(w));
        const step = () => {
          const w = q.shift();
          if (!w) { if (done.size < B.who.length) return row(); row(true); return setTimeout(() => { gRowHide(); gBeat(i + 1); }, 1700); }
          if (picks[w] === B.right[w]) { done.add(w); G.verdicts[w] = picks[w]; saveG(); return gRun(B.react[w], step); }
          // wrong: Doyle's line and a pencil hint from Ray, then pick again
          gat.wrong++; const h = B.hint[w], hint = typeof h === 'string' ? h : h[picks[w]] || Object.values(h)[0]; delete picks[w];
          gRun([{ who: 'doyle', f: 'annoyed', t: X.wrong, ray: hint }], step);
        };
        step(); };
    };
    row();
  });
}
function gCulprit() {
  const X = gX(), C = X.culprit, tried = new Set(); let pick = null;
  gLit([]);
  gRun(C.lines, () => {
    const row = () => {
      gRowShow(`<div class="gcards many">${X.suspects.map(w => `<button class="gcard pick${tried.has(w) ? ' tried' : ''}${pick === w ? ' sel' : ''}" data-w="${w}" ${tried.has(w) ? 'disabled' : ''}>${gFace(w)}<b>${esc(shortOf(w))}</b></button>`).join('')}</div>
        <div class="gfoot"><span>${esc(X.goalLast)}</span><button class="gold" id="gName" ${pick ? '' : 'disabled'}>Name them</button></div>`);
      $('grow').querySelectorAll('.gcard.pick').forEach(b => b.onclick = () => { ping(); pick = b.dataset.w; row(); });
      $('gName').onclick = () => { ping(); gRowHide(); const w = pick; pick = null;
        if (w === C.answer) { sting('sting-short', .5); gLit([w]); return gRun(C.right, eOpen); }
        gat.wrong++; tried.add(w);
        const own = C.wrong[w], doyle = { who: 'doyle', f: 'annoyed', t: X.wrong };
        gRun(own ? [...own, doyle] : [Object.assign(doyle, { ray: C.other })], row);
      };
    };
    row();
  });
}
// ---- the evidence: the board's cards, chapter by chapter, and three questions filled in order
let eTab = 0, eSel = null;
function eCardsOf(ci) {
  const c = S.chapters[ci], hops = (c.hops || []).filter(h => provenHops().has(h)).map(h => 'hop:' + h);
  return [...hops, ...G.cards.filter(id => !id.startsWith('note:') && card(id) && chOfCard(id) === ci)];
}
const eFits = id => { const X = gX(); if (gat.slot < 3) return X.slots[gat.slot].fits.includes(id);
  return !gat.bonus.includes(id) && (id in X.bonus); };
function eBody(id) {
  if (id.startsWith('hop:')) { const h = +id.slice(4), pr = S.proofs.find(x => x.hop === h) || {}; return `<span class="k">${esc(S.hops[h].label)} · proven</span>${esc(pr.why || '')}`; }
  return cardBody(id);
}
function eOpen() {
  eDragEnd();
  const X = gX(), m = $('evid'), bonus = gat.slot >= 3; eSel = null;
  $('ehelp').textContent = bonus ? 'Anything else that points at him? It’s optional. Drop a card, or tap That’s all.' : 'Pick up a card, and the question it answers lights up. Older chapters are under their tabs.';
  const slots = bonus ? [{ q: 'Anything else?' }] : X.slots;
  $('eslots').innerHTML = slots.map((sl, k) => { const done = !bonus && k < gat.slot, cur = bonus || k === gat.slot;
    return `<div class="eslot${done ? ' done' : ''}${cur ? ' cur' : ' wait'}" data-k="${k}"><span class="k">${bonus ? 'Bonus' : 'Question ' + (k + 1)}</span><b>${esc(sl.q)}</b>${done ? `<div class="einside">${eBody(gat.used[k])}</div>` : `<em>${cur ? 'Drop a card here' : 'After question ' + k}</em>`}</div>`; }).join('')
    + (bonus ? '<button class="gold" id="eAll">That’s all \u25B8</button>' : '');
  const chs = S.chapters.map((c, ci) => ci).filter(ci => ci < G.ch && eCardsOf(ci).length);
  if (!chs.includes(eTab)) eTab = chs[0] || 0;
  $('etabs').innerHTML = chs.map(ci => `<button data-c="${ci}" class="${ci === eTab ? 'on' : ''}">${esc(S.chapters[ci].title)} \u00B7 ${esc(S.chapters[ci].sub || '')}</button>`).join('');
  $('etabs').querySelectorAll('button').forEach(b => b.onclick = () => { ping(); eTab = +b.dataset.c; eOpen(); });
  const cv = $('ecards'); cv.innerHTML = eCardsOf(eTab).map(id => `<div class="card ${cardKind(id)}${(gat.used || []).includes(id) || gat.bonus.includes(id) ? ' fade' : ''}" data-id="${esc(id)}">${eBody(id)}</div>`).join('');
  cv.querySelectorAll('.card').forEach(eEvents); rollAll(cv);
  $('emsg').textContent = '';
  if (bonus) $('eAll').onclick = () => { ping(); m.classList.remove('on'); gReveal(); };
  m.classList.add('on');
}
const eSlotEl = () => $('eslots').querySelector('.eslot.cur');
function eGlow(id) { const s = eSlotEl(); if (s) s.classList.toggle('can', !!id && eFits(id)); }
// one drag at a time. The move and release are heard on the whole window, not the card, so a release
// anywhere (or a lost pointer, or a new press) always ends the drag and takes the floating copy away.
let eDrag = null;
function eDragEnd() {
  if (!eDrag) return; const d = eDrag; eDrag = null;
  removeEventListener('pointermove', d.move); removeEventListener('pointerup', d.up); removeEventListener('pointercancel', d.cancel); removeEventListener('blur', d.cancel);
  document.querySelectorAll('.card.ghost').forEach(g => g.remove());
  document.querySelectorAll('#ecards .card.lift').forEach(c => c.classList.remove('lift'));
  eGlow(null); const s = eSlotEl(); if (s) s.classList.remove('over');
}
function eEvents(el) {
  el.onpointerdown = e => {
    if (e.button) return; e.preventDefault(); eDragEnd();
    const id = el.dataset.id, st = { x: e.clientX, y: e.clientY, moved: false }; let ghost = null;
    const move = ev => {
      const dx = ev.clientX - st.x, dy = ev.clientY - st.y;
      if (!st.moved && Math.hypot(dx, dy) < 7) return;
      if (!st.moved) { st.moved = true; const r = el.getBoundingClientRect(); ghost = el.cloneNode(true); ghost.classList.add('ghost'); ghost.style.width = r.width + 'px'; ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px'; st.l = r.left; st.t = r.top; document.body.appendChild(ghost); el.classList.add('lift'); eGlow(id); }
      ghost.style.left = st.l + dx + 'px'; ghost.style.top = st.t + dy + 'px';
      const s = eSlotEl(); if (s) s.classList.toggle('over', eFits(id) && eOverSlot(ev, ghost));
    };
    const up = ev => {
      const moved = st.moved, on = moved && eOverSlot(ev, ghost); eDragEnd();
      if (!moved) return eTap(el);
      if (on && eFits(id)) return ePlace(id);
      pinSfx(); if (on) $('emsg').textContent = 'That one doesn’t answer it. It goes back.';
    };
    const cancel = () => eDragEnd();
    eDrag = { move, up, cancel };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
  };
}
// a dragged card is on the question when the pointer is inside it, or when the card itself covers a good part of it
// (a card held by its corner can sit right over the question with the pointer outside)
const eOverSlot = (ev, ghost) => { const s = eSlotEl(); if (!s) return false; const r = s.getBoundingClientRect(), pad = 12;
  if (ev.clientX > r.left - pad && ev.clientX < r.right + pad && ev.clientY > r.top - pad && ev.clientY < r.bottom + pad) return true;
  if (!ghost) return false; const g = ghost.getBoundingClientRect();
  const ix = Math.max(0, Math.min(r.right, g.right) - Math.max(r.left, g.left)), iy = Math.max(0, Math.min(r.bottom, g.bottom) - Math.max(r.top, g.top));
  return ix * iy > .3 * Math.min(r.width * r.height, g.width * g.height); };
function eTap(el) {
  ping(); const id = el.dataset.id; document.querySelectorAll('#ecards .card.sel').forEach(x => x.classList.remove('sel'));
  if (eSel === id) { eSel = null; eGlow(null); $('emsg').textContent = ''; return; }
  eSel = id; el.classList.add('sel'); eGlow(id);
  $('emsg').textContent = eFits(id) ? 'It fits. Tap the lit question, or drag the card onto it.' : 'That one doesn’t answer this question.';
  const s = eSlotEl(); if (s) s.onclick = () => { if (eSel && eFits(eSel)) ePlace(eSel); };
}
function ePlace(id) {
  eDragEnd();
  const X = gX(); pinSfx(); $('evid').classList.remove('on'); gLit(['tomas']);
  if (gat.slot >= 3) { // a bonus card: the first nickel card plays the main pair
    gat.bonus.push(id); const nick = X.nickels.includes(id) && !gat.nick++;
    return gRun(nick ? X.bonusMain : X.bonus[id], () => gBonusLeft() ? eOpen() : gReveal());
  }
  gat.used = gat.used || []; gat.used[gat.slot] = id; const k = gat.slot++;
  gRun(X.slots[k].lines, () => { if (gat.slot < 3) return eOpen(); gClinch(); });
}
const gBonusLeft = () => Object.keys(gX().bonus).some(id => !gat.bonus.includes(id) && G.cards.includes(id));
// the third card lands: the support call types out over the dimmed lobby, then Ray says where he heard it again
function gClinch() {
  const X = gX(), el = $('click'), cap = $('clCap'), nx = $('clNext'); closeBox();
  cap.innerHTML = ''; cap.className = 'k-voice'; nx.classList.remove('on'); el.classList.add('on', 'over');
  const html = t => `<em>\u201CSupport\u201D, on the phone</em><span>${esc(t)}</span>`;
  let typing = null, full = false;
  const end = () => { el.onclick = null; el.classList.remove('on', 'over'); cap.innerHTML = ''; gRun(X.clinch, () => gBonusLeft() ? eOpen() : gReveal()); };
  setTimeout(() => { let n = 0; typing = setInterval(() => { n += store.fast ? 3 : 1; cap.innerHTML = html(X.voice.slice(0, n)); if (n >= X.voice.length) { clearInterval(typing); typing = null; full = true; nx.classList.add('on'); } }, 52); }, 1400);
  el.onclick = () => { if (typing) { clearInterval(typing); typing = null; cap.innerHTML = html(X.voice); full = true; nx.classList.add('on'); return; } if (full) { ping(); end(); } };
}
// the man who doesn't remember, the arrest, then black and on to Doyle's office
function gReveal() {
  const X = gX(); gLit(['tomas']);
  gRun(X.reveal, () => {
    closeBox(); $('gather').classList.add('black'); hud(false);
    setTimeout(() => office({ office: X.office, intro: X.wrap }, gColumn), 2200);
  });
}
const tipsBought = () => G.tipped.filter(id => card(id) && card(id).who !== 'bones').length;
function gColumn() {
  const c = chap(), E = c.end; hud(false);
  if (!G.done.includes(c.id)) G.done.push(c.id);
  G.final = { wrong: gat.wrong, bonus: gat.bonus.length, tips: tipsBought() }; saveG();
  ['interview'].forEach(n => { const t = tracks[n]; if (t) fadeTo(t, 0, .8); }); music('case-solved'); rain(0);
  const p = $('pin');
  p.innerHTML = `<h2>Case closed</h2><div class="paper final"><div class="mast">The Ledger</div><div class="by">By Ray \u00B7 Thursday</div><img class="cphoto" src="${A}det/ray-column.webp" alt="Ray at his typewriter"><h3>${esc(E.head)}</h3><p>${esc(E.text)}</p></div>
    <div class="row"><button class="gold" id="cOn">Continue \u25B8</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0;
  $('cOn').onclick = () => { ping(); $('panel').classList.remove('on'); gCredits(gRating); };
}
// the end credits: names roll up the screen like the end of a film, over the title music. Tap Skip to jump ahead.
function gCredits(done) {
  const C = gX().credits, el = $('credits'), roll = $('crRoll');
  const rows = list => list.map(([n, r]) => `<div class="crrow"><b>${esc(n)}</b><i>${esc(r)}</i></div>`).join('');
  roll.innerHTML = `<h1 class="logo">Chain <em>Sleuth</em></h1><p class="crsub">${esc(C.sub)}</p>
    <h3>Cast</h3>${rows(C.cast)}<h3>Also on the case</h3>${rows(C.also)}
    ${C.notes.map(t => `<p class="crnote">${esc(t)}</p>`).join('')}<p class="crmore">${esc(C.more)}</p>`;
  music('main-title'); el.classList.add('on');
  const H = innerHeight, total = roll.offsetHeight + H, secs = Math.max(30, total / 50); // about 50px a second
  roll.style.transition = 'none'; roll.style.transform = `translateY(${H}px)`;
  let over = false; const finish = () => { if (over) return; over = true; clearTimeout(t); el.classList.remove('on'); $('panel').classList.add('on'); done(); };
  // stop with the last line in the middle of the screen
  requestAnimationFrame(() => requestAnimationFrame(() => { roll.style.transition = `transform ${secs}s linear`; roll.style.transform = `translateY(${H / 2 - roll.offsetHeight + 40}px)`; }));
  const t = setTimeout(() => { $('crSkip').textContent = 'Continue \u25B8'; }, secs * 1000 + 400);
  $('crSkip').textContent = 'Skip'; $('crSkip').onclick = () => { ping(); finish(); };
}
function gRating() {
  const X = gX(), f = G.final, R = X.ratings.find(r => f.wrong <= r.max), p = $('pin');
  p.innerHTML = `<h2>${esc(R.name)}</h2>
    <div class="rdoyle"><div class="rin"><img class="obg" src="${A}bg/doyle-office.webp" alt=""><img class="rd" src="${A}ch/doyle-sit-pleased.webp" alt="Agent Doyle, pleased"></div></div>
    <p class="rline"><b>Doyle</b> \u201C${esc(R.line)}\u201D</p>
    <div class="rstats"><span><b>${f.wrong}</b> wrong ${f.wrong === 1 ? 'pick' : 'picks'}</span><span><b>${f.tips}</b> ${f.tips === 1 ? 'tip' : 'tips'} bought</span><span><b>${f.bonus}</b> bonus ${f.bonus === 1 ? 'card' : 'cards'}</span></div>
    <div class="row"><button class="gold" id="rReplay">Replay the story</button><button id="rTitle">Back to the title</button></div>`;
  $('panel').scrollTop = 0;
  $('rReplay').onclick = () => { ping(); $('panel').classList.remove('on'); store.game = Object.assign(freshGame(), { intro: G.intro }); save(); G = null; startStory(); };
  $('rTitle').onclick = () => { ping(); $('panel').classList.remove('on'); titleScreen(); };
}

// ---------------------------------------------------------------- chapter end
// every hop proven, any step after the last hop done (chapter.need), and no phone call still waiting to play
function chapterReady() { const c = chap(); return !G.done.includes(c.id) && c.hops.every(h => provenHops().has(h)) && has(c.need) && afterDue() == null; }
function checkChapter() {
  clearDecode();
  const c = chap();
  if (!chapterReady()) return;
  G.done.push(c.id); (c.endGloss || []).forEach(g => F.add('gl:' + g));
  if (c.end.card && !G.cards.includes(c.end.card)) pinCard(c.end.card, true);
  saveG();
  closeBox(); $('board').classList.remove('on');
  // only one track on this screen: any sting still ringing (hop proven) stops, and the win music starts straight away
  ['sting-short', 'sting-long'].forEach(n => { const t = tracks[n]; if (t && !t.el.paused) t.el.pause(); });
  music('case-solved');
  const p = $('pin'), next = S.chapters[G.ch + 1], E = c.end;
  const paper = `<h2>${esc(c.title)} complete</h2><div class="paper"><div class="mast">The Ledger</div><div class="by">${esc(c.title)}</div>${E.head ? `<h3>${esc(E.head)}</h3>` : ''}<p>${esc(E.text)}</p></div>`;
  const rest = `${E.card ? `<p class="muted">New on your board:</p><div class="slip ${card(E.card).kind}">${cardBody(E.card)}</div>` : ''}${[].concat(E.ray || []).map(r => `<p class="think"><span>${esc(r)}</span></p>`).join('')}${E.note ? `<p class="muted">${esc(E.note)}</p>` : ''}
    <p class="muted">Cash carried over: ${money(G.cash)}.</p>
    <div class="row"><button class="gold" id="cNext">${next ? 'On to ' + esc(next.title) : 'Back to the map'}</button><button id="cTitle">Title screen</button></div>`;
  const wire = () => {
    $('cNext').onclick = () => { ping(); $('panel').classList.remove('on'); hud(true); if (next) { G.ch++; saveG(); beginChapter(); } else showMap(); };
    $('cTitle').onclick = () => { ping(); titleScreen(); };
  };
  // a chapter with a click (end.click): the column first, then a line typed over black and a phone call, then the rest
  if (E.click) {
    p.innerHTML = `${paper}<div class="row"><button class="gold" id="cOn">Continue \u25B8</button></div>`;
    $('panel').classList.add('on'); $('panel').scrollTop = 0;
    $('cOn').onclick = () => { ping(); $('panel').classList.remove('on'); theClick(E, () => { p.innerHTML = `<h2>${esc(c.title)} complete</h2>${rest}`; $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p); wire(); }); };
    return;
  }
  p.innerHTML = paper + rest;
  $('panel').classList.add('on'); $('panel').scrollTop = 0; rollAll(p); wire();
}
// The click: the screen goes black and the support call from three years ago types out in the opening's caption style,
// then Ray's thought, then he phones (end.call) over the black. The only sound is the short sting under the voice.
function theClick(E, done) {
  const el = $('click'), cap = $('clCap'), nx = $('clNext'); hud(false); closeBox();
  ['case-solved'].forEach(n => { const t = tracks[n]; if (t) fadeTo(t, 0, .8); }); music(null); rain(.04, 'in');
  cap.innerHTML = ''; nx.classList.remove('on'); el.classList.add('on');
  const steps = [{ k: 'voice', t: E.click.voice }, { k: 'think', t: E.click.ray }];
  const html = (st, t) => `${st.k === 'voice' ? '<em>\u201CSupport\u201D, on the phone</em>' : ''}<span>${esc(t)}</span>`;
  let i = -1, typing = null, full = false;
  const step = () => {
    i++; full = false; nx.classList.remove('on');
    if (i >= steps.length) { el.onclick = null; cap.innerHTML = '';
      return phoneCall(E.call.who, E.call.lines, () => { el.classList.remove('on'); done(); }); }
    const st = steps[i]; let n = 0; cap.className = 'k-' + st.k;
    if (st.k === 'voice') sting('sting-short', .5); else pencil();
    typing = setInterval(() => { n += store.fast ? 3 : 1; cap.innerHTML = html(st, st.t.slice(0, n)); if (n >= st.t.length) { clearInterval(typing); typing = null; full = true; nx.classList.add('on'); } }, st.k === 'voice' ? 52 : 40);
  };
  el.onclick = () => {
    if (typing) { clearInterval(typing); typing = null; cap.innerHTML = html(steps[i], steps[i].t); full = true; nx.classList.add('on'); return; }
    if (full) { ping(); step(); }
  };
  setTimeout(step, 1400);
}

// ---------------------------------------------------------------- wiring
function pauseMenu() {
  const p = $('pin');
  p.innerHTML = `<h2>Menu</h2>
  <div class="pickrow"><button class="gold" id="pRes">Back to the case</button><button id="pHow">How to Play</button><button id="pSet">Settings</button><button id="pQuit">Save and go to the title screen</button></div>`;
  $('panel').classList.add('on'); $('panel').scrollTop = 0;
  $('pRes').onclick = () => { ping(); $('panel').classList.remove('on'); };
  $('pHow').onclick = () => { ping(); howTo(); };
  $('pSet').onclick = () => { ping(); settings(); };
  $('pQuit').onclick = () => { ping(); saveG(); ownerHide(); titleScreen(); };
}
$('bMenu').onclick = () => { ping(); pauseMenu(); };
$('bMap').onclick = () => { ping(); closeBox(); ownerHide(); talking = null; $('board').classList.remove('on'); showMap(); };
$('bBoard').onclick = () => { ping(); closeBox(); board(); };
$('bDoyle').onclick = () => { ping(); askDoyle(); };
$('bVerd').onclick = () => { ping(); $('board').classList.toggle('showsus'); };
$('bArch').onclick = archive;
$('bNote').onclick = notebook;
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { if (b.dataset.close === 'board' && chapterReady()) return checkChapter(); $(b.dataset.close).classList.remove('on'); if (b.dataset.close === 'board' && afterCheck()) return; if (sceneLoc) dock(); else if ($('map').classList.contains('on')) showMap(); });
$('enterBtn').onclick = () => { audioInit(); titleScreen(); };
resize();
load(A + 'det/ray-title.webp');
// test hooks
window.__cs = { rain: () => rainRoom + ':' + (rainRoom === 'out' ? RAIN.out[rainPick] : RAIN.in[0]) + ':' + (rainG ? +(rainG.gain.value / 6).toFixed(3) : 0), goScene: (l, inside) => goScene(l, inside), showMap: () => showMap(), board: () => board(), combine: (a, b) => combine(a, b), afterCheck: () => afterCheck(), start: () => startStory(), get G() { return G; }, get F() { return F; }, S };
})();
