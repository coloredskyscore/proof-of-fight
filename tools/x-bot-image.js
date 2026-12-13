// Images for the @ProofOfFight X bot (tools/x-bot.js): rendered fresh from the site itself with Playwright.
//   node tools/x-bot-image.js            render one of every kind into /tmp/x-bot/ to look at
// render(spec, outFile) takes the `image` spec that x-bot.js puts on a post:
//   { type: 'page', path: 'doge/', banner: { kicker, big, sub } }   a game's title screen, optional banner on top
//   { type: 'hol' }                                                today's Higher or Lower question (answer hidden)
//   { type: 'card', slug }                                         a chain's fighter card
//   { type: 'tiers', axis: 'tradfi' | 'ai' }                       the tier list
//   { type: 'versus', a, b, title, sub, stage }                    two fighters' art face to face
//   { type: 'poster', img, title, sub }                            one picture with a title
//   { type: 'element', path, selector }                            any part of any page
// Output: JPEG, 1200x675 at 2x (2400x1350), under X's 5 MB image limit.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Space+Grotesk:wght@500;700&family=JetBrains+Mono:wght@800&display=swap" rel="stylesheet">';
const BASE_CSS = 'html,body{margin:0;width:1200px;height:675px;overflow:hidden;background:#0b0a12;color:#f6f3ff;font-family:"Space Grotesk",sans-serif}' +
  '.t{font-family:Bungee,Impact,sans-serif}.brand{position:absolute;right:28px;top:18px;font:800 18px "JetBrains Mono",monospace;color:#ffd23f;letter-spacing:.04em;text-shadow:0 2px 0 #000}';

function versusHtml(s) {
  return '<!doctype html><html><head><base href="/">' + FONTS + '<style>' + BASE_CSS +
    '.bg{position:absolute;inset:0;background:' + (s.stage ? 'linear-gradient(rgba(11,10,18,.55),rgba(11,10,18,.85)),url(art/stages/' + s.stage + '.webp) center/cover' : 'radial-gradient(ellipse at 50% 30%,#3a1d5c,#0b0a12 70%)') + '}' +
    '.floor{position:absolute;left:0;right:0;bottom:0;height:120px;background:linear-gradient(#1b1430,#0b0a12);border-top:4px solid #07060b}' +
    '.f{position:absolute;bottom:60px;height:500px;image-rendering:pixelated;filter:drop-shadow(0 8px 0 rgba(0,0,0,.5))}.f.l{left:110px}.f.r{right:110px;transform:scaleX(-1)}' +
    '.vs{position:absolute;left:50%;top:290px;transform:translateX(-50%) rotate(-6deg);font-size:120px;color:#ff6b6b;-webkit-text-stroke:4px #07060b;text-shadow:0 8px 0 #07060b}' +
    '.title{position:absolute;left:0;right:0;top:34px;text-align:center;font-size:54px;color:#ffd23f;-webkit-text-stroke:3px #07060b;text-shadow:0 6px 0 #b3261e,0 10px 0 #07060b}' +
    '.sub{position:absolute;left:0;right:0;top:118px;text-align:center;font-size:24px;font-weight:700;color:#e9e4ff;text-shadow:0 2px 0 #000}' +
    '.n{position:absolute;bottom:22px;font-size:34px;color:#fff;-webkit-text-stroke:2px #07060b;text-shadow:0 4px 0 #07060b}.n.l{left:120px}.n.r{right:120px}' +
    '</style></head><body><div class="bg"></div><div class="floor"></div>' +
    '<img class="f l" src="art/' + s.a + '-body.webp"><img class="f r" src="art/' + s.b + '-body.webp">' +
    '<div class="title t">' + esc(s.title) + '</div>' + (s.sub ? '<div class="sub">' + esc(s.sub) + '</div>' : '') +
    '<div class="vs t">VS</div><div class="n l t">' + esc(s.aName) + '</div><div class="n r t">' + esc(s.bName) + '</div>' +
    '<div class="brand">PROOFOFFIGHT.COM</div></body></html>';
}

function posterHtml(s) {
  return '<!doctype html><html><head><base href="/">' + FONTS + '<style>' + BASE_CSS +
    'body{background:radial-gradient(ellipse at 50% 20%,#2a1a45,#0b0a12 70%)}' +
    '.title{position:absolute;left:0;right:0;top:40px;text-align:center;font-size:64px;color:#ffd23f;-webkit-text-stroke:3px #07060b;text-shadow:0 6px 0 #b3261e,0 10px 0 #07060b}' +
    '.pic{position:absolute;left:50%;top:150px;transform:translateX(-50%);width:640px;height:400px;object-fit:contain;image-rendering:pixelated;border:4px solid #07060b;border-radius:16px;box-shadow:0 10px 0 #07060b}' +
    '.sub{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-size:24px;font-weight:700}' +
    '</style></head><body><div class="title t">' + esc(s.title) + '</div><img class="pic" src="' + esc(s.img) + '">' +
    (s.sub ? '<div class="sub">' + esc(s.sub) + '</div>' : '') + '<div class="brand">PROOFOFFIGHT.COM</div></body></html>';
}

