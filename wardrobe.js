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

// This is plain text. The app escapes it once when rendering the success notice.
export function equipmentFeedback(item,op) {
  const name='「'+item.name+'」';
  if(op==='release')return '已解除'+name+'的同调，空出 1 个名额。'+
    (item.worn?'装备仍在身上，数值效果未启用。':'装备仍在背包。');
  if(op==='remove')return '已卸下'+name+'。'+
    (item.attuned?'仍占 1 个名额，解除同调才能腾出。':'物品仍在背包，负重不变。');
  const done=op==='attune'?'已同调'+name+'，占 1 个名额。':'已穿戴'+name+'。';
  if(item.active)return done+'效果已计入全身修正。';
  if(!item.worn)return done+'尚未穿戴。'+(item.reason||'穿上后才生效。');
  if(item.attune&&!item.attuned){
    const next=item.blocked.attune?'名额已满，先解除一件的同调。':
      item.potential?.active?'下一步点「同调」启用数值效果。':item.potential?.reason||item.reason;
    return done+'尚未同调，不占名额。'+next+(item.slot==='肩背'?'现在已经能挡雨。':'');
  }
  return done+item.hint;
}

export function wardrobe(state,{html,sign,effectLabels,selectedSlot,bagTab}) {
  const eq=state.equipment;
  const used=eq.attuned.length,limit=eq.attuneLimit,full=used>=limit;
  const bound=eq.attuned.map(id=>eq.items.find(i=>i.id===id)).filter(Boolean);
  const unused=bound.filter(i=>!i.active);
  const locked=state.combat||state.defeated||state.hero.hp<=0;
  const n=v=>v?sign(v):'—';
  const label=key=>html(effectLabels[key]||key)+(['str','dex','con','int','wis','cha'].includes(key)?'检定':'');
  const short=values=>Object.entries(values).filter(([,v])=>v).map(([key,v])=>
    '<span class="'+(v<0?'loss':'gain')+'">'+label(key)+' '+sign(v)+'</span>').join(' ');
  function bondGuide(){
    const slots=Array.from({length:limit},(_,index)=>{
      const piece=bound[index];
      const gem='<i aria-hidden="true">'+icon('spark',17)+'</i>';
      if(!piece)return '<div class="bondSpace empty">'+gem+'<span>空位 '+(index+1)+'</span></div>';
      const status=piece.active?'已生效':!piece.worn?'未穿戴':piece.status;
      return '<button class="bondSpace '+(piece.active?'live':'idle')+'" data-slot="'+piece.slot+'" title="'+
        html('查看'+piece.slot+'的'+piece.name)+'">'+gem+'<span><b>'+html(piece.name)+'</b><small><em>'+piece.slot+' · </em>'+status+'</small></span>›</button>';
    });
    const tip=unused.length?'有 '+unused.length+' 件占用名额但未生效。点上方物品检查原因，或解除同调。':
      full?'名额已满。想换一件，请先解除其中一件的同调。':'可先穿戴，也可先同调。身体部位和同调名额分开计算。';
    return '<section class="bondGuide" aria-label="同调说明"><div class="bondHeading"><strong>同调有什么用？</strong>'+
      '<b>'+(full?'名额已满':'还可同调 '+(limit-used)+' 件')+'</b></div>'+
      '<div>同调让你与魔法装备建立联系。每件占 1 个名额，最多 '+limit+' 件。需要同调的装备必须<b>穿戴并同调</b>才有数值加成。</div>'+
      '<div class="bondSpaces">'+slots.join('')+'</div><div class="'+(unused.length||full?'caution':'bondTip')+'">'+tip+'</div>'+
      '<div class="bondRules"><span><b>卸下</b>保留同调，仍占名额。</span><span><b>解除同调</b>腾出名额，装备不会卸下。</span></div></section>';
  }
  function occupancy(item){
    if(!item.attune)return '<span>无需同调</span>';
    return '<span>'+(item.worn?'已穿戴':'未穿戴')+'</span><span class="'+(item.attuned?'bound':'')+'">'+
      (item.attuned?'已同调 · 占 1 个名额':'尚未同调 · 不占名额')+'</span>';
  }
  function recommend(item){
    if(locked||item.status==='力量不足')return '';
    if(item.attuned&&!item.active&&(item.worn||!item.preview?.active))return '';
    if(item.attune&&!item.attuned){
      if(!item.potential?.active)return '';
      if(item.worn||item.replaces)return 'attune';
    }
    return !item.worn&&!item.conflict?'wear':'';
  }
  function controls(item) {
    const preferred=recommend(item);
    const button=(op,text)=>{
      const blocked=item.blocked[op];
      return '<button class="'+(preferred===op&&!blocked?'gold':'plain')+'" data-item="'+html(item.id)+'" data-op="'+op+'"'+
        (blocked?' data-explain="true" title="'+html(blocked)+'"':'')+'>'+(blocked?'为何不能'+text+'？':text)+'</button>';
    };
    const gear=button(item.worn?'remove':'wear',item.worn?'卸下':item.replaces?'替换':'穿戴');
    if(!item.attune)return gear;
    const bond=button(item.attuned?'release':'attune',item.attuned?'解除同调':'同调');
    const manage=full&&!item.attuned&&!locked&&bagTab!=='attune'?'<button class="plain" data-tab="attune">管理名额</button>':'';
    return (preferred==='attune'?bond+gear:gear+bond)+manage;
  }
  function advice(item,detail=false){
    const lines=[];
    const note=(text,warn=false)=>lines.push('<div class="'+(warn?'caution':'bondTip')+'">'+html(text)+'</div>');
    if(item.replaces&&item.preview){
      const old=eq.items.find(i=>i.id===item.replaces.id);
      note('会换下「'+item.replaces.name+'」'+(old?.attuned?'，它仍占 1 个名额。':'。'),old?.active&&!item.preview.active);
    }
    if(item.status==='力量不足'||item.conflict){
      note(item.reason,true);
      if(item.attune&&!item.attuned&&!item.blocked.attune)note('现在同调会占用 1 个名额，仍无法启用数值效果。',true);
    }
    else if(item.attune&&!item.attuned){
      if(full)note('同调名额已满。先解除一件的同调，卸下不会腾出名额。',true);
      else if(item.potential&&!item.potential.active)note('即使穿戴并同调也不会生效。'+item.potential.reason,true);
      else if(locked)note('穿戴并同调后才有数值效果。');
      else if(item.worn)note('下一步点「同调」，启用这件装备的数值效果。');
      else if(item.replaces)note('建议先同调再替换，避免换上后暂时失去加值。');
      else note('先点「穿戴」，再点「同调」。只做一步不会启用加值。');
      if(item.potential?.disabled.some(name=>name!==item.replaces?.name))
        note('生效后会取代「'+item.potential.disabled.join('、')+'」的效果。',true);
    }else if(!item.worn)note(item.attuned?'名额已占用。'+(item.replaces?'替换':'穿戴')+'后生效，也可解除同调。':'穿戴后生效。');
    else if(item.attuned){
      const next=item.attunePreview?.enabled;
      note('卸下仍占名额。解除同调后'+(next?.length?'由「'+next.join('、')+'」接替。':'装备仍在身上，数值效果停用。'));
    }
    if(item.slot==='肩背')note('穿在肩背就能减少淋雨和湿冷，不受同调或同名冲突影响。');
    if(detail&&item.armor&&item.hint.includes('防具生效时'))note(item.hint.slice(item.hint.indexOf('防具生效时')));
    if(locked&&detail)note(item.blocked[item.worn?'remove':'wear'],true);
    return '<div class="kitAdvice">'+lines.join('')+'</div>';
  }
  function card(item){
    const effects=[item.armor?'替换基础护甲':'',short(item.effects)].filter(Boolean).join(' · ');
    const status=item.active?'已生效':item.status==='力量不足'||item.status==='同名冲突'?item.status:'未生效';
    return '<article class="itemCard'+(item.worn?' worn':'')+'" data-rarity="'+html(item.rarity)+'">'+
      '<div class="itemName"><div class="itemMark">'+slotIcon(item.slot)+'</div><div><h3>'+html(item.name)+'</h3>'+
      '<small>'+item.slot+'　'+item.rarity+'　'+item.weight+' 磅</small></div><b class="'+(item.active?'live':'idle')+'">'+status+'</b></div>'+
      '<div class="bondFlags">'+occupancy(item)+(item.group?'<span>同组 · '+html(item.group)+'</span>':'')+'</div>'+
      '<div class="flavor">'+html(item.description)+'</div>'+
      (effects?'<div class="traits">'+(item.active?'已计入':'生效后')+'　'+effects+'</div>':'')+advice(item)+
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
      '<button class="bondShortcut" data-tab="attune">'+icon('spark',17)+'<span><b>同调名额 '+used+' / '+limit+'</b><small>'+
      (unused.length?unused.length+' 件占用名额但未生效':worn.some(i=>i.attune&&!i.attuned)?'有装备已穿戴，尚未同调':'需要同调的装备，穿戴并同调才有加值')+'</small></span>查看 ›</button>'+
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
    const projection=(title,p,cost=0)=>{
      if(!p)return '';
      const keys=Object.keys(p.delta);
      const same=Object.keys(p.before).filter(key=>!p.delta[key]);
      const slots=item.attune?'<div class="bondCost">同调名额　'+used+' → '+(used+cost)+' / '+limit+
        (cost===1?'　占用 1 个':cost===-1?'　空出 1 个':'　不变')+'</div>':'';
      const impact=title==='穿戴并同调'?'两步预览 · ':title==='同调'&&!item.worn?'只同调，仍在背包 · ':
        title==='解除同调'&&item.worn?'仍穿在身上 · ':'';
      return '<section class="projection"><b>'+title+'后净变化</b>'+slots+
        '<div class="projectedPiece">'+impact+'本件'+(p.active?'生效':'不生效')+'</div>'+
        (keys.length?'<table class="effectTable"><thead><tr><th>全身修正</th><th>当前</th><th>操作后</th><th>差值</th></tr></thead><tbody>'+
        keys.map(k=>'<tr><th>'+label(k)+'</th><td>'+(p.before[k]?n(p.before[k]):'0')+'</td><td>'+(p.after[k]?n(p.after[k]):'0')+'</td><td class="'+(p.delta[k]<0?'loss':'gain')+'">'+n(p.delta[k])+'</td></tr>').join('')+
        '</tbody></table>':'<div class="bondTip">总加值不变</div>')+
        (p.disabled.length?'<div class="loss">失效　'+html(p.disabled.join('、'))+'</div>':'')+
        (p.enabled.length?'<div class="gain">生效　'+html(p.enabled.join('、'))+'</div>':'')+
        (same.length?'<details><summary>未变化的修正</summary>'+same.map(k=>label(k)+' '+n(p.before[k])).join('　')+'</details>':'')+
        (p.reason&&!p.reason.startsWith('未穿戴')?'<small>'+html(p.reason)+'</small>':'')+'</section>';
    };
    return '<div class="compareKit"><div class="versus">'+column('当前 · '+item.slot,current?.name||'空位',current?.status||'未装备',eq,current)+
      column(op+'后',next,!item.preview?'条件不足':item.worn?'未装备':item.preview.active?'生效':'暂不生效',projected,item.worn?null:item)+'</div>'+
      '<div class="bondFlags"><b>'+html(item.name)+'</b>'+occupancy(item)+'</div>'+advice(item,true)+
      (item.preview||item.attunePreview?'<p class="muted">下表列出全身修正，含负重和独立饰品。每种操作均从当前状态单独计算。穿戴不会自动同调。</p>':'')+
      '<div class="plans">'+projection(op,item.preview)+projection(item.attuned?'解除同调':'同调',item.attunePreview,item.attuned?-1:1)+
      (!item.worn?projection('穿戴并同调',item.potential,1):'')+'</div>'+
      '<div class="buttonRow">'+controls(item)+'<button class="plain" data-tab="'+bagTab+'">返回背包</button></div></div>';
  }
  function page(){
    const bonds=bagTab==='attune';
    const items=eq.items.filter(i=>bonds?i.attune:i.slot===selectedSlot)
      .sort((a,b)=>bonds?Number(b.attuned)-Number(a.attuned)||Number(a.active)-Number(b.active)||Number(b.worn)-Number(a.worn):Number(b.worn)-Number(a.worn));
    return (locked?'<p class="warning">'+(state.combat?'战斗中':'倒地后')+'只能查看装备和模拟换装，不能穿脱或改变同调。</p>':'')+
      (bonds?bondGuide():'')+'<div class="kitLayout'+(bonds?' bonds':'')+'">'+(bonds?'':sheet())+
      '<div class="itemList">'+(items.map(card).join('')||'<p class="muted">'+(bonds?'尚无可同调的物品。':'此部位尚无装备。')+'</p>')+'</div></div>'+
      '<details class="gearHelp"><summary>穿戴、同调与负重说明</summary><p>每个部位只能穿一件。独立饰品另计，不占同调名额。换装和同调不消耗时间或模型额度。</p>'+
      '<p>同名或同组装备只取最先穿戴且满足条件的一件。后穿的整件数值效果暂停，仍占用已分配的同调名额。卸下优先件或解除其同调后，下一件符合条件的装备会接替。</p>'+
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
