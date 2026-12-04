function attachSwipe(el, onDir) {
  let sx = 0, sy = 0;
  el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.hypot(dx, dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) onDir(dx > 0 ? 'R' : 'L');
    else onDir(dy > 0 ? 'D' : 'U');
  }, { passive: true });
}

function makeDpadHtml(extraBtnHtml = '') {
  return `
    <div class="dpad-wrap" dir="ltr">
      <div class="dpad" dir="ltr">
        <button class="dp-btn dp-up" data-dir="U">▲</button>
        <button class="dp-btn dp-left" data-dir="L">◀</button>
        <button class="dp-btn dp-down" data-dir="D">▼</button>
        <button class="dp-btn dp-right" data-dir="R">▶</button>
      </div>
      ${extraBtnHtml}
    </div>`;
}

function bindDpad(root, onDir) {
  root.querySelectorAll('.dp-btn').forEach(b => {
    b.onpointerdown = e => { e.preventDefault(); onDir(b.dataset.dir); };
  });
  window.bindKeys(k => {
    if (k === 'ArrowUp' || k === 'w') onDir('U');
    if (k === 'ArrowDown' || k === 's') onDir('D');
    if (k === 'ArrowLeft' || k === 'a') onDir('L');
    if (k === 'ArrowRight' || k === 'd') onDir('R');
  });
}

