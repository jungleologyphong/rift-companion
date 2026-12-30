import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../public');

// DOM adapter for logic/integration checks. This does not replace visual browser QA.
async function setup(hash = '#/') {
  const nodes = new Map(), storage = new Map(), events = new Map();
  function node(selector) {
    if (!nodes.has(selector)) nodes.set(selector, {
      innerHTML:'', textContent:'', value:'', open:false,
      classList:{add(){},remove(){},contains(){return false;},toggle(){return false;}},
      addEventListener(name, fn){events.set(`${selector}:${name}`,fn);},setAttribute(){},
      showModal(){this.open=true;},close(){this.open=false;},focus(){}
    });
    return nodes.get(selector);
  }
  const document = {documentElement:{lang:'vi'},querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>events.set(name,fn)};
  const sandbox = {
    document, location:{hash}, console, setTimeout:()=>0, clearTimeout(){},
    CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}},
    window:{addEventListener:(name,fn)=>events.set(`window:${name}`,fn),dispatchEvent(){},scrollTo(){}},
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    DOMParser:class {parseFromString(value){return {body:{textContent:value.replace(/<[^>]*>/g,'')}};}},
    fetch:async url=>{if(url==='/api/tiers')return {ok:true,json:async()=>({patches:[]})};try{return {ok:true,json:async()=>JSON.parse(await fs.readFile(path.join(root,url),'utf8'))};}catch{return {ok:false};}}
  };
  const i18n=await import('../public/i18n.mjs');
  i18n.setLang('vi');
  sandbox.RiftI18n=i18n;
  const context=vm.createContext(sandbox);
  const source=(await fs.readFile(path.join(root,'app.js'),'utf8')).replace("import { createPlayerFeatures } from './players.js';","const createPlayerFeatures=()=>({cancel(){},render(){},setData(){}});");
  const api=await vm.runInContext(`(async()=>{${source}\nreturn {route,stats,champions,championDetail,showItem,filtered,roles,getBuild:()=>[...itemBuild]};})()`,context);
  const click = data => events.get('click')({target:{closest:selector=>selector===data.selector?data.element:null}});
  return {api,i18n,nodes,node,sandbox,events,storage,click};
}

test('all 173 champions have valid detail JSON and local portrait assets',async()=>{
  const {api}=await setup();
  assert.equal(api.champions.length,173);
  for(const c of api.champions){
    const d=JSON.parse(await fs.readFile(path.join(root,'assets/champions',`${c.id}.json`),'utf8')).data[c.id];
    assert.equal(d.spells.length,4,c.id);assert.ok(d.passive.name,c.id);
    assert.ok((await fs.stat(path.join(root,'assets/portraits',`${c.id}.png`))).size>100,c.id);
    assert.ok(api.roles(c).length,c.id);
    assert.equal(api.stats(c,'build').tier,api.stats(c).tier);
  }
});

test('main navigation renders and unknown routes have an explicit fallback',async()=>{
  const {sandbox,node,api}=await setup();
  for(const route of ['/','/champions','/tierlist','/items','/runes','/about']){
    sandbox.location.hash=`#${route}`;api.route();
    assert.ok(node('#app').innerHTML.length>150,route);
    assert.ok(!node('#app').innerHTML.includes('undefined'),route);
  }
  for(const path of ['favorites','profile','tierlist/aram','tierlist/arena','players/demo/Frost','champions/Ahri/arena']){
    sandbox.location.hash='#/'+path;api.route();assert.match(node('#app').innerHTML,/Không tìm thấy trang/);
  }
  sandbox.location.hash='#/champions/does-not-exist';api.route();assert.match(node('#app').innerHTML,/Không tìm thấy trang/);
});

test('every champion build and abilities tab renders without missing data',async()=>{
  const {api,node}=await setup();
  for(const c of api.champions){
    for(const tab of ['build','abilities','counters','synergies']){
      await api.championDetail(c,tab,1);
      assert.ok(!node('#detail-body').innerHTML.includes('Chưa tải được'),`${c.id}/${tab}`);
      assert.ok(!node('#detail-body').innerHTML.includes('undefined'),`${c.id}/${tab}`);
      assert.ok(node('#detail-body').innerHTML.length>200,`${c.id}/${tab}`);
    }
  }
});

