import { renderChampionBoard } from './champion-board.mjs';
import { mountTimeline } from './timeline.mjs';
import { demoBoard, demoMatch } from './demo-players.mjs';
const REGIONS={vn2:'Việt Nam',kr:'Hàn Quốc',jp1:'Nhật Bản',euw1:'Tây Âu',eun1:'Đông Âu',na1:'Bắc Mỹ',br1:'Brazil',la1:'Mỹ Latin Bắc',la2:'Mỹ Latin Nam',oc1:'Châu Đại Dương',sg2:'Singapore',tw2:'Đài Loan',ph2:'Philippines',th2:'Thái Lan',tr1:'Thổ Nhĩ Kỳ',ru:'Nga',me1:'Trung Đông'};
const FLAGS={vn2:'🇻🇳',kr:'🇰🇷',jp1:'🇯🇵',euw1:'🌍',eun1:'🌍',na1:'🌎',br1:'🇧🇷',la1:'🌎',la2:'🌎',oc1:'🌏',sg2:'🇸🇬',tw2:'🇹🇼',ph2:'🇵🇭',th2:'🇹🇭',tr1:'🇹🇷',ru:'🇷🇺',me1:'🌍'};
const QUEUES={0:'Tất cả chế độ',420:'Đơn / Đôi',440:'Linh Hoạt',450:'ARAM',400:'Thường chọn',430:'Thường',1700:'Arena'};
const fmt=n=>Number(n||0).toLocaleString('vi-VN');
const pct=(wins,n)=>n?`${(wins/n*100).toFixed(1)}%`:'—';
const duration=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const date=t=>t?new Date(t).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
export function createPlayerFeatures({app,escapeHtml:e,champions,items,runes,portrait,championUrl,title,readLocal,writeLocal}){
  let serial=0,profileState=null,boardState=null,matchState=null,spells={};
  const $=s=>document.querySelector(s);
  const cById=id=>champions.find(c=>Number(c.key)===Number(id));
  const safeRecent=readLocal('rift-recent-players',[]);
  let recent=Array.isArray(safeRecent)?safeRecent.filter(x=>typeof x?.riotId==='string'&&REGIONS[x.region]).slice(0,5):[];
  const imgChamp=id=>{const c=cById(id);return c?portrait(c):'<span class="unknown-champion">?</span>';};
  const regionOptions=(value,all=false,external=false)=>`${all?`<option value="all" ${value==='all'?'selected':''}>Tất cả khu vực</option>`:''}${Object.entries(REGIONS).filter(([id])=>!external||!['th2','ph2','me1'].includes(id)).map(([id,name])=>`<option value="${id}" ${value===id?'selected':''}>${FLAGS[id]} ${name} (${id.toUpperCase()})</option>`).join('')}`;
  const playerUrl=p=>`#/players/${p.platform}/${encodeURIComponent(`${p.gameName}#${p.tagLine}`)}`;
  async function api(path){const r=await fetch(`/api/${path}`,{cache:'no-store',signal:AbortSignal.timeout(45000)});let body;try{body=await r.json();}catch{throw new Error('Dịch vụ dữ liệu chưa sẵn sàng. Hãy thử lại sau.');}if(!r.ok){const err=new Error(body.error?.message||'Không tải được dữ liệu.');Object.assign(err,body.error,{status:r.status});throw err;}return body;}
  function errorCard(error,retry=''){return `<div class="empty player-error"><h2>${error.code==='RIOT_NOT_FOUND'?'Không tìm thấy người chơi':error.code==='RIOT_KEY_INVALID'?'Riot từ chối khóa API của máy chủ':error.code==='RIOT_NOT_CONFIGURED'?'Chưa kết nối dữ liệu Riot':'Chưa tải được dữ liệu'}</h2><p>${e(error.message)}</p>${error.retryAfter?`<p>Thử lại sau khoảng ${Number(error.retryAfter)} giây.</p>`:''}${retry?`<button class="button" data-player-retry>${retry}</button>`:''}</div>`;}
  function searchForm(region='vn2',riotId=''){return `<form id="player-search-form" class="player-search-form"><label><span>MÁY CHỦ</span><select name="region" aria-label="Máy chủ">${regionOptions(region)}</select></label><label class="riot-id-field"><span>RIOT ID</span><input name="riotId" pattern="[^#]+#[^#]+" required maxlength="82" value="${e(riotId)}" placeholder="Tên người chơi#TAG" aria-label="Riot ID đầy đủ" autocomplete="off"></label><button class="button" type="submit">Tìm người chơi <span>↗</span></button></form>`;}
  function serverBoard(token,searchSelect){
    const host=$('#server-board');
    const region=searchSelect||$('#ranking-region');
    const queue=$('#ladder-queue');
    const results=$('#ladder-results');
    let sequence=0;
    async function load(page=0){
      const request=++sequence;
      const id=region.value;
      const label=FLAGS[id]+' '+REGIONS[id];
      host.querySelector('h2').textContent=label+' · Thách Đấu';
      results.innerHTML='<div class="loading">Đang tải bảng xếp hạng Riot…</div>';
      try{
        const d=await api(`ladder?region=${encodeURIComponent(id)}&queue=${queue.value}&page=${page}`);
        if(token!==serial||request!==sequence)return;
        if(!d.rows.length){
          results.innerHTML='<p class="empty">Chưa có người chơi Thách Đấu ở hàng chờ này.</p>';
          return;
        }
        results.innerHTML=`<div class="ladder-row ladder-head"><span>#</span><span>Người chơi</span><span>Điểm</span><span>Thắng / Thua</span><span>Tỉ lệ thắng</span></div>
          ${d.rows.map(r=>{
            const name=r.gameName&&r.tagLine?`<a href="${playerUrl({...r,platform:id})}">${e(r.gameName)}<small>#${e(r.tagLine)}</small></a>`:'Ẩn tên';
            return `<div class="ladder-row"><strong>${r.position}</strong><div>${name}</div><b class="accent">${fmt(r.leaguePoints)} LP</b><span>${fmt(r.wins)} / ${fmt(r.losses)}</span><span>${pct(r.wins,r.wins+r.losses)}</span></div>`;
          }).join('')}
          <div class="ladder-pages"><button class="button secondary" data-page="${page-1}" ${page===0?'disabled':''}>← Trước</button>
          <small>${page*10+1}–${page*10+d.rows.length} / ${d.total}</small>
          <button class="button secondary" data-page="${page+1}" ${(page+1)*10>=d.total?'disabled':''}>Sau →</button></div>`;
        results.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>load(Number(b.dataset.page)));
      }catch(error){
        if(token!==serial||request!==sequence)return;
        results.innerHTML=`<div class="empty">${e(error.message)} <button class="button secondary">Thử lại</button></div>`;
        results.querySelector('button').onclick=()=>load(page);
      }
    }
    region.onchange=()=>{writeLocal('rift-player-region',region.value);load();};
    queue.onchange=()=>load();
    load();
  }
  function serverPanel(standalone){
    return `<section class="panel ladder" id="server-board"><div class="ladder-tools">
      <img src="assets/ranks/challenger.png" alt=""><div><div class="eyebrow">TOP NGƯỜI CHƠI</div><h2></h2></div>
      ${standalone?`<select id="ranking-region" class="select-field" aria-label="Máy chủ">${regionOptions(readLocal('rift-player-region','vn2'))}</select>`:''}
      <select class="select-field" id="ladder-queue" aria-label="Chế độ xếp hạng"><option value="RANKED_SOLO_5x5">Đơn / Đôi</option><option value="RANKED_FLEX_SR">Linh Hoạt</option></select></div>
      <div id="ladder-results" aria-live="polite"></div></section>`;
  }
  async function landing(token){
    app.innerHTML=`${title('SUMMONER INTELLIGENCE','Người chơi. Câu chuyện. Dấu ấn.')}<section class="player-search-hero"><img src="assets/splashes/Ahri.jpg" alt="Ahri" class="search-hero-art"><div class="player-search-content"><div class="eyebrow">EVERY PLAYER HAS A STORY</div><h2>Tìm người chơi<br><em>tiếp theo bạn muốn học hỏi.</em></h2>${searchForm(readLocal('rift-player-region','vn2'))}</div></section>${recent.length?`<section class="recent-players"><div class="section-title"><h2>Tìm kiếm gần đây</h2><button data-clear-recent class="text-link" style="background:none">Xóa lịch sử</button></div><div class="recent-chip-list">${recent.map(x=>`<a class="recent-chip" href="#/players/${x.region}/${encodeURIComponent(x.riotId)}"><span>◎</span>${e(x.riotId)}<small>${x.region.toUpperCase()}</small></a>`).join('')}</div></section>`:''}${serverPanel(false)}<div class="player-entry-grid"><a class="player-entry-card" href="#/rankings/Anivia"><span class="entry-icon">♛</span><div class="eyebrow">CHAMPION LEADERBOARD</div><h2>Ai làm chủ Anivia?</h2><span class="text-link">Khám phá bảng xếp hạng →</span></a></div>`;
    serverBoard(token,$('#player-search-form select'));
  }
  const tiers={IRON:'Sắt',BRONZE:'Đồng',SILVER:'Bạc',GOLD:'Vàng',PLATINUM:'Bạch Kim',EMERALD:'Lục Bảo',DIAMOND:'Kim Cương',MASTER:'Cao Thủ',GRANDMASTER:'Đại Cao Thủ',CHALLENGER:'Thách Đấu'};
  function officialRank(p,queue='RANKED_SOLO_5x5'){
    const r=p.rank?.find(x=>x.queueType===queue);
    const tier=Object.hasOwn(tiers,r?.tier)?r.tier:'UNRANKED';
    const division=['MASTER','GRANDMASTER','CHALLENGER'].includes(tier)?'':e(r?.rank||'');
    return `<span class="tier-line"><img alt="" src="assets/ranks/${tier.toLowerCase()}.png">${r?`${tiers[tier]||e(r.tier)} ${division} <span class="accent">${fmt(r.leaguePoints)} LP</span>`:'Chưa xếp hạng'}</span>`;
  }
  function rankPanel(p){
    const queues=new Map([['RANKED_SOLO_5x5','Đơn / Đôi'],['RANKED_FLEX_SR','Linh Hoạt']]);
    for(const r of p.rank||[]) if(!queues.has(r.queueType)) queues.set(r.queueType,r.queueType);
    return `<section class="panel"><div class="panel-header"><h3>Xếp hạng theo chế độ</h3></div>${Array.from(queues,([key,label])=>{
      const r=p.rank?.find(x=>x.queueType===key);
      return `<div class="queue-rank"><strong>${e(label)}</strong>${officialRank(p,key)}${r?`<small>${fmt(r.wins)} thắng · ${fmt(r.losses)} thua · ${pct(r.wins,r.wins+r.losses)}</small>`:''}</div>`;
    }).join('')}</section>`;
  }

  function itemStrip(ids){return `<div class="match-items">${ids.map(id=>id?`<img src="${items[id]?`assets/item-icons/${id}.png`:`https://ddragon.leagueoflegends.com/cdn/16.21.1/img/item/${Number(id)}.png`}" alt="${e(items[id]?.name||`Trang bị ${id}`)}" title="${e(items[id]?.name||`Trang bị ${id}`)}" loading="lazy">`:'<span class="item-empty"></span>').join('')}</div>`;}
  function spellStrip(ids){return `<span class="spell-strip">${ids.map(id=>{const s=spells[id];return s?`<img src="https://ddragon.leagueoflegends.com/cdn/16.21.1/img/spell/${s.image.full}" alt="${e(s.name)}" title="${e(s.name)}">`:'';}).join('')}</span>`;}
  async function showProfile(region,id,token){
    profileState=null;
    app.innerHTML=`${title('PLAYER PROFILE','Hồ sơ người chơi')}${searchForm(region,id)}<div id="player-profile-content" class="loading">Đang tải hồ sơ…</div>`;
    try{
      const p=await api(`player?region=${encodeURIComponent(region)}&riotId=${encodeURIComponent(id)}`);
      if(token!==serial)return;
      recent=[{region,riotId:`${p.gameName}#${p.tagLine}`},...recent.filter(x=>!(x.region===region&&x.riotId===`${p.gameName}#${p.tagLine}`))].slice(0,5);writeLocal('rift-recent-players',recent);
      profileState={player:p,games:[],nextStart:0,queue:420,champion:'all',hasMore:true,busy:false,token,failures:[]};

      $('#player-profile-content').className='';$('#player-profile-content').innerHTML=`<section class="player-profile-header"><div class="player-identity"><img class="player-profile-icon" src="${`https://ddragon.leagueoflegends.com/cdn/16.21.1/img/profileicon/${Number(p.icon)||0}.png`}" alt="Ảnh đại diện"><div><div class="eyebrow">${e(REGIONS[p.platform]||p.platform)} <span>·</span> CẤP ${fmt(p.level)}</div><h1>${e(p.gameName)} <span>#${e(p.tagLine)}</span></h1><p>${officialRank(p)}</p><small>Đồng bộ: ${date(p.updatedAt)}</small></div></div><a href="#/rankings/Anivia/performance/${p.platform}" class="button secondary">♛ Bảng xếp hạng tướng</a></section><div class="player-profile-columns"><aside>${rankPanel(p)}<section class="panel mastery-card"><div class="panel-header"><h3>Tướng thông thạo</h3><span class="pill">RIOT MASTERY</span></div><div class="mastery-list">${p.masteries.slice().sort((a,b)=>b.points-a.points).slice(0,8).map(m=>{const c=cById(m.championId);return `<a class="mastery-row" href="#/rankings/${c?.id||'Anivia'}/mastery/${p.platform}">${imgChamp(m.championId)}<div><strong>${e(c?.name||`Tướng ${m.championId}`)}</strong><small>Cấp ${fmt(m.level)} · ${fmt(m.points)} điểm</small></div><span>↗</span></a>`;}).join('')||'<p class="panel-content muted">Chưa có điểm thông thạo.</p>'}</div></section></aside><section><div class="section-title"><div><h2>Lịch sử trận đấu</h2></div><span id="history-count" class="pill">0 TRẬN</span></div><div class="history-filters"><select id="history-queue" class="select-field" aria-label="Lọc chế độ">${Object.entries(QUEUES).map(([k,v])=>`<option value="${k}" ${Number(k)===420?'selected':''}>${v}</option>`).join('')}</select><select id="history-champion" class="select-field" aria-label="Lọc tướng trong trận đã tải"><option value="all">Tất cả tướng đã tải</option>${champions.map(c=>`<option value="${c.key}">${e(c.name)}</option>`).join('')}</select></div><div id="history-summary"></div><div id="player-history"></div><div id="history-warning"></div><div class="history-more"><button class="button secondary" data-load-history>Tải 10 trận tiếp theo ↓</button></div></section></div>`;
      $('#history-queue').addEventListener('change',()=>{if(!profileState||profileState.busy)return;profileState.queue=Number($('#history-queue').value);profileState.games=[];profileState.nextStart=0;profileState.hasMore=true;profileState.failures=[];loadHistory(token);});
      $('#history-champion').addEventListener('change',()=>{if(!profileState)return;profileState.champion=$('#history-champion').value;renderHistory();});
      await loadHistory(token);
    }catch(error){if(token===serial){$('#player-profile-content').className='';$('#player-profile-content').innerHTML=errorCard(error,'Thử lại');}}
  }
  async function loadHistory(token,retryStart=null){
    const s=profileState;if(!s||s.busy||(!s.hasMore&&retryStart===null))return;s.busy=true;
    const requestStart=retryStart===null?s.nextStart:retryStart;
    const button=$('[data-load-history]');if(button){button.disabled=true;button.textContent='Đang tải trận đấu…';}
    const queueInput=$('#history-queue');if(queueInput)queueInput.disabled=true;
    try{const d=await api(`history?region=${s.player.platform}&puuid=${encodeURIComponent(s.player.puuid)}&start=${requestStart}&queue=${s.queue}`);
      if(token!==serial||s!==profileState)return;
      const known=new Set(s.games.map(m=>m.id));s.games.push(...d.games.filter(m=>!known.has(m.id)));s.games.sort((a,b)=>b.startedAt-a.startedAt);if(retryStart===null){s.nextStart=d.nextStart;s.hasMore=d.hasMore;}s.failures=[...s.failures.filter(f=>f.pageStart!==requestStart),...(d.failures||[]).map(f=>({...f,pageStart:requestStart}))];renderHistory();
    }catch(error){if(token===serial)$('#history-warning').innerHTML=`<div class="empty">${e(error.message)} ${error.retryAfter?`Thử lại sau ${Number(error.retryAfter)} giây.`:''}</div>`;}
    finally{if(token===serial&&s===profileState){s.busy=false;if(button){button.disabled=!s.hasMore;button.textContent=s.hasMore?'Tải 10 trận tiếp theo ↓':'Đã tải hết các trận hiện có';}if(queueInput)queueInput.disabled=false;}}
  }
  function renderHistory(){
    const s=profileState;if(!s)return;
    const games=s.games.filter(m=>(!s.queue||m.queue===s.queue)&&(s.champion==='all'||m.participants.find(p=>p.puuid===s.player.puuid)?.championId===Number(s.champion)));
    const rows=games.map(m=>({m,p:m.participants.find(p=>p.puuid===s.player.puuid)})).filter(x=>x.p);
    const wins=rows.filter(x=>x.p.win).length,kills=rows.reduce((v,x)=>v+x.p.kills,0),deaths=rows.reduce((v,x)=>v+x.p.deaths,0),assists=rows.reduce((v,x)=>v+x.p.assists,0);
    $('#history-count').textContent=`${rows.length} / ${s.games.length} TRẬN ĐÃ TẢI`;
    $('#history-summary').innerHTML=`<div class="history-summary"><div><strong class="green">${pct(wins,rows.length)}</strong><small>Tỉ lệ thắng</small></div><div><strong>${rows.length?((kills+assists)/Math.max(1,deaths)).toFixed(2):'—'}</strong><small>KDA tổng</small></div><div><strong>${wins}W <span class="muted">/</span> ${rows.length-wins}L</strong><small>${rows.length} trận hiển thị</small></div></div>`;
    $('#player-history').innerHTML=rows.length?`<div class="player-match-list">${rows.map(({m,p})=>{const c=cById(p.championId);return `<a class="player-match ${p.win?'victory':'defeat'}" href="#/match/${m.platform}/${m.id}/${encodeURIComponent(s.player.puuid)}"><div class="player-match-result"><strong>${p.remake?'ĐẤU LẠI':p.win?'CHIẾN THẮNG':'THẤT BẠI'}</strong><small>${e(QUEUES[m.queue]||m.mode)} · ${duration(m.duration)}</small><small>${date(m.startedAt)}</small></div><div class="match-champion">${imgChamp(p.championId)}${spellStrip(p.spells)}<small>${e(c?.name||p.championName||'')}</small></div><div class="player-match-kda"><strong>${p.kills} <span>/ ${p.deaths} /</span> ${p.assists}</strong><small>${((p.kills+p.assists)/Math.max(1,p.deaths)).toFixed(2)} KDA · ${p.cs} CS</small></div>${itemStrip(p.items)}<span class="match-open">↗</span></a>`;}).join('')}</div>`:'<div class="empty"><h2>Chưa có trận phù hợp</h2></div>';
    $('#history-warning').innerHTML=`${s.failures.length?`<div class="empty">${s.failures.length} trận chưa tải được do nguồn dữ liệu hoặc giới hạn API. <button class="text-link" style="background:none" data-retry-matches>Thử lại các trận lỗi</button></div>`:''}`;
  }
  async function leaderboard(parts,token){
    if(!parts[1]){
      app.innerHTML=`${title('RIOT LEAGUE','Top người chơi')}<div class="mode-tabs"><a class="active" href="#/rankings">Theo máy chủ</a><a href="#/rankings/Anivia">Theo tướng ↗</a></div>${serverPanel(true)}`;
      serverBoard(token);
      return;
    }
    const c=champions.find(x=>x.id.toLowerCase()===(parts[1]||'Anivia').toLowerCase());if(!c){app.innerHTML='<div class="empty">Không tìm thấy tướng.</div>';return;}
    const metric=['mastery','performance'].includes(parts[2])?parts[2]:'lolalytics';
    const external=metric==='lolalytics';
    const region=external?(Object.hasOwn(REGIONS,parts[3])&&!['th2','ph2','me1'].includes(parts[3])?parts[3]:'all'):(parts[3]||readLocal('rift-player-region','vn2'));
    const demo=region==='demo',page=Math.max(0,Number(parts[4])||0);
    boardState={champion:c,metric,region,page};
    const url=(m=metric,r=region,p=0)=>`#/rankings/${c.id}/${m}/${r}/${p}`;
    app.innerHTML=`${title('CHAMPION LEADERBOARD',`Những người chơi <span class="accent">${e(c.name)}</span> hàng đầu`)}<section class="leaderboard-hero"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg" alt="${e(c.name)}"><div>${portrait(c)}<div><div class="eyebrow">${e(c.title.toUpperCase())}</div><h2>${e(c.name)}</h2></div></div><a class="button secondary" href="${championUrl(c)}">Xem tướng ↗</a></section><div class="mode-tabs"><a href="#/rankings">Theo máy chủ</a><a class="${external?'active':''}" href="${url('lolalytics',demo?'all':region)}">Top LoLalytics</a><a class="${metric==='performance'?'active':''}" href="${url('performance')}">Hiệu quả chơi tướng</a><a class="${metric==='mastery'?'active':''}" href="${url('mastery')}">Điểm thông thạo Riot</a><a href="#/formula">Công thức xếp hạng ↗</a></div><div class="filters"><div class="filter-right"><select id="ranking-champion" class="select-field" aria-label="Chọn tướng">${champions.map(x=>`<option value="${x.id}" ${c.id===x.id?'selected':''}>${e(x.name)}</option>`).join('')}</select><select id="ranking-region" class="select-field" aria-label="Chọn khu vực">${regionOptions(region,true,external)}${external?'':`<option value="demo" ${demo?'selected':''}>Dữ liệu minh họa</option>`}</select></div><span class="pill">${external?'LOLALYTICS':metric==='mastery'?'RIOT MASTERY POINTS':'RIFT CHAMPION V1'}</span></div><div id="leaderboard-results" class="loading">Đang tải bảng xếp hạng…</div>`;
    $('#ranking-champion').addEventListener('change',()=>{location.hash=`/rankings/${$('#ranking-champion').value}/${metric}/${region}/0`;});
    $('#ranking-region').addEventListener('change',()=>{const r=$('#ranking-region').value;if(REGIONS[r])writeLocal('rift-player-region',r);location.hash=`/rankings/${c.id}/${metric}/${r}/0`;});
    try{
      if(external){
        const data=await api(`champion-board?champion=${c.id.toLowerCase()}&region=${region}`);
        if(token!==serial)return;
        const root=$('#leaderboard-results');
        root.className='';
        renderChampionBoard(root,data,{e,tiers,regions:REGIONS,flags:FLAGS});
        return;
      }
      const d=demo?demoBoard(Number(c.key),metric):await api(`rankings?champion=${c.key}&region=${encodeURIComponent(region)}&metric=${metric}&page=${page}`);if(token!==serial)return;
      $('#leaderboard-results').className='';
      $('#leaderboard-results').innerHTML=`<div class="section-title"><div><h2>${fmt(d.total)} người chơi ${metric==='performance'?'đủ điều kiện':''}</h2><p>${fmt(d.candidates)} hồ sơ đã thu thập · Tính lúc ${date(d.computedAt)}${demo?' · Minh họa':''}</p></div>${!demo?`<a class="text-link" href="${url(metric,'demo')}">Xem bảng minh họa →</a>`:''}</div>${d.rows.length?`${page===0?`<div class="leaderboard-podium">${d.rows.slice(0,3).map((p,i)=>`<a class="podium-card podium-${i}" ${demo?'':`href="${playerUrl(p)}"`}><span class="podium-place">0${i+1}</span><div><small>${demo?'DEMO':e(p.platform.toUpperCase())} · ${e(p.rank?.find(r=>r.queueType==='RANKED_SOLO_5x5')?.tier||'UNRANKED')}</small><h3>${e(p.gameName)} <span>#${e(p.tagLine)}</span></h3><strong>${metric==='mastery'?fmt(p.points):p.ranking.score.toFixed(1)} <small>${metric==='mastery'?'điểm thông thạo':'điểm hiệu quả'}</small></strong></div><span class="podium-arrow">↗</span></a>`).join('')}</div>`:''}<section class="panel"><div class="table-wrap"><table class="leaderboard-table"><thead><tr><th>#</th><th>Người chơi</th><th>Hạng Riot</th><th>${metric==='mastery'?'Thông thạo':'Điểm hiệu quả'}</th><th>Thắng / Trận mẫu</th><th>KDA tổng</th><th>30 ngày</th><th>Công thức</th></tr></thead><tbody>${d.rows.map(p=>`<tr><td class="rank-number">${p.position}</td><td><a class="leaderboard-player" ${demo?'':`href="${playerUrl(p)}"`}><strong>${e(p.gameName)} <span>#${e(p.tagLine)}</span></strong><small>${e(p.platform.toUpperCase())} · Cấp thông thạo ${fmt(p.masteryLevel)}</small></a></td><td class="rank-label">${officialRank(p)}</td><td><strong class="accent">${metric==='mastery'?fmt(p.points):p.ranking.score.toFixed(1)}</strong>${metric==='performance'?`<small class="cell-sub">${fmt(p.points)} thông thạo</small>`:''}</td><td><span class="green">${pct(p.stats.wins,p.stats.games)}</span><small class="cell-sub">${fmt(p.stats.games)} trận Đơn/Đôi đã tải</small></td><td>${p.stats.games?((p.stats.kills+p.stats.assists)/Math.max(1,p.stats.deaths)).toFixed(2):'—'}</td><td>${fmt(p.stats.recent.games)} trận<small class="cell-sub">${date(p.stats.lastPlayed)}</small></td><td><details class="score-breakdown"><summary>Chi tiết ↓</summary>${p.ranking.eligible?`<div><p>S90: ${p.ranking.base90.toFixed(2)}</p><p>S30: ${p.ranking.base30.toFixed(2)}</p><p>Độ tin cậy: ×${p.ranking.reliability.toFixed(3)}</p><p>Phạt thiếu trận: ×${p.ranking.recentPenalty.toFixed(3)}</p><p>Hoạt động: ×${p.ranking.activity.toFixed(3)}</p></div>`:`<div>${e(p.ranking.reason)}</div>`}</details></td></tr>`).join('')}</tbody></table></div></section><div class="leaderboard-pagination">${page>0?`<a class="button secondary" href="${url(metric,region,page-1)}">← Trang trước</a>`:''}<span class="muted">Trang ${page+1}</span>${d.hasMore?`<a class="button secondary" href="${url(metric,region,page+1)}">Trang tiếp →</a>`:''}</div>`:`<div class="empty"><h2>${metric==='performance'?'Chưa có người chơi đủ điều kiện':'Chưa có hồ sơ trong khu vực này'}</h2><a class="button" href="#/players">Tìm người chơi ↗</a><a class="text-link" href="${url(metric,'demo')}">Xem bảng minh họa →</a></div>`}`;
    }catch(error){if(token===serial){$('#leaderboard-results').className='';$('#leaderboard-results').innerHTML=errorCard(error,'Thử lại');}}
  }
  async function showMatch(region,id,target,token){
    matchState=null;app.innerHTML=`${title('MATCH INTELLIGENCE','Chi tiết trận đấu')}<div id="match-content" class="loading">Đang tải trận đấu…</div>`;
    try{const d=region==='demo'?{match:demoMatch(id)}:await api(`match?region=${encodeURIComponent(region)}&id=${encodeURIComponent(id)}`);if(token!==serial)return;matchState={match:d.match,target,tab:'overview',token};renderMatch();}
    catch(error){if(token===serial){$('#match-content').className='';$('#match-content').innerHTML=errorCard(error,'Thử lại');}}
  }
  let stopTimeline;
  function renderMatch(){
    const s=matchState,m=s.match,demo=m.platform==='demo';const maxDamage=Math.max(1,...m.participants.map(p=>p.damage)),maxGold=Math.max(1,...m.participants.map(p=>p.gold));
    $('#match-content').className='';$('#match-content').innerHTML=`<div class="match-detail-heading"><div><span class="eyebrow">${e(m.id)} · ${demo?'MINH HỌA':e(m.platform.toUpperCase())}</span><h2>${e(QUEUES[m.queue]||m.mode)} <span class="muted">/</span> ${duration(m.duration)}</h2><p>${date(m.startedAt)} · Phiên bản ${e(m.version)}</p></div><a class="text-link" href="#/players">Tìm người chơi khác ↗</a></div><div id="timeline"></div><div class="mode-tabs">${Object.entries({overview:'Tổng quan',damage:'Sát thương & Kinh tế',vision:'Tầm nhìn & Đóng góp'}).map(([k,v])=>`<button data-match-tab="${k}" class="${s.tab===k?'active':''}">${v}</button>`).join('')}</div>${[100,200].map(teamId=>{
      const team=m.teams.find(t=>t.id===teamId),players=m.participants.filter(p=>p.teamId===teamId),kills=players.reduce((sum,p)=>sum+p.kills,0),gold=players.reduce((sum,p)=>sum+p.gold,0);
      return `<section class="panel team-panel"><div class="team-header ${team?.win?'team-win':'team-loss'}"><div><strong>${team?.win?'CHIẾN THẮNG':'THẤT BẠI'}</strong><span>ĐỘI ${teamId===100?'XANH':'ĐỎ'}</span></div><div class="team-objectives"><span>⚔ ${kills}</span><span>◉ ${fmt(gold)} vàng</span><span>♜ ${team?.objectives?.tower?.kills||0} trụ</span><span>♧ ${team?.objectives?.dragon?.kills||0} rồng</span><span>◇ ${team?.objectives?.baron?.kills||0} Baron</span></div></div><div class="table-wrap"><table class="match-scoreboard"><thead><tr><th>Người chơi</th><th>K / D / A</th>${s.tab==='overview'?'<th>CS / phút</th><th>Trang bị</th><th>Ngọc chính</th>':s.tab==='damage'?'<th>Sát thương tướng</th><th>Sát thương nhận</th><th>Vàng</th>':'<th>Điểm tầm nhìn</th><th>Mắt cắm / phá</th><th>Tham gia hạ gục</th>'}</tr></thead><tbody>${players.map(p=>{const c=cById(p.championId),hasId=!demo&&p.gameName&&p.tagLine;return `<tr class="${p.puuid===s.target?'focused-player':''}"><td><div class="scoreboard-identity">${imgChamp(p.championId)}<div>${hasId?`<a href="${playerUrl({...p,platform:m.platform})}">${e(p.gameName)} <span class="muted">#${e(p.tagLine)}</span></a>`:`<span>Riot ID không được cung cấp</span>`}<small>${e(c?.name||p.championName||`Tướng ${p.championId}`)} · ${e(p.role||'—')} · Cấp ${p.level}</small></div>${spellStrip(p.spells)}</div></td><td><strong>${p.kills} / <span class="${p.deaths>5?'pink-text':''}">${p.deaths}</span> / ${p.assists}</strong><small class="cell-sub">${((p.kills+p.assists)/Math.max(1,p.deaths)).toFixed(2)} KDA</small></td>${s.tab==='overview'?`<td>${p.cs}<small class="cell-sub">${m.duration?(p.cs/(m.duration/60)).toFixed(1):'0'} CS/phút</small></td><td>${itemStrip(p.items)}</td><td>${runeLabel(p.perks)}</td>`:s.tab==='damage'?`<td>${fmt(p.damage)}<div class="data-bar"><i style="width:${p.damage/maxDamage*100}%"></i></div></td><td>${fmt(p.damageTaken)}</td><td>${fmt(p.gold)}<div class="data-bar gold"><i style="width:${p.gold/maxGold*100}%"></i></div></td>`:`<td>${p.vision}</td><td>${p.wardsPlaced} / ${p.wardsKilled}</td><td>${kills?Math.round((p.kills+p.assists)/kills*100):0}%<small class="cell-sub">${p.pentaKills?`${p.pentaKills} Pentakill`:p.tripleKills?`${p.tripleKills} Triple kill`:'—'}</small></td>`}</tr>`;}).join('')}</tbody></table></div></section>`;
    }).join('')}`;
    stopTimeline?.();
    stopTimeline=mountTimeline($('#timeline'),s,api,e,duration,cById);
  }
  function runeLabel(perks){const id=perks?.styles?.[0]?.selections?.[0]?.perk;const r=runes.flatMap(x=>x.slots.flatMap(s=>s.runes)).find(r=>r.id===id);return r?`<span class="match-rune"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt="">${e(r.name)}</span>`:'<span class="muted">—</span>';}
  function formula(){app.innerHTML=`${title('TRANSPARENT BY DESIGN','Công thức. Không phải hộp đen.')}<article class="formula-page"><div class="formula-hero"><span class="eyebrow">RIFT CHAMPION V1</span><h2>Score = (0,75 × S90 + 0,25 × S30)<br>× C × P × A</h2><p>Chỉ tính Đơn/Đôi (queue 420), trận ít nhất 5 phút, cùng tướng, trong 90 ngày gần nhất và đã được thu thập trên Rift.</p></div><div class="formula-grid"><section class="panel"><div class="panel-header"><h3>01 · Chất lượng kết quả mỗi cửa sổ</h3></div><div class="panel-content"><code>S = 1000 × (0,60W + 0,25K + 0,15V)</code><p><strong>W</strong>: cận dưới Wilson 95% của tỉ lệ thắng, z = 1,96. Cùng tỉ lệ thắng, mẫu ít trận có W thấp hơn.</p><p><strong>K</strong> = min(KDA, 5) / 5. KDA = (tổng hạ gục + tổng hỗ trợ) / max(tổng chết, 1).</p><p><strong>V</strong> = min(1, ln(1 + số trận) / ln(201)). Lợi ích số trận tăng chậm và giới hạn ở 200 trận.</p><p><strong>S90</strong> dùng trận trong 90 ngày. <strong>S30</strong> dùng trận trong 30 ngày, là tập con của S90.</p><details><summary>Xem phương trình Wilson</summary><code>W = [p + z²/(2n) − z√((p(1−p) + z²/(4n))/n)] / [1 + z²/n]</code><p>p = số trận thắng / n; n = số trận của cửa sổ. Nếu n = 0 thì W = 0.</p></details></div></section><section class="panel"><div class="panel-header"><h3>02 · Độ tin cậy và hoạt động</h3></div><div class="panel-content"><p><strong>C</strong> = min(1, n90 / 80). Giảm tác động của mẫu chưa đủ 80 trận.</p><p><strong>P</strong> = 2<sup>−max(0, 5 − n30)</sup>. Thiếu mỗi trận dưới mốc 5 trận gần đây thì nhân thêm 0,5.</p><p><strong>A</strong> = 2<sup>−d/30</sup>, với d là số ngày thực kể từ trận Đơn/Đôi gần nhất của tướng đã thu thập.</p><p>Đủ điều kiện khi <strong>n90 ≥ 20</strong> và <strong>n30 ≥ 1</strong>. Trận ở tương lai, ngoài 90 ngày, remake dưới 5 phút và chế độ khác bị loại.</p><p>Điểm được tính lại theo thời điểm truy vấn, làm tròn 3 chữ số; xếp giảm dần. Bảng hiển thị 1 chữ số.</p></div></section><section class="panel"><div class="panel-header"><h3>03 · Điểm thông thạo Riot</h3></div><div class="panel-content"><p>Bảng riêng dùng trực tiếp <strong>championPoints</strong> từ Champion-Mastery-V4, giảm dần. Cấp thông thạo hiển thị riêng.</p><p>Không áp dụng điều kiện 20 trận hay cửa sổ 90 ngày cho điểm thông thạo.</p><p>Điểm thông thạo không tham gia điểm hiệu quả. Hạng Riot chỉ hiển thị để tham khảo, không được dùng để ước lượng MMR hoặc tạo hạng thay thế.</p></div></section><section class="panel"><div class="panel-header"><h3>04 · Đồng điểm và phạm vi</h3></div><div class="panel-content"><p>Đồng điểm hiệu quả: ưu tiên điểm thông thạo cao hơn, rồi số trận 90 ngày nhiều hơn, rồi trận gần nhất mới hơn, cuối cùng mã người chơi theo thứ tự ký tự.</p><p>Đồng điểm thông thạo: áp dụng các tiêu chí phụ tương tự. Điều này cho thứ tự ổn định giữa các lần truy vấn với cùng dữ liệu và thời điểm tính.</p><p>Chỉ xếp hạng trong tập người chơi đã được tra cứu. Chỉ tính các trận đã tải; không gọi đây là top toàn cầu hoặc kết quả cả mùa. Bảng công khai số hồ sơ và số trận mẫu.</p></div></section></div><a class="button" href="#/rankings/Anivia/performance/demo">Xem ví dụ & phân tích từng điểm ↗</a></article>`;}
  function render(parts){const token=++serial;const page=parts[0];const task=page==='players'?(parts[1]?showProfile(parts[1],parts[2]||'',token):landing(token)):page==='rankings'?leaderboard(parts,token):page==='match'?showMatch(parts[1],parts[2],parts[3]||'',token):formula();Promise.resolve(task).catch(err=>{if(token===serial)app.innerHTML=errorCard(err);});}
  document.addEventListener('submit',event=>{const form=event.target;if(form.id!=='player-search-form')return;event.preventDefault();const id=form.elements.riotId.value.trim(),region=form.elements.region.value;if(!/^.+#[^#]+$/.test(id)){form.elements.riotId.focus();form.elements.riotId.setAttribute('aria-invalid','true');return;}writeLocal('rift-player-region',region);const next=`#/players/${region}/${encodeURIComponent(id)}`;if(location.hash===next)render(['players',region,id]);else location.hash=next;});
  app.addEventListener('click',async event=>{
    if(event.target.closest('[data-load-history]'))loadHistory(serial);
    if(event.target.closest('[data-player-retry]')){let parts;try{parts=decodeURIComponent(location.hash.slice(1)).split('/').filter(Boolean);}catch{return;}render(parts);}
    const tab=event.target.closest('[data-match-tab]');if(tab&&matchState){matchState.tab=tab.dataset.matchTab;renderMatch();}
    if(event.target.closest('[data-clear-recent]')){recent=[];writeLocal('rift-recent-players',recent);landing(++serial);}
    if(event.target.closest('[data-retry-matches]')&&profileState&&!profileState.busy){const start=Math.min(...profileState.failures.map(f=>f.pageStart));if(Number.isFinite(start))loadHistory(serial,start);}
  });
  fetch('assets/summoner.json').then(r=>r.json()).then(d=>{spells=Object.fromEntries(Object.values(d.data).map(s=>[Number(s.key),s]));}).catch(()=>{});
  return {render,cancel(){stopTimeline?.();serial++;}};
}