window.GAMES_WORLD = {
  // 13. SNAKE (Proper Cross D-Pad + Swipe + Arrow Keys + Golden Apples)
  snake(root, lvl, onWin) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="sn-s">امتیاز: ۰</span><span id="sn-g">هدف: ۱۰۰</span></div>
        <canvas id="sn-cv" width="300" height="300"></canvas>
        ${makeDpadHtml()}
      </div>`;
    const cv = document.getElementById('sn-cv'), ctx = cv.getContext('2d');
    const N = 15, C = 20;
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
      if (snake.some(s => s.x === head.x && s.y === head.y)) {
        alive = false; SFX.bad();
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0,115,300,65);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Vazirmatn, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('باختی! مجدد بزن', 150, 155); return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10; SFX.win();
        document.getElementById('sn-s').textContent = `امتیاز: ${toFa(score)}`;
        if (score >= goal) onWin(20);
        do { food = {x:Math.floor(Math.random()*N), y:Math.floor(Math.random()*N)}; } while (snake.some(s=>s.x===food.x&&s.y===food.y));
      } else snake.pop();

      ctx.fillStyle = '#EAE1D0'; ctx.fillRect(0,0,300,300);
      ctx.strokeStyle = '#DFD4BF';
      for (let i=0;i<=N;i++) { ctx.beginPath(); ctx.moveTo(i*C,0); ctx.lineTo(i*C,300); ctx.moveTo(0,i*C); ctx.lineTo(300,i*C); ctx.stroke(); }
      ctx.fillStyle = '#B8422A'; ctx.beginPath(); ctx.arc(food.x*C+10, food.y*C+10, 7, 0, Math.PI*2); ctx.fill();
      snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? '#084D4D' : '#0D6E6E';
        ctx.fillRect(s.x*C+1, s.y*C+1, C-2, C-2);
      });
    }, 125);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 14. TETRIS (Full 10x20 Grid, Rotation, Line Clear, Proper D-Pad + Rotate Button)
  tetris(root, lvl, onWin) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="tt-s">امتیاز: ۰</span><span id="tt-l">خط‌ها: ۰</span></div>
        <canvas id="tt-cv" width="200" height="360"></canvas>
        ${makeDpadHtml('<button class="btn gold" id="tt-rot" style="height:64px;padding:0 16px;font-size:15px;">چرخش ↻</button>')}
      </div>`;
    const cv = document.getElementById('tt-cv'), ctx = cv.getContext('2d');
    const W = 10, H = 18, S = 20;
    const SHAPES = [
      [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
      [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[0,1,1],[1,1,0]], [[1,1,0],[0,1,1]]
    ];
    const COLS = ['#0D6E6E','#C48B22','#B8422A','#2563A6','#1E7A4B','#7B4B94','#D97724'];
    let board = Array.from({length:H}, () => Array(W).fill(0));
    let score = 0, lines = 0, over = false;
    const newP = () => {
      const idx = Math.floor(Math.random()*SHAPES.length);
      return { m: SHAPES[idx].map(r=>[...r]), c: idx+1, x: 3, y: 0 };
    };
    let p = newP();

    const collide = (m, ox, oy) => m.some((row, y) => row.some((v, x) => v && (oy+y>=H || ox+x<0 || ox+x>=W || (oy+y>=0 && board[oy+y][ox+x]))));
    const rotate = () => {
      const r = p.m[0].map((_, i) => p.m.map(row => row[i]).reverse());
      if (!collide(r, p.x, p.y)) { p.m = r; SFX.click(); draw(); }
    };
    const drop = () => {
      if (over) return;
      if (!collide(p.m, p.x, p.y + 1)) { p.y++; }
      else {
        p.m.forEach((row, y) => row.forEach((v, x) => { if (v && p.y+y>=0) board[p.y+y][p.x+x] = p.c; }));
        for (let y = H - 1; y >= 0; y--) {
          if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(W).fill(0)); lines++; score += 100; SFX.win(); y++; }
        }
        document.getElementById('tt-s').textContent = `امتیاز: ${toFa(score)}`;
        document.getElementById('tt-l').textContent = `خط‌ها: ${toFa(lines)}`;
        if (lines >= 5) onWin(30);
        p = newP();
        if (collide(p.m, p.x, p.y)) { over = true; SFX.bad(); }
      }
      draw();
    };
    const draw = () => {
      ctx.fillStyle = '#23201D'; ctx.fillRect(0,0,200,360);
      board.forEach((r,y) => r.forEach((v,x) => { if (v) { ctx.fillStyle = COLS[v-1]; ctx.fillRect(x*S+1,y*S+1,S-2,S-2); } }));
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
    draw();
    const tmr = setInterval(drop, 520);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 15. 2048 (Swipe + Proper D-Pad + Authentic Tile Colors)
  g2048(root, lvl, onWin) {
    let g = Array(16).fill(0), score = 0;
    const COLORS = {0:'#E5DAC7',2:'#FFFDF8',4:'#F5E8D0',8:'#E6A567',16:'#D97C46',32:'#C85A32',64:'#B83B2A',128:'#D4A838',256:'#C48B22',512:'#0D6E6E',1024:'#084D4D',2048:'#1E7A4B'};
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
        let l = [];
        for (let j=0;j<4;j++) l.push(dir==='L'||dir==='R' ? g[i*4+j] : g[j*4+i]);
        if (dir==='R'||dir==='D') l.reverse();
        l = slide(l);
        if (dir==='R'||dir==='D') l.reverse();
        for (let j=0;j<4;j++) { if (dir==='L'||dir==='R') g[i*4+j]=l[j]; else g[j*4+i]=l[j]; }
      }
      if (g.join(',') !== prev) { SFX.click(); add(); if (g.includes(2048)) onWin(50); draw(); }
    };
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>۲۰۴۸ کلاسیک</span><span>امتیاز: ${toFa(score)}</span></div>
          <div id="b2048" class="tile-grid" style="grid-template-columns:repeat(4,1fr);direction:ltr;background:#CBBCA4;padding:8px;border-radius:10px;">
            ${g.map(v => `<div style="height:66px;line-height:66px;border-radius:7px;font-weight:800;font-size:${v>=1000?18:22}px;background:${COLORS[v]||'#1D1916'};color:${v>=8?'#fff':'#1D1916'};">${v?toFa(v):''}</div>`).join('')}
          </div>
          ${makeDpadHtml()}
        </div>`;
      bindDpad(root, move); attachSwipe(document.getElementById('b2048'), move);
    };
    draw();
  },

  // 16. MINESWEEPER (Real Flood-Fill + Flag Toggle)
  mines(root, lvl, onWin) {
    const N = 8, MINES = 10;
    let board = Array(N*N).fill(0), open = Array(N*N).fill(false), flag = Array(N*N).fill(false);
    let flagMode = false, over = false, placed = false;

    const placeMines = safeIdx => {
      let c = 0;
      while (c < MINES) {
        const i = Math.floor(Math.random()*N*N);
        if (i !== safeIdx && board[i] !== -1) { board[i] = -1; c++; }
      }
      for (let i=0;i<N*N;i++) if (board[i] !== -1) {
        let cnt = 0, r = Math.floor(i/N), col = i%N;
        for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) {
          const nr=r+dr, nc=col+dc;
          if (nr>=0&&nr<N&&nc>=0&&nc<N&&board[nr*N+nc]===-1) cnt++;
        }
        board[i] = cnt;
      }
      placed = true;
    };

    const reveal = i => {
      if (open[i] || flag[i]) return;
      open[i] = true;
      if (board[i] === 0) {
        const r = Math.floor(i/N), col = i%N;
        for (let dr=-1;dr<=1;dr++) for (let dc=-1;dc<=1;dc++) {
          const nr=r+dr, nc=col+dc;
          if (nr>=0&&nr<N&&nc>=0&&nc<N) reveal(nr*N+nc);
        }
      }
    };

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>مین‌ها: ${toFa(MINES - flag.filter(Boolean).length)}</span>
            <button class="btn ${flagMode?'clay':'sec'}" id="m-flg" style="padding:5px 10px;">حالت پرچم 🚩: ${flagMode?'روشن':'خاموش'}</button></div>
          <div class="tile-grid" style="grid-template-columns:repeat(${N},1fr);gap:3px;direction:ltr;">
            ${board.map((v,i) => {
              let txt = '', bg = '#DDD1BC';
              if (open[i]) { bg = v===-1 ? '#B8422A' : '#FFFDF8'; txt = v===-1 ? '💣' : (v ? toFa(v) : ''); }
              else if (flag[i]) txt = '🚩';
              return `<div class="tile" data-i="${i}" style="height:38px;line-height:36px;padding:0;font-size:14px;background:${bg};">${txt}</div>`;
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
        if (board[i] === -1) { open = open.map((_,k)=>board[k]===-1?true:open[k]); over = true; SFX.bad(); draw(); return; }
        reveal(i); SFX.click();
        if (open.filter(Boolean).length === N*N - MINES) { over = true; SFX.win(); onWin(25); }
        draw();
      });
    };
    draw();
  },

  // 17. SUDOKU (Real Playable 9x9 Persian Sudoku)
  sudoku(root, lvl, onWin) {
    const BASE = [
      '534678912','672195348','198342567',
      '859761423','426853791','713924856',
      '961537284','287419635','345286179'
    ].map(r => r.split('').map(Number));
    const sol = BASE.map(r => [...r]);
    const grid = BASE.map(r => r.map(v => Math.random() < 0.45 ? 0 : v));
    const fixed = grid.map(r => r.map(v => v !== 0));
    let sel = null;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>سودوکو — مرحله ${toFa(lvl)}</span><span>یک خانه و سپس عدد را بزن</span></div>
          <div style="display:grid;grid-template-columns:repeat(9,1fr);gap:2px;direction:ltr;background:#1D1916;padding:2px;border-radius:6px;">
            ${grid.flat().map((v, idx) => {
              const r = Math.floor(idx/9), c = idx%9;
              const isSel = sel && sel[0]===r && sel[1]===c;
              const wrong = v && v !== sol[r][c];
              return `<div data-r="${r}" data-c="${c}" style="height:34px;line-height:34px;font-weight:800;font-size:15px;cursor:pointer;
                background:${isSel?'#0D6E6E':(fixed[r][c]?'#EFE7D8':'#FFFDF8')};
                color:${isSel?'#fff':(wrong?'#B8422A':'#1D1916')};">${v ? toFa(v) : ''}</div>`;
            }).join('')}
          </div>
          <div class="tile-grid" style="grid-template-columns:repeat(5,1fr);margin-top:10px;direction:ltr;">
            ${[1,2,3,4,5,6,7,8,9,0].map(n => `<button class="tile" data-n="${n}" style="padding:9px 0;">${n?toFa(n):'پاک'}</button>`).join('')}
          </div>
        </div>`;
      root.querySelectorAll('[data-r]').forEach(el => el.onclick = () => {
        const r=+el.dataset.r, c=+el.dataset.c;
        if (!fixed[r][c]) { sel = [r,c]; draw(); }
      });
      root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
        if (!sel) return;
        grid[sel[0]][sel[1]] = Number(b.dataset.n); SFX.click();
        if (grid.every((row,r) => row.every((v,c) => v === sol[r][c]))) { SFX.win(); onWin(35); }
        draw();
      });
    };
    draw();
  },

  // 18. SIMORGH (Persian Wordle with On-Screen Keyboard)
  wordle(root, lvl, onWin) {
    const target = WORDLE_FA[(lvl - 1) % WORDLE_FA.length];
    const ROWS = [['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],['ش','س','ی','ب','ل','ا','ت','ن','م','ک','گ'],['ظ','ط','ز','ر','ذ','د','پ','و','چ']];
    let guesses = [], cur = '', done = false;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>سیمرغ (وردل فارسی)</span><span>کلمه ۵ حرفی</span></div>
          <div style="display:grid;gap:5px;max-width:270px;margin:0 auto 12px;">
            ${Array.from({length:6}, (_, r) => {
              const g = guesses[r] || (r === guesses.length ? cur : '');
              return `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;">
                ${Array.from({length:5}, (_, c) => {
                  const ch = g[c] || '';
                  let cls = '';
                  if (r < guesses.length) cls = target[c] === ch ? 'ok' : (target.includes(ch) ? 'warn' : 'bad');
                  return `<div class="tile ${cls}" style="height:44px;line-height:24px;">${ch}</div>`;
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
        if (cur === target) { done = true; SFX.win(); onWin(25); }
        else if (guesses.length === 6) { done = true; SFX.bad(); alert(`کلمه درست: ${target}`); }
        cur = ''; draw();
      };
    };
    draw();
  },

  // 19. BREAKOUT (Touch-Drag Paddle + Brick Layers)
  breakout(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="br-s">امتیاز: ۰</span><span>پد را با انگشت بکشید</span></div><canvas id="br-cv" width="300" height="340"></canvas></div>`;
    const cv = document.getElementById('br-cv'), ctx = cv.getContext('2d');
    let px = 115, bx = 150, by = 240, vx = 3.2, vy = -3.4, score = 0, alive = true;
    const bricks = [];
    for (let r=0;r<4;r++) for (let c=0;c<6;c++) bricks.push({x:c*48+8, y:r*22+30, w:42, h:16, ok:true, col:['#B8422A','#D9822B','#0D6E6E','#1E7A4B'][r]});

    const setX = clientX => { const rect = cv.getBoundingClientRect(); px = Math.max(0, Math.min(230, (clientX - rect.left)*(300/rect.width) - 35)); };
    cv.onpointermove = e => setX(e.clientX);
    cv.ontouchmove = e => { e.preventDefault(); setX(e.touches[0].clientX); };

    let raf;
    const loop = () => {
      if (!alive) return;
      bx += vx; by += vy;
      if (bx < 7 || bx > 293) vx = -vx;
      if (by < 7) vy = -vy;
      if (by > 305 && by < 320 && bx > px && bx < px + 70) { vy = -Math.abs(vy); SFX.click(); }
      if (by > 345) { alive = false; SFX.bad(); return; }
      bricks.forEach(b => {
        if (b.ok && bx > b.x && bx < b.x+b.w && by > b.y && by < b.y+b.h) {
          b.ok = false; vy = -vy; score += 10; SFX.win();
          document.getElementById('br-s').textContent = `امتیاز: ${toFa(score)}`;
        }
      });
      ctx.fillStyle = '#EAE1D0'; ctx.fillRect(0,0,300,340);
      bricks.forEach(b => { if (b.ok) { ctx.fillStyle = b.col; ctx.fillRect(b.x, b.y, b.w, b.h); } });
      ctx.fillStyle = '#1D1916'; ctx.fillRect(px, 312, 70, 10);
      ctx.fillStyle = '#B8422A'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI*2); ctx.fill();
      if (bricks.every(b => !b.ok)) { alive = false; onWin(25); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 20. FLAPPY BIRD
  flappy(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="fl-s">امتیاز: ۰</span><span>برای پرواز صفحه را لمس کن</span></div><canvas id="fl-cv" width="300" height="360"></canvas></div>`;
    const cv = document.getElementById('fl-cv'), ctx = cv.getContext('2d');
    let y = 160, vy = 0, pipes = [{x:320, h:110}], score = 0, alive = true;
    const flap = () => { if (alive) { vy = -5.6; SFX.click(); } };
    cv.onpointerdown = e => { e.preventDefault(); flap(); };
    window.bindKeys(k => { if (k === ' ' || k === 'ArrowUp') flap(); });

    let raf;
    const loop = () => {
      if (!alive) return;
      vy += 0.28; y += vy;
      if (pipes[pipes.length-1].x < 155) pipes.push({x:320, h:60 + Math.random()*150});
      ctx.fillStyle = '#D9ECEB'; ctx.fillRect(0,0,300,360);
      pipes.forEach(p => {
        p.x -= 2.4;
        ctx.fillStyle = '#0D6E6E';
        ctx.fillRect(p.x, 0, 44, p.h); ctx.fillRect(p.x, p.h + 110, 44, 360);
        if (!p.pass && p.x < 60) { p.pass = true; score++; SFX.win(); document.getElementById('fl-s').textContent = `امتیاز: ${toFa(score)}`; if (score === 10) onWin(25); }
        if (p.x < 82 && p.x + 44 > 58 && (y - 11 < p.h || y + 11 > p.h + 110)) alive = false;
      });
      pipes = pipes.filter(p => p.x > -50);
      if (y < 0 || y > 355) alive = false;
      ctx.fillStyle = '#C48B22'; ctx.beginPath(); ctx.arc(70, y, 12, 0, Math.PI*2); ctx.fill();
      if (!alive) SFX.bad(); else raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 21. DESERT RUNNER (Dino Style)
  dino(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="dn-s">امتیاز: ۰</span><span>برای پرش لمس کن</span></div><canvas id="dn-cv" width="320" height="200"></canvas></div>`;
    const cv = document.getElementById('dn-cv'), ctx = cv.getContext('2d');
    let y = 140, vy = 0, obs = [{x:340, w:18, h:32}], score = 0, alive = true;
    const jump = () => { if (y >= 139 && alive) { vy = -9.5; SFX.click(); } };
    cv.onpointerdown = e => { e.preventDefault(); jump(); };
    window.bindKeys(k => { if (k === ' ' || k === 'ArrowUp') jump(); });

    let raf;
    const loop = () => {
      if (!alive) return;
      vy += 0.55; y = Math.min(140, y + vy); score += 0.2;
      if (obs[obs.length-1].x < 170) obs.push({x:340 + Math.random()*80, w:18, h:26 + Math.random()*16});
      ctx.fillStyle = '#F3E9D7'; ctx.fillRect(0,0,320,200);
      ctx.fillStyle = '#C7B89E'; ctx.fillRect(0,170,320,30);
      ctx.fillStyle = '#0D6E6E'; ctx.fillRect(40, y, 24, 30);
      obs.forEach(o => {
        o.x -= 4.2; ctx.fillStyle = '#B8422A'; ctx.fillRect(o.x, 170 - o.h, o.w, o.h);
        if (o.x < 62 && o.x + o.w > 42 && y + 28 > 170 - o.h) { alive = false; SFX.bad(); }
      });
      obs = obs.filter(o => o.x > -30);
      document.getElementById('dn-s').textContent = `امتیاز: ${toFa(Math.floor(score))}`;
      if (Math.floor(score) === 100) onWin(20);
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 22. AIR HOCKEY / PONG
  pong(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="pg-s">شما ۰ - ۰ حریف</span><span>پد پایین را بکشید</span></div><canvas id="pg-cv" width="280" height="350"></canvas></div>`;
    const cv = document.getElementById('pg-cv'), ctx = cv.getContext('2d');
    let px = 110, ax = 110, bx = 140, by = 175, vx = 3.2, vy = 3.5, ms = 0, as = 0, alive = true;
    const setX = cx => { const r = cv.getBoundingClientRect(); px = Math.max(0, Math.min(220, (cx-r.left)*(280/r.width)-30)); };
    cv.onpointermove = e => setX(e.clientX);
    cv.ontouchmove = e => { e.preventDefault(); setX(e.touches[0].clientX); };

    let raf;
    const loop = () => {
      if (!alive) return;
      bx += vx; by += vy;
      if (bx < 8 || bx > 272) vx = -vx;
      ax += (bx - (ax + 30)) * 0.08;
      if (by > 316 && bx > px && bx < px+60) { vy = -Math.abs(vy); SFX.click(); }
      if (by < 34 && bx > ax && bx < ax+60) { vy = Math.abs(vy); SFX.click(); }
      if (by < 0) { ms++; bx=140; by=175; SFX.win(); }
      if (by > 350) { as++; bx=140; by=175; SFX.bad(); }
      document.getElementById('pg-s').textContent = `شما ${toFa(ms)} - ${toFa(as)} حریف`;
      if (ms >= 5) { alive = false; onWin(25); return; }
      ctx.fillStyle = '#EAE1D0'; ctx.fillRect(0,0,280,350);
      ctx.fillStyle = '#B8422A'; ctx.fillRect(ax, 18, 60, 10);
      ctx.fillStyle = '#0D6E6E'; ctx.fillRect(px, 322, 60, 10);
      ctx.fillStyle = '#1D1916'; ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI*2); ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 23. SPACE SHOOTER
  shooter(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><span id="sh-s">امتیاز: ۰</span><span>سفینه را حرکت دهید</span></div><canvas id="sh-cv" width="280" height="330"></canvas></div>`;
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
      ctx.fillStyle = '#1C1B19'; ctx.fillRect(0,0,280,330);
      ctx.fillStyle = '#0D6E6E'; ctx.fillRect(px-14, 295, 28, 16);
      ctx.fillStyle = '#E5B248'; bullets.forEach(b => ctx.fillRect(b.x-2, b.y, 4, 10));
      enemies = enemies.filter(e => {
        const hit = bullets.findIndex(b => Math.hypot(b.x-e.x, b.y-e.y) < 16);
        if (hit >= 0) { bullets.splice(hit,1); score += 10; SFX.win(); document.getElementById('sh-s').textContent = `امتیاز: ${toFa(score)}`; if (score === 150) onWin(25); return false; }
        if (e.y > 315) { alive = false; SFX.bad(); return false; }
        ctx.fillStyle = '#C84B31'; ctx.fillRect(e.x-12, e.y-10, 24, 20);
        return true;
      });
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 24. MEMORY MATCH
  memory(root, lvl, onWin) {
    const syms = ['انار','سماور','قالی','تار','سنگک','چای','ستاره','دماوند'];
    const cards = [...syms, ...syms].sort(() => Math.random() - 0.5);
    let open = [], done = [], moves = 0;
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>حافظه ایرانی</span><span>حرکت: ${toFa(moves)}</span></div>
          <div class="tile-grid" style="grid-template-columns:repeat(4,1fr);">
            ${cards.map((c,i) => {
              const show = open.includes(i) || done.includes(i);
              return `<div class="tile ${done.includes(i)?'ok':''}" data-i="${i}" style="height:64px;line-height:44px;font-size:13px;">${show ? c : '؟'}</div>`;
            }).join('')}
          </div>
        </div>`;
      root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
        const i = Number(t.dataset.i);
        if (open.includes(i) || done.includes(i) || open.length === 2) return;
        open.push(i); SFX.click(); draw();
        if (open.length === 2) {
          moves++; const [a,b] = open;
          if (cards[a] === cards[b]) { done.push(a,b); open=[]; SFX.win(); if (done.length===cards.length) onWin(20); draw(); }
          else setTimeout(() => { open=[]; draw(); }, 600);
        }
      });
    };
    draw();
  }
};