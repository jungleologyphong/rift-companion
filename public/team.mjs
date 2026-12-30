import {getChampionship,localPortraits} from './t1-history.mjs';
import {getPortrait} from './t1-portraits.mjs';
import {t,seasonLabel,teamRoleLabel,teamLocationLabel} from './i18n.mjs';

const players=[
  ['Zeus','Choi Woo-je','Đường trên'],
  ['Oner','Moon Hyeon-joon','Đi rừng'],
  ['Faker','Lee Sang-hyeok','Đường giữa'],
  ['Peyz','Kim Su-hwan','Đường dưới'],
  ['Keria','Ryu Min-seok','Hỗ trợ']
];
const coaches=[
  ['Roach','Kim Kang-hee','HLV trưởng'],
  ['Easyhoon','Lee Ji-hoon','Huấn luyện viên'],
  ['UmTi','Eom Seong-hyeon','Huấn luyện viên']
];
export const trophies=[
  ['Worlds','Chung kết thế giới','worlds',['2025','2024','2023','2016','2015','2013']],
  ['LCK','LCK & Champions Korea','lck',['Xuân 2022','Xuân 2020','Hè 2019','Xuân 2019','Xuân 2017','Xuân 2016','Hè 2015','Xuân 2015','Đông 2013–14','Hè 2013']],
  ['MSI','Mid-Season Invitational','msi',['2017','2016']],
  ['EWC','Esports World Cup','ewc',['2024']],
  ['KeSPA','KeSPA Cup','kespa',['2025']],
  ['IEM','Intel Extreme Masters','iem',['Katowice 2016','Cologne 2012']],
  ['All-Star','All-Star Invitational','allstar',['Paris 2014']]
];
const total=trophies.reduce((n,t)=>n+t[3].length,0);
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

function initials(id){
  const clean=String(id).replace(/[^a-zA-Z0-9]/g,'');
  return clean.slice(0,2).toUpperCase();
}

function roleTag(role){
  if(/hlv|huấn luyện|chỉ đạo/i.test(role))return 'COA';
  if(/trên/i.test(role))return 'TOP';
  if(/rừng/i.test(role))return 'JGL';
  if(/giữa/i.test(role))return 'MID';
  if(/dưới/i.test(role))return 'ADC';
  if(/hỗ trợ/i.test(role))return 'SUP';
  return 'PRO';
}

function avatar(kind,year,id,role){
  const portrait=getPortrait(kind,year,id);
  if(portrait){
    const sLabel=seasonLabel(portrait.label);
    const tip=portrait.exact?t('team.exactSeasonTip',{label:sLabel}):t('team.fallbackSeasonTip',{label:sLabel});
    return `<div class="t1-honor-avatar" title="${esc(tip)}"><img src="${esc(portrait.src)}" alt="${esc(id)} (${esc(sLabel)})" loading="lazy"></div>`;
  }
  const key=id.toLowerCase();
  if(localPortraits.has(key)){
    return `<div class="t1-honor-avatar"><img src="assets/t1/${esc(key)}.webp" alt="${esc(id)}" loading="lazy"></div>`;
  }
  return `<div class="t1-honor-avatar t1-honor-crest" aria-hidden="true"><span>${esc(initials(id))}</span><small>${roleTag(role)}</small></div>`;
}

function cards(team){
  return team.map(([id,name,role])=>`<article class="t1-card">
    <div><img src="assets/t1/${id.toLowerCase()}.webp" alt="${id}"></div>
    <section><small>${esc(teamRoleLabel(role))}</small><h3>${id}</h3><span>${name}</span></section></article>`).join('');
}

function renderHonorMember(kind,year,member,variant='starter'){
  const mvpBadge=member.mvp?`<span class="t1-mvp-pill">★ MVP</span>`:'';
  const portrait=getPortrait(kind,year,member.id);
  const seasonNote=portrait?`<span class="t1-season-tag${portrait.exact?'':' is-fallback'}" title="${esc(portrait.exact?t('team.exactSeasonBadge'):t('team.fallbackSeasonBadge'))}">${esc(seasonLabel(portrait.label))}</span>`:'';
  return `<article class="t1-honor-card t1-honor-${variant}${member.mvp?' is-mvp':''}">
    <div class="t1-honor-top">
      ${avatar(kind,year,member.id,member.role)}
      <div class="t1-honor-id">
        <div class="t1-honor-role"><small>${esc(teamRoleLabel(member.role))}</small>${mvpBadge}</div>
        <h4>${esc(member.id)}</h4>
        <span class="t1-honor-real">${esc(member.name)}</span>
        ${seasonNote}
      </div>
    </div>
    <p class="t1-honor-note">${esc(member.note)}</p>
  </article>`;
}

