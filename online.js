// Zero-dependency MQTT 3.1.1 over Native Browser WebSocket (No external CDN needed!)
class MiniMQTT {
  constructor(urls) {
    this.urls = urls;
    this.ws = null;
    this.subs = new Map();
    this.pingTmr = null;
    this.closed = false;
  }
  _encStr(s) {
    const b = new TextEncoder().encode(s);
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 255; out[1] = b.length & 255; out.set(b, 2);
    return out;
  }
  _encLen(len) {
    const out = [];
    do { let d = len % 128; len = Math.floor(len / 128); if (len > 0) d |= 128; out.push(d); } while (len > 0);
    return new Uint8Array(out);
  }
  _pkt(type, body) {
    const rl = this._encLen(body.length);
    const p = new Uint8Array(1 + rl.length + body.length);
    p[0] = type; p.set(rl, 1); p.set(body, 1 + rl.length);
    return p;
  }
  connect() {
    return new Promise((resolve, reject) => {
      let i = 0;
      const tryNext = () => {
        if (this.closed || i >= this.urls.length) { reject(new Error('All brokers failed')); return; }
        const url = this.urls[i++];
        let done = false;
        try {
          const ws = new WebSocket(url, 'mqtt');
          ws.binaryType = 'arraybuffer';
          const to = setTimeout(() => { if (!done) { done = true; try { ws.close(); } catch {} tryNext(); } }, 4500);
          ws.onopen = () => {
            const cid = this._encStr('cb_' + Math.random().toString(36).slice(2, 10));
            const vh = new Uint8Array([0,4,77,81,84,84, 4, 2, 0,30]);
            const body = new Uint8Array(vh.length + cid.length);
            body.set(vh, 0); body.set(cid, vh.length);
            ws.send(this._pkt(0x10, body));
          };
          ws.onmessage = ev => {
            const buf = new Uint8Array(ev.data);
            const pt = buf[0] & 0xF0;
            if (pt === 0x20 && !done) {
              done = true; clearTimeout(to); this.ws = ws;
              this.pingTmr = setInterval(() => { if (this.ws && this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); }, 20000);
              resolve(url);
            } else if (pt === 0x30) {
              let pos = 1, mult = 1, rem = 0, b;
              do { b = buf[pos++]; rem += (b & 127) * mult; mult *= 128; } while (b & 128);
              const tlen = (buf[pos] << 8) | buf[pos + 1]; pos += 2;
              const topic = new TextDecoder().decode(buf.slice(pos, pos + tlen)); pos += tlen;
              const qos = (buf[0] >> 1) & 3;
              if (qos > 0) pos += 2;
              const msg = new TextDecoder().decode(buf.slice(pos));
              const cb = this.subs.get(topic);
              if (cb) cb(msg);
            }
          };
          ws.onerror = () => { if (!done) { done = true; clearTimeout(to); tryNext(); } };
          ws.onclose = () => { if (!done) { done = true; clearTimeout(to); tryNext(); } };
        } catch { tryNext(); }
      };
      tryNext();
    });
  }
  subscribe(topic, cb) {
    this.subs.set(topic, cb);
    if (!this.ws || this.ws.readyState !== 1) return;
    const tb = this._encStr(topic);
    const body = new Uint8Array(2 + tb.length + 1);
    body[0] = 0; body[1] = 1; body.set(tb, 2); body[2 + tb.length] = 0;
    this.ws.send(this._pkt(0x82, body));
  }
  publish(topic, obj) {
    if (!this.ws || this.ws.readyState !== 1) return;
    const tb = this._encStr(topic);
    const pb = new TextEncoder().encode(JSON.stringify(obj));
    const body = new Uint8Array(tb.length + pb.length);
    body.set(tb, 0); body.set(pb, tb.length);
    this.ws.send(this._pkt(0x30, body));
  }
  close() {
    this.closed = true;
    clearInterval(this.pingTmr);
    if (this.ws) { try { this.ws.close(); } catch {} this.ws = null; }
  }
}

