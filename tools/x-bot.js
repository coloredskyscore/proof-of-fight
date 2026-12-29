// The @ProofOfFight X bot: one post a day, rotating through the games so the feed stays fresh.
//   node tools/x-bot.js                 print today's post (dry run, nothing is sent)
//   node tools/x-bot.js --week          print the next 14 days of posts
//   node tools/x-bot.js --images=DIR    also render today's picture into DIR
//   node tools/x-bot.js --post          send today's post with its picture (needs the X sign-in: see tools/x-auth.js)
// Run daily by .github/workflows/x-bot.yml. No packages needed (Node 18+).
//
// The schedule (by UTC weekday) is in PLAN. A day where a chain moved tiers in the last 24 hours posts the
// tier move instead. Leaderboard days read yesterday's board from the game server; if nobody played, the
// post falls back to an invite for that game. Wording is picked at random from TEMPLATES, seeded by the
// date, so a re-run on the same day says the same thing.
// Rules: never @-mention a real person (the fighters are parody), never post a Higher or Lower answer,
// tiers as letters only, no link to coloredsky. Every chain mention carries its $TICKER (cashtags show up in X search).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const D = require('../js/data.js'), E = require('../js/engine.js'), H = require('../js/hol.js');
const API = 'https://pof-dip.brianboode.workers.dev';
const SITE = 'proofoffight.com';
const LINKS = process.env.X_LINKS !== 'off';   // a post with a link costs more on X's API; X_LINKS=off drops them

// ---------- helpers ----------
const day = (t) => new Date(t).toISOString().slice(0, 10);
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
function rngFor(key) { return H.rng(H.hash('xbot-' + key)); }
function pick(r, list) { return list[Math.floor(r() * list.length)]; }
function fill(t, v) { return t.replace(/\{(\w+)\}/g, (_, k) => (k in v ? v[k] : '{' + k + '}')); }
function link(p) { return LINKS ? '\n\n' + SITE + '/' + p : ''; }
function fmtTime(ms) { const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, c = Math.floor(ms / 10) % 100; return m + ':' + String(s).padStart(2, '0') + '.' + String(c).padStart(2, '0'); }

// Daily Fight: same rule as dailySetup() in js/app.js (day number from the UTC date the post goes out).
function dailyFight(t) {
  const e = D.DAILY_EPOCH.split('-').map(Number), d = new Date(t);
  const num = (x) => Math.max(1, Math.floor((Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()) - Date.UTC(e[0], e[1] - 1, e[2])) / 864e5) + 1);
  const n = num(d);
  if (n === 1) return { n, p: D.FIRST_FIGHT.player, c: D.FIRST_FIGHT.cpu };
  const rng = E.makeRng(E.hashString('pof-daily-' + n));
  const roster = D.ROSTER.filter((id) => { const f = D.FIGHTERS[id].dailyFrom; return !f || num(new Date(f + 'T12:00:00Z')) <= n; });
  const p = roster[Math.floor(rng() * roster.length)]; let c;
  do { c = roster[Math.floor(rng() * roster.length)]; } while (c === p);
  return { n, p, c };
}

