// No wall clock or save mutations here. "at" is an absolute world minute,
// whereas "minutes" is a positive duration that the engine may advance.
const DAY = 1440;
const limit = 2 * DAY;
const invalid = error => ({mode:'invalid',error});
const badTime = () => invalid('时间无效，请使用 00:00 至 23:59 的时刻，或写明时长。');
const digits = '零一二三四五六七八九';

function numeral(text) {
  if (/^\d+(?:\.\d+)?$/.test(text)) return Number(text);
  const s = text.replaceAll('两','二').replaceAll('〇','零');
  if (/^[零一二三四五六七八九]+$/.test(s)) return Number([...s].map(c=>digits.indexOf(c)).join(''));
  const match = /^(?:([一二三四五六七八九])千零?)?(?:([一二三四五六七八九])百零?)?(?:([一二三四五六七八九]?)十)?([一二三四五六七八九])?$/.exec(s);
  if (!match || !s) return NaN;
  const [,thousands,hundreds,tens,ones] = match;
  const digit = c => digits.indexOf(c || '零');
  return digit(thousands)*1000 + digit(hundreds)*100 + (tens===''?1:digit(tens))*10 + digit(ones);
}

// null is ordinary prose ("等他回来"). NaN is an explicit but malformed time.
function duration(text) {
  if (!text) return null;
  const match = /^(?:([零〇一二两三四五六七八九十百千\d.半]+)天)?(?:([零〇一二两三四五六七八九十百千\d.半]+?)个?(半)?(?:小时|钟头)(半)?)?(?:([零〇一二两三四五六七八九十百千\d.]+)(分钟?|刻钟?))?$/.exec(text);
  if (!match) return /^[+\-负零〇一二两三四五六七八九十百千万\d.半个天小时钟头分刻秒]+$/.test(text) ? NaN : null;
  const [,days,hours,before,after,rest,unit] = match;
  if ((before && after) || ((before || after) && hours==='半')) return NaN;
  const count = s => !s ? 0 : s==='半' ? 0.5 : numeral(s);
  return count(days)*DAY + count(hours)*60 + (before || after ? 30 : 0) + count(rest)*(unit?.startsWith('刻')?15:1);
}

const dayOffsets = {今天:0,今日:0,明天:1,明日:1,次日:1,后天:2,后日:2,大后天:3};
const hours = {
  凌晨:2,拂晓:6,黎明:6,日出:6,天亮:6,清晨:7,早晨:7,早上:7,早:7,上午:9,
  正午:12,中午:12,午后:14,下午:14,日落:18,傍晚:18,黄昏:18,入夜:19,
  晚上:20,晚:20,夜里:22,夜晚:22,夜:22,午夜:0,半夜:0,
};
function clock(text,period) {
  if (!text) return (hours[period] ?? 9)*60;
  const colon = /^(\d{1,2}):(\d{1,2})$/.exec(text);
  const spoken = /^([零〇一二两三四五六七八九十百\d]+)[点时](?:钟|([零〇一二两三四五六七八九十百\d]+)分?|(半|一刻|三刻))?$/.exec(text);
  const parts = colon || spoken;
  if (!parts) return /^[+\-负零〇一二两三四五六七八九十百\d.:点时刻钟分半]+$/.test(text) ? NaN : null;
  let h = numeral(parts[1]);
  const m = parts[3] ? ({半:30,一刻:15,三刻:45})[parts[3]] : numeral(parts[2] || '0');
  if (h>23 || m>59 || !Number.isInteger(m)) return NaN;
  if (h===12 && /^(晚|夜)/.test(period)) h=24;
  else if (/^(午后|下午|傍晚|黄昏|入夜|晚|夜|中午)/.test(period)) {
    if (!h) return NaN;
    if (h<12 && (period!=='中午'||h<6)) h+=12;
  } else if (period && h>12) return NaN;
  else if (h===12 && /^(凌晨|午夜|半夜)/.test(period)) h=0;
  return h*60+m;
}

function moment(text,world) {
  if (/^(?:昨天|昨日|昨晚|前天)/.test(text)) return NaN;
  const normalized = text.replace(/^([今明])(?=[早晚夜])/,'$1天');
  const day = Object.keys(dayOffsets).find(d=>normalized.startsWith(d));
  const daytime = normalized.slice(day?.length || 0);
  const period = Object.keys(hours).find(p=>daytime.startsWith(p));
  const time = clock(daytime.slice(period?.length || 0),period);
  if (time===null || !text) return null;
  const offset = day ? dayOffsets[day] : Number(time<=world.minutes);
  return (world.day-1+offset)*DAY + time;
}

