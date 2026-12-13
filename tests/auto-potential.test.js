import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectionEvidence} from '../worker/auto-potential.js';
const trade={date:'2026-12-12',teams:[{name:'A',players:['José Smith']},{name:'B',players:['B Player']}]};
const snapshot={asOf:'2026-11-25',players:[{name:'Jose Smith',value:2,asOf:'2026-11-25'},{name:'B Player',value:5,asOf:'2026-11-25'}]};
test('sourced five-year projection compares both teams and respects observation dates',()=>{
 const result=projectionEvidence(trade,snapshot);assert.equal(result.teams[0].delta,3);assert.equal(result.teams[1].delta,-3);assert.match(result.note,/not a guaranteed/);
 assert.equal(projectionEvidence({...trade,date:'2026-11-01'},snapshot),null);
 assert.equal(projectionEvidence(trade,{...snapshot,players:[...snapshot.players,snapshot.players[0]]}),null);
});
