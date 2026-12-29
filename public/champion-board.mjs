const roles={top:'Đường trên',jungle:'Đi rừng',middle:'Đường giữa',bottom:'Đường dưới',support:'Hỗ trợ'};
const colors=['#dbf972','#7bd5fb','#bb9cff','#ffac79','#51dfbe'];
const fmt=n=>n.toLocaleString('vi-VN');
const pct=n=>n.toFixed(2).replace('.',',')+'%';

export function chartData(rows){
  const lanes=Object.keys(roles).map((key,i)=>({
    label:roles[key],color:colors[i],games:rows.reduce((total,r)=>total+(r.lanes[key]||0),0)
  }));
  const total=lanes.reduce((n,l)=>n+l.games,0);
  let start=0;
  for(const lane of lanes){
    lane.share=total?100*lane.games/total:0;
    lane.start=start;
    start+=lane.share;
  }
  const max=Math.max(1,...rows.slice(0,10).map(r=>r.games));
  const low=Math.min(50,...rows.map(r=>Math.floor(r.rate/10)*10));
  const high=Math.max(60,...rows.map(r=>Math.ceil(r.rate/10)*10));
  const points=rows.map((r,i)=>[i*300/Math.max(1,rows.length-1),100*(high-r.rate)/(high-low)]);
  return {lanes,total,max,low,high,points};
}

export function renderChampionBoard(root,data,{e,tiers,regions,flags}){
  const {rows}=data;
  if(!rows.length){root.innerHTML='<div class="empty">Chưa có người chơi trong bảng xếp hạng này.</div>';return;}
  const {lanes,total,max,low,high,points}=chartData(rows);
  const stops=lanes.map(l=>`${l.color} ${l.start}% ${l.start+l.share}%`).join(',');
  const line=points.map(p=>p.join(',')).join(' ');
  const top=rows.slice(0,10);
  const best=rows.reduce((a,b)=>a.rate>b.rate?a:b);
  root.innerHTML=`<div class="cb-heading"><h2>Top ${rows.length} · ${regions[data.region]||'Toàn cầu'}</h2><a class="text-link" href="${e(data.url)}" target="_blank" rel="noopener">LoLalytics ↗</a></div>
    <div class="cb-charts">
      <section class="panel"><h3>Phân bố vị trí</h3>
        <div class="cb-distribution"><div class="cb-ring" style="background:conic-gradient(${total?stops:'#333'})"><div><b>${fmt(total)}</b>trận</div></div>
        <div>${lanes.map(l=>`<div class="cb-lane" title="${fmt(l.games)} trận"><i style="background:${l.color}"></i>${l.label}<b>${l.share.toFixed(1)}%</b></div>`).join('')}</div></div>
      </section>
      <section class="panel"><h3>Số trận · Top ${top.length}</h3><output class="cb-bars-label"></output>
        <div class="cb-bars">${top.map(r=>`<button data-rank="${r.position}" aria-label="${e(r.riotId)} · ${r.games} trận"><i style="height:${r.games/max*100}%"></i><span>${r.position}</span></button>`).join('')}</div>
      </section>
      <section class="panel"><h3>Tỉ lệ thắng theo thứ hạng</h3><output class="cb-area-label"></output>
        <div class="cb-area"><span>${high}%</span><span>${low}%</span>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="cb-fill" x2="0" y2="1"><stop stop-color="#8bd8ff" stop-opacity=".62"/><stop offset="1" stop-color="#8bd8ff" stop-opacity=".04"/></linearGradient></defs>
            <polygon points="0,100 ${line} ${points.at(-1)[0]},100" fill="url(#cb-fill)"/>
            <polyline points="${line}" stroke="#8bd8ff" stroke-width="2" fill="none" vector-effect="non-scaling-stroke"/>
          </svg><i></i>
          <input aria-label="Thứ hạng người chơi" type="range" min="1" max="${rows.length}" value="${best.position}">
          <div><span>#1</span><span>#${rows.length}</span></div>
        </div>
      </section>
    </div>
    <div class="panel cb-table"><div class="cb-row cb-head"><span>#</span><span>Người chơi</span><span>Máy chủ</span><span>Bậc hạng</span><span>Vị trí chính</span><span>Trận</span><span>Tỉ lệ thắng</span></div>
    <div class="cb-list"></div><div class="ladder-pages"><button class="button secondary" data-prev>← Trước</button><small></small><button class="button secondary" data-next>Sau →</button></div></div>`;
  const get=s=>root.querySelector(s);
  const bars=[...root.querySelectorAll('[data-rank]')];
  const label=r=>`#${r.position} · ${r.riotId}`;
  const slider=get('.cb-area input');
  function area(i){
    const r=rows[i], [x,y]=points[i];
    get('.cb-area-label').textContent=label(r)+' · '+pct(r.rate);
    slider.value=r.position;
    slider.setAttribute('aria-valuetext',get('.cb-area-label').textContent);
    get('.cb-area i').style.cssText=`left:${x/3}%;top:${y}%`;
  }
  function bar(i){
    get('.cb-bars-label').textContent=label(top[i])+' · '+fmt(top[i].games)+' trận';
    bars.forEach((b,j)=>b.classList.toggle('active',i===j));
  }
  bars.forEach((b,i)=>b.onpointerenter=b.onfocus=b.onclick=()=>{bar(i);area(i);});
  slider.oninput=()=>area(Number(slider.value)-1);
  slider.onpointermove=ev=>{
    if(ev.pointerType!=='mouse')return;
    const box=slider.getBoundingClientRect();
    area(Math.max(0,Math.min(rows.length-1,Math.round((ev.clientX-box.left)/box.width*(rows.length-1)))));
  };
  bar(top.findIndex(r=>r.games===max));
  area(best.position-1);
  let page=0;
  function draw(){
    const start=page*10;
    get('.cb-list').innerHTML=rows.slice(start,start+10).map(r=>{
      const tier=Object.hasOwn(tiers,r.tier)?r.tier:'UNRANKED';
      const div=['MASTER','GRANDMASTER','CHALLENGER'].includes(tier)?'':e(r.division);
      const main=Object.entries(r.lanes).sort((a,b)=>b[1]-a[1])[0];
      const server=flags[r.platform]+' '+r.platform.toUpperCase();
      return `<a class="cb-row" href="#/players/${r.platform}/${encodeURIComponent(r.riotId)}"><b>${r.position}</b>
        <strong>${e(r.riotId)}<small>${server} · ${fmt(r.games)} trận</small></strong>
        <span>${server}</span><span class="cb-tier" title="${tiers[tier]||'—'} ${div}"><img src="assets/ranks/${tier.toLowerCase()}.png" alt="${tiers[tier]||'—'}"><span>${tiers[tier]||'—'} ${div}</span></span>
        <span>${roles[main?.[0]]||'—'}</span><span>${fmt(r.games)}</span><b class="accent">${pct(r.rate)}</b></a>`;
    }).join('');
    get('.ladder-pages small').textContent=`${start+1}–${Math.min(start+10,rows.length)} / ${rows.length}`;
    get('[data-prev]').disabled=!page;
    get('[data-next]').disabled=start+10>=rows.length;
  }
  get('[data-prev]').onclick=()=>{page--;draw();};
  get('[data-next]').onclick=()=>{page++;draw();};
  draw();
}
