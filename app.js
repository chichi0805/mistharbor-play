import {setupDesk,overview} from './desk.js';
import {openingTeaser} from './story-library.js';
import {storyHighlighter} from './story-terms.js';
import {openAtlas,paperMap} from './atlas.js';
import {adorn} from './frames.js';
import {leaveMap} from './runtime.js';
import {agendaPage,turnClock,waitPreview} from './agenda.js';
import {setSky} from './sky.js';
import {wardrobe,storyPage,equipmentFeedback} from './wardrobe.js';
import { setupGuide, bindGuide, guideData } from './guide.js';
import { createSoundscape, createMixer } from './soundscape.js';
import { heroIndex,paintHero,mountPortraits,speakerImage } from './faces.js';
import { icon } from './icons.js';
import { paintScene, mountPanorama } from './pixel.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const html = text => String(text ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c]);
const modal = $('#modal'), story = $('#story'), input = $('#input'), notice = $('#notice');
const kinds = { check:'search', narrate:'chat', engage:'swords', attack:'swords', guard:'shield',
  parley:'chat', flee:'flee', potion:'potion', rest:'camp', stunt:'bolt', terrain:'compass', observe:'search' };
const combatLabels = { attack:'攻击', guard:'防御', stunt:'战技', observe:'观察', terrain:'借势', potion:'药水', parley:'交涉', flee:'撤离' };
const statNames = { str:'力量', dex:'敏捷', con:'体质', int:'智力', wis:'感知', cha:'魅力' };
const mapNodes=['沉钟码头','盐灯街','旧钟楼','守雾灯塔'];
const desertNames = { '沉钟码头':'流沙驿站', '盐灯街':'赤陶集市', '旧钟楼':'日轮神殿', '守雾灯塔':'烽火台' };
const scenes = { '沉钟码头':'harbor', '盐灯街':'street', '旧钟楼':'tower', '守雾灯塔':'beacon' };
const dimensions = { origins:'出生地', backgrounds:'经历', hooks:'主线', twists:'暗线' };
const effects = { '浓雾':'攻击', '暴雨':'先攻', '晴夜':'先攻', '湿滑栈桥':'撤离', '高处':'攻击', '狭道':'护甲',
  '开阔地':'战技', '潮汐护符':'护甲', '鹰眼指环':'攻击', '赤铜徽章':'伤害', '雾行靴':'撤离', '回声吊坠':'交涉' };
