window.SHOP_HUB = (() => {
  let subTab = 'themes';

  function render(container) {
    const owned = window.getOwned();
    const eq = window.getEquip();
    const hasUltimate = owned.includes('ultimate_skin');

    // Remove PC-only Cursor tab for mobile players!
    const tabs = [
      { id:'themes', label:'رنگ‌بندی و تم' },
      { id:'boards', label:'پوسته بازی‌ها' },
      { id:'cards', label:'کاور و کارت‌ها' },
      ...(!IS_MOBILE ? [{ id:'cursors', label:'نشانگر موس (PC)' }] : []),
      { id:'ultimate', label:'پوسته نهایی (ویژه)' },
      { id:'backup', label:'پشتیبان‌گیری سکه' }
    ];

    let bodyHtml = '';

    if (subTab === 'ultimate') {
      const active = eq.ultimate === true;
      bodyHtml = `
        <div class="ultimate-hero">
          <div style="font-size:12px;font-weight:700;color:#D4A146;">ULTIMATE EDITION 2026</div>
          <h2>پوسته نهایی کافه‌بازی (ارتقا از ۲۰۰۵ به ۲۰۲۶)</h2>
          <p style="font-size:13.5px;opacity:.9;line-height:1.7;">با فعال‌سازی پوسته نهایی، کل وب‌سایت و اپلیکیشن دگرگون می‌شود و امکانات اختصاصی زیر برای همیشه باز می‌شوند:</p>
          <ul>
            <li>باز شدن <strong>۶ بازی آفلاین اختصاصی جدید</strong> (پازل ۱۵، حافظه سیمون، برج هانوی، تیراندازی هدف، خاموش‌کردن چراغ‌ها، تست سرعت پرو)</li>
            <li>۴ ترکیب رنگی ویژه ۲۰۲۶ (عاج و طلا، ابسیدین مات، زمرد سلطنتی، کویر و سفال) در نوار بالا</li>
            <li>لوگوی هندسی اختصاصی و انیمیشن‌های نرم استودیویی</li>
            <li>موتور صدای ارتقایافته چندهارمونیک به جای افکت‌های ساده</li>
          </ul>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <strong style="font-size:18px;color:#F0C465;">قیمت: ۱,۰۰۰,۰۰۰ سکه</strong>
            ${hasUltimate
              ? `<button class="btn gold" id="ult-toggle">${active ? 'فعال است (بازگشت به حالت عادی)' : 'فعال‌سازی پوسته نهایی'}</button>`
              : `<button class="btn gold" id="ult-buy">خرید پوسته نهایی (۱,۰۰۰,۰۰۰ سکه)</button>`
            }
          </div>
        </div>`;
    } else if (subTab === 'backup') {
      bodyHtml = `
        <div class="panel" style="max-width:100%;text-align:right;">
          <h3 style="margin-top:0;">حفظ صددرصدی سکه‌ها و خریدها در آپدیت‌ها</h3>
          <p style="font-size:13px;color:var(--ink-2);line-height:1.7;">سکه‌ها و مراحل شما به‌صورت خودکار در حافظه دستگاه ذخیره می‌شوند. برای اطمینان کامل هنگام نصب آپدیت یا تغییر گوشی، کد پشتیبان خود را کپی کنید:</p>
          <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
            <button class="btn" id="bk-exp">ساخت و کپی کد پشتیبان</button>
          </div>
          <textarea id="bk-box" class="inp" rows="3" placeholder="کد پشتیبان را اینجا پیست کنید تا سکه‌ها و خریدها برگردد..."></textarea>
          <button class="btn sec" id="bk-imp" style="margin-top:8px;">بازیابی اطلاعات از کد بالا</button>
        </div>`;
    } else {
      const list = SHOP_ITEMS[subTab] || [];
      const keyMap = { themes:'theme', boards:'board', cards:'cards', cursors:'cursor' };
      const eqKey = keyMap[subTab];

      bodyHtml = `<div class="grid">${list.map(item => {
        const isOwned = item.price === 0 || owned.includes(`${subTab}_${item.id}`);
        const isEq = eq[eqKey] === item.id;
        return `
          <div class="shop-card">
            <div>
              ${item.bg ? `<div class="swatch" style="background:${item.bg};color:${item.fg};margin-bottom:8px;">${item.name}</div>` : `<div class="card-title">${item.name}</div>`}
              ${item.desc ? `<div class="card-sub">${item.desc}</div>` : ''}
            </div>
            <button class="btn ${isEq?'sec':(isOwned?'':'gold')}" data-buy="${item.id}" data-price="${item.price}" style="width:100%;">
              ${isEq ? 'فعال است ✓' : (isOwned ? 'فعال‌سازی' : `خرید (${toFa(item.price)} سکه)`)}
            </button>
          </div>`;
      }).join('')}</div>`;
    }

    container.innerHTML = `
      <div class="shop-subtabs">
        ${tabs.map(t => `<button class="tab ${subTab===t.id?'active':''}" data-st="${t.id}">${t.label}</button>`).join('')}
      </div>
      ${bodyHtml}`;

    container.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { subTab = b.dataset.st; render(container); });

    if (subTab === 'ultimate') {
      const buyBtn = document.getElementById('ult-buy');
      if (buyBtn) buyBtn.onclick = () => {
        if (window.spendCoins(1000000)) {
          window.addOwned('ultimate_skin');
          window.setEquip('ultimate', true);
          SFX.win(); showToast('پوسته نهایی ۲۰۲۶ با موفقیت خریداری و فعال شد!');
          render(container);
        } else showToast('برای پوسته نهایی به ۱,۰۰۰,۰۰۰ سکه نیاز دارید');
      };
      const togBtn = document.getElementById('ult-toggle');
      if (togBtn) togBtn.onclick = () => {
        window.setEquip('ultimate', !eq.ultimate);
        SFX.win(); render(container);
      };
    } else if (subTab === 'backup') {
      document.getElementById('bk-exp').onclick = () => {
        const code = window.exportSaveCode();
        document.getElementById('bk-box').value = code;
        navigator.clipboard?.writeText(code).catch(()=>{});
        showToast('کد پشتیبان ساخته و کپی شد');
      };
      document.getElementById('bk-imp').onclick = () => {
        const code = document.getElementById('bk-box').value.trim();
        if (window.importSaveCode(code)) { showToast('سکه‌ها و خریدها با موفقیت بازیابی شد!'); render(container); }
        else showToast('کد پشتیبان نامعتبر است');
      };
    } else {
      const keyMap = { themes:'theme', boards:'board', cards:'cards', cursors:'cursor' };
      const eqKey = keyMap[subTab];
      container.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => {
        const id = btn.dataset.buy, price = +btn.dataset.price, ownKey = `${subTab}_${id}`;
        if (price === 0 || owned.includes(ownKey)) {
          window.setEquip(eqKey, id); SFX.click(); render(container);
        } else if (window.spendCoins(price)) {
          window.addOwned(ownKey); window.setEquip(eqKey, id); SFX.win();
          showToast('خرید انجام و فعال شد!'); render(container);
        } else showToast('سکه کافی نیست');
      });
    }
  }

  return { render };
})();