import test from 'node:test';import assert from 'node:assert/strict';
import {parseCSV,standingsFromCSV} from '../worker/data-refresh.js';
import {expectedPickValue} from '../worker/picks.js';
import {comparableTrade} from '../worker/history.js';
import {validateFeedback} from '../worker/feedback.js';
import {evaluateTrade} from '../worker/index.js';
const trade={confirmed:true,date:'2026-12-12',legality:'pass',teams:[{name:'Atlanta Hawks',players:['Asa Newell'],picks:[],strategy:'Stay balanced'},{name:'Milwaukee Bucks',players:['Ryan Rollins'],picks:[],strategy:'Stay balanced'}]};
test('CSV handles escaped quotes and commas',()=>assert.deepEqual(parseCSV('name,value\r\n"A, B",2\r\n"C""D",3\r\n'),[{name:'A, B',value:'2'},{name:'C"D',value:'3'}]));
test('standings use only completed regular season games and reject partial coverage',()=>{let csv='team_id,team_name,game_id,game_date,wl,season_type\n';for(let i=0;i<30;i++)csv+=`${i},Team ${i},${i},2026-12-11,W,regular-season\n`;csv+='0,Team 0,next,2026-12-13,L,regular-season\n';const s=standingsFromCSV(csv,'2026-12-12',{});assert.equal(s.teams[0].wins,1);assert.equal(s.teams[0].losses,0);assert.throws(()=>standingsFromCSV('a,b\n1,2','2026-12-12',{}));});
test('protected pick paths price both conveyance and extinguishment',()=>{const value=expectedPickValue({source:'curve',probabilitySource:'forecast',paths:[{probability:.6,value:10,yearsAway:1},{probability:.4,value:0,yearsAway:2}],discountRate:.1});assert.ok(Math.abs(value.value-6/1.1)<1e-8);assert.throws(()=>expectedPickValue({source:'curve',probabilitySource:'forecast',paths:[{probability:.5,value:10,yearsAway:1}]}));});
test('historical comparison excludes trades after the proposal',()=>assert.equal(comparableTrade({...trade,date:'2024-08-01'}),null));
test('feedback validates text length and explicit vote',()=>{assert.throws(()=>validateFeedback({kind:'decision',note:'',team:'Atlanta Hawks',choice:'Maybe'}));assert.throws(()=>validateFeedback({kind:'prototype',note:'x'.repeat(2001)}));});
test('AI switch prevents requests even with a key',async()=>{const r=await evaluateTrade(trade,{OPENAI_API_KEY:'not-a-real-key',OPENAI_MODEL:'gpt-6.1-terra',AI_ENABLED:'false'});assert.equal(r.status,'blocked');assert.equal(r.picks.teams[0].delta,0);assert.equal(r.potential.players.length,2);assert.ok(r.comparable);});
test('two real adapter calls remain isolated with mocked transport',async()=>{const original=globalThis.fetch;const inputs=[];globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);inputs.push(JSON.parse(body.input));return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({accept:inputs.length===1,explanation:'The evidence supports this decision.'})}]}]})};try{const r=await evaluateTrade(trade,{OPENAI_API_KEY:'test',OPENAI_MODEL:'test',AI_ENABLED:'true'});assert.equal(r.status,'ready');assert.equal(r.verdict,'Trade fails');assert.equal(inputs.length,2);assert.notEqual(inputs[0].team,inputs[1].team);assert.ok(inputs.every(x=>!('decisions' in x)));}finally{globalThis.fetch=original}});
test('historical matching uses pre-trade player quality when available',()=>{
 const trade={date:'2026-12-12',teams:[{name:'A',players:['Alice'],picks:[]},{name:'B',players:['Bob'],picks:[]}]};
 const history=[
  {id:'wrong-quality',date:'2025-02-01',title:'Wrong',teams:[{players:['X'],picks:[]},{players:['Y'],picks:[]}],comparisonImpact:[[{rating:7}],[{rating:-6}]]},
  {id:'close-quality',date:'2025-01-01',title:'Close',teams:[{players:['Z'],picks:[]},{players:['W'],picks:[]}],comparisonImpact:[[{rating:1.1}],[{rating:-0.8}]]}
 ];
 const current={players:[{id:'1',value:1,asOf:'2026-12-10'},{id:'2',value:-1,asOf:'2026-12-10'}],identity:[{id:'1',name:'Alice'},{id:'2',name:'Bob'}]};
 const result=comparableTrade(trade,history,current);assert.equal(result.id,'close-quality');assert.equal(result.method,'impact-and-assets');
 const future={...current,players:current.players.map(p=>({...p,asOf:'2026-12-13'}))};assert.equal(comparableTrade(trade,history,future).method,'assets-only');
});
