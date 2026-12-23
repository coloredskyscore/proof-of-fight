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
  cashPerChapter: 50,

  hops: {
    1: { kind: 'theft', a: 'tower', b: 'hotel', label: 'Hop 1 · the theft' },
    2: { kind: 'swap', a: 'hotel', b: 'ticker', label: 'Hop 2 · the swap' }
  },

  glossary: [
    { id: 'hop', term: 'Hop', text: 'one move of the crypto, from one wallet to the next. Line the hops up and you have the trail.', hops: [] },
    { id: 'theft', term: 'Theft', text: 'the crypto is taken from its owner.', hops: [1] },
    { id: 'swap', term: 'Swap', text: 'the crypto is changed into a different coin. The amount moves, only the coin changes.', hops: [2] },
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
    house: { n: 'the Ticker Bar’s house account', a: '0x2d9f61c0b8e4a3f7d5c1e9b0a6f2d8c4e7b3a511' },
    regular: { n: 'a regular', a: '0x6e0c3a9d1b7f42e8c5a0d9b3f6e1c7a4d8b2f035' },
    cut: { n: 'a private wallet', a: '0xd41b7c2e9f0a6d3b8e5c1f4a7d0b9e2c6f3a8e20' },
    fresh2: { n: 'a second fresh wallet', a: '0x5b9c2e7f0a4d8b1c6e3f9a5d2b7c0e4f8a1de07a' },
    laundro: { n: 'the Ninth St. Laundromat', a: '0x9a14e6b0c3f7d2a8e5b1c9f4d0a6e3b7c2f85d42' }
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
    k1: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 2:31 AM', amt: '140,000 USDC', num: 140000, coin: 'USDC', min: 151, from: 'fresh', to: 'house' },

    // ---------------- Chapter 2: The Swap
    // Ticker Bar, on the chain
    k2: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 1:46 AM', amt: '1,800 USDC', num: 1800, coin: 'USDC', min: 106, from: 'regular', to: 'house', noise: 2 },
    k3: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 2:32 AM', amt: '135,800 USDC in, 60 ETH out', num: 135800, coin: 'USDC', min: 152, from: 'house', to: 'house', note: 'swap inside the house account',
      ray: 'In as USDC, out as ETH. Nobody can freeze it now.' },
    k4: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 2:32 AM', amt: '4,200 USDC', num: 4200, coin: 'USDC', min: 152, from: 'house', to: 'cut', note: 'a 3% cut',
      ray: 'Somebody took a cut on the way through.' },
    k5: { kind: 'chain', loc: 'ticker', t: '3 yrs ago · 2:33 AM', amt: '60 ETH', num: 60, coin: 'ETH', min: 153, from: 'house', to: 'fresh2',
      ray: 'Out to a new wallet. But the house account swaps for anybody. The chain can’t tell me whose this is.' },
    // Ticker Bar, the bar tab for the night of the Great Fog
    tb1: { kind: 'books', loc: 'ticker', book: 'Bar tab', t: '3 yrs ago · 11:50 PM', min: -10, text: 'Table 2 · Two dock workers, beers, cash. Left at midnight when the harbor closed.', noise: 2 },
    tb2: { kind: 'books', loc: 'ticker', book: 'Bar tab', t: '3 yrs ago · 2:20 AM', min: 140, text: 'Bar · Nadia V. · Gin fizz, on her tab. Never paid.' },
    tb3: { kind: 'books', loc: 'ticker', book: 'Bar tab', t: '3 yrs ago · 2:40 AM', min: 160, text: 'Bar · One hot toddy. Paid with a roll of nickels.',
      ray: 'A roll of nickels. Mr. Nichols paid for 6B in coins, and Danny counted every one. I should ask him what kind.' },
    // handed over when Mags cracks: her settling card
    b_tab: { kind: 'books', loc: 'ticker', book: 'Mags’s tab book', t: '3 yrs ago · 2:31 AM', min: 151, text: '140,000 USDC in from 0x7a3e…c91f · swapped to 60 ETH · sent to 0x5b9c…e07a · HOT · 3%.' },
    s_mags: { kind: 'stmt', who: 'mags', text: 'Liquor orders. Ice. The beer delivery. Nobody but me touches that account.',
      hint: 'Nobody but her? The chain shows everything that went into that account. I should check it.',
      lie: { contra: ['k1'], admit: 'She rents the house account out, so people can swap without their name on it.', confess: [
        { f: 1, t: '...That’s not an ice order, is it. All right. I rent the account out. People pay to swap without their name on it.', nerv: 1 },
        { f: 1, t: 'If Doyle pulls my license over this, I’m done.' }] } },
    s_mags2: { kind: 'stmt', who: 'mags', text: 'One percent, same as always. I don’t know whose crypto it was, and I don’t keep records of it.',
      hint: 'One percent. The chain would show what she really took out.',
      lie: { contra: ['k4'], admit: 'She took 3%, the rate for hot crypto. She knew.', fold: ['f_mags'], cards: ['f_mags', 'b_tab'], confess: [
        { f: 1, t: '...Three percent. You charge more for the hot ones. Everybody knows that. But that’s all you get. My books stay my books.', nerv: 1 },
        { who: 'ray', t: 'Doyle wants whoever sent that crypto, not your license. The book is what keeps your license on the wall.' },
        { f: 0, t: '...Then you tell Doyle I handed it over, and that I don’t testify. Here. The real book, from under the till.' }] } },
    s_nadia: { kind: 'stmt', who: 'nadia', text: 'Here? In that fog? I was home with a headache and a good book.',
      hint: 'She answered that one before I finished asking. The bar keeps a tab. I should check the books.',
      lie: { contra: ['tb2'], admit: 'She was at the bar at 2:20, hiding from Lou Castellano’s men.', fold: ['f_nadia'], cards: ['f_nadia'], confess: [
        { f: 1, t: '...One gin fizz. I never paid for it, and I never meant to be seen.', nerv: 1 },
        { f: 1, t: 'I owe the Gilded Ace Casino more than I can pay. Lou Castellano runs the place, and his men drink here.' }] } },
    f_mags: { kind: 'fact', who: 'mags', text: 'She charged 3% because she knew the crypto was hot. Handed over her real tab book, as long as she doesn’t have to testify.' },
    f_nadia: { kind: 'fact', who: 'nadia', text: 'Owes the Gilded Ace Casino more than she can pay. Lou Castellano runs it, and his men drink at the Ticker. She was watching the door for them.' },
    f_danny2: { kind: 'fact', who: 'danny', text: 'Danny remembers: Mr. Nichols paid in rolls of nickels and smelled of sweet pipe smoke. An old man.' },
    t_bones: { kind: 'tip', who: 'bones', text: 'A brass hotel key tag, gone green with age: “Starlight Hotel · Room 6B”. Wedged under the Ticker Bar’s front step.' },
    t_eddie: { kind: 'tip', who: 'eddie', text: 'Nadia Voss was on a stool here at half past two that night. And she walked out with the fella who paid in nickels.' },
    t_eddie2: { kind: 'tip', who: 'eddie', text: 'About Nadia walking out with the nickel man: “First half’s good. The second half, a guy paid me ten bucks to spread around.”' },
    t_doyle1: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy at the Gilded Ace: “Nadia Voss owes the house a bundle, and Lou Castellano’s been asking around for her. If she’s dodging you, that’s why.”' },
    // the hook: pinned when Chapter 2 closes
    k6: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · 3:05 AM', amt: '60 ETH', num: 60, coin: 'ETH', min: 185, from: 'fresh2', to: 'laundro' }
  },

  proofs: [
    { a: 'h1', b: 'b1', hop: 1, need: 'caught:s_danny', why: 'The call from room 6B ran from 2:10 to 2:14 AM. Your approval was signed at 2:14 AM. Same four minutes, and Danny admits the line lit up.',
      ready: 'That call from Room 6B, and the 2:14 transfer. Those two belong together. Time for the case board.',
      blocked: 'The times line up, but it won’t hold yet: the bellhop swears nobody on the sixth floor called out. Talk to him at the Starlight.' },
    // with = more cards that fold into the gold hop card once it's proven
    { a: 'k1', b: 'k5', hop: 2, need: 'caught:s_mags2', with: ['k3', 'k4', 'b_tab'],
      why: '140,000 USDC from the thief’s wallet went into the house account at 2:31 AM. Mags’s own tab book shows it swapped to 60 ETH and sent to 0x5b9c…e07a at 2:33 AM, marked hot.',
      ready: 'Her tab book ties the 140,000 to the 60 ETH. Time for the case board.',
      blocked: 'Two minutes apart, but the house account swaps for anybody. The chain can’t say whose USDC became that ETH. Mags’s books can.' }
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
    // once you're past this chapter, these cards (and its proven hop) pack into one folder card on the board
    folder: ['h0', 'h1', 'h2', 'h3', 'b_log', 'b0', 'b1', 'b3', 's_kenji', 's_kenji2', 's_danny', 's_theo', 'f_leak', 'f_danny', 'f_theo', 't_doyle0'],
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
      note: 'The Ticker Bar is out of the fog on your map. Chapter 2, The Swap, picks up there.'
    }
  }, {
    id: 'ch2',
    title: 'Chapter 2',
    sub: 'The Swap',
    opens: ['ticker'],
    next: ['laundromat'],
    suspects: ['mags', 'nadia'],
    hops: [2],
    goal: 'Prove hop 2: where the crypto went inside the Ticker Bar.',
    office: { when: 'Tuesday, 4:00 PM.', where: 'Doyle’s office.' },
    intro: [
      { who: 'doyle', f: 'neutral', t: 'Hop one, proven. Room 6B, four minutes, a fella who paid in coins. Not bad for a morning.' },
      { who: 'doyle', f: 'neutral', t: 'So where did it go after that?' },
      { who: 'ray', t: 'Seventeen minutes later it went into the Ticker Bar’s house account.' },
      { who: 'doyle', f: 'neutral', t: 'A bar. What does a bar want with stolen crypto?' },
      { who: 'ray', t: 'I followed it there three years ago, so I know that account from the chain. Crypto goes in, and a different coin comes out. Like a currency booth. That’s a swap.', set: ['gl:swap'] },
      { who: 'ray', t: 'My savings were in USDC, and the company behind USDC can freeze it. Swap it for ETH and nobody can freeze it.' },
      { who: 'doyle', f: 'neutral', t: 'And on your chain it says “Ticker Bar”, not his name.' },
      { who: 'ray', t: 'Right. Dozens of wallets go in and out of that account every night. The chain shows crypto going in and crypto coming out, but not whose is whose. I’ve known the route for three years. What I never had was anybody willing to say who helped. That’s what your badge is for. Only the bar’s own books can say that.',
        ray: 'The Ticker is Mags Delaney’s bar. Never met her, but everybody in my line of work knows the name. She’s poured for every crook in this town and never once remembered a face.' },
      { who: 'doyle', f: 'pleased', t: 'Then go make her remember. Prove the swap, and find out if she knew what she was swapping.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I leaned on my guy at the Gilded Ace about the Voss woman. Here’s what he said.' }], card: 't_doyle1' },
    scenes: {
      ticker: {
        bg: 'ticker-bar-nadia', // Nadia is painted onto her stool in this chapter's background; later chapters use the empty bar
        // the street outside comes first, until Bones's find is had
        street: { bg: 'ticker-bar-street', rain: 2, cx: .62, door: [.517, .4, .599, .735],
          cast: [{ who: 'bones', at: { x: .7, y: .83, h: .528 }, tip: { card: 't_bones',
            line: 'Bones paws at the gap under the stone doorstep and comes back with something in his teeth.',
            ray: '6B’s key tag. The one Mr. Nichols never returned. It must have slipped out of his pocket on this step, and it’s been wedged under there for three years.' } }] },
        cast: [{ who: 'mags' }, { who: 'nadia', baked: [.365, .33, .455, .74] },
          { who: 'eddie', tip: { price: 20, card: 't_eddie', more: { price: 20, card: 't_eddie2', ask: 'which half is true?' } } }],
        chain: ['k1', 'k2', 'k3', 'k4', 'k5'],
        books: { name: 'the bar tab', cards: ['tb1', 'tb2', 'tb3'] },
        talk: {
          mags: {
            greet: [{ f: 'smug', t: 'Ledger. I know that face from the paper. Nice column. You’re not drinking, so you’re asking.' }],
            shrug: 'That’s bar business, Ledger. Not yours.',
            topics: [
              { id: 'm_acct', q: '“What goes through the bar’s house account?”', lines: [
                { f: 0, t: 'Liquor orders. Ice. The beer delivery. Nobody but me touches that account.', stmt: 's_mags' }] },
              { id: 'm_cut', q: '“How much do you take?”', need: 'caught:s_mags', lines: [
                { f: 0, t: 'One percent, same as always. I don’t know whose crypto it was, and I don’t keep records of it.', stmt: 's_mags2' }] },
              { id: 'm_who', q: '“Who set it up?”', need: 'caught:s_mags2', lines: [
                { f: 0, t: 'A note under the register, a week before. A wallet to send the ETH to, and one word: hot. Then the crypto showed up at 2:31.' },
                { f: 0, t: 'Never saw who wrote it. That’s the whole point of the house account.', ray: 'Planned a week ahead. Same week Theo got his call.' }] },
              { id: 'm_toddy', q: '“Who paid for a hot toddy in nickels?”', need: 'seen:tb3', lines: [
                { f: 0, t: 'Somebody who didn’t want to break a bill. It was the fog night. I spent most of it in the back with the books.' }] }
            ] },
          nadia: {
            greet: [{ f: 'smug', t: 'The famous Ledger. Darling, if you’re buying, I’m drinking.' }],
            shrug: 'Darling, I don’t read numbers. I read people.',
            topics: [
              { id: 'n_fog', q: '“Were you here the night of the Great Fog?”', lines: [
                { f: 'smug', t: 'Here? In that fog? I was home with a headache and a good book.', stmt: 's_nadia' }] },
              { id: 'n_saw', q: '“What did you see?”', need: 'caught:s_nadia', lines: [
                { f: 1, t: 'A man came in around half past two and sat at the end of the bar with his back to me. I wasn’t looking at him. I was watching the door for Lou’s men.' },
                { f: 0, t: 'When I left, he was still there, drinking something hot.', ray: 'She’s scared of Lou, not of me. Lou Castellano. I’ll remember that name.' }] }
            ] }
        }
      },
      // the return visit: only Danny is here this chapter, with one new question once the hot toddy is read
      hotel: {
        cast: [{ who: 'danny' }],
        books: { name: 'the switchboard and the register', cards: ['b0', 'b1', 'b3'] },
        talk: {
          danny: {
            greet: [{ f: 0, t: 'Back again? Mister, you’re gonna wear a groove in my carpet.' }],
            shrug: 'Mister, that’s got nothing to do with me.',
            topics: [
              { id: 'd_coins', q: '“Those coins Mr. Nichols paid with. What were they?”', need: 'seen:tb3', lines: [
                { f: 0, t: 'Nickels. Every last one. Rolls of ’em, still in the paper.' },
                { f: 0, t: 'And he smelled like pipe smoke. Sweet stuff, like cherries. Old fella’s tobacco. My grandpa smoked the same kind.', card: 'f_danny2',
                  ray: 'An old man with a pocket full of nickels and a pipe. In this town, that narrows it down to every other barstool.' }] }
            ] }
        }
      }
    },
    end: {
      title: 'The Swap',
      head: 'THE SWAP',
      text: 'Seventeen minutes after it left your account, the crypto walked into the Ticker Bar and came out as 60 ETH, through a house account that asks no names. The bartender took 3% and marked it hot. Somebody drank a hot toddy that night and paid for it in nickels.',
      card: 'k6',
      ray: 'The laundromat. I’ve been down this road before. Last time it ended at the bridge.',
      note: 'The Ninth St. Laundromat is out of the fog on your map. Chapter 3 picks up there in the next update.'
    }
  }]
};
