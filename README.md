[![make.fun](https://make.fun/badge/rubiks-cube-solver-01.svg)](https://make.fun/c/rubiks-cube-solver-01)
[![rank](https://make.fun/badge/rubiks-cube-solver-01/BeastOrange/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/c/rubiks-cube-solver-01)
[![reward](https://make.fun/badge/rubiks-cube-solver-01/BeastOrange/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/c/rubiks-cube-solver-01)

# Two-Phase Rubik's Cube Solver

An efficient, self-contained Rubik's Cube solver implementing Herbert Kociemba's two-phase algorithm in pure TypeScript / Node.js 22.

## How it works

The solver reduces the search space of the 3x3x3 Rubik's cube (~4.3 × 10^19 states) into two distinct subproblems:
1. **Phase 1**: Reaches the subgroup $G_1 = \langle U, D, R^2, L^2, F^2, B^2 \rangle$ from any valid cube configuration. In $G_1$, corner twist coordinates are 0 (all corners oriented), edge flip coordinates are 0 (all edges oriented), and the 4 UD-slice edges reside in the UD-slice. Phase 1 uses IDA* guided by pruning tables for edge flips, corner twists, and UD-slice permutations.
2. **Phase 2**: From the $G_1$ state, solves the cube completely using only the generator moves of $G_1$. Phase 2 uses IDA* guided by pruning tables for corner permutations, edge permutations, and UD-slice edge permutations.

The search continues across multiple Phase 1 intermediate depths and branchings to optimize total solution length in the half-turn metric, targeting short solutions (<= 18 moves). Every candidate solution is verified before emission.

## Running

```bash
MAKEFUN_INPUT_DIR=/path/to/input MAKEFUN_OUTPUT_DIR=/path/to/output node main.ts
```
