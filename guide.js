import { icon } from './icons.js';
import { hookInfo, invitation } from './prologues.js';
import { openingTeaser } from './story-library.js';

const labels = { origins:'出生地', backgrounds:'旧日经历', hooks:'开局事件' };
const groups = Object.keys(labels);
const skills = { str:'力量', dex:'敏捷', con:'体质', int:'智力', wis:'感知', cha:'魅力' };
const views = { '沉钟码头':'harbor', '盐灯街':'street', '旧钟楼':'tower', '守雾灯塔':'beacon' };
const desert = { '沉钟码头':'流沙驿站', '盐灯街':'赤陶集市', '旧钟楼':'日轮神殿', '守雾灯塔':'烽火台' };
const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[c]);
const groupTitle = key => `<div class="g-title">
  <h3>${icon({ origins:'pin', backgrounds:'feather', hooks:'book' }[key],18)}${labels[key]}</h3>
  <button data-pick="${key}" data-id="随机" aria-label="随机选择${labels[key]}" class="g-roll">${icon('dice',16)}随机</button>
</div>`;

function selection(config,key) {
  return `<section class="g-group" aria-label="${labels[key]}">
    ${groupTitle(key)}
    <div class="g-mobile" data-copy="${key}"></div>
    <div class="g-grid">${config[key].map(item => `<button class="g-option" data-pick="${key}" data-id="${escape(item.id)}">
      <span>${escape(item.name)}</span><small>${skills[item.stat]}</small>
    </button>`).join('')}</div>
  </section>`;
}

export function setupGuide({ config, state, pages, auth }) {
  const { hero } = config;
  const connect = pages && !auth?.ready;
  const audio = typeof document !== 'undefined' && document.getElementById('audio')?.getAttribute('aria-pressed') === 'true';
  return `<div id="guide" data-step="1" ${groups.map(key => `data-${key}="${escape(config.start[key])}"`).join(' ')}>
    <div class="g-top">
      <div role="group" aria-label="开局步骤" class="g-steps">
        ${['身世','事件','出发'].map((title,i) => `<button data-goto="${i+1}"><span>${i+1}</span>${title}</button>`).join('')}
      </div>
      <button data-cmd="audio" aria-pressed="${audio}" class="g-audio">${icon(audio?'audio':'muted',16)}${audio?'关闭配乐':'开启配乐'}</button>
    </div>
    <div class="g-body">
      <div class="g-preview">
        <div class="g-art">
          <img alt="" src="./art/harbor.png">
          <span class="heroPortraitChip" aria-hidden="true"></span>
          <div><small data-caption></small><strong data-heading></strong></div>
        </div>
        <div class="g-copy" aria-live="polite"></div>
      </div>
      <div class="g-content">
        <div data-part="1">${selection(config,'origins')}${selection(config,'backgrounds')}</div>
        <div data-part="2" hidden>
          ${groupTitle('hooks')}
          <label class="g-search">${icon('search',17)}<input id="hookSearch" type="search" autocomplete="off" placeholder="搜事件、人物或线索" aria-label="搜索开局事件">
            <small data-result-count aria-live="polite"></small>
          </label>
          <div class="g-genres" role="group" aria-label="按题材筛选"></div>
          <div class="g-hooks" aria-label="事件列表"></div>
          <div class="g-empty" hidden>没找到这样的故事。<button data-clear>查看全部事件</button></div>
        </div>
        <div data-part="3" hidden>
          <div class="g-sign">
            <h3>${icon('feather',18)}大家怎么称呼你？</h3>
            <label>角色姓名<input id="heroName" maxlength="24" autocomplete="off" value="${escape(hero.name)}" placeholder="${escape(hero.name)}"></label>
            <label><span>再说说你的过去 <small>选填</small><small data-length>0 / 180</small></span>
              <textarea id="background" maxlength="180" rows="3" placeholder="譬如，上回离家时，你答应过谁什么事？"></textarea>
            </label>
          </div>
          <div class="g-synopsis"></div>
          ${state ? '<div class="g-warning">开始新冒险会覆盖当前进度。要回到原来的冒险，请在第一次行动前点「回退一步」。</div>' : ''}
          <div class="g-auth"><span data-auth>${escape(auth?.message || '正在检查服务…')}</span>
            ${pages ? `<button data-cmd="models" ${connect?'hidden':''}>${icon('settings',15)}模型接入</button>`
              : `<a href="./models">${icon('settings',15)}模型接入</a>`}
          </div>
        </div>
      </div>
    </div>
    <div class="g-bottom">
      <button data-guide-random>${icon('dice',19)}<span>全部随机</span></button>
      <button data-guide-back hidden>${icon('arrow',16)}返回</button>
      <button data-guide-next class="gold">选择事件${icon('arrow',17)}</button>
      <button data-cmd="start" class="gold" hidden>${icon(connect?'settings':'spark',18)}${connect?'连接本地助手':'开始冒险'}</button>
    </div>
  </div>`;
}

