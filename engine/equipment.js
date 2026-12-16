export const slots = ['头部', '肩背', '躯干', '腕部', '双手', '腰部', '足部', '指环'];
export const rarities = ['普通', '非普通', '珍稀', '极珍稀', '传说'];
const chances = [50, 25, 12, 5, 1];
const attuneLimit = 3;
const stats = ['attack', 'damage', 'ac', 'initiative', 'stunt', 'flee', 'parley', 'check',
  'str', 'dex', 'con', 'int', 'wis', 'cha', 'heal'];
// This dedicated slot is accounted for by rules.breakdown, never by equipmentEffects.
// The fallback values also support a preview constructed without a project.
const legacy = {
  潮汐护符:['ac',1], 鹰眼指环:['attack',1], 赤铜徽章:['damage',1],
  雾行靴:['flee',2], 回声吊坠:['parley',2],
};

function item(id, name, slot, rarity, weight, effects, description, extras = {}) {
  return { id, name, slot, rarity, weight, effects, description, attune: false, group: '', armor: 0,
    dexCap: 0, minStr: 0, ...extras };
}

export const equipmentDefaults = {
  items: [
    item('salt-cap', '听盐兜帽', '头部', '普通', 1, { wis: 1 }, '兜帽里缝着一小片能传声的盐晶。'),
    item('moon-dial', '弦月额轮', '头部', '非普通', 1, { initiative: 2 }, '缺口总是指向下一刻升起的月亮。', { group: '先兆' }),
    item('tide-crown', '潮议冠', '头部', '极珍稀', 2, { parley: 2, cha: 1 }, '冠上的七种贝壳各自记得一门港口方言。', { attune: true }),
    item('gull-cloak', '归帆披风', '肩背', '非普通', 1, { flee: 2 }, '披风掠过地面时，脚印会朝反方向延伸。', { attune: true, group: '归帆' }),
    item('mirror-wrap', '镜雾披巾', '肩背', '珍稀', 2, { ac: 1, dex: 1 }, '薄雾裹住身形，在半步之外留下残像。', { attune: true }),
    item('dusk-mantle', '暮色星帷', '肩背', '传说', 3, { ac: 2, check: 2 }, '披帷上每亮起一颗星，便有一位旅人平安到家。', { attune: true }),
    item('reed-coat', '苇羽外衣', '躯干', '普通', 1, {}, '空心芦苇织成的薄衣，保留全部敏捷调整。', { armor: 12, dexCap: 10 }),
    item('shell-coat', '鲛贝鳞衣', '躯干', '非普通', 22, { flee: -1 }, '层层贝片合成一面流动的潮墙。', { armor: 14, dexCap: 2, minStr: 10 }),
    item('stone-coat', '山灵石甲', '躯干', '珍稀', 48, { initiative: -1, con: 1 }, '山灵用岩纹封住身形，护甲不受敏捷影响。', { armor: 18, dexCap: 0, minStr: 15 }),
    item('echo-band', '回澜腕线', '腕部', '非普通', 0, { heal: 1 }, '线上的水珠会沿着脉搏起伏。', { attune: true, group: '回澜' }),
    item('map-cuff', '浮图腕轮', '腕部', '珍稀', 1, { int: 2, stunt: 1 }, '附近的街巷以微光浮现在手腕上。', { attune: true }),
    item('bell-cuff', '未鸣铃环', '腕部', '珍稀', 2, { initiative: 2 }, '铃音总比看得见的动静更早传来。', { group: '先兆' }),
    item('silk-gloves', '织影薄手套', '双手', '非普通', 0, { stunt: 1 }, '手背上有指向最近阴影的银线。', { attune: true }),
    item('cloud-gloves', '挽云手套', '双手', '珍稀', 2, { str: 2, damage: 1 }, '手心凝着一片不会散去的雨云。', { minStr: 11 }),
    item('spark-gloves', '萤群之握', '双手', '极珍稀', 1, { attack: 2, damage: 1 }, '一群萤火在指间描出敌影。', { attune: true }),
    item('rope-belt', '潮结腰带', '腰部', '普通', 1, { con: 1 }, '十二枚绳结各自带着一个月的潮气。'),
    item('ember-belt', '余烬束带', '腰部', '非普通', 3, { damage: 2, ac: -1 }, '每逢激战，束带上的旧炭便会重燃。'),
    item('shell-belt', '白螺环带', '腰部', '珍稀', 4, { heal: 3 }, '环带上的螺壳藏着温暖的泉声。', { attune: true }),
    item('wind-shoes', '风笛短靴', '足部', '普通', 1, { dex: 1 }, '踩在窄处，鞋跟便会吹出一声短笛。'),
    item('wake-shoes', '归帆步履', '足部', '非普通', 2, { flee: 2 }, '每次抬脚，潮水都会把人向岸边托起。', { group: '归帆' }),
    item('star-shoes', '踏星长靴', '足部', '极珍稀', 3, { initiative: 2, stunt: 2 }, '脚下的星点会依次亮出落脚的位置。', { attune: true }),
    item('echo-ring', '回澜尾戒', '指环', '非普通', 0, { heal: 1 }, '戒面藏着一汪浅水，与回澜腕线同源。', { attune: true, group: '回澜' }),
    item('pact-ring', '缄约石戒', '指环', '珍稀', 0, { parley: 1, wis: 1 }, '有人改口时，戒面便浮出一道细纹。'),
    item('dawn-ring', '晨星之约', '指环', '传说', 0, { attack: 2, heal: 2, check: 1 }, '封在琥珀里的晨星从未西沉。', { attune: true }),
  ],
  starting: ['salt-cap', 'gull-cloak', 'reed-coat', 'echo-band', 'silk-gloves', 'rope-belt', 'wind-shoes', 'echo-ring'],
  worn: [], attuned: [],
};

