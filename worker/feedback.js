export function validateFeedback(data){
 if(!data||!['prototype','decision'].includes(data.kind))throw Error('Invalid feedback type');
 if(typeof data.note!=='string'||data.note.length>2000)throw Error('Feedback must be under 2,000 characters');
 if(data.kind==='decision'&&(!['Agree','Disagree'].includes(data.choice)||typeof data.team!=='string'||data.team.length>80))throw Error('Invalid decision feedback');
 if(data.kind==='prototype'&&!data.note.trim())throw Error('Enter a note');
 const evaluation=data.evaluation??null;if(JSON.stringify(evaluation).length>25000)throw Error('Evaluation record too large');
 return {kind:data.kind,note:data.note.trim(),choice:data.kind==='decision'?data.choice:null,team:data.kind==='decision'?data.team:null,evaluation};
}
export async function saveFeedback(db,data){if(!db)throw Error('Shared feedback storage is unavailable');const f=validateFeedback(data);const id=crypto.randomUUID();await db.prepare('INSERT INTO feedback(id,created_at,kind,team,choice,note,evaluation) VALUES(?,?,?,?,?,?,?)').bind(id,new Date().toISOString(),f.kind,f.team,f.choice,f.note,JSON.stringify(f.evaluation)).run();return {id,status:'saved'}}
