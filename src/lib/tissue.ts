/**
 * A drawing of liver tissue on the site's lattice: six-sided units of cells,
 * then the scar that spreads along their edges, stage by stage, until only
 * islands of cells are left. The numbers are fixed, so it never changes.
 */
import { SQ3, cell, corners, edges, joints, type Cell, type Edge, type Point } from './lattice';

/** Random-looking numbers that come out the same every time. */
function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const f = (v: number) => String(Math.round(v * 10) / 10);
const at = (p: Point, S: number) => `${f(p[0] * S)} ${f(p[1] * S)}`;
const between = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** Cells of one unit: rows running from the vein in the middle out to the edge. */
export function plates(S: number): string {
  const count = 56;
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    // Rows branch on the way out, so the cells stay about the same size.
    const from = i % 4 === 0 ? 0.2 : i % 2 === 0 ? 0.42 : 0.71;
    const to = (SQ3 / 2 / Math.cos((a % (Math.PI / 3)) - Math.PI / 6)) * 0.965;
    d += `M${f(Math.sin(a) * from * S)} ${f(-Math.cos(a) * from * S)}L${f(Math.sin(a) * to * S)} ${f(-Math.cos(a) * to * S)}`;
  }
  return d;
}

/** A band of scar from one point to another, never quite straight. */
function band(a: Point, b: Point, S: number, roll: () => number): string {
  const [nx, ny] = [-(b[1] - a[1]), b[0] - a[0]];
  const push = (k: number): Point => {
    const p = between(a, b, k);
    const w = (roll() - 0.5) * 0.26;
    return [p[0] + nx * w, p[1] + ny * w];
  };
  return `M${at(a, S)}C${at(push(0.33), S)} ${at(push(0.67), S)} ${at(b, S)}`;
}

/** The first scar: a small star around the vessels, reaching a little way along each edge. */
function star(p: Point, list: Edge[], S: number, roll: () => number): string {
  const near = (q: Point) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6;
  const ways = list.flatMap((e) => (near(e.a) ? [e.b] : near(e.b) ? [e.a] : []));
  if (ways.length === 2) ways.push([3 * p[0] - ways[0]![0] - ways[1]![0], 3 * p[1] - ways[0]![1] - ways[1]![1]]);
  const tips = ways
    .sort((a, b) => Math.atan2(a[1] - p[1], a[0] - p[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]))
    .map((q) => between(p, q, 0.26 + roll() * 0.12));
  const body = (i: number): Point => between(p, between(tips[i]!, tips[(i + 1) % tips.length]!, 0.5), 0.55);
  return `M${at(tips[0]!, S)}` + tips.map((_, i) => `Q${at(body(i), S)} ${at(tips[(i + 1) % tips.length]!, S)}`).join('') + 'Z';
}

interface Site { x: number; y: number; w: number; inside: boolean }

/** Keep the part of a shape on this side of a line. */
function cut(shape: Point[], nx: number, ny: number, c: number): Point[] {
  return shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length]!;
    const [dp, dq] = [p[0] * nx + p[1] * ny - c, q[0] * nx + q[1] * ny - c];
    const out: Point[] = dp <= 0 ? [p] : [];
    if (dp < 0 !== dq < 0) out.push(between(p, q, dp / (dp - dq)));
    return out;
  });
}

/** Cirrhosis: uneven islands of cells with scar all round them. */
function islands(region: Cell[], S: number, roll: () => number) {
  const inside = (x: number, y: number) => region.some((c) => Math.hypot(c.x - x, c.y - y) < 0.98);
  const xs = region.map((c) => c.x);
  const ys = region.map((c) => c.y);
  const sites: Site[] = [];
  const step = 0.94;
  for (let row = 0, y = Math.min(...ys) - 2; y < Math.max(...ys) + 2; row++, y += step * 0.87) {
    for (let x = Math.min(...xs) - 2 + (row % 2) * step * 0.5; x < Math.max(...xs) + 2; x += step) {
      const p = { x: x + (roll() - 0.5) * 0.66, y: y + (roll() - 0.5) * 0.66 };
      sites.push({ ...p, w: roll() * 0.34, inside: inside(p.x, p.y) });
    }
  }
  const gap = 0.055;
  return sites.filter((s) => s.inside).flatMap((s) => {
    let shape: Point[] = [[s.x - 2, s.y - 2], [s.x + 2, s.y - 2], [s.x + 2, s.y + 2], [s.x - 2, s.y + 2]];
    for (const o of sites) {
      const far = Math.hypot(o.x - s.x, o.y - s.y);
      if (o === s || far > 4) continue;
      const c = (o.x ** 2 + o.y ** 2 - s.x ** 2 - s.y ** 2 - o.w + s.w) / (2 * far);
      shape = cut(shape, (o.x - s.x) / far, (o.y - s.y) / far, c - gap);
    }
    if (shape.length < 3) return [];
    const mid = shape.map((p, i) => between(p, shape[(i + 1) % shape.length]!, 0.5));
    const d = `M${at(mid.at(-1)!, S)}` + shape.map((p, i) => `Q${at(p, S)} ${at(mid[i]!, S)}`).join('') + 'Z';
    return [{ d, x: s.x * S, y: s.y * S, turn: Math.floor(roll() * 3) }];
  });
}

export interface Tissue {
  units: Cell[];
  corners: Point[];
  stars: string;
  /** Bands from corner to corner: the few of stage 2, and the rest of stage 3. */
  few: string;
  many: string;
  islands: { d: string; x: number; y: number; turn: number }[];
}

/** Rows of units from `starts[row]` rightwards, `reach` units wide. */
export function rows(starts: Record<number, number>, reach: number): Cell[] {
  return Object.entries(starts).flatMap(([row, start]) => {
    const r = Number(row);
    const first = Math.ceil(start - r / 2);
    return Array.from({ length: Math.floor(reach - r / 2) - first + 1 }, (_, i) => cell(first + i, r));
  });
}

export function growTissue(units: Cell[], S: number): Tissue {
  const roll = dice(1986);
  const list = edges(units);
  const points = joints(list);
  const stars = points.map((p) => star(p, list, S, roll)).join('');

  let few = '';
  let many = '';
  for (const e of list) {
    const chance = roll();
    const d = band(e.a, e.b, S, roll);
    if (chance < 0.3) few += d;
    else if (chance < 0.86) many += d;
  }
  // Late on, scar also runs from the corners to the vein in the middle.
  for (const c of units) {
    if (roll() < 0.62) many += band(corners(c)[Math.floor(roll() * 6)]!, [c.x, c.y], S, roll);
  }
  return { units, corners: points, stars, few, many, islands: islands(units, S, roll) };
}
