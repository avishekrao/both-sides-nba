import {historySnapshot} from './history-snapshot.js';
export const historySeed=historySnapshot;
export function comparableTrade(trade,history=historySeed,current=null){
 const cutoff=typeof trade.date==='string'?trade.date:'';
 const eligible=history.filter(h=>h.date>='2024-07-01'&&h.date<=cutoff&&Array.isArray(h.teams)&&h.teams.length===2);
 const mapping=new Map((current?.players||[]).filter(p=>p.asOf<=cutoff&&Number.isFinite(p.value)).map(p=>[String(p.id),p]));
 const resolved=(trade.teams||[]).map(t=>t.players.map(name=>{const row=(current?.identity||[]).filter(p=>p.name.toLowerCase()===name.toLowerCase());return row.length===1?mapping.get(String(row[0].id)):null}));
 const useImpact=!!current&&resolved.every(team=>team.every(Boolean))&&eligible.some(h=>Array.isArray(h.comparisonImpact));
 const scoreSide=(a,b)=>{let result=2*Math.abs(a.players.length-b.players.length)+2*Math.abs(a.picks.length-b.picks.length);if(useImpact){const left=[...a.values].sort((x,y)=>y-x),right=[...b.values].sort((x,y)=>y-x);for(let i=0;i<Math.max(left.length,right.length);i++)result+=Math.abs((left[i]??0)-(right[i]??0))}return result};
 const sides=trade.teams.map((t,i)=>({...t,values:useImpact?resolved[i].map(p=>p.value):[]}));
 const candidates=(useImpact?eligible.filter(h=>Array.isArray(h.comparisonImpact)):eligible).map(h=>{const past=h.teams.map((t,i)=>({...t,values:useImpact?h.comparisonImpact[i].map(p=>p.rating):[]}));const distance=Math.min(scoreSide(sides[0],past[0])+scoreSide(sides[1],past[1]),scoreSide(sides[0],past[1])+scoreSide(sides[1],past[0]));return {...h,distance}});
 candidates.sort((a,b)=>a.distance-b.distance||b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 if(!candidates.length)return null;
 return {...candidates[0],coverage:candidates.length,method:useImpact?'impact-and-assets':'assets-only',explanation:useImpact?'Closest among eligible two-team trades using asset counts and SportsDataverse player impact estimates built from games before each trade; the model was published later and differs from the BPM score. Each unmatched player or pick adds a two-point distance penalty. Pick quality and contracts are not matched.':'Closest by player and pick counts; comparable player-impact data is unavailable for one or more players. Pick quality and contracts are not matched.',completeCoverage:false};
}
export async function seedHistory(db){if(!db)throw Error('Persistent storage unavailable');await db.batch(historySeed.map(h=>db.prepare('INSERT OR REPLACE INTO historical_trades(id,date,payload) VALUES(?,?,?)').bind(h.id,h.date,JSON.stringify(h))));return {seeded:historySeed.length}}
export async function readHistory(db){if(!db)return historySeed;const r=await db.prepare('SELECT payload FROM snapshots WHERE id=?').bind('publishedHistory').first();if(!r)return historySeed;try{const data=JSON.parse(r.payload);return Array.isArray(data.trades)&&data.trades.length>=15?data.trades:historySeed}catch{return historySeed}}
