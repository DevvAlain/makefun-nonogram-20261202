// Nonogram solver for make.fun nonogram-solver-01-run-20261202.
// Own implementation: exact line solving by forward/backward placement DP,
// propagation to a fixed point, single-cell probing, and depth-first search.
// Values: 0 unknown, 1 filled, 2 empty.
const UNKNOWN = 0, FILLED = 1, EMPTY = 2;

class LineSolver {
  constructor(maxL, maxK) {
    this.fwd = new Uint8Array((maxK + 1) * (maxL + 1));
    this.bwd = new Uint8Array((maxK + 1) * (maxL + 2));
    this.ep = new Int16Array(maxL + 1);
    this.fp = new Int16Array(maxL + 1);
    this.fm = new Int16Array(maxL + 1);
    this.ce = new Uint8Array(maxL);
  }
  // line: Int8Array, clue: number[], out: Int8Array. true=consistent, false=contradiction.
  solve(line, clue, out) {
    const L = line.length, k = clue.length;
    const fwd = this.fwd, bwd = this.bwd, W1 = L + 1, W2 = L + 2;
    const ep = this.ep, fp = this.fp;
    ep[0] = 0; fp[0] = 0;
    for (let i = 0; i < L; i++) { ep[i + 1] = ep[i] + (line[i] === EMPTY ? 1 : 0); fp[i + 1] = fp[i] + (line[i] === FILLED ? 1 : 0); }
    const noEmpty = (a, b) => ep[b] - ep[a] === 0;
    const noFill = (a, b) => fp[b] - fp[a] === 0;
    for (let i = 0; i <= L; i++) fwd[i] = noFill(0, i) ? 1 : 0;
    for (let j = 1; j <= k; j++) {
      const len = clue[j - 1], base = j * W1, prev = (j - 1) * W1;
      fwd[base] = 0;
      for (let i = 1; i <= L; i++) {
        let ok = 0;
        if (fwd[base + i - 1] && line[i - 1] !== FILLED) ok = 1;
        else {
          const s = i - len;
          if (s >= 0 && noEmpty(s, i)) {
            if (j === 1) ok = fwd[s] ? 1 : 0;
            else if (s >= 1 && line[s - 1] !== FILLED && fwd[prev + s - 1]) ok = 1;
          }
        }
        fwd[base + i] = ok;
      }
    }
    if (!fwd[k * W1 + L]) return false;
    for (let i = 0; i <= L; i++) bwd[k * W2 + i] = noFill(i, L) ? 1 : 0;
    for (let j = k - 1; j >= 0; j--) {
      const len = clue[j], base = j * W2, nxt = (j + 1) * W2;
      bwd[base + L] = 0;
      for (let i = L - 1; i >= 0; i--) {
        let ok = 0;
        if (line[i] !== FILLED && bwd[base + i + 1]) ok = 1;
        else {
          const e = i + len;
          if (e <= L && noEmpty(i, e)) {
            if (j === k - 1) ok = bwd[k * W2 + e] ? 1 : 0;
            else if (e < L && line[e] !== FILLED && bwd[nxt + e + 1]) ok = 1;
          }
        }
        bwd[base + i] = ok;
      }
    }
    const ce = this.ce; ce.fill(0);
    for (let c = 0; c < L; c++) {
      if (line[c] === FILLED) continue;
      for (let j = 0; j <= k; j++) if (fwd[j * W1 + c] && bwd[j * W2 + c + 1]) { ce[c] = 1; break; }
    }
    const fm = this.fm; fm.fill(0);
    for (let j = 0; j < k; j++) {
      const len = clue[j];
      for (let s = 0; s + len <= L; s++) {
        if (!noEmpty(s, s + len)) continue;
        const left = j === 0 ? (fwd[s] ? 1 : 0) : (s >= 1 && line[s - 1] !== FILLED && fwd[j * W1 + s - 1] ? 1 : 0);
        if (!left) continue;
        const e = s + len;
        const right = j === k - 1 ? (bwd[k * W2 + e] ? 1 : 0) : (e < L && line[e] !== FILLED && bwd[(j + 1) * W2 + e + 1] ? 1 : 0);
        if (!right) continue;
        fm[s]++; fm[e]--;
      }
    }
    let run = 0;
    for (let c = 0; c < L; c++) {
      run += fm[c];
      const f = run > 0, e = ce[c] === 1;
      if (!f && !e) return false;
      out[c] = (f && e) ? UNKNOWN : f ? FILLED : EMPTY;
    }
    return true;
  }
}

