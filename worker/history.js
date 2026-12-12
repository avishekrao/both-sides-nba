export const historySeed=[
 {id:'2025-02-04-dal-phi',date:'2025-02-04',title:'Grimes–Martin',teams:[{name:'Dallas Mavericks',players:['Quentin Grimes'],picks:['2025 second-round pick, more favorable of Denver/Philadelphia']},{name:'Philadelphia 76ers',players:['Caleb Martin'],picks:[]}],source:'https://www.nba.com/sixers/news/philadelphia-76ers-acquire-quentin-grimes-2025-second-round-pick-from-dallas-mavericks'},
 {id:'2025-02-06-bos-hou',date:'2025-02-06',title:'Springer to Houston',teams:[{name:'Boston Celtics',players:['Jaden Springer'],picks:['2027 second-round pick','2030 second-round pick']},{name:'Houston Rockets',players:[],picks:['2031 second-round pick']}],source:'https://cdn-uat.nba.com/news/celtics-trade-jaden-springer-rockets',caveat:'Detailed second-round pick conditions not normalized.'}
];
export function comparableTrade(trade,history=historySeed){
 const signature=t=>t.teams.map(t=>[t.players.length,t.picks.length]);const input=signature(trade);
 const matches=history.filter(h=>h.date>= '2024-07-01'&&h.date<=trade.date).map(h=>{const b=signature(h);const distance=swapped=>input.reduce((sum,a,i)=>sum+Math.abs(a[0]-b[swapped?1-i:i][0])+Math.abs(a[1]-b[swapped?1-i:i][1]),0);return {...h,distance:Math.min(distance(false),distance(true))}}).sort((a,b)=>a.distance-b.distance||b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
 if(!matches.length)return null;
 return {...matches[0],coverage:history.length,explanation:'Closest by player and pick counts in a small starter collection. This is a structural comparison, not a player-value comparison. No post-trade performance is used.',completeCoverage:false};
}
export async function seedHistory(db){if(!db)throw Error('Persistent storage unavailable');await db.batch(historySeed.map(h=>db.prepare('INSERT OR IGNORE INTO historical_trades(id,date,payload) VALUES(?,?,?)').bind(h.id,h.date,JSON.stringify(h))));return {seeded:historySeed.length}}
export async function readHistory(db){if(!db)return historySeed;const r=await db.prepare('SELECT payload FROM historical_trades ORDER BY date,id').all();return r.results.length?r.results.map(r=>JSON.parse(r.payload)):historySeed}
