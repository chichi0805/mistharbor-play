// Telegraphs are deterministic and visible before committing an action.
// No roll is consumed by forecasting or describing the next exchange.
const patterns={
  沉钟码头:['试探','蓄势','猛攻','收势','迂回','封路'],
  盐灯街:['试探','迂回','封路','蓄势','猛攻','收势'],
  旧钟楼:['试探','封路','蓄势','猛攻','收势','迂回'],
  守雾灯塔:['试探','蓄势','猛攻','收势','封路','迂回'],
};
const intentData={
  试探:['对手在试探。可以观察破绽或先发制人。',{}],
  蓄势:['对手放慢了脚步，下一轮将猛攻。',{ac:2}],
  猛攻:['对手全力压来，防御成功可夺回先机。',{ac:-2}],
  收势:['对手立足未稳，适合攻击或脱身。',{attack:2,flee:2}],
  迂回:['对手不断换位，战技更容易奏效。',{attack:-1,stunt:2}],
  封路:['退路受到压制，可以尝试交涉。',{flee:-2,parley:1}],
  迟疑:['对手受创后有所迟疑，正是谈判的时机。',{parley:3,ac:1}],
};
const opportunities={
  室内:['借柱藏身','借屋内遮挡避开反扑，下一轮更易交涉或撤离。',{parley:3,flee:3}],
  积水:['踏水佯动','扰乱水面倒影，下一轮战技和撤离更容易。',{stunt:4,flee:2}],
  浓雾:['藏入雾中','让雾气遮住行踪，下一轮攻击或撤离更有利。',{attack:3,flee:3}],
  黑暗:['循声换位','循脚步声避开来势，下一轮攻击和战技更稳。',{attack:3,stunt:3}],
  湿滑栈桥:['错步让道','利用湿滑地面让出空当，下一轮战技和防护更强。',{stunt:4,ac:2}],
  狭道:['占住隘口','迫使对手保持距离，下一轮防护和交涉更强。',{ac:3,parley:3}],
  高处:['抢占高点','借视野掌握动向，下一轮更易命中且伤害提高。',{attack:3,damage:2}],
  开阔地:['拉开距离','换到宽敞位置，下一轮更易施展战技或撤离。',{stunt:3,flee:4}],
};
function opportunity(w){
  const key=w.outdoors===false?'室内':w.physics?.water>=6&&w.terrain!=='高处'&&!w.physics.sheltered?'积水':
    w.weather==='浓雾'?'浓雾':w.illumination==='黑暗'?'黑暗':w.terrain;
  const [label,detail]=opportunities[key]??opportunities.开阔地;
  return {key:Object.hasOwn(opportunities,key)?key:'开阔地',label,detail};
}
export function tacticalEffects(state){
  const t=state.combat?.tactics,rows=[];
  if(!t)return rows;
  function append(source,mods){
    for(const [key,value] of Object.entries(mods))rows.push({source,key,value});
  }
  append('对手'+t.intent,intentData[t.intent]?.[1]??{});
  if(t.prepared==='观察')append('看破',{attack:3,stunt:3,ac:2,parley:2,flee:2});
  if(t.prepared==='化解猛攻')append('化解猛攻',{attack:3,damage:2});
  if(t.position)append(t.prepared,opportunities[t.position]?.[2]??{});
  return rows;
}
export function forecast(state,kind,events){
  const c=state.combat;
  if(!c)return;
  const prev=c.tactics;
  const cycle=patterns[state.world?.district]??patterns.沉钟码头;
  const counter=prev?.intent==='猛攻'&&kind==='guard'&&events.some(e=>e.includes('· 防御反击 ·'));
  const position=kind==='terrain'?prev?.opportunity?.key:null;
  const prepared=position?prev.opportunity.label:kind==='observe'?'观察':counter?'化解猛攻':'';
  const stagger=!prev?.hesitated&&c.enemy.hp*3<=c.enemy.maxHp&&prev?.intent!=='蓄势';
  const step=(prev?.step??-1)+(stagger?0:1);
  const intent=stagger?'迟疑':cycle[step%cycle.length];
  c.tactics={intent,hint:intentData[intent][0],step,prepared,position,
    hesitated:!!(prev?.hesitated||stagger),used:!!(prev?.used||position),
    opportunity:opportunity(state.world??{})};
  if(prepared)events.push('战机 · '+prepared+'，下次行动生效');
}
