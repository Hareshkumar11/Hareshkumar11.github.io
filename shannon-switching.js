(() => {
'use strict';
const $ = s => document.querySelector(s);
const boards = [
  ['Junction',[[66,48],[494,312],[280,48],[494,48],[66,180],[280,180],[494,180],[66,312],[280,312]],'AC AE AF BG BI CD CF CG DG EF EH EI FG GI HI'],
  ['Diamond',[[52,180],[508,180],[280,49],[280,311]],'AC AD CD BC BD'],
  ['Harbor',[[48,153],[512,180],[176,46],[384,46],[134,314],[382,314],[179,151],[356,179]],'AC AE AF BD BF CD CG CH DH EF FG FH GH'],
  ['Orbit',[[46,180],[510,201],[143,45],[280,45],[461,49],[143,315],[280,315],[417,315],[280,180]],'AC AF AI BD BE BH CD CI DE DI FG FI GH GI HI']
].map(([name,points,list])=>({name,points:Object.fromEntries(points.map((p,i)=>['ABCDEFGHI'[i],p])),edges:list.split(' ')}));
const short='short',cut='cut';
const names={short:'Short',cut:'Cut'};
const opposite=r=>r===short?cut:short;
let board, pending, starter, round, moves, firstWinner, selected, result;
const net=$('#circuit');
const coin=()=>crypto.getRandomValues(new Uint8Array(1))[0]&1?short:cut;
const turn=()=>moves.length%2?opposite(starter):starter;
const player=r=>(r===short)===(round===1)?1:2;
const edgeKey=(a,b)=>a<b?a+b:b+a;

function route(edges) {
  const visited=new Set(['A']), queue=[['A',[]]];
  for(const [v,path] of queue){
    for(const e of edges){
      if(!e.includes(v))continue;
      const w=e[0]===v?e[1]:e[0];
      if(visited.has(w))continue;
      const next=path.concat(e);
      if(w==='B')return {path:next,visited};
      visited.add(w);queue.push([w,next]);
    }
  }
  return {path:null,visited};
}
function evaluate(b,log) {
  const taken=new Map(log.map(m=>[m.edge,m.role]));
  const secured=route(b.edges.filter(e=>taken.get(e)===short));
  if(secured.path)return {winner:short,highlight:secured.path,taken};
  const open=route(b.edges.filter(e=>taken.get(e)!==cut));
  if(!open.path)return {winner:cut,highlight:b.edges.filter(([a,b])=>open.visited.has(a)!==open.visited.has(b)),taken};
  return {winner:null,highlight:[],taken};
}
function geometry(b,mini=false) {
  const wires=b.edges.map(e=>{
    const [x,y]=b.points[e[0]],[u,v]=b.points[e[1]];
    const line='x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'"';
    if(mini)return '<line '+line+' stroke="var(--sketch-line)" stroke-width="9"/>';
    return '<g data-edge="'+e+'"><line '+line+' class="wire"/><g class="mark" transform="translate('+(x+u)/2+' '+(y+v)/2+')"><circle r="15" fill="var(--paper)" stroke="var(--red)" stroke-width="2"/><path d="M-6 -6 6 6M-6 6 6 -6" stroke="var(--red)" stroke-width="4" stroke-linecap="round"/></g><line '+line+' class="pick"/></g>';
  });
  const nodes=Object.entries(b.points).map(([v,[x,y]])=>{
    const term=v==='A'||v==='B';
    if(mini)return '<circle cx="'+x+'" cy="'+y+'" r="22" fill="'+(term?'var(--blue)':'var(--muted)')+'"/>';
    return '<g data-node="'+v+'" class="point'+(term?' terminal':'')+'" transform="translate('+x+' '+y+')"><circle class="ring" r="34"/><circle class="dot" r="'+(term?27:22)+'"/><text y="8">'+v+'</text></g>';
  });
  return wires.concat(nodes).join('');
}
function startRound(){
  moves=[];selected=null;
  net.innerHTML=geometry(board);
  paint();
}
function newMatch(b){
  board=b;starter=coin();round=1;firstWinner=null;
  $('#boards span').textContent=board.name;
  $('#boards').setAttribute('aria-label','Choose board. Current board is '+board.name);
  startRound();
}
function enable(el,on,label){
  el.setAttribute('aria-label',label);
  el.setAttribute('role',on?'button':'img');
  el.setAttribute('tabindex',on?'0':'-1');
}
function paint(){
  result=evaluate(board,moves);
  const {winner,highlight,taken}=result;
  const active=winner||turn(),who=player(active);
  const score=p=>Number(firstWinner===p)+Number(!!winner&&who===p);
  for(const r of [short,cut]){
    const p=player(r);
    $('#'+r[0]+'p').textContent='Player '+p;
    $('#'+r[0]+'s').value=score(p);
    $('.side.'+r).classList.toggle('active',active===r);
  }
  for(const el of net.querySelectorAll('[data-edge]')){
    const e=el.dataset.edge,owner=taken.get(e),key=highlight.includes(e);
    el.setAttribute('class', (owner===short?'secured':owner===cut?'removed':winner?'':'free')+(key?' route':''));
    enable(el,!winner&&!owner,e.split('').join(' to ')+(owner===short?', protected':owner===cut?', removed':', free'));
    el.style.pointerEvents=winner||owner?'none':'';
    el.style.opacity=winner&&owner&&!key?'.38':'';
  }
  for(const el of net.querySelectorAll('[data-node]')){
    const v=el.dataset.node;enable(el,!winner,(v==='A'||v==='B'?'Terminal ':'Vertex ')+v);
    el.classList.toggle('chosen',selected===v);
    el.classList.toggle('separated',winner===cut&&'AB'.includes(v));
    if(!winner)el.setAttribute('aria-pressed',String(selected===v));
    else el.removeAttribute('aria-pressed');
  }
  const status=$('#now');
  status.className='live '+active;
  status.textContent=winner?'Player '+who+' wins the round':'Player '+who+' · '+(active===short?'Protect a line':'Cut a line');
  let note=selected?'From '+selected+', choose the other endpoint. Tap '+selected+' to cancel.':active===short?'Connect A to B with protected lines.':'Break every possible route from A to B.';
  if(winner){
    note=winner===short?'A and B are connected.':'A and B are disconnected.';
    if(round===2)status.textContent=firstWinner===who?'Player '+who+' wins the match 2–0':'Match drawn · 1–1';
    if(round===2)note='Player '+who+' wins round two. '+note;
  }
  $('#note').textContent=note;
  $('#advance').textContent=winner&&round===1?'Swap roles':'New match';
  $('#undo').disabled=!moves.length&&!selected;
  const last=moves[moves.length-1];
  $('#round').textContent='Round '+round+' of 2';
  $('#details').textContent=(last?names[last.role]+(last.role===short?' protected ':' removed ')+last.edge+'  ·  '+(board.edges.length-moves.length)+' free':round===1?'Coin toss · Player '+player(starter)+' starts':'Roles swapped · Player '+player(starter)+' starts');
}
function choose(e){
  if(result.winner||!board.edges.includes(e)||result.taken.has(e))return;
  moves.push({edge:e,role:turn()});selected=null;paint();
}
function pickVertex(v){
  if(result.winner)return;
  if(selected&&selected!==v){
    const e=edgeKey(selected,v);
    if(board.edges.includes(e)&&!result.taken.has(e)){choose(e);return}
    $('#note').textContent='No free line between '+selected+' and '+v+'. Choose another endpoint.';
    return;
  }
  selected=selected===v?null:v;paint();
}
function activate(target){
  if(result.winner)return;
  const el=target.closest('[data-edge],[data-node]');
  if(!el){selected=null;paint();return}
  if(el.dataset.node)pickVertex(el.dataset.node);
  else choose(el.dataset.edge);
}
net.addEventListener('click',e=>activate(e.target));
net.addEventListener('keydown',e=>{
  if(e.key==='Escape'){selected=null;paint()}
  if((e.key==='Enter'||e.key===' ')&&!e.repeat){
    e.preventDefault();activate(e.target);
    if(result.winner)$('#advance').focus();
    else if(e.target.tabIndex<0)net.querySelector('.free')?.focus();
  }
});
$('#undo').onclick=()=>{if(selected)selected=null;else moves.pop();paint()};


function chooseBoard(){
  pending=board;
  const options=$('#chooser .options');options.replaceChildren();
  for(const b of boards){
    const btn=document.createElement('button');btn.className='secondary';
    btn.innerHTML='<svg viewBox="0 0 560 360" aria-hidden="true">'+geometry(b,true)+'</svg>'+b.name+'<small>'+b.edges.length+' lines</small>';
    btn.setAttribute('aria-pressed',String(b===board));
    btn.onclick=()=>{pending=b;for(const item of options.children)item.setAttribute('aria-pressed',String(item===btn))};
    options.append(btn);
  }
  $('#warn').textContent=moves.length&&!(round===2&&result.winner)?'Starting a new match clears both scores and tosses the coin again.':'A new coin toss decides who starts.';
  $('#chooser').showModal();
}
$('#boards').onclick=chooseBoard;
$('#confirm').onclick=()=>{$('#chooser').close();newMatch(pending)};
$('#advance').onclick=()=>{
  if(round===1&&result.winner){firstWinner=player(result.winner);round=2;startRound()}
  else chooseBoard();
};
newMatch(boards[0]);
})();
