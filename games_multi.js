window.GAMES_MULTI = {
  // 12. CONNECT 4 (چهارمهره - 2P OR Bot with Easy/Medium/Hard AI)
  connect4(root, lvl, onWin) {
    const R = 6, C = 7;
    let vsBot = true, grid = Array.from({length:R}, () => Array(C).fill(0)), turn = 1, over = false;

    const dropRow = (g, c) => { for (let r = R - 1; r >= 0; r--) if (g[r][c] === 0) return r; return -1; };
    const checkWin = (g, p) => {
      for (let r=0;r<R;r++) for (let c=0;c<C;c++) {
        if (g[r][c] !== p) continue;
        if (c+3<C && g[r][c+1]===p && g[r][c+2]===p && g[r][c+3]===p) return true;
        if (r+3<R && g[r+1][c]===p && g[r+2][c]===p && g[r+3][c]===p) return true;
        if (r+3<R && c+3<C && g[r+1][c+1]===p && g[r+2][c+2]===p && g[r+3][c+3]===p) return true;
        if (r+3<R && c-3>=0 && g[r+1][c-1]===p && g[r+2][c-2]===p && g[r+3][c-3]===p) return true;
      }
      return false;
    };

    const botCol = () => {
      const valid = []; for (let c=0;c<C;c++) if (dropRow(grid,c) >= 0) valid.push(c);
      const diff = window.getBotDiff();
      if (diff === 'easy') return valid[Math.floor(Math.random()*valid.length)];
      // Check immediate bot win
      for (const c of valid) { const r = dropRow(grid,c); grid[r][c]=2; const w=checkWin(grid,2); grid[r][c]=0; if (w) return c; }
      // Check immediate block
      for (const c of valid) { const r = dropRow(grid,c); grid[r][c]=1; const w=checkWin(grid,1); grid[r][c]=0; if (w) return c; }
      if (diff === 'hard') {
        // Avoid setting up opponent win directly above
        const safe = valid.filter(c => {
          const r = dropRow(grid,c); if (r === 0) return true;
          grid[r][c]=2; grid[r-1][c]=1; const danger = checkWin(grid,1); grid[r][c]=0; grid[r-1][c]=0;
          return !danger;
        });
        const pool = safe.length ? safe : valid;
        return pool.sort((a,b) => Math.abs(3-a) - Math.abs(3-b))[0];
      }
      return valid.includes(3) ? 3 : valid[Math.floor(Math.random()*valid.length)];
    };

    const draw = (msg = turn===1 ? 'نوبت قرمز' : (vsBot ? 'نوبت ربات...' : 'نوبت زرد')) => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="c4-m">
              <button class="seg-btn ${vsBot?'active':''}" data-m="bot">با ربات (${DIFF_NAMES[window.getBotDiff()]})</button>
              <button class="seg-btn ${!vsBot?'active':''}" data-m="2p">دو نفره</button>
            </div>
            <strong style="color:var(--accent);">${msg}</strong>
          </div>
          <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#1F3A5F;padding:8px;border-radius:12px;direction:ltr;">
            ${grid.flat().map((v, idx) => {
              const c = idx % C;
              const bg = v===1 ? '#C2412D' : (v===2 ? '#E5A924' : '#F4F3EF');
              return `<div data-c="${c}" style="aspect-ratio:1;border-radius:50%;background:${bg};cursor:pointer;box-shadow:inset 0 2px 4px rgba(0,0,0,0.2);"></div>`;
            }).join('')}
          </div>
        </div>`;

      root.querySelectorAll('#c4-m .seg-btn').forEach(b => b.onclick = () => {
        vsBot = b.dataset.m === 'bot';
        grid = Array.from({length:R}, () => Array(C).fill(0)); turn = 1; over = false; draw();
      });

      if (over) return;
      root.querySelectorAll('[data-c]').forEach(el => el.onclick = () => {
        if (vsBot && turn === 2) return;
        const c = Number(el.dataset.c), r = dropRow(grid, c);
        if (r < 0) return;
        grid[r][c] = turn; SFX.click();
        if (checkWin(grid, turn)) {
          over = true; SFX.win();
          if (turn === 1) onWin(25);
          draw(turn === 1 ? 'قرمز برنده شد!' : 'زرد برنده شد!'); return;
        }
        if (grid[0].every(Boolean)) { over = true; draw('مساوی شد!'); return; }
        turn = turn === 1 ? 2 : 1;
        if (vsBot && turn === 2) {
          draw('نوبت ربات...');
          setTimeout(() => {
            const bc = botCol(), br = dropRow(grid, bc);
            grid[br][bc] = 2; SFX.click();
            if (checkWin(grid, 2)) { over = true; SFX.bad(); draw('ربات برنده شد!'); return; }
            if (grid[0].every(Boolean)) { over = true; draw('مساوی شد!'); return; }
            turn = 1; draw('نوبت قرمز');
          }, 380);
        } else draw();
      });
    };
    draw();
  },

  // 13. DOTS & BOXES (نقطه‌بازی اصیل ایرانی - 2P OR Smart Bot)
  dots(root, lvl, onWin) {
    const N = 4; // 4x4 boxes, 5x5 dots
    let vsBot = true, turn = 1, s1 = 0, s2 = 0;
    let hLines = Array.from({length:N+1}, () => Array(N).fill(0));
    let vLines = Array.from({length:N}, () => Array(N+1).fill(0));
    let boxes = Array.from({length:N}, () => Array(N).fill(0));

    const boxSides = (r, c) => (hLines[r][c]?1:0)+(hLines[r+1][c]?1:0)+(vLines[r][c]?1:0)+(vLines[r][c+1]?1:0);
    const applyLine = (type, r, c, who) => {
      if (type === 'h') hLines[r][c] = who; else vLines[r][c] = who;
      let gained = 0;
      for (let br=0;br<N;br++) for (let bc=0;bc<N;bc++) {
        if (!boxes[br][bc] && boxSides(br,bc) === 4) { boxes[br][bc] = who; gained++; }
      }
      if (gained) { if (who===1) s1 += gained; else s2 += gained; SFX.win(); }
      else SFX.click();
      return gained;
    };

    const getMoves = () => {
      const m = [];
      for (let r=0;r<=N;r++) for (let c=0;c<N;c++) if (!hLines[r][c]) m.push({t:'h',r,c});
      for (let r=0;r<N;r++) for (let c=0;c<=N;c++) if (!vLines[r][c]) m.push({t:'v',r,c});
      return m;
    };

    const botStep = () => {
      const moves = getMoves();
      if (!moves.length) return;
      const diff = window.getBotDiff();
      let pick = null;
      // 1. Take any completable box (Medium & Hard)
      if (diff !== 'easy') {
        pick = moves.find(m => {
          if (m.t==='h') hLines[m.r][m.c]=2; else vLines[m.r][m.c]=2;
          let ok = false;
          for (let br=0;br<N;br++) for (let bc=0;bc<N;bc++) if (!boxes[br][bc] && boxSides(br,bc)===4) ok = true;
          if (m.t==='h') hLines[m.r][m.c]=0; else vLines[m.r][m.c]=0;
          return ok;
        });
      }
      // 2. Hard: avoid giving opponent a 3-sided box
      if (!pick && diff === 'hard') {
        const safe = moves.filter(m => {
          if (m.t==='h') hLines[m.r][m.c]=2; else vLines[m.r][m.c]=2;
          let bad = false;
          for (let br=0;br<N;br++) for (let bc=0;bc<N;bc++) if (!boxes[br][bc] && boxSides(br,bc)===3) bad = true;
          if (m.t==='h') hLines[m.r][m.c]=0; else vLines[m.r][m.c]=0;
          return !bad;
        });
        if (safe.length) pick = safe[Math.floor(Math.random()*safe.length)];
      }
      if (!pick) pick = moves[Math.floor(Math.random()*moves.length)];
      const gained = applyLine(pick.t, pick.r, pick.c, 2);
      if (s1 + s2 === N * N) { draw(); checkFinish(); return; }
      if (gained) { draw(); setTimeout(botStep, 350); }
      else { turn = 1; draw(); }
    };

    const checkFinish = () => {
      if (s1 > s2) { onWin(25); showToast('بازیکن اول (سبز) برنده شد!'); }
      else if (s2 > s1) showToast(vsBot ? 'ربات برنده شد!' : 'بازیکن دوم (قرمز) برنده شد!');
      else showToast('بازی مساوی شد!');
    };

    const draw = () => {
      const cells = [];
      for (let r = 0; r < N*2 + 1; r++) {
        for (let c = 0; c < N*2 + 1; c++) {
          if (r%2===0 && c%2===0) cells.push(`<div style="width:12px;height:12px;border-radius:50%;background:#171614;margin:auto;"></div>`);
          else if (r%2===0 && c%2===1) {
            const v = hLines[r/2][(c-1)/2];
            cells.push(`<div data-t="h" data-r="${r/2}" data-c="${(c-1)/2}" style="height:12px;border-radius:4px;cursor:pointer;background:${v===1?'#0F6B5D':(v===2?'#C2412D':'#E4E0D6')};"></div>`);
          } else if (r%2===1 && c%2===0) {
            const v = vLines[(r-1)/2][c/2];
            cells.push(`<div data-t="v" data-r="${(r-1)/2}" data-c="${c/2}" style="width:12px;height:46px;margin:auto;border-radius:4px;cursor:pointer;background:${v===1?'#0F6B5D':(v===2?'#C2412D':'#E4E0D6')};"></div>`);
          } else {
            const b = boxes[(r-1)/2][(c-1)/2];
            cells.push(`<div style="height:46px;border-radius:6px;background:${b===1?'#D7EFEA':(b===2?'#F8DCD6':'transparent')};display:flex;align-items:center;justify-content:center;font-weight:800;color:${b===1?'#0F6B5D':'#C2412D'};">${b===1?'۱':(b===2?'۲':'')}</div>`);
          }
        }
      }

      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="dt-m">
              <button class="seg-btn ${vsBot?'active':''}" data-m="bot">با ربات (${DIFF_NAMES[window.getBotDiff()]})</button>
              <button class="seg-btn ${!vsBot?'active':''}" data-m="2p">دو نفره</button>
            </div>
            <strong>سبز ${toFa(s1)} - ${toFa(s2)} قرمز</strong>
          </div>
          <div style="font-size:12.5px;font-weight:700;color:var(--ink-2);margin-bottom:10px;">
            نوبت: <strong style="color:${turn===1?'#0F6B5D':'#C2412D'};">${turn===1?'بازیکن ۱ (سبز)':(vsBot?'ربات':'بازیکن ۲ (قرمز)')}</strong>
          </div>
          <div style="display:grid;grid-template-columns:14px 1fr 14px 1fr 14px 1fr 14px 1fr 14px;gap:3px;max-width:290px;margin:0 auto;direction:ltr;align-items:center;">
            ${cells.join('')}
          </div>
        </div>`;

      root.querySelectorAll('#dt-m .seg-btn').forEach(b => b.onclick = () => {
        vsBot = b.dataset.m === 'bot'; turn = 1; s1 = 0; s2 = 0;
        hLines = Array.from({length:N+1}, ()=>Array(N).fill(0));
        vLines = Array.from({length:N}, ()=>Array(N+1).fill(0));
        boxes = Array.from({length:N}, ()=>Array(N).fill(0));
        draw();
      });

      root.querySelectorAll('[data-t]').forEach(el => el.onclick = () => {
        if (vsBot && turn === 2) return;
        const t = el.dataset.t, r = +el.dataset.r, c = +el.dataset.c;
        if ((t==='h' && hLines[r][c]) || (t==='v' && vLines[r][c])) return;
        const gained = applyLine(t, r, c, turn);
        if (s1 + s2 === N * N) { draw(); checkFinish(); return; }
        if (!gained) {
          turn = turn === 1 ? 2 : 1;
          draw();
          if (vsBot && turn === 2) setTimeout(botStep, 350);
        } else draw();
      });
    };
    draw();
  },

  // 14. DOOZ (2P OR Easy/Medium/Hard Unbeatable Minimax)
  dooz(root, lvl, onWin) {
    let vsBot = true, b = Array(9).fill(''), turn = '×', over = false;
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const check = arr => {
      for (const [x,y,z] of wins) if (arr[x] && arr[x]===arr[y] && arr[x]===arr[z]) return arr[x];
      return arr.includes('') ? null : 'draw';
    };
    const minimax = (arr, isMax) => {
      const w = check(arr);
      if (w === '○') return 10; if (w === '×') return -10; if (w === 'draw') return 0;
      let best = isMax ? -99 : 99;
      for (let i=0;i<9;i++) if (!arr[i]) {
        arr[i] = isMax ? '○' : '×';
        const val = minimax(arr, !isMax);
        arr[i] = '';
        best = isMax ? Math.max(best, val) : Math.min(best, val);
      }
      return best;
    };
    const botPick = () => {
      const empty = b.map((v,i)=>v===''?i:-1).filter(i=>i>=0);
      const diff = window.getBotDiff();
      if (diff === 'easy') return empty[Math.floor(Math.random()*empty.length)];
      if (diff === 'medium') {
        for (const [x,y,z] of wins) { const a=[b[x],b[y],b[z]]; if (a.filter(v=>v==='○').length===2 && a.includes('')) return [x,y,z][a.indexOf('')]; }
        for (const [x,y,z] of wins) { const a=[b[x],b[y],b[z]]; if (a.filter(v=>v==='×').length===2 && a.includes('')) return [x,y,z][a.indexOf('')]; }
        return empty[Math.floor(Math.random()*empty.length)];
      }
      // Hard: Full Minimax
      let bestScore = -99, bestMove = empty[0];
      for (const i of empty) {
        b[i] = '○'; const sc = minimax(b, false); b[i] = '';
        if (sc > bestScore) { bestScore = sc; bestMove = i; }
      }
      return bestMove;
    };

    const draw = (msg = `نوبت ${turn}`) => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="dz-m">
              <button class="seg-btn ${vsBot?'active':''}" data-m="bot">با ربات (${DIFF_NAMES[window.getBotDiff()]})</button>
              <button class="seg-btn ${!vsBot?'active':''}" data-m="2p">دو نفره</button>
            </div>
            <strong>${msg}</strong>
          </div>
          <div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">
            ${b.map((v,i) => `<div class="tile" data-i="${i}" style="height:84px;line-height:60px;font-size:34px;color:${v==='×'?'var(--accent)':'var(--danger)'};">${v}</div>`).join('')}
          </div>
        </div>`;
      root.querySelectorAll('#dz-m .seg-btn').forEach(btn => btn.onclick = () => {
        vsBot = btn.dataset.m === 'bot'; b = Array(9).fill(''); turn = '×'; over = false; draw('نوبت ×');
      });
      if (over) return;
      root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
        const i = Number(t.dataset.i); if (b[i]) return;
        b[i] = turn; SFX.click();
        let w = check(b);
        if (w) { over = true; if (w==='×') { SFX.win(); onWin(15); } draw(w==='draw'?'مساوی شد':`برنده: ${w}`); return; }
        if (vsBot) {
          const ai = botPick(); if (ai !== undefined) b[ai] = '○';
          w = check(b);
          if (w) { over = true; SFX.bad(); draw(w==='draw'?'مساوی شد':`برنده: ${w}`); return; }
          draw('نوبت ×');
        } else {
          turn = turn === '×' ? '○' : '×'; draw(`نوبت ${turn}`);
        }
      });
    };
    draw('نوبت ×');
  },

  // 15. AIR HOCKEY (TRUE SIMULTANEOUS 2-PLAYER MULTI-TOUCH OR 3-DIFFICULTY BOT)
  pong(root, lvl, onWin) {
    let vsBot = false; // Default to 2P split-screen multiplayer!
    const build = () => {
      if (window._pongRaf) cancelAnimationFrame(window._pongRaf);
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="pg-m">
              <button class="seg-btn ${!vsBot?'active':''}" data-m="2p">دو نفره همزمان</button>
              <button class="seg-btn ${vsBot?'active':''}" data-m="bot">با ربات (${DIFF_NAMES[window.getBotDiff()]})</button>
            </div>
            <strong id="pg-s">پایین ۰ - ۰ بالا</strong>
          </div>
          <canvas id="pg-cv" width="290" height="390"></canvas>
          <div style="font-size:12px;color:var(--ink-3);margin-top:8px;">
            ${vsBot ? 'پد پایین را با انگشت بکشید' : 'هر بازیکن نیمه خودش را همزمان با انگشت کنترل کند (یا کلیدهای A/D و چپ/راست)'}
          </div>
        </div>`;

      root.querySelectorAll('#pg-m .seg-btn').forEach(b => b.onclick = () => { vsBot = b.dataset.m === 'bot'; build(); });

      const cv = document.getElementById('pg-cv'), ctx = cv.getContext('2d');
      let p1 = 115, p2 = 115, bx = 145, by = 195, vx = 3.2, vy = 3.6, s1 = 0, s2 = 0, alive = true;
      const botTrack = { easy: 0.045, medium: 0.09, hard: 0.17 }[window.getBotDiff()];

      const handlePt = (clientX, clientY) => {
        const r = cv.getBoundingClientRect();
        const x = (clientX - r.left) * (290 / r.width) - 32;
        const y = (clientY - r.top) * (390 / r.height);
        const clamped = Math.max(0, Math.min(226, x));
        if (!vsBot && y < 195) p2 = clamped;
        else p1 = clamped;
      };
      cv.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') handlePt(e.clientX, e.clientY); };
      cv.addEventListener('touchstart', e => { e.preventDefault(); [...e.touches].forEach(t => handlePt(t.clientX, t.clientY)); }, { passive: false });
      cv.addEventListener('touchmove', e => { e.preventDefault(); [...e.touches].forEach(t => handlePt(t.clientX, t.clientY)); }, { passive: false });
      window.bindKeys(k => {
        if (k === 'ArrowLeft') p1 = Math.max(0, p1 - 24);
        if (k === 'ArrowRight') p1 = Math.min(226, p1 + 24);
        if (!vsBot && k === 'a') p2 = Math.max(0, p2 - 24);
        if (!vsBot && k === 'd') p2 = Math.min(226, p2 + 24);
      });

      const loop = () => {
        if (!alive) return;
        bx += vx; by += vy;
        if (bx < 8 || bx > 282) vx = -vx;
        if (vsBot) p2 = Math.max(0, Math.min(226, p2 + (bx - (p2 + 32)) * botTrack));

        if (by > 352 && by < 368 && bx > p1 - 6 && bx < p1 + 70) {
          vy = -Math.min(6.8, Math.abs(vy) * 1.04);
          vx = ((bx - (p1 + 32)) / 32) * 4.5; SFX.click();
        }
        if (by < 38 && by > 22 && bx > p2 - 6 && bx < p2 + 70) {
          vy = Math.min(6.8, Math.abs(vy) * 1.04);
          vx = ((bx - (p2 + 32)) / 32) * 4.5; SFX.click();
        }
        if (by < 0) { s1++; bx=145; by=195; vx=3*(Math.random()>.5?1:-1); vy=3.5; SFX.win(); }
        if (by > 390) { s2++; bx=145; by=195; vx=3*(Math.random()>.5?1:-1); vy=-3.5; SFX.bad(); }

        const scEl = document.getElementById('pg-s');
        if (scEl) scEl.textContent = `پایین ${toFa(s1)} - ${toFa(s2)} بالا`;
        if (s1 >= 5 || s2 >= 5) {
          alive = false;
          if (s1 >= 5) onWin(25);
          showToast(s1 >= 5 ? 'بازیکن پایین برنده شد!' : (vsBot ? 'ربات برنده شد!' : 'بازیکن بالا برنده شد!'));
          return;
        }
        ctx.fillStyle = '#EDEAE1'; ctx.fillRect(0,0,290,390);
        ctx.strokeStyle = '#CFC9BC'; ctx.setLineDash([8,8]); ctx.beginPath(); ctx.moveTo(0,195); ctx.lineTo(290,195); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#C2412D'; ctx.fillRect(p2, 22, 64, 12);
        ctx.fillStyle = '#0F6B5D'; ctx.fillRect(p1, 356, 64, 12);
        ctx.fillStyle = '#171614'; ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, Math.PI*2); ctx.fill();
        window._pongRaf = requestAnimationFrame(loop);
      };
      window._pongRaf = requestAnimationFrame(loop);
      window.setCleanup(() => { alive = false; cancelAnimationFrame(window._pongRaf); });
    };
    build();
  },

  // 16. TUG OF WAR (طناب‌کشی دو نفره همزمان روی یک گوشی)
  tug(root, lvl, onWin) {
    let pos = 50, over = false;
    root.innerHTML = `
      <div class="split-arena">
        <div class="split-half top" id="tug-top">
          <div style="font-size:13px;color:var(--ink-3);font-weight:700;">بازیکن بالا (قرمز)</div>
          <div style="font-size:24px;font-weight:800;color:var(--danger);margin-top:6px;">سریع ضربه بزن!</div>
        </div>
        <div style="height:26px;background:var(--surface-2);position:relative;border-top:1px solid var(--border);border-bottom:1px solid var(--border);">
          <div id="tug-bar" style="position:absolute;inset:0;width:50%;background:var(--accent);transition:width .06s;"></div>
          <div style="position:absolute;left:50%;top:0;bottom:0;width:3px;background:#171614;"></div>
        </div>
        <div class="split-half bot" id="tug-bot">
          <div style="font-size:13px;color:var(--ink-3);font-weight:700;">بازیکن پایین (سبز)</div>
          <div style="font-size:24px;font-weight:800;color:var(--accent);margin-top:6px;">سریع ضربه بزن!</div>
        </div>
      </div>`;
    const update = delta => {
      if (over) return;
      pos = Math.max(0, Math.min(100, pos + delta));
      SFX.click();
      document.getElementById('tug-bar').style.width = pos + '%';
      if (pos >= 100) { over = true; SFX.win(); onWin(15); showToast('بازیکن پایین (سبز) برنده طناب‌کشی شد!'); }
      if (pos <= 0) { over = true; SFX.win(); onWin(15); showToast('بازیکن بالا (قرمز) برنده طناب‌کشی شد!'); }
    };
    document.getElementById('tug-top').onpointerdown = e => { e.preventDefault(); update(-5); };
    document.getElementById('tug-bot').onpointerdown = e => { e.preventDefault(); update(5); };
    window.bindKeys(k => { if (k === 'w') update(-5); if (k === 'ArrowUp') update(5); });
  },

  // 17. REFLEX DUEL (دوئل واکنش دو نفره همزمان)
  reflex(root, lvl, onWin) {
    let state = 'wait', s1 = 0, s2 = 0, timer = null;
    window.setCleanup(() => clearTimeout(timer));

    const startRound = () => {
      state = 'armed';
      const top = document.getElementById('rf-top'), bot = document.getElementById('rf-bot');
      top.className = 'split-half top'; bot.className = 'split-half bot';
      document.getElementById('rf-tm').textContent = 'صبر کن تا سبز بشه...';
      document.getElementById('rf-bm').textContent = 'صبر کن تا سبز بشه...';
      clearTimeout(timer);
      timer = setTimeout(() => {
        state = 'go'; SFX.win();
        top.classList.add('go'); bot.classList.add('go');
        document.getElementById('rf-tm').textContent = 'الان بزن!!';
        document.getElementById('rf-bm').textContent = 'الان بزن!!';
      }, 1400 + Math.random() * 2600);
    };

    root.innerHTML = `
      <div class="split-arena">
        <div class="split-half top" id="rf-top">
          <div style="font-size:13px;font-weight:700;color:var(--ink-2);">بازیکن بالا | امتیاز: <span id="rf-s2">۰</span></div>
          <div id="rf-tm" style="font-size:22px;font-weight:800;margin-top:8px;">آماده شو...</div>
        </div>
        <div class="split-half bot" id="rf-bot">
          <div style="font-size:13px;font-weight:700;color:var(--ink-2);">بازیکن پایین | امتیاز: <span id="rf-s1">۰</span></div>
          <div id="rf-bm" style="font-size:22px;font-weight:800;margin-top:8px;">آماده شو...</div>
        </div>
      </div>`;

    const tap = who => {
      if (state === 'wait') return;
      clearTimeout(timer);
      if (state === 'armed') {
        state = 'wait'; SFX.bad();
        if (who === 1) { s2++; document.getElementById('rf-bot').classList.add('err'); showToast('خطای زود زدن بازیکن پایین! امتیاز به بالا'); }
        else { s1++; document.getElementById('rf-top').classList.add('err'); showToast('خطای زود زدن بازیکن بالا! امتیاز به پایین'); }
      } else if (state === 'go') {
        state = 'wait'; SFX.win();
        if (who === 1) { s1++; showToast('بازیکن پایین سریع‌تر بود!'); }
        else { s2++; showToast('بازیکن بالا سریع‌تر بود!'); }
      }
      document.getElementById('rf-s1').textContent = toFa(s1);
      document.getElementById('rf-s2').textContent = toFa(s2);
      if (s1 >= 5 || s2 >= 5) { onWin(20); showToast(s1 >= 5 ? 'بازیکن پایین قهرمان دوئل شد!' : 'بازیکن بالا قهرمان دوئل شد!'); }
      else setTimeout(startRound, 1100);
    };
    document.getElementById('rf-bot').onpointerdown = e => { e.preventDefault(); tap(1); };
    document.getElementById('rf-top').onpointerdown = e => { e.preventDefault(); tap(2); };
    setTimeout(startRound, 600);
  }
};