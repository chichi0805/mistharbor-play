// UI only. All actions return to the same local text router as player speech.
const pad=n=>String(n).padStart(2,'0');
const hour=t=>pad(Math.floor(t/60)%24)+':'+pad(t%60);
const stamp=t=>'第 '+(Math.floor(t/1440)+1)+' 天 '+hour(t);
const length=n=>(n>=60?Math.floor(n/60)+' 小时 ':'')+(n%60?n%60+' 分钟':'');
export function turnClock(turn,html){
  if(!Number.isSafeInteger(turn.at))return '';
  const changes=turn.developments??[];
  const reports=changes.map(e=>'<div class="dispatch"><small>'+stamp(e.at)+'　'+html(e.title)+'</small>'+html(e.text)+'</div>').join('');
  return (reports?'<details class="dispatches"'+(changes.some(e=>e.kind==='reminder')?' open':'')+'><summary>'+changes.length+' 条新消息 · 日程</summary>'+reports+'</details>':'')+
    (turn.source==='life'?'<button class="timeTag" data-cmd="agenda">'+stamp(turn.at)+(turn.elapsed?'　经过 '+length(turn.elapsed):'')+' ›</button>':'');
}

export function agendaPage(state,html){
  const {calendar:c,world:w,hero:h}=state;
  const locked=!!state.combat||state.defeated;
  const btn=(say,label=say,disabled=false)=>'<button class="plain" data-time-action="'+html(say)+'"'+(disabled||locked?' disabled':'')+'>'+html(label)+'</button>';
  const current=c.meeting;
  const moment=current?'<div class="dateCard"><b>'+html(current.date)+' · '+(current.status==='pending'?'还有 '+html(current.in):'已到时')+'</b>'+
    '<p>'+html(current.who)+'　·　'+html(current.place)+'</p><div class="buttonRow">'+
    (current.status==='pending'?btn('等到约定时间','等到提醒时刻',current.at-c.now>2880):'')+
    btn('取消约定',current.status==='pending'?'取消提醒':'划掉记录')+'</div></div>':'';
  const timeline=c.log.slice().reverse().map(e=>'<li><small>'+html(e.date)+'</small><b>'+html(e.title)+'</b><div>'+html(e.text)+'</div></li>').join('');
  const light=w.light==='普通火把'?'普通火把还可燃烧 '+w.lightLeft+' 分钟':w.light==='魔法火把'?'魔法火把照明':'未点火把';
  const sheltered=!w.outdoors||w.physics?.sheltered;
  return '<div class="almanac"><div class="clockHead"><div><small>'+html(w.location)+'　·　'+html(w.time)+'　·　'+html(w.weather)+'</small>'+
    '<h3>'+html(c.date)+'</h3></div><span>'+html(c.label)+'</span></div>'+
    (locked?'<p class="warning">当前只能翻阅日程。</p>':'')+
    '<div class="calendarColumns"><div><section><h3>谈话与约定</h3>'+moment+
    '<div class="buttonRow">'+(c.mode==='active'?btn('明天再说')+btn('结束交谈')+(w.resolved?'':btn('拒绝委托')):
    btn('继续交谈','重提原话题')+(c.mode==='deferred'?'':btn('明天再说','记到明天')) )+'</div>'+
    '<p>“明天再说”只留下明早九点的提醒。可以改说“明天下午两点见”。到时由你决定是否再谈。</p></section>'+
    '<section><h3>打发时间</h3><div class="buttonRow">'+btn('等15分钟','一刻钟')+btn('等待一小时','一小时')+btn('睡到明早','睡到明早 07:00')+'</div>'+
    '<div class="timeForm"><label>等到下一个<input id="agendaTarget" type="time" value="09:00" step="60" required></label>'+
    '<button class="plain" data-cmd="until" '+(locked?'disabled':'')+'>开始等待</button></div>'+
    '<p id="waitPreview" aria-live="polite"></p><p>'+html(light)+'。'+(sheltered?'这里可以遮蔽。':'原地睡觉仍会受露天风雨影响。')+'睡眠能缓解疲劳，生命恢复需要休息或扎营。</p></section>'+
    '<section><h3>在附近走走</h3><div class="buttonRow">'+btn('四处走走','逛街 · 20 分')+btn('喝杯茶','喝茶 · 1 金币',h.gold<1)+btn('找份零工','短工 · 赚 2 金币',!c.workAvailable)+'</div>'+
    '<p>短工每人每天一份，07:00 至 18:00 可接，一小时结清。喝茶会进屋，逛街和短工会出门。</p></section></div>'+
    '<div><section><h3>信桌与来访</h3><strong>'+html(c.station)+'</strong><p>'+html(c.contact)+' · '+html(c.office)+'</p><p>09:00–12:00　16:00–19:00<br>'+
    (c.present?'本区正在接洽。':c.ready?'正在接洽，信桌在别处。':'下次开放于 '+html(c.nextOpen))+'</p>'+
    btn('去信桌问问','查看信桌 · 5 分',!c.atStation)+
    (c.deadline?'<p>先机截至 '+html(c.deadline)+'<br>还剩 '+html(c.remaining)+'</p>':'')+
    (c.salvage?'<p>另一路径 · '+html(c.salvage)+'</p>':'')+'</section>'+
    '<section><h3>世界见闻</h3>'+(timeline?'<ol class="timeList">'+timeline+'</ol>':'<p>来信、期限与日常约定将记录在这里。</p>')+'</section></div></div>'+
    '<p class="muted">这里的操作在本地结算。阅读、翻页、关闭游戏都不会消耗游戏时间。一次行动最多跨过 48 小时。</p></div>';
}
export function waitPreview(calendar,target){
  const [h,m]=target.split(':').map(Number);
  if(!Number.isInteger(h)||!Number.isInteger(m)||h>23||m>59)return '';
  const now=calendar.now;
  const delta=(1440+h*60+m-now%1440)%1440||1440;
  const at=now+delta;
  const warnings=[];
  if(calendar.deadline&&at>=calendar.dueAt)warnings.push('将经过先机期限');
  if(calendar.meeting?.status==='pending'&&at>=calendar.meeting.at)warnings.push('将经过提醒时刻');
  return [stamp(at)+'，共 '+length(delta),...warnings].join(' · ');
}