function profile(key,item) {
  if (!item) return `<strong>随机${labels[key]}</strong><span>${key === 'origins' ? '掷过骰子，才知道你的故乡在哪儿。' : '开场时再揭晓你从前的经历。'}</span>`;
  return `<strong>${escape(item.name)}<small>擅长${skills[item.stat]}</small></strong><span>${escape(item.detail)}</span>`;
}

function episode(item) {
  if (!item) return '<div>下一次掷骰，决定你先撞上哪桩麻烦。</div>';
  const { contact, stake, first } = hookInfo(item);
  return `<div>${escape(openingTeaser(item))}</div>
    <div><b>${escape(contact)}</b>${escape(stake)}</div>
    <div><b>你可以</b>${escape(first.replace(/^\/检定\s+\S+\s+/,''))}。</div>`;
}

export function guideData() {
  const root = document.getElementById('guide');
  return {
    name: root.querySelector('#heroName').value.trim(),
    background: root.querySelector('#background').value.trim(),
    opening: Object.fromEntries(groups.map(key => [key,root.dataset[key]])),
  };
}

export function bindGuide({ config, preview, cue }) {
  const root = document.getElementById('guide');
  const get = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const current = key => config[key].find(item => item.id === root.dataset[key]);
  const mobile = () => matchMedia('(max-width: 740px)').matches;
  const hooks = config.hooks.map(item => {
    const info = hookInfo(item);
    const genre = info.genre || '奇遇';
    const search = [item.name,item.detail,openingTeaser(item),genre,info.contact,info.clue,info.stake,info.first].join(' ').toLowerCase();
    return { ...item, genre, search };
  });
  let step = 1, genre = '';
  const genres = ['',...new Set(hooks.map(item => item.genre))];
  get('.g-genres').innerHTML = genres.map(value =>
    `<button data-genre="${escape(value)}">${escape(value || '全部')}</button>`).join('');
  get('.g-hooks').innerHTML = hooks.map(item => `<button class="g-hook" data-pick="hooks" data-id="${escape(item.id)}">
    <strong>${escape(item.name)}<small>${escape(item.genre)}</small></strong>
    <span>${escape(item.detail)}</span><span class="g-expanded"></span>
  </button>`).join('');
  const cards = all('.g-hook');
  const selectedHook = () => cards.find(card => card.dataset.id === root.dataset.hooks);
  function filter(reset = false) {
    if (reset) { genre = ''; get('#hookSearch').value = ''; }
    const words = get('#hookSearch').value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    cards.forEach((card,i) => {
      const item = hooks[i];
      card.hidden = (!!genre && item.genre !== genre) || !words.every(word => item.search.includes(word));
      if (!card.hidden) count++;
    });
    for (const button of all('[data-genre]')) button.setAttribute('aria-pressed',button.dataset.genre === genre);
    get('[data-result-count]').textContent = count + ' 则';
    get('.g-empty').hidden = count !== 0;
    get('.g-hooks').scrollTop = 0;
  }
  function title() {
    const origin = current('origins'), hook = current('hooks');
    const arid = config.simulation?.climate === '沙漠边城';
    const district = arid ? desert[origin?.district] : origin?.district;
    const art = arid ? 'desert' : views[origin?.district] || 'harbor';
    const image = get('.g-art img');
    if (image.dataset.art !== art) {
      image.src = './art/' + art + '.png';
      image.dataset.art = art;
    }
    get('[data-caption]').textContent = step === 3 ? config.hero.ancestry + ' · ' + config.hero.role
      : step === 2 ? (hook && hookInfo(hook).genre) || '幕布未起' : config.story.title;
    get('[data-heading]').textContent = step === 3 ? get('#heroName').value.trim() || config.hero.name
      : step === 2 ? hook?.name || '随机事件' : district || '随机出发地';
  }
  function paint() {
    title();
    const hook = current('hooks');
    for (const button of all('[data-pick]')) {
      const selected = button.dataset.id === root.dataset[button.dataset.pick];
      button.setAttribute('aria-pressed',selected);
      if (button.classList.contains('g-hook')) {
        const details = button.querySelector('.g-expanded');
        if (selected) details.innerHTML = episode(hook);
        else if (details.childNodes.length) details.replaceChildren();
      }
    }
    for (const node of all('[data-copy]')) node.innerHTML = profile(node.dataset.copy,current(node.dataset.copy));
    get('.g-copy').innerHTML = step === 1
      ? ['origins','backgrounds'].map(key => `<div>${profile(key,current(key))}</div>`).join('')
      : step === 2 ? episode(hook)
      : groups.map(key => `<button data-goto="${key === 'hooks'?2:1}">
          <small>${labels[key]}</small><strong>${escape(current(key)?.name || '开场揭晓')}</strong>${icon('more',16)}
        </button>`).join('');
    const note = invitation(hook);
    get('.g-synopsis').innerHTML = note
      ? `<strong>${escape(hook.name)} · ${escape(hookInfo(hook).contact.split('（')[0])}</strong>“${escape(note)}”`
      : `<strong>${escape(hook?.name || '未知的遭遇')}</strong>${escape(hook?.detail || '写下名字，第一幕交给骰子。')}`;
    get('.g-copy').scrollTop = 0;
  }
  function changeStep(next, focus = true) {
    step = next;
    root.dataset.step = String(step);
    for (const button of all('.g-steps button')) {
      if (+button.dataset.goto === step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
    for (const panel of all('[data-part]')) panel.hidden = +panel.dataset.part !== step;
    get('[data-guide-back]').hidden = step === 1;
    get('[data-guide-next]').hidden = step === 3;
    get('[data-guide-next]').innerHTML = (step === 1 ? '选择事件' : '写下名字') + icon('arrow',17);
    get('[data-cmd="start"]').hidden = step !== 3;
    paint();
    get('.g-body').scrollTop = get('.g-content').scrollTop = 0;
    if (step === 2 && !mobile()) selectedHook()?.scrollIntoView({ block:'nearest' });
    if (focus) get('.g-steps [aria-current]').focus({ preventScroll:true });
  }
  function update() {
    paint();
    preview?.(guideData().opening);
  }
  root.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button || button.dataset.cmd) return;
    cue?.('click');
    const data = button.dataset;
    if (data.goto) changeStep(+data.goto);
    else if ('guideNext' in data) changeStep(step + 1);
    else if ('guideBack' in data) changeStep(step - 1);
    else if (data.pick) {
      root.dataset[data.pick] = data.id;
      update();
      if (mobile() && data.pick === 'hooks') button.scrollIntoView({ block:'nearest' });
    } else if ('genre' in data) {
      genre = data.genre;
      filter();
    } else if ('clear' in data) {
      filter(true);
      get('#hookSearch').focus();
    } else if ('guideRandom' in data) {
      for (const key of groups) {
        const entries = config[key];
        root.dataset[key] = entries[Math.floor(Math.random()*entries.length)].id;
      }
      filter(true);
      update();
      if (step === 2) selectedHook()?.scrollIntoView({ block:mobile() ? 'center' : 'nearest' });
      else if (mobile()) get('.g-body').scrollTop = 0;
    }
  });
  get('#heroName').addEventListener('input',title);
  get('#background').addEventListener('input',event => {
    get('[data-length]').textContent = event.target.value.length + ' / 180';
  });
  get('#hookSearch').addEventListener('input',() => filter());
  filter();
  changeStep(1,false);
}