function readPuzzle(text) {
  const lines = text.trim().split('\n');
  const [w, h] = lines[0].split(' ').map(Number);
  const clue = (l) => l.trim() === '0' ? [] : l.trim().split(/\s+/).map(Number);
  return { width: w, height: h, rows: lines.slice(1, 1 + h).map(clue), cols: lines.slice(1 + h, 1 + h + w).map(clue) };
}
function verify(p, grid) {
  const W = p.width, H = p.height;
  const clueOf = (arr) => { const o = []; let r = 0; for (const c of arr) { if (c === FILLED) r++; else if (r) { o.push(r); r = 0; } } if (r) o.push(r); return o; };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let y = 0; y < H; y++) if (!same(clueOf(grid.subarray(y * W, (y + 1) * W)), p.rows[y])) return false;
  for (let x = 0; x < W; x++) { const col = []; for (let y = 0; y < H; y++) col.push(grid[y * W + x]); if (!same(clueOf(col), p.cols[x])) return false; }
  return true;
}

class Solver {
  constructor(p) {
    this.p = p; this.W = p.width; this.H = p.height;
    this.ls = new LineSolver(Math.max(p.width, p.height) + 2, 48);
    this.rowBuf = new Int8Array(p.width); this.rowOut = new Int8Array(p.width);
    this.colBuf = new Int8Array(p.height); this.colOut = new Int8Array(p.height);
    this.work = 0; this.workLimit = Infinity;
  }
  // Propagation to a fixed point, scanning dirty lines. grid mutated.
  propagate(grid, dirtyR, dirtyC) {
    const { p, W, H } = this;
    const rowDirty = dirtyR || new Uint8Array(H).fill(1);
    const colDirty = dirtyC || new Uint8Array(W).fill(1);
    for (let more = true; more;) {
      more = false;
      for (let y = 0; y < H; y++) {
        if (!rowDirty[y]) continue; rowDirty[y] = 0;
        let unk = 0;
        for (let x = 0; x < W; x++) { this.rowBuf[x] = grid[y * W + x]; if (this.rowBuf[x] === UNKNOWN) unk++; }
        if (!unk) continue;
        if (++this.work > this.workLimit) return 'stuck';
        if (!this.ls.solve(this.rowBuf, p.rows[y], this.rowOut)) return 'contradiction';
        for (let x = 0; x < W; x++) if (this.rowOut[x] !== this.rowBuf[x]) { grid[y * W + x] = this.rowOut[x]; colDirty[x] = 1; more = true; }
      }
      for (let x = 0; x < W; x++) {
        if (!colDirty[x]) continue; colDirty[x] = 0;
        let unk = 0;
        for (let y = 0; y < H; y++) { this.colBuf[y] = grid[y * W + x]; if (this.colBuf[y] === UNKNOWN) unk++; }
        if (!unk) continue;
        if (++this.work > this.workLimit) return 'stuck';
        if (!this.ls.solve(this.colBuf, p.cols[x], this.colOut)) return 'contradiction';
        for (let y = 0; y < H; y++) if (this.colOut[y] !== this.colBuf[y]) { grid[y * W + x] = this.colOut[y]; rowDirty[y] = 1; more = true; }
      }
    }
    for (let i = 0; i < grid.length; i++) if (grid[i] === UNKNOWN) return 'stuck';
    return verify(p, grid) ? 'solved' : 'contradiction';
  }
  trial(grid, cell, value) {
    const g = grid.slice(); g[cell] = value;
    const dr = new Uint8Array(this.H), dc = new Uint8Array(this.W);
    dr[(cell / this.W) | 0] = 1; dc[cell % this.W] = 1;
    return { status: this.propagate(g, dr, dc), grid: g };
  }
  probe(grid) {
    let status = this.propagate(grid);
    if (status !== 'stuck') return status;
    for (let moved = true; moved;) {
      moved = false;
      for (let cell = 0; cell < grid.length; cell++) {
        if (grid[cell] !== UNKNOWN) continue;
        if (this.work > this.workLimit) return 'stuck';
        const a = this.trial(grid, cell, FILLED);
        if (a.status === 'solved') { grid.set(a.grid); return 'solved'; }
        const b = this.trial(grid, cell, EMPTY);
        if (this.work > this.workLimit) return 'stuck';
        if (b.status === 'solved' && a.status === 'contradiction') { grid.set(b.grid); return 'solved'; }
        if (a.status === 'contradiction' && b.status === 'contradiction') return 'contradiction';
        let changed = false;
        if (a.status === 'contradiction') { grid.set(b.grid); changed = true; }
        else if (b.status === 'contradiction') { grid.set(a.grid); changed = true; }
        else {
          for (let i = 0; i < grid.length; i++) if (grid[i] === UNKNOWN && a.grid[i] !== UNKNOWN && a.grid[i] === b.grid[i]) { grid[i] = a.grid[i]; changed = true; }
          if (changed) { const s = this.propagate(grid); if (s !== 'stuck') return s; }
        }
        if (changed) moved = true;
      }
    }
    return 'stuck';
  }
  branchCell(grid) {
    const { W, H } = this;
    let best = -1, bestN = Infinity;
    for (let y = 0; y < H; y++) { let n = 0, first = -1; for (let x = 0; x < W; x++) if (grid[y * W + x] === UNKNOWN) { n++; if (first < 0) first = y * W + x; } if (n && n < bestN) { bestN = n; best = first; } }
    for (let x = 0; x < W; x++) { let n = 0, first = -1; for (let y = 0; y < H; y++) if (grid[y * W + x] === UNKNOWN) { n++; if (first < 0) first = y * W + x; } if (n && n < bestN) { bestN = n; best = first; } }
    return best;
  }
  search(grid, depth) {
    if (depth > 800) return 'stuck';
    const status = this.probe(grid);
    if (status !== 'stuck') return status;
    if (this.work > this.workLimit) return 'stuck';
    const cell = this.branchCell(grid);
    for (const v of [FILLED, EMPTY]) {
      const g = grid.slice(); g[cell] = v;
      const s = this.search(g, depth + 1);
      if (s === 'solved') { grid.set(g); return 'solved'; }
      if (this.work > this.workLimit) return 'stuck';
    }
    return 'contradiction';
  }
  solve(workLimit) {
    this.workLimit = workLimit; this.work = 0;
    const grid = new Int8Array(this.W * this.H);
    const s = this.search(grid, 0);
    return { status: s, grid, work: this.work, solved: s === 'solved' && verify(this.p, grid) };
  }
}

