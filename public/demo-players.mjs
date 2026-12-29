import { aggregateMatches, championScore, compareLeaderboard, DAY } from './ranking.mjs';
export const DEMO_NAMES=['Frost Scholar','Rift Explorer','Crystal Wings','Winter Lantern','Blue Phoenix','Silent Glacier','Midnight Egg','Northwind','Icebound Sage','Snow Blossom','Frozen River','Dawn Feather'];
const hash=s=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,11);
export function demoPlayer(name='Frost Scholar',championId=34){
  name=String(name).split('#')[0];if(!DEMO_NAMES.includes(name))name='Frost Scholar';
  const n=hash(name),i=DEMO_NAMES.indexOf(name);
  return {playerKey:`demo:${name}`,platform:'demo',puuid:`demo-player-${i}`,gameName:name,tagLine:'RIFT',level:160+i*23,icon:1,
    rank:[{queueType:'RANKED_SOLO_5x5',tier:['MASTER','DIAMOND','GRANDMASTER','CHALLENGER'][i%4],rank:i%4?'I':'',leaguePoints:100+i*71,wins:140+i*9,losses:100+i*5},{queueType:'RANKED_FLEX_SR',tier:'EMERALD',rank:'II',leaguePoints:56,wins:32,losses:24}],
    masteries:[{championId:Number(championId),points:400000+n%2500000,level:18+i*3,lastPlayed:Date.now()-i*3600000},...([103,99,157,222].filter(id=>id!==Number(championId)).map((id,j)=>({championId:id,points:40000+(n%(100000*(j+1))),level:8+j,lastPlayed:Date.now()-j*DAY})))],source:'demo',updatedAt:Date.now()};
}
export function demoBoard(championId,metric='performance',now=Date.now()){
  const rows=DEMO_NAMES.map((name,i)=>{
    const p=demoPlayer(name,championId),h=hash(name),n=35+h%180;
    const matches=Array.from({length:n},(_,j)=>({queue:420,started_at:now-(j%85)*DAY-i*3600000,duration:1800,win:(j*7+i)%20<12+(i%3)?1:0,kills:5+(j+i)%8,deaths:2+(j%5),assists:7+(j+i)%9}));
    const stats=aggregateMatches(matches,now);
    return {...p,profile:{icon:p.icon,level:p.level},points:p.masteries[0].points,masteryLevel:p.masteries[0].level,stats,ranking:championScore(stats,now)};
  }).filter(p=>metric==='mastery'||p.ranking.eligible).sort((a,b)=>compareLeaderboard(a,b,metric)).map((x,i)=>({...x,position:i+1}));
  return {rows,total:rows.length,candidates:DEMO_NAMES.length,page:0,hasMore:false,championId,metric,computedAt:now,scope:'demo',source:'demo'};
}
export function demoMatch(id='DEMO_1000',championId=34){
  const i=Number(id.split('_')[1])||1000,now=Date.now();
  const ids=[Number(championId),64,86,222,412,157,99,202,89,120];
  const participants=ids.map((championId,j)=>({puuid:`demo-player-${j}`,gameName:DEMO_NAMES[j],tagLine:'RIFT',championId,teamId:j<5?100:200,win:(i%3!==0)===(j<5),kills:3+(i+j*3)%12,deaths:2+(i+j)%7,assists:5+(i+j*2)%16,
    role:['MIDDLE','JUNGLE','TOP','BOTTOM','UTILITY'][j%5],cs:140+j*11,damage:12000+j*2300+(i%9)*100,gold:10000+j*400,vision:12+j*4,level:16,damageTaken:15000+j*2000,
    items:j%2?[3006,6672,3031,3085,3036,3072,3363]:[3020,6655,4645,3089,3135,3157,3364],spells:[4,14],perks:null,wardsPlaced:8+j,wardsKilled:2+j%3,doubleKills:j%2,tripleKills:0,quadraKills:0,pentaKills:0,remake:false,totalHeal:1000+j*500}));
  return {id,platform:'demo',source:'demo',queue:420,mode:'CLASSIC',version:'16.21.1',startedAt:now-(i-999)*3*3600000,duration:1840+i%400,
    teams:[100,200].map((teamId,j)=>({id:teamId,win:participants[j*5].win,objectives:{dragon:{kills:j?2:3},baron:{kills:j?0:1},tower:{kills:j?4:9}},bans:[]})),participants};
}
export function demoHistory(start=0,championId=34){return {games:Array.from({length:10},(_,i)=>demoMatch(`DEMO_${1000+start+i}`,championId)),start,nextStart:start+10,hasMore:start<20,failures:[],source:'demo'};}