// ---------- what can be posted ----------
const TEMPLATES = {
  hol: [
    'Higher or Lower #{n} is live.\n\nFirst up: is {B} higher or lower than {A} on {stat}? {a} sits in {ta} tier.\n\nFive matchups. One miss and you\'re out.',
    '{A} is {ta} tier on {stat}.\n\nIs {B} higher or lower?\n\nHigher or Lower #{n}: five calls, no second chances.',
    'Daily quiz, no wallet needed.\n\n{B} vs {A} on {stat}. {a} is {ta} tier. Higher or lower?\n\nGo 5 for 5 and post your grid. 🟩🟩🟩🟩🟩',
  ],
  fight: [
    'Daily Fight #{n}: {p} vs {c}.\n\nSame matchup, same luck for everyone today. One shot. Post your grid.',
    'Today in the arena: {p} vs {c}. 🥊\n\nDaily Fight #{n}. You get one try.',
    '{p} vs {c}. Who walks out?\n\nDaily Fight #{n} is up. Turn-based, five buttons, zero wallets.',
  ],
  card: [
    '{name} ${ticker} fighter card:\n\nTradFi: {tt} tier\nAI agents: {ta} tier\n\n👍 {up}\n👎 {down}',
    'Tier check: {name} ${ticker}\n\n{tt} tier for TradFi, {ta} tier for AI agents.\n\n{up}\n\nBut: {down}',
  ],
  tiermove: [
    'Tier list update 🚨\n\n{lines}\n\nTiers only move when a chain ships something real. Price doesn\'t count.',
    'Someone moved on the crypto tier list.\n\n{lines}',
  ],
  champ_dm: [
    'Yesterday\'s Daily Moon goes to {who}: Earth to the moon in {score}. 🐕🚀 $DOGE\n\nToday\'s map is new. Think you\'re faster?',
    '{who} hit the moon in {score} on yesterday\'s Doge Moon Crash daily. $DOGE\n\nNew map today. Much race. Very leaderboard.',
  ],
  champ_sw: [
    'Yesterday\'s Sui Swell heat: {who} surfed {score} out of 30. 🏄 $SUI\n\nNew waves today. Get barreled.',
    '{who} won yesterday\'s Sui Swell Daily Heat with {score}/30. $SUI\n\nThree new waves are up. Stay liquid. 🌊',
  ],
  champ_ride: [
    'Yesterday\'s Mystery Chart: {who} rode it for {score} points. 📈\n\nNew chart today. Dive on the red, fly on the green.',
    '{who} topped yesterday\'s Ride the Chart daily with {score} points.\n\nToday\'s chart is a mystery. Outrun liquidation.',
  ],
  champ_st: [
    'Yesterday\'s Daily Chase: {who} kept Keybee\'s private key safe for {score}. 🔑\n\nThe Shor Thing is back today.',
    '{who} outran the Shor Thing best yesterday: {score}.\n\nNew course today. Grab the lattice crystals.',
  ],
  champ_bd: [
    '{who} escaped yesterday\'s Burger DeFi Daily Run with {score}. 🍔 Quit the job, sold the bag, told the manager off.\n\nNew chart today. When would you quit?',
    'Yesterday\'s best escape from Burger DeFi: {who}, cashed out at {score}. 🧢\n\nEveryone else is still flipping burgers.',
  ],
  invite_bd: ['Burger DeFi: your savings are in a meme coin. Flip burgers, sneak looks at your phone, and quit your job when it moons. 🍔\n\nNew Daily Run every day, new coin every week.'],
  invite_dm: ['Doge Moon Crash: hold to fly, dodge the red candles, bonk the moon. 🐕🚀 $DOGE\n\nA new daily map every day.'],
  invite_sw: ['Sui Swell: one button, three waves, one barrel. 🏄 $SUI\n\nToday\'s Daily Heat is the same for everyone.'],
  invite_ride: ['Ride the Chart: surf real $BTC and $SOL price history with one button.\n\nDive on the red, fly on the green.'],
  invite_st: ['The Shor Thing wants your private key. 🔑\n\nOne button. Run, jump, grab lattice crystals. New Daily Chase every day.'],
  spot: [
    'Wen Lambo: Miami to Tokyo in a synthwave road trip. Six stops, a garage, a leaderboard per stage. 🏎️',
    '51% Attack: hold your nodes and stop the takeover. How many blocks can you defend?',
    'The Dust Bin: our rejected games, still playable. Toly vs Vitalik in a three-round rap battle. 🎤',
    'The Proof of Fight boombox: 37 songs from every game across five radio stations. Hit play and leave it on. 📻',
    'Guitar Battle: shred against a founder over a real rock song. It\'s in the Dust Bin, and it slaps. 🎸',
  ],
};
const SPOT_LINKS = ['lambo/', '51/', 'rap/', '', 'guitar/'];
const SPOT_IMAGES = [
  { type: 'page', path: 'lambo/' }, { type: 'page', path: '51/' },
  { type: 'versus', a: 'toly', b: 'vitalik', aName: 'TOLY', bName: 'VITALIK', title: 'RAP BATTLE', sub: 'Three rounds. The crowd decides.' },
  { type: 'element', path: '', selector: '#boombox .boombox' },
  { type: 'poster', img: 'art/dustbin-guitar.webp', title: 'GUITAR BATTLE', sub: 'Shred against a founder over a real rock song' },
];
const CHAMP = {
  dm: { board: (d) => '/dm/scores?board=dm-' + d, score: (r) => fmtTime(10000000 - r.score), page: 'doge/', sub: (v) => 'Earth to the moon in ' + v },
  sw: { board: (d) => '/sw/scores?board=sw-' + d, score: (r) => (r.score / 1000).toFixed(2), page: 'sui/', sub: (v) => v + ' out of 30' },
  ride: { board: (d) => '/scores?board=daily-' + d, score: (r) => Math.round(r.score).toLocaleString('en-US'), page: 'ride/', sub: (v) => v + ' points on the Mystery Chart' },
  bd: { board: (d) => '/bd/scores?board=bd-' + d, score: (r) => '$' + Number(r.score).toLocaleString('en-US'), page: 'burger/', sub: (v) => 'Cashed out ' + v },
  st: { board: (d) => '/st/scores?board=st-' + d, score: (r) => Number(r.score).toLocaleString('en-US') + ' points', page: 'shor/', sub: (v) => v + ' on the Daily Chase' },
};

