import fs from 'node:fs';
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});
let source=fs.readFileSync('worker/index.js','utf8').replace("import {html} from './page.js';",fs.readFileSync('worker/page.js','utf8').replace('export const html','const html')).replace("import {validateTrade} from './core.js';",fs.readFileSync('worker/core.js','utf8').replaceAll('export ',''));
source=source.replace("import {guaranteedCommitment} from './salary.js';",fs.readFileSync('worker/salary.js','utf8').replaceAll('export ','' )).replace("import {salarySnapshot} from './salary-snapshot.js';",fs.readFileSync('worker/salary-snapshot.js','utf8').replace('export const','const'));
for(const [name,binding] of [['impact','tradeImpact'],['impact-snapshot','impactSnapshot']]) source=source.replace(`import {${binding}} from './${name}.js';`,fs.readFileSync(`worker/${name}.js`,'utf8').replaceAll('export ',''));
fs.writeFileSync('dist/server/index.js',source);fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
