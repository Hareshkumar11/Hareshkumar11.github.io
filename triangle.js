/* Avoid the Triangle. Each round is represented by its ordered list of edges. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const graph = $('#graph');
  const points = {A:[192,31], B:[331,111], C:[331,271], D:[192,351], E:[53,271], F:[53,111]};
  const letters = Object.keys(points);
  const edgeList = letters.flatMap((a,i) => letters.slice(i + 1).map(b => a+b));
  const edgeKey = (a,b) => [a,b].sort().join('');
  const spaced = e => [...e].join('–');
  const other = c => c === 'red' ? 'blue' : 'red';
  const name = c => c === 'red' ? 'Red' : 'Blue';
  const scores = {red:0, blue:0};
  let round = 1, moves = [], selected = null, winner = null, hover = null;
  const owner = i => (i + round) % 2 === 1 ? 'red' : 'blue';
  const turn = () => owner(moves.length);
  const note = (s) => { $('#feedback').textContent = s; };
  const nodeFor = v => $('#vertex-' + v);
  const lineFor = e => $('#line-' + e);
  const available = e => !moves.includes(e) && !winner;
  const pointString = v => points[v].join(',');

  $('#lines').innerHTML = edgeList.map(e => {
    const endpoints = 'x1="'+points[e[0]][0]+'" y1="'+points[e[0]][1]+'" x2="'+points[e[1]][0]+'" y2="'+points[e[1]][1]+'"';
    return '<g data-edge="'+e+'" id="line-'+e+'"><line class="outline" '+endpoints+'/><line class="wire" '+endpoints+'/><line class="hit" '+endpoints+'/></g>';
  }).join('');
  $('#vertices').innerHTML = letters.map(v =>
    '<g id="vertex-'+v+'" data-node="'+v+'" transform="translate('+pointString(v)+')" role="button" tabindex="0" aria-label="Vertex '+v+'"><circle r="29" class="ring"/><circle r="21.5" class="dot"/><text y="7">'+v+'</text></g>'
  ).join('');

  function select(v) {
    selected = v;
    for (const a of letters) {
      const el = nodeFor(a);
      el.classList.toggle('selected', v === a);
      el.setAttribute('aria-pressed',String(v === a));
      el.classList.toggle('connected', !!v && a !== v && available(edgeKey(a,v)));
    }
    if (!winner) note(v ? 'Choose a second point. Select ' + v + ' again to cancel.' : 'Select a free line or two endpoints.');
  }
  function finish(edge, mover) {
    const [a,b] = edge;
    const owns = e => moves.includes(e) && owner(moves.indexOf(e)) === mover;
    const thirds = letters.filter(v => v !== a && v !== b && owns(edgeKey(a,v)) && owns(edgeKey(b,v)));
    if (!thirds.length) return;
    winner = other(mover);
    scores[winner]++;
    for (const v of thirds) {
      const triangle = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      triangle.setAttribute('points',[a,b,v].map(pointString).join(' '));
      triangle.setAttribute('class','triangle-fill '+mover);
      $('#triangle-fills').append(triangle);
      for (const e of [edge,edgeKey(a,v),edgeKey(b,v)]) lineFor(e).classList.add('losing');
    }
    note(name(mover)+' completed '+thirds.map(v => [a,b,v].sort().join('–')).join(' and ')+'. '+name(winner)+' wins!');
  }
  function preview(edge) {
    if (hover) lineFor(hover).classList.remove('preview');
    hover = edge && available(edge) ? edge : null;
    if (hover) lineFor(hover).classList.add('preview');
  }
  function paint() {
    preview(null);
    select(null);
    const current = winner || turn();
    graph.setAttribute('class','graph '+current+(winner?' done':''));
    $('#turn').textContent = name(current) + (winner ? ' wins!' : '’s turn');
    $('#turn').className = 'turn ' + current;
    $('#counter').textContent = moves.length + ' / 15 edges';
    $('#round').textContent = 'Round ' + round;
    for (const c of ['red','blue']) {
      $('#'+c+'-score').textContent = scores[c];
      $('#team-'+c).classList.toggle('active',c === current);
    }
    for (const v of letters) {
      const el = nodeFor(v);
      el.setAttribute('aria-disabled',String(!!winner));
      el.setAttribute('tabindex',winner ? '-1' : '0');
    }
    for (const e of edgeList) {
      const el = lineFor(e), i = moves.indexOf(e);
      const color = i >= 0 ? owner(i) : 'free';
      el.setAttribute('class','edge ' + color + (el.classList.contains('losing') ? ' losing' : ''));
      el.setAttribute('role','img');
      el.setAttribute('aria-label',spaced(e) + (i >= 0 ? ' claimed by '+name(color) : ' free'));
    }
    // Put coloured lines above free ones to keep ownership clear at crossings.
    for (const e of moves) $('#lines').append(lineFor(e));
    const log = $('#log');
    log.replaceChildren();
    moves.forEach((e,i) => {
      const li = document.createElement('li');
      li.className = owner(i); li.textContent = spaced(e);
      li.setAttribute('aria-label',(i+1)+'. '+name(owner(i))+' '+spaced(e));
      log.append(li);
    });
    $('#last').textContent = moves.length ? name(owner(moves.length - 1)) + ' took ' + spaced(moves[moves.length - 1]) : 'No moves yet';
    $('#undo').disabled = !moves.length && !selected;
    $('#new-match').disabled = !moves.length && round === 1;
  }
  function clearTriangles() {
    $('#triangle-fills').replaceChildren();
    graph.querySelectorAll('.losing').forEach(el => el.classList.remove('losing'));
  }
  function claim(e) {
    if (winner || !edgeList.includes(e)) return;
    if (!available(e)) {
      note(spaced(e)+' already belongs to '+name(owner(moves.indexOf(e)))+'. Choose another line.');
      return;
    }
    const mover = turn();
    moves.push(e);
    finish(e, mover);
    paint();
  }
  function choose(v) {
    if (winner) return;
    if (selected && selected !== v) claim(edgeKey(v,selected));
    else {
      select(selected ? null : v);
      $('#undo').disabled = !moves.length && !selected;
    }
  }
  // Near a crossing, do not let SVG paint order choose a player's move.
  // A short tap away from the intersection selects the closest segment.
  function closestEdge(event) {
    const {x,y} = new DOMPoint(event.clientX,event.clientY).matrixTransform(graph.getScreenCTM().inverse());
    const scale = graph.getScreenCTM().a;
    const ds = edgeList.map(e => {
      const [u,v] = points[e[0]], [a,b] = points[e[1]], dx = a-u, dy = b-v;
      const t = Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy)));
      return {e,d:Math.hypot(x-u-t*dx,y-v-t*dy)*scale};
    }).sort((a,b) => a.d-b.d);
    if (ds[0].d > (event.pointerType === 'touch' ? 14 : 10)) return null;
    if (ds[1].d - ds[0].d < 2.3) return 'crossing';
    return ds[0].e;
  }
  graph.addEventListener('click',event => {
    if (winner) return;
    const v = event.target.closest('[data-node]')?.dataset.node;
    if (v) { choose(v); return; }
    const e = event.detail ? closestEdge(event) : event.target.closest('[data-edge]')?.dataset.edge;
    if (e === 'crossing') note('Lines cross here. Select the two endpoints to choose an edge.');
    else if (e) claim(e);
    else { select(null); $('#undo').disabled = !moves.length; }
  });
  graph.addEventListener('pointermove',e => {
    if (winner || e.pointerType === 'touch') return;
    const v = e.target.closest('[data-node]')?.dataset.node;
    const key = v ? (selected && selected !== v ? edgeKey(v,selected) : null) : closestEdge(e);
    preview(key === 'crossing' ? null : key);
  });
  graph.addEventListener('pointerleave',() => preview(null));
  document.addEventListener('keydown',e => {
    if (document.querySelector('dialog[open]') || e.target.closest?.('.mast,footer') || e.altKey || e.ctrlKey || e.metaKey || e.repeat || winner) return;
    const v = e.target.closest('[data-node]')?.dataset.node;
    if (e.key === 'Escape') { paint(); return; }
    if (v && ['Enter',' '].includes(e.key)) { e.preventDefault(); choose(v); }
    else if (/^[a-f]$/i.test(e.key)) { e.preventDefault(); choose(e.key.toUpperCase()); }
    else if (v && ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const d = ['ArrowRight','ArrowDown'].includes(e.key) ? 1 : -1;
      nodeFor(letters[(letters.indexOf(v)+d+6)%6]).focus();
    }
    if (winner) $('#reset').focus({preventScroll:true});
  });
  $('#undo').onclick = () => {
    if (!selected && moves.length) {
      if (winner) { scores[winner]--; winner = null; clearTriangles(); }
      moves.pop();
    }
    paint();
  };
  function fresh(match) {
    if (match) { scores.red = scores.blue = 0; round = 1; }
    else round++;
    winner = null; moves = []; clearTriangles(); paint();
    note(name(turn()) + ' starts. Select a free line or two endpoints.');
  }
  function ask(match) {
    if (!match && (winner || !moves.length)) { fresh(false); return; }
    $('#reset-dialog-title').textContent = match ? 'Reset both scores?' : 'Start a new round?';
    $('#reset-dialog p').textContent = match ? 'This clears the board and starts a new match with Red to play.' :
      'The current board will be cleared. Scores will stay the same.';
    $('#confirm-reset').textContent = match ? 'Reset scores' : 'New round';
    $('#confirm-reset').onclick = () => { $('#reset-dialog').close(); fresh(match); };
    $('#reset-dialog').showModal();
  }
  $('#reset').onclick = () => ask(false);
  $('#new-match').onclick = () => ask(true);
  paint();
})();
