const boxes = [...document.querySelectorAll('[data-box]')];
const digits = [...document.querySelectorAll('[data-digit]')];
const check = document.querySelector('#check');
const feedback = document.querySelector('#feedback');
const values = Array(9).fill('');
let selected = '';
let drag = null;
let suppressClick = false;

function selectDigit(value) {
  selected = value;
  for (const digit of digits) digit.setAttribute('aria-pressed', String(digit.dataset.digit === selected));
}

function refresh() {
  boxes.forEach((box, i) => {
    box.value = values[i];
    box.classList.remove('conflict', 'correct');
    box.removeAttribute('aria-invalid');
  });
  const count = values.filter(Boolean).length;
  document.querySelector('#counter').textContent = count + ' / 9 filled';
  check.disabled = count !== 9;
  for (const digit of digits) digit.classList.toggle('used', values.includes(digit.dataset.digit));
  feedback.textContent = '';
}

function place(index, value) {
  // Moving an existing digit exchanges the two boxes, keeping all digits unique.
  const previous = value ? values.indexOf(value) : -1;
  if (previous >= 0 && previous !== index) values[previous] = values[index];
  values[index] = value;
  selectDigit('');
  refresh();
}

boxes.forEach((box, i) => {
  box.addEventListener('pointerdown', event => {
    // Placing a selected digit by touch should leave the soft keyboard closed.
    if (selected && event.pointerType === 'touch') event.preventDefault();
  });
  box.addEventListener('focus', () => box.select());
  box.addEventListener('click', () => {
    if (selected) place(i, selected);
    box.select();
  });
  box.addEventListener('input', () => {
    const digit = box.value.match(/[1-9]/g)?.at(-1);
    if (digit || !box.value) place(i, digit || '');
    else box.value = values[i];
    box.select();
  });
  box.addEventListener('keydown', event => {
    if (/^[1-9]$/.test(event.key) && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      place(i, event.key);
      box.select();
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
    selectDigit(selected === digit.dataset.digit ? '' : digit.dataset.digit);
  });
  digit.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, value:digit.dataset.digit };
    digit.setPointerCapture(e.pointerId);
  });
  digit.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.ghost && Math.hypot(e.clientX - drag.x,e.clientY - drag.y) < 6) return;
    if (!drag.ghost) {
      drag.ghost = document.createElement('span');
      drag.ghost.className = 'dragging-digit';
      drag.ghost.textContent = drag.value;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const target = document.elementFromPoint(e.clientX, e.clientY);
    boxes.forEach(box => box.classList.toggle('drag-over', box === target));
  });
  digit.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.ghost) {
      const target = document.elementFromPoint(e.clientX,e.clientY);
      if (boxes.includes(target)) place(Number(target.dataset.box),drag.value);
      suppressClick = true;
    }
    endDrag();
  });
  digit.addEventListener('pointercancel', endDrag);
  digit.addEventListener('lostpointercapture', endDrag);
}

check.addEventListener('click', () => {
  const errors = [];
  for (let n = 1; n < 9; n++) {
    const a = boxes[values.indexOf(String(n))];
    const b = boxes[values.indexOf(String(n + 1))];
    const dx = Math.abs(a.dataset.x - b.dataset.x);
    const dy = Math.abs(a.dataset.y - b.dataset.y);
    if (Math.max(dx,dy) !== 1) continue;
    for (const box of [a,b]) {
      box.classList.add('conflict');
      box.setAttribute('aria-invalid','true');
    }
    errors.push(n + ' and ' + (n + 1) + (dx && dy ? ' share a corner' : ' share a side'));
  }
  if (errors.length) feedback.textContent = 'Try again. ' + errors.join('. ') + '.';
  else {
    boxes.forEach(box => box.classList.add('correct'));
    feedback.textContent = 'Puzzle solved! All eight consecutive pairs are separated.';
  }
});

document.querySelector('#start').addEventListener('click', event => {
  document.body.classList.remove('intro');
  event.target.hidden = true;
  for (const item of [...boxes,...digits]) item.disabled = false;
  document.querySelector('#puzzle-actions').hidden = false;
  document.querySelector('#help').hidden = false;
  document.querySelector('.play-card').scrollIntoView({block:'nearest'});
  digits[0].focus({preventScroll:true});
});
document.querySelector('#reset').addEventListener('click', () => {
  values.fill('');
  selectDigit('');
  refresh();
  feedback.textContent = 'New puzzle. All boxes are empty.';
});
