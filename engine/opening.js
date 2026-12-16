import {absolute,dueAt,clockText} from './calendar.js';
import { hookInfo, backgroundInfo } from '../prologues.js';

// Public selections contain IDs only. Hidden material, attribute gains and slots
// always come from a validated project snapshot. Legacy starts use its defaults.
const columns=['origins','backgrounds','hooks'];
export function openingConfig(config,selection) {
  if(selection===undefined)return config;
  if(!selection||typeof selection!=='object'||Array.isArray(selection)||
      Object.keys(selection).length!==columns.length)return null;
  const start={...config.start};
  for(const field of columns){
    const id=selection[field];
    if(!Object.hasOwn(selection,field)||typeof id!=='string'||
       !(id==='随机'||config[field].some(e=>e.id===id)))return null;
    start[field]=id;
  }
  return {...config,start};
}

// These details are frozen once per campaign. Continuing a game after a
// catalogue update must not silently replace the patron or move the deadline.
export function createPrologue({premise,world}) {
  const entry=hookInfo(premise.hooks);
  return {
    ...entry,...backgroundInfo(premise.backgrounds),event:premise.hooks.name,
    phase:'追索中',route:'',firstChoice:null,trail:[],attempts:{},
    since:{leads:world.leads,trust:world.trust},deadline:entry.deadline,dueAt:absolute(world)+entry.deadline*60,
    secured:world.leads>=3,supported:world.trust>=1,
  };
}
export function prologueView(state){
  const p=state.prologue;
  if(!p)return null;
  const {since, ...publicFacts}=p;
  const due=dueAt(p,state.world),remainingMinutes=p.phase==='追索中'?Math.max(0,due-absolute(state.world)):0;
  return {...publicFacts,dueAt:due,deadlineText:clockText(due),remainingMinutes,remaining:Math.ceil(remainingMinutes/60)};
}

function path(action){
  if(action.detached||action.dialogue||action.wait)return '';
  if(action.destination)return '实地走访';
  if(action.field&&action.field!=='survey')return '';
  if(action.kind==='engage')return '正面迎战';
  if(action.kind==='check')return action.stat==='cha'?'争取人心':'调查取证';

  return '';
}

export function advancePrologue(state,action,input,result,before){
  const {world:w,prologue:p}=state;
  if(!p||p.phase==='已结案')return;
  const outcome=result.outcome,events=result.events;
  const minute=absolute(w),due=dueAt(p,before);
  const marker={step:w.steps,minute,action:input.slice(0,120),outcome,location:w.location};
  const route=path(action);
  if(!p.firstChoice&&route){
    p.firstChoice=marker;p.route=route;
  }
  // Identify a player's chosen lead by the complete locally authored command.
  // Repeating a lead can never award a second story flag.
  const lead=!action.detached&&action.kind==='check'&&(input===p.first?'first':input===p.approach?'approach':null);
  if(lead&&p.attempts[lead]!=='success')p.attempts[lead]=outcome;
  p.secured ||= (!lead && w.leads>before.leads)||p.attempts.first==='success';
  p.supported ||= (!lead && w.trust>before.trust)||p.attempts.approach==='success';
  const old=p.phase;
  const engaged=!action.detached&&((lead&&outcome==='success')||w.leads>before.leads||w.trust>before.trust);
  if(w.resolved)p.phase='已结案';
  else if(engaged&&p.secured&&p.supported&&old==='追索中'&&minute<=due&&minute>absolute(before))p.phase='抢得先机';
  else if(engaged&&p.secured&&p.supported&&old==='错失先机')p.phase='挽回局势';
  else if(minute>=due&&old==='追索中')p.phase='错失先机';
  if(old!==p.phase)events.push('开局事件 · '+p.event+' · '+p.phase);
  if(old!==p.phase||(!action.detached&&(lead||before.leads!==w.leads||before.trust!==w.trust||
    action.destination||['victory','escaped','truce','defeat'].includes(outcome)))){
    p.trail=[...p.trail,{...marker,phase:p.phase}].slice(-5);
  }
}

export function openingBrief(state){
  const p=prologueView(state);
  if(!p)return null;
  return {
    ...p,地点:state.world.location,
    当前约束:{
      追索中:'让玩家知道眼下的风险，按时间和选择推进。可以经由现场或旧识另找办法。',
      抢得先机:'证据和支持及时到位，描述对方愿意听取交涉的原因，委托仍须由规则判定完成。',
      错失先机:'风险已经发生，具体描写一个可挽回的后果。提供另一个可查的切口，不能直接判负。',
      挽回局势:'已有补救，仍要保留错失先机留下的人情或承诺。',
      已结案:'根据首个抉择与关键进展演出余波，让玩家自行决定下一站。'
    }[p.phase],
  };
}