const plain = value => !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
function exact(value, example) {
  return plain(value) && Object.keys(value).length === Object.keys(example).length &&
    Object.keys(example).every(key => Object.hasOwn(value, key));
}
const number = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const text = (s, max) => typeof s === 'string' && s.trim() === s && s.length > 0 && s.length <= max && !s.includes('\0');
export function validateEquipment(config) {
  if (!exact(config, equipmentDefaults) || !Array.isArray(config.items) || !number(config.items.length, 1, 100)) {
    throw new Error('装备目录必须包含 1 到 100 件物品和完整的初始配置。');
  }
  const catalog = new Map();
  for (const entry of config.items) {
    if (!exact(entry, equipmentDefaults.items[0]) || !text(entry.id, 64) || !/^[\p{L}\p{N}_-]+$/u.test(entry.id)) {
      throw new Error('装备字段或标识不正确。');
    }
    if (catalog.has(entry.id)) throw new Error('装备标识重复。');
    if (!text(entry.name, 32) || !text(entry.description, 240) || !(entry.group === '' || text(entry.group, 24))) {
      throw new Error('请检查装备名称、描述和同名效果。');
    }
    if (Object.hasOwn(legacy,entry.name)) throw new Error('该名称已用于独立饰品槽。');
    if (!slots.includes(entry.slot) || !rarities.includes(entry.rarity) || typeof entry.attune !== 'boolean') {
      throw new Error(`${entry.name} 的部位、稀有度或同调设置无效。`);
    }
    if (!number(entry.weight, 0, 200) || !number(entry.minStr, 0, 30) ||
        !number(entry.armor, 0, 30) || !number(entry.dexCap, 0, 10) ||
        (entry.armor > 0 && entry.slot !== '躯干') || (!entry.armor && entry.dexCap)) {
      throw new Error(`${entry.name} 的重量、力量要求或护甲设置无效。只有躯干防具能替换基础护甲。`);
    }
    if (!plain(entry.effects) || Object.entries(entry.effects).some(([key, value]) =>
      !stats.includes(key) || !number(value, -10, 10))) {
      throw new Error(`${entry.name} 的修正项无效，数值须为 -10 到 10 的整数。`);
    }
    catalog.set(entry.id, entry);
  }
  for (const ids of [config.starting, config.worn, config.attuned]) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id => !catalog.has(id))) {
      throw new Error('初始装备标识重复或不存在。');
    }
  }
  if ([...config.worn, ...config.attuned].some(id => !config.starting.includes(id))) {
    throw new Error('穿戴或同调的物品必须在初始背包里。');
  }
  if (new Set(config.worn.map(id => catalog.get(id).slot)).size !== config.worn.length) {
    throw new Error('同一部位不能穿戴多件装备。');
  }
  if (config.attuned.length > attuneLimit || config.attuned.some(id => !catalog.get(id).attune)) {
    throw new Error('只能同调需要同调的物品，最多三件。');
  }
  return config;
}