function renderHonor(label,title,kind,year){
  const info=getChampionship(kind,year);
  if(!info)return '';
  const locTitle=t('trophy.'+kind);
  const sYear=seasonLabel(year);
  const subsBlock=info.subs.length?`
    <div class="t1-honor-group">
      <div class="t1-honor-label">${esc(t('team.subsLabel'))} <span>${esc(t('team.membersCount',{n:info.subs.length}))}</span></div>
      <div class="t1-honor-grid is-sub">${info.subs.map(m=>renderHonorMember(kind,year,m,'sub')).join('')}</div>
    </div>`:'';
  const coachesBlock=info.coaches.length?`
    <div class="t1-honor-group">
      <div class="t1-honor-label">${esc(t('team.coachesLabel'))} <span>${esc(t('team.membersCount',{n:info.coaches.length}))}</span></div>
      <div class="t1-honor-grid is-coach">${info.coaches.map(m=>renderHonorMember(kind,year,m,'coach')).join('')}</div>
    </div>`:'';
  return `
    <div class="t1-honor-head">
      <div>
        <small>${esc(label)} · ${esc(sYear)} · ${esc(info.era)}</small>
        <h3>${esc(t('team.honorTitle',{title:locTitle||title,year:sYear}))}</h3>
        <p>${esc(info.headline)}</p>
      </div>
      <div class="t1-honor-meta">
        <span><b>${esc(t('team.final'))}</b>${esc(info.final)}</span>
        <span><b>MVP</b>${esc(info.mvp)}</span>
        <span><b>${esc(t('team.location'))}</b>${esc(teamLocationLabel(info.location))}</span>
      </div>
    </div>
    <div class="t1-honor-group">
      <div class="t1-honor-label">${esc(t('team.startersLabel'))} <span>${esc(t('team.fivePlayers'))}</span></div>
      <div class="t1-honor-grid is-main">${info.starters.map(m=>renderHonorMember(kind,year,m,'starter')).join('')}</div>
    </div>
    ${subsBlock}
    ${coachesBlock}`;
}

export function modelFor(kind,season){
  const year=Number(season.match(/\d{4}/)?.[0]);
  if(kind==='lck'&&year<2019)return 'lck-old';
  if(kind==='worlds'&&year===2025)return 'world25';
  if(kind==='worlds'&&year<2022)return 'classic';
  return kind;
}

