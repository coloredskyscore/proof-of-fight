# Proof of Fight — Gameplan

**Working title:** Proof of Fight  
**Live URL:** https://proofoffight.com  
**Repo:** `github.com/coloredskyscore/proof-of-fight` (separate project — not coloredskyscore)  
**Status:** First playable build is in the repo (steps 1–2 of the build order). No hosting pointed yet. No wallet. No on-chain mint.

This is the document to build from. If a feature is not in **v1**, it does not get built until the dummy fight is fun.

---

## 0. Changes

### Dec 13, 2026: Shor Thing tap-to-run cards and Daily Chase leaderboard
- **Brian's call:** the title card before each part no longer moves on by itself; it waits for a tap, click or space ("TAP TO RUN").
- **Leaderboard:** the rules moved to `js/st-core.js` (no screen-size dependence, no sin/cos), the game records the ticks where the button changed, and the Worker's `/st/scores` replays the whole chase and only stores it if Keybee is caught on the same tick with the same blocks. Board `st-YYYY-MM-DD`, most blocks first, `day` column = part reached. Initials + top 5 on the game-over screen, Daily Chase only. `node tools/st-sim.js` checks replays. Runs over 30 minutes can't be posted (`MAX_N`).
- Endless courses got new seeds (short random strings); daily courses are unchanged.

### Dec 12, 2026: Shor Thing (proofoffight.com/shor)

