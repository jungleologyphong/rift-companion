export const lanes={all:'all',top:'top',jungle:'jungle',middle:'mid',bottom:'adc',support:'support'};
const grades=['','S+','S','S-','A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-'];

export function parseTable(html,lane,patch){
    const role=lanes[lane];
    const url=lane+' '+patch;
    const {objs}=JSON.parse(html.match(/<script type="qwik\/json">([\s\S]*?)<\/script>/)?.[1]||'{}');
    if(!objs?.includes(`none_${lane}_ranked_list_emerald_plus_${patch}_all__all`))throw Error('Unexpected filters '+url);
    const ref=v=>objs[parseInt(v,36)];
    const data=objs.find(x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length>100&&
      Object.entries(x).every(([id,v])=>/^\d+$/.test(id)&&ref(v)?.wr!==undefined));
    if(!data)throw Error('Missing champion table '+url);
    const rows=[];
    for(const [id,r] of Object.entries(data)){
      const row=ref(r), n=key=>Number(ref(row[key]));
      if(n('rank')===0)continue;
      const entry={champion:Number(id),role:lanes[ref(row.lane)],rank:n('rank'),level:grades[n('tier')],games:n('games'),rate:n('wr'),pick:n('pr'),ban:n('br')};
      if(!Number.isSafeInteger(entry.games)||!Number.isSafeInteger(entry.rank)||!entry.role||!entry.level||(role!=='all'&&role!==entry.role)||!(entry.games>0)||![entry.rate,entry.pick,entry.ban].every(v=>v>=0&&v<=100))throw Error('Invalid row '+id+' '+url);
      rows.push(entry);
    }
    rows.sort((a,b)=>a.rank-b.rank);
    if(rows.length<10||role==='all'&&rows.length<150||role!=='all'&&rows.some((r,i)=>i+1!==r.rank))throw Error('Incomplete ranking '+url);
    return rows;
}

const base='https://lolalytics.com/lol/tierlist/';
async function download(fetcher,url){
  const response=await fetcher(url,{signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Tier data unavailable');
  return response.text();
}

export async function fetchLatest(fetcher){
  const html=await download(fetcher,base);
  const patch=html.match(/"none_all_ranked_list_emerald_plus_(\d+\.\d+)_all__all"/)?.[1];
  if(!patch)throw Error('Missing current patch');
  const lists={all:{rows:parseTable(html,'all',patch)}};
  await Promise.all(Object.entries(lanes).filter(([lane])=>lane!=='all').map(async([lane,role])=>{
    const page=await download(fetcher,base+'?lane='+lane+'&patch='+patch);
    lists[role]={rows:parseTable(page,lane,patch)};
  }));
  return {patch,lists};
}

const pending=new WeakMap();
export function latestMeta(db,fetcher,now){
  if(!pending.has(db))pending.set(db,refresh(db,fetcher,now).finally(()=>pending.delete(db)));
  return pending.get(db);
}
async function refresh(db,fetcher,now){
  const key='meta:latest:v1';
  const cached=await db.prepare('SELECT payload_json,expires_at FROM api_cache WHERE cache_key=?').bind(key).first();
  let data=cached?JSON.parse(cached.payload_json):null;
  if(cached?.expires_at>now)return data;
  let ttl=3600000;
  try{
    const fresh=await fetchLatest(fetcher);
    if(!data||fresh.patch.localeCompare(data.patch,'en',{numeric:true})>=0)data=fresh;
  }catch{
    ttl=300000;
  }
  await db.prepare('INSERT INTO api_cache (cache_key,payload_json,expires_at) VALUES (?,?,?) ON CONFLICT(cache_key) DO UPDATE SET payload_json=excluded.payload_json,expires_at=excluded.expires_at').bind(key,JSON.stringify(data),now+ttl).run();
  return data;
}
