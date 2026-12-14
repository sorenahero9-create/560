function attachSwipe(el, onDir) {
  let sx=0, sy=0;
  el.addEventListener('touchstart', e => { sx=e.touches[0].clientX; sy=e.touches[0].clientY; }, {passive:true});
  el.addEventListener('touchend', e => {
    const dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
    if (Math.hypot(dx,dy)<24) return;
    if (Math.abs(dx)>Math.abs(dy)) onDir(dx>0?'R':'L'); else onDir(dy>0?'D':'U');
  }, {passive:true});
}
function makeDpadHtml(extra='') {
  return `<div class="dpad-wrap" dir="ltr"><div class="dpad" dir="ltr"><button class="dp-btn dp-up" data-dir="U">▲</button><button class="dp-btn dp-left" data-dir="L">◀</button><button class="dp-btn dp-down" data-dir="D">▼</button><button class="dp-btn dp-right" data-dir="R">▶</button></div>${extra}</div>`;
}
function bindDpad(root, onDir) {
  root.querySelectorAll('.dp-btn').forEach(b => b.onpointerdown = e => { e.preventDefault(); onDir(b.dataset.dir); });
  window.bindKeys(k => { if(k==='ArrowUp'||k==='w')onDir('U'); if(k==='ArrowDown'||k==='s')onDir('D'); if(k==='ArrowLeft'||k==='a')onDir('L'); if(k==='ArrowRight'||k==='d')onDir('R'); });
}

