import {readFile,writeFile,rename} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import { lanes, parseTable } from '../server/meta.mjs';
const versions=process.argv.slice(2);
if(!versions.length||versions.some(v=>!/^\d+\.\d+$/.test(v)))throw Error('Supply patch numbers, newest first');
const patches=[];
for(const patch of versions){
  const lists={};
  for(const [lane,role] of Object.entries(lanes)){
    const query=lane==='all'?'':`lane=${lane}&`;
    const url=`https://lolalytics.com/lol/tierlist/?${query}patch=${patch}`;
    const html=process.env.TIER_HTML_DIR
      ?await readFile(`${process.env.TIER_HTML_DIR}/rift-${patch}-${lane}`,'utf8')
      :execFileSync('curl',['-fsSL','--max-time','25',url],{encoding:'utf8',maxBuffer:3000000});
    const rows=parseTable(html,lane,patch);
    lists[role]={url,rows};
  }
  patches.push({patch,lists});
  console.log(patch,Object.values(lists).map(l=>l.rows.length));
}
const target='public/assets/meta-tiers.json';
await writeFile(target+'.tmp',JSON.stringify({fetchedAt:new Date().toISOString(),patches}));
await rename(target+'.tmp',target);
