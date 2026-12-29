import {getChampionship,localPortraits} from './t1-history.mjs';
import {getPortrait} from './t1-portraits.mjs';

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
    const tip=portrait.exact?`Ảnh mùa giải ${portrait.label}`:`Ảnh mùa ${portrait.label} (chưa có tư liệu mùa này)`;
    return `<div class="t1-honor-avatar" title="${esc(tip)}"><img src="${esc(portrait.src)}" alt="${esc(id)} (${esc(portrait.label)})" loading="lazy"></div>`;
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
    <section><small>${role}</small><h3>${id}</h3><span>${name}</span></section></article>`).join('');
}

function renderHonorMember(kind,year,member,variant='starter'){
  const mvpBadge=member.mvp?`<span class="t1-mvp-pill">★ MVP</span>`:'';
  const portrait=getPortrait(kind,year,member.id);
  const seasonNote=portrait?`<span class="t1-season-tag${portrait.exact?'':' is-fallback'}" title="${esc(portrait.exact?'Ảnh đúng mùa giải vô địch':'Tư liệu từ mùa giải khác')}">${esc(portrait.label)}</span>`:'';
  return `<article class="t1-honor-card t1-honor-${variant}${member.mvp?' is-mvp':''}">
    <div class="t1-honor-top">
      ${avatar(kind,year,member.id,member.role)}
      <div class="t1-honor-id">
        <div class="t1-honor-role"><small>${esc(member.role)}</small>${mvpBadge}</div>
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
  const subsBlock=info.subs.length?`
    <div class="t1-honor-group">
      <div class="t1-honor-label">Dự bị & người đóng góp <span>${info.subs.length} thành viên</span></div>
      <div class="t1-honor-grid is-sub">${info.subs.map(m=>renderHonorMember(kind,year,m,'sub')).join('')}</div>
    </div>`:'';
  const coachesBlock=info.coaches.length?`
    <div class="t1-honor-group">
      <div class="t1-honor-label">Ban huấn luyện dẫn dắt <span>${info.coaches.length} thành viên</span></div>
      <div class="t1-honor-grid is-coach">${info.coaches.map(m=>renderHonorMember(kind,year,m,'coach')).join('')}</div>
    </div>`:'';
  return `
    <div class="t1-honor-head">
      <div>
        <small>${esc(label)} · ${esc(year)} · ${esc(info.era)}</small>
        <h3>Đội hình vô địch ${esc(title)} ${esc(year)}</h3>
        <p>${esc(info.headline)}</p>
      </div>
      <div class="t1-honor-meta">
        <span><b>Chung kết</b>${esc(info.final)}</span>
        <span><b>MVP</b>${esc(info.mvp)}</span>
        <span><b>Địa điểm</b>${esc(info.location)}</span>
      </div>
    </div>
    <div class="t1-honor-group">
      <div class="t1-honor-label">Đội hình chính vô địch <span>5 tuyển thủ</span></div>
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

export function mountTeam(root,read,write,openHall=false){
  root.innerHTML=`<div class="t1-page">
    <div class="t1-heading"><h1>Đội tuyển tôi yêu</h1><button class="t1-heart"></button></div>
    <header class="t1-banner">
      <img class="t1-mark" src="assets/t1/t1-logo-white.svg" alt="T1">
      <div><small>🇰🇷 &nbsp; HÀN QUỐC &nbsp; / &nbsp; LCK</small><h2>T1</h2>
      <div class="t1-stars" aria-label="6 lần vô địch thế giới">★ ★ ★ ★ ★ ★</div></div>
      <span>KeSPA Cup · 2025</span>
    </header>
    <nav class="t1-links"><a href="#t1-roster">Đội hình</a><a href="#t1-coaches">Ban huấn luyện</a><a href="#t1-hall">Phòng truyền thống</a></nav>
    <section id="t1-roster"><div class="t1-heading"><h2>Đội hình chính</h2><span>MÙA 2027</span></div><div class="t1-roster">${cards(players)}</div></section>
    <section id="t1-coaches"><div class="t1-heading"><h2>Ban huấn luyện</h2><a href="https://www.t1.gg/teams/leagueoflegends" target="_blank" rel="noopener">T1 ↗</a></div><div class="t1-staff">${cards(coaches)}</div></section>
    <section id="t1-hall"><div class="t1-heading"><h2>Phòng truyền thống</h2><span>${total} DANH HIỆU</span></div>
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
        <div class="t1-spin"><button aria-label="Thu nhỏ">−</button><button aria-label="Phóng to">+</button><button aria-label="Xoay trái">↶</button><button aria-label="Xoay phải">↷</button></div>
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
    heart.textContent=favorite?'♥ Đã yêu thích':'♡ Yêu thích T1';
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
    const [label,title,kind,years]=trophies[i];
    const year=years[j];
    const info=getChampionship(kind,year);
    gallery.dataset.kind=kind;
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
    get('.t1-plaque small').textContent=label+'  /  '+year;
    get('.t1-plaque h3').textContent=title;
    get('.t1-plaque-meta').innerHTML=info?`<span>${esc(info.final)}</span><i>·</i><span>MVP: ${esc(info.mvp)}</span>`:'';
    get('.t1-years').innerHTML=years.map((y,n)=>{
      const yInfo=getChampionship(kind,y);
      const tip=yInfo?yInfo.starters.map(m=>m.id).join(' · '):'';
      return `<button aria-pressed="${j===n}" title="${esc(tip)}">${esc(y)}</button>`;
    }).join('');
    root.querySelectorAll('.t1-years button').forEach((b,n)=>b.onclick=()=>select(i,n,true));
    get('.t1-plaque-roster').innerHTML=info?`
      <div class="t1-mini-lineup">${info.starters.map(m=>`<span${m.mvp?' class="is-mvp"':''}>${esc(m.id)}</span>`).join('')}</div>
      <button type="button" class="t1-detail-btn">Xem ai đã đóng góp ↓</button>`:'';
    const detailBtn=get('.t1-detail-btn');
    if(detailBtn)detailBtn.onclick=focusHonor;
    honor.innerHTML=renderHonor(label,title,kind,year);
    if(animate){
      honor.classList.remove('t1-honor-swap');
      void honor.offsetWidth;
      honor.classList.add('t1-honor-swap');
    }
    model=modelFor(kind,year);
    get('.t1-model').setAttribute('aria-label',title+' '+year);
    viewer?.show(model,year);
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i,0,true));
  select(0,0,false);
  if(openHall)requestAnimationFrame(()=>{if(!closed)get('#t1-hall').scrollIntoView();});
  import('./trophy.mjs').then(({createViewer})=>{
    if(closed)return;
    viewer=createViewer(get('.t1-model'));
    viewer.show(model,get('.t1-years [aria-pressed=true]').textContent);
    root.querySelectorAll('.t1-spin button').forEach((b,i)=>b.onclick=()=>i<2?viewer.zoom(i ? -.75 : .75):viewer.rotate(i===2 ? -.38 : .38));
  }).catch(error=>{if(!closed)get('.t1-model').textContent='Không tải được mô hình 3D.';console.error(error);});
  return ()=>{closed=true;viewer?.dispose();};
}
