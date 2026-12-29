#!/usr/bin/env python3
"""Pull the chain ratings into Proof of Fight and rebuild the tier list.

Usage:
  python3 tools/sync-ratings.py              # download from the public ratings repo
  python3 tools/sync-ratings.py PATH/TO/REPO # read a local checkout instead (for testing)

Writes:
  data/ratings.json   every chain's tiers, letters and category scores (for the tier list and future games)
  tiers/index.html    the tier list page, rebuilt from tools/tiers-template.html so crawlers see every row
  tiers/<slug>/       one fighter card per chain, from tools/card-template.html and data/why-lines.json
  sitemap.xml, robots.txt, llms.txt   for search engines and AI crawlers (games list: GAMES below)

Runs every day from .github/workflows/sync-ratings.yml. If nothing changed, nothing is written.
Only published numbers are read (scores, unrounded scores, category scores, gate results). No weights.
"""
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = 'https://raw.githubusercontent.com/coloredskyscore/coloredskyscore/main/'

# Tier bands on the published 0-100 score. Same letters for both ratings and for category scores.
BANDS = [(80, 'S'), (70, 'A'), (60, 'B'), (50, 'C'), (40, 'D'), (0, 'F')]
LETTERS = [b[1] for b in BANDS]

# Chains whose leader is on the fighting game's roster: their head art goes on the tier tile.
FIGHTERS = {
    'btc': 'saylor', 'eth': 'vitalik', 'sol': 'toly', 'ada': 'charles',
    'bnb': 'cz', 'xrp': 'garlinghouse', 'sui': 'adeniyi',
}

# Chains without a fighter get a pixel coin in the chain's brand color, drawn in CSS (no logo files needed).
# (background, letter color, letter). A chain missing here gets a color picked from its name.
COINS = {
    'cc': ('#f5c542', '#1a1200', 'C'), 'xlm': ('#e8e8ee', '#0b0a12', 'X'), 'tron': ('#ff2d3a', '#fff', 'T'),
    'avax': ('#e84142', '#fff', 'A'), 'hype': ('#97fce4', '#062a22', 'H'), 'near': ('#00ec97', '#062a1c', 'N'),
    'zec': ('#f4b728', '#1a1200', 'Z'), 'mon': ('#836ef9', '#fff', 'M'), 'ltc': ('#345d9d', '#fff', '\u0141'),
    'bch': ('#0ac18e', '#032b20', 'B'), 'night': ('#3b2f8f', '#fff', 'N'), 'doge': ('#c2a633', '#1a1200', '\u00d0'),
    'xmr': ('#ff6600', '#fff', 'M'), 'arc': ('#2f6fed', '#fff', 'A'),
}
PALETTE = ['#ff6b6b', '#ff9f43', '#4fc3f7', '#7bed6f', '#a29bfe', '#f78fb3']

# The ratings' own category names, kept as they are so they match the full ratings.
CATEGORY_NAMES = {
    'tradfi': {
        'on_chain_health': 'On-Chain Health', 'tradfi_approved': 'TradFi Approved',
        'real_world_utility': 'Real-World Utility', 'tokenomics_supply': 'Tokenomics & Supply',
        'developer_ecosystem': 'Developer & Ecosystem', 'regulatory_risk': 'Regulatory & Risk',
        'privacy_confidentiality': 'Privacy & Confidentiality', 'decentralization': 'Decentralization',
        'security_future_proofing': 'Security & Future-Proofing',
    },
    'ai': {
        'execution_layer': 'Execution Layer', 'composability_atomicity': 'Composability & Atomicity',
        'security_posture': 'Security Posture', 'state_api_quality': 'State & API Quality',
        'privacy_confidentiality': 'Privacy & Confidentiality', 'economic_predictability': 'Economic Predictability',
        'agent_tooling': 'Agent Tooling', 'standards_interoperability': 'Standards & Interoperability',
        'kya': 'KYA (Agent Identity & Compliance)',
    },
}
AXES = [('tradfi', 'TradFi'), ('ai', 'AI agents')]
QUANTUM = {'pass': 'Ready', 'partial': 'Partly ready', 'fail': 'Not ready'}
QUANTUM_CLASS = {'Ready': 'q-ready', 'Partly ready': 'q-partly', 'Not ready': 'q-not'}
FIGHTER_NAMES = {'saylor': 'Saylor', 'vitalik': 'Vitalik', 'toly': 'Toly', 'charles': 'Charles',
                 'cz': 'CZ', 'garlinghouse': 'Garlinghouse', 'adeniyi': 'Adeniyi'}


