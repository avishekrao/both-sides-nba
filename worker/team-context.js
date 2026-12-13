import {readSnapshot} from './data-refresh.js';
const teams={'Atlanta Hawks':'atl','Boston Celtics':'bos','Brooklyn Nets':'bkn','Charlotte Hornets':'cha','Chicago Bulls':'chi','Cleveland Cavaliers':'cle','Dallas Mavericks':'dal','Denver Nuggets':'den','Detroit Pistons':'det','Golden State Warriors':'gs','Houston Rockets':'hou','Indiana Pacers':'ind','LA Clippers':'lac','Los Angeles Clippers':'lac','Los Angeles Lakers':'lal','Memphis Grizzlies':'mem','Miami Heat':'mia','Milwaukee Bucks':'mil','Minnesota Timberwolves':'min','New Orleans Pelicans':'no','New York Knicks':'ny','Oklahoma City Thunder':'okc','Orlando Magic':'orl','Philadelphia 76ers':'phi','Phoenix Suns':'phx','Portland Trail Blazers':'por','Sacramento Kings':'sac','San Antonio Spurs':'sa','Toronto Raptors':'tor','Utah Jazz':'utah','Washington Wizards':'wsh'};
export async function teamContext(name,standings,db,fetcher=fetch,now=new Date()){
 const day=now.toISOString().slice(0,10),abbr=teams[name];
 const record=standings?.teams?.find(t=>t.name.toLowerCase()===name.toLowerCase());
 const context={record:record?{wins:record.wins,losses:record.losses,through:standings.through,observedOn:standings.observedOn,source:standings.source?.url||null}:null,roster:null,salaryCapSituation:null};
 if(!abbr)return context;
 const key='roster:'+abbr;let cached=null;try{cached=await readSnapshot(db,key)}catch{}
 if(cached?.observedOn===day&&Array.isArray(cached.players)){context.roster=cached;return context}
 const source='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/'+abbr+'/roster';
 try{const response=await fetcher(source,{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Roster unavailable');const data=await response.json();if(data.team?.displayName!==name&&!(name==='LA Clippers'&&data.team?.displayName==='Los Angeles Clippers')&&data.team?.abbreviation?.toLowerCase()!==abbr||!Array.isArray(data.athletes))throw Error('Roster response mismatch');const players=data.athletes.map(a=>({name:a.displayName,position:a.position?.abbreviation??null})).filter(p=>typeof p.name==='string'&&p.name.length<=80);if(players.length<5||players.length>30)throw Error('Incomplete roster');const roster={observedOn:day,source,players};context.roster=roster;if(db)try{await db.prepare('INSERT OR REPLACE INTO snapshots(id,payload,updated_at) VALUES(?,?,?)').bind(key,JSON.stringify(roster),now.toISOString()).run()}catch{}}catch{}
 return context;
}
