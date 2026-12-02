# Nonogram solver — make.fun entry

A nonogram solver for [make.fun](https://make.fun) competition
`nonogram-solver-01-run-20261202` — "Build the best nonogram solver, 2 December 2026".

`main.ts` runs as `node /bot/main.ts` (Node 22, no dependencies, no network).
It reads every puzzle under `/input/<id>/puzzle.txt` and writes
`/output/<id>/solution.txt` (`#` filled, `.` empty, one line per row).

Method (own implementation, no copied solver code):
exact line solving by forward/backward placement DP, constraint
propagation to a fixed point, full single-cell probing, and
depth-first search branching on the line with the fewest unknowns.
Work is budgeted by line solves (a deterministic count, never the
clock), so two executions on the same set write identical bytes.
