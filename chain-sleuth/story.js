// Chain Sleuth story data. The engine (cs.js) reads everything it shows from here, so each chapter PR only adds data.
// Text rules: "crypto" on the chain, "cash" after the off-ramp, never "money". "Courier", never "runner".
// No coin-to-dollar conversions; only cash is in dollars.
//
// Shapes
//   wallets[id]  = { n: nickname shown on cards, a: address }
//   cards[id]    = chain:  { kind:'chain', loc, t, amt, num, coin, min, from, to, note }   (from/to are wallet ids or plain text)
//                  books:  { kind:'books', loc, book, t, text, min }   (chain and books cards may add ray: Ray's thought, noise: hop number)
//                  stmt:   { kind:'stmt', who, text, hint, lie:{ contra:[card ids], confess:[lines], set:[flags], cards:[ids], admit, fold:[fact ids], face } }
//                  fact:   { kind:'fact', who, text }     (an admission or a settling card)
//                  tip:    { kind:'tip', who, text }
//   lines        = [{ f: face, by name ('neutral', 'ashamed'...) or by place in the character's face list (0 neutral, 1 second, 2 third),
//                     t: text, nerv: stutter, stmt: pins a statement, card: pins a card, set: [flags], ray: Ray's thought shown under the line,
//                     who: 'ray' for a line Ray says out loud }]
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
    cust2: { n: 'another customer', a: '0x58d1f2e3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9' },
    cust3: { n: 'a Halcyon customer', a: '0xb27e4d0c9a8f1e3b5d7c6a2f0e4b8d1c3a5f9e60' },
    house: { n: 'the Ticker Bar’s house account', a: '0x2d9f61c0b8e4a3f7d5c1e9b0a6f2d8c4e7b3a511' }
  },

  cards: {
    // Halcyon Tower, on the chain (three years ago). noise: the hop whose proof sends this card to the archive.
    h0: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 1:58 AM', amt: '2,400 USDC', num: 2400, coin: 'USDC', min: 118, from: 'cust1', to: 'hot', note: 'deposit', noise: 1 },
    h1: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 2:14 AM', amt: '140,000 USDC', num: 140000, coin: 'USDC', min: 134, from: 'ray', to: 'fresh', note: 'approved by your signature',
      ray: 'Four minutes after the phone rang. My signature. My savings.' },
    h2: { kind: 'chain', loc: 'tower', t: '3 yrs ago · 2:20 AM', amt: '9,000 USDC', num: 9000, coin: 'USDC', min: 140, from: 'hot', to: 'cust2', note: 'withdrawal', noise: 1 },
    h3: { kind: 'chain', loc: 'tower', t: '3 yrs ago · a week earlier', amt: '31,500 USDC', num: 31500, coin: 'USDC', from: 'cust3', to: 'fresh',
      ray: 'Same wallet, a week before me. I wasn’t the first.' },
    // Halcyon's own record, handed over when Kenji cracks
    b_log: { kind: 'books', loc: 'tower', book: 'Incident log', t: '3 yrs ago', text: 'Two losses to wallet 0x7a3e…c91f, a week apart. The first: customer T. Park, 31,500 USDC. The second: yours. Neither reported.' },
    // Starlight Hotel, the books
    b0: { kind: 'books', loc: 'hotel', book: 'Switchboard', t: '3 yrs ago · 1:52 AM', min: 112, text: 'Room 3A to the front desk. 1 minute.', noise: 1 },
    b1: { kind: 'books', loc: 'hotel', book: 'Switchboard', t: '3 yrs ago · 2:10 AM', min: 130, text: 'Room 6B dialed out to your phone. 4 minutes.',
      ray: '2:10 to 2:14. The whole call. They had me on the line while I signed.' },
    b3: { kind: 'books', loc: 'hotel', book: 'Register', t: 'Room 6B', text: 'Booked by “Mr. Nichols”. Paid in coins. No ID on file. Key never returned.',
      ray: 'Who pays for a hotel room in coins?' },
    // statements (the lies). hint = Ray's thought when the lie is pinned before the record that beats it.
    // admit = the short line shown under the struck-out lie once it's caught; fold = admissions that fold into it.
    s_kenji: { kind: 'stmt', who: 'kenji', text: 'Our systems flagged nothing unusual that night.',
      hint: 'Nothing unusual? The chain keeps its own record of that night. I should check it.',
      lie: { contra: ['h1'], admit: 'Halcyon saw the alarm at 2:14 AM and kept quiet.', confess: [
        { f: 1, t: '...We saw it. An alarm at 2:14 AM, and 140,000 USDC leaving on one signature.', nerv: 1 },
        { f: 1, t: 'Head office decided silence was better than headlines. I disagreed. Quietly.' }] } },
    s_kenji2: { kind: 'stmt', who: 'kenji', text: 'A guess. A phone book. Our customer data is perfectly secure.',
      hint: 'A phone book. Sure. If he had my number, he had others. The chain would show it.',
      lie: { contra: ['h3'], admit: 'Halcyon’s customer list leaked that month.', fold: ['f_leak'], cards: ['f_leak', 'b_log'], confess: [
        { f: 1, t: '...Our customer list walked out the door that month. Names, numbers, balances.', nerv: 1 },
        { f: 1, t: 'Our own investigators traced it. A night clerk in our records room copied the list and sold it to a fence on the waterfront.' },
        { f: 1, t: 'Copies went around the docks for the price of a drink. We told no one.',
          ray: 'Sold around the docks. Everything in this town washes up at the docks sooner or later.' },
        { f: 0, t: 'Here. Our incident log. You weren’t the first.' },
        { f: 0, t: 'He never reported it either. A month later he changed the address on his account to the Starlight Hotel. A hotel, for a mailing address.' }] } },
    s_danny: { kind: 'stmt', who: 'danny', text: 'Sixth floor was dead quiet that night. Nobody called out. I’d have seen the light on the board.',
      hint: '“Dead quiet.” Hotels log every call on the switchboard. I should check the books.',
      lie: { contra: ['b1'], admit: '6B lit up on the switchboard at 2:10. He saw it.', fold: ['f_danny'], confess: [
        { f: 1, t: '...Okay, okay. 6B lit up on the board at 2:10. I saw it. I didn’t think nothing of it.', nerv: 1 }] } },
    s_theo: { kind: 'stmt', who: 'theo', text: 'Me? No. Never. I write software for a living. I’d never fall for something that dumb.',
      hint: 'He’s lying, but I can’t prove it. Halcyon would have a record if he lost crypto there.',
      lie: { contra: ['b_log'], admit: 'He got the same call, a week before you, and signed.', fold: ['f_theo'], cards: ['f_theo'], face: 'ashamed', confess: [
        { f: 'ashamed', t: '...A week before you. A kind old voice. Called me “friend”. Knew my balance to the dollar.' },
        { f: 'ashamed', t: 'I signed, and I felt so stupid I never told anyone.', ray: '“Friend.” Somebody in this town says that a lot.' }] } },
    // admissions
    f_leak: { kind: 'fact', who: 'kenji', text: 'Halcyon’s customer list leaked that month: names, numbers, balances. A night clerk sold it to a fence on the waterfront, and copies went around the docks. Halcyon told no one.' },
    f_danny: { kind: 'fact', who: 'danny', text: '“Figured the fella was hiding from his wife.” Took $50 to skip the ID. Never heard the call.' },
    f_theo: { kind: 'fact', who: 'theo', text: 'Got the same “support” call a week before you. A kind old voice called him “friend” and knew his balance. He signed.' },
    // tips
    t_rosie: { kind: 'tip', who: 'rosie', text: 'Picked up a fella outside the Starlight around half past two that night. Dropped him at the Ticker Bar. Don’t ask me what he was carrying.' },
    t_doyle0: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy at Halcyon: “Nobody upstairs went home that night. They watched the whole thing on the big screen.”' },
    // the hook: pinned when Chapter 1 closes
    k1: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 2:31 AM', amt: '140,000 USDC', num: 140000, coin: 'USDC', min: 151, from: 'fresh', to: 'house' }
  },

  proofs: [
    { a: 'h1', b: 'b1', hop: 1, need: 'caught:s_danny', why: 'The call from room 6B ran from 2:10 to 2:14 AM. Your approval was signed at 2:14 AM. Same four minutes, and Danny admits the line lit up.',
      ready: 'That call from Room 6B, and the 2:14 transfer. Those two belong together. Time for the case board.',
      blocked: 'The times line up, but it won’t hold yet: the bellhop swears nobody on the sixth floor called out. Talk to him at the Starlight.' }
  ],

  chapters: [{
    id: 'ch1',
    title: 'Chapter 1',
    sub: 'Four Minutes',
    opens: ['tower', 'hotel'],
    next: ['ticker'],
    gloss: ['hop', 'theft', 'accomplice', 'patsy', 'clean'],
    endGloss: ['swap'],
    suspects: ['kenji', 'danny', 'theo'],
    hops: [1],
    goal: 'Prove hop 1: how the crypto left your Halcyon account.',
    // the briefing plays in Doyle's office, with Doyle seated at his desk (faces: neutral, pleased, smug, annoyed)
    office: { when: 'Tuesday, 8:00 AM.', where: 'Doyle’s office.' },
    intro: [
      { who: 'doyle', f: 'neutral', t: 'Sit down, Ray. So your old wallet woke up. I can’t cuff a wallet, but I can cuff whoever’s holding it.',
        ray: 'Back then nobody in this town would talk to me. They’ll talk to a badge.' },
      { who: 'doyle', f: 'neutral', t: 'Same deal as always. You read the chain, I open the doors. I get the arrest, you get the savings back. Your own, this time.' },
      { who: 'doyle', f: 'neutral', t: 'You know the drill. Pin everything to that board of yours and connect the dots. When somebody’s story doesn’t match a record, throw the record back at them.' },
      { who: 'doyle', f: 'neutral', t: 'And pencil in who looks dirty as you go. Accomplice, patsy or clean. Just don’t bring me a name till the board backs it up.' },
      { who: 'doyle', f: 'pleased', t: 'Good to have you on this one, Ray. Prove every hop, and who helped. Start where it all began: Halcyon Tower, and the Starlight Hotel.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I leaned on my guy at Halcyon. Here’s what he said. You owe me one.' }], card: 't_doyle0' },
    scenes: {
      tower: {
        cast: [{ who: 'kenji' }],
        chain: ['h0', 'h1', 'h2', 'h3'],
        talk: { kenji: {
          greet: [{ f: 0, t: 'Mr. Ledger. Agent Doyle said you’d be coming. Halcyon is happy to cooperate. Within reason.' }],
          shrug: 'That proves nothing about Halcyon.',
          topics: [
            { id: 'k_night', q: '“What did Halcyon see that night?”', lines: [
              { f: 2, t: 'Our systems flagged nothing unusual that night.', stmt: 's_kenji' },
              { f: 0, t: 'A customer signed. We honored the signature. That is the whole story.', ray: 'Nobody rehearses “the whole story” unless there’s more of it.' }] },
            { id: 'k_list', q: '“How did the caller know my number?”', need: 'caught:s_kenji', lines: [
              { f: 0, t: 'A guess. A phone book. Our customer data is perfectly secure.', stmt: 's_kenji2' }] }
          ] } }
      },
      hotel: {
        cast: [{ who: 'danny' }, { who: 'theo', at: { x: .7, y: .88, h: .57 }, full: { img: 'theo-full', w: 376 } }, { who: 'rosie', tip: { price: 20, card: 't_rosie' } }],
        books: { name: 'the switchboard and the register', cards: ['b0', 'b1', 'b3'] },
        talk: {
          danny: {
            greet: [{ f: 0, t: 'Evening! Luggage, a cab, or trouble? I do all three.' }],
            shrug: 'Mister, that’s got nothing to do with me.',
            topics: [
              { id: 'd_6b', q: '“Who was in room 6B the night of the Great Fog?”', lines: [
                { f: 0, t: 'Three years? Mister, I can barely remember Tuesday.' },
                { f: 2, t: 'Sixth floor was dead quiet that night. Nobody called out. I’d have seen the light on the board.', stmt: 's_danny' }] },
              { id: 'd_room', q: '“Why give a stranger the room with no ID?”', need: 'caught:s_danny', lines: [
                { f: 1, t: 'Fifty bucks to skip the ID. I figured the fella was hiding from his wife.', card: 'f_danny' },
                { f: 1, t: 'I never heard the call. Swear on my mother.', ray: 'He looks more relieved than guilty. Or he’s good at this.' }] },
              { id: 'd_nichols', q: '“Who’s Mr. Nichols?”', need: 'seen:b3', lines: [
                { f: 0, t: 'Paid for 6B in coins. Counted every one out on my desk. Took ten minutes.' },
                { f: 0, t: 'Never saw his face. Hat down, collar up. It was a foggy night.' }] }
            ] },
          theo: {
            greet: [
              { f: 0, t: 'Oh! Are you my ride? The app said a gray sedan.' },
              { who: 'ray', t: 'Afraid not. Where are you headed?' },
              { f: 0, t: 'Downtown. An interview for a programming job. My fourth this month. ...Wait. You’re the Ledger. I read your column.' }],
            shrug: 'I don’t know what that has to do with me.', shrugFace: 0,
            topics: [
              { id: 't_call', q: '“Ever get a call from Halcyon support?”', lines: [
                { f: 'ashamed', t: 'Me? No. N-never. I write software for a living. I’d never fall for something that dumb.', stmt: 's_theo' }] },
              { id: 't_stay', q: '“Why are you still at the Starlight?”', need: 'caught:s_theo', lines: [
                { f: 0, t: 'That was my savings and my rent. I lost the apartment a month later. Then the job went too. I couldn’t think straight.' },
                { f: 0, t: 'The Starlight gives a big discount if you stay by the month, as long as you ask. They clean the room every week. Not a bad gig.' },
                { f: 0, t: 'Every month just turned into the next one. Three years now. I just need one offer to get out.' }] }
            ] }
        }
      }
    },
    end: {
      title: 'Four Minutes',
      head: 'FOUR MINUTES',
      text: 'The crypto left your account during a four-minute call from room 6B at the Starlight. Whoever booked 6B as “Mr. Nichols” paid in coins and never showed his face.',
      card: 'k1',
      ray: 'Seventeen minutes after it left me, it walked into a bar.',
      note: 'The Ticker Bar is out of the fog on your map. Chapter 2, The Swap, picks up there in the next update.'
    }
  }]
};
