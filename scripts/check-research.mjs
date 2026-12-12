import fs from 'node:fs';import assert from 'node:assert/strict';
const s=JSON.parse(fs.readFileSync('data/research/hawks-bucks-2026-12-12.json','utf8'));
assert.equal(s.productionReady,false);
for(const p of s.players){assert.equal(p.contract.remainingUnpaidGuaranteedUsd,null);const total=p.contract.annualRows.reduce((sum,row)=>sum+row.reportedGuaranteedUsd,0);assert.equal(total,p.contract.fullSeasonObligationScenarioUsd);assert.ok(p.potential.source.startsWith('https://'));}
const [rollins,newell]=s.players;
console.log(JSON.stringify({status:'research_only',observedOn:s.observedOn,potentialDeltaAtlanta:Math.round((rollins.potential.value-newell.potential.value)*10)/10,fullSeasonSalaryScenario:{atlantaSavingsUsd:newell.contract.fullSeasonObligationScenarioUsd-rollins.contract.fullSeasonObligationScenarioUsd,milwaukeeSavingsUsd:rollins.contract.fullSeasonObligationScenarioUsd-newell.contract.fullSeasonObligationScenarioUsd},remainingUnpaidSavingsUsd:null,blockers:s.blockers},null,2));