window.GAMES_WORLD = {
  snake(root, lvl, onWin) {
    root.innerHTML = `<div class="panel"><div class="hud"><strong id="sn-s">امتیاز: ۰</strong><span>ماربازی</span></div><canvas id="sn-cv" width="300" height="300"></canvas>${makeDpadHtml()}</div>`;
    const cv=document.getElementById('sn-cv'), ctx=cv.getContext('2d'), N=15, C=20;
    let snake=[{x:7,y:7},{x:6,y:7},{x:5,y:7}], dir={x:1,y:0}, nd={x:1,y:0}, food={x:11,y:7}, sc=0, ok=true;
    const t=d=>{if(d==='U'&&dir.y!==1)nd={x:0,y:-1};if(d==='D'&&dir.y!==-1)nd={x:0,y:1};if(d==='L'&&dir.x!==1)nd={x:-1,y:0};if(d==='R'&&dir.x!==-1)nd={x:1,y:0};};
    bindDpad(root,t); attachSwipe(cv,t);
    const tmr=setInterval(()=>{
      if(!ok)return; dir=nd; const h={x:(snake[0].x+dir.x+N)%N,y:(snake[0].y+dir.y+N)%N};
      if(snake.some(s=>s.x===h.x&&s.y===h.y)){ok=false;SFX.bad();showToast('باختی!');return;}
      snake.unshift(h);
      if(h.x===food.x&&h.y===food.y){sc+=10;SFX.win();document.getElementById('sn-s').textContent=`امتیاز: ${toFa(sc)}`;if(sc%50===0)onWin(15);food={x:Math.floor(Math.random()*N),y:Math.floor(Math.random()*N)};}else snake.pop();
      ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--board-bg'); ctx.fillRect(0,0,300,300);
      ctx.fillStyle='#C2412D'; ctx.beginPath(); ctx.arc(food.x*C+10,food.y*C+10,7,0,Math.PI*2); ctx.fill();
      snake.forEach((s,i)=>{ctx.fillStyle=i===0?'#084D4D':'#0F6B5D';ctx.fillRect(s.x*C+1,s.y*C+1,C-2,C-2);});
    },125);
    window.setCleanup(()=>clearInterval(tmr));
  },

  tetris(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="tt-s">امتیاز: ۰</strong><span id="tt-l">خط‌ها: ۰</span></div><canvas id="tt-cv" width="200" height="360"></canvas>${makeDpadHtml('<div style="display:flex;flex-direction:column;gap:6px;"><button class="btn gold" id="tt-r">چرخش ↻</button><button class="btn sec" id="tt-h">سقوط</button></div>')}</div>`;
    const cv=document.getElementById('tt-cv'), ctx=cv.getContext('2d'), W=10, H=18, S=20;
    const SH=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]];
    const CL=['#0F6B5D','#B8821D','#C2412D','#2563A6','#1D7A4C','#7B4B94','#D97724'];
    let bd=Array.from({length:H},()=>Array(W).fill(0)), sc=0, ln=0, ov=false;
    const np=()=>{const i=Math.floor(Math.random()*SH.length);return{m:SH[i].map(r=>[...r]),c:i+1,x:3,y:0};}; let p=np();
    const col=(m,ox,oy)=>m.some((r,y)=>r.some((v,x)=>v&&(oy+y>=H||ox+x<0||ox+x>=W||(oy+y>=0&&bd[oy+y][ox+x]))));
    const rot=()=>{const r=p.m[0].map((_,i)=>p.m.map(row=>row[i]).reverse());if(!col(r,p.x,p.y)){p.m=r;SFX.click();dr();}};
    const drop=()=>{
      if(ov)return;
      if(!col(p.m,p.x,p.y+1))p.y++;
      else{p.m.forEach((r,y)=>r.forEach((v,x)=>{if(v&&p.y+y>=0)bd[p.y+y][p.x+x]=p.c;}));for(let y=H-1;y>=0;y--)if(bd[y].every(Boolean)){bd.splice(y,1);bd.unshift(Array(W).fill(0));ln++;sc+=100;SFX.win();onWin(15);y++;}document.getElementById('tt-s').textContent=`امتیاز: ${toFa(sc)}`;document.getElementById('tt-l').textContent=`خط‌ها: ${toFa(ln)}`;p=np();if(col(p.m,p.x,p.y)){ov=true;SFX.bad();showToast('پایان تتریس');}}
      dr();
    };
    const dr=()=>{ctx.fillStyle='#1E1D1B';ctx.fillRect(0,0,200,360);bd.forEach((r,y)=>r.forEach((v,x)=>{if(v){ctx.fillStyle=CL[v-1];ctx.fillRect(x*S+1,y*S+1,S-2,S-2);}}));let gy=p.y;while(!col(p.m,p.x,gy+1))gy++;p.m.forEach((r,y)=>r.forEach((v,x)=>{if(v){ctx.fillStyle='rgba(255,255,255,0.16)';ctx.fillRect((p.x+x)*S+1,(gy+y)*S+1,S-2,S-2);ctx.fillStyle=CL[p.c-1];ctx.fillRect((p.x+x)*S+1,(p.y+y)*S+1,S-2,S-2);}}));};
    const act=d=>{if(ov)return;if(d==='L'&&!col(p.m,p.x-1,p.y)){p.x--;dr();}if(d==='R'&&!col(p.m,p.x+1,p.y)){p.x++;dr();}if(d==='D')drop();if(d==='U')rot();};
    bindDpad(root,act); attachSwipe(cv,act);
    document.getElementById('tt-r').onpointerdown=e=>{e.preventDefault();rot();};
    document.getElementById('tt-h').onpointerdown=e=>{e.preventDefault();while(!col(p.m,p.x,p.y+1))p.y++;drop();};
    dr(); const tmr=setInterval(drop,500); window.setCleanup(()=>clearInterval(tmr));
  },

  g2048(root, lvl, onWin) {
    let g=Array(16).fill(0), sc=0;
    const CL={0:'#E5E1D8',2:'#fff',4:'#F6EFE0',8:'#E6A567',16:'#D97C46',32:'#C85A32',64:'#B83B2A',128:'#D4A838',256:'#B8821D',512:'#0F6B5D',1024:'#0B4F45',2048:'#1D7A4C'};
    const add=()=>{const e=g.map((v,i)=>v===0?i:-1).filter(i=>i>=0);if(e.length)g[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4;};
    add(); add();
    const sl=r=>{let a=r.filter(Boolean);for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1]){a[i]*=2;sc+=a[i];a[i+1]=0;}a=a.filter(Boolean);while(a.length<4)a.push(0);return a;};
    const mv=d=>{const pr=g.join(',');for(let i=0;i<4;i++){let l=[];for(let j=0;j<4;j++)l.push(d==='L'||d==='R'?g[i*4+j]:g[j*4+i]);if(d==='R'||d==='D')l.reverse();l=sl(l);if(d==='R'||d==='D')l.reverse();for(let j=0;j<4;j++){if(d==='L'||d==='R')g[i*4+j]=l[j];else g[j*4+i]=l[j];}}if(g.join(',')!==pr){SFX.click();add();if(g.includes(2048))onWin(50);dr();}};
    const dr=()=>{root.innerHTML=`<div class="panel"><div class="hud"><span>۲۰۴۸</span><strong>امتیاز: ${toFa(sc)}</strong></div><div id="b20" class="tile-grid" style="grid-template-columns:repeat(4,1fr);direction:ltr;background:#D3CEC2;padding:7px;border-radius:10px;">${g.map(v=>`<div style="height:64px;line-height:64px;border-radius:7px;font-weight:800;font-size:${v>=1000?17:21}px;background:${CL[v]||'#171614'};color:${v>=8?'#fff':'#171614'};">${v?toFa(v):''}</div>`).join('')}</div>${makeDpadHtml()}</div>`;bindDpad(root,mv);attachSwipe(document.getElementById('b20'),mv);};
    dr();
  },

  mines(root, lvl, onWin) {
    const N=8, M={easy:8,medium:11,hard:15}[window.getBotDiff()];
    let b=Array(N*N).fill(0), op=Array(N*N).fill(false), fl=Array(N*N).fill(false), fm=false, ov=false, pl=false;
    const put=s=>{let c=0;while(c<M){const i=Math.floor(Math.random()*N*N);if(i!==s&&b[i]!==-1){b[i]=-1;c++;}}for(let i=0;i<N*N;i++)if(b[i]!==-1){let k=0,r=Math.floor(i/N),cl=i%N;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const nr=r+dr,nc=cl+dc;if(nr>=0&&nr<N&&nc>=0&&nc<N&&b[nr*N+nc]===-1)k++;}b[i]=k;}pl=true;};
    const rev=i=>{if(op[i]||fl[i])return;op[i]=true;if(b[i]===0){const r=Math.floor(i/N),cl=i%N;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const nr=r+dr,nc=cl+dc;if(nr>=0&&nr<N&&nc>=0&&nc<N)rev(nr*N+nc);}}};
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>مین‌ها: ${toFa(M-fl.filter(Boolean).length)}</span><button class="btn ${fm?'danger':'sec'}" id="mf" style="padding:4px 9px;">پرچم: ${fm?'روشن':'خاموش'}</button></div><div class="tile-grid" style="grid-template-columns:repeat(${N},1fr);gap:3px;direction:ltr;">${b.map((v,i)=>{let t='',bg='#DFDCD3';if(op[i]){bg=v===-1?'#C2412D':'#fff';t=v===-1?'✕':(v?toFa(v):'');}else if(fl[i]){bg='#FAF2E1';t='⚑';}return `<div class="tile" data-i="${i}" style="height:37px;line-height:35px;padding:0;font-size:13px;background:${bg};color:${v===-1?'#fff':'#171614'};">${t}</div>`;}).join('')}</div></div>`;
      document.getElementById('mf').onclick=()=>{fm=!fm;dr();}; if(ov)return;
      root.querySelectorAll('.tile').forEach(e=>e.onclick=()=>{const i=+e.dataset.i;if(fm){if(!op[i]){fl[i]=!fl[i];dr();}return;}if(fl[i])return;if(!pl)put(i);if(b[i]===-1){op=op.map((_,k)=>b[k]===-1?true:op[k]);ov=true;SFX.bad();dr();return;}rev(i);SFX.click();if(op.filter(Boolean).length===N*N-M){ov=true;SFX.win();onWin(25);}dr();});
    };
    dr();
  },

  sudoku(root, lvl, onWin) {
    const BASE=['534678912','672195348','198342567','859761423','426853791','713924856','961537284','287419635','345286179'].map(r=>r.split('').map(Number));
    const hr={easy:0.35,medium:0.48,hard:0.60}[window.getBotDiff()], sol=BASE.map(r=>[...r]), g=BASE.map(r=>r.map(v=>Math.random()<hr?0:v)), fx=g.map(r=>r.map(v=>v!==0)); let sel=null;
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>سودوکو</span><strong>مرحله ${toFa(lvl)}</strong></div><div style="display:grid;grid-template-columns:repeat(9,1fr);gap:1.5px;direction:ltr;background:#171614;padding:2px;border-radius:6px;">${g.flat().map((v,i)=>{const r=Math.floor(i/9),c=i%9,s=sel&&sel[0]===r&&sel[1]===c;return `<div data-r="${r}" data-c="${c}" style="height:33px;line-height:33px;font-weight:800;font-size:14px;cursor:pointer;background:${s?'#0F6B5D':(fx[r][c]?'#EFECE4':'#fff')};color:${s?'#fff':(v&&v!==sol[r][c]?'#C2412D':'#171614')};">${v?toFa(v):''}</div>`;}).join('')}</div><div class="tile-grid" style="grid-template-columns:repeat(5,1fr);direction:ltr;">${[1,2,3,4,5,6,7,8,9,0].map(n=>`<button class="tile" data-n="${n}">${n?toFa(n):'پاک'}</button>`).join('')}</div></div>`;
      root.querySelectorAll('[data-r]').forEach(e=>e.onclick=()=>{const r=+e.dataset.r,c=+e.dataset.c;if(!fx[r][c]){sel=[r,c];dr();}});
      root.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{if(!sel)return;g[sel[0]][sel[1]]=+b.dataset.n;SFX.click();if(g.every((rw,r)=>rw.every((v,c)=>v===sol[r][c]))){SFX.win();onWin(35);showToast('سودوکو حل شد!');}dr();});
    };
    dr();
  },

  wordle(root, lvl, onWin) {
    const tgt=WORDLE_FA[(lvl-1)%WORDLE_FA.length], ROWS=[['ض','ص','ث','ق','ف','غ','ع','ه','خ','ح','ج'],['ش','س','ی','ب','ل','ا','ت','ن','م','ک','گ'],['ظ','ط','ز','ر','ذ','د','پ','و','چ']];
    let gs=[], cur='', dn=false;
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>سیمرغ</span><strong>کلمه ۵ حرفی</strong></div><div style="display:grid;gap:4px;max-width:255px;margin:0 auto 10px;">${Array.from({length:6},(_,r)=>{const g=gs[r]||(r===gs.length?cur:'');return `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;">${Array.from({length:5},(_,c)=>{const ch=g[c]||'';let cl='';if(r<gs.length)cl=tgt[c]===ch?'ok':(tgt.includes(ch)?'warn':'bad');return `<div class="tile ${cl}" style="height:42px;line-height:22px;">${ch}</div>`;}).join('')}</div>`;}).join('')}</div>${ROWS.map(rw=>`<div style="display:flex;gap:3px;justify-content:center;margin-bottom:4px;">${rw.map(k=>`<button class="tile" data-k="${k}" style="padding:7px 0;min-width:26px;font-size:12.5px;">${k}</button>`).join('')}</div>`).join('')}<div style="display:flex;gap:6px;margin-top:6px;"><button class="btn" id="we" style="flex:1;">ثبت</button><button class="btn sec" id="wd">حذف</button></div></div>`;
      if(dn)return;
      root.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(cur.length<5){cur+=b.dataset.k;SFX.click();dr();}});
      document.getElementById('wd').onclick=()=>{cur=cur.slice(0,-1);dr();};
      document.getElementById('we').onclick=()=>{if(cur.length!==5)return;gs.push(cur);if(cur===tgt){dn=true;SFX.win();onWin(25);showToast('آفرین!');}else if(gs.length===6){dn=true;showToast(`کلمه: ${tgt}`);}cur='';dr();};
    };
    dr();
  },

  breakout(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="brs">امتیاز: ۰</strong><span>پد را بکشید</span></div><canvas id="brc" width="300" height="330"></canvas></div>`;
    const cv=document.getElementById('brc'), ctx=cv.getContext('2d'); let px=115,bx=150,by=230,vx=3.1,vy=-3.3,sc=0,ok=true;
    const br=[]; for(let r=0;r<4;r++)for(let c=0;c<6;c++)br.push({x:c*48+8,y:r*22+24,w:42,h:15,ok:true,c:['#C2412D','#B8821D','#0F6B5D','#2563A6'][r]});
    const sx=cx=>{const r=cv.getBoundingClientRect();px=Math.max(0,Math.min(230,(cx-r.left)*(300/r.width)-35));};
    cv.onpointermove=e=>sx(e.clientX); cv.ontouchmove=e=>{e.preventDefault();sx(e.touches[0].clientX);};
    let raf; const loop=()=>{if(!ok)return;bx+=vx;by+=vy;if(bx<7||bx>293)vx=-vx;if(by<7)vy=-vy;if(by>296&&by<312&&bx>px&&bx<px+70){vy=-Math.abs(vy);SFX.click();}if(by>335){ok=false;SFX.bad();return;}br.forEach(b=>{if(b.ok&&bx>b.x&&bx<b.x+b.w&&by>b.y&&by<b.y+b.h){b.ok=false;vy=-vy;sc+=10;SFX.win();document.getElementById('brs').textContent=`امتیاز: ${toFa(sc)}`;}});ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--board-bg');ctx.fillRect(0,0,300,330);br.forEach(b=>{if(b.ok){ctx.fillStyle=b.c;ctx.fillRect(b.x,b.y,b.w,b.h);}});ctx.fillStyle='#171614';ctx.fillRect(px,304,70,10);ctx.fillStyle='#C2412D';ctx.beginPath();ctx.arc(bx,by,7,0,Math.PI*2);ctx.fill();if(br.every(b=>!b.ok)){ok=false;onWin(25);return;}raf=requestAnimationFrame(loop);};
    raf=requestAnimationFrame(loop); window.setCleanup(()=>{ok=false;cancelAnimationFrame(raf);});
  },

  flappy(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="fls">امتیاز: ۰</strong><span>لمس برای پرواز</span></div><canvas id="flc" width="300" height="340"></canvas></div>`;
    const cv=document.getElementById('flc'), ctx=cv.getContext('2d'); let y=155,vy=0,ps=[{x:320,h:105}],sc=0,ok=true;
    const fl=()=>{if(ok){vy=-5.4;SFX.click();}}; cv.onpointerdown=e=>{e.preventDefault();fl();}; window.bindKeys(k=>{if(k===' '||k==='ArrowUp')fl();});
    let raf; const loop=()=>{if(!ok)return;vy+=0.27;y+=vy;if(ps[ps.length-1].x<155)ps.push({x:320,h:55+Math.random()*140});ctx.fillStyle='#E4F0EE';ctx.fillRect(0,0,300,340);ps.forEach(p=>{p.x-=2.4;ctx.fillStyle='#0F6B5D';ctx.fillRect(p.x,0,44,p.h);ctx.fillRect(p.x,p.h+110,44,340);if(!p.pass&&p.x<60){p.pass=true;sc++;SFX.win();document.getElementById('fls').textContent=`امتیاز: ${toFa(sc)}`;if(sc%10===0)onWin(20);}if(p.x<82&&p.x+44>58&&(y-11<p.h||y+11>p.h+110))ok=false;});ps=ps.filter(p=>p.x>-50);if(y<0||y>335)ok=false;ctx.fillStyle='#B8821D';ctx.beginPath();ctx.arc(70,y,12,0,Math.PI*2);ctx.fill();if(!ok)SFX.bad();else raf=requestAnimationFrame(loop);};
    raf=requestAnimationFrame(loop); window.setCleanup(()=>{ok=false;cancelAnimationFrame(raf);});
  },

  dino(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="dns">امتیاز: ۰</strong><span>لمس برای پرش</span></div><canvas id="dnc" width="320" height="190"></canvas></div>`;
    const cv=document.getElementById('dnc'), ctx=cv.getContext('2d'); let y=130,vy=0,ob=[{x:340,w:18,h:30}],sc=0,ok=true;
    const jp=()=>{if(y>=129&&ok){vy=-9.4;SFX.click();}}; cv.onpointerdown=e=>{e.preventDefault();jp();}; window.bindKeys(k=>{if(k===' '||k==='ArrowUp')jp();});
    let raf; const loop=()=>{if(!ok)return;vy+=0.55;y=Math.min(130,y+vy);sc+=0.2;if(ob[ob.length-1].x<170)ob.push({x:340+Math.random()*80,w:18,h:25+Math.random()*16});ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--board-bg');ctx.fillRect(0,0,320,190);ctx.fillStyle='#C7C1B5';ctx.fillRect(0,160,320,30);ctx.fillStyle='#0F6B5D';ctx.fillRect(40,y,24,30);ob.forEach(o=>{o.x-=4.2;ctx.fillStyle='#C2412D';ctx.fillRect(o.x,160-o.h,o.w,o.h);if(o.x<62&&o.x+o.w>42&&y+28>160-o.h){ok=false;SFX.bad();}});ob=ob.filter(o=>o.x>-30);document.getElementById('dns').textContent=`امتیاز: ${toFa(Math.floor(sc))}`;if(Math.floor(sc)===100)onWin(20);if(ok)raf=requestAnimationFrame(loop);};
    raf=requestAnimationFrame(loop); window.setCleanup(()=>{ok=false;cancelAnimationFrame(raf);});
  },

  shooter(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="shs">امتیاز: ۰</strong><span>حرکت سفینه</span></div><canvas id="shc" width="280" height="320"></canvas></div>`;
    const cv=document.getElementById('shc'), ctx=cv.getContext('2d'); let px=140,bl=[],en=[],sc=0,ok=true,tk=0;
    const sx=cx=>{const r=cv.getBoundingClientRect();px=Math.max(16,Math.min(264,(cx-r.left)*(280/r.width)));};
    cv.onpointermove=e=>sx(e.clientX); cv.ontouchmove=e=>{e.preventDefault();sx(e.touches[0].clientX);};
    let raf; const loop=()=>{if(!ok)return;tk++;if(tk%14===0)bl.push({x:px,y:280});if(tk%32===0)en.push({x:20+Math.random()*240,y:-15});bl.forEach(b=>b.y-=6);bl=bl.filter(b=>b.y>-10);en.forEach(e=>e.y+=2.2);ctx.fillStyle='#1B1A18';ctx.fillRect(0,0,280,320);ctx.fillStyle='#0F6B5D';ctx.fillRect(px-14,285,28,16);ctx.fillStyle='#E5B248';bl.forEach(b=>ctx.fillRect(b.x-2,b.y,4,10));en=en.filter(e=>{const hi=bl.findIndex(b=>Math.hypot(b.x-e.x,b.y-e.y)<16);if(hi>=0){bl.splice(hi,1);sc+=10;SFX.win();document.getElementById('shs').textContent=`امتیاز: ${toFa(sc)}`;if(sc%100===0)onWin(20);return false;}if(e.y>305){ok=false;SFX.bad();return false;}ctx.fillStyle='#C2412D';ctx.fillRect(e.x-12,e.y-10,24,20);return true;});if(ok)raf=requestAnimationFrame(loop);};
    raf=requestAnimationFrame(loop); window.setCleanup(()=>{ok=false;cancelAnimationFrame(raf);});
  },

  memory(root, lvl, onWin) {
    const syms=['انار','سماور','قالی','تار','سنگک','چای','ستاره','دماوند']; let is2=false, c=[...syms,...syms].sort(()=>Math.random()-0.5), op=[], dn=[], mv=0, tr=1, s1=0, s2=0;
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="mode-bar"><div class="segmented" id="mmm"><button class="seg-btn ${!is2?'active':''}" data-m="0">تک‌نفره</button><button class="seg-btn ${is2?'active':''}" data-m="1">دو نفره</button></div><strong>${is2?`${toFa(s1)} - ${toFa(s2)}`:`حرکت: ${toFa(mv)}`}</strong></div><div class="tile-grid" style="grid-template-columns:repeat(4,1fr);">${c.map((x,i)=>`<div class="tile ${dn.includes(i)?'ok':''}" data-i="${i}" style="height:60px;line-height:40px;font-size:12.5px;">${op.includes(i)||dn.includes(i)?x:'؟'}</div>`).join('')}</div></div>`;
      root.querySelectorAll('#mmm .seg-btn').forEach(b=>b.onclick=()=>{is2=b.dataset.m==='1';c=[...syms,...syms].sort(()=>Math.random()-0.5);op=[];dn=[];mv=0;tr=1;s1=0;s2=0;dr();});
      root.querySelectorAll('.tile').forEach(t=>t.onclick=()=>{const i=+t.dataset.i;if(op.includes(i)||dn.includes(i)||op.length===2)return;op.push(i);SFX.click();dr();if(op.length===2){mv++;const[a,b]=op;if(c[a]===c[b]){dn.push(a,b);op=[];SFX.win();if(is2){if(tr===1)s1++;else s2++;}if(dn.length===c.length)onWin(20);dr();}else setTimeout(()=>{op=[];if(is2)tr=tr===1?2:1;dr();},550);}});
    };
    dr();
  },

  // ========== 6 ULTIMATE SKIN EXCLUSIVE OFFLINE GAMES ==========
  u_puzzle15(root, lvl, onWin) {
    let tiles = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0], moves = 0;
    for (let k=0;k<80;k++) { const z=tiles.indexOf(0), nb=[z-1,z+1,z-4,z+4].filter(n=>n>=0&&n<16&&Math.abs((n%4)-(z%4))+Math.abs(Math.floor(n/4)-Math.floor(z/4))===1); const p=nb[Math.floor(Math.random()*nb.length)]; [tiles[z],tiles[p]]=[tiles[p],tiles[z]]; }
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>پازل ۱۵ (ویژه پوسته نهایی)</span><strong>حرکت: ${toFa(moves)}</strong></div><div class="tile-grid" style="grid-template-columns:repeat(4,1fr);direction:ltr;">${tiles.map((v,i)=>`<div class="tile" data-i="${i}" style="height:64px;line-height:42px;font-size:20px;${v===0?'visibility:hidden;':''}">${toFa(v)}</div>`).join('')}</div></div>`;
      root.querySelectorAll('.tile').forEach(el=>el.onclick=()=>{
        const i=+el.dataset.i, z=tiles.indexOf(0);
        if (Math.abs((i%4)-(z%4))+Math.abs(Math.floor(i/4)-Math.floor(z/4))===1) {
          [tiles[i],tiles[z]]=[tiles[z],tiles[i]]; moves++; SFX.click();
          if (tiles.slice(0,15).every((v,idx)=>v===idx+1)) { SFX.win(); onWin(60); showToast('پازل ۱۵ حل شد! +۶۰ سکه'); }
          dr();
        }
      });
    };
    dr();
  },

  u_simon(root, lvl, onWin) {
    const COLS = ['#0F6B5D','#C2412D','#D49B1A','#2563A6'];
    let seq = [], userIdx = 0, locked = true;
    const playSeq = () => {
      locked = true; seq.push(Math.floor(Math.random()*4)); userIdx = 0;
      document.getElementById('sm-lv').textContent = `مرحله: ${toFa(seq.length)}`;
      seq.forEach((c, idx) => setTimeout(() => {
        const el = document.getElementById(`sm-${c}`);
        if (el) { el.style.opacity='1'; el.style.transform='scale(0.95)'; SFX.note(300+c*110); setTimeout(()=>{el.style.opacity='0.78';el.style.transform='';},320); }
        if (idx === seq.length - 1) setTimeout(() => { locked = false; }, 380);
      }, (idx+1)*520));
    };
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="sm-lv">مرحله: ۱</strong><span>الگوی رنگ را تکرار کن</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:260px;margin:14px auto;">${COLS.map((c,i)=>`<div id="sm-${i}" data-c="${i}" style="height:105px;border-radius:14px;background:${c};opacity:0.78;cursor:pointer;transition:transform .1s,opacity .1s;"></div>`).join('')}</div></div>`;
    root.querySelectorAll('[data-c]').forEach(el=>el.onclick=()=>{
      if (locked) return; const c=+el.dataset.c; SFX.note(300+c*110);
      if (c === seq[userIdx]) { userIdx++; if (userIdx === seq.length) { SFX.win(); onWin(20); setTimeout(playSeq, 600); } }
      else { SFX.bad(); showToast(`پایان! تا مرحله ${toFa(seq.length)} رفتی`); seq=[]; setTimeout(playSeq, 900); }
    });
    setTimeout(playSeq, 400);
  },

  u_hanoi(root, lvl, onWin) {
    let pegs = [[4,3,2,1],[],[]], sel = null, moves = 0;
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>برج هانوی</span><strong>حرکت: ${toFa(moves)}</strong></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;height:180px;align-items:end;padding:10px;background:var(--bg);border-radius:12px;">${pegs.map((pg,pi)=>`<div data-p="${pi}" style="height:100%;display:flex;flex-direction:column-reverse;align-items:center;gap:5px;padding-bottom:6px;border-bottom:4px solid ${sel===pi?'var(--gold)':'var(--ink)'};cursor:pointer;">${pg.map(d=>`<div style="width:${d*22+16}%;height:22px;border-radius:6px;background:${['','#0F6B5D','#2563A6','#B8821D','#C2412D'][d]};"></div>`).join('')}</div>`).join('')}</div></div>`;
      root.querySelectorAll('[data-p]').forEach(el=>el.onclick=()=>{
        const p=+el.dataset.p;
        if (sel===null) { if (pegs[p].length) { sel=p; SFX.click(); dr(); } }
        else {
          if (sel!==p) {
            const top=pegs[sel][pegs[sel].length-1], dest=pegs[p][pegs[p].length-1]||99;
            if (top < dest) { pegs[p].push(pegs[sel].pop()); moves++; SFX.click(); if (pegs[2].length===4) { SFX.win(); onWin(50); showToast('برج هانوی کامل شد! +۵۰ سکه'); } }
            else SFX.bad();
          }
          sel=null; dr();
        }
      });
    };
    dr();
  },

  u_archery(root, lvl, onWin) {
    root.innerHTML=`<div class="panel"><div class="hud"><strong id="ar-s">امتیاز: ۰</strong><span id="ar-a">تیرها: ۱۰</span></div><canvas id="ar-cv" width="300" height="240"></canvas><button class="btn" id="ar-sh" style="width:100%;margin-top:10px;">پرتاب تیر</button></div>`;
    const cv=document.getElementById('ar-cv'), ctx=cv.getContext('2d'); let tx=150, dir=3.4, arrows=10, sc=0, ok=true;
    let raf; const loop=()=>{if(!ok)return;tx+=dir;if(tx<35||tx>265)dir=-dir;ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--board-bg');ctx.fillRect(0,0,300,240);[36,24,12].forEach((r,i)=>{ctx.beginPath();ctx.arc(tx,85,r,0,Math.PI*2);ctx.fillStyle=['#C2412D','#fff','#D49B1A'][i];ctx.fill();});ctx.fillStyle='#171614';ctx.fillRect(148,195,4,35);raf=requestAnimationFrame(loop);};
    raf=requestAnimationFrame(loop); window.setCleanup(()=>{ok=false;cancelAnimationFrame(raf);});
    document.getElementById('ar-sh').onclick=()=>{
      if(arrows<=0)return; arrows--; const d=Math.abs(tx-150);
      const pts=d<12?30:(d<25?15:(d<38?5:0)); sc+=pts;
      if(pts>=15)SFX.win();else SFX.bad();
      document.getElementById('ar-s').textContent=`امتیاز: ${toFa(sc)}`;
      document.getElementById('ar-a').textContent=`تیرها: ${toFa(arrows)}`;
      if(arrows===0){ok=false;if(sc>=120)onWin(40);showToast(`امتیاز نهایی تیراندازی: ${toFa(sc)}`);}
    };
  },

  u_lights(root, lvl, onWin) {
    let g = Array.from({length:25},()=>Math.random()<0.45);
    const tog=i=>{[i,i-5,i+5,i%5>0?i-1:-1,i%5<4?i+1:-1].forEach(k=>{if(k>=0&&k<25)g[k]=!g[k];});};
    const dr=()=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>خاموش کردن چراغ‌ها</span><strong>همه را خاموش کن</strong></div><div class="tile-grid" style="grid-template-columns:repeat(5,1fr);">${g.map((v,i)=>`<div class="tile ${v?'warn':''}" data-i="${i}" style="height:50px;"></div>`).join('')}</div></div>`;
      root.querySelectorAll('.tile').forEach(e=>e.onclick=()=>{tog(+e.dataset.i);SFX.click();if(g.every(x=>!x)){SFX.win();onWin(50);showToast('همه چراغ‌ها خاموش شد! +۵۰ سکه');}dr();});
    };
    dr();
  },

  u_reaction(root, lvl, onWin) {
    let st='idle', t0=0, best=9999, tmr=null; window.setCleanup(()=>clearTimeout(tmr));
    const dr=(msg='برای شروع لمس کن', cls='')=>{
      root.innerHTML=`<div class="panel"><div class="hud"><span>تست سرعت پرو</span><strong>بهترین: ${best<9999?toFa(best)+' ms':'—'}</strong></div><div id="ur-b" class="tile ${cls}" style="height:170px;display:flex;align-items:center;justify-content:center;font-size:20px;">${msg}</div></div>`;
      document.getElementById('ur-b').onpointerdown=()=>{
        if(st==='idle'){st='wait';dr('صبر کن سبز بشه...','bad');tmr=setTimeout(()=>{st='go';t0=performance.now();SFX.win();dr('الان بزن!!','ok');},1200+Math.random()*2500);}
        else if(st==='wait'){clearTimeout(tmr);st='idle';SFX.bad();dr('زود زدی! دوباره لمس کن');}
        else if(st==='go'){const ms=Math.round(performance.now()-t0);st='idle';if(ms<best)best=ms;if(ms<280)onWin(25);dr(`${toFa(ms)} میلی‌ثانیه — دوباره لمس کن`);}
      };
    };
    dr();
  }
};