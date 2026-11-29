import * as fs from 'node:fs';
import * as path from 'node:path';

// Binomial coefficients C(n, k)
const C: Int32Array[] = Array.from({ length: 13 }, () => new Int32Array(13));
for (let n = 0; n <= 12; n++) {
  C[n][0] = 1;
  for (let k = 1; k <= n; k++) {
    C[n][k] = C[n - 1][k - 1] + C[n - 1][k];
  }
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];

function permToCoord8(p: number[] | Int32Array): number {
  let idx = 0;
  for (let i = 0; i < 7; i++) {
    let c = 0;
    for (let j = i + 1; j < 8; j++) {
      if (p[j] < p[i]) c++;
    }
    idx += c * FACT[7 - i];
  }
  return idx;
}

function coordToPerm8(idx: number, p: number[] | Int32Array): void {
  const avail = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = 0; i < 7; i++) {
    const f = FACT[7 - i];
    const c = (idx / f) | 0;
    idx %= f;
    p[i] = avail.splice(c, 1)[0];
  }
  p[7] = avail[0];
}

function permToCoord4(p: number[] | Int32Array): number {
  let idx = 0;
  for (let i = 0; i < 3; i++) {
    let c = 0;
    for (let j = i + 1; j < 4; j++) {
      if (p[j] < p[i]) c++;
    }
    idx += c * FACT[3 - i];
  }
  return idx;
}

function coordToPerm4(idx: number, p: number[] | Int32Array): void {
  const avail = [0, 1, 2, 3];
  for (let i = 0; i < 3; i++) {
    const f = FACT[3 - i];
    const c = (idx / f) | 0;
    idx %= f;
    p[i] = avail.splice(c, 1)[0];
  }
  p[3] = avail[0];
}

