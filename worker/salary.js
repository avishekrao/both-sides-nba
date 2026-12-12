// Amounts are integer cents. Unknown is distinct from zero.
export function guaranteedCommitment(rows,currentSeason){
 if(!Number.isInteger(currentSeason)||!Array.isArray(rows))throw Error('Invalid contract inputs');
 let total=0;const missing=[],included=[],excluded=[];const seen=new Set();
 for(const row of rows){
  if(!Number.isInteger(row.seasonStart))throw Error('Invalid contract season');
  if(seen.has(row.seasonStart))throw Error('Duplicate contract season');seen.add(row.seasonStart);
  if(row.seasonStart<currentSeason)continue;
  if(![null,'team','player'].includes(row.option))throw Error('Invalid option type');
  if(row.option==='team'&&row.exercised===false){excluded.push({season:row.seasonStart,reason:'Unexercised team option'});continue;}
  if(row.option==='team'&&row.exercised!==true){missing.push({season:row.seasonStart,reason:'Team-option exercise status unknown'});continue;}
  if(!Number.isSafeInteger(row.guaranteedCents)||row.guaranteedCents<0){missing.push({season:row.seasonStart,reason:'Guaranteed amount unknown or invalid'});continue;}
  if(!row.source){missing.push({season:row.seasonStart,reason:'Guarantee source missing'});continue;}
  if(row.earnedIncentivesCents!==undefined&&(!Number.isSafeInteger(row.earnedIncentivesCents)||row.earnedIncentivesCents<0))throw Error('Invalid earned incentive amount');
  const amount=row.guaranteedCents+(row.earnedIncentivesCents||0);
  total+=amount;if(!Number.isSafeInteger(total))throw Error('Amount exceeds supported range');
  included.push({season:row.seasonStart,amountCents:amount,playerOptionExposure:row.option==='player',source:row.source});
 }
 if(!rows.some(r=>r.seasonStart>=currentSeason))missing.push({reason:'No current or future contract coverage supplied'});
 return {status:missing.length?'incomplete':'complete',totalCents:missing.length?null:total,knownSubtotalCents:total,included,excluded,missing};
}