test('search, role filters and item builder interaction persist',async()=>{
  const {api,node,events,click,storage,sandbox}=await setup('#/champions');
  events.get('#champion-search:input')({target:{value:'ahri'}});
  assert.match(node('#list-results').innerHTML,/Ahri/);
  assert.doesNotMatch(node('#list-results').innerHTML,/Aatrox/);
  events.get('#champion-search:input')({target:{value:''}});
  click({selector:'[data-role]',element:{dataset:{role:'adc'}}});
  assert.ok(api.filtered().every(c=>api.roles(c).includes('adc')));
  assert.doesNotMatch(node('#list-results').innerHTML,/data-favorite/);
  sandbox.location.hash='#/items';api.route();
  for(let i=0;i<7;i++)click({selector:'[data-add-item]',element:{dataset:{addItem:'3089'}}});
  assert.equal(api.getBuild().length,6);assert.equal(JSON.parse(storage.get('rift-item-build')).length,6);
  click({selector:'[data-remove-item]',element:{dataset:{removeItem:'0'}}});assert.equal(api.getBuild().length,5);
  click({selector:'[data-clear-build]',element:{}});assert.equal(api.getBuild().length,0);
});

test('global search handles Vietnamese items, region, Riot ID and Enter',async()=>{
  const {node,events,storage}=await setup();
  const target=node('#global-search');
  const search=value=>{
    target.value=value;
    events.get('#global-search:input')();
    return node('#search-results').innerHTML;
  };
  assert.match(search('vo cuc kiem'),/Vô Cực Kiếm/i);
  storage.set('rift-player-region',JSON.stringify('kr'));
  assert.match(search('Hide on bush#KR1'),/players\/kr\/Hide%20on%20bush%23KR1/);
  let clicks=0;
  node('#search-results .search-result').click=()=>clicks++;
  for(const isComposing of [true,false]) events.get('#global-search:keydown')({key:'Enter',target,isComposing,preventDefault(){}});
  assert.equal(clicks,1);
  assert.match(search('Name#'),/Nhập đủ/);
});

test('fight estimate separates distant kills and ignores objectives',async()=>{
  const {fightSizes}=await import('../public/timeline.mjs');
  const kill={kind:'kill',time:120,x:500,y:800};
  assert.deepEqual(fightSizes([kill,{...kill,time:133},{...kill,x:6000},{...kill,time:170},{...kill,kind:'dragon'}]),[2,2,1,1,0]);
});

test('overlapping objectives stay individually reachable within map edges',async()=>{
  const {spreadPins}=await import('../public/timeline.mjs');
  const pins=spreadPins(Array(10).fill([96,96]));
  assert.equal(pins.length,10);
  pins.forEach(([x,y],i)=>{
    assert.ok(x>=3&&x<=97&&y>=3&&y<=97);
    for(const [a,b] of pins.slice(0,i))assert.ok(Math.hypot(x-a,y-b)>=5);
  });
});

test('LoLalytics snapshots include all five roles and keep source tiers and percentages',async()=>{
  const data=JSON.parse(await fs.readFile(path.join(root,'assets/meta-tiers.json'),'utf8'));
  const ids=new Set(Object.values(JSON.parse(await fs.readFile(path.join(root,'assets/champions.json'),'utf8')).data).map(c=>Number(c.key)));
  assert.ok(data.patches.length);
  for(const {patch,lists} of data.patches){
    for(const role of ['all','top','jungle','mid','adc','support']){
      const {url,rows}=lists[role];
      assert.equal(new URL(url).searchParams.get('patch'),patch);
      assert.equal(new URL(url).hostname,'lolalytics.com');
      assert.ok(rows.length>10);
      assert.equal(new Set(rows.map(r=>r.champion)).size,rows.length);
      for(const r of rows){
        assert.ok(ids.has(r.champion));
        assert.ok(role==='all'||role===r.role);
        assert.ok(r.games>0&&r.rate>=0&&r.rate<=100&&r.pick>=0&&r.pick<=100);
        assert.match(r.level,/^[SABCD][+-]?$/);
      }
    }
  }
});

