import { t } from './i18n.mjs';
const icons={
  kill:'<path d="M3 2l4 1 13 14-3 3L4 6zm18 0-4 1-5 6 3 3 5-6zM9 13l-6 6 2 2 6-6M2 15l7 7m6 0 7-7"/>',
  assist:'<path d="M12 21 3 12C-2 5 7 0 12 6c5-6 14-1 9 6z"/><path d="M12 9v7m-3.5-3.5h7"/>',
  death:'<path d="M8 21v-4a8 8 0 1 1 8 0v4zm2-3v3m4-3v3"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/>',
  dragon:'<path d="M3 21q9-2 7-8l-6 2-2-4 7-6-2-3 10 3-2 2 6 4-3 1 4 8-8-5-1 6zM9 9h1"/>',
  baron:'<path d="M3 17 2 5l6 6 4-9 4 9 6-6-1 12zM4 21h16"/>'
};
function icon(role){
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[role]}</svg>`;
}

// Keep every point reachable, including repeated kills in the same objective pit.
export function spreadPins(points,spacing=5){
  const placed=[];
  for(const [x,y] of points){
    let pos=[x,y];
    for(let k=0;k<900;k++){
      const radius=spacing*Math.sqrt(k*.32),angle=k*2.4;
      const a=x+radius*Math.cos(angle),b=y+radius*Math.sin(angle);
      if(a<3||a>97||b<3||b>97)continue;
      if(placed.every(([u,v])=>Math.hypot(a-u,b-v)>=spacing)){
        pos=[a,b];break;
      }
    }
    placed.push(pos);
  }
  return placed;
}
const kindLabel=kind=>t('tl.'+kind);
const dragonLabel=subtype=>subtype?t('dragon.'+subtype):'';
const sample=[
  [148,'kill',2,7,7140,7520],[155,'kill',6,1,7510,7280],[349,'dragon',2],
  [510,'kill',8,4,12800,2760],[684,'dragon',10],[985,'kill',3,8,2500,12600],
  [998,'dragon',2],[1310,'dragon',10],[1483,'kill',1,10,5230,9840],
  [1489,'kill',4,6,4590,9320],[1508,'baron',2],[1634,'dragon',2]
].map(([time,kind,killer,victim,x,y])=>({time,kind,killer,victim,x,y,assists:time===148?[1,3]:time===349?[4,5]:[]}));

// Group nearby kills only as an indication of a fight, never as an official Riot event.
export function fightSizes(events){
  return events.map(ev=>ev.kind!=='kill'?0:events.filter(other=>
    other.kind==='kill' && Math.abs(other.time-ev.time)<=15 &&
    Math.hypot(ev.x-other.x,ev.y-other.y)<=1800
  ).length);
}

export function mountTimeline(root,state,api,escape,clock,champion){
  const m=state.match;
  if(m.mapId ? m.mapId!==11 : m.mode!=='CLASSIC') return;
  const players=new Map(m.participants.map((p,i)=>[p.participantId||i+1,p]));
  const name=id=>escape(champion(players.get(id)?.championId)?.name||players.get(id)?.championName||t('tl.environment'));
  let timer,disposed=false;
  function pause(){
    clearInterval(timer);
    timer=null;
    const play=root.querySelector('[data-play]');
    if(play) play.textContent=t('tl.play');
  }
  async function load(){
    root.innerHTML=`<p class="empty">${t('tl.loading')}</p>`;
    try{
      state.timeline ??= m.platform==='demo'?{events:sample}:api(`timeline?region=${encodeURIComponent(m.platform)}&id=${encodeURIComponent(m.id)}`);
      const {events}=await state.timeline;
      if(disposed)return;
      if(!events.length){root.innerHTML=`<p class="empty">${t('tl.empty')}</p>`;return;}
      draw(events);
    }catch(error){
      if(disposed)return;
      state.timeline=null;
      root.innerHTML=`<div class="empty">${escape(error.message)} <button class="button secondary">${t('tl.reload')}</button></div>`;
      root.querySelector('button').onclick=load;
    }
  }
  function draw(events){
    const end=Math.max(m.duration,events.at(-1).time);
    const side=ev=>ev.team||players.get(ev.killer)?.teamId;
    const color=ev=>side(ev)===100?'blue':side(ev)===200?'red':'neutral';
    const summary=ev=>ev.kind==='kill'?`${name(ev.killer)} → ${name(ev.victim)}`:`${name(ev.killer)} · ${kindLabel(ev.kind)} ${dragonLabel(ev.subtype)}`;
    const clamp=v=>Math.max(4,Math.min(96,v));
    const sizes=fightSizes(events);
    const pins=events.map((ev,i)=>{
      const [x,y]=ev.kind==='dragon'?[9866,4414]:ev.kind==='baron'?[5007,10471]:[];
      if(!Number.isFinite(ev.x??x)||!Number.isFinite(ev.y??y))return '';
      const left=clamp(((ev.x??x)+120)/149.9),top=clamp(100-((ev.y??y)+120)/151);
      return `<button data-i="${i}" class="map-pin ${color(ev)} ${ev.kind}" style="left:${left}%;top:${top}%" aria-label="${clock(ev.time)} ${summary(ev)}">${icon(ev.kind)}</button>`;
    });
    root.innerHTML=`<section class="panel replay">
      <div class="panel-header"><h3>${t('tl.title')}</h3><span class="pill">${m.platform==='demo'?t('tl.demoPill'):'SUMMONER’S RIFT'}</span></div>
      <div class="replay-grid"><div class="rift-map"><svg class="pin-lines" viewBox="0 0 100 100" aria-hidden="true"></svg>${pins.join('')}<div class="event-tip" role="tooltip" id="rift-event-tip" hidden></div></div>
      <div class="event-column"><div class="event-filter">${[['all',t('common.all')],['kill',kindLabel('kill')],['dragon',kindLabel('dragon')],['baron',kindLabel('baron')]].map(([k,v])=>`<button data-kind="${k}">${v}</button>`).join('')}</div>
      <div class="event-list">${events.map((ev,i)=>`<button data-i="${i}" class="${color(ev)}"><time>${clock(ev.time)}</time><b>${icon(ev.kind)}</b><span>${summary(ev)}${sizes[i]>1?`<small>${t('tl.fight',{n:sizes[i]})}</small>`:''}${ev.assists?.length?`<small>${t('tl.assists',{list:ev.assists.map(name).join(', ')})}</small>`:''}</span></button>`).join('')}</div>
      </div></div>
      <div class="objective-times">${events.map((ev,i)=>ev.kind==='kill'?'':`<button data-jump="${i}" class="${color(ev)}">${kindLabel(ev.kind)} · ${clock(ev.time)}</button>`).join('')}</div>
      <div class="replay-controls"><button class="button secondary" data-overview>${t('tl.overview')}</button><button class="button secondary" data-play>${t('tl.play')}</button><output></output><input type="range" min="0" max="${end}" aria-label="${t('tl.rangeAria')}"><select aria-label="${t('tl.speedAria')}" class="select-field"><option value="1">1×</option><option selected value="10">10×</option><option value="30">30×</option><option value="60">60×</option></select></div>
      
    </section>`;
    const get=s=>root.querySelector(s);
    const range=get('input'),list=get('.event-list'),play=get('[data-play]');
    const markers=[...root.querySelectorAll('.map-pin')];
    const rows=[...list.children];
    const filters=[...root.querySelectorAll('[data-kind]')];
    const map=get('.rift-map'),tip=get('.event-tip'),overview=get('[data-overview]');
    const positions=markers.map(pin=>[parseFloat(pin.style.left),parseFloat(pin.style.top)]);
    const placed=spreadPins(positions);
    const lines=placed.map(([x,y],i)=>{
      const [a,b]=positions[i];
      const pin=markers[i];
      pin.style.left=x+'%';
      pin.style.top=y+'%';
      return `<path d="M${a} ${b}L${x} ${y}"/>`;
    });
    get('.pin-lines').innerHTML=lines.join('');
    const paths=get('.pin-lines').children;
    let active;
    function hide(){
      active?.classList.remove('inspecting');
      active?.removeAttribute('aria-describedby');
      active=null;
      tip.hidden=true;
    }
    function participant(id,role,label){
      const p=players.get(id),c=champion(p?.championId);
      const riotId=p?.gameName?p.gameName+(p.tagLine?'#'+p.tagLine:''):t('common.hiddenName');
      return `<div class="event-person ${role}">
        ${c?`<img src="assets/portraits/${escape(c.id)}.png" alt="">`:'<span></span>'}
        <div><strong>${name(id)}</strong><small>${p?escape(riotId):''}</small></div>
        <span>${icon(role)}${label}</span></div>`;
    }
    function inspect(pin){
      hide();
      const ev=events[Number(pin.dataset.i)];
      active=pin;
      pin.classList.add('inspecting');
      pin.setAttribute('aria-describedby',tip.id);
      tip.innerHTML=`<header class="${color(ev)}">${icon(ev.kind)}${kindLabel(ev.kind)} ${dragonLabel(ev.subtype)}<time>${clock(ev.time)}</time></header>
        ${participant(ev.killer,ev.kind,ev.kind==='kill'?t('tl.kill'):ev.kind==='dragon'?t('tl.tookDragon'):t('tl.tookBaron'))}
        ${ev.victim?participant(ev.victim,'death',t('tl.killedBy')) : ''}
        ${(ev.assists||[]).map(id=>participant(id,'assist',t('tl.assistLabel'))).join('')}`;
      tip.hidden=false;
      const x=pin.offsetLeft,y=pin.offsetTop;
      tip.style.left=Math.max(0,Math.min(map.clientWidth-tip.offsetWidth,x-tip.offsetWidth/2))+'px';
      tip.style.top=(y>map.clientHeight/2?y-tip.offsetHeight-16:y+16)+'px';
    }
    markers.forEach(pin=>{
      pin.onpointerenter=e=>{if(e.pointerType!=='touch')inspect(pin);};
      pin.onpointerleave=e=>{if(e.pointerType!=='touch'&&active===pin)hide();};
      pin.onfocus=()=>inspect(pin);
      pin.onblur=()=>{if(active===pin)hide();};
    });
    map.onpointerdown=e=>{if(!e.target.closest('.map-pin'))hide();};
    map.onkeydown=e=>{if(e.key==='Escape')hide();};
    state.overview??=true;
    let filter=state.filter||'all',current=-1;
    const matches=ev=>filter==='all'||ev.kind===filter;
    function seek(t,selected){
      state.time=Math.min(end,Math.max(0,t));
      range.value=Math.floor(state.time);
      get('output').textContent=clock(Math.floor(state.time))+' / '+clock(end);
      overview.setAttribute('aria-pressed',String(state.overview));
      const index=selected??(state.overview?-1:events.findLastIndex(ev=>matches(ev)&&ev.time<=state.time));
      markers.forEach((pin,j)=>{
        const i=Number(pin.dataset.i),ev=events[i];
        pin.hidden=!matches(ev)||(!state.overview&&ev.time>state.time);
        paths[j].style.display=pin.hidden?'none':'';
        if(pin.hidden&&pin===active)hide();
        pin.classList.toggle('chosen',i===index);
      });
      if(index!==current){
        rows[current]?.classList.remove('chosen');
        current=index;
        const row=rows[index];
        if(row){
          row.classList.add('chosen');
          list.scrollTop=row.offsetTop-list.clientHeight/2+row.offsetHeight/2;
        }
      }
      if(state.time>=end)pause();
    }
    function apply(kind,t){
      filter=state.filter=kind;
      filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
      rows.forEach((r,i)=>r.hidden=!matches(events[i]));
      list.dataset.empty=String(!events.some(matches));
      seek(t??events.find(matches)?.time??0);
    }
    overview.onclick=()=>{pause();hide();state.overview=true;apply('all',0);};
    filters.forEach(b=>b.onclick=()=>{pause();hide();state.overview=true;apply(b.dataset.kind,0);});
    [...markers,...rows].forEach(b=>b.onclick=()=>{pause();hide();const i=Number(b.dataset.i);seek(events[i].time,i);if(b.matches(".map-pin"))inspect(b);});
    root.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
      pause();
      hide();state.overview=false;
      const i=Number(b.dataset.jump);
      apply('all',events[i].time);
      seek(events[i].time,i);
      get('.rift-map').scrollIntoView({block:'nearest'});
    });
    range.oninput=()=>{pause();hide();state.overview=false;seek(Number(range.value));};
    play.onclick=()=>{
      if(timer)return pause();
      hide();state.overview=false;
      seek(state.time>=end?0:state.time);
      play.textContent=t('tl.pause');
      timer=setInterval(()=>seek(state.time+Number(get('select').value)/10),100);
    };
    apply(filter,state.time??0);
  }
  load();
  return ()=>{disposed=true;pause();};
}
