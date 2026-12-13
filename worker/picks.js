// A conditional expectation engine, not a calibrated NBA valuation model.
// Each mutually exclusive path describes conveyance after protections/rollovers.
export function expectedPickValue({paths,source,probabilitySource,discountRate=0}){
 if(!source||!probabilitySource||!Array.isArray(paths)||!paths.length||!Number.isFinite(discountRate)||discountRate<0)throw Error('Sourced curve and conveyance probabilities required');
 let probability=0,value=0;
 for(const p of paths){if(!Number.isFinite(p.probability)||p.probability<0||p.probability>1||!Number.isFinite(p.value)||p.value<0||!Number.isInteger(p.yearsAway)||p.yearsAway<0)throw Error('Invalid conveyance path');probability+=p.probability;value+=p.probability*p.value/(1+discountRate)**p.yearsAway}
 if(Math.abs(probability-1)>1e-8)throw Error('Conveyance paths must exhaust probability mass');return {value,source,probabilitySource,discountRate};
}
export function pickEvidence(trade){return trade.teams.some(t=>t.picks.length)?{status:'missing',note:'Pick ownership, protection chains, a calibrated value curve and conveyance probabilities must be verified before scoring.'}:{status:'available',teams:trade.teams.map(t=>({name:t.name,delta:0})),note:'No draft picks are included in this confirmed trade.'}}