test('champion charts weight positions by games and plot win rates in source order',async()=>{
  const {chartData}=await import('../public/champion-board.mjs');
  const d=chartData([{games:80,lanes:{middle:70,top:10},rate:60},{games:120,lanes:{top:120},rate:55}]);
  assert.equal(d.total,200);
  assert.equal(d.lanes[0].share,65);
  assert.equal(d.max,120);
  assert.deepEqual(d.points,[[0,0],[300,50]]);
});

test('T1 gallery lists championship seasons and includes all portrait assets',async()=>{
  const {trophies}=await import('../public/team.mjs');
  assert.equal(trophies.flatMap(t=>t[3]).length,23);
  for(const [label,,,seasons] of trophies)assert.equal(new Set(seasons).size,seasons.length,label);
  for(const name of ['zeus','oner','faker','peyz','keria','roach','easyhoon','umti']){
    const file=await fs.readFile(path.join(root,'assets/t1',name+'.webp'));
    assert.equal(file.toString('ascii',8,12),'WEBP');
  }
});

test('all T1 seasons point to complete Blender models with the right generation',async()=>{
  const {trophies,modelFor}=await import('../public/team.mjs');
  const models=new Set(trophies.flatMap(([,,kind,years])=>years.map(y=>modelFor(kind,y))));
  assert.equal(models.size,10);
  assert.equal(modelFor('lck','Đông 2013–14'),'lck-old');
  assert.equal(modelFor('lck','Xuân 2019'),'lck');
  assert.equal(modelFor('worlds','2025'),'world25');
  assert.equal(modelFor('worlds','2016'),'classic');
  for(const model of models){
    const file=await fs.readFile(path.join(root,'assets/t1/cups',model+'.glb'));
    assert.equal(file.toString('ascii',0,4),'glTF');
    assert.equal(file.readUInt32LE(8),file.length);
    const doc=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
    assert.match(doc.asset.generator,/Blender/);
    assert.ok(doc.meshes.length>=2);
  }
});

test('every T1 trophy year has a distinct verified roster, contributions, and valid local portraits',async()=>{
  const {trophies}=await import('../public/team.mjs');
  const {getChampionship,localPortraits}=await import('../public/t1-history.mjs');
  const rosterIds=(kind,year)=>getChampionship(kind,year).starters.map(m=>m.id);
  for(const [label,,kind,years] of trophies){
    for(const year of years){
      const entry=getChampionship(kind,year);
      assert.ok(entry,`missing championship ${kind}:${year} (${label})`);
      assert.equal(entry.starters.length,5,`${kind}:${year} must have 5 starters`);
      assert.equal(new Set(entry.starters.map(m=>m.id)).size,5,`${kind}:${year} duplicate starters`);
      for(const member of [...entry.starters,...entry.subs,...entry.coaches]){
        assert.ok(member.id&&member.name&&member.role&&member.note,`${kind}:${year} incomplete member ${member.id}`);
      }
      assert.ok(entry.final&&entry.mvp&&entry.headline&&entry.location&&entry.era,`${kind}:${year} missing summary`);
      assert.ok(entry.coaches.length>=1,`${kind}:${year} missing coaches`);
    }
  }
  assert.ok(rosterIds('worlds','2025').includes('Doran'));
  assert.ok(rosterIds('worlds','2024').includes('Zeus'));
  assert.ok(rosterIds('worlds','2016').includes('Duke'));
  assert.ok(rosterIds('worlds','2015').includes('MaRin'));
  assert.ok(rosterIds('worlds','2013').includes('Impact'));
  assert.ok(rosterIds('kespa','2025').includes('Peyz'));
  assert.ok(rosterIds('iem','Cologne 2012').includes('Reapered'));
  assert.notDeepEqual(rosterIds('worlds','2025'),rosterIds('worlds','2024'));
  assert.notDeepEqual(rosterIds('worlds','2025'),rosterIds('kespa','2025'));
  assert.notDeepEqual(rosterIds('lck','Xuân 2022'),rosterIds('lck','Xuân 2020'));
  for(const name of localPortraits){
    const file=await fs.readFile(path.join(root,'assets/t1',name+'.webp'));
    assert.equal(file.toString('ascii',8,12),'WEBP',name);
  }
});

