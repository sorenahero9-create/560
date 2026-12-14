// Dual-Mode Sound Engine (Classic vs Ultimate Studio Harmonics)
const SFX = (() => {
  let ctx = null, on = true;
  const play = (freq, dur, type='triangle', gainVal=0.07) => {
    if (!on) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(gainVal, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch {}
  };
  const isUlt = () => document.body.classList.contains('ultimate-mode');
  return {
    toggle: () => (on = !on),
    note: f => play(f, 0.16, isUlt() ? 'sine' : 'triangle', 0.08),
    click: () => isUlt() ? (play(580, 0.04, 'sine', 0.06), play(870, 0.03, 'triangle', 0.03)) : play(500, 0.045),
    win: () => {
      if (isUlt()) { play(523, 0.12, 'sine'); setTimeout(()=>play(659,0.12,'sine'),70); setTimeout(()=>play(784,0.18,'sine'),140); }
      else { play(660, 0.08); setTimeout(()=>play(880,0.13),75); }
    },
    bad: () => play(isUlt() ? 150 : 185, 0.16, isUlt() ? 'triangle' : 'sawtooth')
  };
})();

let toastTimer = null;
window.showToast = msg => {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
};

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
  // 3 & 4 Player Games
  { id:'mench', cat:'ایرانی', mp:true, mp4:true, ico:'dice', tone:'multi', title:'منچ ۴ نفره', sub:'۲ تا ۴ نفره (با ربات یا حضوری روی یک گوشی)', fn: GAMES_MULTI.mench },
  { id:'marpelle', cat:'ایرانی', mp:true, mp4:true, ico:'dice', tone:'multi', title:'مار و پله ۴ نفره', sub:'تخته ۱۰۰ خانه‌ای برای ۲ تا ۴ بازیکن', fn: GAMES_MULTI.marpelle },
  { id:'battle4p', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'users', tone:'multi', title:'نبرد ۴ گوشه', sub:'۴ نفر هم‌زمان روی یک صفحه لمسی', fn: GAMES_MULTI.battle4p },
  { id:'hotpotato', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'bolt', tone:'multi', title:'بمب کلمات', sub:'پاس دادن گوشی قبل از انفجار تایمر مخفی', fn: GAMES_MULTI.hotpotato },
  { id:'dice21', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'dice', tone:'gold', title:'تاس ۲۱ (۳ و ۴ نفره)', sub:'نزدیک‌ترین امتیاز به ۲۱ بدون سوختن', fn: GAMES_MULTI.dice21 },
  { id:'spyfall', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'target', tone:'multi', title:'جاسوس (۱۰۵ مکان)', sub:'۳ تا ۱۵ نفر، ۱ تا ۴ جاسوس، با نام بازیکنان', fn: PARTY_GAMES.spyfall },
  { id:'mafia', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'users', tone:'multi', title:'مافیا حرفه‌ای (۱۶ نقش)', sub:'۴ تا ۱۶ نفر، تنظیم نقش‌ها، توضیحات و برگه گرداننده', fn: PARTY_GAMES.mafia },
  { id:'adabazi', cat:'۳ و ۴ نفره', mp:true, mp4:true, ico:'bolt', tone:'gold', title:'ادابازی (۱۶۰+ عبارت)', sub:'۲ تا ۴ تیم با تایمر و ۱۰ دسته‌بندی کامل', fn: PARTY_GAMES.adabazi },

  // 2 Player Games
  { id:'pong', cat:'دو نفره', mp:true, ico:'bolt', tone:'multi', title:'ایرهاکی دو نفره', sub:'هم‌زمان روی یک صفحه یا با ربات', fn: GAMES_MULTI.pong },
  { id:'dots', cat:'دو نفره', mp:true, ico:'dots', tone:'multi', title:'نقطه‌بازی', sub:'بازی کاغذی ایرانی (دو نفره یا ربات)', fn: GAMES_MULTI.dots },
  { id:'connect4', cat:'دو نفره', mp:true, ico:'grid', tone:'multi', title:'چهارمهره', sub:'رقابت فکری دو نفره یا با ربات', fn: GAMES_MULTI.connect4 },
  { id:'tug', cat:'دو نفره', mp:true, ico:'users', tone:'multi', title:'طناب‌کشی دو نفره', sub:'نبرد سرعتی بالا و پایین گوشی', fn: GAMES_MULTI.tug },
  { id:'reflex', cat:'دو نفره', mp:true, ico:'target', tone:'multi', title:'دوئل واکنش', sub:'رقابت سرعت عکس‌العمل دو نفره', fn: GAMES_MULTI.reflex },
  { id:'dooz', cat:'دو نفره', mp:true, ico:'grid', tone:'multi', title:'دوز هوشمند', sub:'دو نفره یا ربات شکست‌ناپذیر', fn: GAMES_MULTI.dooz },

  // Upgraded Iranian Games
  { id:'dandeh', cat:'ایرانی', ico:'car', tone:'gold', title:'دنده دو (بی‌پایان)', sub:'بزرگراه بی‌پایان با رکورد و جایزه هر ۲۵۰ متر', fn: GAMES_IR.dandeh },
  { id:'gol', cat:'ایرانی', ico:'target', tone:'teal', title:'گل یا پوچ واقعی', sub:'جابه‌جایی واقعی دست‌ها با قابلیت ردیابی چشمی', fn: GAMES_IR.gol },
  { id:'babapaz', cat:'ایرانی', ico:'bolt', tone:'gold', title:'باباپز (۱۶ غذا)', sub:'آشپزخانه کامل ایرانی با ۱۶ غذا و کمبو', fn: GAMES_IR.babapaz },
  { id:'amirza', cat:'ایرانی', ico:'wheel', tone:'teal', title:'آمیرزا', sub:'چرخ حروف دایره‌ای و واژه‌سازی اصیل', fn: GAMES_IR.amirza },
  { id:'quiz', cat:'ایرانی', ico:'crown', tone:'gold', title:'کوییز آو کینگز', sub:'مسابقه اطلاعات عمومی با ۳ کمک و زمان‌سنج', fn: GAMES_IR.quiz },
  { id:'hokm', cat:'ایرانی', ico:'card', tone:'gold', title:'حکم', sub:'بازی ورق اصیل ایرانی با ربات هوشمند', fn: GAMES_IR.hokm },
  { id:'daberna', cat:'ایرانی', ico:'grid', tone:'teal', title:'دبرنا', sub:'کارت ۳ در ۹ ایرانی و کشیدن مهره از کیسه', fn: GAMES_IR.daberna },
  { id:'esm', cat:'ایرانی', ico:'card', tone:'teal', title:'اسم فامیل', sub:'برگه کاغذی کامل با تایمر ۶۰ ثانیه‌ای', fn: GAMES_IR.esm },

  // Global Classics
  { id:'snake', cat:'جهانی', ico:'play', tone:'teal', title:'ماربازی کلاسیک', sub:'کلید صلیبی استاندارد و سوایپ لمسی', fn: GAMES_WORLD.snake },
  { id:'tetris', cat:'جهانی', ico:'grid', tone:'teal', title:'تتریس', sub:'نمایش سایه فرود، چرخش و سقوط سریع', fn: GAMES_WORLD.tetris },
  { id:'g2048', cat:'جهانی', ico:'grid', tone:'gold', title:'بازی ۲۰۴۸', sub:'ترکیب کاشی‌ها با سوایپ و کلید جهت‌دار', fn: GAMES_WORLD.g2048 },
  { id:'mines', cat:'جهانی', ico:'target', tone:'gold', title:'مین‌روب', sub:'کشف مین‌ها با حالت پرچم‌گذاری', fn: GAMES_WORLD.mines },
  { id:'sudoku', cat:'جهانی', ico:'grid', tone:'teal', title:'سودوکو فارسی', sub:'جدول ۹×۹ با اعداد فارسی', fn: GAMES_WORLD.sudoku },
  { id:'wordle', cat:'جهانی', ico:'wheel', tone:'teal', title:'سیمرغ (وردل)', sub:'حدس کلمه ۵ حرفی با کیبورد فارسی', fn: GAMES_WORLD.wordle },
  { id:'breakout', cat:'آرکید', ico:'play', tone:'teal', title:'آجرشکن', sub:'شکستن لایه‌های آجری با کنترل لمسی', fn: GAMES_WORLD.breakout },
  { id:'flappy', cat:'آرکید', ico:'play', tone:'gold', title:'پرنده پران', sub:'عبور از موانع با یک لمس', fn: GAMES_WORLD.flappy },
  { id:'dino', cat:'آرکید', ico:'play', tone:'teal', title:'پرش کویر', sub:'دویدن بی‌پایان و پرش از موانع', fn: GAMES_WORLD.dino },
  { id:'shooter', cat:'آرکید', ico:'target', tone:'multi', title:'نبرد فضایی', sub:'شلیک خودکار و نابودی موج دشمنان', fn: GAMES_WORLD.shooter },
  { id:'memory', cat:'فکری', mp:true, ico:'card', tone:'teal', title:'حافظه تصویری', sub:'تک‌نفره یا دو نفره با کارت‌های سنتی', fn: GAMES_WORLD.memory },

  // 6 Exclusive Ultimate Skin Offline Games
  { id:'u_puzzle15', cat:'ویژه نهایی', ult:true, ico:'grid', tone:'gold', title:'پازل ۱۵ (ویژه)', sub:'چیدن اعداد ۱ تا ۱۵ — اختصاصی پوسته نهایی', fn: GAMES_WORLD.u_puzzle15 },
  { id:'u_simon', cat:'ویژه نهایی', ult:true, ico:'bolt', tone:'gold', title:'حافظه سیمون (ویژه)', sub:'تکرار الگوی صوتی و رنگی — اختصاصی نهایی', fn: GAMES_WORLD.u_simon },
  { id:'u_hanoi', cat:'ویژه نهایی', ult:true, ico:'crown', tone:'gold', title:'برج هانوی (ویژه)', sub:'معمای کلاسیک انتقال دیسک‌ها', fn: GAMES_WORLD.u_hanoi },
  { id:'u_archery', cat:'ویژه نهایی', ult:true, ico:'target', tone:'gold', title:'تیراندازی هدف (ویژه)', sub:'زمان‌بندی دقیق پرتاب تیر به سیبل متحرک', fn: GAMES_WORLD.u_archery },
  { id:'u_lights', cat:'ویژه نهایی', ult:true, ico:'grid', tone:'gold', title:'خاموش کردن چراغ‌ها', sub:'معمای منطقی ۵×۵ — اختصاصی نهایی', fn: GAMES_WORLD.u_lights },
  { id:'u_reaction', cat:'ویژه نهایی', ult:true, ico:'bolt', tone:'gold', title:'تست سرعت پرو (ویژه)', sub:'سنجش دقیق واکنش بر حسب میلی‌ثانیه', fn: GAMES_WORLD.u_reaction }
];

