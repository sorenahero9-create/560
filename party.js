const SPYFALL_LOCATIONS = [
  'نانوایی سنگکی','بازار تجریش','مترو تهران','تخت جمشید','چایخانه سنتی','کله‌پزی','پل طبیعت','ایستگاه راه‌آهن','قهوه‌خانه','فرودگاه امام خمینی',
  'بیمارستان','مدرسه','دانشگاه','سینما','شهربازی','باغ وحش','استخر سرپوشیده','آرایشگاه مردانه','آرایشگاه زنانه','باشگاه بدنسازی',
  'رستوران سنتی','پمپ بنزین','بانک','کلانتری','دادگاه','ایستگاه آتش‌نشانی','قطار مسافربری','هواپیما','کشتی کروز','زیردریایی',
  'ایستگاه فضایی','پایگاه مریخ','کشتی دزدان دریایی','قلعه قرون وسطی','سیرک','موزه لوور','اهرام مصر','ساحل کیش','جنگل شمال','پیست اسکی دیزین',
  'کارخانه شکلات‌سازی','استودیو فیلم‌سازی','کنسرت موسیقی','استادیوم آزادی','کتابخانه ملی','داروخانه','مطب دندانپزشکی','تعمیرگاه ماشین','کارواش','طلافروشی',
  'کتابفروشی','گل‌فروشی','قصابی','میوه‌فروشی','سوپرمارکت','کافی‌شاپ','فست‌فود','آشپزخانه هتل','هتل پنج‌ستاره','کمپ کوهنوردی',
  'غار علیصدر','برج میلاد','میدان نقش جهان','حافظیه شیراز','بازار وکیل','جزیره قشم','مزرعه گندم','دامداری','گلخانه','آزمایشگاه علمی',
  'رصدخانه','زندان','پایگاه نظامی','ناو هواپیمابر','سفارتخانه','اداره پست','آژانس مسافرتی','آژانس املاک','کارگاه نجاری','کارگاه قالی‌بافی',
  'خیاطی','آتلیه عکاسی','گیم‌نت','سالن بولینگ','باشگاه بیلیارد','اتاق فرار','پارک آبی','تله‌کابین توچال','بازار ماهی','بندرگاه',
  'فانوس دریایی','معدن طلا','نیروگاه برق','سد کرج','تالار عروسی','نمایشگاه ماشین','نمایشگاه کتاب','پارک جنگلی','باغ پرندگان','کلینیک دامپزشکی',
  'مهدکودک','خوابگاه دانشجویی','سالن تئاتر','استودیو رادیو','شبکه تلویزیون'
];

