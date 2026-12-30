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
  cashPerChapter: 30,

  hops: {
    1: { kind: 'theft', a: 'tower', b: 'hotel', label: 'Hop 1 · the theft' },
    2: { kind: 'swap', a: 'hotel', b: 'ticker', label: 'Hop 2 · the swap' },
    3: { kind: 'wash', a: 'ticker', b: 'laundromat', label: 'Hop 3 · the wash' },
    4: { kind: 'wash', a: 'laundromat', b: 'bridge', label: 'Hop 4 · the bridge' },
    5: { kind: 'offramp', a: 'bridge', b: 'deli', label: 'Hop 5 · the off-ramp' },
    // cash, not crypto: on the map it draws as a dashed green cash trail, not a gold string
    6: { kind: 'cashout', a: 'deli', b: 'pier', label: 'Hop 6 · the cash-out', cash: 1 }
  },

  glossary: [
    { id: 'hop', term: 'Hop', text: 'one move of the crypto, from one wallet to the next. Line the hops up and you have the trail.', hops: [] },
    { id: 'theft', term: 'Theft', text: 'the crypto is taken from its owner.', hops: [1] },
    { id: 'swap', term: 'Swap', text: 'the crypto is changed into a different coin. The amount moves, only the coin changes.', hops: [2] },
    { id: 'wash', term: 'Wash', text: 'the trail is broken, by splitting at the laundromat or a chain hop at the bridge. The coin stays, only the link between wallets is lost.', hops: [3, 4] },
    { id: 'offramp', term: 'Off-ramp', text: 'the crypto is sold for cash. From here on it’s cash, not crypto.', hops: [5] },
    { id: 'cashout', term: 'Cash-out', text: 'the cash leaves town.', hops: [6] },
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
    laundro: { n: 'the Ninth St. Laundromat', a: '0x9a14e6b0c3f7d2a8e5b1c9f4d0a6e3b7c2f85d42' },
    regular2: { n: 'a regular', a: '0x3f7a0c9e2b5d81f4a6c3e0b9d7f2a5c8e1b4d066' },
    loads: { n: 'the load wallets', a: '40 fresh wallets' },
    salw: { n: 'Sal’s own wallet', a: '0xc5e20b7a4f9d13c8e6a0f5b2d9c7e3a1f8b4d239' },
    payer: { n: 'a brand-new wallet', a: '0x2e8d4a1c7f3b90e6d2a5c8f1b4e7a0d3c6f9b4c1' },
    bridge: { n: 'the Docks Bridge', a: '0x8b0e5d2a7c4f19e3b6d0a8c5f2e9b7d4a1c6f318' },
    booth: { n: 'the toll booth’s own wallet', a: '0x41d9c6a3e0b7f25d8a4c1e9b6f3d0a7c2e5b8f74' },
    crosser: { n: 'a late crosser', a: '0x6a2f8d5b1e9c40a7f3d6b2e8c5a1f9d4b7e0c853' },
    btc: { n: 'a Bitcoin wallet', a: 'bc1q7x4kz0m9t3wq8n5r2vj6yh0s4ep7cfu3l89d2f' },
    btc2: { n: 'another Bitcoin wallet', a: 'bc1q3m8rw0d5n2xk7t9ve4qz6hy1sjp0lc8gu5a71k' },
    deli: { n: 'Benny’s Deli', a: '0x3c8f1a6d2e9b47c05a1f8d3e6b2c9a7f4d0e5b18' },
    regular3: { n: 'a regular', a: 'bc1q9f2hx6k0w4n8s3m7t5vq1ze0rj2yd8pa4c6e3m' },
    regular4: { n: 'another regular', a: '0x7c1e9a3f5b0d2c8e6a4f1b7d9e3c5a0f2b8d6e19' }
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
    k6: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · 3:05 AM', amt: '60 ETH', num: 60, coin: 'ETH', min: 185, from: 'fresh2', to: 'laundro' },

    // ---------------- Chapter 3: Spin Cycle
    // Ninth St. Laundromat, on the chain
    l1: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · 11:52 PM', amt: '4 ETH', num: 4, coin: 'ETH', min: -8, from: 'regular2', to: 'laundro', noise: 3 },
    l2: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · 12:04 AM', amt: '8 loads of 0.5 ETH', num: 4, coin: 'ETH', min: 4, from: 'laundro', to: '8 wallets', noise: 3 },
    l3: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · 3:06 to 3:12 AM', amt: '40 loads of 1.5 ETH', num: 60, coin: 'ETH', min: 186, from: 'laundro', to: 'loads',
      ray: 'One load in, forty out. But those machines mix everybody’s loads. The chain can’t swear these forty loads are my 60 ETH.' },
    l4: { kind: 'chain', loc: 'laundromat', t: '3 yrs ago · a week before the fog', amt: '2 ETH', num: 2, coin: 'ETH', from: 'payer', to: 'salw', note: 'Paid again each of the next 3 months, then never again.',
      ray: 'Somebody paid Sal four months running, starting a week before the fog.' },
    // the old ticket box, handed over when Sal cracks the second time
    b_4471: { kind: 'books', loc: 'laundromat', book: 'Ticket #4471', t: '3 yrs ago · 3:05 AM', min: 185, text: '60 ETH in from 0x5b9c…e07a · program: 40 loads · 1.5 ETH each to 40 fresh wallets, 3:06 to 3:12 AM.' },
    b_contract: { kind: 'books', loc: 'laundromat', book: 'Sal’s service contract', t: '3 yrs ago', text: 'On the machine leasing company’s letterhead. No signature. Paid from 0x2e8d…b4c1. Includes a free machine upgrade, booked for the week after the fog. The phone number on it is disconnected.' },
    s_sal: { kind: 'stmt', who: 'sal', text: 'Nobody. Fog kept the whole street indoors. I had the place to myself and a crossword.',
      hint: 'Nobody? Every wallet that used those machines is on the chain. I should check it.',
      lie: { contra: ['k6'], admit: 'He leaves the crypto machines on overnight, against city rules, and sleeps in the back.', confess: [
        { f: 1, t: '…All right. The crypto machines are supposed to shut off when nobody’s on the floor. City rules. I leave ’em on and sleep in the back. If the city finds out, they pull ’em.', nerv: 1 }] } },
    s_sal2: { kind: 'stmt', who: 'sal', text: 'Nobody pays me but the customers, Ray. Quarters and crypto, same as any laundromat.',
      hint: 'Just the customers. The chain shows every wallet that ever paid Sal. I should look.',
      lie: { contra: ['l4'], admit: 'A “service contract” paid him to leave the crypto machines on overnight. He thought it came from his leasing company.', cards: ['b_contract', 'b_4471'], confess: [
        { f: 1, t: '…That’s the service contract. From the company I lease my machines from. They pay extra to keep the crypto machines running overnight. I didn’t think it counted.', nerv: 1 },
        { who: 'ray', t: 'A leasing company that pays you, Sal? Four months from a brand-new wallet, then nothing? Show me that contract, and the tickets, and Doyle sees a man who got played.' },
        { f: 0, t: '…Here. Came in the mail, same letterhead as my lease. It even booked me new machines. And here’s the old ticket box from before the upgrade. Been in the back with the mop buckets. I told you they were gone because I forgot I had it.' }] } },
    t_nickel: { kind: 'tip', who: 'bones', text: 'An empty paper coin wrapper, the kind a bank rolls nickels in. Pressed flat and gray with dust, from under the laundromat’s window chairs.' },
    // Docks Bridge, on the chain. x1 is pinned when hop 3 is proven, before the call to Doyle.
    x1: { kind: 'chain', loc: 'bridge', t: '3 yrs ago · 3:40 AM', amt: '40 crossings of 1.5 ETH', num: 60, coin: 'ETH', min: 220, from: 'loads', to: 'bridge',
      ray: 'Twenty-eight minutes later, all forty went the same way. The bridge. That’s where I lost it.' },
    x2: { kind: 'chain', loc: 'bridge', t: '3 yrs ago · 3:40 AM', amt: '40 tolls', min: 220, from: 'booth', to: 'bridge', note: 'a toll for each of the 40 crossings',
      ray: 'Somebody paid the tolls out of the booth’s own wallet.' },
    x3: { kind: 'chain', loc: 'bridge', t: '3 yrs ago · 11:15 PM', amt: '3 ETH', num: 3, coin: 'ETH', min: -45, from: 'crosser', to: 'bridge', note: '1 crossing · toll paid by the sender', noise: 4 },
    x4: { kind: 'chain', loc: 'bridge', t: '3 yrs ago · 3:41 AM', amt: '2.1 BTC', num: 2.1, coin: 'BTC', min: 221, from: 'bridge', to: 'btc', note: 'Bitcoin side',
      ray: 'On the Bitcoin side, the bridge pays out of one big pot. The chain can’t say which ETH became which Bitcoin. This is exactly where I got stuck.' },
    x5: { kind: 'chain', loc: 'bridge', t: '3 yrs ago · 11:16 PM', amt: '0.1 BTC', num: 0.1, coin: 'BTC', min: -44, from: 'bridge', to: 'btc2', note: 'Bitcoin side', noise: 4 },
    // handed over when Tomas is caught
    b_tolls: { kind: 'books', loc: 'bridge', book: 'Toll tickets, 3:40 AM run', t: '3 yrs ago · 3:40 AM', min: 220, text: '40 crossings in from the load wallets · 2.1 BTC paid out to bc1q…9d2f on the Bitcoin side · tolls paid by the booth wallet.' },
    b_tlog: { kind: 'books', loc: 'bridge', book: 'Tomas’s log', t: '3 yrs ago · the fog night', text: '“Fog. Quiet night. Alone on the gate. T.”' },
    s_tomas: { kind: 'stmt', who: 'tomas', text: 'Not a thing. The harbor shut at midnight, and I sat in that booth with the foghorn till dawn. Nothing crossed my bridge.',
      hint: 'Nothing crossed. If anything did, the chain would have it. I should check.',
      lie: { contra: ['x1'], admit: 'Says those were wallet crossings, not traffic. The gate never went up.', fold: ['f_tomas'], cards: ['f_tomas', 'b_tolls', 'b_tlog'], confess: [
        { f: 1, t: 'Forty? …Well, I’ll be.' },
        { f: 0, t: 'Nothing crossed the road, son. The gate never went up. Those are wallet crossings. They run through the toll machine in the booth, and any harbor worker with a pass can pay from the booth wallet. Brandt’s dock crew all carry one.' },
        { f: 'smug', t: 'The harbor office would want a badge for these. You’re with Doyle, so I figure that counts. Here. The machine’s tickets, and my own log. Take whatever helps. I’d like to know who’s been using my booth.',
          ray: 'He sat in there all night and never noticed forty crossings. That fog would put anybody to sleep.' }] } },
    f_tomas: { kind: 'fact', who: 'tomas', verb: 'explains', text: 'Wallet crossings run through the toll machine in his booth, and any harbor worker with a pass can pay from the booth wallet. Brandt’s dock crew all carry one.' },
    t_hollis: { kind: 'tip', who: 'hollis', text: 'Fog night, I was sleepin’ on this quay. Light came on in that booth at 2:40, and the toll machine in there clicked away for a good ten minutes. Then the light went out.' },
    t_doyle2: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy at the harbor office: “Most of Brandt’s dock crew carry booth passes, and three of them have records.”' },
    // the hook: pinned when Chapter 3 closes
    k7: { kind: 'chain', loc: 'deli', t: 'This Monday · 10:15 PM', amt: '2.1 BTC', num: 2.1, coin: 'BTC', from: 'btc', to: 'deli', note: 'back over the Docks Bridge · toll paid with 12 USDC from 0x7a3e…c91f' },

    // ---------------- Chapter 4: Cash Only
    // Benny's Deli, on the chain
    d1: { kind: 'chain', loc: 'deli', t: 'This Monday · 6:40 PM', amt: '0.25 BTC', num: 0.25, coin: 'BTC', from: 'regular3', to: 'deli', noise: 5 },
    d2: { kind: 'chain', loc: 'deli', t: 'Last Saturday · 2:00 PM', amt: '2.1 ETH', num: 2.1, coin: 'ETH', from: 'regular4', to: 'deli', noise: 5,
      ray: 'Same number. Different coin, different day.' },
    // Benny's cash book, handed over after his first lie. No dollar figures: the coin is never turned into dollars.
    b_cash0: { kind: 'books', loc: 'deli', book: 'Benny’s cash book', t: 'This Monday · 6:40 PM', text: '0.25 BTC in from a regular · paid out in cash · Mrs. Ortiz.', noise: 5 },
    b_cash: { kind: 'books', loc: 'deli', book: 'Benny’s cash book', t: 'This Monday · 10:15 PM', text: '2.1 BTC in from bc1q…9d2f · paid out in cash, 10:40 PM · to the courier “D.” · no ID · caller says: asleep since the fog.' },
    s_benny: { kind: 'stmt', who: 'benny', text: 'Monday? I closed up at nine, pal. Went home and soaked my feet. That desk was dark all night.',
      hint: 'Dark all night. If anything landed in his wallet, the chain has it.',
      lie: { contra: ['k7'], admit: 'His back desk took the 2.1 BTC Monday night and paid it out in cash.', confess: [
        { f: 1, t: '…All right, all right. The desk doesn’t keep shop hours. A fella phones, the coins come in, I count out the cash.', nerv: 1 },
        { f: 1, t: 'It came over the bridge on its own, quarter past ten.',
          ray: 'Quarter past ten, Monday night. Old Tomas would’ve been sitting in his booth.' },
        { f: 0, t: 'Hey, what’s with all the questions, pal?' },
        { who: 'ray', t: 'Ever heard of the Ledger?' },
        { f: 'smug', t: 'The fella in the paper? Well, how about that. All those sandwiches, and only now I can put a face to the name.' },
        { who: 'ray', t: 'Mind if I take a look at your cash book? And before I forget, Doyle wants a pastrami to go.' },
        { f: 1, t: 'You’re with Doyle? …Here. The cash book. I write everything down. Twice.', nerv: 1 }] } },
    s_benny2: { kind: 'stmt', who: 'benny', text: 'How would I know, pal? Coins are coins. Far as I knew, it was some fella’s retirement.',
      hint: 'Coins are coins. But Benny writes everything down. His cash book might say more.',
      lie: { contra: ['b_cash'], admit: 'He knew the Bitcoin was from the fog-night theft and paid out the cash anyway.', confess: [
        { f: 1, t: '…The caller said it, not me. “Been asleep since the fog, friend. Nobody’s looking for it anymore.”', nerv: 1 },
        { f: 1, t: 'I read the papers. Everybody on the waterfront knows what walked off the night of the fog. I knew, and I paid out anyway. Does Doyle have to hear it from you?' },
        { who: 'ray', t: 'He hears it either way, Benny. Better from the man who wrote it down.' }] } },
    t_doyle3: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy on the waterfront: “Benny Kalinsky counts every bill twice and writes down every deal. Even the ones he shouldn’t.”' },
    // Union Bank: Ms. Hale never lies. Her records come out one question at a time, as far as Doyle's letter covers.
    b_dep: { kind: 'books', loc: 'bank', book: 'Deposit slip', t: 'Tuesday · 9:02 AM', text: '$9,500 cash, in fifties · deposited by a large man with a gym bag.' },
    b_report: { kind: 'books', loc: 'bank', book: 'Ms. Hale’s report (carbon copy)', t: 'Tuesday · 9:02 AM', text: 'Suspicious cash deposit · $9,500 in fifties, just under the reporting line · Customer: Dutch Varga · ID: seaman’s card · Customer asked whether the deposit would clear before Thursday’s sailing. · Signed E. Hale · Not filed.' },
    t_pip: { kind: 'tip', who: 'pip', text: 'Shined a big fella’s shoes right here Tuesday morning. Gym bag between his feet, wouldn’t let go of it. Grumbled the whole shine about where he’d just come from: ‘Two point one, all of it, and the deli man counts every bill twice.’ Two point one. Those were his words, exactly.' },
    // the Docks Bridge return visit
    b_tlog2: { kind: 'books', loc: 'bridge', book: 'Tomas’s log', t: 'This Monday', text: '“Rain. Quiet night. T.”' },
    s_tomas2: { kind: 'stmt', who: 'tomas', text: 'Monday? Rain, and not a soul on the road all night. Here, it’s in the log, same as always.',
      hint: 'Not a soul. The chain had something crossing Monday night. I should look at my board.',
      lie: { contra: ['k7'], admit: 'Says wallet crossings don’t lift his gate. He only logs the road.', fold: ['f_tomas2'], cards: ['f_tomas2'], confess: [
        { f: 1, t: 'Again? …Well, I’ll be.' },
        { f: 0, t: 'Those wallet crossings don’t lift my gate, son. The toll machine takes them on its own, and I only write down the road. Never did learn that machine.' },
        { f: 0, t: 'Brandt’s boys were loading late at Pier 9 on Monday, though. Lights on till midnight. Somebody with a pass, I’d bet.',
          ray: 'Twice now his log says quiet, and twice it wasn’t. But he’s right. He logs the road, not the machine.' }] } },
    f_tomas2: { kind: 'fact', who: 'tomas', verb: 'explains', text: 'Monday: wallet crossings don’t lift his gate, and he only logs the road. Brandt’s crew was loading late at Pier 9.' },
    // the hook: pinned when Chapter 4 closes
    t_doyle4: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy at the Gilded Ace: “A big man named Dutch has been at the tables since Tuesday night, losing fifties.”' },

    // ---------------- Chapter 5: Last Call
    // the Gilded Ace: no chain here, chips are bought with cash. Doyle's guy in the cage copied these slips.
    g0: { kind: 'books', loc: 'casino', book: 'Cage slip', t: 'Tuesday · 9:00 PM', text: '$200 in twenties, for chips · table 1.', noise: 6 },
    g1: { kind: 'books', loc: 'casino', book: 'Cage slip', t: 'Tuesday · 10:12 PM', text: '$3,000 in fifties, for chips · table 3 · bills in paper bands stamped B.K.',
      ray: 'B.K. on the bands. Benny Kalinsky. These fifties came out of his back room.' },
    g2: { kind: 'books', loc: 'casino', book: 'Cage slip', t: 'Wednesday · 1:40 AM', text: '$2,000 in fifties, for chips · table 3.', noise: 6 },
    g3: { kind: 'books', loc: 'casino', book: 'Drop count', t: 'Wednesday · 4:00 AM', text: 'Slips for Tuesday night add up to $5,200. Cash in the drop box: $4,200. Count signed L.C.' },
    s_lou: { kind: 'stmt', who: 'lou', text: 'Big spenders come and go. Nobody’s bought in with fifties at my window all week.',
      hint: 'Nobody with fifties. The cage slips Doyle gave me might say otherwise.',
      lie: { contra: ['g1'], admit: 'Dutch has been buying chips at Lou’s window with banded fifties since Tuesday.', confess: [
        { f: 1, t: '…All right. The big fella at table three. Calls himself Dutch. Bought in heavy Tuesday night, all banded fifties.', nerv: 1 },
        { f: 0, t: 'A good customer is a quiet customer. I don’t hand them to the first man who asks.' }] } },
    s_lou2: { kind: 'stmt', who: 'lou', text: 'Every last one. Twenty years behind this cage, and never a dollar off.',
      hint: 'Never a dollar off. If he were, the drop count would show it.',
      lie: { contra: ['g3'], admit: 'Took $1,000 out of the drop box.', cards: ['f_lou'], confess: [
        { f: 1, t: '…One thousand. Out of a stranger’s bag of fifties he was throwing away anyhow. The owners would break my hands.', nerv: 1 },
        { who: 'ray', t: 'Doyle doesn’t work for the owners. Keep talking.' }] } },
    f_lou: { kind: 'fact', who: 'lou', text: 'Lou skimmed $1,000 of Dutch’s fifties from the house. He never touched a hop.' },
    f_lou2: { kind: 'fact', who: 'lou', verb: 'says', text: 'The night of the Great Fog, Lou ran the cage till dawn in front of a full room.' },
    s_dutch: { kind: 'stmt', who: 'dutch', text: 'Benny’s? Never been. That’s my pay. Eight months on a tanker, paid off Monday.',
      hint: 'His pay, he says. The cage slips might say whose bands it came in.',
      lie: { contra: ['g1'], admit: 'He picked up the bag at Benny’s on Monday night.', cards: ['f_dutch'], confess: [
        { f: 1, t: '…B.K. Yeah. Fine. Benny’s, Monday night. I carry bags, mister. That’s all I do.', nerv: 1 },
        { f: 1, t: 'Fella phoned me Sunday. Pick up a bag at Benny’s, take it to Pier 9, buy a box and a berth on Thursday’s ship. Everything goes in the box except my cut.' }] } },
    f_dutch: { kind: 'fact', who: 'dutch', text: 'Dutch picked up the bag at Benny’s on Monday night, carried it to Pier 9, and paid for a box and a berth on Thursday’s ship.' },
    f_boss: { kind: 'fact', who: 'dutch', verb: 'remembers', text: 'Dutch met his boss once, Monday night: an old man in a watch cap who said “Easy does it.”' },
    t_eddie3: { kind: 'tip', who: 'eddie', text: 'Big fella at table three, that’s Dutch. He’s sailing Thursday. And he works for Lou Castellano. Lou set up his whole trip.' },
    t_eddie4: { kind: 'tip', who: 'eddie', text: 'About Dutch working for Lou: “Dutch and Thursday, that’s good. Working for Lou? Planted. An old timer paid me ten bucks on Tuesday to spread it around, same fella who paid me for that line about Nadia Voss. Watch cap. Paid me in a roll of nickels.”',
      ray: 'Somebody’s paying to point me at Lou. Twice now.' },
    // Pier 9: the crane log hangs on the shack wall; Brandt's cash manifest comes out after his first lie
    p0: { kind: 'books', loc: 'pier', book: 'Crane log', t: 'This Monday · 6:00 PM', text: 'Crane 1 · 12 containers lifted aboard the Northern Grace · day shift.', noise: 6 },
    p1: { kind: 'books', loc: 'pier', book: 'Crane log', t: 'This Monday · 11:30 PM', text: 'Crane 2 · 1 container lifted aboard · bay 9-114 · night call-out.' },
    m0: { kind: 'books', loc: 'pier', book: 'Brandt’s cash manifest', t: 'This Monday · 2:00 PM', text: 'Container 9-113 · paid by wire · standard rate · contents: machine parts.', noise: 6 },
    m1: { kind: 'books', loc: 'pier', book: 'Brandt’s cash manifest', t: 'This Monday · 11:30 PM', text: 'Container 9-114 · $6,000 cash, in fifties (double rate) · paid by D. Varga · sender: Docks Bridge toll office · contents: (blank) · plus one berth, D. Varga.',
      ray: 'Sent from the Docks Bridge toll office. Tomas said Brandt’s whole crew carries booth passes.' },
    s_brandt: { kind: 'stmt', who: 'brandt', text: 'Monday? Crew knocked off at six. Nothing went aboard after dark.',
      hint: 'Nothing after dark. The crane log on the shack wall says what went aboard, and when.',
      lie: { contra: ['p1'], admit: 'One late box went aboard Monday night, booked and paid in cash.', confess: [
        { f: 1, t: '…One box. Late booking. A man turns up with cash, I find him room.', nerv: 1 },
        { who: 'ray', t: 'Agent Doyle is going to ask you the same question tonight. He’ll bring a warrant.' },
        { f: 1, t: 'Doyle. The fed who’s been sniffing round the docks for years. …Fine. Here’s my cash book. Better you than him with a crew of agents at five in the morning.' }] } },
    s_brandt2: { kind: 'stmt', who: 'brandt', text: 'Not my business, Mister. Same rate as anybody, same paperwork as anybody.',
      hint: 'Same rate as anybody. His cash manifest will say what Dutch paid.',
      lie: { contra: ['m1'], admit: 'Charged Dutch double for container 9-114.', cards: ['f_brandt'], confess: [
        { f: 1, t: '…Double. A man who won’t say what’s in his box pays double, and I don’t ask. That’s how Pier 9 has always worked.', nerv: 1 },
        { who: 'ray', t: 'Fifties in paper bands, at midnight, for a box with nothing written on it.' },
        { f: 1, t: 'All right. I knew it was stolen cash. Double is my rate for hot cargo. Clean freight pays the normal fare.' }] } },
    f_brandt: { kind: 'fact', who: 'brandt', text: 'Brandt knew the cash in container 9-114 was stolen. He charged his double rate for hot cargo and left the contents line blank.' },
    t_rosie2: { kind: 'tip', who: 'rosie', text: 'Picked up a big fella outside Benny’s Deli Monday night, a little before eleven. Gym bag on his lap the whole ride, wouldn’t put it in the trunk. Dropped him at the captain’s shack, right here.' },
    t_bones2: { kind: 'tip', who: 'bones', text: 'A torn paper cash band, the kind that holds a stack of fifties, stamped B.K. Stuck to the wet planks of Pier 9, under Bones’s paw.' },
    // the Ticker Bar return visit
    f_mags2: { kind: 'fact', who: 'mags', verb: 'remembers', text: 'Mags poured the hot toddy herself, for an old man in a watch cap who paid in nickels, one at a time.' },
    t_doyle5: { kind: 'tip', who: 'doyle', text: 'Doyle’s guy at the harbor office: “The Northern Grace sails Thursday at six sharp. And Brandt books any box with a blank contents line at double the rate. Always has.”' }
  },

  proofs: [
    { a: 'h1', b: 'b1', hop: 1, need: 'caught:s_danny', why: 'The call from room 6B ran from 2:10 to 2:14 AM. Your approval was signed at 2:14 AM. Same four minutes, and Danny admits the line lit up.',
      ready: 'That call from Room 6B, and the 2:14 transfer. Those two belong together. Time for the case board.',
      blocked: 'The times line up, but it won’t hold yet: the bellhop swears nobody on the sixth floor called out. Talk to him at the Starlight.' },
    // with = more cards that fold into the gold hop card once it's proven
    { a: 'k1', b: 'k5', hop: 2, need: 'caught:s_mags2', with: ['k3', 'k4', 'b_tab'], alt: [['k1', 'b_tab'], ['b_tab', 'k5']],
      why: '140,000 USDC from the thief’s wallet went into the house account at 2:31 AM. Mags’s own tab book shows it swapped to 60 ETH and sent to 0x5b9c…e07a at 2:33 AM, marked hot.',
      ready: 'Her tab book ties the 140,000 to the 60 ETH. Time for the case board.',
      blocked: 'Two minutes apart, but the house account swaps for anybody. The chain can’t say whose USDC became that ETH. Mags’s books can.' },
    // alt = other pairs that prove the same hop (the books in the middle tie either end)
    { a: 'k6', b: 'l3', hop: 3, need: 'caught:s_sal2', with: ['b_4471'], alt: [['k6', 'b_4471'], ['b_4471', 'l3']],
      why: '60 ETH went into the laundromat’s crypto washers at 3:05 AM. Ticket #4471 shows it washed into 40 loads of 1.5 ETH, sent to 40 fresh wallets by 3:12 AM.',
      ready: 'Ticket 4471 ties the 60 ETH to the 40 loads. Time for the case board.',
      blocked: 'The totals match, but those machines mix everybody’s loads. Only their tickets can say which 40 loads came from the 60 ETH.' },
    // ray = one more thought of Ray's once the gold string is tied
    { a: 'x1', b: 'x4', hop: 4, need: 'caught:s_tomas', with: ['b_tolls'], alt: [['x1', 'b_tolls'], ['b_tolls', 'x4']],
      why: 'The 40 loads crossed the Docks Bridge at 3:40 AM. The toll machine’s tickets show them paid out as 2.1 BTC to bc1q…9d2f on the Bitcoin side.',
      ready: 'The toll tickets tie the forty loads to the 2.1 BTC. Time for the case board.',
      blocked: 'One minute apart, but they’re on two different chains, and the bridge pays Bitcoin out of one big pot. Only the toll machine’s tickets can tie them.',
      ray: 'Three years I’ve been stuck at this toll booth. Not anymore.' },
    { a: 'k7', b: 'b_cash', hop: 5, need: 'caught:s_benny',
      why: 'At 10:15 PM on Monday, 2.1 BTC crossed back over the Docks Bridge to Benny’s Deli. Benny’s cash book shows he paid it out in cash at 10:40 PM to a courier he knows only as “D.” From here on, it’s cash.',
      ready: 'Benny’s cash book ties the 2.1 BTC to the cash he counted out. Time for the case board.',
      blocked: 'Benny’s wallet took the Bitcoin. Only his own books can say what he paid out for it.' },
    // hop 6 is cash: Brandt's manifest onto Dutch's admission, or onto Ms. Hale's report (both name Dutch Varga and Thursday's sailing)
    // both of Brandt's lies come first: the manifest puts the box on the ship, and his second lie is about what he charged for it
    { a: 'm1', b: 'f_dutch', hop: 6, need: ['caught:s_brandt', 'caught:s_brandt2'], with: ['b_report'], alt: [['m1', 'b_report']],
      why: 'At 11:30 PM on Monday, fifty minutes after Benny counted it out, the cash went into container 9-114 on Pier 9, paid for in fifties by Dutch Varga. It sails Thursday at six on the Northern Grace. That’s the cash-out.',
      ready: 'Brandt’s manifest puts Dutch’s cash in container 9-114. Time for the case board.',
      blocked: 'The manifest puts Dutch’s box on Thursday’s ship. But Brandt still swears it went at the same rate as anybody. Catch him on that first.' }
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
      note: 'The Ticker Bar is marked NEW on your map. Chapter 2, The Swap, picks up there.'
    }
  }, {
    id: 'ch2',
    title: 'Chapter 2',
    sub: 'The Swap',
    opens: ['ticker'],
    next: ['laundromat'],
    suspects: ['mags', 'nadia'],
    hops: [2],
    // the nickel clues (toddy, Danny's memory, the key tag) and Eddie's tips stay out on the board
    folder: ['k2', 'k3', 'k4', 'k5', 'tb1', 'tb2', 'b_tab', 's_mags', 's_mags2', 's_nadia', 'f_mags', 'f_nadia', 't_doyle1'],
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
      note: 'The Ninth St. Laundromat is marked NEW on your map. Chapter 3, Spin Cycle, picks up there.'
    }
  }, {
    id: 'ch3',
    title: 'Chapter 3',
    sub: 'Spin Cycle',
    opens: ['laundromat'],
    next: ['deli'],
    suspects: ['sal', 'tomas'],
    hops: [3, 4],
    folder: ['l1', 'l2', 'l3', 'b_4471', 's_sal', 's_sal2', 'x1', 'x3', 'x4', 'x5', 'b_tolls', 't_doyle2'],
    // the goal on screen follows the first hop not yet proven
    goal: 'Prove hop 3: what the laundromat did with the 60 ETH.',
    goals: { 3: 'Prove hop 3: what the laundromat did with the 60 ETH.', 4: 'Prove hop 4: how the crypto crossed the Docks Bridge.' },
    // after a hop is proven and the board is closed: pin a record, play a phone call, open new places
    after: { 3: {
      head: 'The load wallets', card: 'x1', go: 'Call Doyle', call: 'doyle', opens: ['bridge'],
      lines: [
        { who: 'ray', t: 'Doyle. The wash ends at the Docks Bridge. Forty loads, all at 3:40.' },
        { f: 0, t: 'Forty loads? Ray, I don’t own forty shirts.' },
        { who: 'ray', t: 'Neither does our thief. Washed, dried and folded in seven minutes.' },
        { f: 0, t: 'Wait. The bridge? The harbor was shut that night. The Great Fog. Nothing crossed.' },
        { who: 'ray', t: 'No trucks crossed. Crypto did. The bridge takes ETH on this side and pays out Bitcoin on the other chain. Once it changes chains, the trail breaks. That’s the other kind of wash.' },
        { f: 0, t: 'And that’s where you lost it three years ago.' },
        { who: 'ray', t: 'Right at the toll booth.' },
        { f: 0, t: 'Then it’s Old Tomas’s bridge. Forty years in that booth. Nicest man on the waterfront. Go easy on him.',
          ray: 'Nicest man on the waterfront. Everybody says so.' }] } },
    office: { when: 'Tuesday, 9:00 PM.', where: 'Doyle’s office.' },
    intro: [
      { who: 'doyle', f: 'neutral', t: 'Mags Delaney handed over her book. Twenty years I’ve wanted a look under that till.' },
      { who: 'doyle', f: 'neutral', t: 'So it walked out of the bar as 60 ETH. Where’d it walk to?' },
      { who: 'ray', t: 'Thirty-two minutes later, all 60 went to one wallet. The last card on my board. The Ninth St. Laundromat.' },
      { who: 'doyle', f: 'neutral', t: 'Sal’s place? The man washes shirts.' },
      { who: 'ray', t: 'Shirts on one wall. The big machines on the other wall take crypto.' },
      { who: 'ray', t: 'One big load goes in. It comes out as dozens of little loads, mixed in with everybody else’s and sent to brand-new wallets. That’s a wash. It breaks the trail on purpose.', set: ['gl:wash'] },
      { who: 'doyle', f: 'neutral', t: 'So your chain can’t say which little loads were yours.' },
      { who: 'ray', t: 'Not on its own. Those machines print a ticket for every wash. Three years ago I followed the chain to Sal’s door the next week and found a sign: closed for renovation. When he reopened a month later, the machines were new, and Sal said the old tickets went out with the old machines.',
        ray: 'After he reopened, I came back a couple of times with my chain records, all printed out and marked up in pencil. Sal was polite about it, and that was the end of it. Haven’t seen him since. He’s cagey, but he’s no crook. I think.' },
      { who: 'doyle', f: 'pleased', t: 'This time, tell him the tickets are for me. Go find out where the little loads went.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I leaned on my guy at the harbor office. Here’s what he said.' }], card: 't_doyle2' },
    scenes: {
      laundromat: {
        // Bones lies on the floor just in front of the window chairs (his lying-down cut-out: img, ar = width / height)
        cast: [{ who: 'sal' }, { who: 'bones', at: { x: .5, y: .705, h: .074, img: 'bones-lying', ar: 2.088 }, tip: { card: 't_nickel',
          line: 'Bones lifts his head, stretches one paw under the plastic chairs beside him, and drags out something flat.',
          ray: 'A nickel wrapper. Sal’s machines take quarters.' } }],
        chain: ['k6', 'l1', 'l2', 'l3', 'l4'],
        // need: the books only show once someone hands them over
        books: { name: 'the old ticket box', need: 'caught:s_sal2', cards: ['b_4471'] },
        talk: {
          sal: {
            greet: [{ f: 0, t: '…Hang on. I know that face. The guy with the stack of papers. Ray, right? Three years. You still chasing that bridge thing?' }],
            shrug: 'That’s just numbers to me, Ray. I fold shirts.', shrugFace: 0,
            topics: [
              { id: 'sa_fog', q: '“Who used the crypto machines the night of the Great Fog?”', lines: [
                { f: 0, t: 'Nobody. Fog kept the whole street indoors. I had the place to myself and a crossword.', stmt: 's_sal' }] },
              { id: 'sa_pay', q: '“Who pays you to leave them on?”', need: 'caught:s_sal', lines: [
                { f: 0, t: 'Nobody pays me but the customers, Ray. Quarters and crypto, same as any laundromat.', stmt: 's_sal2' }] },
              { id: 'sa_who', q: '“Who sent the contract?”', need: 'caught:s_sal2', lines: [
                { f: 0, t: 'No idea. It showed up with the first payment. I called the number once. Disconnected. I figured that’s how big companies are. Same letter booked the upgrade. Closed me a whole month.',
                  ray: 'Paid a week before the fog, the same week as Mags’s note. Then a month of CLOSED sign right after it. Somebody didn’t want anyone reading those tickets.' }] },
              { id: 'sa_nick', q: '“Anybody pay in nickels around here?”', need: 'seen:t_nickel', lines: [
                { f: 'smug', t: 'Machines always took quarters, Ray, old ones and new. People leave all kinds of junk under those chairs. Socks, receipts. Once a parrot.' }] }
            ] }
        }
      },
      bridge: {
        cast: [{ who: 'tomas' }, { who: 'hollis', tip: { price: 10, card: 't_hollis' } }],
        chain: ['x1', 'x2', 'x3', 'x4', 'x5'],
        books: { name: 'the toll tickets and Tomas’s log', need: 'caught:s_tomas', cards: ['b_tolls', 'b_tlog'] },
        talk: {
          tomas: {
            greet: [
              { f: 0, t: 'Evening, son. Mind the gate arm there. She sticks in the damp.' },
              { f: 0, t: 'Forty years I’ve been lifting her by hand, and I tell her the same thing every time. Easy does it.' },
              { f: 'smug', t: 'Say, you’re the fella from the paper, aren’t you? The Ledger. What can I do for you? My late wife never missed your column.',
                ray: 'Everybody on the waterfront knows Old Tomas. Three years ago I took my questions about this bridge to the harbor office. They said the harbor was shut that night, and the booth’s records are harbor property. No badge, no look.' }],
            open: 'What can I do for you, son?',
            shrug: 'Can’t make heads or tails of that, son. I just mind the gate.', shrugFace: 0,
            topics: [
              { id: 'to_fog', q: '“Did anything cross your bridge the night of the Great Fog?”', lines: [
                { f: 0, t: 'Not a thing. The harbor shut at midnight, and I sat in that booth with the foghorn till dawn. Nothing crossed my bridge.', stmt: 's_tomas' }] },
              { id: 'to_pass', q: '“Who carries a booth pass?”', need: 'caught:s_tomas', lines: [
                { f: 0, t: 'Me, the harbor office, and most of Brandt’s crew at Pier 9. They come and go at all hours. If I were you, son, I’d start with them.' }] }
            ] }
        }
      }
    },
    end: {
      title: 'Spin Cycle',
      head: 'SPIN CYCLE',
      text: 'At 3:05 AM the crypto went into the washers at the Ninth St. Laundromat and came out as forty clean little loads. At 3:40 all forty crossed the Docks Bridge and came out the other side as Bitcoin, on a night the harbor was shut, with the tolls paid from the booth’s own wallet. Then the Bitcoin went to sleep for three years.',
      card: 'k7',
      ray: ['0x7a3e. The thief’s first wallet, the one I’ve been watching. That’s the ping that woke me up on Monday night.', 'Three years asleep, and the first place it goes is a deli.'],
      note: 'Benny’s Deli is marked NEW on your map. Chapter 4, Cash Only, picks up there.'
    }
  }, {
    id: 'ch4',
    title: 'Chapter 4',
    sub: 'Cash Only',
    opens: ['deli'],
    next: ['casino', 'pier'],
    suspects: ['benny', 'hale'],
    hops: [5],
    folder: ['k7', 'd1', 'd2', 'b_cash0', 'b_cash', 's_benny', 's_benny2', 's_tomas2', 'f_tomas2', 't_doyle3'],
    goal: 'Prove hop 5: what Benny’s Deli did with the 2.1 BTC.',
    // once every hop is proven, the goal that's still left; the chapter closes when `need` is met too
    goalLast: 'Find out who the courier is.',
    need: 'seen:b_report',
    readyRay: 'A name, a deposit slip and a report Doyle can use. That’s what I came for. Time for the case board.',
    after: { 5: {
      go: 'Call Doyle', call: 'doyle', opens: ['bank'],
      lines: [
        { who: 'ray', t: 'Doyle. It’s cash now. Benny paid it out Monday night to a courier who calls himself D. No ID, no name.' },
        { f: 0, t: 'So your chain’s gone blind.' },
        { who: 'ray', t: 'Stone blind. From here it’s a man with a gym bag.' },
        { f: 0, t: 'Then we follow the man. Nobody carries a bag that heavy around for long. He’ll want some of it somewhere safe, and Union Bank is the only bank on the waterfront.' },
        { f: 0, t: 'Ask for Ms. Hale. She won’t open a drawer without paperwork, so I’ll have a letter on her desk before you get there.',
          ray: 'Doyle says Ms. Hale has never broken a rule in her life. That makes one of us.' }] } },
    office: { when: 'Wednesday, 12:30 PM.', where: 'Doyle’s office.' },
    intro: [
      { who: 'doyle', f: 'neutral', t: 'You look like you slept in that coat.' },
      { who: 'ray', t: 'Didn’t sleep. Got back from the bridge at four.' },
      { who: 'doyle', f: 'neutral', t: 'Then walk me through it once, start to finish. Someday I’ve got to tell this to a judge, and he won’t know a wallet from a wristwatch.' },
      { who: 'ray', t: 'The night of the Great Fog. 2:10 AM, a call from room 6B at the Starlight. At 2:14 I signed, and 140,000 USDC left my account.' },
      { who: 'ray', t: '2:31, it was swapped to 60 ETH through the Ticker Bar’s house account. 3:05, Sal’s machines washed it into forty little loads. 3:40, the loads crossed the Docks Bridge and came out as 2.1 BTC.' },
      { who: 'doyle', f: 'neutral', t: 'And then it slept.' },
      { who: 'ray', t: 'Three years. Until Monday night at 10:15, when it crossed back over the bridge and landed at Benny’s Deli. That’s the ping that woke me up.' },
      { who: 'doyle', f: 'neutral', t: 'Four hops, and four sets of books that back them up. That’s more than I usually get in a year.' },
      { who: 'doyle', f: 'neutral', t: 'Benny Kalinsky. Best pastrami on the waterfront, and a back room I’ve never had the proof to search. Every time, the trail went cold before it got to his door.' },
      { who: 'ray', t: 'That back room is a cash desk. You walk in with crypto, you walk out with cash. That’s an off-ramp.', set: ['gl:offramp'] },
      { who: 'ray', t: 'And once it’s cash, my chain goes blind. No wallets, no trail. Just bills in somebody’s pocket.',
        ray: 'Three years ago the trail never got this far. I’ve only ever bought sandwiches from Benny.' },
      { who: 'doyle', f: 'pleased', t: 'Cash, I understand. This time you’ve got his wallet on the chain, and that’s my proof. Show him, get his books open, and tell him they’re for me. And bring me back a pastrami on rye.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I asked around the waterfront about Benny. Here’s what came back.' }], card: 't_doyle3' },
    scenes: {
      deli: {
        cast: [{ who: 'benny' }],
        chain: ['k7', 'd1', 'd2'],
        books: { name: 'Benny’s cash book', need: 'caught:s_benny', cards: ['b_cash0', 'b_cash'] },
        talk: {
          benny: {
            greet: [{ f: 'smug', t: 'Hey, pal! Pastrami on rye, extra mustard, like always?',
              ray: 'Benny’s back desk has bought every hot coin on the waterfront for twenty years. Nobody’s ever made it stick.' }],
            open: 'What’ll it be, pal?',
            shrug: 'That’s just numbers, pal. I make sandwiches.', shrugFace: 0,
            topics: [
              { id: 'be_mon', q: '“Did any crypto come into your back desk Monday night?”', lines: [
                { f: 0, t: 'Monday? I closed up at nine, pal. Went home and soaked my feet. That desk was dark all night.', stmt: 's_benny' }] },
              { id: 'be_pay', q: '“Who did you pay?”', need: 'caught:s_benny', lines: [
                { f: 0, t: 'A courier. Big fella with a gym bag. Called himself D. Sat right there flipping a casino chip while I counted. Never gave me a name, and I never asked.' }] },
              { id: 'be_call', q: '“Who phoned you?”', need: 'caught:s_benny', lines: [
                { f: 0, t: 'Never saw him. Old voice, smooth talker. Kept calling me “friend”, like he was selling insurance.',
                  ray: 'Friend. I’ve heard somebody say it like that before.' }] },
              { id: 'be_know', q: '“Did you know where the Bitcoin came from?”', need: 'caught:s_benny', lines: [
                { f: 0, t: 'How would I know, pal? Coins are coins. Far as I knew, it was some fella’s retirement.', stmt: 's_benny2' }] }
            ] }
        }
      },
      bank: {
        // Pip stands with his sign just in front of the left pillar (approved by Brian, Dec 26)
        cast: [{ who: 'hale' }, { who: 'pip', at: { x: .11, y: .785, h: .31, img: 'pip-stand', ar: .465 },
          tip: { price: 20, card: 't_pip', label: 'Get a shine', buy: 'Get a shine', open: 'Shine, mister? Twenty bucks, and I talk while I work.' } }],
        talk: {
          hale: {
            greet: [
              { f: 0, t: 'Good afternoon. Agent Doyle’s letter arrived twenty minutes ago. I have read it twice.' },
              { f: 2, t: 'It covers cash deposits at this branch since Monday night. I will answer what it covers, Mister, and not one word past it.' }],
            open: 'What does the letter cover, Mister?',
            shrug: 'That isn’t covered by the letter.', shrugFace: 2,
            topics: [
              { id: 'ha_cash', q: '“Did anyone bring in a lot of cash since Monday night?”', lines: [
                { f: 0, t: 'Tuesday, 9:02 in the morning. A large man with a gym bag deposited nine thousand five hundred dollars in cash. Fifties, still in their paper bands.', card: 'b_dep' }] },
              { id: 'ha_ten', q: '“Nine thousand five hundred. Why not an even ten?”', need: 'seen:b_dep', lines: [
                { f: 2, t: 'Because at ten thousand, the bank must report it. People who stop at nine thousand five hundred know exactly where that line is.', set: ['hale:line'] }] },
              { id: 'ha_rep', q: '“Did you report it anyway?”', need: 'hale:line', lines: [
                { f: 1, t: 'I wrote the report that same morning. My branch manager put it in his desk drawer. He said one deposit wasn’t worth federal attention for the branch.' },
                { who: 'ray', t: 'Agent Doyle might disagree.' },
                { f: 0, t: 'I keep a carbon copy of everything I sign, Mister. It’s covered by the letter. Here.', card: 'b_report',
                  ray: 'Dutch Varga. The courier finally has a name.' }] },
              { id: 'ha_more', q: '“Did Dutch Varga say anything else?”', need: 'seen:b_report', lines: [
                { f: 0, t: 'Everything he said is in my report. I write everything down.' }] }
            ] }
        }
      },
      // the return visit: shows on the map (MORE TO DO) once Benny says when the Bitcoin crossed
      bridge: {
        need: 'caught:s_benny',
        cast: [{ who: 'tomas' }],
        chain: ['x1', 'x2', 'x3', 'x4', 'x5'],
        books: { name: 'the toll tickets and Tomas’s log', need: 'caught:s_tomas', cards: ['b_tolls', 'b_tlog'] },
        talk: {
          tomas: {
            greet: [{ f: 'smug', t: 'Back again, son? She’s still sticking in the damp. What can I do for you?' }],
            open: 'What can I do for you, son?',
            shrug: 'Can’t make heads or tails of that, son. I just mind the gate.', shrugFace: 0,
            topics: [
              { id: 'to_mon', q: '“Anything cross Monday night, around a quarter past ten?”', lines: [
                { f: 0, t: 'Monday? Rain, and not a soul on the road all night. Here, it’s in the log, same as always.', stmt: 's_tomas2', card: 'b_tlog2' }] }
            ] }
        }
      }
    },
    end: {
      title: 'Cash Only',
      head: 'CASH ONLY',
      text: 'On Monday night, after three years asleep, the Bitcoin crossed back over the Docks Bridge and landed in the back room of Benny’s Deli. By 10:40 PM it was cash in a courier’s gym bag. Benny knew where it came from and counted it out anyway. On Tuesday morning the courier, Dutch Varga, put $9,500 of it in Union Bank, just under the line. A teller wrote him up, and her bosses put the report in a drawer.',
      card: 't_doyle4',
      ray: ['Thursday’s sailing. Only one ship leaves on Thursday, and it leaves from Pier 9.', 'So Dutch is leaving town, and he’s gambling away his pay till then. Somebody’s paying him well.'],
      note: 'The Gilded Ace and Pier 9 are on your map now. Chapter 5, Last Call, picks up there.'
    }
  }, {
    id: 'ch5',
    title: 'Chapter 5',
    sub: 'Last Call',
    opens: ['casino', 'pier'],
    next: [],
    suspects: ['lou', 'brandt'], // Dutch is a witness, not a suspect
    hops: [6],
    folder: ['g1', 'g3', 's_lou', 's_lou2', 's_dutch', 'f_dutch', 'p1', 'm1', 's_brandt', 's_brandt2', 'b_report', 't_doyle4', 't_doyle5'],
    goal: 'Prove hop 6: where Dutch took the cash.',
    goalLast: 'Find out who hired Dutch.',
    need: 'seen:f_boss',
    readyRay: 'Every hop is proven, and the courier has told me who hired him. Time to close the chapter.',
    // this chapter's office has Ms. Hale's carbon copy and Doyle's pastrami on the desk
    office: { when: 'Wednesday, 7:30 PM.', where: 'Doyle’s office.', bg: 'doyle-office-ch5' },
    intro: [
      { who: 'doyle', f: 'neutral', t: 'Ms. Hale walked her carbon copy over herself. Her manager’s going to have a long week.' },
      { who: 'doyle', f: 'neutral', t: 'Dutch Varga. Seaman’s card, no address. And he wants to know if his deposit clears before Thursday’s sailing.' },
      { who: 'ray', t: 'Because he’s sailing too. One ship leaves Thursday, at six in the morning, from Pier 9.' },
      { who: 'doyle', f: 'neutral', t: 'So I pick him up tonight and we’re done.' },
      { who: 'ray', t: 'Pick him up and the man who hired him hears about it within the hour. Dutch is a courier. Somebody else’s cash is in that bag.' },
      { who: 'ray', t: 'This is the last step. The cash leaves town, on a ship or in a suitcase, and nobody ever sees it again. That’s a cash-out.', set: ['gl:cashout'],
        ray: 'Three years ago I never got close enough to see it leave.' },
      { who: 'doyle', f: 'neutral', t: 'Your guy’s at the Gilded Ace, losing fifties at Lou Castellano’s tables. And whatever he’s shipping is down at Brandt’s pier.' },
      { who: 'doyle', f: 'neutral', t: 'One more thing. My guy works the cage at the Gilded Ace, nights. He copied their chip slips for me this afternoon. Take them. Just don’t tell Lou where you got them.' },
      { who: 'doyle', f: 'pleased', t: 'Talk to Dutch before I do. Find out who’s paying him, and prove where the cash went. I’ll keep the cuffs warm.' }
    ],
    doyle: { lines: [{ who: 'doyle', f: 0, t: 'I called my guy at the harbor office about Brandt. Here’s what he said.' }], card: 't_doyle5' },
    scenes: {
      casino: {
        bg: 'gilded-ace-casino-dutch', // Dutch is drawn into this chapter's casino, at the roulette table
        fgSwap: { 'gilded-ace-casino-fg.png': 'gilded-ace-casino-dutch-fg.png', 'gilded-ace-rope-fg.png': 'gilded-ace-rope-dutch-fg.png' },
        music: 'casino', rainVol: 0, // no rain in here, the casino's own track
        cast: [{ who: 'lou' }, { who: 'dutch', baked: [.385, .41, .48, .76] },
          { who: 'eddie', tip: { price: 20, card: 't_eddie3', more: { price: 20, card: 't_eddie4', ask: 'which half is true?' } } }],
        books: { name: 'the cage slips Doyle gave you', cards: ['g0', 'g1', 'g2', 'g3'] },
        talk: {
          lou: {
            greet: [{ f: 'smug', t: 'Welcome to the Gilded Ace, friend. First chip’s on the house. The rest are on you.',
              ray: 'Friend. Theo’s caller said it like that. So did Benny’s.' }],
            open: 'What’ll it be, friend?',
            shrug: 'That’s paper, Mister. I run a cage, not a library.', shrugFace: 0,
            topics: [
              { id: 'lo_dutch', q: '“Has a big man named Dutch been buying chips with fifties?”', lines: [
                { f: 0, t: 'Big spenders come and go. Nobody’s bought in with fifties at my window all week.', stmt: 's_lou' }] },
              { id: 'lo_drop', q: '“Does every bill that comes through your window go in the drop box?”', need: 'caught:s_lou', lines: [
                { f: 0, t: 'Every last one. Twenty years behind this cage, and never a dollar off.', stmt: 's_lou2' }] },
              { id: 'lo_fog', q: '“Where were you the night of the Great Fog?”', need: 'caught:s_lou', lines: [
                { f: 'smug', t: 'Right here, friend. The harbor shut and half the waterfront came in to wait it out. I ran this cage till dawn, in front of every one of them.', card: 'f_lou2' }] }
            ] },
          dutch: {
            greet: [{ f: 'sullen', t: 'I’m on a cold streak, mister. Go stand next to somebody else.' }],
            open: 'What do you want, mister?',
            shrug: 'I don’t read, mister. I carry.', shrugFace: 'sullen',
            topics: [
              { id: 'du_bag', q: '“You picked up a bag at Benny’s Deli on Monday night.”', lines: [
                { f: 0, t: 'Benny’s? Never been. That’s my pay. Eight months on a tanker, paid off Monday.', stmt: 's_dutch' }] },
              { id: 'du_who', q: '“Who hired you?”', need: 'caught:s_dutch', lines: [
                { f: 0, t: 'Never got a name. Phone calls. Old voice, slow, like he had all night and knew I’d say yes.', set: ['du:who'] }] },
              { id: 'du_saw', q: '“Did you ever see him?”', need: 'du:who', lines: [
                { f: 'sullen', t: 'Once. Monday night on Pier 9, rain coming sideways. He was waiting by the captain’s shack when the cab let me out. He handed me the shipping papers in an envelope, already filled out.' },
                { f: 'sullen', t: 'Old fella in a watch cap, pulled down low. Never saw his face proper.' },
                { f: 'sullen', t: 'When I hefted the bag, he patted my arm and said, “Easy does it.”', card: 'f_boss',
                  ray: 'An old man in a watch cap. The hot toddy at the Ticker Bar was poured for an old man too.' }] },
              { id: 'du_why', q: '“Why spend it at the tables?”', need: 'caught:s_dutch', lines: [
                { f: 'sullen', t: 'Boat doesn’t sail till Thursday. What else does a man do with two nights and a pocket full of fifties?' }] }
            ] }
        }
      },
      pier: {
        rainVol: .05, // a light drizzle: the picture shows little rain falling
        cast: [{ who: 'brandt' }, { who: 'rosie', tip: { price: 20, card: 't_rosie2' } },
          { who: 'bones', tip: { card: 't_bones2', say: 'You again. You turn up more leads than anyone I pay, and you work for nothing.',
            ray: 'B.K. again. Somebody tore open one of Benny’s stacks right here on the pier.' } }],
        books: [{ name: 'the crane log', btn: 'Read the crane log', cards: ['p0', 'p1'] },
          { name: 'Brandt’s cash manifest', need: 'caught:s_brandt', cards: ['m0', 'm1'] }],
        talk: {
          brandt: {
            greet: [{ f: 0, t: 'Ship sails at six, Mister, with or without your questions. Make them quick.',
              ray: 'Everybody says Brandt runs a tight schedule. Nobody says he runs a tight manifest.' }],
            open: 'Quick, Mister.',
            shrug: 'That’s not a shipping paper, Mister.', shrugFace: 0,
            topics: [
              { id: 'br_mon', q: '“Did anything go aboard Monday night?”', lines: [
                { f: 0, t: 'Monday? Crew knocked off at six. Nothing went aboard after dark.', stmt: 's_brandt' }] },
              { id: 'br_who', q: '“Who booked container 9-114?”', need: 'caught:s_brandt', lines: [
                { f: 0, t: 'Big fella with a gym bag. Paid for the box and one berth. The papers came already filled out, sender and all. I just stamped them.' }] },
              { id: 'br_what', q: '“What’s in the box?”', need: 'caught:s_brandt', lines: [
                { f: 'smug', t: 'Not my business, Mister. Same rate as anybody, same paperwork as anybody.', stmt: 's_brandt2' }] }
            ] }
        }
      },
      // the return visit: the empty bar, once Dutch describes the man in the watch cap
      ticker: {
        need: 'seen:f_boss',
        bg: 'ticker-bar',
        cast: [{ who: 'mags' }],
        talk: {
          mags: {
            greet: [{ f: 0, t: 'Ledger. Doyle’s already got my tab book. What’s left to ask?' }],
            shrug: 'That’s bar business, Ledger. Not yours.',
            topics: [
              { id: 'ma_toddy', q: '“The hot toddy paid in nickels. Who did you pour it for?”', lines: [
                { f: 1, t: '…I wasn’t in the back all night. I poured that one myself. I didn’t want to be the one who remembered him.' },
                { f: 0, t: 'Old fella, damp from the fog. Watch cap pulled down to his eyebrows, and he never took it off, not even by the radiator. Counted the nickels out one at a time, slow, like he had all night.', card: 'f_mags2',
                  ray: 'Half the old men on the waterfront wear a watch cap. But not many pay for a drink in nickels.' }] }
            ] }
        }
      }
    },
    end: {
      title: 'Last Call',
      head: 'LAST CALL',
      text: 'Fifty minutes after Benny counted it out, the cash was on Pier 9. Dutch Varga paid Captain Brandt double, in fifties, for a box with nothing on its contents line, sent from the Docks Bridge toll office. It sails Thursday at six. Dutch banked most of his cut and spent two nights feeding the rest to the Gilded Ace, where Lou Castellano skimmed a thousand for himself. Every hop is proven. One question is left: who hired the courier.',
      // after the column: the support call from three years ago, typed over black, then Ray phones Doyle
      click: { voice: 'Just sign right there, friend. Easy does it.', ray: 'Easy does it. I’ve heard that this week. Out loud, from a man who wasn’t on any phone.' },
      call: { who: 'doyle', lines: [
        { who: 'ray', t: 'Doyle. Get everyone who touched a hop to the Starlight lobby. Tonight, two o’clock.' },
        { f: 0, t: 'Two in the morning?' },
        { who: 'ray', t: 'That’s when it started. Bring Dutch. And have somebody sit on container 9-114 till that ship’s gone without it.' },
        { f: 0, t: 'You know who it is.' },
        { who: 'ray', t: 'I know who it is. Bring the cuffs.' }] },
    }
  }, {
    // the gathering: one scene in the Starlight lobby with everyone drawn into the picture (cs.js gathering())
    id: 'ch6',
    title: 'Chapter 6',
    sub: 'The Gathering',
    opens: [],
    next: [],
    suspects: [],
    hops: [],
    noCash: 1,
    gather: {
      bg: 'starlight-gathering',
      when: 'Thursday, 2:00 AM.', where: 'The Starlight Hotel.',
      goal: 'Walk them through the trail.', goalLast: 'Name who ran it all.',
      // where each person is drawn in the lobby picture, in its pixels (2688 x 1512): the room dims around these
      people: {
        doyle: [0, 590, 220, 1512], dutch: [205, 595, 640, 1512], danny: [490, 425, 690, 770], kenji: [790, 440, 1000, 1070],
        tomas: [1095, 485, 1215, 920], brandt: [1135, 495, 1405, 1210], mags: [1345, 450, 1470, 650], sal: [1395, 525, 1540, 1010],
        benny: [1528, 495, 1735, 1060], theo: [1735, 490, 1875, 910], lou: [1995, 470, 2140, 840],
        // Ms. Hale and Nadia share the sofa, so each is two tight boxes (body, then legs) that keep the light off the other
        hale: [[2062, 600, 2192, 1010], [1965, 1000, 2080, 1240]], nadia: [[2192, 620, 2440, 1060], [2085, 980, 2210, 1350]]
      },
      suspects: ['danny', 'kenji', 'theo', 'mags', 'nadia', 'sal', 'tomas', 'benny', 'hale', 'lou', 'brandt'],
      open: [
        { who: 'doyle', f: 'neutral', t: 'You said everyone who touched a hop. You didn’t say which ones, so I brought everybody you talked to this week.' },
        { who: 'ray', t: 'Good. Some of them helped. Some of them only look like they did.' },
        { who: 'brandt', f: 'neutral', t: 'My ship sails at six, Mister.' },
        { who: 'benny', f: 'nervous', t: 'Two in the morning, Ledger? I open at seven.' },
        { who: 'lou', f: 'smug', t: 'Nice old lobby, friend. Somebody ought to fix the carpet.' },
        { who: 'tomas', f: 'smug', t: 'Evening, son. Mind the rug there, she’s loose at the corner.', ray: 'Eleven people, and all but one of them lied to me this week.' },
        { who: 'ray', t: 'Three years ago, at two in the morning, on the night of the Great Fog, a man picked up the phone upstairs in room 6B and made a call. He said he was Halcyon support.' },
        { who: 'ray', t: 'I was the man he called. I signed at my own kitchen table, and four minutes later everything I’d saved was gone.' },
        { who: 'ray', t: 'Tonight I’m going to walk you through where that crypto went, one hop at a time. Some of you helped. Some of you were used. And one of you ran it all.' }
      ],
      wrong: 'That won’t hold up.',
      beats: [
        { hop: 1, who: ['danny', 'kenji', 'theo'], lines: [
            { t: 'Hop 1. At 2:10 AM the call went out from room 6B, right upstairs. At 2:14 the signature went through, and 140,000 USDC left for a fresh wallet.' },
            { t: 'Halcyon watched it go and said nothing. Room 6B was booked by a Mr. Nichols, paid in coins, no ID.' }],
          right: { danny: 'clean', kenji: 'clean', theo: 'clean' },
          react: {
            danny: [{ who: 'danny', f: 'neutral', t: 'Fifty bucks to skip an ID. I’m never taking a tip again.' }, { who: 'ray', t: 'Yes you are, Danny.' }, { who: 'danny', f: 'smug', t: '…Yeah, I am.' }],
            kenji: [{ who: 'kenji', f: 'nervous', t: 'Halcyon will cooperate fully.' }, { who: 'ray', t: 'Halcyon hid a theft and a leaked customer list. That’s not a hop, Mr. Mori. That’s a lawsuit.' }],
            theo: [{ who: 'theo', f: 'ashamed', t: 'He called me a week before. I signed too. I’m sorry I lied about it.' }, { who: 'ray', t: 'You were robbed, Theo. That’s all.' }] },
          hint: {
            danny: 'A bent rule for fifty dollars isn’t a hop. He never heard the call.',
            kenji: 'Kenji covered things up, but Halcyon never moved the crypto.',
            theo: 'Theo got the same call a week earlier. He’s a victim, not a helper.' } },
        { hop: 2, who: ['mags', 'nadia'], lines: [
            { t: 'Hop 2. At 2:31 the USDC went through the Ticker Bar’s house account and came out as 60 ETH. The chain only says “Ticker Bar.”' }],
          right: { mags: 'accomplice', nadia: 'clean' },
          react: {
            mags: [{ who: 'mags', f: 'neutral', t: 'Three percent instead of one. Worst cut I ever took.' }],
            nadia: [{ who: 'nadia', f: 'smug', t: 'Of course I was at the bar, darling. I just wasn’t anywhere near that account.' }] },
          hint: {
            mags: 'Her own tab book marked that swap hot, at three percent.',
            nadia: 'Nadia lied to dodge Lou, not to cover a hop.' } },
        { hop: 3, who: ['sal'], lines: [
            { t: 'Hop 3. At 3:05 the ETH went into the washers at the Ninth St. Laundromat and came out as forty clean little loads.' }],
          right: { sal: 'patsy' },
          react: {
            sal: [{ who: 'sal', f: 'neutral', t: 'So I’m the sap who left the machines on.' }, { who: 'ray', t: 'You’re the sap somebody paid to leave them on.' }, { who: 'sal', f: 'smug', t: 'Put that in the column, Ray.' }] },
          // a hint per wrong pick
          hint: { sal: { accomplice: 'The contract looked like the leasing company’s bill, and he never saw the wallet behind it.', clean: 'His machines did the wash. He helped, even if he didn’t know it.' } } },
        // hop 4 is held back for the end: its card shows, then dims
        { hop: 4, held: 1, who: [], lines: [{ t: 'Hop 4 was the bridge. I’ll come back to the bridge.' }] },
        { hop: 5, who: ['benny', 'hale'], lines: [
            { t: 'Then the Bitcoin slept for three years. On Monday at 10:15 PM it crossed back over the bridge and landed in Benny’s back room. By 10:40 it was cash in a courier’s gym bag.' },
            { t: 'On Tuesday morning the courier put $9,500 of it in Union Bank, just under the line.' }],
          right: { benny: 'accomplice', hale: 'clean' },
          react: {
            benny: [{ who: 'benny', f: 'nervous', t: 'Ledger, pal, I’ll hand back every bill. I’ll throw in the sandwiches.' }, { who: 'ray', t: 'Keep the sandwiches, Benny.' }],
            hale: [{ who: 'hale', f: 'stern', t: 'I wrote that report on Tuesday morning. I would like it noted that my manager buried it.' }] },
          hint: {
            benny: 'His own cash book says it: “asleep since the fog.” He knew.',
            hale: 'Ms. Hale wrote the report. Her bosses are the ones who buried it.' } },
        { hop: 6, who: ['lou', 'brandt'], lit: ['lou', 'brandt', 'dutch'], lines: [
            { t: 'Hop 6. At 11:30 PM Monday the cash went into container 9-114 on Pier 9, paid for in fifties by Dutch Varga. It was meant to sail at six this morning.' },
            { t: 'Dutch. Tell them who handed you the shipping papers.' },
            { who: 'dutch', f: 'sullen', t: 'Old fella in a watch cap, by the captain’s shack. Never saw his face proper.' }],
          right: { lou: 'clean', brandt: 'accomplice' },
          react: {
            lou: [{ who: 'lou', f: 'smug', t: 'Behind my cage all night in the fog, in front of a full room.' }, { who: 'doyle', f: 'neutral', t: 'Your bosses will want a word about that thousand, Lou.' }, { who: 'lou', f: 'nervous', t: '…Understood.' }],
            brandt: [{ who: 'brandt', f: 'neutral', t: 'Double rate, blank contents line. I knew what it was.' }] },
          hint: {
            lou: 'Lou skimmed his own house. He never touched a hop.',
            brandt: '“Double is my rate for hot cargo.” His words.' } }
      ],
      culprit: {
        lines: [
          { hop: 4, t: 'Every hop had a helper but one. Hop 4. The bridge.' },
          { hop: 4, t: 'Three years ago at 3:40 AM, forty loads crossed the Docks Bridge as Bitcoin, on a night the harbor was shut. The tolls were paid from the booth’s own wallet.' },
          { hop: 4, t: 'Whoever paid those tolls made the call from 6B. And on Monday, the same man hired Dutch.' }],
        answer: 'tomas',
        wrong: {
          lou: [{ who: 'lou', f: 'smug', t: 'Behind my cage till dawn, friend. Ask anyone who was there.', ray: 'Somebody paid Eddie twice to point me at Lou. That’s not Lou.' }],
          brandt: [{ who: 'brandt', f: 'neutral', t: 'I stamp papers, Mister. Somebody else filled them out.' }],
          benny: [{ who: 'benny', f: 'nervous', t: 'I never even saw the guy! A voice on the phone, that’s all.' }] },
        other: 'Whoever ran this was in the toll booth at 3:40, on a night the harbor was shut.',
        right: [
          { who: 'tomas', f: 'smug', t: 'Me, son? I just mind the gate.' },
          { who: 'ray', t: 'Then let’s talk about the gate.' }]
      },
      // three slots, filled in order; only the cards that fit the open slot light up
      slots: [
        { q: 'Who was in the booth at 3:40?', fits: ['b_tolls', 'b_tlog', 'hop:4'], lines: [
            { t: 'The harbor was shut, and you told me you sat in that booth till dawn. At 3:40 the toll machine in your booth paid forty crossings from the booth’s own wallet. Your log says “Fog. Quiet night. Alone on the gate.”' },
            { who: 'tomas', f: 'neutral', t: 'Anybody with a booth pass, son. I told you that.' },
            { t: 'A man with a pass, in your booth, with you sitting in it, on a night you wrote “Alone”? You sent me after Brandt’s crew, Tomas. There was nobody in that booth but you.' }] },
        { q: 'Who sent the box?', fits: ['m1', 'hop:6'], lines: [
            { t: 'Container 9-114. Sender: Docks Bridge toll office.' },
            { who: 'brandt', f: 'neutral', t: 'Papers came already filled out, sender and all. I just stamped them.' },
            { who: 'dutch', f: 'sullen', t: 'The old fella handed me those papers himself.' }] },
        { q: 'Whose voice?', fits: ['f_boss'], lines: [
            { t: 'An old man in a watch cap, who told Dutch “Easy does it.”' },
            // only if the player heard Mags on Chapter 5's return visit
            { need: 'seen:f_mags2', t: 'Mags poured him a hot toddy on the night of the fog, and he paid for it in nickels.' }] }
      ],
      // after the third card: the support call types out over the dimmed lobby
      voice: 'Just sign right there, friend. Easy does it.',
      clinch: [
        { t: 'I heard that on a phone three years ago. I heard it again this week, from you, every time you lifted that gate.' },
        { who: 'tomas', f: 'nervous', t: '…', stab: 1 }],
      // optional: more cards that point at Tomas. One line each from Ray, and Tomas answers. No effect on the rating.
      // the first nickel card plays the main pair; any later one plays its own
      nickels: ['b3', 'tb3', 'f_danny2', 't_nickel'],
      bonusMain: [
        { t: 'Mr. Nichols, paid in coins. A hot toddy, paid in nickels. Toll-booth change.' },
        { who: 'tomas', f: 'nervous', t: 'A man takes nickels for forty years, son. He spends nickels.' }],
      bonus: {
        b3: [{ t: 'Room 6B. Mr. Nichols, paid in coins, and he never gave the key back.' }, { who: 'tomas', f: 'nervous', t: 'Lots of fellas pay in coins, son.' }],
        tb3: [{ t: 'And at 2:40 that night, a hot toddy at the Ticker Bar, paid with a roll of nickels.' }, { who: 'tomas', f: 'nervous', t: 'Cold night, son. A man gets thirsty.' }],
        f_danny2: [{ t: 'Danny remembers Mr. Nichols. An old man who paid in rolls of nickels and smelled of sweet pipe smoke.' }, { who: 'tomas', f: 'nervous', t: 'Half the waterfront smokes a pipe, son.' }],
        t_nickel: [{ t: 'A nickel wrapper from a bank roll, under the laundromat’s window chairs.' }, { who: 'tomas', f: 'nervous', t: 'Folks drop things, son.' }],
        t_bones: [{ t: 'Room 6B’s key tag. Mr. Nichols never gave the key back, and it turned up under the Ticker Bar’s front step.' }, { who: 'tomas', f: 'nervous', t: 'A key’s a key, son.' }],
        t_eddie4: [{ t: 'Slick Eddie says an old timer in a watch cap paid him in nickels to point me at Nadia, and then at Lou.' }, { who: 'tomas', f: 'nervous', t: 'Eddie would sell his own mother a rumor.' }],
        f_mags2: [{ t: 'Mags poured that toddy herself. Watch cap pulled down low, and he never took it off.' }, { who: 'tomas', f: 'nervous', t: 'It was a cold night, son.' }],
        b_tlog2: [{ t: 'And this Monday your log says “Rain. Quiet night.” That’s the night the Bitcoin went back over your bridge, with the toll paid from the thief’s first wallet.' }, { who: 'tomas', f: 'nervous', t: 'Rain is quiet, son. That’s all I wrote.' }]
      },
      reveal: [
        { who: 'tomas', f: 'nervous', t: 'You’ve done your homework, son.' },
        { t: 'You don’t know who I am, do you?' },
        { who: 'tomas', f: 'neutral', t: 'You’re the fella from the paper. The Ledger.' },
        { t: 'You heard me say it ten minutes ago. I’m the man at the kitchen table, Tomas. At 2:14 you told me to sign right there.' },
        { who: 'tomas', f: 'nervous', t: '…I had a list. You were a name on it. I never knew.', ray: 'Four minutes of my life. He doesn’t even remember my voice.' },
        { who: 'tomas', f: 'weary', t: 'Forty years of nickels, friend. Forty years lifting that gate for other men’s cargo. I wanted one real payday before I died.', ray: 'Friend. Just like on the phone.' },
        { who: 'theo', f: 'nervous', lit: ['tomas', 'theo'], t: 'The week before, that was you too?' },
        { who: 'tomas', f: 'weary', t: 'I’m sorry, son. I truly am.' },
        { who: 'doyle', f: 'neutral', lit: ['tomas', 'doyle'], t: 'Come on over here, Tomas. Hands where I can see them.' },
        { who: 'tomas', f: 'weary', t: 'Easy does it.', ray: 'Easy does it.' },
        { who: 'doyle', f: 'neutral', lit: [], t: 'Mags, Benny, Captain. You’re coming downtown too. Bring a lawyer. The rest of you can go home.' }],
      office: { when: 'Thursday, 4:00 PM.', where: 'Doyle’s office.' },
      wrap: [
        { who: 'doyle', f: 'neutral', t: 'The Northern Grace sailed at six. Without container 9-114.' },
        { who: 'doyle', f: 'neutral', t: 'We pulled the cash out of the box this morning. Union Bank froze Dutch’s deposit. And the Bitcoin was still sitting in Benny’s back-room wallet.' },
        { who: 'doyle', f: 'neutral', t: 'Mags, Benny and Brandt are cutting deals. Sal’s cleared. Danny’s cleared, though the hotel wants a word about that fifty.' },
        { who: 'doyle', f: 'neutral', t: 'And Halcyon’s lawyers called. They’d rather pay you back in full now than explain a leaked customer list to a judge. Everything we seized sits in evidence till the trial, and Halcyon can fight the court for it after.' },
        { who: 'ray', t: 'And Theo?' },
        { who: 'doyle', f: 'neutral', t: 'Theo too.' },
        { who: 'doyle', f: 'neutral', t: 'Kenji already has it in the morning paper. “Halcyon Stands By Its Customers.” Full refunds, out of goodwill.' },
        { who: 'ray', t: 'Goodwill. Three years late.', ray: 'But it’s back.' },
        { who: 'doyle', f: 'neutral', t: 'The harbor office put a new kid on the bridge this morning. Says the gate doesn’t stick for him.' },
        { who: 'doyle', f: 'pleased', t: 'You going to charge yourself the ten percent?' },
        { who: 'ray', t: 'I’ll let it slide this once.' },
        { who: 'doyle', f: 'pleased', t: 'Go write your column, Ray.' }],
      // the end credits, after the last column: the cast with what they turned out to be
      credits: {
        title: 'Chain Sleuth', sub: 'The Ledger Finds Its Own',
        cast: [
          ['Ray', 'the Ledger'], ['Agent Frank Doyle', 'the arrest'], ['Old Tomas', 'the man behind it all'],
          ['Mags Delaney', 'accomplice'], ['Benny Kalinsky', 'accomplice'], ['Capt. Carl Brandt', 'accomplice'],
          ['Sal', 'patsy'],
          ['Danny Peele', 'clean'], ['Kenji Mori', 'clean'], ['Theo Park', 'clean'], ['Nadia Voss', 'clean'], ['Ms. Hale', 'clean'], ['Lou Castellano', 'clean'],
          ['Dutch Varga', 'the courier']],
        also: [['Hollis', 'informant'], ['Rosie', 'informant'], ['Pip', 'shoe shine'], ['Slick Eddie', 'informant'], ['Bones', 'good dog'], ['Mrs. Pell', 'the neighbor']],
        notes: ['Made with the help of AI.', 'Thank you for playing. We hope you enjoyed the story.'],
        more: 'Find more games at proofoffight.com'
      },
      // wrong picks at the gathering (verdicts and culprit names) set the rating; tips don't count
      ratings: [
        { max: 0, name: 'Doyle’s partner', line: 'Anytime you want a badge, Ray, I know a guy.' },
        { max: 2, name: 'Sharp eye', line: 'Not bad. Not bad at all.' },
        { max: 5, name: 'Good nose', line: 'You got there. That’s what counts.' },
        { max: 1e9, name: 'Lucky amateur', line: 'Next time, use the board.' }]
    },
    end: {
      title: 'The Ledger Finds Its Own',
      head: 'THE LEDGER FINDS ITS OWN',
      text: 'Three years ago, on the night of the Great Fog, a friendly voice from “Halcyon support” told me to sign right there. I did, and in four minutes everything I’d saved was gone. This week the trail woke up, and I followed it through six hops: a hotel room paid in coins, a bar’s house account, a laundromat’s washers, a toll booth on a closed harbor, a deli’s back room and a box on Pier 9. Three people helped and knew it. One helped and never knew. The man behind it all was the one who lifted the gate. Old Tomas never knew whose savings he took. He does now.'
    }
  }]
};
