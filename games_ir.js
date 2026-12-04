window.GAMES_IR = {
  // 1. AMIRZA (Circular Wheel + Hints + Shuffle + 120+ Stages)
  amirza(root, lvl, onWin) {
    const stage = AMIRZA_DATA[(lvl - 1) % AMIRZA_DATA.length];
    let chars = [...stage.letters];
    const shuffle = () => { chars.sort(() => Math.random() - 0.5); };
    shuffle();
    let picked = [], found = [], msg = '';

    const draw = () => {
      const curWord = picked.map(i => chars[i]).join('');
      const r = 74, cx = 105, cy = 105;
      root.innerHTML = `
        <div class="panel">
          <div class="lvl-strip">
            <button class="btn sec" id="prevL">قبلی</button>
            <span>آمیرزا — مرحله ${toFa(lvl)}</span>
            <button class="btn sec" id="nextL">بعدی</button>
          </div>
          <div class="word-slots">
            ${stage.words.map(w => `<div class="word-slot ${found.includes(w)?'solved':''}">${found.includes(w) ? w : '● '.repeat(w.length).trim()}</div>`).join('')}
          </div>
          <div style="font-size:26px;font-weight:800;min-height:40px;color:var(--teal-dark);">${curWord || '—'}</div>
          <div class="wheel" id="am-wheel">
            ${chars.map((c, i) => {
              const ang = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
              const x = cx + r * Math.cos(ang), y = cy + r * Math.sin(ang);
              return `<div class="w-letter ${picked.includes(i)?'picked':''}" style="left:${x}px;top:${y}px;" data-i="${i}">${c}</div>`;
            }).join('')}
          </div>
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
            <button class="btn" id="am-sub">ثبت کلمه</button>
            <button class="btn sec" id="am-clr">پاک</button>
            <button class="btn sec" id="am-shf">به‌هم زدن</button>
            <button class="btn gold" id="am-hint">راهنما (۱۰ سکه)</button>
          </div>
          <div style="margin-top:8px;font-size:13px;font-weight:700;color:var(--clay);min-height:20px;">${msg}</div>
        </div>`;

      root.querySelector('#prevL').onclick = () => window.openGameById('amirza', Math.max(1, lvl - 1));
      root.querySelector('#nextL').onclick = () => window.openGameById('amirza', lvl + 1);
      root.querySelectorAll('.w-letter').forEach(el => el.onclick = () => {
        const i = Number(el.dataset.i);
        if (!picked.includes(i)) { SFX.click(); picked.push(i); msg = ''; draw(); }
      });
      root.querySelector('#am-clr').onclick = () => { picked = []; draw(); };
      root.querySelector('#am-shf').onclick = () => { SFX.click(); picked = []; shuffle(); draw(); };
      root.querySelector('#am-hint').onclick = () => {
        const rem = stage.words.find(w => !found.includes(w));
        if (rem && window.spendCoins(10)) {
          found.push(rem); SFX.win(); msg = `کلمه «${rem}» باز شد!`;
          if (found.length === stage.words.length) onWin(15);
          draw();
        } else msg = 'سکه کافی نیست یا همه کلمات پیدا شده‌اند.';
      };
      root.querySelector('#am-sub').onclick = () => {
        const w = picked.map(i => chars[i]).join('');
        if (stage.words.includes(w) && !found.includes(w)) {
          found.push(w); SFX.win(); msg = 'آفرین! درست بود.';
          if (found.length === stage.words.length) { msg = 'مرحله کامل شد! +۲۰ سکه'; onWin(20); }
        } else { SFX.bad(); msg = 'این کلمه در جدول نیست.'; }
        picked = []; draw();
      };
    };
    draw();
  },

  // 2. QUIZ OF KINGS (Categories, 15s Timer, 3 Lifelines, AI Duel)
  quiz(root, lvl, onWin) {
    const cats = Object.keys(QUIZ_BANK);
    let round = 1, myScore = 0, aiScore = 0, qIdx = 0, curQList = [];
    let used50 = false, usedTime = false, usedRetry = false, retryActive = false;
    let tmr = null, timeLeft = 15, hiddenOpts = [];

    const clearT = () => { if (tmr) { clearInterval(tmr); tmr = null; } };
    window.setCleanup(clearT);

    const pickCategory = () => {
      clearT();
      if (round > 3) {
        const won = myScore >= aiScore;
        if (won) onWin(30);
        root.innerHTML = `<div class="panel"><h2>${won ? 'برنده شدی!' : 'رقیب برنده شد'}</h2>
          <p style="font-size:18px;font-weight:800;">امتیاز شما: ${toFa(myScore)} | رقیب: ${toFa(aiScore)}</p>
          <button class="btn" onclick="window.openGameById('quiz', ${lvl+1})">مسابقه بعدی</button></div>`;
        return;
      }
      const choices = [...cats].sort(() => Math.random() - 0.5).slice(0, 3);
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دور ${toFa(round)} از ۳</span><span>شما ${toFa(myScore)} - ${toFa(aiScore)} رقیب</span></div>
          <h3 style="margin:8px 0 12px;">موضوع این دور را انتخاب کن:</h3>
          <div class="tile-grid" style="grid-template-columns:1fr;">
            ${choices.map(c => `<button class="btn" data-c="${c}" style="padding:13px;">${c}</button>`).join('')}
          </div>
        </div>`;
      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
        SFX.click();
        curQList = [...QUIZ_BANK[b.dataset.c]].sort(() => Math.random() - 0.5).slice(0, 3);
        qIdx = 0; showQ();
      });
    };

    const showQ = () => {
      clearT();
      if (qIdx >= curQList.length) { round++; pickCategory(); return; }
      const q = curQList[qIdx];
      const mapped = q.opts.map((txt, idx) => ({ txt, ok: idx === q.a })).sort(() => Math.random() - 0.5);
      timeLeft = 15; hiddenOpts = []; retryActive = false;

      const render = () => {
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><span>سوال ${toFa(qIdx+1)} از ۳</span><span>شما ${toFa(myScore)} - ${toFa(aiScore)} رقیب</span></div>
            <div class="timer-bar"><div class="timer-fill" id="q-bar" style="width:${(timeLeft/15)*100}%"></div></div>
            <h3 style="line-height:1.7;margin:10px 0 14px;">${q.q}</h3>
            <div class="tile-grid" style="grid-template-columns:1fr;">
              ${mapped.map((o, i) => `<button class="tile" data-i="${i}" style="${hiddenOpts.includes(i)?'visibility:hidden;':''}">${o.txt}</button>`).join('')}
            </div>
            <div style="display:flex;gap:6px;justify-content:center;margin-top:10px;">
              <button class="btn sec" id="l50" ${used50?'disabled style="opacity:.4"':''}>حذف ۲ گزینه</button>
              <button class="btn sec" id="ltime" ${usedTime?'disabled style="opacity:.4"':''}>+۱۰ ثانیه</button>
              <button class="btn sec" id="lretry" ${usedRetry?'disabled style="opacity:.4"':''}>شانس مجدد</button>
            </div>
          </div>`;

        root.querySelector('#l50').onclick = () => {
          if (used50) return; used50 = true; SFX.click();
          const wrongs = mapped.map((o,i) => o.ok ? -1 : i).filter(i => i >= 0).slice(0, 2);
          hiddenOpts = wrongs; render();
        };
        root.querySelector('#ltime').onclick = () => {
          if (usedTime) return; usedTime = true; SFX.click(); timeLeft = Math.min(25, timeLeft + 10); render();
        };
        root.querySelector('#lretry').onclick = () => {
          if (usedRetry) return; usedRetry = true; retryActive = true; SFX.click(); render();
        };
        root.querySelectorAll('.tile').forEach(btn => btn.onclick = () => {
          const idx = Number(btn.dataset.i);
          if (mapped[idx].ok) {
            clearT(); btn.classList.add('ok'); SFX.win(); myScore += 10;
            if (Math.random() < 0.65) aiScore += 10;
            setTimeout(() => { qIdx++; showQ(); }, 650);
          } else {
            btn.classList.add('bad'); SFX.bad();
            if (retryActive) { retryActive = false; return; }
            clearT();
            if (Math.random() < 0.65) aiScore += 10;
            setTimeout(() => { qIdx++; showQ(); }, 750);
          }
        });
      };
      render();
      tmr = setInterval(() => {
        timeLeft -= 0.5;
        const bar = document.getElementById('q-bar');
        if (bar) bar.style.width = Math.max(0, (timeLeft / 15) * 100) + '%';
        if (timeLeft <= 0) { clearT(); SFX.bad(); qIdx++; showQ(); }
      }, 500);
    };
    pickCategory();
  },

  // 3. MENCH (Real Playable Iranian Ludo Board on Canvas)
  mench(root, lvl, onWin) {
    // 40-cell perimeter track (11x11 grid coordinates)
    const TRACK = [
      [4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],
      [0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],
      [6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],
      [10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10]
    ];
    // Red (player) starts at index 0, Blue (AI) starts at index 20
    let red = [-1,-1,-1,-1], blue = [-1,-1,-1,-1];
    let turn = 'red', dice = 0, rolled = false, msg = 'نوبت شماست! تاس بیندازید.';

    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="m-msg">${msg}</span><span id="m-dice">تاس: —</span></div>
        <canvas id="mench-cv" width="330" height="330"></canvas>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;">
          <button class="btn" id="m-roll" style="flex:1;">انداختن تاس 🎲</button>
        </div>
        <div style="font-size:12px;color:var(--muted);margin-top:6px;">با ۶ مهره وارد زمین می‌شود. روی مهره قرمز بزنید تا حرکت کند.</div>
      </div>`;

    const cv = document.getElementById('mench-cv'), ctx = cv.getContext('2d'), S = 30;
    const getPos = (who, step) => {
      if (step === -1) return null;
      if (step >= 40) {
        const k = step - 40;
        return who === 'red' ? [5, 9 - k] : [5, 1 + k];
      }
      const idx = (who === 'red' ? step : (step + 20) % 40);
      return TRACK[idx];
    };

    const draw = () => {
      ctx.fillStyle = '#F7F1E3'; ctx.fillRect(0,0,330,330);
      // Track squares
      TRACK.forEach(([x,y], i) => {
        ctx.fillStyle = i === 0 ? '#E8B4A8' : (i === 20 ? '#A9C8E2' : '#FFFDF8');
        ctx.strokeStyle = '#C4B69F'; ctx.lineWidth = 1.5;
        ctx.fillRect(x*S+1, y*S+1, S-2, S-2); ctx.strokeRect(x*S+1, y*S+1, S-2, S-2);
      });
      // Home lanes
      for (let i=0;i<4;i++) {
        ctx.fillStyle = '#F2C6BC'; ctx.fillRect(5*S+1,(9-i)*S+1,S-2,S-2);
        ctx.fillStyle = '#BBD6EC'; ctx.fillRect(5*S+1,(1+i)*S+1,S-2,S-2);
      }
      // Center goal
      ctx.fillStyle = '#0D6E6E'; ctx.fillRect(5*S,5*S,S,S);
      // Home bases
      const drawBase = (bx, by, col, arr) => {
        ctx.fillStyle = col; ctx.fillRect(bx*S, by*S, 3*S, 3*S);
        const slots = [[bx+.7,by+.7],[bx+2.3,by+.7],[bx+.7,by+2.3],[bx+2.3,by+2.3]];
        arr.forEach((st, idx) => {
          if (st === -1) {
            ctx.beginPath(); ctx.arc(slots[idx][0]*S, slots[idx][1]*S, 10, 0, Math.PI*2);
            ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#1D1916'; ctx.stroke();
          }
        });
      };
      drawBase(0.5, 7.5, '#C84B31', red);
      drawBase(7.5, 0.5, '#2563A6', blue);

      // Active pieces
      const drawPieces = (arr, who, col) => {
        arr.forEach((st, idx) => {
          const p = getPos(who, st);
          if (!p) return;
          ctx.beginPath(); ctx.arc(p[0]*S + S/2, p[1]*S + S/2, 11, 0, Math.PI*2);
          ctx.fillStyle = col; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
        });
      };
      drawPieces(blue, 'blue', '#2563A6');
      drawPieces(red, 'red', '#C84B31');
      document.getElementById('m-msg').textContent = msg;
      document.getElementById('m-dice').textContent = dice ? `تاس: ${toFa(dice)}` : 'تاس: —';
    };

    const canMove = (arr, idx, d) => {
      const st = arr[idx];
      if (st === -1) return d === 6;
      return st + d <= 43;
    };

    const applyMove = (who, idx, d) => {
      const mine = who === 'red' ? red : blue;
      const opp = who === 'red' ? blue : red;
      mine[idx] = mine[idx] === -1 ? 0 : mine[idx] + d;
      if (mine[idx] < 40) {
        const myPos = getPos(who, mine[idx]);
        opp.forEach((ost, oi) => {
          const opPos = getPos(who === 'red' ? 'blue' : 'red', ost);
          if (opPos && opPos[0] === myPos[0] && opPos[1] === myPos[1]) { opp[oi] = -1; SFX.bad(); }
        });
      }
      SFX.click();
      if (mine.every(x => x >= 40)) {
        msg = who === 'red' ? 'ایول! شما برنده منچ شدید!' : 'حریف برنده شد!';
        if (who === 'red') onWin(35);
        draw(); return true;
      }
      return false;
    };

    const aiTurn = () => {
      turn = 'blue'; msg = 'نوبت حریف (آبی)...'; draw();
      setTimeout(() => {
        dice = Math.floor(Math.random() * 6) + 1;
        const valid = blue.map((_,i) => canMove(blue,i,dice) ? i : -1).filter(i => i >= 0);
        if (valid.length) {
          const pick = valid.find(i => blue[i] === -1) ?? valid[0];
          if (applyMove('blue', pick, dice)) return;
        }
        if (dice === 6) { aiTurn(); }
        else { turn = 'red'; rolled = false; msg = 'نوبت شماست! تاس بیندازید.'; draw(); }
      }, 650);
    };

    document.getElementById('m-roll').onclick = () => {
      if (turn !== 'red' || rolled) return;
      dice = Math.floor(Math.random() * 6) + 1; rolled = true; SFX.click();
      const valid = red.map((_,i) => canMove(red,i,dice) ? i : -1).filter(i => i >= 0);
      if (!valid.length) {
        msg = `تاس ${toFa(dice)} آمد — حرکتی ممکن نیست.`; draw();
        setTimeout(aiTurn, 700);
      } else {
        msg = `تاس ${toFa(dice)} آمد! روی یک مهره قرمز بزنید.`; draw();
      }
    };

    cv.onclick = e => {
      if (turn !== 'red' || !rolled) return;
      const rect = cv.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (330 / rect.width);
      const cy = (e.clientY - rect.top) * (330 / rect.height);
      let picked = -1;
      // Check base clicks for 6
      if (dice === 6 && cx < 115 && cy > 215) picked = red.findIndex(x => x === -1);
      if (picked === -1) {
        red.forEach((st, idx) => {
          const p = getPos('red', st);
          if (p && Math.hypot(cx - (p[0]*S+15), cy - (p[1]*S+15)) < 22 && canMove(red, idx, dice)) picked = idx;
        });
      }
      if (picked !== -1) {
        if (applyMove('red', picked, dice)) return;
        if (dice === 6) { rolled = false; msg = '۶ آوردی! دوباره تاس بینداز.'; draw(); }
        else aiTurn();
      }
    };
    draw();
  },

  // 4. MAR O PELLE (Real 10x10 Snakes & Ladders on Canvas)
  marpelle(root, lvl, onWin) {
    const LADDERS = { 4:25, 13:46, 33:49, 42:63, 50:69, 62:81, 74:92 };
    const SNAKES = { 27:5, 40:3, 43:18, 54:31, 66:45, 76:58, 89:53, 99:41 };
    let p1 = 1, p2 = 1, turn = 1, busy = false, msg = 'تاس بیندازید (مهره قرمز)';

    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="mp-msg">${msg}</span><span id="mp-pos">شما: ۱ | حریف: ۱</span></div>
        <canvas id="mp-cv" width="320" height="320"></canvas>
        <button class="btn" id="mp-roll" style="width:100%;margin-top:10px;">انداختن تاس 🎲</button>
      </div>`;
    const cv = document.getElementById('mp-cv'), ctx = cv.getContext('2d'), S = 32;
    const cellXY = n => {
      const idx = n - 1, row = Math.floor(idx / 10);
      const col = row % 2 === 0 ? (idx % 10) : (9 - (idx % 10));
      return [col * S + S/2, (9 - row) * S + S/2];
    };

    const draw = () => {
      for (let n = 1; n <= 100; n++) {
        const [cx, cy] = cellXY(n);
        ctx.fillStyle = n % 2 === 0 ? '#FFFDF8' : '#EFE6D5';
        ctx.fillRect(cx - S/2, cy - S/2, S, S);
        ctx.strokeStyle = '#D5C8B2'; ctx.strokeRect(cx - S/2, cy - S/2, S, S);
        ctx.fillStyle = '#7A6F63'; ctx.font = 'bold 10px Vazirmatn, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(toFa(n), cx, cy + 4);
      }
      // Draw Ladders
      Object.entries(LADDERS).forEach(([a,b]) => {
        const [x1,y1] = cellXY(+a), [x2,y2] = cellXY(b);
        ctx.strokeStyle = '#1E7A4B'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1-4,y1); ctx.lineTo(x2-4,y2); ctx.moveTo(x1+4,y1); ctx.lineTo(x2+4,y2); ctx.stroke();
      });
      // Draw Snakes
      Object.entries(SNAKES).forEach(([a,b]) => {
        const [x1,y1] = cellXY(+a), [x2,y2] = cellXY(b);
        ctx.strokeStyle = '#B8422A'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo((x1+x2)/2+18,(y1+y2)/2,x2,y2); ctx.stroke();
      });
      // Pawns
      const [x1,y1] = cellXY(p1), [x2,y2] = cellXY(p2);
      ctx.beginPath(); ctx.arc(x1-5, y1, 8, 0, Math.PI*2); ctx.fillStyle = '#C84B31'; ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x2+5, y2, 8, 0, Math.PI*2); ctx.fillStyle = '#0D6E6E'; ctx.fill(); ctx.stroke();
      document.getElementById('mp-msg').textContent = msg;
      document.getElementById('mp-pos').textContent = `شما: ${toFa(p1)} | حریف: ${toFa(p2)}`;
    };

    const stepPlayer = (who) => {
      const d = Math.floor(Math.random() * 6) + 1;
      SFX.click();
      let cur = who === 1 ? p1 : p2;
      if (cur + d <= 100) cur += d;
      if (LADDERS[cur]) { cur = LADDERS[cur]; SFX.win(); msg = `${who===1?'شما':'حریف'} با تاس ${toFa(d)} از نردبان بالا رفت!`; }
      else if (SNAKES[cur]) { cur = SNAKES[cur]; SFX.bad(); msg = `${who===1?'شما':'حریف'} با تاس ${toFa(d)} مار گزید!`; }
      else msg = `${who===1?'شما':'حریف'} تاس ${toFa(d)} آورد.`;
      if (who === 1) p1 = cur; else p2 = cur;
      draw();
      if (p1 === 100) { msg = 'شما برنده مار و پله شدید!'; onWin(25); draw(); return true; }
      if (p2 === 100) { msg = 'حریف برنده شد!'; draw(); return true; }
      return false;
    };

    document.getElementById('mp-roll').onclick = () => {
      if (busy || p1 === 100 || p2 === 100) return;
      busy = true;
      if (!stepPlayer(1)) {
        setTimeout(() => { stepPlayer(2); busy = false; }, 650);
      }
    };
    draw();
  },

  // 5. HOKM (Real Persian Card Game - Choose Trump Suit & Win 7 Tricks)
  hokm(root, lvl, onWin) {
    const SUITS = [
      { id:'H', name:'دل', sym:'♥', cls:'red' },
      { id:'D', name:'خشت', sym:'♦', cls:'red' },
      { id:'S', name:'پیک', sym:'♠', cls:'black' },
      { id:'C', name:'گشنیز', sym:'♣', cls:'black' }
    ];
    const VALS = ['۲','۳','۴','۵','۶','۷','۸','۹','۱۰','سرباز','بی‌بی','شاه','تک'];
    const deck = [];
    SUITS.forEach(s => VALS.forEach((v, r) => deck.push({ suit:s, val:v, rank:r })));
    deck.sort(() => Math.random() - 0.5);

    let myHand = deck.slice(0, 13).sort((a,b) => a.suit.id.localeCompare(b.suit.id) || b.rank - a.rank);
    let aiHand = deck.slice(13, 26);
    let trump = null, myTricks = 0, aiTricks = 0, tableMy = null, tableAi = null, turn = 'me', msg = 'حکم را انتخاب کنید!';

    const cardHtml = (c, idx=-1) => `<div class="playing-card ${c.suit.cls}" ${idx>=0?`data-i="${idx}"`:''}><div>${c.val}</div><div style="font-size:20px;">${c.suit.sym}</div></div>`;

    const draw = () => {
      if (!trump) {
        root.innerHTML = `
          <div class="panel">
            <h3>۵ کارت اول شما (حکم را تعیین کنید):</h3>
            <div style="margin:10px 0;">${myHand.slice(0,5).map(c => cardHtml(c)).join('')}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">
              ${SUITS.map(s => `<button class="btn sec" data-s="${s.id}" style="font-size:16px;">${s.name} ${s.sym}</button>`).join('')}
            </div>
          </div>`;
        root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
          trump = SUITS.find(s => s.id === b.dataset.s); SFX.click(); msg = `حکم: ${trump.name} ${trump.sym} — کارت بازی کنید`; draw();
        });
        return;
      }

      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>حکم: ${trump.name} ${trump.sym}</span><span>دست‌ها: شما ${toFa(myTricks)} - ${toFa(aiTricks)} حریف</span></div>
          <div style="min-height:92px;background:var(--bg);border:1.5px solid var(--line);border-radius:10px;padding:10px;display:flex;justify-content:center;align-items:center;gap:18px;">
            <div><div style="font-size:11px;color:var(--muted);">کارت حریف</div>${tableAi ? cardHtml(tableAi) : '<div style="height:70px;line-height:70px;">—</div>'}</div>
            <div><div style="font-size:11px;color:var(--muted);">کارت شما</div>${tableMy ? cardHtml(tableMy) : '<div style="height:70px;line-height:70px;">—</div>'}</div>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--teal-dark);margin:8px 0;">${msg}</div>
          <div id="my-cards" style="display:flex;flex-wrap:wrap;justify-content:center;">
            ${myHand.map((c,i) => cardHtml(c, i)).join('')}
          </div>
        </div>`;

      if (myTricks >= 7 || aiTricks >= 7) return;
      root.querySelectorAll('#my-cards .playing-card').forEach(el => el.onclick = () => {
        if (turn !== 'me') return;
        const idx = Number(el.dataset.i), c = myHand[idx];
        // Enforce follow suit if AI led
        if (tableAi && myHand.some(x => x.suit.id === tableAi.suit.id) && c.suit.id !== tableAi.suit.id) {
          SFX.bad(); msg = `باید خال ${tableAi.suit.name} بازی کنید!`; draw(); return;
        }
        myHand.splice(idx, 1); tableMy = c; SFX.click();
        if (!tableAi) {
          // AI responds
          const same = aiHand.filter(x => x.suit.id === c.suit.id);
          const trumps = aiHand.filter(x => x.suit.id === trump.id);
          let pick = same.length ? same.sort((a,b)=>b.rank-a.rank)[0] : (trumps.length ? trumps[0] : aiHand[0]);
          aiHand.splice(aiHand.indexOf(pick), 1); tableAi = pick;
          resolveTrick('me');
        } else {
          resolveTrick('ai');
        }
      });
    };

    const resolveTrick = (leader) => {
      turn = 'wait'; draw();
      const leadSuit = leader === 'me' ? tableMy.suit.id : tableAi.suit.id;
      const scoreCard = c => (c.suit.id === trump.id ? 100 : (c.suit.id === leadSuit ? 50 : 0)) + c.rank;
      const myWin = scoreCard(tableMy) > scoreCard(tableAi);
      setTimeout(() => {
        if (myWin) { myTricks++; SFX.win(); msg = 'این دست را شما بردید!'; }
        else { aiTricks++; SFX.bad(); msg = 'حریف این دست را برد.'; }
        tableMy = null; tableAi = null;
        if (myTricks >= 7) { msg = 'تبریک! دست حکم را بردید! +۳۵ سکه'; onWin(35); draw(); return; }
        if (aiTricks >= 7) { msg = 'حریف ۷ دست را برد.'; draw(); return; }
        if (myWin) { turn = 'me'; draw(); }
        else {
          const lead = aiHand.splice(Math.floor(Math.random()*aiHand.length), 1)[0];
          tableAi = lead; turn = 'me'; msg = `حریف ${lead.val} ${lead.suit.name} آمد.`; draw();
        }
      }, 900);
    };
    draw();
  },

  // 6. DABERNA (Authentic Iranian 3x9 Bingo Ticket)
  daberna(root, lvl, onWin) {
    // Generate valid 3x9 ticket with 15 numbers
    const grid = Array.from({length:3}, () => Array(9).fill(0));
    const used = new Set();
    for (let r = 0; r < 3; r++) {
      const cols = [0,1,2,3,4,5,6,7,8].sort(() => Math.random() - 0.5).slice(0, 5);
      cols.forEach(c => {
        let num;
        do { num = c * 10 + Math.floor(Math.random() * 10) + (c === 0 ? 1 : 0); } while (used.has(num) || num > 90);
        used.add(num); grid[r][c] = num;
      });
    }
    const bag = Array.from({length:90}, (_,i) => i + 1).sort(() => Math.random() - 0.5);
    const called = new Set(), stamped = new Set();
    let last = null, wonLine = false;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دبرنا ایرانی</span><span>اعداد خوانده‌شده: ${toFa(called.size)}</span></div>
          <div style="font-size:38px;font-weight:800;color:var(--clay);margin:6px 0;">${last ? toFa(last) : 'آماده؟'}</div>
          <button class="btn" id="dab-next" style="width:100%;margin-bottom:10px;">کشیدن مهره بعدی از کیسه</button>
          <div class="tile-grid" style="grid-template-columns:repeat(9,1fr);gap:3px;direction:ltr;">
            ${grid.flat().map(n => n === 0
              ? `<div style="background:#E6DCC9;border-radius:5px;height:42px;"></div>`
              : `<div class="tile ${stamped.has(n)?'ok':''}" data-n="${n}" style="padding:10px 0;font-size:13px;height:42px;">${toFa(n)}</div>`
            ).join('')}
          </div>
          <div id="dab-msg" style="margin-top:8px;font-weight:700;color:var(--teal-dark);font-size:13px;">
            ${wonLine ? 'یک خط پر شد! ادامه بده برای دبرنا کامل!' : 'هر عددی خوانده شد، روی کارتت لمس کن.'}
          </div>
        </div>`;

      document.getElementById('dab-next').onclick = () => {
        if (!bag.length) return;
        last = bag.pop(); called.add(last); SFX.click(); draw();
      };
      root.querySelectorAll('[data-n]').forEach(el => el.onclick = () => {
        const n = Number(el.dataset.n);
        if (called.has(n)) {
          stamped.add(n); SFX.win();
          if (grid.some(row => row.filter(Boolean).every(x => stamped.has(x)))) wonLine = true;
          if (grid.flat().filter(Boolean).every(x => stamped.has(x))) {
            onWin(40);
            document.getElementById('dab-msg').textContent = 'دبرنا!! برنده شدی! +۴۰ سکه';
          }
          draw();
        } else SFX.bad();
      });
    };
    draw();
  },

  // 7. DANDEH DO (Persian Highway Traffic Racer - 60fps Canvas)
  dandeh(root, lvl, onWin) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="dd-sc">مسافت: ۰ متر</span><span id="dd-hi">هدف: ۵۰۰ متر</span></div>
        <canvas id="dd-cv" width="270" height="360"></canvas>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;direction:ltr;">
          <button class="btn sec" id="dd-l" style="flex:1;font-size:20px;">◀ چپ</button>
          <button class="btn clay" id="dd-n" style="flex:1;">نیترو ⚡</button>
          <button class="btn sec" id="dd-r" style="flex:1;font-size:20px;">راست ▶</button>
        </div>
      </div>`;
    const cv = document.getElementById('dd-cv'), ctx = cv.getContext('2d');
    const lanes = [45, 135, 225];
    let lane = 1, dist = 0, speed = 4.5, nitro = false, alive = true, offset = 0;
    let enemies = [], goal = 500 + (lvl - 1) * 150;
    document.getElementById('dd-hi').textContent = `هدف: ${toFa(goal)} متر`;

    const moveL = () => { if (lane > 0) { lane--; SFX.click(); } };
    const moveR = () => { if (lane < 2) { lane++; SFX.click(); } };
    document.getElementById('dd-l').onpointerdown = e => { e.preventDefault(); moveL(); };
    document.getElementById('dd-r').onpointerdown = e => { e.preventDefault(); moveR(); };
    document.getElementById('dd-n').onpointerdown = e => { e.preventDefault(); nitro = true; };
    document.getElementById('dd-n').onpointerup = () => nitro = false;
    window.bindKeys(k => { if (k === 'ArrowLeft') moveL(); if (k === 'ArrowRight') moveR(); });

    let raf;
    const loop = () => {
      if (!alive) return;
      const sp = nitro ? speed * 1.7 : speed;
      dist += sp * 0.25; offset = (offset + sp * 2) % 40;
      if (Math.random() < 0.035) {
        const el = Math.floor(Math.random() * 3);
        if (!enemies.some(e => e.y < 110)) enemies.push({ lane: el, y: -60, col: ['#B8422A','#D9822B','#2E5A88'][el] });
      }
      enemies.forEach(e => e.y += sp * 1.15);
      enemies = enemies.filter(e => e.y < 420);

      // Draw road
      ctx.fillStyle = '#3B3A38'; ctx.fillRect(0,0,270,360);
      ctx.strokeStyle = '#EFE7D8'; ctx.lineWidth = 3; ctx.setLineDash([20,20]); ctx.lineDashOffset = -offset;
      ctx.beginPath(); ctx.moveTo(90,0); ctx.lineTo(90,360); ctx.moveTo(180,0); ctx.lineTo(180,360); ctx.stroke();
      ctx.setLineDash([]);

      // Player car
      const px = lanes[lane] - 18, py = 275;
      ctx.fillStyle = '#0D6E6E'; ctx.fillRect(px, py, 36, 62);
      ctx.fillStyle = '#CFE8E8'; ctx.fillRect(px+5, py+10, 26, 16);

      // Enemy cars + collision
      enemies.forEach(e => {
        const ex = lanes[e.lane] - 18;
        ctx.fillStyle = e.col; ctx.fillRect(ex, e.y, 36, 60);
        ctx.fillStyle = '#222'; ctx.fillRect(ex+5, e.y+36, 26, 12);
        if (e.lane === lane && Math.abs(e.y - py) < 52) {
          alive = false; SFX.bad();
          ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0,140,270,80);
          ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Vazirmatn, sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('تصادف کردی!', 135, 186);
        }
      });

      document.getElementById('dd-sc').textContent = `مسافت: ${toFa(Math.floor(dist))} متر`;
      if (dist >= goal) { alive = false; SFX.win(); onWin(25); document.getElementById('dd-sc').textContent = 'برنده مرحله شدی! +۲۵ سکه'; return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 8. BABAPAZ (Persian Kitchen Cooking Rush)
  babapaz(root, lvl, onWin) {
    const MENU = ['کباب کوبیده','قرمه‌سبزی','دیزی سنگی','چای تازه‌دم','آش رشته','فسنجان'];
    let score = 0, time = 35, order = MENU[0];
    const nextOrder = () => { order = MENU[Math.floor(Math.random() * MENU.length)]; };
    nextOrder();

    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="bp-t">زمان: ۳۵</span><span id="bp-s">فروش: ۰ / ۱۰</span></div>
        <div style="background:#EFE6D5;border:1.5px solid var(--line);border-radius:10px;padding:14px;margin-bottom:12px;">
          <div style="font-size:12px;color:var(--muted);">سفارش مشتری:</div>
          <div id="bp-ord" style="font-size:24px;font-weight:800;color:var(--clay);margin-top:4px;">${order}</div>
        </div>
        <div class="tile-grid" style="grid-template-columns:1fr 1fr;">
          ${MENU.map(m => `<button class="tile" data-m="${m}" style="padding:14px 6px;">${m}</button>`).join('')}
        </div>
      </div>`;

    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      if (time <= 0) return;
      if (b.dataset.m === order) {
        score++; SFX.win(); nextOrder();
        document.getElementById('bp-ord').textContent = order;
        document.getElementById('bp-s').textContent = `فروش: ${toFa(score)} / ۱۰`;
        if (score >= 10) { clearInterval(tmr); onWin(20); document.getElementById('bp-ord').textContent = 'شیفت کامل شد! +۲۰ سکه'; }
      } else { SFX.bad(); time = Math.max(0, time - 3); }
    });
    const tmr = setInterval(() => {
      time--;
      const el = document.getElementById('bp-t');
      if (el) el.textContent = `زمان: ${toFa(Math.max(0, time))}`;
      if (time <= 0) { clearInterval(tmr); SFX.bad(); document.getElementById('bp-ord').textContent = 'زمان تمام شد!'; }
    }, 1000);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 9. GOL YA POOCH (Animated Shuffling Hands + Bluffing)
  gol(root, lvl, onWin) {
    let score = 0, round = 1, gol = 0, shuffling = false;
    const hands = lvl % 2 === 1 ? 3 : 4;
    const draw = (msg = 'چشمت به گل باشه! روی شروع بزن.') => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دور ${toFa(round)} از ۵</span><span>امتیاز: ${toFa(score)}</span></div>
          <div style="font-weight:700;color:var(--clay);min-height:24px;margin-bottom:10px;">${msg}</div>
          <div id="g-row" style="display:flex;justify-content:center;gap:10px;margin:18px 0;">
            ${Array.from({length:hands}, (_,i) => `<div class="tile" data-i="${i}" style="width:74px;height:86px;line-height:60px;font-size:26px;">✊</div>`).join('')}
          </div>
          <button class="btn" id="g-go" style="width:100%;">مخفی کن و بچرخون</button>
        </div>`;
      const tiles = root.querySelectorAll('#g-row .tile');
      document.getElementById('g-go').onclick = () => {
        if (shuffling) return;
        shuffling = true; gol = Math.floor(Math.random() * hands);
        tiles[gol].textContent = '🌸'; SFX.click();
        setTimeout(() => {
          tiles.forEach(t => t.textContent = '✊');
          let swaps = 0;
          const iv = setInterval(() => {
            swaps++;
            tiles.forEach(t => t.style.transform = `translateY(${(Math.random()*14-7)}px)`);
            if (swaps >= 10) {
              clearInterval(iv);
              tiles.forEach(t => t.style.transform = '');
              gol = Math.floor(Math.random() * hands);
              shuffling = false;
              tiles.forEach(t => t.onclick = () => {
                const p = Number(t.dataset.i);
                tiles[gol].textContent = '🌸';
                if (p === gol) { score += 10; SFX.win(); msg = 'ایول! گل بود!'; }
                else { SFX.bad(); msg = 'پوچ بود!'; }
                round++;
                setTimeout(() => {
                  if (round > 5) { if (score >= 30) onWin(20); draw(`پایان بازی! امتیاز: ${toFa(score)}`); }
                  else draw(msg);
                }, 900);
              });
            }
          }, 90);
        }, 700);
      };
    };
    draw();
  },

  // 10. DOOZ 12 (Classic Iranian Twelve Men's Morris / 3x3 & Strategy)
  dooz(root, lvl, onWin) {
    let b = Array(9).fill(''), turn = '×', over = false;
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const check = () => {
      for (const [x,y,z] of wins) if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x];
      return b.includes('') ? null : 'مساوی';
    };
    const bestMove = () => {
      for (const [x,y,z] of wins) { const a=[b[x],b[y],b[z]]; if (a.filter(v=>v==='○').length===2 && a.includes('')) return [x,y,z][a.indexOf('')]; }
      for (const [x,y,z] of wins) { const a=[b[x],b[y],b[z]]; if (a.filter(v=>v==='×').length===2 && a.includes('')) return [x,y,z][a.indexOf('')]; }
      if (!b[4]) return 4;
      const e = b.map((v,i)=>v===''?i:-1).filter(i=>i>=0);
      return e[Math.floor(Math.random()*e.length)];
    };
    const draw = (msg = 'نوبت شما (×)') => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دوز هوشمند</span><span>${msg}</span></div>
          <div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">
            ${b.map((v,i) => `<div class="tile" data-i="${i}" style="height:82px;line-height:58px;font-size:34px;">${v}</div>`).join('')}
          </div>
        </div>`;
      if (over) return;
      root.querySelectorAll('.tile').forEach(t => t.onclick = () => {
        const i = Number(t.dataset.i); if (b[i]) return;
        b[i] = '×'; SFX.click();
        let w = check();
        if (w) { over = true; if (w==='×') { SFX.win(); onWin(15); } draw(w==='مساوی'?'مساوی شد!':`برنده: ${w}`); return; }
        const ai = bestMove();
        if (ai !== undefined) b[ai] = '○';
        w = check();
        if (w) { over = true; SFX.bad(); draw(w==='مساوی'?'مساوی شد!':`برنده: ${w}`); return; }
        draw('نوبت شما (×)');
      });
    };
    draw();
  },

  // 11. ESME FAMIL (Timed Paper Sheet)
  esm(root, lvl, onWin) {
    const letter = PERSIAN_LETTERS[(lvl - 1) % PERSIAN_LETTERS.length];
    const fields = ['اسم','فامیل','شهر','کشور','غذا','حیوان','میوه','اشیا'];
    let time = 60;
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span>حرف «${letter}»</span><span id="ef-t">زمان: ۶۰</span></div>
        ${fields.map(f => `<input class="inp ef-in" placeholder="${f} با «${letter}»..." style="margin-bottom:7px;" />`).join('')}
        <button class="btn" id="ef-sub" style="width:100%;margin-top:4px;">ثبت و امتیازدهی</button>
        <div id="ef-res" style="margin-top:8px;font-weight:800;color:var(--teal-dark);"></div>
      </div>`;
    const scoreNow = () => {
      clearInterval(tmr);
      const okChars = letter === 'الف' ? ['ا','آ'] : [letter];
      let pts = 0;
      root.querySelectorAll('.ef-in').forEach(inp => {
        const v = inp.value.trim();
        if (v.length >= 2 && okChars.includes(v[0])) pts += 10;
      });
      if (pts >= 50) onWin(20);
      document.getElementById('ef-res').textContent = `امتیاز شما: ${toFa(pts)} از ${toFa(fields.length * 10)}`;
    };
    document.getElementById('ef-sub').onclick = scoreNow;
    const tmr = setInterval(() => {
      time--; const el = document.getElementById('ef-t');
      if (el) el.textContent = `زمان: ${toFa(time)}`;
      if (time <= 0) scoreNow();
    }, 1000);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 12. PARTY HUB (Adabazi / Mafia / Spyfall)
  party(root, lvl) {
    let mode = 'ada', t1 = 0, t2 = 0, sec = 60, tmr = null;
    const cats = Object.keys(ADABAZI_PACKS);
    let curCat = cats[0], word = ADABAZI_PACKS[curCat][0];
    window.setCleanup(() => clearInterval(tmr));

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button class="btn ${mode==='ada'?'':'sec'}" id="pm-ada" style="flex:1;">ادابازی</button>
            <button class="btn ${mode==='mafia'?'':'sec'}" id="pm-maf" style="flex:1;">مافیا</button>
            <button class="btn ${mode==='spy'?'':'sec'}" id="pm-spy" style="flex:1;">جاسوس</button>
          </div>
          <div id="pm-box"></div>
        </div>`;
      root.querySelector('#pm-ada').onclick = () => { mode='ada'; draw(); };
      root.querySelector('#pm-maf').onclick = () => { mode='mafia'; draw(); };
      root.querySelector('#pm-spy').onclick = () => { mode='spy'; draw(); };
      const box = root.querySelector('#pm-box');

      if (mode === 'ada') {
        box.innerHTML = `
          <div class="hud"><span>تیم اول: ${toFa(t1)}</span><span id="ad-t">زمان: ${toFa(sec)}</span><span>تیم دوم: ${toFa(t2)}</span></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;margin-bottom:8px;">
            ${cats.map(c => `<button class="btn ${c===curCat?'':'sec'}" data-c="${c}" style="padding:5px 9px;font-size:12px;">${c}</button>`).join('')}
          </div>
          <div style="font-size:24px;font-weight:800;color:var(--teal-dark);padding:20px 8px;background:var(--bg);border-radius:10px;border:1.5px solid var(--line);margin:10px 0;">${word}</div>
          <div style="display:flex;gap:6px;">
            <button class="btn" id="ad-ok1" style="flex:1;">امتیاز تیم ۱</button>
            <button class="btn gold" id="ad-ok2" style="flex:1;">امتیاز تیم ۲</button>
            <button class="btn sec" id="ad-nxt">بعدی</button>
          </div>`;
        box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { curCat = b.dataset.c; const arr = ADABAZI_PACKS[curCat]; word = arr[Math.floor(Math.random()*arr.length)]; draw(); });
        const nextW = () => { const arr = ADABAZI_PACKS[curCat]; word = arr[Math.floor(Math.random()*arr.length)]; draw(); };
        box.querySelector('#ad-ok1').onclick = () => { t1++; SFX.win(); nextW(); };
        box.querySelector('#ad-ok2').onclick = () => { t2++; SFX.win(); nextW(); };
        box.querySelector('#ad-nxt').onclick = nextW;
      } else {
        const roles = mode === 'mafia'
          ? ['پدرخوانده (مافیا)','دکتر لکتر (مافیا)','دکتر شهر','کارآگاه','تک‌تیرانداز','شهروند ساده','شهروند ساده']
          : ['جاسوس (مکان را نمی‌دانی!)','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران'];
        const deck = [...roles].sort(() => Math.random() - 0.5);
        let idx = 0, show = false;
        const drawR = () => {
          box.innerHTML = `
            <h3>نفر ${toFa(idx+1)} از ${toFa(deck.length)}</h3>
            <div style="font-size:20px;font-weight:800;color:var(--clay);margin:20px 0;min-height:40px;">${show ? deck[idx] : '••••••••'}</div>
            <button class="btn" id="r-btn" style="width:100%;">${show ? 'مخفی کن و بده نفر بعد' : 'نمایش نقش من'}</button>`;
          box.querySelector('#r-btn').onclick = () => {
            if (!show) { show = true; drawR(); }
            else { show = false; idx++; if (idx >= deck.length) box.innerHTML = '<h3>همه نقش‌ها پخش شد! بازی را شروع کنید.</h3>'; else drawR(); }
          };
        };
        drawR();
      }
    };
    draw();
  }
};