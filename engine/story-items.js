import { openingStory } from '../story-library.js';

// The folio is an append-only list of things the referee can account for.
// Never turn a narrated object, ledger entry or a client label into inventory.
function surveyPage(row,closed) {
  return {id:'site-'+row.turn,type:closed?'story':'quest',name:'勘记 · '+row.site,
    description:row.proof,source:row.location+' · 第 '+row.day+' 天',turn:row.turn};
}
function starter(state) {
  const hook=state.premise.hooks, past=state.premise.backgrounds;
  const items=[
    {id:'commission',type:'quest',name:'委托抄页',description:hook.detail||hook.name,source:hook.name+' · 旧档整理',turn:0},
    {id:'past',type:'story',name:'身世手记',description:past.detail||past.name,source:past.name+' · 旧档整理',turn:0},
    ...(state.expedition?.archives??[]).map(row=>surveyPage(row,false))
  ];
  if(state.world.resolved)for(const i of items)if(i.type==='quest')i.delivered=true;
  return items;
}
export function beginStory(state){
  const {title,paragraphs,task,keepsake}=openingStory(state);
  state.preface={title,paragraphs};
  state.storyItems=[
    {id:'commission',type:'quest',...task,source:state.prologue.event,turn:1},
    {id:'past',type:'story',...keepsake,source:state.premise.backgrounds.name,turn:1},
  ];
}
export function restoreFolio(state){state.storyItems??=starter(state);}
function unavailable(state,item){
  if(item.delivered)return '已随委托归档，仍可翻阅抄本。';
  if(item.usedTurn)return '第 '+item.usedTurn+' 回已出示，不能反复用它取信。';
  if(state.world.resolved)return '这桩委托已经结束。';
  if(state.defeated)return '冒险已结束。';
  if(state.combat)return '等交锋结束再找人核实。';
  return '';
}
export function folioView(state){
  return (state.storyItems??starter(state)).map(i=>({...i,blocked:unavailable(state,i)}));
}
export function presentation(state,id,dc) {
  const item=state.storyItems.find(i=>i.id===id);
  if(!item)return {error:'找不到这件物品，请重新查看行囊。'};
  const error=unavailable(state,item);
  if(error)return {error};
  return {input:'出示「'+item.name+'」，请知情人核对来历。',decision:{kind:'check',stat:'cha',present:id,dc}};
}
export function updateFolio(state,action,result,before){
  const {storyItems:items,world:w,prologue:p}=state,turn=state.history.length+1;
  const file=item=>{
    if(items.some(i=>i.id===item.id))return;
    items.push(item);
    result.events.push((item.type==='quest'?'任务物品':'剧情物品')+' · 收入「'+item.name+'」');
  };
  if(action.present){
    const item=items.find(i=>i.id===action.present);
    item.usedTurn=turn;
    item.reaction=result.outcome==='success'?'有人愿意协助核实':'对方有所保留';
    result.events.push('出示 · 「'+item.name+'」 · '+item.reaction);
  }
  if(action.field==='survey'&&result.outcome==='success')file(surveyPage(state.expedition.archives.at(-1),w.resolved||action.detached));
  if(!w.resolved&&p&&result.outcome==='success'){
    if(action.kind==='check'&&p.attempts.first==='success'&&before.first!=='success')
      file({id:'trace',type:'quest',name:'核查笔记 · '+p.event,description:p.clue,source:w.location+' · 现场核查',turn});
    if(action.kind==='check'&&p.attempts.approach==='success'&&before.approach!=='success')
      file({id:'bond',type:'story',name:'旧识访记',description:p.bond+'\n当时的走访记在第 '+turn+' 回。',source:state.premise.backgrounds.name,turn});
  }
  if(action.resolve&&w.resolved&&!before.resolved){
    for(const item of items)if(item.type==='quest'){item.delivered=true;item.deliveredTurn=turn;}
    result.events.push('交付 · 委托材料已归档，抄本留在行囊中');
    file({id:'receipt',type:'story',name:'结案回执',description:'第 '+w.day+' 天，'+w.location+'。随回执一同装订的目录上写着「'+items.filter(i=>i.delivered).map(i=>i.name).join('」「')+'」。',source:state.premise.hooks.name,turn});
  }
}

// Keep the last spoken line even after many offline rounds. Do not send the
// whole preface or replay every camp visit on each subsequent model request.
export function continuity(state,opening,previous){
  const last=state.history.findLast(t=>!t.aside&&(['story','intro'].includes(t.source)||!t.source));
  const {world:w,prologue:p}=state;
  return {
    已展示的序文:opening?state.preface:undefined,
    开场时的取舍:!opening&&state.preface&&p?.phase==='追索中'&&!p?.firstChoice&&!w.resolved?state.preface.paragraphs.at(-1):undefined,
    上段剧情:last?{地点:last.place,起因:last.input,收尾:last.narration.slice(-200),说话人:last.speaker,话音:last.speech}:undefined,
    变化:previous?{原地点:previous.world.location,之前的阶段:previous.world.stage,当前阶段:w.stage,此前局面:previous.prologue?.phase,当前局面:p?.phase}:undefined,
    随身物件:state.storyItems.map(i=>({编号:i.id,名称:i.name,来历:i.source,记载:i.description,出示:i.reaction,去向:i.delivered?'已交存，只留抄本':'在手'})),
  };
}
