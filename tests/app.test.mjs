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
  const document = {querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>events.set(name,fn)};
  const sandbox = {
    document, location:{hash}, console, setTimeout:()=>0, clearTimeout(){},
    window:{addEventListener:(name,fn)=>events.set(`window:${name}`,fn),scrollTo(){}},
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    DOMParser:class {parseFromString(value){return {body:{textContent:value.replace(/<[^>]*>/g,'')}};}},
    fetch:async url=>{try{return {ok:true,json:async()=>JSON.parse(await fs.readFile(path.join(root,url),'utf8'))};}catch{return {ok:false};}}
  };
  const context=vm.createContext(sandbox);
  const source=(await fs.readFile(path.join(root,'app.js'),'utf8')).replace("import { createPlayerFeatures } from './players.js';","const createPlayerFeatures=()=>({cancel(){},render(){}});");
  const api=await vm.runInContext(`(async()=>{${source}\nreturn {route,stats,champions,championDetail,showItem,filtered,roles,getFavorites:()=>[...favorites],getBuild:()=>[...itemBuild]};})()`,context);
  const click = data => events.get('click')({target:{closest:selector=>selector===data.selector?data.element:null}});
  return {api,nodes,node,sandbox,events,storage,click};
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
  for(const route of ['/','/champions','/tierlist','/tierlist/aram','/tierlist/arena','/items','/runes','/favorites','/profile','/about']){
    sandbox.location.hash=`#${route}`;api.route();
    assert.ok(node('#app').innerHTML.length>150,route);
    assert.ok(!node('#app').innerHTML.includes('undefined'),route);
  }
  sandbox.location.hash='#/champions/does-not-exist';api.route();assert.match(node('#app').innerHTML,/Không tìm thấy trang/);
});

test('every champion build and abilities tab renders without missing data',async()=>{
  const {api,node}=await setup();
  for(const c of api.champions){
    for(const tab of ['build','abilities','aram','arena','counters','synergies']){
      await api.championDetail(c,tab,1);
      assert.ok(!node('#detail-body').innerHTML.includes('Chưa tải được'),`${c.id}/${tab}`);
      assert.ok(!node('#detail-body').innerHTML.includes('undefined'),`${c.id}/${tab}`);
      assert.ok(node('#detail-body').innerHTML.length>200,`${c.id}/${tab}`);
    }
  }
});

test('search, role filters, favorites and item builder interaction persist',async()=>{
  const {api,node,events,click,storage,sandbox}=await setup('#/champions');
  events.get('#champion-search:input')({target:{value:'ahri'}});
  assert.match(node('#list-results').innerHTML,/Ahri/);
  assert.doesNotMatch(node('#list-results').innerHTML,/Aatrox/);
  events.get('#champion-search:input')({target:{value:''}});
  click({selector:'[data-role]',element:{dataset:{role:'adc'}}});
  assert.ok(api.filtered().every(c=>api.roles(c).includes('adc')));
  click({selector:'[data-favorite]',element:{dataset:{favorite:'Ahri'}}});
  assert.deepEqual(JSON.parse(storage.get('rift-favorites')),['Ahri']);
  click({selector:'[data-favorite]',element:{dataset:{favorite:'Ahri'}}});
  assert.equal(api.getFavorites().length,0);
  sandbox.location.hash='#/items';api.route();
  for(let i=0;i<7;i++)click({selector:'[data-add-item]',element:{dataset:{addItem:'3089'}}});
  assert.equal(api.getBuild().length,6);assert.equal(JSON.parse(storage.get('rift-item-build')).length,6);
  click({selector:'[data-remove-item]',element:{dataset:{removeItem:'0'}}});assert.equal(api.getBuild().length,5);
  click({selector:'[data-clear-build]',element:{}});assert.equal(api.getBuild().length,0);
});
