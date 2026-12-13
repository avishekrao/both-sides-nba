"""Extract conservative, two-team records from NBA trade trackers.

Requires beautifulsoup4. Verify data before publishing. The resulting facts
provide structural comparisons, not historical player valuations.
"""
import datetime
import json
import pathlib
import re
import unicodedata
import urllib.request
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).resolve().parents[1]
standings = json.loads((ROOT / 'data/published/latest.json').read_text())['standings']['teams']
names = {row['name']: row['name'] for row in standings}
for row in standings:
    words = row['name'].split()
    names[words[-1]] = row['name']
    names[' '.join(words[:-1])] = row['name']
names.update({'Sixers': 'Philadelphia 76ers', 'Cavs': 'Cleveland Cavaliers',
              'Blazers': 'Portland Trail Blazers'})
names.pop('LA', None)
names.pop('Los Angeles', None)
today = datetime.datetime.now(datetime.timezone.utc).date()
TRACKERS = []
for start in range(2024, today.year + 1):
    if today >= datetime.date(start, 10, 1):
        TRACKERS.append((f'{start}-{str(start + 1)[-2:]}-nba-trade-tracker', start, True))
    if today >= datetime.date(start + 1, 6, 1):
        TRACKERS.append((f'{start + 1}-offseason-trade-tracker', start + 1, False))
months = {name: index for index, name in enumerate(
    ['', 'jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'])}
out = []
for slug, year, season in TRACKERS:
    url = 'https://www.nba.com/news/' + slug
    request = urllib.request.Request(url, headers={'User-Agent': 'BothSides academic research'})
    try:
        soup = BeautifulSoup(urllib.request.urlopen(request, timeout=30).read(), 'html.parser')
    except urllib.error.HTTPError as exc:
        if exc.code == 404 and year >= today.year - 1:
            continue
        raise
    for heading in soup.find_all('h3'):
        title = heading.get_text(' ', strip=True)
        if re.search(r'rescind|sign.and.trade', title, re.I):
            continue
        match = (re.search(r'\((Jan|Feb|Mar|Apr|May|June|July|Aug|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})\)', title, re.I)
                 or re.match(r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}):', title, re.I))
        if not match:
            continue
        month = months[match[1][:3].lower()]
        date = datetime.date(year + int(season and month <= 6), month, int(match[2])).isoformat()
        if not '2024-07-01' <= date <= today.isoformat():
            continue
        groups = []
        node = heading
        while True:
            node = node.find_next_sibling()
            if node is None or node.name in ('h3', 'hr'):
                break
            if node.name != 'p':
                continue
            match = re.match(r'^(.+?)\s+(?:receive|receives|get|gets):$', node.get_text(' ', strip=True), re.I)
            if not match:
                continue
            team = names.get(match[1].strip())
            ul = node.find_next_sibling()
            if not team or not ul or ul.name != 'ul':
                groups = []
                break
            assets = [li.get_text(' ', strip=True) for li in ul.find_all('li', recursive=False)]
            if not assets or any(re.search(r'cash|trade exception|draft rights|rights to|rights of|sign.and.trade', a, re.I) for a in assets):
                groups = []
                break
            pick_assets = [a for a in assets if re.search(r'\bpicks?\b|rounders?|swaps?', a, re.I)]
            picks = []
            for asset in pick_assets:
                amount = re.match(r'^(two|three|four|five|six)\b', asset, re.I)
                count = {'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6}.get(amount[1].lower(), 1) if amount else 1
                picks.extend([asset] * count)
            players = [re.sub(r'\s*\(via [^)]+\)\s*', '', a).strip() for a in assets if a not in pick_assets]
            groups.append({'name': team, 'receives': players, 'picksReceived': picks})
        if len(groups) != 2 or groups[0]['name'] == groups[1]['name']:
            continue
        teams = [{'name': g['name'], 'players': groups[1-i]['receives'],
                  'picks': groups[1-i]['picksReceived']} for i, g in enumerate(groups)]
        link = heading.find('a', href=True)
        source = link['href'] if link and link['href'].startswith('https://www.nba.com/') else url
        plain = unicodedata.normalize('NFKD', title).encode('ascii', 'ignore').decode().lower()
        ident = 'nba-' + date + '-' + re.sub(r'[^a-z0-9]+', '-', plain).strip('-')[:65]
        out.append({'id': ident, 'date': date, 'title': title, 'teams': teams, 'source': source,
                    'caveat': 'Extracted from the NBA trade tracker; pick details may be abbreviated.'})

unique = {}
for item in out:
    key = (item['date'], tuple(sorted((t['name'], tuple(sorted(t['players'])), tuple(sorted(t['picks']))) for t in item['teams'])))
    unique.setdefault(key, item)
values = sorted(unique.values(), key=lambda item: (item['date'], item['id']))
if len(values) < 15:
    raise SystemExit('Unexpectedly low coverage; refusing to replace history')
(ROOT / 'data/research/historical-trades.json').write_text(json.dumps(values, ensure_ascii=False, indent=2) + '\n')
(ROOT / 'worker/history-snapshot.js').write_text('export const historySnapshot = ' + json.dumps(values, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('Extracted', len(values), 'two-team trade records')