const FACES = 'URFDLB';
const [URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB] = [0, 1, 2, 3, 4, 5, 6, 7];
const [UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const f = (face: string, n: number) => 9 * FACES.indexOf(face) + n - 1;
const CORNER_FACELET = [
  [f('U', 9), f('R', 1), f('F', 3)], [f('U', 7), f('F', 1), f('L', 3)],
  [f('U', 1), f('L', 1), f('B', 3)], [f('U', 3), f('B', 1), f('R', 3)],
  [f('D', 3), f('F', 9), f('R', 7)], [f('D', 1), f('L', 9), f('F', 7)],
  [f('D', 7), f('B', 9), f('L', 7)], [f('D', 9), f('R', 9), f('B', 7)],
];
const EDGE_FACELET = [
  [f('U', 6), f('R', 2)], [f('U', 8), f('F', 2)], [f('U', 4), f('L', 2)], [f('U', 2), f('B', 2)],
  [f('D', 6), f('R', 8)], [f('D', 2), f('F', 8)], [f('D', 4), f('L', 8)], [f('D', 8), f('B', 8)],
  [f('F', 6), f('R', 4)], [f('F', 4), f('L', 6)], [f('B', 6), f('L', 4)], [f('B', 4), f('R', 6)],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

interface TurnDef {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

const BASIC: readonly TurnDef[] = Object.freeze([
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);

function multiplyTurns(a: TurnDef, b: TurnDef): TurnDef {
  const cp = new Array(8);
  const co = new Array(8);
  for (let to = 0; to < 8; to++) {
    const from = b.cp[to];
    cp[to] = a.cp[from];
    co[to] = (a.co[from] + b.co[to]) % 3;
  }
  const ep = new Array(12);
  const eo = new Array(12);
  for (let to = 0; to < 12; to++) {
    const from = b.ep[to];
    ep[to] = a.ep[from];
    eo[to] = (a.eo[from] + b.eo[to]) % 2;
  }
  return { cp, co, ep, eo };
}

const ALL_MOVES: TurnDef[] = [];
for (let fIdx = 0; fIdx < 6; fIdx++) {
  let cur = BASIC[fIdx];
  for (let p = 0; p < 3; p++) {
    ALL_MOVES.push(cur);
    if (p < 2) cur = multiplyTurns(cur, BASIC[fIdx]);
  }
}

class CubieCube {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];

  constructor(o?: CubieCube) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  multiply(m: TurnDef): CubieCube {
    const cp = new Array(8);
    const co = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = m.cp[to];
      cp[to] = this.cp[from];
      co[to] = (this.co[from] + m.co[to]) % 3;
    }
    const ep = new Array(12);
    const eo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = m.ep[to];
      ep[to] = this.ep[from];
      eo[to] = (this.eo[from] + m.eo[to]) % 2;
    }
    this.cp = cp;
    this.co = co;
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  invert(): CubieCube {
    const inv = new CubieCube();
    for (let to = 0; to < 8; to++) {
      const from = this.cp[to];
      inv.cp[from] = to;
      inv.co[from] = (3 - this.co[to]) % 3;
    }
    for (let to = 0; to < 12; to++) {
      const from = this.ep[to];
      inv.ep[from] = to;
      inv.eo[from] = this.eo[to];
    }
    return inv;
  }

  toFacelets(): string {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) {
      for (let n = 0; n < 3; n++) {
        out[CORNER_FACELET[i][(n + this.co[i]) % 3]] = CORNER_COLOR[this.cp[i]][n];
      }
    }
    for (let i = 0; i < 12; i++) {
      for (let n = 0; n < 2; n++) {
        out[EDGE_FACELET[i][(n + this.eo[i]) % 2]] = EDGE_COLOR[this.ep[i]][n];
      }
    }
    return out.join('');
  }

  static fromFacelets(s: string): CubieCube | null {
    if (typeof s !== 'string' || s.length !== 54) return null;
    const c = new CubieCube();
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
      const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
      const j = CORNER_COLOR.findIndex(cc => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (j < 0) return null;
      c.cp[i] = j;
      c.co[i] = ori;
    }
    for (let i = 0; i < 12; i++) {
      const a = s[EDGE_FACELET[i][0]];
      const b = s[EDGE_FACELET[i][1]];
      let j = EDGE_COLOR.findIndex(ec => ec[0] === a && ec[1] === b);
      let o = 0;
      if (j < 0) {
        j = EDGE_COLOR.findIndex(ec => ec[0] === b && ec[1] === a);
        o = 1;
      }
      if (j < 0) return null;
      c.ep[i] = j;
      c.eo[i] = o;
    }
    return c;
  }

  isSolved(): boolean {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }
}

// 3D coordinates for the 54 facelets
const coords: { x: number; y: number; z: number }[] = new Array(54);
for (let face = 0; face < 6; face++) {
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      const idx = 9 * face + 3 * r + col;
      let x = 0, y = 0, z = 0;
      if (face === 0) { y = 1; z = r - 1; x = col - 1; }
      else if (face === 1) { x = 1; y = 1 - r; z = 1 - col; }
      else if (face === 2) { z = 1; y = 1 - r; x = col - 1; }
      else if (face === 3) { y = -1; z = 1 - r; x = col - 1; }
      else if (face === 4) { x = -1; y = 1 - r; z = col - 1; }
      else if (face === 5) { z = -1; y = 1 - r; x = 1 - col; }
      coords[idx] = { x, y, z };
    }
  }
}

const colorMapURF: Record<string, string> = { R: 'U', U: 'F', F: 'R', L: 'D', D: 'B', B: 'L' };
const faceletPermURF = new Int32Array(54);
for (let i = 0; i < 54; i++) {
  const p = coords[i];
  const np = { x: p.z, y: p.x, z: p.y };
  const targetFace = FACES.indexOf(colorMapURF[FACES[(i / 9) | 0]]);
  let targetIdx = -1;
  for (let j = 0; j < 9; j++) {
    const cand = 9 * targetFace + j;
    if (coords[cand].x === np.x && coords[cand].y === np.y && coords[cand].z === np.z) {
      targetIdx = cand;
      break;
    }
  }
  faceletPermURF[i] = targetIdx;
}

