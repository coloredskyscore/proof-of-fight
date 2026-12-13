// Higher or Lower (/higher-or-lower/): checks the matchup rules against the real data/ratings.json.
//   node tools/hol-check.js
const fs = require('fs'), path = require('path');
const H = require('../js/hol.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'ratings.json'), 'utf8'));
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg); } };
const start = Date.UTC(2026, 11, 12), statCount = {};
for (let d = 0; d < 365; d++) {
  const now = start + d * 86400000, list = H.daily(data, now), again = H.daily(data, now);
  ok(list.length === H.ROUND, 'day ' + d + ' has ' + list.length + ' matchups');
  ok(JSON.stringify(list.map(m => [m.a.slug, m.b.slug, m.stat.id])) === JSON.stringify(again.map(m => [m.a.slug, m.b.slug, m.stat.id])), 'day ' + d + ' is not the same twice');
  const pairs = new Set();
  for (const m of list) {
    ok(m.a !== m.b, 'same chain twice');
    ok(m.va.n !== m.vb.n, 'same tier matched: ' + m.a.slug + ' ' + m.b.slug + ' ' + m.stat.id);
    ok(m.answer === (m.vb.n > m.va.n ? 'higher' : 'lower'), 'wrong answer key');
    const k = [m.a.slug, m.b.slug].sort().join('|'); ok(!pairs.has(k), 'pair repeated in a day'); pairs.add(k);
    statCount[m.stat.id.split(':')[0] + (m.stat.cat ? ' category' : '')] = (statCount[m.stat.id.split(':')[0] + (m.stat.cat ? ' category' : '')] || 0) + 1;
  }
}
// Leaderboard codes: every way a round can end replays to the same score; broken rounds are turned away.
for (let d = 0; d < 30; d++) {
  const now = start + d * 86400000, date = H.dayKey(now), list = H.daily(data, now);
  for (let hits = 0; hits <= H.ROUND; hits++) {
    const results = Array.from({ length: Math.min(hits + 1, H.ROUND) }, (_, i) => i < hits);
    const code = H.encode(date, list, results, 'abc12345'), R = H.decode(code), S = H.replay(data, R);
    ok(S && S.score === hits && S.num === d + 1, 'replay ' + date + ' ' + hits + ' right: ' + JSON.stringify(S));
  }
  const flip = c => c === 'h' ? 'l' : 'h', right = list.map(m => m.answer[0]).join('');
  const sig = H.listSig(list);
  ok(H.replay(data, H.decode('hol1.' + date + '.' + flip(right[0]) + right.slice(1) + '.' + sig + '.abc12345')) === 'bad round', 'guesses after a miss');
  ok(H.replay(data, H.decode('hol1.' + date + '.' + right.slice(0, 3) + '.' + sig + '.abc12345')) === 'round not finished', 'unfinished round');
  ok(H.replay(data, H.decode('hol1.' + date + '.' + right + '.zzzz.abc12345')) === 'tiers changed', 'wrong sig');
}
ok(H.decode('hol1.2026-02-30.hhhhh.abc.abc12345') === null && H.decode('hol1.2026-12-13.hhhhhh.abc.abc12345') === null && H.decode('nope') === null, 'bad codes decode to null');

ok(H.dayNumber(start) === 1 && H.dayNumber(start + 86400000 * 3 + 5000) === 4, 'day numbers');
ok(H.grid([true, true, false]) === '🟩🟩🟥⬛⬛', 'share grid');
console.log('stat mix over a year:', statCount);
console.log('today:', H.daily(data, Date.now()).map(m => m.stat.label + ': ' + m.a.ticker + ' ' + m.va.show + ' vs ' + m.b.ticker + ' ' + m.vb.show + ' -> ' + m.answer).join('\n       '));
console.log(fails ? fails + ' checks failed' : 'all good');
process.exit(fails ? 1 : 0);
