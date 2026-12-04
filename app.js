// Subtle Web Audio Retro Sound Synth
const SFX = (() => {
  let ctx = null, on = true;
  const play = (freq, dur, type='triangle') => {
    if (!on) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch {}
  };
  return {
    toggle: () => (on = !on),
    click: () => play(520, 0.05),
    win: () => { play(660, 0.09); setTimeout(() => play(880, 0.14), 80); },
    bad: () => play(180, 0.18, 'sawtooth')
  };
})();

const CATALOG = [
  { id:'amirza', cat:'ایرانی', ico:'🎡', title:'آمیرزا', sub:'چرخ حروف دایره‌ای و واژه‌سازی اصیل', fn: GAMES_IR.amirza },
  { id:'quiz', cat:'ایرانی', ico:'👑', title:'کوییز آو کینگز', sub:'رقابت اطلاعات عمومی با ۳ کمک و زمان‌سنج', fn: GAMES_IR.quiz },
  { id:'mench', cat:'ایرانی', ico:'🎲', title:'منچ ایرانی', sub:'تخته کامل منچ با تاس و زدن مهره حریف', fn: GAMES_IR.mench },
  { id:'marpelle', cat:'ایرانی', ico:'🪜', title:'مار و پله', sub:'تخته ۱۰۰ خانه‌ای با مارها و نردبان‌ها', fn: GAMES_IR.marpelle },
  { id:'hokm', cat:'ایرانی', ico:'🃏', title:'حکم', sub:'بازی ورق اصیل ایرانی (تعیین حکم و ۷ دست)', fn: GAMES_IR.hokm },
  { id:'daberna', cat:'ایرانی', ico:'🎟️', title:'دبرنا', sub:'کارت ۳ در ۹ ایرانی و کشیدن مهره از کیسه', fn: GAMES_IR.daberna },
  { id:'dandeh', cat:'ایرانی', ico:'🚗', title:'دنده دو (ترافیک)', sub:'رانندگی پرسرعت در بزرگراه با نیترو', fn: GAMES_IR.dandeh },
  { id:'babapaz', cat:'ایرانی', ico:'🍲', title:'باباپز', sub:'رستوران ایرانی — سرو کباب و دیزی', fn: GAMES_IR.babapaz },
  { id:'gol', cat:'ایرانی', ico:'🌸', title:'گل یا پوچ', sub:'تکون دادن دست‌ها و حدس جای گل', fn: GAMES_IR.gol },
  { id:'dooz', cat:'ایرانی', ico:'⭕', title:'دوز هوشمند', sub:'رقابت با هوش مصنوعی شکست‌ناپذیر', fn: GAMES_IR.dooz },
  { id:'esm', cat:'دورهمی', ico:'📝', title:'اسم فامیل', sub:'برگه کاغذی با تایمر ۶۰ ثانیه‌ای', fn: GAMES_IR.esm },
  { id:'party', cat:'دورهمی', ico:'🎭', title:'ادابازی، مافیا و جاسوس', sub:'بسته کامل بازی‌های جمعی و خانوادگی', fn: GAMES_IR.party },

  { id:'snake', cat:'جهانی', ico:'🐍', title:'ماربازی کلاسیک', sub:'کنترل صلیبی استاندارد + سوایپ لمسی', fn: GAMES_WORLD.snake },
  { id:'tetris', cat:'جهانی', ico:'🧱', title:'تتریس', sub:'چیدن بلوک‌ها، چرخش و پاک‌سازی خط', fn: GAMES_WORLD.tetris },
  { id:'g2048', cat:'جهانی', ico:'🔢', title:'بازی ۲۰۴۸', sub:'ترکیب کاشی‌ها با سوایپ و کلید جهت‌دار', fn: GAMES_WORLD.g2048 },
  { id:'mines', cat:'جهانی', ico:'💣', title:'مین‌روب', sub:'کشف مین‌ها با حالت پرچم‌گذاری', fn: GAMES_WORLD.mines },
  { id:'sudoku', cat:'جهانی', ico:'🧩', title:'سودوکو فارسی', sub:'جدول ۹×۹ با اعداد فارسی و بررسی خطا', fn: GAMES_WORLD.sudoku },
  { id:'wordle', cat:'جهانی', ico:'🦅', title:'سیمرغ (وردل)', sub:'حدس کلمه ۵ حرفی با کیبورد فارسی', fn: GAMES_WORLD.wordle },
  { id:'breakout', cat:'آرکید', ico:'🏓', title:'آجرشکن', sub:'شکستن لایه‌های آجری با کنترل لمسی', fn: GAMES_WORLD.breakout },
  { id:'flappy', cat:'آرکید', ico:'🐤', title:'پرنده پران', sub:'عبور از لوله‌ها با یک لمس', fn: GAMES_WORLD.flappy },
  { id:'dino', cat:'آرکید', ico:'🌵', title:'پرش کویر', sub:'دویدن بی‌پایان و پرش از موانع', fn: GAMES_WORLD.dino },
  { id:'pong', cat:'آرکید', ico:'🏒', title:'ایرهاکی', sub:'رقابت سرعتی تا ۵ گل', fn: GAMES_WORLD.pong },
  { id:'shooter', cat:'آرکید', ico:'🚀', title:'نبرد فضایی', sub:'شلیک خودکار و نابودی موج دشمنان', fn: GAMES_WORLD.shooter },
  { id:'memory', cat:'فکری', ico:'🎴', title:'حافظه تصویری', sub:'پیدا کردن جفت کارت‌های سنتی ایرانی', fn: GAMES_WORLD.memory }
];