// Weekly plan by UTC weekday (0 = Sunday). Sunday and Saturday alternate between two posts by week.
const PLAN = { 0: 'champ:bd|spot', 1: 'hol', 2: 'champ:dm', 3: 'fight', 4: 'champ:sw', 5: 'card', 6: 'champ:ride|champ:st' };

// ---------- builders ----------
function postHol(t, r) {
  const data = readJson('data/ratings.json'), m = H.daily(data, t)[0];
  return { text: fill(pick(r, TEMPLATES.hol), { n: H.dayNumber(t), a: m.a.name, A: m.a.name + ' $' + m.a.ticker, B: m.b.name + ' $' + m.b.ticker, ta: m.va.show, stat: m.stat.label }) + link('higher-or-lower/'),
    image: { type: 'hol' } };
}
function postFight(t, r) {
  const f = dailyFight(t);
  const P = D.FIGHTERS[f.p].name, C = D.FIGHTERS[f.c].name;
  return { text: fill(pick(r, TEMPLATES.fight), { n: f.n, p: P, c: C }) + link('fight/'),
    image: { type: 'versus', a: f.p, b: f.c, aName: P.toUpperCase(), bName: C.toUpperCase(), title: 'DAILY FIGHT #' + f.n, sub: 'Same matchup, same luck for everyone today' } };
}
function postCard(t, r) {
  const data = readJson('data/ratings.json'), why = readJson('data/why-lines.json');
  const chains = data.chains.filter((c) => why[c.slug]);
  const week = Math.floor(t / (7 * 864e5)), c = chains[week % chains.length];  // a different chain each week, in turn
  return { text: fill(pick(r, TEMPLATES.card), { name: c.name, ticker: c.ticker, tt: c.tradfi.tier, ta: c.ai.tier, up: why[c.slug][0], down: why[c.slug][1] }) + link('tiers/' + c.slug + '/'),
    image: { type: 'card', slug: c.slug } };
}
function postSpot(t, r) {
  const week = Math.floor(t / (7 * 864e5)), i = week % TEMPLATES.spot.length;
  return { text: TEMPLATES.spot[i] + link(SPOT_LINKS[i]), image: SPOT_IMAGES[i] };
}
async function postChamp(game, t, r, get) {
  const g = CHAMP[game], y = day(t - 864e5);
  let top = null;
  try { const j = await get(API + g.board(y) + '&limit=1'); top = j && j.top && j.top[0]; } catch (e) { top = null; }
  if (!top) return { text: pick(r, TEMPLATES['invite_' + game]) + link(g.page), image: { type: 'page', path: g.page } };
  const score = g.score(top);
  return { text: fill(pick(r, TEMPLATES['champ_' + game]), { who: top.initials, score }) + link(g.page),
    image: { type: 'page', path: g.page, banner: { kicker: "YESTERDAY'S CHAMP", big: top.initials, sub: g.sub(score) } } };
}