const vague = /^(?:改天|回头|下次|稍后|过会儿?|一会儿?|过几天|有空|以后|晚点儿?|等会儿?|稍晚|日后)$/;
function appointment(text,world) {
  const plan = text.replace(/^(?:这(?:件事|事|个委托|个任务)|关于这件事)/,'');
  const prefix = /^(?:约好|约定|约在|约到|约|改约到|改到|推迟到|延期到)/.exec(plan);
  const when = plan.slice(prefix?.[0].length || 0);
  const suffix = /(?:再(?:来找你|说|谈谈?|聊聊?|商量|讨论|议|联系|决定|见面?|碰面)|见面?|碰面|会面)$/.exec(when);
  if (!prefix && !suffix) return null;
  const target = (suffix ? when.slice(0,-suffix[0].length) : when).replace(/^等到?/,'');
  if (vague.test(target)) return {mode:'defer'};
  if (!target) return null;
  const now = (world.day-1)*DAY+world.minutes;
  const relative = target.endsWith('后') ? duration(target.slice(0,-1)) : null;
  const at = relative===null ? moment(target,world) : now+relative;
  if (at===null) return null;
  if (!Number.isSafeInteger(at)) return badTime();
  if (at<=now) return invalid('约定时刻已经过去，请指定一个未来时刻。');
  return {mode:'defer',at};
}

function conversation(text,world) {
  if (/^(?:取消|撤销|解除|作废)(?:这次|这份|之前的?|原来?的?|明天的?|今日的?|今天的?|当前的?)?(?:约定|约会|预约|会面|见面安排)$/.test(text)) return {mode:'cancel'};
  if (/^(?:明确)?(?:拒绝(?:接受)?|谢绝|婉拒|回绝|不接|不接受|拒不接受|不想(?:做|接|接受|参与))(?:这|那)?(?:个|份|项|桩|次)?(?:委托|任务|差事|活儿?)了?$/.test(text) ||
      /^这(?:个|份|项|桩)?(?:委托|任务|差事|活儿?)我?不接了?$/.test(text)) return {mode:'decline'};
  if (/^(?:(?:今天|今日)?(?:先|就)?到这里?|不(?:谈|聊|说)这个(?:话题)?|换(?:个|一个)话题)了?$/.test(text)) return {mode:'end'};
  if (/^(?:(?:结束|中止|停止)(?:这次|本次|当前的?)?(?:交谈|对话|谈话|聊天)|告辞|道别|告别|再见|再会|就?(?:谈|聊|说)到这里|不聊)了?$/.test(text)) return {mode:'end'};
  if (/^(?:(?:重新|继续|恢复|接着)(?:上次的?|刚才的?|之前的?)?(?:接洽|交谈|对话|谈话|谈谈?|聊聊?|话题|讨论|联系)|(?:前去|去|回去)?赴约|如约前往|按约定见面|(?:可以)?(?:谈谈?|聊聊?)了)$/.test(text)) return {mode:'resume'};
  return appointment(text,world);
}

function elapsed(text,world) {
  if (/^(?:等待|等候)$/.test(text)) return {mode:'wait',minutes:60};
  const action = /^(等待|等候|等|快进|(?:回去|去)?睡(?:眠|觉|一觉)?|发呆|闲逛|静坐)(到|至)?(.*)$/.exec(text);
  if (!action) return null;
  const [,verb,to,argument] = action;
  const mode = verb.includes('睡') ? 'sleep' : /发呆|闲逛|静坐/.test(verb) ? 'idle' : 'wait';
  if (mode==='idle' && !to && /^(?:一会儿?|片刻|一下)?$/.test(argument)) return {mode,minutes:10};
  if (mode==='sleep' && !to && !argument) return {mode,minutes:480};
  if (!argument) return to ? badTime() : null;
  const value = to ? moment(argument,world) : duration(argument);
  if (value===null) return null;
  const minutes = to ? value-((world.day-1)*DAY+world.minutes) : value;
  if (!Number.isSafeInteger(minutes)) return badTime();
  if (minutes<=0) return invalid('请指定未来的时刻或至少 1 分钟的时长。');
  if (minutes>limit) return invalid('单次最多推进 48 小时。');
  return {mode,minutes};
}

