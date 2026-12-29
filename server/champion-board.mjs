import {ApiError} from './riot.mjs';

const regions={all:'all',br1:'br',eun1:'eune',euw1:'euw',jp1:'jp',kr:'kr',la1:'lan',la2:'las',na1:'na',oc1:'oce',sg2:'sg',tr1:'tr',tw2:'tw',ru:'ru',vn2:'vn'};
const platforms=new Map(Object.entries(regions).map(([key,value])=>[value,key]));
const roles=['top','jungle','middle','bottom','support'];
const pending=new Map();

export function parseChampionBoard(html,slug,region){
  const state=html.match(/<script type="qwik\/json">([\s\S]*?)<\/script>/)?.[1];
  if(!state)throw Error('Missing leaderboard state');
  const {objs}=JSON.parse(state);
  if(!objs.some(v=>typeof v==='string'&&v.startsWith(slug+'_all_ranked_list_')&&v.endsWith('_'+regions[region]+'__all')))throw Error('Unexpected region');
  const ref=v=>typeof v==='string'?objs[parseInt(v,36)]:undefined;
  const table=objs.find(v=>{
    if(!Array.isArray(v)||!v.length)return false;
    const row=ref(v[0]);
    return Array.isArray(row)&&row.length>=8&&Number(ref(row[0]))===1&&platforms.has(ref(row[2]));
  });
  if(!table){
    if(/no (players|results|data)/i.test(html.replace(/<script[\s\S]*?<\/script>/g,'')))return [];
    throw Error('Missing player list');
  }
  return table.map((key,index)=>{
    const [position,riotId,server,rate,games,tier,division,counts]=ref(key).map(ref);
    const platform=platforms.get(server);
    if(position!==index+1||typeof riotId!=='string'||!platform||platform==='all'||(region!=='all'&&region!==platform)||
      !Number.isInteger(games)||games<1||!Number.isFinite(Number(rate))||rate<0||rate>100||!counts)throw Error('Invalid player');
    const lanes={};
    for(const role of roles){
      const n=Number(ref(counts[role]));
      if(Number.isInteger(n)&&n>0&&n<=games)lanes[role]=n;
    }
    return {position,riotId,platform,rate:Number(rate),games,tier:String(tier).toUpperCase(),division:String(division).toUpperCase(),lanes};
  });
}

export async function championBoard(db,fetcher,champion,region,now){
  if(!/^[a-z]{2,26}$/.test(champion)||!Object.hasOwn(regions,region))
    throw new ApiError(400,'INVALID_BOARD','Tướng hoặc khu vực không được hỗ trợ.');
  const slug=champion==='monkeyking'?'wukong':champion;
  const key='champion-board:v1:'+slug+':'+region;
  const cached=await db.prepare('SELECT payload_json,expires_at FROM api_cache WHERE cache_key=?').bind(key).first();
  if(cached?.expires_at>now)return JSON.parse(cached.payload_json);
  if(!pending.has(key)){
    const url='https://lolalytics.com/lol/'+slug+'/leaderboard/'+(region==='all'?'':'?region='+regions[region]);
    const load=async()=>{
      let rows;
      try{
        const response=await fetcher(url,{signal:AbortSignal.timeout(12000),redirect:'manual'});
        if(response.status>=300&&response.status<400)throw Error('Redirect');
        if(!response.ok)throw Error('Unavailable');
        rows=parseChampionBoard(await response.text(),slug,region);
      }catch{
        if(cached)return JSON.parse(cached.payload_json);
        throw new ApiError(502,'BOARD_UNAVAILABLE','Chưa tải được bảng LoLalytics cho tướng và khu vực này.');
      }
      const data={rows,url,region,updatedAt:now};
      await db.prepare('INSERT INTO api_cache (cache_key,payload_json,expires_at) VALUES (?,?,?) ON CONFLICT(cache_key) DO UPDATE SET payload_json=excluded.payload_json,expires_at=excluded.expires_at').bind(key,JSON.stringify(data),now+3600000).run();
      return data;
    };
    pending.set(key,load().finally(()=>pending.delete(key)));
  }
  return pending.get(key);
}
