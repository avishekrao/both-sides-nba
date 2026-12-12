"""Fetch published metrics once per UTC date; preserve provenance, not bulk raw data."""
import csv, datetime, hashlib, io, json, pathlib, urllib.request
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'data/research/impact.json'
today=datetime.datetime.now(datetime.timezone.utc).date()
if out.exists() and json.loads(out.read_text())['observedOn']==str(today):
    print('Impact snapshot already refreshed today.'); raise SystemExit
season=today.year+1 if today.month>=10 else today.year
release='https://api.github.com/repos/sportsdataverse/sportsdataverse-data/releases/tags/nba_player_impact'
metadata=json.load(urllib.request.urlopen(release,timeout=30))
players={}; sources=[]
for year,field in [(season-1,'previous'),(season,'current')]:
    asset=next(a for a in metadata['assets'] if a['name']==f'nba_player_impact_{year}.csv')
    raw=urllib.request.urlopen(asset['browser_download_url'],timeout=30).read()
    sources.append({'seasonEnd':year,'url':asset['browser_download_url'],'updatedAt':asset['updated_at'],'sha256':hashlib.sha256(raw).hexdigest()})
    for row in csv.DictReader(io.StringIO(raw.decode())):
        if row['season_type']!='Regular Season': continue
        p=players.setdefault(row['player_id'],{'id':row['player_id'],'name':row['player_name']})
        if field in p: raise ValueError('Duplicate player-season')
        p[field]={'minutes':float(row['min']),'bpm':float(row['bpm'])}
snapshot={'observedOn':str(today),'seasonEnd':season,'source':'https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact','sources':sources,'players':list(players.values())}
encoded=json.dumps(snapshot,allow_nan=False,separators=(',',':'))
out.write_text(encoded+'\n')
(root/'worker/impact-snapshot.js').write_text('export const impactSnapshot = '+encoded+';\n')
print(f'Validated {len(players)} players across two seasons; saved {today}.')
