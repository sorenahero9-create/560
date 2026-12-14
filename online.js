window.ONLINE_HUB = (() => {
  let isOnline = navigator.onLine;
  let mqttLoaded = false, client = null, roomCode = '', playerName = localStorage.getItem('cb_pname') || 'بازیکن';

  async function verifyInternet() {
    if (!navigator.onLine) { isOnline = false; updateDot(); return false; }
    try {
      const ctrl = new AbortController();
      const id = setTimeout(() => ctrl.abort(), 3500);
      await fetch('https://www.google.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
      clearTimeout(id);
      isOnline = true;
    } catch {
      isOnline = false;
    }
    updateDot();
    return isOnline;
  }

  function updateDot() {
    const dot = document.getElementById('netDot');
    if (dot) dot.className = 'online-dot' + (isOnline ? '' : ' off');
  }
  window.addEventListener('online', verifyInternet);
  window.addEventListener('offline', () => { isOnline = false; updateDot(); });

  function ensureMqtt(cb) {
    if (window.mqtt) { cb(); return; }
    if (mqttLoaded) return;
    mqttLoaded = true;
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/mqtt/dist/mqtt.min.js';
    s.onload = () => cb();
    s.onerror = () => showToast('اتصال سرور اتاق آنلاین برقرار نشد');
    document.head.appendChild(s);
  }

  async function renderHub(container) {
    container.innerHTML = '<div class="panel" style="margin:20px auto;">در حال بررسی اتصال اینترنت...</div>';
    const ok = await verifyInternet();
    if (!ok) {
      container.innerHTML = `
        <div class="offline-gate">
          <div style="font-size:36px;margin-bottom:10px;">📡</div>
          <h2 style="margin:0 0 8px;color:var(--danger);font-size:19px;">باید برای بازی انلاین انلاین باشید</h2>
          <p style="font-size:13px;color:var(--ink-2);margin-bottom:16px;">اتصال اینترنت خود را روشن کنید و دوباره تلاش کنید. همه بازی‌های آفلاین همچنان در دسترس هستند.</p>
          <button class="btn" id="on-retry">بررسی مجدد اتصال</button>
        </div>`;
      document.getElementById('on-retry').onclick = () => renderHub(container);
      return;
    }

    container.innerHTML = `
      <div class="online-room-box">
        <div>
          <strong style="color:var(--accent);font-size:14px;">مرکز ۳۰ بازی آنلاین کافه‌بازی</strong>
          <div style="font-size:11.5px;color:var(--ink-2);">بازی آنلاین با کد اتاق ۴ رقمی یا لیگ روزانه آنلاین (پاداش ۲ برابر سکه)</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="on-pname" class="inp" value="${playerName}" placeholder="نام شما..." style="width:130px;padding:6px 10px;" />
          <button class="btn sec" id="on-save-name">ذخیره نام</button>
        </div>
      </div>
      <div class="grid">
        ${ONLINE_GAMES.map((g, idx) => `
          <div class="card" data-oid="${g.id}">
            <div class="card-head">
              <div class="card-icon ${g.mode.startsWith('room')?'multi':'gold'}">${ICONS.bolt}</div>
              <div class="badges-col">
                <span class="tag mp">آنلاین ${toFa(idx+1)}</span>
                ${g.mode.startsWith('room')?'<span class="tag ult">کد اتاق زنده</span>':''}
              </div>
            </div>
            <div>
              <div class="card-title">${g.title}</div>
              <div class="card-sub">${g.sub}</div>
            </div>
          </div>
        `).join('')}
      </div>`;

    document.getElementById('on-save-name').onclick = () => {
      playerName = document.getElementById('on-pname').value.trim() || 'بازیکن';
      localStorage.setItem('cb_pname', playerName);
      window.mirrorSave();
      showToast(`نام آنلاین شما ثبت شد: ${playerName}`);
    };

    container.querySelectorAll('[data-oid]').forEach(card => card.onclick = async () => {
      if (!(await verifyInternet())) { renderHub(container); return; }
      const og = ONLINE_GAMES.find(x => x.id === card.dataset.oid);
      if (og.mode === 'room_dooz') openOnlineRoomDooz();
      else if (og.mode === 'room_rps') openOnlineRoomRPS();
      else window.openGameById(og.base, (new Date().getDate()), true, og.title);
    });
  }

  // Real Live Online Room-Code Dooz (Over EMQX Public WSS Broker)
  function openOnlineRoomDooz() {
    window.openCustomStage('دوز آنلاین (اتاق زنده)', (root, onWin) => {
      let board = Array(9).fill(''), mySym = '×', turn = '×', connected = false, code = '';
      const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      const chk = () => { for(const[x,y,z]of wins)if(board[x]&&board[x]===board[y]&&board[x]===board[z])return board[x]; return board.includes('')?null:'draw'; };

      const closeConn = () => { if (client) { try { client.end(true); } catch {} client = null; } };
      window.setCleanup(closeConn);

      const joinRoom = (c, sym) => {
        code = c; mySym = sym; board = Array(9).fill(''); turn = '×';
        ensureMqtt(() => {
          closeConn();
          client = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt');
          const topic = `cafebazi/v4/dooz/${code}`;
          client.on('connect', () => {
            connected = true;
            client.subscribe(topic);
            showToast(`متصل به اتاق ${code}`);
            drawBoard();
          });
          client.on('message', (_, payload) => {
            try {
              const d = JSON.parse(payload.toString());
              if (d.type === 'move' && board[d.i] === '') {
                board[d.i] = d.sym; turn = d.sym === '×' ? '○' : '×'; SFX.click();
                const w = chk();
                if (w) { if (w === mySym) { SFX.win(); onWin(40); showToast('برنده بازی آنلاین شدی! +۴۰ سکه'); } else showToast(w==='draw'?'مساوی شد!':'حریف برنده شد'); }
                drawBoard();
              }
            } catch {}
          });
        });
      };

      const drawBoard = () => {
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><strong>اتاق: ${code}</strong><span>مهره شما: ${mySym} | نوبت: ${turn}</span></div>
            <div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">
              ${board.map((v,i)=>`<div class="tile" data-i="${i}" style="height:82px;line-height:58px;font-size:32px;">${v}</div>`).join('')}
            </div>
            <div style="font-size:12px;color:var(--ink-2);margin-top:8px;">کد اتاق <strong>${code}</strong> را به دوستت بده تا از گوشی خودش وارد شود</div>
          </div>`;
        root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
          const i = +t.dataset.i;
          if (!connected || turn !== mySym || board[i] || chk()) return;
          client.publish(`cafebazi/v4/dooz/${code}`, JSON.stringify({ type:'move', i, sym: mySym }));
        });
      };

      root.innerHTML = `
        <div class="panel">
          <h3 style="margin-top:0;">ساخت یا ورود به اتاق آنلاین دوز</h3>
          <button class="btn" id="mk-rm" style="width:100%;margin-bottom:12px;">ساخت اتاق جدید (شما مهره ×)</button>
          <div style="display:flex;gap:6px;">
            <input id="rm-in" class="inp" placeholder="کد ۴ رقمی اتاق دوستت..." />
            <button class="btn gold" id="jn-rm">ورود (مهره ○)</button>
          </div>
        </div>`;
      document.getElementById('mk-rm').onclick = () => joinRoom(String(1000 + Math.floor(Math.random()*9000)), '×');
      document.getElementById('jn-rm').onclick = () => { const c = document.getElementById('rm-in').value.trim(); if (c.length>=4) joinRoom(c, '○'); else showToast('کد ۴ رقمی وارد کن'); };
    });
  }

  // Real Live Online Room-Code Rock-Paper-Scissors
  function openOnlineRoomRPS() {
    window.openCustomStage('سنگ‌کاغذقیچی آنلاین', (root, onWin) => {
      let code='', role='p1', myPick=null, oppPick=null;
      const closeConn = () => { if (client) { try { client.end(true); } catch {} client = null; } };
      window.setCleanup(closeConn);

      const startRoom = (c, r) => {
        code = c; role = r; myPick = null; oppPick = null;
        ensureMqtt(() => {
          closeConn();
          client = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt');
          const topic = `cafebazi/v4/rps/${code}`;
          client.on('connect', () => { client.subscribe(topic); showToast(`اتاق ${code} آماده است`); draw(); });
          client.on('message', (_, p) => {
            try {
              const d = JSON.parse(p.toString());
              if (d.role !== role) { oppPick = d.pick; checkResult(); }
            } catch {}
          });
        });
      };

      const checkResult = () => {
        if (!myPick || !oppPick) { draw(); return; }
        const names = { r:'سنگ', p:'کاغذ', s:'قیچی' };
        let res = 'مساوی شد!';
        if ((myPick==='r'&&oppPick==='s')||(myPick==='p'&&oppPick==='r')||(myPick==='s'&&oppPick==='p')) { res='تو بردی! +۳۰ سکه'; onWin(30); SFX.win(); }
        else if (myPick !== oppPick) { res='حریف برد!'; SFX.bad(); }
        showToast(`تو: ${names[myPick]} | حریف: ${names[oppPick]} — ${res}`);
        setTimeout(() => { myPick=null; oppPick=null; draw(); }, 1800);
        draw();
      };

      const draw = () => {
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><strong>اتاق: ${code}</strong><span>${myPick?'منتظر انتخاب حریف...':'انتخاب کن!'}</span></div>
            <div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">
              <button class="tile ${myPick==='r'?'ok':''}" data-p="r" style="padding:20px 6px;">سنگ ✊</button>
              <button class="tile ${myPick==='p'?'ok':''}" data-p="p" style="padding:20px 6px;">کاغذ ✋</button>
              <button class="tile ${myPick==='s'?'ok':''}" data-p="s" style="padding:20px 6px;">قیچی ✌️</button>
            </div>
          </div>`;
        root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
          if (myPick) return; myPick = b.dataset.p; SFX.click();
          client.publish(`cafebazi/v4/rps/${code}`, JSON.stringify({ role, pick: myPick }));
          checkResult();
        });
      };

      root.innerHTML = `
        <div class="panel">
          <h3 style="margin-top:0;">اتاق آنلاین سنگ‌کاغذقیچی</h3>
          <button class="btn" id="rps-mk" style="width:100%;margin-bottom:12px;">ساخت اتاق جدید</button>
          <div style="display:flex;gap:6px;">
            <input id="rps-in" class="inp" placeholder="کد ۴ رقمی..." />
            <button class="btn gold" id="rps-jn">ورود به اتاق</button>
          </div>
        </div>`;
      document.getElementById('rps-mk').onclick = () => startRoom(String(1000+Math.floor(Math.random()*9000)), 'p1');
      document.getElementById('rps-jn').onclick = () => { const c=document.getElementById('rps-in').value.trim(); if(c.length>=4) startRoom(c,'p2'); else showToast('کد ۴ رقمی وارد کن'); };
    });
  }

  return { renderHub, verifyInternet };
})();