// Tier moves in the last 24 hours: compare data/ratings.json now with the copy in git from a day ago.
function tierMoves(t) {
  let old;
  try {
    const rev = execSync('git rev-list -1 --before="' + new Date(t - 864e5).toISOString() + '" HEAD', { cwd: ROOT }).toString().trim();
    if (!rev) return [];
    old = JSON.parse(execSync('git show ' + rev + ':data/ratings.json', { cwd: ROOT, maxBuffer: 1 << 24 }).toString());
  } catch (e) { return []; }
  return moveLines(old, readJson('data/ratings.json'));
}
function moveLines(old, now) {
  const before = Object.fromEntries(old.chains.map((c) => [c.slug, c])), out = [];
  for (const c of now.chains) {
    const o = before[c.slug];
    if (!o) { out.push({ axis: 'tradfi', line: '🆕 ' + c.name + ' $' + c.ticker + ' joins: ' + c.tradfi.tier + ' tier TradFi, ' + c.ai.tier + ' tier AI agents' }); continue; }
    for (const [ax, label] of [['tradfi', 'TradFi'], ['ai', 'AI agents']]) {
      if (o[ax].tier === c[ax].tier) continue;
      const up = H.ORDER[c[ax].tier] > H.ORDER[o[ax].tier];
      out.push({ axis: ax, line: (up ? '⬆️ ' : '⬇️ ') + c.name + ' $' + c.ticker + ' ' + (up ? 'climbs' : 'drops') + ' from ' + o[ax].tier + ' to ' + c[ax].tier + ' on ' + label });
    }
  }
  return out;
}

async function build(t, get) {
  const r = rngFor(day(t)), moves = tierMoves(t);
  if (moves.length) return { kind: 'tiermove', text: fill(pick(r, TEMPLATES.tiermove), { lines: moves.slice(0, 4).map((m) => m.line).join('\n') }) + link('tiers/'),
    image: { type: 'tiers', axis: moves[0].axis } };
  let kind = PLAN[new Date(t).getUTCDay()];
  if (kind.includes('|')) { const opts = kind.split('|'); kind = opts[Math.floor(t / (7 * 864e5)) % opts.length]; }
  const p = kind === 'hol' ? postHol(t, r) : kind === 'fight' ? postFight(t, r) : kind === 'card' ? postCard(t, r) : kind === 'spot' ? postSpot(t, r)
    : await postChamp(kind.split(':')[1], t, r, get);
  return Object.assign({ kind }, p);
}

