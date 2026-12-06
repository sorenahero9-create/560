const SFX = (() => {
  let ctx = null, on = true;
  const play = (freq, dur, type='triangle') => {
    if (!on) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.07, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch {}
  };
  return {
    toggle: () => (on = !on),
    click: () => play(500, 0.045),
    win: () => { play(660, 0.08); setTimeout(() => play(880, 0.13), 75); },
    bad: () => play(185, 0.16, 'sawtooth')
  };
})();

let toastTimer = null;
window.showToast = msg => {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
};

// Crisp Minimal SVG Icon Set
const ICONS = {
  wheel: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M21 12h-6.5M12 21v-6.5M3 12h6.5"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="M3 18h18l-2-10-4.5 4L12 6l-2.5 6L5 8l-2 10z"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="12" cy="12" r="1"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>',
  card: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 9l2.5 3-2.5 3-2.5-3z"/></svg>',
  car: '<svg viewBox="0 0 24 24"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/></svg>',
  users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><circle cx="16" cy="9" r="2.5"/><path d="M3 19c0-3 2.5-5 6-5s6 2 6 5M15 14.5c2.5.4 5 2 5 4.5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="1.5"/><circle cx="18" cy="6" r="1.5"/><circle cx="6" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/><path d="M7.5 6h9M6 7.5v9"/></svg>'
};

const CATALOG = [
  { id:'pong', cat:'دو نفره', mp:true, ico:'bolt', tone:'multi', title:'ایرهاکی دو نفره', sub:'هم‌زمان روی یک صفحه لمسی یا با ربات', fn: GAMES_MULTI.pong },
  { id:'dots', cat:'دو نفره', mp:true, ico:'dots', tone:'multi', title:'نقطه‌بازی', sub:'بازی کاغذی اصیل ایرانی (دو نفره یا ربات)', fn: GAMES_MULTI.dots },
  { id:'connect4', cat:'دو نفره', mp:true, ico:'grid', tone:'multi', title:'چهارمهره', sub:'رقابت فکری دو نفره یا با هوش مصنوعی', fn: GAMES_MULTI.connect4 },
  { id:'tug', cat:'دو نفره', mp:true, ico:'users', tone:'multi', title:'طناب‌کشی دو نفره', sub:'نبرد سرعتی هم‌زمان بالا و پایین گوشی', fn: GAMES_MULTI.tug },
  { id:'reflex', cat:'دو نفره', mp:true, ico:'target', tone:'multi', title:'دوئل واکنش', sub:'رقابت دو نفره سرعت عکس‌العمل', fn: GAMES_MULTI.reflex },
  { id:'dooz', cat:'دو نفره', mp:true, ico:'grid', tone:'multi', title:'دوز هوشمند', sub:'دو نفره یا ربات از آسان تا شکست‌ناپذیر', fn: GAMES_MULTI.dooz },

  { id:'amirza', cat:'ایرانی', ico:'wheel', tone:'teal', title:'آمیرزا', sub:'چرخ حروف دایره‌ای و واژه‌سازی اصیل', fn: GAMES_IR.amirza },
  { id:'quiz', cat:'ایرانی', ico:'crown', tone:'gold', title:'کوییز آو کینگز', sub:'مسابقه اطلاعات عمومی با ۳ کمک و زمان‌سنج', fn: GAMES_IR.quiz },
  { id:'mench', cat:'ایرانی', mp:true, ico:'dice', tone:'teal', title:'منچ ایرانی', sub:'تخته کامل منچ (دو نفره یا با ربات)', fn: GAMES_IR.mench },
  { id:'marpelle', cat:'ایرانی', mp:true, ico:'dice', tone:'teal', title:'مار و پله', sub:'تخته ۱۰۰ خانه‌ای (دو نفره یا با ربات)', fn: GAMES_IR.marpelle },
  { id:'hokm', cat:'ایرانی', ico:'card', tone:'gold', title:'حکم', sub:'بازی ورق اصیل ایرانی با ربات هوشمند', fn: GAMES_IR.hokm },
  { id:'daberna', cat:'ایرانی', ico:'grid', tone:'teal', title:'دبرنا', sub:'کارت ۳ در ۹ ایرانی و کشیدن مهره از کیسه', fn: GAMES_IR.daberna },
  { id:'dandeh', cat:'ایرانی', ico:'car', tone:'gold', title:'دنده دو', sub:'رانندگی پرسرعت در بزرگراه با نیترو', fn: GAMES_IR.dandeh },
  { id:'babapaz', cat:'ایرانی', ico:'bolt', tone:'gold', title:'باباپز', sub:'مدیریت آشپزخانه ایرانی و سرو سریع', fn: GAMES_IR.babapaz },
  { id:'gol', cat:'ایرانی', ico:'target', tone:'teal', title:'گل یا پوچ', sub:'جابه‌جایی دست‌ها و حدس جای گل', fn: GAMES_IR.gol },
  { id:'esm', cat:'ایرانی', ico:'card', tone:'teal', title:'اسم فامیل', sub:'برگه کاغذی کامل با تایمر ۶۰ ثانیه‌ای', fn: GAMES_IR.esm },
  { id:'party', cat:'ایرانی', mp:true, ico:'users', tone:'multi', title:'ادابازی، مافیا و جاسوس', sub:'مجموعه کامل دورهمی‌های خانوادگی', fn: GAMES_IR.party },

  { id:'snake', cat:'جهانی', ico:'play', tone:'teal', title:'ماربازی کلاسیک', sub:'کلید صلیبی استاندارد، سوایپ و کیبورد', fn: GAMES_WORLD.snake },
  { id:'tetris', cat:'جهانی', ico:'grid', tone:'teal', title:'تتریس', sub:'نمایش سایه فرود، چرخش و سقوط سریع', fn: GAMES_WORLD.tetris },
  { id:'g2048', cat:'جهانی', ico:'grid', tone:'gold', title:'بازی ۲۰۴۸', sub:'ترکیب کاشی‌ها با سوایپ و کلید جهت‌دار', fn: GAMES_WORLD.g2048 },
  { id:'mines', cat:'جهانی', ico:'target', tone:'gold', title:'مین‌روب', sub:'کشف مین‌ها با حالت پرچم‌گذاری و سطوح سختی', fn: GAMES_WORLD.mines },
  { id:'sudoku', cat:'جهانی', ico:'grid', tone:'teal', title:'سودوکو فارسی', sub:'جدول ۹×۹ با اعداد فارسی و بررسی خطا', fn: GAMES_WORLD.sudoku },
  { id:'wordle', cat:'جهانی', ico:'wheel', tone:'teal', title:'سیمرغ (وردل)', sub:'حدس کلمه ۵ حرفی با کیبورد فارسی', fn: GAMES_WORLD.wordle },
  { id:'breakout', cat:'آرکید', ico:'play', tone:'teal', title:'آجرشکن', sub:'شکستن لایه‌های آجری با کنترل لمسی', fn: GAMES_WORLD.breakout },
  { id:'flappy', cat:'آرکید', ico:'play', tone:'gold', title:'پرنده پران', sub:'عبور از موانع با یک لمس', fn: GAMES_WORLD.flappy },
  { id:'dino', cat:'آرکید', ico:'play', tone:'teal', title:'پرش کویر', sub:'دویدن بی‌پایان و پرش از موانع', fn: GAMES_WORLD.dino },
  { id:'shooter', cat:'آرکید', ico:'target', tone:'multi', title:'نبرد فضایی', sub:'شلیک خودکار و نابودی موج دشمنان', fn: GAMES_WORLD.shooter },
  { id:'memory', cat:'فکری', mp:true, ico:'card', tone:'teal', title:'حافظه تصویری', sub:'تک‌نفره یا دو نفره با کارت‌های سنتی', fn: GAMES_WORLD.memory }
];

