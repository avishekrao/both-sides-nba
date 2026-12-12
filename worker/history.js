import {historySnapshot} from './history-snapshot.js';
export const historySeed=historySnapshot;
export function comparableTrade(trade,history=historySeed){
 const signature=t=>t.teams.map(t=>[t.players.length,t.picks.length]);const input=signature(trade);
 const matches=history.filter(h=>h.date>= '2024-07-01'&&h.date<=trade.date).map(h=>{const b=signature(h);const distance=swapped=>input.reduce((sum,a,i)=>sum+Math.abs(a[0]-b[swapped?1-i:i][0])+Math.abs(a[1]-b[swapped?1-i:i][1]),0);return {...h,distance:Math.min(distance(false),distance(true))}}).sort((a,b)=>a.distance-b.distance||b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 if(!matches.length)return null;
 return {...matches[0],coverage:history.length,explanation:'Closest by player and pick counts in an incomplete collection of two-team NBA trades. This is a structural comparison, not a player-value comparison. No post-trade performance is used.',completeCoverage:false};
}
export async function seedHistory(db){if(!db)throw Error('Persistent storage unavailable');await db.batch(historySeed.map(h=>db.prepare('INSERT OR REPLACE INTO historical_trades(id,date,payload) VALUES(?,?,?)').bind(h.id,h.date,JSON.stringify(h))));return {seeded:historySeed.length}}
export async function readHistory(db){if(!db)return historySeed;const r=await db.prepare('SELECT payload FROM historical_trades ORDER BY date,id').all();return r.results.length?r.results.map(r=>JSON.parse(r.payload)):historySeed}
