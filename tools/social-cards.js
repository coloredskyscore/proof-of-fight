// Link-preview cards (og:image, 1200x630) for every page, plus the X header (1500x500).
//   node tools/social-cards.js            everything below
//   node tools/social-cards.js games      the game cards that are composed here (hol, shor, rap, guitar, cannonball)
//   node tools/social-cards.js tiers      the tier list card and one card per chain (art/social/tiers/<slug>.jpg)
//   node tools/social-cards.js home       the arcade card for the home page (art/social/arcade-og.jpg)
//   node tools/social-cards.js banner     the X header (docs/social/x-banner.jpg)
// Ride, 51% Attack, Wen Lambo, Doge Moon, Sui Swell and the fight keep their own hand-made cards in art/social/.
// The daily ratings sync (.github/workflows/sync-ratings.yml) re-runs "tiers" whenever a tier moves.
// Needs Playwright (npm install --no-save playwright). X keeps a card for about a week; see docs/social/README.md.
'use strict';
const fs = require('fs'), path = require('path');
const { serve } = require('./x-bot-image');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'art', 'social');

const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@800&display=swap" rel="stylesheet">';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = 'html,body{margin:0;overflow:hidden;background:#0b0a12;color:#f6f3ff;font-family:"Space Grotesk",sans-serif}' +
  '.t{font-family:Bungee,Impact,sans-serif;font-weight:400}' +
  '.logo{color:#ffd23f;-webkit-text-stroke:3px #07060b;text-shadow:0 6px 0 #b3261e,0 11px 0 #07060b;line-height:1}' +
  '.url{position:absolute;right:30px;bottom:22px;font:800 22px "JetBrains Mono",monospace;color:#ffd23f;letter-spacing:.04em;text-shadow:0 2px 0 #000}' +
  '.bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 15%,#3a1d5c,#0b0a12 72%)}' +
  '.grid{position:absolute;left:0;right:0;bottom:0;height:150px;background:repeating-linear-gradient(90deg,#ffffff0a 0 2px,transparent 2px 60px),linear-gradient(#1b1430,#0b0a12);border-top:4px solid #07060b}';
const page = (w, h, body, extra) => '<!doctype html><html><head><base href="/">' + FONTS + '<link rel="stylesheet" href="css/tiers.css"><style>' + CSS +
  'html,body{width:' + w + 'px;height:' + h + 'px}' + (extra || '') + '</style></head><body>' + body + '</body></html>';

