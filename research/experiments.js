/* Three small, self-contained teaching examples. The papers are related reading. */
(() => {
  'use strict';
  const modal = document.getElementById('experiment');
  const content = document.getElementById('experiment-content');
  const find = selector => content.querySelector(selector);

  function track(targets,rate) {
    // At round t use the current prediction, then observe a_t and update.
    let x = 0, loss = 0;
    const values = [];
    for (const a of targets) {
      values.push(x);
      loss += .5*(x-a)**2;
      x -= rate*(x-a);
    }
    return {values,loss};
  }

  function through(x,y,w,h) {
    function choose(n,k) {
      let count=1;
      for(let i=1;i<=k;i++)count=count*(n-i+1)/i;
      return Math.round(count);
    }
    const first = choose(x+y,x), second = choose(w+h-x-y,w-x);
    return {first,second,total:first*second};
  }

  function clique(adj) {
    // Only six vertices. Check all nonempty subsets exactly.
    let best=[];
    for(let mask=1;mask<1<<adj.length;mask++) {
      const vs=[];
      for(let i=0;i<adj.length;i++) if(mask & 1<<i)vs.push(i);
      if(vs.length>best.length && vs.every(a=>vs.every(b=>a===b||adj[a][b]))) best=vs;
    }
    return best;
  }
  function largestEigenvalue(adj) {
    // Jacobi rotations diagonalize the small, symmetric adjacency matrix.
    const A=adj.map(row=>row.slice()), n=A.length;
    for(let round=0;round<200;round++){
      let p=0,q=0,big=0;
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
        const v=Math.abs(A[i][j]);
        if(v>big){p=i;q=j;big=v}
      }
      if(big<1e-12)break;
      const theta=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]);
      const c=Math.cos(theta),s=Math.sin(theta);
      const a=A[p][p],b=A[p][q],d=A[q][q];
      for(let i=0;i<n;i++){
        if(i===p||i===q)continue;
        const x=A[i][p],y=A[i][q];
        A[i][p]=A[p][i]=c*x-s*y;
        A[i][q]=A[q][i]=s*x+c*y;
      }
      A[p][p]=c*c*a-2*c*s*b+s*s*d;
      A[q][q]=s*s*a+2*c*s*b+c*c*d;
      A[p][q]=A[q][p]=0;
    }
    return Math.max(...A.map((row,i)=>row[i]));
  }

  function optimization(){
    content.innerHTML = `
      <p>Each round, predict a number before the target is revealed. Move the slider to change how strongly the next prediction reacts to the last error.</p>
      <div class="plot">
        <div class="legend"><span>Prediction</span><span>Target</span></div>
        <svg class="tracking" role="img" viewBox="0 0 450 172" aria-label="Predictions and targets over twelve rounds"></svg>
      </div>
      <div class="rate-row"><label for="rate">Learning rate <em>η</em> = <output id="eta"></output></label><span>Total loss <strong id="loss"></strong></span></div>
      <input id="rate" type="range" min="0" max="1.6" value="0.55" step="0.05">
      <details><summary>How does the update work?</summary>
        <p>Start with x₁ = 0. After seeing target aₜ, pay the loss ½(xₜ − aₜ)². The next prediction is xₜ₊₁ = xₜ + η(aₜ − xₜ). At η = 1, the prediction is exactly the previous target.</p></details>`;
    const data=[1,1.7,2,1.8,.6,-.4,-1.2,-2,-1,.4,1.6,1.8];
    const slider=find('#rate');
    const x=i=>32+i*36.5,y=v=>78-v*26;
    function series(values,type) {
      const pts=values.map((v,i)=>x(i)+','+y(v));
      return '<g class="'+type+'"><polyline points="'+pts.join(' ')+'" stroke="currentColor" fill="none" stroke-width="2.7"/>'+
        values.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.9" fill="currentColor"/>').join('')+'</g>';
    }
    function update(){
      const eta=Number(slider.value);
      const {values,loss}=track(data,eta);
      find('#eta').textContent=eta.toFixed(2);
      find('#loss').textContent=loss.toFixed(2);
      const svg=find('.tracking');
      svg.innerHTML=[-2,0,2].map(v=>'<path stroke="var(--rule)" d="M29 '+y(v)+'h410"/><text x="12" y="'+(y(v)+5)+'">'+v+'</text>').join('')+
        data.map((v,i)=>'<text x="'+x(i)+'" y="159">'+(i+1)+'</text>').join('')+
        series(data,'target')+series(values,'predicted');
      svg.setAttribute('aria-label','Predictions by round: '+values.map(v=>v.toFixed(2)).join(', ')+'. Targets: '+data.join(', '));
      slider.setAttribute('aria-valuetext',eta.toFixed(2)+', total loss '+loss.toFixed(2));
    }
    slider.addEventListener('input',update);update();
  }

  function algorithms(){
    content.innerHTML=`
      <p>Start at A = (0, 0) and move only right or up to reach B = (6, 4). Select a point to count the paths that pass through it.</p>
      <div class="plot">
        <div class="path-board">
          <svg aria-hidden="true" viewBox="0 0 6 4" preserveAspectRatio="none">
            <path d="M0 0H6V4H0Z M1 0V4M2 0V4M3 0V4M4 0V4M5 0V4M0 1H6M0 2H6M0 3H6" fill="none" vector-effect="non-scaling-stroke" stroke="var(--rule)" stroke-width="1.7"/>
            <path id="route" fill="none" vector-effect="non-scaling-stroke" stroke="var(--hue)" stroke-width="3.5" stroke-linejoin="round"/>
          </svg>
          <div class="path-dots"></div>
        </div>
      </div>
      <p id="path-count" role="status"></p>
      <details><summary>Why multiply the counts?</summary>
        <p>Each path splits at the selected point. Any first part can be followed by any second part. A segment with r right steps and u up steps has (r + u)! / (r! u!) possible orders.</p></details>`;
    const grid=find('.path-dots');
    function update(x,y){
      const result=through(x,y,6,4);
      for(const node of grid.children)node.setAttribute('aria-pressed',String(node.dataset.pt===x+','+y));
      const points=[[0,4]];
      function walk(a,b,c,d) {
        const u=c-a,v=d-b;
        let i=0,j=0;
        while(i<u||j<v){
          if(i<u && (j===v || (i+1)*v<=(j+1)*u))i++;
          else j++;
          points.push([a+i,4-b-j]);
        }
      }
      walk(0,0,x,y);walk(x,y,6,4);
      find('#route').setAttribute('d','M'+points.join(' '));
      find('#path-count').innerHTML='<strong>'+result.first+' × '+result.second+' = '+result.total+(result.total===1?' path':' paths')+'</strong> through ('+x+', '+y+'). The line shows one such path.';
    }
    for(let y=4;y>=0;y--)for(let x=0;x<=6;x++){
      const b=document.createElement('button');
      b.type='button';b.dataset.pt=x+','+y;
      b.textContent=x+y===0?'A':x+y===10?'B':'';
      b.setAttribute('aria-label',(b.textContent?b.textContent+', ':'')+'Point '+x+', '+y);
      b.addEventListener('click',()=>update(x,y));grid.appendChild(b);
    }
    update(3,2);
  }

  function graphs(){
    const letters='ABCDEF', start=['AB','AC','BC','AD','BD','CE','EF','DF'];
    let edges=new Set(start),pending=null;
    content.innerHTML=`
      <p>Select two vertices to add or remove their edge. A clique is a set of vertices in which every pair is connected. The highlighted vertices show one maximum clique.</p>
      <div class="plot">
        <div class="clique-board">
          <svg viewBox="0 0 360 206" aria-hidden="true"></svg>
          <div class="graph-dots"></div>
        </div>
        <div class="graph-caption"><span id="action" role="status"></span><button class="reset" type="button">Reset</button></div>
      </div>
      <div class="clique-stats" role="status"></div>
      <details><summary>Where does the spectral bound come from?</summary>
        <p>Let A be the adjacency matrix. For the indicator vector v of a clique of size k, the Rayleigh quotient vᵀAv / vᵀv equals k − 1. It cannot exceed the largest eigenvalue of A. So the clique number satisfies ω(G) ≤ 1 + λₘₐₓ(A).</p></details>`;
    const coords=[[103,26],[257,26],[326,103],[103,180],[257,180],[34,103]];
    const nodes=find('.graph-dots');
    function update(message) {
      const adj=Array.from(letters,()=>Array(6).fill(0));
      for(const pair of edges) {
        const [a,b]=[...pair].map(v=>letters.indexOf(v));
        adj[a][b]=adj[b][a]=1;
      }
      const best=clique(adj);
      let paths='';
      for(let i=0;i<6;i++){
        const el=nodes.children[i];
        el.classList.toggle('best',best.includes(i));
        el.setAttribute('aria-pressed',String(pending===letters[i]));
        el.setAttribute('aria-label','Vertex '+letters[i]+(best.includes(i)?', in highlighted clique':'')+
          ', neighbors '+[...letters].filter((_,j)=>adj[i][j]).join(' '));
        for(let j=i+1;j<6;j++)if(adj[i][j]){
          paths+='<path class="'+(best.includes(i)&&best.includes(j)?'marked':'')+'" d="M'+coords[i]+'L'+coords[j]+'"/>';
        }
      }
      find('.clique-board svg').innerHTML=paths;
      find('#action').textContent=message;
      const bound=1+largestEigenvalue(adj);
      find('.clique-stats').innerHTML='<span>Maximum clique <b>'+best.map(i=>letters[i]).join(', ')+' ('+best.length+')</b></span><span>Spectral bound <b>1 + λₘₐₓ ≈ '+bound.toFixed(3)+'</b></span>';
    }
    function pick(v) {
      if(!pending){pending=v;update('Now select a second vertex.');return}
      if(pending===v){pending=null;update('Selection cleared.');return}
      const pair=[v,pending].sort().join('');
      const remove=edges.has(pair);
      if(remove)edges.delete(pair); else edges.add(pair);
      pending=null;update((remove?'Removed ':'Added ')+pair+'.');
    }
    for(const [i,v] of [...letters].entries()){
      const b=document.createElement('button');
      b.type='button';b.textContent=v;
      b.style.left=coords[i][0]/3.6+'%';b.style.top=coords[i][1]/2.06+'%';
      b.addEventListener('click',()=>pick(v));nodes.appendChild(b);
    }
    function initial(){pending=null;edges=new Set(start);update('Try joining C and D.')}
    find('.reset').addEventListener('click',initial);
    initial();
  }

  const examples={
    optimization:['Online optimization',optimization],
    algorithms:['Counting lattice paths',algorithms],
    graphs:['The clique number',graphs]
  };
  for (const button of document.querySelectorAll('[data-try]')) {
    button.addEventListener('click',()=>{
      const kind=button.dataset.try;
      const [title,render]=examples[kind];
      modal.className=kind;
      document.getElementById('experiment-title').textContent=title;
      const anchor=document.getElementById('read-'+kind).content.querySelector('a');
      const related=document.getElementById('related');
      related.href=anchor.href;related.textContent=anchor.textContent;
      render();modal.showModal();modal.scrollTop=0;
    });
  }
})();