test('every member of all 23 T1 championship rosters has a verified local season WebP portrait',async()=>{
  const {trophies}=await import('../public/team.mjs');
  const {getChampionship}=await import('../public/t1-history.mjs');
  const {getPortrait,seasonPortraits}=await import('../public/t1-portraits.mjs');
  const checked=new Set();
  for(const [label,,kind,years] of trophies){
    for(const year of years){
      const entry=getChampionship(kind,year);
      for(const member of [...entry.starters,...entry.subs,...entry.coaches]){
        const p=getPortrait(kind,year,member.id);
        assert.ok(p,`missing portrait for ${kind}:${year}:${member.id} (${label})`);
        assert.ok(p.label,`missing season label for ${kind}:${year}:${member.id}`);
        checked.add(p.src);
      }
    }
  }
  assert.ok(Object.keys(seasonPortraits).length>=190);
  for(const src of checked){
    const file=await fs.readFile(path.join(root,src));
    assert.equal(file.toString('ascii',8,12),'WEBP',src);
    assert.ok(file.length>500,src);
  }
  assert.notEqual(getPortrait('worlds','2025','Faker').src,getPortrait('worlds','2013','Faker').src);
  assert.notEqual(getPortrait('worlds','2015','Bengi').src,getPortrait('lck','Xuân 2022','Bengi').src);
});

test('atmosphere background maps routes to LoL moods and exposes official YouTube anthems at 35% default volume',async()=>{
  const {moodForHash}=await import('../public/rift-bg.mjs');
  const {createRiftAudio,DEFAULT_VOLUME,OFFICIAL_ANTHEMS}=await import('../public/rift-audio.mjs');
  assert.equal(moodForHash('#/'),'rift');
  assert.equal(moodForHash('#/champions/Ahri/build'),'rift');
  assert.equal(moodForHash('#/team/cups'),'team');
  assert.equal(moodForHash('#/players/vn2/Test%23VN2'),'ranked');
  assert.equal(moodForHash('#/rankings'),'ranked');
  assert.equal(DEFAULT_VOLUME,0.35);
  assert.deepEqual(OFFICIAL_ANTHEMS.map(t=>t.id),['r6zIGXun57U','fB8TyLTD7EE','C3GouGa0noM','fmI_Ndrxy14','5FrhtahQiRc']);
  const audio=createRiftAudio();
  assert.equal(audio.isActive(),false);
  assert.equal(audio.getPrefs().volume,0.35);
  assert.equal(audio.getPrefs().bgm,true);
  assert.equal(audio.getPrefs().sfx,true);
  audio.dispose();
});

test('home page features 4D Ryze player search hero and minimal match schedule without lolesports links or legacy sections',async()=>{
  const {api,node,sandbox}=await setup('#/');
  sandbox.location.hash='#/';api.route();
  const html=node('#app').innerHTML;
  assert.match(html,/id="ryze-hero"/);
  assert.match(html,/id="player-search-form"/);
  assert.match(html,/assets\/splashes\/Ryze\.jpg/);
  assert.match(html,/id="esports-schedule"/);
  assert.doesNotMatch(html,/lolesports/i);
  assert.doesNotMatch(html,/Tra cứu hồ sơ Riot thật/);
  assert.doesNotMatch(html,/Tiêu điểm tướng/);
  assert.doesNotMatch(html,/Khám phá hôm nay/);
  assert.doesNotMatch(html,/Khám phá tướng/);
  const homeFx=await fs.readFile(path.join(root,'home-fx.mjs'),'utf8');
  assert.doesNotMatch(homeFx,/lolesports/i);
  const ryzeStat=await fs.stat(path.join(root,'assets/splashes/Ryze.jpg'));
  assert.ok(ryzeStat.size>20000);
  const teamLogos=[...new Set([...homeFx.matchAll(/\['([a-z0-9]+)',\s*["'][^"']+["']\]/g)].map(m=>m[1]))];
  assert.ok(teamLogos.length>=25);
  for(const slug of teamLogos){
    const s=await fs.stat(path.join(root,'assets/esports/teams',slug+'.png'));
    assert.ok(s.size>200,slug);
  }
  for(const lg of ['worlds','lcp-pr','lec','cblol']){
    const s=await fs.stat(path.join(root,'assets/esports/leagues',lg+'.png'));
    assert.ok(s.size>200,lg);
  }
});