// ---- driver: one run answers every instance in /input, writing /output/<id>/solution.txt.
// Work is budgeted by line solves (a deterministic count), never by the clock, so two
// executions on the same set write identical bytes. Puzzles are handled smallest first,
// so easy instances are banked before the remaining budget goes to the large ones.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const TOTAL_WORK = 320000;

function capFor(p) {
  const area = p.width * p.height;
  if (area <= 900) return 30000;
  if (area <= 2500) return 150000;
  return 60000;
}

const ids = readdirSync(INPUT_DIR).sort();
const puzzles = ids.map((id) => {
  const p = readPuzzle(readFileSync(join(INPUT_DIR, id, 'puzzle.txt'), 'utf8'));
  return { id, p };
});
puzzles.sort((a, b) => (a.p.width * a.p.height - b.p.width * b.p.height) || (a.id < b.id ? -1 : 1));

let remaining = TOTAL_WORK;
for (const { id, p } of puzzles) {
  const solver = new Solver(p);
  const budget = Math.min(capFor(p), remaining);
  const result = solver.solve(budget);
  remaining -= result.work;
  if (remaining < 0) remaining = 0;
  const rows = [];
  for (let y = 0; y < p.height; y++) {
    let row = '';
    for (let x = 0; x < p.width; x++) row += result.grid[y * p.width + x] === FILLED ? '#' : '.';
    rows.push(row);
  }
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), rows.join('\n') + '\n');
}