const effectLabels = {
  attack:'攻击', damage:'伤害', ac:'护甲', initiative:'先攻', stunt:'战技', flee:'撤离', parley:'交涉',
  pressure:'敌方攻击', check:'探索检定', heal:'治疗', ...statNames,
};
const desert = () => (state?.world?.climate ?? project?.config.simulation?.climate) === '沙漠边城';
const backdrop = () => './art/'+(desert() ? 'desert' : scenes[state?.scene.district ?? selected('origins')?.district] || 'harbor')+'.png';
const locationName = district => desert() ? desertNames[district] || district : district;
const clock = minutes => [Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
function timeLabel(world) {
  return Number.isInteger(world.minutes) ? world.time+' '+clock(world.minutes) : world.time;
}
const sign = number => (number >= 0 ? '+' : '−') + Math.abs(number);
const modifier = score => Math.floor((score - 10) / 2);
let state, project, undo = false, pending, auth, retry;
const pages = document.body.hasAttribute('data-pages');
let connecting = false;
let rolls = [];
for (const tag of $$('[data-icon]')) tag.innerHTML = icon(tag.dataset.icon);

const textSettings=setupDesk();
let highlight=html;
function button(cmd, text, glyph, css = 'plain', disabled = false) {
  return '<button class="'+css+'" data-cmd="'+cmd+'" '+(disabled ? 'disabled' : '')+'>'+
    (glyph ? icon(glyph,18) : '')+html(text)+'</button>';
}
function link(path, text, glyph) {
  if (pages && path==='studio') return '';
  if (pages && path==='models') return button('models',text,glyph);
  return '<a href="./'+path+'" class="plain">'+icon(glyph,18)+html(text)+'</a>';
}
function selected(key) {
  return project?.config[key].find(item => item.id === (guidePreview?.[key]??project.config.start[key]));
}
function combinationCount() {
  return Object.keys(dimensions).reduce((count,key) => count * project.config[key].length,1).toLocaleString('zh-CN');
}
// Unrolled opening values are shown as a preview only. Active sheets come from the server.
function preview() {
  const { hero, story, start, rules, simulation:s } = project.config;
  const stats = { ...hero.stats };
  const origin = selected('origins'), past = selected('backgrounds');
  for (const trait of [origin, past]) {
    if (trait) stats[trait.stat] = Math.min(30, stats[trait.stat]+1);
  }
  const daytime = s && s.hour>=7 && s.hour<17;
  const weather = daytime && start.weather==='晴夜' ? '晴朗' : start.weather;
  const bonus = target => [start.gear, start.terrain, s?.shelter==='室内' ? null : weather].reduce(
    (sum,id) => sum + (effects[id] === target ? rules.modifiers[id] : 0), 0);
  const startTime = s ? clock(s.hour*60) : '入夜';
  return {
    hero: { ...hero, stats }, chapter: story.title,
    derived: { ac: hero.ac + bonus('护甲'), initiative: modifier(stats.dex) + bonus('先攻') },
    scene: { district: origin?.district || '雾港', place: origin?.name || '随机出生地', time: startTime,
      weather: weather === '随机' ? '随机天气' : weather, objective: '选一段身世，或直接上路' },
  };
}
function welcome() {
  const hook = selected('hooks');
  const opening=openingTeaser(hook)||'酒馆里一张空凳，桌上摆着四副掷了一半的骰子。掌柜把酒钱推还给你。「先挑桩你愿意听的怪事吧。」';
  story.innerHTML = '<div class="welcome line"><div class="face">'+icon('gm',28)+'</div><div class="voice">'+
    '<h3 title="可选 '+combinationCount()+' 种开局组合">故事从这里说起</h3><h2>'+html(hook?.name || '雾港奇遇')+'</h2>'+
    '<p>'+html(opening)+'</p>'+
    '<p class="guide">「开启冒险」可以选身世、选事件，再让主持人接着讲。「本地序幕」可以直接上路，探索和战斗都能离线结算。</p></div></div>';
  $('#choices').innerHTML = button('new','开启冒险','spark','gold') + button('localStart','本地序幕','swords')+link('studio','调整开局','feather') +
    button('help','玩法说明','book');
}
function stats(values, detail = false) {
  return Object.keys(statNames).map(key => {
    const amount = values[key], mod = modifier(amount);
    return '<div class="stat"><span>'+statNames[key]+'</span><div>'+html(amount)+
      (detail ? '<small>'+sign(mod)+'</small>' : '')+'</div></div>';
  }).join('');
}
function userLine(text) {
  return '<div class="line"><div class="face player"></div><div class="voice"><h3 class="userName">'+
    html(state.hero.name)+'<small>你</small></h3><p>'+html(text)+'</p></div></div>';
}
function resultSummary(events) {
  const fragments = [];
  for (const event of events) {
    const check = event.match(/(力量|敏捷|体质|智力|感知|魅力)检定.*?· (成功|失败)/);
    const damage = event.match(/伤害 .*? = (-?\d+)/);
    const healed = event.match(/恢复 (\d+) HP/);
    if (check) fragments.push(check[1]+'检定'+check[2]);
    if (damage) {
      const player = /· (你攻击|防御反击|临机应变)/.test(event);
      fragments.push((player?'造成 ':'受到 ')+Math.max(1,Number(damage[1]))+' 点伤害');
    } else if (event.endsWith('· 未命中')) fragments.push(event.includes('· 你攻击') ? '你未命中' : '对手未命中');
    if (healed) fragments.push('恢复 '+healed[1]+' 点生命');
    if (/^(生计|出示|交付|勘记|交易|搜集|扎营) · /.test(event)) fragments.push(event);
    if (event.startsWith('先攻')) fragments.push(event.includes('· 你先手') ? '你先手' : '对手先手');
    if (/^(战利品|光源失效|光源耗尽|委托阶段|开局事件) · /.test(event)) fragments.push(event.split(' · ').at(-1));
    if (event.includes('战斗胜利')) fragments.push('战斗胜利');
  }
  return fragments.join(' · ') || (events.some(event=>/\dd\d/.test(event)) ? '已掷骰' : '状态已更新');
}
function diceLines(events, index = null) {
  if (!events.length) return '';
  const summary = icon('dice',16)+html(resultSummary(events));
  return index===null ? '<div class="events">'+summary+'</div>' :
    '<button class="events" data-log="'+index+'" title="详细战斗日志">'+summary+icon('more',14)+'</button>';
}
function preface(){
  const book=state.preface;
  return book?'<section class="proseIntro"><h4>'+html(book.title)+'</h4>'+book.paragraphs.map(p=>'<p>'+highlight(p,1)+'</p>').join('')+'</section>':'';
}
function speech(turn,number,log=false){
  if(!turn.speech)return '';
  const who=turn.speaker||'陌生人';
  return '<blockquote class="'+(log?'dialogueEcho':'speech')+'">'+speakerImage(who,state.prologue?.contact)+
    '<div><b>'+html(who)+'</b>“'+highlight(turn.speech.replace(/^[“「]|[”」]$/g,''),number)+'”</div></blockquote>';
}
function entry(turn, latest, index) {
  const acquired=state.storyItems.filter(i=>i.turn===index+1||i.deliveredTurn===index+1);
  const link=acquired.length?'<button class="receiptLink" data-tab="story">'+icon('bag',16)+
    (acquired.some(i=>i.deliveredTurn===index+1)?'结案归档 · ':'收入行囊 · ')+html(acquired.map(i=>i.name).join('、'))+' ›</button>':'';
  return '<article class="entry">'+(turn.input ? userLine(turn.input) : '')+
    '<div class="line"><div class="face">'+icon('gm',28)+'</div><div class="voice"><h3>'+(({combat:'战斗记录',field:'行旅手记',intro:'本地序幕',life:'日常'})[turn.source]||'地下城主')+
    diceLines(turn.events,index)+(latest ? '<span class="status">'+(state.defeated ? '已结束' : state.combat ? '你的回合' : '探索中')+'</span>' : '')+
    '</h3>'+(index===0?preface():'')+'<p class="sceneText">'+highlight(turn.narration,index+1)+'</p>'+
    speech(turn,index+1)+link+turnClock(turn,html)+'</div></div></article>';
}
const readingNext=$('.readingNext');
function readingHint(){
  readingNext.hidden=!state||story.scrollHeight-story.scrollTop-story.clientHeight<8;
}
function readOn(){
  story.scrollBy({top:Math.max(50,story.clientHeight-72),
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
story.addEventListener('scroll',readingHint,{passive:true});
new ResizeObserver(readingHint).observe(story);
function scrollLatest() {
  requestAnimationFrame(() => {
    const last = story.lastElementChild;
    if (!last) return;
    const top=story.getBoundingClientRect().top;
    const voice=last.querySelector('.voice:not(:has(.userName))');
    const first=last.getBoundingClientRect().top;
    // Keep the first line of the reply readable even on a short phone screen.
    const reveal=voice?Math.max(first,voice.getBoundingClientRect().top-Math.max(0,story.clientHeight-160)):first;
    story.scrollTop+=reveal-top-14;
    readingHint();
  });
}
function tacticalBar(combat){
  const t=combat.tactics;
  if(!t)return '';
  return '<button class="telegraph" data-cmd="tactics" aria-label="查看对手预兆和借势机会">'+
    '<b>'+icon('search',15)+html(t.intent)+'</b><span>'+html(t.hint)+'</span>'+
    '<em>'+html(t.prepared?'已备 · '+t.prepared:t.used?'借势已用':t.opportunity.label)+'</em>'+icon('more',14)+'</button>';
}
function tactics(){
  const t=state?.combat?.tactics;if(!t)return;
  show('战况研判',details('对手 · '+html(t.intent),'<p>'+html(t.hint)+'</p><p>观察能看破对方的动作，下一轮更易攻击、交涉、撤离、施展战技和自保。猛攻时防御并成功反击，也能为下一击争取先机。</p>')+
    details('地利 · '+html(t.opportunity.label),'<p>每场只能借势一次。'+html(t.opportunity.detail)+'</p>'+
      '<p class="muted">准备好的机会仅持续到你的下一次行动。'+(t.prepared?'当前已备 · '+html(t.prepared):'')+'</p>')+
    '<div class="buttonRow">'+button('useTerrain',t.used?'借势已用':'借势','compass','gold',t.used||!!pending)+button('rules','详细战斗日志','book')+'</div>');
}
function agenda(){
  if(!state?.calendar||pending)return;
  show('日程与时间',agendaPage(state,html),'wide calendar');
  const target=$('#agendaTarget');
  const update=()=>{$('#waitPreview').textContent=waitPreview(state.calendar,target.value);};
  target.addEventListener('input',()=>{update();$('#waitPreview').scrollIntoView({block:'nearest'});});
  update();
}
function until(){
  const el=$('#agendaTarget');
  if(el?.reportValidity())explore('等到'+el.value);
}
function expedition(){
  if(!state?.expedition||state.combat||pending||state.defeated)return;
  const {expedition:e,world:w,hero:h}=state;
  const offers=e.offers.map(a=>'<button class="offer" data-field="'+html(a.key)+'" '+(a.reason?'disabled':'')+'>'+
    '<b>'+icon(({survey:'search',forage:'bag',camp:'camp',torch:'spark',potion:'potion',ration:'coin'})[a.key],17)+
    html(a.title)+'</b><span>'+a.minutes+' 分钟</span><small>'+html(a.detail)+'</small>'+(a.reason?'<em>'+html(a.reason)+'</em>':'')+'</button>');
  const routes=travel=>e.routes.filter(a=>a.key.startsWith('route')===travel).map(a=>
    '<button class="plain" data-field="'+html(a.key)+'">'+html(a.title)+' · '+a.minutes+' 分</button>').join('');
  const archived=e.archives.map(row=>'<details><summary>'+html(row.site)+'　·　第 '+row.day+' 日</summary><p>'+html(row.proof)+'</p></details>').join('');
  show('行旅与整备','<div class="fieldSummary"><b>'+html(w.location)+'　'+clock(w.minutes)+'</b><span>口粮 '+e.rations+' / 6　金币 '+h.gold+'　药水 '+h.potions+'</span></div>'+
    '<p class="muted">本地结算。勘记与搜集都需要感知检定。时间按实际耗时流逝。'+(state.calendar?.deadline?'先机还剩 '+html(state.calendar.remaining)+'。':'')+'</p>'+
    '<div class="buttonRow fieldShort">'+routes(false)+'</div><div class="offerGrid">'+offers.slice(0,3).join('')+'</div>'+
    details('直接赶路','<div class="buttonRow fieldShort">'+routes(true)+'</div><p class="muted">直接抵达，不调用模型。暂缓谈话期间，从地图出发也会直接抵达。</p>')+
    details('流动商贩','<p class="muted">各区每日 07–19 时营业，暴雨时货价上浮，取得信任后能拿到折扣。</p><div class="offerGrid">'+offers.slice(3).join('')+'</div>')+
    details('现场勘记　'+e.archives.length+' / 4',archived||'<p>每个区域有一处独特的现场，一旦归档便不会重复获得线索。</p>')+
    '<div class="buttonRow">'+button('bag','背包','bag')+button('journal','冒险日志','scroll')+'</div>');
}
// The toolbar already has a permanent Engage control. Retain original turn indices.
const toolbarAction=choice=>choice.kind==='engage'&&/^\/?迎战$/.test(choice.text);
let ideasClosed=false;
try{ideasClosed=localStorage.getItem('harbor.ideas')==='closed';}catch{/* Private session. */}
function refreshIdeas(){
  const toggle=$('#ideas');
  if(!toggle)return;
  const n=state.choices.filter(c=>!toolbarAction(c)).length;
  toggle.setAttribute('aria-expanded',String(!ideasClosed));
  toggle.title=(ideasClosed?'展开':'收起')+' '+n+' 条行动灵感';
  toggle.setAttribute('aria-label',toggle.title);
  toggle.textContent='灵感 '+n+(ideasClosed?' ▸':' ▾');
  $('#choices').classList.toggle('folded',ideasClosed);
}
function toggleIdeas(){
  ideasClosed=!ideasClosed;
  try{localStorage.setItem('harbor.ideas',ideasClosed?'closed':'open');}catch{/* Tab only. */}
  refreshIdeas();
}
function describeIdea(el,text,kind,local){
  const check=text.match(/^\/检定\s+(力量|敏捷|体质|智力|感知|魅力)\s+(.+)$/u);
  const action=check?check[2]:text.replace(/^\/对话\s+/u,'');
  const badge=check?'<b>'+check[1]+'</b>':icon(kinds[kind]||'spark',16);
  el.innerHTML=badge+'<span>'+html(action||text)+'</span>';
  el.title=(local?'本地结算':'剧情主持')+' · '+text;
  el.setAttribute('aria-label',el.title);
  if(local)el.classList.add('localIdea');
}
function localBar(state){
  const {world:w,combat,defeated}=state;
  if(combat||defeated)return '';
  const warning=[w.pressure===2?'强敌出没':w.pressure===1?'对手更强':'',
    w.illumination==='黑暗'?(w.weather==='暴雨'&&w.outdoors&&w.magicTorch?'雨夜难辨 · 先用魔法火把':'视野受限 · 建议照明'):'',
    state.hero.hp*3<=state.hero.maxHp?'伤势很重':''].filter(Boolean);
  const cal=state.calendar;
  const label=cal?.meeting?.status==='due'?'提醒到时':cal?.mode==='active'?'自由行动':cal?.label;
  return '<div class="localBar">'+button('agenda','日程','moon',cal?.meeting?.status==='due'?'clockDue':'clockOpen')+button('expedition','行旅','camp','')+button('bag','背包','bag','pocket')+
    (state.choices.some(c=>!toolbarAction(c))?'<button type="button" id="ideas" data-cmd="ideas" aria-controls="choices"></button>':'')+
    '<button data-cmd="rules" class="dangerHint">'+html(warning.join('　')||label)+'</button>'+
    button('engage','迎战','swords','')+'</div>';
}
function render() {
  $('#saved span').textContent = state ? '已自动保存' : '未开团';
  $('#compose').hidden = !state || state.defeated;
  $('#choices').replaceChildren();
  $('#choices').classList.remove('folded','ideas');
  $('#choices').scrollTop=0;
  $('[data-cmd="bag"]').disabled = $('[data-cmd="rest"]').disabled = !state;
  const { hero, history, combat, scene, defeated, chapter, derived, world } = state || preview();
  paintHero(document.body,heroIndex(hero));
  setScore(state||previewScene());
  const landscape=state||previewScene();
  setSky(landscape.world);
  adorn(state?.preface?.title??state?.prologue?.event??selected('hooks')?.name,landscape.world.climate);
  overview(landscape.world,!!state);
  $('.scene').style.backgroundImage = 'url("'+backdrop()+'")';
  try {
    paintScene(landscape);
  } catch (error) {
    console.warn('像素场景绘制失败，保留原画。',error);
  }
  $('.scene').style.backgroundPositionY = desert() || ['旧钟楼','盐灯街'].includes(scene.district) ? '35%' : '10%';
  const district = desert() ? '沙漠边城' : scene.district;
  let place = scene.place.startsWith(district) ? scene.place.slice(district.length).replace(/^[ ·，—-]+/,'') : scene.place;
  if(world&&[...Object.keys(desertNames),...Object.values(desertNames)].includes(place)&&place!==world.location)place='';
  if (desert()) place ||= world?.location || locationName(scene.district);
  const time = world ? '第'+world.day+'天 '+timeLabel(world) : scene.time;
  const values = { ...scene, district, place, time, chapter, hp:hero.hp, maxHp:hero.maxHp, name:hero.name,
    identity:hero.ancestry+' · '+hero.role, level:'Lv. '+hero.level, ac:derived.ac, gold:hero.gold, terrain:world?.terrain };
  $('#place').hidden = !place;
  $('#terrain').hidden = !world?.terrain;
  $('#timeIcon').innerHTML = icon(/清晨|白天|黄昏/.test(time) || (!state && /^(0[5-9]|1[0-8]):/.test(time)) ? 'spark' : 'moon');
  $('.conditions').hidden = !state;
  if (state) renderConditions();
  for (const node of $$('[data-value]')) {
    node.textContent = values[node.dataset.value];
    node.title = node.textContent;
  }
  $('.sheetOpen').title = state ? '查看角色卡' : '预览开局角色，随机项将于开团时结算';
  $('.objective').dataset.cmd = state ? 'journal' : 'new';
  $('#hpBar').style.width = hero.hp / hero.maxHp * 100 + '%';
  $('#stats').innerHTML = stats(hero.stats);
  $('.table').classList.toggle('fighting',!!combat);
  $('#combat').hidden = !combat;
  $('.turnTools')?.remove();
  if (!state) return welcome();
  if(!defeated)$('#choices').insertAdjacentHTML('beforebegin','<div class="turnTools">'+(combat?tacticalBar(combat):localBar(state))+'</div>');
  if (combat) {
    const { round,enemy } = combat;
    $('#combat').innerHTML = '<span>'+icon('swords')+'第 '+round+' 回合</span><div class="foe"><div class="between"><b>'+
      html(enemy.name)+'</b><small>'+enemy.hp+' / '+enemy.maxHp+' HP</small></div><div class="bar"><div style="width:'+
      enemy.hp/ enemy.maxHp * 100+'%"></div></div></div><button data-cmd="rules" title="详细战斗日志">'+icon('book',17)+'战斗日志</button>';
  }
  highlight=storyHighlighter(state);
  const offset=Math.max(0,history.length-24);
  story.innerHTML=(offset?'<button class="earlier" data-cmd="journal">冒险日志中另有 '+offset+' 条记录</button>':'')+
    history.slice(offset).map((t,i) => entry(t,i+offset===history.length-1,i+offset)).join('');
  scrollLatest();
  input.placeholder = combat ? '描述战术、交涉，或直接选择行动…' : '你打算怎么做？也可以直接开口说话…';
  if (defeated) {
    $('#choices').innerHTML = button('undo','回退上一步','undo','plain',!undo)+button('new','另开新团','spark','gold');
  } else {
    const suggestions = combat ? Object.entries(combatLabels).map(([kind,text])=>({kind,text})) : state.choices;
    if(!combat){$('#choices').classList.add('ideas');refreshIdeas();}
    suggestions.forEach((choice,index) => {
      if(!combat&&toolbarAction(choice))return;
      const {kind,text,local}=choice;
      const el = document.createElement('button');
      el.className = 'suggestion';
      el.dataset.kind = kind;
      if(combat)el.title=(kind==='terrain'?combat.tactics?.opportunity?.detail||text:text)+' · Alt + '+(index+1);
      if(combat)el.innerHTML = icon(kinds[kind] || 'spark',18)+html(text);
      else describeIdea(el,text,kind,local);
      el.disabled = combat && !state.allowed.includes(kind);
      el.addEventListener('click', () => {
        if (combat && kind === 'stunt') return stunt();
        play(combat ? {type:'quick', kind} : {type:'choice', index}, text);
      });
      $('#choices').appendChild(el);
    });
  }
}

async function request(path, data, signal, report) {
  if (pages) return (await import('./browser.js')).api(path,data,signal,report);
  const options = data === undefined ? undefined : {
    method:'POST', signal,
    headers:{'Content-Type':'application/json','X-Harbor':'1','Accept':'application/x-ndjson'},
    body:JSON.stringify(data),
  };
  const res = await fetch('./api/'+path, options);
  if (res.headers.get('content-type')?.startsWith('application/x-ndjson')) {
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const {value,done} = await reader.read();
      if (done) throw new Error('推演连接中断。');
      buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        const data = JSON.parse(line);
        if (data.phase) report(data.events);
        else if (data.error) throw Object.assign(new Error(data.error),{status:data.status});
        else return data;
      }
    }
  }
  const body = await res.json();
  if (!res.ok) throw Object.assign(new Error(body.error), { status:res.status });
  return body;
}
async function load() {
  const view = await request('table');
  if (!view.state || !project) project = await request('project');
  ({ state, undo } = view);
  render();
  if (view.busy && !pending) {
    message('另一张冒险桌正在推演，完成后将同步进度。');
    setTimeout(() => { if (!pending) refresh(); }, 2000);
  }
}
async function refresh() {
  message();
  try { await load(); }
  catch {
    $('#saved span').textContent = '未连接';
    if (!project && !state) {
      story.innerHTML = '<div class="welcome"><h2>雾港回声</h2><p>'+
        (pages ? '当前浏览器未能加载冒险桌或本地存档。请确认允许本站保存数据，然后重新加载页面。' :
          '尚未连接冒险桌。服务恢复后可在此继续冒险。')+'</p></div>';
    }
    message(pages ? '无法读取浏览器存档。' : '无法读取存档，请确认冒险桌服务正在运行。','refresh','重试');
  }
}
async function models() {
  if (!pages) return location.assign('./models');
  if (pending || connecting) return;
  connecting=true;
  const returnToDialog=modal.open;
  if (returnToDialog) modal.close();
  try {
    const browser = await import('./browser.js');
    await browser.connect();
    await checkLogin();
  } catch (error) {
    message(error.message || '本地助手连接失败。','models','重新连接');
  } finally {
    connecting=false;
    if (returnToDialog && !modal.open) modal.showModal();
  }
}
async function checkLogin() {
  try { auth = await request('auth'); }
  catch { auth = { ready:false, message:pages ? '尚未连接本地助手。' : '无法连接冒险桌服务。' }; }
  if (pages) {
    const start = $('#modal [data-cmd="start"]');
    if (start) {
      start.innerHTML=icon(auth.ready?'spark':'settings',18)+(auth.ready?'开始冒险':'连接本地助手');
      $('#modal [data-cmd="models"]').hidden=!auth.ready;
    }
    if (auth.ready && $('#notice [data-cmd="models"]')) message();
  }
  if (!auth.ready && !pending && notice.hidden && !state) message(auth.message,'models','模型接入');
  for (const el of $$('[data-auth]')) el.textContent = auth.message;
}
function message(text, cmd, label) {
  notice.hidden = !text;
  notice.classList.toggle('pending', !!pending && cmd==='cancel');
  notice.innerHTML = text ? '<span>'+html(text)+'</span>'+(cmd ? button(cmd,label,null,'') : '') : '';
}
function resize() {
  input.style.height = 'auto';
  input.style.height = Math.min(100,input.scrollHeight)+'px';
}
async function play(action, text='') {
  if (pending || connecting) return;
  const inventoryAction = ['equip','equipment'].includes(action.type);
  const localAction=inventoryAction||['undo','field'].includes(action.type)||!!action.local||
    state?.choices?.[action.index]?.local||(action.type!=='start'&&!!state?.combat)||state?.choices?.[action.index]?.kind==='engage'||text==='/迎战';
  if (pages && action.type==='start'&&!localAction) {
    await checkLogin();
    if (pending || connecting) return;
    if (!auth?.ready) return models();
  }
  modal.close();
  guidePreview=null;
  retry = null;
  pending = new AbortController();
  const revision = state?.revision ?? null;
  let kitMessage='',kitError=false;
  const start = Date.now();
  let stage = localAction ? '正在更新团档' : action.type==='start' ? '主持人正在准备开场' : '正在处理行动';
  const tick = () => message(stage+' · '+Math.floor((Date.now()-start)/1000)+' 秒','cancel','取消');
  const timer = setInterval(tick,1000);
  $('#saved span').textContent = localAction ? '保存中' : '推演中';
  if(!localAction)tick();
  if (text&&!localAction) {
    story.insertAdjacentHTML('beforeend','<article class="entry">'+userLine(text)+'</article>');
    scrollLatest();
  }
  $('#choices').hidden = true;
  $('#send').disabled = input.disabled = true;
  try {
    const data = await request('turn',{ ...action,revision },pending.signal,events => {
        if(events.some(line=>/\dd\d/.test(line)))cue('roll');
        stage = events.some(event=>/\dd\d/.test(event)) ? '已掷骰，主持人正在推演后果' : '主持人正在推演';
        tick();
        story.lastElementChild.insertAdjacentHTML('beforeend',diceLines(events));
        scrollLatest();
      });
    if(action.type==='say'&&data.state.revision===revision){input.value='';resize();message();queueMicrotask(agenda);return;}
    const soundEvent=turnSound(action,state,data.state);
    ({ state,undo } = data);
    cue(soundEvent);
    if (!inventoryAction) input.value = '';
    resize();
    message();
    if (action.type==='start') rolls = [];
    if(inventoryAction){
      const item=state.equipment?.items.find(i=>i.id===action.id);
      kitMessage=item?equipmentFeedback(item,action.op):'已装备「'+state.world.gear+'」';
    }
  } catch (err) {
    clearInterval(timer);
    if(inventoryAction){
      kitError=true;
      kitMessage=err.message||'换装未能确认，请同步进度后重试。';
      if(!err.status||err.status===409)await load().catch(()=>{});
    }else if (pages && (err.status===401 || err.status===403)) {
      auth = {ready:false,message:err.message};
      message(err.message,'models','模型接入');
    } else if (err.name==='AbortError' || !err.status || err.status===409) {
      await load().catch(()=>{});
      if (err.name==='AbortError') message('已停止等待。','refresh','同步进度');
      else if (pages && !err.status) message(err.message || '请检查本地助手是否已启动。','models','模型接入');
      else message(err.status ? err.message : '与冒险桌的连接中断。','refresh','同步进度');
    } else if (err.status === 400) {
      message(err.message,'help','操作说明');
    } else {
      retry = () => play(action,text);
      message(err.message,'retry','重试');
    }
  } finally {
    clearInterval(timer);
    pending = null;
    $('#choices').hidden = false;
    $('#send').disabled = input.disabled = false;
    render();
    if (pages && !localAction && auth?.ready) checkLogin();
    if (inventoryAction && state) bag(bagTab,kitMessage,kitError);
    if (!modal.open && !$('#compose').hidden && innerWidth>850) input.focus({preventScroll:true});
  }
}
document.addEventListener('keydown',e=>{
  if(!e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing||!state?.combat||pending||modal.open)return;
  if(!/^Digit[1-8]$/.test(e.code))return;
  e.preventDefault();$('#choices').children[Number(e.code.at(-1))-1]?.click();
});
input.addEventListener('input',resize);
input.addEventListener('keydown',e=>{
  if (e.key==='Enter' && !e.shiftKey && !e.isComposing && e.keyCode!==229) {
    e.preventDefault(); $('#compose').requestSubmit();
  }
});
$('#compose').addEventListener('submit',e=>{
  e.preventDefault();
  const text = input.value.trim();
  if (text) play({ type:'say',text },text);
  else input.focus();
});

function show(title,content,mode='') {
  leaveMap();
  $('#modalTitle').textContent = title;
  modal.className = mode;
  $('#modalBody').innerHTML = content;
  if (!modal.open) modal.showModal();
  $('#modalBody').scrollTop = 0;
}
function details(title,body) {
  return '<section class="topic"><h3>'+title+'</h3>'+body+'</section>';
}
function eventLog(){
  const p=state.prologue;
  if(!p)return '';
  const labels={first:p.followup&&p.attempts.first!=='success'?'循新线索查证':'调查现场',approach:'借助旧识'};
  const options=Object.entries(labels).map(([k,label])=>{
    const command=p[k];
    const status=p.attempts[k]==='success'?'已查证':p.attempts[k]==='failure'?'可重试':'';
    const text=command.replace(/^\/检定\s+\S+\s*/,'');
    return '<div class="lead"><div><b>'+label+(status?' · '+status:'')+'</b><p>'+html(text)+'</p></div>'+
      (!state.combat&&!pending&&!state.defeated&&!state.world.resolved&&status!=='已查证'?
      '<button data-lead="'+k+'" class="plain">填入行动</button>':'')+'</div>';
  }).join('');
  return details(html(p.genre+' · '+p.event),'<p>'+html(p.stake)+'</p>'+
    '<p class="muted">'+html(p.contact)+'　·　'+html(p.clue)+'</p><p>'+html(p.bond)+'</p>'+
    '<div class="openingStatus">'+html(p.phase)+(p.phase==='追索中'?'　截至 '+html(p.deadlineText)+' · 还剩 '+html(state.calendar.remaining):'')+
    (p.route?'　·　'+html(p.route):'')+'</div>'+
    (state.calendar.salvage&&p.attempts.first==='success'?'<p>另一路径 · '+html(state.calendar.salvage)+'</p>':'')+
    (state.calendar.mode==='active'&&(p.phase==='追索中'||p.phase==='错失先机')?'<p class="muted">'+
      (p.secured?'已取得证据':'调查现场或取得线索')+'　·　'+(p.supported?'已争取支持':'联络旧识或赢得信任')+
      '。'+(p.phase==='追索中'?'及时办妥两件事，战斗交涉会更容易。':'当前探索检定更难，办妥两项即可挽回。')+'</p>':'')+
    options+(p.trail.length?'<details><summary>最近的关键选择</summary>'+p.trail.map(t=>'<p>第 '+t.step+' 步 · '+html(t.location)+'　'+html(t.action)+'</p>').join('')+'</details>':''));
}
function journal() {
  if (!state) return show('冒险日志','开团后将自动记录冒险。');
  const clues = state.history.filter(item=>item.clue);
  const w = state.world;
  show('冒险日志',
    (state.chapter?'<p class="chapterNote">'+html(state.chapter)+'</p>':'')+details('当前目标',html(state.scene.objective)+'<div class="buttonRow">'+button('agenda','查看日程','moon')+'</div>')+eventLog()+
    '<div class="buttonRow"><button data-tab="story" class="plain">任务物品与剧情物品 · '+state.storyItems.length+'</button></div>'+
    (state.preface?'<details><summary>重读序文</summary>'+preface()+'</details>':'')+
    (w.stage ? details('委托 · '+html(w.stage),'<p>有效线索 '+w.leads+'　信任 '+w.trust+'</p>'+
      (w.resolved ? '' : '<p class="muted">智力或感知检定成功、战斗胜利可获得有效线索。魅力检定成功或交涉停战会提升信任。至少 3 条有效线索与 1 点信任时可尝试 <code>/提交证据</code>。</p>'+
        (w.leads>=3 && w.trust>=1 && !state.combat && !state.defeated && !pending ? button('proof','提交证据','scroll') : ''))) : '')+
    details('已知线索',clues.map(t=>'<p>'+icon('spark',15)+' '+highlight(t.clue)+'</p>').join('') || '探索时发现的线索会记录在这里。')+
    details('旅途记录',[...state.history].reverse().map((t,i)=>'<details><summary>'+html(t.input||'序章 · '+t.place)+
      '</summary><p>'+highlight(t.narration,state.history.length-i)+'</p>'+speech(t,state.history.length-i,true)+
      (t.events.length ? '<p class="muted">'+html(resultSummary(t.events))+'</p>' : '')+'</details>').join(''))+
    '<div class="buttonRow">'+button('rules','详细战斗日志','dice')+button('download','导出文字记录','download')+'</div>');
}
function download() {
  const content = (state.preface?[state.preface.title,...state.preface.paragraphs,''].join('\n\n'):'')+state.history.map(t=>[t.place,t.input && state.hero.name+'　'+t.input,t.events.length && resultSummary(t.events),t.narration,
    t.speech && t.speaker+'　“'+t.speech+'”',t.clue].filter(Boolean).join('\n')).join('\n\n');
  const a = document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/plain;charset=utf-8'}));
  a.download='雾港回声-'+state.hero.name+'-冒险日志.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function map(){
  openAtlas(pending?null:state,{
    show,fallback:chart,
    travel:({key,title})=>{leaveMap();play({type:'field',key},'赶往'+title);},
    compose:({title})=>{leaveMap();modal.close();input.value='我想前往'+title+'。';resize();input.focus();},
  });
}
function chart() {
  paperMap(state?.world??previewScene().world,!state||state.combat||state.defeated||pending,show);
}
function panorama() {
  show(desert() ? '沙漠边城' : state?.scene.district || '雾港全景',
    '<div id="fullView"><div id="pixelPanorama"></div><img hidden class="full" src="'+backdrop()+'" alt="场景原画">'+
    '<div class="buttonRow panoramaTools">'+button('art','查看原画','map')+
    (document.fullscreenEnabled ? button('fullscreen','全屏看景','expand') : '')+'</div></div>','wide view');
  const node = $('#pixelPanorama');
  node.style.backgroundImage = 'url("'+backdrop()+'")';
  try {
    mountPanorama(node);
    const canvas = node.querySelector('canvas');
    if (canvas?.height) node.style.aspectRatio = canvas.width+' / '+canvas.height;
  }
  catch { node.hidden = true; $('#fullView img').hidden=false; $('[data-cmd="art"]').hidden=true; }
}
function switchArt() {
  const node = $('#pixelPanorama');
  node.hidden = !node.hidden;
  $('#fullView img').hidden = !node.hidden;
  $('[data-cmd="art"]').innerHTML = icon('map',18)+(node.hidden ? '查看像素场景' : '查看原画');
}
async function fullscreen() {
  try {
    const view=$('#fullView');
    if (!view) return;
    if (document.fullscreenElement===view) await document.exitFullscreen();
    else await view.requestFullscreen();
  } catch { $('[data-cmd="fullscreen"]')?.setAttribute('hidden',''); }
}
document.addEventListener('fullscreenchange',()=>{
  const control = $('[data-cmd="fullscreen"]');
  const active=document.fullscreenElement===$('#fullView');
  if (control) control.innerHTML=icon(active?'contract':'expand',18)+(active?'退出全屏':'全屏看景');
});
function character() {
  if (!state && !project) return refresh();
  const { hero:h, derived:d } = state || preview();
  const origin = state ? state.origin : selected('origins')?.name || '随机';
  const past = state ? state.past : selected('backgrounds')?.name || '随机';
  show(state ? '角色卡' : '角色预览',
    '<div class="mini"><span class="heroIcon" role="img" aria-label="冒险者像素头像"></span><div><h3>'+html(h.name)+' · '+h.level+' 级</h3>'+
    html(h.ancestry+' · '+h.role)+'<div class="muted">生命 '+h.hp+' / '+h.maxHp+'　护甲 '+d.ac+'</div></div></div>'+
    '<div class="statGrid">'+stats(h.stats)+'</div>'+
    details('角色来历','<p>出生地　'+html(origin)+'<br>经　历　'+html(past)+'</p>'+
      (state?.background ? '<p class="bio">'+html(state.background)+'</p>' : '')+
      (state ? '<p class="muted">'+html(state.world.gear)+' · '+html(effects[state.world.gear])+'　'+
        h.gold+' 金币　'+h.potions+' 瓶药水</p>' : '<p class="muted">预览只计入已选项，随机属性与饰品在开团后确定。</p>'))+
    '<div class="buttonRow">'+ (state ? button('bag','全身装备与背包','bag')+button('rest','短休','camp')+button('rules','详细战斗日志','swords')
      : button('new','开启冒险','spark','gold')+link('studio','编辑角色','feather'))+'</div>');
}
function settings() {
  const session = details('剧情主持人','<p data-auth>'+html(auth?.message||'正在检查模型…')+'</p>'+
    '<p class="muted">自由剧情、常规开团与探索请求使用模型。战斗、行旅和本地序幕不调用模型。随请求发送设定、来历、行动、近期记录、线索与结算。掷骰、换装和回退由本地处理。</p>'+
    '<div class="buttonRow">'+link('models','模型接入','settings')+link('studio','工程工坊','feather')+'</div>');
  show('冒险桌设置',textSettings()+mixer()+session+
    details(pages?'浏览器存档':'本地存档',(pages ? '<p>进度只保存在当前设备的这个浏览器中。清除站点数据会移除存档。</p>' : '')+
    '<p class="muted">每次行动后自动保存。可回退最近一次操作，已使用的额度不会退回。</p>'+
    (!pages && state ? '<p>当前团使用工程 v'+state.projectVersion+'，新配置从下次开团生效。</p>' : '')+
    '<div class="buttonRow">'+button('undo','回退一步','undo','plain',!undo||pending)+button('new','新冒险','spark','plain',!!pending)+'</div>')+
    '<div class="buttonRow">'+button('help','玩法说明','book')+button('character','角色卡','scroll')+
    (state ? button('rules','详细战斗日志','swords') : '')+'</div>');
  syncSound();checkLogin();
}
function help() {
  show('玩法说明',
    details('阅读与导航','<p>想安静看一会儿？双击场景，或双击全屏旁的眼睛，收起顶栏和显示工具。再双击场景就能唤回。键盘也可以按 F2。想多看几行字，点「阅读」。字号在设置里。小地图上的光点是你的位置。雾里的路标只指明方向，得亲自去一趟，才能看清那里的地形。</p><p>对话中，人物用青色、地点用浅蓝、物件用金色，线索以底纹提示。着色不代表已经查证。</p>')+
    details('自由探索','<p>试试直接写“我先不进门，贴着墙听一听”，或问一句“你认得这东西吗？”按 Enter 发送，Shift + Enter 换行。点建议会立刻行动。</p>'+
      '<p>明确要求掷骰可输入 <code>/检定 感知 聆听木板下的动静</code>。只想说话可输入 <code>/对话</code> 加内容。自由掷骰不影响团档。</p>')+
    details('按自己的节奏行动','<p>说“明天再说”会留下明早九点的提醒。可以继续闲逛、喝茶、做短工，或自己决定“睡到明早”。“拒绝委托”能离开原任务，输入“继续交谈”才会主动重提。日程可查时间、约定和外界消息。</p>')+
    details('时间、光源与情绪','<p>战斗外可用 <code>/等待</code> 推进时间，<code>/进入室内</code> 或 <code>/走到室外</code> 改变环境，<code>/平复</code> 或 <code>/怒吼</code> 调整情绪。</p>'+
      '<p>背包中可点燃或熄灭火把。室外暴雨会熄灭普通火把，魔法火把不受影响。点击角色卡旁的光照与情绪图标，查看气候、时间、职业、装备等因素对本次判定的影响。</p>')+
    details('环境互动','<p>室外可用 <code>/找背风处</code>、<code>/离开背风处</code>，有水时可 <code>/涉水</code>。在室内、背风处或有火源时 <code>/烘干衣物</code>。点角色卡的状态图标查看体感和路况。</p>')+
    details('怎样让人相信你的话？','<p>找到证据，还得有人肯听。通过智力或感知检定、打赢一场战斗，都能添一条有效线索。用魅力说服对方，或谈妥停战，可以赢得信任。攒下 3 条有效线索和 1 点信任，等打斗平息后，输入 <code>/提交证据</code> 尝试完成委托。</p>')+
    details('回合战斗','<p>输入 <code>/迎战</code> 遭遇当地敌人。先攻决定行动顺序，敌人自动行动，每次停在你的回合。</p>'+
      '<p>迎战、交锋和离场全部本地结算。观察赢得下一轮机会，每战可用一次 <code>/借势</code>。点击预兆查看战况。Alt + 1 至 8 依次对应战斗按钮。输入 <code>/战技 力量 推翻木箱</code> 可指定战技属性。无法识别的动作不会消耗回合。</p>')+
    details('检定','<p>规则系统掷骰并完成结算，主持人根据结果推演剧情。点击状态栏的书本图标可查看详细战斗日志。</p>')+
    (state ? button('rules','详细战斗日志','swords') : link('studio','查看工程规则','feather')));
}
function effect(name) {
  return effects[name] ? effects[name]+' '+sign(state.rules.modifiers[name]) : '无修正';
}
function torchStatus(w) {
  if (w.light === '魔法火把') return w.light;
  if (w.light === '普通火把') return '普通火把 · 剩余 '+w.lightLeft+' 分钟';
  return '无';
}
const statusSymbols = {
  wet:'<path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13ZM8 15q0 3 3 3"/>',
  bright:'<path d="M2 12q10-14 20 0-10 14-20 0Z"/><circle cx="12" cy="12" r="3.2"/>',
  sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  rain:'<path d="M6 14a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 1 7H6Zm2 3-2 4m8-4-2 4m8-4-2 4"/>',
  fire:'<path d="M7 12C5 9 9 7 8 4q3 1 3 4 4-3 2-6 8 5 4 10M6 13h12l-2 3H8Zm4 4 1 5h2l1-5"/>',
  shadow:'<path d="M3 11q8-10 18 0M2 5l20 14M3 12q8 10 18 0"/><circle cx="12" cy="11" r="3"/>',
  anger:'<path d="M3 5l9 6 9-6-2 9-5 2 3-5-5 3-5-3 3 5-5-2Zm5 15 4-2 4 2"/>',
  heart:'<path d="M11 21 4 14C-2 7 7 0 12 6c5-6 14 1 8 8l-7 7M13 5l-3 5 4 2-3 5"/>',
  pressure:'<path d="M5 3h14M5 21h14M7 3v5l4 4-4 4v5M17 3v5l-4 4 4 4v5M9 7h6l-3 3Zm0 11h6l-3-3Z"/>',
  plains:'<path d="M2 16h20M5 19h14M5 16a7 7 0 0 1 14 0M12 3v3m6 2 2-2M6 8 4 6"/>',
  gem:'<path d="M4 3l6 5m10-5-6 5M12 7l6 6-6 8-6-8Zm0 4v5"/>',
  leaf:'<path d="M4 18Q1 4 21 3q-2 20-17 15Zm-2 4L16 8M9 16v-5"/>',
  star:'<path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm6 16 2 2M4 4l2 2M4 20l2-2M18 6l2-2"/>',
  feather:'<path d="M3 21 17 7M5 18l1-7 7-7q7-5 7 4l-3 5-4 1 1 2-3 2Z"/>',
};
function sigil(glyph) {
  if (!statusSymbols[glyph]) return icon(glyph,17);
  return '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+statusSymbols[glyph]+'</svg>';
}
function conditionsList() {
  const {world:w,derived:d,hero:h} = state;
  const effectsByStatus = new Map();
  for (const {source,key,value} of d.breakdown || []) {
    if (!effectsByStatus.has(source)) effectsByStatus.set(source,[]);
    const helpful = key==='pressure' ? value<0 : value>0;
    effectsByStatus.get(source).push({helpful,label:effectLabels[key] || key});
  }
  const result = [];
  function add(name,glyph,sources,meaning,neutral='neutral') {
    const effects = sources.flatMap(key=>effectsByStatus.get(key) || []);
    for (const source of sources) effectsByStatus.delete(source);
    const gains = effects.filter(e=>e.helpful).map(e=>e.label);
    const losses = effects.filter(e=>!e.helpful).map(e=>e.label);
    const info = [gains.length ? '提升'+[...new Set(gains)].join('、') : '',
      losses.length ? '降低'+[...new Set(losses)].join('、') : ''].filter(Boolean).join('，');
    const tone = gains.length ? (losses.length?'mixed':'good') : losses.length?'bad':neutral;
    result.push({name,glyph,tone,meaning:glyph==='pressure' ? '敌方更具威胁' : info || meaning});
  }
  if (h.hp*4<=h.maxHp) add('重伤','heart',['重伤'],'剩余生命较少','bad');
  if(w.physics?.sheltered)add('背风','shield',[],'风势减弱，便于整理衣物','good');
  if(w.physics?.wetness>=45)add('湿透','wet',[],'潮湿与风会令身体更快失温','bad');
  if (w.mood && w.mood!=='沉着') add(w.mood,w.mood==='愤怒'?'anger':w.mood==='恐惧'?'heart':'star',[w.mood],'当前情绪');
  if (w.light && w.light!=='无') add(w.light,'fire',['魔法火光 · 破雾'],'提供明亮照明','good');
  else if (d.light==='明亮') add('明亮','bright',[],'视野清晰');
  else if (d.light) add(d.light,'shadow',[d.light],'视野受限','bad');
  const weatherGlyph = {暴雨:'rain',微风:'fog',浓雾:'fog',晴夜:'moon',晴朗:'sun'}[w.weather] || 'fog';
  add(w.weather,weatherGlyph,[w.weather,'雨中湿滑','沙漠烈日','沙地强反光','雨中栈桥'],w.outdoors?'当前天气':'室内已遮蔽天气影响');
  if (w.pressure) add('危机逼近','pressure',['剧情压力','危机逼近'],'敌方更具威胁','bad');
  if (w.light && w.light!=='无' && d.light && d.light!=='明亮') add(d.light,'shadow',[d.light],'视野受限','bad');
  for (const source of [...effectsByStatus.keys()]) {
    const glyph = source===w.gear?'gem':source==='开阔地'?'plains':/日照|日神/.test(source)?'sun': /负重|超载/.test(source)?'bag': /掩护|战士|护/.test(source)?'shield':
      /证据|信任|失信/.test(source)?'book':/游侠|牧师|法师|诗人/.test(source)?'feather':'star';
    add(source,glyph,[source],'当前装备或环境的影响');
  }
  if (w.mood==='沉着') add(w.mood,'leaf',[],'保持冷静');
  return result;
}
function renderConditions() {
  const badges = conditionsList().slice(0,5).map(({name,glyph,tone,meaning},index)=>{
    const hint=html(name+' · '+meaning);
    return '<button class="badge '+tone+'" data-status="'+index+'" title="'+hint+'" aria-label="'+hint+'">'+sigil(glyph)+'</button>';
  }).join('');
  $('.conditions').innerHTML=badges+'<button class="badge logIcon" data-cmd="rules" title="详细战斗日志" aria-label="详细战斗日志">'+icon('book',17)+'</button>';
}
function statusPanel(index) {
  const rows = conditionsList();
  if (index>0) rows.unshift(...rows.splice(index,1));
  show('当前状态',environmentInfo(state.world,state.derived)+
    terrainControls()+
    '<div class="statusDetails">'+rows.map(({glyph,tone,name,meaning})=>'<div><span class="badge '+tone+'">'+
      sigil(glyph)+'</span><div><b>'+html(name)+'</b><div class="muted">'+html(meaning)+'</div></div></div>').join('')+'</div>'+
    button('rules','详细战斗日志','book'));
}
function terrainControls(){
  const p=state.world.physics;
  if(!p)return '';
  const actions=state.world.outdoors?[p.sheltered?'离开背风处':'找背风处','涉水','烘干衣物']:['烘干衣物','走到室外'];
  const units=[Math.round(p.temperature)+' °C','湿度 '+Math.round(p.humidity)+'%', '风 '+p.wind.toFixed(1)+' m/s',
    '外面积水 '+p.water.toFixed(1)+' mm','衣物潮湿 '+Math.round(p.wetness)+'%','疲劳 '+Math.round(p.fatigue)+'%'];
  return details('体感与路况','<p>'+html(state.environmentNote)+'</p><p class="muted">'+units.join('　')+'</p>'+
    (state.combat||state.defeated||pending?'':'<div class="buttonRow">'+actions.map(a=>'<button class="plain" data-world="'+a+'">'+a+'</button>').join('')+'</div>'));
}
function environmentInfo(w, d) {
  if (!w.climate) return '';
  const fields = [
    ['气候', w.climate], ['环境', w.outdoors ? '室外' : '室内'], ['光照', d.light],
    ['天气', w.weather], ['地形', w.terrain], ['情绪', w.mood],
    ['信任', w.trust], ['线索', w.leads], ['剧情压力', w.pressure],
  ];
  return details('第 '+w.day+' 天 · '+html(timeLabel(w)),
    '<div class="environment">'+fields.map(([label,value])=>'<div><small>'+label+'</small>'+html(value)+'</div>').join('')+
    '</div><p class="muted">地点　'+html(w.location || w.district)+'<br>光源　'+html(torchStatus(w))+
    '<br>饰品　'+html(w.gear)+(w.stage ? '<br>委托　'+html(w.stage) : '')+'</p>');
}
function adjustmentList(w, d) {
  if (!d.breakdown) {
    return [w.weather,w.terrain,w.gear].map(name=>'<div>'+html(name)+'<b>'+effect(name)+'</b></div>').join('');
  }
  return d.breakdown.map(({source,key,value})=>
    '<div class="effective"><span>'+html(source)+'</span><b>'+html(effectLabels[key] || key)+'</b>'+
    '<strong class="'+(value<0?'cost':'')+'">'+sign(value)+'</strong></div>'
  ).join('') || '<p class="muted">当前没有额外修正。</p>';
}
function adjustments(...keys) {
  return (state.derived.breakdown || []).reduce((n,entry)=>keys.includes(entry.key) ? n + entry.value : n, 0);
}
function rules(index) {
  if (!state) return help();
  const { hero:h, world:w, derived:d, rules:r, combat } = state;
  const tier = r.tiers[d.tier-1], enemy = combat?.enemy;
  const m = d.modifiers;
  const check = (key, bonus) => sign(modifier(h.stats[key]) + bonus + adjustments(key));
  const history = state.history.map((turn,i)=>({turn,i})).filter(({turn})=>turn.events.length).reverse();
  const focus = Number.isInteger(index) ? index : history[0]?.i;
  const selectedIndex = history.findIndex(({i})=>i===focus);
  if (selectedIndex>0) history.unshift(...history.splice(selectedIndex,1));
  const records = history.map(({turn,i})=>'<details '+(i===focus?'open':'')+'><summary>第 '+(i+1)+' 步 · '+
    html(turn.input || turn.place)+'</summary>'+turn.events.map(event=>'<p>'+html(event)+'</p>').join('')+'</details>');
  show('详细战斗日志',
    details('掷骰记录',(records[0] || '<p class="muted">尚未发生检定。</p>')+
      (records.length>1 ? '<details><summary>其余 '+(records.length-1)+' 项记录</summary>'+records.slice(1).join('')+'</details>' : ''))+
    details('当前属性与调整值','<div class="statGrid">'+stats(h.stats,true)+'</div><p>先攻 '+sign(d.initiative)+'　护甲 '+d.ac+'</p>')+
    environmentInfo(w,d)+
    details('修正来源','<div class="ruleList">'+adjustmentList(w,d)+'</div>'+
      (state.pace ? '<p class="muted">进度 '+w.steps+' 步，每 '+state.pace+' 步剧情压力升一级，最高 2 级。每 '+state.weatherMinutes+' 游戏分钟推演天气。闲聊、等待与暂离委托期间不加剧情压力。</p>' : ''))+
    details((enemy ? '交战中' : '当地对手')+' · '+html(d.enemy),
      '<p>强度 '+d.tier+'　生命 '+(enemy?.hp ?? tier.hp)+' / '+tier.hp+'　护甲 '+(enemy?.ac ?? tier.ac)+'　检定 DC '+d.dc+
      '<br>先攻 1d20 '+sign(d.tier)+'　攻击 1d20 '+sign(d.enemyAttack)+'<br>伤害 1d'+tier.die+' '+sign(tier.damage)+'</p>')+
    details('你的行动',
      '<p>先攻 1d20 '+sign(d.initiative)+'　护甲 '+d.ac+
      '<br>攻击 1d20 '+sign(d.attack)+'　伤害 1d'+r.attackDie+' '+sign(d.damage)+
      '<br>防御时护甲 '+(d.ac+r.guardBonus)+'　反击 1d'+r.guardDie+' '+sign(2+m.damage)+
      '<br>战技检定修正 '+sign(m.stunt)+'　成功造成 2d'+r.stuntDie+' '+sign(3+m.damage)+
      '<br>交涉 1d20 '+check('cha',m.parley)+'　撤离 1d20 '+check('dex',m.flee)+
      '<br>药水恢复 2d4 '+sign(2+adjustments('heal'))+'　短休恢复 2d8 '+sign(modifier(h.stats.con)+adjustments('heal'))+'</p>'+
      '<p class="muted">数值已计入装备和环境。攻击达到护甲即命中，自然 1 必失，骰面达到 '+r.critical+' 触发重击，伤害骰翻倍。防御时对手未命中则反击。交涉或撤离成功可结束战斗。</p>')+
    details('战技检定 · DC '+d.dc,'<div class="environment">'+Object.entries(statNames).map(([key,name])=>
      '<div><small>'+name+'</small>1d20 '+check(key,m.stunt)+'</div>').join('')+'</div>')+
    details('探索检定 · DC '+d.dc,'<div class="environment">'+Object.entries(statNames).map(([key,name])=>
      '<div><small>'+name+'</small>1d20 '+check(key,adjustments('check'))+'</div>').join('')+'</div>')+
    '<div class="buttonRow">'+button('help','玩法说明','book')+button('bag','全身装备与背包','bag')+'</div>');
}
function stunt() {
  show('战技','<p>选择检定属性，再补充行动描述。发送时消耗本回合。</p>'+
    '<div class="statGrid">'+Object.entries(statNames).map(([key,name])=>
      '<button class="plain" data-stunt="'+key+'">'+name+' '+state.hero.stats[key]+'</button>').join('')+
    '</div><p class="muted">战技成功时对敌人造成伤害。选择适合当前环境的做法。</p>');
}
function torchControls(w) {
  if (!w.light) return '';
  const locked = state.defeated || pending || (state.combat && !state.allowed.includes('light'));
  return details('照明 · '+html(state.derived.light),
    '<p>当前光源　'+html(torchStatus(w))+'</p>'+
    '<div class="torchRow"><span>普通火把　× '+w.torches+'</span>'+
      button('torch','点燃普通火把','camp','plain',locked || w.torches<=0 || w.light==='普通火把')+'</div>'+
    '<div class="torchRow"><span>魔法火把　'+(w.magicTorch ? '已拥有' : '未获得')+'</span>'+
      button('magicTorch','点燃魔法火把','spark','plain',locked || !w.magicTorch || w.light==='魔法火把')+'</div>'+
    (w.light!=='无' ? '<p>'+button('snuff','熄灭火把',null,'plain',locked)+'</p>' : '')+
    (w.outdoors && w.weather==='暴雨' ? '<p class="warning">室外暴雨会立即熄灭普通火把并消耗一支。</p>' : '')+
    '<p class="muted">切换光源耗时 1 分钟，战斗中会占用一回合。熄灭普通火把会损失剩余燃烧时间。</p>');
}
let bagTab = 'gear', selectedSlot = '头部';
const equipmentScreen=()=>wardrobe(state,{html,sign,effectLabels,selectedSlot,bagTab});
function inventorySummary(eq) {
  const used = Math.min(100,eq.weight/eq.capacity*100);
  return '<div class="loadout"><div class="loadMeter"><div class="between"><span>'+html(eq.burden)+'</span>'+
    '<span>'+eq.weight+' / '+eq.capacity+' 磅</span></div><div role="meter" aria-label="负重" aria-valuenow="'+used+'" aria-valuemin="0" aria-valuemax="100">'+
    '<div style="width:'+used+'%"></div></div></div><span class="bond">同调 '+eq.attuned.length+' / '+eq.attuneLimit+
    Array.from({length:eq.attuneLimit},(_,i)=>'<i class="'+(i<eq.attuned.length?'filled':'')+'"></i>').join('')+
    '</span><span class="inline">'+icon('coin',17)+state.hero.gold+'</span></div>';
}
function jewelry() {
  const { world } = state;
  return details('独立饰品','<div class="ruleList">'+world.owned.map((item,i)=>{
    const equipped = item===world.gear;
    const disabled = equipped || state.combat || state.defeated || pending;
    return '<div><span>'+html(item)+' <small>'+html(effects[item])+'</small></span><button class="plain" data-equip="'+i+'" '+
      (disabled ? 'disabled' : '')+'>'+(equipped ? '已装备' : '装备')+'</button></div>';
  }).join('')+'</div><p class="muted">击败对手可获得饰品。战斗外可更换，不消耗回合或模型额度。</p>');
}
function supplies() {
  const can = state.allowed.includes('potion') && !pending;
  return details(icon('potion')+' 治疗药水　× '+state.hero.potions,'<p>饮用后恢复生命。战斗中饮用会消耗一次行动。</p>'+
    button('drink',state.hero.hp===state.hero.maxHp ? '生命值已满' : '喝下药水',null,'plain',!can))+
    details(icon('coin')+' 金币　'+state.hero.gold,button('journal','查看已知线索','book'));
}
function bag(tab='gear',feedback='',error=false) {
  if (!state) return;
  const eq = state.equipment;
  const tabs={gear:'装备',attune:'同调',jewelry:'饰品',light:'照明',supplies:'补给',story:'物件'};
  if (!eq) { delete tabs.gear; delete tabs.attune; }
  bagTab = Object.hasOwn(tabs,tab) ? tab : 'jewelry';
  const switcher=Object.entries(tabs).map(([key,label])=>'<button data-tab="'+key+'" aria-pressed="'+
    (key===bagTab)+'">'+label+'</button>').join('');
  const page = bagTab==='light' ? torchControls(state.world) : bagTab==='supplies' ? supplies() :
    bagTab==='jewelry' ? jewelry() : bagTab==='story' ? storyPage(state,html) : equipmentScreen().page();
  const notice=feedback?'<div class="kitNotice '+(error?'caution':'gain')+'" role="'+(error?'alert':'status')+'">'+html(feedback)+'</div>':'';
  show('随身背包','<div class="kitTabs">'+switcher+'</div>'+notice+(eq?inventorySummary(eq):'')+page,'kit');
}
function rest() {
  if (!state) return;
  const can=state.allowed.includes('rest') && !pending;
  show('营地短休','<p>每次冒险可在战斗外短休一次，恢复生命。短休消耗一小时，进度推进两步。</p><p>当前生命　'+state.hero.hp+' / '+state.hero.maxHp+'</p>'+
    button('camp',state.combat ? '战斗中无法短休' : state.hero.rested ? '短休机会已用完' : state.hero.hp===state.hero.maxHp ? '生命值已满' : '开始短休','camp','plain',!can));
}
function dice() {
  show('自由掷骰','<div class="diceResult">'+icon('dice',48)+'<strong>'+(rolls[0] || '选择骰子')+'</strong></div><div class="diceRow">'+
    [4,6,8,10,12,20].map(s=>'<button class="plain" data-die="'+s+'">d'+s+'</button>').join('')+
    '</div><p class="muted">自由掷骰不消耗额度，不影响剧情与规则检定。</p><p>'+rolls.slice(1,6).join('　')+'</p>');
}
function roll(sides) {
  cue('roll');
  const n = new Uint32Array(1);
  do crypto.getRandomValues(n); while(n[0]>=Math.floor(2**32/sides)*sides);
  rolls.unshift('d'+sides+' → '+(n[0]%sides+1));
  rolls.length=Math.min(6,rolls.length);
  dice();
}
const sound=createSoundscape();
const mix=createMixer(sound);
const channels={music:'音乐',ambient:'环境声',effects:'动作音效'};
let playing=false,changingAudio=false,guidePreview;
function mixRow(key,quick=false){
  const id=(quick?'quick-':'settings-')+key;
  return '<div class="mixRow" data-channel="'+key+'">'+
    '<button type="button" data-mute="'+key+'"><i></i><span>'+channels[key]+'</span></button>'+
    '<input type="range" id="'+id+'" data-volume="'+key+'" min="0" max="100" step="1" aria-label="'+
    channels[key]+'音量"><output for="'+id+'"></output></div>';
}
$('#quickMix').innerHTML=mixRow('music',true)+mixRow('ambient',true);
function syncChannels(){
  const levels=mix.levels();
  for(const row of $$('.mixRow[data-channel]')){
    const key=row.dataset.channel, amount=Math.round(levels[key]*100);
    const slider=row.querySelector('input'), mute=row.querySelector('button');
    if(slider.valueAsNumber!==amount)slider.value=String(amount);
    slider.setAttribute('aria-valuetext',amount+'%');
    row.querySelector('output').textContent=amount+'%';
    if(mute.getAttribute('aria-pressed')===String(!amount))continue;
    mute.setAttribute('aria-pressed',String(!amount));
    mute.title=amount?'静音'+channels[key]:'恢复'+channels[key];
    mute.setAttribute('aria-label',mute.title);
    mute.querySelector('i').innerHTML=icon(amount?'audio':'muted',15);
  }
}
function syncSound(){
  for(const el of $$('[data-cmd="audio"]')){
    const label=playing?'关闭声音':'开启声音';
    el.innerHTML=icon(playing?'audio':'muted',18)+(el.id==='audio'?'':label);
    el.setAttribute('aria-pressed',String(playing));
    el.title=label+' · '+sound.getTrack();
    el.setAttribute('aria-label',el.title);
  }
  if($('#track'))$('#track').textContent=sound.getTrack();
  syncChannels();
}
syncSound();
function previewScene(){
  const {hero,scene}=preview(),s=project.config.simulation;
  return {hero,scene,world:{climate:s.climate,district:scene.district,outdoors:s.shelter!=='室内',
    minutes:s.hour*60,light:s.light,weather:scene.weather}};
}
function setScore(scene){
  sound.setScene(scene);
  syncSound();
}
function cue(event){
  if(playing)sound.cue(event);
}
async function toggleAudio(){
  if(changingAudio)return;
  changingAudio=true;
  try{
    if(playing){sound.disable();playing=false;}
    else{await sound.enable();playing=true;}
  }catch{
    playing=false;
    message('浏览器未能开启音频，请检查声音权限。');
  }finally{changingAudio=false;syncSound();}
}
function mixer(){
  return details('声音与配乐','<div class="between"><span id="track">'+html(sound.getTrack())+
    '</span>'+button('audio',playing?'关闭声音':'开启声音',playing?'audio':'muted')+'</div>'+
    Object.keys(channels).map(key=>mixRow(key)).join('')+
    '<p class="muted">点每轨的喇叭可静音或恢复，拖动滑条可调音量。偏好保存在本机，重新打开页面后需手动开启声音。</p>');
}
document.addEventListener('input',e=>{
  const {volume}=e.target.dataset;
  if(!Object.hasOwn(channels,volume))return;
  mix.set(volume,e.target.valueAsNumber/100);
  syncChannels();
});
document.addEventListener('click',e=>{
  const key=e.target.closest('button[data-mute]')?.dataset.mute;
  if(!Object.hasOwn(channels,key))return;
  mix.toggle(key);
  syncChannels();
});
modal.addEventListener('change',e=>{if(e.target.dataset.volume==='effects')cue('click');});
modal.addEventListener('close',()=>{
  if(!modal.open)leaveMap();
  if(!guidePreview||connecting||modal.open)return;
  guidePreview=null;
  if(!pending&&project){if(!state)render();else setScore(state);}
});
function previewGuide(choice){
  guidePreview=choice;
  if(!state)render();else setScore(previewScene());
}
function turnSound(action,prior,latest){
  if(['equip','equipment'].includes(action.type))return 'equip';
  if(action.type==='start')return 'start';
  if(action.type==='undo')return 'click';
  if(latest.defeated)return 'defeat';
  if(latest.world.district!==prior?.world.district)return 'travel';
  const outcome=latest.history.at(-1)?.outcome;
  return ({success:'success',failure:'fail',engaged:'combat',hit:'hit',miss:'miss',victory:'victory',truce:'settle',rested:'heal',healed:'heal'})[outcome]||'settle';
}
async function newAdventure() {
  if (pending) return;
  show('开启新冒险','<p id="loadingProject">正在读取开局…</p>');
  try {
    const latest = await request('project');
    if (!modal.open || !$('#loadingProject')) return;
    project = latest;
    if (!state) render();
  } catch {
    if ($('#loadingProject')) $('#modalBody').innerHTML = '<p>无法读取当前开局，请稍后重试。</p>'+button('new','重新读取','undo');
    return;
  }
  show('开启新冒险',setupGuide({config:project.config,state,pages,auth}));
  bindGuide({config:project.config,state,preview:previewGuide,cue});
  mountPortraits(project.config.hero,cue);
  previewGuide(guideData().opening);
  checkLogin();
}
const explore = text => play({type:'say',text},text);
const commands = {
  agenda,until,readOn,tactics,expedition, useTerrain:()=>play({type:'quick',kind:'terrain'},'借势'),
  localStart:()=>play({type:'start',local:true,version:project.version}),
  engage:()=>explore('/迎战'),
  home:()=>{modal.close(); scrollLatest(); if (state) input.focus();},
  close:()=>modal.close(), journal, download, map, settings, character, bag, rest, dice, refresh, help, rules,
  models,
  torch:()=>explore('/点燃普通火把'), magicTorch:()=>explore('/点燃魔法火把'), snuff:()=>explore('/熄灭火把'),
  proof:()=>explore('/提交证据'),
  panorama, art:switchArt, fullscreen,ideas:toggleIdeas,
  audio:toggleAudio, drink:()=>play({type:'quick',kind:'potion'},'喝下治疗药水'),
  camp:()=>play({type:'quick',kind:'rest'},'短休片刻'),
  undo:()=>show('回退一步','<p>将恢复上一次行动前的进度，当前这一步会被撤销。</p>'+button('restore','确认回退','undo','gold')),
  restore:()=>play({type:'undo'}),
  new:newAdventure,
  start:()=>{
    const field = $('#heroName');
    const changed = field.value !== project.config.hero.name;
    const name = changed ? field.value.trim() : undefined;
    if (name && !/^[\p{L}\p{N}· -]{1,24}$/u.test(name)) {
      field.setCustomValidity('请输入 1 到 24 个字，可用汉字、字母、数字、间隔号、空格或连字符。');
      field.reportValidity();
      field.addEventListener('input', () => field.setCustomValidity(''), { once:true });
      return;
    }
    if($('#guide')?.dataset.step!=='3')return;
    const draft=guideData();
    play({type:'start', name,background:draft.background,opening:draft.opening,portrait:Number($('#guide').dataset.portrait),
      version:project.version});
  },
  cancel:()=>pending?.abort(), retry:()=>retry?.(),
};
document.addEventListener('click',event=>{
  const el=event.target.closest('button');
  if (!el || el.disabled) return;
  if(el.dataset.timeAction){explore(el.dataset.timeAction);return;}
  if(el.dataset.field){
    const offer=state?.expedition?.offers.find(a=>a.key===el.dataset.field);
    if(offer&&!offer.reason)play({type:'field',key:offer.key},offer.title);
    return;
  }
  if(el.dataset.lead&&state?.prologue&&['first','approach'].includes(el.dataset.lead)){
    modal.close();input.value=state.prologue[el.dataset.lead];resize();input.focus();return;
  }
  if(el.dataset.cmd&&el.dataset.cmd!=='audio')cue('click');
  if (el.dataset.cmd) commands[el.dataset.cmd]?.();
  if(el.dataset.world){modal.close();input.value='/'+el.dataset.world;resize();input.focus();return;}
  if (el.dataset.status) statusPanel(Number(el.dataset.status));
  if (el.dataset.log) rules(Number(el.dataset.log));
  if(el.dataset.compare){
    const item=state.equipment.items.find(i=>i.id===el.dataset.compare);
    if(item)show('装备对比 · '+item.name,equipmentScreen().compare(item),'wide');
  }
  if(el.dataset.present){
    const item=state.storyItems.find(i=>i.id===el.dataset.present);
    if(item&&!item.blocked)play({type:'present',id:item.id},'出示「'+item.name+'」，请知情人核对来历。');
  }
  if (el.dataset.die) roll(Number(el.dataset.die));
  if (el.dataset.equip) play({type:'equip',item:state.world.owned[Number(el.dataset.equip)]});
  if (el.dataset.tab) bag(el.dataset.tab);
  if (el.dataset.slot) {
    selectedSlot=el.dataset.slot;
    bag('gear');
    const list=$('#modalBody .itemList'),body=$('#modalBody');
    if(list&&innerWidth<=760&&list.getBoundingClientRect().top+214>body.getBoundingClientRect().bottom){
      body.scrollTop+=list.getBoundingClientRect().top-body.getBoundingClientRect().top-$('.kitTabs').offsetHeight-10;
    }
  }
  if(el.dataset.op){
    const item=state.equipment.items.find(i=>i.id===el.dataset.item);
    const error=item?.blocked[el.dataset.op];
    if(error)bag(bagTab,item.name+' · '+error,true);
    else play({type:'equipment',id:el.dataset.item,op:el.dataset.op});
  }
  if (el.dataset.stunt) {
    modal.close();
    const description = input.value.replace(/^\/战技\s*(?:力量|敏捷|体质|智力|感知|魅力)?\s*/,'');
    input.value = '/战技 '+statNames[el.dataset.stunt]+' '+description;
    input.focus(); resize();
  }
  if (el.dataset.dest) {
    modal.close();
    input.value='我想前往'+locationName(mapNodes[Number(el.dataset.dest)])+'。';
    input.focus(); resize();
  }
});
modal.addEventListener('click',event=>{ if(event.target===modal) {
  const r=modal.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) modal.close();
}});
if (pages) {
  for (const el of $$('header nav a')) {
    if (/\/(studio|models)\/?$/.test(el.pathname)) el.remove();
  }
  if (!$('header nav [data-cmd="models"]')) {
    $('header nav').insertAdjacentHTML('beforeend',button('models','模型接入','feather',''));
  }
}
await refresh();
checkLogin();
if (project && new URLSearchParams(location.search).get('new') === '1') {
  history.replaceState(null, '', location.pathname);
  await newAdventure();
}
