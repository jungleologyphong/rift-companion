import { createPlayerFeatures } from './players.js';
const PATCH = '16.21.1';
const $ = (s, root = document) => root.querySelector(s);
const app = $('#app');
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain = html => new DOMParser().parseFromString(String(html), 'text/html').body.textContent || '';
const safeDescription = html => escapeHtml(plain(html));
const readLocal = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const writeLocal = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { console.warn('Không lưu được dữ liệu trên trình duyệt.'); } };
const initialBuild = readLocal('rift-item-build', []);
let itemBuild = Array.isArray(initialBuild) ? initialBuild.filter(x => /^\d+$/.test(x)).slice(0, 6) : [];
let playerFeatures;
let champions = [], items = {}, runes = [], detailCache = new Map(), renderVersion = 0;
let state = { role: 'all', query: '', view: 'grid', sort: 'win', desc: true, itemCategory: 'all' };
const roleNames = {all:'Tất cả',top:'Đường trên',jungle:'Đi rừng',mid:'Đường giữa',adc:'Xạ thủ',support:'Hỗ trợ'};
const roleIcons = {all:'◈',top:'◩',jungle:'♧',mid:'◇',adc:'⌁',support:'♧'};
const roleOverrides = {
  top:'Aatrox Ambessa Camille Chogath Darius DrMundo Fiora Gangplank Garen Gnar Gwen Illaoi Irelia Jax Jayce Kayle Kennen Kled KSante Malphite Mordekaiser Nasus Olaf Ornn Quinn Renekton Riven Rumble Sett Shen Singed Sion TahmKench Teemo Tryndamere Urgot Volibear Yorick Zaahen',
  jungle:'Amumu Belveth Briar Diana Ekko Elise Evelynn Fiddlesticks Graves Hecarim Ivern JarvanIV Karthus Kayn Khazix Kindred LeeSin Lillia MasterYi Nidalee Nocturne Nunu Poppy Rammus RekSai Rengar Sejuani Shaco Shyvana Skarner Talon Trundle Udyr Vi Viego Warwick MonkeyKing XinZhao Zac',
  adc:'Aphelios Ashe Caitlyn Corki Draven Ezreal Jhin Jinx Kaisa Kalista KogMaw Lucian MissFortune Nilah Samira Senna Sivir Smolder Tristana Twitch Varus Vayne Xayah Yasuo Yunara Zeri',
  support:'Alistar Bard Blitzcrank Braum Janna Karma Leona Lulu Milio Morgana Nami Nautilus Pyke Rakan Rell Renata Seraphine Sona Soraka Taric Thresh Yuumi Zilean Zyra',
  mid:'Ahri Akali Akshan Anivia Annie AurelionSol Aurora Azir Brand Cassiopeia Fizz Galio Heimerdinger Hwei Kassadin Katarina Leblanc Lissandra Lux Malzahar Mel Naafiri Neeko Orianna Qiyana Ryze Swain Sylas Syndra Taliyah TwistedFate Veigar Velkoz Vex Viktor Vladimir Xerath Yasuo Yone Zed Ziggs Zoe'
};
function roles(c) { const matches = Object.entries(roleOverrides).filter(([, list]) => list.split(' ').includes(c.id)).map(([role]) => role); return matches.length ? matches : [c.tags.includes('Support') ? 'support' : c.tags.includes('Marksman') ? 'adc' : c.tags.includes('Mage') ? 'mid' : 'top']; }
function hash(s) { return [...s].reduce((n, c) => ((n * 31 + c.charCodeAt(0)) >>> 0), 7); }
function stats(c) { const n = hash(c.id + 'ranked'); const win = 47 + (n % 780) / 100; return { win: win.toFixed(1), pick: (1 + (n % 124) / 10).toFixed(1), ban: ((n % 221) / 10).toFixed(1), games: 1500 + n % 94000, delta: ((n % 38) / 10 - 1).toFixed(1), tier: win >= 52.3 ? 'S' : win >= 50.4 ? 'A' : win >= 48.7 ? 'B' : 'C' }; }
function portrait(c, cls = 'portrait') { return `<img class="${cls}" src="assets/portraits/${c.id}.png" alt="${escapeHtml(c.name)}" loading="lazy" width="120" height="120">`; }
function tier(c, mode) { const t = stats(c, mode).tier; return `<span class="tier tier-${t}">${t}</span>`; }
const championUrl = (c, tab = 'build') => `#/champions/${encodeURIComponent(c.id)}/${tab}`;
function title(eyebrow, name) { return `<div class="page-heading"><div><div class="eyebrow"><i class="live-dot"></i>${eyebrow}</div><h1>${name}</h1></div></div>`; }
function roleTabs() { return `<div class="role-tabs" aria-label="Lọc theo vị trí">${Object.entries(roleNames).map(([id, name]) => `<button data-role="${id}" class="${state.role === id ? 'active' : ''}" aria-pressed="${state.role === id}">${roleIcons[id]} &nbsp;${name}</button>`).join('')}</div>`; }
function filtered(mode = 'ranked') {
  const query = searchText(state.query);
  return champions.filter(c => (state.role === 'all' || roles(c).includes(state.role)) && (!query || searchText(`${c.name} ${c.id} ${c.title}`).includes(query))).sort((a, b) => { const av = state.sort === 'name' ? a.name : Number(stats(a, mode)[state.sort]); const bv = state.sort === 'name' ? b.name : Number(stats(b, mode)[state.sort]); const value = typeof av === 'string' ? av.localeCompare(bv, 'vi') : av - bv; return state.desc ? -value : value; });
}
function championTable(list, mode = 'ranked', compact = false) { return `<div class="table-wrap"><table><thead><tr><th>#</th><th><button data-sort="name">Tướng ↕</button></th><th>Tier</th><th><button data-sort="win">Tỉ lệ thắng ↕</button></th>${compact ? '' : '<th><button data-sort="pick">Tỉ lệ chọn ↕</button></th><th><button data-sort="ban">Tỉ lệ cấm ↕</button></th><th><button data-sort="games">Số trận ↕</button></th>'}</tr></thead><tbody>${list.map((c, i) => { const s = stats(c, mode); return `<tr><td class="rank-number">${String(i + 1).padStart(2, '0')}</td><td><a class="champion-cell" href="${championUrl(c)}">${portrait(c)}<div>${escapeHtml(c.name)}<small>${roles(c).map(r => roleNames[r]).join(' · ')}</small></div></a></td><td>${tier(c, mode)}</td><td class="win-cell">${s.win}%<div class="win-bar"><i style="width:${s.win}%"></i></div></td>${compact ? '' : `<td>${s.pick}%</td><td>${s.ban}%</td><td class="muted">${s.games.toLocaleString('vi')}</td>`}</tr>`; }).join('')}</tbody></table></div>`; }
function card(c, mode = 'ranked') { return `<article class="champion-card"><span class="card-tier">${tier(c, mode)}</span><a href="${championUrl(c)}">${portrait(c, 'card-art')}<div class="card-info"><h3>${escapeHtml(c.name)}</h3><div class="card-stats"><span class="muted">${roleNames[roles(c)[0]]}</span><span class="green">${stats(c, mode).win}%</span></div></div></a></article>`; }
function home() {
  const savedRegion = readLocal('rift-player-region', 'vn2');
  const region = typeof savedRegion === 'string' && /^[a-z]{2,4}\d?$/.test(savedRegion) ? savedRegion : 'vn2';
  const regionsList = [
    ['vn2','🇻🇳 Việt Nam (VN2)'],['kr','🇰🇷 Hàn Quốc (KR)'],['jp1','🇯🇵 Nhật Bản (JP1)'],
    ['euw1','🌍 Tây Âu (EUW1)'],['eun1','🌍 Đông Âu (EUN1)'],['na1','🌎 Bắc Mỹ (NA1)'],
    ['br1','🇧🇷 Brazil (BR1)'],['oc1','🌏 Châu Đại Dương (OC1)'],['sg2','🇸🇬 Singapore (SG2)'],
    ['tw2','🇹🇼 Đài Loan (TW2)'],['ph2','🇵🇭 Philippines (PH2)'],['th2','🇹🇭 Thái Lan (TH2)']
  ];
  const recentRaw = readLocal('rift-recent-players', []);
  const recent = Array.isArray(recentRaw) ? recentRaw.filter(x => typeof x?.riotId === 'string' && x.region).slice(0, 3) : [];
  const quick = recent.length ? recent : [{ riotId: 'Hide on bush#KR1', region: 'kr' }];
  app.innerHTML = `${title('LEAGUE OF LEGENDS', 'Sẵn sàng cho trận tiếp theo?')}
  <section class="ryze-hero" id="ryze-hero">
    <div class="ryze-4d-stage" aria-hidden="true">
      <div class="ryze-portal-glow"></div>
      <div class="ryze-rune-ring ryze-rune-ring-outer"><svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="92" stroke="#85a8ff" stroke-width="1.2" stroke-dasharray="14 8 4 8"/><circle cx="100" cy="100" r="82" stroke="#58c7ff" stroke-width="0.9" opacity="0.7"/></svg></div>
      <div class="ryze-rune-ring"><svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="88" stroke="#58c7ff" stroke-width="2" stroke-dasharray="22 10"/><circle cx="100" cy="100" r="70" stroke="#f7d797" stroke-width="1.1" stroke-dasharray="6 10"/><polygon points="100,18 172,140 28,140" stroke="#7fcfff" stroke-width="1.2" opacity="0.75"/><polygon points="100,182 28,60 172,60" stroke="#b388ff" stroke-width="1.1" opacity="0.7"/></svg></div>
      <img class="ryze-art" src="assets/splashes/Ryze.jpg" alt="Ryze — Pháp Sư Cổ Ngữ" fetchpriority="high">
    </div>
    <canvas class="ryze-fx-canvas" aria-hidden="true"></canvas>
    <div class="ryze-hero-body">
      <div class="eyebrow"><i class="live-dot"></i>SUMMONER INTELLIGENCE · RYZE</div>
      <h2>Tìm người chơi.<br><em>Khám phá dấu ấn.</em></h2>
      <form id="player-search-form" class="player-search-form">
        <label><span>MÁY CHỦ</span><select name="region" aria-label="Máy chủ">${regionsList.map(([id, label]) => `<option value="${id}" ${region === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
        <label class="riot-id-field"><span>RIOT ID</span><input name="riotId" pattern="[^#]+#[^#]+" required maxlength="82" placeholder="Tên người chơi#TAG" aria-label="Riot ID đầy đủ" autocomplete="off"></label>
        <button class="button" type="submit">Tìm người chơi <span>↗</span></button>
      </form>
      <div class="ryze-quick-row"><span>Gợi ý:</span>${quick.map(x => `<a class="ryze-chip" href="#/players/${encodeURIComponent(x.region)}/${encodeURIComponent(x.riotId)}">${escapeHtml(x.riotId)}<small>${escapeHtml(String(x.region).toUpperCase())}</small></a>`).join('')}</div>
    </div>
    <div class="ryze-hero-caption"><strong>RYZE</strong> PHÁP SƯ CỔ NGỮ</div>
  </section>
  <section class="esports-section" aria-label="Lịch thi đấu">
    <div class="esports-head">
      <h2>Lịch thi đấu</h2>
    </div>
    <div id="esports-schedule"><div class="loading">Đang tải lịch thi đấu…</div></div>
  </section>`;
}
function championList() {
  app.innerHTML = `${title('CHAMPION DATABASE', 'Tìm phong cách của bạn.')}<div class="filters">${roleTabs()}<div class="filter-right"><input id="champion-search" class="search-field" placeholder="⌕  Tìm tên tướng…" aria-label="Tìm tên tướng" value="${escapeHtml(state.query)}"><div class="view-switch"><button data-view="grid" class="${state.view === 'grid' ? 'active' : ''}" aria-label="Xem dạng lưới">▦</button><button data-view="table" class="${state.view === 'table' ? 'active' : ''}" aria-label="Xem dạng bảng">☷</button></div></div></div><div id="list-results"></div>`;
  updateList();
  $('#champion-search').addEventListener('input', e => { state.query = e.target.value; updateList(); });
}
function updateList() {
  const list = filtered();
  $('#list-results').innerHTML = `<div class="results-count">${list.length} tướng ${state.role !== 'all' ? `· ${roleNames[state.role]}` : ''}</div>${list.length ? state.view === 'grid' ? `<div class="champions-grid">${list.map(c => card(c)).join('')}</div>` : `<div class="panel">${championTable(list)}</div>` : `<div class="empty"><h2>Không tìm thấy tướng</h2><a class="button" href="#/champions">Khám phá tướng ↗</a></div>`}`;
}
let tierRole='all';
async function tierList(version) {
  app.innerHTML=`${title('XẾP HẠNG ĐƠN / ĐÔI','Tier list')}<section id="patch-board" class="loading">Đang tải…</section>`;
  const board=$('#patch-board');
  const load=async url=>{
    const response=await fetch(url,{cache:'no-store'});
    return response.ok?response.json():null;
  };
  let patch=await load('/api/meta').catch(()=>null);
  if(version!==renderVersion)return;
  if(!patch?.lists){
    const backup=await load('assets/meta-tiers.json').catch(()=>null);
    if(version!==renderVersion)return;
    patch=backup?.patches?.sort((a,b)=>b.patch.localeCompare(a.patch,'en',{numeric:true}))[0];
  }
  board.className='patch-board';
  if(!patch?.lists){
    board.innerHTML='<div class="empty">Không tải được Tier list. <button class="button secondary">Thử lại</button></div>';
    board.querySelector('button').onclick=()=>tierList(version);
    return;
  }
  const lanes={...roleNames,adc:'Đường dưới'};
  board.innerHTML=`<div class="patch-tools"><div class="role-tabs">${Object.entries(lanes).map(([key,label])=>`<button data-lane="${key}">${label}</button>`).join('')}</div>
    <span class="pill">Bản ${escapeHtml(patch.patch)}</span></div><div id="tier-results" aria-live="polite"></div>`;
  const buttons=board.querySelectorAll('[data-lane]');
  const byId=new Map(champions.map(c=>[Number(c.key),c]));
  function draw(){
    buttons.forEach(b=>{
      const active=b.dataset.lane===tierRole;
      b.classList.toggle('active',active);
      b.setAttribute('aria-pressed',String(active));
    });
    const rows=patch.lists[tierRole].rows;
    const levels=['S+','S','S-','A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-'];
    $('#tier-results').innerHTML=rows.length?levels.map(level=>{
      const group=rows.filter(r=>r.level===level);
      if(!group.length)return '';
      return `<section class="tier-row tier-row-${level[0]}"><div class="tier-label">${level}</div><div class="patch-members">${group.map(r=>{
        const c=byId.get(r.champion);
        return `<a class="patch-pick" ${c?`href="${championUrl(c)}"`:''}>
          ${c?portrait(c):'<span>?</span>'}<div><strong>${c?escapeHtml(c.name):'#'+Number(r.champion)}</strong><small>${lanes[r.role]} · ${r.games.toLocaleString('vi-VN')} trận</small></div>
          <div class="patch-rate"><b>${r.rate.toFixed(2)}%</b><small>Chọn ${r.pick}%</small></div>
          <i style="width:${r.rate}%"></i></a>`;
      }).join('')}</div></section>`;
    }).join(''):'<p class="empty">Chưa có dữ liệu cho vị trí này.</p>';
  }
  buttons.forEach(b=>b.onclick=()=>{tierRole=b.dataset.lane;draw();});
  draw();
}
const tabs = { players:'Top người chơi', build:'Tổng quan & Build',counters:'Khắc chế',synergies:'Phối hợp',abilities:'Kỹ năng' };
async function championDetail(c, tab, version) {
  if (!tabs[tab]) return notFound();
  if(tab==='players'){location.hash=`/rankings/${c.id}`;return;}
  const s = stats(c);
  app.innerHTML = `<div class="eyebrow"><a href="#/champions">TƯỚNG</a><span class="muted">/</span>${escapeHtml(c.name.toUpperCase())}</div><section class="champion-hero"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg" alt="${escapeHtml(c.name)}"><div class="champion-hero-content">${portrait(c)}<div><div class="eyebrow">${roles(c).map(r => roleNames[r].toUpperCase()).join(' · ')}</div><h1>${escapeHtml(c.name)}</h1><p>${escapeHtml(c.title)}</p></div></div></section><div class="mode-tabs">${Object.entries(tabs).map(([id, name]) => `<a href="${championUrl(c, id)}" class="${tab === id ? 'active' : ''}">${name}</a>`).join('')}</div><div class="stats-row"><div class="stat-box"><small>Tier minh họa</small><strong>${tier(c, tab)}</strong></div><div class="stat-box"><small>Tỉ lệ thắng mẫu</small><strong class="green">${s.win}%</strong></div><div class="stat-box"><small>Tỉ lệ chọn mẫu</small><strong>${s.pick}%</strong></div><div class="stat-box"><small>Tỉ lệ cấm mẫu</small><strong>${s.ban}%</strong></div><div class="stat-box"><small>Số trận mẫu</small><strong>${s.games.toLocaleString('vi')}</strong></div></div><div id="detail-body"><div class="loading">Đang tải thông tin tướng…</div></div>`;
  try {
    if (!detailCache.has(c.id)) {
      const response = await fetch(`assets/champions/${c.id}.json`);
      if (!response.ok) throw new Error('Không thể tải dữ liệu tướng.');
      const data = await response.json(); detailCache.set(c.id, data.data[c.id]);
    }
    if (version !== renderVersion) return;
    const detail = detailCache.get(c.id);
    if (tab === 'abilities') renderAbilities(detail);
    else if (tab === 'counters' || tab === 'synergies') renderMatchups(c, tab);
    else renderBuild(c, detail);
  } catch { if (version === renderVersion) $('#detail-body').innerHTML = '<div class="empty"><h2>Chưa tải được dữ liệu tướng</h2><button class="button" data-retry>Thử lại</button></div>'; }
}
function preferredItems(c) {
  const tags = c.tags;
  let ids = tags.includes('Marksman') ? ['1055','2003','3006','6672','3031','3085','3036','3072'] : tags.includes('Mage') ? ['1056','2003','3020','6655','4645','3089','3135','3157'] : tags.includes('Support') ? ['3865','2003','3158','6617','3504','3107','3190','3222'] : tags.includes('Tank') ? ['1054','2003','3047','3068','3084','3075','3143','2504'] : tags.includes('Assassin') ? ['1036','2003','3158','6692','3142','3814','6694','3026'] : ['1054','2003','3047','3078','3053','3071','6333','3026'];
  return ids.filter(id => items[id]);
}
function itemIcon(id) { return `<button class="item-button" data-item="${id}" aria-label="${escapeHtml(items[id]?.name || id)}"><img class="item-icon" src="assets/item-icons/${id}.png" alt="${escapeHtml(items[id]?.name || id)}" loading="lazy" width="64" height="64"></button>`; }
function renderBuild(c, detail) {
  const ids = preferredItems(c);
  const primary = runes.find(r => r.key === (c.tags.includes('Mage') || c.tags.includes('Assassin') ? 'Domination' : c.tags.includes('Tank') || c.tags.includes('Support') ? 'Resolve' : 'Precision'));
  const secondary = runes.find(r => r.key === (primary.key === 'Precision' ? 'Domination' : 'Sorcery'));
  const abilityOrder = c.tags.includes('Support') ? ['E','W','Q'] : ['Q','W','E'];
  const levels = [abilityOrder[0],abilityOrder[1],abilityOrder[2],abilityOrder[0],abilityOrder[0],'R',abilityOrder[0],abilityOrder[1],abilityOrder[0],abilityOrder[1],'R',abilityOrder[1],abilityOrder[1],abilityOrder[2],abilityOrder[2],'R',abilityOrder[2],abilityOrder[2]];
  $('#detail-body').innerHTML = `<div class="detail-grid"><section class="panel"><div class="panel-header"><h3>Ngọc bổ trợ</h3><span class="pill">BUILD MẪU</span></div><div class="panel-content rune-columns">${[primary,secondary].map((r, i) => `<div><div class="rune-heading"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt="">${escapeHtml(r.name)}</div>${r.slots.slice(i ? 1 : 0, i ? 3 : 4).map(slot => { const rune = slot.runes[0]; return `<div class="rune-line"><img src="https://ddragon.leagueoflegends.com/cdn/img/${rune.icon}" alt="" title="${escapeHtml(plain(rune.shortDesc))}" loading="lazy"><span>${escapeHtml(rune.name)}</span></div>`; }).join('')}</div>`).join('')}</div></section><section class="panel"><div class="panel-header"><h3>Trang bị đề xuất</h3><a href="#/items" class="text-link">Tạo bộ trang bị ↗</a></div><div class="panel-content"><div class="build-label">Khởi đầu</div><div class="item-path">${ids.slice(0,2).map(itemIcon).join('')}</div><div class="build-label">Thứ tự lên đồ mẫu</div><div class="item-path">${ids.slice(2,6).map((id,i) => `${i ? '<span class="item-step">›</span>' : ''}${itemIcon(id)}`).join('')}</div><div class="build-label">Trang bị tình huống</div><div class="item-path">${ids.slice(6).map(itemIcon).join('')}</div></div></section><section class="panel"><div class="panel-header"><h3>Thứ tự nâng kỹ năng mẫu</h3><a href="${championUrl(c,'abilities')}" class="text-link">Xem kỹ năng ↗</a></div><div class="panel-content"><div class="skill-order">${abilityOrder.map((key,i) => `${i ? '<span class="muted">›</span>' : ''}<span class="skill-key">${key}</span>`).join('')}</div><div class="table-wrap"><div class="skill-table"><span></span>${Array.from({length:18},(_,i)=>`<span class="skill-level">${i+1}</span>`).join('')}${['Q','W','E','R'].map(key=>`<span class="skill-level">${key}</span>${levels.map(level=>`<span class="${level===key?'chosen':''}">${level===key?'●':'·'}</span>`).join('')}`).join('')}</div></div></div></section><section class="panel"><div class="panel-header"><h3>Câu chuyện của ${escapeHtml(c.name)}</h3><span class="pill">RIOT DATA DRAGON</span></div><div class="panel-content"><p class="muted" style="font-size:11px">${safeDescription(detail.lore)}</p><div class="skill-order">${detail.spells.map((spell,i)=>`<a href="${championUrl(c,'abilities')}" title="${escapeHtml(spell.name)}"><img class="item-icon" src="https://ddragon.leagueoflegends.com/cdn/${PATCH}/img/spell/${spell.image.full}" alt="${['Q','W','E','R'][i]}: ${escapeHtml(spell.name)}" loading="lazy"></a>`).join('')}</div></div></section></div>`;
}
function renderAbilities(c) {
  const abilities = [{name:c.passive.name,description:c.passive.description,key:'P',image:c.passive.image.full,passive:true}, ...c.spells.map((s,i) => ({...s,key:['Q','W','E','R'][i],image:s.image.full}))];
  $('#detail-body').innerHTML = `<div class="section-title"><div><h2>Bộ kỹ năng của ${escapeHtml(c.name)}</h2></div></div><section class="panel">${abilities.map(a=>`<article class="ability"><img src="https://ddragon.leagueoflegends.com/cdn/${PATCH}/img/${a.passive?'passive':'spell'}/${a.image}" alt="${escapeHtml(a.name)}"><div><h3><span class="accent">${a.key}</span> &nbsp; ${escapeHtml(a.name)}</h3><p>${safeDescription(a.description)}</p>${a.passive?'':`<div class="ability-meta">Hồi chiêu: ${escapeHtml(a.cooldownBurn)} giây &nbsp; · &nbsp; Tiêu hao: ${escapeHtml(a.costBurn)} &nbsp; · &nbsp; Tầm: ${escapeHtml(a.rangeBurn)}</div>`}</div></article>`).join('')}</section>`;
}
function renderMatchups(c, tab) {
  const synergy = tab === 'synergies';
  const others = champions.filter(x => x.id !== c.id && (synergy ? !roles(x).includes(roles(c)[0]) : roles(x).some(r=>roles(c).includes(r)))).sort((a,b)=>hash(a.id+c.id)-hash(b.id+c.id)).slice(0,12);
  $('#detail-body').innerHTML = `<section class="panel"><div class="panel-header"><h3>${synergy?'Đồng đội':'Đối thủ'} của ${escapeHtml(c.name)}</h3><span class="pill">DEMO MATCHUPS</span></div><div class="table-wrap"><table><thead><tr><th>Tướng</th><th>${synergy?'Tỉ lệ thắng cùng':'Tỉ lệ thắng đối đầu'} mẫu</th><th>Đánh giá mẫu</th><th>Số trận mẫu</th></tr></thead><tbody>${others.map((x,i)=>`<tr><td><a class="champion-cell" href="${championUrl(x)}">${portrait(x)}<div>${escapeHtml(x.name)}<small>${roleNames[roles(x)[0]]}</small></div></a></td><td class="${i<6?'green':''}">${(synergy?56-i*.6:44+i*.9).toFixed(1)}%</td><td class="muted">${synergy?(i<6?'Phối hợp tốt':'Tùy đội hình'):(i<6?'Khó đối đầu':'Cân bằng')}</td><td class="muted">${(300+hash(c.id+x.id)%4000).toLocaleString('vi')}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function validItems() { return Object.entries(items).filter(([id, item])=>item.maps?.['11'] && item.gold?.purchasable && !item.requiredAlly && !item.requiredChampion && item.inStore !== false && item.gold.total>0 && Number(id)<10000); }
const itemCategories = {all:'Tất cả',Damage:'Sát thương',SpellDamage:'Phép thuật',Armor:'Chống chịu',Boots:'Giày',Consumable:'Tiêu hao'};
function itemPage() {
  app.innerHTML = `${title('THE ARMORY','Trang bị cho mọi tình huống.')}<div id="builder"></div><div class="filters"><div class="role-tabs">${Object.entries(itemCategories).map(([key,name])=>`<button data-category="${key}" class="${state.itemCategory===key?'active':''}">${name}</button>`).join('')}</div><input class="search-field" id="item-search" placeholder="⌕  Tìm trang bị…" aria-label="Tìm trang bị" value="${escapeHtml(state.query)}"></div><div id="item-results"></div>`;
  updateBuilder();updateItems();$('#item-search').addEventListener('input',e=>{state.query=e.target.value;updateItems();});
}
function updateItems() { const list=validItems().filter(([,item])=>(state.itemCategory==='all'||item.tags.includes(state.itemCategory))&&searchText(plain(item.name)).includes(searchText(state.query))).sort((a,b)=>b[1].gold.total-a[1].gold.total);$('#item-results').innerHTML=`<div class="results-count">${list.length} trang bị</div>${list.length?`<div class="items-grid">${list.map(([id,item])=>`<button class="item-card" data-item="${id}"><img class="item-icon" src="assets/item-icons/${id}.png" alt="" loading="lazy"><div><strong>${escapeHtml(plain(item.name))}</strong><small>◉ ${item.gold.total.toLocaleString('vi')}</small></div></button>`).join('')}</div>`:'<div class="empty">Không tìm thấy trang bị phù hợp.</div>'}`; }
function updateBuilder() { itemBuild=itemBuild.filter(id=>items[id]);$('#builder').innerHTML=`<div class="builder"><strong>BỘ TRANG BỊ CỦA BẠN <small>(${itemBuild.length}/6)</small></strong>${itemBuild.map((id,i)=>`<button class="builder-remove" data-remove-item="${i}" aria-label="Bỏ ${escapeHtml(items[id].name)}"><img class="item-icon" src="assets/item-icons/${id}.png" alt="${escapeHtml(items[id].name)}"></button>`).join('')}<span class="builder-total">◉ ${itemBuild.reduce((sum,id)=>sum+items[id].gold.total,0).toLocaleString('vi')} vàng</span>${itemBuild.length?'<button class="text-link icon-button" data-clear-build style="font-size:10px">Xóa bộ đồ</button>':''}</div>`; }
function showItem(id) {
  const item=items[id];if(!item)return;const dialog=$('#item-dialog');
  dialog.innerHTML=`<form method="dialog" class="dialog-head"><strong>CHI TIẾT TRANG BỊ</strong><button class="icon-button" aria-label="Đóng">✕</button></form><div class="item-dialog-title"><img class="item-icon" src="assets/item-icons/${id}.png" alt=""><div><h2>${escapeHtml(plain(item.name))}</h2><p style="color:#d6bb73;font-size:12px">◉ ${item.gold.total.toLocaleString('vi')} vàng</p></div></div><p class="item-description">${safeDescription(item.description)}</p>${item.from?.length?`<div class="item-path"><span class="muted">Ghép từ</span>${item.from.filter(x=>items[x]).map(itemIcon).join('')}</div>`:''}<div style="margin-top:24px"><button class="button" data-add-item="${id}" ${itemBuild.length>=6?'disabled':''}>${itemBuild.length>=6?'Bộ đồ đã đủ 6 ô':'＋ Thêm vào bộ trang bị'}</button><a class="text-link" href="#/items" style="margin-left:15px" data-close-dialog>Xem bộ trang bị ↗</a></div>`;
  if(!dialog.open)dialog.showModal();
}
function runePage() { app.innerHTML=`${title('CHOOSE YOUR PATH','Ngọc bổ trợ')}<div class="runes-grid">${runes.map(r=>`<section class="rune-card"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt=""><h3>${escapeHtml(r.name)}</h3>${r.slots.map(slot=>`<div style="border-top:1px solid var(--border);padding-top:15px">${slot.runes.map(n=>`<details class="rune-detail"><summary class="rune-line" style="cursor:pointer"><img src="https://ddragon.leagueoflegends.com/cdn/img/${n.icon}" alt="" loading="lazy"><span>${escapeHtml(n.name)}</span></summary><p style="font-size:10px;color:var(--muted);margin-bottom:14px;text-align:left">${safeDescription(n.longDesc)}</p></details>`).join('')}</div>`).join('')}</section>`).join('')}</div>`; }
function about(){app.innerHTML=`${title('ABOUT THE PROJECT','Được tạo cho cộng đồng.')}<article class="article-body"><h2>Rift Companion</h2><p>Project độc lập với giao diện tiếng Việt, phục vụ việc khám phá tướng, kỹ năng, trang bị và ngọc bổ trợ của Liên Minh Huyền Thoại.</p><h2>Nguồn Tier list</h2><p><a href="https://lolalytics.com/lol/tierlist/">LoLalytics</a> · Đơn/Đôi · Toàn cầu · Lục Bảo trở lên</p><h2>Dữ liệu thật và dữ liệu mẫu</h2><p>Tên tướng, cốt truyện, kỹ năng, trang bị, ngọc và hình ảnh lấy từ <a href="https://developer.riotgames.com/docs/lol#data-dragon" target="_blank" rel="noopener">Riot Data Dragon</a> phiên bản ${PATCH}. Dữ liệu được chụp tại thời điểm xây dựng; không tự cập nhật.</p><p>Trên thẻ tướng, tier, tỉ lệ thắng/chọn/cấm, số trận, phối hợp và khắc chế là dữ liệu minh họa được tạo cố định. Gợi ý trang bị/ngọc/kỹ năng là mẫu theo nhóm tướng, chưa qua phân tích trận đấu.</p><h2>Các trang tham khảo</h2><ul><li><a href="https://blitz.gg/lol" target="_blank" rel="noopener">Blitz — League of Legends</a></li><li><a href="https://blitz.gg/lol/champions/overview" target="_blank" rel="noopener">Blitz — Champion Stats</a></li><li><a href="https://blitz.gg/lol/tierlist" target="_blank" rel="noopener">Blitz — Tier List</a></li><li><a href="https://blitz.gg/lol/champions/Ahri/build" target="_blank" rel="noopener">Blitz — Ahri Build, Counters và Abilities</a></li></ul><h2>Dữ liệu người chơi</h2><p>Hồ sơ thật, lịch sử, chi tiết trận và thông thạo được cung cấp qua Riot API khi máy chủ có key hợp lệ. Bảng người chơi theo tướng chỉ xét hồ sơ và trận đã tải, không phải bảng toàn cầu. Công thức hiệu quả riêng được công khai ở trang <a href="#/formula">Công thức xếp hạng</a>. Hạng Riot không tham gia công thức.</p><h2>Lưu trữ</h2><p>Bộ trang bị được lưu trong localStorage của trình duyệt này. Chưa có tài khoản hoặc đồng bộ giữa các thiết bị.</p><h2>Thông tin sở hữu</h2><p>Rift không liên kết hoặc được bảo trợ bởi Riot Games hay Blitz. League of Legends và hình ảnh tướng thuộc Riot Games. Thiết kế và tên gọi Rift được xây dựng riêng cho project này.</p></article>`;}
function notFound(){app.innerHTML='<div class="empty"><h2>Không tìm thấy trang</h2><a class="button" href="#/">Về tổng quan ↗</a></div>';}
let disposeTeam;
function route(){
  disposeTeam?.();disposeTeam=null;
  playerFeatures?.cancel();
  const version=++renderVersion;let parts;try{parts=decodeURIComponent(location.hash.slice(1)||'/').split('/').filter(Boolean);}catch{return notFound();}
  const page=parts[0]||'home';
  document.title=`${page==='home'?'League Companion':page==='champions'&&parts[1]?parts[1]:({team:'Đội tuyển tôi yêu',players:'Người chơi',rankings:'Top người chơi',match:'Chi tiết trận',formula:'Công thức xếp hạng',champions:'Tướng',tierlist:'Tier List',items:'Trang bị',runes:'Ngọc bổ trợ',about:'Thông tin'}[page]||'Không tìm thấy')} — RIFT`;
  document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===(page==='tierlist'&&parts[1]?parts[1]:page)));
  $('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');
  if(page==='players'&&parts[1]==='demo')return notFound();
  if(['players','rankings','match','formula'].includes(page))playerFeatures.render(parts);
  else if(page==='team'){
    app.innerHTML='<div class="loading">T1</div>';
    import('./team.mjs').then(({mountTeam})=>{
      if(version===renderVersion)disposeTeam=mountTeam(app,readLocal,writeLocal,parts[1]==='cups');
    }).catch(()=>{if(version===renderVersion)app.innerHTML='<div class="empty">Không tải được đội tuyển.</div>';});
  }
  else if(page==='home')home();
  else if(page==='champions'&&parts[1]){const c=champions.find(c=>c.id.toLowerCase()===parts[1].toLowerCase());c?championDetail(c,parts[2]||'build',version):notFound();}
  else if(page==='champions')championList();
  else if(page==='tierlist'&&!parts[1])tierList(version);
  else if(page==='items')itemPage();
  else if(page==='runes')runePage();
  else if(page==='about')about();
  else notFound();
}
function searchText(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/\s+/g, ' ');
}
function globalSearch() {
  const input = $('#global-search').value.trim();
  const results = $('#search-results');
  if (input.includes('#')) {
    const savedRegion = readLocal('rift-player-region', 'vn2');
    const region = typeof savedRegion === 'string' && /^[a-z]{2,4}\d?$/.test(savedRegion) ? savedRegion : 'vn2';
    const valid = /^[^#/?]{1,64}#[^#/?]{1,16}$/.test(input) && input.split('#').every(part => part.trim());
    results.innerHTML = valid
      ? `<a class="search-result" data-close-dialog href="#/players/${region}/${encodeURIComponent(input)}"><span>Tra cứu ${escapeHtml(input)}</span><small>${region.toUpperCase()} ↗</small></a>`
      : '<p class="empty">Nhập đủ Tên người chơi#TAG.</p>';
    results.innerHTML += '<a class="search-result" data-close-dialog href="#/players">Chọn máy chủ khác ↗</a>';
    return;
  }
  const q = searchText(input);
  const list = champions.filter(c => searchText(`${c.name} ${c.id}`).includes(q)).slice(0,6);
  const itemList = q ? validItems().filter(([,i]) => searchText(plain(i.name)).includes(q)).slice(0,4) : [];
  results.innerHTML = list.map(c=>`<a class="search-result" data-close-dialog href="${championUrl(c)}">${portrait(c)}<span>${escapeHtml(c.name)}</span><small>Tướng ↗</small></a>`).join('')+itemList.map(([id,i])=>`<button class="search-result" style="background:none;border:0;width:100%;color:inherit;text-align:left" data-search-item="${id}"><img class="portrait" src="assets/item-icons/${id}.png" alt=""><span>${escapeHtml(plain(i.name))}</span><small>Trang bị ↗</small></button>`).join('') || '<p class="empty">Không tìm thấy tướng hoặc trang bị.</p>';
}
$('#global-search').addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.isComposing || !event.target.value.trim()) return;
  event.preventDefault();
  $('#search-results .search-result')?.click();
});
function openSearch(){$('#search-dialog').showModal();$('#global-search').focus();globalSearch();}
document.addEventListener('click', e=>{
  const role=e.target.closest('[data-role]');if(role){state.role=role.dataset.role;route();return;}
  const view=e.target.closest('[data-view]');if(view){state.view=view.dataset.view;route();return;}
  const sort=e.target.closest('[data-sort]');if(sort){state.desc=state.sort===sort.dataset.sort?!state.desc:sort.dataset.sort!=='name';state.sort=sort.dataset.sort;if(location.hash==='#/'||!location.hash){location.hash='/champions';state.view='table';}else route();return;}
  const cat=e.target.closest('[data-category]');if(cat){state.itemCategory=cat.dataset.category;route();return;}
  const item=e.target.closest('[data-item]');if(item){showItem(item.dataset.item);return;}
  const searchItem=e.target.closest('[data-search-item]');if(searchItem){$('#search-dialog').close();showItem(searchItem.dataset.searchItem);return;}
  const add=e.target.closest('[data-add-item]');if(add&&itemBuild.length<6){itemBuild.push(add.dataset.addItem);writeLocal('rift-item-build',itemBuild);$('#item-dialog').close();if($('#builder'))updateBuilder();return;}
  const remove=e.target.closest('[data-remove-item]');if(remove){itemBuild.splice(Number(remove.dataset.removeItem),1);writeLocal('rift-item-build',itemBuild);updateBuilder();return;}
  if(e.target.closest('[data-clear-build]')){itemBuild=[];writeLocal('rift-item-build',itemBuild);updateBuilder();return;}
  if(e.target.closest('[data-close-dialog]'))document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  if(e.target.closest('[data-retry]'))route();
  if($('#sidebar').classList.contains('open')&&!e.target.closest('#sidebar')&&!e.target.closest('#menu-button')){$('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');}
});
$('#open-search').addEventListener('click',openSearch);$('#global-search').addEventListener('input',globalSearch);
$('#menu-button').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#menu-button').setAttribute('aria-expanded',String(open));});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='k'){e.preventDefault();$('#search-dialog').open?$('#search-dialog').close():openSearch();}if(e.key==='Escape'){$('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');}});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
window.addEventListener('hashchange',()=>{state.query='';route();window.scrollTo({top:0,behavior:'instant'});});
try{
  const responses=await Promise.all(['champions','items','runes'].map(name=>fetch(`assets/${name}.json`).then(r=>{if(!r.ok)throw new Error(`Không tải được ${name}`);return r.json();})));
  champions=Object.values(responses[0].data);items=responses[1].data;runes=responses[2];$('#champion-count').textContent=champions.length;playerFeatures=createPlayerFeatures({app,escapeHtml,champions,items,runes,portrait,championUrl,title,readLocal,writeLocal});route();
}catch(error){app.innerHTML='<div class="empty"><h2>Không tải được dữ liệu</h2><button class="button" onclick="location.reload()">Tải lại</button></div>';console.error(error);}