// Baseline estimated value for explicitly unprotected picks only.
// Published curve: Behbehani's rookie-contract VORP curve, first pick = 100.
// Without a sourced future standings model, all 30 draft slots are equally likely.
const rookieCurve=[100,91.9,84.4,77.4,70.9,64.9,59.3,54.2,49.5,45.3,41.4,37.9,34.7,31.8,29.3,27.1,25.1,23.3,21.8,20.5,19.4,18.4,17.6,17,16.4,15.9,15.5,15.1,14.7,14.4,14,13.6,13.2,12.8,12.4,11.9,11.4,10.9,10.4,9.9,9.4,8.9,8.3,7.8,7.2,6.7,6.2,5.6,5.1,4.6,4,3.5,3,2.5,2.1,1.6,1.2,0.8,0.4,0];
// Heuristic scenario, not actual lottery odds or a playoff prediction. Standings
// influence fades by half for each draft beyond the next one.
function slotWeights(owner,year,round,tradeYear,standings,tradeDate){
 const teams=standings?.teams;
 const age=(Date.parse(tradeDate)-Date.parse(standings?.observedOn))/86400000;
 if(!Number.isInteger(age)||age < -1||age>7)return null;
 if(!Array.isArray(teams)||teams.length!==30||teams.some(t=>!t.name||!Number.isFinite(t.wins)||!Number.isFinite(t.losses)||t.wins+t.losses===0))return null;
 const team=teams.find(t=>t.name.toLowerCase()===String(owner||'').toLowerCase());if(!team)return null;
 const pct=t=>t.wins/(t.wins+t.losses),target=pct(team),worse=teams.filter(t=>pct(t)<target).length,tied=teams.filter(t=>pct(t)===target).length;
 const w=0.5**Math.max(0,year-(tradeYear+1));const slots=Array(30).fill((1-w)/30);
 for(let rank=worse;rank<worse+tied;rank++){
  if(round===1&&rank<16)for(let i=0;i<16;i++)slots[i]+=w/tied/16;
  else slots[rank]+=w/tied;
 }
 return slots;
}
export function automaticPickEvidence(trade,standings=null){
 const picks=trade.teams.flatMap(t=>t.picks),tradeYear=Number((trade.date||'').slice(0,4));
 if(!picks.length)return pickEvidence(trade);
 const records=[];let incomplete=false,unknown=false,usedStandings=false;
 for(const name of picks){
  const m=name.match(/^(\d{4}) round ([12]) · (.+?) · unprotected(?: · No protections)?$/i)
   ||name.match(/^(\d{4}) (first|second)[ -]round (?:pick )?\(unprotected\)$/i)?.map((v,i)=>i===2?(v.toLowerCase()==='first'?'1':'2'):v);
  if(!m){
   const p=name.match(/^(\d{4}) round 1 · (.+?) · (topOne|topTwo|topThree|topFour|topFive|topSix|topSeven|topEight|topNine|topTen|topFourteen|lottery|top · through (\d+))$/i)
    ||name.match(/^(\d{4}) (first)[ -]round (?:pick )?\(top[- ](\d{1,2}) protected\)$/i)?.map((v,i)=>i===3?'top · through '+v:i===4?v:v);
   if(!p||Number(p[1])<tradeYear||Number(p[1])>tradeYear+7){records.push({name,value:null,model:'Protection, swap, or conveyance terms unavailable'});incomplete=true;unknown=true;continue}
   const numbers={topone:1,toptwo:2,topthree:3,topfour:4,topfive:5,topsix:6,topseven:7,topeight:8,topnine:9,topten:10,topfourteen:14,lottery:14};
   const protection=numbers[p[3].toLowerCase()]??Number(p[4]??p[3].match(/\d+$/)?.[0]);
   if(!Number.isInteger(protection)||protection<1||protection>=30){records.push({name,value:null,model:'Protection terms unavailable'});incomplete=true;unknown=true;continue}
   const weights=slotWeights(p[2],Number(p[1]),1,tradeYear,standings,trade.date);if(weights)usedStandings=true;const value=rookieCurve.slice(0,30).reduce((s,v,i)=>s+(i>=protection?v*(weights?.[i]??1/30):0),0);
   records.push({name,value,protection,source:'https://github.com/tirdod/NBA-Draft-Pick-Value',model:(weights?'Standings-weighted scenario. ':'Equal-slot baseline. ')+'First-year conveyance only; later rights excluded'});incomplete=true;continue;
  }
  if(Number(m[1])<tradeYear||Number(m[1])>tradeYear+7){records.push({name,value:null,model:'Pick year unavailable'});incomplete=true;unknown=true;continue}
  const round=Number(m[2]);const values=rookieCurve.slice((round-1)*30,round*30);
  const weights=slotWeights(m[3],Number(m[1]),round,tradeYear,standings,trade.date);if(weights)usedStandings=true;const expected=values.reduce((s,v,i)=>s+v*(weights?.[i]??1/30),0);
  records.push({name,value:expected,source:'https://github.com/tirdod/NBA-Draft-Pick-Value',model:(weights?'Standings-weighted scenario':'Uniform 30-slot baseline')+'; first overall pick = 100'});
 }
 const sum=t=>t.picks.reduce((n,p)=>n+records.find(r=>r.name===p).value,0);
 if(incomplete)return {status:'partial',players:records,teams:trade.teams.map((t,i)=>({name:t.name,delta:unknown?null:sum(trade.teams[1-i])-sum(t)})),note:'Illustrative first-year conveyance value only. '+(usedStandings?'Where the originating team is known, current standings inform a broad scenario, with influence halved for each future year; tied records are averaged. This is not actual lottery odds or a playoff forecast. ':'Unknown teams use an equal-slot baseline. ')+' This excludes any later pick, rollover, or other compensation; it is not the full value of a protected pick. '+(unknown?'At least one pick or swap could not be valued, so team totals are unavailable.':'The team deltas compare only these partial estimates, not full rights.')};
 return {status:'estimated',players:records,teams:trade.teams.map((t,i)=>({name:t.name,delta:sum(trade.teams[1-i])-sum(t)})),note:usedStandings?'Research-based draft curve; current standings inform a broad scenario, with influence halved for each future year. The 16 lowest current records are treated as equally likely to land in the first 16 slots; other teams use record order. This is not the NBA lottery odds, playoff forecast, or a calibrated projection. Unknown originating teams use an equal-slot baseline. No discount for time is applied.':'Research-based draft value curve with all 30 draft positions equally likely. This is a generic baseline, not a forecast of team standings; no discount for time is applied. Protected picks and swaps need verified conveyance details.'};
}
