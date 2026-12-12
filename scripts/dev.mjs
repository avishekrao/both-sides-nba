import {localDB} from './local-db.mjs';
const DB=localDB();
import {existsSync} from 'node:fs';
if(existsSync('.env.local'))process.loadEnvFile('.env.local');
import http from 'node:http';import app from '../worker/index.js';
const server=http.createServer(async(req,res)=>{try{let body='';for await(const chunk of req){body+=chunk;if(body.length>7500000){res.writeHead(413);res.end();return}}const request=new Request('http://127.0.0.1:4317'+req.url,{method:req.method,headers:req.headers,...(req.method!=='GET'&&req.method!=='HEAD'?{body}:{})});const result=await app.fetch(request,{...process.env,DB});res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()))}catch{res.writeHead(500);res.end('Server error')}});server.listen(4317,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4317'));
