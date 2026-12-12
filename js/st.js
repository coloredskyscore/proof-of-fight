/* Shor Thing (proofoffight.com/shor/): a campy B-movie monster chase. Keybee, a little brass key, runs from the Shor Thing,
   a wobbly quantum blob that wants to expose its private key. One button: tap or hold to jump.
   Lattice crystals add post-quantum armor (safer, but heavier and slower). The Thing sometimes tunnels ahead in
   superposition: two see-through copies, one low and one high, and only one is real once it collapses.
   Daily Chase: the same course for everyone that day (seeded by the UTC date). Endless: a new course every run.
   Everything is drawn and voiced in code (js/st-art.js has the two characters). Best scores stay on the device. */
(function () {
  'use strict';
  var A = window.STArt;
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var DEBUG = Q.has('debug'), AUTO = Q.has('auto');
  var EPOCH = Date.UTC(2026, 11, 12); // Daily Chase #1 = Dec 12, 2026 (UTC), launch day
  var STORE = 'pof-st';
  // Brian's Suno songs (leveled near -16 LUFS, 112 kbps). They loop with no gap through Web Audio. A song that can't load
  // falls back to the code-made stand-in loop. The chase song speeds up 2% per chapter (up to 8%).
  var SONGS = { title: 'audio/st/title.mp3', chase: 'audio/st/chase.mp3' };

  // ---------- storage ----------
  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }
  var S = load();
  function dayKey() { return new Date().toISOString().slice(0, 10); }
  function dayNumber() { var d = new Date(); return Math.max(1, Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - EPOCH) / 864e5) + 1); }
  function todayBest() { return S.day === dayKey() ? (S.dayBest || 0) : 0; }

  // ---------- random ----------
  function hashString(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function makeRng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function h2(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  // ---------- lines ----------
  var LINES = {
    start: ['Oh no!', 'Not again!', 'Why is it CHASING me?!', 'RUN, Keybee, RUN!'],
    near: ['Oh no!', "I'm scared!", 'Why is it so WIGGLY?!', "It's right behind me, isn't it?", 'AAAAAH!', 'Mommy!', 'Too close! Too close!'],
    random: ['This is so silly!', 'This is crazy!', "I'm just a little key!", 'Why me?!', 'Who invented quantum?!', 'I should have rotated my keys!', 'Is it still there?', 'Keep running, legs!'],
    heavy: ['I need to lose weight!', "I'm so fat!", 'Too many bytes!', 'Why are post-quantum keys so BIG?!', 'Should have skipped leg day... wait, I AM legs!', 'Chunky but safe!'],
    puddle: ['My public key is showing!', 'Ew, a reused address!', 'Now it can SEE me!', 'Never reuse an address!'],
    pqPuddle: ["Ha! I'm post-quantum!", "Can't see me, I'm lattice!"],
    armor1: ['Lattice me, baby!', 'Hybrid armor!', 'Ooh, crunchy!'],
    armor2: ['So chunky. So safe.', 'Full post-quantum!', "I'm a big boy now!"],
    bonus: ['Extra crunchy!', 'Snack crystal!'],
    armorHit: ['My armor!', 'Ow! Lost a layer!'],
    hurt: ['Oof!', 'Ow ow ow!', 'My teeth!', 'That hurt!'],
    slip: ['Whoa-oa-oa!', 'Weak randomness!', 'Who left this here?!'],
    tunnel: ['Which one is real?!', 'There are TWO of them?!', 'Superposition?! Rude!'],
    bounce: ["Ha! Can't crack this!", 'It bounced off!', 'Lattice for the win!'],
    caught: ['Not my seed phrase!', 'Tell my wallet I loved it', "I'm exposed!", 'Nooooo!'],
    idle: ['Is it gone?', 'Shhh!', "I'm hiding.", 'Did you hear that?']
  };
  var CAPTIONS = ['[WET GURGLING]', '[HUNGRY WOBBLING]', '[KAZOO NOISES]', '[FACTORING LOUDLY]', '[OMINOUS SQUELCH]', '[GOOGLY EYES ROLLING]'];
  var OVER_LINES = ['Your keys are now everyone\'s keys.', 'Shor Thing 1, Keybee 0.', 'It factored you in 0.3 seconds.', 'Not your keys. Literally.', 'Should have gone post-quantum.', 'Your private key is now a public key.', 'Slurped, factored, exposed.'];
  // The run is a six-part B-movie. Each part is a place with its own hazards, and the Thing learns a new trick as it goes:
  // it splits in two from Part II and grabs along the floor from Part IV. After Part VI the film "ends" and starts over, faster.
  var CHAPLEN = 16000; // 400 blocks a part
  var PARTS = [
    { name: 'THE LAB', line: '3:07 AM. The quantum computer finished its first job. Something crawled out of it.', pool: ['puddle', 'barrel'] },
    { name: 'THE PARKING LOT', line: 'Keybee made it outside. The fog rolled in. So did the wiggling.', pool: ['puddle', 'barrel', 'peel'] },
    { name: 'THE EXPO HALL', line: 'The conference ended hours ago. The free lanyards are still hanging around.', pool: ['puddle', 'peel', 'hook'] },
    { name: 'THE SUBWAY', line: 'Last train of the night. Hot wallets roll down the aisle. And now it can GRAB.', pool: ['barrel', 'hook', 'wallet'] },
    { name: 'THE GRAVEYARD', line: 'Here lie the old keys that got exposed. Some of them are still restless.', pool: ['puddle', 'hands', 'barrel'] },
    { name: 'THE VAULT', line: 'Cold storage. If Keybee can just reach the big round door...', pool: ['laser', 'puddle', 'hook'] }
  ];
  var AGAIN_LINES = ['It came back. They always come back.', 'Keybee thought it was over. It was not over.', 'Same lab. Same night. Bigger Thing.'];
  // What the thing that got you was really about (shown on the game-over screen)
  var LESSONS = {
    puddle: 'Reused address: once you spend from an address, its public key is out in the open. That is what a quantum computer would go after.',
    barrel: 'Old signature: the signatures most wallets use today (ECDSA, Ed25519) are the kind Shor\'s algorithm can break.',
    peel: 'Weak randomness: a key made from bad random numbers can be guessed. No quantum computer needed.',
    hook: 'Phishing: the easiest key to steal is the one you hand over yourself.',
    wallet: 'Hot wallet: a key that is always online is always a target.',
    hands: 'Dormant coins: old coins whose public keys are already exposed would be first in line.',
    laser: 'Cold storage only stays safe if the key was never exposed.',
    tunnel: 'Superposition: a quantum computer explores many answers at once. Only one was real.',
    grab: 'Shor\'s algorithm doesn\'t need you to slip up. It only needs your public key.',
    none: 'Post-quantum keys are bigger and slower, but they are the ones Shor\'s algorithm can\'t crack.'
  };
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var ARMOR = ['CLASSIC KEY', 'HYBRID', 'POST-QUANTUM'];

  // ---------- audio (all code-made) ----------
  var AC = null, master, musicG, sfxG, noiseBuf;
  function audio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C();
    master = AC.createGain(); master.gain.value = S.mute ? 0 : 0.9; master.connect(AC.destination);
    musicG = AC.createGain(); musicG.gain.value = 0.32; musicG.connect(master);
    sfxG = AC.createGain(); sfxG.gain.value = 0.7; sfxG.connect(master);
    setTimeout(function () { Object.keys(SONGS).forEach(function (k) { loadSong(k).catch(function () {}); }); }, 0); // fetch the songs early
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return AC;
  }
  function env(gn, t, a, peak, dec) { gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(peak, t + a); gn.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(type, f0, f1, dur, vol, when, dest) {
    if (!AC) return; var t = (when || AC.currentTime);
    var o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(gn, t, 0.008, vol, dur); o.connect(gn); gn.connect(dest || sfxG); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function noise(dur, vol, type, f0, f1, q, when, dest) {
    if (!AC) return; var t = when || AC.currentTime;
    var s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain();
    s.buffer = noiseBuf; f.type = type || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0 || 1000, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(gn, t, 0.005, vol, dur); s.connect(f); f.connect(gn); gn.connect(dest || sfxG); s.start(t); s.stop(t + dur + 0.05);
  }
  var SFX = {
    jump: function () { tone('sine', 320, 720, 0.12, 0.25); tone('triangle', 640, 1100, 0.08, 0.08); },
    land: function () { tone('sine', 160, 70, 0.08, 0.15); },
    chime: function () { var t = AC.currentTime; [1320, 1760, 2640].forEach(function (f, i) { tone('triangle', f, 0, 0.35, 0.16, t + i * 0.06); }); },
    splat: function () { noise(0.18, 0.4, 'lowpass', 1400, 300); tone('sine', 420, 140, 0.15, 0.2); },
    clang: function () { tone('square', 620, 600, 0.25, 0.08); tone('square', 931, 900, 0.3, 0.06); noise(0.08, 0.2, 'highpass', 3000); },
    thud: function () { tone('sine', 130, 40, 0.25, 0.4); noise(0.12, 0.3, 'lowpass', 600, 100); },
    slip: function () { tone('sine', 900, 200, 0.35, 0.18); tone('sine', 300, 1200, 0.2, 0.1, AC.currentTime + 0.12); },
    hiccup: function () { tone('sine', 220, 900, 0.07, 0.3); tone('sine', 900, 400, 0.05, 0.15, AC.currentTime + 0.07); },
    pop: function () { noise(0.06, 0.4, 'bandpass', 2500, 0, 2); tone('sine', 900, 180, 0.12, 0.25); },
    zap: function () { tone('sawtooth', 1800, 90, 0.3, 0.12); noise(0.2, 0.15, 'bandpass', 4000, 500, 3); },
    boing: function () { var o = tone('sine', 180, 0, 0.6, 0.35); if (o) { var t = AC.currentTime, l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 14; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.5); l.start(t); l.stop(t + 0.6); } },
    staticBurst: function () { noise(0.35, 0.22, 'highpass', 1500); },
    heart: function () { var t = AC.currentTime; tone('sine', 70, 40, 0.12, 0.35, t); tone('sine', 70, 40, 0.12, 0.25, t + 0.16); },
    // the Thing's kazoo "wah-wah": sawtooth through a sweeping band-pass, with a wobbly vibrato
    kazoo: function (low) {
      if (!AC) return; var t = AC.currentTime, base = low ? 150 : 200 + Math.random() * 80;
      var o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain();
      o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 6;
      o.frequency.setValueAtTime(base * 1.3, t); o.frequency.exponentialRampToValueAtTime(base, t + 0.5); o.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.9);
      f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1600, t + 0.2); f.frequency.linearRampToValueAtTime(500, t + 0.45); f.frequency.linearRampToValueAtTime(1500, t + 0.65); f.frequency.linearRampToValueAtTime(400, t + 0.9);
      l.frequency.value = 7; lg.gain.value = base * 0.04; l.connect(lg); lg.connect(o.frequency);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.22, t + 0.04); gn.gain.setValueAtTime(0.22, t + 0.8); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o.connect(f); f.connect(gn); gn.connect(sfxG); o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1);
    },
    slurp: function () { noise(0.8, 0.5, 'bandpass', 250, 3200, 4); tone('sine', 300, 90, 0.8, 0.25); tone('sine', 140, 600, 0.5, 0.12, AC.currentTime + 0.3); },
    scream: function () { var o = tone('sine', 800, 0, 1.1, 0.22); if (o) { var t = AC.currentTime; o.frequency.setValueAtTime(800, t); o.frequency.linearRampToValueAtTime(1500, t + 0.25); o.frequency.linearRampToValueAtTime(1300, t + 0.8); o.frequency.linearRampToValueAtTime(600, t + 1.1); var l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 9; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 1.2); } },
    stamp: function () { tone('sine', 90, 35, 0.4, 0.6); noise(0.2, 0.4, 'lowpass', 900, 120); },
    // cheesy ending: organ chord, then a sad trombone wah-wah
    trombone: function () {
      if (!AC) return; var t = AC.currentTime + 0.35;
      [220, 261.6, 311.1, 370].forEach(function (f) { tone('square', f, 0, 1.2, 0.035, AC.currentTime); });
      [[233, 0.35], [220, 0.35], [207.7, 0.35], [196, 1.0]].forEach(function (n, i, arr) {
        var at = t + arr.slice(0, i).reduce(function (s, x) { return s + x[1]; }, 0);
        var o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain();
        o.type = 'sawtooth'; o.frequency.value = n[0] / 2; f.type = 'lowpass'; f.Q.value = 5;
        f.frequency.setValueAtTime(300, at); f.frequency.linearRampToValueAtTime(1400, at + n[1] * 0.4); f.frequency.linearRampToValueAtTime(400, at + n[1]);
        if (i === 3) { var l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 6; lg.gain.value = 4; l.connect(lg); lg.connect(o.frequency); l.start(at); l.stop(at + n[1]); }
        gn.gain.setValueAtTime(0.0001, at); gn.gain.exponentialRampToValueAtTime(0.25, at + 0.03); gn.gain.setValueAtTime(0.25, at + n[1] - 0.06); gn.gain.exponentialRampToValueAtTime(0.0001, at + n[1]);
        o.connect(f); f.connect(gn); gn.connect(sfxG); o.start(at); o.stop(at + n[1] + 0.05);
      });
    }
  };
  function sfx(name, arg) { if (AC && !S.mute) try { SFX[name](arg); } catch (e) {} }
  // Keybee's voice: squeaky gibberish, one blip per syllable-ish
  function voice(text, panic) {
    if (!AC || S.mute) return;
    var n = Math.max(2, Math.min(9, Math.round(text.replace(/[^a-z]/gi, '').length / 3)));
    var t = AC.currentTime, base = panic ? 950 : 760;
    for (var i = 0; i < n; i++) {
      var f = base * (0.8 + Math.random() * 0.5) * (i === n - 1 && /\?/.test(text) ? 1.35 : 1);
      tone(i % 2 ? 'square' : 'triangle', f, f * (0.85 + Math.random() * 0.3), 0.06, 0.07, t + i * 0.075);
    }
  }

  // stand-in music: a step sequencer. title = slow creeping organ + theremin, chase = frantic surf-horror.
  var MUS = null;
  var NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };
  var TRACKS = {
    title: { bpm: 84, bass: [45, 41, 38, 40], chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], mel: [[76, 72], [69, 72], [77, 74], [76, 68]], drums: false },
    chase: { bpm: 156, bass: [45, 41, 38, 40], chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], mel: [[76, 72, 74, 72], [69, 72, 77, 76], [77, 74, 72, 69], [76, 74, 71, 68]], drums: true }
  };
  var BUFS = {}, song = null, musicWant = 0;
  function loadSong(name) {
    if (!BUFS[name]) BUFS[name] = fetch(SONGS[name]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, no) { AC.decodeAudioData(ab, ok, no); }); });
    return BUFS[name];
  }
  function musicStart(name) {
    musicStop();
    if (!AC || name === 'over') return;
    var want = ++musicWant;
    if (SONGS[name]) {
      loadSong(name).then(function (buf) {
        if (want !== musicWant) return;
        var src = AC.createBufferSource(), gn = AC.createGain();
        src.buffer = buf; src.loop = true;
        if (name === 'chase' && G) src.playbackRate.value = 1 + Math.min(0.08, G.chapter * 0.02);
        gn.gain.value = 0.8; src.connect(gn); gn.connect(master); src.start();
        song = { name: name, src: src, gn: gn };
      }, function () { if (want === musicWant) synthStart(name); });
      return;
    }
    synthStart(name);
  }
  function synthStart(name) {
    var tr = TRACKS[name], th = AC.createOscillator(), thg = AC.createGain(), vib = AC.createOscillator(), vg = AC.createGain();
    th.type = 'sine'; vib.frequency.value = 5.5; vg.gain.value = 7; vib.connect(vg); vg.connect(th.frequency);
    thg.gain.value = 0; th.connect(thg); thg.connect(musicG); th.start(); vib.start();
    MUS = { tr: tr, step: 0, next: AC.currentTime + 0.08, th: th, thg: thg, vib: vib };
    MUS.timer = setInterval(schedule, 30);
  }
  function musicStop() {
    musicWant++;
    if (song) { var sg = song; song = null; try { sg.gn.gain.setTargetAtTime(0, AC.currentTime, 0.08); sg.src.stop(AC.currentTime + 0.4); } catch (e) {} }
    if (!MUS) return; clearInterval(MUS.timer);
    try { MUS.thg.gain.setTargetAtTime(0, AC.currentTime, 0.05); MUS.th.stop(AC.currentTime + 0.3); MUS.vib.stop(AC.currentTime + 0.3); } catch (e) {}
    MUS = null;
  }
  function schedule() {
    var m = MUS; if (!m) return;
    var tr = m.tr, sx = 60 / tr.bpm / 4;
    while (m.next < AC.currentTime + 0.15) {
      var t = m.next, st = m.step % 16, bar = Math.floor(m.step / 16) % 4;
      var root = tr.bass[bar];
      if (tr.drums) {
        if (st === 0 || st === 8 || (bar === 3 && st === 10)) { tone('sine', 140, 45, 0.16, 0.55, t, musicG); }
        if (st === 4 || st === 12) noise(0.12, 0.28, 'highpass', 1800, 0, 1, t, musicG);
        if (st % 2 === 0) noise(0.03, 0.09, 'highpass', 7000, 0, 1, t, musicG);
        if ([0, 3, 6, 8, 11, 14].indexOf(st) >= 0) tone('sawtooth', NOTE(root - 12 + (st === 6 || st === 14 ? 12 : 0)), 0, sx * 1.6, 0.13, t, musicG);
        if (st === 4 || st === 12) tr.chords[bar].forEach(function (n) { tone('square', NOTE(n), 0, sx * 1.4, 0.03, t, musicG); });
        if (st % 4 === 0) { var f = NOTE(tr.mel[bar][st / 4]); m.th.frequency.setTargetAtTime(f, t, 0.04); m.thg.gain.setTargetAtTime(0.11, t, 0.03); }
      } else {
        if (st === 0) { tone('sawtooth', NOTE(root - 12), 0, sx * 15, 0.08, t, musicG); tr.chords[bar].forEach(function (n) { tone('square', NOTE(n - 12), 0, sx * 15, 0.022, t, musicG); }); }
        if (st % 4 === 0) tone('triangle', NOTE(root + (st === 8 ? 7 : 12)), 0, 0.12, 0.08, t, musicG);
        if (st === 0 || st === 8) { m.th.frequency.setTargetAtTime(NOTE(tr.mel[bar][st / 8]), t, 0.18); m.thg.gain.setTargetAtTime(0.09, t, 0.2); }
        if (st === 14) m.thg.gain.setTargetAtTime(0.02, t, 0.1);
      }
      m.next += sx; m.step++;
    }
  }
  function setMute(on) {
    S.mute = on; save();
    if (master) master.gain.setTargetAtTime(on ? 0 : 0.9, AC.currentTime, 0.02);
    $('st-mute').textContent = on ? '\u{1F507}' : '\u{1F50A}';
    $('st-mute').setAttribute('aria-label', on ? 'Sound off' : 'Sound on');
  }

  // ---------- canvas ----------
  var cv = $('st-cv'), g = cv.getContext('2d');
  var H = 360, W = 640, SC = 1, OX = 0, OY = 0, GROUND = 300, PX = 260, DPR = 1, CW = 0, CH = 0;
  var vign = null;
  function fit() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    CW = window.innerWidth; CH = window.innerHeight;
    cv.width = Math.round(CW * DPR); cv.height = Math.round(CH * DPR);
    cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
    W = Math.max(560, Math.min(900, CW / CH * H));
    SC = Math.min(CW / W, CH / H);
    OX = (CW - W * SC) / 2; OY = (CH - H * SC) / 2;
    PX = Math.max(235, W * 0.44);
    vign = document.createElement('canvas'); vign.width = Math.ceil(W); vign.height = H;
    var vg = vign.getContext('2d'), rg = vg.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.7)');
    vg.fillStyle = rg; vg.fillRect(0, 0, W, H);
    vg.fillStyle = 'rgba(0,0,0,.16)'; for (var y = 0; y < H; y += 3) vg.fillRect(0, y, W, 1);
  }

  // ---------- game ----------
  var G = null, eyes = A.googly(), phase = 'title', T = 0, idleT = 0, idleLine = null;
  function speedAt(x) { return Math.min(520, 230 + x / 40 * 0.28); }
  function newGame(mode) {
    var seed = mode === 'daily' ? hashString('shor-' + dayKey()) : (Math.random() * 4294967296) >>> 0;
    G = {
      mode: mode, rng: makeRng(seed), t: 0, dist: 0, gap: 150, armor: 0, h: 0, vy: 0, ground: true, hold: false, holdT: 0,
      stumble: 0, slow: 0, spin: 0, ents: [], nextX: 560, idx: 0, nextTunnel: 0, nextGrab: 0, spawnCh: 0, bonus: 0, intro: 1.0, card: { c: 0, t: 3.2 }, lastHit: null,
      bubble: null, cap: null, lineCd: 0, randT: 12, capT: 9, nearCd: 0, heavyT: 5, heartT: 0, chapter: 0,
      daze: 0, catchT: 0, flash: 0, pq: 0, run: 0, squash: 0, autoHold: 0
    };
    G.ents.length = 0;
    eyes = A.googly();
  }
  function blocks() { return G ? Math.floor(G.dist / 40) + G.bonus : 0; }
  function say(cat, force) {
    if (!G) return;
    if (!force && G.lineCd > 0) return;
    var text = pick(LINES[cat]);
    G.bubble = { text: text, t: 1.8 }; G.lineCd = 1.2;
    voice(text, cat === 'near' || cat === 'caught');
  }
  function caption(text) { G.cap = { text: text, t: 2.4 }; }

  function spawn() {
    var r = G.rng, x = G.nextX, sp = speedAt(x), d = Math.min(1, x / 40 / 900), i = G.idx++;
    var c = Math.floor(x / CHAPLEN);
    if (c !== G.spawnCh) { G.spawnCh = c; G.nextX = Math.max(x, c * CHAPLEN + sp * 1.6); return; } // breathing room after a title card
    var part = PARTS[c % PARTS.length], gapMul = 0.95 + r() * 0.9;
    if (c >= 1 && i >= G.nextTunnel) {
      if (!G.nextTunnel) G.nextTunnel = i;
      G.ents.push({ type: 'tunnel', x: x, real: r() < 0.5 ? 'low' : 'high', state: 'wait', collapsed: false });
      G.nextTunnel = i + (c >= 3 ? 7 : 9) + Math.floor(r() * 6);
      gapMul += 2.2; // room for the hover
    } else if (c >= 3 && i >= G.nextGrab) {
      if (!G.nextGrab) G.nextGrab = i;
      G.ents.push({ type: 'grab', x: x });
      G.nextGrab = i + 6 + Math.floor(r() * 5);
      gapMul += 0.8;
    } else if (i % 5 === 2 && r() < 0.75) {
      G.ents.push({ type: 'crystal', x: x, y: r() < 0.5 ? 22 : 94 });
    } else {
      var pool = i < 3 ? ['puddle', 'barrel'] : part.pool, type = pool[Math.floor(r() * pool.length)];
      var e = { type: type, x: x };
      if (type === 'laser') e.high = r() < 0.45;
      if (type === 'hook' || e.high) { e.x += sp * 0.5; G.nextX += sp * 0.5; } // things you must NOT jump into get extra room before them
      G.ents.push(e);
      if (i > 6 && type !== 'laser' && type !== 'hook' && r() < 0.15 + d * 0.35) {
        if (r() < 0.5) G.ents.push({ type: 'barrel', x: x + 38 });            // two close together: one long jump
        else { G.ents.push({ type: r() < 0.5 ? 'puddle' : 'peel', x: x + sp * 0.92 }); gapMul += 0.9; } // land, then jump again
      }
    }
    G.nextX += Math.max(sp * 0.85, sp * gapMul * (1 - 0.25 * d));
  }
  // [width, from height, to height] of each hazard's danger zone
  var BOX = { puddle: [48, 0, 5], barrel: [26, 0, 34], peel: [20, 0, 10], wallet: [24, 0, 24], hands: [22, 0, 30], hook: [14, 82, 124], laserLow: [56, 4, 14], laserHigh: [56, 84, 94] };

  function press() {
    if (phase !== 'run' || !G) return;
    if (G.card) { if (G.card.age > 0.6) G.card.t = Math.min(G.card.t, 0.25); return; } // a tap skips the title card
    if (G.intro > 0.6) return;
    G.hold = true;
    if (G.ground && G.stumble <= 0) { G.vy = 620 * (1 - 0.04 * G.armor); G.ground = false; G.holdT = 0; G.squash = -0.6; sfx('jump'); }
  }
  function release() { if (G) G.hold = false; }

  function hitBox() { var f = 1 + G.armor * 0.2; return { x0: G.dist - 10 * f, x1: G.dist + 10 * f, y0: G.h, y1: G.h + 72 + G.armor * 6 }; }
  function overlap(b, x0, x1, y0, y1) { return b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0; }

  function damage(kind) {
    G.lastHit = kind;
    if (G.armor > 0) { G.armor--; G.gap -= 12; G.flash = 0.25; sfx('clang'); say('armorHit', true); return; }
    G.stumble = 0.55; G.gap -= kind === 'tunnel' ? 50 : 38; sfx('thud'); say(kind === 'peel' ? 'slip' : 'hurt', true);
  }

  function step(dt) {
    T += dt;
    if (phase === 'title') { idleT -= dt; if (idleT <= 0) { idleT = 4 + Math.random() * 3; idleLine = { text: pick(LINES.idle), t: 1.8 }; } if (idleLine) idleLine.t -= dt; eyes.step(dt, Math.sin(T * 3) * 160, 0); return; }
    if (!G) return;
    G.t += dt; G.lineCd -= dt; G.flash = Math.max(0, G.flash - dt);
    if (G.bubble && (G.bubble.t -= dt) <= 0) G.bubble = null;
    if (G.cap && (G.cap.t -= dt) <= 0) G.cap = null;

    if (phase === 'caught') {
      G.catchT += dt;
      eyes.step(dt, Math.sin(G.catchT * 20) * 600, -200);
      if (G.catchT > 1.6) gameOver();
      return;
    }
    if (phase !== 'run') return;
    if (G.card) {   // title card: the film pauses
      G.card.t -= dt; G.card.age = (G.card.age || 0) + dt;
      eyes.step(dt, Math.sin(G.t * 3) * 150, 0);
      if (G.card.t <= 0) { G.card = null; G.bubble = null; }
      return;
    }

    var sp = speedAt(G.dist), ramp = 1;
    if (G.intro > 0) { G.intro -= dt; ramp = Math.max(0, 1 - G.intro / 1.0); if (G.intro <= 0.9 && !G.started) { G.started = true; say('start', true); caption('[A WOBBLY THING APPROACHES]'); sfx('kazoo'); } }
    var moved = sp * ramp * dt * (G.stumble > 0 ? 0.55 : 1);
    G.dist += moved;
    G.run += moved * 0.09;
    if (G.stumble > 0) G.stumble -= dt;
    if (G.slow > 0) G.slow -= dt;
    if (G.spin > 0) G.spin -= dt;
    if (G.daze > 0) G.daze -= dt;
    G.squash *= Math.pow(0.001, dt);

    // jump physics: holding while rising floats a bit longer
    if (!G.ground) {
      if (G.hold && G.vy > 0) G.holdT += dt;
      var grav = (G.hold && G.vy > 0 && G.holdT < 0.25) ? 1150 : 2300;
      G.vy -= grav * dt; G.h += G.vy * dt;
      if (G.h <= 0) { G.h = 0; G.vy = 0; G.ground = true; G.squash = 0.8; sfx('land'); }
    }

    // course
    while (G.nextX < G.dist + W + 220) spawn();
    var b = hitBox();
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e.type === 'grab' && e.fired && e.ft < 1) e.ft += e.done ? dt : 0;
      if (e.done) continue;
      if (e.type === 'tunnel') {
        // it floats in front of Keybee, undecided, for a moment; then it collapses and only the real copy stays
        if (e.state === 'wait' && e.x - G.dist < W - PX + 40) { e.state = 'hover'; e.ht = 0; e.ax = e.x - G.dist; sfx('hiccup'); caption('[THE THING IS IN SUPERPOSITION]'); say('tunnel', true); }
        if (e.state === 'hover') {
          e.ht += dt;
          var A0 = W - PX - 80;
          e.x = G.dist + A0 + (e.ax - A0) * Math.max(0, 1 - e.ht / 0.35);
          if (e.ht >= 1.3) { e.state = 'real'; e.collapsed = true; e.pt = 0; sfx('zap'); G.flash = 0.12; }
        }
        if (e.collapsed) {
          e.pt += dt;
          var y0 = e.real === 'low' ? 0 : 82, y1 = e.real === 'low' ? 44 : 130;
          if (overlap(b, e.x - 22, e.x + 22, y0, y1)) { e.done = true; damage('tunnel'); caption('[QUANTUM GIGGLE]'); }
        }
      } else if (e.type === 'grab') {
        // the Thing winds up, then shoots a long arm along the floor: be in the air when it arrives
        var ahead = e.x - G.dist;
        if (!e.warn && ahead < sp * 0.8) { e.warn = true; e.wt = 0; sfx('kazoo', true); }
        if (e.warn) e.wt += dt;
        if (!e.fired && ahead <= 0) { e.fired = true; e.ft = 0; sfx('slip'); }
        if (e.fired) {
          e.ft += dt;
          if (e.ft < 0.3 && G.h < 14) { e.done = true; damage('grab'); caption('[GRABBY NOISES]'); }
          if (e.ft >= 0.3) e.done = true;
        }
      } else if (e.type === 'crystal') {
        if (overlap(b, e.x - 10, e.x + 10, e.y - 10, e.y + 10)) {
          e.done = true; sfx('chime');
          if (G.armor < 2) { G.armor++; G.pq = 0.6; say(G.armor === 2 ? 'armor2' : 'armor1', true); }
          else { G.bonus += 25; say('bonus', true); }
        }
      } else {
        if (e.type === 'wallet' && e.x - G.dist < W - PX + 60) { e.x -= 140 * dt; e.roll = (e.roll || 0) + dt * 9; }
        if (e.type === 'hands') { if (e.x - G.dist < 170) e.rise = Math.min(1, (e.rise || 0) + dt * 5); if (e.rise > 0 && !e.popped) { e.popped = true; tone('sine', 200, 90, 0.15, 0.2); } if (!(e.rise > 0.5)) continue; }
        var bx = BOX[e.type === 'laser' ? (e.high ? 'laserHigh' : 'laserLow') : e.type];
        if (overlap(b, e.x - bx[0] / 2, e.x + bx[0] / 2, bx[1], bx[2])) {
          e.done = true;
          if (e.type === 'puddle') {
            G.lastHit = 'puddle';
            if (G.armor >= 2) { say('pqPuddle', true); noise(0.12, 0.25, 'lowpass', 1200, 400); }
            else { G.gap -= 24; G.slow = 0.4; sfx('splat'); if (G.lineCd <= 0 && Math.random() < 0.5) say('puddle', true); }
          } else {
            if (e.type === 'peel') { G.spin = 0.6; sfx('slip'); }
            if (e.type === 'laser') sfx('zap');
            damage(e.type);
          }
        }
      }
    }
    while (G.ents.length && G.ents[0].x < G.dist - PX - 120) G.ents.shift();

    // the chase: running clean gains ground, armor weight and stumbles give it back
    if (G.intro <= 0) {
      var regain = Math.max(2.5, 14 - blocks() * 0.011) - G.armor * 4.5;
      if (G.stumble > 0) regain = -45; else if (G.slow > 0) regain = -30;
      if (G.daze > 0) regain = Math.max(regain, 30);
      G.gap = Math.min(170, G.gap + regain * dt);
      if (G.armor >= 1 && regain < 0 && G.stumble <= 0 && G.slow <= 0) { G.heavyT -= dt; if (G.heavyT <= 0) { G.heavyT = 6 + Math.random() * 4; say('heavy'); } }
      if (G.gap <= 24) {
        if (G.armor > 0) {
          G.armor = 0; G.gap = 130; G.daze = 1.3; G.flash = 0.3; sfx('boing'); sfx('clang'); say('bounce', true); caption('[CONFUSED WOBBLING]');
        } else { caught(); return; }
      }
    }
    var danger = Math.max(0, Math.min(1, 1 - (G.gap - 24) / 80));
    G.danger = danger;
    G.nearCd -= dt;
    if (danger > 0.55 && G.nearCd <= 0) { G.nearCd = 6; say('near', true); }
    if (danger > 0.5) { G.heartT -= dt; if (G.heartT <= 0) { G.heartT = 0.9 - danger * 0.4; sfx('heart'); } }
    G.randT -= dt; if (G.randT <= 0) { G.randT = 14 + Math.random() * 9; say('random'); }
    G.capT -= dt; if (G.capT <= 0) { G.capT = 16 + Math.random() * 10; caption(pick(CAPTIONS)); if (Math.random() < 0.7) sfx('kazoo', danger < 0.4); }

    var ch = Math.floor(G.dist / CHAPLEN);
    if (ch !== G.chapter) { G.chapter = ch; G.card = { c: ch, t: ch % PARTS.length === 0 ? 4.2 : 3.2, again: pick(AGAIN_LINES) }; G.bubble = null; G.cap = null; sfx('staticBurst'); if (song && song.name === 'chase') song.src.playbackRate.setTargetAtTime(1 + Math.min(0.08, ch * 0.02), AC.currentTime, 0.5); }

    eyes.step(dt, Math.sin(G.t * 11) * 500 + (G.ground ? 0 : 0), Math.abs(Math.sin(G.t * 9)) * -300);

    if (AUTO) autopilot(sp);
  }

  function autopilot(sp) {
    if (G.autoHold > 0) { G.autoHold -= 1 / 60; if (G.autoHold <= 0) release(); }
    if (G.card || !G.ground) return;
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i];
      if (e.done || e.x < G.dist - 8) continue;
      var dx = e.x - G.dist, lead = sp * 0.17;
      if (dx > sp * 0.6) return;
      var stay = e.type === 'hook' || (e.type === 'laser' && e.high) || (e.type === 'tunnel' && (!e.collapsed || e.real === 'high'));
      if (stay) { if (dx < 60) return; continue; }       // don't jump into it, but look past it if it's still far
      if (e.type === 'crystal') { if (e.y > 40 && G.armor < 2 && dx < lead) { press(); G.autoHold = 0.02; } return; }
      if (e.type === 'grab') { if (dx < sp * 0.12) { press(); G.autoHold = 0.1; } return; }
      if (e.type === 'wallet') lead += 140 * 0.17;
      var far = e.type === 'barrel' && G.ents.some(function (o) { return o !== e && o.type === 'barrel' && o.x - e.x < 50 && o.x > e.x; });
      if (dx < lead + (far ? 10 : 0) + (e.type === 'laser' ? 16 : 0)) { press(); G.autoHold = far || e.type === 'tunnel' ? 0.22 : 0.06; }
      return;
    }
  }

  function caught() {
    phase = 'caught'; G.catchT = 0; G.bubble = { text: pick(LINES.caught), t: 2 }; voice(G.bubble.text, true);
    sfx('slurp'); caption('[SLURPING INTENSIFIES]'); musicStop();
  }

  function gameOver() {
    phase = 'over';
    var n = blocks(), daily = G.mode === 'daily';
    var newBest = n > (S.best || 0); if (newBest) S.best = n;
    if (daily) { if (S.day !== dayKey()) { S.day = dayKey(); S.dayBest = 0; } if (n > S.dayBest) S.dayBest = n; }
    S.runs = (S.runs || 0) + 1; save();
    sfx('stamp'); setTimeout(function () { sfx('trombone'); }, 250);
    musicStart('over');
    $('o-blocks').textContent = n.toLocaleString('en-US');
    $('o-key').textContent = fakeKey();
    $('o-line').textContent = pick(OVER_LINES);
    $('o-lesson').textContent = LESSONS[G.lastHit || 'none'];
    $('o-part').textContent = 'Made it to Part ' + (ROMAN[G.chapter] || G.chapter + 1) + ': ' + titleCase(PARTS[G.chapter % PARTS.length].name) + (G.chapter >= PARTS.length ? ', again' : '');
    $('o-best').textContent = (newBest && S.runs > 1 ? 'New best! ' : '') + 'Best: ' + (S.best || 0).toLocaleString('en-US') + ' blocks' + (daily ? ' · Today: ' + S.dayBest.toLocaleString('en-US') : '');
    $('o-mode').textContent = daily ? 'DAILY CHASE #' + dayNumber() : 'ENDLESS';
    show('st-over');
  }
  function titleCase(n) { return n.toLowerCase().replace(/\b[a-z]/g, function (m) { return m.toUpperCase(); }); }
  function fakeKey() { var a = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', s = '5K'; for (var i = 0; i < 30; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }

  // ---------- drawing ----------
  function bgLab(d, t) {
    var gr = g.createLinearGradient(0, 0, 0, GROUND); gr.addColorStop(0, '#071111'); gr.addColorStop(1, '#122222');
    g.fillStyle = gr; g.fillRect(0, 0, W, GROUND);
    // racks
    var p = d * 0.35, sp = 74, first = Math.floor(p / sp) - 1;
    for (var i = first; i < first + W / sp + 3; i++) {
      var x = i * sp - p;
      g.fillStyle = '#102020'; g.fillRect(x, 92, 56, GROUND - 92);
      g.strokeStyle = '#061010'; g.lineWidth = 2; g.strokeRect(x, 92, 56, GROUND - 92);
      for (var j = 0; j < 12; j++) {
        var y = 102 + j * 16;
        g.fillStyle = '#0a1818'; g.fillRect(x + 5, y, 46, 10);
        for (var k = 0; k < 3; k++) {
          var on = h2(i * 7 + k, j + Math.floor(t * (2 + k) + h2(i, j) * 5)) > 0.45;
          g.fillStyle = on ? (k === 2 ? '#ffb43a' : '#3dff9b') : '#163030';
          g.fillRect(x + 8 + k * 5, y + 4, 2.5, 2.5);
        }
      }
    }
    // flickering ceiling lamps
    var lp = d * 0.6, ls = 230, lf = Math.floor(lp / ls) - 1;
    for (var l = lf; l < lf + W / ls + 3; l++) {
      var lx = l * ls - lp + 60, off = h2(l, Math.floor(t * 9)) < 0.07;
      g.fillStyle = '#1d2d2d'; g.fillRect(lx - 20, 0, 40, 8);
      if (!off) {
        var cg = g.createLinearGradient(0, 8, 0, GROUND); cg.addColorStop(0, 'rgba(190,255,220,.16)'); cg.addColorStop(1, 'rgba(190,255,220,0)');
        g.fillStyle = cg; g.beginPath(); g.moveTo(lx - 18, 8); g.lineTo(lx + 18, 8); g.lineTo(lx + 80, GROUND); g.lineTo(lx - 80, GROUND); g.closePath(); g.fill();
        g.fillStyle = '#dfffee'; g.fillRect(lx - 16, 7, 32, 3);
      }
    }
    // the alarm
    var a = 0.12 + 0.1 * Math.sin(t * 6);
    var rg = g.createRadialGradient(W * 0.5, 0, 4, W * 0.5, 0, W * 0.55); rg.addColorStop(0, 'rgba(255,30,40,' + (a + 0.1) + ')'); rg.addColorStop(1, 'rgba(255,30,40,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, GROUND);
    g.fillStyle = '#ff2a3a'; g.fillRect(W * 0.5 - 7, 0, 14, 6);
    // floor
    g.fillStyle = '#1a2424'; g.fillRect(0, GROUND, W, H - GROUND);
    g.strokeStyle = '#0d1515'; g.lineWidth = 1;
    for (var fx = -(d % 40); fx < W; fx += 40) { g.beginPath(); g.moveTo(fx, GROUND); g.lineTo(fx - 30, H); g.stroke(); }
    g.fillStyle = '#2c3c3c'; g.fillRect(0, GROUND, W, 2);
  }
  function bgLot(d, t) {
    var gr = g.createLinearGradient(0, 0, 0, GROUND); gr.addColorStop(0, '#05060f'); gr.addColorStop(1, '#141a30');
    g.fillStyle = gr; g.fillRect(0, 0, W, GROUND);
    g.fillStyle = '#f3ecd0'; g.beginPath(); g.arc(W * 0.78, 58, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(W * 0.78 - 6, 52, 5, 0, 7); g.arc(W * 0.78 + 7, 64, 4, 0, 7); g.fill();
    var bp = d * 0.12, bs = 60, bf = Math.floor(bp / bs) - 1;
    for (var i = bf; i < bf + W / bs + 3; i++) {
      var bh = 60 + h2(i, 3) * 90, bx = i * bs - bp;
      g.fillStyle = '#0b0e1c'; g.fillRect(bx, GROUND - 40 - bh, 52, bh + 40);
      for (var w = 0; w < 8; w++) if (h2(i, w) > 0.7) { g.fillStyle = 'rgba(255,220,120,.35)'; g.fillRect(bx + 8 + (w % 3) * 14, GROUND - 30 - bh + Math.floor(w / 3) * 16, 6, 8); }
    }
    var cp = d * 0.55, cs = 190, cf = Math.floor(cp / cs) - 1;
    for (var c = cf; c < cf + W / cs + 3; c++) {
      if (h2(c, 9) < 0.35) continue;
      var cx = c * cs - cp;
      g.fillStyle = '#090b14'; A.rrect(g, cx, GROUND - 30, 86, 22, 6); g.fill(); A.rrect(g, cx + 18, GROUND - 44, 46, 18, 7); g.fill();
      g.beginPath(); g.arc(cx + 18, GROUND - 7, 8, 0, 7); g.arc(cx + 68, GROUND - 7, 8, 0, 7); g.fill();
    }
    var lp = d * 0.85, ls = 270, lf = Math.floor(lp / ls) - 1;
    for (var l = lf; l < lf + W / ls + 3; l++) {
      var lx = l * ls - lp + 100, off = h2(l, Math.floor(t * 7)) < 0.05;
      g.fillStyle = '#20253a'; g.fillRect(lx - 2, 120, 4, GROUND - 120); g.fillRect(lx - 2, 120, 22, 4);
      if (!off) {
        var cg = g.createLinearGradient(0, 124, 0, GROUND); cg.addColorStop(0, 'rgba(255,214,140,.22)'); cg.addColorStop(1, 'rgba(255,214,140,.02)');
        g.fillStyle = cg; g.beginPath(); g.moveTo(lx + 12, 124); g.lineTo(lx + 24, 124); g.lineTo(lx + 70, GROUND); g.lineTo(lx - 34, GROUND); g.closePath(); g.fill();
      }
    }
    g.fillStyle = '#15161d'; g.fillRect(0, GROUND, W, H - GROUND);
    g.strokeStyle = 'rgba(255,214,60,.45)'; g.lineWidth = 3;
    for (var px = -(d % 90); px < W + 90; px += 90) { g.beginPath(); g.moveTo(px, GROUND + 6); g.lineTo(px - 40, H); g.stroke(); }
    for (var f = 0; f < 3; f++) {
      var fx = ((T * (14 + f * 6) + f * 300) % (W + 400)) - 200;
      g.fillStyle = 'rgba(200,210,255,.06)'; g.beginPath(); g.ellipse(fx, GROUND - 10 - f * 14, 260, 22, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(W - fx, GROUND - 40 - f * 10, 200, 16, 0, 0, 7); g.fill();
    }
  }
  var BANNERS = ['SIGNATURE SUMMIT', 'KEYCON', 'WEN Q-DAY?', 'FREE SWAG', 'BLOCK EXPO', 'HYBRID KEYS 4 U'];
  function bgExpo(d, t) {
    var gr = g.createLinearGradient(0, 0, 0, GROUND); gr.addColorStop(0, '#0d0614'); gr.addColorStop(1, '#25102e');
    g.fillStyle = gr; g.fillRect(0, 0, W, GROUND);
    var bp = d * 0.3, bs = 240, bf = Math.floor(bp / bs) - 1;
    g.textAlign = 'center';
    for (var i = bf; i < bf + W / bs + 3; i++) {
      var bx = i * bs - bp, txt = BANNERS[((i % BANNERS.length) + BANNERS.length) % BANNERS.length];
      g.strokeStyle = '#3b2448'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + 20, 0); g.lineTo(bx + 20, 30); g.moveTo(bx + 150, 0); g.lineTo(bx + 150, 30); g.stroke();
      g.fillStyle = i % 2 ? '#3a1550' : '#4a1636'; g.fillRect(bx + 10, 30, 150, 34);
      g.fillStyle = i % 2 ? 'rgba(255,155,208,.5)' : 'rgba(255,211,107,.5)'; g.fillRect(bx + 30, 44, 110 * (0.4 + (txt.length % 5) / 8), 5);
    }
    var kp = d * 0.7, ks = 210, kf = Math.floor(kp / ks) - 1;
    for (var k = kf; k < kf + W / ks + 3; k++) {
      var kx = k * ks - kp;
      g.fillStyle = '#1a0c22'; g.fillRect(kx, 150, 130, GROUND - 150);
      var on = h2(k, Math.floor(t * 4)) > 0.12;
      g.fillStyle = on ? '#2be0c0' : '#123a36'; g.fillRect(kx + 20, 165, 90, 50);

      g.fillStyle = '#2e1438'; g.fillRect(kx - 6, GROUND - 46, 142, 46);
      g.fillStyle = '#41204e'; g.fillRect(kx - 6, GROUND - 46, 142, 5);
    }
    g.fillStyle = '#3a1222'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = 'rgba(255,190,80,.12)';
    for (var c = -(d % 30); c < W; c += 30) for (var r = 0; r < 3; r++) g.fillRect(c + (r % 2) * 15, GROUND + 12 + r * 18, 4, 4);
    g.fillStyle = '#5a2030'; g.fillRect(0, GROUND, W, 2);
  }
  function bgSubway(d, t) {
    g.fillStyle = '#0a0f1c'; g.fillRect(0, 0, W, GROUND);
    // windows with tunnel lights streaking past
    var wp = d * 0.5, ws = 150, wf = Math.floor(wp / ws) - 1;
    for (var i = wf; i < wf + W / ws + 3; i++) {
      var wx = i * ws - wp;
      g.fillStyle = '#04060c'; A.rrect(g, wx + 14, 70, 110, 80, 10); g.fill();
      g.save(); A.rrect(g, wx + 14, 70, 110, 80, 10); g.clip();
      for (var l = 0; l < 3; l++) { var lx = ((-T * 900 + l * 260 + i * 97) % 520 + 520) % 520 - 140 + wx; g.fillStyle = 'rgba(255,220,140,.5)'; g.fillRect(lx, 96 + l * 14, 90, 3); }
      g.restore();
      g.strokeStyle = '#2a3550'; g.lineWidth = 3; A.rrect(g, wx + 14, 70, 110, 80, 10); g.stroke();
    }
    // poles and seats
    var pp = d * 0.8, ps = 210, pf = Math.floor(pp / ps) - 1;
    for (var k = pf; k < pf + W / ps + 3; k++) {
      var px = k * ps - pp + 40;
      g.fillStyle = '#7d8aa6'; g.fillRect(px, 30, 4, GROUND - 30);
      g.fillStyle = '#23304d'; g.fillRect(px + 30, GROUND - 40, 120, 16); g.fillRect(px + 30, GROUND - 24, 8, 24); g.fillRect(px + 142, GROUND - 24, 8, 24);
    }
    g.fillStyle = 'rgba(255,240,200,.08)'; g.fillRect(0, 18, W, 6);
    var sway = Math.sin(T * 2.2) * 0.04;
    g.fillStyle = 'rgba(0,0,0,' + (0.1 + sway) + ')'; g.fillRect(0, 0, W, GROUND);
    g.fillStyle = '#1b1f2a'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = '#ffd23f'; g.fillRect(0, GROUND, W, 3);
    g.fillStyle = 'rgba(255,255,255,.04)'; for (var f = -(d % 24); f < W; f += 24) g.fillRect(f, GROUND + 10, 12, H);
  }
  function bgGrave(d, t) {
    var gr = g.createLinearGradient(0, 0, 0, GROUND); gr.addColorStop(0, '#0c0618'); gr.addColorStop(1, '#2a1640');
    g.fillStyle = gr; g.fillRect(0, 0, W, GROUND);
    g.fillStyle = '#e8f0c8'; g.beginPath(); g.arc(W * 0.2, 64, 26, 0, 7); g.fill();
    g.fillStyle = '#0c0618'; g.beginPath(); g.arc(W * 0.2 + 12, 58, 24, 0, 7); g.fill();
    // dead trees far, tombstones near
    var tp = d * 0.2, ts = 320, tf = Math.floor(tp / ts) - 1;
    g.strokeStyle = '#150a22'; g.lineCap = 'round';
    for (var i = tf; i < tf + W / ts + 3; i++) {
      var tx = i * ts - tp + 80; g.lineWidth = 8; g.beginPath(); g.moveTo(tx, GROUND); g.lineTo(tx + 6, GROUND - 130); g.stroke();
      g.lineWidth = 4; g.beginPath(); g.moveTo(tx + 4, GROUND - 90); g.lineTo(tx - 30, GROUND - 130); g.moveTo(tx + 5, GROUND - 110); g.lineTo(tx + 40, GROUND - 150); g.moveTo(tx + 26, GROUND - 136); g.lineTo(tx + 34, GROUND - 160); g.stroke();
    }
    var sp = d * 0.6, ss = 110, sf = Math.floor(sp / ss) - 1;
    for (var k = sf; k < sf + W / ss + 3; k++) {
      if (h2(k, 5) < 0.3) continue;
      var sx = k * ss - sp, sh = 30 + h2(k, 2) * 26, tilt = (h2(k, 8) - 0.5) * 0.2;
      g.save(); g.translate(sx, GROUND); g.rotate(tilt);
      g.fillStyle = '#3a3050'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -sh + 12); g.arc(0, -sh + 12, 14, Math.PI, 0); g.lineTo(14, 0); g.closePath(); g.fill();
      g.fillStyle = '#2b2340'; g.fillRect(-2, -sh + 8, 4, 14); g.fillRect(-7, -sh + 12, 14, 4);
      g.restore();
    }
    for (var f = 0; f < 4; f++) {
      var fx = ((T * (10 + f * 5) + f * 260) % (W + 400)) - 200;
      g.fillStyle = 'rgba(190,170,255,.07)'; g.beginPath(); g.ellipse(fx, GROUND - 8 - f * 9, 240, 18, 0, 0, 7); g.fill();
    }
    g.fillStyle = '#1a1424'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = '#2c2240'; g.fillRect(0, GROUND, W, 3);
  }
  function bgVault(d, t) {
    g.fillStyle = '#10161c'; g.fillRect(0, 0, W, GROUND);
    // safe-deposit wall
    var bp = d * 0.4, bs = 44, bf = Math.floor(bp / bs) - 1;
    for (var i = bf; i < bf + W / bs + 3; i++) {
      var bx = i * bs - bp;
      for (var j = 0; j < 5; j++) { g.fillStyle = (i + j) % 3 ? '#1c252e' : '#202b35'; g.fillRect(bx + 2, 40 + j * 44, 40, 40); g.fillStyle = '#56636f'; g.fillRect(bx + 34, 56 + j * 44, 4, 8); }
    }
    // red light pulsing
    var a = 0.08 + 0.06 * Math.sin(T * 3);
    g.fillStyle = 'rgba(255,40,50,' + a + ')'; g.fillRect(0, 0, W, GROUND);
    // the big round door at the end of the part
    var c = G ? G.chapter : 0, doorX = (c + 1) * CHAPLEN - d + PX + 60;
    if (doorX < W + 150 && doorX > -150) {
      g.fillStyle = '#3c4854'; g.beginPath(); g.arc(doorX, GROUND - 110, 105, 0, 7); g.fill();
      g.strokeStyle = '#8b98a6'; g.lineWidth = 8; g.stroke();
      g.fillStyle = '#566472'; g.beginPath(); g.arc(doorX, GROUND - 110, 70, 0, 7); g.fill();
      g.strokeStyle = '#c9d2da'; g.lineWidth = 6;
      for (var s2 = 0; s2 < 3; s2++) { var an = T * 0.6 + s2 * 2.09; g.beginPath(); g.moveTo(doorX, GROUND - 110); g.lineTo(doorX + Math.cos(an) * 55, GROUND - 110 + Math.sin(an) * 55); g.stroke(); }
      g.fillStyle = '#c9d2da'; g.beginPath(); g.arc(doorX, GROUND - 110, 12, 0, 7); g.fill();
    }
    g.fillStyle = '#20282f'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = '#8b98a6'; g.fillRect(0, GROUND, W, 2);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (var fx = -(d % 50); fx < W; fx += 50) { g.beginPath(); g.moveTo(fx, GROUND); g.lineTo(fx, H); g.stroke(); }
  }
  var BGS = [bgLab, bgLot, bgExpo, bgSubway, bgGrave, bgVault];

  // Hazards: bold shapes and colors, no words, with a dark outline so each pops against any backdrop
  function glow(col, blur) { g.shadowColor = col; g.shadowBlur = blur; }
  function drawEnt(e) {
    var x = e.x - G.dist + PX, y = GROUND, t = T;
    if (x < -90 || x > W + 90) return;
    if (e.done && e.type !== 'puddle' && e.type !== 'grab') return;
    g.save();
    if (e.type === 'puddle') {
      glow('#38e1ff', 12);
      g.fillStyle = '#1fb6e8'; g.beginPath(); g.ellipse(x, y + 2, 27, 6.5, 0, 0, 7); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(200,250,255,.8)'; g.lineWidth = 1.5; var rr = (t * 1.5 + e.x) % 1;
      g.beginPath(); g.ellipse(x + 4, y + 2, 8 + rr * 14, 1.5 + rr * 3, 0, 0, 7); g.globalAlpha = 1 - rr; g.stroke(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(230,252,255,.9)'; g.beginPath(); g.ellipse(x - 10, y + 1, 7, 1.6, 0, 0, 7); g.fill();
    } else if (e.type === 'barrel') {
      glow('#9dff3c', 10);
      g.fillStyle = '#4b9a22'; A.rrect(g, x - 13, y - 34, 26, 34, 4); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = '#0d2005'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#0d2005'; g.fillRect(x - 13, y - 25, 26, 4); g.fillRect(x - 13, y - 11, 26, 4);
      g.fillStyle = '#c6ff3c'; g.beginPath(); g.ellipse(x - 3, y - 34, 7, 3 + Math.sin(t * 6 + e.x), 0, 0, 7); g.fill();
      g.beginPath(); g.arc(x - 2, y - 40 - ((t * 20 + e.x) % 10), 2, 0, 7); g.fill();
    } else if (e.type === 'peel') {
      glow('#ffe14a', 10);
      g.fillStyle = '#ffe14a'; g.strokeStyle = '#5a3c00'; g.lineWidth = 2;
      for (var p = -1; p <= 1; p++) { g.beginPath(); g.ellipse(x + p * 6, y - 5, 4.5, 10, p * 0.9, 0, 7); g.fill(); g.stroke(); }
    } else if (e.type === 'wallet') {
      // a hot wallet, on fire, rolling at you
      var fl = Math.sin(t * 30) * 2;
      g.fillStyle = 'rgba(255,120,30,.8)'; glow('#ff7a1a', 16);
      g.beginPath(); g.moveTo(x - 12, y - 22); g.quadraticCurveTo(x - 4, y - 44 - fl, x, y - 30); g.quadraticCurveTo(x + 6, y - 46 + fl, x + 12, y - 22); g.closePath(); g.fill();
      g.shadowBlur = 0;
      g.translate(x, y - 12); g.rotate(-(e.roll || 0));
      g.fillStyle = '#8a3b12'; g.strokeStyle = '#2a0e02'; g.lineWidth = 2; A.rrect(g, -12, -11, 24, 22, 4); g.fill(); g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(6, 0, 3, 0, 7); g.fill();
    } else if (e.type === 'hands') {
      var rise = e.rise || 0;
      g.fillStyle = '#4a3a2a'; g.beginPath(); g.ellipse(x, y, 16, 4 + rise * 2, 0, Math.PI, 0); g.fill();
      if (rise > 0) {
        glow('#9dff9b', 10);
        g.fillStyle = '#8fcf7a'; g.strokeStyle = '#1d3314'; g.lineWidth = 2;
        var hh = rise * 30;
        A.rrect(g, x - 5, y - hh, 10, hh, 3); g.fill(); g.stroke();
        for (var f2 = -1; f2 <= 1; f2++) { A.rrect(g, x - 2.5 + f2 * 5, y - hh - 9 - Math.sin(t * 12 + f2) * 2, 4, 11, 2); g.fill(); g.stroke(); }
      } else { g.fillStyle = 'rgba(120,90,60,.8)'; for (var q = 0; q < 3; q++) g.fillRect(x - 8 + q * 7 + Math.sin(t * 20 + q) * 1.5, y - 3, 3, 3); }
    } else if (e.type === 'hook') {
      // a phishing hook on a lanyard, hanging at head height: don't jump into it
      var sw = Math.sin(t * 2 + e.x) * 4, hy = y - 88;
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + sw, hy - 26); g.stroke();
      glow('#ff3d71', 12);
      g.fillStyle = '#ff3d71'; g.beginPath(); g.arc(x + sw, hy - 30, 7, Math.PI, 0); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + sw, hy - 30, 7, 0, Math.PI); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#e8eef5'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + sw, hy - 23); g.lineTo(x + sw, hy + 18); g.arc(x + sw - 7, hy + 18, 7, 0, Math.PI * 0.95); g.stroke();
      g.beginPath(); g.moveTo(x + sw - 14, hy + 17); g.lineTo(x + sw - 12, hy + 10); g.stroke();
    } else if (e.type === 'laser') {
      var ly = e.high ? y - 89 : y - 9, on = 0.75 + 0.25 * Math.sin(t * 40);
      g.fillStyle = '#56636f'; g.fillRect(x - 32, ly - 8, 6, 16); g.fillRect(x + 26, ly - 8, 6, 16);
      g.fillStyle = '#56636f'; g.fillRect(x - 31, ly, 4, y - ly); g.fillRect(x + 27, ly, 4, y - ly);
      glow('#ff2a3a', 18); g.fillStyle = 'rgba(255,42,58,' + on + ')'; g.fillRect(x - 26, ly - 3.5, 52, 7); g.fillStyle = 'rgba(255,220,220,' + on + ')'; g.fillRect(x - 26, ly - 1, 52, 2);
    } else if (e.type === 'crystal') {
      var cy = y - e.y + Math.sin(t * 4 + e.x) * 3;
      glow('#4dfcff', 14);
      g.fillStyle = '#7dfcff'; g.strokeStyle = '#e8ffff'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, cy - 12); g.lineTo(x + 9, cy - 3); g.lineTo(x + 5, cy + 10); g.lineTo(x - 5, cy + 10); g.lineTo(x - 9, cy - 3); g.closePath(); g.fill(); g.stroke();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(0,80,90,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 9, cy - 3); g.lineTo(x + 9, cy - 3); g.moveTo(x, cy - 12); g.lineTo(x - 5, cy + 10); g.moveTo(x, cy - 12); g.lineTo(x + 5, cy + 10); g.stroke();
    } else if (e.type === 'tunnel') {
      var opts = { low: [y, 0.72], high: [y - 82, 0.72] };
      ['low', 'high'].forEach(function (k) {
        var o = opts[k], swap = !e.collapsed ? Math.sin(t * 9 + (k === 'low' ? 0 : 3)) * 4 : 0;
        if (e.collapsed && k !== e.real) {
          if (e.pt < 0.25) { g.globalAlpha = 1 - e.pt / 0.25; for (var s = 0; s < 8; s++) { var a = s * 0.785; A.star(g, x + Math.cos(a) * e.pt * 120, o[0] - 22 + Math.sin(a) * e.pt * 120, 4, '#e6d6ff'); } g.globalAlpha = 1; }
          return;
        }
        A.thing(g, x + swap, o[0], o[1], { t: t + (k === 'low' ? 0 : 1.7), ghost: !e.collapsed, alpha: e.collapsed ? 1 : 0.75 });
      });
    }
    g.restore();
  }
  // The Thing's grab: a long purple arm along the floor, from the Thing to past Keybee
  function drawGrab(e, thx) {
    if (!e.warn || (e.fired && e.ft > 0.45)) return;
    var y = GROUND - 6, ex;
    if (!e.fired) {
      var w = Math.min(1, e.wt / 0.6);
      g.fillStyle = '#ff2a3a'; g.font = '400 22px Bungee, sans-serif'; g.textAlign = 'center';
      if (Math.floor(T * 10) % 2) g.fillText('!', thx + 10, GROUND - 92);
      ex = thx + 40 - w * 10;
    } else ex = thx + 40 + Math.min(1, e.ft / 0.12) * (PX - thx + 70);
    g.save(); g.strokeStyle = '#7d3ff0'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(thx + 20, y - 8);
    for (var i = 1; i <= 10; i++) { var px = thx + 20 + (ex - thx - 20) * i / 10; g.lineTo(px, y + Math.sin(T * 30 + i) * 2); }
    g.stroke(); g.strokeStyle = '#1b0638'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#c08bff'; g.beginPath(); g.arc(ex, y, 7, 0, 7); g.fill();
    g.restore();
  }

  function bubble(x, y, text) {
    g.font = '700 16px "Comic Neue", "Comic Sans MS", cursive';
    var w = g.measureText(text).width + 20, bx = Math.max(6, Math.min(W - w - 6, x - w / 2)), by = Math.max(30, y - 34);
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2.5;
    A.rrect(g, bx, by, w, 28, 12); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 5, by + 27); g.lineTo(x + 2, by + 36); g.lineTo(x + 7, by + 27); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - 5, by + 28); g.lineTo(x + 2, by + 36); g.lineTo(x + 7, by + 28); g.stroke();
    g.fillStyle = '#111'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, bx + 10, by + 14.5); g.textBaseline = 'alphabetic';
  }

  function draw() {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = '#050407'; g.fillRect(0, 0, CW, CH);
    var jit = (Math.floor(T * 1.3) % 7 === 0 && (T % 1) < 0.08) ? 1.5 : 0;
    g.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * OX, DPR * (OY + jit));
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();

    var d = G ? G.dist : T * 40, stage = G ? G.chapter % BGS.length : 0;
    BGS[stage](d, T);
    // a dark wash keeps the backdrop calm so Keybee, the hazards and the Thing stand out
    g.fillStyle = 'rgba(4,3,10,.42)'; g.fillRect(0, 0, W, GROUND);

    if (phase === 'title' || !G) {
      // attract: the Thing lurks, Keybee hides and shakes
      var tx = Math.min(W * 0.22, W / 2 - 170) + Math.sin(T * 0.7) * 20;
      A.thing(g, tx, GROUND, 1.25, { t: T, eyes: eyes, reach: (Math.sin(T * 2) + 1) / 2 });
      var kx = Math.max(W * 0.8, W / 2 + 190);
      A.keybee(g, kx, GROUND, 1.25, { t: T, scared: 1, look: -1, run: 0 });
      if (idleLine && idleLine.t > 0) bubble(kx, GROUND - 118, idleLine.text);
    } else {
      G.ents.forEach(drawEnt);
      var caughtT = phase === 'caught' || phase === 'over' ? (G.catchT || 1.6) : 0;
      var kx2 = PX, ky = GROUND - G.h;
      var thx = PX - G.gap - 34 + (G.intro > 0 ? -G.intro * 160 : 0);
      if (caughtT) thx = PX - 34 + Math.min(1, caughtT / 0.4) * 30;
      var hop = Math.abs(Math.sin(T * 7)) * 6;
      var swallow = caughtT > 0.35;
      if (!swallow) {
        var sc = Math.min(1, G.danger * 1.4);
        g.save();
        if (G.spin > 0) { g.translate(kx2, ky - 30); g.rotate((0.6 - G.spin) / 0.6 * Math.PI * 2); g.translate(-kx2, -(ky - 30)); }
        A.keybee(g, kx2, ky, 1, { t: T, run: G.run, armor: G.armor, scared: caughtT ? 1 : sc, air: !G.ground, squash: G.squash, mouth: caughtT || sc > 0.7 ? 'yell' : null, look: sc > 0.3 ? -1 : 0.6 });
        g.restore();
      }
      G.ents.forEach(function (e) { if (e.type === 'grab') drawGrab(e, thx); });
      A.thing(g, thx, GROUND - (caughtT ? 0 : hop), 1.15, { t: T, eyes: eyes, dazed: G.daze > 0, reach: caughtT ? 1 : G.danger || 0, chomp: caughtT ? Math.abs(Math.sin(caughtT * 12)) : 0 });
      if (swallow && phase === 'caught') { g.font = '400 16px Bungee, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe14a'; g.fillText('GULP!', thx + 10, GROUND - 100 - caughtT * 10); }
      if (G.bubble && phase !== 'over') bubble(kx2, ky - 100 - G.armor * 6, G.bubble.text);

      // HUD
      g.textAlign = 'left'; g.font = '400 11px Bungee, sans-serif'; g.fillStyle = 'rgba(255,255,255,.7)';
      g.fillText((G.mode === 'daily' ? 'DAILY CHASE #' + dayNumber() : 'ENDLESS') + ' \u00B7 PART ' + (ROMAN[G.chapter] || G.chapter + 1), 14, 50);
      g.font = '400 20px Bungee, sans-serif'; g.fillStyle = '#fff'; g.fillText(blocks().toLocaleString('en-US'), 14, 74);
      g.font = '400 10px Bungee, sans-serif'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('BLOCKS', 14, 88);
      g.textAlign = 'right'; g.font = '400 10px Bungee, sans-serif';
      g.fillStyle = G.armor === 2 ? '#7dfcff' : G.armor === 1 ? '#8fd0ff' : '#e9b443';
      g.fillText(ARMOR[G.armor], W - 54, 50);
      for (var p = 0; p < 2; p++) { g.fillStyle = p < G.armor ? '#7dfcff' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(W - 64 - (1 - p) * 16 + 8, 62, 5, 0, 7); g.fill(); }
      if (G.armor >= 1) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '700 9px "JetBrains Mono", monospace'; g.fillText(G.armor === 2 ? 'SAFE, BUT HEAVY' : 'A BIT HEAVIER', W - 54, 82); }

      if (G.cap && phase !== 'over') {
        g.font = '700 12px "JetBrains Mono", monospace'; g.textAlign = 'center';
        var cw = g.measureText(G.cap.text).width + 20;
        g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(W / 2 - cw / 2, H - 34, cw, 22);
        g.fillStyle = '#fff'; g.fillText(G.cap.text, W / 2, H - 18);
      }
      if (G.intro > 0.2 && phase === 'run' && !G.card) {
        g.textAlign = 'center'; g.font = '400 44px Creepster, Bungee, sans-serif'; g.fillStyle = '#7dff5a';
        g.fillText('RUN!', W / 2, H * 0.42);
      }
      if (G.danger > 0.3) {
        var da = (G.danger - 0.3) * 0.6 * (0.7 + 0.3 * Math.sin(T * 10));
        var rg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65); rg.addColorStop(0, 'rgba(255,0,30,0)'); rg.addColorStop(1, 'rgba(255,0,30,' + da + ')');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
      if (G.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + G.flash * 1.6 + ')'; g.fillRect(0, 0, W, H); }
      if (G.card) drawCard(G.card);
    }

    // the VHS: vignette, scanlines, grain
    g.drawImage(vign, 0, 0);
    for (var n = 0; n < 70; n++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
    if (Math.random() < 0.02) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, Math.random() * H, W, 2 + Math.random() * 8); }
    g.restore();
  }

  // The title card between parts: an old-movie intertitle with a line of story
  function wrap(text, maxW) { var words = text.split(' '), lines = [], cur = ''; words.forEach(function (w) { var tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }); if (cur) lines.push(cur); return lines; }
  function drawCard(cd) {
    var c = cd.c, total = c % PARTS.length === 0 && c > 0 ? 4.2 : 3.2, age = cd.age || 0;
    var a = Math.min(1, age * 4, cd.t * 4);
    g.globalAlpha = a;
    g.fillStyle = 'rgba(3,2,6,.9)'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(232,224,200,.5)'; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48); g.strokeRect(30, 30, W - 60, H - 60);
    g.textAlign = 'center';
    var part = PARTS[c % PARTS.length], again = c >= PARTS.length, y0 = H * 0.3;
    if (c > 0 && c % PARTS.length === 0 && age < 1.6) {
      g.fillStyle = '#7dff5a'; g.font = '400 54px Creepster, Bungee, sans-serif'; g.fillText('THE END...?', W / 2, H * 0.48);
      g.fillStyle = '#e8e0c8'; g.font = '700 17px "Comic Neue", "Comic Sans MS", cursive'; g.fillText('Keybee reached the vault. The door was unlocked. Something was inside.', W / 2, H * 0.62);
    } else {
      g.fillStyle = '#bdb5a2'; g.font = '400 14px Bungee, sans-serif';
      g.fillText('PART ' + (ROMAN[c] || c + 1), W / 2, y0);
      g.fillStyle = '#7dff5a'; g.font = '400 46px Creepster, Bungee, sans-serif';
      g.fillText(part.name + (again ? ', AGAIN' : ''), W / 2, y0 + 50);
      g.fillStyle = '#e8e0c8'; g.font = '700 18px "Comic Neue", "Comic Sans MS", cursive';
      wrap(again ? cd.again : part.line, W - 120).forEach(function (ln, i) { g.fillText(ln, W / 2, y0 + 92 + i * 24); });
      if (age > 0.6) { g.fillStyle = 'rgba(189,181,162,.6)'; g.font = '700 11px "JetBrains Mono", monospace'; g.fillText('TAP TO SKIP', W / 2, H - 44); }
    }
    if (age < 0.15) { for (var s = 0; s < 300; s++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.5)'; g.fillRect(Math.random() * W, Math.random() * H, 3, 2); } }
    g.globalAlpha = 1;
  }

  // ---------- loop ----------
  var last = performance.now(), acc = 0, FIX = 1 / 60;
  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= FIX) { step(FIX); acc -= FIX; }
    draw();
    requestAnimationFrame(frame);
  }

  // ---------- UI ----------
  function show(id) { ['st-title', 'st-over'].forEach(function (p) { $(p).hidden = p !== id; }); document.body.classList.toggle('playing', !id); }
  function start(mode) {
    audio(); newGame(mode); phase = 'run'; show(null); musicStart('chase');
    ignoreUntilUp = true;
  }
  function toTitle() { phase = 'title'; G = null; show('st-title'); refreshTitle(); audio(); musicStart('title'); }
  function refreshTitle() {
    var parts = [];
    if (S.best) parts.push('Best: ' + S.best.toLocaleString('en-US') + ' blocks');
    if (todayBest()) parts.push('Today: ' + todayBest().toLocaleString('en-US'));
    $('t-best').textContent = parts.join(' · ');
    $('t-day').textContent = '#' + dayNumber();
  }
  function shareText() {
    var n = blocks(), daily = G && G.mode === 'daily';
    return (daily ? 'Shor Thing #' + dayNumber() + ' \u{1F631}\n' : 'Shor Thing \u{1F631}\n') +
      'Outran the Shor Thing for ' + n.toLocaleString('en-US') + ' blocks before it exposed my keys.\nproofoffight.com/shor/';
  }
  function share() {
    var text = shareText(), btn = $('o-share');
    var done = function () { btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = 'Share'; }, 1600); };
    if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt('Copy this:', text); });
    else window.prompt('Copy this:', text);
  }

  var ignoreUntilUp = false, titleAsked = false;
  function onDown(e) {
    if (e.target.closest && e.target.closest('button, a')) return;
    if (phase === 'title') { audio(); if (!MUS && !song && !titleAsked) { titleAsked = true; musicStart('title'); sfx('scream'); } return; }
    if (phase !== 'run') return;
    if (e.cancelable) e.preventDefault();
    press();
  }
  function onUp() { ignoreUntilUp = false; release(); }
  window.addEventListener('pointerdown', onDown, { passive: false });
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var k = e.key;
    if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
      if (phase === 'run') { e.preventDefault(); press(); }
      else if (phase === 'over' && k === ' ') { e.preventDefault(); start(G ? G.mode : 'endless'); }
    } else if (k === 'm' || k === 'M') setMute(!S.mute);
    else if (k === 'Escape' && phase === 'over') toTitle();
  });
  window.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') release(); });
  $('b-daily').onclick = function () { start('daily'); };
  $('b-endless').onclick = function () { start('endless'); };
  $('o-again').onclick = function () { start(G ? G.mode : 'endless'); };
  $('o-endless').onclick = function () { start('endless'); };
  $('o-menu').onclick = toTitle;
  $('o-share').onclick = share;
  $('st-mute').onclick = function () { audio(); setMute(!S.mute); };
  $('t-scream').onclick = function () { audio(); sfx('scream'); if (!MUS && !song && !titleAsked) { titleAsked = true; musicStart('title'); } };
  window.addEventListener('resize', fit);
  document.addEventListener('visibilitychange', function () { if (!AC) return; if (document.hidden) AC.suspend(); else AC.resume(); });

  fit(); setMute(!!S.mute); refreshTitle(); show('st-title');
  requestAnimationFrame(frame);
  if (DEBUG) window.POF_ST = { get G() { return G; }, get phase() { return phase; }, get song() { return song && song.name; }, get synth() { return !!MUS; }, start: start, step: step, speedAt: speedAt };
  if (AUTO) setTimeout(function () { start(Q.get('auto') === 'endless' ? 'endless' : 'daily'); }, 300);
})();
