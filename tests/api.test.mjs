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

test('timeline validates region, compacts Riot frames and caches objectives and kills',async()=>{
  const {db}=database(),env={DB:db,RIOT_API_KEY:'test'};
  let calls=0;
  const fetcher=async url=>{
    calls++;
    assert.equal(url,'https://sea.api.riotgames.com/lol/match/v5/matches/VN2_12/timeline');
    return Response.json({info:{frames:[{events:[
      {type:'ELITE_MONSTER_KILL',monsterType:'BARON_NASHOR',timestamp:1500000,killerTeamId:100},
      {type:'CHAMPION_KILL',timestamp:100500,killerId:3,victimId:6,position:{x:300,y:700},assistingParticipantIds:[1]},
      {type:'ITEM_PURCHASED',timestamp:1000},
      {type:'ELITE_MONSTER_KILL',monsterType:'DRAGON',timestamp:390000}
    ]}]}});
  };
  const get=id=>handleApi(request('timeline?region=vn2&id='+id),env,{fetcher});
  assert.equal((await get('KR_12')).status,400);
  for(let i=0;i<2;i++){
    const {events}=await (await get('VN2_12')).json();
    assert.deepEqual(events.map(e=>e.kind),['kill','dragon','baron']);
    assert.deepEqual(events[0],{kind:'kill',time:100,killer:3,victim:6,x:300,y:700,assists:[1]});
    assert.equal(events[2].team,100);
  }
  assert.equal(calls,1);
});

test('server ladder sorts by LP, pages before fetching names and validates queues',async()=>{
  const {db}=database(),env={DB:db,RIOT_API_KEY:'test'};
  const calls=[];
  const fetcher=async url=>{
    calls.push(url);
    if(url.includes('challengerleagues'))return Response.json({entries:Array.from({length:11},(_,i)=>({puuid:uid+i,leaguePoints:i,wins:4,losses:1}))});
    return Response.json({gameName:'Test',tagLine:'VN2'});
  };
  const get=query=>handleApi(request('ladder?region=vn2&'+query),env,{fetcher});
  assert.equal((await get('queue=other')).status,400);
  const data=await (await get('page=1&queue=RANKED_FLEX_SR')).json();
  assert.equal(data.total,11);
  assert.deepEqual(data.rows,[{position:11,gameName:'Test',tagLine:'VN2',leaguePoints:0,wins:4,losses:1}]);
  assert.deepEqual(calls,['https://vn2.api.riotgames.com/lol/league/v4/challengerleagues/by-queue/RANKED_FLEX_SR','https://asia.api.riotgames.com/riot/account/v1/accounts/by-puuid/'+uid+'0']);
});

test('tiers group minor versions by lane, ignore remakes, short games and non-solo games',async()=>{
  const {db,sql}=database();
  function insert(id,version,changes={}){
    const m={version,queue:420,duration:1400,participants:[{championId:34,role:'MIDDLE',win:true},{championId:34,role:'UTILITY',win:false}],...changes};
    sql.prepare('INSERT INTO matches (match_id,platform,payload_json,updated_at) VALUES (?,?,?,?)').run('VN2_'+id,'vn2',JSON.stringify(m),now);
  }
  insert(1,'16.9.2');insert(2,'16.10.1');insert(3,'16.10.2');
  insert(4,'16.10.1',{queue:440});insert(5,'16.10.1',{duration:200});
  insert(6,'16.10.1',{participants:[{championId:34,role:'MIDDLE',win:true,remake:true}]});
  const res=await handleApi(request('tiers'),{DB:db});
  assert.equal(res.status,200);
  const {patches}=await res.json();
  assert.deepEqual(patches.map(p=>p.patch),['16.10','16.9']);
  assert.deepEqual(patches[0].rows.sort((a,b)=>a.role.localeCompare(b.role)),[
    {champion:34,role:'mid',games:2,wins:2},{champion:34,role:'support',games:2,wins:0}
  ]);
});

test('meta keeps last complete patch while upstream is unavailable, retries after five minutes',async()=>{
  const {db,sql}=database();
  const previous={patch:'16.24',lists:{all:{rows:[]}}};
  sql.prepare('INSERT INTO api_cache VALUES (?,?,?)').run('meta:latest:v1',JSON.stringify(previous),now-1);
  let calls=0;
  const fetcher=async()=>{calls++;return new Response('',{status:503});};
  for(const time of [now,now+5000,now+301000]){
    const res=await handleApi(request('meta'),{DB:db},{fetcher,now:()=>time});
    assert.deepEqual(await res.json(),previous);
  }
  assert.equal(calls,2);
});

test('LoLalytics board preserves rank, decodes lanes, validates region and caches results',async()=>{
  const {db}=database();
  const objs=['ahri_all_ranked_list_emerald_plus_16.24_vn__all',1,'Test#VN2','vn',62.5,80,'master','i',{middle:'9',top:'a'},70,10,['1','2','3','4','5','6','7','8'],['b']];
  let calls=0;
  const fetcher=async url=>{
    calls++;
    assert.equal(url,'https://lolalytics.com/lol/ahri/leaderboard/?region=vn');
    return new Response('<script type="qwik/json">'+JSON.stringify({objs})+'</script>');
  };
  const get=q=>handleApi(request('champion-board?'+q),{DB:db},{fetcher,now:()=>now});
  for(const q of ['champion=../invalid','champion=ahri&region=unknown'])assert.equal((await get(q)).status,400);
  for(let i=0;i<2;i++){
    const response=await get('champion=ahri&region=vn2');
    const data=await response.json();
    assert.deepEqual(data.rows,[{position:1,riotId:'Test#VN2',platform:'vn2',rate:62.5,games:80,tier:'MASTER',division:'I',lanes:{top:10,middle:70}}]);
  }
  assert.equal(calls,1);
});

test('upstream fetches use Cloudflare-compatible redirect manual and reject 3xx responses',async()=>{
  const {db}=database();
  let riotOpts,boardOpts;
  const riot=new RiotClient({DB:db,RIOT_API_KEY:'secret'},async(_,opts)=>{riotOpts=opts;return new Response('',{status:302,headers:{Location:'https://evil.test'}});},()=>now);
  await assert.rejects(()=>riot.get('kr','/test'),e=>e.status===502&&e.code==='RIOT_UNAVAILABLE');
  assert.equal(riotOpts.redirect,'manual');
  const board=await handleApi(request('champion-board?champion=ahri&region=vn2'),{DB:db},{fetcher:async(_,opts)=>{boardOpts=opts;return new Response('',{status:302,headers:{Location:'https://evil.test'}});},now:()=>now});
  assert.equal(board.status,502);
  assert.equal(boardOpts.redirect,'manual');
});
