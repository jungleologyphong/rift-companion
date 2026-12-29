const lanes = { TOP:'top', JUNGLE:'jungle', MIDDLE:'mid', BOTTOM:'adc', UTILITY:'support' };

export async function tierStats(db) {
  const {results} = await db.prepare(`
    SELECT json_extract(m.payload_json,'$.version') version,
           json_extract(p.value,'$.role') role,
           json_extract(p.value,'$.championId') champion,
           count(*) games, sum(json_extract(p.value,'$.win')) wins
    FROM matches m, json_each(m.payload_json,'$.participants') p
    WHERE json_extract(m.payload_json,'$.queue')=420
      AND json_extract(m.payload_json,'$.duration')>=300
      AND NOT EXISTS (SELECT 1 FROM json_each(m.payload_json,'$.participants') x
                      WHERE json_extract(x.value,'$.remake')=1)
    GROUP BY 1,2,3
  `).bind().all();
  const patches = new Map();
  for(const row of results){
    const patch = row.version?.match(/^\d+\.\d+/)?.[0];
    const role = lanes[row.role];
    if(!patch || !role || !row.champion) continue;
    if(!patches.has(patch)) patches.set(patch,new Map());
    const rows=patches.get(patch), key=role+':'+row.champion;
    const entry=rows.get(key)||{role,champion:row.champion,wins:0,games:0};
    entry.games+=row.games;
    entry.wins+=row.wins;
    rows.set(key,entry);
  }
  return [...patches].sort(([a],[b])=>b.localeCompare(a,'en',{numeric:true}))
    .map(([patch,rows])=>({patch,rows:[...rows.values()]}));
}