test('sidebar places Champions and Tier list below Favorite Team and syncs tiers/winrates with Tier list',async()=>{
  const html=await fs.readFile(path.join(root,'index.html'),'utf8');
  const teamPos=html.indexOf('data-nav="team"');
  const champsPos=html.indexOf('data-nav="champions"');
  const tierPos=html.indexOf('data-nav="tierlist"');
  assert.ok(teamPos>0&&champsPos>teamPos&&tierPos>champsPos,'Tướng & Tier list must appear below Đội tuyển tôi yêu');

  const meta=JSON.parse(await fs.readFile(path.join(root,'assets/meta-tiers.json'),'utf8'));
  const patch=meta.patches.sort((a,b)=>b.patch.localeCompare(a.patch,'en',{numeric:true}))[0];
  const {api}=await setup('#/champions');
  const byKey=new Map(patch.lists.all.rows.map(r=>[r.champion,r]));
  for(const c of api.champions){
    const row=byKey.get(Number(c.key));
    assert.ok(row,c.id);
    const s=api.stats(c,'all');
    assert.equal(s.tier,row.level,c.id);
    assert.equal(s.win,Number(row.rate).toFixed(2),c.id);
  }
  const ordered=api.filtered('all');
  const levels=['S+','S','S-','A+','A','A-','B+','B','B-','C+','C','C-','D+','D','D-'];
  for(let i=1;i<ordered.length;i++){
    const a=levels.indexOf(api.stats(ordered[i-1],'all').tier);
    const b=levels.indexOf(api.stats(ordered[i],'all').tier);
    assert.ok(a<=b,`out of tier order at index ${i}`);
  }
});

test('multi-language i18n defaults to Vietnamese, supports vi/en/zh-CN/zh-TW with full key parity',async()=>{
  const html=await fs.readFile(path.join(root,'index.html'),'utf8');
  assert.ok(html.indexOf('src="i18n.mjs"')>0&&html.indexOf('src="i18n.mjs"')<html.indexOf('src="app.js"'));
  assert.match(html,/<html lang="vi">/);

  const {api,i18n,node,sandbox}=await setup('#/');
  assert.equal(i18n.DEFAULT_LANG,'vi');
  assert.deepEqual(i18n.LANGUAGES.map(l=>l.code),['vi','en','zh-CN','zh-TW']);

  const viKeys=Object.keys(i18n.MESSAGES.vi).sort();
  for(const code of ['en','zh-CN','zh-TW']){
    const keys=Object.keys(i18n.MESSAGES[code]).sort();
    assert.deepEqual(keys,viKeys,`key mismatch in ${code}`);
  }

  for(const match of html.matchAll(/data-i18n(?:-(?:aria|placeholder|title))?="([^"]+)"/g)){
    assert.ok(Object.hasOwn(i18n.MESSAGES.vi,match[1]),`missing i18n key in HTML: ${match[1]}`);
  }

  const samples={
    vi:/Sẵn sàng cho trận tiếp theo\?/,
    en:/Ready for your next match\?/,
    'zh-CN':/准备好迎接下一场对局了吗？/,
    'zh-TW':/準備好迎接下一場對戰了嗎？/
  };
  for(const [lang,re] of Object.entries(samples)){
    i18n.setLang(lang);
    sandbox.location.hash='#/';
    api.route();
    assert.equal(i18n.getLang(),lang);
    assert.match(node('#app').innerHTML,re,`home heading mismatch for ${lang}`);
  }
  assert.equal(i18n.seasonLabel('Xuân 2022'),'2022 春季');
  i18n.setLang('en');
  assert.equal(i18n.seasonLabel('Xuân 2022'),'Spring 2022');
  assert.equal(i18n.teamRoleLabel('Đường giữa'),'Mid');
  assert.equal(i18n.teamLocationLabel('Thành Đô, Trung Quốc'),'Chengdu, China');
  i18n.setLang('vi');
  assert.equal(i18n.seasonLabel('Xuân 2022'),'Xuân 2022');
});