// Persistent state (Coins, Campaign Progress, Bot Difficulty)
let coins = Number(localStorage.getItem('cb_coins') || 100);
let doneStages = new Set(JSON.parse(localStorage.getItem('cb_done') || '[]'));
let botDiff = localStorage.getItem('cb_diff') || 'medium';
window.getBotDiff = () => botDiff;

const saveState = () => {
  localStorage.setItem('cb_coins', coins);
  localStorage.setItem('cb_done', JSON.stringify([...doneStages]));
  localStorage.setItem('cb_diff', botDiff);
  document.getElementById('coinBadge').textContent = `سکه: ${toFa(coins)}`;
  document.getElementById('progBadge').textContent = `${toFa(doneStages.size)} / ۱۰۰۰`;
};
window.spendCoins = n => { if (coins < n) return false; coins -= n; saveState(); return true; };

// Difficulty Segmented Control
document.querySelectorAll('#diffSeg .seg-btn').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.d === botDiff);
  btn.onclick = () => {
    botDiff = btn.dataset.d; SFX.click();
    document.querySelectorAll('#diffSeg .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    saveState();
    showToast(`سطح ربات روی «${DIFF_NAMES[botDiff]}» تنظیم شد`);
  };
});

let cleanupFn = null, keyFn = null, curGameId = null, curLvl = 1, curCampStage = null;
window.setCleanup = fn => { cleanupFn = fn; };
window.bindKeys = fn => { keyFn = fn; };
window.addEventListener('keydown', e => {
  if (keyFn && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(e.key)) {
    e.preventDefault(); keyFn(e.key);
  }
});