const query = /^(?:(?:查看|查查|查询|看看|检查|打开)?(?:我(?:的)?|当前的?|今天的?|今日的?|接下来的?)?(?:日程(?:表|安排)?|约定|预约|行程表)|我?(?:今天)?(?:有(?:什么|哪些)|还有哪些)(?:日程|约定)|(?:下次见面|约定时间)(?:是)?(?:什么时候|几点))$/;
const hypothetical = /(?:[?？]|能否|可否|是否|该不该|能不能|要不要|如果|假如|假设|倘若|万一|要是|除非|若是|^若|的话|为什么|如何|怎么|还是|吗$|呢$)/;
const quoted = /[“”‘’「」『』"']/;
const preface = /^(?:我(?:们)?|咱们?|那就|现在|直接|先|就|想要|想|要|打算|决定|准备|选择|请|马上|立刻)+/;
const speech = /^我(?:就|直接|先|轻声)?(?:(?:对|跟|向)[^不没别问说，,。；;：:\n]{1,10}?)?(?:说道?|答道?|回答|回复)\s*[:：,，]?\s*/;
const waitForMeeting = /^(?:等到|等待到?|等候到?|快进到)(?:约定的?(?:时间|时刻)|下一?次见面|下一?次会面)$/;
const closers = new Map([['“','”'],['‘','’'],['「','」'],['『','』'],['"','"'],["'","'"]]);
const separator = /[,，。!！;；、\n]+|然后|接着(?=我)|随后/;

// Only the player's direct speech can create a promise. Text inside a
// quotation (or /对话) must never become a second physical action.
function clauses(raw) {
  const slash = /^[\/／]/.test(raw);
  const say = /^[\/／]对话\s*[:：,，]?\s*/.exec(raw);
  const speaker = slash ? null : speech.exec(raw);
  const spoken = Boolean(say || speaker);
  let line = raw.slice(say?.[0].length || speaker?.[0].length || Number(slash)).trim();
  if (say && hypothetical.test(line)) return null;
  const closer = spoken && closers.get(line[0]);
  let outside = '';
  if (closer) {
    const end = line.indexOf(closer,1);
    if (end===-1) return null;
    const after = line.slice(end+1).trim();
    const join = separator.exec(after);
    if (after && join?.index!==0) return null;
    outside = after.slice(join?.[0].length || 0).trim();
    line = line.slice(1,end).trim();
    if (quoted.test(line) || hypothetical.test(line)) return null;
  }
  line = line.replace(/^(?:然后|接着(?=我)|随后|算了)[，,。]?\s*/,'');
  const split = separator.exec(line);
  const head = (split?line.slice(0,split.index):line).normalize('NFKC').replace(/\s/g,'').replace(/[.。!]+$/,'');
  const tail = split?line.slice(split.index+split[0].length).trim():'';
  if (!head || quoted.test(head)) return null;
  return {head,spoken,tail:say?'':closer?outside:tail};
}

// Split before normalization. Keep any second action verbatim for the existing
// router, which owns movement, dice checks and combat.
export function parseDialogue(text,world) {
  if (typeof text!=='string' || !text.trim()) return null;
  const input = clauses(text.trim());
  if (!input) return null;
  const {head,tail,spoken} = input;
  const verb = head.replace(preface,'').replace(/[吧啦]$/,'');
  if (!spoken && !tail && query.test(verb.replace(/\?$/,''))) return {mode:'inquire'};
  if (hypothetical.test(head) || /^(?:可以吗?|好吗?|行吗?|要不要|还是|如何|怎么样|对吗|对吧|如果|假如|的话)[?？。!！]?$/.test(tail)) return null;
  if (waitForMeeting.test(verb)) return spoken || tail ? null : {mode:'untilMeeting'};
  const plan = conversation(verb,world);
  if (plan) {
    if (tail && ['defer','decline','end'].includes(plan.mode) &&
        !quoted.test(tail) && !hypothetical.test(tail) && !/不|没|别|禁止|避免|拒绝|并非|无意/.test(tail)) return {...plan,tail};
    return plan;
  }
  if (spoken || tail) return null;
  return elapsed(verb,world);
}
