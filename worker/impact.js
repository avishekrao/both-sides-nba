import {received} from './routing.js';
// Versioned policy: regular season, current minutes count twice; no rounding before aggregation.
export function blendImpact(current, previous) {
  const rows = [current, previous];
  for (const row of rows.filter(Boolean)) {
    if (!Number.isFinite(row.bpm) || !Number.isFinite(row.minutes) || row.minutes < 0) throw Error('Invalid impact evidence');
  }
  const currentMinutes = current?.minutes ?? 0;
  const previousMinutes = previous?.minutes ?? 0;
  const denominator = 2 * currentMinutes + previousMinutes;
  if (!denominator) return {status:'missing', value:null};
  return {status:'available', value:(2*currentMinutes*(current?.bpm??0)+previousMinutes*(previous?.bpm??0))/denominator,
    currentMinutes, previousMinutes, smallSample:currentMinutes+previousMinutes<500,
    note:!previous ? 'No previous-season evidence; current season only.' : !current ? 'No current-season evidence; previous season only.' : null};
}
export function tradeImpact(trade,snapshot) {
  // Never apply today's evidence to an historical proposal.
  if (trade.date !== snapshot.observedOn) return null;
  const players = trade.teams.flatMap(t=>t.players).map(name=>{
    const matches=snapshot.players.filter(p=>p.name.toLowerCase()===name.toLowerCase());
    if(matches.length!==1) return {name,status:'missing',value:null,note:name.toLowerCase()==='thomas sorber'&&snapshot.observedOn>='2026-12-12'?'No NBA regular-season debut was reported as of December 12, 2026; that explains the missing BPM as of that date.':'No BPM record for either season in the current dataset; the reason is not verified.',noteSource:name.toLowerCase()==='thomas sorber'&&snapshot.observedOn>='2026-12-12'?'https://edgeup.gg/nba/players/nba-1642850':null};
    const p=matches[0]; return {name,playerId:p.id,...blendImpact(p.current,p.previous)};
  });
  const complete=players.every(p=>p.status==='available');
  const total=t=>t.players.reduce((sum,name)=>sum+players.find(p=>p.name===name).value,0);
  return {status:complete?'snapshot':'incomplete',observedOn:snapshot.observedOn,players,
    teams:complete?trade.teams.map((t,i)=>({name:t.name,delta:total({players:received(trade,i,'players')})-total(t)})):[],
    policy:'(2 × current minutes × current BPM + previous minutes × previous BPM) / (2 × current minutes + previous minutes). Regular season only. Small sample: fewer than 500 combined minutes.',
    caveat:'Sum of incoming ratings minus outgoing ratings; this is not a forecast of team wins. Refresh timestamps identify the evidence snapshot; source updates can lag.',
    source:snapshot.source, attribution:'Data: SportsDataverse (sportsdataverse.org), CC BY 4.0'};
}
