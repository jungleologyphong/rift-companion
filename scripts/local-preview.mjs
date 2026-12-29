import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { handleApi } from '../server/api.mjs';

mkdirSync('.sites-runtime', {recursive:true});
const sql = new DatabaseSync('.sites-runtime/rift-local.sqlite');
if (!sql.prepare('PRAGMA user_version').get().user_version) {
  sql.exec('BEGIN');
  sql.exec(readFileSync('drizzle/0000_harsh_photon.sql','utf8'));
  sql.exec('PRAGMA user_version=1; COMMIT');
}
// Match the D1 interface used by handleApi. Run batches synchronously within one transaction.
const DB = {
  prepare(query) {
    const statement = sql.prepare(query);
    return { bind(...args) {
      return {
        first: () => statement.get(...args) ?? null,
        all: () => ({results:statement.all(...args)}),
        run: () => statement.run(...args),
      };
    }};
  },
  batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = statements.map(s=>s.run());
      sql.exec('COMMIT');
      return results;
    } catch(error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  },
};
const env = {DB, RIOT_API_KEY:process.env.RIOT_API_KEY};
const root = await realpath('public');
const types = {html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',glb:'model/gltf-binary',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',woff2:'font/woff2'};
const ports = process.argv.length>2 ? process.argv.slice(2).map(Number) : [4198];
for(const port of ports) {
  const host = '127.0.0.1:'+port;
  createServer(async(req,res)=>{
    if(req.headers.host!==host || req.method!=='GET') return res.writeHead(403).end();
    res.setHeader('Cache-Control','no-store');
    try {
      const url = new URL(req.url,'http://'+host);
      if(url.pathname.startsWith('/api/')){
        const response = await handleApi(new Request(url),env);
        res.writeHead(response.status,Object.fromEntries(response.headers));
        return res.end(Buffer.from(await response.arrayBuffer()));
      }
      const file = await realpath(path.join(root,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname)));
      if(!file.startsWith(root+path.sep)) return res.writeHead(403).end();
      const data = await readFile(file);
      res.setHeader('Content-Type',types[path.extname(file).slice(1)]||'application/octet-stream');
      res.end(data);
    } catch(error) {
      res.writeHead(error.code==='ENOENT'?404:500).end();
    }
  }).listen(port,'127.0.0.1',()=>console.log('http://'+host));
}
