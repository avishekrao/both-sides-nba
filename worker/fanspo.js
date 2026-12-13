export function fanspoTradeURL(value){
 let u;try{u=new URL(value)}catch{throw Error('Enter a valid Fanspo trade URL.')}
 const m=u.pathname.match(/^\/nba\/trades\/([A-Za-z0-9_-]{4,80})\/?$/)||u.pathname.match(/^\/communities\/[A-Za-z0-9_-]{1,80}\/trades\/([A-Za-z0-9_-]{4,80})(?:\/[A-Za-z0-9_-]{1,200})?\/?$/);
 if(u.protocol!=='https:'||!['fanspo.com','www.fanspo.com'].includes(u.hostname)||u.username||u.password||u.port||!m)throw Error('Use a Fanspo NBA trade link like https://fanspo.com/nba/trades/….');
 return {id:m[1],url:'https://fanspo.com/nba/trades/'+m[1]};
}
export function parseFanspoHTML(html,id){
 const m=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!m)throw Error('Fanspo did not provide readable trade details.');
 let a;try{a=JSON.parse(m[1]).props.pageProps.apolloState}catch{throw Error('Fanspo trade data is unavailable.')}
 const tr=a['nba_Trade:'+id];if(!tr||!Array.isArray(tr.teamsMeta)||(tr.teamsMeta.length<2||tr.teamsMeta.length>3))throw Error('This version supports two- or three-team trades.');
 const routes=[];
 const byId=new Map(tr.teamsMeta.map(t=>[String(t.teamId),{name:t.longName,players:[],picks:[]}]));
 if([...byId.values()].some(t=>typeof t.name!=='string'||!t.name.trim()))throw Error('Fanspo team details are incomplete.');
 for(const p of tr.players||[]){
  if(p.transactionType!=='trade'||p.teUsed||p.viaExceptionId||p.customSalary!=null||p.customYearsRemaining!=null||p.customAmountRemaining!=null||p.customYears!=null)throw Error('This trade uses an unsupported transaction, exception, or custom contract.');
  const from=byId.get(String(p.fromTeamId)),to=byId.get(String(p.toTeamId)),name=a[p.player?.__ref]?.fullName;
  if(!from||!to||from===to||typeof name!=='string'||!name)throw Error('Fanspo player routing is incomplete.');
  from.players.push(name);routes.push({from:from.name,to:to.name,kind:'players',name});
 }
 for(const p of tr.draftPicks||[]){
  const from=byId.get(String(p.fromTeamId)),to=byId.get(String(p.toTeamId)),d=a[p.draftPick?.__ref];
  if(!from||!to||from===to||!d||!Number.isInteger(d.year)||!Number.isInteger(d.round))throw Error('Fanspo pick details are incomplete.');
  const team=a['nba_TradeTeam:'+String(d.teamId)];
  const owner=team?.longName||team?.shortName||('team '+String(d.teamId));
  const terms=[p.protectionType,p.protectionRangeStart!=null?'from '+p.protectionRangeStart:null,p.protectionRangeEnd!=null?'through '+p.protectionRangeEnd:null,d.details,d.from,d.to].filter(Boolean);
  const name=d.year+' round '+d.round+' · '+owner+' · '+terms.join(' · ');from.picks.push(name);routes.push({from:from.name,to:to.name,kind:'picks',name});
 }
 const date=typeof tr.checkedAsOf==='string'?tr.checkedAsOf.slice(0,10):typeof tr.validatedAt==='string'?tr.validatedAt.slice(0,10):'';
 const capByTeam={};
 for(const meta of tr.teamsMeta){
  const raw=meta.problems?.find(p=>p.abbr==='FB'&&typeof p.description==='string')?.description;if(!raw||raw.length>20000)continue;
  try{const d=JSON.parse(raw);const keys=['cap','tax','apron','apronTwo','originalCapAllocation','originalTaxAllocation','originalApronAllocation'];if(!keys.every(k=>Number.isFinite(d[k])&&d[k]>=0)||!(d.cap>0&&d.tax>d.cap&&d.apron>d.tax&&d.apronTwo>d.apron))continue;capByTeam[meta.longName]={salaryCap:d.cap,taxThreshold:d.tax,firstApron:d.apron,secondApron:d.apronTwo,capSalary:d.originalCapAllocation,taxSalary:d.originalTaxAllocation,apronSalary:d.originalApronAllocation};}catch{}
 }
 return {teams:[...byId.values()],routes,capByTeam,date:/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'',legality:tr.isValid===true?'pass':tr.isValid===false?'fail':'unknown',season:tr.seasonId||'',note:'Imported from a public Fanspo trade. Confirm players, pick terms and Fanspo’s recorded validation; details and historical rules may be stale.'};
}
export async function importFanspo(value,fetcher=fetch){
 const {id,url}=fanspoTradeURL(value);
 let res;try{res=await fetcher(url,{headers:{'User-Agent':'BothSidesTradeLab/1.0'},redirect:'manual',signal:AbortSignal.timeout(15000)})}catch{throw Error('Fanspo could not load this trade. Check the link and try again, or upload a screenshot.')}
 if(!res.ok)throw Error('Fanspo could not load this trade. Try a public trade link or screenshot.');
 const length=Number(res.headers.get('content-length'));if(length>2000000)throw Error('Fanspo page is too large.');
 const body=await res.text();if(body.length>2000000)throw Error('Fanspo page is too large.');
 return {...parseFanspoHTML(body,id),sourceUrl:url};
}

// Never trust financial numbers or an edited trade sent by the browser. Reload
// the user's approved Fanspo URL and use only a recently dated exact match.
export async function currentTradeCap(trade,fetcher=fetch,now=new Date()){
 if(!trade.sourceUrl)return null;
 try{
  const imported=await importFanspo(trade.sourceUrl,fetcher);const today=now.toISOString().slice(0,10),age=(Date.parse(today)-Date.parse(imported.date))/86400000;
  if(!Number.isInteger(age)||age<0||age>1)return null;
  const compact=t=>t.teams.map(x=>({name:x.name,players:[...x.players].sort(),picks:[...x.picks].sort()})).sort((a,b)=>a.name.localeCompare(b.name));
  if(JSON.stringify(compact(imported))!==JSON.stringify(compact(trade)))return null;
  if(trade.teams.length===3){const routes=t=>(t.routes||[]).map(r=>[r.from,r.to,r.kind,r.name].join('\u0000')).sort();if(JSON.stringify(routes(imported))!==JSON.stringify(routes(trade)))return null}
  return {observedOn:imported.date,source:imported.sourceUrl,teams:imported.capByTeam};
 }catch{return null}
}