def letter(score):
    for floor, l in BANDS:
        if score >= floor:
            return l
    return 'F'


def load(src, path):
    if src:
        with open(os.path.join(src, path), encoding='utf-8') as f:
            return json.load(f)
    with urllib.request.urlopen(RAW + path, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))


def build(src):
    board = load(src, 'data/board.json')
    chains = []
    for row in board['chains']:
        slug = row['slug']
        d = load(src, 'data/chains/%s.json' % slug)
        c = {'slug': slug, 'ticker': row['ticker'], 'name': row['name'], 'fighter': FIGHTERS.get(slug)}
        for ax, _ in AXES:
            a = d[ax]
            score = a['score']
            # Order inside a tier row: published score, then the unrounded score.
            # A gate-capped chain counts at its cap, so a higher raw score can't jump the line.
            rank = float(score) if a.get('gate_capped') else float(a.get('raw_score', score))
            cats = a.get('categories') or {}
            c[ax] = {
                'score': score,
                'rank': round(rank, 2),
                'tier': letter(score),
                'categories': {CATEGORY_NAMES[ax].get(k, k): {'score': v, 'tier': letter(v)} for k, v in cats.items()},
            }
        q = (d['tradfi'].get('gates') or {}).get('quantum_resistance')
        c['quantum'] = QUANTUM.get(q, 'Unknown')
        if not c['fighter']:
            c['coin'] = list(coin_of(c))  # [background, letter color, letter] for games that draw the pixel coin
        chains.append(c)
    chains.sort(key=lambda c: c['slug'])
    return {
        'source_updated': board['meta'].get('last_updated'),
        'bands': {l: f for f, l in BANDS},
        'chains': chains,
    }