Brian's idea: a quantum monster you have to outrun or get "exposed", silly-looking with googly eyes and funny sounds, in a campy horror style. The name is a pun on Shor's algorithm (the math that breaks today's keys) and on creature-feature titles; it nods at the whole B-movie genre and copies no one film's look, setting or music. Its own page and look (`shor/index.html`, `css/st.css`), and a cabinet on the arcade. Tagline: "It came from the future. It wants your keys."

- **Story, places and readability (Dec 12, Brian's notes: too much text to read at speed, too repetitive):** the run is now a six-part B-movie, 400 blocks a part. Between parts the action pauses on an old-movie title card (PART II, the place in dripping green, one line of story; a tap skips it). The parts: The Lab, The Parking Lot, The Expo Hall, The Subway, The Graveyard, The Vault (a big round vault door at the end). After Part VI a "THE END...?" card, then Part VII: The Lab, Again, faster. Each place has its own hazards (`PARTS` in `js/st.js`): reused-address puddles, old-signature barrels, weak-RNG peels, phishing hooks hanging at head height (don't jump), hot wallets rolling at you on fire, zombie hands popping from graves, vault lasers low (jump) or high (don't). The Thing learns tricks: it splits in two (superposition) from Part II and shoots a grabbing arm along the floor from Part IV (a blinking "!" warns; be in the air). No words on the playfield any more: hazards are bold shapes with a glow, backdrops sit under a dark wash, Keybee talks less in bigger bubbles. The lesson moved to the game-over screen ("what got you", by the last hazard you hit) with the part you reached.
- **Keybee redrawn Dec 12** (Brian: it didn't look like a key): now a brass house key standing on its tip, round bow with the keyring hole and the face, a collar, a long blade with cut teeth down one side, little arms and legs. High superposition copy and high crystals moved up to fit the taller key.
- **Brian's calls:** no real chain data in the game (it would need updating whenever a chain ships something, and too much data confuses people), so you don't pick a chain. The hero is a generic, cute key named **Keybee** (KEY-BEE) that talks: "Oh no!", "I'm scared!", "I'm so fat!", "This is so silly!". The monster is just **the Shor Thing**. The FUD-simulator idea is parked; if it comes back, attackers get made-up names, never real companies.
- **One button:** tap to jump, hold to jump higher. Keybee runs on its own; the Thing chases from the left. Running clean gains ground, stumbles give it back. Caught with no armor = EXPOSED (a fake private key is printed, a random loss line, a sad trombone, "THE END...?").
- **Obstacles that are true:** reused-address puddles (slow you down; spending from an address shows its public key), old-signature barrels, weak-RNG banana peels, and more per part (see the story entry above).
- **Armor:** lattice crystals add one step (classic key, hybrid, post-quantum). Armor soaks one hit per step, and full post-quantum armor walks through puddles and makes the Thing bounce off once. But each step makes Keybee chunkier and slower (post-quantum keys really are bigger), so the Thing creeps closer: "I need to lose weight!". Taking or skipping a crystal is the choice.
- **Superposition:** every so often two see-through copies of the Thing float ahead, one low and one high. After about a second it collapses and only one is real: jump the low one, stay down under the high one.
- **Campy touches:** VHS grain, scanlines and a flickering title, closed captions for the Thing ("[WET GURGLING]", "[SLURPING INTENSIFIES]"), chapter cards ("PART II: THE PARKING LOT"). Three settings in turn every 500 blocks: the lab (QUANTUM BREACH alarm), a foggy parking lot, an expo hall after hours (made-up banners only).
- **Modes:** Daily Chase (the same course for everyone that day, seeded by the UTC date; #1 = Dec 12, 2026, launch day; `EPOCH` in `js/st.js`) and Endless. Score = blocks run. Share line copies "Outran the Shor Thing for N blocks". Bests in localStorage `pof-st`; no server leaderboard yet.
- **Music:** Brian's two Suno songs, `audio/st/title.mp3` (title screen) and `audio/st/chase.mp3` (the run), both already near -16 LUFS, re-encoded at 112 kbps. They loop with no gap through Web Audio (`SONGS` at the top of `js/st.js`), and the chase song speeds up 2% per chapter (up to 8%). If a song can't load, a code-made stand-in plays. Both are also on the boombox (SHRED). No game-over song: the sting is a code-made organ chord and sad trombone.
- **Sound effects** are all code-made: Keybee's squeaky gibberish voice, the Thing's kazoo wah-wahs, hiccup, slurp, boing, the title scream.
- `/shor/?debug` exposes `window.POF_ST`; `?auto` lets a bot run (`?auto=endless` for endless).

### Nov 15, 2026: the Boombox (on the hub)

Brian's idea: a boombox on proofoffight.com that plays the songs from every game. His calls: genre radio stations, nonstop play, a randomizer, and the game's name where a radio shows the artist.

- **Five stations** on a tuner dial: 8-BIT 88.3 (Doge Moon Crash's chiptune plus the code-made music of 51% Attack and Ride the Chart), BEATS 96.1 (the 9 Rap Battle beats, full length), SHRED 99.5 (Arena Anthem, Sui Swell, and the boombox exclusives Encore, Wide Open and Lighters Up), BOSS FM 101.5 (the fighting game's dubstep: title, fight, five boss themes, Triumph of Light) and NEON 107.7 (Wen Lambo's 10 songs). 37 songs. The station dial is on top; the transport keys and volume sit under the cassette.
- **Play:** nothing plays until a tap (browsers block sound before one). Then it's nonstop: the next song, and after a station's last song the next station. Tuning a station starts it. Shuffle picks from every station and doesn't repeat until half the songs have played. Lock-screen and headphone controls show the song, the game as the artist, and the station.
- **Looks, all drawn in code:** a graphite 80s boombox with piano keys, two speakers whose cones pump with the bass, an LCD with an equaliser and a seek bar, a cassette whose label names the song and whose reels turn (the tape moves from one reel to the other as the song plays), and the dial with a red needle. A song list below names each song's game, linked to it. While music plays and the boombox is scrolled away, a mini player sits at the bottom of the screen.
- **Files:** `js/boombox.js` (station list, player, drawing), `css/boombox.css`, the section in `index.html`. Extra song files in `audio/box/`, built by `python3 tools/boombox.py PROJECT_FILES RENDER_DIR`: full rap beats and Arena Anthem from the project's Suno files, the fighting game's songs stretched from their seamless loops to about two minutes with a fade (only the loop cuts survive), and the 51% Attack and Ride the Chart music recorded by `node tools/boombox-render.js RENDER_DIR` (Ride's music is a copy of the one in `js/dip.js`). Other songs play the game's own file.
- **Adding a song:** drop the mp3 in `audio/box/` (about -16 LUFS) and add a line to `STATIONS` in `js/boombox.js`. A song made only for the boombox uses game `null` and shows BOOMBOX EXCLUSIVE. Brian is making more rock songs for SHRED (prompts in the project's `boombox/shred-prompts.md`).
- A small music-note icon in the top-right corner of the page jumps to the boombox and glows gold while music plays.
- The station, volume and shuffle are kept in localStorage `pof-bb`.

### Nov 14, 2026: Sui Swell (proofoffight.com/sui)

Brian's idea: a Sui wave surfer. You ride the wave up and down, and when it crests over you the game switches to a first-person view inside the tube. Make it out and the crowd cheers with 80s and 90s surf talk; wipe out and they give a kind "ohhh, good try" instead of a boo. All drawn in code. Its own page and look (`sui/index.html`, `css/sw.css`), and a cabinet on the arcade. Tagline: "Drop in. Get barreled. Stay liquid."

- **One button.** Hold to carve up the face, let go to drop. In the tube the same button stalls.
- **A heat is three waves:** Testnet Ripple (8 ft), Devnet Swell (15 ft), Mainnet Monster (30 ft). Each is faster than the last, with a tighter tube.
- **The ride (side view, 20 seconds):** grab the droplets, keep moving up and down to keep the SPEED meter up (coasting drains it, and at zero the whitewater catches you). Fly off the lip for an air; hold in the air to spin and let go to land on a whole turn (a half turn is a sketchy landing). In the way: FUD buoys, GAS jellyfish, a RUG shark fin at the bottom, a PAPER HANDS gull above the lip. A whale's back at the bottom pumps you into the sky.
- **The tube (first person, 8 seconds), rebuilt Nov 15:** Brian found the first tube (up and down past waterfalls and foam mounds) had no point, and sent a design based on how barrels are really surfed. Now: **hold to stall** (the surfer drags a hand in the wall and sinks deeper), **let go to trim** back toward the exit. Deeper scores faster: 1x, 2x, 3x, MAX. The foam ball sits at the back; stall into it and you wipe out. Foam surges push it forward a few times per wave (more and bigger on the later waves), with a warning. In the last second the barrel closes, so you have to let go and shoot out. Be at MAX within about a second of the exit and it is a SPIT DODGE. Never touching the button rides out safely at 1x. Steering is automatic, so it stays one button. The barrel is drawn as a leaning oval with the open face and the beach in view, after a photo Brian sent. The music gets more muffled the deeper you are.
- **Easier surges** (Nov 15, after Brian found the barrel really hard): the warning comes 1.5 seconds ahead instead of 0.8, surges creep in more slowly and less deep, letting go pulls you back about 40% faster, and the warning zone on the depth bar is bright striped red with a SURGE! label so it stands out from the pink MAX zone.
- **Tube help:** before the tube starts, a card explains it (hold = stall, let go = speed up) and waits for a tap on the first wave, or until you have made a barrel once. A depth bar at the bottom shows where you are between the exit and the foam ball, the multiplier zones, and where a coming surge will reach. Hints say when to hold and when to let go.
- **Judging:** a wave is worth up to 10.00 (10,000 points): droplets 2.40, airs up to 2.00, speed into the tube 0.60, making it out 1.50, time spent deep up to 3.00, spit dodge 0.50. Three judges hold up cards after every wave. The heat is out of 30.
- **Daily Heat:** the same three waves for everyone (seeded by the UTC date), with a leaderboard. **Free Surf:** new waves every heat, best kept on the device.
- **Sui:** the name, the blue palette and a plain water droplet (the pickups and the mark on the board). The droplet is our own drawing, not Sui's logo.
- **Sound:** the song is `audio/sw/sui-swell.mp3`, a surf-rock track Brian made in Suno (added Nov 15). The same song plays on the title, the ride and in the barrel, where a live low-pass filter muffles it more the deeper you go. The sea noise, the crowd cheer and the kind "ohhh" are made in code, as is a stand-in loop that plays until the song has loaded.
- **Leaderboard:** `/sw/scores` on the same Cloudflare Worker as the other games, boards `sw-YYYY-MM-DD`, highest score first. A heat is its recorded input (the ticks on which the button changed); the server surfs it again with `js/sw-core.js` and only takes the score if it comes out the same. Whenever `js/sw-core.js` changes, rebuild and deploy the Worker.
- `js/sw-core.js` is the rules with no drawing (node-runnable, no sin/cos so every machine agrees). `node tools/sw-sim.js` surfs six daily heats with two bots and checks that heats replay.
- `/sui/?debug` exposes `window.POF_SW`; `?auto` lets the bot surf.

### Nov 14, 2026: Doge Moon Crash (proofoffight.com/doge)

Brian's idea: a Flappy-style "to the moon" game with the Doge. Built as a vertical climb, all drawn in code. Its own page and look (`doge/index.html`, `css/dm.css`), and a cabinet on the arcade.

- **The climb:** hold to fire the jetpack, let go to fall; slide a finger or the mouse (or arrow keys) to steer. 384,400 km in five layers: Launchpad, Clouds, Stratosphere, Space, Moon. The meme captions in the sky get more warped the higher you are. The run ends when the doge bonks helmet-first into the moon and a Ð flag goes up. The time to the moon is the score.
- **In the way:** rows of red candles with one gap (some slide), FUD birds, paper-hand ghosts, and per layer: INFLATION weather balloons (Clouds), WHALE AIR jets with a warning (Stratosphere), FUD-SAT satellites and RUG asteroids (Space), falling burning candles with a warning line (Moon). **The dump**, a wall of red candles, rises behind you.
- **Three bones.** A hit costs one and slows you. The third is an OOF: back to the start of that layer with the clock still running. A bone pickup gives one back.
- **Coins and combos:** coins in a row raise the multiplier (wow x2 at 5, much x3 at 12, such x5 at 25) and each step makes you climb 8% faster. Three seconds without a coin loses the streak.
- **Elawn Moosk's posts** (the avatar is Brian's image, `art/dm/elawn.webp`): a good post is 3 seconds of rocket mode, a bad one is 4 seconds of heavy gravity after a one-second warning. **Much wow** is a 7-second shield and coin magnet.
- **Daily Moon:** one map a day, the same for everyone (seeded by the UTC date), with a leaderboard. **Free Flight:** a new random map every run, times kept on the device. Medals: gold 1:48, silver 2:00, bronze 2:20.
- **The dog** is an original code-drawn Shiba astronaut (`js/dm-art.js`); no photo of the real Doge is used. The share picture (1200x675) and the arcade tile use the same drawing.
- **Leaderboard:** `/dm/scores` on the same Cloudflare Worker as Ride the Chart and Wen Lambo, boards `dm-YYYY-MM-DD`. A run is its recorded input (jetpack on or off and the steering target, sampled 30 times a second); the server flies it again with `js/dm-core.js` and only takes the time if it reaches the moon on the same tick. Whenever `js/dm-core.js` changes, rebuild and deploy the Worker.
- `js/dm-core.js` is the rules with no drawing (node-runnable, no sin/cos so every machine agrees). `node tools/dm-sim.js` flies six daily maps with two bots and checks that runs replay.
- `/doge/?debug` exposes `window.POF_DM`; `?auto` lets the bot fly.
- **Music** (Brian's Suno songs, `audio/dm/`): `title.mp3` on the menu, `climb.mp3` during the run (loops from 3.5 s to 106.394 s, skipping its intro and fade-out, and plays 2.5% faster in each layer), `moon-landing.mp3` once after the bonk. Loop points are in `SONGS` in `js/dm.js`. If the climb song can't load, the old code-made tune plays instead. Sound effects stay code-made.

### Nov 14, 2026: Whale Cannonball goes in the Dust Bin

- **Whale Cannonball** (`/cannonball/`): a whale in polka-dot trunks waddles off a 10 m board into a pool of traders on swim rings. Tap to jump (closer to the tip is better), tap again to tuck (nearer the top of the arc is better). The water is a row of springs; traders thrown out of the pool are "shaken out". Three dives, judges' cards. Brian found the water and physics great but not replayable after about ten dives, so it went straight to the Dust Bin. One self-contained page (`cannonball/index.html`), tile art `art/dustbin-cannonball.webp`.

### Nov 14, 2026: Wen Lambo (proofoffight.com/lambo)

A synthwave road-trip racer, all drawn in code: build your car in the garage, drive it to a crypto conference in each city, post it. Its own page and look (`lambo/index.html`, `css/wl.css`), and a cabinet on the arcade.

- **The drive:** a pseudo-3D road (flat segments projected one by one, `js/wl-view.js`). The car accelerates by itself; steer with the arrow keys or by holding a side of the screen, brake with Down or by holding both sides. Running into traffic costs most of your speed; passing a car closely gives a **DRAFT** boost. Off the road is slow.
- **Six stages, unlocked in order:** Miami (Sunset Causeway), Denver (mountains at night, snow), Riviera (coast road), Dubai (desert highway, sand on the road costs grip), Tokyo (rain, less grip, tight bends), The Grid (bonus: rollercoaster hills, lane-changing traffic). Each has its own sky, skyline, roadside, billboards and a finish gantry named after a made-up event (HODL CON, BUIDL WEEK, LE SUMMIT, TOKEN OASIS, NEON BLOCK WEEK, THE MAINNET). No real conference names or logos.
- **Two modes:** Time Trial (clock, traffic, bronze/silver/gold medal times, a ghost of your best run or of the leaderboard's #1) and Cruise (no traffic, no clock, slower, rolls on into the next open stage).
- **Six cars** with their own top speed, acceleration and grip: Nightwedge (wedge supercar) and Big Block (muscle car) from the start, then Niner (rear-engine coupe, after Miami), Strake 80 (80s exotic, after Denver), HODL SUV (after Dubai; keeps most of its speed when it hits traffic) and Bear Market (a slow hatchback, after Tokyo). They nod at kinds of car, copy none, and have no badges (`js/wl-cars.js`, side and rear views).
- **Garage:** paint (13) and finish (gloss, matte, neon, chrome), wheels (5 styles, 6 colours), wing, underglow, decal, and a plate of up to 7 characters. Most parts unlock by finishing stages, a few by winning gold. **Share** makes a 1200x675 picture of the car (with the time, after a run).
- **Radio:** a button while driving (or R) changes station: WAGMI FM 104.2 (outrun: Sunset Causeway, Mile High Midnight, HODL Till Dawn), HODL RADIO 88.8 (city pop and chill: Neon Rain, Chrome Dreams, Bear Market Lounge), DEGEN 99.9 (house and darksynth: Côte d'Azur Overdrive, Desert Run, Mainnet, Liquidation), or off. All are Brian's Suno tracks in `audio/wl/` (leveled to -16 LUFS, 112 kbps). Each stage starts on its own song (Miami Sunset Causeway, Denver Mile High Midnight, Riviera Côte d'Azur Overdrive, Dubai Desert Run, Tokyo Neon Rain, The Grid Mainnet) and switches to that song's station; a retry of the same stage picks the song up where it left off, and Cruise keeps the song going between stages. A station then plays its songs in turn. The pill shows the station and song, and a "now playing" card slides out whenever a song starts. The map, garage and results play **Showroom**, a seamless loop (`MENU` in `js/wl-audio.js`). A station whose files fail to load falls back to a code-made loop.
- **Leaderboards:** one per stage, fastest first, on the same Cloudflare Worker as Ride the Chart (`/wl/scores`). A run is its recorded steering; the server drives it again with `js/wl-core.js` and only takes the time if it comes out the same. The Worker has to be deployed again for this; until then the game says the leaderboard is offline and keeps times on the device.
- `js/wl-core.js` is the rules with no drawing (node-runnable). `node tools/wl-sim.js` drives every car down every stage with two bots and checks that runs replay. Medal times come from the best bot run plus 3%, 10% and 22%.
- `/lambo/?all` opens every stage, car and part. `?debug` exposes `window.POF_WL`; `?auto` lets the bot drive.

### Nov 13, 2026: the Dust Bin

- A **Dust Bin** section under the games on the arcade: where the dumbest game ideas go to die. Each binned idea is a faded, slightly crooked tile (it brightens on hover) that still opens the prototype, with the date it was born and binned.
- First in: **Rap Battle** (Toly vs Vitalik, hosted by MC Satoshi).
- Each binned game has its own page that opens straight into it: `/rap/` and `/guitar/` (← Games goes back to the arcade). They are built from `fight/index.html` by `tools/solo-pages.py`. Old `?rap` and `?guitar` links on the home page forward there; `/fight/?rap` and `/fight/?guitar` still add their buttons to the fight's title.
- Also binned (Nov 13): **Guitar Battle** (Brian likes the idea but doesn't see it working long term).

### Nov 12, 2026: 51% Attack gets its own arcade cabinet

- The arcade's game grid now fits as many cabinets per row as the screen allows (three on a laptop, two on a tablet, one on a phone), so more games can join.
- **51% Attack** moves out of the lab into a full cabinet: a live network drawn in code where red attackers take nodes and the meter climbs toward 51%, its own logo, and a DEFEND button. Your unlocked story stage shows on it.
- `/51/` is now public: no more `noindex`, plus its own link preview (`art/social/a51-og.jpg`).
- The In the Lab row is gone for now; a line under the games asks for ideas on X.

### Nov 12, 2026: 51% Attack replaces Tower Defense in the arcade

- The old Tower Defense test (`?td`) is gone: its code, its Grok art (`art/td/`) and its tools. 51% Attack (`/51/`) replaced it.
- The arcade's In the Lab row now has a **51% Attack** tile (a little network drawn in code) that opens `/51/` to play. The page stays out of search until it launches.

### Nov 12, 2026: proofoffight.com becomes an arcade

Proof of Fight is now the brand for a set of games. The home page is an arcade, and each game has its own address:
- **`proofoffight.com`:** the arcade. The Proof of Fight logo, a **Today** strip (today's Daily Fight matchup with the countdown to the next one, and today's Daily Coin), then one cabinet per game, each in that game's own look: the fight with today's two daily fighters on a night skyline, and Ride the Chart with an orb riding Bitcoin's real chart. Each cabinet shows your best from this browser (story boss, daily streak, best month ridden). **In the Lab** teases Tower Defense (coming soon) and the next game. Guitar Battle and Rap Battle are not shown.
- **`/fight/`:** the fighting game, unchanged, with a **More games** link back to the arcade. Its test modes still work (`/fight/?rap`, `?guitar`).
- **`/ride/`:** Ride the Chart on its own page (it no longer loads the fight's files). Race links now read `proofoffight.com/ride/?race=...`.
- **Old links still work:** anything with `?` on the home page is forwarded: `?ride`, `?dip` and `?race=` to `/ride/`, everything else to `/fight/`.

### Nov 11, 2026: Ride the Chart (proofoffight.com/ride; was Buy the Dip at ?dip)

Renamed from Buy the Dip on Nov 12 ("Buy the dip" is now the tagline). At `proofoffight.com/ride` (a small page with its own link preview that opens `/?ride`; old `?dip` links still work), on its own screen with its own look (no 16-bit art, no roster): a one-button arcade ride.

- **The idea:** the ground is Bitcoin's real price chart, 2010 to 20 Nov 2026, day by day. A ball rolls and flies along it, left to right, through time. Down slopes are red and up slopes are green. Hold the button on red to get heavy and dive for speed; let go on green to launch. A liquidation wall chases from behind and speeds up as the years pass. A run lasts from 20 seconds to about two minutes.
- **Scoring:** sats for distance, for the gold sats in the air and on the dips, and for every perfect landing (a smooth landing on a down slope). Three perfect landings in a row start a Bull Run: faster, sats count double. The end screen says which month and year you reached, and Share draws a picture of the chart with the spot you were liquidated.
- **Score breakdown:** the end screen leads with the month reached, then the total split into Distance (10 per day ridden), Pickups (25 per gold coin, 50 in a Bull Run) and Landings (100 times the streak, up to 500).
- **Ghost races:** every run is recorded (hold toggles plus a snapshot every 10 seconds, packed into URL-safe base64; older g1 links still work). Your best run on each chain rides along as a see-through orb (YOUR BEST). Share puts the run in the link (`?dip&race=...`), and whoever opens it races THEIR RUN on the same chain, with no server. A Daily Coin race only counts on the same day. The end screen says who won.
- **Short links and leaderboards:** a Cloudflare Worker with D1 (`worker/`). As a run ends, the game stores it and gets a short id, so Send Race Link sends `proofoffight.com/?dip&r=<id>` (the long `race=` link is the fallback if the server can't be reached). Leaderboards: one per chain plus one per day for Daily Coin, three-letter initials, posted from the end screen; the menu's LEADERBOARD shows the top 10 with a RACE button per row. The Worker replays every run and turns away any whose score doesn't match.
- **Mystery Chart (daily, Nov 12):** replaced the made-up Daily Coin, which Brian didn't like. The date picks one of the chains and a real starting day (at least 1,200 real days ahead), then the ride runs on through that coin's history and its made-up future. The coin, the dates and the price stay hidden (the HUD shows the move since the start, the backdrop shows ???) until the end screen reveals them: "It was Bitcoin! 1,182 days, DEC 2013 to MAR 2017." Scored in points; one leaderboard per day.
- **Chainlink (Nov 13):** Ride Chainlink, 2017 on (Coin Metrics, then Binance LINKUSDT from 2026-05-24), score in juels, white up slopes and Chainlink-blue down slopes with an orange-red wall. Its made-up future is Claude's guess in Solana's shape (floor $7.19, ~$37, ~$80, ends at $100). It joins the Mystery Chart pool from 2026-11-14 (`mysterySince`), so earlier days keep their charts.
- **Chains:** Ride Bitcoin and Ride Solana (each its own colors and sound of money: sats for Bitcoin, lamports for Solana), plus the daily Mystery Chart. Each chain is one entry in `js/dip-chains.js` (landmarks, made-up future, colors) plus one price file, so adding another is small. Bitcoin is orange with green and red slopes; Solana is green and purple, with magenta for the liquidation wall. Solana's chart is Binance SOLUSDT daily closes from 11 Aug 2020 (Coin Metrics has no usable Solana price), and its made-up future holds above $62 (the June 2026 low), tops near $300, pulls back, runs to about $700, pulls back, and ends the game at $1,000.
- **The Bitcoin chart:** the real one, then a scripted made-up future past the end of the data: it never drops under $41,000 (the floor was $68,000, then $52,000, until the November and December 2026 crashes went through it), the next bull market tops near $200,000, pulls back, runs to about $600,000, pulls back again, and the game ends at $1,000,000 in early 2035; the daily wobble around that path is seeded, so it is the same for everybody), and Daily Coin (a made-up coin seeded by the date, the same for everybody that day).
- **The chart as ground:** the long climb is flattened out so the ground rolls (otherwise it is one sixteen-year uphill); the weeks and months are the hills. The real price, the date and the landmarks (halvings, tops, collapses) are shown as you pass them, and the whole real chart is the progress bar.
- **All made in code:** one canvas, no image or audio files. The sky's color follows the market's mood, the music adds drums as you speed up and an arpeggio during a Bull Run.
- **Balance:** `node tools/dip-sim.js`. A player who never presses dies in late 2012; pressing a little late every time reaches 2021; the look-ahead bot never dies.
- `?dip&debug` exposes `window.POF_DIP`; `?dip&auto` lets the bot play.

### Nov 7, 2026: Tower Defense test (?td), step 1 of 3

A hidden test mode at `proofoffight.com/?td`: a **Tower Defense** button appears on the title screen. Real time, not turns. The full design (towers, maps, enemies, base, story) is in the project's design doc; this is step 1, the core loop on one map.
- **The Hearing:** a 12 x 20 tile map in a three-quarter top-down view, fitted to Grok's painting. Aides pour out of the Capitol door, down the plaza steps (height 2), across a terrace (height 1) and over the lawn (height 0, with a raised mound and a hill) to Toly's validator node. A tower gets +1 range for each level of high ground.
- **Toly's four towers,** the fight mode's four buttons under his move names: **Comrades** (Strike: fast tracers, the only one that hits flyers), **Seed Vault** (Privacy: a fog field that slows 40%), **Slop Cannon** (Mint: lobbed coin bombs with splash, ground only) and **MEV Hunt** (Rug: sits beside the path, throws a rug that yanks an enemy back 1.5 tiles and ignores armor). Build on any open tile off the path; tap a tower to see its range or sell it for 70%.
- **Tokens:** 300 to start, paid per takedown plus a wave-clear bonus. Calling the next wave early pays 2 tokens per second left on the 15-second countdown.
- **15 waves** of aides, interns (swarms), lobbyists (sprinters), filing cabinets (armored), subpoenas (flyers), coffee runners (heal others) and The Filibuster (a mini-boss stack of bills) on waves 5, 10, 14 and 15. Enemy health grows 12% a wave. Leaks cost the node 1 integrity (3 for a cabinet, 8 for the Filibuster) out of 20.
- **The look:** Grok paintings for the map, the four towers, the seven enemies and Toly's node, in the fight mode's 16-bit style, all in `art/td/`. The map painting is stretched a few percent in places by `tools/td_map.py` so every straight run of its path sits on a row or column of tiles; the sprites are cut from Grok sheets by `tools/td_art.py`. Each sprite painting is one pose, so the code adds the life: the people sway and bob as they walk and squash on each footfall, the subpoena flaps, a tower turns to face its target, the turret recoils, the mortar squashes when it fires, the rug frame lunges, a hit flashes the enemy white, the fog casts slowed enemies blue, and the node's lights shimmer with a scan running down the rack and blink red as it fails. Tracers and coin arcs with glow, the VHS break-up on every takedown, tokens flying to the counter, a red edge flash on a leak, a smoking node at low integrity, and the light going from day to dusk to a red night over the waves. 2x speed and pause.
- **Balance:** `node tools/td-sim.js` has bots play the stage. A sensible mix wins; one-tower builds fall around waves 11 to 14.
- **Next (step 2):** upgrades with the tier 3 split, Toly's signature tower, tower chatter, Red Tape, the Warren walk, ally strike, Satoshi's save, stars and the between-stage upgrade screen.

### Oct 11, 2026: Rap Battle test (?rap)

A hidden test mode at `proofoffight.com/?rap`: a **Rap Battle** button appears on the title screen. Pick Toly or Vitalik; MC Satoshi hosts.
- **The intro:** the host welcomes the crowd, explains the rules (first battle of a visit only), and introduces each rapper while pointing at them. Then you call **heads or tails** and the coin flips; whoever wins the toss raps first. *Skip intro* jumps to the toss, and *Run it back* gets a one-line intro.
- **Three rounds, a new beat each.** The host calls the DJ, who scratches and spins up the next beat. Rounds 1 and 2 get an East Coast and a West Coast beat in random order, and the final round gets a serious battle beat. Each style draws from its Suno tracks in `audio/rap/` (9 slots, 3 per style, tracked in the project's `rap-battle/prompts.md`), cut to loop on a bar line with `tools/music.py`. `TRACKS` in `js/rap.js` holds each track's measured tempo and first downbeat, so the words land on its beat. A style with no track yet plays a synth stand-in. All nine are in: East Coast **Detroit**, **Glitch Chop** and **Cold Streets**, West Coast **Gangsta**, **The Bounce** and **Night Ride**, and battle beats **Final Round**, **The Riff** and **Showdown** (84 to 100 BPM). The toss winner goes first, and the order flips each round. When the CPU opens a round, the beat rides for two bars before it raps, so you hear the beat first.
- **Turns:** each rapper gets two couplets per round. Before each couplet you tap a tier, **Safe 75%** (lame but likable), **Spicy 50%** (real jabs) or **Nuclear 25%** (controversial), and get a random couplet from it; you only see the bars when they're rapped. You pick the next tier while the current couplet is still playing. On your very last pick, the nuclear slot becomes your closer: Toly's **Skibidi mode** (`SLOP, KINO, SKIBIDI BOP`) or Vitalik's **Badger mode**, both 35% and rapped in double time.
- **The needle moves during the raps:** at each punchline the crowd laughs (safe), oohs (spicy) or loses it (nuclear) and the meter swings that way; a miss gets a groan and gives a little back. After each turn the crowd cheers, gives some love, or boos, but that verdict doesn't move the needle.
- **The decision:** the host points at the loser first (scattered cheers and boos), then the winner (a roar). The needle decides who is who.
- **Lyrics:** 26 or 27 couplets per rapper (8 corny safe ones, 10 or 11 spicy, 7 or 9 nuclear) plus a closer and the host's intro line, drawn without repeats, in `js/rap-lyrics.js`.
- The rappers and host "talk" in chiptune babble (a blip per syllable, on the beat). No real or cloned voices.
- **Poses:** each rapper gets four Grok poses: rap, listen, lose and win (prompts in the project's `rap-battle/prompts.md`, made into sprites with `tools/poses.py`). Toly scrolls his phone while the other rapper raps, drops it when he loses, and mic-drops when he wins. Vitalik points at his rival when he raps, crosses his arms to listen, spills his tea when he loses, and takes a smug sip when he wins. Every rapper is drawn to one scale at his real height (Toly 5'10", Vitalik 6'1"), so the taller one stands taller in every pose. A rapper without poses leans, dims or slumps his stage sprite instead. The host's hype and point poses are still to come.
- **The crowd:** the bottom of the stage is the audience seen from behind, two rows of pixel people drawn in code, each with their own hair, skin and shirt, lit along their top edges by each rapper's color on his side. They nod on the beat, jump with hands up and phones out on a hype, put their hands on their heads for an ooh, and shake their heads and give a thumbs down under red light on a boo. The side winning the meter gets the brighter light. The rappers stand on the stage's lit front edge, with their name tags over the crowd. Still to come: a venue backdrop from Grok and real crowd sound clips (both listed in the project's `rap-battle/prompts.md`).
- Code: `js/rap.js`, `js/rap-lyrics.js`, `js/rap-crowd.js`, `css/rap.css`. Nothing changes without `?rap`.

### Oct 7, 2026: CZ and Adeniyi join the roster

Fighters nine and ten. Details: [docs/supers/cz.md](docs/supers/cz.md), [docs/supers/adeniyi.md](docs/supers/adeniyi.md).
- **CZ:** 🔐 SAFU (`FUNDS ARE SAFU`), 4️⃣ Ignore FUD, 📋 Top 4 List 45% (`1, 2, 3, 4.` / `ONLY GOT TO 3`), 🛥️ Da Moon 25% (`TO DA MOON` / `STILL DOCKED`).
  - **Ignore FUD** is the strongest brace in the game: it always works, red and pink do nothing to him (a big `4.` pops up), purple does half.
  - **Super "4":** the white Nissan SUV rolls in (`MY LAMBORGHINI`), and FUD, FAKE NEWS and ATTACKS shatter. 20 damage, then he's FUD-proof this turn and next. KO: `4 MONTHS`. Loses: `BACK TO GIGGLE ACADEMY`.
- **Adeniyi:** 🆓 Zero Fee (`NO FEE. STILL HITS.`), 🦭 Walrus 40%, 🎲 YOLO 45% (`ALL GOOD THINGS COME TO THOSE WHO… YOLO` / `…WAIT`), 🤖 Agents 24/7 25% (`AGENTS NEVER SLEEP` / `THE AGENT HALLUCINATED`).
  - **Walrus** stores a hit he dodged and adds it to his next hit that lands (`MEMWAL REMEMBERS`).
  - **Super "Agent Swarm":** a water wave of little agents, 8 hits of 4. `YOU HAVE NO IDEA HOW FAST`. KO: `MATERIALISED.` Loses: `SEE YOU IN CYCLE 2`.
- **Art and sound:** portraits and 16-bit sprites, and their own sound effects.
- **Daily Fight:** both join the daily draw on Oct 12, with Sergey. They're in Free play right away.
- The title intro fits ten portraits on the half-beats before the drop.

### Oct 5, 2026: domain, favicon, launch kit and link previews

- **proofoffight.com is live** (GitHub Pages, DNS at Porkbun), and hello@proofoffight.com forwards to the project inbox.
- **Link previews:** shared links now show a big card (all eight fighters facing off) instead of a tiny square, credited to @ProofOfFight. The image is `art/social/og.jpg`.
- **Favicon:** a gold PF tile in the browser tab (16, 32 and 48 px, drawn at each size so it stays sharp) and the full logo as the phone home-screen icon. It replaces the 🥊 emoji, which some browsers didn't show.
- **X account kit** in [docs/social/](docs/social/README.md): profile photo, header, handle and bio, a pinned launch post, and two weeks of posts (one spotlight per fighter, the Daily Fight, rivalries, a poll).
- **Launch clip:** 23 seconds, vertical, with the game's own sound, cut from a real fight with lucky dice (real damage and odds).

### Oct 4, 2026 (night): new win, lose and hit sounds

Picked by ear from free CC0 sound packs (Kenney, OpenGameArt). Details and credits: [docs/audio/README.md](docs/audio/README.md#recorded-sounds-picked-oct-4-2026).
- **You win / You lose:** two chiptune tunes replace the old jingles.
- **Punches:** a real punch for red and pink hits, a bigger one for purple and Super hits.
- **K.O.:** a heavy boxing bell rings over the boom.
- **Super ready** chime and a softer **button tap**.
- Each fighter's own sounds are unchanged. If a file can't load, the old synth sound plays.

### Oct 4, 2026 (later): Sergey joins the roster

The eighth fighter, and the first of the three new ones (CZ and Adeniyi wait on their art). Details: [docs/supers/sergey.md](docs/supers/sergey.md).
- **Buttons:** 📡 CCIP (`THE DATA ARRIVED`), 👕 The Shirt, 🏦 Bank Pilot 50% (`LIVE AT SIBOS` / `STILL A PILOT`), 💰 Next $600T 15% (`THE NEXT $600 TRILLION` / `NO PRICE CALLS`).
- **The Shirt** is a new kind of blue button: he never hides (their attack still lands), but when it works (30%) they stare at the pattern and **lose their next turn** (👀 STARING, `LOST IN THE PATTERN`).
- **Super: Link Marines.** The target says `THE TOKEN ISN'T NEEDED`; a column of Marines in helmets and blue flannel charges through them (one carries a `$1,000 EOY` sign). `$34 TRILLION`. 4 hits of 6, and they lose 3 Blocks. KO: `THE TOKEN IS NEEDED`. CPU after-Super: `STAY POOR`. Loses: `SEE YOU AT SIBOS`. Beating Garlinghouse: `THE MARINES OUTRANK THE ARMY`.
- **Art and sound:** portrait and 16-bit sprite (the sprite's gray plaid tinted to match the portrait's blue), and his own sound effects (data chirp, hypnotic warble, PA chime, a busy signal for NO PRICE CALLS, a bugle charge for the Marines).
- **Daily Fight:** he's in Free play now and joins the daily draw on Oct 12, so no day's matchup changes halfway through. A daily in progress also remembers its matchup.
- The title intro fits eight portraits on the beats before the drop (half-beats once there are more than eight).

### Oct 4, 2026: How to Play brought up to date

The help screen still described the old generic buttons (Strike / Privacy / Mint / Rug, "ARTWORK SUCKS"). It's now built from the game data, so it can't drift again:
- Opened in a fight, it shows **your fighter's** buttons, damage and odds (Toly: Comrades, Seed Vault 35%, Slop Cannon 50%, MEV Hunt 30%) and what your Super does.
- From the menu, it explains the five jobs by color, notes that every fighter renames them, and calls out Saylor's own numbers.
- New: a **Supers** list (what each one actually does, from its real effect), the **Braced** status, the 30-turn rule (more HP left wins, ties go to you), and sound switches and keyboard keys.

### Oct 3, 2026 (evening): sound

Music and sound effects. Details: [docs/audio/README.md](docs/audio/README.md).
- **PRESS START:** every visit opens on it (browsers need a tap before sound). The tap starts the menu song two bars before its drop; a portrait pops in on each beat and the logo slams in on the drop.
- **Two songs** (made in Suno): a dubstep menu track and a 16-bit dubstep fight track, cut into seamless loops on bar lines. The fight song ducks under Supers and cuts at the K.O.; the menu song returns on the result screen.
- **About 70 synthesized arcade sound effects:** every fighter's buttons (land and flop) and every Super, timed to its animation. Plus a K.O. sting, win/lose jingles, a Super-ready chime and button taps.
- **Switches:** Music and Sounds on the title screen, a mute button in the fight HUD. `?sounds` opens a sound test with every sound by name.
- Long fighter names (Garlinghouse) now shrink to fit the fight HUD instead of being cut off.

### Oct 3, 2026: Charles's Super cleaned up, KO lines fixed

- **Midnight Express is readable now.** The peer-reviewer emojis are gone (they didn't read for casual players). Instead Charles is on a video, `SURPRISE AMA` at `0:07 / 3:47:12`, and his captions type at reading speed: `SO, TO GIVE SOME CONTEXT,` / `BACK IN 2015 WE—`. The lights go out mid-word, a 💤 rises (the Sleep effect explained), then `MIDNIGHT EXPRESS` / `BIGGER THAN ZCASH` with time to read them. About 5 seconds; tap to skip still works.
- **KO lines match the button.** A renamed button without its own KO line now finishes with its success line, so a Peer Review KO reads `PEER REVIEWED` instead of the generic `JPEG TO THE FACE`. Same for every fighter's pink and purple buttons (Slop Cannon: `SLOP, KINO, SKIBIDI BOP`, Lawsuit: `WE WILL PREVAIL`, Leios: `THE MAGIC OF LEIOS`, ...).
- **Charles's portrait** no longer shows a strip of red under his shirt in the round frames. The art tool now warns when a crop would cause that.
- **Landscape phones:** Super cut-ins get a smaller portrait and text so everything fits; Charles's video, Toly's brochure and Saylor's chart move to the side.

### Oct 2–3, 2026: fighter art for all seven

The art style is locked. Fighters get it one at a time. Guide, prompts and status: [docs/art/README.md](docs/art/README.md).
- **Portraits** are late-90s arcade character-select art (1:1); **bodies** are 16-bit pixel sprites (2:3). Both made in Grok Imagine. The joke is drawing the founders dead serious; the outfit carries the comedy.
- **Vitalik:** a glaring portrait in a purple unicorn tee on the title screen, picker, cut-in and result card; on stage, a lanky 16-bit sprite holding his green tea, standing a bit taller than the block bodies. When KO'd he falls flat on his back.
- **Toly:** a portrait in a black cap, blazer and headset mic; on stage, a 16-bit sprite holding a phone up at his opponent like he's selling it. Grok put the Solana logo on his cap in both images; it's painted out (no chain logos).
- **Mert:** bald with the shine, full beard, black tee; on stage, khakis, a tattoo sleeve and shades hooked on his collar. In his Super the sun beam now comes off the top of his portrait's dome.
- **Garlinghouse:** gray hair, stubble, navy suit with an open white collar; on stage he carries a beat-up leather briefcase (Settle, Lawsuit, the SEC years).
- **Adam Back:** orange cap worn backwards, wire glasses, gray beard, striped shirt over a blue tee; on stage he carries a miner's pickaxe (proof of work, his ⛏️ Hashcash button).
- **Charles:** the one fighter drawn grinning (he smiles in every photo): cowboy hat, glasses, beard, blue plaid; on stage, cowboy boots and a stack of papers under his arm (Peer Review).
- **Saylor:** gray hair, charcoal suit, orange tie; on stage he holds up a plain orange shield (his 🛡️ STRF brace, Bitcoin orange without the logo).
- In the Badger Dance Vitalik now wears the same purple unicorn tee (the old blue tee had an Ethereum-style diamond, and the rules say no chain logos).
- The title screen, picker, cut-ins, stage and result card now show real art for the whole roster. A future fighter without art falls back to the emoji and block body.

### Oct 2, 2026 (late night, later): Toly's buttons

Full concept and build notes: [docs/supers/toly.md](docs/supers/toly.md). His Super stays exactly as it is; the phone is the whole show.
- **Buttons:** ✊ Comrades (KO: `CHEAP FAST CHAIN GUD`) · 🗝️ Seed Vault (`SEED VAULT HAS THE KEYS` / `THE PHONE IS THE SHOW`) · 🗑️ Slop Cannon (`SLOP, KINO, SKIBIDI BOP` / `NOT IN PROD`) · 🥪 MEV Hunt (`DRONE THE SANDWICHERS` / `OUTAGE HIT THE BRIDGE`; `150MS FINALITY` when it hits someone who hid). Numbers unchanged.
- **Slop Cannon two turns running:** a pink `NO CHILL` pops over him (new repeat-line slot).
- `YOU GONNA GET WHAT YOU GONNA GET` when he loses, over him and on the result card.
- All seven fighters now have their own button names. Strike / Privacy / Mint / Rug remain the names of the jobs (help screen, docs).

### Oct 2, 2026 (late night): Vitalik's kit and the Badger Dance

Full concept and build notes: [docs/supers/vitalik.md](docs/supers/vitalik.md). His Super is renamed from Ultra Sound Moves to **Badger Dance**.
- **The cut-in is now the badger dance** from the conference video: a green screen of black-and-white badgers and a stage of people in lanyards, Vitalik front and center, everyone's arms straight out and flapping in sync. Same hypnosis effect (15 dmg + Hypnotized).
- When someone he hypnotized hits themselves: `DEFENSIVE ACCELERATION` (d/acc). Super KO `THERE IS ONLY LOVE`, loser wears the Milady PFP (🎀). `MILADY IS BACK` after CPU Vitalik's Super.
- **Buttons:** 📝 Essay Drop (KO: `READ THE BLOG POST`) · 🫥 Privacy Pool (`FIGHT CHAT CONTROL` / `I CHOOSE BALANCE`) · 🧸 Soulbound (`NON-TRANSFERABLE` / `SOULBOUND AND ALSO UGLY`) · 🌱 Public Goods (`QUADRATIC FUNDING` / `UNDERFUNDED`). `SOUNDPROOF WALL` when an attack misses him. He holds a 🍵 on stage.

### Oct 2, 2026 (night): Adam Back's kit

Full concept and build notes: [docs/supers/adam.md](docs/supers/adam.md). The joke is his tone: short, technical, slightly smug, the other chain already lost.
- **Correction:** his old Super line `80 BYTES. NOT ONE MORE.` had him arguing the opposite of his real position (he backed lifting the limit). Now `FORK AROUND AND FIND OUT`. The OP_RETURN gun stays.
- **Buttons:** ⛏️ Hashcash (KO: `GAME OVER`) · 🧅 Cypherpunk (`PRIORITIZE 1` / `FILTERED BY KNOTS`) · 🖼️ Inscription (`FEES ARE THE FILTER` / `THAT'S NOT WHAT BITCOIN IS FOR`) · 🍴 Soft Fork (`THE LAST SOFT-FORK` / `NOT BY POPULAR VOTE`). Numbers unchanged.
- **Super KO** `CHECKMATE FORKERS`, the loser holds 🧂. `SALTY TEARS` when the gun strips a HODL; `SIT BY THE MEMPOOL LONG ENOUGH` after CPU Adam's Super.
- All seven fighters now have their new kits.

### Oct 2, 2026 (evening): Garlinghouse's kit

Full concept and build notes: [docs/supers/garlinghouse.md](docs/supers/garlinghouse.md). He's the straight man; the price calls belong to the crowd.
- **Buttons:** 💸 Settle (KO: `PERFECT CAN'T BE THE ENEMY OF GOOD`) · 🏛️ In The Room, now 25% (`PROUD TO BE IN THE ROOM` / `BLOCKED BY THE ANTI-CRYPTO ARMY`) · 💵 RLUSD (`YOU'LL HEAR IT FROM RIPPLE FIRST` / `UTILITY TBD`) · ⚖️ Lawsuit, now 20% (`WE WILL PREVAIL` / `I'M NOT SURPRISED. I'M PISSED.`).
- **Super: XRP Army** keeps its 5 × 5 chip damage, with a TikToker yelling `$589 BY FRIDAY`, a `SWIFT IS DEAD` sign, a gold truck at 1940 speed, and Garlinghouse saying `RIPPLE 3, SEC 0`. KO `WE WON. THEY LOST.`
- `HOW ARE PEOPLE STILL FIGHTING THIS?!` after CPU Garlinghouse's Super; `THIS ONE STINGS` when he loses (new loser-line slot, shown on the result card).
- CPU Garlinghouse was the hardest opponent (players won 54%); now about 68%, like everyone else.

### Oct 2, 2026 (later): Charles's Midnight kit

Full concept and build notes: [docs/supers/charles.md](docs/supers/charles.md).
- **Buttons:** 🧊 Glacier Drop (KO: `BANK THE UNBANKED`) · 🔏 ZK Proof, now 55% (`SELECTIVE DISCLOSURE` / `WELCOME TO FUD LAND`) · 📜 Peer Review (`PEER REVIEWED` / `REVISE AND RESUBMIT`) · ✨ Leios (`THE MAGIC OF LEIOS` / `ROADMAP SAYS Q4`).
- **Super: Midnight Express** replaces Peer Review, same effect (15 dmg + Sleep + they lose 3 Blocks): the peer reviewers nod, his sentence types out, the lights go out mid-word, then `MIDNIGHT EXPRESS` / `BIGGER THAN ZCASH`. KO `LFG 2027`.
- `I AM NOT ACCOUNTABLE` when an attack misses him; `I'M HERE TO STAY` after CPU Charles's Super; `DEAL WITH IT.` on the opponent's sleeping turn; `BIGGER THAN ZOLANA` when he beats Mert.
- Share text keeps acronyms as written (`LFG 2027`, not "Lfg 2027").

### Oct 2, 2026: MSTR replaces STRD on Saylor's purple button

📈 **MSTR** *Strategy*: the common stock gets the big-gamble button. **High beta:** when it lands it rolls anywhere from 15 to 45 damage (average 30, the same as STRD had, so balance holds: still 75%). 25%, steals 2 Blocks, hits through dodges. Lands: `INFINITE MONEY GLITCH` with a green `MSTR ▲ 37%` ticker over Saylor (the roll is the day's move). Flops: `mNAV BELOW 1` / `MSTR ▼`. KO with it: `NUMBER GO UP`. STRD is retired; its lines stay in docs/supers/saylor.md.

### Oct 1, 2026 (later): Saylor's ticker kit

Full concept and build notes: [docs/supers/saylor.md](docs/supers/saylor.md). Saylor is the first fighter whose buttons also *work* differently, not just renamed:
- 📬 **STRC** (red): 10 dmg, always. KO line `STRETCH`.
- 🛡️ **STRF** (blue): never hides. Always works, halves Strike/Mint/Rug damage this turn, +1 Block. `SENIOR CLAIM`.
- 🔄 **STRK** (pink): 20 dmg, 45%. `CONVERTED` / `STILL PREFERRED`.
- 🎲 **STRD** (purple): 30 dmg, 25%, steals 2 Blocks, hits through dodges. `STRIDE CLEARED` / `DIVIDEND FORFEITED`.
- **Super: Another Orange Dot**: orange dots stamp onto his tracker chart, `A LITTLE MORE ORANGE`, 25 dmg + HODL. A Super KO plays the astronaut DJ (`FIAT AS A STORE OF VALUE` / `WE CALL THEM POOR`), and the loser holds 💵.
- Saylor beating Toly reads `THERE IS NO SECOND BEST`. CPU Saylor after his Super: `THE NEXT DOT IS THE IMPORTANT ONE`.
- HP back to 100: STRF is his tank move now. Simulated, he's exactly as strong as before (75% for a sensible player), and turtling behind STRF doesn't work (2%).
- Footer now says "Not financial advice." (real securities on the buttons).

### Oct 1, 2026: Mert's kit, and fighters can rename their buttons

Full concept and build notes: [docs/supers/mert.md](docs/supers/mert.md).
- **Per-fighter button names.** Every fighter keeps the same five buttons, colors, jobs and numbers, but can rename the first four with their own emoji and banner lines (section 6). Mert is first: 🗯️ Shitpost · 🕶️ Zolana · 🪙 Memecoin · ⛔ Rate Limit. Everyone else keeps Strike / Privacy / Mint / Rug until their names are drafted. The opponent's move label above their head is tinted by job, so a renamed button still reads as "the big gamble".
- **Mert's Super is now CEO of Helium:** the name card flickers HELIUS → HELIUM → HIVEMAPPER, sun off the dome, `THE RPCS DID THIS`, 8 damage + Blind, KO `TRILLIONS` (loser holds a 🎈). Blinded opponents get `WHO WAS THAT` and a 🙈 on their skipped turn. Mert's head is now 👨‍🦲.

### Sept 30, 2026: Toly's Super is now Second Best Salesman

Full concept and build notes: [docs/supers/toly.md](docs/supers/toly.md). Same 35-damage nuke, new everything else: he sells the opponent a phone so hard it counts as a haymaker. KO line `HATER CONVERTED`. Toly beating Saylor (any move) reads `THERE IS A SECOND BEST`. Firedancer is retired from the screen. Super concepts now live in `docs/supers/`, one file per fighter.

### Sept 28, 2026: first playable build

Everything below this section already reflects these changes. The exact numbers live in `js/data.js`.

- **Balance fix.** In the draft numbers, Strike beat Mint and Rug on average for every character, so spamming Strike won 76–91% of fights and the jokes lived on the losing buttons. New numbers: Strike 10, Mint 24, Rug 36, and **Rug hits Hidden targets** ("you can't hide from a rug"). Saylor starts at 105 HP. The draft numbers were selectable on the title screen as "Original draft numbers" until Oct 9, 2026, when the picker was removed (nobody knew what it meant); Free play always uses the balanced numbers, and old result links keep the rules they were played with.
- **Contradiction 1 fixed (XRP Army vs Hidden).** Supers can't be dodged, full stop. XRP Army always lands.
- **Contradiction 2 fixed (CPU Super timing).** The CPU always fires its Super the turn its meter reaches 10. The per-character timing rules are gone. The player gets an on-screen warning that turn.
- **Contradiction 3 fixed (missing numbers).** Every Super, the Rug recoil, status durations and the exact turn order now have numbers (sections 6, 7, 10, 11).
- **Vitalik's Super is now Ultra Sound Moves.** An awkward arms-out dance in front of a big screen of dancing bears doing the same thing. It hypnotizes: the target's next attack hits themselves. Soulbound Teddy is retired; the Teddy and Reviewed statuses are gone.
- **Daily Fight moved into v1** (section 14). Wordle model: same matchup and luck for everyone each day, one try, share an emoji grid.
- **Phone-first layout.** Portrait, no rotation needed. Landscape phones get a side-by-side layout.
- Supers for Charles, Adam and Vitalik were bumped after balance simulations (`node tools/sim.js`).

---

## 1. What this game is

A browser game. Single player vs the computer.

It *looks* like a 2D arcade fighter (Street Fighter / Tekken stage, two sprites, super name-card). It *plays* turn-based. You tap a button, the CPU taps a button, a short scene plays, numbers resolve, repeat until someone hits 0 HP.

It is not:

- Real-time fighting with combos and hitboxes
- Simultaneous lock-in PvP with another human
- A campaign / party RPG
- An on-chain STEPN-style mint economy
- Anything connected to coloredskyscore.com

Players will open a link, play today's Daily Fight (or pick a fighter in Free Play), then share the result.

---

## 2. Separation rules (non-negotiable)

Proof of Fight and coloredsky score are different products.

| Thing | Proof of Fight | coloredsky score |
|---|---|---|
| Domain | proofoffight.com only | coloredskyscore.com only |
| GitHub repo | `proof-of-fight` | `coloredskyscore` |
| Branding | Game title, fighter art, joke copy | Ratings dashboard |
| Footer / links | Do not link the score site | Do not link the game |
| Hosting | Own Pages / Cloudflare project | Existing Pages project |

Same GitHub *account* is fine. Same brand, domain, favicon, or CNAME is not.

Porkbun is the domain registrar only. Do not buy Porkbun hosting (Link in Bio, Articulation, cPanel, Static Hosting, Easy PHP). Host static files later on GitHub Pages or Cloudflare Pages for free.

---

## 3. v1 in one paragraph

Seven caricature fighters. One CPU opponent. Five buttons: **Strike**, **Privacy**, **Mint**, **Rug**, **Super**. A **Blocks** meter of 10 squares. Super spends the whole row and plays a 2–3 second cut-in. Fight ends at 0 HP. A **Daily Fight** gives everyone the same matchup each day. After the fight, share an emoji grid of how it went. No accounts. No wallet. No PHP.

---

## 4. Core loop

1. Title screen → **Daily Fight** (fixed matchup for the day) or **Free Play** (pick your fighter → pick CPU opponent, or the suggested first fight).
2. Both start at **100 HP** and **0 / 10 Blocks**.
3. You choose a move.
4. CPU chooses a move using that character's personality table.
5. Resolve in order: Super → Privacy (Hidden or not) → Strike / Mint / Rug (see section 7 for the exact rules).
6. Banners fire (`ARTWORK SUCKS!`, `VIEW KEY LEAKED`, etc.).
7. Repeat until one HP bar is empty.
8. Result card + emoji grid + **Share** / **Post on X**.

Win condition: reduce the opponent to 0 HP. Supers change *how* you get there. They are not a second win condition.

---

## 5. Resources

### HP
- Start at 100.
- Integers only. No decimals. Half damage rounds up.

### Blocks (the meter)
Not "aura." Not "guard."

- A row of **10 empty sockets** on each fighter's panel, filling left to right.
- Visual: thick chain-block rectangles, same size, tiny hash scratch on each face.
- Super costs **10 Blocks** and drains the row to empty.
- You cannot bank a second Super.

| Action | Blocks gained |
|---|---|
| Strike | +2 |
| Privacy success (Hidden) | +3 |
| Privacy fail (visible) | +1 |
| Mint success | +2 |
| Mint fail | +1 |
| Rug success | steal 2 from opponent |
| Rug fail | lose 2 (if you have 0, take 5 damage instead) |
| Got hit by Strike / Mint / Rug | +1 (Supers don't give this) |
| Super | spend 10, gain 0 |

Strike and Mint give their Blocks even if the target was Hidden.

---

## 6. The five buttons

Every fighter has the same five buttons: same colors, same jobs. A fighter can **rename** the first four (name, emoji, banner lines); see `docs/supers/README.md` for the slots. A fighter can also have **their own numbers** for a button, or (rarely) a button that works differently, but only after a simulator pass. All of them have their own names:

| Fighter | 🔴 Red (Strike) | 🔵 Blue (Privacy) | 🩷 Pink (Mint) | 🟣 Purple (Rug) |
|---|---|---|---|---|
| Toly | ✊ Comrades | 🗝️ Seed Vault *(35%)* | 🗑️ Slop Cannon *(50%)* | 🥪 MEV Hunt *(30%)* |
| Mert | 🗯️ Shitpost | 🕶️ Zolana | 🪙 Memecoin | ⛔ Rate Limit |
| Saylor | 📬 STRC | 🛡️ STRF: *always works, halves damage, +1 Block, never hides* | 🔄 STRK: *20 dmg* | 📈 MSTR: *15–45 dmg, rolled each time* |
| Charles | 🧊 Glacier Drop | 🔏 ZK Proof *(55%)* | 📜 Peer Review | ✨ Leios |
| Garlinghouse | 💸 Settle | 🏛️ In The Room *(25%)* | 💵 RLUSD | ⚖️ Lawsuit *(20%)* |
| Adam Back | ⛏️ Hashcash | 🧅 Cypherpunk *(70%)* | 🖼️ Inscription *(15%)* | 🍴 Soft Fork *(10%)* |
| Vitalik | 📝 Essay Drop | 🫥 Privacy Pool *(55%)* | 🧸 Soulbound *(35%)* | 🌱 Public Goods *(20%)* |
| Sergey | 📡 CCIP | 👕 The Shirt: *30%, never hides; when it works they lose their next turn* | 🏦 Bank Pilot *(50%)* | 💰 Next $600T *(15%)* |
| CZ | 🔐 SAFU | 4️⃣ Ignore FUD: *always works; red and pink do nothing, purple half* | 📋 Top 4 List *(45%)* | 🛥️ Da Moon *(25%)* |
| Adeniyi | 🆓 Zero Fee | 🦭 Walrus *(40%; a dodged hit is stored for his next hit)* | 🎲 YOLO *(45%)* | 🤖 Agents 24/7 *(25%)* |

The rest of this section uses the generic names (the jobs).

### Strike
The only honest move. Always hits if the target is not Hidden. **10 damage.** +2 Blocks. No joke banner unless it KOs.

This exists so the match is not a slot machine.

### Privacy
Zcash-flavored dodge. Replaces Guard.

- Success: **Hidden** for the rest of this turn. Incoming Strike and Mint miss. Rug still hits. Supers still hit. +3 Blocks.
- Fail: stay visible, take full damage if they attacked, +1 Block. Banner examples: `VIEW KEY LEAKED` / `EXPLORER SAYS HI` / `YOUR MEMO WAS EMPTY`.

Hide chance is per character (see roster).

### Mint
Launch an NFT at them.

- Success: **24 damage** + 2 Blocks. A JPEG slap.
- Fail: 0 damage, +1 Block, banner: **ARTWORK SUCKS!** plus a character-specific extra line.

### Rug
High-risk drain.

- Success: **36 damage** + steal 2 Blocks. **Hits even if the target is Hidden** (you can't hide from a rug).
- Fail: lose 2 Blocks (or take **5 recoil damage** if already at 0 Blocks) + humiliating banner.

### Super
Requires 10 Blocks. **Never whiffs and can't be dodged**, not even by a successful Privacy. Plays the character cutscene. Then apply that Super's effect. Bar empties.

If both sides Super on the same turn, player Super plays first in v1 (simple). Revisit later if it feels unfair.

---

## 7. Turn resolution order

Both sides lock a move at the same time (the CPU never sees yours). Then:

0. **Last turn's statuses kick in.** A Blind or Asleep fighter skips this turn. A Hypnotized fighter's Strike / Mint / Rug targets themselves this turn.
1. **Supers**, player first. They can't be dodged. Blind, Sleep and Hypnotized land on the target's *next* turn (both moves are already locked this turn). HODL starts immediately.
2. **Privacy** rolls. Apply Hidden or fail banners.
3. **Strike / Mint / Rug**, player first. Strike and Mint miss Hidden targets. Rug doesn't.
4. **HODL** ticks down.

**KO is instant.** The moment someone hits 0 HP the fight ends, even mid-turn, so there are no double KOs. Because the player goes first in each step, the player wins exact ties.

**Turn cap: 30.** If nobody is down after turn 30: banner `CHAIN HALTED`, higher HP percentage wins.

If both Rugs fail: extra banner `MUTUAL REKT`.

---

## 8. Roster (v1 playable)

Use caricatures and in-game titles. Do not use photographs. Do not use official chain logos as attack icons.

| ID | In-game name | Source handle | Lane |
|---|---|---|---|
| `toly` | Toly | @toly | Throughput / phone sales |
| `mert` | Mert | @mert | Infra / every bald guy ever |
| `garlinghouse` | Garlinghouse | @bgarlinghouse | Settlements / straight man |
| `vitalik` | Vitalik | @VitalikButerin | Research / the badger dance |
| `adam` | Adam Back | @adam3us | Cypherpunk / hashcash |
| `charles` | Charles | @IOHK_Charles | Midnight / Dire Wolf Mode |
| `saylor` | Saylor | @saylor | Tank / preferred stock |
| `sergey` | Sergey | @SergeyNazarov | Oracles / the shirt |
| `cz` | CZ | @cz_binance | Exchange / ignore FUD |
| `adeniyi` | Adeniyi | @EmanAbio | Agentic finance / hype man |

Anatoly Yakovenko is **Toly** in-game. Not "Antonoly."

Bosses (Warren, Gensler, TradFi) are **not** v1. They wait until the arena is fun. CZ and Adeniyi are drafted and next in line (waiting on art).

---

## 9. Odds tables

### Privacy (hide chance)

| Character | Hide % | Why |
|---|---|---|
| Adam Back | 70 | Cypherpunk: `PRIORITIZE 1`. This is his whole personality |
| Vitalik | 55 | Privacy Pool: `FIGHT CHAT CONTROL` / `I CHOOSE BALANCE` |
| Charles | 55 | ZK Proof: `SELECTIVE DISCLOSURE`. Selective disclosure is the whole pitch |
| Mert | 45 | Zolana: `EVERY BALD GUY EVER` / `VIEW KEY LEAKED` |
| Toly | 35 | Seed Vault: `THE PHONE IS THE SHOW`. The salesman wants to be seen |
| Garlinghouse | 25 | In The Room: `BLOCKED BY THE ANTI-CRYPTO ARMY`. A settlements guy, bad at hiding |
| Saylor | — | His blue button (STRF) never hides; it always works and halves the damage |
| Sergey | 30 (stun) | The Shirt never hides. When it works, they lose their next turn: `THE PATTERN MOVES` / `IT'S NOT ABOUT FASHION` |
| Adeniyi | 40 | Walrus: `STORED ON WALRUS` / `MEMORY WIPED`. A hit he dodges comes back on his next hit |
| CZ | — | Ignore FUD never hides; it always works: red and pink do nothing, purple half |

### Mint (JPEG lands)

| Character | Success % | Fail extra line |
|---|---|---|
| Garlinghouse | 55 | RLUSD: `UTILITY TBD` |
| Sergey | 50 | Bank Pilot: `STILL A PILOT` |
| CZ | 45 | Top 4 List: `ONLY GOT TO 3` |
| Adeniyi | 45 | YOLO: `…WAIT` |
| Toly | 50 | Slop Cannon: `NOT IN PROD` |
| Mert | 45 | Memecoin: `SNIPED IN BLOCK ZERO` |
| Charles | 40 | Peer Review: `REVISE AND RESUBMIT` |
| Vitalik | 35 | Soulbound: `SOULBOUND AND ALSO UGLY` |
| Saylor | 45 | STRK: `STILL PREFERRED` (20 dmg) |
| Adam Back | 15 | Inscription: `THAT'S NOT WHAT BITCOIN IS FOR` |

### Rug

| Character | Success % | Fail line |
|---|---|---|
| Mert | 40 | Rate Limit: `STATUS PAGE: ALL GREEN` |
| Garlinghouse | 20 | Lawsuit: `I'M NOT SURPRISED. I'M PISSED.` |
| Toly | 30 | MEV Hunt: `OUTAGE HIT THE BRIDGE` |
| Charles | 25 | Leios: `ROADMAP SAYS Q4` |
| Vitalik | 20 | Public Goods: `UNDERFUNDED` |
| Saylor | 25 | MSTR: `mNAV BELOW 1` (15–45 dmg) |
| Adam Back | 10 | Soft Fork: `NOT BY POPULAR VOTE` |
| Sergey | 15 | Next $600T: `NO PRICE CALLS` |
| CZ | 25 | Da Moon: `STILL DOCKED` |
| Adeniyi | 25 | Agents 24/7: `THE AGENT HALLUCINATED` |

Adam is *bad* at rugs on purpose. Saylor's MSTR lands more often than his old rug, and its damage swings (15–45).

---

## 10. Supers

Cutscene budget for v1: **2–3 seconds**, same template for everyone.

1. Screen slam + name card
2. Portrait + one prop
3. One voice line in big text
4. Impact → back to HP bars

No 12-second animated films in v1.

All Supers can't be dodged. Numbers are locked for v1 (tune in `js/data.js`).

| Character | Super | What you see | Effect | KO finish line |
|---|---|---|---|---|
| Mert | **CEO of Helium** ([doc](docs/supers/mert.md)) | Name card flickers HELIUS / HELIUM / HIVEMAPPER, then locks. Sun catches the dome, beam sweeps their eyes. "THE RPCS DID THIS" | **8 dmg + Blind** (they skip their next turn; `WHO WAS THAT`) | TRILLIONS |
| Toly | **Second Best Salesman** ([doc](docs/supers/toly.md)) | A brochure of phone bricks fans open, he slaps a `BUY NOW` phone into them, airdrop confetti. "APPLE + SOLANA MOBILE: 3.469 BILLION" | **35 dmg**, one hit | HATER CONVERTED |
| Garlinghouse | **XRP Army** ([doc](docs/supers/garlinghouse.md)) | Polo-shirt army jogs across; a TikToker yells `$589 BY FRIDAY`, a `SWIFT IS DEAD` sign, a gold truck at 1940 speed; he says "RIPPLE 3, SEC 0", slightly embarrassed | **5 hits × 5 dmg = 25** | WE WON. THEY LOST. |
| Charles | **Midnight Express** ([doc](docs/supers/charles.md)) | His nearly-four-hour video (`SURPRISE AMA`, `0:07 / 3:47:12`), captions typing at reading speed; the lights go out mid-word; moon, stars, 💤, "BIGGER THAN ZCASH" | **15 dmg + Sleep** (skip next turn) **+ they lose 3 Blocks** | LFG 2027 |
| Saylor | **Another Orange Dot** ([doc](docs/supers/saylor.md)) | Orange dots stamp one by one onto his tracker chart. "A LITTLE MORE ORANGE". On a KO: the astronaut DJ, `FIAT AS A STORE OF VALUE` / `WE CALL THEM POOR` | **25 dmg + HODL** (Saylor takes half damage this turn and next) | WE CALL THEM POOR |
| Adam Back | **OP_RETURN** ([doc](docs/supers/adam.md)) | Long-barreled gun etched `OP_RETURN` fires a data blob. "FORK AROUND AND FIND OUT". `SALTY TEARS` if it strips a HODL | **Prune** (strips their HODL) **then 25 dmg** | CHECKMATE FORKERS |
| Vitalik | **Badger Dance** ([doc](docs/supers/vitalik.md)) | The badger dance: a green screen of badgers and a stage of people in lanyards, arms straight out, flapping in sync; Vitalik front and center. "DON'T LOOK AT THE DANCE." Their self-hits read `DEFENSIVE ACCELERATION` | **15 dmg + Hypnotized** (their next Strike / Mint / Rug hits themselves) | THERE IS ONLY LOVE |
| Sergey | **Link Marines** ([doc](docs/supers/sergey.md)) | The target says `THE TOKEN ISN'T NEEDED`; Marines in helmets and blue flannel charge through them, one with a `$1,000 EOY` sign. "$34 TRILLION" | **4 hits × 6 dmg = 24 + they lose 3 Blocks** | THE TOKEN IS NEEDED |
| CZ | **4** ([doc](docs/supers/cz.md)) | The white Nissan SUV rolls in (`MY LAMBORGHINI`); FUD, FAKE NEWS and ATTACKS fly at him and shatter; a huge 4. "IGNORE FUD, FAKE NEWS, ATTACKS" | **20 dmg + FUD-proof** (red, pink and purple do nothing to him this turn and next) | 4 MONTHS |
| Adeniyi | **Agent Swarm** ([doc](docs/supers/adeniyi.md)) | A water wave rolls across with little agents riding the crest. "YOU HAVE NO IDEA HOW FAST" | **8 hits × 4 dmg = 32** | MATERIALISED. |

Non-Super KO finish lines: a button's own KO line if it has one (below), else that button's success line (Peer Review: `PEER REVIEWED`). The generic Strike `HONEST WORK`, Mint `JPEG TO THE FACE`, Rug `EXIT LIQUIDITY` only show for a button with neither (today: Mert's Shitpost reads `HONEST WORK`). Hitting yourself: `SELF-REKT`.

**Rival KO lines** replace the finish line for one specific matchup, by any move: Toly beating Saylor reads `THERE IS A SECOND BEST`, Saylor beating Toly reads `THERE IS NO SECOND BEST`, Charles beating Mert reads `BIGGER THAN ZOLANA`, Sergey beating Garlinghouse reads `THE MARINES OUTRANK THE ARMY`.

**Per-button KO lines**: Toly landing the KO with Comrades reads `CHEAP FAST CHAIN GUD`; Saylor landing the KO with STRC reads `STRETCH`, with MSTR `NUMBER GO UP`; Charles with Glacier Drop reads `BANK THE UNBANKED`; Garlinghouse with Settle reads `PERFECT CAN'T BE THE ENEMY OF GOOD`; Adam with Hashcash reads `GAME OVER`; Vitalik with Essay Drop reads `READ THE BLOG POST`; Sergey with CCIP reads `THE DATA ARRIVED`; CZ with SAFU reads `FUNDS ARE SAFU`; Adeniyi with Zero Fee reads `NO FEE. STILL HITS.`

**Loser lines** pop over the loser and are quoted on the result card: Garlinghouse `THIS ONE STINGS`, Toly `YOU GONNA GET WHAT YOU GONNA GET`, Sergey `SEE YOU AT SIBOS`, CZ `BACK TO GIGGLE ACADEMY`, Adeniyi `SEE YOU IN CYCLE 2`.

**Repeat lines** pop over a fighter who presses the same button two turns running: Toly's Slop Cannon twice reads `NO CHILL`.

**CPU after-Super lines** show as a banner after a CPU's Super lands (not when it's the KO): CPU Toly says `SALES GOAL OF THE YEAR ACCOMPLISHED.`

---

## 11. Status effects (keep this list short)

| Status | Does | Cleared by |
|---|---|---|
| Hidden | Incoming Strike and Mint miss this turn. Rug and Supers still hit. | End of turn |
| Blind | Skip your next turn | After the skipped turn |
| Sleep | Skip your next turn | After the skipped turn |
| Staring (Sergey's The Shirt) | Skip your next turn | After the skipped turn |
| Hypnotized | Your next turn's Strike / Mint / Rug hits yourself (normal odds, full damage). Privacy and Super are safe, so a smart player hides. | After that turn |
| HODL | Take half damage (rounded up) this turn and next | Timer, or Adam's Prune |
| Braced (Saylor's STRF) | Half damage from Strike / Mint / Rug this turn (not Supers). Doesn't stack with HODL. | End of turn |
| Braced (CZ's Ignore FUD) | Strike and Mint do nothing; Rug does half (not Supers) | End of turn |
| FUD-proof (CZ's Super) | Strike, Mint and Rug do nothing (Supers still hit) | After the next turn |
| Stored (Adeniyi's Walrus) | A hit he dodged; added to his next Strike / Mint / Rug that lands | When it's used |

Blind, Sleep and Staring do not stack into a two-turn skip. If more than one lands, still one skipped turn.

---

## 12. CPU personality (v1 AI)

The CPU is always ready. No human is waiting.

Weights are "how often they try this." **Every CPU fires its Super the turn its meter reaches 10**, no exceptions, and the player sees a warning that turn. (The draft had per-character Super timing, but it contradicted "always at 10", so it's gone.)

| Character | Strike | Privacy | Mint | Rug |
|---|---|---|---|---|
| Saylor | High (STRC) | Low (STRF) | Medium (STRK) | Rare (MSTR) |
| Adam Back | Medium | Very high | Almost never | Almost never |
| Charles | Low | Medium | Medium | Low |
| Garlinghouse | Medium | Low | High | High |
| Toly | High | Low | Medium | Medium |
| Mert | Medium | Medium | Medium | Medium |
| Vitalik | Medium | Medium | Low | Low |

Weight values: Very high 6 · High 4 · Medium 3 · Low 2 · Rare 1 · Almost never 0.5.

v1 AI is a weighted random pick from that row. No pathfinding. No combo solver. A hypnotized CPU doesn't know it's hypnotized, which is the joke.

---

## 13. Stage and presentation

- **Phone first, portrait, no rotation needed.** Top: HP bars + Blocks rows (arcade HUD). Middle: the stage. Bottom, under your thumbs: a wide Super bar and a 2×2 grid of Strike / Privacy / Mint / Rug. Each button shows its damage and your odds.
- Landscape phones get the stage on the left and the buttons on the right. Desktop shows the phone layout centered.
- One 2D ground line. Two fighters facing each other. Background skyline is a candlestick chart.
- Banners in the center, huge, ugly, screenshottable.
- Caricature art, thick line, shared palette so it looks like one roster.
- No official logos.
- **Sound:** a menu song and a fight song (loops), synthesized arcade sound effects for every button and Super, PRESS START to start the music. See [docs/audio/README.md](docs/audio/README.md).
- **Art style (locked):** late-90s arcade portraits for the round faces (title, picker, cut-in, result card) and 16-bit pixel sprites on the stage. See [docs/art/README.md](docs/art/README.md) for the prompts and status.

The first playable used simple block fighters (colored body, emoji head). Fighters without art still do; art replaces them one fighter at a time.

---

## 14. Daily Fight and shareable results

### Daily Fight (Wordle model)
- One fight per day for everyone: same matchup, same seed (same luck). Day 1 is Saylor vs Mert (section 20).
- One try per day. Progress is saved in the browser, so closing the tab mid-fight resumes it.
- Tracks played / won / streak in the browser. No accounts.
- Resets at local midnight. The result card shows a countdown.
- Share text is an emoji grid, one square per turn:

```
Proof of Fight Daily #1 🥊
Saylor vs Mert: WON in 9 turns (41 HP left)
🟩🟩🟦🟥🟨🟩⬛🟩🟩🏆
https://proofoffight.com/
```

🟩 your attack landed · 🟦 you hid · 🟨 you used Super · 🟥 whiff or fail · ⬛ skipped · 🌀 hit yourself (hypnotized) · 🏆 / 💀 result.

### Preview images (before launch, no worker needed)
The preview picture under a link is what people see in their feed. Instead of one generic image, pre-render **49 static images** once ("Saylor beat Toly", one per winner/loser pair including mirrors) and put the matchup in the share link path (e.g. `/r/saylor-beat-toly/`). Still free static hosting.

### Result replay URL (next)
The engine already replays a fight exactly from its seed + move log (`replay()` in `js/engine.js`), so a URL can encode the fight. No database in v1.

Example shape:

```
https://proofoffight.com/r?v=1&a=saylor&b=warren&w=saylor&t=6&s=8f3a&m=...
```

v1 fields:

- `v` — schema version
- `a` — player fighter id
- `b` — CPU fighter id
- `w` — winner id
- `t` — turns
- `s` — seed
- `m` — compact move log

Opening `/r?...` shows the **result card** (portraits, winner, finish line, HP leftover, Copy tweet, Rematch).

Per-*fight* custom preview images (showing HP, turns) would need a tiny worker later. Per-*matchup* static images (above) cover launch.

Tweet template:

```
Saylor just folded Toly in 6 turns on Proof of Fight.
Low Latency Finish.
https://proofoffight.com/r?...
```

---

## 15. Legal / likeness

Living people. Public figures. Still a risk if you use photo-real faces and sell it.

v1 rules:

- Caricatures only
- In-game names / titles, not a lookalike sim
- No official trademarks as UI chrome
- Free, clearly satirical
- Do not advertise with their real photos

Revisit before any paid mint or merch.

---

## 16. What is explicitly later

Write these in `later.md` if they nag you. They are not v1.

- On-chain mint (spend SOL, roll traits, STEPN-style)
- Off-chain "Testnet Mint" trait roller (do this before mainnet if ever)
- Trait modifiers (`opsec`, `degen`, `jpeg`, `bandwidth`, `dome`)
- Human vs human
- Simultaneous move lock-in
- 3-person party
- ~~Campaign vs Warren / Gensler~~ Now Story mode: Schiff, Dimon, Warren, Sam Bankman-Fried, then WICK ([docs/story/](docs/story/README.md))
- Full anime video supers
- Marketplace, tokens, repair sinks
- Custom per-fight OG image worker + short IDs (`pof.gg/r/x7k2`)
- Smarter CPU (reads your statuses, e.g. hides when hypnotized)
- Toly v2 status tax `Seeker'd` (can't use Privacy for 2 turns). Parked until the nuke is funny; see docs/supers/toly.md
- Renamed buttons that also *work* differently (one twist per fighter at most, after a simulator pass)
- A rival KO line for Mert vs Garlinghouse
- Short redirect domain (`pof.gg`)

Trait idea, parked: same seven faces, rolled stats that only nudge the % tables above. Do not invent 200 characters.

---

## 17. Build order

Do not point DNS at an empty repo.

1. ~~Drop this file in the `proof-of-fight` repo as `GAMEPLAN.md` (and a short `README.md` that points at it).~~ Done.
2. ~~HTML dummy: two rectangles, HP, Blocks, five buttons, one CPU, banners in the console or on screen.~~ Done, plus Daily Fight and share grid.
3. ~~Play it until a Super cut-in makes you laugh. Tune numbers in `js/data.js`.~~ Done: all seven kits.
4. ~~Caricature portraits and sprites.~~ Done: all seven ([docs/art/](docs/art/README.md)).
   ~~Sound: music, effects, mute.~~ Done ([docs/audio/](docs/audio/README.md)).
   New fighters: Sergey, CZ and Adeniyi done.
   Story mode: the framework and boss 1 (Schiff) built Oct 7, boss 2 (Dimon), boss 3 (Warren), boss 4 (Sam Bankman-Fried, with Caroline's tag-in) and the final boss (WICK, with the leverage meter and the ending) Oct 8. Public on the title screen since Oct 9 ([docs/story/](docs/story/README.md)).
   Title screen (Oct 9): the founders scroll by in a marquee at a bigger size instead of a row of small faces. During the intro the strip holds still while the faces you can see pop in on the beat; it starts moving on the drop.
   **← You are here.** Next: the other bosses, then step 5.
5. Then result URLs + the 49 matchup preview images.
6. ~~Then GitHub Pages or Cloudflare Pages.~~ Staying on GitHub Pages (free; soft limit 100 GB of traffic a month, roughly 40,000 first visits). Move to Cloudflare Pages only if traffic gets near that.
7. ~~Then Porkbun DNS: `proofoffight.com` → that host.~~ Done Oct 5: Porkbun DNS points at GitHub Pages; hello@proofoffight.com forwards to the project inbox.
8. Then tell anyone.

Do not open Pages or touch nameservers before step 2 exists.

---

## 18. Hosting checklist (when the dummy works)

- Repo: `proof-of-fight` only
- Host: Cloudflare Pages or GitHub Pages
- Domain: proofoffight.com at Porkbun, DNS only
- TLS: automatic from the host
- No PHP, no MySQL, no sitebuilder

---

## 19. Locked decisions (quick reference)

- Title: **Proof of Fight**
- Domain: **proofoffight.com**
- Mode: **single player vs CPU**, with a **Daily Fight** (same fight for everyone) and **Free Play**
- Look: **2D fighter stage**; art is **late-90s arcade portraits + 16-bit pixel sprites**
- Sound: **dubstep menu + fight songs, synthesized retro sound effects, PRESS START**
- Play: **turn-based buttons**
- Meter: **Blocks**, 10 squares
- Buttons: **Strike / Privacy / Mint / Rug / Super** (10 / hide / 24 / 36 / Super)
- Rug hits Hidden targets
- Super: named cutscene, 2–3 seconds, never whiffs, can't be dodged; CPU fires at 10
- Vitalik's Super: **Badger Dance** (hypnotizes; `THERE IS ONLY LOVE`). Buttons: **Essay Drop / Privacy Pool / Soulbound / Public Goods**
- Toly's kit: **Comrades / Seed Vault / Slop Cannon / MEV Hunt** + **Second Best Salesman** (35-damage phone sale, `HATER CONVERTED`)
- Mert's kit: **Shitpost / Zolana / Memecoin / Rate Limit** + **CEO of Helium** (8 dmg + Blind, `TRILLIONS`)
- Saylor's kit: **STRC / STRF / STRK / MSTR** + **Another Orange Dot** (`WE CALL THEM POOR`)
- Charles's kit: **Glacier Drop / ZK Proof / Peer Review / Leios** + **Midnight Express** (`LFG 2027`)
- Garlinghouse's kit: **Settle / In The Room / RLUSD / Lawsuit** + **XRP Army** (`WE WON. THEY LOST.`); price calls come from the crowd, never him
- Adam Back's kit: **Hashcash / Cypherpunk / Inscription / Soft Fork** + **OP_RETURN** (`CHECKMATE FORKERS`)
- Fighters rename their buttons (all seven do); jobs and colors stay shared, numbers only change after a simulator pass
- Roster: Toly, Mert, Garlinghouse, Vitalik, Adam Back, Charles, Saylor
- Share: emoji grid (now), encoded result URL (next)
- Layout: phone-first portrait
- Chain mint: later
- coloredskyscore: never mixed in

---

## 20. First fight to implement

**You: Saylor vs CPU: Mert**

Why: tank vs blind. Teaches Blocks, Super, and a missed turn. If that fight is not funny, nothing else will be.

It's the suggested fight in Free Play and it's **Daily Fight #1**.

---

## 21. Where things live in the code

| File | What's in it |
|---|---|
| `js/data.js` | Every number and joke line: damage, odds, HP, Blocks, CPU weights, Super effects, banners. Tune here. |
| `js/engine.js` | The rules (sections 5–12). No graphics. Same seed + same moves = same fight. |
| `js/app.js` | Screens, animations, cut-ins, Daily Fight, sharing. |
| `css/style.css` | The look. |
| `tools/sim.js` | `node tools/sim.js` plays thousands of fights and prints win rates per fighter. Run it after changing numbers. |
| `tools/check.js` | `node tools/check.js` checks the rules still work (Supers can't be dodged, Blind skips one turn, etc.). |
| `tools/story-sim.js` | `node tools/story-sim.js`: every founder against every story boss, with and without the assist and Satoshi. |
| `docs/story/` | Story mode: the bosses, the assists, Satoshi, and the Grok and Suno prompts for their art and music. |
| `docs/supers/` | One doc per fighter (Super concept, button names), plus a README of the slots the game supports. |
| `art/` | Fighter portraits and sprites (`<id>-head.webp`, `<id>-body.webp`). |
| `tools/art.py` | Cuts the white background off a Grok image and sizes it for the game (needs Pillow). |
| `docs/art/` | The art style, the Grok prompt templates, and which fighters have art. |
| `js/audio.js` | Music playback and every sound effect (synthesized recipes). |
| `audio/` | The two songs, cut into loops (`menu.mp3`, `fight.mp3`). |
| `tools/music.py` | Cuts a song into a seamless game loop. |
| `tools/sfx-levels.js` | Re-measures sound effect levels after a recipe changes. |
| `docs/audio/` | How the sound works, the songs' loop points, every fighter's sounds. |
