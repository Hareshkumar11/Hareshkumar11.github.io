const boxes = [...document.querySelectorAll('[data-box]')];
const digits = [...document.querySelectorAll('[data-digit]')];
const check = document.querySelector('#check');
const feedback = document.querySelector('#feedback');
const values = Array(9).fill('');
let selected = '';
let drag = null;
let suppressClick = false;
let started = false;

function selectDigit(value) {
  selected = value;
  for (const digit of digits) digit.setAttribute('aria-pressed', String(digit.dataset.digit === selected));
}

function refresh() {
  boxes.forEach((box, i) => {
    box.textContent = values[i];
    const position = 'Row ' + (Number(box.dataset.y) + 1) + ', column ' + (Number(box.dataset.x) + 1);
    box.setAttribute('aria-label', position + (values[i] ? ', number ' + values[i] + '. Tap to remove.' : ', empty'));
    box.classList.remove('conflict', 'correct');
    box.removeAttribute('aria-invalid');
  });
  const count = values.filter(Boolean).length;
  document.querySelector('#counter').textContent = count + ' / 9 filled';
  check.disabled = count !== 9;
  for (const digit of digits) {
    const used = values.includes(digit.dataset.digit);
    digit.classList.toggle('used', used);
    digit.disabled = !started || used;
  }
  feedback.textContent = '';
}

function place(index, value) {
  if (!started) return;
  const previous = values.indexOf(value);
  if (previous >= 0 && previous !== index) values[previous] = '';
  values[index] = value;
  selectDigit('');
  refresh();
}

boxes.forEach((box, i) => {
  box.addEventListener('click', () => {
    if (!started) return;
    if (selected) place(i, selected);
    else if (values[i]) {
      values[i] = '';
      refresh();
    }
  });
});

function endDrag() {
  drag?.ghost?.remove();
  boxes.forEach(box => box.classList.remove('drag-over'));
  drag = null;
}

for (const digit of digits) {
  digit.addEventListener('click', () => {
    if (suppressClick) { suppressClick = false; return; }
    if (started && !digit.disabled) selectDigit(selected === digit.dataset.digit ? '' : digit.dataset.digit);
  });
  digit.addEventListener('pointerdown', event => {
    if (!started || digit.disabled || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, value: digit.dataset.digit, pointerType: event.pointerType };
    digit.setPointerCapture(event.pointerId);
  });
  digit.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6) return;
    if (!drag.ghost) {
      drag.ghost = document.createElement('span');
      drag.ghost.className = 'dragging-digit' + (drag.pointerType === 'touch' ? ' touch-preview' : '');
      drag.ghost.textContent = drag.value;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = event.clientX + 'px';
    drag.ghost.style.top = event.clientY + 'px';
    const target = document.elementFromPoint(event.clientX, event.clientY);
    boxes.forEach(box => box.classList.toggle('drag-over', box === target));
  });
  digit.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.ghost) {
      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (boxes.includes(target)) place(Number(target.dataset.box), drag.value);
      suppressClick = true;
    }
    endDrag();
  });
  digit.addEventListener('pointercancel', endDrag);
  digit.addEventListener('lostpointercapture', endDrag);
}

check.addEventListener('click', () => {
  if (!started || values.some(value => !value)) return;
  const errors = [];
  for (let n = 1; n < 9; n++) {
    const a = boxes[values.indexOf(String(n))];
    const b = boxes[values.indexOf(String(n + 1))];
    const dx = Math.abs(a.dataset.x - b.dataset.x);
    const dy = Math.abs(a.dataset.y - b.dataset.y);
    if (Math.max(dx, dy) !== 1) continue;
    for (const box of [a, b]) {
      box.classList.add('conflict');
      box.setAttribute('aria-invalid', 'true');
    }
    errors.push(n + ' and ' + (n + 1) + (dx && dy ? ' share a corner' : ' share a side'));
  }
  if (errors.length) feedback.textContent = 'Try again. ' + errors.join('. ') + '.';
  else {
    boxes.forEach(box => box.classList.add('correct'));
    feedback.textContent = 'Puzzle solved! No consecutive numbers touch.';
  }
});

document.querySelector('#start').addEventListener('click', () => {
  started = true;
  document.querySelector('#instructions').hidden = true;
  document.querySelector('.play-card').hidden = false;
  document.body.classList.remove('intro');
  boxes.forEach(box => box.disabled = false);
  document.querySelector('#puzzle-actions').hidden = false;
  refresh();
});
document.querySelector('#reset').addEventListener('click', () => {
  values.fill('');
  selectDigit('');
  refresh();
  feedback.textContent = 'New puzzle. All boxes are empty.';
});
