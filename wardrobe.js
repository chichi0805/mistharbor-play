import {paperdoll} from './paperdoll.js';
import {icon} from './icons.js';

const slotPaths = {
  头部:'M3 15V6H5V4H8V2H12V4H15V6H17V15H15V18H12V12H8V18H5V15ZM5 9H15M10 4V9',
  肩背:'M8 3H12V5H15V8H16V12H18V16H15V18H12V16H8V18H4V16H2V13H4V8H5V5H8ZM5 6H15M8 9V13H7M12 9V14H13',
  躯干:'M3 3H7V5H13V3H17V7H15V15H13V17H7V15H5V7H3ZM6 5V9H9V11H11V9H14V5M9 14H11',
  腕部:'M5 3H15V6H14V14H15V17H5V14H6V6H5ZM6 6H14M6 14H14M9 9H11V11H9Z',
  双手:'M4 15V12H2V8H4V9H6V4H8V6H9V2H11V5H12V3H14V7H15V5H17V12H15V14H14V18H6V15ZM6 14H14M6 16H14',
  腰部:'M2 6H18V14H2ZM7 5H13V15H7ZM9 8H11V12H9ZM3 10H5M15 10H17',
  足部:'M4 3H13V6H12V12H15V13H17V17H3V14H4V7H3V3ZM4 7H12M4 10H12M3 15H17',
  指环:'M8 6H6V8H4V14H6V16H8V18H12V16H14V14H16V8H14V6H12M6 7V4H8V2H12V4H14V7H12V9H8V7ZM8 4H12',
};
function slotIcon(slot) {
  return '<svg viewBox="0 0 20 20" width="28" height="28" aria-hidden="true"><path d="'+
    slotPaths[slot]+'" fill="currentColor" fill-opacity=".17" stroke="currentColor" stroke-width="1.2"/></svg>';
}