// ---- Game cards composed from the game's own art -------------------------------------------------
const GAMES = {
  hol: () => page(1200, 630,
    '<div class="bg"></div>' +
    '<h1 class="t logo" style="position:absolute;left:0;right:0;top:34px;margin:0;text-align:center;font-size:84px">HIGHER <span style="color:#7bed6f">OR</span> LOWER</h1>' +
    '<p style="position:absolute;left:0;right:0;top:146px;margin:0;text-align:center;font-size:28px;font-weight:700">One chain\'s tier is showing. Is the other one higher or lower?</p>' +
    '<div class="pair"><div class="fc"><img src="art/toly-head.webp"><b class="t">SOLANA</b><i class="t t-a">A</i></div>' +
    '<div class="t vs">VS</div><div class="fc"><img src="art/saylor-head.webp"><b class="t">BITCOIN</b><i class="t q">?</i></div></div>' +
    '<div class="btns"><span class="t up">&#9650; HIGHER</span><span class="t dn">&#9660; LOWER</span></div>' +
    '<div class="url">PROOFOFFIGHT.COM/HIGHER-OR-LOWER</div>',
    '.pair{position:absolute;left:0;right:0;top:200px;display:flex;justify-content:center;align-items:center;gap:40px}' +
    '.fc{width:250px;height:270px;background:#1a1528;border:4px solid #07060b;border-radius:20px;box-shadow:0 0 0 2px #3a3152 inset,0 10px 0 #07060b;display:grid;justify-items:center;align-content:center;gap:8px}' +
    '.fc img{width:120px;height:120px;border-radius:14px;border:3px solid #07060b;image-rendering:pixelated}.fc b{font-size:28px}' +
    '.fc i{font-style:normal;width:70px;height:70px;display:grid;place-items:center;font-size:44px;color:#0b0a12;border:3px solid #07060b;border-radius:14px;background:var(--t-a)}' +
    '.fc i.q{background:#3a3152;color:#fff}.vs{font-size:64px;color:#ff6b6b;-webkit-text-stroke:3px #07060b;text-shadow:0 6px 0 #07060b;transform:rotate(-6deg)}' +
    '.btns{position:absolute;left:0;right:0;bottom:66px;display:flex;justify-content:center;gap:24px}' +
    '.btns span{font-size:30px;padding:12px 30px;border:4px solid #07060b;border-radius:14px;box-shadow:0 6px 0 #07060b;color:#0b0a12}.up{background:#7bed6f}.dn{background:#ff6b6b}' +
    '.url{left:0;right:0;bottom:16px;text-align:center;font-size:18px}'),

  rap: () => page(1200, 630,
    '<div class="bg"></div><div class="grid"></div>' +
    '<img class="f l" src="art/toly-rap.webp"><img class="f r" src="art/vitalik-rap.webp"><img class="mc" src="art/satoshi.webp">' +
    '<h1 class="t logo" style="position:absolute;left:0;right:0;top:30px;margin:0;text-align:center;font-size:96px">RAP BATTLE</h1>' +
    '<p style="position:absolute;left:0;right:0;top:146px;margin:0;text-align:center;font-size:28px;font-weight:700">Toly vs Vitalik. Three rounds. Hosted by MC Satoshi.</p>' +
    '<div class="url" style="left:0;right:0;bottom:14px;text-align:center;font-size:18px">PROOFOFFIGHT.COM/RAP</div>',
    '.f{position:absolute;bottom:44px;height:420px;filter:drop-shadow(0 8px 0 rgba(0,0,0,.5))}.f.l{left:90px}.f.r{right:90px;transform:scaleX(-1)}' +
    '.mc{position:absolute;left:50%;bottom:60px;width:250px;transform:translateX(-50%);filter:drop-shadow(0 8px 0 rgba(0,0,0,.5))}'),

  guitar: () => poster('GUITAR BATTLE', 'art/dustbin-guitar.webp', 'Shred against a founder over a real rock song.', 'PROOFOFFIGHT.COM/GUITAR'),
  cannonball: () => poster('WHALE CANNONBALL', 'art/dustbin-cannonball.webp', 'Climb the ladder. Tuck. Make the biggest splash.', 'PROOFOFFIGHT.COM/CANNONBALL'),
};

function poster(title, img, sub, url) {
  return page(1200, 630,
    '<div class="bg"></div>' +
    '<h1 class="t logo" style="position:absolute;left:0;right:0;top:26px;margin:0;text-align:center;font-size:76px">' + esc(title) + '</h1>' +
    '<img src="' + img + '" style="position:absolute;left:50%;top:132px;transform:translateX(-50%);height:380px;max-width:640px;object-fit:contain;border:4px solid #07060b;border-radius:16px;box-shadow:0 10px 0 #07060b">' +
    '<p style="position:absolute;left:0;right:0;bottom:56px;margin:0;text-align:center;font-size:28px;font-weight:700">' + esc(sub) + '</p>' +
    '<div class="url" style="bottom:14px;right:0;left:0;text-align:center;font-size:18px">' + esc(url) + '</div>');
}

