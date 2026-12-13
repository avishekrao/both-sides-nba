import {test} from 'node:test';
import assert from 'node:assert/strict';
import {teamContractEvidence} from '../worker/index.js';

test('contract evidence supplies relevant routed players, options, and missing details',()=>{
 const trade={teams:[{name:'A',players:['Alpha'],picks:[]},{name:'B',players:['Beta'],picks:[]},{name:'C',players:['Gamma'],picks:[]}],routes:[{from:'A',to:'B',kind:'players',name:'Alpha'},{from:'B',to:'C',kind:'players',name:'Beta'},{from:'C',to:'A',kind:'players',name:'Gamma'}]};
 const salary={status:'partial',observedOn:'2026-12-13',policy:'Guaranteed salary',players:[{name:'Alpha',status:'complete',totalCents:50000,knownSubtotalCents:50000,included:[{season:2027,amountCents:50000,playerOptionExposure:true}],notes:['Player option'],excluded:[],missing:[]},{name:'Beta',status:'complete',totalCents:10000},{name:'Gamma',status:'incomplete',totalCents:null,knownSubtotalCents:30000,missing:[{season:2028,reason:'Guarantee unknown'}]}]};
 const result=teamContractEvidence(trade,0,salary);
 assert.deepEqual(result.players.map(p=>p.name),['Alpha','Gamma']);
 assert.deepEqual(result.players[0].years,[{season:2027,guaranteedDollars:500,playerOptionExposure:true}]);
 assert.equal(result.players[1].totalDollars,null);
 assert.equal(result.players[1].knownSubtotalDollars,300);
 assert.equal(result.players[1].missing[0].reason,'Guarantee unknown');
 assert.equal(teamContractEvidence(trade,0,null),null);
});
