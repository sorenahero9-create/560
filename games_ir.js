window.GAMES_IR = {
  // 1. AMIRZA
  amirza(root, lvl, onWin) {
    const stage = AMIRZA_DATA[(lvl - 1) % AMIRZA_DATA.length];
    let chars = [...stage.letters].sort(() => Math.random() - 0.5);
    let picked = [], found = [];

    const draw = () => {
      const curWord = picked.map(i => chars[i]).join('');
      const r = 74, cx = 107, cy = 107;
      root.innerHTML = `
        <div class="panel">
          <div class="hud">
            <button class="btn sec" id="prevL" style="padding:5px 10px;">قبلی</button>
            <strong>مرحله ${toFa(lvl)}</strong>
            <button class="btn sec" id="nextL" style="padding:5px 10px;">بعدی</button>
          </div>
          <div class="word-slots">
            ${stage.words.map(w => `<div class="word-slot ${found.includes(w)?'solved':''}">${found.includes(w) ? w : '● '.repeat(w.length).trim()}</div>`).join('')}
          </div>
          <div style="font-size:26px;font-weight:800;min-height:40px;color:var(--accent);">${curWord || '—'}</div>
          <div class="wheel">
            ${chars.map((c, i) => {
              const ang = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
              return `<div class="w-letter ${picked.includes(i)?'picked':''}" style="left:${cx+r*Math.cos(ang)}px;top:${cy+r*Math.sin(ang)}px;" data-i="${i}">${c}</div>`;
            }).join('')}
          </div>
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
            <button class="btn" id="am-sub">ثبت کلمه</button>
            <button class="btn sec" id="am-clr">پاک</button>
            <button class="btn sec" id="am-shf">چیدمان مجدد</button>
            <button class="btn gold" id="am-hint">راهنما (۱۰ سکه)</button>
          </div>
        </div>`;

      root.querySelector('#prevL').onclick = () => window.openGameById('amirza', Math.max(1, lvl - 1));
      root.querySelector('#nextL').onclick = () => window.openGameById('amirza', lvl + 1);
      root.querySelectorAll('.w-letter').forEach(el => el.onclick = () => {
        const i = Number(el.dataset.i);
        if (!picked.includes(i)) { SFX.click(); picked.push(i); draw(); }
      });
      root.querySelector('#am-clr').onclick = () => { picked = []; draw(); };
      root.querySelector('#am-shf').onclick = () => { SFX.click(); picked = []; chars.sort(() => Math.random()-0.5); draw(); };
      root.querySelector('#am-hint').onclick = () => {
        const rem = stage.words.find(w => !found.includes(w));
        if (rem && window.spendCoins(10)) {
          found.push(rem); SFX.win(); showToast(`کلمه «${rem}» باز شد`);
          if (found.length === stage.words.length) onWin(15);
          draw();
        } else showToast('سکه کافی نیست');
      };
      root.querySelector('#am-sub').onclick = () => {
        const w = picked.map(i => chars[i]).join('');
        if (stage.words.includes(w) && !found.includes(w)) {
          found.push(w); SFX.win();
          if (found.length === stage.words.length) { showToast('مرحله کامل شد! +۲۰ سکه'); onWin(20); }
        } else { SFX.bad(); showToast('کلمه معتبر نیست'); }
        picked = []; draw();
      };
    };
    draw();
  },

  // 2. QUIZ OF KINGS (AI Accuracy Scales with Bot Difficulty)
  quiz(root, lvl, onWin) {
    const cats = Object.keys(QUIZ_BANK);
    const botAcc = { easy: 0.42, medium: 0.68, hard: 0.90 }[window.getBotDiff()];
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
        root.innerHTML = `<div class="panel">
          <h2 style="margin-top:0;">${won ? 'برنده مسابقه شدی' : 'ربات برنده شد'}</h2>
          <p style="font-size:17px;font-weight:800;">شما ${toFa(myScore)} — ${toFa(aiScore)} ربات (${DIFF_NAMES[window.getBotDiff()]})</p>
          <button class="btn" onclick="window.openGameById('quiz', ${lvl+1})">مسابقه بعدی</button>
        </div>`;
        return;
      }
      const choices = [...cats].sort(() => Math.random() - 0.5).slice(0, 3);
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دور ${toFa(round)} از ۳ | ربات ${DIFF_NAMES[window.getBotDiff()]}</span><strong>${toFa(myScore)} - ${toFa(aiScore)}</strong></div>
          <h3 style="margin:6px 0 14px;">موضوع این دور را انتخاب کن</h3>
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
            <div class="hud"><span>سوال ${toFa(qIdx+1)} از ۳</span><strong>شما ${toFa(myScore)} - ${toFa(aiScore)} ربات</strong></div>
            <div class="timer-bar"><div class="timer-fill" id="q-bar" style="width:${(timeLeft/15)*100}%"></div></div>
            <h3 style="line-height:1.7;margin:8px 0 14px;font-size:16px;">${q.q}</h3>
            <div class="tile-grid" style="grid-template-columns:1fr;">
              ${mapped.map((o, i) => `<button class="tile" data-i="${i}" style="${hiddenOpts.includes(i)?'visibility:hidden;':''}">${o.txt}</button>`).join('')}
            </div>
            <div style="display:flex;gap:6px;justify-content:center;margin-top:10px;">
              <button class="btn sec" id="l50" ${used50?'disabled':''}>حذف ۲ گزینه</button>
              <button class="btn sec" id="ltime" ${usedTime?'disabled':''}>+۱۰ ثانیه</button>
              <button class="btn sec" id="lretry" ${usedRetry?'disabled':''}>شانس مجدد</button>
            </div>
          </div>`;

        root.querySelector('#l50').onclick = () => {
          if (used50) return; used50 = true; SFX.click();
          hiddenOpts = mapped.map((o,i) => o.ok ? -1 : i).filter(i => i >= 0).slice(0, 2); render();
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
            if (Math.random() < botAcc) aiScore += 10;
            setTimeout(() => { qIdx++; showQ(); }, 600);
          } else {
            btn.classList.add('bad'); SFX.bad();
            if (retryActive) { retryActive = false; return; }
            clearT();
            if (Math.random() < botAcc) aiScore += 10;
            setTimeout(() => { qIdx++; showQ(); }, 700);
          }
        });
      };
      render();
      tmr = setInterval(() => {
        timeLeft -= 0.5;
        const bar = document.getElementById('q-bar');
        if (bar) bar.style.width = Math.max(0, (timeLeft / 15) * 100) + '%';
        if (timeLeft <= 0) { clearT(); SFX.bad(); if (Math.random() < botAcc) aiScore += 10; qIdx++; showQ(); }
      }, 500);
    };
    pickCategory();
  },

  // 3. MENCH (2-Player Pass-and-Play OR Smart Bot scaled by Difficulty)
  mench(root, lvl, onWin) {
    const TRACK = [
      [4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],
      [0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],
      [6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],
      [10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10]
    ];
    let vsBot = true, red = [-1,-1,-1,-1], blue = [-1,-1,-1,-1];
    let turn = 'red', dice = 0, rolled = false, msg = 'نوبت قرمز — تاس بیندازید';

    const reset = () => { red=[-1,-1,-1,-1]; blue=[-1,-1,-1,-1]; turn='red'; dice=0; rolled=false; msg='نوبت قرمز — تاس بیندازید'; draw(); };

    root.innerHTML = `
      <div class="panel">
        <div class="mode-bar">
          <div class="segmented" id="mn-mode">
            <button class="seg-btn active" data-m="bot">با ربات (${DIFF_NAMES[window.getBotDiff()]})</button>
            <button class="seg-btn" data-m="2p">دو نفره</button>
          </div>
          <strong id="m-dice">تاس: —</strong>
        </div>
        <div id="m-msg" style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:8px;">${msg}</div>
        <canvas id="mench-cv" width="330" height="330"></canvas>
        <button class="btn" id="m-roll" style="width:100%;margin-top:10px;">انداختن تاس</button>
      </div>`;

    root.querySelectorAll('#mn-mode .seg-btn').forEach(b => b.onclick = () => {
      vsBot = b.dataset.m === 'bot';
      root.querySelectorAll('#mn-mode .seg-btn').forEach(x => x.classList.toggle('active', x === b));
      reset();
    });

    const cv = document.getElementById('mench-cv'), ctx = cv.getContext('2d'), S = 30;
    const getPos = (who, step) => {
      if (step === -1) return null;
      if (step >= 40) return who === 'red' ? [5, 9 - (step - 40)] : [5, 1 + (step - 40)];
      return TRACK[who === 'red' ? step : (step + 20) % 40];
    };

    const draw = () => {
      ctx.fillStyle = '#F4F1EA'; ctx.fillRect(0,0,330,330);
      TRACK.forEach(([x,y], i) => {
        ctx.fillStyle = i === 0 ? '#F2D0C8' : (i === 20 ? '#C9DDF0' : '#FFFFFF');
        ctx.strokeStyle = '#CFC9BC'; ctx.lineWidth = 1.2;
        ctx.fillRect(x*S+1, y*S+1, S-2, S-2); ctx.strokeRect(x*S+1, y*S+1, S-2, S-2);
      });
      for (let i=0;i<4;i++) {
        ctx.fillStyle = '#F6DCD5'; ctx.fillRect(5*S+1,(9-i)*S+1,S-2,S-2);
        ctx.fillStyle = '#D6E6F4'; ctx.fillRect(5*S+1,(1+i)*S+1,S-2,S-2);
      }
      ctx.fillStyle = '#0F6B5D'; ctx.fillRect(5*S,5*S,S,S);
      const drawBase = (bx, by, col, arr) => {
        ctx.fillStyle = col; ctx.fillRect(bx*S, by*S, 3*S, 3*S);
        const slots = [[bx+.7,by+.7],[bx+2.3,by+.7],[bx+.7,by+2.3],[bx+2.3,by+2.3]];
        arr.forEach((st, idx) => {
          if (st === -1) {
            ctx.beginPath(); ctx.arc(slots[idx][0]*S, slots[idx][1]*S, 9.5, 0, Math.PI*2);
            ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#171614'; ctx.stroke();
          }
        });
      };
      drawBase(0.5, 7.5, '#C2412D', red);
      drawBase(7.5, 0.5, '#2563A6', blue);

      const drawPieces = (arr, who, col) => {
        arr.forEach(st => {
          const p = getPos(who, st); if (!p) return;
          ctx.beginPath(); ctx.arc(p[0]*S+15, p[1]*S+15, 11, 0, Math.PI*2);
          ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.stroke();
        });
      };
      drawPieces(blue, 'blue', '#2563A6');
      drawPieces(red, 'red', '#C2412D');
      document.getElementById('m-msg').textContent = msg;
      document.getElementById('m-dice').textContent = dice ? `تاس: ${toFa(dice)}` : 'تاس: —';
    };

    const canMove = (arr, idx, d) => arr[idx] === -1 ? d === 6 : arr[idx] + d <= 43;

    const applyMove = (who, idx, d) => {
      const mine = who === 'red' ? red : blue, opp = who === 'red' ? blue : red;
      mine[idx] = mine[idx] === -1 ? 0 : mine[idx] + d;
      if (mine[idx] < 40) {
        const myPos = getPos(who, mine[idx]);
        opp.forEach((ost, oi) => {
          const opPos = getPos(who === 'red' ? 'blue' : 'red', ost);
          if (opPos && opPos[0] === myPos[0] && opPos[1] === myPos[1]) { opp[oi] = -1; SFX.bad(); showToast('مهره حریف زده شد!'); }
        });
      }
      SFX.click();
      if (mine.every(x => x >= 40)) {
        msg = who === 'red' ? 'قرمز برنده منچ شد!' : 'آبی برنده منچ شد!';
        if (who === 'red') onWin(35);
        draw(); return true;
      }
      return false;
    };

    const pickBotMove = (valid, d) => {
      const diff = window.getBotDiff();
      if (diff === 'easy') return valid[Math.floor(Math.random() * valid.length)];
      // Hard & Medium: prioritize captures, bringing pieces out on 6, or reaching home
      for (const idx of valid) {
        const nextSt = blue[idx] === -1 ? 0 : blue[idx] + d;
        if (nextSt < 40) {
          const p = getPos('blue', nextSt);
          if (red.some(rst => { const rp = getPos('red', rst); return rp && rp[0] === p[0] && rp[1] === p[1]; })) return idx;
        }
      }
      const homeEntry = valid.find(i => blue[i] + d >= 40);
      if (diff === 'hard' && homeEntry !== undefined) return homeEntry;
      const out = valid.find(i => blue[i] === -1);
      if (out !== undefined) return out;
      return diff === 'hard' ? valid.sort((a,b) => blue[b] - blue[a])[0] : valid[0];
    };

    const aiTurn = () => {
      turn = 'blue'; msg = 'نوبت ربات (آبی)...'; draw();
      setTimeout(() => {
        dice = Math.floor(Math.random() * 6) + 1;
        const valid = blue.map((_,i) => canMove(blue,i,dice) ? i : -1).filter(i => i >= 0);
        if (valid.length && applyMove('blue', pickBotMove(valid, dice), dice)) return;
        if (dice === 6) aiTurn();
        else { turn = 'red'; rolled = false; msg = 'نوبت قرمز — تاس بیندازید'; draw(); }
      }, 600);
    };

    document.getElementById('m-roll').onclick = () => {
      if ((vsBot && turn !== 'red') || rolled) return;
      dice = Math.floor(Math.random() * 6) + 1; rolled = true; SFX.click();
      const curArr = turn === 'red' ? red : blue;
      const valid = curArr.map((_,i) => canMove(curArr,i,dice) ? i : -1).filter(i => i >= 0);
      const label = turn === 'red' ? 'قرمز' : 'آبی';
      if (!valid.length) {
        msg = `${label} تاس ${toFa(dice)} آورد — حرکتی نیست`; draw();
        setTimeout(() => {
          if (vsBot) aiTurn();
          else { turn = turn === 'red' ? 'blue' : 'red'; rolled = false; msg = `نوبت ${turn==='red'?'قرمز':'آبی'} — تاس بیندازید`; draw(); }
        }, 650);
      } else {
        msg = `${label} تاس ${toFa(dice)} آورد — مهره را لمس کنید`; draw();
      }
    };

    cv.onclick = e => {
      if ((vsBot && turn !== 'red') || !rolled) return;
      const rect = cv.getBoundingClientRect();
      const cx = (e.clientX - rect.left) * (330 / rect.width);
      const cy = (e.clientY - rect.top) * (330 / rect.height);
      const curArr = turn === 'red' ? red : blue;
      let picked = -1;
      if (dice === 6) {
        if (turn === 'red' && cx < 115 && cy > 215) picked = red.findIndex(x => x === -1);
        if (turn === 'blue' && cx > 215 && cy < 115) picked = blue.findIndex(x => x === -1);
      }
      if (picked === -1) {
        curArr.forEach((st, idx) => {
          const p = getPos(turn, st);
          if (p && Math.hypot(cx - (p[0]*S+15), cy - (p[1]*S+15)) < 22 && canMove(curArr, idx, dice)) picked = idx;
        });
      }
      if (picked !== -1) {
        if (applyMove(turn, picked, dice)) return;
        if (dice === 6) { rolled = false; msg = '۶ آوردی! دوباره تاس بینداز'; draw(); }
        else if (vsBot) aiTurn();
        else { turn = turn === 'red' ? 'blue' : 'red'; rolled = false; msg = `نوبت ${turn==='red'?'قرمز':'آبی'} — تاس بیندازید`; draw(); }
      }
    };
    draw();
  },

  // 4. MAR O PELLE (2-Player OR Bot)
  marpelle(root, lvl, onWin) {
    const LADDERS = { 4:25, 13:46, 33:49, 42:63, 50:69, 62:81, 74:92 };
    const SNAKES = { 27:5, 40:3, 43:18, 54:31, 66:45, 76:58, 89:53, 99:41 };
    let vsBot = true, p1 = 1, p2 = 1, turn = 1, busy = false, msg = 'نوبت قرمز — تاس بیندازید';

    root.innerHTML = `
      <div class="panel">
        <div class="mode-bar">
          <div class="segmented" id="mp-mode">
            <button class="seg-btn active" data-m="bot">با ربات</button>
            <button class="seg-btn" data-m="2p">دو نفره</button>
          </div>
          <strong id="mp-pos">قرمز: ۱ | سبز: ۱</strong>
        </div>
        <div id="mp-msg" style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:8px;">${msg}</div>
        <canvas id="mp-cv" width="320" height="320"></canvas>
        <button class="btn" id="mp-roll" style="width:100%;margin-top:10px;">انداختن تاس</button>
      </div>`;

    root.querySelectorAll('#mp-mode .seg-btn').forEach(b => b.onclick = () => {
      vsBot = b.dataset.m === 'bot';
      root.querySelectorAll('#mp-mode .seg-btn').forEach(x => x.classList.toggle('active', x === b));
      p1 = 1; p2 = 1; turn = 1; busy = false; msg = 'نوبت قرمز — تاس بیندازید'; draw();
    });

    const cv = document.getElementById('mp-cv'), ctx = cv.getContext('2d'), S = 32;
    const cellXY = n => {
      const idx = n - 1, row = Math.floor(idx / 10);
      const col = row % 2 === 0 ? (idx % 10) : (9 - (idx % 10));
      return [col * S + 16, (9 - row) * S + 16];
    };

    const draw = () => {
      for (let n = 1; n <= 100; n++) {
        const [cx, cy] = cellXY(n);
        ctx.fillStyle = n % 2 === 0 ? '#FFFFFF' : '#EFECE4';
        ctx.fillRect(cx-16, cy-16, S, S);
        ctx.strokeStyle = '#DDD8CC'; ctx.strokeRect(cx-16, cy-16, S, S);
        ctx.fillStyle = '#8A847C'; ctx.font = '700 10px Vazirmatn, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(toFa(n), cx, cy + 4);
      }
      Object.entries(LADDERS).forEach(([a,b]) => {
        const [x1,y1] = cellXY(+a), [x2,y2] = cellXY(b);
        ctx.strokeStyle = '#1D7A4C'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(x1-4,y1); ctx.lineTo(x2-4,y2); ctx.moveTo(x1+4,y1); ctx.lineTo(x2+4,y2); ctx.stroke();
      });
      Object.entries(SNAKES).forEach(([a,b]) => {
        const [x1,y1] = cellXY(+a), [x2,y2] = cellXY(b);
        ctx.strokeStyle = '#C2412D'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo((x1+x2)/2+16,(y1+y2)/2,x2,y2); ctx.stroke();
      });
      const [x1,y1] = cellXY(p1), [x2,y2] = cellXY(p2);
      ctx.beginPath(); ctx.arc(x1-5, y1, 8, 0, Math.PI*2); ctx.fillStyle = '#C2412D'; ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
      ctx.beginPath(); ctx.arc(x2+5, y2, 8, 0, Math.PI*2); ctx.fillStyle = '#0F6B5D'; ctx.fill(); ctx.stroke();
      document.getElementById('mp-msg').textContent = msg;
      document.getElementById('mp-pos').textContent = `قرمز: ${toFa(p1)} | سبز: ${toFa(p2)}`;
    };

    const step = who => {
      const d = Math.floor(Math.random() * 6) + 1; SFX.click();
      let cur = who === 1 ? p1 : p2;
      const name = who === 1 ? 'قرمز' : (vsBot ? 'ربات' : 'سبز');
      if (cur + d <= 100) cur += d;
      if (LADDERS[cur]) { cur = LADDERS[cur]; SFX.win(); msg = `${name} با ${toFa(d)} از نردبان بالا رفت!`; }
      else if (SNAKES[cur]) { cur = SNAKES[cur]; SFX.bad(); msg = `${name} با ${toFa(d)} مار گزید!`; }
      else msg = `${name} تاس ${toFa(d)} آورد`;
      if (who === 1) p1 = cur; else p2 = cur;
      draw();
      if (p1 === 100) { msg = 'قرمز برنده شد!'; onWin(25); draw(); return true; }
      if (p2 === 100) { msg = `${name} برنده شد!`; draw(); return true; }
      return false;
    };

    document.getElementById('mp-roll').onclick = () => {
      if (busy || p1 === 100 || p2 === 100) return;
      if (vsBot) {
        busy = true;
        if (!step(1)) setTimeout(() => { step(2); busy = false; }, 600);
      } else {
        if (!step(turn)) { turn = turn === 1 ? 2 : 1; msg += ` — نوبت ${turn===1?'قرمز':'سبز'}`; draw(); }
      }
    };
    draw();
  },

  // 5. HOKM (Bot Card Strategy Scales with Difficulty)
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
    let trump = null, myTricks = 0, aiTricks = 0, tableMy = null, tableAi = null, turn = 'me', msg = 'حکم را انتخاب کنید';

    const cardHtml = (c, idx=-1) => `<div class="playing-card ${c.suit.cls}" ${idx>=0?`data-i="${idx}"`:''}><div>${c.val}</div><div style="font-size:19px;">${c.suit.sym}</div></div>`;

    const aiRespond = playerCard => {
      const diff = window.getBotDiff();
      const same = aiHand.filter(x => x.suit.id === playerCard.suit.id).sort((a,b)=>a.rank-b.rank);
      const trumps = aiHand.filter(x => x.suit.id === trump.id).sort((a,b)=>a.rank-b.rank);
      const nonTrumps = aiHand.filter(x => x.suit.id !== trump.id).sort((a,b)=>a.rank-b.rank);

      if (diff === 'easy') {
        const pool = same.length ? same : aiHand;
        return pool[Math.floor(Math.random() * pool.length)];
      }
      if (same.length) {
        const beat = same.find(x => x.rank > playerCard.rank);
        if (diff === 'hard') return beat || same[0]; // Beat with lowest winning card, else dump lowest
        return same[same.length - 1];
      }
      if (trumps.length) return trumps[0]; // Cut with lowest trump
      return (nonTrumps.length ? nonTrumps[0] : aiHand[0]);
    };

    const aiLead = () => {
      const diff = window.getBotDiff();
      if (diff === 'easy') return aiHand[Math.floor(Math.random() * aiHand.length)];
      const nonT = aiHand.filter(x => x.suit.id !== trump.id).sort((a,b)=>b.rank-a.rank);
      if (diff === 'hard' && nonT.length && nonT[0].rank >= 10) return nonT[0]; // Lead high Aces/Kings
      return nonT.length ? nonT[Math.floor(nonT.length/2)] : aiHand[0];
    };

    const draw = () => {
      if (!trump) {
        root.innerHTML = `
          <div class="panel">
            <div class="hud"><span>حکم | ربات ${DIFF_NAMES[window.getBotDiff()]}</span><strong>تعیین حکم</strong></div>
            <div style="margin:10px 0;">${myHand.slice(0,5).map(c => cardHtml(c)).join('')}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px;">
              ${SUITS.map(s => `<button class="btn sec" data-s="${s.id}" style="font-size:15px;">${s.name} ${s.sym}</button>`).join('')}
            </div>
          </div>`;
        root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
          trump = SUITS.find(s => s.id === b.dataset.s); SFX.click(); msg = `حکم: ${trump.name} ${trump.sym}`; draw();
        });
        return;
      }

      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>حکم: <strong>${trump.name} ${trump.sym}</strong></span><strong>شما ${toFa(myTricks)} - ${toFa(aiTricks)} ربات</strong></div>
          <div style="min-height:96px;background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:10px;display:flex;justify-content:center;align-items:center;gap:22px;">
            <div><div style="font-size:11px;color:var(--ink-3);margin-bottom:4px;">ربات</div>${tableAi ? cardHtml(tableAi) : '<div style="height:70px;line-height:70px;color:var(--ink-3);">—</div>'}</div>
            <div><div style="font-size:11px;color:var(--ink-3);margin-bottom:4px;">شما</div>${tableMy ? cardHtml(tableMy) : '<div style="height:70px;line-height:70px;color:var(--ink-3);">—</div>'}</div>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--accent);margin:8px 0;">${msg}</div>
          <div id="my-cards" style="display:flex;flex-wrap:wrap;justify-content:center;">
            ${myHand.map((c,i) => cardHtml(c, i)).join('')}
          </div>
        </div>`;

      if (myTricks >= 7 || aiTricks >= 7) return;
      root.querySelectorAll('#my-cards .playing-card').forEach(el => el.onclick = () => {
        if (turn !== 'me') return;
        const idx = Number(el.dataset.i), c = myHand[idx];
        if (tableAi && myHand.some(x => x.suit.id === tableAi.suit.id) && c.suit.id !== tableAi.suit.id) {
          SFX.bad(); showToast(`باید خال ${tableAi.suit.name} بازی کنید`); return;
        }
        myHand.splice(idx, 1); tableMy = c; SFX.click();
        if (!tableAi) {
          const pick = aiRespond(c);
          aiHand.splice(aiHand.indexOf(pick), 1); tableAi = pick;
          resolveTrick('me');
        } else resolveTrick('ai');
      });
    };

    const resolveTrick = leader => {
      turn = 'wait'; draw();
      const leadSuit = leader === 'me' ? tableMy.suit.id : tableAi.suit.id;
      const val = c => (c.suit.id === trump.id ? 100 : (c.suit.id === leadSuit ? 50 : 0)) + c.rank;
      const myWin = val(tableMy) > val(tableAi);
      setTimeout(() => {
        if (myWin) { myTricks++; SFX.win(); msg = 'این دست را شما بردید'; }
        else { aiTricks++; SFX.bad(); msg = 'ربات این دست را برد'; }
        tableMy = null; tableAi = null;
        if (myTricks >= 7) { msg = 'تبریک! دست حکم را بردید! +۳۵ سکه'; onWin(35); draw(); return; }
        if (aiTricks >= 7) { msg = 'ربات ۷ دست را برد'; draw(); return; }
        if (myWin) { turn = 'me'; draw(); }
        else {
          const lead = aiLead(); aiHand.splice(aiHand.indexOf(lead), 1);
          tableAi = lead; turn = 'me'; msg = `ربات ${lead.val} ${lead.suit.name} آمد`; draw();
        }
      }, 850);
    };
    draw();
  },

  // 6. DABERNA
  daberna(root, lvl, onWin) {
    const grid = Array.from({length:3}, () => Array(9).fill(0)), used = new Set();
    for (let r = 0; r < 3; r++) {
      [0,1,2,3,4,5,6,7,8].sort(() => Math.random()-0.5).slice(0,5).forEach(c => {
        let num; do { num = c*10 + Math.floor(Math.random()*10) + (c===0?1:0); } while (used.has(num) || num > 90);
        used.add(num); grid[r][c] = num;
      });
    }
    const bag = Array.from({length:90}, (_,i)=>i+1).sort(() => Math.random()-0.5);
    const called = new Set(), stamped = new Set();
    let last = null, wonLine = false;

    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دبرنا ایرانی</span><strong>خوانده‌شده: ${toFa(called.size)}</strong></div>
          <div style="font-size:38px;font-weight:800;color:var(--danger);margin:4px 0 8px;">${last ? toFa(last) : 'آماده؟'}</div>
          <button class="btn" id="dab-next" style="width:100%;margin-bottom:10px;">کشیدن مهره بعدی از کیسه</button>
          <div class="tile-grid" style="grid-template-columns:repeat(9,1fr);gap:3px;direction:ltr;">
            ${grid.flat().map(n => n === 0
              ? `<div style="background:var(--surface-2);border-radius:6px;height:40px;"></div>`
              : `<div class="tile ${stamped.has(n)?'ok':''}" data-n="${n}" style="padding:9px 0;font-size:12.5px;height:40px;">${toFa(n)}</div>`
            ).join('')}
          </div>
          <div style="margin-top:8px;font-size:12.5px;font-weight:700;color:var(--ink-2);">
            ${wonLine ? 'یک خط پر شد! ادامه بده برای دبرنا کامل' : 'هر عددی خوانده شد روی کارتت بزن'}
          </div>
        </div>`;
      document.getElementById('dab-next').onclick = () => { if (!bag.length) return; last = bag.pop(); called.add(last); SFX.click(); draw(); };
      root.querySelectorAll('[data-n]').forEach(el => el.onclick = () => {
        const n = Number(el.dataset.n);
        if (called.has(n)) {
          stamped.add(n); SFX.win();
          if (grid.some(row => row.filter(Boolean).every(x => stamped.has(x)))) wonLine = true;
          if (grid.flat().filter(Boolean).every(x => stamped.has(x))) { onWin(40); showToast('دبرنا! برنده شدی +۴۰ سکه'); }
          draw();
        } else SFX.bad();
      });
    };
    draw();
  },

  // 7. DANDEH DO
  dandeh(root, lvl, onWin) {
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="dd-sc">مسافت: ۰ متر</span><strong id="dd-hi">هدف: ۵۰۰ متر</strong></div>
        <canvas id="dd-cv" width="270" height="350"></canvas>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;direction:ltr;">
          <button class="btn sec" id="dd-l" style="flex:1;">◀ چپ</button>
          <button class="btn danger" id="dd-n" style="flex:1;">نیترو</button>
          <button class="btn sec" id="dd-r" style="flex:1;">راست ▶</button>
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
      if (Math.random() < 0.035 && !enemies.some(e => e.y < 110)) {
        const el = Math.floor(Math.random() * 3);
        enemies.push({ lane: el, y: -60, col: ['#C2412D','#B8821D','#2563A6'][el] });
      }
      enemies.forEach(e => e.y += sp * 1.15); enemies = enemies.filter(e => e.y < 410);

      ctx.fillStyle = '#33312E'; ctx.fillRect(0,0,270,350);
      ctx.strokeStyle = '#E5E1D8'; ctx.lineWidth = 2.5; ctx.setLineDash([18,18]); ctx.lineDashOffset = -offset;
      ctx.beginPath(); ctx.moveTo(90,0); ctx.lineTo(90,350); ctx.moveTo(180,0); ctx.lineTo(180,350); ctx.stroke();
      ctx.setLineDash([]);

      const px = lanes[lane] - 18, py = 268;
      ctx.fillStyle = '#0F6B5D'; ctx.fillRect(px, py, 36, 60);
      ctx.fillStyle = '#D3ECE8'; ctx.fillRect(px+5, py+10, 26, 15);

      enemies.forEach(e => {
        const ex = lanes[e.lane] - 18;
        ctx.fillStyle = e.col; ctx.fillRect(ex, e.y, 36, 58);
        ctx.fillStyle = '#1E1D1B'; ctx.fillRect(ex+5, e.y+34, 26, 12);
        if (e.lane === lane && Math.abs(e.y - py) < 50) {
          alive = false; SFX.bad(); showToast('تصادف کردی! مجدد امتحان کن');
        }
      });

      document.getElementById('dd-sc').textContent = `مسافت: ${toFa(Math.floor(dist))} متر`;
      if (dist >= goal) { alive = false; SFX.win(); onWin(25); showToast('به خط پایان رسیدی! +۲۵ سکه'); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 8. BABAPAZ
  babapaz(root, lvl, onWin) {
    const MENU = ['کباب کوبیده','قرمه‌سبزی','دیزی سنگی','چای تازه‌دم','آش رشته','فسنجان'];
    let score = 0, time = 35, order = MENU[Math.floor(Math.random()*MENU.length)];
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><span id="bp-t">زمان: ۳۵</span><strong id="bp-s">سفارش: ۰ / ۱۰</strong></div>
        <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px;">
          <div style="font-size:12px;color:var(--ink-3);">سفارش مشتری</div>
          <div id="bp-ord" style="font-size:23px;font-weight:800;color:var(--danger);margin-top:4px;">${order}</div>
        </div>
        <div class="tile-grid" style="grid-template-columns:1fr 1fr;">
          ${MENU.map(m => `<button class="tile" data-m="${m}" style="padding:14px 6px;">${m}</button>`).join('')}
        </div>
      </div>`;
    root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      if (time <= 0) return;
      if (b.dataset.m === order) {
        score++; SFX.win(); order = MENU[Math.floor(Math.random()*MENU.length)];
        document.getElementById('bp-ord').textContent = order;
        document.getElementById('bp-s').textContent = `سفارش: ${toFa(score)} / ۱۰`;
        if (score >= 10) { clearInterval(tmr); onWin(20); showToast('شیفت کامل شد! +۲۰ سکه'); }
      } else { SFX.bad(); time = Math.max(0, time - 3); }
    });
    const tmr = setInterval(() => {
      time--; const el = document.getElementById('bp-t');
      if (el) el.textContent = `زمان: ${toFa(Math.max(0, time))}`;
      if (time <= 0) { clearInterval(tmr); SFX.bad(); showToast('زمان تمام شد'); }
    }, 1000);
    window.setCleanup(() => clearInterval(tmr));
  },

  // 9. GOL YA POOCH
  gol(root, lvl, onWin) {
    let score = 0, round = 1, gol = 0, shuffling = false;
    const hands = lvl % 2 === 1 ? 3 : 4;
    const draw = (msg = 'روی شروع بزن و مسیر گل را دنبال کن') => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دور ${toFa(round)} از ۵</span><strong>امتیاز: ${toFa(score)}</strong></div>
          <div style="font-weight:700;color:var(--accent);font-size:13.5px;min-height:22px;">${msg}</div>
          <div id="g-row" style="display:flex;justify-content:center;gap:10px;margin:18px 0;">
            ${Array.from({length:hands}, (_,i) => `<div class="tile" data-i="${i}" style="width:74px;height:82px;line-height:58px;font-size:15px;">دست ${toFa(i+1)}</div>`).join('')}
          </div>
          <button class="btn" id="g-go" style="width:100%;">مخفی کن و جابه‌جا کن</button>
        </div>`;
      const tiles = root.querySelectorAll('#g-row .tile');
      document.getElementById('g-go').onclick = () => {
        if (shuffling) return;
        shuffling = true; gol = Math.floor(Math.random() * hands);
        tiles[gol].classList.add('ok'); tiles[gol].textContent = 'گل'; SFX.click();
        setTimeout(() => {
          tiles.forEach((t,idx) => { t.classList.remove('ok'); t.textContent = `دست ${toFa(idx+1)}`; });
          let swaps = 0;
          const iv = setInterval(() => {
            swaps++;
            tiles.forEach(t => t.style.transform = `translateY(${(Math.random()*14-7)}px)`);
            if (swaps >= 10) {
              clearInterval(iv); tiles.forEach(t => t.style.transform = '');
              gol = Math.floor(Math.random() * hands); shuffling = false;
              tiles.forEach(t => t.onclick = () => {
                const p = Number(t.dataset.i);
                tiles[gol].classList.add('ok'); tiles[gol].textContent = 'گل';
                if (p === gol) { score += 10; SFX.win(); msg = 'درست بود! گل همین‌جا بود'; }
                else { tiles[p].classList.add('bad'); SFX.bad(); msg = 'پوچ بود!'; }
                round++;
                setTimeout(() => {
                  if (round > 5) { if (score >= 30) onWin(20); draw(`پایان بازی — امتیاز: ${toFa(score)}`); }
                  else draw(msg);
                }, 850);
              });
            }
          }, 85);
        }, 650);
      };
    };
    draw();
  },

  // 10. ESME FAMIL
  esm(root, lvl, onWin) {
    const letter = PERSIAN_LETTERS[(lvl - 1) % PERSIAN_LETTERS.length];
    const fields = ['اسم','فامیل','شهر','کشور','غذا','حیوان','میوه','اشیا'];
    let time = 60;
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><strong>حرف «${letter}»</strong><span id="ef-t">زمان: ۶۰</span></div>
        ${fields.map(f => `<input class="inp ef-in" placeholder="${f} با «${letter}»..." style="margin-bottom:7px;" />`).join('')}
        <button class="btn" id="ef-sub" style="width:100%;margin-top:4px;">ثبت و محاسبه امتیاز</button>
        <div id="ef-res" style="margin-top:8px;font-weight:800;color:var(--accent);"></div>
      </div>`;
    const scoreNow = () => {
      clearInterval(tmr);
      const okChars = letter === 'الف' ? ['ا','آ'] : [letter];
      let pts = 0;
      root.querySelectorAll('.ef-in').forEach(inp => {
        const v = inp.value.trim(); if (v.length >= 2 && okChars.includes(v[0])) pts += 10;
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

  // 11. PARTY HUB (Adabazi, Mafia, Spyfall)
  party(root) {
    let mode = 'ada', t1 = 0, t2 = 0;
    const cats = Object.keys(ADABAZI_PACKS);
    let curCat = cats[0], word = ADABAZI_PACKS[curCat][0];
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="segmented" style="width:100%;margin-bottom:12px;">
            <button class="seg-btn ${mode==='ada'?'active':''}" id="pm-ada" style="flex:1;">ادابازی</button>
            <button class="seg-btn ${mode==='mafia'?'active':''}" id="pm-maf" style="flex:1;">مافیا</button>
            <button class="seg-btn ${mode==='spy'?'active':''}" id="pm-spy" style="flex:1;">جاسوس</button>
          </div>
          <div id="pm-box"></div>
        </div>`;
      root.querySelector('#pm-ada').onclick = () => { mode='ada'; draw(); };
      root.querySelector('#pm-maf').onclick = () => { mode='mafia'; draw(); };
      root.querySelector('#pm-spy').onclick = () => { mode='spy'; draw(); };
      const box = root.querySelector('#pm-box');

      if (mode === 'ada') {
        box.innerHTML = `
          <div class="hud"><strong>تیم ۱: ${toFa(t1)}</strong><strong>تیم ۲: ${toFa(t2)}</strong></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center;margin-bottom:10px;">
            ${cats.map(c => `<button class="btn ${c===curCat?'':'sec'}" data-c="${c}" style="padding:5px 10px;font-size:12px;">${c}</button>`).join('')}
          </div>
          <div style="font-size:23px;font-weight:800;color:var(--accent);padding:22px 10px;background:var(--bg);border-radius:10px;border:1px solid var(--border);margin:10px 0;">${word}</div>
          <div style="display:flex;gap:6px;">
            <button class="btn" id="ad-ok1" style="flex:1;">امتیاز تیم ۱</button>
            <button class="btn gold" id="ad-ok2" style="flex:1;">امتیاز تیم ۲</button>
            <button class="btn sec" id="ad-nxt">بعدی</button>
          </div>`;
        const nextW = () => { const arr = ADABAZI_PACKS[curCat]; word = arr[Math.floor(Math.random()*arr.length)]; draw(); };
        box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { curCat = b.dataset.c; nextW(); });
        box.querySelector('#ad-ok1').onclick = () => { t1++; SFX.win(); nextW(); };
        box.querySelector('#ad-ok2').onclick = () => { t2++; SFX.win(); nextW(); };
        box.querySelector('#ad-nxt').onclick = nextW;
      } else {
        const roles = mode === 'mafia'
          ? ['پدرخوانده (مافیا)','دکتر لکتر (مافیا)','دکتر شهر','کارآگاه','تک‌تیرانداز','شهروند ساده','شهروند ساده']
          : ['جاسوس (مکان را نمی‌دانی!)','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران','مکان: بازار بزرگ تهران'];
        const deck = [...roles].sort(() => Math.random()-0.5);
        let idx = 0, show = false;
        const drawR = () => {
          box.innerHTML = `
            <h3 style="margin:6px 0;">بازیکن ${toFa(idx+1)} از ${toFa(deck.length)}</h3>
            <div style="font-size:20px;font-weight:800;color:var(--danger);margin:20px 0;min-height:38px;">${show ? deck[idx] : '••••••••'}</div>
            <button class="btn" id="r-btn" style="width:100%;">${show ? 'مخفی کن و بده نفر بعد' : 'نمایش نقش من'}</button>`;
          box.querySelector('#r-btn').onclick = () => {
            if (!show) { show = true; drawR(); }
            else { show = false; idx++; if (idx >= deck.length) box.innerHTML = '<h3>همه نقش‌ها پخش شد — بازی را شروع کنید</h3>'; else drawR(); }
          };
        };
        drawR();
      }
    };
    draw();
  }
};