const MAFIA_ROLES = [
  { id:'godfather', name:'پدرخوانده', team:'مافیا', col:'#C2412D', def:1, max:1, desc:'رئیس مافیا است؛ استعلام کارآگاه برای او همیشه «شهروند» نشان داده می‌شود و دستور شلیک شب را می‌دهد.' },
  { id:'lecter', name:'دکتر لکتر', team:'مافیا', col:'#C2412D', def:1, max:1, desc:'پزشک تیم مافیا است؛ هر شب می‌تواند یکی از اعضای مافیا را در برابر تیر تک‌تیرانداز نجات دهد.' },
  { id:'negotiator', name:'مذاکره‌کننده', team:'مافیا', col:'#C2412D', def:0, max:1, desc:'پس از خروج یک مافیا، می‌تواند یک بار در بازی با یک شهروند ساده مذاکره کرده و او را به تیم مافیا بیاورد.' },
  { id:'nato', name:'ناتو', team:'مافیا', col:'#C2412D', def:0, max:1, desc:'یک شب می‌تواند به‌جای شلیک، نقش دقیق یک بازیکن را حدس بزند؛ اگر درست باشد آن بازیکن حتی با سیو دکتر حذف می‌شود.' },
  { id:'silencer', name:'تروریست / سایلنسر', team:'مافیا', col:'#C2412D', def:0, max:1, desc:'هر شب یک بازیکن را ساکت می‌کند تا در روز بعد نتواند صحبت کند.' },
  { id:'mafia', name:'مافیا ساده', team:'مافیا', col:'#C2412D', def:0, max:4, desc:'عضو تیم مافیا است؛ شب‌ها بیدار می‌شود و همراه تیمش برای حذف شهروندان تصمیم می‌گیرد.' },

  { id:'doctor', name:'دکتر شهر', team:'شهروند', col:'#0F6B5D', def:1, max:1, desc:'هر شب یک نفر را برای نجات از شلیک مافیا انتخاب می‌کند (خودش را فقط یک بار می‌تواند نجات دهد).' },
  { id:'detective', name:'کارآگاه', team:'شهروند', col:'#0F6B5D', def:1, max:1, desc:'هر شب استعلام یک نفر را از گرداننده می‌گیرد تا بفهمد مافیا است یا شهروند (به‌جز پدرخوانده).' },
  { id:'sniper', name:'تک‌تیرانداز', team:'شهروند', col:'#0F6B5D', def:1, max:1, desc:'شب‌ها می‌تواند به یک نفر شلیک کند؛ اگر مافیا باشد حذف می‌شود اما اگر شهروند را بزند خودش خارج می‌شود.' },
  { id:'armored', name:'زره‌پوش (جان‌سخت)', team:'شهروند', col:'#0F6B5D', def:0, max:1, desc:'در برابر اولین شلیک شب مقاوم است و نمی‌میرد و دو بار در بازی می‌تواند استعلام وضعیت بیرون‌رفته‌ها را بگیرد.' },
  { id:'mayor', name:'شهردار', team:'شهروند', col:'#0F6B5D', def:0, max:1, desc:'یک بار در طول بازی می‌تواند رأی‌گیری روز را لغو کند و از خروج یک بازیکن جلوگیری کند.' },
  { id:'gunsmith', name:'تفنگدار', team:'شهروند', col:'#0F6B5D', def:0, max:1, desc:'شب‌ها تفنگ جنگی یا مشقی به بازیکنان می‌دهد تا روز بعد بتوانند شلیک کنند.' },
  { id:'priest', name:'کشیش', team:'شهروند', col:'#0F6B5D', def:0, max:1, desc:'یک بار می‌تواند بازیکن ساکت‌شده را نجات دهد یا یک بازیکن را از نفرین شب مصون کند.' },
  { id:'citizen', name:'شهروند ساده', team:'شهروند', col:'#0F6B5D', def:2, max:10, desc:'قابلیت شبانه ندارد اما با دقت، تحلیل صحبت‌ها و رأی روزانه مافیا را پیدا و اخراج می‌کند.' },

  { id:'killer', name:'قاتل حرفه‌ای (مستقل)', team:'مستقل', col:'#B8821D', def:0, max:1, desc:'تنهاترین و خطرناک‌ترین نقش؛ شب‌ها جداگانه شلیک می‌کند و فقط زمانی برنده می‌شود که به ۲ نفر آخر برسد.' },
  { id:'joker', name:'جوکر (مستقل)', team:'مستقل', col:'#B8821D', def:0, max:1, desc:'هدف او این است که بازیکنان در رأی‌گیری روز به او شک کنند و او را از بازی بیرون بیندازند تا فوراً برنده شود!' }
];