// ---- Arcade mosaic (home card and X header) ------------------------------------------------------
// Each tile is a game's own link card, so the mosaic is always the real games.
const TILES = [
  ['og.jpg', 'Daily Fight'], ['tiers-og.jpg', 'Tier List'], ['hol-og.jpg', 'Higher or Lower'], ['shor-og.jpg', 'Shor Thing'],
  ['ride-og.jpg', 'Ride the Chart'], ['dm-og.jpg', 'Doge Moon Crash'], ['sw-og.jpg', 'Sui Swell'], ['wl-og.jpg', 'Wen Lambo'],
  ['a51-og.jpg', '51% Attack'], ['rap-og.jpg', 'Rap Battle'], ['guitar-og.jpg', 'Guitar Battle'], ['cannonball-og.jpg', 'Whale Cannonball'],
];
const tileCss = '.tiles{position:absolute;display:grid;grid-template-columns:repeat(4,1fr);gap:14px}' +
  '.tiles div{position:relative;aspect-ratio:1200/630;border:3px solid #07060b;border-radius:10px;overflow:hidden;box-shadow:0 0 0 2px #ffd23f55,0 6px 0 #07060b;background:#1a1528}' +
  '.tiles img{width:100%;height:100%;object-fit:cover;display:block}';
const tilesHtml = (cls) => '<div class="tiles ' + cls + '">' + TILES.map(([f, n]) => '<div><img src="art/social/' + f + '" alt="' + esc(n) + '"></div>').join('') + '</div>';

const HOME = () => page(1200, 630,
  '<div class="bg"></div>' + tilesHtml('m') +
  '<div class="band"><h1 class="t logo">PROOF <span class="of">OF</span> FIGHT</h1><p>The crypto arcade. Free in your browser, no wallet.</p></div>',
  tileCss + '.tiles.m{left:-30px;right:-30px;top:-20px;transform:rotate(-4deg);gap:16px;opacity:.95}' +
  '.band{position:absolute;left:0;right:0;top:218px;height:194px;background:#0b0a12ee;border-block:5px solid #ffd23f;display:grid;place-items:center;align-content:center;gap:12px;box-shadow:0 0 0 6px #07060b}' +
  '.band h1{margin:0;font-size:92px;transform:rotate(-2deg)}.band .of{font-size:.45em;color:#fff;-webkit-text-stroke:0;text-shadow:0 4px 0 #07060b;vertical-align:middle}' +
  '.band p{margin:0;font-size:28px;font-weight:700}');

// X header: 1500x500. No headline: the profile photo already says PROOF OF FIGHT, so the header is the games themselves,
// a tilted wall of their cards running off every edge. X trims about 125px off each side on some screens (it shows the
// header near 2.5:1) and puts the profile photo over the bottom-left, so the one line of text sits right of centre,
// well inside that safe area, and the wall fades behind the photo.
// 56 tiles, each row of 8 shifted so the same game never sits beside, above or diagonal to itself.
const WALL = Array.from({ length: 56 }, (_, i) => TILES[(i + Math.floor(i / 8) * 9) % TILES.length]);
const BANNER = () => page(1500, 500,
  '<div class="bg" style="background:#0b0a12"></div><div class="tiles w">' +
  WALL.map(([f, n]) => '<div><img src="art/social/' + f + '" alt=""></div>').join('') + '</div>' +
  '<div class="fade"></div>' +
  '<div class="pill"><b class="t">12 FREE GAMES</b><span>PROOFOFFIGHT.COM</span></div>',
  tileCss + '.tiles.w{left:-170px;right:-170px;top:-330px;grid-template-columns:repeat(8,1fr);gap:16px;transform:rotate(-8deg)}' +
  '.tiles.w div{box-shadow:0 0 0 2px #ffd23f44,0 6px 0 #07060b}' +
  '.fade{position:absolute;inset:0;background:radial-gradient(ellipse 420px 300px at 300px 520px,#0b0a12f2 30%,#0b0a1200 100%),linear-gradient(#0b0a1233,#0b0a1266)}' +
  '.pill{position:absolute;right:170px;top:50%;transform:translateY(-50%) rotate(-2deg);display:grid;justify-items:center;gap:6px;padding:18px 36px 16px;' +
  'background:#0b0a12f0;border:4px solid #ffd23f;border-radius:18px;box-shadow:0 0 0 4px #07060b,0 10px 0 #07060b}' +
  '.pill b{font-size:34px;color:#ffd23f;text-shadow:0 4px 0 #b3261e}.pill span{font:800 22px "JetBrains Mono",monospace;letter-spacing:.06em;color:#f6f3ff}');

