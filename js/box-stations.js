/* The boombox's games, stations and songs, shared by the hub's boombox (js/boombox.js) and Burger DeFi's phone radio (burger/).
   Paths are from the site root. Songs: [title, game, file, seconds]. Stations are in dial order (by frequency). */
(function () {
  'use strict';
  var GAMES = {
    fight: { name: 'Proof of Fight', href: 'fight/' },
    rap: { name: 'Rap Battle', href: 'rap/' },
    guitar: { name: 'Guitar Battle', href: 'guitar/' },
    ride: { name: 'Ride the Chart', href: 'ride/' },
    a51: { name: '51% Attack', href: '51/' },
    lambo: { name: 'Wen Lambo', href: 'lambo/' },
    doge: { name: 'Doge Moon Crash', href: 'doge/' },
    sui: { name: 'Sui Swell', href: 'sui/' },
    shor: { name: 'Shor Thing', href: 'shor/' }
  };
  // Songs: [title, game, file, seconds]. Stations are in dial order (by frequency).
  var STATIONS = [
    { id: 'chip', name: '8-BIT', freq: '88.3', tag: 'Chiptune and arcade synths', color: '#3dff9b', ink: '#032a16', songs: [
      ['The Climb', 'doge', 'audio/dm/climb.mp3', 117],
      ['Hold the Line', 'a51', 'audio/box/a51-hold-the-line.mp3', 150],
      ['The Climb (Title Mix)', 'doge', 'audio/dm/title.mp3', 129],
      ['Buy the Dip', 'ride', 'audio/box/ride-buy-the-dip.mp3', 150],
      ['Moon Landing', 'doge', 'audio/dm/moon-landing.mp3', 75]] },
    { id: 'bars', name: 'BEATS', freq: '96.1', tag: 'Hip-hop battle beats', color: '#b48cff', ink: '#1a0b38', songs: [
      ['Detroit', 'rap', 'audio/box/rap-detroit.mp3', 89],
      ['Gangsta', 'rap', 'audio/box/rap-gangsta.mp3', 157],
      ['Final Round', 'rap', 'audio/box/rap-final-round.mp3', 116],
      ['Glitch Chop', 'rap', 'audio/box/rap-glitch-chop.mp3', 125],
      ['The Bounce', 'rap', 'audio/box/rap-the-bounce.mp3', 108],
      ['The Riff', 'rap', 'audio/box/rap-the-riff.mp3', 101],
      ['Cold Streets', 'rap', 'audio/box/rap-cold-streets.mp3', 107],
      ['Night Ride', 'rap', 'audio/box/rap-night-ride.mp3', 164],
      ['Showdown', 'rap', 'audio/box/rap-showdown.mp3', 138]] },
    { id: 'shred', name: 'SHRED', freq: '99.5', tag: 'Rock anthems, power ballads and surf guitar', color: '#ff8a2a', ink: '#2b1200', songs: [
      ['Arena Anthem', 'guitar', 'audio/box/arena-anthem.mp3', 172],
      ['Encore', null, 'audio/box/shred-encore.mp3', 210],
      ['Wide Open', null, 'audio/box/shred-wide-open.mp3', 92],
      ['Sui Swell', 'sui', 'audio/sw/sui-swell.mp3', 75],
      ['Shor Thing Chase', 'shor', 'audio/st/chase.mp3', 102],
      ['Shor Thing (Title Theme)', 'shor', 'audio/st/title.mp3', 134],
      ['Lighters Up', null, 'audio/box/shred-lighters-up.mp3', 220]] },
    { id: 'boss', name: 'BOSS FM', freq: '101.5', tag: 'Fight-game dubstep', color: '#ffd23f', ink: '#2a1d00', songs: [
      ['Title Theme', 'fight', 'audio/box/pof-menu.mp3', 131],
      ['Fight!', 'fight', 'audio/box/pof-fight.mp3', 184],
      ["Schiff's Theme", 'fight', 'audio/box/pof-schiff.mp3', 135],
      ["Dimon's Theme", 'fight', 'audio/box/pof-dimon.mp3', 159],
      ["Warren's Theme", 'fight', 'audio/box/pof-warren.mp3', 166],
      ["SBF's Theme", 'fight', 'audio/box/pof-sbf.mp3', 148],
      ["WICK's Theme", 'fight', 'audio/box/pof-wick.mp3', 161],
      ['Triumph of Light', 'fight', 'audio/ending.mp3', 173]] },
    { id: 'neon', name: 'NEON', freq: '107.7', tag: 'Synthwave for the night drive', color: '#ff2e97', ink: '#2a0016', songs: [
      ['Sunset Causeway', 'lambo', 'audio/wl/sunset-causeway.mp3', 194],
      ['Neon Rain', 'lambo', 'audio/wl/neon-rain.mp3', 166],
      ["Côte d'Azur Overdrive", 'lambo', 'audio/wl/cote-dazur-overdrive.mp3', 201],
      ['Mile High Midnight', 'lambo', 'audio/wl/mile-high-midnight.mp3', 164],
      ['Chrome Dreams', 'lambo', 'audio/wl/chrome-dreams.mp3', 171],
      ['Desert Run', 'lambo', 'audio/wl/desert-run.mp3', 210],
      ['HODL Till Dawn', 'lambo', 'audio/wl/hodl-till-dawn.mp3', 226],
      ['Bear Market Lounge', 'lambo', 'audio/wl/bear-market-lounge.mp3', 190],
      ['Mainnet', 'lambo', 'audio/wl/mainnet.mp3', 192],
      ['Liquidation', 'lambo', 'audio/wl/liquidation.mp3', 150]] }
  ];
  window.POF_BOX = { GAMES: GAMES, STATIONS: STATIONS };
})();