const ADABAZI_MEGA = {
  'فیلم و سریال ایرانی': ['پایتخت','جدایی نادر از سیمین','مارمولک','شب‌های برره','قهوه تلخ','متری شیش و نیم','فروشنده','اخراجی‌ها','مختارنامه','ساختمان پزشکان','شهرزاد','پوست شیر','زخم کاری','اجل معلق','لیسانسه‌ها','نون خ','شمعدونی','درباره الی','ابد و یک روز','گشت ارشاد','هزاردستان','کلاه قرمزی'],
  'فیلم‌های جهانی': ['تایتانیک','مرد عنکبوتی','بتمن','هری پاتر','ارباب حلقه‌ها','ماتریکس','پدرخوانده','اینسپشن','آواتار','جوکر','سریع و خشن','دزدان دریایی کارائیب','شیرشاه','شرک','تنها در خانه','ترمیناتور'],
  'غذاهای ایرانی': ['قرمه‌سبزی','فسنجان','قیمه نثار','کباب کوبیده','جوجه کباب','دیزی سنگی','ته‌چین مرغ','آش رشته','میرزاقاسمی','باقالی‌پلو با ماهیچه','حلیم گندم','شله‌زرد','کشک بادمجان','زرشک‌پلو با مرغ','فالوده شیرازی','کله‌پاچه','کوکوسبزی','عدس‌پلو'],
  'مکان‌ها و شهرها': ['تخت جمشید','برج میلاد','سی‌وسه‌پل','بازار تجریش','حافظیه شیراز','مترو تهران','قله دماوند','ساحل کیش','جنگل گیلان','اهرام مصر','برج ایفل','دیوار چین','قطب شمال','صحرای کربلا','ایستگاه فضایی','جزیره قشم'],
  'مشاغل': ['نانوای سنگکی','قالیباف','دندانپزشک','آتش‌نشان','خلبان','تاکسی‌ران','آرایشگر','مکانیک ماشین','کارآگاه','عکاس','آشپز رستوران','معلم ریاضی','قصاب','خیاط','باغبان','جراح قلب','گزارشگر فوتبال','نجار'],
  'حیوانات': ['کانگورو','زرافه','پنگوئن','اختاپوس','فیل','شتر','کبوتر','قورباغه','خرچنگ','خفاش','شیر','گورخر','لاک‌پشت','میمون','عقاب','دلفین','سنجاب','طاووس'],
  'ضرب‌المثل‌ها': ['دیوار موش دارد','آب در هاون کوبیدن','از هول حلیم افتادن تو دیگ','پشت دست داغ کردن','سنگ بزرگ علامت نزدن است','با یک گل بهار نمی‌شود','آشپز که دو تا شد','در دیزی باز است حیای گربه کجا رفته','جواب ابلهان خاموشی است','مار گزیده از ریسمان می‌ترسد'],
  'ورزش‌ها': ['کشتی آزاد','وزنه‌برداری','پینگ‌پنگ','والیبال','شطرنج','شمشیربازی','تیراندازی با کمان','اسکی روی برف','شنا پروانه','بوکس','بولینگ','بیلیارد','ژیمناستیک','موج‌سواری'],
  'کارهای روزمره': ['چای دم کردن','پنچرگیری ماشین','سلفی گرفتن','جاروبرقی کشیدن','مسواک زدن','اتو کردن پیراهن','کباب باد زدن','رانندگی در ترافیک','تخمه شکستن','قالی تکاندن','خوابیدن در کلاس','آشپزی با پیاز اشک‌آور'],
  'اشیا و وسایل': ['سماور زغالی','جاروبرقی','ماشین لباسشویی','تلسکوپ','چتر بارانی','قیچی خیاطی','ساعت شنی','گیتار برقی','مایکروویو','قفل و کلید','پروانه پنکه','چرخ خیاطی']
};

