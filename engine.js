import { advance, instructions, InputError, playerView } from './engine/harness.js';
import { exploredLandmarks } from './engine/world.js';
import { defaults } from './engine/project.js';
import { slots, rarities } from './engine/equipment.js';
import { traits } from './engine/effects.js';

const saveKey = 'mistharbor:game:v1:' + new URL('./', import.meta.url).pathname;
const blank = () => ({ current:null, previous:null });
const conflict = '另一份冒险桌正在行动或进度已更新，请刷新后重试。';
const temporary = '当前浏览器禁止本地存储，进度只在本页保留。';
const damaged = '无法读取本机团档，已保留原数据。请检查浏览器存储后再试。';
const failure = (status, message) => Object.assign(new Error(message), { status });

function browserStorage() {
  try {
    const storage = globalThis.localStorage;
    storage?.getItem(saveKey);
    return storage;
  } catch { return null; }
}

function decode(raw) {
  if (raw === null) return blank();
  const game = JSON.parse(raw);
  for (const state of [game.current, ...(game.previous === null ? [] : [game.previous])]) {
    if (!state?.revision || !state.world || !state.scene || !state.hero?.stats ||
        !state.memory || !Array.isArray(state.history) || !state.history.length || !Array.isArray(state.choices)) {
      throw failure(409, damaged);
    }
    state.world.explored = exploredLandmarks(state);
    playerView(state);
  }
  return game;
}

// Browser storage holds the current and previous game in one atomic item. No service
// configuration, callbacks or raw provider responses are part of either snapshot.
export function createEngine({ model, storage = browserStorage(), locks = globalThis.navigator?.locks } = {}) {
  let game = blank(), serialized = null, busy = false;
  let warning = storage ? '' : temporary;
  const view = () => structuredClone({ state:playerView(game.current), undo:!!game.previous });
  function refresh() {
    if (!storage) return;
    try {
      const raw = storage.getItem(saveKey);
      if (raw !== serialized) {
        game = decode(raw);
        serialized = raw;
      }
      warning = '';
    } catch { warning = damaged; }
  }
  function table() {
    refresh();
    return { ...view(), busy, ...(warning && { storageWarning:warning }) };
  }
  function project() {
    refresh();
    return structuredClone({ version:1, config:structuredClone(defaults), versions:[],
      defaults, instructions, traits, slots, rarities, active:game.current?.projectVersion });
  }

  async function commit(data, signal, report) {
    signal.throwIfAborted();
    refresh();
    if (storage && warning) throw failure(409, warning);
    const { current, previous } = game;
    const original = serialized;
    if (!['start','undo','say','choice','quick','field','present','equip','equipment'].includes(data?.type)) {
      throw failure(400, '未知操作。');
    }
    if(data.type==='start'&&data.local===true&&current)throw failure(400,'快捷开局仅限空白冒险桌。');
    if (data.type==='start' && data.version!==undefined && data.version!==1)throw failure(409,'开局版本已更新，请刷新页面。');
    if (data.revision !== (current?.revision ?? null)) throw failure(409, conflict);
    if (data.type === 'undo' && !previous) throw failure(400, '没有可以回退的行动。');
    if (data.type !== 'start' && !current) throw failure(400, '请先开启冒险。');
    const next = data.type === 'undo'
      ? { current:{ ...previous, revision:crypto.randomUUID() }, previous:null }
      : { current:await advance(data.type === 'start' ? null : current, data, {
          model, signal, report:events => report?.([...events]),
        }), previous:current };
    signal.throwIfAborted();
    if(next.current===current)return view();
    const result = structuredClone({ state:playerView(next.current), undo:!!next.previous });
    if (storage) {
      // Recheck even if a different tab cleared the save while a model was running.
      refresh();
      if (warning || serialized !== original) throw failure(409, warning || conflict);
      const value = JSON.stringify(next);
      try { storage.setItem(saveKey, value); }
      catch { throw failure(507, '本机存储写入失败，请检查可用空间。进度未变。'); }
      serialized = value;
    }
    game = next;
    return result;
  }

  async function turn(data, { signal = new AbortController().signal, report } = {}) {
    if (busy) throw failure(409, conflict);

    busy = true;
    try {
      const request = structuredClone(data);
      if (storage && locks?.request) {
        return await locks.request(saveKey, { ifAvailable:true }, lock => {
          if (!lock) throw failure(409, conflict);
          return commit(request, signal, report);
        });
      }
      return await commit(request, signal, report);
    } catch (error) {
      if (signal.aborted) signal.throwIfAborted();
      if (error?.status) throw error;
      throw failure(error instanceof InputError ? 400 : 502, error?.message || '剧情推演失败。');
    } finally { busy = false; }
  }
  return { table, project, turn };
}
