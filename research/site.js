/* Shared behavior for the four academic pages. No dependencies or remote requests. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = selector => document.querySelector(selector);
  const save = (name,value) => {try {localStorage.setItem(name,value)} catch (_) {}};
  const label = (el,text) => {el.title = text; el.setAttribute('aria-label',text)};
  const isDark = () => root.dataset.theme === 'dark';
  const menu = $('#menu'), nav = $('#nav'), theme = $('#theme');

  function setMenu(open) {
    nav.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
    label(menu,open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click',event => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if(open && !event.detail) nav.querySelector('a').focus();
  });
  document.addEventListener('click',event => {
    if(nav.classList.contains('open') && !event.composedPath().includes(menu)) setMenu(false);
  });
  document.addEventListener('keydown',event => {
    if(event.key === 'Escape' && nav.classList.contains('open')) {setMenu(false); menu.focus()}
  });
  nav.closest('header').addEventListener('focusout',event => {
    if(event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))setMenu(false);
  });
  const topics = $('#research');
  if (topics) {
    const homeLink = nav.querySelector('[aria-current]');
    const researchLink = nav.querySelector('[href$="#research"]');
    const updateSection = () => {
      const box = topics.getBoundingClientRect();
      const current = box.top < innerHeight*.3 && box.bottom > innerHeight*.3;
      (current ? homeLink : researchLink).removeAttribute('aria-current');
      (current ? researchLink : homeLink).setAttribute('aria-current', current ? 'location' : 'page');
    };
    const observer = new IntersectionObserver(updateSection, {rootMargin:'-29% 0px -69% 0px'});
    observer.observe(topics);
    if (location.hash === '#research') requestAnimationFrame(updateSection);
  }

  for (const modal of document.querySelectorAll('dialog')) {
    modal.querySelector('.dismiss').addEventListener('click',()=>modal.close());
    modal.addEventListener('click',event=>{
      if (event.target !== modal) return;
      const box = modal.getBoundingClientRect();
      if(event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom)modal.close();
    });
  }

  const papers = [...document.querySelectorAll('.publication')];
  const query = $('#query'), subject = $('#subject'), year = $('#year');
  const normalize = str => str.toLowerCase().replace(/[-‐‑–—]/g,' ').replace(/γ/g,'gamma').replace(/\s+/g,' ').trim();
  if (query) {
    const index = papers.map(p=>normalize(p.textContent + ' ' + p.dataset.venue));
    const clear = $('#clear-filters');
    const filter = () => {
      const search = normalize(query.value).split(' ');
      let matches = 0;
      papers.forEach((p,i)=>{
        p.hidden = !search.every(word=>index[i].includes(word))
          || !p.dataset.topics.includes(subject.value) || !p.dataset.venue.includes(year.value);
        if(!p.hidden)matches++;
      });
      $('#matches').textContent = matches ? (matches + (matches === 1 ? ' paper' : ' papers')) : 'No matching papers.';
      clear.hidden = !(query.value || subject.value || year.value);
    };
    query.addEventListener('input',filter);
    for(const select of [subject,year])select.addEventListener('change',filter);
    clear.addEventListener('click',()=>{query.value=subject.value=year.value='';filter();query.focus()});
    window.addEventListener('pageshow',filter);
    filter();
  }
  const citation = $('#cite-modal'), reference = $('#reference'), copied = $('#copied');
  for (const paper of papers) {
    paper.querySelector('.cite').addEventListener('click',()=>{
      const authors = paper.querySelector('.authors').textContent;
      const title = paper.querySelector('h3').textContent;
      const venue = paper.dataset.venue === 'Under review' ? 'Manuscript under review' : paper.dataset.venue;
      const url = paper.querySelector('h3 a')?.href;
      reference.textContent = authors + '. “' + title + '.” ' + venue + '.' + (url ? ' ' + url : '');
      copied.textContent = '';
      citation.showModal();
    });
  }
  $('#copy').addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(reference.textContent);
      copied.textContent='Citation copied.';
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(reference);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      let success=false;
      try {success=document.execCommand('copy')} catch (_) {}
      copied.textContent=success ? 'Citation copied.' : 'Text selected. Use Copy on your device.';
    }
  });

  /* The proximity graph lives behind the entire page. A second, transparent
     canvas plots a family of curves through the introduction. Both share a
     single clock and passive pointer tracking. */
  const back = $('#network'), wave = $('.waves');
  const ctx = back.getContext('2d'), art = wave.getContext('2d');
  let width=0, height=0, heroHeight=0, heroWidth=0, ratio=1, nodes=[], reach=165;
  let frame=0, last=0, clock=0, dirty=true, scrolled=true, bannerTop=0, colors;
  let heroVisible=true;
  const home = document.body.classList.contains('home');
  const point = {x:0,y:0,on:false,alpha:0,activeUntil:0};
  const clamp = (t,a,b) => Math.min(b,Math.max(a,t));
  const gauss = x => Math.exp(-x*x);
  const tau = Math.PI*2;
  function resizeCanvas(el,g,w,h) {
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
    if (el.width!==cw || el.height!==ch) {
      el.width=cw; el.height=ch;
      g.setTransform(ratio,0,0,ratio,0,0);
    }
  }
  function fit() {
    const w = back.clientWidth, h = back.clientHeight;
    if (!w || !h) return;
    ratio=Math.min(devicePixelRatio||1,w<740 ? 2 : 1.65);
    heroWidth=wave.clientWidth; heroHeight=wave.clientHeight;
    resizeCanvas(wave,art,heroWidth,heroHeight);
    resizeCanvas(back,ctx,w,h);
    if(w!==width || h!==height){
      const n=clamp(Math.round(w*h/(w<750 ? 8200 : 12100)),23,166);
      for(const p of nodes){p.x*=w/width;p.y*=h/height}
      nodes.length=Math.min(n,nodes.length);
      reach=clamp(w*.145,105,176);
      width=w;height=h;
      while(nodes.length<n) {
        const k=nodes.length, ang=Math.random()*tau;
        let x = Math.random()*w;
        if(k%5===0) x = k%10 ? x*.13 : w-x*.13;
        if(k%6===1) x = w*.56+x*.44;
        const v=6+Math.random()*8;
        nodes.push({x,y:Math.random()*h,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v,
          size:1.45+Math.random()*1.75,phase:ang});
      }
    }
    scrolled=true;
  }
  function setColors() {
    colors = isDark() ? ['#94bdff','#75d9ec','#839fe8','#81a3ff','#62ddcc'] :
      ['#2757da','#279ac7','#547bd7','#4662dd','#2287a6'];
    label(theme, isDark() ? 'Switch to light theme' : 'Switch to dark theme');
  }
  function segment(g,a,b,hue,alpha,weight) {
    if(alpha<.008)return;
    g.strokeStyle=hue;g.globalAlpha=Math.min(1,alpha);g.lineWidth=weight;
    g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
  }
  function circle(g,x,y,r,hue,opacity){
    g.fillStyle=hue;g.globalAlpha=Math.min(1,opacity);
    g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  function network(dt) {
    ctx.clearRect(0,0,width,height);
    const margin=Math.max((width-1160)/2,width*.047);
    for(const p of nodes) {
      p.x+=dt*p.vx;p.y+=dt*p.vy;
      if(p.x<0 || p.x>width){p.x=clamp(p.x,0,width);p.vx*=-1}
      if(p.y<0 || p.y>height){p.y=clamp(p.y,0,height);p.vy*=-1}
      const outside=clamp((margin+65-Math.min(p.x,width-p.x))/92,0,1);
      const inHero=p.y>bannerTop && p.y<bannerTop+heroHeight;
      const heroStrength=width<761 ? (p.y-bannerTop<255 ? .82 : .17) :
        clamp((p.x/width-.39)*4,.14,1);
      p.weight=Math.max(.14+.68*outside, inHero ? heroStrength : .12);
      const d=point.alpha ? Math.hypot(p.x-point.x,p.y-point.y) : Infinity;
      p.hot=point.alpha*clamp(1-d/(reach*1.12),0,1);
    }
    const squared=reach*reach;
    for(let i=0;i<nodes.length;i++){
      const p=nodes[i];
      for(let j=i+1;j<nodes.length;j++){
        const q=nodes[j];
        const dx=p.x-q.x,dy=p.y-q.y,d2=dx*dx+dy*dy;
        if(d2>=squared)continue;
        const a=(1-Math.sqrt(d2)/reach)*(p.weight+q.weight)*.22;
        segment(ctx,p,q,colors[2],a,.95);
      }
      if(p.hot)segment(ctx,p,point,colors[0],p.hot*.63,1.18);
    }
    for(const [i,p] of nodes.entries()){
      const r=p.size*(1+.1*Math.sin(clock*.68+p.phase)+p.hot*.38);
      if(p.hot>.1)circle(ctx,p.x,p.y,r*2.55,colors[1],p.hot*.14);
      circle(ctx,p.x,p.y,r,colors[i%4===0 ? 1:0],p.weight*.59+p.hot*.5);
    }
    if(point.alpha)circle(ctx,point.x,point.y,3,colors[0],point.alpha*.77);
    ctx.globalAlpha=1;
  }

  function surface(){
    if(!heroVisible)return;
    const w=heroWidth,h=heroHeight;
    if(!w||!h)return;
    art.clearRect(0,0,w,h);
    const compact=w<=760, t=clock*.35;
    const span=Math.min(w,1320);
    const u=compact? w*.50 : w/2 + span*.255;
    const base=compact && home ? clamp(w*.51,235,286) : h;
    const spread=compact ? w*.79 : span*.48;
    const x0=Math.max(0,u-1.36*spread),x1=Math.min(w,u+1.42*spread);
    const cols=compact?56:106,rows=compact?22:35;
    const gradient=art.createLinearGradient(x0,0,x1,0);
    gradient.addColorStop(0,compact?colors[0]+'cc':colors[0]+'00');
    gradient.addColorStop(.17,colors[0]+'42');
    gradient.addColorStop(.45,colors[3]+'da');
    gradient.addColorStop(.65,colors[1]);
    gradient.addColorStop(.83,colors[3]);
    gradient.addColorStop(1,x1===w?colors[0]:colors[0]+'00');
    const here=point.alpha*clamp(1-Math.abs(point.y-bannerTop-base*.64)/base,0,1);
    const bands=[];
    for(let i=0;i<=cols;i++){
      const x=x0+(x1-x0)*i/cols,s=(x-u)/spread;
      const envelope=gauss((s+.56)*3.5);
      const fall=gauss((s-.58)*3.2);
      const height=.895-.27*envelope-.46*fall+.065*Math.sin(7*s+t)
          +(compact?-.06:0);
      const bend=here*gauss((x-point.x)/115)*.115*((point.y-bannerTop)/base-height);
      bands.push([x,base*(height+bend),base*(.175*Math.sin(5.8*s-.7+.35*Math.sin(t))),s]);
    }
    const slope=Math.sin(t*.6)*.32;
    function yAt(i,r) {
      const [,mid,amplitude,s]=bands[i];
      return mid + amplitude*r + base*.078*Math.cos(r*2+3.6*s+slope);
    }
    art.strokeStyle=gradient;
    for(let j=0;j<=rows;j++){
      const r=2*j/rows-1;
      art.lineWidth=j%7===0?1.04:.73;
      art.globalAlpha=(home ? .32:.23)*(1-.4*Math.abs(r));
      art.beginPath();
      for(let i=0;i<=cols;i++)art.lineTo(bands[i][0],yAt(i,r));
      art.stroke();
    }
    // Thin transverse lines show curvature and turn the family into a grid.
    art.lineWidth=.7;art.globalAlpha=home ? .18:.12;
    for(let i=0;i<=cols;i+=2) {
      art.beginPath();
      for(let j=0;j<=rows;j+=2){
        const r=2*j/rows-1;art.lineTo(bands[i][0],yAt(i,r));
      }
      art.stroke();
    }
    for(let i=compact?2:22;i<cols;i+=7){
      const j=(i*13)%rows;
      const x=bands[i][0],y=yAt(i,j*2/rows-1);
      circle(art,x,y,2.4,colors[i%2],i<cols*.24 ? .21:.64);
    }
    art.globalAlpha=1;
  }
  function schedule() {
    if(!frame && !document.hidden)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(document.hidden)return;
    const rate=now<point.activeUntil ? 60:30;
    if(!dirty && !scrolled && last && now-last<1000/rate-1){schedule();return}
    const dt=!last?0:Math.min((now-last)/1000,.08);
    last=now;clock+=dt;
    if(dirty){fit();dirty=false}
    if(scrolled){
      bannerTop=wave.getBoundingClientRect().top;
      heroVisible=bannerTop+heroHeight>=0 && bannerTop<=height;scrolled=false;
    }
    point.alpha=clamp(point.alpha+(point.on?7:-2.75)*dt,0,1);
    network(dt);surface();
    schedule();
  }
  theme.addEventListener('click',()=>{
    root.dataset.theme=isDark()?'light':'dark';
    save('academic-site-theme',root.dataset.theme);
    setColors();if(ctx&&art)schedule();
  });
  setColors();
  if(!ctx || !art)return;
  schedule();
  const pointer = e=>{
    if(!e.isPrimary)return;
    point.on=!e.target.closest?.('.mast,dialog');
    if(!point.on)return;
    point.x=e.clientX;point.y=e.clientY;
    point.activeUntil=performance.now()+180;
    if(e.type==='pointerdown' && e.pointerType==='touch')point.alpha=1;
  };
  const leave=()=>{point.on=false};
  const passive={passive:true};
  window.addEventListener('pointermove',pointer,passive);
  window.addEventListener('pointerdown',pointer,passive);
  window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()},passive);
  window.addEventListener('pointercancel',leave,passive);
  root.addEventListener('pointerleave',leave,passive);
  window.addEventListener('blur',leave);
  const resize=()=>{dirty=true;schedule()};
  window.addEventListener('pageshow',resize);
  window.addEventListener('resize',resize,passive);
  window.addEventListener('scroll',()=>{scrolled=true;if(!paused)schedule()},passive);
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(resize);
    observer.observe(wave);observer.observe(back);
  }
  document.addEventListener('visibilitychange',()=>{
    leave();last=0;
    if(document.hidden){cancelAnimationFrame(frame);frame=0}
    else resize();
  });
})();
