import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleApi, normalizeMatch } from '../server/api.mjs';
import { RiotClient, riotId, platform, takeBudget } from '../server/riot.mjs';
const now=Date.UTC(2026,9,23,12),uid='test_puuid_abcdefghijklmnopqrstuvwxyz_123456789';
function database(){
  const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync(new URL('../drizzle/0000_harsh_photon.sql',import.meta.url),'utf8'));
  const db={prepare(query){let values=[];return {bind(...v){values=v;return this;},async first(){return sql.prepare(query).get(...values)||null;},async all(){return {results:sql.prepare(query).all(...values)};},async run(){return sql.prepare(query).run(...values);}};},async batch(statements){sql.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
  return {db,sql};
}
function fixture(id=1){return {metadata:{matchId:`VN2_${id}`},info:{queueId:420,gameDuration:1800,gameStartTimestamp:now-id*3600000,gameMode:'CLASSIC',gameVersion:'16.21.1',teams:[{teamId:100,win:true,objectives:{}},{teamId:200,win:false,objectives:{}}],participants:Array.from({length:10},(_,i)=>({puuid:i===0?uid:`participant_${i}`,riotIdGameName:i===0?'Test Player':`Player ${i}`,riotIdTagline:'VN2',championId:i===0?34:103,championName:i===0?'Anivia':'Ahri',teamId:i<5?100:200,win:i<5,kills:8,deaths:3,assists:10,teamPosition:'MIDDLE',totalMinionsKilled:180,neutralMinionsKilled:10,item0:3089,summoner1Id:4,summoner2Id:14,champLevel:16}))}};}
function fakeRiot(calls){return async(url,options)=>{
  calls.push({url,headers:options.headers});const u=new URL(url);
  if(u.pathname.includes('/by-riot-id/'))return Response.json({puuid:uid,gameName:'Test Player',tagLine:'VN2'});
  if(u.pathname.includes('/summoner/v4/'))return Response.json({summonerLevel:101,profileIconId:5});
  if(u.pathname.includes('/league/v4/'))return Response.json([{queueType:'RANKED_SOLO_5x5',tier:'DIAMOND',rank:'II',leaguePoints:30,wins:100,losses:60}]);
  if(u.pathname.includes('/champion-masteries/'))return Response.json([{championId:34,championPoints:123456,championLevel:25,lastPlayTime:now}]);
  if(u.pathname.endsWith('/ids')){const start=Number(u.searchParams.get('start'));return Response.json(Array.from({length:10},(_,i)=>`VN2_${start+i+1}`));}
  if(u.pathname.includes('/lol/match/v5/matches/'))return Response.json(fixture(Number(u.pathname.split('_').at(-1))));
  throw new Error(`Unexpected mock URL ${url}`);
};}
const request=(path)=>new Request(`https://rift.test/api/${path}`);
test('Riot ID, platform and match normalization validate inputs',()=>{
  assert.deepEqual(riotId('  Test Player#VN2 '),{name:'Test Player',tag:'VN2'});
  assert.throws(()=>riotId('Test Player'));assert.throws(()=>riotId('A/B#VN2'));assert.throws(()=>riotId('a#b#c'));assert.throws(()=>platform('evil.test'));
  const m=normalizeMatch(fixture(),'vn2');assert.equal(m.participants.length,10);assert.equal(m.participants[0].cs,190);assert.equal(m.duration,1800);
});
test('status never reveals key; missing key gives an explicit configuration error',async()=>{
  const {db}=database();const r=await handleApi(request('status'),{DB:db,RIOT_API_KEY:'private-secret'});const text=await r.text();assert.doesNotMatch(text,/private-secret/);assert.equal(JSON.parse(text).configured,true);
  const missing=await handleApi(request('player?riotId=Test%20Player%23VN2&region=vn2'),{DB:db},{now:()=>now});assert.equal(missing.status,503);assert.equal((await missing.json()).error.code,'RIOT_NOT_CONFIGURED');
});
test('profile, history, deduplication, match detail and leaderboard work against SQL',async()=>{
  const {db,sql}=database(),calls=[],env={DB:db,RIOT_API_KEY:'private-secret'};let clock=now;
  const opts={fetcher:fakeRiot(calls),now:()=>clock};
  let r=await handleApi(request('player?riotId=Test%20Player%23VN2&region=vn2'),env,opts);assert.equal(r.status,200);const p=await r.json();assert.equal(p.masteries[0].points,123456);assert.doesNotMatch(JSON.stringify(p),/private-secret/);
  assert.match(calls[0].url,/asia\.api\.riotgames\.com/);assert.equal(calls[0].headers['X-Riot-Token'],'private-secret');
  clock+=2000;
  for(const start of [0,10,0]){clock+=2000;r=await handleApi(request(`history?region=vn2&puuid=${uid}&start=${start}&queue=420`),env,opts);assert.equal(r.status,200);const h=await r.json();assert.equal(h.failures.length,0);assert.equal(h.games.length,10);}
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM player_matches').get().n,20);
  const before=calls.length;r=await handleApi(request('match?region=vn2&id=VN2_1'),env,opts);assert.equal((await r.json()).match.participants.length,10);assert.equal(calls.length,before);
  r=await handleApi(request('rankings?champion=34&region=vn2&metric=performance'),env,opts);const board=await r.json();assert.equal(board.total,1);assert.equal(board.rows[0].stats.games,20);assert.equal(board.rows[0].ranking.eligible,true);assert.ok(board.rows[0].ranking.score>0);
  r=await handleApi(request('rankings?champion=34&region=all&metric=mastery'),env,opts);assert.equal((await r.json()).rows[0].points,123456);
  r=await handleApi(request('match?region=kr&id=VN2_1'),env,opts);assert.equal(r.status,400);
  r=await handleApi(request('history?region=vn2&puuid=bad&start=-1'),env,opts);assert.equal(r.status,400);
});
test('cache avoids repeat upstream calls and 429 propagates retry cooldown',async()=>{
  const {db}=database();let count=0;
  const c=new RiotClient({DB:db,RIOT_API_KEY:'secret'},async()=>{count++;return Response.json({ok:true});},()=>now);
  await c.get('vn2','/test');await c.get('vn2','/test');assert.equal(count,1);
  const rate=new RiotClient({DB:db,RIOT_API_KEY:'secret'},async()=>new Response('',{status:429,headers:{'Retry-After':'42'}}),()=>now);
  await assert.rejects(()=>rate.get('vn2','/rate'),e=>e.status===429&&e.retryAfter===42);
  await assert.rejects(()=>rate.get('kr','/other'),e=>e.status===429&&e.retryAfter===42);
  await assert.rejects(()=>takeBudget(db,'test',1,60,now).then(()=>takeBudget(db,'test',1,60,now)),e=>e.status===429);
});