window.PARTY_GAMES = {
  // 1. SPYFALL (3-15 Players, 1-4 Spies, Custom Names, 105 Locations, Timer + Location List)
  spyfall(root) {
    let pCount = 5, spyCount = 1, names = JSON.parse(localStorage.getItem('cb_pnames') || '[]');
    let tmr = null, timeLeft = 480;
    window.setCleanup(() => clearInterval(tmr));

    const getName = i => (names[i] && names[i].trim()) ? names[i].trim() : `بازیکن ${toFa(i + 1)}`;

    const drawSetup = () => {
      clearInterval(tmr);
      if (spyCount >= pCount) spyCount = Math.max(1, pCount - 1);
      root.innerHTML = `
        <div class="panel" style="text-align:right;">
          <div class="hud"><strong>تنظیمات بازی جاسوس</strong><span>${toFa(SPYFALL_LOCATIONS.length)} مکان مختلف</span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-weight:700;font-size:13.5px;">تعداد بازیکنان (۳ تا ۱۵):</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn sec" id="sp-pm" style="padding:4px 12px;">-</button>
              <strong style="min-width:24px;text-align:center;">${toFa(pCount)}</strong>
              <button class="btn sec" id="sp-pp" style="padding:4px 12px;">+</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="font-weight:700;font-size:13.5px;">تعداد جاسوس‌ها (۱ تا ۴):</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn sec" id="sp-sm" style="padding:4px 12px;">-</button>
              <strong style="min-width:24px;text-align:center;">${toFa(spyCount)}</strong>
              <button class="btn sec" id="sp-sp" style="padding:4px 12px;">+</button>
            </div>
          </div>
          <div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:6px;">نام بازیکنان (اختیاری):</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:170px;overflow-y:auto;margin-bottom:12px;">
            ${Array.from({length: pCount}, (_, i) => `<input class="inp sp-nm" data-i="${i}" value="${names[i] || ''}" placeholder="بازیکن ${toFa(i+1)}" style="padding:7px 9px;font-size:12.5px;" />`).join('')}
          </div>
          <button class="btn" id="sp-go" style="width:100%;padding:12px;">پخش نقش‌ها و شروع بازی</button>
        </div>`;

      root.querySelectorAll('.sp-nm').forEach(inp => inp.oninput = () => { names[+inp.dataset.i] = inp.value; localStorage.setItem('cb_pnames', JSON.stringify(names)); });
      document.getElementById('sp-pm').onclick = () => { if (pCount > 3) { pCount--; drawSetup(); } };
      document.getElementById('sp-pp').onclick = () => { if (pCount < 15) { pCount++; drawSetup(); } };
      document.getElementById('sp-sm').onclick = () => { if (spyCount > 1) { spyCount--; drawSetup(); } };
      document.getElementById('sp-sp').onclick = () => { if (spyCount < Math.min(4, pCount - 1)) { spyCount++; drawSetup(); } };
      document.getElementById('sp-go').onclick = startDeal;
    };

    const startDeal = () => {
      const loc = SPYFALL_LOCATIONS[Math.floor(Math.random() * SPYFALL_LOCATIONS.length)];
      const spySet = new Set();
      while (spySet.size < spyCount) spySet.add(Math.floor(Math.random() * pCount));
      let idx = 0, revealed = false;

      const drawCard = () => {
        const pname = getName(idx);
        const isSpy = spySet.has(idx);
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><span>نفر ${toFa(idx+1)} از ${toFa(pCount)}</span><strong>نوبت ${pname}</strong></div>
            <p style="font-size:13px;color:var(--ink-2);">گوشی را بدهید به <strong>${pname}</strong> و فقط خودش دکمه زیر را بزند:</p>
            <div style="padding:26px 14px;border-radius:14px;background:var(--bg);border:1.5px solid var(--border);margin:14px 0;">
              ${revealed
                ? (isSpy
                    ? `<div style="font-size:24px;font-weight:800;color:var(--danger);">تو جاسوس هستی!</div><div style="font-size:12.5px;color:var(--ink-2);margin-top:8px;">مکان را نمی‌دانی — با گوش دادن به بقیه مکان را حدس بزن و لو نرو.</div>`
                    : `<div style="font-size:12.5px;color:var(--ink-3);">مکان شما:</div><div style="font-size:25px;font-weight:800;color:var(--accent);margin-top:4px;">${loc}</div><div style="font-size:12px;color:var(--ink-2);margin-top:8px;">شهروند عادی هستی؛ سوالاتی بپرس که جاسوس لو برود اما مکان را لو نده!</div>`)
                : `<div style="font-size:22px;font-weight:800;color:var(--ink-3);">••••••••</div>`
              }
            </div>
            <button class="btn ${revealed?'gold':''}" id="sp-act" style="width:100%;padding:12px;">${revealed ? 'مخفی کن و بده نفر بعدی' : `نمایش نقش ${pname}`}</button>
          </div>`;

        document.getElementById('sp-act').onclick = () => {
          SFX.click();
          if (!revealed) { revealed = true; drawCard(); }
          else {
            revealed = false; idx++;
            if (idx >= pCount) startRound(loc, spySet);
            else drawCard();
          }
        };
      };
      drawCard();
    };

    const startRound = (loc, spySet) => {
      timeLeft = 480;
      let showList = false, showAns = false;
      const drawPlay = () => {
        const m = Math.floor(timeLeft / 60), s = timeLeft % 60;
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><strong>بازی شروع شد!</strong><strong id="sp-tmr" style="color:var(--danger);">${toFa(m)}:${toFa(String(s).padStart(2,'0'))}</strong></div>
            <p style="font-size:13px;color:var(--ink-2);">نوبتی از هم سوال بپرسید تا جاسوس را پیدا کنید.</p>
            <div style="display:flex;gap:6px;margin-bottom:10px;">
              <button class="btn sec" id="sp-locs" style="flex:1;">${showList?'بستن لیست مکان‌ها':'لیست مکان‌ها (برای جاسوس)'}</button>
              <button class="btn danger" id="sp-rev" style="flex:1;">${showAns?'مخفی کردن جواب':'افشای جاسوس و مکان'}</button>
            </div>
            ${showAns ? `<div style="background:var(--danger-soft);border:1px solid var(--danger);border-radius:10px;padding:12px;margin-bottom:10px;text-align:right;">
              <div><strong>مکان:</strong> ${loc}</div>
              <div style="margin-top:4px;"><strong>جاسوس‌ها:</strong> ${[...spySet].map(i => getName(i)).join('، ')}</div>
            </div>` : ''}
            ${showList ? `<div style="max-height:210px;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:4px;text-align:right;font-size:11.5px;background:var(--bg);padding:8px;border-radius:10px;margin-bottom:10px;">
              ${SPYFALL_LOCATIONS.map(l => `<div style="padding:3px 6px;background:var(--surface);border-radius:5px;">${l}</div>`).join('')}
            </div>` : ''}
            <button class="btn" id="sp-new" style="width:100%;">دور جدید</button>
          </div>`;
        document.getElementById('sp-locs').onclick = () => { showList = !showList; drawPlay(); };
        document.getElementById('sp-rev').onclick = () => { showAns = !showAns; drawPlay(); };
        document.getElementById('sp-new').onclick = drawSetup;
      };
      drawPlay();
      tmr = setInterval(() => {
        timeLeft--;
        const el = document.getElementById('sp-tmr');
        if (el) el.textContent = `${toFa(Math.floor(Math.max(0,timeLeft)/60))}:${toFa(String(Math.max(0,timeLeft)%60).padStart(2,'0'))}`;
        if (timeLeft <= 0) { clearInterval(tmr); SFX.bad(); showToast('زمان تمام شد! رأی‌گیری کنید'); }
      }, 1000);
    };

    drawSetup();
  },

  // 2. MAFIA (4-16 Players, Custom Names, 16 Adjustable Roles + Full Explanations + God Sheet)
  mafia(root) {
    let pCount = 7, names = JSON.parse(localStorage.getItem('cb_pnames') || '[]');
    let counts = {};
    MAFIA_ROLES.forEach(r => counts[r.id] = r.def);
    const getName = i => (names[i] && names[i].trim()) ? names[i].trim() : `بازیکن ${toFa(i + 1)}`;

    const totalSelected = () => Object.values(counts).reduce((a, b) => a + b, 0);

    const drawSetup = () => {
      const tot = totalSelected();
      root.innerHTML = `
        <div class="panel" style="text-align:right;">
          <div class="hud"><strong>مافیا حرفه‌ای</strong><span>انتخاب‌شده: ${toFa(tot)} از ${toFa(pCount)}</span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-weight:700;font-size:13.5px;">تعداد بازیکنان (۴ تا ۱۶):</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <button class="btn sec" id="mf-pm" style="padding:4px 12px;">-</button>
              <strong>${toFa(pCount)}</strong>
              <button class="btn sec" id="mf-pp" style="padding:4px 12px;">+</button>
            </div>
          </div>

          <div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:5px;">نام بازیکنان:</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;max-height:115px;overflow-y:auto;margin-bottom:10px;">
            ${Array.from({length: pCount}, (_, i) => `<input class="inp mf-nm" data-i="${i}" value="${names[i] || ''}" placeholder="بازیکن ${toFa(i+1)}" style="padding:6px 8px;font-size:12px;" />`).join('')}
          </div>

          <div style="font-size:12px;font-weight:700;color:var(--ink-2);margin-bottom:5px;">تنظیم نقش‌ها (کمبود خودکار با شهروند ساده پر می‌شود):</div>
          <div style="max-height:210px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
            ${MAFIA_ROLES.map(r => `
              <div style="background:var(--bg);border:1px solid var(--border);border-radius:9px;padding:8px 10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <div>
                    <strong style="font-size:13px;color:${r.col};">${r.name}</strong>
                    <span class="tag" style="margin-right:4px;">${r.team}</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <button class="btn sec mf-rm" data-id="${r.id}" style="padding:2px 9px;">-</button>
                    <strong style="min-width:18px;text-align:center;">${toFa(counts[r.id])}</strong>
                    <button class="btn sec mf-rp" data-id="${r.id}" style="padding:2px 9px;">+</button>
                  </div>
                </div>
                <div style="font-size:11px;color:var(--ink-2);margin-top:4px;line-height:1.45;">${r.desc}</div>
              </div>
            `).join('')}
          </div>
          <button class="btn" id="mf-go" style="width:100%;padding:12px;">پخش نقش‌ها با نام بازیکنان</button>
        </div>`;

      root.querySelectorAll('.mf-nm').forEach(inp => inp.oninput = () => { names[+inp.dataset.i] = inp.value; localStorage.setItem('cb_pnames', JSON.stringify(names)); });
      document.getElementById('mf-pm').onclick = () => { if (pCount > 4) { pCount--; drawSetup(); } };
      document.getElementById('mf-pp').onclick = () => { if (pCount < 16) { pCount++; drawSetup(); } };
      root.querySelectorAll('.mf-rm').forEach(b => b.onclick = () => { const id=b.dataset.id; if (counts[id] > 0) { counts[id]--; drawSetup(); } });
      root.querySelectorAll('.mf-rp').forEach(b => b.onclick = () => { const id=b.dataset.id, r=MAFIA_ROLES.find(x=>x.id===id); if (counts[id] < r.max && totalSelected() < pCount) { counts[id]++; drawSetup(); } else showToast('به سقف تعداد بازیکنان رسیدید'); });

      document.getElementById('mf-go').onclick = () => {
        const deck = [];
        MAFIA_ROLES.forEach(r => { for (let k = 0; k < counts[r.id]; k++) deck.push(r); });
        const citRole = MAFIA_ROLES.find(r => r.id === 'citizen');
        while (deck.length < pCount) deck.push(citRole);
        while (deck.length > pCount) deck.pop();
        deck.sort(() => Math.random() - 0.5);

        const assigned = Array.from({length: pCount}, (_, i) => ({ player: getName(i), role: deck[i] }));
        let idx = 0, revealed = false;

        const drawDeal = () => {
          const cur = assigned[idx];
          root.innerHTML = `
            <div class="panel">
              <div class="hud"><span>نفر ${toFa(idx+1)} از ${toFa(pCount)}</span><strong>نوبت ${cur.player}</strong></div>
              <p style="font-size:13px;color:var(--ink-2);">گوشی را بدهید به <strong>${cur.player}</strong>:</p>
              <div style="padding:22px 14px;border-radius:14px;background:var(--bg);border:1.5px solid var(--border);margin:14px 0;">
                ${revealed
                  ? `<div class="tag" style="margin-bottom:6px;display:inline-block;">تیم ${cur.role.team}</div>
                     <div style="font-size:24px;font-weight:800;color:${cur.role.col};">${cur.role.name}</div>
                     <div style="font-size:12.5px;color:var(--ink-2);margin-top:10px;line-height:1.65;">${cur.role.desc}</div>`
                  : `<div style="font-size:22px;font-weight:800;color:var(--ink-3);">••••••••</div>`
                }
              </div>
              <button class="btn ${revealed?'gold':''}" id="mf-act" style="width:100%;padding:12px;">${revealed ? 'مخفی کن و بده نفر بعد' : `نمایش نقش ${cur.player}`}</button>
            </div>`;
          document.getElementById('mf-act').onclick = () => {
            SFX.click();
            if (!revealed) { revealed = true; drawDeal(); }
            else { revealed = false; idx++; if (idx >= pCount) drawGodSheet(assigned); else drawDeal(); }
          };
        };
        drawDeal();
      };
    };

    const drawGodSheet = assigned => {
      let open = false;
      const dr = () => {
        root.innerHTML = `
          <div class="panel" style="text-align:right;">
            <div class="hud"><strong>همه نقش‌ها پخش شد!</strong><span>برگه گرداننده (گاد)</span></div>
            <p style="font-size:12.5px;color:var(--ink-2);">گوشی را بدهید به <strong>گرداننده</strong> تا لیست کامل اسامی و نقش‌ها را ببیند:</p>
            <button class="btn gold" id="mf-god" style="width:100%;margin-bottom:10px;">${open ? 'مخفی کردن لیست نقش‌ها' : 'نمایش لیست کامل نقش‌ها برای گرداننده'}</button>
            ${open ? `<div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px;">
              ${assigned.map(a => `<div style="display:flex;justify-content:space-between;background:var(--bg);padding:8px 10px;border-radius:8px;border:1px solid var(--border);">
                <strong>${a.player}</strong>
                <span style="font-weight:800;color:${a.role.col};">${a.role.name} (${a.role.team})</span>
              </div>`).join('')}
            </div>` : ''}
            <button class="btn sec" id="mf-rst" style="width:100%;">شروع دست جدید</button>
          </div>`;
        document.getElementById('mf-god').onclick = () => { open = !open; dr(); };
        document.getElementById('mf-rst').onclick = drawSetup;
      };
      dr();
    };

    drawSetup();
  },

  // 3. ADABAZI (2-4 Teams, Custom Team Names, Adjustable Timer, 10 Categories / 160+ Prompts)
  adabazi(root) {
    let teamCount = 2, teamNames = ['تیم الف','تیم ب','تیم ج','تیم د'], scores = [0,0,0,0];
    let turn = 0, roundSec = 60, timeLeft = 60, running = false, tmr = null;
    const cats = Object.keys(ADABAZI_MEGA);
    let curCat = cats[0], word = '';
    const pickWord = () => { const arr = ADABAZI_MEGA[curCat]; word = arr[Math.floor(Math.random() * arr.length)]; };
    pickWord();
    window.setCleanup(() => clearInterval(tmr));

    const drawSetup = () => {
      clearInterval(tmr); running = false;
      root.innerHTML = `
        <div class="panel" style="text-align:right;">
          <div class="hud"><strong>تنظیمات ادابازی</strong><span>۱۰ موضوع | ۱۶۰+ عبارت</span></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-weight:700;font-size:13px;">تعداد تیم‌ها:</span>
            <div class="segmented" id="ab-tc">
              <button class="seg-btn ${teamCount===2?'active':''}" data-c="2">۲ تیم</button>
              <button class="seg-btn ${teamCount===3?'active':''}" data-c="3">۳ تیم</button>
              <button class="seg-btn ${teamCount===4?'active':''}" data-c="4">۴ تیم</button>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-weight:700;font-size:13px;">زمان هر نوبت:</span>
            <div class="segmented" id="ab-ts">
              ${[30,60,90,120].map(s => `<button class="seg-btn ${roundSec===s?'active':''}" data-s="${s}">${toFa(s)} ثانیه</button>`).join('')}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;">
            ${Array.from({length: teamCount}, (_, i) => `<input class="inp ab-tn" data-i="${i}" value="${teamNames[i]}" placeholder="نام تیم ${toFa(i+1)}" style="padding:7px 9px;font-size:12.5px;" />`).join('')}
          </div>
          <button class="btn" id="ab-start" style="width:100%;padding:12px;">شروع مسابقه ادابازی</button>
        </div>`;

      root.querySelectorAll('#ab-tc .seg-btn').forEach(b => b.onclick = () => { teamCount = +b.dataset.c; drawSetup(); });
      root.querySelectorAll('#ab-ts .seg-btn').forEach(b => b.onclick = () => { roundSec = +b.dataset.s; drawSetup(); });
      root.querySelectorAll('.ab-tn').forEach(inp => inp.oninput = () => { teamNames[+inp.dataset.i] = inp.value.trim() || `تیم ${toFa(+inp.dataset.i+1)}`; });
      document.getElementById('ab-start').onclick = () => { scores = [0,0,0,0]; turn = 0; timeLeft = roundSec; drawPlay(); };
    };

    const drawPlay = () => {
      root.innerHTML = `
        <div class="panel">
          <div style="display:grid;grid-template-columns:repeat(${teamCount},1fr);gap:5px;margin-bottom:10px;">
            ${Array.from({length:teamCount},(_,i)=>`<div style="padding:6px 4px;border-radius:8px;border:1.5px solid ${i===turn?'var(--accent)':'var(--border)'};background:${i===turn?'var(--accent-soft)':'var(--bg)'};">
              <div style="font-size:11px;font-weight:700;">${teamNames[i]}</div>
              <div style="font-size:18px;font-weight:800;">${toFa(scores[i])}</div>
            </div>`).join('')}
          </div>

          <div style="display:flex;gap:4px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;">
            ${cats.map(c => `<button class="btn ${c===curCat?'':'sec'}" data-c="${c}" style="padding:4px 9px;font-size:11.5px;white-space:nowrap;">${c}</button>`).join('')}
          </div>

          <div class="hud"><span>نوبت: <strong>${teamNames[turn]}</strong></span><strong id="ab-tm" style="color:var(--danger);font-size:16px;">زمان: ${toFa(timeLeft)}</strong></div>

          <div style="padding:26px 12px;border-radius:14px;background:var(--bg);border:1.5px solid var(--border);margin:10px 0;">
            <div style="font-size:11px;color:var(--ink-3);margin-bottom:4px;">${curCat}</div>
            <div style="font-size:23px;font-weight:800;color:var(--accent);">${running ? word : 'برای دیدن کلمه و شروع زمان بزن'}</div>
          </div>

          ${running ? `
            <div style="display:flex;gap:8px;">
              <button class="btn" id="ab-ok" style="flex:1;padding:12px;">درست حدس زدند (+۱)</button>
              <button class="btn sec" id="ab-sk" style="padding:12px;">رد کردن</button>
            </div>
          ` : `
            <button class="btn gold" id="ab-go" style="width:100%;padding:12px;">شروع تایمر برای ${teamNames[turn]}</button>
          `}
        </div>`;

      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { curCat = b.dataset.c; pickWord(); drawPlay(); });
      if (!running) {
        document.getElementById('ab-go').onclick = () => {
          running = true; timeLeft = roundSec; pickWord(); SFX.click(); drawPlay();
          clearInterval(tmr);
          tmr = setInterval(() => {
            timeLeft--;
            const el = document.getElementById('ab-tm');
            if (el) el.textContent = `زمان: ${toFa(Math.max(0, timeLeft))}`;
            if (timeLeft <= 0) {
              clearInterval(tmr); running = false; SFX.bad();
              showToast(`زمان ${teamNames[turn]} تمام شد!`);
              turn = (turn + 1) % teamCount; timeLeft = roundSec; drawPlay();
            }
          }, 1000);
        };
      } else {
        document.getElementById('ab-ok').onclick = () => { scores[turn]++; SFX.win(); pickWord(); drawPlay(); };
        document.getElementById('ab-sk').onclick = () => { SFX.click(); pickWord(); drawPlay(); };
      }
    };

    drawSetup();
  }
};