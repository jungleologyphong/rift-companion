import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { DAY, wilsonLower, windowScore, championScore, aggregateMatches, compareLeaderboard } from '../server/ranking.mjs';
const now=Date.UTC(2026,9,23,12);
const sample=(games=80,wins=48)=>({games,wins,kills:games*6,deaths:games*3,assists:games*8,lastPlayed:now,recent:{games:20,wins:12,kills:120,deaths:60,assists:160}});
test('Wilson penalizes small samples and stays finite at extremes',()=>{
  assert.ok(wilsonLower(80,100)>wilsonLower(8,10));
  assert.equal(wilsonLower(0,0),0);assert.equal(wilsonLower(0,100),0);
  assert.ok(wilsonLower(100,100)<1);assert.ok(wilsonLower(100,100)>0.95);
  assert.ok(windowScore({...sample(),deaths:0})<=1000);
});
test('eligibility boundaries and penalties follow the published formula',()=>{
  assert.equal(championScore(sample(19),now).eligible,false);
  assert.equal(championScore(sample(20,12),now).eligible,true);
  assert.equal(championScore({...sample(),recent:{games:0}},now).eligible,false);
  assert.equal(championScore({...sample(),lastPlayed:now-31*DAY},now).eligible,false);
  const p=championScore({...sample(),recent:{...sample().recent,games:3}},now);
  assert.equal(p.recentPenalty,.25);
  const normal=championScore(sample(),now);
  assert.equal(normal.reliability,1);assert.equal(normal.activity,1);
  assert.equal(championScore({...sample(),lastPlayed:now-30*DAY},now).activity,.5);
  assert.equal(championScore(sample(40,24),now).reliability,.5);
  assert.equal(normal.score,Number((.75*normal.base90+.25*normal.base30).toFixed(3)));
});
test('only observed Solo/Duo, 5+ minute, 90-day matches enter the score',()=>{
  const row={queue:420,started_at:now-DAY,duration:1800,win:1,kills:8,deaths:2,assists:10};
  const s=aggregateMatches([row,{...row,queue:440},{...row,duration:299},{...row,started_at:now-91*DAY},{...row,started_at:now+DAY},{...row,started_at:now-40*DAY}],now);
  assert.equal(s.games,2);assert.equal(s.recent.games,1);assert.equal(s.wins,2);assert.equal(s.kills,16);
});
test('tie breaks are deterministic and mastery is independent of performance',()=>{
  const base={points:100,ranking:{score:10},stats:{games:80,lastPlayed:now}};
  const a={...base,playerKey:'vn2:a'},b={...base,playerKey:'vn2:b'};
  assert.ok(compareLeaderboard(a,b)<0);
  assert.ok(compareLeaderboard({...a,points:999}, {...b,ranking:{score:100}},'mastery')<0);
});
test('browser demo and API use identical formula code',async()=>{
  assert.equal(await fs.readFile(new URL('../server/ranking.mjs',import.meta.url),'utf8'),await fs.readFile(new URL('../public/ranking.mjs',import.meta.url),'utf8'));
});
