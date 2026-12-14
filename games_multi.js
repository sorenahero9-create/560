window.GAMES_MULTI = {
  // 10. 4-PLAYER MENCH (2, 3, or 4 Players/Bots)
  mench(root, lvl, onWin) {
    const TRACK = [[4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5],[0,4],[1,4],[2,4],[3,4],[4,4],[4,3],[4,2],[4,1],[4,0],[5,0],[6,0],[6,1],[6,2],[6,3],[6,4],[7,4],[8,4],[9,4],[10,4],[10,5],[10,6],[9,6],[8,6],[7,6],[6,6],[6,7],[6,8],[6,9],[6,10],[5,10]];
    const TEAMS = [
      { name:'قرمز', col:'#C2412D', start:0, base:[0.5,7.5] },
      { name:'آبی', col:'#2563A6', start:10, base:[0.5,0.5] },
      { name:'سبز', col:'#1D7A4C', start:20, base:[7.5,0.5] },
      { name:'زرد', col:'#D49B1A', start:30, base:[7.5,7.5] }
    ];
    let players = 4, vsBot = true, pieces = [[-1,-1],[-1,-1],[-1,-1],[-1,-1]], turn = 0, dice = 0, rolled = false;

    const reset = () => { pieces = Array.from({length:players},()=>[-1,-1]); turn=0; dice=0; rolled=false; draw(); };
    const getPos = (t, st) => st < 0 ? null : (st >= 40 ? [5,5] : TRACK[(st + TEAMS[t].start) % 40]);

    const draw = (msg = `نوبت ${TEAMS[turn].name}`) => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="m4-cnt">
              <button class="seg-btn ${players===2?'active':''}" data-p="2">۲ نفر</button>
              <button class="seg-btn ${players===3?'active':''}" data-p="3">۳ نفر</button>
              <button class="seg-btn ${players===4?'active':''}" data-p="4">۴ نفر</button>
            </div>
            <div class="segmented" id="m4-ai">
              <button class="seg-btn ${vsBot?'active':''}" data-a="1">با ربات</button>
              <button class="seg-btn ${!vsBot?'active':''}" data-a="0">حضوری</button>
            </div>
          </div>
          <div class="hud"><span style="color:${TEAMS[turn].col};font-weight:800;">${msg}</span><strong>تاس: ${dice?toFa(dice):'—'}</strong></div>
          <canvas id="m4-cv" width="330" height="330"></canvas>
          <button class="btn" id="m4-roll" style="width:100%;margin-top:10px;">انداختن تاس</button>
        </div>`;

      root.querySelectorAll('#m4-cnt .seg-btn').forEach(b=>b.onclick=()=>{players=+b.dataset.p; reset();});
      root.querySelectorAll('#m4-ai .seg-btn').forEach(b=>b.onclick=()=>{vsBot=b.dataset.a==='1'; reset();});

      const cv = document.getElementById('m4-cv'), ctx = cv.getContext('2d'), S = 30;
      ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--board-bg'); ctx.fillRect(0,0,330,330);
      TRACK.forEach(([x,y],i)=>{ ctx.fillStyle='#fff'; ctx.strokeStyle='#C9C3B6'; ctx.fillRect(x*S+1,y*S+1,S-2,S-2); ctx.strokeRect(x*S+1,y*S+1,S-2,S-2); });
      ctx.fillStyle='#0F6B5D'; ctx.fillRect(5*S,5*S,S,S);

      for (let t=0; t<players; t++) {
        const tm = TEAMS[t];
        ctx.fillStyle = tm.col; ctx.fillRect(tm.base[0]*S, tm.base[1]*S, 3*S, 3*S);
        pieces[t].forEach((st, pi) => {
          if (st === -1) {
            ctx.beginPath(); ctx.arc((tm.base[0]+(pi===0?0.9:2.1))*S, (tm.base[1]+1.5)*S, 10, 0, Math.PI*2);
            ctx.fillStyle='#fff'; ctx.fill(); ctx.lineWidth=2.5; ctx.strokeStyle='#171614'; ctx.stroke();
          } else {
            const p = getPos(t, st);
            ctx.beginPath(); ctx.arc(p[0]*S+15, p[1]*S+15, 11, 0, Math.PI*2);
            ctx.fillStyle=tm.col; ctx.fill(); ctx.lineWidth=2.5; ctx.strokeStyle='#fff'; ctx.stroke();
          }
        });
      }

      const stepTeam = (t, d) => {
        const arr = pieces[t];
        let idx = arr.findIndex(st => st === -1 && d === 6);
        if (idx === -1) idx = arr.findIndex(st => st >= 0 && st + d <= 40);
        if (idx >= 0) {
          arr[idx] = arr[idx] === -1 ? 0 : arr[idx] + d;
          SFX.click();
          if (arr.every(x => x >= 40)) { if (t===0) onWin(35); showToast(`${TEAMS[t].name} برنده منچ شد!`); reset(); return true; }
        }
        return false;
      };

      document.getElementById('m4-roll').onclick = () => {
        if (rolled) return;
        dice = Math.floor(Math.random()*6)+1; rolled = true;
        if (stepTeam(turn, dice)) return;
        const next = () => {
          turn = (turn + 1) % players; rolled = false;
          if (vsBot && turn !== 0) {
            draw(`نوبت ربات ${TEAMS[turn].name}...`);
            setTimeout(() => {
              dice = Math.floor(Math.random()*6)+1;
              if (!stepTeam(turn, dice)) next();
            }, 450);
          } else draw();
        };
        if (dice === 6) { rolled = false; draw(`${TEAMS[turn].name} ۶ آورد! دوباره بزن`); }
        else next();
      };
    };
    draw();
  },

  // 11. 4-PLAYER MAR O PELLE (Up to 4 Players)
  marpelle(root, lvl, onWin) {
    const LADDERS = { 4:25, 13:46, 33:49, 42:63, 50:69, 62:81, 74:92 };
    const SNAKES = { 27:5, 40:3, 43:18, 54:31, 66:45, 76:58, 89:53, 99:41 };
    const COLS = ['#C2412D','#0F6B5D','#2563A6','#D49B1A'], NAMES = ['قرمز','سبز','آبی','زرد'];
    let count = 4, pos = [1,1,1,1], turn = 0;

    const draw = (msg = `نوبت ${NAMES[turn]}`) => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="mp4-c">
              <button class="seg-btn ${count===2?'active':''}" data-c="2">۲ نفر</button>
              <button class="seg-btn ${count===3?'active':''}" data-c="3">۳ نفر</button>
              <button class="seg-btn ${count===4?'active':''}" data-c="4">۴ نفر</button>
            </div>
            <strong style="color:${COLS[turn]};">${msg}</strong>
          </div>
          <canvas id="mp4-cv" width="320" height="320"></canvas>
          <button class="btn" id="mp4-r" style="width:100%;margin-top:10px;">انداختن تاس (${NAMES[turn]})</button>
        </div>`;
      root.querySelectorAll('#mp4-c .seg-btn').forEach(b=>b.onclick=()=>{count=+b.dataset.c; pos=[1,1,1,1]; turn=0; draw();});
      const cv = document.getElementById('mp4-cv'), ctx = cv.getContext('2d'), S = 32;
      const xy = n => { const i=n-1, r=Math.floor(i/10), c=r%2===0?i%10:9-(i%10); return [c*S+16,(9-r)*S+16]; };
      for(let n=1;n<=100;n++){ const [x,y]=xy(n); ctx.fillStyle=n%2===0?'#fff':'#EFECE4'; ctx.fillRect(x-16,y-16,S,S); ctx.strokeStyle='#DDD'; ctx.strokeRect(x-16,y-16,S,S); ctx.fillStyle='#888'; ctx.font='700 9px Vazirmatn'; ctx.textAlign='center'; ctx.fillText(toFa(n),x,y+3); }
      Object.entries(LADDERS).forEach(([a,b])=>{const [x1,y1]=xy(+a),[x2,y2]=xy(b);ctx.strokeStyle='#1D7A4C';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();});
      Object.entries(SNAKES).forEach(([a,b])=>{const [x1,y1]=xy(+a),[x2,y2]=xy(b);ctx.strokeStyle='#C2412D';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();});
      for(let i=0;i<count;i++){ const [x,y]=xy(pos[i]); ctx.beginPath(); ctx.arc(x+(i%2?5:-5),y+(i>1?5:-5),6.5,0,Math.PI*2); ctx.fillStyle=COLS[i]; ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=1.5; ctx.stroke(); }

      document.getElementById('mp4-r').onclick = () => {
        const d = Math.floor(Math.random()*6)+1; SFX.click();
        if (pos[turn] + d <= 100) pos[turn] += d;
        let m = `${NAMES[turn]} تاس ${toFa(d)} آورد`;
        if (LADDERS[pos[turn]]) { pos[turn]=LADDERS[pos[turn]]; SFX.win(); m=`${NAMES[turn]} از نردبان بالا رفت!`; }
        else if (SNAKES[pos[turn]]) { pos[turn]=SNAKES[pos[turn]]; SFX.bad(); m=`${NAMES[turn]} مار گزید!`; }
        if (pos[turn] === 100) { onWin(30); showToast(`${NAMES[turn]} برنده مار و پله شد!`); pos=[1,1,1,1]; turn=0; draw(); return; }
        turn = (turn + 1) % count; draw(m);
      };
    };
    draw();
  },

  // 12. 4-CORNER TAP BATTLE (4 Players Simultaneously on ONE Phone!)
  battle4p(root, lvl, onWin) {
    let sc = [0,0,0,0], goal = 35, over = false;
    const COLS = ['#C2412D','#2563A6','#0F6B5D','#B8821D'], NAMES = ['قرمز','آبی','سبز','زرد'];
    root.innerHTML = `
      <div style="width:100%;max-width:420px;text-align:center;">
        <div style="font-size:12.5px;font-weight:700;color:var(--ink-2);margin-bottom:8px;">۴ نفر هم‌زمان گوشه خود را بزنند — اولین نفر در ${toFa(goal)} برنده است!</div>
        <div class="arena-4p">
          ${[0,1,2,3].map(i => `
            <div class="corner-pad ${i<2?'top':''}" data-p="${i}" style="background:${COLS[i]};">
              <div style="font-size:13px;opacity:.9;">بازیکن ${NAMES[i]}</div>
              <div id="c4p-${i}" style="font-size:34px;margin-top:4px;">۰</div>
            </div>
          `).join('')}
        </div>
      </div>`;
    root.querySelectorAll('.corner-pad').forEach(pad => pad.onpointerdown = e => {
      e.preventDefault(); if (over) return;
      const p = +pad.dataset.p; sc[p]++; SFX.click();
      document.getElementById(`c4p-${p}`).textContent = toFa(sc[p]);
      if (sc[p] >= goal) { over = true; SFX.win(); onWin(25); showToast(`بازیکن ${NAMES[p]} قهرمان ۴ نفره شد!`); }
    });
  },

  // 13. HOT POTATO WORD BOMB (3-4+ Players Pass-the-Phone)
  hotpotato(root, lvl, onWin) {
    let active = false, topic = '', tmr = null, tick = null;
    window.setCleanup(() => { clearTimeout(tmr); clearInterval(tick); });
    const draw = (boom = false) => {
      root.innerHTML = `
        <div class="panel">
          <div class="hud"><span>بمب کلمات (۳ تا ۶ نفر)</span><strong>گوشی را دست‌به‌دست کنید</strong></div>
          <div style="padding:26px 12px;border-radius:14px;background:${boom?'var(--danger-soft)':'var(--bg)'};border:1.5px solid ${boom?'var(--danger)':'var(--border)'};margin:12px 0;">
            <div style="font-size:20px;font-weight:800;color:${boom?'var(--danger)':'var(--accent)'};">
              ${boom ? 'بووووم! بمب ترکید!' : (active ? topic : 'آماده‌اید؟ دکمه شروع را بزنید')}
            </div>
            <div style="font-size:12.5px;color:var(--ink-2);margin-top:8px;">
              ${boom ? 'هر کسی گوشی دستشه این دور رو باخت!' : (active ? 'جواب بگو و سریع گوشی رو بده نفر بعدی!' : 'زمان انفجار مخفی و تصادفی است')}
            </div>
          </div>
          <button class="btn ${active?'gold':''}" id="hp-btn" style="width:100%;padding:13px;">
            ${active ? 'جواب دادم — موضوع بعدی (پاس)' : 'شروع بمب ساعتی'}
          </button>
        </div>`;
      document.getElementById('hp-btn').onclick = () => {
        if (!active) {
          active = true;
          topic = HOT_POTATO_TOPICS[Math.floor(Math.random()*HOT_POTATO_TOPICS.length)];
          SFX.click();
          const fuse = 9000 + Math.random() * 14000;
          tick = setInterval(() => SFX.click(), 650);
          tmr = setTimeout(() => { active = false; clearInterval(tick); SFX.bad(); onWin(15); draw(true); }, fuse);
          draw(false);
        } else {
          topic = HOT_POTATO_TOPICS[Math.floor(Math.random()*HOT_POTATO_TOPICS.length)];
          SFX.win(); draw(false);
        }
      };
    };
    draw(false);
  },

  // 14. DICE 21 (3-4 Player Dice Blackjack)
  dice21(root, lvl, onWin) {
    let players = 3, scores = [0,0,0,0], stood = [false,false,false,false], turn = 0;
    const NAMES = ['بازیکن ۱','بازیکن ۲','بازیکن ۳','بازیکن ۴'];
    const reset = () => { scores=[0,0,0,0]; stood=[false,false,false,false]; turn=0; draw(); };
    const nextTurn = () => {
      let tries = 0;
      do { turn = (turn + 1) % players; tries++; } while (stood[turn] && tries <= players);
      if (stood.slice(0, players).every(Boolean)) {
        const valid = scores.slice(0, players).map((s,i)=>({s:s>21?-1:s,i})).sort((a,b)=>b.s-a.s);
        onWin(25);
        showToast(valid[0].s < 0 ? 'همه سوختند!' : `${NAMES[valid[0].i]} با امتیاز ${toFa(valid[0].s)} برنده شد!`);
      }
      draw();
    };
    const draw = () => {
      root.innerHTML = `
        <div class="panel">
          <div class="mode-bar">
            <div class="segmented" id="d21-c">
              <button class="seg-btn ${players===2?'active':''}" data-c="2">۲ نفر</button>
              <button class="seg-btn ${players===3?'active':''}" data-c="3">۳ نفر</button>
              <button class="seg-btn ${players===4?'active':''}" data-c="4">۴ نفر</button>
            </div>
            <strong>نزدیک‌ترین به ۲۱</strong>
          </div>
          <div class="tile-grid" style="grid-template-columns:repeat(${players},1fr);">
            ${Array.from({length:players},(_,i)=>`<div class="tile ${i===turn?'warn':(scores[i]>21?'bad':'')}" style="padding:10px 4px;">
              <div style="font-size:11px;">${NAMES[i]}</div>
              <div style="font-size:22px;margin-top:4px;">${toFa(scores[i])}</div>
              <div style="font-size:10px;">${scores[i]>21?'سوخت':(stood[i]?'توقف':'فعال')}</div>
            </div>`).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button class="btn" id="d21-hit" style="flex:1;">تاس بینداز (۱ تا ۶)</button>
            <button class="btn sec" id="d21-hold" style="flex:1;">توقف (بس است)</button>
          </div>
        </div>`;
      root.querySelectorAll('#d21-c .seg-btn').forEach(b=>b.onclick=()=>{players=+b.dataset.c; reset();});
      document.getElementById('d21-hit').onclick = () => {
        if (stood[turn]) return;
        const d = Math.floor(Math.random()*6)+1; scores[turn]+=d; SFX.click();
        if (scores[turn] >= 21) { stood[turn] = true; if (scores[turn]>21) SFX.bad(); else SFX.win(); }
        nextTurn();
      };
      document.getElementById('d21-hold').onclick = () => { stood[turn]=true; SFX.click(); nextTurn(); };
    };
    draw();
  },

  // 15. CONNECT 4 (2P or Bot)
  connect4(root, lvl, onWin) {
    const R=6, C=7; let vsBot=true, grid=Array.from({length:R},()=>Array(C).fill(0)), turn=1, over=false;
    const dropR=(g,c)=>{for(let r=R-1;r>=0;r--)if(!g[r][c])return r;return -1;};
    const chk=(g,p)=>{for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(g[r][c]!==p)continue;if(c+3<C&&g[r][c+1]===p&&g[r][c+2]===p&&g[r][c+3]===p)return true;if(r+3<R&&g[r+1][c]===p&&g[r+2][c]===p&&g[r+3][c]===p)return true;if(r+3<R&&c+3<C&&g[r+1][c+1]===p&&g[r+2][c+2]===p&&g[r+3][c+3]===p)return true;if(r+3<R&&c-3>=0&&g[r+1][c-1]===p&&g[r+2][c-2]===p&&g[r+3][c-3]===p)return true;}return false;};
    const botC=()=>{const v=[];for(let c=0;c<C;c++)if(dropR(grid,c)>=0)v.push(c);const d=window.getBotDiff();if(d==='easy')return v[Math.floor(Math.random()*v.length)];for(const c of v){const r=dropR(grid,c);grid[r][c]=2;const w=chk(grid,2);grid[r][c]=0;if(w)return c;}for(const c of v){const r=dropR(grid,c);grid[r][c]=1;const w=chk(grid,1);grid[r][c]=0;if(w)return c;}return v.includes(3)?3:v[0];};
    const draw=(msg=turn===1?'نوبت قرمز':(vsBot?'نوبت ربات':'نوبت زرد'))=>{
      root.innerHTML=`<div class="panel"><div class="mode-bar"><div class="segmented" id="c4m"><button class="seg-btn ${vsBot?'active':''}" data-m="1">با ربات</button><button class="seg-btn ${!vsBot?'active':''}" data-m="0">دو نفره</button></div><strong>${msg}</strong></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#1F3A5F;padding:8px;border-radius:12px;direction:ltr;">${grid.flat().map((v,i)=>`<div data-c="${i%C}" style="aspect-ratio:1;border-radius:50%;background:${v===1?'#C2412D':(v===2?'#E5A924':'#F4F3EF')};cursor:pointer;"></div>`).join('')}</div></div>`;
      root.querySelectorAll('#c4m .seg-btn').forEach(b=>b.onclick=()=>{vsBot=b.dataset.m==='1';grid=Array.from({length:R},()=>Array(C).fill(0));turn=1;over=false;draw();});
      if(over)return;
      root.querySelectorAll('[data-c]').forEach(el=>el.onclick=()=>{
        if(vsBot&&turn===2)return; const c=+el.dataset.c, r=dropR(grid,c); if(r<0)return;
        grid[r][c]=turn; SFX.click();
        if(chk(grid,turn)){over=true;SFX.win();if(turn===1)onWin(25);draw(turn===1?'قرمز برد!':'زرد برد!');return;}
        turn=turn===1?2:1;
        if(vsBot&&turn===2){draw('ربات...');setTimeout(()=>{const bc=botC(),br=dropR(grid,bc);grid[br][bc]=2;SFX.click();if(chk(grid,2)){over=true;SFX.bad();draw('ربات برد!');return;}turn=1;draw();},340);}else draw();
      });
    };
    draw();
  },

  // 16. DOTS & BOXES (2P or Bot)
  dots(root, lvl, onWin) {
    const N=4; let vsBot=true, turn=1, s1=0, s2=0;
    let h=Array.from({length:N+1},()=>Array(N).fill(0)), v=Array.from({length:N},()=>Array(N+1).fill(0)), bx=Array.from({length:N},()=>Array(N).fill(0));
    const sides=(r,c)=>(h[r][c]?1:0)+(h[r+1][c]?1:0)+(v[r][c]?1:0)+(v[r][c+1]?1:0);
    const apply=(t,r,c,w)=>{if(t==='h')h[r][c]=w;else v[r][c]=w;let g=0;for(let br=0;br<N;br++)for(let bc=0;bc<N;bc++)if(!bx[br][bc]&&sides(br,bc)===4){bx[br][bc]=w;g++;}if(g){if(w===1)s1+=g;else s2+=g;SFX.win();}else SFX.click();return g;};
    const bot=()=>{const m=[];for(let r=0;r<=N;r++)for(let c=0;c<N;c++)if(!h[r][c])m.push({t:'h',r,c});for(let r=0;r<N;r++)for(let c=0;c<=N;c++)if(!v[r][c])m.push({t:'v',r,c});if(!m.length)return;const p=m[Math.floor(Math.random()*m.length)];const g=apply(p.t,p.r,p.c,2);if(s1+s2===N*N){draw();if(s1>s2)onWin(25);return;}if(g){draw();setTimeout(bot,300);}else{turn=1;draw();}};
    const draw=()=>{
      const cells=[];
      for(let r=0;r<N*2+1;r++)for(let c=0;c<N*2+1;c++){
        if(r%2===0&&c%2===0)cells.push('<div style="width:12px;height:12px;border-radius:50%;background:var(--ink);margin:auto;"></div>');
        else if(r%2===0&&c%2===1){const val=h[r/2][(c-1)/2];cells.push(`<div data-t="h" data-r="${r/2}" data-c="${(c-1)/2}" style="height:12px;border-radius:4px;cursor:pointer;background:${val===1?'#0F6B5D':(val===2?'#C2412D':'var(--border)')};"></div>`);}
        else if(r%2===1&&c%2===0){const val=v[(r-1)/2][c/2];cells.push(`<div data-t="v" data-r="${(r-1)/2}" data-c="${c/2}" style="width:12px;height:44px;margin:auto;border-radius:4px;cursor:pointer;background:${val===1?'#0F6B5D':(val===2?'#C2412D':'var(--border)')};"></div>`);}
        else{const b=bx[(r-1)/2][(c-1)/2];cells.push(`<div style="height:44px;border-radius:6px;background:${b===1?'#D7EFEA':(b===2?'#F8DCD6':'transparent')};display:flex;align-items:center;justify-content:center;font-weight:800;">${b===1?'۱':(b===2?'۲':'')}</div>`);}
      }
      root.innerHTML=`<div class="panel"><div class="mode-bar"><div class="segmented" id="dtm"><button class="seg-btn ${vsBot?'active':''}" data-m="1">با ربات</button><button class="seg-btn ${!vsBot?'active':''}" data-m="0">دو نفره</button></div><strong>سبز ${toFa(s1)} - ${toFa(s2)} قرمز</strong></div><div style="display:grid;grid-template-columns:14px 1fr 14px 1fr 14px 1fr 14px 1fr 14px;gap:3px;max-width:290px;margin:0 auto;direction:ltr;align-items:center;">${cells.join('')}</div></div>`;
      root.querySelectorAll('#dtm .seg-btn').forEach(b=>b.onclick=()=>{vsBot=b.dataset.m==='1';turn=1;s1=0;s2=0;h=Array.from({length:N+1},()=>Array(N).fill(0));v=Array.from({length:N},()=>Array(N+1).fill(0));bx=Array.from({length:N},()=>Array(N).fill(0));draw();});
      root.querySelectorAll('[data-t]').forEach(el=>el.onclick=()=>{if(vsBot&&turn===2)return;const t=el.dataset.t,r=+el.dataset.r,c=+el.dataset.c;if((t==='h'&&h[r][c])||(t==='v'&&v[r][c]))return;const g=apply(t,r,c,turn);if(s1+s2===N*N){draw();if(s1>s2)onWin(25);showToast(s1>s2?'سبز برد!':'قرمز برد!');return;}if(!g){turn=turn===1?2:1;draw();if(vsBot&&turn===2)setTimeout(bot,320);}else draw();});
    };
    draw();
  },

  // 17. DOOZ (2P or Minimax Bot)
  dooz(root, lvl, onWin) {
    let vsBot=true, b=Array(9).fill(''), turn='×', over=false;
    const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const chk=a=>{for(const[x,y,z]of wins)if(a[x]&&a[x]===a[y]&&a[x]===a[z])return a[x];return a.includes('')?null:'draw';};
    const mm=(a,mx)=>{const w=chk(a);if(w==='○')return 10;if(w==='×')return -10;if(w==='draw')return 0;let best=mx?-99:99;for(let i=0;i<9;i++)if(!a[i]){a[i]=mx?'○':'×';const v=mm(a,!mx);a[i]='';best=mx?Math.max(best,v):Math.min(best,v);}return best;};
    const bot=()=>{const e=b.map((v,i)=>v===''?i:-1).filter(i=>i>=0), d=window.getBotDiff();if(d==='easy')return e[Math.floor(Math.random()*e.length)];let bs=-99,bm=e[0];for(const i of e){b[i]='○';const sc=mm(b,false);b[i]='';if(sc>bs){bs=sc;bm=i;}}return bm;};
    const draw=(msg=`نوبت ${turn}`)=>{
      root.innerHTML=`<div class="panel"><div class="mode-bar"><div class="segmented" id="dzm"><button class="seg-btn ${vsBot?'active':''}" data-m="1">با ربات</button><button class="seg-btn ${!vsBot?'active':''}" data-m="0">دو نفره</button></div><strong>${msg}</strong></div><div class="tile-grid" style="grid-template-columns:repeat(3,1fr);">${b.map((v,i)=>`<div class="tile" data-i="${i}" style="height:82px;line-height:58px;font-size:32px;">${v}</div>`).join('')}</div></div>`;
      root.querySelectorAll('#dzm .seg-btn').forEach(x=>x.onclick=()=>{vsBot=x.dataset.m==='1';b=Array(9).fill('');turn='×';over=false;draw('نوبت ×');});
      if(over)return;
      root.querySelectorAll('.tile').forEach(t=>t.onclick=()=>{const i=+t.dataset.i;if(b[i])return;b[i]=turn;SFX.click();let w=chk(b);if(w){over=true;if(w==='×')onWin(15);draw(w==='draw'?'مساوی':`برنده: ${w}`);return;}if(vsBot){b[bot()]='○';w=chk(b);if(w){over=true;SFX.bad();draw(w==='draw'?'مساوی':`برنده: ${w}`);return;}draw('نوبت ×');}else{turn=turn==='×'?'○':'×';draw(`نوبت ${turn}`);}});
    };
    draw('نوبت ×');
  },

  // 18. AIR HOCKEY (2P Multi-Touch or Bot — No PC key hint on mobile)
  pong(root, lvl, onWin) {
    let vsBot = false;
    const build = () => {
      if (window._pRaf) cancelAnimationFrame(window._pRaf);
      root.innerHTML = `<div class="panel"><div class="mode-bar"><div class="segmented" id="pgm"><button class="seg-btn ${!vsBot?'active':''}" data-m="0">دو نفره همزمان</button><button class="seg-btn ${vsBot?'active':''}" data-m="1">با ربات</button></div><strong id="pg-s">۰ - ۰</strong></div><canvas id="pg-cv" width="290" height="380"></canvas><div style="font-size:11.5px;color:var(--ink-3);margin-top:6px;">${vsBot?'پد پایین را بکشید':(IS_MOBILE?'هر نفر نیمه خود را با انگشت کنترل کند':'با انگشت یا کلیدهای A/D و چپ/راست بازی کنید')}</div></div>`;
      root.querySelectorAll('#pgm .seg-btn').forEach(b=>b.onclick=()=>{vsBot=b.dataset.m==='1';build();});
      const cv=document.getElementById('pg-cv'), ctx=cv.getContext('2d');
      let p1=115, p2=115, bx=145, by=190, vx=3.2, vy=3.5, s1=0, s2=0, alive=true;
      const track={easy:0.045,medium:0.09,hard:0.17}[window.getBotDiff()];
      const pt=(cx,cy)=>{const r=cv.getBoundingClientRect(), x=(cx-r.left)*(290/r.width)-32, y=(cy-r.top)*(380/r.height), cl=Math.max(0,Math.min(226,x)); if(!vsBot&&y<190)p2=cl;else p1=cl;};
      cv.onpointermove=e=>{if(e.buttons||e.pointerType==='touch')pt(e.clientX,e.clientY);};
      cv.addEventListener('touchmove',e=>{e.preventDefault();[...e.touches].forEach(t=>pt(t.clientX,t.clientY));},{passive:false});
      window.bindKeys(k=>{if(k==='ArrowLeft')p1=Math.max(0,p1-24);if(k==='ArrowRight')p1=Math.min(226,p1+24);if(!vsBot&&k==='a')p2=Math.max(0,p2-24);if(!vsBot&&k==='d')p2=Math.min(226,p2+24);});
      const loop=()=>{
        if(!alive)return; bx+=vx; by+=vy; if(bx<8||bx>282)vx=-vx;
        if(vsBot) p2=Math.max(0,Math.min(226,p2+(bx-(p2+32))*track));
        if(by>342&&by<358&&bx>p1-6&&bx<p1+70){vy=-Math.abs(vy)*1.03;SFX.click();}
        if(by<38&&by>22&&bx>p2-6&&bx<p2+70){vy=Math.abs(vy)*1.03;SFX.click();}
        if(by<0){s1++;bx=145;by=190;vy=3.5;SFX.win();} if(by>380){s2++;bx=145;by=190;vy=-3.5;SFX.bad();}
        document.getElementById('pg-s').textContent=`${toFa(s1)} - ${toFa(s2)}`;
        if(s1>=5||s2>=5){alive=false;if(s1>=5)onWin(25);showToast(s1>=5?'پایین برنده شد!':'بالا برنده شد!');return;}
        ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--board-bg'); ctx.fillRect(0,0,290,380);
        ctx.fillStyle='#C2412D'; ctx.fillRect(p2,22,64,12); ctx.fillStyle='#0F6B5D'; ctx.fillRect(p1,346,64,12);
        ctx.fillStyle='#171614'; ctx.beginPath(); ctx.arc(bx,by,7.5,0,Math.PI*2); ctx.fill();
        window._pRaf=requestAnimationFrame(loop);
      };
      window._pRaf=requestAnimationFrame(loop);
      window.setCleanup(()=>{alive=false;cancelAnimationFrame(window._pRaf);});
    };
    build();
  },

  // 19. TUG OF WAR 2P
  tug(root, lvl, onWin) {
    let pos=50, over=false;
    root.innerHTML=`<div class="split-arena"><div class="split-half top" id="tt"><strong style="font-size:22px;color:var(--danger);">سریع ضربه بزن!</strong></div><div style="height:24px;background:var(--surface-2);position:relative;"><div id="tb" style="position:absolute;inset:0;width:50%;background:var(--accent);"></div></div><div class="split-half bot" id="tbt"><strong style="font-size:22px;color:var(--accent);">سریع ضربه بزن!</strong></div></div>`;
    const up=d=>{if(over)return;pos=Math.max(0,Math.min(100,pos+d));SFX.click();document.getElementById('tb').style.width=pos+'%';if(pos>=100||pos<=0){over=true;SFX.win();onWin(15);showToast(pos>=100?'پایین برد!':'بالا برد!');}};
    document.getElementById('tt').onpointerdown=e=>{e.preventDefault();up(-5);};
    document.getElementById('tbt').onpointerdown=e=>{e.preventDefault();up(5);};
  },

  // 20. REFLEX DUEL 2P
  reflex(root, lvl, onWin) {
    let st='wait', s1=0, s2=0, tmr=null; window.setCleanup(()=>clearTimeout(tmr));
    const go=()=>{
      st='arm'; document.getElementById('rt').className='split-half top'; document.getElementById('rb').className='split-half bot';
      document.getElementById('rtm').textContent='صبر کن...'; document.getElementById('rbm').textContent='صبر کن...';
      tmr=setTimeout(()=>{st='go';SFX.win();document.getElementById('rt').classList.add('go');document.getElementById('rb').classList.add('go');document.getElementById('rtm').textContent='بزن!!';document.getElementById('rbm').textContent='بزن!!';},1300+Math.random()*2200);
    };
    root.innerHTML=`<div class="split-arena"><div class="split-half top" id="rt"><div>بالا: <span id="rs2">۰</span></div><strong id="rtm" style="font-size:22px;">آماده...</strong></div><div class="split-half bot" id="rb"><div>پایین: <span id="rs1">۰</span></div><strong id="rbm" style="font-size:22px;">آماده...</strong></div></div>`;
    const tap=w=>{if(st==='wait')return;clearTimeout(tmr);if(st==='arm'){SFX.bad();if(w===1)s2++;else s1++;}else{SFX.win();if(w===1)s1++;else s2++;}st='wait';document.getElementById('rs1').textContent=toFa(s1);document.getElementById('rs2').textContent=toFa(s2);if(s1>=5||s2>=5){onWin(20);showToast('دوئل تمام شد!');}else setTimeout(go,900);};
    document.getElementById('rb').onpointerdown=e=>{e.preventDefault();tap(1);}; document.getElementById('rt').onpointerdown=e=>{e.preventDefault();tap(2);};
    setTimeout(go,500);
  }
};