export function initEquipment(state, config = equipmentDefaults) {
  const { items, starting, worn, attuned } = structuredClone(validateEquipment(config.equipment ?? config));
  state.equipment = { items, owned: starting, worn, attuned };
}

function inventory(state) {
  const { items, owned } = state.equipment;
  const ids = new Set(owned);
  const held = items.filter(entry => ids.has(entry.id));
  const weight = held.reduce((sum, entry) => sum + entry.weight, 0);
  const threshold = state.hero.stats.str * 5;
  const heavyThreshold = threshold * 2, capacity = threshold * 3;
  const tier = Number(weight > threshold) + Number(weight > heavyThreshold) + Number(weight > capacity);
  const burden = ['轻装', '负重', '重负', '超载'][tier];
  const load = { weight, threshold, heavyThreshold, capacity, burden };
  return { held, index: new Map(held.map(entry => [entry.id, entry])), load, tier };
}

function armorValue(hero,entry) {
  const dex = Math.floor((hero.stats.dex - 10) / 2);
  const bonus = entry.dexCap ? Math.min(dex,entry.dexCap) : 0;
  return entry.armor + bonus;
}

function evaluate(state, bag, worn, attuned = state.equipment.attuned) {
  const { hero } = state;
  const rows = [], active = new Set(), conflicts = new Map();
  const names = new Map(), groups = new Map();
  const accessory = state.world?.gear;
  if (accessory) names.set(accessory,{ id:null, name:accessory, slot:'独立饰品' });
  function add(source, key, value) {
    if (value) rows.push({ source, key, value });
  }
  for (const id of worn) {
    const entry = bag.index.get(id);
    if (!entry || entry.minStr > hero.stats.str || (entry.attune && !attuned.includes(id))) continue;
    const byName = names.get(entry.name), byGroup = groups.get(entry.group);
    if (byName || byGroup) {
      conflicts.set(id, [...new Set([byName,byGroup].filter(Boolean))]);
      continue;
    }
    active.add(id);
    names.set(entry.name,entry);
    if (entry.group) groups.set(entry.group,entry);
    if (entry.armor) add(entry.name, 'ac', armorValue(hero,entry) - hero.ac);
    for (const [key, value] of Object.entries(entry.effects)) add(entry.name, key, value);
  }
  const loadStart = rows.length;
  const { tier, load } = bag;
  if (tier) {
    add(load.burden, 'flee', -2 * tier);
    add(load.burden, 'dex', -tier);
    if (tier >= 2) add(load.burden, 'initiative', -tier);
    if (tier === 3) add(load.burden, 'stunt', -3);
  }
  return { rows, active, conflicts, loadStart };
}

export function equipmentEffects(state) {
  return state.equipment ? evaluate(state, inventory(state), state.equipment.worn).rows : [];
}

function toggle(worn, entry, bag) {
  return worn.includes(entry.id) ? worn.filter(id => id !== entry.id)
    : [...worn.filter(id => bag.index.get(id)?.slot !== entry.slot), entry.id];
}

function difference(before, after) {
  const delta = {};
  for (const { key, value } of before) delta[key] = (delta[key] ?? 0) - value;
  for (const { key, value } of after) delta[key] = (delta[key] ?? 0) + value;
  return Object.fromEntries(Object.entries(delta).filter(([, value]) => value !== 0));
}

const summary = entry => entry ? { id:entry.id, name:entry.name, slot:entry.slot } : null;
const operations = { wear:'穿戴', remove:'卸下', attune:'同调', release:'解除同调' };

function accessoryView(state) {
  const name = state.world?.gear;
  if (!Object.hasOwn(legacy,name)) return null;
  const [key,fallback] = legacy[name];
  // A legacy save with a partial modifiers table has no bonus for its missing
  // entries. This follows rules.breakdown's project-or-default selection.
  const value = state.rules ? (state.rules.modifiers?.[name] ?? 0) : fallback;
  return { name, key, value, note:'独立饰品的修正已计入总效果。切换只替换此槽，不占身体部位、同调名额或负重。' };
}