// A banner over a game's title screen (yesterday's champ).
async function addBanner(page, b) {
  await page.evaluate((b) => {
    const d = document.createElement('div');
    d.innerHTML = '<small></small><b></b><span></span>';
    d.children[0].textContent = b.kicker || ''; d.children[1].textContent = b.big || ''; d.children[2].textContent = b.sub || '';
    d.setAttribute('style', 'position:fixed;left:50%;bottom:34px;transform:translateX(-50%) rotate(-2deg);z-index:2147483647;display:grid;justify-items:center;gap:4px;' +
      'padding:16px 48px 18px;min-width:520px;background:#0b0a12;border:4px solid #ffd23f;border-radius:18px;box-shadow:0 8px 0 #07060b;font-family:Bungee,Impact,sans-serif;color:#fff;text-align:center');
    d.children[0].setAttribute('style', 'font:800 18px "JetBrains Mono",monospace;color:#ffd23f;letter-spacing:.12em');
    d.children[1].setAttribute('style', 'font-size:52px;line-height:1;text-shadow:0 4px 0 #b3261e');
    d.children[2].setAttribute('style', 'font:700 22px "Space Grotesk",sans-serif;color:#e9e4ff');
    document.body.appendChild(d);
  }, b);
}

async function render(spec, out) {
  const { chromium } = require('playwright');
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    await page.route(/cloudflareinsights|workers\.dev/, (r) => r.abort());   // no analytics; the game server isn't needed for a picture
    const shot = { path: out, type: 'jpeg', quality: 88 };
    const go = async (p, wait) => { await page.goto(base + p, { waitUntil: 'load' }); await page.evaluate(() => document.fonts && document.fonts.ready); await page.waitForTimeout(wait || 600); };
    if (spec.type === 'page') {
      await go(spec.path, 2500);
      await page.addStyleTag({ content: '[class*="-dim"],.dm-board,.sw-board,.st-board,#o-board{visibility:hidden!important}' });  // "leaderboard offline" lines
      if (spec.banner) await addBanner(page, spec.banner);
      await page.screenshot(shot);
    } else if (spec.type === 'hol') {
      await go('higher-or-lower/');
      await page.addStyleTag({ content: '.how,footer,.back{visibility:hidden}' });
      await page.click('#go-daily'); await page.waitForTimeout(400);
      await page.screenshot(shot);
    } else if (spec.type === 'card') {
      await page.setViewportSize({ width: 1000, height: 675 });
      await go('tiers/' + spec.slug + '/');
      await (await page.$('.card')).screenshot(shot);
    } else if (spec.type === 'tiers') {
      await page.setViewportSize({ width: 820, height: 675 });
      await go('tiers/');
      if (spec.axis === 'ai') await page.click('label[for="ax-ai"]');
      await (await page.$('.board.b-' + (spec.axis || 'tradfi') + ' .tiers')).screenshot(shot);
    } else if (spec.type === 'versus' || spec.type === 'poster') {
      await page.goto(base + 'index.html');
      await page.setContent(spec.type === 'versus' ? versusHtml(spec) : posterHtml(spec), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts && document.fonts.ready); await page.waitForTimeout(300);
      await page.screenshot(shot);
    } else if (spec.type === 'element') {
      await go(spec.path, 1500);
      await (await page.$(spec.selector)).screenshot(shot);
    } else throw new Error('unknown image type ' + spec.type);
  } finally { await browser.close(); srv.close(); }
  const size = fs.statSync(out).size;
  if (size > 5e6) throw new Error('image too big for X: ' + size);
  return out;
}

module.exports = { render, serve };

if (require.main === module) {
  (async () => {
    const dir = '/tmp/x-bot'; fs.mkdirSync(dir, { recursive: true });
    const all = {
      champ: { type: 'page', path: 'doge/', banner: { kicker: "YESTERDAY'S CHAMP", big: 'WAG', sub: 'Earth to the moon in 1:48.45' } },
      hol: { type: 'hol' }, card: { type: 'card', slug: 'mon' }, tiers: { type: 'tiers', axis: 'ai' },
      fight: { type: 'versus', a: 'adeniyi', b: 'saylor', aName: 'ADENIYI', bName: 'SAYLOR', title: 'DAILY FIGHT #80', sub: 'Same matchup, same luck for everyone today' },
      poster: { type: 'poster', img: 'art/dustbin-guitar.webp', title: 'GUITAR BATTLE', sub: 'Shred against a founder over a real rock song' },
      boombox: { type: 'element', path: '', selector: '#boombox .boombox' },
    };
    for (const [k, s] of Object.entries(all)) { await render(s, path.join(dir, k + '.jpg')); console.log(k, fs.statSync(path.join(dir, k + '.jpg')).size); }
  })();
}
