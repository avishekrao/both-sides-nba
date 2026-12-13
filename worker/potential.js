import {received} from './routing.js';
export function potentialEvidence(trade,research){
 if(trade.date!==research.observedOn)return null;
 const players=trade.teams.flatMap(t=>t.players).map(name=>{const p=research.players.find(p=>p.name===name);return p?{name,value:p.potential.value,ceiling:p.potential.ceiling,floor:p.potential.floor,source:p.potential.source}:null});
 if(players.some(p=>!p))return null;
 const total=t=>t.players.reduce((s,n)=>s+players.find(p=>p.name===n).value,0);
 return {status:'research_snapshot',observedOn:research.observedOn,metric:'CraftedNBA Projected Peak',players,teams:trade.teams.map((t,i)=>({name:t.name,delta:total({players:received(trade,i,'players')})-total(t)})),note:'Manual research snapshot. Historical same-age player comparisons estimate peak ability; this is not guaranteed development. Automated coverage and reuse are not established. Peak and present impact overlap; do not count them as independent evidence.'};
}