// X counts every link as 23 characters, whatever its length.
function xLength(s) { return [...s.replace(/(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/gi, 'x'.repeat(23))].length; }

// ---------- sending (OAuth 1.0a user context, POST /2/tweets) ----------
function pct(s) { return encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()); }
// extra: query or form parameters that go into the signature (none for a JSON body); nonce/ts only for tests.
function oauthHeader(method, url, k, extra, nonce, ts) {
  const o = { oauth_consumer_key: k.key, oauth_nonce: nonce || crypto.randomBytes(16).toString('hex'), oauth_signature_method: 'HMAC-SHA1',
    oauth_timestamp: ts || String(Math.floor(Date.now() / 1000)), oauth_token: k.token, oauth_version: '1.0' };
  const all = Object.assign({}, extra || {}, o);
  const params = Object.keys(all).map((x) => [pct(x), pct(all[x])]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1)).map((p) => p[0] + '=' + p[1]).join('&');
  const base = method + '&' + pct(url) + '&' + pct(params);
  o.oauth_signature = crypto.createHmac('sha1', pct(k.secret) + '&' + pct(k.tokenSecret)).update(base).digest('base64');
  return 'OAuth ' + Object.keys(o).sort().map((x) => pct(x) + '="' + pct(o[x]) + '"').join(', ');
}
// Two ways in: OAuth 2.0 (X_CLIENT_ID + X_CLIENT_SECRET, see tools/x-auth.js; what new apps get), or the older
// OAuth 1.0a keys (X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_SECRET) for apps that still have them.
function keys1() {
  const k = { key: process.env.X_API_KEY, secret: process.env.X_API_SECRET, token: process.env.X_ACCESS_TOKEN, tokenSecret: process.env.X_ACCESS_SECRET };
  return k.key && k.secret && k.token && k.tokenSecret ? k : null;
}
async function xPost(url, auth, body) {
  const authorization = auth.bearer ? 'Bearer ' + auth.bearer : oauthHeader('POST', url, auth);
  const res = await fetch(url, { method: 'POST', headers: { authorization, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const txt = await res.text();
  if (!res.ok) throw new Error('X said ' + res.status + ': ' + txt);
  return JSON.parse(txt);
}
// Upload the picture (POST /2/media/upload, base64 in JSON), then the post with it. If the picture fails, post the text alone.
async function send(text, imageFile, today) {
  const XA = require('./x-auth.js');
  let auth = null;
  try { auth = XA.creds() ? { bearer: await XA.accessToken() } : keys1(); } catch (e) {
    if (/not connected/.test(e.message)) { console.log(e.message + ' Nothing was sent.'); return; }
    console.error(e.message); process.exit(1);
  }
  if (!auth) { console.log('No X sign-in set, so nothing was sent (dry run).'); return; }
  let media = null;
  if (imageFile) {
    try {
      const up = await xPost('https://api.x.com/2/media/upload', auth, { media: fs.readFileSync(imageFile).toString('base64'), media_category: 'tweet_image' });
      media = up.data && up.data.id;
      console.log('Image uploaded: ' + media);
    } catch (e) { console.error('Image upload failed, posting text only. ' + e.message); }
  }
  try {
    const out = await xPost('https://api.x.com/2/tweets', auth, media ? { text, media: { media_ids: [String(media)] } } : { text });
    console.log('Posted: ' + JSON.stringify(out));
  } catch (e) { console.error(e.message); process.exit(1); }
  try { XA.markPosted(today); } catch (e) { console.error('Posted, but could not note it on x-bot-state: ' + e.message); }
}

async function picture(p, file) {
  if (!p.image) return null;
  try { return await require('./x-bot-image.js').render(p.image, file); } catch (e) { console.error('No picture today: ' + e.message); return null; }
}

async function getJson(u) { const r = await fetch(u, { headers: { 'user-agent': 'proofoffight-bot' } }); if (!r.ok) throw new Error(r.status); return r.json(); }

module.exports = { build, moveLines, xLength, dailyFight, TEMPLATES, PLAN, oauthHeader };

if (require.main === module) {
  (async () => {
    const args = process.argv.slice(2), now = Date.now();
    const dir = (args.find((x) => x.startsWith('--images=')) || '').slice(9);   // also render the pictures into this folder
    if (dir) fs.mkdirSync(dir, { recursive: true });
    if (args.includes('--week')) {
      for (let i = 0; i < 14; i++) {
        const t = now + i * 864e5, p = await build(t, getJson);
        console.log('--- ' + day(t) + ' ' + new Date(t).toUTCString().slice(0, 3) + ' · ' + p.kind + ' · ' + xLength(p.text) + ' chars · image: ' + (p.image ? JSON.stringify(p.image) : 'none') + '\n' + p.text + '\n');
      }
      return;
    }
    if (args.includes('--post') && require('./x-auth.js').postedDay() === day(now)) {
      console.log('Already posted today (' + day(now) + ' UTC), so nothing was sent.');
      return;
    }
    const p = await build(now, getJson);
    console.log('--- ' + day(now) + ' · ' + p.kind + ' · ' + xLength(p.text) + ' chars\n' + p.text + '\n');
    if (xLength(p.text) > 280) { console.error('Too long for X.'); process.exit(1); }
    const file = (args.includes('--post') || dir) ? await picture(p, path.join(dir || require('os').tmpdir(), 'x-post-' + day(now) + '.jpg')) : null;
    if (file) console.log('Picture: ' + file);
    if (args.includes('--post')) await send(p.text, file, day(now));
  })();
}
