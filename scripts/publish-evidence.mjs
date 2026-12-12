import {refreshDaily} from '../worker/data-refresh.js';
import {writeFileSync,mkdirSync} from 'node:fs';
// Emulates the small subset of D1 used by the shared refresh logic.
const rows=new Map();
const db={prepare(sql){return {bind(...args){return {async run(){if(sql.startsWith('INSERT OR IGNORE'))return {meta:{changes:1}};return {meta:{changes:1}}},async first(){return null},sql,args}}}},async batch(statements){for(const s of statements)if(s.sql.startsWith('INSERT OR REPLACE INTO snapshots'))rows.set(s.args[0],JSON.parse(s.args[1]));}};
const result=await refreshDaily(db);
if(result.status!=='succeeded'||!rows.has('impact')||!rows.has('standings'))throw Error('Incomplete evidence refresh');
mkdirSync('data/published',{recursive:true});
writeFileSync('data/published/latest.json',JSON.stringify({version:1,observedOn:result.day,impact:rows.get('impact'),standings:rows.get('standings')})+'\n');
console.log(JSON.stringify(result));
