/* Shared by the academic pages only. Plain browser code, no build or CDN. */
(() => {
  'use strict';
  const filename = location.pathname.split('/').pop().toLowerCase().replace(/\.html?$/, '');
  if (!['', 'index', 'publications', 'achievements', 'workshops'].includes(filename)) return;
  const root = document.documentElement;
  const themeKey = 'academic-site-theme';
  const motionKey = 'academic-network-motion';
  const get = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Private browsing. */ } };
  if (get(themeKey) === 'dark') root.dataset.theme = 'dark';

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('academic-network.css',document.currentScript?.src || document.baseURI).href;
  const ready = () => {
    const bar = document.querySelector('.masthead__inner');
    const layout = document.querySelector('main.layout');
    const nav = bar?.querySelector('.nav-links');
    if (!bar || !layout || !nav || root.classList.contains('academic')) return;
    root.classList.add('academic');
    const $ = s => document.querySelector(s);
    const make = (tag, cls) => {
      const el = document.createElement(tag);
      el.className = cls;
      return el;
    };
    const icon = paths => '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
    const label = (el,text) => { el.setAttribute('aria-label',text); el.title=text; };
    const button = (cls,title,paths) => {
      const b = make('button',cls);
      b.type='button'; label(b,title); b.innerHTML=icon(paths);
      return b;
    };
    const home = filename === 'index' || filename === '';
    for(const a of nav.querySelectorAll('a')){
      const file = new URL(a.href).pathname.split('/').pop().replace(/\.html?$/, '');
      if ((home && (file === '' || file === 'index')) || file === filename) a.setAttribute('aria-current','page');
    }
    const brand = $('.site-title a');
    brand?.insertAdjacentHTML('afterbegin','<svg class="site-mark" aria-hidden="true" viewBox="0 0 36 36"><path d="M5 11 21 4 31 18 16 31 5 11 20 16 21 4M20 16 16 31M20 16 31 18" stroke="currentColor" fill="none" stroke-width="1.6"/><g fill="currentColor"><circle cx="5" cy="11" r="3.5"/><circle cx="21" cy="4" r="3.4"/><circle cx="16" cy="31" r="3.6"/></g><g fill="var(--sea)"><circle cx="31" cy="18" r="3.5"/><circle cx="20" cy="16" r="4.4"/></g></svg>');
    const tools = make('div','tools');
    const theme = button('theme-toggle','Switch theme','<path class="moon" d="M20.5 14a8.8 8.8 0 0 1-10.6-10.6A8.8 8.8 0 1 0 20.5 14Z"/><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>');
    const motion = button('motion','Pause background animation','');
    const menu = button('menu-button','Open navigation','');
    tools.append(motion,theme,menu);
    bar.append(tools);
    nav.id='academic-nav';
    menu.setAttribute('aria-controls',nav.id);
    function showMenu(open){
      nav.classList.toggle('is-open',open);
      menu.setAttribute('aria-expanded',String(open));
      menu.innerHTML=icon(open?'<path d="M5 5 19 19M5 19 19 5"/>':'<path d="M3 5h18M3 12h18M3 19h18"/>');
      label(menu,open?'Close navigation':'Open navigation');
    }
    showMenu(false);
    menu.onclick=e=>{
      const open=!nav.classList.contains('is-open');
      showMenu(open);
      if(open && !e.detail)nav.querySelector('a')?.focus();
    };
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && nav.classList.contains('is-open')){showMenu(false);menu.focus()}
    });
    document.addEventListener('click',e=>{if(nav.classList.contains('is-open')&&!e.composedPath().includes(menu))showMenu(false)});
    const links=$('.sidebar-links');
    if(links){
      const details=button('details-button','Profile details and contact links','<path d="m6 9 6 6 6-6"/>');
      details.querySelector('svg').setAttribute('width','15');
      details.prepend('Profile details');
      links.id='profile-links';details.setAttribute('aria-controls',links.id);
      details.setAttribute('aria-expanded','false');
      details.onclick=()=>details.setAttribute('aria-expanded',String(details.getAttribute('aria-expanded')!=='true'));
      links.before(details);
      for(const a of links.querySelectorAll('a')){
        let draw;
        if(a.hostname==='scholar.google.com') draw='<path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v6q6 5 12 0v-6m4-2v7"/>';
        else if(a.hostname.endsWith('linkedin.com')) draw='<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6m0-10v.5M12 17v-6m0 2a2.5 2.5 0 0 1 5 0v4"/>';
        else if(a.pathname.endsWith('.pdf')) draw='<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>';
        if(draw)a.insertAdjacentHTML('afterbegin',icon(draw));
      }
    }
    for(const block of document.querySelectorAll('.section-box'))if(block.querySelector('.item-header'))block.classList.add('timeline');
    const hero = $('.hero');
    const figure=make('span','graph-figure');
    figure.setAttribute('aria-hidden','true');
    let title=$('.page-title');
    if(hero && !title){
      title=make('h2','page-title');title.textContent='About me';
      const intro=make('div','intro-copy');
      intro.append(title,...Array.from(hero.childNodes));
      hero.append(intro);
    }
    const small=matchMedia('(max-width:650px)');
    function placeFigure(){(hero && !small.matches ? hero : title)?.append(figure)}
    placeFigure();
    small.addEventListener('change',placeFigure);
    const setThemeLabel=()=>label(theme,root.dataset.theme==='dark'?'Switch to light theme':'Switch to dark theme');
    setThemeLabel();
    theme.onclick=()=>{
      root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
      setThemeLabel();save(themeKey,root.dataset.theme);
    };

    const canvas=make('canvas','network-bg');
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    if(!ctx){motion.remove();figure.remove();return}
    document.body.prepend(canvas);
    const art=make('canvas','petersen');
    art.style.cssText='display:block;width:100%;height:100%;position:absolute;inset:0';
    figure.append(art);
    const pen=art.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let paused = reduced.matches || get(motionKey)==='pause';
    let dark = root.dataset.theme==='dark';
    const pointer={x:0,y:0,visible:false,alpha:0,activeUntil:0};
    let W=0,H=0,dpr=1,radius=140,particles=[],frame=0,previous=0,time=0;
    let figureRect=null,figureSize=0,layoutDirty=true,resizePending=true;
    const tint = () => dark?['#8ccaff','#5bdbc9','#8dbdea']:['#225f9b','#067f89','#317eb4'];
    const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
    const rand=(a,b)=>a+(b-a)*Math.random();
    function fit(c,g,w,h){
      c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
      g.setTransform(dpr,0,0,dpr,0,0);
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const ratio=Math.min(window.devicePixelRatio||1,w<720?2:1.65);
      if(!w||!h)return;
      if(W===w&&H===h&&dpr===ratio)return;
      const oldW=W,oldH=H;
      W=w;H=h;dpr=ratio;fit(canvas,ctx,W,H);
      radius=clamp(W*.134,104,170);
      const n=clamp(Math.round(W*H/(W<700?7800:11600)),24,160);
      if(oldW && Math.abs(W-oldW)<oldW*.25){
        for(const p of particles){p.x*=W/oldW;p.y*=H/oldH}
      }else particles=[];
      particles.length=Math.min(particles.length,n);
      while(particles.length<n){
        const k=particles.length, a=rand(0,Math.PI*2), v=rand(5,13);
        let x=rand(0,W);
        if(k%4===0)x=k%8===0?rand(0,W*.14):rand(W*.86,W);
        particles.push({x,y:rand(0,H),vx:v*Math.cos(a),vy:v*Math.sin(a),
          size:rand(1.4,3.25),hue:k%5===0?1:0,phase:rand(0,2*Math.PI)});
      }
    }
    function measure(){
      figureRect=figure.getBoundingClientRect();
      if(figureRect.width!==figureSize || art.width!==Math.round(figureSize*dpr)){
        figureSize=figureRect.width;
        if(figureSize)fit(art,pen,figureSize,figureSize);
      }
    }
    function edge(g,a,b,color,alpha,width){
      if(alpha<.006)return;
      g.lineWidth=width;g.strokeStyle=color;g.globalAlpha=Math.min(1,alpha);
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
    }
    function dot(g,p,r,color,alpha){
      g.globalAlpha=Math.min(alpha,1);g.fillStyle=color;
      g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2);g.fill();
    }
    // A ten-vertex, fifteen-edge Petersen graph. Its regular pentagon and
    // inner star move slowly while the incidence relation stays fixed.
    function drawFigure(colors){
      if(!figureSize || !figureRect || (!paused && (figureRect.bottom<0 || figureRect.top>H)))return;
      const s=figureSize, c=s/2;
      const local={x:pointer.x-figureRect.left,y:pointer.y-figureRect.top};
      const toMouse=Math.hypot(local.x-c,local.y-c);
      const nearby=pointer.alpha*clamp(1.5-toMouse/s,0,1);
      const tilt=.052*Math.sin(time*.37)+nearby*.12*(local.x-c)/s;
      pen.clearRect(0,0,s,s);
      const ring=(radius,angle)=>Array.from({length:5},(_,i)=>{
        const t=(i*2*Math.PI/5)-Math.PI/2+angle+tilt;
        return {x:c+Math.cos(t)*radius,y:s*.532+Math.sin(t)*radius};
      });
      const outer=ring(s*.452,0),inner=ring(s*(.213+.009*Math.sin(time*.72)),.1*Math.sin(time*.52));
      const weight=clamp(.009*s,1.05,1.85);
      for(let i=0;i<5;i++){
        edge(pen,outer[i],outer[(i+1)%5],colors[0],.66,weight);
        edge(pen,outer[i],inner[i],colors[0],.57,weight);
        edge(pen,inner[i],inner[(i+2)%5],colors[1],.83,weight);
      }
      for(const [k,points] of [outer,inner].entries()){
        for(const p of points){
          const d=Math.hypot(p.x-local.x,p.y-local.y);
          const hot=nearby*clamp(1-d/(s*.52),0,1);
          if(toMouse<c*.9)edge(pen,p,local,colors[1],hot*.71,1.2);
          const r=clamp(s*.027,2.65,5.6)*(1+hot*.44);
          dot(pen,p,1.9*r,colors[k],.085+.12*hot);
          dot(pen,p,r+1,dark?'#142638':'#ffffff',1);
          dot(pen,p,r,colors[k],.94);
        }
      }
      pen.globalAlpha=1;
    }
    function draw(dt){
      const colors=tint(), reach=radius*1.17;
      ctx.clearRect(0,0,W,H);
      const strength = dark?1.09:1;
      const smallScreen=W<=650;
      const sideSpace=Math.max((W-1160)/2,W*.054);
      for(const p of particles){
        p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.x<0 || p.x>W){p.vx*=-1;p.x=clamp(p.x,0,W)}
        if(p.y<0 || p.y>H){p.vy*=-1;p.y=clamp(p.y,0,H)}
        const outside=clamp((sideSpace+70-Math.min(p.x,W-p.x))/105,0,1);
        const soft = smallScreen ? .42 : .52;
        p.weight=soft+(1-soft)*outside;
        p.dist=pointer.alpha>0?Math.hypot(p.x-pointer.x,p.y-pointer.y):Infinity;
        p.hot=pointer.alpha*clamp(1-p.dist/reach,0,1);
      }
      const r2=radius*radius;
      for(let i=0;i<particles.length;i++){
        const p=particles[i];
        for(let j=i+1;j<particles.length;j++){
          const q=particles[j];
          const dx=p.x-q.x, dy=p.y-q.y;
          const d2=dx*dx+dy*dy;
          if(d2>=r2)continue;
          const link=1-Math.sqrt(d2)/radius;
          const opacity=.395*strength*link*(p.weight+q.weight)/2;
          edge(ctx,p,q,colors[2],opacity,.94);
        }
      }
      for(const p of particles){
        if(p.hot>0)edge(ctx,p,pointer,colors[1],p.hot*.85,1.3);
        const r=p.size*(.94+.075*Math.sin(time*.6+p.phase))*(1+.4*p.hot);
        if(p.hot>.15)dot(ctx,p,r*2.5,colors[1],p.hot*.14);
        dot(ctx,p,r,p.hot>.18?colors[1]:colors[p.hue],strength*.56*p.weight+p.hot*.45);
      }
      if(pointer.alpha>0){
        dot(ctx,pointer,7.2,colors[1],.095*pointer.alpha);
        dot(ctx,pointer,2.9,colors[1],.76*pointer.alpha);
      }
      ctx.globalAlpha=1;
      drawFigure(colors);
    }
    function schedule(){
      if(!frame&&!document.hidden)frame=requestAnimationFrame(tick);
    }
    function tick(now){
      frame=0;
      if(document.hidden)return;
      // Only redraw at full speed while someone is moving the pointer.
      const interval=now < pointer.activeUntil ? 1000/60 : 1000/30;
      if(!paused&&!layoutDirty&&!resizePending&&previous&&now-previous<interval-1){schedule();return}
      const dt=paused||!previous?0:Math.min(.065,(now-previous)/1000);
      previous=now; time+=dt;
      if(resizePending){resize();resizePending=false;layoutDirty=true}
      if(layoutDirty){measure();layoutDirty=false}
      pointer.alpha=paused?0:clamp(pointer.alpha+(pointer.visible?7:-2.8)*dt,0,1);
      draw(dt);
      if(!paused)schedule();
    }
    function setMotion(){
      const text=paused?'Play background animation':'Pause background animation';
      label(motion,text);
      motion.innerHTML=icon(paused?'<path d="m7 4 12 8-12 8Z" fill="currentColor" stroke-width="1.3"/>':'<path d="M8 5v14m8-14v14" stroke-width="3"/>');
      previous=0;pointer.visible=false;pointer.alpha=0;pointer.activeUntil=0;
      schedule();
    }
    motion.onclick=()=>{paused=!paused;save(motionKey,paused?'pause':'play');setMotion()};
    reduced.addEventListener('change',()=>{paused=reduced.matches||get(motionKey)==='pause';setMotion()});
    function point(e){
      if(paused || !e.isPrimary)return;
      pointer.visible=!e.target.closest?.('.masthead');
      if(!pointer.visible)return;
      pointer.x=e.clientX;pointer.y=e.clientY;
      pointer.activeUntil=performance.now()+160;
      // A quick tap may begin and end between frames. Let its edges fade out
      // even then, without intercepting the page's normal touch gestures.
      if(e.pointerType==='touch' && e.type==='pointerdown')pointer.alpha=1;
    }
    const leave=()=>{pointer.visible=false};
    const passive={passive:true};
    window.addEventListener('pointermove',point,passive);
    window.addEventListener('pointerdown',point,passive);
    window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()},passive);
    window.addEventListener('pointercancel',leave,passive);
    document.documentElement.addEventListener('pointerleave',leave,passive);
    window.addEventListener('blur',leave);
    document.addEventListener('visibilitychange',()=>{
      previous=0;leave();
      if(document.hidden){cancelAnimationFrame(frame);frame=0}
      else schedule();
    });
    window.addEventListener('pageshow',()=>{resizePending=true;schedule()});
    window.addEventListener('resize',()=>{resizePending=true;schedule()},passive);
    window.addEventListener('scroll',()=>{layoutDirty=true;if(!paused)schedule()},passive);
    if('ResizeObserver' in window){
      const observer=new ResizeObserver(()=>{layoutDirty=true;resizePending=true;schedule()});
      observer.observe(figure);observer.observe(layout);observer.observe(canvas);
    }
    new MutationObserver(()=>{dark=root.dataset.theme==='dark';layoutDirty=true;schedule()})
      .observe(root,{attributes:true,attributeFilter:['data-theme']});
    setMotion();
  };
  // Preserve navigation and the original theme control if a deployment
  // contains the script without its companion stylesheet.
  function start(){
    if(css.sheet){ready();return}
    const bar=document.querySelector('.masthead__inner');
    if(!bar)return;
    const toggle=document.createElement('button');toggle.type='button';toggle.className='theme-toggle';
    function update(){
      const night=root.dataset.theme==='dark';
      toggle.textContent=night?'☀':'☾';
      toggle.setAttribute('aria-label',night?'Switch to light theme':'Switch to dark theme');
    }
    toggle.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';save(themeKey,root.dataset.theme);update()};
    update();bar.append(toggle);
    css.addEventListener('load',()=>{toggle.remove();ready()},{once:true});
  }
  document.head.append(css);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
