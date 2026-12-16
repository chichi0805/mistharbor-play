import { dialogueIntent } from './dialogue.js';
import { initEquipment, dropEquipment } from './equipment.js';
import { districts, initialize, environmentAction, locationOf, regionOf } from './conditions.js';
import { illumination } from './effects.js';
import { modifiers, breakdown } from './rules.js';
import { parseIntent } from './intent.js';

const weather = ['浓雾','暴雨','晴夜','微风'];
const terrain = ['湿滑栈桥','高处','狭道','开阔地'];
const gear = ['潮汐护符','鹰眼指环','赤铜徽章','雾行靴','回声吊坠'];
const pick = (list, roll) => list[roll(list.length)-1];
const choose = (name, list, roll) => name === '随机' ? pick(list, roll) : name;
export const groups = ['origins','backgrounds','hooks','twists'];

// Arrival and migration use the same landmark slots. A route path, promised
// meeting, narrative place or player input is never evidence of a visit.
export function exploredLandmarks({world, scene, history = [], premise, expedition}) {
  const saved = Array.isArray(world?.explored);
  const seen = new Set(saved ? world.explored : []);
  const visit = name => seen.add(districts.indexOf(regionOf(name)));
  visit(world?.district ?? scene?.district);
  if (!saved) {
    // Version 1.0 recorded the starting district in the premise and emitted
    // local arrival events. Even older saves lack a trustworthy preset.
    if (world && history[0]?.outcome === 'opening' && !history[0].district) visit(premise?.origins?.district);
    for (const turn of history) {
      visit(turn.district);
      if (turn.district || !Array.isArray(turn.events)) continue;
      for (const event of turn.events) {
        if (typeof event !== 'string' || !event.startsWith('抵达')) continue;
        const pair = event.slice(2).split(' · ');
        if (pair.length === 2 && terrain.includes(pair[1])) visit(pair[0]);
      }
    }
    for (const row of expedition?.archives ?? []) visit(row.location);
  }
  return districts.flatMap((_,i) => seen.has(i) ? [i] : []);
}

// The committed snapshot owns the next random sequence. Retries do not reroll it.
export async function roller(seed = crypto.randomUUID()) {
  const utf8 = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', utf8.encode(seed), { name:'HMAC', hash:'SHA-256' }, false, ['sign']);
  const words = await Promise.all(Array.from({length:64}, async (_, i) => {
    const mac = await crypto.subtle.sign('HMAC', key, utf8.encode(String(i)));
    return new DataView(mac).getUint32(0, true);
  }));
  let index = 0;
  return sides => {
    let word;
    do {
      if (index === words.length) throw new Error('本轮检定次数超出上限，进度未变。');
      word = words[index++];
    } while (word >= Math.floor(2**32/sides)*sides);
    return 1 + word % sides;
  };
}

export function build(config, version, roll, randomize = false) {
  const { hero, rules, start, environment, story } = structuredClone(config);
  const premise = {};
  for (const group of groups) {
    const list = config[group], id = start[group];
    premise[group] = structuredClone(randomize || id === '随机' ? pick(list,roll) : list.find(e=>e.id===id));
  }
  for (const origin of [premise.origins,premise.backgrounds]) {
    hero.stats[origin.stat] = Math.min(30,hero.stats[origin.stat]+1);
  }
  const world = {
    district:premise.origins.district, time:'入夜', steps:0, pressure:0,
    weather:choose(start.weather,weather,roll), terrain:choose(start.terrain,terrain,roll),
    gear:choose(start.gear,gear,roll),
  };
  world.owned = [world.gear];
  world.explored = exploredLandmarks({world});
  const state={ projectVersion:version, premise, environment, story, rules, hero, world, simulation:structuredClone(config.simulation) };
  initEquipment(state,config.equipment);
  const events=initialize(state);
  if(events.length)state.openingEvents=events;
  return state;
}

export function describe(state) {
  const { world:w, hero, rules:r } = state;
  const mods = modifiers(state), dex = Math.floor((hero.stats.dex-10)/2);
  const tier = state.combat?.enemy.tier || w.pressure+1;
  return { light:illumination(w),breakdown:breakdown(state),modifiers:mods, ac:hero.ac+mods.ac, initiative:dex+mods.initiative,
    attack:dex+r.proficiency+mods.attack, damage:dex+mods.damage, dc:r.tiers[tier-1].dc,
    tier, enemyAttack:tier+2+w.pressure, enemy:state.combat?.enemy.name || state.environment.enemies[w.district] };
}

export function travel(text) {
  // A route enquiry may start with the same verb as a departure and have
  // no question mark. Keep questions about a later action separate.
  const first = text.split(/[，,。；;！!\n]|然后|接着|随后/,1)[0];
  if (/[?？吗]|是否|会怎样|的话/.test(text) ||
      /怎么|如何|能否|可否|多久|多远|多少|几分钟|几小时|哪条路|还是|呢$/.test(first)) return;
  return regionOf(text.trim().match(/^(?:(?:我|想|要|打算|决定|直接|先|尝试|现在|再|准备|动身|马上|请|立刻|然后|就)*|\/)(?:前往|去|回到|赶往|走向|进入|返回|登上|探索|转往|走去|来到|奔向|到)(沉钟码头|旧钟楼|守雾灯塔|盐灯街|流沙驿站|赤陶集市|日轮神殿|烽火台)/)?.[1]);
}
export function interpret(state, input) {
  const dialogue=dialogueIntent(input,state.world);
  if(state.combat&&dialogue)return {kind:'unknown'};
  if(dialogue)return {kind:'narrate',dialogue,elapsed:dialogue.minutes??1,wait:['wait','sleep','untilMeeting'].includes(dialogue.mode)};
  const destination = !state.combat && travel(input);
  if (destination) return { kind:'narrate', destination };
  const intent = environmentAction(input,state) || parseIntent(input,!!state.combat);
  const { enemy, tier, dc } = describe(state);
  if (intent.kind === 'engage') return { kind:'engage', enemy, tier };
  if (intent.kind === 'check' || intent.kind === 'stunt') return { ...intent, dc };
  return intent;
}

// Conditions update between encounters. Narrative output is never an input to this function.
export function progress(state, decision, result, roll) {
  if (state.combat || state.defeated) return;
  const { world:w, environment:e } = state;
  const events = result.events;
  if (result.outcome === 'victory' && w.owned.length<gear.length) {
    const item = pick(gear.filter(g => !w.owned.includes(g)),roll);
    w.owned.push(item);
    events.push('战利品 · '+item+' 已放入背包');
  }
  if (result.outcome==='victory') {
    const item=dropEquipment(state,roll);
    if(item)events.push(item);
  }
  const before = w.pressure;
  const talk=decision.kind==='narrate'&&!decision.field&&!decision.destination&&!decision.physical&&!decision.mood&&decision.outdoors===undefined;
  const steps=decision.detached||decision.dialogue?0:decision.field==='camp'?2:decision.wait||talk?0:decision.kind==='rest'?2:decision.kind==='light'?0:1;
  w.steps += steps;
  w.pressure = Math.min(2,Math.floor(w.steps/e.pace));

  if (w.pressure !== before) events.push('潮势升至 '+w.pressure+' · 敌方攻击 +'+w.pressure);
  if (decision.destination && decision.destination!==w.district) {
    w.district=decision.destination;
    w.terrain=pick(terrain,roll);
    w.explored=exploredLandmarks(state);
    events.push('抵达'+locationOf(w)+' · '+w.terrain);
  }
}
