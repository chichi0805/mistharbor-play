function randomInt(min, max) {
  const n = max - min;
  const word = new Uint32Array(1);
  do crypto.getRandomValues(word); while (word[0] >= Math.floor(2**32/n)*n);
  return min + word[0] % n;
}
import {tacticalEffects} from './tactics.js';
import {physicsEffects} from './physics.js';
import { effects } from './effects.js';
import { equipmentEffects } from './equipment.js';

const abilities = { str: '力量', dex: '敏捷', con: '体质', int: '智力', wis: '感知', cha: '魅力' };
const exploration = ['narrate', 'check', 'engage', 'rest', 'potion', 'light'];
const combat = ['attack', 'guard', 'flee', 'parley', 'stunt', 'potion', 'observe', 'light', 'terrain'];
export const defaultRules = {
  tiers: [
    { hp: 11, ac: 11, die: 4, damage: 2, dc: 10 },
    { hp: 17, ac: 13, die: 6, damage: 2, dc: 13 },
    { hp: 24, ac: 15, die: 8, damage: 3, dc: 16 },
  ],
  proficiency: 2, attackDie: 8, guardBonus: 4, stuntDie: 6, guardDie: 4, critical: 20,
  modifiers: {
    '浓雾': -1, '暴雨': -2, '晴夜': 1,
    '湿滑栈桥': -2, '高处': 1, '狭道': 1, '开阔地': 1,
    '潮汐护符': 1, '鹰眼指环': 1, '赤铜徽章': 1, '雾行靴': 2, '回声吊坠': 2,
  },
};

// One server-side table drives both the mechanical effect and its dice-log explanation.
const baseEffects = [
  ['weather', '浓雾', 'attack'],
  ['weather', '暴雨', 'initiative'],
  ['weather', '晴夜', 'initiative'],
  ['terrain', '湿滑栈桥', 'flee'],
  ['terrain', '高处', 'attack'],
  ['terrain', '狭道', 'ac'],
  ['terrain', '开阔地', 'stunt'],
  ['gear', '潮汐护符', 'ac'],
  ['gear', '鹰眼指环', 'attack'],
  ['gear', '赤铜徽章', 'damage'],
  ['gear', '雾行靴', 'flee'],
  ['gear', '回声吊坠', 'parley'],
];
const combatLabels = { attack: '攻击', damage: '伤害', ac: '护甲', initiative: '先攻', stunt: '战技', flee: '逃离', parley: '交涉' };
const labels = { ...combatLabels, ...abilities, check: '检定', heal: '恢复', pressure: '敌方攻击' };

export function breakdown(state) {
  const { world, rules } = state;
  const details = [];
  for (const [field, name, key] of baseEffects) {
    if (field === 'weather' && world?.outdoors === false) continue;
    if (world?.[field] !== name) continue;
    const value = (rules ?? defaultRules).modifiers[name];
    if (value) details.push({ source: name, key, value });
  }
  const phase=!state.dialogue||state.dialogue.mode==='active'?state.prologue?.phase:null;
  if(phase==='抢得先机')details.push({source:phase,key:'parley',value:1});
  if(phase==='错失先机')details.push({source:phase,key:'check',value:-1});
  if ([1, 2].includes(world?.pressure)) {
    details.push({ source: '剧情压力', key: 'pressure', value: world.pressure });
  }
  for (const { source, key, value } of [...effects(state), ...physicsEffects(state), ...equipmentEffects(state)]) {
    if (key !== 'pressure' && Object.hasOwn(labels, key) && Number.isSafeInteger(value) && value !== 0) {
      details.push({ source, key, value });
    }
  }
  details.push(...tacticalEffects(state));
  return details;
}

function worldEffects(state) {
  const details = breakdown(state);
  const bonuses = Object.fromEntries(Object.keys(labels).map(key => [key, 0]));
  for (const { key, value } of details) bonuses[key] += value;
  function sources(...keys) {
    const notes = details.filter(({ key }) => keys.includes(key))
      .map(({ source, key, value }) => `${source}${labels[key]}${value > 0 ? '+' : ''}${value}`);
    return notes.length ? `（${notes.join('、')}）` : '';
  }
  return { bonuses, pressure: bonuses.pressure, sources };
}

export function modifiers(state) {
  const { bonuses } = worldEffects(state);
  return Object.fromEntries(Object.keys(combatLabels).map(key => [key, bonuses[key]]));
}

