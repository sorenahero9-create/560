window.GAMES_IR = {
  // 1. DANDEH DO (FIXED: Truly Endless + Speed Ramp + High Score + Coin Milestones)
  dandeh(root, lvl, onWin) {
    let best = Number(localStorage.getItem('cb_best_dandeh') || 0);
    root.innerHTML = `
      <div class="panel">
        <div class="hud"><strong id="dd-sc">مسافت: ۰ متر</strong><span id="dd-hi">رکورد: ${toFa(best)} متر</span></div>
        <canvas id="dd-cv" width="270" height="360"></canvas>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px;direction:ltr;">
          <button class="btn sec" id="dd-l" style="flex:1;">◀ چپ</button>
          <button class="btn danger" id="dd-n" style="flex:1;">نیترو</button>
          <button class="btn sec" id="dd-r" style="flex:1;">راست ▶</button>
        </div>
        <div style="font-size:11.5px;color:var(--ink-3);margin-top:6px;">حالت بی‌پایان — هر ۲۵۰ متر +۱۵ سکه جایزه می‌گیرید</div>
      </div>`;
    const cv = document.getElementById('dd-cv'), ctx = cv.getContext('2d');
    const lanes = [45, 135, 225];
    let lane = 1, dist = 0, nitro = false, alive = true, offset = 0, lastMilestone = 0;
    let enemies = [];

    const moveL = () => { if (lane > 0 && alive) { lane--; SFX.click(); } };
    const moveR = () => { if (lane < 2 && alive) { lane++; SFX.click(); } };
    document.getElementById('dd-l').onpointerdown = e => { e.preventDefault(); moveL(); };
    document.getElementById('dd-r').onpointerdown = e => { e.preventDefault(); moveR(); };
    document.getElementById('dd-n').onpointerdown = e => { e.preventDefault(); nitro = true; };
    document.getElementById('dd-n').onpointerup = () => nitro = false;
    document.getElementById('dd-n').onpointerleave = () => nitro = false;
    window.bindKeys(k => { if (k === 'ArrowLeft') moveL(); if (k === 'ArrowRight') moveR(); });

    let raf;
    const loop = () => {
      if (!alive) return;
      const baseSpeed = Math.min(9.5, 4.2 + dist / 480);
      const sp = nitro ? baseSpeed * 1.65 : baseSpeed;
      dist += sp * 0.28;
      offset = (offset + sp * 2.1) % 40;

      const milestone = Math.floor(dist / 250);
      if (milestone > lastMilestone) {
        lastMilestone = milestone;
        onWin(15);
        SFX.win();
        showToast(`${toFa(milestone * 250)} متر! +۱۵ سکه`);
      }

      const spawnChance = Math.min(0.055, 0.028 + dist / 40000);
      if (Math.random() < spawnChance && !enemies.some(e => e.y < 105)) {
        const el = Math.floor(Math.random() * 3);
        enemies.push({ lane: el, y: -62, col: ['#C2412D','#B8821D','#2563A6'][el] });
      }
      enemies.forEach(e => e.y += sp * 1.15);
      enemies = enemies.filter(e => e.y < 420);

      ctx.fillStyle = '#33312E'; ctx.fillRect(0,0,270,360);
      ctx.strokeStyle = '#E5E1D8'; ctx.lineWidth = 2.5; ctx.setLineDash([18,18]); ctx.lineDashOffset = -offset;
      ctx.beginPath(); ctx.moveTo(90,0); ctx.lineTo(90,360); ctx.moveTo(180,0); ctx.lineTo(180,360); ctx.stroke();
      ctx.setLineDash([]);

      const px = lanes[lane] - 18, py = 276;
      ctx.fillStyle = '#0F6B5D'; ctx.fillRect(px, py, 36, 60);
      ctx.fillStyle = '#D3ECE8'; ctx.fillRect(px+5, py+10, 26, 15);
      if (nitro) { ctx.fillStyle = '#E5A924'; ctx.fillRect(px+10, py+60, 16, 10); }

      enemies.forEach(e => {
        const ex = lanes[e.lane] - 18;
        ctx.fillStyle = e.col; ctx.fillRect(ex, e.y, 36, 58);
        ctx.fillStyle = '#1E1D1B'; ctx.fillRect(ex+5, e.y+34, 26, 12);
        if (e.lane === lane && Math.abs(e.y - py) < 50) {
          alive = false; SFX.bad();
          const finalDist = Math.floor(dist);
          if (finalDist > best) {
            best = finalDist;
            localStorage.setItem('cb_best_dandeh', best);
            window.mirrorSave();
            document.getElementById('dd-hi').textContent = `رکورد: ${toFa(best)} متر`;
            showToast(`رکورد جدید: ${toFa(best)} متر!`);
          } else showToast(`تصادف در ${toFa(finalDist)} متر`);
        }
      });

      document.getElementById('dd-sc').textContent = `مسافت: ${toFa(Math.floor(dist))} متر`;
      if (alive) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    window.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
  },

  // 2. GOL YA POOCH (FIXED: Real Visual Shell-Game Swaps You Can Actually Track!)
  gol(root, lvl, onWin) {
    const count = window.getBotDiff() === 'hard' ? 4 : 3;
    const swapDelay = { easy: 520, medium: 390, hard: 290 }[window.getBotDiff()];
    let score = 0, round = 1, state = 'idle', golIdx = 0;
    let slots = Array.from({length: count}, (_, i) => i);
    let swapTimer = null;
    window.setCleanup(() => clearTimeout(swapTimer));

    const getLeft = slotIdx => {
      const trackW = 320, handW = 72;
      const gap = (trackW - count * handW) / (count + 1);
      return gap + slotIdx * (handW + gap);
    };

    const render = (msg = 'روی شروع بزن — چشمت به دست گل باشد و حرکتش را دنبال کن!') => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>دور ${toFa(round)} از ۵ | سرعت: ${DIFF_NAMES[window.getBotDiff()]}</span><strong>امتیاز: ${toFa(score)}</strong></div>
          <div id="gol-msg" style="font-size:13px;font-weight:700;color:var(--accent);min-height:22px;">${msg}</div>
          <div class="gol-track" style="width:320px;">
            ${Array.from({length: count}, (_, id) => `
              <div class="gol-hand" id="gh-${id}" data-id="${id}" style="left:${getLeft(slots[id])}px;">
                <span style="font-size:18px;">✊</span>
                <span style="font-size:11px;margin-top:3px;">دست</span>
              </div>
            `).join('')}
          </div>
          <button class="btn" id="g-start" style="width:100%;" ${state!=='idle'?'disabled':''}>شروع این دور</button>
        </div>`;

      document.getElementById('g-start').onclick = () => {
        if (state !== 'idle') return;
        state = 'showing';
        document.getElementById('g-start').disabled = true;
        golIdx = Math.floor(Math.random() * count);
        const targetEl = document.getElementById(`gh-${golIdx}`);
        targetEl.classList.add('has-gol');
        targetEl.innerHTML = '<span style="font-size:20px;">🌸</span><span style="font-size:11px;">گل اینجاست</span>';
        document.getElementById('gol-msg').textContent = 'خوب نگاه کن! گل اینجاست...';
        SFX.click();

        swapTimer = setTimeout(() => {
          targetEl.classList.remove('has-gol');
          targetEl.innerHTML = '<span style="font-size:18px;">✊</span><span style="font-size:11px;">دست</span>';
          document.getElementById('gol-msg').textContent = 'در حال جابه‌جایی دست‌ها — دنبالش کن!';
          state = 'shuffling';

          let swapsLeft = 5 + round;
          const doSwap = () => {
            if (swapsLeft <= 0) {
              state = 'pick';
              document.getElementById('gol-msg').textContent = 'حالا بگو گل توی کدوم دسته؟';
              return;
            }
            swapsLeft--;
            let a = Math.floor(Math.random() * count), b;
            do { b = Math.floor(Math.random() * count); } while (b === a);
            const tmp = slots[a]; slots[a] = slots[b]; slots[b] = tmp;
            document.getElementById(`gh-${a}`).style.left = getLeft(slots[a]) + 'px';
            document.getElementById(`gh-${b}`).style.left = getLeft(slots[b]) + 'px';
            SFX.click();
            swapTimer = setTimeout(doSwap, swapDelay);
          };
          swapTimer = setTimeout(doSwap, 250);
        }, 1050);
      };

      root.querySelectorAll('.gol-hand').forEach(el => el.onclick = () => {
        if (state !== 'pick') return;
        state = 'reveal';
        const picked = Number(el.dataset.id);
        const trueEl = document.getElementById(`gh-${golIdx}`);
        trueEl.classList.add('has-gol');
        trueEl.innerHTML = '<span style="font-size:20px;">🌸</span><span style="font-size:11px;">گل</span>';

        if (picked === golIdx) {
          score += 20; SFX.win();
          document.getElementById('gol-msg').textContent = 'آفرین! دقیق دنبالش کردی (+۲۰ امتیاز)';
        } else {
          el.classList.add('wrong'); el.innerHTML = '<span style="font-size:16px;">✕</span><span style="font-size:11px;">پوچ</span>';
          SFX.bad();
          document.getElementById('gol-msg').textContent = 'پوچ بود! گل توی دست سبز بود.';
        }

        swapTimer = setTimeout(() => {
          round++;
          if (round > 5) {
            if (score >= 60) onWin(30);
            showToast(`پایان گل یا پوچ! امتیاز: ${toFa(score)}`);
            round = 1; score = 0; state = 'idle';
            render('بازی تمام شد — برای دور جدید شروع را بزن');
          } else {
            state = 'idle';
            render('آماده دور بعدی؟ روی شروع بزن');
          }
        }, 1150);
      });
    };
    render();
  },

  // 3. BABAPAZ (EXPANDED: 16 Authentic Iranian Foods + Combo Multiplier + Full Menu Mode)
  babapaz(root, lvl, onWin) {
    let fullMenu = true, score = 0, streak = 0, time = 45;
    let activeList = BABAPAZ_MENU;
    let order = activeList[Math.floor(Math.random() * activeList.length)];
    let tmr = null;
    window.setCleanup(() => clearInterval(tmr));

    const start = () => {
      clearInterval(tmr);
      score = 0; streak = 0; time = 45;
      activeList = fullMenu ? BABAPAZ_MENU : BABAPAZ_MENU.slice(0, 8);
      order = activeList[Math.floor(Math.random() * activeList.length)];
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="bp-m">
              <button class="seg-btn ${fullMenu?'active':''}" data-mode="16">منوی کامل (۱۶ غذا)</button>
              <button class="seg-btn ${!fullMenu?'active':''}" data-mode="8">آشپزخانه سریع (۸ غذا)</button>
            </div>
            <strong id="bp-t">زمان: ۴۵</strong>
          </div>
          <div class="hud"><span id="bp-s">فروش: ۰</span><strong id="bp-st" style="color:var(--gold);">کمبو: ×۱</strong></div>
          <div style="background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:10px;">
            <div style="font-size:11.5px;color:var(--ink-3);">سفارش مشتری (${order.tag})</div>
            <div id="bp-ord" style="font-size:21px;font-weight:800;color:var(--danger);margin-top:3px;">${order.name}</div>
          </div>
          <div class="tile-grid" style="grid-template-columns:1fr 1fr;gap:5px;">
            ${activeList.map(m => `<button class="tile" data-food="${m.name}" style="padding:9px 5px;font-size:12.5px;">${m.name}</button>`).join('')}
          </div>
        </div>`;

      root.querySelectorAll('#bp-m .seg-btn').forEach(b => b.onclick = () => { fullMenu = b.dataset.mode === '16'; start(); });
      root.querySelectorAll('[data-food]').forEach(b => b.onclick = () => {
        if (time <= 0) return;
        if (b.dataset.food === order.name) {
          streak++;
          const pts = streak >= 5 ? 2 : 1;
          score += pts; SFX.win();
          order = activeList[Math.floor(Math.random() * activeList.length)];
          document.getElementById('bp-ord').textContent = order.name;
          document.getElementById('bp-s').textContent = `فروش: ${toFa(score)}`;
          document.getElementById('bp-st').textContent = `کمبو: ×${toFa(pts)} (پیاپی ${toFa(streak)})`;
          if (score % 12 === 0) { onWin(20); showToast('+۲۰ سکه پاداش سرآشپز!'); }
        } else {
          streak = 0; SFX.bad(); time = Math.max(0, time - 3);
          document.getElementById('bp-st').textContent = 'کمبو: ×۱';
          showToast('سفارش اشتباه! -۳ ثانیه');
        }
      });

      tmr = setInterval(() => {
        time--;
        const el = document.getElementById('bp-t');
        if (el) el.textContent = `زمان: ${toFa(Math.max(0, time))}`;
        if (time <= 0) { clearInterval(tmr); SFX.bad(); showToast(`شیفت تمام شد! کل فروش: ${toFa(score)}`); }
      }, 1000);
    };
    start();
  },

  // 4. AMIRZA
  amirza(root, lvl, onWin) {
    const stage = AMIRZA_DATA[(lvl - 1) % AMIRZA_DATA.length];
    let chars = [...stage.letters].sort(() => Math.random() - 0.5), picked = [], found = [];
    const draw = () => {
      const curWord = picked.map(i => chars[i]).join(''), r = 74, cx = 107, cy = 107;
      root.innerHTML = `
        <div class="panel">
          <div class="hud">
            <button class="btn sec" id="prevL" style="padding:4px 9px;">قبلی</button>
            <strong>آمیرزا — مرحله ${toFa(lvl)}</strong>
            <button class="btn sec" id="nextL" style="padding:4px 9px;">بعدی</button>
          </div>
          <div class="word-slots">${stage.words.map(w => `<div class="word-slot ${found.includes(w)?'solved':''}">${found.includes(w)?w:'● '.repeat(w.length).trim()}</div>`).join('')}</div>
          <div style="font-size:25px;font-weight:800;min-height:38px;color:var(--accent);">${curWord || '—'}</div>
          <div class="wheel">${chars.map((c,i) => { const a=(i/chars.length)*Math.PI*2-Math.PI/2; return `<div class="w-letter ${picked.includes(i)?'picked':''}" style="left:${cx+r*Math.cos(a)}px;top:${cy+r*Math.sin(a)}px;" data-i="${i}">${c}</div>`; }).join('')}</div>
          <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
            <button class="btn" id="am-sub">ثبت کلمه</button>
            <button class="btn sec" id="am-clr">پاک</button>
            <button class="btn sec" id="am-shf">چیدمان مجدد</button>
            <button class="btn gold" id="am-hint">راهنما (۱۰ سکه)</button>
          </div>
        </div>`;
      root.querySelector('#prevL').onclick = () => window.openGameById('amirza', Math.max(1, lvl-1));
      root.querySelector('#nextL').onclick = () => window.openGameById('amirza', lvl+1);
      root.querySelectorAll('.w-letter').forEach(el => el.onclick = () => { const i=+el.dataset.i; if (!picked.includes(i)) { SFX.click(); picked.push(i); draw(); } });
      root.querySelector('#am-clr').onclick = () => { picked=[]; draw(); };
      root.querySelector('#am-shf').onclick = () => { SFX.click(); picked=[]; chars.sort(()=>Math.random()-0.5); draw(); };
      root.querySelector('#am-hint').onclick = () => {
        const rem = stage.words.find(w => !found.includes(w));
        if (rem && window.spendCoins(10)) { found.push(rem); SFX.win(); if (found.length===stage.words.length) onWin(20); draw(); } else showToast('سکه کافی نیست');
      };
      root.querySelector('#am-sub').onclick = () => {
        const w = picked.map(i=>chars[i]).join('');
        if (stage.words.includes(w) && !found.includes(w)) { found.push(w); SFX.win(); if (found.length===stage.words.length) { onWin(25); showToast('مرحله کامل شد! +۲۵ سکه'); } }
        else { SFX.bad(); showToast('کلمه معتبر نیست'); }
        picked=[]; draw();
      };
    };
    draw();
  },

  // 5. QUIZ OF KINGS
  quiz(root, lvl, onWin) {
    const cats = Object.keys(QUIZ_BANK);
    const botAcc = { easy: 0.42, medium: 0.68, hard: 0.90 }[window.getBotDiff()];
    let round = 1, myScore = 0, aiScore = 0, qIdx = 0, curQList = [], used50 = false, usedTime = false, usedRetry = false, retryActive = false, tmr = null, timeLeft = 15, hiddenOpts = [];
    const clearT = () => { if (tmr) { clearInterval(tmr); tmr = null; } };
    window.setCleanup(clearT);
    const pickCategory = () => {
      clearT();
      if (round > 3) {
        const won = myScore >= aiScore; if (won) onWin(30);
        root.innerHTML = `<div class="panel"><h2>${won?'برنده مسابقه شدی':'ربات برنده شد'}</h2><p style="font-weight:800;">شما ${toFa(myScore)} - ${toFa(aiScore)} ربات</p><button class="btn" onclick="window.openGameById('quiz', ${lvl+1})">مسابقه بعدی</button></div>`;
        return;
      }
      const choices = [...cats].sort(()=>Math.random()-0.5).slice(0,3);
      root.innerHTML = `<div class="panel"><div class="hud"><span>دور ${toFa(round)} از ۳</span><strong>شما ${toFa(myScore)} - ${toFa(aiScore)} ربات</strong></div><h3>موضوع را انتخاب کن</h3><div class="tile-grid" style="grid-template-columns:1fr;">${choices.map(c=>`<button class="btn" data-c="${c}" style="padding:12px;">${c}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { SFX.click(); curQList=[...QUIZ_BANK[b.dataset.c]].sort(()=>Math.random()-0.5).slice(0,3); qIdx=0; showQ(); });
    };
    const showQ = () => {
      clearT(); if (qIdx >= curQList.length) { round++; pickCategory(); return; }
      const q = curQList[qIdx], mapped = q.opts.map((txt,idx)=>({txt,ok:idx===q.a})).sort(()=>Math.random()-0.5);
      timeLeft = 15; hiddenOpts = []; retryActive = false;
      const render = () => {
        root.innerHTML = `<div class="panel"><div class="hud"><span>سوال ${toFa(qIdx+1)} از ۳</span><strong>${toFa(myScore)} - ${toFa(aiScore)}</strong></div><div class="timer-bar"><div class="timer-fill" id="q-bar" style="width:${(timeLeft/15)*100}%"></div></div><h3 style="font-size:15.5px;line-height:1.7;">${q.q}</h3><div class="tile-grid" style="grid-template-columns:1fr;">${mapped.map((o,i)=>`<button class="tile" data-i="${i}" style="${hiddenOpts.includes(i)?'visibility:hidden;':''}">${o.txt}</button>`).join('')}</div><div style="display:flex;gap:6px;justify-content:center;margin-top:8px;"><button class="btn sec" id="l50" ${used50?'disabled':''}>حذف ۲ گزینه</button><button class="btn sec" id="ltime" ${usedTime?'disabled':''}>+۱۰ ثانیه</button><button class="btn sec" id="lretry" ${usedRetry?'disabled':''}>شانس مجدد</button></div></div>`;
        root.querySelector('#l50').onclick=()=>{used50=true;hiddenOpts=mapped.map((o,i)=>o.ok?-1:i).filter(i=>i>=0).slice(0,2);render();};
        root.querySelector('#ltime').onclick=()=>{usedTime=true;timeLeft=Math.min(25,timeLeft+10);render();};
        root.querySelector('#lretry').onclick=()=>{usedRetry=true;retryActive=true;render();};
        root.querySelectorAll('.tile').forEach(btn=>btn.onclick=()=>{
          const idx=+btn.dataset.i;
          if (mapped[idx].ok){clearT();btn.classList.add('ok');SFX.win();myScore+=10;if(Math.random()<botAcc)aiScore+=10;setTimeout(()=>{qIdx++;showQ();},550);}
          else{btn.classList.add('bad');SFX.bad();if(retryActive){retryActive=false;return;}clearT();if(Math.random()<botAcc)aiScore+=10;setTimeout(()=>{qIdx++;showQ();},650);}
        });
      };
      render();
      tmr = setInterval(()=>{ timeLeft-=0.5; const bar=document.getElementById('q-bar'); if(bar) bar.style.width=Math.max(0,(timeLeft/15)*100)+'%'; if(timeLeft<=0){clearT();SFX.bad();qIdx++;showQ();} },500);
    };
    pickCategory();
  },

  // 6. HOKM
  hokm(root, lvl, onWin) {
    const SUITS = [{id:'H',name:'دل',sym:'♥',cls:'red'},{id:'D',name:'خشت',sym:'♦',cls:'red'},{id:'S',name:'پیک',sym:'♠',cls:'black'},{id:'C',name:'گشنیز',sym:'♣',cls:'black'}];
    const VALS = ['۲','۳','۴','۵','۶','۷','۸','۹','۱۰','سرباز','بی‌بی','شاه','تک'];
    const deck = []; SUITS.forEach(s => VALS.forEach((v,r) => deck.push({suit:s,val:v,rank:r}))); deck.sort(()=>Math.random()-0.5);
    let myHand = deck.slice(0,13).sort((a,b)=>a.suit.id.localeCompare(b.suit.id)||b.rank-a.rank), aiHand = deck.slice(13,26);
    let trump=null, myT=0, aiT=0, tMy=null, tAi=null, turn='me', msg='حکم را انتخاب کنید';
    const cHtml = (c,i=-1)=>`<div class="playing-card ${c.suit.cls}" ${i>=0?`data-i="${i}"`:''}><div>${c.val}</div><div style="font-size:18px;">${c.suit.sym}</div></div>`;
    const aiResp = pc => {
      const diff = window.getBotDiff(), same = aiHand.filter(x=>x.suit.id===pc.suit.id).sort((a,b)=>a.rank-b.rank), tr = aiHand.filter(x=>x.suit.id===trump.id).sort((a,b)=>a.rank-b.rank);
      if (diff==='easy') return (same.length?same:aiHand)[0];
      if (same.length) return (diff==='hard' ? (same.find(x=>x.rank>pc.rank)||same[0]) : same[same.length-1]);
      return tr.length ? tr[0] : aiHand[0];
    };
    const draw = () => {
      if (!trump) {
        root.innerHTML = `<div class="panel"><div class="hud"><span>حکم | ربات ${DIFF_NAMES[window.getBotDiff()]}</span><strong>تعیین حکم</strong></div><div>${myHand.slice(0,5).map(c=>cHtml(c)).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px;">${SUITS.map(s=>`<button class="btn sec" data-s="${s.id}">${s.name} ${s.sym}</button>`).join('')}</div></div>`;
        root.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{trump=SUITS.find(s=>s.id===b.dataset.s);SFX.click();msg=`حکم: ${trump.name}`;draw();}); return;
      }
      root.innerHTML = `<div class="panel"><div class="hud"><span>حکم: ${trump.name} ${trump.sym}</span><strong>شما ${toFa(myT)} - ${toFa(aiT)} ربات</strong></div><div style="min-height:92px;background:var(--bg);border-radius:10px;padding:10px;display:flex;justify-content:center;gap:20px;"><div>${tAi?cHtml(tAi):'—'}</div><div>${tMy?cHtml(tMy):'—'}</div></div><div style="font-size:13px;font-weight:700;color:var(--accent);margin:8px 0;">${msg}</div><div id="mc">${myHand.map((c,i)=>cHtml(c,i)).join('')}</div></div>`;
      if (myT>=7||aiT>=7) return;
      root.querySelectorAll('#mc .playing-card').forEach(el=>el.onclick=()=>{
        if (turn!=='me') return;
        const idx=+el.dataset.i, c=myHand[idx];
        if (tAi && myHand.some(x=>x.suit.id===tAi.suit.id) && c.suit.id!==tAi.suit.id) { SFX.bad(); showToast(`خال ${tAi.suit.name} بازی کن`); return; }
        myHand.splice(idx,1); tMy=c; SFX.click();
        if (!tAi) { const p=aiResp(c); aiHand.splice(aiHand.indexOf(p),1); tAi=p; resolve('me'); } else resolve('ai');
      });
    };
    const resolve = leader => {
      turn='wait'; draw();
      const ls = leader==='me'?tMy.suit.id:tAi.suit.id, val = c => (c.suit.id===trump.id?100:(c.suit.id===ls?50:0))+c.rank;
      const win = val(tMy)>val(tAi);
      setTimeout(()=>{
        if (win){myT++;SFX.win();msg='این دست مال شماست';} else{aiT++;SFX.bad();msg='ربات برد';}
        tMy=null; tAi=null;
        if (myT>=7){onWin(35);showToast('دست حکم را بردی! +۳۵ سکه');draw();return;}
        if (aiT>=7){showToast('ربات ۷ دست را برد');draw();return;}
        if (win){turn='me';draw();} else{const l=aiHand.splice(0,1)[0];tAi=l;turn='me';msg=`ربات ${l.val} ${l.suit.name} آمد`;draw();}
      },750);
    };
    draw();
  },

  // 7. DABERNA
  daberna(root, lvl, onWin) {
    const grid = Array.from({length:3},()=>Array(9).fill(0)), used=new Set();
    for(let r=0;r<3;r++) [0,1,2,3,4,5,6,7,8].sort(()=>Math.random()-0.5).slice(0,5).forEach(c=>{let n;do{n=c*10+Math.floor(Math.random()*10)+(c===0?1:0);}while(used.has(n)||n>90);used.add(n);grid[r][c]=n;});
    const bag=Array.from({length:90},(_,i)=>i+1).sort(()=>Math.random()-0.5), called=new Set(), stamped=new Set(); let last=null;
    const draw=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>دبرنا ایرانی</span><strong>خوانده‌شده: ${toFa(called.size)}</strong></div><div style="font-size:36px;font-weight:800;color:var(--danger);margin:6px 0;">${last?toFa(last):'آماده؟'}</div><button class="btn" id="dn" style="width:100%;margin-bottom:10px;">کشیدن مهره بعدی</button><div class="tile-grid" style="grid-template-columns:repeat(9,1fr);gap:3px;direction:ltr;">${grid.flat().map(n=>n===0?`<div style="background:var(--surface-2);border-radius:5px;height:38px;"></div>`:`<div class="tile ${stamped.has(n)?'ok':''}" data-n="${n}" style="padding:8px 0;font-size:12px;height:38px;">${toFa(n)}</div>`).join('')}</div></div>`;
      document.getElementById('dn').onclick=()=>{if(!bag.length)return;last=bag.pop();called.add(last);SFX.click();draw();};
      root.querySelectorAll('[data-n]').forEach(el=>el.onclick=()=>{const n=+el.dataset.n;if(called.has(n)){stamped.add(n);SFX.win();if(grid.flat().filter(Boolean).every(x=>stamped.has(x))){onWin(40);showToast('دبرنا! +۴۰ سکه');}draw();}else SFX.bad();});
    };
    draw();
  },

  // 8. ESME FAMIL
  esm(root, lvl, onWin) {
    const letter = PERSIAN_LETTERS[(lvl-1)%PERSIAN_LETTERS.length], fields = ['اسم','فامیل','شهر','کشور','غذا','حیوان','میوه','اشیا']; let time = 60;
    root.innerHTML = `<div class="panel"><div class="hud"><strong>حرف «${letter}»</strong><span id="ef-t">زمان: ۶۰</span></div>${fields.map(f=>`<input class="inp ef-in" placeholder="${f} با «${letter}»..." style="margin-bottom:6px;" />`).join('')}<button class="btn" id="ef-s" style="width:100%;">ثبت و امتیاز</button><div id="ef-r" style="margin-top:8px;font-weight:800;color:var(--accent);"></div></div>`;
    const fin = () => { clearInterval(tmr); const ok = letter==='الف'?['ا','آ']:[letter]; let pts=0; root.querySelectorAll('.ef-in').forEach(i=>{const v=i.value.trim();if(v.length>=2&&ok.includes(v[0]))pts+=10;}); if(pts>=50)onWin(20); document.getElementById('ef-r').textContent=`امتیاز: ${toFa(pts)} از ۸۰`; };
    document.getElementById('ef-s').onclick = fin;
    const tmr = setInterval(()=>{ time--; const e=document.getElementById('ef-t'); if(e)e.textContent=`زمان: ${toFa(time)}`; if(time<=0)fin(); },1000);
    window.setCleanup(()=>clearInterval(tmr));
  },

  // 9. PARTY HUB (3-8 Players: Adabazi, Mafia, Spyfall)
  party(root) {
    let mode='ada', t1=0, t2=0, cats=Object.keys(ADABAZI_PACKS), curCat=cats[0], word=ADABAZI_PACKS[curCat][0];
    const draw=()=>{
      root.innerHTML=`<div class="panel"><div class="segmented" style="width:100%;margin-bottom:10px;"><button class="seg-btn ${mode==='ada'?'active':''}" id="pa" style="flex:1;">ادابازی</button><button class="seg-btn ${mode==='maf'?'active':''}" id="pm" style="flex:1;">مافیا (۳-۸ نفر)</button><button class="seg-btn ${mode==='spy'?'active':''}" id="ps" style="flex:1;">جاسوس</button></div><div id="pb"></div></div>`;
      root.querySelector('#pa').onclick=()=>{mode='ada';draw();}; root.querySelector('#pm').onclick=()=>{mode='maf';draw();}; root.querySelector('#ps').onclick=()=>{mode='spy';draw();};
      const b=root.querySelector('#pb');
      if(mode==='ada'){
        b.innerHTML=`<div class="hud"><strong>تیم ۱: ${toFa(t1)}</strong><strong>تیم ۲: ${toFa(t2)}</strong></div><div style="font-size:22px;font-weight:800;color:var(--accent);padding:20px;background:var(--bg);border-radius:10px;margin:10px 0;">${word}</div><div style="display:flex;gap:6px;"><button class="btn" id="o1" style="flex:1;">تیم ۱</button><button class="btn gold" id="o2" style="flex:1;">تیم ۲</button><button class="btn sec" id="on">بعدی</button></div>`;
        const nw=()=>{const a=ADABAZI_PACKS[curCat];word=a[Math.floor(Math.random()*a.length)];draw();};
        b.querySelector('#o1').onclick=()=>{t1++;SFX.win();nw();}; b.querySelector('#o2').onclick=()=>{t2++;SFX.win();nw();}; b.querySelector('#on').onclick=nw;
      } else {
        const roles=mode==='maf'?['پدرخوانده (مافیا)','دکتر لکتر (مافیا)','دکتر شهر','کارآگاه','تک‌تیرانداز','شهروند','شهروند']:['جاسوس!','مکان: بازار تجریش','مکان: بازار تجریش','مکان: بازار تجریش','مکان: بازار تجریش','مکان: بازار تجریش'];
        const deck=[...roles].sort(()=>Math.random()-0.5); let i=0, sh=false;
        const dr=()=>{ b.innerHTML=`<h3>بازیکن ${toFa(i+1)} از ${toFa(deck.length)}</h3><div style="font-size:20px;font-weight:800;color:var(--danger);margin:18px 0;">${sh?deck[i]:'••••••••'}</div><button class="btn" id="rb" style="width:100%;">${sh?'مخفی کن و نفر بعد':'نمایش نقش'}</button>`; b.querySelector('#rb').onclick=()=>{if(!sh){sh=true;dr();}else{sh=false;i++;if(i>=deck.length)b.innerHTML='<h3>همه نقش‌ها پخش شد!</h3>';else dr();}}; };
        dr();
      }
    };
    draw();
  }
};