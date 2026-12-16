import {absolute,dueAt,detached} from './calendar.js';
// Score only admissible story beats. The winner changes narrative emphasis,
// never a die, a quest fact, a speaker's identity or the player's next action.
const beats={
  freedom:['自由行动','只演绎此刻的新意图和当地生活。允许没有任务的场景，结束对话后不要追问、强迫承诺或把玩家带回原委托。'],
  opening:['引子','从选中的事件、旧识和待查物件切入，让主角能立即选择。'],
  combat:['交锋','呈现本轮已结算的攻守与敌我位置，保留下一步行动权。'],
  defeat:['落幕','描述倒地的直接后果，不安排新的可执行行动。'],
  closure:['结案','兑现玩家的决定，点明一位受影响的人与尚未消散的余波。'],
  aftermath:['余波','回应刚结束的冲突或承诺，让环境和人物承接代价。'],
  turn:['转折','演出先机变化的具体影响，保留补救和离开的可能。'],
  encounter:['抵达','写出新地点的即时细节，说明此前线索在这里如何查证。'],
  failure:['受挫','接受失败，让代价可见，并给出不重复刚才失败方法的另一条路。'],
  witness:['人证','让有动机的人回应玩家，体现信任与旧识关系，不替玩家答应。'],
  evidence:['物证','回到一项可查证的具体细节，区分已证实和仍待验证的猜测。'],
  echo:['回响','调用早先真实选择或线索，演出此前行为仍在影响谁。'],
  pause:['喘息','给一段安静可观察的细节与对话空间，不强塞威胁。'],
  urgent:['迫近','表现当前风险怎样临近，给玩家介入机会，不宣判未发生的损失。'],
  proof:['交付','证据和支持均已达到条件，询问玩家是否愿意提交，不能替他提交。'],
};
const matches=(v,arr)=>arr.includes(v);

export function direct(state,action,result,before) {
  const {world:w,prologue:p,history}=state;
  const recent=state.direction?.recent??[];
  const events=result.events,outcome=result.outcome;
  const ranked=[];
  function add(id,base,reason,locked=false){
    // Short cooldown per topic: the most recent topic costs 26, then 14, then 6.
    const penalty=locked?0:recent.slice(-3).reverse().reduce((n,k,i)=>n+(k===id?[26,14,6][i]:0),0);
    ranked.push({id,label:beats[id][0],base,penalty,score:base-penalty,reason});
  }
  if(state.defeated)add('defeat',100,'角色已倒地',true);
  else if(state.combat)add('combat',100,'战斗未结束，禁止转场',true);
  else if(outcome==='opening')add('opening',100,'首次开团',true);
  else if(!before?.resolved&&w.resolved)add('closure',100,'提交证据检定已成功',true);
  else if(detached(state))add('freedom',100,'玩家已决定暂离当前话题',true);
  else if(events.some(s=>s.startsWith('开局事件 ·')))add('turn',100,'先机状态刚发生变化',true);
  else if(matches(outcome,['escaped','truce','victory']))add('aftermath',100,'遭遇已结束',true);
  else if(action?.destination&&before?.district!==w.district)add('encounter',100,'已抵达新区域',true);
  else {
    const failed=outcome==='failure',lead=w.leads>before?.leads;
    const people=action?.stat==='cha'||w.trust!==before?.trust||action?.kind==='narrate'&&!action.wait;
    const quiet=action?.kind==='rest'||action?.wait||state.hero.hp*3<=state.hero.maxHp;
    if(failed)add('failure',98,'检定失败，不能给出成功奖励');
    if(!w.resolved){
      if(w.stage==='可提交证据')add('proof',83,'已符合结案条件');
      if(!failed)add('evidence',lead?92:action?.kind==='check'?70:39,lead?'有效线索刚增加':'仍有待核实的物件');
      if(p?.phase==='追索中'&&dueAt(p,w)-absolute(w)<=120)add('urgent',75,'先机窗口不足或等于两小时');
    }else add('aftermath',49,'委托已结案，保留自由探索');
    add('witness',people?80:36,people?'交谈、交涉或信任变化':'可向人物求证');
    if(p?.firstChoice&&history.length>2)add('echo',p.trail.length>1?62:46,'有可回收的选择和因果');
    add('pause',quiet?89:27,quiet?'休息、等待或负伤':'允许放慢节奏');
  }
  ranked.sort((a,b)=>b.score-a.score);
  const choice=ranked[0];
  state.direction={current:choice.label,reason:choice.reason,recent:[...recent,choice.id].slice(-6),ranked};
  return {重心:choice.label,演绎:beats[choice.id][1],依据:choice.reason,
    不可逆转:outcome,地点:w.location,阶段:w.stage,
    上次情节:recent.slice(-3).map(id=>beats[id]?.[0]).filter(Boolean)};
}