window.ONLINE_HUB = (() => {
  const BROKERS = [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ];
  let isOnline = navigator.onLine;
  let activeClient = null;
  let playerName = localStorage.getItem('cb_pname') || 'بازیکن';
  const myId = 'u' + Math.random().toString(36).slice(2, 8);

  async function verifyInternet() {
    if (!navigator.onLine) { isOnline = false; updateDot(); return false; }
    try {
      const ctrl = new AbortController();
      const id = setTimeout(() => ctrl.abort(), 3500);
      await fetch('https://www.google.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
      clearTimeout(id);
      isOnline = true;
    } catch { isOnline = false; }
    updateDot();
    return isOnline;
  }

  function updateDot() {
    const dot = document.getElementById('netDot');
    if (dot) dot.className = 'online-dot' + (isOnline ? '' : ' off');
  }
  window.addEventListener('online', verifyInternet);
  window.addEventListener('offline', () => { isOnline = false; updateDot(); });

  function closeActive() {
    if (activeClient) { activeClient.close(); activeClient = null; }
    const bar = document.getElementById('onlineMatchBar');
    if (bar) { bar.style.display = 'none'; bar.textContent = ''; }
  }

  async function openRoomClient(topic, onMsg) {
    closeActive();
    const client = new MiniMQTT(BROKERS);
    activeClient = client;
    await client.connect();
    client.subscribe(topic, raw => { try { onMsg(JSON.parse(raw)); } catch {} });
    return client;
  }

  // Unified Real Online Room Lobby Helper
  function renderLobby(root, gameTitle, onReady) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><strong>اتاق آنلاین: ${gameTitle}</strong><span>نام شما: ${playerName}</span></div>
        <p style="font-size:12.5px;color:var(--ink-2);line-height:1.6;">یک اتاق جدید بساز و کد ۴ رقمی را به دوستت بده، یا کد اتاق دوستت را وارد کن تا زنده با هم بازی کنید:</p>
        <button class="btn" id="ol-mk" style="width:100%;padding:12px;margin-bottom:10px;">ساخت اتاق جدید آنلاین</button>
        <div style="display:flex;gap:6px;">
          <input id="ol-in" class="inp" placeholder="کد ۴ رقمی اتاق دوستت..." maxlength="6" />
          <button class="btn gold" id="ol-jn">ورود به اتاق</button>
        </div>
        <div id="ol-st" style="margin-top:10px;font-size:12.5px;font-weight:700;color:var(--accent);"></div>
      </div>`;
    document.getElementById('ol-mk').onclick = () => onReady(String(1000 + Math.floor(Math.random() * 9000)), true);
    document.getElementById('ol-jn').onclick = () => {
      const c = document.getElementById('ol-in').value.trim();
      if (c.length < 4) { showToast('کد ۴ رقمی وارد کنید'); return; }
      onReady(c, false);
    };
  }

  async function renderHub(container) {
    container.innerHTML = '<div class="panel" style="margin:20px auto;">در حال بررسی اتصال اینترنت...</div>';
    const ok = await verifyInternet();
    if (!ok) {
      container.innerHTML = `
        <div class="offline-gate">
          <div style="font-size:36px;margin-bottom:10px;">📡</div>
          <h2 style="margin:0 0 8px;color:var(--danger);font-size:19px;">باید برای بازی انلاین انلاین باشید</h2>
          <p style="font-size:13px;color:var(--ink-2);margin-bottom:16px;">اتصال اینترنت را وصل کنید و دوباره بزنید. بازی‌های آفلاین همیشه فعال‌اند.</p>
          <button class="btn" id="on-retry">بررسی مجدد اتصال</button>
        </div>`;
      document.getElementById('on-retry').onclick = () => renderHub(container);
      return;
    }

    const ALL_30 = [
      { id:'rt_dooz', type:'dooz', title:'دوز آنلاین (حرکت زنده)', sub:'رقابت دو گوشی زنده با کد اتاق ۴ رقمی' },
      { id:'rt_c4', type:'c4', title:'چهارمهره آنلاین (حرکت زنده)', sub:'بازی فکری دو نفره آنلاین نوبتی' },
      { id:'rt_rps', type:'rps', title:'سنگ‌کاغذقیچی آنلاین', sub:'دوئل زنده هم‌زمان روی دو گوشی' },
      { id:'rt_math', type:'math', title:'دوئل ریاضی آنلاین', sub:'مسابقه زنده — اولین نفر به ۱۰ امتیاز برنده است' },
      { id:'rt_num', type:'num', title:'حدس عدد آنلاین', sub:'کد مخفی یکسان — هر کی زودتر پیدا کنه برنده است' },
      { id:'rt_dots', type:'battle', base:'dots', title:'نقطه‌بازی آنلاین (دوئل امتیاز)', sub:'اتاق ۶۰ ثانیه‌ای با امتیاز زنده حریف' },
      { id:'ol_quiz', type:'battle', base:'quiz', title:'کوییز آو کینگز آنلاین', sub:'اتاق دو نفره آنلاین با امتیاز زنده حریف' },
      { id:'ol_amirza', type:'battle', base:'amirza', title:'آمیرزا آنلاین', sub:'مسابقه ۶۰ ثانیه‌ای زنده با دوستت' },
      { id:'ol_dandeh', type:'battle', base:'dandeh', title:'دنده دو آنلاین', sub:'مسابقه مسافت زنده بین دو گوشی' },
      { id:'ol_gol', type:'battle', base:'gol', title:'گل یا پوچ آنلاین', sub:'دوئل تیزبینی آنلاین در اتاق مشترک' },
      { id:'ol_babapaz', type:'battle', base:'babapaz', title:'باباپز آنلاین', sub:'رقابت آشپزی ۱۶ غذا — کی بیشتر می‌فروشه؟' },
      { id:'ol_hokm', type:'battle', base:'hokm', title:'حکم آنلاین', sub:'رقابت امتیاز آنلاین در اتاق مشترک' },
      { id:'ol_mench', type:'battle', base:'mench', title:'منچ آنلاین', sub:'مسابقه زنده منچ با دوستت' },
      { id:'ol_marpelle', type:'battle', base:'marpelle', title:'مار و پله آنلاین', sub:'رقابت سرعتی تا خانه ۱۰۰' },
      { id:'ol_daberna', type:'battle', base:'daberna', title:'دبرنا آنلاین', sub:'سالن دبرنا آنلاین با کد اتاق' },
      { id:'ol_snake', type:'battle', base:'snake', title:'ماربازی آنلاین', sub:'دوئل ۶۰ ثانیه‌ای امتیاز ماربازی' },
      { id:'ol_tetris', type:'battle', base:'tetris', title:'تتریس آنلاین', sub:'مسابقه زنده پاک‌سازی خط‌های تتریس' },
      { id:'ol_2048', type:'battle', base:'g2048', title:'۲۰۴۸ آنلاین', sub:'رقابت امتیاز بالا در ۶۰ ثانیه' },
      { id:'ol_mines', type:'battle', base:'mines', title:'مین‌روب آنلاین', sub:'دوئل سرعت خنثی‌سازی مین‌ها' },
      { id:'ol_sudoku', type:'battle', base:'sudoku', title:'سودوکو آنلاین', sub:'رقابت حل جدول ۹×۹ با دوستت' },
      { id:'ol_wordle', type:'battle', base:'wordle', title:'سیمرغ آنلاین', sub:'مسابقه حدس کلمه ۵ حرفی' },
      { id:'ol_breakout', type:'battle', base:'breakout', title:'آجرشکن آنلاین', sub:'رقابت زنده شکستن آجرها' },
      { id:'ol_flappy', type:'battle', base:'flappy', title:'پرنده پران آنلاین', sub:'دوئل عبور از لوله‌ها با امتیاز زنده' },
      { id:'ol_dino', type:'battle', base:'dino', title:'پرش کویر آنلاین', sub:'رقابت دویدن بی‌پایان بین دو گوشی' },
      { id:'ol_shooter', type:'battle', base:'shooter', title:'نبرد فضایی آنلاین', sub:'دوئل ۶۰ ثانیه‌ای امتیاز شکار دشمن' },
      { id:'ol_memory', type:'battle', base:'memory', title:'حافظه تصویری آنلاین', sub:'مسابقه پیدا کردن جفت کارت‌ها' },
      { id:'ol_esm', type:'battle', base:'esm', title:'اسم فامیل آنلاین', sub:'حرف مشترک با دوستت در ۶۰ ثانیه' },
      { id:'ol_pong', type:'battle', base:'pong', title:'ایرهاکی آنلاین', sub:'مسابقه آنلاین امتیاز گل‌ها' },
      { id:'ol_dice21', type:'battle', base:'dice21', title:'تاس ۲۱ آنلاین', sub:'دوئل آنلاین رسیدن به عدد ۲۱' },
      { id:'ol_reflex', type:'battle', base:'reflex', title:'واکنش آنلاین', sub:'آزمون سرعت عکس‌العمل در اتاق مشترک' }
    ];

    container.innerHTML = `
      <div class="online-room-box">
        <div>
          <strong style="color:var(--accent);font-size:14px;">مرکز ۳۰ بازی آنلاین زنده (با کد اتاق ۴ رقمی)</strong>
          <div style="font-size:11.5px;color:var(--ink-2);">هر بازی دارای اتاق واقعی دو نفره بین دو گوشی/کامپیوتر و پاداش +۵۰ سکه است</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <input id="on-pname" class="inp" value="${playerName}" placeholder="نام شما..." style="width:125px;padding:6px 10px;" />
          <button class="btn sec" id="on-save-name">ذخیره نام</button>
        </div>
      </div>
      <div class="grid">
        ${ALL_30.map((g, idx) => `
          <div class="card" data-oid="${g.id}">
            <div class="card-head">
              <div class="card-icon ${g.type!=='battle'?'multi':'gold'}">${ICONS.bolt}</div>
              <div class="badges-col">
                <span class="tag mp">آنلاین ${toFa(idx+1)}</span>
                <span class="tag ult">${g.type!=='battle'?'حرکت زنده':'دوئل اتاقی'}</span>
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
      showToast(`نام آنلاین ثبت شد: ${playerName}`);
    };

    container.querySelectorAll('[data-oid]').forEach(c => c.onclick = async () => {
      if (!(await verifyInternet())) { renderHub(container); return; }
      const g = ALL_30.find(x => x.id === c.dataset.oid);
      if (g.type === 'dooz') startOnlineDooz(g.title);
      else if (g.type === 'c4') startOnlineConnect4(g.title);
      else if (g.type === 'rps') startOnlineRPS(g.title);
      else if (g.type === 'math') startOnlineMath(g.title);
      else if (g.type === 'num') startOnlineNum(g.title);
      else startOnlineScoreBattle(g);
    });
  }

  // 1. LIVE ONLINE DOOZ
  function startOnlineDooz(title) {
    window.openCustomStage(title, (root, onWin) => {
      window.setCleanup(closeActive);
      renderLobby(root, title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال به سرور آنلاین...';
        let board = Array(9).fill(''), mySym = isHost ? '×' : '○', turn = '×', oppName = 'در انتظار حریف...';
        const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        const chk = () => { for(const[x,y,z]of wins)if(board[x]&&board[x]===board[y]&&board[x]===board[z])return board[x]; return board.includes('')?null:'draw'; };
        const topic = `cafebazi/v5/dooz/${code}`;

        const draw = () => {
          root.innerHTML = `
            <div class="panel">
              <div class="hud"><strong>اتاق: ${code}</strong><span>حریف: ${oppName}</span></div>
              <div style="font-size:13px;font-weight:800;color:var(--accent);margin-bottom:8px;">مهره شما: ${mySym} | نوبت: ${turn === mySym ? 'شما' : oppName}</div>
              <div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">
                ${board.map((v,i)=>`<div class="tile" data-i="${i}" style="height:82px;line-height:58px;font-size:32px;color:${v==='×'?'var(--accent)':'var(--danger)'};">${v}</div>`).join('')}
              </div>
              <button class="btn sec" id="od-rst" style="width:100%;margin-top:8px;">شروع دست جدید</button>
            </div>`;
          root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
            const i = +t.dataset.i;
            if (turn !== mySym || board[i] || chk()) return;
            activeClient.publish(topic, { t:'mv', i, sym: mySym, from: myId });
          });
          document.getElementById('od-rst').onclick = () => activeClient.publish(topic, { t:'rst', from: myId });
        };

        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) {
              oppName = d.name;
              if (d.ask) cl.publish(topic, { t:'hi', name: playerName, from: myId, ask: false });
              draw();
            } else if (d.t === 'mv' && board[d.i] === '') {
              board[d.i] = d.sym; turn = d.sym === '×' ? '○' : '×'; SFX.click();
              const w = chk();
              if (w) { if (w === mySym) { SFX.win(); onWin(50); showToast('برنده دوز آنلاین شدی! +۵۰ سکه'); } else showToast(w==='draw'?'مساوی شد!':'حریف برنده شد'); }
              draw();
            } else if (d.t === 'rst') { board = Array(9).fill(''); turn = '×'; draw(); }
          });
          cl.publish(topic, { t:'hi', name: playerName, from: myId, ask: true });
          draw();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین (VPN یا اینترنت را چک کنید)'; }
      });
    });
  }

  // 2. LIVE ONLINE CONNECT 4
  function startOnlineConnect4(title) {
    window.openCustomStage(title, (root, onWin) => {
      window.setCleanup(closeActive);
      renderLobby(root, title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال...';
        const R = 6, C = 7; let grid = Array.from({length:R},()=>Array(C).fill(0)), me = isHost?1:2, turn = 1, oppName = 'منتظر حریف...';
        const dropR = c => { for(let r=R-1;r>=0;r--) if(!grid[r][c]) return r; return -1; };
        const chk = p => { for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(grid[r][c]!==p)continue;if(c+3<C&&grid[r][c+1]===p&&grid[r][c+2]===p&&grid[r][c+3]===p)return true;if(r+3<R&&grid[r+1][c]===p&&grid[r+2][c]===p&&grid[r+3][c]===p)return true;if(r+3<R&&c+3<C&&grid[r+1][c+1]===p&&grid[r+2][c+2]===p&&grid[r+3][c+3]===p)return true;if(r+3<R&&c-3>=0&&grid[r+1][c-1]===p&&grid[r+2][c-2]===p&&grid[r+3][c-3]===p)return true;}return false; };
        const topic = `cafebazi/v5/c4/${code}`;
        const draw = () => {
          root.innerHTML = `<div class="panel"><div class="hud"><strong>اتاق: ${code}</strong><span>${turn===me?'نوبت شما':'نوبت '+oppName}</span></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#1F3A5F;padding:8px;border-radius:12px;direction:ltr;">${grid.flat().map((v,i)=>`<div data-c="${i%C}" style="aspect-ratio:1;border-radius:50%;background:${v===1?'#C2412D':(v===2?'#E5A924':'#F4F3EF')};cursor:pointer;"></div>`).join('')}</div></div>`;
          root.querySelectorAll('[data-c]').forEach(el => el.onclick = () => {
            const c = +el.dataset.c; if (turn !== me || dropR(c) < 0) return;
            activeClient.publish(topic, { t:'mv', c, p: me });
          });
        };
        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) { oppName = d.name; if (d.ask) cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:false }); draw(); }
            if (d.t === 'mv') {
              const r = dropR(d.c); if (r < 0) return;
              grid[r][d.c] = d.p; SFX.click();
              if (chk(d.p)) { if (d.p === me) { SFX.win(); onWin(50); showToast('برنده چهارمهره آنلاین شدی! +۵۰ سکه'); } else showToast('حریف برنده شد!'); turn = 0; }
              else turn = d.p === 1 ? 2 : 1;
              draw();
            }
          });
          cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:true });
          draw();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین'; }
      });
    });
  }

  // 3. LIVE ONLINE ROCK-PAPER-SCISSORS
  function startOnlineRPS(title) {
    window.openCustomStage(title, (root, onWin) => {
      window.setCleanup(closeActive);
      renderLobby(root, title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال...';
        let myPick = null, oppPick = null, myS = 0, oppS = 0, oppName = 'منتظر حریف...';
        const topic = `cafebazi/v5/rps/${code}`;
        const names = { r:'سنگ', p:'کاغذ', s:'قیچی' };
        const check = () => {
          if (!myPick || !oppPick) { draw(); return; }
          if ((myPick==='r'&&oppPick==='s')||(myPick==='p'&&oppPick==='r')||(myPick==='s'&&oppPick==='p')) { myS++; SFX.win(); showToast(`تو (${names[myPick]}) بردی!`); }
          else if (myPick !== oppPick) { oppS++; SFX.bad(); showToast(`حریف (${names[oppPick]}) برد!`); }
          else showToast('مساوی شد!');
          if (myS >= 3) { onWin(50); showToast('برنده کل دوئل شدی! +۵۰ سکه'); myS=0; oppS=0; }
          setTimeout(() => { myPick = null; oppPick = null; draw(); }, 1200);
          draw();
        };
        const draw = () => {
          root.innerHTML = `<div class="panel"><div class="hud"><strong>اتاق: ${code}</strong><strong>شما ${toFa(myS)} - ${toFa(oppS)} ${oppName}</strong></div><div class="tile-grid" style="grid-template-columns:repeat(3,1fr);"><button class="tile ${myPick==='r'?'ok':''}" data-p="r" style="padding:20px 6px;">سنگ ✊</button><button class="tile ${myPick==='p'?'ok':''}" data-p="p" style="padding:20px 6px;">کاغذ ✋</button><button class="tile ${myPick==='s'?'ok':''}" data-p="s" style="padding:20px 6px;">قیچی ✌️</button></div><div style="font-size:12px;color:var(--ink-2);margin-top:8px;">${myPick ? 'انتخاب ثبت شد — منتظر حریف...' : 'انتخاب کن!'}</div></div>`;
          root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (myPick) return; myPick = b.dataset.p; SFX.click(); activeClient.publish(topic, { t:'pk', p:myPick, from:myId }); check(); });
        };
        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) { oppName = d.name; if (d.ask) cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:false }); draw(); }
            if (d.t === 'pk' && d.from !== myId) { oppPick = d.p; check(); }
          });
          cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:true }); draw();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین'; }
      });
    });
  }

  // 4. LIVE ONLINE MATH DUEL
  function startOnlineMath(title) {
    window.openCustomStage(title, (root, onWin) => {
      window.setCleanup(closeActive);
      renderLobby(root, title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال...';
        let myS = 0, oppS = 0, oppName = 'منتظر حریف...', q = { a: 7, b: 8, ans: 15 };
        const topic = `cafebazi/v5/math/${code}`;
        const nextQ = () => { const a = 4+Math.floor(Math.random()*25), b = 4+Math.floor(Math.random()*25); return { a, b, ans: a+b }; };
        const draw = () => {
          const opts = [q.ans, q.ans+2, q.ans-1, q.ans+5].sort(() => Math.random()-0.5);
          root.innerHTML = `<div class="panel"><div class="hud"><strong>اتاق: ${code}</strong><strong>شما ${toFa(myS)} - ${toFa(oppS)} ${oppName}</strong></div><h2 style="font-size:32px;margin:16px 0;">${toFa(q.a)} + ${toFa(q.b)} = ؟</h2><div class="tile-grid" style="grid-template-columns:1fr 1fr;">${opts.map(o=>`<button class="tile" data-v="${o}" style="font-size:20px;padding:16px;">${toFa(o)}</button>`).join('')}</div></div>`;
          root.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
            if (+b.dataset.v === q.ans) { myS++; SFX.win(); activeClient.publish(topic, { t:'sc', s:myS, q:nextQ(), from:myId }); if (myS >= 10) { onWin(50); showToast('قهرمان دوئل ریاضی شدی! +۵۰ سکه'); } }
            else SFX.bad();
          });
        };
        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) { oppName = d.name; if (d.ask) cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:false }); draw(); }
            if (d.t === 'sc') { if (d.from !== myId) oppS = d.s; q = d.q; draw(); }
          });
          cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:true }); draw();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین'; }
      });
    });
  }

  // 5. LIVE ONLINE NUMBER CRACKER DUEL
  function startOnlineNum(title) {
    window.openCustomStage(title, (root, onWin) => {
      window.setCleanup(closeActive);
      renderLobby(root, title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال...';
        let secret = 1 + (Number(code) * 37) % 100, oppName = 'منتظر حریف...', hint = 'عددی بین ۱ تا ۱۰۰ حدس بزن!', over = false;
        const topic = `cafebazi/v5/num/${code}`;
        const draw = () => {
          root.innerHTML = `<div class="panel"><div class="hud"><strong>اتاق: ${code}</strong><span>حریف: ${oppName}</span></div><div style="font-size:15px;font-weight:800;color:var(--accent);margin:14px 0;">${hint}</div><div style="display:flex;gap:6px;"><input id="on-gi" type="number" class="inp" placeholder="۱ تا ۱۰۰..." /><button class="btn" id="on-gb">حدس بزن</button></div></div>`;
          document.getElementById('on-gb').onclick = () => {
            if (over) return;
            const g = Number(document.getElementById('on-gi').value);
            if (g === secret) { over = true; SFX.win(); onWin(50); activeClient.publish(topic, { t:'win', name:playerName, from:myId }); hint = `آفرین! عدد ${toFa(secret)} بود (+۵۰ سکه)`; draw(); }
            else { SFX.click(); hint = g < secret ? `عدد از ${toFa(g)} بزرگ‌تر است ▲` : `عدد از ${toFa(g)} کوچک‌تر است ▼`; draw(); }
          };
        };
        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) { oppName = d.name; if (d.ask) cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:false }); draw(); }
            if (d.t === 'win' && d.from !== myId) { over = true; SFX.bad(); hint = `${d.name} زودتر عدد ${toFa(secret)} را پیدا کرد!`; draw(); }
          });
          cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:true }); draw();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین'; }
      });
    });
  }

  // 6. ALL OTHER 25 ONLINE GAMES: REAL 60-SECOND SYNCED HEAD-TO-HEAD ROOM BATTLES!
  function startOnlineScoreBattle(g) {
    window.openCustomStage(g.title, (root, onWin) => {
      let matchTmr = null;
      window.setCleanup(() => { clearInterval(matchTmr); closeActive(); });

      renderLobby(root, g.title, async (code, isHost) => {
        const st = document.getElementById('ol-st'); st.textContent = 'در حال اتصال به اتاق دوئل...';
        let oppName = 'در انتظار دوستت...', myScore = 0, oppScore = 0, started = false, sec = 60;
        const topic = `cafebazi/v5/battle/${g.id}/${code}`;

        const updateBar = () => {
          const bar = document.getElementById('onlineMatchBar');
          if (!bar) return;
          bar.style.display = 'block';
          bar.textContent = `اتاق ${code} | شما (${playerName}): ${toFa(myScore)}  —  ${oppName}: ${toFa(oppScore)} | زمان: ${toFa(sec)} ثانیه`;
        };

        const launchMatch = () => {
          if (started) return; started = true;
          const catGame = CATALOG.find(x => x.id === g.base);
          root.innerHTML = '';
          updateBar();
          // Launch the actual game and hook its reward callback to broadcast live score!
          catGame.fn(root, 1 + (Number(code) % 10), pts => {
            myScore += pts;
            updateBar();
            if (activeClient) activeClient.publish(topic, { t:'sc', s:myScore, from:myId });
          });
          matchTmr = setInterval(() => {
            sec--;
            updateBar();
            if (sec <= 0) {
              clearInterval(matchTmr);
              if (myScore > oppScore) { SFX.win(); onWin(50); showToast(`برنده دوئل آنلاین شدی! (${toFa(myScore)} به ${toFa(oppScore)}) +۵۰ سکه`); }
              else if (myScore < oppScore) { SFX.bad(); showToast(`${oppName} برنده شد (${toFa(oppScore)} به ${toFa(myScore)})`); }
              else showToast('دوئل مساوی شد!');
            }
          }, 1000);
        };

        const drawWait = () => {
          root.innerHTML = `
            <div class="panel">
              <div class="hud"><strong>اتاق: ${code}</strong><span>حریف: ${oppName}</span></div>
              <p style="font-size:13px;color:var(--ink-2);">کد <strong>${code}</strong> را به دوستت بده. پس از اتصال هر دو، دکمه شروع را بزنید:</p>
              <button class="btn" id="ob-go" style="width:100%;padding:12px;">شروع دوئل زنده ۶۰ ثانیه‌ای</button>
            </div>`;
          document.getElementById('ob-go').onclick = () => { activeClient.publish(topic, { t:'go', from:myId }); launchMatch(); };
        };

        try {
          const cl = await openRoomClient(topic, d => {
            if (d.t === 'hi' && d.from !== myId) {
              oppName = d.name;
              if (d.ask) cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:false });
              if (!started) drawWait(); else updateBar();
            } else if (d.t === 'go') launchMatch();
            else if (d.t === 'sc' && d.from !== myId) { oppScore = d.s; updateBar(); }
          });
          cl.publish(topic, { t:'hi', name:playerName, from:myId, ask:true });
          drawWait();
        } catch { st.textContent = 'خطا در اتصال به سرور آنلاین'; }
      });
    });
  }

  return { renderHub, verifyInternet, closeActive };
})();