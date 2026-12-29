# Proof of Fight

Proof of Fight is an arcade of crypto games at **https://proofoffight.com**. The home page is the arcade; each game has its own folder and address:

| Address | Game |
|---|---|
| `/` (`index.html`) | The arcade: today's Daily Fight and Mystery Chart, a cabinet per game, and the Dust Bin (rejected ideas, still playable) |
| `/fight/` | **Proof of Fight**, the fighting game (below) |
| `/ride/` | **Ride the Chart**, the one-button ride over a real price chart |
| `/51/` | **51% Attack**, the network-defense game |
| `/lambo/` | **Wen Lambo**, the synthwave road-trip racer with a garage |
| `/doge/` | **Doge Moon Crash**, the jetpack race to the moon with a daily map and leaderboard |
| `/sui/` | **Sui Swell**, the one-button surf contest: ride the wave, then the tube in first person, with a daily heat and leaderboard |
| `/shor/` | **Shor Thing**, the campy B-movie monster chase: Keybee, a little private key, outruns the Shor Thing, a wobbly quantum blob. One button, daily chase and endless mode, all drawn and voiced in code with Brian's Suno music in `audio/st/` (`js/st.js`, rules in `js/st-core.js`, characters in `js/st-art.js`, look in `css/st.css`). No real chain data, so it never needs updating. Daily Chase has an online top 10 (`/st/scores` on the Worker, which replays each run with `js/st-core.js`; check with `node tools/st-sim.js`). Bests stay in this browser (`pof-st`) |
| `/tiers/` | **Crypto Tier List**: every rated chain S to F, one list for TradFi and one for AI agents. Built by `python3 tools/sync-ratings.py` from `tools/tiers-template.html` (edit the template, not the page); a daily GitHub Action (`.github/workflows/sync-ratings.yml`) pulls the latest ratings and commits only when something changed. The data also lands in `data/ratings.json` for future games. Each chain also gets a fighter card at `/tiers/<slug>/` (tier letters, quantum badge, a bar per category, two hand-written lines from `data/why-lines.json`, and a Fight button that opens `/fight/?as=<fighter>` with that fighter picked) |
| `/higher-or-lower/` | **Higher or Lower**, the daily crypto quiz: one chain's tier is showing, guess if the other is higher or lower (TradFi, AI agents, quantum readiness or a category). Five matchups a day, stops at the first miss, emoji share grid; endless mode keeps going. Same-tier pairs never meet. A miss offers the arena (`/fight/?as=<fighter>`). Rules in `js/hol.js` (run in Node too: `node tools/hol-check.js`), look in `css/hol.css` on top of `css/tiers.css`. Reads `data/ratings.json`; results stay in this browser (`pof-hol`). Daily leaderboard: `/hol/scores` on the score Worker, boards `hol-YYYY-MM-DD`, most right answers first (ties: first to post). A round is its guesses; the Worker fetches the site's `data/ratings.json` and replays them, so it needs no redeploy when tiers sync, only when `js/hol.js` changes |
| `/burger/` | **Burger DeFi** (on the arcade since Dec 29, 2026): you're a line cook with your $10,000 savings in a made-up meme coin (a new name each week). Tap grill spots to drop, flip and bag patties for the orders; hold the phone button to see the coin (the grill keeps cooking, and Rick the manager must not catch you); ASK a coworker for the price (some lie); QUIT when you think you have $40,000 (you only know the last price you saw), then SELL NOW or LET IT RIDE a week ($100,000+ is a Lambo ending). Quitting walks you past five coworkers (F**K YOU or UR COOL); if the coin falls short you crawl back, and who you told off changes the rest of the run. Manager Development Program for hard workers. Daily Run (same chart for everyone, `EPOCH` in the page) and Practice. One page drawn in code; the grill sizzle is Brian's recording cut into two loops (`audio/bd/`), and the phone's music app (Spotifree) plays the boombox stations from `js/box-stations.js`. The chart and money math are in `js/bd-core.js`, shared with the Worker: the Daily Run has a leaderboard (`/bd/scores`, biggest escape first), and the server works each escape out again from its paychecks and quits before posting it. `?debug` exposes `window.BD` |
| `/cannonball/` | **Whale Cannonball**, a Dust Bin game: one self-contained page, all drawn in code |
| `/rap/`, `/guitar/` | The Dust Bin games, Rap Battle and Guitar Battle, each opening straight into its game. They run on the fight's page: both are built from `fight/index.html` by `python3 tools/solo-pages.py` (run it again after editing that file) |

The game pages keep their files (`css/`, `js/`, `art/`, `audio/`) at the site root and reach them through `<base href="../">`. Old links that put a game behind `?something` on the home page (`?dip`, `?ride&race=`, `?daily`, `?51`, ...) are forwarded to the right game's page by a script at the top of `index.html`. To add a game: a new folder with its own `index.html` (with `<base href="../">` and its own link preview card in `art/social/`, see `tools/social-cards.js`), plus a cabinet in `index.html`.

The fighting game: a turn-based crypto founder brawl that runs in any browser. It looks like a 2D arcade fighter and plays like a card game: pick one of five buttons, the CPU picks at the same time, a short scene plays, repeat until someone hits 0 HP.

- **Daily Fight:** the same matchup and luck for everyone each day. One try, then share your emoji grid.
- **Free Play:** any fighter against any CPU.
- **Story**: beat five bosses in a row with one founder (Schiff, Dimon, Warren, Sam Bankman-Fried, then WICK, the market itself), with an ally's assist and Satoshi's one revive. See [docs/story/](docs/story/README.md).
- Parody. No wallet, no tokens, no sign-up.

The full design is in **[GAMEPLAN.md](GAMEPLAN.md)**.

## Play it

