import {initPhysics,advancePhysics,physicsEvents,weatherTransition} from './physics.js';
import { illumination, timeOfDay } from './effects.js';

const desert = {沉钟码头:'流沙驿站',盐灯街:'赤陶集市',旧钟楼:'日轮神殿',守雾灯塔:'烽火台'};
// Stable route indices shared by expedition offers, travel and saved exploration.
export const districts = Object.freeze(Object.keys(desert));
export const locationOf = w => w.climate==='沙漠边城' ? desert[w.district] : w.district;
export const regionOf = name => districts.find(k=>desert[k]===name) || name;
const clamp = (n,min,max)=>Math.min(max,Math.max(min,n));
const quest = w => w.resolved?'委托已完成':w.leads>=3&&w.trust>=1?'可提交证据':w.leads>=2?'核验证词':'追查线索';

function lightCheck(state, events, elapsed=0) {
  const w=state.world;
  if (w.light==='普通火把') {
    w.lightLeft=Math.max(0,w.lightLeft-elapsed);
    const rain=w.weather==='暴雨' && w.outdoors;
    if(rain || w.lightLeft===0) {
      w.light='无';w.lightLeft=0;
      events.push(rain?'光源失效 · 室外暴雨熄灭普通火把':'光源耗尽 · 普通火把燃尽');
    }
  }
  w.illumination=illumination(w);
}
export function initialize(state) {
  const {simulation:s,world:w}=state;
  Object.assign(w,{climate:s.climate,day:1,minutes:s.hour*60,time:timeOfDay(s.hour*60),outdoors:s.shelter==='室外',
    light:s.light,lightLeft:s.light==='普通火把'?s.torchMinutes:0,torches:s.torches,magicTorch:s.magicTorch==='有',
    mood:s.mood,trust:s.trust,leads:s.leads,resolved:false});
  w.location=locationOf(w);
  w.stage=quest(w);
  daylight(w);
  const events=[];
  lightCheck(state,events);
  initPhysics(state);
  return events;
}
export function environmentAction(text, state) {
  const a=text.trim().replace(/^(?:\/|我(?:想|要|准备|先|尝试)?)/,'');
  if (!text.trim().startsWith('/') && /是不是|是否|吗|[?？]|会怎样|的话|怎么样|可否/.test(a)) return;
  const ignition=a.match(/^(?:点燃|打着|换上|举起|点亮|使用|拿出|取出|点起)(?:一支|一根|我的|一把)?(魔法|普通)?火把/);
  if (ignition) {
    return {kind:'light',light:ignition[1]==='魔法'?'魔法火把':'普通火把'};
  }
  if (/^(?:熄灭|吹灭|收起|扑灭)(?:普通|魔法)?火把/.test(a)) return {kind:'light',light:'无'};
  if(state.combat)return;
  if (/^(?:找(?:个|到|一处)?背风处|到背风处|躲到背风处|避风)/.test(a))return {kind:'narrate',physical:'shelter'};
  if (/^(?:离开背风处|走出背风处)/.test(a))return {kind:'narrate',physical:'leave'};
  if (/^(?:涉水|趟水|蹚水|淌水)/.test(a))return {kind:'narrate',physical:'wade'};
  if (/^(?:烘干|烤干|晾干|烘烤衣物)/.test(a))return {kind:'narrate',physical:'dry'};
  if (/^(?:进入室内|走进屋内|进屋|躲进屋内|到屋内|进室内)/.test(a)) return {kind:'narrate',outdoors:false};
  if (/^(?:走到室外|走出屋子|离开室内|走到户外|来到室外|出屋|去室外)/.test(a)) return {kind:'narrate',outdoors:true};
  if (/^(?:平复|冷静|深呼吸)/.test(a))return {kind:'narrate',mood:'沉着'};
  if (/^(?:怒吼|愤怒咆哮)/.test(a))return {kind:'narrate',mood:'愤怒'};
  if (/^(?:提交证据|呈交证据)/.test(a))return {kind:'check',stat:'cha',resolve:true};
  if (/^(?:说服|交涉|劝说|帮助|援助|安抚)/.test(a))return {kind:'check',stat:'cha'};
  if (/^(?:细查|追查|勘察|搜查|调查)/.test(a))return {kind:'check',stat:'int'};
}
export function prepareEnvironment(state,action) {
  const w=state.world,events=[];
  if(action.physical){
    const {physical}=action,p=w.physics;
    if(physical==='shelter'&&(!w.outdoors||p?.sheltered))return {error:'这里已经有遮蔽。'};
    if(physical==='leave'&&!p?.sheltered)return {error:'你没有躲在背风处。'};
    if(physical==='wade'&&(!w.outdoors||w.terrain==='高处'||!(p?.water>=6||
        (w.climate==='海港'&&w.district==='沉钟码头'))))return {error:'附近没有可涉水的浅滩或积水。'};
    if(physical==='dry'&&w.outdoors&&!p?.sheltered&&(!w.light||w.light==='无'))return {error:'请先进屋、找背风处或点亮火把。'};
    if(physical==='dry'&&!(p?.wetness>=1))return {error:'衣物还是干的。'};
    if(physical==='wade'&&w.light==='普通火把'){
      w.light='无';w.lightLeft=0;events.push('光源失效 · 涉水溅湿了普通火把');lightCheck(state,events);
    }
  }
  if(action.resolve && (w.leads<3 || w.trust<1 || w.resolved)) return {error:'提交证据需要至少 3 条有效线索、1 点信任，且委托尚未完成。'};
  if (action.kind==='light') {
    if(action.light===w.light)return {error:'当前已经处于这一光源状态。'};
    if(action.light==='魔法火把'&&!w.magicTorch)return {error:'没有魔法火把。'};
    if(action.light==='普通火把'&&!w.torches)return {error:'普通火把已经用完。'};
    if(action.light==='普通火把')w.torches--;
    w.light=action.light;
    w.lightLeft=w.light==='普通火把'?state.simulation.torchMinutes:0;
    events.push('切换光源 · '+w.light);
    lightCheck(state,events);
  }
  return {events};
}
function duration(action,wasFighting,minutes) {
  if(action.elapsed!==undefined) return action.elapsed;
  if(action.field) return action.minutes;
  if(action.physical) return ({wade:10,dry:30,shelter:5,leave:1})[action.physical];
  if(wasFighting || action.kind==='engage' || action.kind==='light') return 1;
  if(action.kind==='rest' || action.wait || action.sleep===true) return 60;
  return action.destination ? 3*minutes : minutes;
}

