function attachSwipe(el, onDir) {
  let sx = 0, sy = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.hypot(dx, dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) onDir(dx > 0 ? 'R' : 'L'); else onDir(dy > 0 ? 'D' : 'U');
  }, { passive: true });
}

function makeDpadHtml(extra = '') {
  return `<div class="dpad-wrap" dir="ltr"><div class="dpad" dir="ltr">
    <button class="dp-btn dp-up" data-dir="U">▲</button>
    <button class="dp-btn dp-left" data-dir="L">◀</button>
    <button class="dp-btn dp-down" data-dir="D">▼</button>
    <button class="dp-btn dp-right" data-dir="R">▶</button>
  </div>${extra}</div>`;
}

function bindDpad(root, onDir) {
  root.querySelectorAll('.dp-btn').forEach(b => b.onpointerdown = e => { e.preventDefault(); onDir(b.dataset.dir); });
  window.bindKeys(k => {
    if (k === 'ArrowUp' || k === 'w') onDir('U');
    if (k === 'ArrowDown' || k === 's') onDir('D');
    if (k === 'ArrowLeft' || k === 'a') onDir('L');
    if (k === 'ArrowRight' || k === 'd') onDir('R');
  });
}

window.GAMES_WORLD = {
  // 18. SNAKE
  snake(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="sn-s">امتیاز: ۰</span><strong id="sn-g">هدف: ۱۰۰</strong></div><canvas id="sn-cv" width="300" height="300"></canvas>${makeDpadHtml()}</div>`;
    const cv = document.getElementById('sn-cv'), ctx = cv.getContext('2d'), N = 15, C = 20;
    let snake = [{x:7,y:7},{x:6,y:7},{x:5,y:7}], dir = {x:1,y:0}, nextDir = {x:1,y:0};
    let food = {x:11,y:7}, score = 0, alive = true, goal = 100 + (lvl-1)*50;
    document.getElementById('sn-g').textContent = `هدف: ${toFa(goal)}`;

    const turn = d => {
      if (d === 'U' && dir.y !== 1) nextDir = {x:0,y:-1};
      if (d === 'D' && dir.y !== -1) nextDir = {x:0,y:1};
      if (d === 'L' && dir.x !== 1) nextDir = {x:-1,y:0};
      if (d === 'R' && dir.x !== -1) nextDir = {x:1,y:0};
    };
    bindDpad(root, turn); attachSwipe(cv, turn);

    const tmr = setInterval(() => {
      if (!alive) return;
      dir = nextDir;
      const head = { x: (snake[0].x + dir.x + N) % N, y: (snake[0].y + dir.y + N) % N };
      if (snake.some(s => s.x === head.x && s.y === head.y)) { alive = false; SFX.bad(); showToast('باختی! دکمه مجدد را بزن'); return; }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10; SFX.win();
        document.getElementById('sn-s').textContent = `امتیاز: ${toFa(score)}`;
        if (score >= goal) onWin(20);
        do { food = {x:Math.floor(Math.random()*N), y:Math.floor(Math.random()*N)}; } while (snake.some(s=>s.x===food.x&&s.y===food.y));
      } else snake.pop();

      ctx.fillStyle = '#EFECE4'; ctx.fillRect(0,0,300,300);
      ctx.strokeStyle = '#E2DED4';
      for (let i=0;i<=N;i++) { ctx.beginPath(); ctx.moveTo(i*C,0); ctx.lineTo(i*C,300); ctx.moveTo(0,i*C); ctx.lineTo(300,i*C); ctx.stroke(); }
      ctx.fillStyle = '#C2412D'; ctx.beginPath(); ctx.arc(food.x*C+10, food.y*C+10, 7, 0, Math.PI*2); ctx.fill();
      snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#0B4F45' : '#0F6B5D'; ctx.fillRect(s.x*C+1, s.y*C+1, C-2, C-2); });
    }, 125);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 19. TETRIS (With Ghost Piece Preview + Hard Drop)
  tetris(root, lvl, onWin) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="tt-s">امتیاز: ۰</span><strong id="tt-l">خط‌ها: ۰</strong></div>
        <canvas id="tt-cv" width="200" height="360"></canvas>
        ${makeDpadHtml('<div style="display:flex;flex-direction:column;gap:6px;"><button class="btn gold" id="tt-rot" style="padding:12px 14px;">چرخش ↻</button><button class="btn sec" id="tt-hd" style="padding:10px 14px;">سقوط سریع</button></div>')}
      </div>`;
    const cv = document.getElementById('tt-cv'), ctx = cv.getContext('2d'), W = 10, H = 18, S = 20;
    const SHAPES = [[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]];
    const COLS = ['#0F6B5D','#B8821D','#C2412D','#2563A6','#1D7A4C','#7B4B94','#D97724'];
    let board = Array.from({length:H}, () => Array(W).fill(0)), score = 0, lines = 0, over = false;
    const newP = () => { const idx = Math.floor(Math.random()*SHAPES.length); return { m: SHAPES[idx].map(r=>[...r]), c: idx+1, x: 3, y: 0 }; };
    let p = newP();

    const collide = (m, ox, oy) => m.some((row, y) => row.some((v, x) => v && (oy+y>=H || ox+x<0 || ox+x>=W || (oy+y>=0 && board[oy+y][ox+x]))));
    const rotate = () => { const r = p.m[0].map((_, i) => p.m.map(row => row[i]).reverse()); if (!collide(r, p.x, p.y)) { p.m = r; SFX.click(); draw(); } };
    const drop = () => {
      if (over) return;
      if (!collide(p.m, p.x, p.y + 1)) p.y++;
      else {
        p.m.forEach((row, y) => row.forEach((v, x) => { if (v && p.y+y>=0) board[p.y+y][p.x+x] = p.c; }));
        for (let y = H - 1; y >= 0; y--) {
          if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(W).fill(0)); lines++; score += 100; SFX.win(); y++; }
        }
        document.getElementById('tt-s').textContent = `امتیاز: ${toFa(score)}`;
        document.getElementById('tt-l').textContent = `خط‌ها: ${toFa(lines)}`;
        if (lines >= 5) onWin(30);
        p = newP();
        if (collide(p.m, p.x, p.y)) { over = true; SFX.bad(); showToast('پایان تتریس'); }
      }
      draw();
    };
    const hardDrop = () => { if (over) return; while (!collide(p.m, p.x, p.y + 1)) p.y++; drop(); };

    const draw = () => {
      ctx.fillStyle = '#1E1D1B'; ctx.fillRect(0,0,200,360);
      board.forEach((r,y) => r.forEach((v,x) => { if (v) { ctx.fillStyle = COLS[v-1]; ctx.fillRect(x*S+1,y*S+1,S-2,S-2); } }));
      // Ghost piece
      let gy = p.y; while (!collide(p.m, p.x, gy + 1)) gy++;
      p.m.forEach((r,y) => r.forEach((v,x) => { if (v) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect((p.x+x)*S+1,(gy+y)*S+1,S-2,S-2); } }));
      p.m.forEach((r,y) => r.forEach((v,x) => { if (v) { ctx.fillStyle = COLS[p.c-1]; ctx.fillRect((p.x+x)*S+1,(p.y+y)*S+1,S-2,S-2); } }));
    };

    const act = d => {
      if (over) return;
      if (d === 'L' && !collide(p.m, p.x-1, p.y)) { p.x--; draw(); }
      if (d === 'R' && !collide(p.m, p.x+1, p.y)) { p.x++; draw(); }
      if (d === 'D') drop();
      if (d === 'U') rotate();
    };
    bindDpad(root, act); attachSwipe(cv, act);
    document.getElementById('tt-rot').onpointerdown = e => { e.preventDefault(); rotate(); };
    document.getElementById('tt-hd').onpointerdown = e => { e.preventDefault(); hardDrop(); };
    draw();
    const tmr = setInterval(drop, 500);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 20. 2048
  g2048(root, lvl, onWin) {
    let g = Array(16).fill(0), score = 0;
    const COLORS = {0:'#E5E1D8',2:'#FFFFFF',4:'#F6EFE0',8:'#E6A567',16:'#D97C46',32:'#C85A32',64:'#B83B2A',128:'#D4A838',256:'#B8821D',512:'#0F6B5D',1024:'#0B4F45',2048:'#1D7A4C'};
    const add = () => { const e = g.map((v,i)=>v===0?i:-1).filter(i=>i>=0); if (e.length) g[e[Math.floor(Math.random()*e.length)]] = Math.random()<.9?2:4; };
    add(); add();
    const slide = row => {
      let a = row.filter(Boolean);
      for (let i=0;i<a.length-1;i++) if (a[i]===a[i+1]) { a[i]*=2; score+=a[i]; a[i+1]=0; }
      a = a.filter(Boolean); while (a.length < 4) a.push(0); return a;
    };
    const move = dir => {
      const prev = g.join(',');
      for (let i=0;i<4;i++) {
        let l = []; for (let j=0;j<4;j++) l.push(dir==='L'||dir==='R' ? g[i*4+j] : g[j*4+i]);
        if (dir==='R'||dir==='D') l.reverse(); l = slide(l); if (dir==='R'||dir==='D') l.reverse();
        for (let j=0;j<4;j++) { if (dir==='L'||dir==='R') g[i*4+j]=l[j]; else g[j*4+i]=l[j]; }
      }
      if (g.join(',') !== prev) { SFX.click(); add(); if (g.includes(2048)) onWin(50); draw(); }
    };
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>۲۰۴۸ کلاسیک</span><strong>امتیاز: ${toFa(score)}</strong></div>
          <div id="b2048" class="tile-grid" style="grid-template-columns:repeat(4,1fr);direction:ltr;background:#D3CEC2;padding:8px;border-radius:10px;">
            ${g.map(v => `<div style="height:66px;line-height:66px;border-radius:7px;font-weight:800;font-size:${v>=1000?18:22}px;background:${COLORS[v]||'#171614'};color:${v>=8?'#fff':'#171614'};">${v?toFa(v):''}</div>`).join('')}
          </div>
          ${makeDpadHtml()}
        </div>`;
      bindDpad(root, move); attachSwipe(document.getElementById('b2048'), move);
    };
    draw();
  },

  // 21. MINESWEEPER
  mines(root, lvl, onWin) {
    const N = 8, MINES = { easy: 8, medium: 11, hard: 15 }[window.getBotDiff()];
    let board = Array(N*N).fill(0), open = Array(N*N).fill(false), flag = Array(N*N).fill(false);
    let flagMode = false, over = false, placed = false;

    const placeMines = safe => {
      let c = 0; while (c < MINES) { const i = Math.floor(Math.random()*N*N); if (i!==safe && board[i]!==-1) { board[i]=-1; c++; } }
      for (let i=0;i<N*N;i++) if (board[i]!==-1) {
        let cnt = 0, r = Math.floor(i/N), col = i%N;
        for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) { const nr=r+dr, nc=col+dc; if (nr>=0&&nr<N&&nc>=0&&nc<N&&board[nr*N+nc]===-1) cnt++; }
        board[i] = cnt;
      }
      placed = true;
    };
    const reveal = i => {
      if (open[i] || flag[i]) return;
      open[i] = true;
      if (board[i] === 0) {
        const r = Math.floor(i/N), col = i%N;
        for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) { const nr=r+dr, nc=col+dc; if (nr>=0&&nr<N&&nc>=0&&nc<N) reveal(nr*N+nc); }
      }
    };
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>مین‌ها: ${toFa(MINES - flag.filter(Boolean).length)}</span>
            <button class="btn ${flagMode?'danger':'sec'}" id="m-flg" style="padding:5px 10px;">حالت پرچم: ${flagMode?'روشن':'خاموش'}</button></div>
          <div class="tile-grid" style="grid-template-columns:repeat(${N},1fr);gap:3px;direction:ltr;">
            ${board.map((v,i) => {
              let txt = '', bg = '#DFDCD3';
              if (open[i]) { bg = v===-1 ? '#C2412D' : '#FFFFFF'; txt = v===-1 ? '✕' : (v ? toFa(v) : ''); }
              else if (flag[i]) { bg = '#FAF2E1'; txt = '⚑'; }
              return `<div class="tile" data-i="${i}" style="height:38px;line-height:36px;padding:0;font-size:14px;background:${bg};color:${v===-1?'#fff':'var(--ink)'};">${txt}</div>`;
            }).join('')}
          </div>
        </div>`;
      document.getElementById('m-flg').onclick = () => { flagMode = !flagMode; draw(); };
      if (over) return;
      root.querySelectorAll('.tile').forEach(el => el.onclick = () => {
        const i = Number(el.dataset.i);
        if (flagMode) { if (!open[i]) { flag[i] = !flag[i]; SFX.click(); draw(); } return; }
        if (flag[i]) return;
        if (!placed) placeMines(i);
        if (board[i] === -1) { open = open.map((_,k)=>board[k]===-1?true:open[k]); over = true; SFX.bad(); showToast('روی مین رفتی!'); draw(); return; }
        reveal(i); SFX.click();
        if (open.filter(Boolean).length === N*N - MINES) { over = true; SFX.win(); onWin(25); showToast('همه مین‌ها خنثی شد! +۲۵ سکه'); }
        draw();
      });
    };
    draw();
  },

  // 22. SUDOKU (Difficulty-Scaled Holes)
  sudoku(root, lvl, onWin) {
    const BASE = ['534678912','672195348','198342567','859761423','426853791','713924856','961537284','287419635','345286179'].map(r => r.split('').map(Number));
    const holeRate = { easy: 0.35, medium: 0.48, hard: 0.60 }[window.getBotDiff()];
    const sol = BASE.map(r => [...r]);
    const grid = BASE.map(r => r.map(v => Math.random() < holeRate ? 0 : v));
    const fixed = grid.map(r => r.map(v => v !== 0));
    let sel = null;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>سودوکو (${DIFF_NAMES[window.getBotDiff()]})</span><strong>مرحله ${toFa(lvl)}</strong></div>
          <div style="display:grid;grid-template-columns:repeat(9,1fr);gap:1.5px;direction:ltr;background:#171614;padding:2px;border-radius:7px;">
            ${grid.flat().map((v, idx) => {
              const r = Math.floor(idx/9), c = idx%9, isSel = sel && sel[0]===r && sel[1]===c, wrong = v && v !== sol[r][c];
              return `<div data-r="${r}" data-c="${c}" style="height:34px;line-height:34px;font-weight:800;font-size:15px;cursor:pointer;
                background:${isSel?'#0F6B5D':(fixed[r][c]?'#EFECE4':'#FFFFFF')};color:${isSel?'#fff':(wrong?'#C2412D':'#171614')};">${v ? toFa(v) : ''}</div>`;
            }).join('')}
          </div>
          <div class="tile-grid" style="grid-template-columns:repeat(5,1fr);margin-top:10px;direction:ltr;">
            ${[1,2,3,4,5,6,7,8,9,0].map(n => `<button class="tile" data-n="${n}" style="padding:9px 0;">${n?toFa(n):'پاک'}</button>`).join('')}
          </div>
        </div>`;
      root.querySelectorAll('[data-r]').forEach(el => el.onclick = () => { const r=+el.dataset.r, c=+el.dataset.c; if (!fixed[r][c]) { sel=[r,c]; draw(); } });
      root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        if (!sel) return;
        grid[sel[0]][sel[1]] = Number(b.dataset.n); SFX.click();
        if (grid.every((row,r) => row.every((v,c) => v === sol[r][c]))) { SFX.win(); onWin(35); showToast('سودوکو حل شد! +۳۵ سکه'); }
        draw();
      });
    };
    draw();
  },

  // 23. SIMORGH (Persian Wordle)
  wordle(root, lvl, onWin) {
    const target = WORDLE_FA[(lvl - 1) % WORDLE_FA.length];
    const ROWS = [['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],['ش','س','ی','ب','ل','ا','ت','ن','م','ک','گ'],['ظ','ط','ز','ر','ذ','د','پ','و','چ']];
    let guesses = [], cur = '', done = false;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>سیمرغ (وردل فارسی)</span><strong>کلمه ۵ حرفی</strong></div>
          <div style="display:grid;gap:5px;max-width:265px;margin:0 auto 12px;">
            ${Array.from({length:6}, (_, r) => {
              const g = guesses[r] || (r === guesses.length ? cur : '');
              return `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;">
                ${Array.from({length:5}, (_, c) => {
                  const ch = g[c] || '';
                  let cls = '';
                  if (r < guesses.length) cls = target[c] === ch ? 'ok' : (target.includes(ch) ? 'warn' : 'bad');
                  return `<div class="tile ${cls}" style="height:44px;line-height:22px;">${ch}</div>`;
                }).join('')}
              </div>`;
            }).join('')}
          </div>
          ${ROWS.map(row => `<div style="display:flex;gap:3px;justify-content:center;margin-bottom:4px;">
            ${row.map(k => `<button class="tile" data-k="${k}" style="padding:8px 0;min-width:27px;font-size:13px;">${k}</button>`).join('')}
          </div>`).join('')}
          <div style="display:flex;gap:8px;justify-content:center;margin-top:6px;">
            <button class="btn" id="w-ent" style="flex:1;">ثبت کلمه</button>
            <button class="btn sec" id="w-del">حذف</button>
          </div>
        </div>`;
      if (done) return;
      root.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (cur.length < 5) { cur += b.dataset.k; SFX.click(); draw(); } });
      document.getElementById('w-del').onclick = () => { cur = cur.slice(0, -1); draw(); };
      document.getElementById('w-ent').onclick = () => {
        if (cur.length !== 5) return;
        guesses.push(cur);
        if (cur === target) { done = true; SFX.win(); onWin(25); showToast('آفرین! کلمه درست بود +۲۵ سکه'); }
        else if (guesses.length === 6) { done = true; SFX.bad(); showToast(`کلمه درست: ${target}`); }
        cur = ''; draw();
      };
    };
    draw();
  },

  // 24. BREAKOUT
  breakout(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><strong id="br-s">امتیاز: ۰</strong><span>پد را بکشید</span></div><canvas id="br-cv" width="300" height="340"></canvas></div>`;
    const cv = document.getElementById('br-cv'), ctx = cv.getContext('2d');
    let px = 115, bx = 150, by = 240, vx = 3.2, vy = -3.4, score = 0, alive = true;
    const bricks = [];
    for (let r=0;r<4;r++) for (let c=0;c<6;c++) bricks.push({x:c*48+8, y:r*22+28, w:42, h:16, ok:true, col:['#C2412D','#B8821D','#0F6B5D','#2563A6'][r]});
    const setX = cx => { const r = cv.getBoundingClientRect(); px = Math.max(0, Math.min(230, (cx-r.left)*(300/r.width)-35)); };
    cv.onpointermove = e => setX(e.clientX);
    cv.ontouchmove = e => { e.preventDefault(); setX(e.touches[0].clientX); };
    let raf;
    const loop = () => {
      if (!alive) return;
      bx += vx; by += vy;
      if (bx < 7 || bx > 293) vx = -vx;
      if (by < 7) vy = -vy;
      if (by > 304 && by < 320 && bx > px && bx < px + 70) { vy = -Math.abs(vy); SFX.click(); }
      if (by > 345) { alive = false; SFX.bad(); showToast('توپ افتاد!'); return; }
      bricks.forEach(b => { if (b.ok && bx>b.x && bx<b.x+b.w && by>b.y && by<b.y+b.h) { b.ok=false; vy=-vy; score+=10; SFX.win(); document.getElementById('br-s').textContent=`امتیاز: ${toFa(score)}`; } });
      ctx.fillStyle = '#EDEAE1'; ctx.fillRect(0,0,300,340);
      bricks.forEach(b => { if (b.ok) { ctx.fillStyle = b.col; ctx.fillRect(b.x,b.y,b.w,b.h); } });
      ctx.fillStyle = '#171614'; ctx.fillRect(px, 312, 70, 10);
      ctx.fillStyle = '#C2412D'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI*2); ctx.fill();
      if (bricks.every(b => !b.ok)) { alive = false; onWin(25); showToast('همه آجرها شکست! +۲۵ سکه'); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 25. FLAPPY
  flappy(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><strong id="fl-s">امتیاز: ۰</strong><span>برای پرواز لمس کن</span></div><canvas id="fl-cv" width="300" height="350"></canvas></div>`;
    const cv = document.getElementById('fl-cv'), ctx = cv.getContext('2d');
    let y = 160, vy = 0, pipes = [{x:320, h:110}], score = 0, alive = true;
    const flap = () => { if (alive) { vy = -5.5; SFX.click(); } };
    cv.onpointerdown = e => { e.preventDefault(); flap(); };
    window.bindKeys(k => { if (k===' ' || k==='ArrowUp') flap(); });
    let raf;
    const loop = () => {
      if (!alive) return;
      vy += 0.27; y += vy;
      if (pipes[pipes.length-1].x < 155) pipes.push({x:320, h:55 + Math.random()*145});
      ctx.fillStyle = '#E4F0EE'; ctx.fillRect(0,0,300,350);
      pipes.forEach(p => {
        p.x -= 2.4; ctx.fillStyle = '#0F6B5D';
        ctx.fillRect(p.x, 0, 44, p.h); ctx.fillRect(p.x, p.h + 112, 44, 350);
        if (!p.pass && p.x < 60) { p.pass = true; score++; SFX.win(); document.getElementById('fl-s').textContent = `امتیاز: ${toFa(score)}`; if (score === 10) onWin(25); }
        if (p.x < 82 && p.x + 44 > 58 && (y - 11 < p.h || y + 11 > p.h + 112)) alive = false;
      });
      pipes = pipes.filter(p => p.x > -50);
      if (y < 0 || y > 345) alive = false;
      ctx.fillStyle = '#B8821D'; ctx.beginPath(); ctx.arc(70, y, 12, 0, Math.PI*2); ctx.fill();
      if (!alive) { SFX.bad(); showToast('باختی!'); } else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 26. DESERT RUNNER
  dino(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><strong id="dn-s">امتیاز: ۰</strong><span>برای پرش لمس کن</span></div><canvas id="dn-cv" width="320" height="200"></canvas></div>`;
    const cv = document.getElementById('dn-cv'), ctx = cv.getContext('2d');
    let y = 140, vy = 0, obs = [{x:340, w:18, h:32}], score = 0, alive = true;
    const jump = () => { if (y >= 139 && alive) { vy = -9.5; SFX.click(); } };
    cv.onpointerdown = e => { e.preventDefault(); jump(); };
    window.bindKeys(k => { if (k===' ' || k==='ArrowUp') jump(); });
    let raf;
    const loop = () => {
      if (!alive) return;
      vy += 0.55; y = Math.min(140, y + vy); score += 0.2;
      if (obs[obs.length-1].x < 170) obs.push({x:340 + Math.random()*80, w:18, h:26 + Math.random()*16});
      ctx.fillStyle = '#F2EFE8'; ctx.fillRect(0,0,320,200);
      ctx.fillStyle = '#D5D0C5'; ctx.fillRect(0,170,320,30);
      ctx.fillStyle = '#0F6B5D'; ctx.fillRect(40, y, 24, 30);
      obs.forEach(o => { o.x -= 4.2; ctx.fillStyle = '#C2412D'; ctx.fillRect(o.x, 170-o.h, o.w, o.h); if (o.x<62 && o.x+o.w>42 && y+28>170-o.h) { alive=false; SFX.bad(); showToast('برخورد با مانع!'); } });
      obs = obs.filter(o => o.x > -30);
      document.getElementById('dn-s').textContent = `امتیاز: ${toFa(Math.floor(score))}`;
      if (Math.floor(score) === 100) onWin(20);
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 27. SPACE SHOOTER
  shooter(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><strong id="sh-s">امتیاز: ۰</strong><span>سفینه را حرکت دهید</span></div><canvas id="sh-cv" width="280" height="330"></canvas></div>`;
    const cv = document.getElementById('sh-cv'), ctx = cv.getContext('2d');
    let px = 140, bullets = [], enemies = [], score = 0, alive = true, tick = 0;
    const setX = cx => { const r = cv.getBoundingClientRect(); px = Math.max(16, Math.min(264, (cx-r.left)*(280/r.width))); };
    cv.onpointermove = e => setX(e.clientX);
    cv.ontouchmove = e => { e.preventDefault(); setX(e.touches[0].clientX); };
    let raf;
    const loop = () => {
      if (!alive) return;
      tick++;
      if (tick % 14 === 0) bullets.push({x:px, y:290});
      if (tick % 32 === 0) enemies.push({x:20 + Math.random()*240, y:-15});
      bullets.forEach(b => b.y -= 6); bullets = bullets.filter(b => b.y > -10);
      enemies.forEach(e => e.y += 2.2);
      ctx.fillStyle = '#1B1A18'; ctx.fillRect(0,0,280,330);
      ctx.fillStyle = '#0F6B5D'; ctx.fillRect(px-14, 295, 28, 16);
      ctx.fillStyle = '#E5B248'; bullets.forEach(b => ctx.fillRect(b.x-2, b.y, 4, 10));
      enemies = enemies.filter(e => {
        const hit = bullets.findIndex(b => Math.hypot(b.x-e.x, b.y-e.y) < 16);
        if (hit >= 0) { bullets.splice(hit,1); score += 10; SFX.win(); document.getElementById('sh-s').textContent = `امتیاز: ${toFa(score)}`; if (score === 150) onWin(25); return false; }
        if (e.y > 315) { alive = false; SFX.bad(); showToast('دشمن عبور کرد!'); return false; }
        ctx.fillStyle = '#C2412D'; ctx.fillRect(e.x-12, e.y-10, 24, 20); return true;
      });
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 28. MEMORY MATCH (1P OR 2-Player Turn-Based)
  memory(root, lvl, onWin) {
    const syms = ['انار','سماور','قالی','تار','سنگک','چای','ستاره','دماوند'];
    let is2P = false, cards = [...syms, ...syms].sort(() => Math.random()-0.5);
    let open = [], done = [], moves = 0, turn = 1, s1 = 0, s2 = 0;

    const reset = () => { cards=[...syms,...syms].sort(()=>Math.random()-0.5); open=[]; done=[]; moves=0; turn=1; s1=0; s2=0; draw(); };

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="mm-m">
              <button class="seg-btn ${!is2P?'active':''}" data-m="1p">تک‌نفره</button>
              <button class="seg-btn ${is2P?'active':''}" data-m="2p">دو نفره</button>
            </div>
            <strong>${is2P ? `نفر۱: ${toFa(s1)} | نفر۲: ${toFa(s2)}` : `حرکت: ${toFa(moves)}`}</strong>
          </div>
          ${is2P ? `<div style="font-size:12.5px;font-weight:700;color:var(--accent);margin-bottom:6px;">نوبت بازیکن ${toFa(turn)}</div>` : ''}
          <div class="tile-grid" style="grid-template-columns:repeat(4,1fr);">
            ${cards.map((c,i) => {
              const show = open.includes(i) || done.includes(i);
              return `<div class="tile ${done.includes(i)?'ok':''}" data-i="${i}" style="height:64px;line-height:42px;font-size:13px;">${show ? c : '؟'}</div>`;
            }).join('')}
          </div>
        </div>`;
      root.querySelectorAll('#mm-m .seg-btn').forEach(b => b.onclick = () => { is2P = b.dataset.m === '2p'; reset(); });
      root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
        const i = Number(t.dataset.i);
        if (open.includes(i) || done.includes(i) || open.length === 2) return;
        open.push(i); SFX.click(); draw();
        if (open.length === 2) {
          moves++; const [a,b] = open;
          if (cards[a] === cards[b]) {
            done.push(a,b); open = []; SFX.win();
            if (is2P) { if (turn===1) s1++; else s2++; }
            if (done.length === cards.length) {
              onWin(20);
              showToast(is2P ? (s1>s2?'بازیکن ۱ برنده شد!':(s2>s1?'بازیکن ۲ برنده شد!':'مساوی!')) : 'همه کارت‌ها پیدا شد! +۲۰ سکه');
            }
            draw();
          } else setTimeout(() => { open = []; if (is2P) turn = turn===1?2:1; draw(); }, 600);
        }
      });
    };
    draw();
  }
};