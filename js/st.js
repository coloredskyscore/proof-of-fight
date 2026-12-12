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
  var CHAPTERS = ['THE LAB', 'THE PARKING LOT', 'THE EXPO HALL'];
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
      stumble: 0, slow: 0, spin: 0, ents: [], nextX: 520, idx: 0, nextTunnel: 9, bonus: 0, intro: 1.4,
      bubble: null, cap: null, lineCd: 0, randT: 6, capT: 4, nearCd: 0, heavyT: 5, heartT: 0, chapter: 0, chapT: 0,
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
    var gapMul = 0.95 + r() * 0.9;
    if (i >= G.nextTunnel) {
      G.ents.push({ type: 'tunnel', x: x, real: r() < 0.5 ? 'low' : 'high', state: 'wait', collapsed: false });
      G.nextTunnel = i + 9 + Math.floor(r() * 6);
      gapMul += 2.2; // room for the hover
    } else if (i % 5 === 2 && r() < 0.75) {
      G.ents.push({ type: 'crystal', x: x, y: r() < 0.5 ? 22 : 94 });
    } else {
      var k = r(), type = i < 3 ? (k < 0.6 ? 'puddle' : 'peel') : (k < 0.38 ? 'puddle' : k < 0.75 ? 'barrel' : 'peel');
      G.ents.push({ type: type, x: x });
      if (i > 6 && r() < 0.15 + d * 0.35) {
        if (r() < 0.5) G.ents.push({ type: 'barrel', x: x + 38 });            // two close together: one long jump
        else { G.ents.push({ type: r() < 0.5 ? 'puddle' : 'peel', x: x + sp * 0.92 }); gapMul += 0.9; } // land, then jump again
      }
    }
    G.nextX += Math.max(sp * 0.85, sp * gapMul * (1 - 0.25 * d));
  }
  var BOX = { puddle: [48, 5], barrel: [26, 34], peel: [20, 10] };

  function press() {
    if (phase !== 'run' || !G || G.intro > 0.6) return;
    G.hold = true;
    if (G.ground && G.stumble <= 0) { G.vy = 620 * (1 - 0.04 * G.armor); G.ground = false; G.holdT = 0; G.squash = -0.6; sfx('jump'); }
  }
  function release() { if (G) G.hold = false; }

  function hitBox() { var f = 1 + G.armor * 0.2; return { x0: G.dist - 10 * f, x1: G.dist + 10 * f, y0: G.h, y1: G.h + 72 + G.armor * 6 }; }
  function overlap(b, x0, x1, y0, y1) { return b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0; }

  function damage(kind) {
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
    if (G.chapT > 0) G.chapT -= dt;

    if (phase === 'caught') {
      G.catchT += dt;
      eyes.step(dt, Math.sin(G.catchT * 20) * 600, -200);
      if (G.catchT > 1.6) gameOver();
      return;
    }
    if (phase !== 'run') return;

    var sp = speedAt(G.dist), ramp = 1;
    if (G.intro > 0) { G.intro -= dt; ramp = Math.max(0, 1 - G.intro / 1.4); if (G.intro <= 0.9 && !G.started) { G.started = true; say('start', true); caption('[A WOBBLY THING APPROACHES]'); sfx('kazoo'); } }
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
      } else if (e.type === 'crystal') {
        if (overlap(b, e.x - 10, e.x + 10, e.y - 10, e.y + 10)) {
          e.done = true; sfx('chime');
          if (G.armor < 2) { G.armor++; G.pq = 0.6; say(G.armor === 2 ? 'armor2' : 'armor1', true); }
          else { G.bonus += 25; say('bonus', true); }
        }
      } else {
        var bx = BOX[e.type];
        if (overlap(b, e.x - bx[0] / 2, e.x + bx[0] / 2, 0, bx[1])) {
          e.done = true;
          if (e.type === 'puddle') {
            if (G.armor >= 2) { say('pqPuddle', true); noise(0.12, 0.25, 'lowpass', 1200, 400); }
            else { G.gap -= 24; G.slow = 0.4; sfx('splat'); if (G.lineCd <= 0 || Math.random() < 0.6) say('puddle', true); }
          } else {
            if (e.type === 'peel') { G.spin = 0.6; sfx('slip'); }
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
    if (danger > 0.55 && G.nearCd <= 0) { G.nearCd = 4; say('near', true); }
    if (danger > 0.5) { G.heartT -= dt; if (G.heartT <= 0) { G.heartT = 0.9 - danger * 0.4; sfx('heart'); } }
    G.randT -= dt; if (G.randT <= 0) { G.randT = 9 + Math.random() * 7; say('random'); }
    G.capT -= dt; if (G.capT <= 0) { G.capT = 10 + Math.random() * 8; caption(pick(CAPTIONS)); if (Math.random() < 0.7) sfx('kazoo', danger < 0.4); }

    var ch = Math.floor(blocks() / 500);
    if (ch !== G.chapter) { G.chapter = ch; G.chapT = 2.4; sfx('staticBurst'); if (song && song.name === 'chase') song.src.playbackRate.setTargetAtTime(1 + Math.min(0.08, ch * 0.02), AC.currentTime, 0.5); }

    eyes.step(dt, Math.sin(G.t * 11) * 500 + (G.ground ? 0 : 0), Math.abs(Math.sin(G.t * 9)) * -300);

    if (AUTO) autopilot(sp);
  }

  function autopilot(sp) {
    var near = null;
    for (var i = 0; i < G.ents.length; i++) { var e = G.ents[i]; if (!e.done && e.x > G.dist - 5) { near = e; break; } }
    if (G.autoHold > 0) { G.autoHold -= 1 / 60; if (G.autoHold <= 0) release(); }
    if (!near || !G.ground) return;
    var dx = near.x - G.dist, lead = sp * 0.17;
    if (near.type === 'tunnel') { if (near.collapsed && near.real === 'low' && dx < lead + 10) { press(); G.autoHold = 0.2; } return; }
    if (near.type === 'crystal') { if (near.y > 40 && G.armor < 2 && dx < lead) { press(); G.autoHold = 0.02; } return; }
    var far = near.type === 'barrel' && G.ents.some(function (o) { return o !== near && o.type === 'barrel' && o.x - near.x < 50 && o.x > near.x; });
    if (dx < lead + (far ? 10 : 0)) { press(); G.autoHold = far ? 0.25 : 0.06; }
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
    $('o-best').textContent = (newBest && S.runs > 1 ? 'New best! ' : '') + 'Best: ' + (S.best || 0).toLocaleString('en-US') + ' blocks' + (daily ? ' · Today: ' + S.dayBest.toLocaleString('en-US') : '');
    $('o-mode').textContent = daily ? 'DAILY CHASE #' + dayNumber() : 'ENDLESS';
    show('st-over');
  }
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
    g.font = '400 10px Bungee, sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,80,90,' + (0.5 + a * 2) + ')';
    g.fillText('QUANTUM BREACH', W * 0.5, 22);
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
      g.fillStyle = i % 2 ? '#ff9bd0' : '#ffd36b'; g.font = '400 12px Bungee, sans-serif'; g.fillText(txt, bx + 85, 52);
    }
    var kp = d * 0.7, ks = 210, kf = Math.floor(kp / ks) - 1;
    for (var k = kf; k < kf + W / ks + 3; k++) {
      var kx = k * ks - kp;
      g.fillStyle = '#1a0c22'; g.fillRect(kx, 150, 130, GROUND - 150);
      var on = h2(k, Math.floor(t * 4)) > 0.12;
      g.fillStyle = on ? '#2be0c0' : '#123a36'; g.fillRect(kx + 20, 165, 90, 50);
      g.fillStyle = '#0b2622'; g.font = '400 13px Bungee, sans-serif'; if (on) g.fillText(k % 2 ? 'Q-DAY?' : 'BOOTH ' + (((k % 90) + 90) % 90 + 10), kx + 65, 196);
      g.fillStyle = '#2e1438'; g.fillRect(kx - 6, GROUND - 46, 142, 46);
      g.fillStyle = '#41204e'; g.fillRect(kx - 6, GROUND - 46, 142, 5);
    }
    g.fillStyle = '#3a1222'; g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = 'rgba(255,190,80,.12)';
    for (var c = -(d % 30); c < W; c += 30) for (var r = 0; r < 3; r++) g.fillRect(c + (r % 2) * 15, GROUND + 12 + r * 18, 4, 4);
    g.fillStyle = '#5a2030'; g.fillRect(0, GROUND, W, 2);
  }
  var BGS = [bgLab, bgLot, bgExpo];

  function drawEnt(e) {
    var x = e.x - G.dist + PX, y = GROUND, t = T;
    if (x < -80 || x > W + 80) return;
    if (e.done && e.type !== 'puddle') return;
    if (e.type === 'puddle') {
      g.fillStyle = '#2f8fb0'; g.beginPath(); g.ellipse(x, y + 2, 26, 6, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(200,245,255,.55)'; g.beginPath(); g.ellipse(x - 8, y + 1, 7, 1.6, 0, 0, 7); g.fill();
      if (!e.done) { g.font = '700 9px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillStyle = '#9fe6ff'; g.fillText('REUSED ADDRESS', x, y - 10); }
    } else if (e.type === 'barrel') {
      g.fillStyle = '#3f7d1e'; A.rrect(g, x - 13, y - 34, 26, 34, 4); g.fill();
      g.strokeStyle = '#14300a'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#9dff3c'; g.fillRect(x - 13, y - 26, 26, 3); g.fillRect(x - 13, y - 11, 26, 3);
      g.beginPath(); g.ellipse(x - 4, y - 34, 6, 3 + Math.sin(t * 6 + e.x) * 1, 0, 0, 7); g.fill();
      g.font = '700 7px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillStyle = '#e8ffd0'; g.fillText('OLD', x, y - 16); g.fillText('SIG', x, y - 4);
    } else if (e.type === 'peel') {
      g.fillStyle = '#ffe14a'; g.strokeStyle = '#6a4a00'; g.lineWidth = 1.5;
      for (var p = -1; p <= 1; p++) { g.beginPath(); g.ellipse(x + p * 6, y - 4, 4, 9, p * 0.9, 0, 7); g.fill(); g.stroke(); }
      g.font = '700 8px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillStyle = '#ffe9a0'; g.fillText('WEAK RNG', x, y - 18);
    } else if (e.type === 'crystal') {
      var cy = y - e.y + Math.sin(t * 4 + e.x) * 3;
      g.save(); g.shadowColor = '#4dfcff'; g.shadowBlur = 14;
      g.fillStyle = '#7dfcff'; g.strokeStyle = '#e8ffff'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, cy - 12); g.lineTo(x + 9, cy - 3); g.lineTo(x + 5, cy + 10); g.lineTo(x - 5, cy + 10); g.lineTo(x - 9, cy - 3); g.closePath(); g.fill(); g.stroke();
      g.restore();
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
      if (!e.collapsed) { g.font = '400 11px Bungee, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e6d6ff'; g.fillText('?', x, y - 132 + Math.sin(t * 6) * 3); }
    }
  }

  function bubble(x, y, text) {
    g.font = '700 13px "Comic Neue", "Comic Sans MS", cursive';
    var w = g.measureText(text).width + 16, bx = Math.max(6, Math.min(W - w - 6, x - w / 2)), by = Math.max(30, y - 30);
    g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 2;
    A.rrect(g, bx, by, w, 24, 10); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 5, by + 23); g.lineTo(x + 2, by + 32); g.lineTo(x + 7, by + 23); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - 5, by + 24); g.lineTo(x + 2, by + 32); g.lineTo(x + 7, by + 24); g.stroke();
    g.fillStyle = '#111'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(text, bx + 8, by + 12.5); g.textBaseline = 'alphabetic';
  }

  function draw() {
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.fillStyle = '#050407'; g.fillRect(0, 0, CW, CH);
    var jit = (Math.floor(T * 1.3) % 7 === 0 && (T % 1) < 0.08) ? 1.5 : 0;
    g.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * OX, DPR * (OY + jit));
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();

    var d = G ? G.dist : T * 40, stage = G ? G.chapter % 3 : 0;
    BGS[stage](d, T);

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
      A.thing(g, thx, GROUND - (caughtT ? 0 : hop), 1.15, { t: T, eyes: eyes, dazed: G.daze > 0, reach: caughtT ? 1 : G.danger || 0, chomp: caughtT ? Math.abs(Math.sin(caughtT * 12)) : 0 });
      if (swallow && phase === 'caught') { g.font = '400 16px Bungee, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe14a'; g.fillText('GULP!', thx + 10, GROUND - 100 - caughtT * 10); }
      if (G.bubble && phase !== 'over') bubble(kx2, ky - 100 - G.armor * 6, G.bubble.text);

      // HUD
      g.textAlign = 'left'; g.font = '400 11px Bungee, sans-serif'; g.fillStyle = 'rgba(255,255,255,.7)';
      g.fillText(G.mode === 'daily' ? 'DAILY CHASE #' + dayNumber() : 'ENDLESS', 14, 50);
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
      if (G.chapT > 0) {
        var ca = Math.min(1, G.chapT * 2, (2.4 - G.chapT) * 4);
        g.globalAlpha = ca; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(0, H * 0.3, W, 78);
        g.textAlign = 'center'; g.fillStyle = '#d8d8d8'; g.font = '400 12px Bungee, sans-serif';
        g.fillText('PART ' + (ROMAN[G.chapter] || G.chapter + 1), W / 2, H * 0.3 + 24);
        g.fillStyle = '#7dff5a'; g.font = '400 34px Creepster, Bungee, sans-serif';
        g.fillText(CHAPTERS[G.chapter % 3] + (G.chapter >= 3 ? ', AGAIN' : ''), W / 2, H * 0.3 + 62);
        g.globalAlpha = 1;
      }
      if (G.intro > 0.2 && phase === 'run') {
        g.textAlign = 'center'; g.font = '400 40px Creepster, Bungee, sans-serif'; g.fillStyle = '#7dff5a';
        g.fillText(G.intro > 0.9 ? 'GET READY...' : 'RUN!', W / 2, H * 0.42);
      }
      if (G.danger > 0.3) {
        var da = (G.danger - 0.3) * 0.6 * (0.7 + 0.3 * Math.sin(T * 10));
        var rg = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65); rg.addColorStop(0, 'rgba(255,0,30,0)'); rg.addColorStop(1, 'rgba(255,0,30,' + da + ')');
        g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }
      if (G.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + G.flash * 1.6 + ')'; g.fillRect(0, 0, W, H); }
      if (G.chapT > 2.1) { for (var s = 0; s < 400; s++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.5)'; g.fillRect(Math.random() * W, Math.random() * H, 3, 2); } }
    }

    // the VHS: vignette, scanlines, grain
    g.drawImage(vign, 0, 0);
    for (var n = 0; n < 70; n++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)'; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
    if (Math.random() < 0.02) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, Math.random() * H, W, 2 + Math.random() * 8); }
    g.restore();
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
