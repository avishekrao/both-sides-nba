import {guaranteedCommitment} from './salary.js';
function contractData(html,id){
 const m=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);if(!m)throw Error('Contract page missing data');
 const a=JSON.parse(m[1]).props.pageProps.apolloState;
 const player=a['nba_Player:'+id];if(!player||String(player.id)!==String(id))throw Error('Contract player mismatch');
 const refs=player.contracts||[];
 let contracts=refs.map(r=>a[r.__ref]).filter(Boolean).filter(c=>c.contractType==='current');
 if(!contracts.length)contracts=Object.entries(a).filter(([k,v])=>k.startsWith('nba_PlayerContract:')&&v.contractType==='current').map(([,v])=>v);
 if(contracts.length!==1)throw Error('Current contract is unclear');return contracts[0];
}
export function parseContract(html,id,seasonStart,asOf){
 const c=contractData(html,id),source='https://fanspo.com/nba/players/player/'+id+'/contract';
 if(!Array.isArray(c.years)||!c.years.length)throw Error('Contract years unavailable');
 const notes=Array.isArray(c.notes)?c.notes:[];
 const rows=c.years.map(y=>{
  const season=Number(y.fromYear),label=season+'-'+String(season+1).slice(-2);
  if(!Number.isInteger(season))throw Error('Invalid contract year');
  const note=notes.find(n=>typeof n==='string'&&n.includes(label)&&/option/i.test(n))||'';
  const exercised=/\bexercised\b/i.test(note)&&!/\bunexercised\b/i.test(note);
  const exercisedDate=note.match(/exercised\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
  let confirmed=exercised;
  if(exercisedDate){const yr=Number(exercisedDate[3]);const year=yr<100?2000+yr:yr;const d=year+'-'+exercisedDate[1].padStart(2,'0')+'-'+exercisedDate[2].padStart(2,'0');confirmed=d<=asOf}
  const option=y.teamOption?'team':y.playerOption?'player':null;
  const knownFlags=typeof y.partiallyGuaranteed==='boolean'&&typeof y.nonGuaranteed==='boolean'&&typeof y.teamOption==='boolean'&&typeof y.playerOption==='boolean';
  let guaranteed=(!knownFlags||y.partiallyGuaranteed||y.nonGuaranteed||!Number.isSafeInteger(y.baseSalary))?null:y.baseSalary*100;
  // Only use a clearly stated, unconditional partial amount attached to this
  // season; dates and triggers require their own source interpretation.
  if(knownFlags&&y.partiallyGuaranteed&&!y.nonGuaranteed&&Number.isSafeInteger(y.baseSalary)){
   const candidates=notes.filter(n=>typeof n==='string'&&n.includes(label)&&!/\b(if|after|until|on|becomes|conditional|unless|by)\b/i.test(n));
   const values=candidates.map(n=>n.match(/\$([\d,]+)\s+guaranteed\b/i)).filter(Boolean).map(m=>Number(m[1].replaceAll(',','')));
   if(values.length===1&&Number.isSafeInteger(values[0])&&values[0]>=0&&values[0]<=y.baseSalary)guaranteed=values[0]*100;
  }
  const deadline=note.match(/deadline\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
  let status=null;
  if(confirmed)status=true;
  else if(deadline){const yr=Number(deadline[3]);const year=yr<100?2000+yr:yr;const date=year+'-'+deadline[1].padStart(2,'0')+'-'+deadline[2].padStart(2,'0');if(date>=asOf)status=false}
  return {seasonStart:season,guaranteedCents:guaranteed,option,exercised:option==='team'?status:null,source};
 });
 return {...guaranteedCommitment(rows,seasonStart),source,notes};
}
export async function automaticSalary(trade,snapshot,fetcher=fetch,now=new Date()){
 const today=now.toISOString().slice(0,10);
 // The daily player snapshot may lag the UTC calendar date. Current contract
 // data is appropriate for a current evaluation, not an arbitrary old trade.
 const age=(Date.parse(today)-Date.parse(trade.date))/86400000;
 const snapshotAge=(Date.parse(today)-Date.parse(snapshot?.observedOn))/86400000;
 if(!Number.isInteger(age)||age<0||age>1||!Number.isInteger(snapshotAge)||snapshotAge<0||snapshotAge>1||!Array.isArray(snapshot?.players))return null;
 const names=trade.teams.flatMap(t=>t.players),matched=[];
 for(const name of names){const p=snapshot.players.filter(p=>p.name.toLowerCase()===name.toLowerCase());matched.push(p.length===1&&/^\d+$/.test(String(p[0].id))?p[0]:{name,id:null})}
 const records=await Promise.all(matched.map(async p=>{
  if(!p.id)return null;
  try{const source='https://fanspo.com/nba/players/player/'+p.id+'/contract';const response=await fetcher(source,{redirect:'manual',signal:AbortSignal.timeout(12000)});if(!response.ok)return null;const html=await response.text();if(html.length>2000000)return null;return {name:p.name,...parseContract(html,p.id,Number(today.slice(0,4))-(Number(today.slice(5,7))<10?1:0),today)}}catch{return null}
 }));
 if(records.some(p=>!p||p.status!=='complete')){
  const players=records.map((p,i)=>p||{name:matched[i].name,status:'unavailable',totalCents:null,source:matched[i].id?'https://fanspo.com/nba/players/player/'+matched[i].id+'/contract':null});
  return {status:'partial',observedOn:today,policy:'Full current season and future guaranteed base salary; player-option exposure is included where known.',caveat:'Some guarantee amounts or option statuses could not be verified. Known amounts are shown; a team savings total is unavailable.',players,teams:trade.teams.map(t=>({name:t.name,savingsCents:null}))};
 }
 const byName=new Map(records.map(x=>[x.name.toLowerCase(),x.totalCents]));
 const sum=t=>t.players.reduce((s,n)=>s+byName.get(n.toLowerCase()),0);
 return {status:'automatic',observedOn:today,policy:'Full current season and future guaranteed base salary, including player-option exposure; excludes unexercised team options and incentives.',caveat:'Current Fanspo contract data may be newer than the player evidence date and may differ from other sources. Partial or non-guaranteed contracts require further verification and are not automatically scored.',players:records,teams:trade.teams.map((t,i)=>({name:t.name,savingsCents:sum(t)-sum(trade.teams[1-i])}))};
}