def esc(s):
    return (str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;'))


def coin_of(c):
    return COINS.get(c['slug']) or (PALETTE[sum(map(ord, c['slug'])) % len(PALETTE)], '#16101f', c['ticker'][0])


def face_html(c):
    if c['fighter']:
        face = '<img src="art/%s-head.webp" alt="" loading="lazy" width="64" height="64">' % c['fighter']
    else:
        bg, fg, ch = coin_of(c)
        face = '<i class="coin" style="--c:%s;--k:%s" aria-hidden="true">%s</i>' % (bg, fg, esc(ch))
    return face


def tile(c, ax):
    face = face_html(c)
    return ('<li class="tile has-face" data-slug="%s"><a href="tiers/%s/" title="%s (%s)">%s<b>%s</b><span>%s</span></a></li>'
            % (esc(c['slug']), esc(c['slug']), esc(c['name']), esc(c['ticker']), face, esc(c['ticker']), esc(c['name'])))


def board_html(data, ax):
    rows = []
    for l in LETTERS:
        members = [c for c in data['chains'] if c[ax]['tier'] == l]
        members.sort(key=lambda c: (-c[ax]['score'], -c[ax]['rank'], c['name']))
        tiles = ''.join(tile(c, ax) for c in members) or '<li class="empty">Nobody yet</li>'
        rows.append('<div class="trow t-%s"><div class="tlabel">%s</div><ol class="tiles">%s</ol></div>' % (l.lower(), l, tiles))
    return '\n'.join(rows)


def pretty_date(iso):
    import datetime
    try:
        d = datetime.date.fromisoformat(iso)
    except (TypeError, ValueError):
        return ''
    return d.strftime('%B ') + str(d.day) + d.strftime(', %Y')


def render(data):
    with open(os.path.join(ROOT, 'tools', 'tiers-template.html'), encoding='utf-8') as f:
        page = f.read()
    page = page.replace('<!--TIERS:tradfi-->', board_html(data, 'tradfi'))
    page = page.replace('<!--TIERS:ai-->', board_html(data, 'ai'))
    page = page.replace('<!--COUNT-->', str(len(data['chains'])))
    page = page.replace('<!--UPDATED-->', esc(pretty_date(data.get('source_updated'))))
    return page


def load_why():
    with open(os.path.join(ROOT, 'data', 'why-lines.json'), encoding='utf-8') as f:
        return json.load(f)


def stats_html(c, ax):
    out = []
    for name, v in c[ax]['categories'].items():
        out.append('          <div class="stat"><span title="%s">%s</span><span class="track"><i class="bar t-%s" style="--w:%d%%"></i></span><em>%s</em></div>'
                   % (esc(name), esc(name), v['tier'].lower(), max(3, min(100, int(v['score']))), v['tier']))
    return '\n'.join(out)


def card(c, why, updated):
    with open(os.path.join(ROOT, 'tools', 'card-template.html'), encoding='utf-8') as f:
        page = f.read()
    lines = why.get(c['slug']) or []
    why_html = ''.join('        <li class="%s">%s</li>\n' % ('up' if i == 0 else 'down', esc(t)) for i, t in enumerate(lines)).rstrip('\n')
    portrait = face_html(c).replace('-head.webp" alt=""', '-head.webp" alt="%s"' % esc(FIGHTER_NAMES.get(c['fighter'], '')))
    q = c['quantum']
    quantum = '<span class="quantum %s">Quantum: %s</span>' % (QUANTUM_CLASS.get(q, 'q-partly'), esc(q)) if q in QUANTUM_CLASS else ''
    actions = []
    if c['fighter']:
        actions.append('        <a class="btn fight" href="fight/?as=%s">Fight as %s</a>' % (c['fighter'], esc(FIGHTER_NAMES[c['fighter']])))
    actions.append('        <a class="btn list" href="tiers/">See the full tier list</a>')
    rep = {
        '{{NAME}}': esc(c['name']), '{{TICKER}}': esc(c['ticker']), '{{SLUG}}': esc(c['slug']),
        '{{T_TRADFI}}': c['tradfi']['tier'], '{{T_AI}}': c['ai']['tier'],
        '{{t_tradfi}}': c['tradfi']['tier'].lower(), '{{t_ai}}': c['ai']['tier'].lower(),
        '{{WHY_PLAIN}}': esc(' '.join(lines)), '{{WHY}}': why_html, '{{PORTRAIT}}': portrait, '{{QUANTUM}}': quantum,
        '{{STATS_TRADFI}}': stats_html(c, 'tradfi'), '{{STATS_AI}}': stats_html(c, 'ai'),
        '{{ACTIONS}}': '\n'.join(actions), '{{UPDATED}}': esc(updated),
    }
    for k, v in rep.items():
        page = page.replace(k, v)
    return page


SITE = 'https://proofoffight.com/'
# Every page worth finding in search, with the line an AI crawler reads in llms.txt. Add a game here when it ships.
GAMES = [
    ('higher-or-lower/', 'Higher or Lower', 'Daily crypto quiz: guess whether a blockchain ranks higher or lower than another, five matchups a day.'),
    ('shor/', 'Shor Thing', 'Campy monster chase: help Keybee, a little private key, outrun a wobbly quantum monster. Daily chase and endless mode.'),
    ('burger/', 'Burger DeFi', 'Fast-food game: a line cook with their savings in a meme coin flips burgers, sneaks looks at the price and decides when to quit. Daily run with a leaderboard.'),
    ('fight/', 'Proof of Fight', 'Turn-based crypto founder brawl with a daily fight and a five-boss story mode.'),
    ('ride/', 'Ride the Chart', 'One-button ride over real Bitcoin and Solana price history.'),
    ('51/', '51% Attack', 'Network-defense game: hold your nodes and stop a 51% attack.'),
    ('lambo/', 'Wen Lambo', 'Synthwave road-trip racer from Miami to Tokyo, with a garage.'),
    ('doge/', 'Doge Moon Crash', 'Jetpack race to the moon with a daily map and leaderboard.'),
    ('sui/', 'Sui Swell', 'One-button surf contest with a daily heat and leaderboard.'),
    ('cannonball/', 'Whale Cannonball', 'Dust Bin game: a whale cannonballs into a pool of traders.'),
    ('rap/', 'Rap Battle', 'Dust Bin game: Toly vs Vitalik, three rounds.'),
    ('guitar/', 'Guitar Battle', 'Dust Bin game: shred against a founder over a real rock song.'),
]


def seo_files(data, why):
    day = data.get('source_updated') or ''
    lm = ('<lastmod>%s</lastmod>' % day) if day else ''
    urls = ['  <url><loc>%s</loc></url>' % SITE, '  <url><loc>%stiers/</loc>%s</url>' % (SITE, lm)]
    urls += ['  <url><loc>%stiers/%s/</loc>%s</url>' % (SITE, c['slug'], lm) for c in data['chains']]
    urls += ['  <url><loc>%s%s</loc></url>' % (SITE, g[0]) for g in GAMES]
    sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
               + '\n'.join(urls) + '\n</urlset>\n')
    robots = 'User-agent: *\nAllow: /\nDisallow: /worker/\nDisallow: /tools/\nDisallow: /x-connect/\n\nSitemap: %ssitemap.xml\n' % SITE
    lines = ['# Proof of Fight', '',
             '> Free crypto games in the browser (no wallet, no sign-up), plus a crypto tier list that ranks every major blockchain S to F on fundamentals, not price.', '',
             '## Crypto tier list', '',
             '- [Crypto Tier List](%stiers/): %d blockchains ranked S to F on two lists. TradFi: how ready a chain is for banks, funds and institutional money. AI agents: how well an autonomous AI agent can use it. Tiers are 10-point bands of a 0-100 rating (S 80+, A 70s, B 60s, C 50s, D 40s, F under 40). Updated %s.' % (SITE, len(data['chains']), pretty_date(day)), '']
    for c in sorted(data['chains'], key=lambda c: (-c['tradfi']['score'], -c['tradfi']['rank'])):
        w = why.get(c['slug']) or []
        lines.append('- [%s (%s)](%stiers/%s/): %s tier for TradFi, %s tier for AI agents. Quantum readiness: %s. %s'
                     % (c['name'], c['ticker'], SITE, c['slug'], c['tradfi']['tier'], c['ai']['tier'], c['quantum'], ' '.join(w)))
    lines += ['', '## Games', '']
    lines += ['- [%s](%s%s): %s' % (n, SITE, u, d) for u, n, d in GAMES]
    lines += ['', 'Not financial advice. Parody art of public figures, not affiliated with or endorsed by any of them.', '']
    return sitemap, robots, '\n'.join(lines)


def write_if_changed(path, text):
    full = os.path.join(ROOT, path)
    old = None
    if os.path.exists(full):
        with open(full, encoding='utf-8') as f:
            old = f.read()
    if old == text:
        return False
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(text)
    return True


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    data = build(src)
    changed = write_if_changed('data/ratings.json', json.dumps(data, indent=1, ensure_ascii=False) + '\n')
    changed = write_if_changed('tiers/index.html', render(data)) or changed
    why = load_why()
    updated = pretty_date(data.get('source_updated'))
    for c in data['chains']:
        if c['slug'] not in why:
            print('note: no why lines for %s yet (data/why-lines.json)' % c['slug'])
        changed = write_if_changed('tiers/%s/index.html' % c['slug'], card(c, why, updated)) or changed
    sitemap, robots, llms = seo_files(data, why)
    changed = write_if_changed('sitemap.xml', sitemap) or changed
    changed = write_if_changed('robots.txt', robots) or changed
    changed = write_if_changed('llms.txt', llms) or changed
    print('updated' if changed else 'no change')


if __name__ == '__main__':
    main()