function strengthReason(state,entry) {
  const strength = state.hero.stats.str;
  if (strength >= entry.minStr) return '';
  return `需要力量 ${entry.minStr}，当前力量 ${strength}。请改穿力量要求不超过 ${strength} 的装备，检定加值不计入门槛。`;
}

function lockReason(state) {
  if (state.defeated || state.hero.hp <= 0) return '角色已倒地，无法调整装备。请先回退到可行动的进度或另开冒险。';
  if (state.combat) return '战斗中不能调整装备，请在战斗结束后再试。';
  return '';
}

function attunementNote(bag,attuned) {
  const count = attuned.length;
  if (count < attuneLimit) return `同调已用 ${count}/${attuneLimit}。卸下后仍占名额，解除同调才会腾出位置。`;
  const names = attuned.map(id => bag.index.get(id)?.name).filter(Boolean);
  return `同调已达上限 ${count}/${attuneLimit}。请先解除其中一件的同调（${names.join('、')}）。卸下不会腾出名额。`;
}

// A block prevents the operation. A dormant effect can still be worn or attuned.
function blockedOperations(state,entry,full) {
  const worn = state.equipment.worn.includes(entry.id);
  const attuned = state.equipment.attuned.includes(entry.id);
  const lock = lockReason(state);
  const noBond = entry.attune ? '' : '这件装备无需同调。';
  return {
    wear:lock || (worn ? '该物品已穿戴。' : strengthReason(state,entry)),
    remove:lock || (worn ? '' : '尚未穿戴该物品。'),
    attune:lock || noBond || (attuned ? '这件装备已同调。' : full),
    release:lock || noBond || (attuned ? '' : '这件装备尚未同调。'),
  };
}

function inactiveReason(state,bag,entry,conflicts,attuned) {
  const strength = strengthReason(state,entry);
  if (strength) return strength;
  if (entry.attune && !attuned.includes(entry.id)) {
    if (attuned.length >= attuneLimit) return '尚未同调。' + attunementNote(bag,attuned);
    return `尚未同调。可先穿戴，需同时满足穿戴和同调才会启用修正。当前已用 ${attuned.length}/${attuneLimit} 个名额。`;
  }
  if (!conflicts) return '';
  const owners = conflicts.map(other => other.slot+'「'+other.name+'」').join('、');
  const group = conflicts.some(other => entry.group && other.group === entry.group) ? '「'+entry.group+'」' : '';
  const solution = conflicts.length === 1 && conflicts[0].attune ? '请先卸下该件或解除其同调。' : '请先卸下冲突装备。';
  return `同名效果${group}不叠加，${owners}优先生效。${solution}`;
}

function changeList(a,b,bag) {
  return [...a].filter(id => !b.has(id)).map(id => bag.index.get(id).name);
}

