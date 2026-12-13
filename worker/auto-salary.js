import {received} from './routing.js';
import {guaranteedCommitment} from './salary.js';
import {playerDirectory} from './player-directory.js';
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
  const exercised=/\bexercised\b/i.test(note)&&!/\bunexercised\b|\bif\s+exercised\b|\bunless\s+exercised\b/i.test(note);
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
   if(guaranteed===null){const futureDraft=notes.filter(n=>typeof n==='string'&&n.includes(label)).map(n=>n.match(/\$([\d,]+)\s+guaranteed,\s*fully guaranteed on the day of the second round of the (20\d{2}) NBA Draft/i)).filter(Boolean).filter(m=>Number(m[2])>Number(asOf.slice(0,4)));if(futureDraft.length===1){const v=Number(futureDraft[0][1].replaceAll(',',''));if(Number.isSafeInteger(v)&&v>=0&&v<=y.baseSalary)guaranteed=v*100}}
  }
  // An explicitly non-guaranteed year is zero before its stated automatic
  // guarantee date. On or after that date, status must be verified separately.
  if(knownFlags&&y.nonGuaranteed&&!y.partiallyGuaranteed){
   const notesForYear=notes.filter(n=>typeof n==='string'&&n.includes(label));
   const futureDates=notesForYear.map(n=>n.match(/fully guaranteed\s+(?:on\s+)?(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i)).filter(Boolean);
   if(futureDates.length===1){const d=futureDates[0],yr=Number(d[3]),year=yr<100?2000+yr:yr,date=year+'-'+d[1].padStart(2,'0')+'-'+d[2].padStart(2,'0');if(date>asOf)guaranteed=0}
  }
  const deadline=note.match(/deadline\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
  let status=null;
  if(confirmed)status=true;
  else if(deadline){const yr=Number(deadline[3]);const year=yr<100?2000+yr:yr;const date=year+'-'+deadline[1].padStart(2,'0')+'-'+deadline[2].padStart(2,'0');if(date>=asOf)status=false}
  return {seasonStart:season,guaranteedCents:guaranteed,option,exercised:option==='team'?status:null,source};
 });
 return {...guaranteedCommitment(rows,seasonStart),source,notes};
}
function normalizedName(name){return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[\u2018\u2019']/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
export async function automaticSalary(trade,snapshot,fetcher=fetch,now=new Date()){
 const today=now.toISOString().slice(0,10);
 // The daily player snapshot may lag the UTC calendar date. Current contract
 // data is appropriate for a current evaluation, not an arbitrary old trade.
 const age=(Date.parse(today)-Date.parse(trade.date))/86400000;
 const snapshotAge=(Date.parse(today)-Date.parse(snapshot?.observedOn))/86400000;
 if(!Number.isInteger(age)||age<0||age>1||!Number.isInteger(snapshotAge)||snapshotAge<0||snapshotAge>7||!Array.isArray(snapshot?.players))return null;
 const names=trade.teams.flatMap(t=>t.players),matched=[];
 const playerIndex=[...snapshot.players,...playerDirectory.filter(p=>!snapshot.players.some(q=>String(q.id)===p.id))];
 for(const name of names){const exact=playerIndex.filter(p=>p.name.toLowerCase()===name.toLowerCase());const candidates=exact.length?exact:playerIndex.filter(p=>normalizedName(p.name)===normalizedName(name));const p=candidates.length===1?candidates[0]:null;matched.push(p&&/^\d+$/.test(String(p.id))?{...p,name}:{name,id:null,reason:candidates.length>1?'Player name matches multiple records':p?'Player record lacks a usable ID':'Player not found in the current player list'})}
 const records=await Promise.all(matched.map(async p=>{
  const source=p.id?'https://fanspo.com/nba/players/player/'+p.id+'/contract':null;
  const unavailable=reason=>({name:p.name,status:'unavailable',totalCents:null,source,missing:[{reason}]});
  if(!p.id)return unavailable(p.reason);
  try{const response=await fetcher(source,{redirect:'manual',signal:AbortSignal.timeout(12000)});if(!response.ok)return unavailable('Contract source returned HTTP '+response.status);const html=await response.text();if(html.length>2000000)return unavailable('Contract page was too large to process');try{return {name:p.name,...parseContract(html,p.id,Number(today.slice(0,4))-(Number(today.slice(5,7))<10?1:0),today)}}catch{return unavailable('Contract page could not be interpreted or verified')}}catch{return unavailable('Contract source could not be reached or timed out')}
 }));
 if(records.some(p=>!p||p.status!=='complete')){
  const players=records.map((p,i)=>p||{name:matched[i].name,status:'unavailable',totalCents:null,source:matched[i].id?'https://fanspo.com/nba/players/player/'+matched[i].id+'/contract':null});
  return {status:'partial',observedOn:today,policy:'Full current season and future guaranteed base salary; player-option exposure is included where known.',caveat:'Some guarantee amounts or option statuses could not be verified. Known amounts are shown; a team savings total is unavailable.',players,teams:trade.teams.map(t=>({name:t.name,savingsCents:null}))};
 }
 const byName=new Map(records.map(x=>[x.name.toLowerCase(),x.totalCents]));
 const sum=t=>t.players.reduce((s,n)=>s+byName.get(n.toLowerCase()),0);
 return {status:'automatic',observedOn:today,policy:'Full current season and future guaranteed base salary, including player-option exposure; excludes unexercised team options and incentives.',caveat:'Current Fanspo contract data may be newer than the player evidence date and may differ from other sources. Partial or non-guaranteed contracts require further verification and are not automatically scored.',players:records,teams:trade.teams.map((t,i)=>({name:t.name,savingsCents:sum(t)-sum({players:received(trade,i,'players')})}))};
}
