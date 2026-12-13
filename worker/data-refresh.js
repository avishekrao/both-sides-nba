const RELEASE_API='https://api.github.com/repos/sportsdataverse/sportsdataverse-data/releases/tags/';
export function parseCSV(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(c===','&&!quoted){row.push(cell);cell=''}else if(c==='\n'&&!quoted){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}
 if(quoted)throw Error('Malformed CSV');if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row)}
 const headers=rows.shift();return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));
}
export function impactFromCSV(previous,current,observedOn,sources){
 const players=new Map();for(const [text,field] of [[previous,'previous'],[current,'current']])for(const row of parseCSV(text)){
 if(row.season_type!=='Regular Season')continue;
 const bpm=Number(row.bpm),minutes=Number(row.min);if(!row.player_id||!row.player_name||!row.bpm||!row.min||!Number.isFinite(bpm)||!Number.isFinite(minutes)||minutes<0)throw Error('Incomplete impact source');
 const p=players.get(row.player_id)||{id:row.player_id,name:row.player_name};if(p[field])throw Error('Duplicate impact row');p[field]={bpm,minutes};players.set(p.id,p);
 }
 if(players.size<300)throw Error('Incomplete impact coverage');return {observedOn,sources,players:[...players.values()],source:'https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact'};
}
export function standingsFromCSV(text,observedOn,source){
 const teams=new Map(),seen=new Set();let through='';
 for(const row of parseCSV(text)){
 if(row.season_type!=='regular-season'||row.game_date>observedOn||!['W','L'].includes(row.wl))continue;
 const key=row.team_id+':'+row.game_id;if(seen.has(key))throw Error('Duplicate team game');seen.add(key);
 const t=teams.get(row.team_id)||{id:row.team_id,name:row.team_name,wins:0,losses:0};t[row.wl==='W'?'wins':'losses']++;teams.set(t.id,t);if(row.game_date>through)through=row.game_date;
 }
 if(teams.size!==30)throw Error('Incomplete standings coverage');return {observedOn,through,source,teams:[...teams.values()]};
}
async function asset(tag,name,fetcher){
 const meta=await fetcher(RELEASE_API+tag,{headers:{'User-Agent':'BothSides-Academic-Project'},signal:AbortSignal.timeout(20000)});if(!meta.ok)throw Error('Source metadata unavailable');
 const data=await meta.json();const a=data.assets.find(a=>a.name===name);if(!a||!a.browser_download_url.startsWith('https://github.com/sportsdataverse/sportsdataverse-data/releases/download/'))throw Error('Source asset missing');
 const r=await fetcher(a.browser_download_url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('Source download unavailable');const text=await r.text();if(text.length>5000000)throw Error('Source too large');
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return {text,source:{url:a.browser_download_url,updatedAt:a.updated_at,sha256:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')}};
}
export async function refreshDaily(db,fetcher=fetch,now=new Date()){
 if(!db)throw Error('Persistent storage unavailable');const day=now.toISOString().slice(0,10);
 // One attempt per UTC date, enforced in storage across Worker instances.
 const claim=await db.prepare('INSERT OR IGNORE INTO refresh_runs(day,status,updated_at) VALUES(?,?,?)').bind(day,'running',now.toISOString()).run();
 if(!claim.meta.changes){const run=await db.prepare('SELECT status,details FROM refresh_runs WHERE day=?').bind(day).first();return {day,status:run.status,reused:true,details:run.details}}
 try{
 const season=now.getUTCFullYear()+(now.getUTCMonth()>=9?1:0);
 const [prev,cur,games]=await Promise.all([asset('nba_player_impact',`nba_player_impact_${season-1}.csv`,fetcher),asset('nba_player_impact',`nba_player_impact_${season}.csv`,fetcher),asset('nba_stats_team_game_logs',`team_game_logs_${season}.csv`,fetcher)]);
 const impact=impactFromCSV(prev.text,cur.text,day,[prev.source,cur.source]);const standings=standingsFromCSV(games.text,day,games.source);
 await db.batch([db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('impact:'+day,JSON.stringify(impact),now.toISOString()),db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('impact',JSON.stringify(impact),now.toISOString()),db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('standings',JSON.stringify(standings),now.toISOString()),db.prepare('UPDATE refresh_runs SET status=?,details=?,updated_at=? WHERE day=?').bind('succeeded',JSON.stringify({players:impact.players.length,teams:standings.teams.length,through:standings.through}),now.toISOString(),day)]);
 return {day,status:'succeeded',players:impact.players.length,teams:standings.teams.length,through:standings.through};
 }catch(e){await db.prepare('UPDATE refresh_runs SET status=?,details=?,updated_at=? WHERE day=?').bind('failed',String(e.message).slice(0,200),now.toISOString(),day).run();throw e}
}
export async function readSnapshot(db,id,fallback=null){if(!db)return fallback;const row=await db.prepare('SELECT payload FROM snapshots WHERE id=?').bind(id).first();return row?JSON.parse(row.payload):fallback}

// The public GitHub workflow is the sole scheduled fetcher. The site adopts newer
// published snapshots on demand, retaining the last good database snapshot.
export async function syncPublishedEvidence(db, fetcher=fetch){
 if(!db)return false;
 const url='https://raw.githubusercontent.com/avishekrao/both-sides-nba/main/data/published/latest.json';
 const cache=globalThis.caches?.default;
 const key=new Request(url);
 let response=cache?await cache.match(key):null;
 if(!response){
  response=await fetcher(url,{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Published evidence unavailable');
  if(cache){const copy=new Response(response.clone().body,{headers:{'Cache-Control':'public, max-age=3600','Content-Type':'application/json'}});await cache.put(key,copy)}
 }
 const data=await response.json();
 if(data.version!==1||!/^\d{4}-\d{2}-\d{2}$/.test(data.observedOn)||data.observedOn>new Date().toISOString().slice(0,10)||data.impact?.observedOn!==data.observedOn||data.standings?.observedOn!==data.observedOn||!Array.isArray(data.impact.players)||data.impact.players.length<300||!Array.isArray(data.standings.teams)||data.standings.teams.length!==30)throw Error('Published evidence failed validation');
 const prior=await readSnapshot(db,'impact');
 const comparison=data.comparisonImpact;
 const validComparison=comparison?.observedOn===data.observedOn&&Array.isArray(comparison.players)&&comparison.players.length>=300;
 const oldComparison=await readSnapshot(db,'comparisonImpact');
 const history=data.history;
 const validHistory=history?.observedOn===data.observedOn&&Array.isArray(history.trades)&&history.trades.length>=15&&history.trades.every(t=>typeof t.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&Array.isArray(t.teams)&&t.teams.length===2);
 const oldHistory=await readSnapshot(db,'publishedHistory');
 if(prior?.observedOn>=data.observedOn&&(!validComparison||oldComparison?.observedOn>=data.observedOn)&&(!validHistory||oldHistory?.observedOn>=data.observedOn))return false;
 if(validHistory&&(!oldHistory||oldHistory.observedOn<data.observedOn))await db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('publishedHistory',JSON.stringify(history),new Date().toISOString()).run();
 if(validComparison&&(!oldComparison||oldComparison.observedOn<data.observedOn)){
  const timestamp=new Date().toISOString();
  await db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('comparisonImpact',JSON.stringify(comparison),timestamp).run();
 }
 if(prior?.observedOn>=data.observedOn)return true;
 const now=new Date().toISOString();
 await db.batch([db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('impact:'+data.observedOn,JSON.stringify(data.impact),now),db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('impact',JSON.stringify(data.impact),now),db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('standings',JSON.stringify(data.standings),now)]);
 return true;
}
