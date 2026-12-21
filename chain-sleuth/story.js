// Chain Sleuth story data. The engine (cs.js) reads everything it shows from here, so each chapter PR only adds data.
// Text rules: "crypto" on the chain, "cash" after the off-ramp, never "money". "Courier", never "runner".
// No coin-to-dollar conversions; only cash is in dollars.
//
// Shapes
//   wallets[id]  = { n: nickname shown on cards, a: address }
//   cards[id]    = chain:  { kind:'chain', loc, t, amt, num, coin, min, from, to, note }   (from/to are wallet ids or plain text)
//                  books:  { kind:'books', loc, book, t, text, min }
//                  stmt:   { kind:'stmt', who, text, lie:{ contra:[card ids], confess:[lines], set:[flags], cards:[ids] } }
//                  fact:   { kind:'fact', who, text }     (an admission or a settling card)
//                  tip:    { kind:'tip', who, text }
//   lines        = [{ f: face 0 neutral / 1 nervous / 2 smug or stern, t: text, nerv: stutter, stmt: pins a statement,
//                     card: pins a card, set: [flags], ray: Ray's thought shown under the line }]
//   topics       = [{ id, q, need: flag or [flags], lines }]. Flags: 'caught:<stmt>', 'seen:<card>', 'ch:<chapter id>', or any name.
//   proofs       = [{ a, b, hop, why, need, blocked, ready }]: dragging card a onto card b (either way) proves the hop (gold string);
//                  ready = Ray's nudge once the proof can be made (need met, both cards pinned) but isn't yet
//                  once the need flags are met; before that it pins white string and shows `blocked`.
window.CS_STORY = {
  cashPerChapter: 100,

  hops: {
    1: { kind: 'theft', a: 'tower', b: 'hotel', label: 'Hop 1 · the theft' }
  },

  glossary: [
    { id: 'hop', term: 'Hop', text: 'one move of the crypto, from one wallet to the next. Line the hops up and you have the trail.', hops: [] },
    { id: 'theft', term: 'Theft', text: 'the crypto is taken from its owner.', hops: [1] },
    { id: 'swap', term: 'Swap', text: 'the crypto is changed into a different coin. The amount moves, only the coin changes.', hops: [] },
    { id: 'wash', term: 'Wash', text: 'the trail is broken, by splitting at the laundromat or a chain hop at the bridge. The coin stays, only the link between wallets is lost.', hops: [] },
    { id: 'offramp', term: 'Off-ramp', text: 'the crypto is sold for cash. From here on it’s cash, not crypto.', hops: [] },
    { id: 'cashout', term: 'Cash-out', text: 'the cash leaves town.', hops: [] },
    { id: 'accomplice', term: 'Accomplice', text: 'helped move a hop and knew it was stolen.', hops: [], verdict: 1 },
    { id: 'patsy', term: 'Patsy', text: 'helped move a hop without knowing. Bending a small rule for a tip doesn’t count.', hops: [], verdict: 1 },
    { id: 'clean', term: 'Clean', text: 'touched no hop. May still hide another secret.', hops: [], verdict: 1 }
  ],

  wallets: {
    ray: { n: 'your Halcyon account', a: '0x4c21d0a7e1f35b9c8822a0d61e7f4b3c9a5d0e11' },
    fresh: { n: 'a brand-new wallet', a: '0x7a3e9b54c0d2f18e6a7b3c9d1e0f2a4b6c8dc91f' },
    hot: { n: 'the Halcyon hot wallet', a: '0x1f0b8e2a9c3d4e5f60718293a4b5c6d7e8f90a2b' },
    cust1: { n: 'a Halcyon customer', a: '0x93ce0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f' },
    cust2: { n: 'another customer', a: '0x58d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9' }
  },

  cards: {
    // Halcyon Tower, on the chain (three years ago)
    h0: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 1:58 AM', amt: '2,400 USDC', num: 2400, coin: 'USDC', min: 118, from: 'cust1', to: 'hot', note: 'deposit' },
    h1: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 2:14 AM', amt: '140,000 USDC', num: 140000, coin: 'USDC', min: 134, from: 'ray', to: 'fresh', note: 'approved by your signature' },
    h2: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 2:20 AM', amt: '9,000 USDC', num: 9000, coin: 'USDC', min: 140, from: 'hot', to: 'cust2', note: 'withdrawal' },
    // Starlight Hotel, the books
    b0: { kind: 'books', loc: 'hotel', book: 'Switchboard', t: '3 yrs ago · 1:52 AM', min: 112, text: 'Room 3A to the front desk. 1 minute.' },
    b1: { kind: 'books', loc: 'hotel', book: 'Switchboard', t: '3 yrs ago · 2:10 AM', min: 130, text: 'Room 6B dialed out to your phone. 4 minutes.' },
    b3: { kind: 'books', loc: 'hotel', book: 'Register', t: 'Room 6B', text: 'Booked by “Mr. Nichols”. Paid in coins. No ID on file.' },
    // statements (the lies)
    s_kenji: { kind: 'stmt', who: 'kenji', text: 'Our systems flagged nothing unusual that night.',
      lie: { contra: ['h1'], confess: [
        { f: 1, t: '...We saw it. An alarm at 2:14 AM, and 140,000 USDC leaving on one signature.', nerv: 1 },
        { f: 1, t: 'Head office decided silence was better than headlines. I disagreed. Quietly.' }] } },
    s_danny: { kind: 'stmt', who: 'danny', text: 'Sixth floor was dead quiet that night. Nobody called out.',
      lie: { contra: ['b1'], confess: [
        { f: 1, t: '...Okay, okay. 6B lit up on the board at 2:10. I saw it. I didn’t think nothing of it.', nerv: 1 }] } },
    // admissions
    f_leak: { kind: 'fact', who: 'kenji', text: 'Halcyon’s customer list leaked that month: names, numbers, balances. Halcyon told no one.' },
    f_danny: { kind: 'fact', who: 'danny', text: '“Figured the fella was hiding from his wife.” Took $50 to skip the ID. Never heard the call.' },
    // tips
    t_rosie: { kind: 'tip', who: 'rosie', text: 'Picked up a fella outside the Starlight around half past two that night. Dropped him at the Ticker Bar. Don’t ask me what he was carrying.' },
    t_doyle0: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy on the Halcyon night desk: “Nobody upstairs went home that night. They watched the whole thing on the big screen.”' }
  },

  proofs: [
    { a: 'h1', b: 'b1', hop: 1, need: 'caught:s_danny', why: 'The call from room 6B ran from 2:10 to 2:14 AM. Your approval was signed at 2:14 AM. Same four minutes, and Danny admits the line lit up.',
      ready: 'That call from Room 6B, and the 2:14 transfer. Those two belong together. Time for the case board.',
      blocked: 'The times line up, but it won’t hold yet: the bellhop swears nobody on the sixth floor called out. Talk to him at the Starlight.' }
  ],

  chapters: [{
    id: 'sample',
    title: 'Sample case',
    sub: 'Engine test',
    opens: ['tower', 'hotel'],
    next: ['ticker'],
    gloss: ['hop', 'theft', 'accomplice', 'patsy', 'clean'],
    endGloss: ['swap'],
    suspects: ['kenji', 'danny'],
    hops: [1],
    goal: 'Prove hop 1: how the crypto left your Halcyon account.',
    intro: [
      { who: 'doyle', f: 0, t: 'Sit down, Ray. So the thief’s wallet woke up. Fine. But I can’t cuff a wallet. Prove every hop, and who helped.' },
      { who: 'doyle', f: 2, t: 'Start where it all began. Halcyon Tower, and the Starlight Hotel.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I leaned on my guy at Halcyon. Here’s what he said. You owe me one.' }], card: 't_doyle0' },
    scenes: {
      tower: {
        cast: [{ who: 'kenji' }],
        chain: ['h0', 'h1', 'h2'],
        talk: { kenji: {
          greet: [{ f: 0, t: 'Agent Doyle said you would come. Halcyon cooperates with every inquiry. Within reason.', ray: 'He had that line ready before I walked in.' }],
          shrug: 'That proves nothing about Halcyon.',
          topics: [
            { id: 'k_night', q: '“What did Halcyon see the night my account was drained?”', lines: [
              { f: 0, t: 'Customers approve their own transactions. You approved yours.' },
              { f: 2, t: 'Our systems flagged nothing unusual that night.', stmt: 's_kenji' }] },
            { id: 'k_call', q: '“The caller said he was Halcyon support.”', lines: [
              { f: 2, t: 'Halcyon support never calls. It says so in every email we send. Very few customers read them.' }] },
            { id: 'k_list', q: '“How did the caller have my number?”', need: 'caught:s_kenji', lines: [
              { f: 1, t: 'That month, our customer list walked out the door. Names, numbers, balances.', nerv: 1 },
              { f: 1, t: 'It was sold around the docks. We told no one. I was told to tell no one.', card: 'f_leak', ray: 'Sold around the docks. So the caller wasn’t a stranger to this town.' }] }
          ] } }
      },
      hotel: {
        cast: [{ who: 'danny' }, { who: 'rosie', tip: { price: 20, card: 't_rosie' } }],
        books: { name: 'the switchboard and the register', cards: ['b0', 'b1', 'b3'] },
        talk: { danny: {
          greet: [{ f: 0, t: 'Evening! Luggage, a cab, or trouble? I do all three.' }],
          shrug: 'Mister, that’s got nothing to do with me.',
          topics: [
            { id: 'd_6b', q: '“Who was in room 6B three years ago, the night of the Great Fog?”', lines: [
              { f: 0, t: 'Three years? Mister, I can barely remember Tuesday.' },
              { f: 2, t: 'Sixth floor was dead quiet that night. Nobody called out. I’d have seen the light on the board.', stmt: 's_danny' }] },
            { id: 'd_room', q: '“Why give a stranger the room with no ID?”', need: 'caught:s_danny', lines: [
              { f: 1, t: 'Fifty bucks to skip the ID. I figured the fella was hiding from his wife.', card: 'f_danny' },
              { f: 1, t: 'I never heard the call. Swear on my mother.', ray: 'He looks more relieved than guilty. Or he’s good at this.' }] },
            { id: 'd_nichols', q: '“Who’s Mr. Nichols?”', need: 'seen:b3', lines: [
              { f: 0, t: 'Paid for 6B in coins. Counted every one out on my desk. Took ten minutes.' },
              { f: 2, t: 'Never saw his face. Hat down, collar up. It was a foggy night.' }] }
          ] } }
      }
    },
    end: {
      title: 'Hop 1 proven',
      text: 'The crypto left your account during a four-minute call from room 6B at the Starlight. Next stop on the trail: the Ticker Bar. It’s out of the fog on your map now.',
      note: 'That’s the end of the sample case. The real Chapter 1, Four Minutes, comes in its own update.'
    }
  }]
};