const colorMapX2: Record<string, string> = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'R', L: 'L' };
const faceletPermX2 = new Int32Array(54);
for (let i = 0; i < 54; i++) {
  const p = coords[i];
  const np = { x: p.x, y: -p.y, z: -p.z };
  const targetFace = FACES.indexOf(colorMapX2[FACES[(i / 9) | 0]]);
  let targetIdx = -1;
  for (let j = 0; j < 9; j++) {
    const cand = 9 * targetFace + j;
    if (coords[cand].x === np.x && coords[cand].y === np.y && coords[cand].z === np.z) {
      targetIdx = cand;
      break;
    }
  }
  faceletPermX2[i] = targetIdx;
}

function applyURF(facelets: string): string {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[faceletPermURF[i]] = colorMapURF[facelets[i]];
  return out.join('');
}

function applyX2(facelets: string): string {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[faceletPermX2[i]] = colorMapX2[facelets[i]];
  return out.join('');
}

const invURF: Record<string, string> = { U: 'R', F: 'U', R: 'F', B: 'D', D: 'L', L: 'B' };
const invX2: Record<string, string> = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'R', L: 'L' };

function mapMoveSeq(moveStr: string, invOps: string[]): string {
  return moveStr.split(' ').map(m => {
    let fLetter = m[0];
    const suf = m.slice(1);
    for (let k = invOps.length - 1; k >= 0; k--) {
      if (invOps[k] === 'X2') fLetter = invX2[fLetter];
      else if (invOps[k] === 'URF') fLetter = invURF[fLetter];
    }
    return fLetter + suf;
  }).join(' ');
}

function invertMoveSeq(moveStr: string): string {
  const moves = moveStr.split(' ').reverse();
  return moves.map(m => {
    const fLetter = m[0];
    if (m.length === 1) return fLetter + "'";
    if (m[1] === "'") return fLetter;
    return m;
  }).join(' ');
}

// Build Move and Pruning Tables
const moveSlice = new Int16Array(495 * 18);
const isSlice = new Array(12);
const nextSlice = new Array(12);
for (let s = 0; s < 495; s++) {
  let idx = s, k = 4;
  isSlice.fill(false);
  for (let i = 11; i >= 0 && k > 0; i--) {
    if (idx >= C[i][k]) { isSlice[i] = true; idx -= C[i][k]; k--; }
  }
  for (let m = 0; m < 18; m++) {
    const move = ALL_MOVES[m];
    for (let to = 0; to < 12; to++) nextSlice[to] = isSlice[move.ep[to]];
    let nidx = 0;
    k = 4;
    for (let i = 11; i >= 0 && k > 0; i--) {
      if (nextSlice[i]) { nidx += C[i][k]; k--; }
    }
    moveSlice[s * 18 + m] = nidx;
  }
}

const moveFlip = new Int16Array(2048 * 18);
const eo = new Array(12);
for (let fl = 0; fl < 2048; fl++) {
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    const b = (fl >> i) & 1;
    eo[i] = b;
    sum += b;
  }
  eo[11] = sum & 1;
  for (let m = 0; m < 18; m++) {
    const move = ALL_MOVES[m];
    let nf = 0;
    for (let i = 0; i < 11; i++) {
      const b = (eo[move.ep[i]] + move.eo[i]) & 1;
      nf |= (b << i);
    }
    moveFlip[fl * 18 + m] = nf;
  }
}

const moveTwist = new Int16Array(2187 * 18);
const co = new Array(8);
for (let tw = 0; tw < 2187; tw++) {
  let sum = 0, cur = tw;
  for (let i = 0; i < 7; i++) {
    const o = cur % 3;
    co[i] = o;
    sum += o;
    cur = (cur / 3) | 0;
  }
  co[7] = (3 - (sum % 3)) % 3;
  for (let m = 0; m < 18; m++) {
    const move = ALL_MOVES[m];
    let nt = 0, p = 1;
    for (let i = 0; i < 7; i++) {
      const o = (co[move.cp[i]] + move.co[i]) % 3;
      nt += o * p;
      p *= 3;
    }
    moveTwist[tw * 18 + m] = nt;
  }
}

