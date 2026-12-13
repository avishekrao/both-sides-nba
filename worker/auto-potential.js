import {received} from './routing.js';
import {parquetReadObjects} from 'hyparquet';
import {readSnapshot} from './data-refresh.js';

const source='https://github.com/dannyharlan05/nba-epm-projections';
const dataUrl='https://raw.githubusercontent.com/dannyharlan05/nba-epm-projections/main/artifacts/predictions_now.parquet';
const norm=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();

export function projectionEvidence(trade, snapshot){
 if(!snapshot?.players||!trade.date)return null;
 const records=[];
 for(const name of trade.teams.flatMap(t=>t.players)){
  const matches=snapshot.players.filter(p=>norm(p.name)===norm(name)&&p.asOf<=trade.date);
  if(matches.length!==1)return null;
  records.push({name,value:matches[0].value,asOf:matches[0].asOf,source});
 }
 const value=t=>t.players.reduce((s,n)=>s+records.find(p=>p.name===n).value,0);
 return {status:'automatic_projection',observedOn:snapshot.asOf,metric:'Highest projected EPM over the next five seasons',players:records,teams:trade.teams.map((t,i)=>({name:t.name,delta:value({players:received(trade,i,'players')})-value(t)})),note:'Highest of five individual season forecasts from NBA EPM Projections, not a guaranteed or statistical career peak. Forecasts are model estimates and can lag today; current impact and projected value overlap.'};
}

export async function automaticPotential(trade,db,fetcher=fetch,now=new Date()){
 const day=now.toISOString().slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(trade.date||'')||trade.date>day)return null;
 let snapshot=await readSnapshot(db,'futureProjection');
 if(!snapshot||snapshot.checkedOn!==day){
  try{
   const response=await fetcher(dataUrl,{signal:AbortSignal.timeout(12000)});
   if(!response.ok||Number(response.headers.get('content-length'))>500000)throw Error('Projection data unavailable');
   const bytes=await response.arrayBuffer();if(bytes.byteLength>500000)throw Error('Projection data too large');
   const rows=await parquetReadObjects({file:bytes,columns:['player_name','pred_epm_1y','pred_epm_2y','pred_epm_3y','pred_epm_4y','pred_epm_5y','as_of']});
   const players=rows.flatMap(r=>{
    const vals=[1,2,3,4,5].map(i=>r['pred_epm_'+i+'y']);
    const asOf=r.as_of instanceof Date?r.as_of.toISOString().slice(0,10):String(r.as_of||'').slice(0,10);
    if(typeof r.player_name!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(asOf)||asOf>day||vals.some(v=>typeof v!=='number'||!Number.isFinite(v)))return [];
    return [{name:r.player_name,value:Math.max(...vals),asOf}];
   });
   if(players.length<200)throw Error('Incomplete projections');
   snapshot={checkedOn:day,asOf:players.reduce((d,p)=>p.asOf<d?p.asOf:d,day),players};
   if(db)await db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('futureProjection',JSON.stringify(snapshot),now.toISOString()).run();
  }catch{}
 }
 return projectionEvidence(trade,snapshot);
}
