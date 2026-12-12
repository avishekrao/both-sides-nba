// A conditional expectation engine, not a calibrated NBA valuation model.
// Each mutually exclusive path describes conveyance after protections/rollovers.
export function expectedPickValue({paths,source,probabilitySource,discountRate=0}){
 if(!source||!probabilitySource||!Array.isArray(paths)||!paths.length||!Number.isFinite(discountRate)||discountRate<0)throw Error('Sourced curve and conveyance probabilities required');
 let probability=0,value=0;
 for(const p of paths){if(!Number.isFinite(p.probability)||p.probability<0||p.probability>1||!Number.isFinite(p.value)||p.value<0||!Number.isInteger(p.yearsAway)||p.yearsAway<0)throw Error('Invalid conveyance path');probability+=p.probability;value+=p.probability*p.value/(1+discountRate)**p.yearsAway}
 if(Math.abs(probability-1)>1e-8)throw Error('Conveyance paths must exhaust probability mass');return {value,source,probabilitySource,discountRate};
}
export function pickEvidence(trade){return trade.teams.some(t=>t.picks.length)?{status:'missing',note:'Pick ownership, protection chains, a calibrated value curve and conveyance probabilities must be verified before scoring.'}:{status:'available',teams:trade.teams.map(t=>({name:t.name,delta:0})),note:'No draft picks are included in this confirmed trade.'}}
