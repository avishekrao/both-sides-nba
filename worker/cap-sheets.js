import {readSnapshot} from './data-refresh.js';
const source='https://fanspo.com/nba/cap-sheets';
export function parseCapSheets(html,day){
 const match=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);if(!match)throw Error('Cap sheet data unavailable');
 const a=JSON.parse(match[1]).props.pageProps.apolloState;
 const year=Number(day.slice(0,4))-(Number(day.slice(5,7))<7?1:0),season=year+'-'+(year+1);
 const profiles=Object.entries(a).filter(([key,p])=>key.startsWith('nba_TeamInfo:')&&p.seasonId===season&&p.salaryCap?.__ref).map(([,p])=>p);
 const teams={};
 for(const p of profiles){const c=a[p.salaryCap.__ref];if(typeof p.longName!=='string'||!c||teams[p.longName])throw Error('Invalid cap sheet team');const keys=['totalCap','cap','tax','apron','apronTwo','luxuryTaxSpace','luxuryTaxApronSpace','luxuryTaxApronTwoSpace'];if(!keys.every(k=>Number.isFinite(c[k]))||!(c.cap>0&&c.tax>c.cap&&c.apron>c.tax&&c.apronTwo>c.apron))throw Error('Incomplete cap sheet');teams[p.longName]={payroll:c.totalCap,salaryCap:c.cap,taxThreshold:c.tax,firstApron:c.apron,secondApron:c.apronTwo,taxRoom:c.luxuryTaxSpace,firstApronRoom:c.luxuryTaxApronSpace,secondApronRoom:c.luxuryTaxApronTwoSpace};}
 if(Object.keys(teams).length!==30)throw Error('Incomplete league cap sheet');return {observedOn:day,season,source,teams};
}
export async function currentCapSheets(db,fetcher=fetch,now=new Date()){
 const day=now.toISOString().slice(0,10);let cached=null;try{cached=await readSnapshot(db,'fanspoCapSheets')}catch{}
 if(cached?.observedOn===day&&Object.keys(cached.teams||{}).length===30)return cached;
 try{const res=await fetcher(source,{redirect:'manual',signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Cap sheet request failed');const html=await res.text();if(html.length>2000000)throw Error('Cap sheet too large');const result=parseCapSheets(html,day);if(db)try{await db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind('fanspoCapSheets',JSON.stringify(result),now.toISOString()).run()}catch{}return result}catch{return null}
}