**On your computer:** download the repo, run `python3 -m http.server` in it, and open `http://localhost:8000`. (Double-clicking `fight/index.html` also works for the fight.)

**On your phone (GitHub Pages, free):**
1. On GitHub, open the repo → **Settings** → **Pages**.
2. Under **Build and deployment**, set Source to **Deploy from a branch**.
3. Pick the branch with the game (e.g. `main`), folder **/ (root)**, then **Save**.
4. After a minute the game is live at `https://<your-github-username>.github.io/proof-of-fight/`.

The game is live at **https://proofoffight.com**: GitHub Pages serves `main`, and the domain (registered at Porkbun) points at it. The `CNAME` file tells GitHub which domain this repo answers to; the old `github.io` address redirects there.

## Tweak it

All numbers and joke lines are in `js/data.js`. After changing numbers, check balance:

```
node tools/sim.js            # win rates per fighter, balanced rules
node tools/sim.js original   # same, with the original draft numbers
node tools/check.js          # rules still behave (Supers can't be dodged, Blind skips a turn, ...)
node tools/dip-sim.js        # Ride the Chart (?ride): bots ride each chain's chart, how far each gets
node tools/wl-sim.js         # Wen Lambo (/lambo/): two bots drive every car down every stage; also checks that runs replay
node tools/dm-sim.js         # Doge Moon Crash (/doge/): two bots fly six daily maps; also checks that runs replay
node tools/sw-sim.js         # Sui Swell (/sui/): two bots surf six daily heats; also checks that heats replay
node tools/hol-check.js      # Higher or Lower (/higher-or-lower/): a year of dailies, no same-tier pairs, same matchups for everyone
```

Add `?speed=0.3` to the URL to play animations faster while testing.

`DAILY_EPOCH` in `js/data.js` sets which date is Daily Fight #1. Move it to launch day so the first public daily is #1.

## Files

| Path | What |
|---|---|
| `index.html`, `css/arcade.css`, `js/arcade.js` | The arcade home page: cabinets, today's dailies, your bests from this browser, live previews drawn in code |
| `fight/index.html` | The fighting game's page (`?rap` and `?guitar` test modes still open from here) |
| `ride/index.html` | Ride the Chart's page |
| `404.html` | Shown for any URL that doesn't exist (GitHub Pages serves it automatically) |
| `css/style.css` | The look |
| `js/data.js` | Fighters, odds, damage, Supers, banners |
| `js/engine.js` | Game rules (no graphics; runs in Node too) |
| `js/app.js` | Screens, animations, Daily Fight, sharing |
| `js/dip-core.js`, `js/dip.js`, `js/dip-chains.js`, `css/dip.css` | Ride the Chart (`/ride`, `?ride`, formerly Buy the Dip at `?dip`): the rules (run in Node too), the drawing and sound (all made in code, no image or audio files), and the chains you can ride (landmarks, made-up future and colors for each) |
| `worker/`, `tools/build-worker.js` | Ride the Chart server: a Cloudflare Worker (`pof-dip.brianboode.workers.dev`) with a D1 database for short race links and the leaderboards. It replays every run before storing it. `node tools/build-worker.js` bundles the game rules with `worker/src/index.js` into `worker/dist/worker.js`; tables are in `worker/schema.sql`. Deploy by hand after any change to it or to a bundled game file: `node tools/build-worker.js`, then `cd worker && npx wrangler deploy` |
| `js/dip-data.js`, `js/dip-data-sol.js`, `js/dip-data-link.js` | Ride the Chart price files: Bitcoin, Solana and Chainlink daily closing prices (see the header of each file for the source) |
| `tools/` | Balance simulator, rules checks, art cut-out, music loop cutter, sound clip cutter, sound level meter |
| `docs/supers/` | Fighter kits (Super concepts, button names), one per fighter, and the slots the game supports |
| `tools/x-bot.js`, `.github/workflows/x-bot.yml` | The @ProofOfFight X bot: one post a day at about 9 AM New York, rotating Sunday game spotlight, Monday Higher or Lower teaser, Tuesday yesterday's Doge Moon champ, Wednesday Daily Fight, Thursday yesterday's Sui Swell champ, Friday a fighter card, Saturday Ride the Chart or Shor Thing champ. A tier move in the last 24 hours takes the day's slot. No one played yesterday? It posts an invite instead. Every post carries a picture rendered from the site by `tools/x-bot-image.js` (game title screen with a champ banner, today's quiz question, the fighter card, the two fighters face to face, the tier list); if the picture fails, it posts the text alone. Never @-mentions real people, never posts a quiz answer, every chain mention carries its $TICKER. `node tools/x-bot.js --week` previews two weeks, `--images=DIR` renders today's picture. Signs in with OAuth 2.0 (`tools/x-auth.js`): repo secrets `X_CLIENT_ID` + `X_CLIENT_SECRET`, then the X Connect workflow once; X's refresh token changes on every use, so the current one lives encrypted on the `x-bot-state` branch (until connected it only prints). `/x-connect/` is where X sends the browser after Authorize; repo variable `X_LINKS=off` drops links (cheaper on X's API) |
| `art/` | Fighter portraits and stage sprites |
| `art/social/`, `tools/social-cards.js` | Link-preview cards (one per page) and the X header; see [docs/social/](docs/social/README.md) |
| `docs/art/` | Art style, Grok prompt templates, which fighters have art |
| `js/audio.js` | Music and sound effects |
| `audio/` | The menu and fight songs; `audio/sfx/` the recorded sounds (free CC0 packs) |
| `docs/audio/` | How the sound works; `?sounds` opens a sound test |
| `docs/social/` | X account kit: profile photo, header, bio, first posts; `art/social/og.jpg` is the link-preview image |
