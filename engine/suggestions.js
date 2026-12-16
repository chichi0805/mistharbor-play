import { detached, initCalendar, scheduleView } from './calendar.js';
import { prepareEnvironment } from './conditions.js';
import { planDialogue } from './dialogue.js';
import { expeditionView, planExpedition } from './expedition.js';
import { isAllowed } from './rules.js';
import { folioView, presentation } from './story-items.js';
import { describe, interpret } from './world.js';

// Short names from the visible conversation are quoted as subjects. Never turn
// a sentence from a memory, objective or clue into an executable instruction.
const subject = value => typeof value==='string' && /^[\p{L}\p{N}· ]{2,16}$/u.test(value.trim())
  ? value.trim() : '';
function detail(turn) {
  const words=[turn.clue,turn.speech,turn.narration].join('\n');
  for(const [,phrase] of words.matchAll(/[「“《]([\p{L}\p{N}· ]{2,16})[」”》]/gu)){
    if(!/^(?:你|我|请|快|是否|去|赶往|攻击|迎战|别|不要|谢谢|再见|连同|从没|已经|已付)|[吗呢吧]$/.test(phrase))return subject(phrase);
  }
  const label=subject(turn.clue?.split(/[:：·]/)[0]);
  if(label&&!/[了是在有说着]/.test(label))return label;
  return words.match(/封蜡|指印|手印|脚印|账簿|账本|船票|船名|信封|便条|钥匙|钥孔|印章|刻痕|车辙|油渍|封条|血迹|绳结|敲击声|铃声/)?.[0]??'';
}
function followUp(who,speech,clue) {
  if(speech.includes('还是'))return '问'+who+'两种选择各有什么风险';
  if(/几点|什么时候|多久|来得及|天黑前/.test(speech))return '问'+who+'最迟何时要答复';
  if(clue)return '请'+who+'说说「'+clue+'」和此事的关系';
  if(/愿意|肯不肯|能不能|帮忙/.test(speech))return '先问'+who+'需要我具体做什么';
  return '问'+who+'为什么想知道这个';
}
function normalized(text) {
  return text.normalize('NFKC').toLowerCase().replace(/^\/检定\s+\S+\s+|^\/对话\s*/u,'')
    .replace(/[\s\p{P}]/gu,'').replace(/^(?:我|先|想要|打算|尝试|准备|仔细|再)+/,'')
    .replace(/^(?:调查|查验|细查|检查|查看|观察|看看|细看)(?:一下)?/,'查')
    .replace(/^(?:询问|问问|追问|打听)(?:一下)?/,'问');
}
function intentKey(a,text) {
  // A cup of tea, shelter from rain and a visit to the desk all end indoors,
  // but consume different time and money. The shared side effect is not the action.
  if(a.dialogue)return 'life:'+a.dialogue.mode+':'+(a.dialogue.at??a.elapsed??'');
  if(a.destination)return 'route:'+a.destination;
  if(a.light)return 'light:'+a.light;
  if(a.physical)return 'physical:'+a.physical;
  if(a.present)return 'item:'+a.present;
  if(a.resolve)return 'proof';
  if(a.outdoors!==undefined)return 'out:'+a.outdoors;
  if(['engage','rest','potion'].includes(a.kind))return a.kind;
  return normalized(text);
}

function preview(state,decision,input){
  const copy={...state,scene:{...state.scene},world:{...state.world},dialogue:structuredClone(state.dialogue)};
  // Reading a save from before schedules existed must not amend its original
  // prologue or fail simply because a legacy choice happens to be a farewell.
  if(!copy.dialogue){
    copy.prologue=structuredClone(state.prologue);
    initCalendar(copy);
  }
  return {copy,...planDialogue(copy,decision,input,interpret)};
}

// A plain string stays a plain string in the save and in the model schema.
// Only this planner creates the two optional bindings. Revalidate the actual
// action through its usual handler when a player selects the stored index.
export function suggestionView(state,text,index) {
  const link=state.choiceLinks?.[index];
  const raw=link?.type==='field' ? planExpedition(state,link.key,describe(state).dc).decision
    : link?.type==='present' ? {kind:'check'} : interpret(state,text);
  const a=raw&&preview(state,raw,text).decision;
  const local=a?.field || a?.local || a?.kind==='engage';
  return {text,kind:a?.kind??'narrate',...(local?{local:true}:{})};
}