export function wardrobe(state,{html,sign,effectLabels,selectedSlot,bagTab}) {
  const eq=state.equipment;
  const n=v=>v?sign(v):'—';
  const label=key=>html(effectLabels[key]||key);
  const short=values=>Object.entries(values).filter(([,v])=>v).map(([key,v])=>
    '<span class="'+(v<0?'loss':'gain')+'">'+(v<0?'↓':'↑')+label(key)+'</span>').join(' ');
  function controls(item) {
    const button=(op,text,primary=false)=>{
      const blocked=item.blocked[op];
      return '<button class="'+(primary&&!blocked?'gold':'plain')+'" data-item="'+html(item.id)+'" data-op="'+op+'"'+
        (blocked?' data-explain="true" title="'+html(blocked)+'"':'')+'>'+(blocked?'为何不能'+text+'？':text)+'</button>';
    };
    return button(item.worn?'remove':'wear',item.worn?'卸下':item.replaces?'替换':'穿戴',!item.worn)+
      (item.attune?button(item.attuned?'release':'attune',item.attuned?'解除同调':'同调',item.worn&&!item.attuned):'');
  }
  function reason(item,full=false){
    const note=full?item.hint:item.hint.replace(/防具生效时.*/,'');
    const errors=[item.blocked[item.worn?'remove':'wear'],item.attune&&item.blocked[item.attuned?'release':'attune']];
    return [...new Set([note,...errors.filter(e=>e&&!note.includes(e))])].filter(Boolean)
      .map(s=>'<div class="'+(item.active&&s===note?'muted':item.reason||errors.includes(s)?'caution':'muted')+'">'+html(s)+'</div>').join('');
  }
  function card(item){
    return '<article class="itemCard'+(item.worn?' worn':'')+'" data-rarity="'+html(item.rarity)+'">'+
      '<div class="itemName"><div class="itemMark">'+slotIcon(item.slot)+'</div><div><h3>'+html(item.name)+'</h3>'+
      '<small>'+item.slot+'　'+item.rarity+'　'+item.weight+' 磅</small></div><b>'+item.status+'</b></div>'+
      '<div class="flavor">'+html(item.description)+'</div><div class="traits">'+
      [item.armor?'基础护甲替换':'',short(item.effects),html(item.group),item.attuned?'已同调':item.attune?'需同调':''].filter(Boolean).join(' · ')+'</div>'+
      (item.replaces?'<div>将换下「'+html(item.replaces.name)+'」</div>':'')+reason(item)+
      '<div class="buttonRow">'+controls(item)+'<button class="plain" data-compare="'+html(item.id)+'">'+icon('book',15)+'装备对比</button></div></article>';
  }
  function sheet(){
    const worn=eq.items.filter(i=>i.worn),active=worn.filter(i=>i.active);
    const slots=eq.slots.map(slot=>{
      const options=eq.items.filter(i=>i.slot===slot),current=options.find(i=>i.worn);
      const name=current?.name||(options.length?'可选 '+options.length+' 件':'空位');
      return '<button class="slot" data-slot="'+slot+'" aria-pressed="'+(slot===selectedSlot)+'" title="'+html(slot+' · '+name+(current?' · '+current.status:''))+'">'+
        slotIcon(slot)+'<span>'+slot+'<small>'+html(name)+'</small></span>'+
        (current?'<i class="'+(current.active?'active':'dormant')+'"></i>':'')+'</button>';
    });
    const d=state.derived;
    return '<div class="wearPanel"><div class="wearBody"><div class="wearRail">'+slots.slice(0,4).join('')+'</div>'+
      '<div class="dollFrame">'+paperdoll(state.hero,eq,state.world.gear)+'</div><div class="wearRail">'+slots.slice(4).join('')+'</div></div>'+
      '<div class="wearCaption"><strong>'+html(state.hero.name)+'</strong><button data-tab="jewelry">'+icon('spark',15)+html(state.world.gear)+'</button></div>'+
      '<section class="outfit"><div class="between"><b>全身效果</b><small>穿戴 '+worn.length+' / '+eq.slots.length+'　生效 '+active.length+' 件</small></div>'+
      '<div class="signals">'+(short(eq.totals)||'暂无数值修正')+(worn.some(i=>i.slot==='肩背')?' <span>挡雨</span>':'')+'</div>'+
      worn.filter(i=>!i.active).map(i=>'<button class="caution" data-slot="'+i.slot+'">'+html(i.name)+' · '+i.status+' ›</button>').join('')+
      '<details><summary>查看总加值与来源</summary>'+totalTable(eq)+
      '<p>计入人物基础与当前环境后，护甲 '+d.ac+'　先攻 '+sign(d.initiative)+'　攻击 '+sign(d.attack)+'　伤害 '+sign(d.damage)+'</p>'+
      '<button class="plain" data-cmd="rules">详细战斗日志</button></details></section></div>';
  }
  function totalTable(eq) {
    const rows=Object.values(eq.sources);
    const keys=[...new Set(rows.flatMap(Object.keys))];
    return '<table class="effectTable"><thead><tr><th>修正</th><th>装备</th><th>负重</th><th>饰品</th><th>合计</th></tr></thead><tbody>'+
      keys.map(k=>'<tr><th>'+label(k)+'</th>'+[...rows,eq.totals].map(r=>'<td>'+n(r[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function compare(item){
    const current=eq.items.find(i=>i.slot===item.slot&&i.worn);
    const op=item.worn?'卸下':'穿戴',next=item.worn?'空位':item.name;
    // Paint only the projected state. The resolver supplies which effects
    // survive a swap, including conflicts on other slots.
    const projected=item.preview&&{...eq,items:eq.items.map(i=>({...i,
      worn:i.slot===item.slot?!item.worn&&i.id===item.id:i.worn,active:item.preview.activeIds.includes(i.id)}))};
    const profile=i=>i?[i.armor?'护甲 '+i.armor:'',i.minStr?'需力量 '+i.minStr:'',
      ...Object.entries(i.effects).filter(([,v])=>v).map(([k,v])=>label(k)+' '+sign(v)),
      i.attune?'需同调':'',i.weight+' 磅'].filter(Boolean).join(' · '):'';
    const column=(title,name,status,kit,piece)=>'<div><div><small>'+title+'</small><strong>'+html(name)+'</strong>'+html(status)+
      '<small>'+profile(piece)+'</small></div>'+(kit?paperdoll(state.hero,kit,state.world.gear):slotIcon(item.slot))+'</div>';
    const projection=(title,p)=>{
      if(!p)return '';
      const keys=[...new Set([...Object.keys(p.before),...Object.keys(p.after)])];
      return '<section class="projection"><b>'+title+'后净变化</b><table class="effectTable"><thead><tr><th>全身修正</th><th>当前</th><th>操作后</th><th>差值</th></tr></thead><tbody>'+
        keys.map(k=>'<tr><th>'+label(k)+'</th><td>'+n(p.before[k])+'</td><td>'+n(p.after[k])+'</td><td class="'+(p.delta[k]<0?'loss':p.delta[k]>0?'gain':'')+'">'+n(p.delta[k])+'</td></tr>').join('')+
        '</tbody></table>'+(Object.keys(p.delta).length?'':'<p>总加值不变</p>')+
        (p.disabled.length?'<div class="loss">失效　'+html(p.disabled.join('、'))+'</div>':'')+
        (p.enabled.length?'<div class="gain">生效　'+html(p.enabled.join('、'))+'</div>':'')+
        (p.reason?'<small>'+html(p.reason)+'</small>':'')+'</section>';
    };
    return '<div class="compareKit"><div class="versus">'+column('当前 · '+item.slot,current?.name||'空位',current?.status||'未装备',eq,current)+
      column(op+'后',next,!item.preview?'条件不足':item.worn?'未装备':item.preview.active?'生效':'暂不生效',projected,item.worn?null:item)+'</div>'+
      '<p>'+html(item.description)+'</p>'+reason(item,true)+
      (item.preview||item.attunePreview?'<p class="muted">下表列出全身修正，含负重和独立饰品。每种操作均从当前状态单独计算。穿戴不会自动同调。</p>':'')+
      '<div class="plans">'+projection(op,item.preview)+projection(item.attuned?'解除同调':'同调',item.attunePreview)+
      (!item.worn?projection('穿戴并同调',item.potential):'')+'</div>'+
      '<div class="buttonRow">'+controls(item)+'<button class="plain" data-tab="'+bagTab+'">返回背包</button></div></div>';
  }
  function page(){
    const bonds=bagTab==='attune';
    const items=eq.items.filter(i=>bonds?i.attune:i.slot===selectedSlot)
      .sort((a,b)=>bonds?Number(b.attuned)-Number(a.attuned):Number(b.worn)-Number(a.worn));
    return (state.combat||state.defeated?'<p class="warning">目前只能查看装备和模拟换装。</p>':'')+
      (bonds?'<p>'+html(eq.attuneNote)+'</p>':'')+'<div class="kitLayout'+(bonds?' bonds':'')+'">'+(bonds?'':sheet())+
      '<div class="itemList">'+(items.map(card).join('')||'<p class="muted">'+(bonds?'尚无可同调的物品。':'此部位尚无装备。')+'</p>')+'</div></div>'+
      '<details class="gearHelp"><summary>穿戴与负重说明</summary><p>每个部位可穿戴一件，独立饰品另计。同名或同组效果只取最先穿戴的有效物品。换装和同调不消耗时间或模型额度。</p>'+
      '<p>'+html(eq.loadNote)+'</p></details>';
  }
  return {page,compare};
}

export function storyPage(state,html){
  function section(type,label){
    return '<section><h3>'+label+'</h3>'+state.storyItems.filter(i=>i.type===type).map(i=>
      '<article class="itemCard folioEntry"><small>'+html(i.source)+' · '+(i.turn?'第 '+i.turn+' 回':'原有记录')+'</small>'+
      '<h3>'+html(i.name)+'</h3><p>'+html(i.description)+'</p>'+
      (i.usedTurn?'<div>第 '+i.usedTurn+' 回出示 · '+html(i.reaction)+'</div>':'')+
      (i.blocked?'<div class="muted">'+html(i.blocked)+'</div>':'<button class="plain" data-present="'+html(i.id)+'">出示给知情人</button>')+
      '</article>').join('')+'</section>';
  }
  return '<p>翻阅不耗时。出示会推演一回合剧情，需连接模型。每件可出示一次，魅力检定会影响信任，失败也会留下记录。</p>'+
    '<div class="folioGrid">'+section('quest','任务物品 · 结案交存')+section('story','剧情物品 · 长久留存')+'</div>'+
    '<div class="buttonRow"><button class="plain" data-cmd="journal">查看委托与线索</button>'+
    (state.world.stage==='可提交证据'&&!state.combat&&!state.defeated?'<button class="gold" data-cmd="proof">提交证据</button>':'')+'</div>';
}
