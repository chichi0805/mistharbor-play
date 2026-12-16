// Narrative evidence only. Never use model-authored notes to resolve an action.
const kinds = new Set(['promise', 'question', 'relationship', 'fact', 'closed']);
const open = kind => kind === 'promise' || kind === 'question';
const clean = s => typeof s === 'string' ? s.trim() : '';
const normalize = s => clean(s).normalize('NFKC').toLowerCase();
const clip = (s, n) => {
  const chars = Array.from(clean(s));
  return chars.length > n ? chars.slice(0, n - 1).join('') + '…' : chars.join('');
};
const field = (s, n) => clean(s) && s.length <= n && !/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ud800-\udfff\ufeff]/u.test(s);
const valid = d => d && typeof d === 'object' && !Array.isArray(d) && kinds.has(d.kind)
  && field(d.subject, 36) && field(d.text, 160) && Number.isSafeInteger(d.ref) && d.ref >= 0;
const key = (ref, subject) => ref + '/' + subject;

// Older saves have no structured notes. Quote explicit statements conservatively,
// keeping speaker and source instead of guessing an outcome from later dialogue.
function legacy(row) {
  const notes = [];
  for (const [source, who] of [[row.speech, row.speaker], [row.input, '冒险者'], [row.clue], [row.narration]]) {
    for (const line of clean(source).split(/[。！？!?\n]/u)) {
      let kind;
      if (/(我答应|我保证|我承诺|我发誓|我许诺|约定好)/.test(line) && !/(不曾|没有|并未|拒绝|别|否认)/.test(line)) kind = 'promise';
      else if (/(下落不明|尚未查明|仍未解开|尚待查证|未解之谜|去向成谜)/.test(line)) kind = 'question';
      if (!kind || notes.some(d => d.kind === kind)) continue;
      const subject = clip(clean(who) || clean(row.place) || '旧记录', 14) + (kind === 'promise' ? '的约定' : '的疑点');
      notes.push({ kind, subject, text:clip(line, 78), ref:0 });
    }
  }
  return notes;
}

function applyRow(index, row, turn) {
  const deltas = row.ledgerDelta === undefined ? legacy(row) : row.ledgerDelta;
  const accepted = [];
  if (!Array.isArray(deltas)) return accepted;
  for (const d of deltas.slice(0, 6)) {
    if (!valid(d) || !['kind', 'subject', 'text', 'ref'].every(k => Object.hasOwn(d, k))
      || Object.keys(d).length !== 4 || d.ref >= turn) continue;
    const { kind, ref } = d;
    const subject = clean(d.subject), text = clean(d.text);
    const id = key(ref || turn, subject);
    const existing = index.get(id);
    if (ref) {
      if (!existing || existing.kind === 'closed' || existing.turn === turn) continue;
      if (kind === 'closed' ? !open(existing.kind) : kind !== existing.kind) continue;
    } else if (kind === 'closed' || existing) continue;
    index.set(id, { kind, subject, text, turn, ref:ref || turn });
    accepted.push({ kind, subject, text, ref });
  }
  return accepted;
}

function readIndex({ history, ledger }, through) {
  const index = new Map();
  if (ledger?.version === 1 && ledger.through === through && Array.isArray(ledger.items)
    && ledger.items.length <= 6 * through && ledger.items.every(d => valid(d) && d.ref > 0
      && Number.isSafeInteger(d.turn) && d.turn >= d.ref && d.turn <= through)) {
    for (const item of ledger.items) index.set(key(item.ref, item.subject), item);
    if (index.size === ledger.items.length) return index;
    index.clear();
  }
  for (let i = 0; i < through; i++) applyRow(index, history[i], i + 1);
  return index;
}

export function updateMemory(state, turn = state.history.at(-1)) {
  const through = state.history.length;
  if (!through || turn !== state.history.at(-1)) throw new Error('请在追加历史记录后更新记忆。');
  const index = readIndex(state, through - 1);
  const accepted = applyRow(index, turn, through);
  if (turn.ledgerDelta !== undefined) turn.ledgerDelta = accepted;
  state.ledger = { version:1, through, items:[...index.values()] };
}

// Preserve Latin names and numbers as whole tokens. Chinese words need no
// platform-specific segmenter, and overlapping grams also match partial names.
function terms(text) {
  const result = new Map();
  const add = term => result.set(term, (result.get(term) || 0) + 1);
  for (const part of normalize(text).match(/\p{Script=Han}+|[a-z0-9]+/gu) || []) {
    if (/^[a-z0-9]/.test(part)) { add(part); continue; }
    const chars = Array.from(part);
    for (let i = 0; i < chars.length; i++) {
      add(chars[i]);
      if (i > 0) add(chars[i - 1] + chars[i]);
      if (i > 1) add(chars[i - 2] + chars[i - 1] + chars[i]);
    }
  }
  return result;
}

function document(row, turn, notes) {
  const speaker = clean(row.speaker);
  const place = clean(row.place) || clean(row.district);
  const title = [place, speaker].filter(Boolean).join(' · ') || '旅途见闻';
  const fragments = [
    ...notes.map(n => (n.kind === 'closed' ? '已结项「' + n.subject + '」' : n.subject) + ' · ' + n.text),
    clean(row.clue), clean(row.speech), clean(row.narration),
    clean(row.input) && '玩家提出「' + clean(row.input) + '」'
  ].filter(Boolean);
  const body = [...new Set(fragments)].join('　');
  const counts = terms(title + ' ' + body);
  const length = [...counts.values()].reduce((sum, n) => sum + n, 0);
  const importance = notes.some(n => open(n.kind)) ? 1 : row.clue || notes.length ? .85
    : ['victory', 'defeat'].includes(row.outcome) ? .7 : speaker ? .4 : .1;
  return { turn, title, speaker, place, body, counts, length, importance };
}

