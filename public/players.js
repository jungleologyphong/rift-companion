import { renderChampionBoard } from './champion-board.mjs';
import { mountTimeline } from './timeline.mjs';
import { demoBoard, demoMatch } from './demo-players.mjs';
import { t, numLocale, eligibilityReason } from './i18n.mjs';
const REGION_IDS=['vn2','kr','jp1','euw1','eun1','na1','br1','la1','la2','oc1','sg2','tw2','ph2','th2','tr1','ru','me1'];
const regionName=id=>t('region.'+id);
const REGIONS=new Proxy({},{get:(_,id)=>REGION_IDS.includes(id)?regionName(id):undefined,has:(_,id)=>REGION_IDS.includes(id),ownKeys:()=>REGION_IDS,getOwnPropertyDescriptor:(_,id)=>REGION_IDS.includes(id)?{enumerable:true,configurable:true,value:regionName(id)}:undefined});
const FLAGS={vn2:'🇻🇳',kr:'🇰🇷',jp1:'🇯🇵',euw1:'🌍',eun1:'🌍',na1:'🌎',br1:'🇧🇷',la1:'🌎',la2:'🌎',oc1:'🌏',sg2:'🇸🇬',tw2:'🇹🇼',ph2:'🇵🇭',th2:'🇹🇭',tr1:'🇹🇷',ru:'🇷🇺',me1:'🌍'};
const QUEUE_IDS=[0,420,440,450,400,430,1700];
const queueName=id=>t('queue.'+id);
const fmt=n=>Number(n||0).toLocaleString(numLocale());
const pct=(wins,n)=>n?`${(wins/n*100).toFixed(1)}%`:'—';
const duration=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const date=tVal=>tVal?new Date(tVal).toLocaleString(numLocale(),{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const TIER_KEYS=['IRON','BRONZE','SILVER','GOLD','PLATINUM','EMERALD','DIAMOND','MASTER','GRANDMASTER','CHALLENGER'];
const tiers=new Proxy({},{get:(_,k)=>TIER_KEYS.includes(k)?t('rank.'+k):undefined,has:(_,k)=>TIER_KEYS.includes(k)});
export function createPlayerFeatures({app,escapeHtml:e,champions,items,runes,portrait,championUrl,title,readLocal,writeLocal}){
  const getData=()=>{return {champions,items,runes};};
  let serial=0,profileState=null,boardState=null,matchState=null,spells={};
  const $=s=>document.querySelector(s);
  const cById=id=>champions.find(c=>Number(c.key)===Number(id));
  const safeRecent=readLocal('rift-recent-players',[]);
  let recent=Array.isArray(safeRecent)?safeRecent.filter(x=>typeof x?.riotId==='string'&&REGION_IDS.includes(x.region)).slice(0,5):[];
  const imgChamp=id=>{const c=cById(id);return c?portrait(c):'<span class="unknown-champion">?</span>';};
  const regionOptions=(value,all=false,external=false)=>`${all?`<option value="all" ${value==='all'?'selected':''}>${t('region.all')}</option>`:''}${REGION_IDS.filter(id=>!external||!['th2','ph2','me1'].includes(id)).map(id=>`<option value="${id}" ${value===id?'selected':''}>${FLAGS[id]} ${regionName(id)} (${id.toUpperCase()})</option>`).join('')}`;
  const playerUrl=p=>`#/players/${p.platform}/${encodeURIComponent(`${p.gameName}#${p.tagLine}`)}`;
  async function api(path){const r=await fetch(`/api/${path}`,{cache:'no-store',signal:AbortSignal.timeout(45000)});let body;try{body=await r.json();}catch{throw new Error(t('players.serviceUnavailable'));}if(!r.ok){const err=new Error(body.error?.message||t('players.errGeneric'));Object.assign(err,body.error,{status:r.status});throw err;}return body;}
  function errorCard(error,retry=''){return `<div class="empty player-error"><h2>${error.code==='RIOT_NOT_FOUND'?t('players.errNotFound'):error.code==='RIOT_KEY_INVALID'?t('players.errKeyInvalid'):error.code==='RIOT_NOT_CONFIGURED'?t('players.errNotConfigured'):t('players.errGeneric')}</h2><p>${e(error.message)}</p>${error.retryAfter?`<p>${t('players.retryAfter',{s:Number(error.retryAfter)})}</p>`:''}${retry?`<button class="button" data-player-retry>${retry}</button>`:''}</div>`;}
  function searchForm(region='vn2',riotId=''){return `<form id="player-search-form" class="player-search-form"><label><span>${t('home.serverLabel')}</span><select name="region" aria-label="${t('home.serverAria')}">${regionOptions(region)}</select></label><label class="riot-id-field"><span>${t('home.riotIdLabel')}</span><input name="riotId" pattern="[^#]+#[^#]+" required maxlength="82" value="${e(riotId)}" placeholder="${t('home.riotIdPlaceholder')}" aria-label="${t('home.riotIdAria')}" autocomplete="off"></label><button class="button" type="submit">${t('home.searchSubmit')}</button></form>`;}
  function serverBoard(token,searchSelect){
    const host=$('#server-board');
    const region=searchSelect||$('#ranking-region');
    const queue=$('#ladder-queue');
    const results=$('#ladder-results');
    let sequence=0;
    async function load(page=0){
      const request=++sequence;
      const id=region.value;
      const label=FLAGS[id]+' '+regionName(id);
      host.querySelector('h2').textContent=label+' · '+t('players.challengerSuffix');
      results.innerHTML=`<div class="loading">${t('players.ladderLoading')}</div>`;
      try{
        const d=await api(`ladder?region=${encodeURIComponent(id)}&queue=${queue.value}&page=${page}`);
        if(token!==serial||request!==sequence)return;
        if(!d.rows.length){
          results.innerHTML=`<p class="empty">${t('players.ladderEmpty')}</p>`;
          return;
        }
        results.innerHTML=`<div class="ladder-row ladder-head"><span>#</span><span>${t('players.colPlayer')}</span><span>${t('players.colPoints')}</span><span>${t('players.colWL')}</span><span>${t('players.colWinRate')}</span></div>
          ${d.rows.map(r=>{
            const name=r.gameName&&r.tagLine?`<a href="${playerUrl({...r,platform:id})}">${e(r.gameName)}<small>#${e(r.tagLine)}</small></a>`:t('common.hiddenName');
            return `<div class="ladder-row"><strong>${r.position}</strong><div>${name}</div><b class="accent">${fmt(r.leaguePoints)} LP</b><span>${fmt(r.wins)} / ${fmt(r.losses)}</span><span>${pct(r.wins,r.wins+r.losses)}</span></div>`;
          }).join('')}
          <div class="ladder-pages"><button class="button secondary" data-page="${page-1}" ${page===0?'disabled':''}>${t('common.prev')}</button>
          <small>${page*10+1}–${page*10+d.rows.length} / ${d.total}</small>
          <button class="button secondary" data-page="${page+1}" ${(page+1)*10>=d.total?'disabled':''}>${t('common.next')}</button></div>`;
        results.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>load(Number(b.dataset.page)));
      }catch(error){
        if(token!==serial||request!==sequence)return;
        results.innerHTML=`<div class="empty">${e(error.message)} <button class="button secondary">${t('common.retry')}</button></div>`;
        results.querySelector('button').onclick=()=>load(page);
      }
    }
    region.onchange=()=>{writeLocal('rift-player-region',region.value);load();};
    queue.onchange=()=>load();
    load();
  }
  function serverPanel(standalone){
    return `<section class="panel ladder" id="server-board"><div class="ladder-tools">
      <img src="assets/ranks/challenger.png" alt=""><div><div class="eyebrow">${t('players.ladderEyebrow')}</div><h2></h2></div>
      ${standalone?`<select id="ranking-region" class="select-field" aria-label="${t('home.serverAria')}">${regionOptions(readLocal('rift-player-region','vn2'))}</select>`:''}
      <select class="select-field" id="ladder-queue" aria-label="${t('players.ladderQueueAria')}"><option value="RANKED_SOLO_5x5">${t('queue.420')}</option><option value="RANKED_FLEX_SR">${t('queue.440')}</option></select></div>
      <div id="ladder-results" aria-live="polite"></div></section>`;
  }
  async function landing(token){
    app.innerHTML=`${title(t('players.eyebrow'),t('players.heading'))}<section class="player-search-hero"><img src="assets/splashes/Ahri.jpg" alt="Ahri" class="search-hero-art"><div class="player-search-content"><div class="eyebrow">${t('players.heroEyebrow')}</div><h2>${t('players.heroHeading')}</h2>${searchForm(readLocal('rift-player-region','vn2'))}</div></section>${recent.length?`<section class="recent-players"><div class="section-title"><h2>${t('players.recentHeading')}</h2><button data-clear-recent class="text-link" style="background:none">${t('players.clearRecent')}</button></div><div class="recent-chip-list">${recent.map(x=>`<a class="recent-chip" href="#/players/${x.region}/${encodeURIComponent(x.riotId)}"><span>◎</span>${e(x.riotId)}<small>${x.region.toUpperCase()}</small></a>`).join('')}</div></section>`:''}${serverPanel(false)}<div class="player-entry-grid"><a class="player-entry-card" href="#/rankings/Anivia"><span class="entry-icon">♛</span><div class="eyebrow">${t('players.cardEyebrow')}</div><h2>${t('players.cardHeading')}</h2><span class="text-link">${t('players.cardLink')}</span></a></div>`;
    serverBoard(token,$('#player-search-form select'));
  }
  function officialRank(p,queue='RANKED_SOLO_5x5'){
    const r=p.rank?.find(x=>x.queueType===queue);
    const tier=TIER_KEYS.includes(r?.tier)?r.tier:'UNRANKED';
    const division=['MASTER','GRANDMASTER','CHALLENGER'].includes(tier)?'':e(r?.rank||'');
    return `<span class="tier-line"><img alt="" src="assets/ranks/${tier.toLowerCase()}.png">${r?`${t('rank.'+tier)||e(r.tier)} ${division} <span class="accent">${fmt(r.leaguePoints)} LP</span>`:t('common.unranked')}</span>`;
  }
  function rankPanel(p){
    const queues=new Map([['RANKED_SOLO_5x5',t('queue.420')],['RANKED_FLEX_SR',t('queue.440')]]);
    for(const r of p.rank||[]) if(!queues.has(r.queueType)) queues.set(r.queueType,r.queueType);
    return `<section class="panel"><div class="panel-header"><h3>${t('players.rankByQueue')}</h3></div>${Array.from(queues,([key,label])=>{
      const r=p.rank?.find(x=>x.queueType===key);
      return `<div class="queue-rank"><strong>${e(label)}</strong>${officialRank(p,key)}${r?`<small>${t('players.wlSummary',{w:fmt(r.wins),l:fmt(r.losses),pct:pct(r.wins,r.wins+r.losses)})}</small>`:''}</div>`;
    }).join('')}</section>`;
  }

  function itemStrip(ids){return `<div class="match-items">${ids.map(id=>id?`<img src="${items[id]?`assets/item-icons/${id}.png`:`https://ddragon.leagueoflegends.com/cdn/16.21.1/img/item/${Number(id)}.png`}" alt="${e(items[id]?.name||t('players.itemFallback',{id}))}" title="${e(items[id]?.name||t('players.itemFallback',{id}))}" loading="lazy">`:'<span class="item-empty"></span>').join('')}</div>`;}
  function spellStrip(ids){return `<span class="spell-strip">${ids.map(id=>{const s=spells[id];return s?`<img src="https://ddragon.leagueoflegends.com/cdn/16.21.1/img/spell/${s.image.full}" alt="${e(s.name)}" title="${e(s.name)}">`:'';}).join('')}</span>`;}
  async function showProfile(region,id,token){
    profileState=null;
    app.innerHTML=`${title(t('players.profileEyebrow'),t('players.profileHeading'))}${searchForm(region,id)}<div id="player-profile-content" class="loading">${t('players.profileLoading')}</div>`;
    try{
      const p=await api(`player?region=${encodeURIComponent(region)}&riotId=${encodeURIComponent(id)}`);
      if(token!==serial)return;
      recent=[{region,riotId:`${p.gameName}#${p.tagLine}`},...recent.filter(x=>!(x.region===region&&x.riotId===`${p.gameName}#${p.tagLine}`))].slice(0,5);writeLocal('rift-recent-players',recent);
      profileState={player:p,games:[],nextStart:0,queue:420,champion:'all',hasMore:true,busy:false,token,failures:[]};

      $('#player-profile-content').className='';$('#player-profile-content').innerHTML=`<section class="player-profile-header"><div class="player-identity"><img class="player-profile-icon" src="${`https://ddragon.leagueoflegends.com/cdn/16.21.1/img/profileicon/${Number(p.icon)||0}.png`}" alt=""><div><div class="eyebrow">${e(REGION_IDS.includes(p.platform)?regionName(p.platform):p.platform)} <span>·</span> ${t('players.levelLabel',{n:fmt(p.level)})}</div><h1>${e(p.gameName)} <span>#${e(p.tagLine)}</span></h1><p>${officialRank(p)}</p><small>${t('players.syncedAt',{date:date(p.updatedAt)})}</small></div></div><a href="#/rankings/Anivia/performance/${p.platform}" class="button secondary">${t('players.viewChampBoard')}</a></section><div class="player-profile-columns"><aside>${rankPanel(p)}<section class="panel mastery-card"><div class="panel-header"><h3>${t('players.masteryHeading')}</h3><span class="pill">RIOT MASTERY</span></div><div class="mastery-list">${p.masteries.slice().sort((a,b)=>b.points-a.points).slice(0,8).map(m=>{const c=cById(m.championId);return `<a class="mastery-row" href="#/rankings/${c?.id||'Anivia'}/mastery/${p.platform}">${imgChamp(m.championId)}<div><strong>${e(c?.name||t('players.champFallback',{id:m.championId}))}</strong><small>${t('players.masteryLevel',{lv:fmt(m.level),pts:fmt(m.points)})}</small></div><span>↗</span></a>`;}).join('')||`<p class="panel-content muted">${t('players.masteryEmpty')}</p>`}</div></section></aside><section><div class="section-title"><div><h2>${t('players.historyHeading')}</h2></div><span id="history-count" class="pill">0</span></div><div class="history-filters"><select id="history-queue" class="select-field" aria-label="${t('players.filterQueueAria')}">${QUEUE_IDS.map(k=>`<option value="${k}" ${k===420?'selected':''}>${queueName(k)}</option>`).join('')}</select><select id="history-champion" class="select-field" aria-label="${t('players.filterChampAria')}"><option value="all">${t('players.allLoadedChamps')}</option>${champions.map(c=>`<option value="${c.key}">${e(c.name)}</option>`).join('')}</select></div><div id="history-summary"></div><div id="player-history"></div><div id="history-warning"></div><div class="history-more"><button class="button secondary" data-load-history>${t('players.loadMore')}</button></div></section></div>`;
      $('#history-queue').addEventListener('change',()=>{if(!profileState||profileState.busy)return;profileState.queue=Number($('#history-queue').value);profileState.games=[];profileState.nextStart=0;profileState.hasMore=true;profileState.failures=[];loadHistory(token);});
      $('#history-champion').addEventListener('change',()=>{if(!profileState)return;profileState.champion=$('#history-champion').value;renderHistory();});
      await loadHistory(token);
    }catch(error){if(token===serial){$('#player-profile-content').className='';$('#player-profile-content').innerHTML=errorCard(error,t('common.retry'));}}
  }
  async function loadHistory(token,retryStart=null){
    const s=profileState;if(!s||s.busy||(!s.hasMore&&retryStart===null))return;s.busy=true;
    const requestStart=retryStart===null?s.nextStart:retryStart;
    const button=$('[data-load-history]');if(button){button.disabled=true;button.textContent=t('players.loadingMatches');}
    const queueInput=$('#history-queue');if(queueInput)queueInput.disabled=true;
    try{const d=await api(`history?region=${s.player.platform}&puuid=${encodeURIComponent(s.player.puuid)}&start=${requestStart}&queue=${s.queue}`);
      if(token!==serial||s!==profileState)return;
      const known=new Set(s.games.map(m=>m.id));s.games.push(...d.games.filter(m=>!known.has(m.id)));s.games.sort((a,b)=>b.startedAt-a.startedAt);if(retryStart===null){s.nextStart=d.nextStart;s.hasMore=d.hasMore;}s.failures=[...s.failures.filter(f=>f.pageStart!==requestStart),...(d.failures||[]).map(f=>({...f,pageStart:requestStart}))];renderHistory();
    }catch(error){if(token===serial)$('#history-warning').innerHTML=`<div class="empty">${e(error.message)} ${error.retryAfter?t('players.retryAfter',{s:Number(error.retryAfter)}):''}</div>`;}
    finally{if(token===serial&&s===profileState){s.busy=false;if(button){button.disabled=!s.hasMore;button.textContent=s.hasMore?t('players.loadMore'):t('players.allLoaded');}if(queueInput)queueInput.disabled=false;}}
  }
  function renderHistory(){
    const s=profileState;if(!s)return;
    const games=s.games.filter(m=>(!s.queue||m.queue===s.queue)&&(s.champion==='all'||m.participants.find(p=>p.puuid===s.player.puuid)?.championId===Number(s.champion)));
    const rows=games.map(m=>({m,p:m.participants.find(p=>p.puuid===s.player.puuid)})).filter(x=>x.p);
    const wins=rows.filter(x=>x.p.win).length,kills=rows.reduce((v,x)=>v+x.p.kills,0),deaths=rows.reduce((v,x)=>v+x.p.deaths,0),assists=rows.reduce((v,x)=>v+x.p.assists,0);
    $('#history-count').textContent=t('players.historyCount',{shown:rows.length,total:s.games.length});
    $('#history-summary').innerHTML=`<div class="history-summary"><div><strong class="green">${pct(wins,rows.length)}</strong><small>${t('players.colWinRate')}</small></div><div><strong>${rows.length?((kills+assists)/Math.max(1,deaths)).toFixed(2):'—'}</strong><small>${t('players.overallKda')}</small></div><div><strong>${wins}W <span class="muted">/</span> ${rows.length-wins}L</strong><small>${t('players.shownMatches',{n:rows.length})}</small></div></div>`;
    $('#player-history').innerHTML=rows.length?`<div class="player-match-list">${rows.map(({m,p})=>{const c=cById(p.championId);return `<a class="player-match ${p.win?'victory':'defeat'}" href="#/match/${m.platform}/${m.id}/${encodeURIComponent(s.player.puuid)}"><div class="player-match-result"><strong>${p.remake?t('players.remake'):p.win?t('players.victory'):t('players.defeat')}</strong><small>${e(QUEUE_IDS.includes(m.queue)?queueName(m.queue):m.mode)} · ${duration(m.duration)}</small><small>${date(m.startedAt)}</small></div><div class="match-champion">${imgChamp(p.championId)}${spellStrip(p.spells)}<small>${e(c?.name||p.championName||'')}</small></div><div class="player-match-kda"><strong>${p.kills} <span>/ ${p.deaths} /</span> ${p.assists}</strong><small>${((p.kills+p.assists)/Math.max(1,p.deaths)).toFixed(2)} KDA · ${p.cs} CS</small></div>${itemStrip(p.items)}<span class="match-open">↗</span></a>`;}).join('')}</div>`:`<div class="empty"><h2>${t('players.noMatchingGames')}</h2></div>`;
    $('#history-warning').innerHTML=`${s.failures.length?`<div class="empty">${t('players.failedGames',{n:s.failures.length})} <button class="text-link" style="background:none" data-retry-matches>${t('players.retryFailedGames')}</button></div>`:''}`;
  }
  async function leaderboard(parts,token){
    if(!parts[1]){
      app.innerHTML=`${title(t('rank.eyebrow'),t('rank.heading'))}<div class="mode-tabs"><a class="active" href="#/rankings">${t('rank.byServer')}</a><a href="#/rankings/Anivia">${t('rank.byChampion')}</a></div>${serverPanel(true)}`;
      serverBoard(token);
      return;
    }
    const c=champions.find(x=>x.id.toLowerCase()===(parts[1]||'Anivia').toLowerCase());if(!c){app.innerHTML=`<div class="empty">${t('rank.champNotFound')}</div>`;return;}
    const metric=['mastery','performance'].includes(parts[2])?parts[2]:'lolalytics';
    const external=metric==='lolalytics';
    const region=external?(REGION_IDS.includes(parts[3])&&!['th2','ph2','me1'].includes(parts[3])?parts[3]:'all'):(parts[3]||readLocal('rift-player-region','vn2'));
    const demo=region==='demo',page=Math.max(0,Number(parts[4])||0);
    boardState={champion:c,metric,region,page};
    const url=(m=metric,r=region,p=0)=>`#/rankings/${c.id}/${m}/${r}/${p}`;
    app.innerHTML=`${title(t('players.cardEyebrow'),t('rank.champTopTitle',{name:e(c.name)}))}<section class="leaderboard-hero"><img src="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${c.id}_0.jpg" alt="${e(c.name)}"><div>${portrait(c)}<div><div class="eyebrow">${e(c.title.toUpperCase())}</div><h2>${e(c.name)}</h2></div></div><a class="button secondary" href="${championUrl(c)}">${t('rank.viewChamp')}</a></section><div class="mode-tabs"><a href="#/rankings">${t('rank.byServer')}</a><a class="${external?'active':''}" href="${url('lolalytics',demo?'all':region)}">${t('rank.tabLolalytics')}</a><a class="${metric==='performance'?'active':''}" href="${url('performance')}">${t('rank.tabPerf')}</a><a class="${metric==='mastery'?'active':''}" href="${url('mastery')}">${t('rank.tabMastery')}</a><a href="#/formula">${t('rank.tabFormula')}</a></div><div class="filters"><div class="filter-right"><select id="ranking-champion" class="select-field" aria-label="${t('rank.selectChampAria')}">${champions.map(x=>`<option value="${x.id}" ${c.id===x.id?'selected':''}>${e(x.name)}</option>`).join('')}</select><select id="ranking-region" class="select-field" aria-label="${t('rank.selectRegionAria')}">${regionOptions(region,true,external)}${external?'':`<option value="demo" ${demo?'selected':''}>${t('rank.demoOption')}</option>`}</select></div><span class="pill">${external?'LOLALYTICS':metric==='mastery'?'RIOT MASTERY POINTS':'RIFT CHAMPION V1'}</span></div><div id="leaderboard-results" class="loading">${t('rank.loadingBoard')}</div>`;
    $('#ranking-champion').addEventListener('change',()=>{location.hash=`/rankings/${$('#ranking-champion').value}/${metric}/${region}/0`;});
    $('#ranking-region').addEventListener('change',()=>{const r=$('#ranking-region').value;if(REGION_IDS.includes(r))writeLocal('rift-player-region',r);location.hash=`/rankings/${c.id}/${metric}/${r}/0`;});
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
      $('#leaderboard-results').innerHTML=`<div class="section-title"><div><h2>${t('rank.totalPlayers',{n:fmt(d.total)})} ${metric==='performance'?t('rank.eligible'):''}</h2><p>${t('rank.collectedMeta',{n:fmt(d.candidates),date:date(d.computedAt)})}${demo?t('rank.demoTag'):''}</p></div>${!demo?`<a class="text-link" href="${url(metric,'demo')}">${t('rank.viewDemo')}</a>`:''}</div>${d.rows.length?`${page===0?`<div class="leaderboard-podium">${d.rows.slice(0,3).map((p,i)=>`<a class="podium-card podium-${i}" ${demo?'':`href="${playerUrl(p)}"`}><span class="podium-place">0${i+1}</span><div><small>${demo?'DEMO':e(p.platform.toUpperCase())} · ${e(p.rank?.find(r=>r.queueType==='RANKED_SOLO_5x5')?.tier||'UNRANKED')}</small><h3>${e(p.gameName)} <span>#${e(p.tagLine)}</span></h3><strong>${metric==='mastery'?fmt(p.points):p.ranking.score.toFixed(1)} <small>${metric==='mastery'?t('rank.masteryPoints'):t('rank.perfScore')}</small></strong></div><span class="podium-arrow">↗</span></a>`).join('')}</div>`:''}<section class="panel"><div class="table-wrap"><table class="leaderboard-table"><thead><tr><th>#</th><th>${t('players.colPlayer')}</th><th>${t('rank.colRiotRank')}</th><th>${metric==='mastery'?t('rank.colMastery'):t('rank.colScore')}</th><th>${t('rank.colWinSample')}</th><th>${t('players.overallKda')}</th><th>${t('rank.col30Days')}</th><th>${t('rank.colFormula')}</th></tr></thead><tbody>${d.rows.map(p=>`<tr><td class="rank-number">${p.position}</td><td><a class="leaderboard-player" ${demo?'':`href="${playerUrl(p)}"`}><strong>${e(p.gameName)} <span>#${e(p.tagLine)}</span></strong><small>${e(p.platform.toUpperCase())} · ${t('rank.masteryLevelShort',{lv:fmt(p.masteryLevel)})}</small></a></td><td class="rank-label">${officialRank(p)}</td><td><strong class="accent">${metric==='mastery'?fmt(p.points):p.ranking.score.toFixed(1)}</strong>${metric==='performance'?`<small class="cell-sub">${fmt(p.points)} ${t('rank.colMastery')}</small>`:''}</td><td><span class="green">${pct(p.stats.wins,p.stats.games)}</span><small class="cell-sub">${t('rank.soloGamesLoaded',{n:fmt(p.stats.games)})}</small></td><td>${p.stats.games?((p.stats.kills+p.stats.assists)/Math.max(1,p.stats.deaths)).toFixed(2):'—'}</td><td>${t('rank.gamesShort',{n:fmt(p.stats.recent.games)})}<small class="cell-sub">${date(p.stats.lastPlayed)}</small></td><td><details class="score-breakdown"><summary>${t('rank.detailToggle')}</summary>${p.ranking.eligible?`<div><p>S90: ${p.ranking.base90.toFixed(2)}</p><p>S30: ${p.ranking.base30.toFixed(2)}</p><p>${t('rank.reliability')}: ×${p.ranking.reliability.toFixed(3)}</p><p>${t('rank.recentPenalty')}: ×${p.ranking.recentPenalty.toFixed(3)}</p><p>${t('rank.activity')}: ×${p.ranking.activity.toFixed(3)}</p></div>`:`<div>${e(eligibilityReason(p.ranking.reason))}</div>`}</details></td></tr>`).join('')}</tbody></table></div></section><div class="leaderboard-pagination">${page>0?`<a class="button secondary" href="${url(metric,region,page-1)}">${t('common.prevPage')}</a>`:''}<span class="muted">${t('common.page',{n:page+1})}</span>${d.hasMore?`<a class="button secondary" href="${url(metric,region,page+1)}">${t('common.nextPage')}</a>`:''}</div>`:`<div class="empty"><h2>${metric==='performance'?t('rank.noEligible'):t('rank.noProfiles')}</h2><a class="button" href="#/players">${t('rank.findPlayer')}</a><a class="text-link" href="${url(metric,'demo')}">${t('rank.viewDemo')}</a></div>`}`;
    }catch(error){if(token===serial){$('#leaderboard-results').className='';$('#leaderboard-results').innerHTML=errorCard(error,t('common.retry'));}}
  }
  async function showMatch(region,id,target,token){
    matchState=null;app.innerHTML=`${title(t('match.eyebrow'),t('match.heading'))}<div id="match-content" class="loading">${t('match.loading')}</div>`;
    try{const d=region==='demo'?{match:demoMatch(id)}:await api(`match?region=${encodeURIComponent(region)}&id=${encodeURIComponent(id)}`);if(token!==serial)return;matchState={match:d.match,target,tab:'overview',token};renderMatch();}
    catch(error){if(token===serial){$('#match-content').className='';$('#match-content').innerHTML=errorCard(error,t('common.retry'));}}
  }
  let stopTimeline;
  function renderMatch(){
    const s=matchState,m=s.match,demo=m.platform==='demo';const maxDamage=Math.max(1,...m.participants.map(p=>p.damage)),maxGold=Math.max(1,...m.participants.map(p=>p.gold));
    $('#match-content').className='';$('#match-content').innerHTML=`<div class="match-detail-heading"><div><span class="eyebrow">${e(m.id)} · ${demo?t('tl.demoPill'):e(m.platform.toUpperCase())}</span><h2>${e(QUEUE_IDS.includes(m.queue)?queueName(m.queue):m.mode)} <span class="muted">/</span> ${duration(m.duration)}</h2><p>${date(m.startedAt)} · ${t('common.patch',{patch:e(m.version)})}</p></div><a class="text-link" href="#/players">${t('match.findAnother')}</a></div><div id="timeline"></div><div class="mode-tabs">${[['overview',t('match.tabOverview')],['damage',t('match.tabDamage')],['vision',t('match.tabVision')]].map(([k,v])=>`<button data-match-tab="${k}" class="${s.tab===k?'active':''}">${v}</button>`).join('')}</div>${[100,200].map(teamId=>{
      const team=m.teams.find(tItem=>tItem.id===teamId),players=m.participants.filter(p=>p.teamId===teamId),kills=players.reduce((sum,p)=>sum+p.kills,0),gold=players.reduce((sum,p)=>sum+p.gold,0);
      return `<section class="panel team-panel"><div class="team-header ${team?.win?'team-win':'team-loss'}"><div><strong>${team?.win?t('players.victory'):t('players.defeat')}</strong><span>${teamId===100?t('match.teamBlue'):t('match.teamRed')}</span></div><div class="team-objectives"><span>⚔ ${kills}</span><span>◉ ${fmt(gold)} ${t('common.gold')}</span><span>♜ ${team?.objectives?.tower?.kills||0} ${t('match.tower')}</span><span>♧ ${team?.objectives?.dragon?.kills||0} ${t('match.dragon')}</span><span>◇ ${team?.objectives?.baron?.kills||0} ${t('match.baron')}</span></div></div><div class="table-wrap"><table class="match-scoreboard"><thead><tr><th>${t('players.colPlayer')}</th><th>K / D / A</th>${s.tab==='overview'?`<th>${t('match.csPerMin')}</th><th>${t('match.items')}</th><th>${t('match.keystone')}</th>`:s.tab==='damage'?`<th>${t('match.damageDealt')}</th><th>${t('match.damageTaken')}</th><th>${t('match.gold')}</th>`:`<th>${t('match.visionScore')}</th><th>${t('match.wards')}</th><th>${t('match.kp')}</th>`}</tr></thead><tbody>${players.map(p=>{const c=cById(p.championId),hasId=!demo&&p.gameName&&p.tagLine;return `<tr class="${p.puuid===s.target?'focused-player':''}"><td><div class="scoreboard-identity">${imgChamp(p.championId)}<div>${hasId?`<a href="${playerUrl({...p,platform:m.platform})}">${e(p.gameName)} <span class="muted">#${e(p.tagLine)}</span></a>`:`<span>${t('match.noRiotId')}</span>`}<small>${e(c?.name||p.championName||t('players.champFallback',{id:p.championId}))} · ${e(p.role||'—')} · ${t('match.levelShort',{lv:p.level})}</small></div>${spellStrip(p.spells)}</div></td><td><strong>${p.kills} / <span class="${p.deaths>5?'pink-text':''}">${p.deaths}</span> / ${p.assists}</strong><small class="cell-sub">${((p.kills+p.assists)/Math.max(1,p.deaths)).toFixed(2)} KDA</small></td>${s.tab==='overview'?`<td>${p.cs}<small class="cell-sub">${m.duration?(p.cs/(m.duration/60)).toFixed(1):'0'} CS/m</small></td><td>${itemStrip(p.items)}</td><td>${runeLabel(p.perks)}</td>`:s.tab==='damage'?`<td>${fmt(p.damage)}<div class="data-bar"><i style="width:${p.damage/maxDamage*100}%"></i></div></td><td>${fmt(p.damageTaken)}</td><td>${fmt(p.gold)}<div class="data-bar gold"><i style="width:${p.gold/maxGold*100}%"></i></div></td>`:`<td>${p.vision}</td><td>${p.wardsPlaced} / ${p.wardsKilled}</td><td>${kills?Math.round((p.kills+p.assists)/kills*100):0}%<small class="cell-sub">${p.pentaKills?`${p.pentaKills} Pentakill`:p.tripleKills?`${p.tripleKills} Triple kill`:'—'}</small></td>`}</tr>`;}).join('')}</tbody></table></div></section>`;
    }).join('')}`;
    stopTimeline?.();
    stopTimeline=mountTimeline($('#timeline'),s,api,e,duration,cById);
  }
  function runeLabel(perks){const id=perks?.styles?.[0]?.selections?.[0]?.perk;const r=runes.flatMap(x=>x.slots.flatMap(s=>s.runes)).find(r=>r.id===id);return r?`<span class="match-rune"><img src="https://ddragon.leagueoflegends.com/cdn/img/${r.icon}" alt="">${e(r.name)}</span>`:'<span class="muted">—</span>';}
  function formula(){app.innerHTML=`${title(t('formula.eyebrow'),t('formula.heading'))}<article class="formula-page">${t('formula.html')}</article>`;}
  function setData(next){
    if(next?.champions)champions=next.champions;
    if(next?.items)items=next.items;
    if(next?.runes)runes=next.runes;
  }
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
  return {render,setData,cancel(){stopTimeline?.();serial++;}};
}