const TABS = ['همه', 'دو نفره', 'ایرانی', 'جهانی', 'آرکید', 'کمپین ۱۰۰۰ مرحله'];
let activeTab = 'همه', campPage = 0;

function renderTabs() {
  const el = document.getElementById('tabs');
  el.innerHTML = TABS.map(t => `<button class="tab ${t===activeTab?'active':''}" data-t="${t}">${t}</button>`).join('');
  el.querySelectorAll('.tab').forEach(b => b.onclick = () => { activeTab = b.dataset.t; renderTabs(); renderMain(); });
}

function renderMain() {
  const main = document.getElementById('mainArea');
  if (activeTab === 'کمپین ۱۰۰۰ مرحله') {
    const start = campPage * 50 + 1, end = Math.min(1000, start + 49);
    main.innerHTML = `
      <div class="camp-head">
        <button class="btn sec" id="cp-prev" ${campPage===0?'disabled':''}>قبلی</button>
        <strong>مراحل ${toFa(start)} تا ${toFa(end)}</strong>
        <button class="btn sec" id="cp-next" ${campPage>=19?'disabled':''}>بعدی</button>
      </div>
      <div class="camp-grid">
        ${Array.from({length: end - start + 1}, (_, i) => {
          const st = start + i, g = CATALOG[(st - 1) % CATALOG.length];
          return `<div class="camp-cell ${doneStages.has(st)?'done':''}" data-st="${st}">
            <div style="font-size:11px;opacity:.75;margin-bottom:2px;">${g.title.split(' ')[0]}</div>
            <div>${toFa(st)}</div>
          </div>`;
        }).join('')}
      </div>`;
    document.getElementById('cp-prev').onclick = () => { if (campPage > 0) { campPage--; renderMain(); } };
    document.getElementById('cp-next').onclick = () => { if (campPage < 19) { campPage++; renderMain(); } };
    main.querySelectorAll('.camp-cell').forEach(c => c.onclick = () => {
      const st = Number(c.dataset.st), g = CATALOG[(st - 1) % CATALOG.length];
      curCampStage = st; window.openGameById(g.id, Math.ceil(st / CATALOG.length));
    });
    return;
  }

  const q = document.getElementById('searchBox').value.trim();
  const list = CATALOG.filter(g => {
    const catOk = activeTab === 'همه' || (activeTab === 'دو نفره' ? g.mp : g.cat === activeTab);
    const qOk = !q || g.title.includes(q) || g.sub.includes(q) || g.cat.includes(q);
    return catOk && qOk;
  });

  main.innerHTML = `<div class="grid">${list.map(g => `
    <div class="card" data-id="${g.id}">
      <div class="card-head">
        <div class="card-icon ${g.tone==='multi'?'multi':(g.tone==='gold'?'gold':'')}">${ICONS[g.ico]}</div>
        <div class="badges-col">
          <span class="tag">${g.cat}</span>
          ${g.mp ? '<span class="tag mp">۲ نفره</span>' : ''}
        </div>
      </div>
      <div>
        <div class="card-title">${g.title}</div>
        <div class="card-sub">${g.sub}</div>
      </div>
    </div>`).join('')}</div>`;
  main.querySelectorAll('.card').forEach(c => c.onclick = () => { curCampStage = null; window.openGameById(c.dataset.id, 1); });
}

document.getElementById('searchBox').addEventListener('input', renderMain);

window.openGameById = (id, lvl = 1) => {
  if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  keyFn = null;
  const g = CATALOG.find(x => x.id === id);
  curGameId = id; curLvl = lvl;
  document.getElementById('stageTitle').textContent = curCampStage ? `مرحله ${toFa(curCampStage)} — ${g.title}` : g.title;
  document.getElementById('stage').classList.add('open');
  const body = document.getElementById('stage-body');
  body.innerHTML = '';
  g.fn(body, lvl, (reward = 20) => {
    coins += reward;
    if (curCampStage) doneStages.add(curCampStage);
    saveState();
  });
};

document.getElementById('backBtn').onclick = () => {
  if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  keyFn = null;
  document.getElementById('stage').classList.remove('open');
  renderMain();
};
document.getElementById('restartBtn').onclick = () => { if (curGameId) window.openGameById(curGameId, curLvl); };
document.getElementById('soundBtn').onclick = e => {
  const on = SFX.toggle();
  e.target.textContent = on ? 'صدا: روشن' : 'صدا: خاموش';
};

saveState();
renderTabs();
renderMain();