let lastCup=0,lastYear=0;
export function mountTeam(root,read,write,openHall=false){
  root.innerHTML=`<div class="t1-page">
    <div class="t1-heading"><h1>${esc(t('team.heading'))}</h1><button class="t1-heart"></button></div>
    <header class="t1-banner">
      <img class="t1-mark" src="assets/t1/t1-logo-white.svg" alt="T1">
      <div><small>${t('team.bannerOrigin')}</small><h2>T1</h2>
      <div class="t1-stars" aria-label="${esc(t('team.starsAria'))}">★ ★ ★ ★ ★ ★</div></div>
      <span>KeSPA Cup · 2025</span>
    </header>
    <nav class="t1-links"><a href="#t1-roster">${esc(t('team.navRoster'))}</a><a href="#t1-coaches">${esc(t('team.navCoaches'))}</a><a href="#t1-hall">${esc(t('team.navHall'))}</a></nav>
    <section id="t1-roster"><div class="t1-heading"><h2>${esc(t('team.mainRoster'))}</h2><span>${esc(t('team.season2027'))}</span></div><div class="t1-roster">${cards(players)}</div></section>
    <section id="t1-coaches"><div class="t1-heading"><h2>${esc(t('team.coaches'))}</h2><a href="https://www.t1.gg/teams/leagueoflegends" target="_blank" rel="noopener">T1 ↗</a></div><div class="t1-staff">${cards(coaches)}</div></section>
    <section id="t1-hall"><div class="t1-heading"><h2>${esc(t('team.hall'))}</h2><span>${esc(t('team.trophyCount',{n:total}))}</span></div>
    <div class="t1-gallery" data-kind="worlds">
      <div class="t1-cabinet">${trophies.map(([label,,,years],i)=>`<button data-cup="${i}">${label}<b>× ${years.length}</b></button>`).join('')}</div>
      <div class="t1-stage">
        <div class="t1-lights" aria-hidden="true">
          <i class="t1-rail"></i>
          <i class="t1-beam t1-beam-left"></i>
          <i class="t1-beam t1-beam-main"></i>
          <i class="t1-beam t1-beam-right"></i>
        </div>
        <div class="t1-model"></div>
        <div class="t1-spin"><button aria-label="${esc(t('team.zoomOut'))}">−</button><button aria-label="${esc(t('team.zoomIn'))}">+</button><button aria-label="${esc(t('team.rotateLeft'))}">↶</button><button aria-label="${esc(t('team.rotateRight'))}">↷</button></div>
        <div class="t1-plaque">
          <small></small>
          <h3></h3>
          <div class="t1-plaque-meta"></div>
          <div class="t1-years"></div>
          <div class="t1-plaque-roster"></div>
        </div>
      </div>
      <div class="t1-honor" id="t1-honor" aria-live="polite"></div>
    </div></section></div>`;
  const get=s=>root.querySelector(s);
  const gallery=get('.t1-gallery');
  const honor=get('.t1-honor');
  const heart=get('.t1-heart');
  let favorite=read('rift-team','')==='T1';
  function sync(){
    heart.textContent=favorite?t('team.favOn'):t('team.favOff');
    heart.setAttribute('aria-pressed',String(favorite));
  }
  sync();
  heart.onclick=()=>{favorite=!favorite;write('rift-team',favorite?'T1':'');sync();};
  root.querySelectorAll('.t1-links a').forEach(a=>a.onclick=event=>{
    event.preventDefault();
    get(a.hash).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  let viewer,closed=false,model;
  const buttons=root.querySelectorAll('[data-cup]');
  function focusHonor(){
    honor.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});
    honor.classList.remove('t1-honor-flash');
    void honor.offsetWidth;
    honor.classList.add('t1-honor-flash');
  }
  function select(i,j=0,animate=false){
    lastCup=i;lastYear=j;
    const [label,title,kind,years]=trophies[i];
    const year=years[j];
    const locTitle=t('trophy.'+kind)||title;
    const sYear=seasonLabel(year);
    const info=getChampionship(kind,year);
    gallery.dataset.kind=kind;
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    get('.t1-plaque small').textContent=label+'  /  '+sYear;
    get('.t1-plaque h3').textContent=locTitle;
    get('.t1-plaque-meta').innerHTML=info?`<span>${esc(info.final)}</span><i>·</i><span>MVP: ${esc(info.mvp)}</span>`:'';
    get('.t1-years').innerHTML=years.map((y,n)=>{
      const yInfo=getChampionship(kind,y);
      const tip=yInfo?yInfo.starters.map(m=>m.id).join(' · '):'';
      return `<button aria-pressed="${j===n}" title="${esc(tip)}">${esc(seasonLabel(y))}</button>`;
    }).join('');
    root.querySelectorAll('.t1-years button').forEach((b,n)=>b.onclick=()=>select(i,n,true));
    get('.t1-plaque-roster').innerHTML=info?`
      <div class="t1-mini-lineup">${info.starters.map(m=>`<span${m.mvp?' class="is-mvp"':''}>${esc(m.id)}</span>`).join('')}</div>
      <button type="button" class="t1-detail-btn">${esc(t('team.viewContrib'))}</button>`:'';
    const detailBtn=get('.t1-detail-btn');
    if(detailBtn)detailBtn.onclick=focusHonor;
    honor.innerHTML=renderHonor(label,title,kind,year);
    if(animate){
      honor.classList.remove('t1-honor-swap');
      void honor.offsetWidth;
      honor.classList.add('t1-honor-swap');
    }
    model=modelFor(kind,year);
    get('.t1-model').setAttribute('aria-label',locTitle+' '+sYear);
    viewer?.show(model,year);
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i,0,true));
  select(lastCup,Math.min(lastYear,trophies[lastCup][3].length-1),false);
  if(openHall)requestAnimationFrame(()=>{if(!closed)get('#t1-hall').scrollIntoView();});
  import('./trophy.mjs').then(({createViewer})=>{
    if(closed)return;
    viewer=createViewer(get('.t1-model'));
    viewer.show(model,trophies[lastCup][3][lastYear]);
    root.querySelectorAll('.t1-spin button').forEach((b,i)=>b.onclick=()=>i<2?viewer.zoom(i ? -.75 : .75):viewer.rotate(i===2 ? -.38 : .38));
  }).catch(error=>{if(!closed)get('.t1-model').textContent=t('team.modelError');console.error(error);});
  return ()=>{closed=true;viewer?.dispose();};
}
