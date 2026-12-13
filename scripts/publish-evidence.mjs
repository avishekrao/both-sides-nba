import {refreshDaily,parseCSV} from '../worker/data-refresh.js';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
// Emulates the small subset of D1 used by the shared refresh logic.
const rows=new Map();
const db={prepare(sql){return {bind(...args){return {async run(){if(sql.startsWith('INSERT OR IGNORE'))return {meta:{changes:1}};return {meta:{changes:1}}},async first(){return null},sql,args}}}},async batch(statements){for(const s of statements)if(s.sql.startsWith('INSERT OR REPLACE INTO snapshots'))rows.set(s.args[0],JSON.parse(s.args[1]));}};
const result=await refreshDaily(db);
if(result.status!=='succeeded'||!rows.has('impact')||!rows.has('standings'))throw Error('Incomplete evidence refresh');
const season=Number(result.day.slice(0,4))+(Number(result.day.slice(5,7))>=10?1:0);
const url='https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_current_impact/nba_current_impact_'+season+'.csv';
const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
if(!response.ok)throw Error('Comparison impact data unavailable');
const latest=new Map();
for(const r of parseCSV(await response.text())){
 if(!r.player_id||!r.as_of||r.as_of>result.day||!r.current_impact||!Number.isFinite(Number(r.current_impact)))continue;
 const old=latest.get(r.player_id);
 if(!old||r.as_of>old.asOf)latest.set(r.player_id,{id:r.player_id,value:Number(r.current_impact),asOf:r.as_of});
}
if(latest.size<300)throw Error('Incomplete comparison impact coverage');
const comparisonImpact={observedOn:result.day,source:'https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_current_impact',players:[...latest.values()]};
const trades=JSON.parse(readFileSync('data/research/historical-trades.json','utf8'));
if(!Array.isArray(trades)||trades.length<15||trades.some(t=>!t.id||!t.date||!Array.isArray(t.teams)||t.teams.length!==2))throw Error('Incomplete historical trade collection');
const history={observedOn:result.day,trades};
mkdirSync('data/published',{recursive:true});
writeFileSync('data/published/latest.json',JSON.stringify({version:1,observedOn:result.day,impact:rows.get('impact'),standings:rows.get('standings'),comparisonImpact,history})+'\n');
console.log(JSON.stringify(result));