// ================= ZERO-LOSS PERSISTENCE (localStorage + IndexedDB Mirror) =================
let coins = Number(localStorage.getItem('cb_coins') ?? 100);
let doneStages = new Set(JSON.parse(localStorage.getItem('cb_done') || '[]'));
let botDiff = localStorage.getItem('cb_diff') || 'medium';
let ownedItems = new Set(JSON.parse(localStorage.getItem('cb_owned') || '[]'));
let equip = Object.assign({ theme:'default', board:'default', cards:'default', cursor:'default', ultimate:false, umix:'ivory_gold' }, JSON.parse(localStorage.getItem('cb_equip') || '{}'));

window.getBotDiff = () => botDiff;
window.getOwned = () => [...ownedItems];
window.getEquip = () => ({ ...equip });
window.addOwned = k => { ownedItems.add(k); saveState(); };
window.setEquip = (k, v) => { equip[k] = v; applyAppearance(); saveState(); };
window.spendCoins = n => { if (coins < n) return false; coins -= n; saveState(); return true; };

function applyAppearance() {
  document.body.dataset.theme = equip.theme || 'default';
  document.body.dataset.board = equip.board || 'default';
  document.body.dataset.cards = equip.cards || 'default';
  if (!IS_MOBILE) document.body.dataset.cursor = equip.cursor || 'default';
  const ultOn = equip.ultimate && ownedItems.has('ultimate_skin');
  document.body.classList.toggle('ultimate-mode', ultOn);
  document.body.dataset.umix = equip.umix || 'ivory_gold';
  document.getElementById('brandMark').innerHTML = ultOn ? '<svg viewBox="0 0 24 24" width="20" height="20" stroke="#fff" fill="none" stroke-width="2.2"><polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9"/></svg>' : 'ک';
  document.getElementById('brandTitle').textContent = ultOn ? 'کافه‌بازی ۲۰۲۶' : 'کافه‌بازی';
  document.querySelectorAll('#uMixSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.u === equip.umix));
}

// IndexedDB Mirror so updates never wipe player coins
window.mirrorSave = () => {
  try {
    const req = indexedDB.open('CafeBaziBackupDB', 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore('state');
    req.onsuccess = e => {
      const db = e.target.result, tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put({ coins, done:[...doneStages], diff:botDiff, owned:[...ownedItems], equip }, 'main');
    };
  } catch {}
};

// Auto-recover from IndexedDB if localStorage was ever cleared by an APK wrapper
(function restoreIfNeeded() {
  if (localStorage.getItem('cb_coins') !== null) return;
  try {
    const req = indexedDB.open('CafeBaziBackupDB', 1);
    req.onsuccess = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('state')) return;
      const g = db.transaction('state', 'readonly').objectStore('state').get('main');
      g.onsuccess = () => {
        const d = g.result; if (!d) return;
        coins = d.coins ?? coins; doneStages = new Set(d.done || []); botDiff = d.diff || 'medium';
        ownedItems = new Set(d.owned || []); equip = Object.assign(equip, d.equip || {});
        saveState(); applyAppearance(); renderMain();
      };
    };
  } catch {}
})();

