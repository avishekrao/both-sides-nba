// Two-team trades imply the recipient; three-team trades require explicit routing.
export function received(trade,index,kind){
 if(trade.teams.length===2)return trade.teams[1-index][kind];
 const name=trade.teams[index].name;
 return trade.routes.filter(r=>r.to===name&&r.kind===kind).map(r=>r.name);
}
