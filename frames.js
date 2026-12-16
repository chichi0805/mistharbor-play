// Small metal inlays for the adventure desk and dialog. Each motif has two
// registers: a 72-unit corner and a 36-unit badge. Never render story text as SVG.
const designs={
  tide:{
    palette:['#e6c489','#68e5d2','#1b5059'],
    edge:'M4 64V30Q4 6 30 4H65M10 40Q4 21 26 20C39 19 32 7 25 14Q38 7 49 10M18 16Q12 22 18 31Q13 29 11 25',
    inset:'M5 24Q5 5 24 5Q14 9 14 14Q9 16 5 24ZM30 5Q41 3 49 8Q40 6 35 10Z',
    seal:'M18 3 29 23 18 20ZM15 8 7 23 15 20ZM4 25Q11 21 18 25T32 25M7 29Q12 26 18 29T29 29'
  },
  briar:{
    palette:['#dec787','#a9e7a0','#214f40'],
    edge:'M3 66Q17 51 6 34T23 7Q33 4 39 9T67 4M12 36Q26 24 14 14M16 17Q22 7 32 17M6 48Q7 36 15 31',
    inset:'M6 29Q1 8 24 4Q18 19 6 29ZM14 23Q26 22 15 33Z M28 9Q38 9 47 18Q33 21 28 9ZM8 36Q19 39 11 51Z',
    seal:'M11 31Q25 18 23 8M9 25Q2 8 30 4Q29 29 9 25ZM12 25 26 9M17 20 16 13M20 16 26 16'
  },
  seal:{
    palette:['#efc387','#ff9890','#703440'],
    edge:'M3 63V24L9 18V9H18L24 3H64M8 47V32L17 23L23 23L23 17L32 8H47M12 30V39M30 12H39M9 12 20 23',
    inset:'M6 6H19L24 11 11 24 6 19ZM25 6H54L46 10H31ZM6 25V54L10 46V31Z',
    seal:'M14 22 10 32 17 29 22 32 23 23M28 15a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM18 8 22 15 18 21 14 15Z'
  },
  stars:{
    palette:['#d1cdff','#bb9dfa','#363465'],
    edge:'M3 64V25Q3 6 25 3H64M34 4A30 30 0 0 1 4 34M12 49Q4 31 23 23T49 12M31 10H38M34.5 6V14M8 41H16M12 37V45',
    inset:'M14 2 18 11 28 14 18 17 14 28 10 17 1 14 10 11ZM44 5 47 2 50 5 47 8Z',
    seal:'M17 3Q6 22 29 24A14 14 0 1 1 17 3ZM24 3 26 10 33 12 26 14 24 21 22 14 15 12 22 10Z'
  },
  ember:{
    palette:['#ffc675','#ffa443','#753621'],
    edge:'M3 68V22L22 3H68M9 45V25L25 9H45M18 28 27 19 35 19M19 36V27M12 13 7 8M32 9 39 15M9 32 15 39',
    inset:'M4 22 5 6 22 4ZM13 19 19 13 24 19 19 24ZM31 4 52 4 41 11Z M4 31V52L11 41Z',
    seal:'M18 2V6M18 30V34M2 18H6M30 18H34M7 7 10 10M26 26 29 29M7 29 10 26M26 10 29 7M18 10 26 18 18 26 10 18Z'
  },
  frost:{
    palette:['#c6dfea','#92ddff','#284666'],
    edge:'M4 68V18L18 4H68M9 38V22L22 9H38M5 33 15 19 20 25 33 5M9 46 16 33M46 9 33 16',
    inset:'M7 21 4 8 19 3 16 13ZM23 13 35 9 27 20ZM9 35 13 23 20 27ZM42 4 54 8 42 11Z',
    seal:'M18 3V33M5 10 31 26M5 26 31 10M13 6 18 11 23 6M13 30 18 25 23 30M6 16 12 14 11 8M25 28 24 22 30 20M6 20 12 22 11 28M25 8 24 14 30 16'
  }
};
const stories={
  tide:'空船归港 搁浅的鲸馆 纸船来信 海王的欠单 潮沟竞技会 最后一班渡船 深海孵房',
  briar:'一夜花潮 琥珀候鸟 逆生的果园 银鳞疫信',
  seal:'双份遗嘱 送葬请柬 无声的首演 第十三席',
  stars:'失窃的星座 逃走的房子 月下拍卖 漂浮的集市',
  ember:'灯油封锁 棋盘上的围城 折翼信差',
  frost:'岩下敲门声 雪落盐仓'
};
const themes=new Map(Object.entries(stories).flatMap(([key,list])=>list.split(' ').map(name=>[name,key])));
export function frameTheme(title,climate){
  return themes.get(title)??new Map([['山地','frost'],['密林','briar'],['沙漠边城','ember']]).get(climate)??'tide';
}
export function frameArt(theme,badge=true){
  const {edge,inset,seal}=Object.hasOwn(designs,theme)?designs[theme]:designs.tide;
  const corner='<g stroke-linecap="round" stroke-linejoin="round">'+
    '<path fill="var(--enamel)" stroke="var(--metal)" stroke-width="1" d="'+inset+'"/>'+
    '<path fill="none" stroke="var(--metal)" stroke-width="1.35" d="'+edge+'"/>'+
    '<path fill="var(--gem)" stroke="#17212b" stroke-width=".8" d="M12 7 17 12 12 17 7 12Z"/>'+
    '<path fill="#fff8dc" d="M12 8 12 12 9 12Z"/><path fill="var(--metal)" d="M4 54 7 60 4 69 1 60ZM54 4 60 1 69 4 60 7Z"/></g>';
  return '<div class="inlay" aria-hidden="true">'+[0,1,2,3].map(i=>
    '<svg class="corner c'+i+'" viewBox="0 0 72 72">'+corner+'</svg>').join('')+
    (badge?'<svg class="crest" viewBox="0 0 122 44"><path fill="#0e1b25e6" stroke="var(--metal)" d="M2 1H120L86 8 79 19 61 40 43 19 36 8Z"/>'+
      '<path fill="var(--enamel)" stroke="var(--metal)" d="M41 1 45 18 61 36 77 18 81 1Z"/>'+
      '<path transform="translate(45 -1) scale(.89)" fill="none" stroke="var(--gem)" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" d="'+seal+'"/>'+
      '<path fill="var(--gem)" d="M29 2 34 5 29 8 24 5ZM93 2 98 5 93 8 88 5Z"/></svg>':'')+'</div>';
}

export function adorn(title,climate){
  const theme=frameTheme(title,climate);
  if(document.body.dataset.frame===theme)return;
  document.body.dataset.frame=theme;
  const [metal,gem,enamel]=designs[theme].palette;
  for(const [name,value] of Object.entries({metal,gem,enamel}))document.body.style.setProperty('--'+name,value);
  // Attach to the shared dialog itself. Its scrollable body is replaced every
  // time a submenu opens, while the corners should stay fixed to the rim.
  for(const panel of document.querySelectorAll('.table.panel,.sheet.panel,#modal')){
    panel.querySelector(':scope > .inlay')?.remove();
    panel.insertAdjacentHTML('beforeend',frameArt(theme,panel.classList.contains('table')));
  }
}
