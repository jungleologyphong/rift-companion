import { ApiError, PLATFORMS, puuid } from './riot.mjs';

export async function ladder(client, region, queue, page) {
  if (!['RANKED_SOLO_5x5','RANKED_FLEX_SR'].includes(queue))
    throw new ApiError(400,'INVALID_QUEUE','Hàng chờ không được hỗ trợ.');
  const {entries} = await client.get(region, '/lol/league/v4/challengerleagues/by-queue/'+queue, 300);
  if (!Array.isArray(entries)) throw new ApiError(502,'INVALID_LADDER','Riot chưa cung cấp bảng xếp hạng.');
  const sorted = entries.slice().sort((a,b)=>b.leaguePoints-a.leaguePoints);
  const routing = PLATFORMS[region].routing;
  const offset = page*10;
  const rows = [];
  for(let start=offset;start<Math.min(offset+10,sorted.length);start+=5){
    const batch = await Promise.all(sorted.slice(start,start+5).map(async(entry,i)=>{
      const {leaguePoints,wins,losses} = entry;
      const row = {position:start+i+1,leaguePoints,wins,losses};
      if (!entry.puuid) return row;
      try {
        const account = await client.get(routing==='sea'?'asia':routing,
          '/riot/account/v1/accounts/by-puuid/'+puuid(entry.puuid),3600);
        return {...row,gameName:account.gameName,tagLine:account.tagLine};
      } catch(error) {
        if(error.code==='RIOT_NOT_FOUND') return row;
        throw error;
      }
    }));
    rows.push(...batch);
  }
  return {region,queue,page,total:sorted.length,rows};
}