export function createHero(name = '伊莱恩') {
  return {
    name, ancestry: '半精灵', role: '游侠', level: 3, hp: 28, maxHp: 28, ac: 15,
    stats: { str: 12, dex: 17, con: 14, int: 10, wis: 15, cha: 11 },
    potions: 2, gold: 18,
  };
}

export function isAllowed(state, kind) {
  const { hero, defeated } = state;
  if (defeated || hero.hp <= 0) return false;
  if (!(state.combat ? combat : exploration).includes(kind)) return false;
  if (kind === 'terrain') return !!state.combat?.tactics?.opportunity && !state.combat.tactics.used;
  if (kind === 'potion') return hero.potions > 0 && hero.hp < hero.maxHp;
  if (kind === 'rest') return !hero.rested && hero.hp < hero.maxHp;
  return true;
}

const modifier = score => Math.floor((score - 10) / 2);
const randomRoll = sides => randomInt(1, sides + 1);

// Combat always pauses immediately before the hero's turn.
export function resolveAction(state, decision, roll = randomRoll) {
  const { hero } = state;
  const { kind, stat, dc, enemy: name, tier } = decision ?? {};
  const events = [];
  const result = outcome => ({ events, outcome });
  const invalid = message => ({ events: [message], outcome: 'invalid' });

  if (!isAllowed(state, kind)) return invalid('当前无法执行此动作，未消耗回合。');
  if (kind === 'narrate' || (kind === 'light' && !state.combat)) return result('narrated');
  const rules = state.rules ?? defaultRules;
  if (kind === 'check' || kind === 'stunt') {
    const allowedDC = rules.tiers.some(profile => profile.dc === dc) ||
      defaultRules.tiers.some(profile => profile.dc === dc);
    if (typeof stat !== 'string' || !Object.hasOwn(abilities, stat) || !allowedDC) {
      return invalid('检定属性或难度无效。');
    }
  }

  const { bonuses, pressure, sources } = worldEffects(state);

  function dice(count, sides, bonus, minimum = -Infinity) {
    const faces = Array.from({ length: count }, () => roll(sides));
    const raw = faces.reduce((sum, n) => sum + n, bonus);
    const total = Math.max(minimum, raw);
    const sign = bonus < 0 ? '−' : '+';
    const text = `${count}d${sides}(${faces.join('、')}) ${sign} ${Math.abs(bonus)} = ${raw}${raw < minimum ? `（最低 ${minimum}）` : ''}`;
    return { face: faces[0], total, text };
  }

  const turn = () => `第 ${state.combat.round} 回合 · `;
  function check(ability, difficulty, label = '') {
    const test = dice(1, 20, modifier(hero.stats[ability]) + bonuses[kind] + bonuses[ability]);
    const passed = test.total >= difficulty;
    events.push(`${state.combat ? turn() : ''}${label}${abilities[ability]}检定 · ${test.text} / DC ${difficulty} · ${passed ? '成功' : '失败'}${sources(kind, ability)}`);
    return passed;
  }

  function heal() {
    const rest = kind === 'rest';
    const recovery = dice(2, rest ? 8 : 4, (rest ? modifier(hero.stats.con) : 2) + bonuses.heal, 0);
    const gained = Math.min(hero.maxHp - hero.hp, recovery.total);
    hero.hp += gained;
    if (rest) hero.rested = true;
    else hero.potions--;
    events.push(`${state.combat ? turn() : ''}${rest ? '短休' : '治疗药水'} · ${recovery.text}${sources('heal')} · 恢复 ${gained} HP`);
    return rest ? 'rested' : 'healed';
  }

  function attack(actor, target, ac, bonus, sides, damageBonus) {
    const player = target !== hero;
    const test = dice(1, 20, bonus + (player ? bonuses.attack : pressure));
    const critical = test.face !== 1 && test.face >= rules.critical;
    const hit = critical || (test.face !== 1 && test.total >= ac);
    const source = player ? sources('attack') : sources('pressure', 'ac');
    const prefix = `${turn()}${actor}攻击 · ${test.text} / AC ${ac}${source}`;
    if (!hit) {
      events.push(`${prefix} · 未命中`);
      return false;
    }
    const damage = dice(critical ? 2 : 1, sides, damageBonus + (player ? bonuses.damage : 0), 1);
    target.hp = Math.max(0, target.hp - damage.total);
    events.push(`${prefix} · ${critical ? '重击' : '命中'} · 伤害 ${damage.text}${player ? sources('damage') : ''}`);
    return true;
  }

  function enemyTurn(guarding = false) {
    const { enemy } = state.combat;
    const profile = rules.tiers[enemy.tier - 1];
    const position = kind==='terrain' ? 4 : 0;
    const ac = hero.ac + bonuses.ac + (guarding ? rules.guardBonus : position);
    const hit = attack(enemy.name, hero, ac, enemy.tier + 2, profile.die, profile.damage);
    if (guarding && !hit) damageEnemy('防御反击', 1, rules.guardDie, 2);
  }

  function damageEnemy(label, count, sides, bonus) {
    const { enemy } = state.combat;
    const damage = dice(count, sides, bonus + bonuses.damage, 1);
    enemy.hp = Math.max(0, enemy.hp - damage.total);
    events.push(`${turn()}${label} · 伤害 ${damage.text}${sources('damage')}`);
  }

  function finish(outcome) {
    if (hero.hp === 0) {
      state.defeated = true;
      events.push('你的生命值归零 · 战败');
      outcome = 'defeat';
    } else if (state.combat.enemy.hp === 0) {
      events.push(`${state.combat.enemy.name}生命值归零 · 战斗胜利`);
      outcome = 'victory';
    }
    if (['victory', 'defeat', 'escaped', 'truce'].includes(outcome)) state.combat = null;
    return result(outcome);
  }

  if (kind === 'check') return result(check(stat, dc) ? 'success' : 'failure');
  if (kind === 'engage') {
    if (![1, 2, 3].includes(tier) || typeof name !== 'string' || !name.trim()) {
      return invalid('对手名称或强度无效。');
    }
    const { hp, ac } = rules.tiers[tier - 1];
    const enemy = { name: name.trim(), hp, maxHp: hp, ac, tier };
    const playerRoll = dice(1, 20, modifier(hero.stats.dex) + bonuses.initiative);
    const enemyRoll = dice(1, 20, tier);
    const enemyFirst = enemyRoll.total > playerRoll.total;
    state.combat = { round: 1, enemyFirst, enemy };
    events.push(`先攻 · 你 ${playerRoll.text}${sources('initiative')} / ${enemy.name} ${enemyRoll.text} · ${enemyFirst ? enemy.name : '你'}先手`);
    if (enemyFirst) enemyTurn();
    return finish('engaged');
  }
  if (!state.combat) return result(heal());

  const { enemy, enemyFirst } = state.combat;
  const dex = modifier(hero.stats.dex);
  let outcome;
  switch (kind) {
    case 'terrain':
      events.push(turn()+'借势 · '+state.combat.tactics.opportunity.label+' · 本轮护甲 +4');
      outcome='positioned';
      break;
    case 'light':
    case 'observe':
      events.push(`${turn()}${kind === 'light' ? '整理光源' : '观察环境'} · 本回合不攻击`);
      outcome = 'observed';
      break;
    case 'attack':
      outcome = attack('你', enemy, enemy.ac, dex + rules.proficiency, rules.attackDie, dex) ? 'hit' : 'miss';
      break;
    case 'guard':
      events.push(`${turn()}防御 · AC ${rules.guardBonus >= 0 ? '+' : ''}${rules.guardBonus}，若对手未命中则反击`);
      outcome = 'guarded';
      break;
    case 'potion':
      outcome = heal();
      break;
    case 'stunt': {
      const passed = check(stat, dc, '临机应变 · ');
      if (passed) damageEnemy('临机应变', 2, rules.stuntDie, 3);
      outcome = passed ? 'success' : 'failure';
      break;
    }
    case 'parley':
    case 'flee': {
      const flee = kind === 'flee';
      const passed = check(flee ? 'dex' : 'cha', rules.tiers[enemy.tier - 1].dc, flee ? '撤离 · ' : '交涉 · ');
      if (passed) return finish(flee ? 'escaped' : 'truce');
      outcome = 'failure';
      break;
    }
  }
  if (enemy.hp === 0) return finish('victory');

  // When the enemy has initiative, its response belongs to the following round.
  if (enemyFirst) state.combat.round++;
  enemyTurn(kind === 'guard');
  if (!enemyFirst) state.combat.round++;
  return finish(outcome);
}