function rank(docs, query, location) {
  const tokens = terms(query);
  const n = docs.length;
  const avg = docs.reduce((sum, d) => sum + d.length, 0) / n || 1;
  const weights = new Map();
  for (const word of tokens.keys()) {
    const df = docs.reduce((count, d) => count + Number(d.counts.has(word)), 0);
    if (!df) continue;
    const scale = Array.from(word).length === 1 && tokens.size > 1 ? .075 : word.length >= 3 ? 1.35 : 1;
    weights.set(word, scale * Math.log(1 + (n - df + .5) / (df + .5)));
  }
  let peak = 1;
  for (const d of docs) {
    const lengthPenalty = 1.2 * (.25 + .75 * d.length / avg);
    const body = normalize(d.body);
    let best = 0;
    d.match = 0;
    for (const [word, weight] of weights) {
      const tf = d.counts.get(word);
      if (!tf) continue;
      d.match += weight * tf * 2.2 / (tf + lengthPenalty);
      if (weight > best && body.includes(word)) { d.focus = word; best = weight; }
    }
    const person = d.speaker && query.includes(normalize(d.speaker));
    const place = d.place && query.includes(normalize(d.place));
    if (person) d.match += 3;
    if (place) d.match += 2;
    d.why = person ? '提到此人' : place ? '提到此地' : d.focus && best > .35 ? '相关词「' + clip(d.focus, 12) + '」'
      : d.importance >= .85 ? '重要线索或约定' : '近期见闻';
    peak = Math.max(peak, d.match);
  }
  for (const d of docs) {
    d.score = .7 * d.match / peak + .15 * Math.exp((d.turn - n) / 15) + .15 * d.importance;
    if (location && location === d.place) d.score += .035;
  }
}

function excerpt(d) {
  const at = d.focus ? normalize(d.body).indexOf(d.focus) : 0;
  if (at < 98) return clip(d.body, 130);
  const prefix = d.body.slice(0, at);
  const from = Math.max(0, Array.from(prefix).length - 38);
  return '…' + clip(Array.from(d.body).slice(from).join(''), 129);
}

function overlap(a, b) {
  let shared = 0;
  for (const word of a.counts.keys()) if (b.counts.has(word)) shared++;
  return shared / (a.counts.size + b.counts.size - shared || 1);
}

function diverse(docs) {
  const pool = docs.filter(d => d.body);
  const selected = [];
  while (pool.length && selected.length < 6) {
    pool.sort((a, b) => b.score - a.score || b.turn - a.turn);
    const top = pool.shift();
    selected.push(top);
    for (let i = pool.length - 1; i >= 0; i--) {
      const other = pool[i], similarity = overlap(other, top);
      if (similarity > .83 || other.body === top.body) pool.splice(i, 1);
      else other.score *= 1 - .45 * similarity - (top.speaker && top.speaker === other.speaker ? .13 : 0);
    }
  }
  return selected.map(d => ({ turn:d.turn, title:clip(d.title, 64), text:excerpt(d), why:d.why }));
}

export function recoverMemory(state, input = '') {
  const result = { recalls:[], threads:[], people:[] };
  const { history } = state;
  if (!history?.length) return result;
  const query = normalize(input);
  const notes = [...readIndex(state, history.length).values()].sort((a, b) => b.turn - a.turn);
  const grouped = new Map();
  for (const note of notes) {
    if (!grouped.has(note.turn)) grouped.set(note.turn, []);
    grouped.get(note.turn).push(note);
  }
  const docs = history.map((row, i) => document(row, i + 1, grouped.get(i + 1) || []));
  rank(docs, query, state.scene?.place);
  const relevant = note => Number(query.includes(normalize(note.subject))) + docs[note.turn - 1].score;
  // Preserve each source in the ledger, but quote repeated notes just once.
  const seen = new Set();
  const active = notes.filter(n => {
    const identity = JSON.stringify([n.kind, n.subject, n.text]);
    if (n.kind === 'closed' || seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
  const latest = ['promise', 'question'].map(k => active.find(n => n.kind === k)).filter(Boolean);
  const others = active.filter(n => !latest.includes(n)).sort((a, b) => relevant(b) - relevant(a));
  const people = new Map();
  for (const d of docs) {
    if (!d.speaker) continue;
    const row = history[d.turn - 1];
    people.set(d.speaker, {name:d.speaker, turn:d.turn, text:clean(row.speech) || d.place});
  }
  for (const n of notes) {
    if (n.kind !== 'relationship' || people.get(n.subject)?.turn > n.turn) continue;
    people.set(n.subject, {name:n.subject, turn:n.turn, text:n.text});
  }
  const personScore = p => Number(query.includes(normalize(p.name))) + docs[p.turn - 1].score;
  const characters = [...people.values()].sort((a, b) => personScore(b) - personScore(a)).slice(0, 5);
  const recalls = diverse(docs);
  // Reserve space for the two most recent open threads and best matches first.
  // Measure the serialized JSON, including escaping and keys, not just prose.
  function add(list, item) {
    if (!item) return;
    list.push(item);
    if (JSON.stringify(result).length >= 3500) list.pop();
  }
  const addThread = n => add(result.threads, { kind:n.kind, subject:n.subject, text:n.text, turn:n.turn, ref:n.ref });
  latest.forEach(addThread);
  for (let i = 0; i < 8; i++) {
    const p = characters[i];
    if (recalls[i]) add(result.recalls, recalls[i]);
    if (p) add(result.people, { name:clip(p.name,40), turn:p.turn, text:clip(p.text,85) });
    if (i + latest.length < 8 && others[i]) addThread(others[i]);
  }
  return result;
}