export function planSuggestions(state,seeds) {
  const choices=[],choiceLinks={};
  if(state.combat||state.defeated||state.hero.hp<=0)return {choices,choiceLinks};
  const {world:w,prologue:p,hero,history}=state;
  const turn=history.at(-1),aside=detached(state),open=!w.resolved&&!aside;
  const since=aside?state.dialogue.since??0:0;
  const nearby=history.slice(Math.max(since,history.length-4)).filter(t=>t.district===w.location&&!!t.aside===aside);
  const recent=new Set(nearby.map(t=>normalized(t.input||'')));
  const previousChoices=new Set((state.choices??[]).filter(t=>typeof t==='string').map(normalized));
  const visible=[turn.narration,turn.speech,turn.clue].join('\n');
  const contact=p?.contact?.split('（')[0];
  const twist=!aside&&turn.source==='story'?state.premise?.twists:null;
  // No hidden material is a source for a hint. Suppress verbatim echoes of an
  // undisclosed twist in model-proposed actions as a further guard.
  const withheld=[twist?.name,twist?.detail].filter(value=>value?.length>=2&&!visible.includes(value));
  const speaker=turn.speech&&subject(turn.speaker?.split(/[（(]/)[0]);
  const cal=scheduleView(state),field=expeditionView(state),dc=describe(state).dc;
  const pool=[];
  function add(text,score,link,seed=false) {
    if(!text||text.length>60||/[\u0000-\u001f]/.test(text))return;
    if(seed&&withheld.some(value=>text.includes(value)))return;
    const norm=normalized(text);
    if(!norm||recent.has(norm))return;
    if((text===p?.first&&p.attempts.first==='success')||(text===p?.approach&&p.attempts.approach==='success'))return;
    const action=link?.type==='field'?planExpedition(state,link.key,dc)
      :link?.type==='present'?presentation(state,link.id,dc):{decision:interpret(state,text),input:text};
    if(action.error||action.decision.dialogue?.mode==='inquire'||(link&&recent.has(normalized(action.input))))return;
    // Dialogue decisions can modify the calendar and scene. Preview them on
    // isolated data so a suggestion cannot make a promise, change light or roll.
    const {copy,...plan}=preview(state,action.decision,action.input);
    if(plan.error)return;
    const a=plan.decision;
    if(!isAllowed(copy,a.kind)||prepareEnvironment(copy,a).error)return;
    if(a.destination===w.district || (a.light==='普通火把'&&w.outdoors&&w.weather==='暴雨'))return;
    if(aside&&(a.present||a.resolve||a.kind==='engage'||(!a.detached&&(seed||text!=='赴约'))))return;
    if(a.kind==='engage'&&turn.source==='combat')return;
    pool.push({text,norm,key:intentKey(a,text),score:a.kind==='engage'?40:score,seed,link});
  }
  function local(key,text,score) {
    add(text,score,{type:'field',key});
  }

  // Seeds remain ordinary text, never descriptors with IDs, costs or dice.
  // An obsolete action, an out-of-combat command, or a made-up prop must not
  // be displayed as a valid transaction.
  for(const text of seeds.slice(0,6)){
    if(/^\/(?:借势|防御|撤离|交涉|战技|观察)(?:\s|$)|^(?:出示|交出|提交物品|读取存档|重新开团|回退一步)/.test(text))continue;
    const broad=/^(?:调查现场|观察四周|看看周围|与附近的人交谈|继续探索|继续交谈)$/u.test(text);
    if(broad&&previousChoices.has(normalized(text)))continue;
    if(aside&&[contact,...(state.storyItems??[]).map(i=>i.name)].some(name=>name&&text.includes(name)))continue;
    add(text,broad?56:90,undefined,true);
  }

  // The local prologue has its own witnessed prop, spoken reply and trick.
  // A quotation there may be a fragment of testimony, not a physical clue.
  const intro=turn.source==='intro';
  const clue=intro?'':detail(turn);
  if(speaker){
    if(!intro){
      if(/[？?]/.test(turn.speech))add(followUp(speaker,turn.speech,clue),91);
      else if(clue)add('向'+speaker+'打听「'+clue+'」的来历',88);
      else add('请'+speaker+'再讲讲刚才的事',76);
    }
    if(!aside&&!pool.some(entry=>entry.key.startsWith('life:defer:')))
      add(cal.deadline?'稍后再谈':'明天再说',intro?85:80);
  }
  if(clue)add('调查「'+clue+'」',86);
  else if(open&&turn.source==='story'&&speaker){
    const previous=nearby.slice(0,-1).reverse().find(t=>t.clue);
    const earlier=previous&&detail(previous);
    if(earlier)add('问'+speaker+'是否听过「'+earlier+'」',82);
  }
  if(open){
    if(w.stage==='可提交证据')add('提交证据',96);
    const onTopic=turn.outcome==='opening'||turn.place===cal.station||turn.input==='继续交谈'||
      speaker&&speaker===contact||p&&[p.first,p.approach].includes(turn.input)||
      [contact,p?.event,p?.clue].some(name=>name&&visible.includes(name));
    if(p&&cal.atStation&&onTopic){
      if(p.attempts.first!=='success')add(p.first,turn.outcome==='opening'||p.phase==='错失先机'?94:74);
      if(p.attempts.approach!=='success')add(p.approach,turn.outcome==='opening'?82:75);
    }
    const held=folioView(state).filter(i=>!i.blocked);
    const named=held.find(i=>visible.includes(i.name));
    const item=named??held.find(i=>i.turn===history.length);
    if(item&&subject(item.name))add('出示「'+item.name+'」',named?92:intro?88:84,{type:'present',id:item.id});
    if(cal.atStation&&cal.present&&turn.source==='life'&&turn.place!==cal.station)add('去信桌看看',80);
  }

  const meeting=cal.mode==='deferred'&&cal.meeting;
  if(meeting?.status==='pending')add('等到约定时间',94);
  if(meeting?.status==='due'&&meeting.place===w.location)add('赴约',98);
  for(const {title,key} of field.routes){
    if(!key.startsWith('route'))continue;
    const due=meeting?.status==='due'&&meeting.place===title;
    if(due||visible.includes(title))local(key,'赶往'+title,due?98:85);
  }
  if(!w.outdoors)local('out','走到室外',73);
  if(w.illumination==='黑暗'){
    if(w.magicTorch)local('magic','点燃魔法火把',89);
    else if(w.torches)local('plain','点燃普通火把',89);
  }
  if(w.physics?.wetness>=1)local('dry','烘干衣物',87);
  if(w.outdoors&&w.weather==='暴雨'&&!w.physics?.sheltered)local('shelter','找背风处',84);
  if((hero.hp<hero.maxHp||w.physics?.fatigue>=40)&&!aside)local('camp','扎营休整',81);
  if(hero.hp*2<=hero.maxHp)add('喝下治疗药水',87);
  if(visible.includes(field.site)&&!speaker)add('向当地人打听「'+field.site+'」',80);
  if(visible.includes(field.site)||turn.source==='field'||turn.source==='combat')
    local('survey','勘记「'+field.site+'」',86);
  if(!field.rations&&w.outdoors)local('forage','搜集口粮',75);
  if(aside||turn.source==='life'){
    if(/邻桌|隔壁桌/.test(visible)&&visible.includes('摸牌'))add('问邻桌玩的是什么牌',89);
    if(visible.includes('酒保'))add('问酒保刚才哼的曲名',89);
    if(cal.workAvailable)add('找份零工',82);
    if(w.outdoors&&hero.gold)add('喝杯茶',81);
    if(!w.outdoors||w.weather!=='暴雨')add('四处走走',76);
    if(w.outdoors&&w.weather==='暴雨')add('进屋避雨',83);
    if(w.minutes>=1200||w.minutes<360)add('睡到明早',72);
  }
  // The more distinct options already present, the stronger the reason for
  // adding another local hint must be. The UI accepts at most seven suggestions per turn.
  const keys=new Set(),phrases=new Set();
  for(const entry of pool.sort((a,b)=>b.score-a.score)){
    if(choices.length>=7)break;
    if(!entry.seed&&entry.score<60+5*choices.length)continue;
    if(keys.has(entry.key)||phrases.has(entry.norm))continue;
    keys.add(entry.key);phrases.add(entry.norm);
    if(entry.link)choiceLinks[choices.length]=entry.link;
    choices.push(entry.text);
  }
  return {choices,choiceLinks};
}