// Persistent coins & 1,000-stage campaign progress
let coins = Number(localStorage.getItem('cb_coins') || 100);
let doneStages = new Set(JSON.parse(localStorage.getItem('cb_done') || '[]'));
const saveState = () => {
  localStorage.setItem('cb_coins', coins);
  localStorage.setItem('cb_done', JSON.stringify([...doneStages]));
  document.getElementById('coinBadge').textContent = `سکه: ${toFa(coins)}`;
  document.getElementById('progBadge').textContent = `${toFa(doneStages.size)} / ۱۰۰۰`;
};
window.spendCoins = n => { if (coins < n) return false; coins -= n; saveState(); return true; };

let cleanupFn = null, keyFn = null, curGameId = null, curLvl = 1, curCampStage = null;
window.setCleanup = fn => { cleanupFn = fn; };
window.bindKeys = fn => { keyFn = fn; };
window.addEventListener('keydown', e => {
  if (keyFn && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(e.key)) {
    e.preventDefault(); keyFn(e.key);
  }
});

const TABS = ['همه بازی‌ها', 'ایرانی', 'جهانی', 'آرکید', 'دورهمی', 'کمپین ۱۰۰۰ مرحله'];
let activeTab = 'همه بازی‌ها', campPage = 0;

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
      <div style="padding:10px 14px 0;display:flex;justify-content:space-between;align-items:center;">
        <button class="btn sec" id="cp-prev" ${campPage===0?'disabled':''}>۵۰ مرحله قبلی</button>
        <strong>مراحل ${toFa(start)} تا ${toFa(end)}</strong>
        <button class="btn sec" id="cp-next" ${campPage>=19?'disabled':''}>۵۰ مرحله بعدی</button>
      </div>
      <div class="camp-grid">
        ${Array.from({length: end - start + 1}, (_, i) => {
          const st = start + i;
          const g = CATALOG[(st - 1) % CATALOG.length];
          return `<div class="camp-cell ${doneStages.has(st)?'done':''}" data-st="${st}">
            <div style="font-size:16px;">${g.ico}</div>
            <div>${toFa(st)}</div>
          </div>`;
        }).join('')}
      </div>`;
    document.getElementById('cp-prev').onclick = () => { if (campPage > 0) { campPage--; renderMain(); } };
    document.getElementById('cp-next').onclick = () => { if (campPage < 19) { campPage++; renderMain(); } };
    main.querySelectorAll('.camp-cell').forEach(c => c.onclick = () => {
      const st = Number(c.dataset.st);
      const g = CATALOG[(st - 1) % CATALOG.length];
      curCampStage = st;
      window.openGameById(g.id, Math.ceil(st / CATALOG.length));
    });
    return;
  }

  const list = CATALOG.filter(g => activeTab === 'همه بازی‌ها' || g.cat === activeTab);
  main.innerHTML = `<div class="grid">${list.map(g => `
    <div class="card" data-id="${g.id}">
      <div class="card-top"><span class="card-ico">${g.ico}</span><span class="card-tag">${g.cat}</span></div>
      <div>
        <div class="card-title">${g.title}</div>
        <div class="card-sub">${g.sub}</div>
      </div>
    </div>`).join('')}</div>`;
  main.querySelectorAll('.card').forEach(c => c.onclick = () => { curCampStage = null; window.openGameById(c.dataset.id, 1); });
}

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