const SOLVED_SLICE = 494;
const PSF = new Int8Array(495 * 2048).fill(-1);
{
  const q = new Int32Array(495 * 2048);
  let head = 0, tail = 0;
  const start = SOLVED_SLICE * 2048;
  PSF[start] = 0;
  q[tail++] = start;
  while (head < tail) {
    const cur = q[head++];
    const d = PSF[cur];
    const s = (cur / 2048) | 0;
    const fl = cur & 2047;
    const sOff = s * 18;
    const fOff = fl * 18;
    for (let m = 0; m < 18; m++) {
      const ns = moveSlice[sOff + m];
      const nf = moveFlip[fOff + m];
      const nidx = ns * 2048 + nf;
      if (PSF[nidx] === -1) {
        PSF[nidx] = d + 1;
        q[tail++] = nidx;
      }
    }
  }
}

const PST = new Int8Array(495 * 2187).fill(-1);
{
  const q = new Int32Array(495 * 2187);
  let head = 0, tail = 0;
  const start = SOLVED_SLICE * 2187;
  PST[start] = 0;
  q[tail++] = start;
  while (head < tail) {
    const cur = q[head++];
    const d = PST[cur];
    const s = (cur / 2187) | 0;
    const tw = cur % 2187;
    const sOff = s * 18;
    const tOff = tw * 18;
    for (let m = 0; m < 18; m++) {
      const ns = moveSlice[sOff + m];
      const nt = moveTwist[tOff + m];
      const nidx = ns * 2187 + nt;
      if (PST[nidx] === -1) {
        PST[nidx] = d + 1;
        q[tail++] = nidx;
      }
    }
  }
}

const P2_MOVE_INDICES = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16];
const P2_MOVES = P2_MOVE_INDICES.map(i => ALL_MOVES[i]);

const moveCP = new Int32Array(40320 * 10);
const p8 = new Array(8);
const np8 = new Array(8);
for (let c = 0; c < 40320; c++) {
  coordToPerm8(c, p8);
  for (let m = 0; m < 10; m++) {
    const move = P2_MOVES[m];
    for (let to = 0; to < 8; to++) np8[to] = p8[move.cp[to]];
    moveCP[c * 10 + m] = permToCoord8(np8);
  }
}

const moveEP_UD = new Int32Array(40320 * 10);
for (let c = 0; c < 40320; c++) {
  coordToPerm8(c, p8);
  for (let m = 0; m < 10; m++) {
    const move = P2_MOVES[m];
    for (let to = 0; to < 8; to++) np8[to] = p8[move.ep[to]];
    moveEP_UD[c * 10 + m] = permToCoord8(np8);
  }
}

const moveEP_Slice = new Int32Array(24 * 10);
const p4 = new Array(4);
const np4 = new Array(4);
for (let s = 0; s < 24; s++) {
  coordToPerm4(s, p4);
  for (let m = 0; m < 10; m++) {
    const move = P2_MOVES[m];
    for (let to = 0; to < 4; to++) np4[to] = p4[move.ep[8 + to] - 8];
    moveEP_Slice[s * 10 + m] = permToCoord4(np4);
  }
}

const PCS = new Int8Array(40320 * 24).fill(-1);
{
  const q = new Int32Array(40320 * 24);
  let head = 0, tail = 0;
  PCS[0] = 0;
  q[tail++] = 0;
  while (head < tail) {
    const cur = q[head++];
    const d = PCS[cur];
    const c = (cur / 24) | 0;
    const s = cur % 24;
    const cOff = c * 10;
    const sOff = s * 10;
    for (let m = 0; m < 10; m++) {
      const nc = moveCP[cOff + m];
      const ns = moveEP_Slice[sOff + m];
      const nidx = nc * 24 + ns;
      if (PCS[nidx] === -1) {
        PCS[nidx] = d + 1;
        q[tail++] = nidx;
      }
    }
  }
}

