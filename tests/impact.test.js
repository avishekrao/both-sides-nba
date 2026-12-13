import test from 'node:test';
import assert from 'node:assert/strict';
import {blendImpact,tradeImpact} from '../worker/impact.js';
import {impactSnapshot} from '../worker/impact-snapshot.js';
test('weights minutes with current season double, not a fixed two-thirds split',()=>{
 assert.equal(blendImpact({bpm:4,minutes:100},{bpm:1,minutes:1000}).value,1.5);
});
test('no minutes stays missing, a rookie uses available evidence with a warning',()=>{
 assert.equal(blendImpact(null,null).value,null);
 const p=blendImpact({bpm:2,minutes:55},null);assert.equal(p.value,2);assert.equal(p.smallSample,true);assert.ok(p.note);
 assert.throws(()=>blendImpact({bpm:NaN,minutes:50},null));
});
test('sample evidence is date scoped and reverses correctly for the two teams',()=>{
 const trade={date:impactSnapshot.observedOn,teams:[{name:'Atlanta Hawks',players:['Asa Newell']},{name:'Milwaukee Bucks',players:['Ryan Rollins']}]};
 const result=tradeImpact(trade,impactSnapshot);assert.equal(result.status,'snapshot');assert.ok(result.teams[0].delta>0);assert.equal(result.teams[0].delta,-result.teams[1].delta);
 assert.equal(tradeImpact({...trade,date:'2020-01-01'},impactSnapshot),null);
 trade.teams[0].players=['Unknown'];assert.equal(tradeImpact(trade,impactSnapshot).status,'incomplete');assert.deepEqual(tradeImpact(trade,impactSnapshot).teams,[]);
});

test('unavailable impact explains absence without assuming zero minutes',()=>{const t={date:'2026-12-12',teams:[{name:'A',players:['Thomas Sorber']},{name:'B',players:['Unknown Player']}]};const s={observedOn:'2026-12-12',players:[]};const r=tradeImpact(t,s);assert.match(r.players[0].note,/no NBA regular-season debut/i);assert.ok(r.players[0].noteSource);assert.match(r.players[1].note,/reason is not verified/);assert.equal(r.players[1].value,null)});
