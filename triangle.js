const board = document.querySelector('.graph');
const vertices = [...board.querySelectorAll('[data-node]')];
const letters = vertices.map(node => node.dataset.node);
const edges = new Map();
const feedback = document.querySelector('#feedback');
const turnLabel = document.querySelector('#turn');
const nameOf = colour => colour === 'red' ? 'Red' : 'Blue';
const opposite = colour => colour === 'red' ? 'blue' : 'red';
const edgeKey = (a,b) => [a,b].sort().join('');
let turn = 'red';
let selected = null;
let finished = false;


function select(value) {
  selected = value;
  for (const node of vertices) {
    const active = node.dataset.node === selected;
    node.classList.toggle('selected',active);
    node.setAttribute('aria-pressed',String(active));
  }
}

function updateTurn(text, colour) {
  turnLabel.textContent = text;
  turnLabel.className = 'turn ' + colour;
}

function claim(key) {
  if (finished) return;
  select(null);
  if (edges.has(key)) {
    feedback.textContent = key + ' already belongs to ' + nameOf(edges.get(key)) + '. Choose another edge.';
    return;
  }
  const [a,b] = key;
  edges.set(key, turn);
  document.querySelector('#line-' + key).classList.add(turn);
  document.querySelector('#last').textContent = nameOf(turn) + ' claimed ' + a + '–' + b + '.';
  document.querySelector('#counter').textContent = edges.size + ' / 15 edges';
  const thirds = letters.filter(c => edges.get(edgeKey(a,c)) === turn && edges.get(edgeKey(b,c)) === turn);
  feedback.textContent = '';
  if (thirds.length) {
    finished = true;
    recordWin(opposite(turn));
    const triangles = [];
    for (const c of thirds) {
      const points = [a,b,c].map(letter => {
        const vertex = vertices[letters.indexOf(letter)];
        const matrix = vertex.transform.baseVal.getItem(0).matrix;
        return matrix.e + ',' + matrix.f;
      });
      const area = document.createElementNS('http://www.w3.org/2000/svg','polygon');
      area.setAttribute('points',points.join(' '));
      area.setAttribute('class','triangle-fill ' + turn);
      document.querySelector('#triangle-fills').append(area);
      for (const side of [key,edgeKey(b,c),edgeKey(a,c)]) document.querySelector('#line-' + side).classList.add('losing');
      triangles.push([a,b,c].sort().join('–'));
    }
    feedback.textContent = nameOf(turn) + ' completed ' + triangles.join(' and ') + '.';
    updateTurn(nameOf(opposite(turn)) + ' wins!', opposite(turn));
    return;
  }
  turn = opposite(turn);
  updateTurn(nameOf(turn) + '’s turn', turn);
}

board.addEventListener('click', e => {
  if (finished) return;
  const target = e.target.closest('[data-edge],[data-node]');
  if (!target) return;
  if (target.dataset.edge) { claim(target.dataset.edge); return; }
  const node = target.dataset.node;
  if (selected && selected !== node) claim(edgeKey(selected,node));
  else {
    select(selected ? null : node);
    feedback.textContent = selected ? 'Vertex ' + node + ' selected. Choose the other endpoint.' : '';
  }
});

board.addEventListener('keydown', e => {
  if (e.key === 'Escape') { select(null); if (!finished) feedback.textContent = ''; }
  if (e.target.dataset.node && ['Enter',' '].includes(e.key)) {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});

document.querySelector('#reset').addEventListener('click', () => {
  edges.clear();
  select(null);
  turn = 'red';
  finished = false;
  for (const line of board.querySelectorAll('.edge')) line.setAttribute('class','edge');
  document.querySelector('#triangle-fills').replaceChildren();
  document.querySelector('#last').textContent = 'No edges claimed yet.';
  document.querySelector('#counter').textContent = '0 / 15 edges';
  feedback.textContent = '';
  updateTurn('Red’s turn','red');
});


const scores = {red: 0, blue: 0};
function recordWin(colour) {
  scores[colour] += 1;
  document.querySelector('#red-score').textContent = scores.red;
  document.querySelector('#blue-score').textContent = scores.blue;
}

const rules = document.querySelector('#rules');
const rulesButton = document.querySelector('#rules-button');
rulesButton.addEventListener('click', () => {
  rules.hidden = !rules.hidden;
  rulesButton.setAttribute('aria-expanded', String(!rules.hidden));
});