const PES = new Int8Array(40320 * 24).fill(-1);
{
  const q = new Int32Array(40320 * 24);
  let head = 0, tail = 0;
  PES[0] = 0;
  q[tail++] = 0;
  while (head < tail) {
    const cur = q[head++];
    const d = PES[cur];
    const e = (cur / 24) | 0;
    const s = cur % 24;
    const eOff = e * 10;
    const sOff = s * 10;
    for (let m = 0; m < 10; m++) {
      const ne = moveEP_UD[eOff + m];
      const ns = moveEP_Slice[sOff + m];
      const nidx = ne * 24 + ns;
      if (PES[nidx] === -1) {
        PES[nidx] = d + 1;
        q[tail++] = nidx;
      }
    }
  }
}

const MOVE_NAMES: string[] = [];
for (let fIdx = 0; fIdx < 6; fIdx++) {
  for (let p = 0; p < 3; p++) {
    MOVE_NAMES.push(FACES[fIdx] + ['', '2', "'"][p]);
  }
}

function cleanMoves(moveStr: string): string {
  let tokens = moveStr.trim().split(/\s+/).filter(Boolean);
  let changed = true;
  while (changed) {
    changed = false;
    const next: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (i + 1 < tokens.length) {
        const f1 = tokens[i][0];
        const f2 = tokens[i + 1][0];
        if (f1 === f2) {
          const p1 = tokens[i].length === 1 ? 1 : tokens[i][1] === '2' ? 2 : 3;
          const p2 = tokens[i + 1].length === 1 ? 1 : tokens[i + 1][1] === '2' ? 2 : 3;
          const p = (p1 + p2) % 4;
          if (p === 0) {
            i++;
            changed = true;
            continue;
          } else {
            const suf = p === 1 ? '' : p === 2 ? '2' : "'";
            next.push(f1 + suf);
            i++;
            changed = true;
            continue;
          }
        }
      }
      next.push(tokens[i]);
    }
    tokens = next;
  }
  return tokens.join(' ');
}

