import { createPlayerFeatures } from './players.js';
const PATCH = '16.21.1';
const $ = (s, root = document) => root.querySelector(s);
const app = $('#app');
const i18n = () => globalThis.RiftI18n;
const t = (key, vars) => (i18n()?.t ? i18n().t(key, vars) : key);
const numLocale = () => i18n()?.numLocale?.() || 'vi-VN';
const roleLabel = id => t('role.' + id);
const itemCatLabel = id => t('itemCat.' + id);
const tabLabel = id => t('tab.' + id);
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain = html => new DOMParser().parseFromString(String(html), 'text/html').body.textContent || '';
const safeDescription = html => escapeHtml(plain(html));
const readLocal = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const writeLocal = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { console.warn('Không lưu được dữ liệu trên trình duyệt.'); } };
const initialBuild = readLocal('rift-item-build', []);
let itemBuild = Array.isArray(initialBuild) ? initialBuild.filter(x => /^\d+$/.test(x)).slice(0, 6) : [];
let playerFeatures;
let champions = [], items = {}, runes = [], detailCache = new Map(), renderVersion = 0;
const localeCache = new Map();
let activeDataLang = 'vi';
let metaPatch = null, metaByRole = new Map(), metaPromise = null;
const TIER_LEVELS = ['S+','S','S-','A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-'];
const tierRank = level => { const idx = TIER_LEVELS.indexOf(level); return idx === -1 ? TIER_LEVELS.length : idx; };
function indexMetaPatch(patch) {
  if (!patch?.lists) return;
  metaPatch = patch;
  metaByRole = new Map();
  for (const [roleKey, list] of Object.entries(patch.lists)) {
    metaByRole.set(roleKey, new Map((list?.rows || []).map(r => [Number(r.champion), r])));
  }
}
async function ensureMetaPatch() {
  if (metaPromise) return metaPromise;
  metaPromise = (async () => {
    try {
      const r = await fetch('/api/meta', { cache: 'no-store' });
      if (r.ok) {
        const live = await r.json();
        if (live?.lists) { indexMetaPatch(live); return metaPatch; }
      }
    } catch {}
    return metaPatch;
  })();
  return metaPromise;
}
let state = { role: 'all', query: '', view: 'grid', sort: 'tier', desc: false, itemCategory: 'all' };
const ROLE_IDS = ['all','top','jungle','mid','adc','support'];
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
function stats(c, mode = 'all') {
  const key = Number(c.key);
  const roleKey = mode && metaByRole.has(mode) ? mode : (metaByRole.has(state.role) ? state.role : 'all');
  const row = metaByRole.get(roleKey)?.get(key) || metaByRole.get('all')?.get(key);
  if (row) {
    return {
      win: Number(row.rate).toFixed(2),
      pick: Number(row.pick).toFixed(2),
      ban: Number(row.ban).toFixed(2),
      games: Number(row.games) || 0,
      tier: row.level,
      role: row.role,
      rank: row.rank,
      live: true
    };
  }
  const n = hash(c.id + 'ranked'); const win = 47 + (n % 780) / 100;
  return { win: win.toFixed(1), pick: (1 + (n % 124) / 10).toFixed(1), ban: ((n % 221) / 10).toFixed(1), games: 1500 + n % 94000, tier: win >= 52.3 ? 'S' : win >= 50.4 ? 'A' : win >= 48.7 ? 'B' : 'C', live: false };
}
function portrait(c, cls = 'portrait') { return `<img class="${cls}" src="assets/portraits/${c.id}.png" alt="${escapeHtml(c.name)}" loading="lazy" width="120" height="120">`; }
function tier(c, mode) { const t = stats(c, mode).tier; return `<span class="tier tier-${t[0]}">${escapeHtml(t)}</span>`; }
const championUrl = (c, tab = 'build') => `#/champions/${encodeURIComponent(c.id)}/${tab}`;
function title(eyebrow, name) { return `<div class="page-heading"><div><div class="eyebrow"><i class="live-dot"></i>${eyebrow}</div><h1>${name}</h1></div></div>`; }
function roleTabs() { return `<div class="role-tabs" aria-label="${escapeHtml(t('common.filterByLane'))}">${ROLE_IDS.map(id => `<button data-role="${id}" class="${state.role === id ? 'active' : ''}" aria-pressed="${state.role === id}">${roleIcons[id]} &nbsp;${escapeHtml(roleLabel(id))}</button>`).join('')}</div>`; }
function filtered(mode = state.role) {
  const query = searchText(state.query);
  return champions
    .filter(c => (state.role === 'all' || roles(c).includes(state.role)) && (!query || searchText(`${c.name} ${c.id} ${c.title}`).includes(query)))
    .sort((a, b) => {
      const sa = stats(a, mode), sb = stats(b, mode);
      let value;
      if (state.sort === 'name') value = a.name.localeCompare(b.name, numLocale());
      else if (state.sort === 'tier') value = (tierRank(sa.tier) - tierRank(sb.tier)) || (Number(sb.win) - Number(sa.win));
      else value = Number(sa[state.sort]) - Number(sb[state.sort]);
      return state.desc ? -value : value;
    });
}
function championTable(list, mode = state.role, compact = false) { return `<div class="table-wrap"><table><thead><tr><th>#</th><th><button data-sort="name">${t('table.champion')}</button></th><th><button data-sort="tier">${t('table.tier')}</button></th><th><button data-sort="win">${t('table.win')}</button></th>${compact ? '' : `<th><button data-sort="pick">${t('table.pick')}</button></th><th><button data-sort="ban">${t('table.ban')}</button></th><th><button data-sort="games">${t('table.games')}</button></th>`}</tr></thead><tbody>${list.map((c, i) => { const s = stats(c, mode); const w = Math.min(100, Math.max(0, Number(s.win))); return `<tr><td class="rank-number">${String(i + 1).padStart(2, '0')}</td><td><a class="champion-cell" href="${championUrl(c)}">${portrait(c)}<div>${escapeHtml(c.name)}<small>${roles(c).map(r => roleLabel(r)).join(' · ')}</small></div></a></td><td>${tier(c, mode)}</td><td class="win-cell">${s.win}%<div class="win-bar"><i style="width:${w}%"></i></div></td>${compact ? '' : `<td>${s.pick}%</td><td>${s.ban}%</td><td class="muted">${s.games.toLocaleString(numLocale())}</td>`}</tr>`; }).join('')}</tbody></table></div>`; }
function card(c, mode = state.role) { return `<article class="champion-card"><span class="card-tier">${tier(c, mode)}</span><a href="${championUrl(c)}">${portrait(c, 'card-art')}<div class="card-info"><h3>${escapeHtml(c.name)}</h3><div class="card-stats"><span class="muted">${escapeHtml(roleLabel(stats(c, mode).role || roles(c)[0]))}</span><span class="green">${stats(c, mode).win}%</span></div></div></a></article>`; }
function home() {
  const savedRegion = readLocal('rift-player-region', 'vn2');
  const region = typeof savedRegion === 'string' && /^[a-z]{2,4}\d?$/.test(savedRegion) ? savedRegion : 'vn2';
  const regionsList = [
    ['vn2','🇻🇳'],['kr','🇰🇷'],['jp1','🇯🇵'],
    ['euw1','🌍'],['eun1','🌍'],['na1','🌎'],
    ['br1','🇧🇷'],['oc1','🌏'],['sg2','🇸🇬'],
    ['tw2','🇹🇼'],['ph2','🇵🇭'],['th2','🇹🇭']
  ].map(([id, flag]) => [id, `${flag} ${t('region.' + id)} (${id.toUpperCase()})`]);
  const recentRaw = readLocal('rift-recent-players', []);
  const recent = Array.isArray(recentRaw) ? recentRaw.filter(x => typeof x?.riotId === 'string' && x.region).slice(0, 3) : [];
  const quick = recent.length ? recent : [{ riotId: 'Hide on bush#KR1', region: 'kr' }];
  app.innerHTML = `${title(t('home.eyebrow'), t('home.heading'))}
  <section class="ryze-hero" id="ryze-hero">
    <div class="ryze-4d-stage" aria-hidden="true">
      <div class="ryze-portal-glow"></div>
      <div class="ryze-rune-ring ryze-rune-ring-outer"><svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="92" stroke="#85a8ff" stroke-width="1.2" stroke-dasharray="14 8 4 8"/><circle cx="100" cy="100" r="82" stroke="#58c7ff" stroke-width="0.9" opacity="0.7"/></svg></div>
      <div class="ryze-rune-ring"><svg viewBox="0 0 200 200" fill="none"><circle cx="100" cy="100" r="88" stroke="#58c7ff" stroke-width="2" stroke-dasharray="22 10"/><circle cx="100" cy="100" r="70" stroke="#f7d797" stroke-width="1.1" stroke-dasharray="6 10"/><polygon points="100,18 172,140 28,140" stroke="#7fcfff" stroke-width="1.2" opacity="0.75"/><polygon points="100,182 28,60 172,60" stroke="#b388ff" stroke-width="1.1" opacity="0.7"/></svg></div>
      <img class="ryze-art" src="assets/splashes/Ryze.jpg" alt="${escapeHtml(t('home.ryzeAlt'))}" fetchpriority="high">
    </div>
    <canvas class="ryze-fx-canvas" aria-hidden="true"></canvas>
    <div class="ryze-hero-body">
      <div class="eyebrow"><i class="live-dot"></i>${t('home.ryzeEyebrow')}</div>
      <h2>${t('home.ryzeTitle')}</h2>
      <form id="player-search-form" class="player-search-form">
        <label><span>${t('home.serverLabel')}</span><select name="region" aria-label="${escapeHtml(t('home.serverAria'))}">${regionsList.map(([id, label]) => `<option value="${id}" ${region === id ? 'selected' : ''}>${escapeHtml(label)}</option>`).join('')}</select></label>
        <label class="riot-id-field"><span>${t('home.riotIdLabel')}</span><input name="riotId" pattern="[^#]+#[^#]+" required maxlength="82" placeholder="${escapeHtml(t('home.riotIdPlaceholder'))}" aria-label="${escapeHtml(t('home.riotIdAria'))}" autocomplete="off"></label>
        <button class="button" type="submit">${t('home.searchSubmit')}</button>
      </form>
      <div class="ryze-quick-row"><span>${t('home.suggestions')}</span>${quick.map(x => `<a class="ryze-chip" href="#/players/${encodeURIComponent(x.region)}/${encodeURIComponent(x.riotId)}">${escapeHtml(x.riotId)}<small>${escapeHtml(String(x.region).toUpperCase())}</small></a>`).join('')}</div>
    </div>
    <div class="ryze-hero-caption">${t('home.ryzeCaption')}</div>
  </section>
  <section class="esports-section" aria-label="${escapeHtml(t('home.scheduleHeading'))}">
    <div class="esports-head">
      <h2>${t('home.scheduleHeading')}</h2>
    </div>
    <div id="esports-schedule"><div class="loading">${t('home.scheduleLoading')}</div></div>
  </section>`;
}
function championList() {
  const patchLabel = metaPatch?.patch ? `<span class="pill">${escapeHtml(t('common.patch',{patch:metaPatch.patch}))}</span>` : '';
  const sortOptions = [['tier',t('champions.sort.tier')],['win',t('champions.sort.win')],['pick',t('champions.sort.pick')],['ban',t('champions.sort.ban')],['games',t('champions.sort.games')],['name',t('champions.sort.name')]];
  app.innerHTML = `${title(t('champions.eyebrow'), t('champions.heading'))}<div class="filters">${roleTabs()}<div class="filter-right">${patchLabel}<select id="champion-sort" class="select-field" aria-label="${escapeHtml(t('common.sortBy'))}">${sortOptions.map(([id,label])=>`<option value="${id}" ${state.sort===id?'selected':''}>${escapeHtml(label)}</option>`).join('')}</select><input id="champion-search" class="search-field" placeholder="${escapeHtml(t('champions.searchPlaceholder'))}" aria-label="${escapeHtml(t('champions.searchAria'))}" value="${escapeHtml(state.query)}"><div class="view-switch"><button data-view="grid" class="${state.view === 'grid' ? 'active' : ''}" aria-label="${escapeHtml(t('common.viewGrid'))}">▦</button><button data-view="table" class="${state.view === 'table' ? 'active' : ''}" aria-label="${escapeHtml(t('common.viewTable'))}">☷</button></div></div></div><div id="list-results"></div>`;
  updateList();
  $('#champion-search').addEventListener('input', e => { state.query = e.target.value; updateList(); });
  $('#champion-sort')?.addEventListener('change', e => {
    state.sort = e.target.value;
    state.desc = !['tier', 'name'].includes(state.sort);
    updateList();
  });
  ensureMetaPatch().then(() => { if (location.hash.startsWith('#/champions') && $('#list-results')) updateList(); });
}
function updateList() {
  const list = filtered();
  $('#list-results').innerHTML = `<div class="results-count">${t('champions.count',{n:list.length})} ${state.role !== 'all' ? `· ${escapeHtml(roleLabel(state.role))}` : ''}</div>${list.length ? state.view === 'grid' ? `<div class="champions-grid">${list.map(c => card(c)).join('')}</div>` : `<div class="panel">${championTable(list)}</div>` : `<div class="empty"><h2>${t('champions.empty')}</h2><a class="button" href="#/champions">${t('champions.explore')}</a></div>`}`;
}
let tierRole='all';
async function tierList(version) {
  app.innerHTML=`${title(t('tierlist.eyebrow'),t('tierlist.heading'))}<section id="patch-board" class="loading">${t('common.loading')}</section>`;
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
  if(patch?.lists)indexMetaPatch(patch);
  board.className='patch-board';
  if(!patch?.lists){
    board.innerHTML=`<div class="empty">${t('tierlist.error')} <button class="button secondary">${t('common.retry')}</button></div>`;
    board.querySelector('button').onclick=()=>tierList(version);
    return;
  }
  const laneIds=['all','top','jungle','mid','adc','support'];
  const laneText=k=>k==='adc'?roleLabel('bottom'):roleLabel(k);
  board.innerHTML=`<div class="patch-tools"><div class="role-tabs">${laneIds.map(key=>`<button data-lane="${key}">${escapeHtml(laneText(key))}</button>`).join('')}</div>
    <span class="pill">${escapeHtml(t('common.patch',{patch:patch.patch}))}</span></div><div id="tier-results" aria-live="polite"></div>`;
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
          ${c?portrait(c):'<span>?</span>'}<div><strong>${c?escapeHtml(c.name):'#'+Number(r.champion)}</strong><small>${escapeHtml(laneText(r.role))} · ${t('tierlist.gamesCount',{n:r.games.toLocaleString(numLocale())})}</small></div>
          <div class="patch-rate"><b>${r.rate.toFixed(2)}%</b><small>${t('tierlist.pickRate',{pick:r.pick})}</small></div>
          <i style="width:${r.rate}%"></i></a>`;
      }).join('')}</div></section>`;
    }).join(''):`<p class="empty">${t('tierlist.emptyLane')}</p>`;
  }
  buttons.forEach(b=>b.onclick=()=>{tierRole=b.dataset.lane;draw();});
  draw();
}
const TAB_IDS = ['players','build','counters','synergies','abilities'];
async function championDetail(c, tab, version) {
  if (!TAB_IDS.includes(tab)) return notFound();
  if(tab==='players'){location.hash=`/rankings/${c.id}`;return;}
  const s = stats(c, 'all');
  const labelSuffix = s.live && metaPatch?.patch ? ` (${t('common.patch',{patch:metaPatch.patch})})` : ` ${t('common.sample')}`;
  const sampleSuffix = s.live ? '' : ` ${t('common.sample')}`;
  app.innerHTML = `<div class="eyebrow"><a href="#/champions">${t('detail.backChampions')}</a><span class="muted">/</span>${escapeHtml(c.name.toUpperCase())}</div><section class="champion-hero"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg" alt="${escapeHtml(c.name)}"><div class="champion-hero-content">${portrait(c)}<div><div class="eyebrow">${roles(c).map(r => roleLabel(r).toUpperCase()).join(' · ')}</div><h1>${escapeHtml(c.name)}</h1><p>${escapeHtml(c.title)}</p></div></div></section><div class="mode-tabs">${TAB_IDS.map(id => `<a href="${championUrl(c, id)}" class="${tab === id ? 'active' : ''}">${escapeHtml(tabLabel(id))}</a>`).join('')}</div><div class="stats-row"><div class="stat-box"><small>${t('detail.tier')}${escapeHtml(labelSuffix)}</small><strong>${tier(c, 'all')}</strong></div><div class="stat-box"><small>${t('detail.winRate')}${escapeHtml(sampleSuffix)}</small><strong class="green">${s.win}%</strong></div><div class="stat-box"><small>${t('detail.pickRate')}${escapeHtml(sampleSuffix)}</small><strong>${s.pick}%</strong></div><div class="stat-box"><small>${t('detail.banRate')}${escapeHtml(sampleSuffix)}</small><strong>${s.ban}%</strong></div><div class="stat-box"><small>${t('detail.games')}${escapeHtml(sampleSuffix)}</small><strong>${s.games.toLocaleString(numLocale())}</strong></div></div><div id="detail-body"><div class="loading">${t('detail.loading')}</div></div>`;
  try {
    const cacheKey = `${activeDataLang}:${c.id}`;
    if (!detailCache.has(cacheKey)) {
      let data = null;
      if (activeDataLang !== 'vi' && i18n()?.ddLocale) {
        const remote = await fetch(`https://ddragon.leagueoflegends.com/cdn/${PATCH}/data/${i18n().ddLocale()}/champion/${c.id}.json`).catch(() => null);
        if (remote?.ok) data = await remote.json().catch(() => null);
      }
      if (!data) {
        const response = await fetch(`assets/champions/${c.id}.json`);
        if (!response.ok) throw new Error(t('detail.loadError'));
        data = await response.json();
      }
      detailCache.set(cacheKey, data.data[c.id]);
    }
    if (version !== renderVersion) return;
    const detail = detailCache.get(cacheKey);
    if (tab === 'abilities') renderAbilities(detail);
    else if (tab === 'counters' || tab === 'synergies') renderMatchups(c, tab);
    else renderBuild(c, detail);
  } catch { if (version === renderVersion) $('#detail-body').innerHTML = `<div class="empty"><h2>${t('detail.loadError')}</h2><button class="button" data-retry>${t('common.retry')}</button></div>`; }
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
  $('#detail-body').innerHTML = `<div class="detail-grid"><section class="panel"><div class="panel-header"><h3>${t('detail.runesTitle')}</h3><span class="pill">${t('detail.sampleBuildPill')}</span></div><div class="panel-content rune-columns">${[primary,secondary].map((r, i) => `<div><div class="rune-heading"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt="">${escapeHtml(r.name)}</div>${r.slots.slice(i ? 1 : 0, i ? 3 : 4).map(slot => { const rune = slot.runes[0]; return `<div class="rune-line"><img src="https://ddragon.leagueoflegends.com/cdn/img/${rune.icon}" alt="" title="${escapeHtml(plain(rune.shortDesc))}" loading="lazy"><span>${escapeHtml(rune.name)}</span></div>`; }).join('')}</div>`).join('')}</div></section><section class="panel"><div class="panel-header"><h3>${t('detail.recommendedItems')}</h3><a href="#/items" class="text-link">${t('detail.openBuilder')}</a></div><div class="panel-content"><div class="build-label">${t('detail.starterItems')}</div><div class="item-path">${ids.slice(0,2).map(itemIcon).join('')}</div><div class="build-label">${t('detail.coreOrder')}</div><div class="item-path">${ids.slice(2,6).map((id,i) => `${i ? '<span class="item-step">›</span>' : ''}${itemIcon(id)}`).join('')}</div><div class="build-label">${t('detail.situational')}</div><div class="item-path">${ids.slice(6).map(itemIcon).join('')}</div></div></section><section class="panel"><div class="panel-header"><h3>${t('detail.skillOrder')}</h3><a href="${championUrl(c,'abilities')}" class="text-link">${t('detail.viewAbilities')}</a></div><div class="panel-content"><div class="skill-order">${abilityOrder.map((key,i) => `${i ? '<span class="muted">›</span>' : ''}<span class="skill-key">${key}</span>`).join('')}</div><div class="table-wrap"><div class="skill-table"><span></span>${Array.from({length:18},(_,i)=>`<span class="skill-level">${i+1}</span>`).join('')}${['Q','W','E','R'].map(key=>`<span class="skill-level">${key}</span>${levels.map(level=>`<span class="${level===key?'chosen':''}">${level===key?'●':'·'}</span>`).join('')}`).join('')}</div></div></div></section><section class="panel"><div class="panel-header"><h3>${t('detail.loreTitle',{name:escapeHtml(c.name)})}</h3><span class="pill">RIOT DATA DRAGON</span></div><div class="panel-content"><p class="muted" style="font-size:11px">${safeDescription(detail.lore)}</p><div class="skill-order">${detail.spells.map((spell,i)=>`<a href="${championUrl(c,'abilities')}" title="${escapeHtml(spell.name)}"><img class="item-icon" src="https://ddragon.leagueoflegends.com/cdn/${PATCH}/img/spell/${spell.image.full}" alt="${['Q','W','E','R'][i]}: ${escapeHtml(spell.name)}" loading="lazy"></a>`).join('')}</div></div></section></div>`;
}
function renderAbilities(c) {
  const abilities = [{name:c.passive.name,description:c.passive.description,key:'P',image:c.passive.image.full,passive:true}, ...c.spells.map((s,i) => ({...s,key:['Q','W','E','R'][i],image:s.image.full}))];
  $('#detail-body').innerHTML = `<div class="section-title"><div><h2>${t('detail.abilitiesTitle',{name:escapeHtml(c.name)})}</h2></div></div><section class="panel">${abilities.map(a=>`<article class="ability"><img src="https://ddragon.leagueoflegends.com/cdn/${PATCH}/img/${a.passive?'passive':'spell'}/${a.image}" alt="${escapeHtml(a.name)}"><div><h3><span class="accent">${a.key}</span> &nbsp; ${escapeHtml(a.name)}</h3><p>${safeDescription(a.description)}</p>${a.passive?'':`<div class="ability-meta">${t('detail.cooldown',{val:escapeHtml(a.cooldownBurn)})} &nbsp; · &nbsp; ${t('detail.cost',{val:escapeHtml(a.costBurn)})} &nbsp; · &nbsp; ${t('detail.range',{val:escapeHtml(a.rangeBurn)})}</div>`}</div></article>`).join('')}</section>`;
}
function renderMatchups(c, tab) {
  const synergy = tab === 'synergies';
  const others = champions.filter(x => x.id !== c.id && (synergy ? !roles(x).includes(roles(c)[0]) : roles(x).some(r=>roles(c).includes(r)))).sort((a,b)=>hash(a.id+c.id)-hash(b.id+c.id)).slice(0,12);
  $('#detail-body').innerHTML = `<section class="panel"><div class="panel-header"><h3>${synergy?t('detail.synergyTitle',{name:escapeHtml(c.name)}):t('detail.counterTitle',{name:escapeHtml(c.name)})}</h3><span class="pill">DEMO MATCHUPS</span></div><div class="table-wrap"><table><thead><tr><th>${t('detail.colChampion')}</th><th>${synergy?t('detail.colSynergyWin'):t('detail.colCounterWin')}</th><th>${t('detail.colRating')}</th><th>${t('detail.colGames')}</th></tr></thead><tbody>${others.map((x,i)=>`<tr><td><a class="champion-cell" href="${championUrl(x)}">${portrait(x)}<div>${escapeHtml(x.name)}<small>${escapeHtml(roleLabel(roles(x)[0]))}</small></div></a></td><td class="${i<6?'green':''}">${(synergy?56-i*.6:44+i*.9).toFixed(1)}%</td><td class="muted">${synergy?(i<6?t('detail.goodSynergy'):t('detail.compDependent')):(i<6?t('detail.hardMatchup'):t('detail.evenMatchup'))}</td><td class="muted">${(300+hash(c.id+x.id)%4000).toLocaleString(numLocale())}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function validItems() { return Object.entries(items).filter(([id, item])=>item.maps?.['11'] && item.gold?.purchasable && !item.requiredAlly && !item.requiredChampion && item.inStore !== false && item.gold.total>0 && Number(id)<10000); }
const ITEM_CAT_IDS = ['all','Damage','SpellDamage','Armor','Boots','Consumable'];
function itemPage() {
  app.innerHTML = `${title(t('items.eyebrow'),t('items.heading'))}<div id="builder"></div><div class="filters"><div class="role-tabs">${ITEM_CAT_IDS.map(key=>`<button data-category="${key}" class="${state.itemCategory===key?'active':''}">${escapeHtml(itemCatLabel(key))}</button>`).join('')}</div><input class="search-field" id="item-search" placeholder="${escapeHtml(t('items.searchPlaceholder'))}" aria-label="${escapeHtml(t('items.searchAria'))}" value="${escapeHtml(state.query)}"></div><div id="item-results"></div>`;
  updateBuilder();updateItems();$('#item-search').addEventListener('input',e=>{state.query=e.target.value;updateItems();});
}
function updateItems() { const list=validItems().filter(([,item])=>(state.itemCategory==='all'||item.tags.includes(state.itemCategory))&&searchText(plain(item.name)).includes(searchText(state.query))).sort((a,b)=>b[1].gold.total-a[1].gold.total);$('#item-results').innerHTML=`<div class="results-count">${t('items.count',{n:list.length})}</div>${list.length?`<div class="items-grid">${list.map(([id,item])=>`<button class="item-card" data-item="${id}"><img class="item-icon" src="assets/item-icons/${id}.png" alt="" loading="lazy"><div><strong>${escapeHtml(plain(item.name))}</strong><small>◉ ${item.gold.total.toLocaleString(numLocale())}</small></div></button>`).join('')}</div>`:`<div class="empty">${t('items.empty')}</div>`}`; }
function updateBuilder() { itemBuild=itemBuild.filter(id=>items[id]);$('#builder').innerHTML=`<div class="builder"><strong>${t('items.builderTitle')} <small>(${itemBuild.length}/6)</small></strong>${itemBuild.map((id,i)=>`<button class="builder-remove" data-remove-item="${i}" aria-label="${escapeHtml(t('items.removeAria',{name:items[id].name}))}"><img class="item-icon" src="assets/item-icons/${id}.png" alt="${escapeHtml(items[id].name)}"></button>`).join('')}<span class="builder-total">◉ ${itemBuild.reduce((sum,id)=>sum+items[id].gold.total,0).toLocaleString(numLocale())} ${t('common.gold')}</span>${itemBuild.length?`<button class="text-link icon-button" data-clear-build style="font-size:10px">${t('items.clearBuild')}</button>`:''}</div>`; }
function showItem(id) {
  const item=items[id];if(!item)return;const dialog=$('#item-dialog');
  dialog.innerHTML=`<form method="dialog" class="dialog-head"><strong>${t('items.dialogTitle')}</strong><button class="icon-button" aria-label="${escapeHtml(t('dialog.close'))}">✕</button></form><div class="item-dialog-title"><img class="item-icon" src="assets/item-icons/${id}.png" alt=""><div><h2>${escapeHtml(plain(item.name))}</h2><p style="color:#d6bb73;font-size:12px">◉ ${item.gold.total.toLocaleString(numLocale())} ${t('common.gold')}</p></div></div><p class="item-description">${safeDescription(item.description)}</p>${item.from?.length?`<div class="item-path"><span class="muted">${t('items.buildsFrom')}</span>${item.from.filter(x=>items[x]).map(itemIcon).join('')}</div>`:''}<div style="margin-top:24px"><button class="button" data-add-item="${id}" ${itemBuild.length>=6?'disabled':''}>${itemBuild.length>=6?t('items.buildFull'):t('items.addToBuild')}</button><a class="text-link" href="#/items" style="margin-left:15px" data-close-dialog>${t('items.viewBuild')}</a></div>`;
  if(!dialog.open)dialog.showModal();
}
function runePage() { app.innerHTML=`${title(t('runes.eyebrow'),t('runes.heading'))}<div class="runes-grid">${runes.map(r=>`<section class="rune-card"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt=""><h3>${escapeHtml(r.name)}</h3>${r.slots.map(slot=>`<div style="border-top:1px solid var(--border);padding-top:15px">${slot.runes.map(n=>`<details class="rune-detail"><summary class="rune-line" style="cursor:pointer"><img src="https://ddragon.leagueoflegends.com/cdn/img/${n.icon}" alt="" loading="lazy"><span>${escapeHtml(n.name)}</span></summary><p style="font-size:10px;color:var(--muted);margin-bottom:14px;text-align:left">${safeDescription(n.longDesc)}</p></details>`).join('')}</div>`).join('')}</section>`).join('')}</div>`; }
function about(){app.innerHTML=`${title(t('about.eyebrow'),t('about.heading'))}<article class="article-body">${t('about.html',{patch:PATCH})}</article>`;}
function notFound(){app.innerHTML=`<div class="empty"><h2>${t('common.notFoundPage')}</h2><a class="button" href="#/">${t('common.backHome')}</a></div>`;}
let disposeTeam;
function route(){
  disposeTeam?.();disposeTeam=null;
  playerFeatures?.cancel();
  const version=++renderVersion;let parts;try{parts=decodeURIComponent(location.hash.slice(1)||'/').split('/').filter(Boolean);}catch{return notFound();}
  const page=parts[0]||'home';
  const titleKey=({home:'title.home',team:'title.team',players:'title.players',rankings:'title.rankings',match:'title.match',formula:'title.formula',champions:'title.champions',tierlist:'title.tierlist',items:'title.items',runes:'title.runes',about:'title.about'})[page];
  document.title=`${page==='champions'&&parts[1]?parts[1]:(titleKey?t(titleKey):t('title.notFound'))} — RIFT`;
  document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===(page==='tierlist'&&parts[1]?parts[1]:page)));
  $('#sidebar').classList.remove('open');$('#menu-button').setAttribute('aria-expanded','false');
  if(page==='players'&&parts[1]==='demo')return notFound();
  if(['players','rankings','match','formula'].includes(page))playerFeatures.render(parts);
  else if(page==='team'){
    app.innerHTML='<div class="loading">T1</div>';
    import('./team.mjs').then(({mountTeam})=>{
      if(version===renderVersion)disposeTeam=mountTeam(app,readLocal,writeLocal,parts[1]==='cups');
    }).catch(()=>{if(version===renderVersion)app.innerHTML=`<div class="empty">${t('team.loadError')}</div>`;});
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
      ? `<a class="search-result" data-close-dialog href="#/players/${region}/${encodeURIComponent(input)}"><span>${escapeHtml(t('search.lookup',{id:input}))}</span><small>${region.toUpperCase()} ↗</small></a>`
      : `<p class="empty">${t('search.invalidRiotId')}</p>`;
    results.innerHTML += `<a class="search-result" data-close-dialog href="#/players">${t('search.otherRegion')}</a>`;
    return;
  }
  const q = searchText(input);
  const list = champions.filter(c => searchText(`${c.name} ${c.id}`).includes(q)).slice(0,6);
  const itemList = q ? validItems().filter(([,i]) => searchText(plain(i.name)).includes(q)).slice(0,4) : [];
  results.innerHTML = list.map(c=>`<a class="search-result" data-close-dialog href="${championUrl(c)}">${portrait(c)}<span>${escapeHtml(c.name)}</span><small>${t('search.championTag')}</small></a>`).join('')+itemList.map(([id,i])=>`<button class="search-result" style="background:none;border:0;width:100%;color:inherit;text-align:left" data-search-item="${id}"><img class="portrait" src="assets/item-icons/${id}.png" alt=""><span>${escapeHtml(plain(i.name))}</span><small>${t('search.itemTag')}</small></button>`).join('') || `<p class="empty">${t('search.empty')}</p>`;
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
  const sort=e.target.closest('[data-sort]');if(sort){state.desc=state.sort===sort.dataset.sort?!state.desc:!['name','tier'].includes(sort.dataset.sort);state.sort=sort.dataset.sort;if(location.hash==='#/'||!location.hash){location.hash='/champions';state.view='table';}else route();return;}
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
async function loadLocaleData(lang) {
  if (!localeCache.has(lang)) {
    const meta = i18n()?.getLangMeta?.(lang);
    const dd = meta?.dd;
    if (!dd || lang === 'vi') return;
    try {
      const base = `https://ddragon.leagueoflegends.com/cdn/${PATCH}/data/${dd}`;
      const [cRes, iRes, rRes] = await Promise.all([
        fetch(`${base}/champion.json`).then(r => (r.ok ? r.json() : null)),
        fetch(`${base}/item.json`).then(r => (r.ok ? r.json() : null)),
        fetch(`${base}/runesReforged.json`).then(r => (r.ok ? r.json() : null))
      ]);
      if (cRes?.data && iRes?.data && Array.isArray(rRes)) {
        localeCache.set(lang, {
          champions: Object.values(cRes.data),
          items: iRes.data,
          runes: rRes
        });
      } else {
        return;
      }
    } catch {
      return;
    }
  }
  if ((i18n()?.getLang?.() || 'vi') !== lang) return;
  const pack = localeCache.get(lang);
  if (!pack) return;
  champions = pack.champions;
  items = pack.items;
  runes = pack.runes;
  activeDataLang = lang;
  playerFeatures?.setData?.(pack);
  route();
}
try{
  const responses=await Promise.all([
    ...['champions','items','runes'].map(name=>fetch(`assets/${name}.json`).then(r=>{if(!r.ok)throw new Error(`Không tải được ${name}`);return r.json();})),
    fetch('assets/meta-tiers.json').then(r=>r.ok?r.json():null).catch(()=>null)
  ]);
  champions=Object.values(responses[0].data);items=responses[1].data;runes=responses[2];
  localeCache.set('vi',{champions,items,runes});
  const latestBackup=responses[3]?.patches?.sort((a,b)=>b.patch.localeCompare(a.patch,'en',{numeric:true}))[0];
  if(latestBackup?.lists)indexMetaPatch(latestBackup);
  $('#champion-count').textContent=champions.length;
  playerFeatures=createPlayerFeatures({app,escapeHtml,champions,items,runes,portrait,championUrl,title,readLocal,writeLocal});
  i18n()?.applyDomTranslations?.();
  i18n()?.mountLangSwitcher?.();
  route();
  const initialLang=i18n()?.getLang?.()||'vi';
  if(initialLang!=='vi')loadLocaleData(initialLang);
  i18n()?.onLangChange?.(nextLang=>{
    if(localeCache.has(nextLang)){
      const pack=localeCache.get(nextLang);
      champions=pack.champions;items=pack.items;runes=pack.runes;
      activeDataLang=nextLang;
      playerFeatures?.setData?.(pack);
      route();
    }else{
      route();
      loadLocaleData(nextLang);
    }
  });
}catch(error){app.innerHTML=`<div class="empty"><h2>${t('common.loadError')}</h2><button class="button" onclick="location.reload()">${t('common.reload')}</button></div>`;console.error(error);}