function daylight(w) {
  if(w.weather==='晴夜'||w.weather==='晴朗')w.weather=w.time==='白天'?'晴朗':'晴夜';
}

// The weather clock starts at midnight on day one and never resets at a
// district or day boundary. A change at the endpoint affects the next minute.
function advanceClock(state,action,elapsed,start,events,roll) {
  const w=state.world;
  const period=Math.max(1,(state.environment?.weatherEvery??3)*(state.simulation.actionMinutes??5));
  let clock=(start.day-1)*1440+start.minutes;
  const end=clock+elapsed;
  let changes=0;
  w.weather=start.weather;
  // Stepping outside into rain extinguishes a torch before any drying.
  lightCheck(state,events);
  while(clock<end){
    const boundary=typeof roll==='function' ? period-clock%period : Infinity;
    const span=Math.min(end-clock,15,boundary);
    // Retain the terrain travelled through until arrival. The air, ground
    // water, clothing and remaining torch time carry over between intervals.
    const prior={...start,minutes:clock%1440,weather:w.weather,physics:w.physics,
      light:w.light,lightLeft:w.lightLeft};
    clock+=span;
    w.day=1+Math.floor(clock/1440);
    w.minutes=clock%1440;
    w.time=timeOfDay(w.minutes);
    daylight(w);
    advancePhysics(state,action,span,prior,null);
    lightCheck(state,events,span);
    if(span===boundary) {
      w.weather=weatherTransition(w,roll);
      changes++;
      daylight(w);
      lightCheck(state,events);
      if(clock===end)initPhysics(state); // Refresh the new air without charging time twice.
    }
  }
  if(w.day!==start.day)events.push('时间变化 · 第 '+w.day+' 天 · '+w.time);
  else if(w.time!==start.time)events.push('时间变化 · '+w.time);
  if(changes)events.push('天气变化 · '+(changes>1?changes+' 次，当前':'')+w.weather);
  physicsEvents(start,w,action,events);
}

export function tick(state,action,result,wasFighting,before,roll) {
  const {world:w,simulation:s}=state;
  const {outcome,events}=result;
  const elapsed=duration(action,wasFighting,s.actionMinutes);
  if(!Number.isInteger(elapsed)||elapsed<0||elapsed>2880)throw new RangeError('行动耗时必须为 0 至 2880 分钟的整数。');
  w.lastMinutes=elapsed;
  if(elapsed===0)return;
  if(!w.physics)initPhysics(state);
  const old={...w};
  const start={...old,...before};
  if(action.outdoors!==undefined)w.outdoors=action.outdoors;
  if(action.destination)w.outdoors=true;
  if(old.outdoors!==w.outdoors)events.push(w.outdoors?'离开遮蔽 · 室外':'进入遮蔽 · 室内');
  if(action.mood)w.mood=action.mood;
  if(action.field==='camp')w.mood='沉着';
  if(outcome==='victory'||outcome==='rested'||outcome==='truce')w.mood=outcome==='rested'?'沉着':'振奋';
  if(outcome==='escaped'||(state.hero.hp*4<=state.hero.maxHp && state.combat))w.mood='恐惧';
  if(action.detached!==true){
    if(action.kind==='check'&&action.field!=='forage'){
      if(action.resolve && outcome==='success')w.resolved=true;
      else if(action.stat==='cha')w.trust+=outcome==='success'?1:-1;
      else if(outcome==='success' && ['int','wis'].includes(action.stat))w.leads++;
    }
    if(outcome==='truce')w.trust++;
    if(outcome==='victory')w.leads++;
    w.trust=clamp(w.trust,-3,3);w.leads=clamp(w.leads,0,6);
  }
  w.stage=quest(w);
  w.location=locationOf(w);
  for(const [key,label] of [['mood','情绪'],['trust','信任'],['leads','有效线索'],['stage','委托阶段']]){
    if(w[key]!==old[key])events.push(label+' · '+old[key]+' → '+w[key]);
  }
  advanceClock(state,action,elapsed,start,events,roll);
}