function solveOrientation(
  facelets: string,
  invOps: string[],
  isInverse: boolean,
  currentBestLength: number,
  maxBudget: number,
  stopAtFirst: boolean
): { bestLength: number; bestSolution: string | null; nodes: number } {
  const startCube = CubieCube.fromFacelets(facelets);
  if (!startCube) return { bestLength: currentBestLength, bestSolution: null, nodes: 0 };

  let startS = 0, k = 4;
  for (let i = 11; i >= 0 && k > 0; i--) {
    if (startCube.ep[i] >= 8) { startS += C[i][k]; k--; }
  }
  let startF = 0;
  for (let i = 0; i < 11; i++) startF |= (startCube.eo[i] << i);
  let startT = 0, p3 = 1;
  for (let i = 0; i < 7; i++) { startT += startCube.co[i] * p3; p3 *= 3; }

  let bestSolution: string | null = null;
  let bestLength = currentBestLength;
  const p1Moves = new Int32Array(30);
  const p2Moves = new Int32Array(30);

  function searchP2(cp: number, epUD: number, sl: number, depth: number, maxDepth: number, lastMove: number): boolean {
    const h = Math.max(PCS[cp * 24 + sl], PES[epUD * 24 + sl]);
    if (depth + h > maxDepth) return false;
    if (cp === 0 && epUD === 0 && sl === 0) return true;

    const lastFace = lastMove >= 0 ? (lastMove / 3) | 0 : -1;
    const cpOff = cp * 10;
    const epOff = epUD * 10;
    const slOff = sl * 10;

    for (let m = 0; m < 10; m++) {
      const moveIdx = P2_MOVE_INDICES[m];
      const face = (moveIdx / 3) | 0;
      if (face === lastFace) continue;
      if ((face === 0 && lastFace === 3) || (face === 1 && lastFace === 4) || (face === 2 && lastFace === 5)) continue;

      const ncp = moveCP[cpOff + m];
      const nep = moveEP_UD[epOff + m];
      const nsl = moveEP_Slice[slOff + m];
      p2Moves[depth] = moveIdx;
      if (searchP2(ncp, nep, nsl, depth + 1, maxDepth, moveIdx)) return true;
    }
    return false;
  }

  function runP2(l1: number, lastP1Move: number): boolean {
    const c = new CubieCube(startCube!);
    for (let i = 0; i < l1; i++) c.multiply(ALL_MOVES[p1Moves[i]]);

    const cp = permToCoord8(c.cp);
    const epUD = permToCoord8(c.ep.slice(0, 8));
    const sl = permToCoord4([c.ep[8] - 8, c.ep[9] - 8, c.ep[10] - 8, c.ep[11] - 8]);

    const minP2 = Math.max(PCS[cp * 24 + sl], PES[epUD * 24 + sl]);
    const maxP2 = bestLength - 1 - l1;

    for (let depth = minP2; depth <= maxP2; depth++) {
      if (searchP2(cp, epUD, sl, 0, depth, lastP1Move)) {
        const fullSol: number[] = [];
        for (let i = 0; i < l1; i++) fullSol.push(p1Moves[i]);
        for (let i = 0; i < depth; i++) fullSol.push(p2Moves[i]);
        bestLength = fullSol.length;
        let rawSol = fullSol.map(m => MOVE_NAMES[m]).join(' ');
        let mapped = mapMoveSeq(rawSol, invOps);
        if (isInverse) mapped = invertMoveSeq(mapped);
        bestSolution = cleanMoves(mapped);
        return true;
      }
    }
    return false;
  }

  let nodes = 0;
  function searchP1(s: number, fl: number, tw: number, depth: number, maxDepth: number, lastMove: number): boolean {
    if (++nodes > maxBudget) return false;
    const h = Math.max(PSF[s * 2048 + fl], PST[s * 2187 + tw]);
    if (depth + h > maxDepth) return false;
    if (depth === maxDepth) {
      if (s === SOLVED_SLICE && fl === 0 && tw === 0) {
        if (runP2(depth, lastMove) && stopAtFirst) return true;
      }
      return false;
    }

    const lastFace = lastMove >= 0 ? (lastMove / 3) | 0 : -1;
    const sOff = s * 18;
    const fOff = fl * 18;
    const tOff = tw * 18;

    for (let m = 0; m < 18; m++) {
      const face = (m / 3) | 0;
      if (face === lastFace) continue;
      if ((face === 0 && lastFace === 3) || (face === 1 && lastFace === 4) || (face === 2 && lastFace === 5)) continue;

      if (depth === maxDepth - 1) {
        if (face === 0 || face === 3 || m === 4 || m === 13 || m === 7 || m === 16) continue;
      }

      const ns = moveSlice[sOff + m];
      const nf = moveFlip[fOff + m];
      const nt = moveTwist[tOff + m];
      p1Moves[depth] = m;
      if (searchP1(ns, nf, nt, depth + 1, maxDepth, m) && stopAtFirst) return true;
      if (nodes > maxBudget) return false;
    }
    return false;
  }

  const minP1 = Math.max(PSF[startS * 2048 + startF], PST[startS * 2187 + startT]);
  for (let maxP1 = minP1; maxP1 <= 12; maxP1++) {
    if (searchP1(startS, startF, startT, 0, maxP1, -1) && stopAtFirst) break;
    if (nodes > maxBudget) break;
  }
  return { bestLength, bestSolution, nodes };
}