export function equipmentView(state) {
  if (!state.equipment) return null;
  const gear = state.equipment;
  const bag = inventory(state);
  const now = evaluate(state,bag,gear.worn);
  const accessory = accessoryView(state);
  const separate = accessory?.value ? [{key:accessory.key,value:accessory.value}] : [];
  const sources = {
    equipment:difference([],now.rows.slice(0,now.loadStart)),
    burden:difference([],now.rows.slice(now.loadStart)),
    accessory:difference([],separate),
  };
  const totals = difference([],now.rows.concat(separate));
  const attuneNote = attunementNote(bag,gear.attuned);
  const full = gear.attuned.length >= attuneLimit ? attuneNote : '';
  const {weight,capacity,threshold,heavyThreshold,burden} = bag.load;
  const loadNote = `当前${burden}，共 ${weight} 磅。超过 ${threshold} 磅为负重，超过 ${heavyThreshold} 磅为重负，超过 ${capacity} 磅为超载。卸下后物品仍在背包，重量不变。`;
  const items = bag.held.map(entry => {
    const {id} = entry;
    const worn = gear.worn.includes(id), attuned = gear.attuned.includes(id);
    const active = now.active.has(id);
    const blocked = blockedOperations(state,entry,full);
    const nextWorn = toggle(gear.worn,entry,bag);
    const replaced = !worn && gear.worn.find(other => bag.index.get(other)?.slot === entry.slot);
    const strength = strengthReason(state,entry);
    const afterToggle = !worn && strength ? null : evaluate(state,bag,nextWorn);
    const conflicts = (worn ? now : afterToggle)?.conflicts.get(id);
    const reason = inactiveReason(state,bag,entry,conflicts,gear.attuned);
    const status = active ? '已生效' : strength ? '力量不足' : !worn ? (attuned ? '已同调未穿戴' : '未穿戴')
      : conflicts ? '同名冲突' : '待同调';
    let hint = reason || (active ? '已穿戴，物品效果已计入总效果。' : '穿戴后生效。');
    if (attuned && !worn) hint = '已占用同调名额。' + hint;
    if (entry.slot === '肩背' && (!strength || worn)) hint += '穿上即可减少淋雨，不受同调和同名冲突影响。';
    if (entry.armor && !strength) {
      const total = armorValue(state.hero,entry);
      const dex = entry.dexCap ? `敏捷调整上限 ${entry.dexCap}，实际计入 ${total-entry.armor}` : '不计敏捷调整';
      hint += `防具生效时，基础护甲由 ${state.hero.ac} 替换为 ${total}（防具 ${entry.armor}，${dex}）。`;
    }
    function describe(next,ids,bonds) {
      const isWorn = ids.includes(id);
      return {
        activeIds:[...next.active],
        before:totals,
        after:difference([],next.rows.concat(separate)),
        delta:difference(now.rows,next.rows),
        enabled:changeList(next.active,now.active,bag),
        disabled:changeList(now.active,next.active,bag),
        active:next.active.has(id),
        reason:isWorn ? inactiveReason(state,bag,entry,next.conflicts.get(id),bonds)
          : bonds.includes(id) ? '未穿戴，仍占用同调名额。' : '未穿戴。',
      };
    }
    const preview = afterToggle && describe(afterToggle,nextWorn,gear.attuned);
    let attunePreview = null, potential = null;
    if (entry.attune && (attuned || !full)) {
      const bonds = attuned ? gear.attuned.filter(other => other !== id) : [...gear.attuned,id];
      const afterBond = worn ? evaluate(state,bag,gear.worn,bonds) : now;
      attunePreview = describe(afterBond,gear.worn,bonds);
      if (!attuned && !strength) {
        potential = worn ? attunePreview : describe(evaluate(state,bag,nextWorn,bonds),nextWorn,bonds);
      }
    }
    return { ...entry, worn, attuned, active, status, hint, reason, blocked,
      replaces:summary(bag.index.get(replaced)), conflict:summary(conflicts?.[0]),
      delta:preview?.delta ?? null, preview, attunePreview, potential };
  });
  return structuredClone({ items, slots, owned:gear.owned, worn:gear.worn, attuned:gear.attuned,
    ...bag.load, attuneLimit, breakdown:now.rows, totals, sources, accessory, attuneNote, loadNote });
}

export function changeEquipment(state, id, op) {
  const lock = lockReason(state);
  if (lock) throw new Error(lock);
  const gear = state.equipment;
  const bag = inventory(state);
  const entry = bag.index.get(id);
  if (!entry) throw new Error('背包里没有这件装备。');
  if (typeof op !== 'string' || !Object.hasOwn(operations,op)) throw new Error('未知装备操作。');
  const full = gear.attuned.length >= attuneLimit ? attunementNote(bag,gear.attuned) : '';
  const error = blockedOperations(state,entry,full)[op];
  if (error) throw new Error(error);
  if (op === 'wear' || op === 'remove') gear.worn = toggle(gear.worn,entry,bag);
  else gear.attuned = op === 'release' ? gear.attuned.filter(other => other !== id) : [...gear.attuned,id];
  return operations[op]+' · '+entry.name;
}

export function dropEquipment(state, roll) {
  if (!state.equipment) return '';
  const { index, load } = inventory(state);
  const pool = state.equipment.items.filter(entry => !index.has(entry.id) && load.weight + entry.weight <= load.capacity);
  if (!pool.length) return '';
  const chance = entry => chances[rarities.indexOf(entry.rarity)];
  const total = pool.reduce((sum, entry) => sum + chance(entry), 0);
  let ticket = roll(total);
  if (!number(ticket, 1, total)) throw new Error('战利品骰点无效。');
  const entry = pool.find(candidate => (ticket -= chance(candidate)) <= 0);
  state.equipment.owned.push(entry.id);
  return `战利品 · ${entry.name}（${entry.rarity}）已放入背包`;
}