// ---- Rendering ------------------------------------------------------------------------------------
async function main(what) {
  const { chromium } = require('playwright');
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await ctx.route(/cloudflareinsights|workers\.dev/, (r) => r.abort());
  const pg = await ctx.newPage();
  const settle = async (ms) => { await pg.evaluate(() => document.fonts && document.fonts.ready); await pg.waitForTimeout(ms || 400); };
  const compose = async (html, file, w, h) => {
    await pg.setViewportSize({ width: w || 1200, height: h || 630 });
    await pg.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
    await pg.setContent(html, { waitUntil: 'load' }); await settle();
    await pg.screenshot({ path: file, type: 'jpeg', quality: 86 });
    console.log(path.relative(ROOT, file), fs.statSync(file).size);
  };
  const want = (k) => !what || what === k;
  try {
    if (want('games')) {
      for (const [k, fn] of Object.entries(GAMES)) await compose(fn(), path.join(OUT, k + '-og.jpg'));
      // Shor Thing: its own title screen, minus today's buttons.
      await pg.setViewportSize({ width: 1200, height: 630 });
      await pg.goto(base + 'shor/', { waitUntil: 'load' }); await settle(2500);
      await pg.addStyleTag({ content: '.st-go,.st-how,.st-best,.st-mute,.st-back{visibility:hidden!important}' +
        '.st-title h1{transform:scale(1.35);transform-origin:center}.st-tag{font-size:30px!important;margin-top:34px!important}' });
      await pg.evaluate(() => { const d = document.createElement('div'); d.textContent = 'PROOFOFFIGHT.COM/SHOR';
        d.setAttribute('style', 'position:fixed;right:30px;bottom:22px;z-index:99;font:800 22px "JetBrains Mono",monospace;color:#7bed6f;letter-spacing:.04em;text-shadow:0 2px 0 #000');
        document.body.appendChild(d); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: path.join(OUT, 'shor-og.jpg'), type: 'jpeg', quality: 86 }); console.log('art/social/shor-og.jpg');
    }
    if (want('tiers')) await tiers(pg, base, settle);
    if (want('home') || want('banner')) {
      if (want('home')) await compose(HOME(), path.join(OUT, 'arcade-og.jpg'));
      if (want('banner')) {
        await pg.setViewportSize({ width: 1500, height: 500 });
        const ctx2 = await browser.newContext({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: 2 });
        const p2 = await ctx2.newPage();
        await p2.goto(base + 'index.html', { waitUntil: 'domcontentloaded' }); await p2.setContent(BANNER(), { waitUntil: 'load' });
        await p2.evaluate(() => document.fonts && document.fonts.ready); await p2.waitForTimeout(400);
        const big = '/tmp/x-banner@2x.png'; await p2.screenshot({ path: big });
        await p2.setViewportSize({ width: 1500, height: 500 });
        // X wants 1500x500: draw the 2x shot back down at 1x for a sharp result.
        await p2.setContent('<body style="margin:0"><img src="data:image/png;base64,' + fs.readFileSync(big).toString('base64') + '" style="width:1500px;height:500px;display:block">', { waitUntil: 'load' });
        const ctx3 = await browser.newContext({ viewport: { width: 1500, height: 500 }, deviceScaleFactor: 1 });
        const p3 = await ctx3.newPage();
        await p3.setContent('<body style="margin:0"><img src="data:image/png;base64,' + fs.readFileSync(big).toString('base64') + '" style="width:1500px;height:500px;display:block">', { waitUntil: 'load' });
        const file = path.join(ROOT, 'docs', 'social', 'x-banner.jpg');
        await p3.screenshot({ path: file, type: 'jpeg', quality: 92 }); console.log('docs/social/x-banner.jpg', fs.statSync(file).size);
        await ctx2.close(); await ctx3.close();
      }
    }
  } finally { await browser.close(); srv.close(); }
}

