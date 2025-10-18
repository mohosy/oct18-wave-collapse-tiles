const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const sizeEl = document.getElementById("size");
const seedEl = document.getElementById("seed");
const solveBtn = document.getElementById("solve");
const stepBtn = document.getElementById("step");
const resetBtn = document.getElementById("reset");
const meta = document.getElementById("meta");

const TILES = ["water", "sand", "grass", "forest", "rock"];
const COLORS = {
  water: "#3b7cff",
  sand: "#e6c88a",
  grass: "#69be63",
  forest: "#3e8f48",
  rock: "#8e97a7"
};

const ADJ = {
  water: new Set(["water", "sand"]),
  sand: new Set(["water", "sand", "grass"]),
  grass: new Set(["sand", "grass", "forest", "rock"]),
  forest: new Set(["grass", "forest", "rock"]),
  rock: new Set(["grass", "forest", "rock"])
};

let size = Number(sizeEl.value);
let cells = [];
let rng = Math.random;

function lcg(seed) {
  let s = (Number(seed) || 1) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function idx(r, c) {
  return r * size + c;
}

function init() {
  size = Number(sizeEl.value);
  rng = lcg(seedEl.value);
  cells = Array.from({ length: size * size }, () => new Set(TILES));
  render();
  meta.textContent = "State: ready";
}

function neighbors(r, c) {
  return [
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1]
  ].filter(([nr, nc]) => nr >= 0 && nc >= 0 && nr < size && nc < size);
}

function entropy(cell) {
  return cell.size;
}

function collapseOne() {
  const undecided = [];
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i].size > 1) undecided.push(i);
  }

  if (!undecided.length) {
    meta.textContent = "State: solved";
    return false;
  }

  undecided.sort((a, b) => entropy(cells[a]) - entropy(cells[b]));
  const minEntropy = entropy(cells[undecided[0]]);
  const candidates = undecided.filter((i) => entropy(cells[i]) === minEntropy);
  const pick = candidates[Math.floor(rng() * candidates.length)];
  const options = Array.from(cells[pick]);
  const chosen = options[Math.floor(rng() * options.length)];
  cells[pick] = new Set([chosen]);

  const queue = [pick];
  while (queue.length) {
    const current = queue.shift();
    const cr = Math.floor(current / size);
    const cc = current % size;
    const curOptions = cells[current];

    for (const [nr, nc] of neighbors(cr, cc)) {
      const ni = idx(nr, nc);
      const before = new Set(cells[ni]);
      const allowed = new Set();

      curOptions.forEach((co) => {
        ADJ[co].forEach((ok) => allowed.add(ok));
      });

      cells[ni] = new Set([...cells[ni]].filter((t) => allowed.has(t)));

      if (cells[ni].size === 0) {
        cells[ni] = new Set(["rock"]);
      }

      if (before.size !== cells[ni].size) {
        queue.push(ni);
      }
    }
  }

  meta.textContent = "State: solving";
  render();
  return true;
}

function solveAll() {
  let safe = size * size * 6;
  while (safe > 0 && collapseOne()) {
    safe -= 1;
  }
  render();
}

function render() {
  const w = canvas.width / size;
  const h = canvas.height / size;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const cell = cells[idx(r, c)];
      let fill = "#1f2a45";
      if (cell.size === 1) fill = COLORS[Array.from(cell)[0]];

      ctx.fillStyle = fill;
      ctx.fillRect(c * w, r * h, w, h);

      if (cell.size > 1) {
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fillRect(c * w, r * h, w, h);
      }

      ctx.strokeStyle = "rgba(9, 13, 23, 0.35)";
      ctx.strokeRect(c * w, r * h, w, h);
    }
  }
}

solveBtn.addEventListener("click", solveAll);
stepBtn.addEventListener("click", collapseOne);
resetBtn.addEventListener("click", init);
[sizeEl, seedEl].forEach((el) => el.addEventListener("input", init));

init();
