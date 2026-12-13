/* Shor Thing check: the bot runs a few Daily Chases, and each recorded run must replay to the same tick and blocks
   (that is what the leaderboard server does). Run: node tools/st-sim.js */
var C = require('../js/st-core.js');
function run(mode, seed, sloppy) {
  var S = C.newRun(mode, seed), k = C.hash(seed + sloppy), was = false, skip = 0;
  while (S.phase === 'run' && S.n < C.MAX_N) {
    var h = C.bot(S);
    if (sloppy && !S.card && h && !was) { k = (Math.imul(k, 1103515245) + 12345) >>> 0; if (k % 100 < sloppy) skip = 20; }   // a worse player: misses some jumps
    if (skip > 0) { skip--; if (S.bot) S.bot.hold = 0; h = false; }
    was = h;
    C.play(S, h); S.ev.length = 0;
  }
  return S;
}
var ok = true, days = ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'];
days.forEach(function (d) {
  [2, 6].forEach(function (sl) {
    var t0 = Date.now(), a = run('daily', d, sl), code = C.encode(a), t1 = Date.now(), R = C.decode(code), t2 = Date.now(), b = R && C.replay(R), t3 = Date.now();
    var good = b && b.phase === 'caught' && b.n === a.n && C.blocks(b) === C.blocks(a) && R.blocks === C.blocks(a);
    if (a.phase !== 'caught') good = 'not caught in 30 min (no board post)'; else if (!good) ok = false;
    console.log(d + ' miss ' + sl + '%' + '  blocks ' + C.blocks(a) + '  part ' + (a.chapter + 1) + '  ' + (a.n / 60).toFixed(0) + ' s  hit by ' + a.lastHit +
      '  code ' + code.length + ' chars  replay ' + (t3 - t2) + ' ms  ' + (good === true ? 'OK' : good || 'MISMATCH'));
  });
});
// tampering: a bumped score must not replay
var a = run('daily', days[0], 6), code = C.encode(a).split('.'); code[3] = String(+code[3] + 50);
var R = C.decode(code.join('.')), b = C.replay(R);
console.log('tampered score rejected:', C.blocks(b) !== R.blocks ? 'yes' : 'NO');
// never touching the button: stuck on the first title card until the run limit
var S = C.newRun('daily', days[0]); for (var i = 0; i < 600; i++) { C.play(S, false); S.ev.length = 0; }
console.log('no taps for 10 s: still on card', !!S.card, 'dist', S.dist);
console.log(ok ? 'all replays match' : 'REPLAY MISMATCH');
process.exit(ok ? 0 : 1);
