/**
 * The six-sided lattice behind the whole site.
 *
 * Every hexagon stands on a corner. Coordinates are in units of one hexagon
 * "size" (centre to corner), so callers multiply by whatever scale they draw at.
 */

export const SQ3 = Math.sqrt(3);

export interface Cell {
  q: number;
  r: number;
  /** Steps from the centre: 0 is the middle hexagon, 1 the six around it. */
  ring: number;
  x: number;
  y: number;
}

export type Point = readonly [number, number];

export function cell(q: number, r: number): Cell {
  return {
    q,
    r,
    ring: (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2,
    x: SQ3 * (q + r / 2),
    y: 1.5 * r,
  };
}

/** Clockwise angle from the top, from 0 up to a full turn. */
function clock(c: Cell): number {
  const a = Math.atan2(c.x, -c.y);
  return a < -1e-9 ? a + 2 * Math.PI : a;
}

/** All cells within `radius` rings, ring by ring, each ring clockwise from the top. */
export function field(radius: number): Cell[] {
  const cells: Cell[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = Math.max(-radius, -q - radius); r <= Math.min(radius, -q + radius); r++) {
      cells.push(cell(q, r));
    }
  }
  return cells.sort((a, b) => a.ring - b.ring || clock(a) - clock(b));
}

export function ring(k: number): Cell[] {
  return field(k).filter((c) => c.ring === k);
}

/** The opening that holds the portrait: the middle hexagon and the six around it. */
export const OPENING: Cell[] = field(1);

/** The most turns one screen can show: a ring of 12 and a ring of 18. */
export const MAX_WINDOWS = 30;

/** Where turn 1, 2, 3 ... sit around the opening. */
export function windows(count: number): Cell[] {
  const n = Math.max(0, Math.min(MAX_WINDOWS, count));
  return [...ring(2), ...ring(3)].slice(0, n);
}

/** How many rings of windows a number of turns needs. */
export function ringsFor(count: number): 2 | 3 {
  return count > 12 ? 3 : 2;
}

/** Corners clockwise from the top one. */
export function corners(c: { x: number; y: number }, size = 1): Point[] {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return [c.x + size * Math.sin(a), c.y - size * Math.cos(a)] as const;
  });
}

const key = (p: Point) => `${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)}`;

export interface Edge {
  a: Point;
  b: Point;
  /** Cells on either side. An edge on the rim has one. */
  cells: Cell[];
}

/** Each edge once, however many cells share it. */
export function edges(cells: Cell[]): Edge[] {
  const found = new Map<string, Edge>();
  for (const c of cells) {
    const pts = corners(c);
    for (let i = 0; i < 6; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % 6]!;
      const id = [key(a), key(b)].sort().join('|');
      const seen = found.get(id);
      if (seen) seen.cells.push(c);
      else found.set(id, { a, b, cells: [c] });
    }
  }
  return [...found.values()];
}

/** The points where edges meet, each once. */
export function joints(list: Edge[]): Point[] {
  const found = new Map<string, Point>();
  for (const e of list) {
    found.set(key(e.a), e.a);
    found.set(key(e.b), e.b);
  }
  return [...found.values()];
}

const n1 = (v: number) => String(Math.round(v * 10) / 10);

/** SVG path of one hexagon. */
export function hexPath(c: { x: number; y: number }, scale: number, size = 1): string {
  const pts = corners({ x: c.x * scale, y: c.y * scale }, size * scale);
  return 'M' + pts.map((p) => `${n1(p[0])} ${n1(p[1])}`).join('L') + 'Z';
}

/**
 * Lines fanning out from a ring around the centre to the frame: the plates of
 * cells in a liver unit, and the ribs of a fanlight.
 */
export function rays(scale: number, count: number, from: number, c = { x: 0, y: 0 }): string {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    // How far the frame is in this direction.
    const off = (a % (Math.PI / 3)) - Math.PI / 6;
    const to = SQ3 / 2 / Math.cos(off);
    const [sx, sy] = [Math.sin(a) * scale, -Math.cos(a) * scale];
    const [cx, cy] = [c.x * scale, c.y * scale];
    d += `M${n1(cx + sx * from)} ${n1(cy + sy * from)}L${n1(cx + sx * to)} ${n1(cy + sy * to)}`;
  }
  return d;
}

/** Where to put a turned spindle on each edge, always with its upper side to the light. */
export function spindles(list: Edge[], scale: number): string[] {
  return list.map(({ a, b }) => {
    const [p, q] = a[0] < b[0] - 1e-6 || (Math.abs(a[0] - b[0]) < 1e-6 && a[1] > b[1]) ? [a, b] : [b, a];
    const turn = Math.round((Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI);
    return `translate(${n1(p[0] * scale)} ${n1(p[1] * scale)}) rotate(${turn})`;
  });
}

/** SVG path that draws every edge as its own stroke, so dashes restart on each. */
export function edgePath(list: Edge[], scale: number): string {
  return list
    .map((e) => `M${n1(e.a[0] * scale)} ${n1(e.a[1] * scale)}L${n1(e.b[0] * scale)} ${n1(e.b[1] * scale)}`)
    .join('');
}

/** SVG path of zero-length strokes: round caps turn each into a bead. */
export function beadPath(points: Point[], scale: number): string {
  return points.map((p) => `M${n1(p[0] * scale)} ${n1(p[1] * scale)}h0`).join('');
}

/** SVG path around the outside of a group of touching cells. */
export function outline(cells: Cell[], scale: number): string {
  const rim = edges(cells).filter((e) => e.cells.length === 1);
  const from = new Map<string, Edge>();
  // Corners run clockwise, so on the rim each edge starts where another ends.
  for (const e of rim) from.set(key(e.a), e);
  let d = '';
  while (from.size) {
    const first = from.values().next().value as Edge;
    let e: Edge | undefined = first;
    let start = true;
    while (e) {
      from.delete(key(e.a));
      d += `${start ? 'M' : 'L'}${n1(e.a[0] * scale)} ${n1(e.a[1] * scale)}`;
      start = false;
      e = from.get(key(e.b));
    }
    d += 'Z';
  }
  return d;
}
