"""Add pre-trade player impact features to the reviewed NBA trade collection."""
import csv, datetime, io, json, pathlib, re, unicodedata, urllib.request
root=pathlib.Path(__file__).resolve().parents[1]
records=json.loads((root/'data/research/historical-trades.json').read_text())
def get_csv(url):
    request=urllib.request.Request(url,headers={'User-Agent':'BothSides academic research'})
    return list(csv.DictReader(io.StringIO(urllib.request.urlopen(request,timeout=60).read().decode())))
def norm(name):
    return re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',name).encode('ascii','ignore').decode().lower())
names={}; ratings={}
today=datetime.datetime.now(datetime.timezone.utc).date()
season=today.year+(today.month>=10)
for year in range(2024,season+1):
    base='https://github.com/sportsdataverse/sportsdataverse-data/releases/download/'
    impact=get_csv(base+'nba_player_impact/nba_player_impact_'+str(year)+'.csv')
    for row in impact:names.setdefault(norm(row['player_name']),set()).add(row['player_id'])
    daily=get_csv(base+'nba_current_impact/nba_current_impact_'+str(year)+'.csv')
    for row in daily:
        if row['current_impact']:
            ratings.setdefault(row['player_id'],[]).append((row['as_of'],float(row['current_impact'])))
for rows in ratings.values():rows.sort()
complete=0
for record in records:
    evidence=[];okay=True
    for team in record['teams']:
        scores=[]
        for name in team['players']:
            ids=names.get(norm(name),set())
            if len(ids)!=1:okay=False;break
            pairs=[p for p in ratings.get(next(iter(ids)),[]) if p[0]<=record['date']]
            if not pairs:okay=False;break
            day,value=pairs[-1];scores.append({'name':name,'rating':value,'asOf':day})
        evidence.append(scores)
    if okay:
        record['comparisonImpact']=evidence;complete+=1
out=root/'worker/history-snapshot.js'
out.write_text('export const historySnapshot = '+json.dumps(records,ensure_ascii=False,separators=(',',':'))+';\n')
(root/'data/research/historical-trades.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
print('Pre-trade impact available for',complete,'of',len(records),'trade records.')