function verifySolution(facelets: string, solutionStr: string): boolean {
  if (solutionStr === '') {
    const c = CubieCube.fromFacelets(facelets);
    return c !== null && c.isSolved();
  }
  const c = CubieCube.fromFacelets(facelets);
  if (!c) return false;
  const moves = solutionStr.trim().split(/\s+/).filter(Boolean);
  for (const m of moves) {
    const idx = MOVE_NAMES.indexOf(m);
    if (idx < 0) return false;
    c.multiply(ALL_MOVES[idx]);
  }
  return c.isSolved();
}

function solveCube(facelets: string): string {
  const origCube = CubieCube.fromFacelets(facelets);
  if (!origCube) return '';
  if (origCube.isSolved()) return '';

  const invFacelets = origCube.invert().toFacelets();

  // 1. Guaranteed fallback solution
  const fallbackRes = solveOrientation(facelets, [], false, 30, 200000, true);
  let globalBestSol = fallbackRes.bestSolution ?? '';
  let globalBestLen = fallbackRes.bestLength;

  if (globalBestSol && !verifySolution(facelets, globalBestSol)) {
    globalBestSol = '';
    globalBestLen = 30;
  }

  // 2. Multi-orientation search (12 configurations: 6 forward + 6 inverse)
  const configs = [
    { facelets, invOps: [], isInv: false },
    { facelets: applyURF(facelets), invOps: ['URF'], isInv: false },
    { facelets: applyURF(applyURF(facelets)), invOps: ['URF', 'URF'], isInv: false },
    { facelets: invFacelets, invOps: [], isInv: true },
    { facelets: applyURF(invFacelets), invOps: ['URF'], isInv: true },
    { facelets: applyURF(applyURF(invFacelets)), invOps: ['URF', 'URF'], isInv: true },
    { facelets: applyX2(facelets), invOps: ['X2'], isInv: false },
    { facelets: applyX2(applyURF(facelets)), invOps: ['URF', 'X2'], isInv: false },
    { facelets: applyX2(applyURF(applyURF(facelets))), invOps: ['URF', 'URF', 'X2'], isInv: false },
    { facelets: applyX2(invFacelets), invOps: ['X2'], isInv: true },
    { facelets: applyX2(applyURF(invFacelets)), invOps: ['URF', 'X2'], isInv: true },
    { facelets: applyX2(applyURF(applyURF(invFacelets))), invOps: ['URF', 'URF', 'X2'], isInv: true },
  ];

  const BUDGET_PER_CONFIG = 3000000;
  for (const cfg of configs) {
    const res = solveOrientation(cfg.facelets, cfg.invOps, cfg.isInv, globalBestLen, BUDGET_PER_CONFIG, false);
    if (res.bestSolution && res.bestLength < globalBestLen) {
      if (verifySolution(facelets, res.bestSolution)) {
        globalBestLen = res.bestLength;
        globalBestSol = res.bestSolution;
      }
    }
    if (globalBestLen <= 14) break; // at or under par
  }

  // Final sanity verification
  if (!verifySolution(facelets, globalBestSol)) {
    if (fallbackRes.bestSolution && verifySolution(facelets, fallbackRes.bestSolution)) {
      globalBestSol = fallbackRes.bestSolution;
    }
  }

  return globalBestSol;
}

// Main execution
const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

let entries: string[] = [];
try {
  entries = fs.readdirSync(inputDir).filter(fName => {
    try {
      return fs.statSync(path.join(inputDir, fName)).isDirectory();
    } catch {
      return false;
    }
  }).sort();
} catch {
  // If input dir does not exist or empty
}

for (const id of entries) {
  const cubeFile = path.join(inputDir, id, 'cube.txt');
  if (!fs.existsSync(cubeFile)) continue;
  const facelets = fs.readFileSync(cubeFile, 'utf8').trim();
  const sol = solveCube(facelets);

  const outSubDir = path.join(outputDir, id);
  fs.mkdirSync(outSubDir, { recursive: true });
  const outPath = path.join(outSubDir, 'solution.txt');
  fs.writeFileSync(outPath, sol + '\n', 'utf8');
}
