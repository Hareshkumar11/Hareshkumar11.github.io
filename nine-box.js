/* 9 Box Puzzle. The position, history and clock are independent of the input method. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const boxes = [...document.querySelectorAll('[data-box]')];
  const digits = [...document.querySelectorAll('[data-digit]')];
  const coords = boxes.map(b => [+b.dataset.x, +b.dataset.y]);
  const feedback = $('#feedback');
  const near = (a,b) => Math.max(Math.abs(coords[a][0] - coords[b][0]), Math.abs(coords[a][1] - coords[b][1])) === 1;
  const position = i => 'Row ' + (coords[i][1] + 1) + ', column ' + (coords[i][0] + 1);
  const empty = () => Array(9).fill(0);
  let state = 'ready', values = empty(), picked = 0, drag = null;
  let history = [], future = [], hints = 0, focusIndex = 0;
  const running = () => state === 'playing';

  // Enumerate paths through non-touching cells, extending each by the next number.
  // This only runs on the first hint or check, never during pointer movements.
  let solutions;
  function allSolutions() {
    if (solutions) return solutions;
    solutions = [];
    const v = empty();
    function extend(n, prev) {
      if (n === 10) { solutions.push(v.slice()); return; }
      for (let i = 0; i < v.length; i++) {
        if (v[i] || (n > 1 && near(prev, i))) continue;
        v[i] = n;
        extend(n + 1, i);
        v[i] = 0;
      }
    }
    extend(1, -1);
    return solutions;
  }
  const compatible = v => allSolutions().filter(s => v.every((n,i) => !n || s[i] === n));
  function conflicts() {
    const pairs = [];
    for (let n = 1; n < 9; n++) {
      const i = values.indexOf(n), j = values.indexOf(n+1);
      if (i >= 0 && j >= 0 && near(i,j)) pairs.push([i,j]);
    }
    return pairs;
  }

  let elapsed = 0, since = null, timer;
  const format = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2,'0');
  const time = () => elapsed + (since === null ? 0 : performance.now() - since);
  function tick() { $('#elapsed').textContent = format(time()); }
  function pause() {
    elapsed = time(); since = null; clearInterval(timer); tick();
  }
  function resume() {
    if (!running() || since !== null || document.hidden || document.querySelector('dialog[open]')) return;
    since = performance.now(); timer = setInterval(tick, 250); tick();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { endDrag(); pause(); } else resume();
  });
  for (const dialog of document.querySelectorAll('dialog')) {
    new MutationObserver(() => dialog.open ? pause() : resume()).observe(dialog, {attributes:true, attributeFilter:['open']});
  }
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', resume);

  function message(text, kind = '') {
    feedback.textContent = text;
    feedback.dataset.kind = kind;
  }
  function select(n) {
    picked = n;
    digits.forEach(d => d.setAttribute('aria-pressed', String(+d.dataset.digit === n)));
    $('#bank-note').textContent = n ? n + ' selected' : 'Use each number once';
  }
  function clearMarks() {
    boxes.forEach(b => {
      b.classList.remove('conflict','suggested');
      b.removeAttribute('aria-invalid');
      b.removeAttribute('data-suggestion');
    });
  }
  function refresh() {
    clearMarks(); select(0);
    const filled = values.filter(Boolean).length;
    boxes.forEach((box,i) => {
      box.disabled = !running();
      box.textContent = values[i] || '';
      box.classList.toggle('filled', !!values[i]);
      box.classList.toggle('correct', state === 'solved');
      box.setAttribute('aria-label', position(i) + (values[i] ? ', number ' + values[i] : ', empty'));
    });
    digits.forEach(d => {
      const used = values.includes(+d.dataset.digit);
      d.disabled = !running() || used;
      d.classList.toggle('used',used);
    });
    $('#counter').textContent = filled + ' / 9 filled';
    $('#undo').disabled = !history.length;
    $('#redo').disabled = !future.length;
    $('#check').disabled = !filled;
    $('#check span').textContent = filled === 9 ? 'Check answer' : 'Check progress';
    $('#hint').disabled = filled === 9;
    $('#intro').hidden = state !== 'ready';
    $('#game-tools').hidden = !running();
    $('#solved').hidden = state !== 'solved';
    if (running()) message(filled === 9 ? 'All boxes are filled. Check your answer or drag two numbers to swap them.' :
      'Choose a number and a box, or drag a number into place. Keep consecutive numbers apart.');
  }
  function start(event) {
    endDrag(); pause(); elapsed = 0; state = 'playing';
    values = empty(); history = []; future = []; hints = 0; focusIndex = 0;
    refresh(); resume();
    if (event && !event.detail) boxes[0].focus({preventScroll:true});
    if (matchMedia('(max-width: 860px)').matches) $('.board-panel').scrollIntoView({block:'nearest'});
  }
  function commit(next) {
    if (!running() || next.every((n,i) => values[i] === n)) return;
    history.push(values); future = []; values = next; refresh();
  }
  function put(i,n) {
    if (!running() || i < 0 || i > 8) return;
    const next = values.slice(), old = n ? next.indexOf(n) : -1;
    if (old >= 0) next[old] = next[i];  // swap, including when target is empty
    next[i] = n; commit(next);
  }
  function undo(redo = false) {
    const from = redo ? future : history, to = redo ? history : future;
    if (!running() || !from.length) return;
    to.push(values); values = from.pop(); refresh();
  }
  $('#undo').onclick = () => undo();
  $('#redo').onclick = () => undo(true);
  $('#start').onclick = $('#again').onclick = start;
  $('#reset').onclick = event => {
    if (!history.length && !future.length) start(event);
    else $('#reset-dialog').showModal();
  };
  $('#confirm-reset').onclick = event => { $('#reset-dialog').close(); start(event); };

  function checkPairErrors() {
    const pairs = conflicts();
    if (!pairs.length) return false;
    const notes = pairs.map(([i,j]) => {
      for (const k of [i,j]) {
        boxes[k].classList.add('conflict');
        boxes[k].setAttribute('aria-invalid','true');
      }
      const diagonal = coords[i][0] !== coords[j][0] && coords[i][1] !== coords[j][1];
      return values[i] + ' and ' + values[j] + ' share a ' + (diagonal ? 'corner' : 'side') + '.';
    });
    message(notes.slice(0,2).join(' ') + (pairs.length > 2 ? ' Move the other marked pairs apart too.' : ' Move them apart.'), 'error');
    return true;
  }
  function showDeadEnd() {
    // Identify a smallest set to reconsider by looking for a nearest complete solution.
    let best = null;
    for (const s of allSolutions()) {
      const differing = values.map((n,i) => n && n !== s[i] ? i : -1).filter(i => i >= 0);
      if (!best || differing.length < best.length) best = differing;
    }
    best.forEach(i => boxes[i].classList.add('suggested'));
    message('No consecutive numbers touch, but this position cannot be completed. Try moving ' +
      best.map(i => values[i]).join(' and ') + '.', 'hint');
  }
  $('#hint').onclick = () => {
    if (!running()) return;
    select(0); clearMarks();
    if (checkPairErrors()) return;
    const options = compatible(values);
    if (!options.length) { showDeadEnd(); return; }
    let pick, choices = 10;
    for (let i = 0; i < values.length; i++) {
      if (values[i]) continue;
      const count = new Set(options.map(s => s[i])).size;
      if (count < choices) { choices = count; pick = i; }
    }
    if (pick === undefined) return;
    ++hints;
    const n = options[0][pick];
    select(n);
    boxes[pick].classList.add('suggested');
    boxes[pick].dataset.suggestion = n;
    message('Try ' + n + ' in the highlighted box. ' + position(pick) + '. ' +
      (choices === 1 ? 'Every solution from here uses it there.' : 'This leaves a way to finish.'),'hint');
  };
  $('#check').onclick = () => {
    if (!running()) return;
    clearMarks(); select(0);
    if (checkPairErrors()) return;
    if (values.includes(0)) {
      if (!compatible(values).length) showDeadEnd();
      else message('No consecutive numbers touch. You can finish from this position.', 'ok');
      return;
    }
    pause(); state = 'solved'; refresh();
    $('#finish-time').textContent = 'You found one of ' + allSolutions().length + ' valid arrangements in ' + format(elapsed) + '.';
    let note = hints ? 'Try another arrangement without hints.' : 'No hints used.';
    if (!hints) {
      try {
        const key = 'hj-nine-box-best-v1';
        const old = Number(localStorage.getItem(key));
        if (!old || elapsed < old) localStorage.setItem(key,String(elapsed));
        note = 'Best time without hints · ' + format(Math.min(old || elapsed, elapsed));
      } catch (_) {}
    }
    $('#best').textContent = note;
    $('#winner').focus({preventScroll:true});
  };

  // Drag in viewport coordinates so scrolling, zoom and the sticky header never shift the drop.
  let ignoreClick = false;
  function endDrag() {
    drag?.ghost?.remove();
    drag?.source.classList.remove('moving');
    boxes.forEach(b => b.classList.remove('drag-over'));
    drag = null;
  }
  function targetAt(event) {
    return document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-box]') || null;
  }
  function selectable(d) {
    clearMarks();
    select(picked === +d.dataset.digit ? 0 : +d.dataset.digit);
    message(picked ? 'Choose a box for ' + picked + '.' : 'Choose a number from the bank.');
  }
  [...boxes,...digits].forEach(el => {
    el.addEventListener('click', e => {
      if (!running() || el.disabled || (ignoreClick && e.detail)) return;
      if (el.dataset.digit) selectable(el);
      else {
        const i = +el.dataset.box;
        if (picked || values[i]) put(i,picked);
        else message('Choose a number below, then select this box.');
      }
    });
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary || !running() || el.disabled) return;
      ignoreClick = false;
      const value = +el.dataset.digit || values[+el.dataset.box];
      if (!value) return;
      drag = {source:el, id:e.pointerId, x:e.clientX, y:e.clientY, value};
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX-drag.x,e.clientY-drag.y) < 6) return;
        drag.ghost = document.createElement('span');
        drag.ghost.className = 'dragging-digit';
        drag.ghost.setAttribute('aria-hidden','true');
        drag.ghost.textContent = drag.value;
        document.body.append(drag.ghost); el.classList.add('moving');
      }
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
      const target = targetAt(e);
      boxes.forEach(b => b.classList.toggle('drag-over', b === target));
    });
    el.addEventListener('pointerup', e => {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.ghost) {
        const target = targetAt(e), n = drag.value;
        ignoreClick = true;
        endDrag();
        if (target) put(+target.dataset.box,n);
      } else endDrag();
    });
    for (const key of ['lostpointercapture','pointercancel']) {
      el.addEventListener(key,e => { if (drag && drag.id === e.pointerId) endDrag(); });
    }
  });
  window.addEventListener('blur',endDrag);
  boxes.forEach((b,i) => b.addEventListener('focus', () => {focusIndex = i;}));
  document.addEventListener('keydown',e => {
    if (!running() || document.querySelector('dialog[open]') || e.altKey || e.target.closest?.('.mast,footer')) return;
    if (e.key === 'Escape') {
      if (drag) ignoreClick = true;
      endDrag(); clearMarks(); select(0); message('Selection cleared.'); return;
    }
    if (drag) return;
    if (e.ctrlKey || e.metaKey) {
      if (e.key.toLowerCase() === 'z') { e.preventDefault(); undo(e.shiftKey); }
      return;
    }
    const i = boxes.indexOf(e.target);
    if (/^[1-9]$/.test(e.key)) {
      e.preventDefault();
      const n = +e.key;
      if (i >= 0) put(i,n);
      else if (!values.includes(n)) { selectable(digits[n-1]); boxes[focusIndex].focus(); }
      else boxes[values.indexOf(n)].focus();
      return;
    }
    if (i < 0) return;
    if (['Backspace','Delete'].includes(e.key)) {e.preventDefault(); put(i,0); return;}
    const dir = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!dir) return;
    e.preventDefault();
    const [x,y] = coords[i];
    const j = coords.findIndex(([u,v]) => x + dir[0] === u && y + dir[1] === v);
    if (j >= 0) boxes[j].focus();
  });
  refresh();
})();