function saveState() {
  localStorage.setItem('cb_coins', coins);
  localStorage.setItem('cb_done', JSON.stringify([...doneStages]));
  localStorage.setItem('cb_diff', botDiff);
  localStorage.setItem('cb_owned', JSON.stringify([...ownedItems]));
  localStorage.setItem('cb_equip', JSON.stringify(equip));
  document.getElementById('coinBadge').textContent = `سکه: ${toFa(coins)}`;
  document.getElementById('progBadge').textContent = `${toFa(doneStages.size)} / ۱۰۰۰`;
  window.mirrorSave();
}

let saveRev = Number(localStorage.getItem('cb_rev') || 1);
let devId = localStorage.getItem('cb_dev') || ('d' + Math.random().toString(36).slice(2, 10));
localStorage.setItem('cb_dev', devId);

function signPayload(str) {
  let h = 2166136261;
  const s = str + '|CB_SALT_9941_IR';
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

const _origSpend = window.spendCoins;
window.spendCoins = n => {
  const ok = _origSpend(n);
  if (ok) { saveRev++; localStorage.setItem('cb_rev', saveRev); }
  return ok;
};

window.exportSaveCode = () => {
  const payload = JSON.stringify({ c: coins, d: [...doneStages], o: [...ownedItems], e: equip, r: saveRev, dev: devId });
  const sig = signPayload(payload);
  return btoa(unescape(encodeURIComponent(JSON.stringify({ p: payload, s: sig }))));
};

window.importSaveCode = code => {
  try {
    const env = JSON.parse(decodeURIComponent(escape(atob(code))));
    if (!env.p || !env.s || signPayload(env.p) !== env.s) {
      showToast('کد پشتیبان دستکاری شده یا نامعتبر است');
      return false;
    }
    const d = JSON.parse(env.p);
    if (typeof d.c !== 'number') return false;
    // Block replaying an older backup on the same device to undo purchases or duplicate coins
    if (d.dev === devId && (d.r || 0) < saveRev) {
      showToast('این کد قدیمی است و برای جلوگیری از تقلب قابل استفاده مجدد نیست');
      return false;
    }
    // Strict full-state replacement (NO merging old coins with newly bought items)
    coins = d.c;
    doneStages = new Set(d.d || []);
    ownedItems = new Set(d.o || []);
    equip = Object.assign({ theme:'default', board:'default', cards:'default', cursor:'default', ultimate:false, umix:'ivory_gold' }, d.e || {});
    saveRev = Math.max(saveRev, (d.r || 1)) + 1;
    localStorage.setItem('cb_rev', saveRev);
    saveState(); applyAppearance(); renderMain();
    return true;
  } catch { return false; }
};

// Header Controls
document.querySelectorAll('#diffSeg .seg-btn').forEach(btn => {
  btn.classList.toggle('active', btn.dataset.d === botDiff);
  btn.onclick = () => {
    botDiff = btn.dataset.d; SFX.click();
    document.querySelectorAll('#diffSeg .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    saveState(); showToast(`سطح ربات: ${DIFF_NAMES[botDiff]}`);
  };
});
document.querySelectorAll('#uMixSeg .seg-btn').forEach(b => b.onclick = () => { window.setEquip('umix', b.dataset.u); SFX.click(); });
document.getElementById('onlineTopBtn').onclick = () => { activeTab = 'آنلاین'; renderTabs(); renderMain(); };

let cleanupFn = null, keyFn = null, curGameId = null, curLvl = 1, curCampStage = null;
window.setCleanup = fn => { cleanupFn = fn; };
window.bindKeys = fn => { keyFn = fn; };
window.addEventListener('keydown', e => {
  if (keyFn && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','w','a','s','d'].includes(e.key)) { e.preventDefault(); keyFn(e.key); }
});

// Tabs: Shop placed right next to 1000-stage Campaign!
const TABS = ['همه', '۳ و ۴ نفره', 'دو نفره', 'ایرانی', 'جهانی', 'کمپین ۱۰۰۰ مرحله', 'فروشگاه'];
let activeTab = 'همه', campPage = 0;

function renderTabs() {
  const el = document.getElementById('tabs');
  el.innerHTML = TABS.map(t => `<button class="tab ${t==='فروشگاه'?'shop-tab':''} ${t===activeTab?'active':''}" data-t="${t}">${t}</button>`).join('');
  el.querySelectorAll('.tab').forEach(b => b.onclick = () => { activeTab = b.dataset.t; renderTabs(); renderMain(); });
}

function renderMain() {
  const main = document.getElementById('mainArea');
  if (activeTab === 'آنلاین') { ONLINE_HUB.renderHub(main); return; }
  if (activeTab === 'فروشگاه') { SHOP_HUB.render(main); return; }

  const ultOn = equip.ultimate && ownedItems.has('ultimate_skin');
  const playableCatalog = CATALOG.filter(g => !g.ult || ultOn);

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
          const st = start + i, g = playableCatalog[(st - 1) % playableCatalog.length];
          return `<div class="camp-cell ${doneStages.has(st)?'done':''}" data-st="${st}">
            <div style="font-size:10.5px;opacity:.75;margin-bottom:2px;">${g.title.split(' ')[0]}</div>
            <div>${toFa(st)}</div>
          </div>`;
        }).join('')}
      </div>`;
    document.getElementById('cp-prev').onclick = () => { if (campPage>0) { campPage--; renderMain(); } };
    document.getElementById('cp-next').onclick = () => { if (campPage<19) { campPage++; renderMain(); } };
    main.querySelectorAll('.camp-cell').forEach(c => c.onclick = () => {
      const st = +c.dataset.st, g = playableCatalog[(st - 1) % playableCatalog.length];
      curCampStage = st; window.openGameById(g.id, Math.ceil(st / playableCatalog.length));
    });
    return;
  }

  const q = document.getElementById('searchBox').value.trim();
  const list = playableCatalog.filter(g => {
    const catOk = activeTab === 'همه' || (activeTab === 'دو نفره' ? g.mp : (activeTab === '۳ و ۴ نفره' ? g.mp4 : g.cat === activeTab));
    return catOk && (!q || g.title.includes(q) || g.sub.includes(q) || g.cat.includes(q));
  });

  main.innerHTML = `<div class="grid">${list.map(g => `
    <div class="card" data-id="${g.id}">
      <div class="card-head">
        <div class="card-icon ${g.tone==='multi'?'multi':(g.tone==='gold'?'gold':'')}">${ICONS[g.ico]}</div>
        <div class="badges-col">
          <span class="tag">${g.cat}</span>
          ${g.mp4 ? '<span class="tag mp">۳-۴ نفره</span>' : (g.mp ? '<span class="tag mp">۲ نفره</span>' : '')}
          ${g.ult ? '<span class="tag ult">ویژه ۲۰۲۶</span>' : ''}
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

window.openCustomStage = (title, runner) => {
  if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  keyFn = null; curGameId = null;
  document.getElementById('stageTitle').textContent = title;
  document.getElementById('stage').classList.add('open');
  const body = document.getElementById('stage-body'); body.innerHTML = '';
  runner(body, (reward = 30) => { coins += reward; saveState(); });
};

window.openGameById = (id, lvl = 1, isOnlineMatch = false, customTitle = null) => {
  if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  keyFn = null;
  const g = CATALOG.find(x => x.id === id);
  curGameId = id; curLvl = lvl;
  document.getElementById('stageTitle').textContent = customTitle || (curCampStage ? `مرحله ${toFa(curCampStage)} — ${g.title}` : g.title);
  document.getElementById('stage').classList.add('open');
  const body = document.getElementById('stage-body'); body.innerHTML = '';
  g.fn(body, lvl, (reward = 20) => {
    coins += isOnlineMatch ? reward * 2 : reward;
    if (curCampStage) doneStages.add(curCampStage);
    saveState();
  });
};

document.getElementById('backBtn').onclick = () => {
  if (cleanupFn) { cleanupFn(); cleanupFn = null; }
  keyFn = null; document.getElementById('stage').classList.remove('open'); if(window.ONLINE_HUB) ONLINE_HUB.closeActive(); renderMain();
};
document.getElementById('restartBtn').onclick = () => { if (curGameId) window.openGameById(curGameId, curLvl); };
document.getElementById('soundBtn').onclick = e => { e.target.textContent = SFX.toggle() ? 'صدا: روشن' : 'صدا: خاموش'; };

applyAppearance();
saveState();
renderTabs();
renderMain();
ONLINE_HUB.verifyInternet();