// The tier list card (the board itself, beside the title) and one fighter card per chain.
async function tiers(pg, base, settle) {
  await pg.setViewportSize({ width: 640, height: 900 });
  await pg.goto(base + 'tiers/', { waitUntil: 'load' }); await settle(600);
  const boardPng = '/tmp/pof-board.png';
  await (await pg.$('.board.b-tradfi .tiers')).screenshot({ path: boardPng });
  const board = 'data:image/png;base64,' + fs.readFileSync(boardPng).toString('base64');
  const n = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'ratings.json'), 'utf8')).chains.length;
  await pg.setViewportSize({ width: 1200, height: 630 });
  await pg.setContent(page(1200, 630,
    '<div class="bg"></div><div style="position:absolute;left:44px;top:70px;width:440px">' +
    '<h1 class="t logo" style="margin:0;font-size:78px">CRYPTO<br><span style="color:#ff6b6b">TIER</span><br>LIST</h1>' +
    '<p style="margin:26px 0 0;font-size:30px;font-weight:700;line-height:1.25">' + n + ' blockchains ranked S to F.</p>' +
    '<p style="margin:10px 0 0;font-size:24px;color:#c9c2dc;line-height:1.3">One list for TradFi, one for AI agents. Fundamentals, not price.</p></div>' +
    '<img src="' + board + '" style="position:absolute;right:40px;top:30px;height:570px;width:auto;max-width:640px;border-radius:14px;box-shadow:0 10px 0 #07060b">' +
    '<div class="url" style="left:44px;right:auto">PROOFOFFIGHT.COM/TIERS</div>'), { waitUntil: 'load' });
  await settle();
  await pg.screenshot({ path: path.join(OUT, 'tiers-og.jpg'), type: 'jpeg', quality: 86 }); console.log('art/social/tiers-og.jpg');

  // Chain cards: the page's own card (portrait, tiers, quantum badge, the two lines, every stat bar), sized to 1200x630.
  fs.mkdirSync(path.join(OUT, 'tiers'), { recursive: true });
  const slugs = fs.readdirSync(path.join(ROOT, 'tiers')).filter((s) => fs.existsSync(path.join(ROOT, 'tiers', s, 'index.html')));
  for (const s of slugs) {
    await pg.goto(base + 'tiers/' + s + '/', { waitUntil: 'load' });
    await pg.addStyleTag({ content: '.back,.actions,.note,footer.site{display:none!important}body{padding:0!important}' +
      '.wrap{max-width:none!important;width:1200px;height:630px;box-sizing:border-box;padding:22px 30px 50px!important;margin:0!important;display:block!important}' +
      '.card{height:100%;box-sizing:border-box;align-content:start;gap:14px!important}.card .why li{font-size:18px}.stat{font-size:14px}' });
    await pg.evaluate(() => { const d = document.createElement('div'); d.textContent = 'CRYPTO TIER LIST · PROOFOFFIGHT.COM/TIERS';
      d.setAttribute('style', 'position:fixed;left:0;right:0;bottom:14px;text-align:center;font:800 18px "JetBrains Mono",monospace;color:#ffd23f;letter-spacing:.04em');
      document.body.appendChild(d); });
    await settle(300);
    await pg.screenshot({ path: path.join(OUT, 'tiers', s + '.jpg'), type: 'jpeg', quality: 86 });
  }
  console.log('art/social/tiers/*.jpg', slugs.length);
}

if (require.main === module) main(process.argv[2]).catch((e) => { console.error(e); process.exit(1); });
