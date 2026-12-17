// Where things go in the practice graph. The practices keep the hand-placed map of the first versions of the site
// (MAP in ../Graph/data: an open ring with HCI at its top, no two links crossing), normalised here to 0…1 of the
// field, so the resting graph is placed by CSS alone and is there in the first picture the list is drawn in.
// Labels keep their size at every width; only the distances between points stretch.
// A practice's projects are placed when it is opened, from the boxes measured on screen (placeLeaves).
import { NODES, EDGES, CLUSTERS, MAP, nodeOf } from "../Graph/data";

// the steps in the order the site reads them (the verbs under the About text)
export const STEP_ORDER = ["listening", "ordering", "counting", "shaping", "playing"];
export const STEPS = STEP_ORDER.map((id) => CLUSTERS.find((c) => c.id === id));
// the practices in reading order: by step, then as each step lists them
export const ORDER = STEPS.flatMap((c) => c.skills);
export const stepOf = (id) => STEPS.find((c) => c.skills.includes(id));

const P = MAP.pos;
const xs = Object.values(P).map((p) => p[0]);
const ys = Object.values(P).map((p) => p[1]);
const [X0, X1, Y0, Y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
const pct = (v) => Math.round(v * 10000) / 100;
// x, y in % of the field
export const AT = Object.fromEntries(NODES.map((n) => [n.id, [pct((P[n.id][0] - X0) / (X1 - X0)), pct((P[n.id][1] - Y0) / (Y1 - Y0))]]));
// each step's verb sits over (-1) or under (1) the label of one of its practices
export const VERB_AT = MAP.clusters;
export const LINKS = EDGES.map(([a, b]) => ({ a, b, key: `${a}-${b}` }));
export const linked = (id) => new Set(EDGES.filter((e) => e.includes(id)).map((e) => (e[0] === id ? e[1] : e[0])));
// a practice's point grows with the projects it carries
export const dotR = (id) => 4 + 0.75 * nodeOf(id).work.length;

// ——— the projects of an open practice ———
const area = (a, b) => {
  const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return x > 0 && y > 0 ? x * y : 0;
};
// does the segment a→b pass through the box (Liang-Barsky)
const hits = ([ax, ay, bx, by], [x0, y0, x1, y1]) => {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dy = by - ay;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  return clip(-dx, ax - x0) && clip(dx, x1 - ax) && clip(-dy, ay - y0) && clip(dy, y1 - ay) && t0 < t1;
};
const side3 = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const crosses = (a, b) => {
  const [p1, p2, p3, p4] = [[a[0], a[1]], [a[2], a[3]], [b[0], b[1]], [b[2], b[3]]];
  return side3(p1, p2, p3) * side3(p1, p2, p4) < 0 && side3(p3, p4, p1) * side3(p3, p4, p2) < 0;
};

// The projects hang off the open practice as one short column of names, each on a line from the practice: from the
// right end of its name when the column stands to the right, from its point when it stands to the left. Every column
// position on either side is tried; the one kept covers no label, verb or point, stays inside the graph, keeps the
// graph's links out from under the names and the lines out of other labels, and stands near the practice, level with it.
//   origins: { 1: [x, y], -1: [x, y] } where the lines start on each side; items: [{ id, w, h, line, padY }] the names'
//   sizes; boxes: what no name may cover; lineBoxes: what no line should run through; links: [{ seg, near }] the
//   graph's links (near: drawn bold, as one of the open practice's own); bounds: [x0, y0, x1, y1]
export function placeLeaves({ origins, items, boxes, lineBoxes, links, bounds, mark = 14, pitch = 6 }) {
  const total = items.reduce((s, it) => s + it.h, 0) + (items.length - 1) * pitch;
  let best = null;
  [1, -1].forEach((dir) => {
    const from = origins[dir];
    for (let dx = 40; dx <= 480; dx += 16) {
      for (let off = -total - 160; off <= 160; off += 8) {
        // near and level is better, but not so near that the lines are stubs
        let cost = Math.abs(dx - 90) * 1.2 + Math.abs(off + total / 2) * 0.9 + (dir < 0 ? 20 : 0);
        let y = from[1] + off;
        const leaves = items.map((it) => {
          const x = from[0] + dir * dx;
          const box = dir > 0 ? [x - 6, y, x + mark + it.w, y + it.h] : [x - mark - it.w, y, x + 6, y + it.h];
          const l = { ...it, x, y: y + it.line / 2 + it.padY, top: y, box, dir };
          y += it.h + pitch;
          return l;
        });
        for (let i = 0; i < leaves.length && (!best || cost < best.cost); i += 1) {
          const l = leaves[i];
          const b = l.box;
          if (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3]) cost += 1e7;
          boxes.forEach((o) => {
            const a = area(b, o);
            if (a) cost += 1e5 + a * 20;
          });
          links.forEach((k) => {
            if (hits(k.seg, b)) cost += k.near ? 1600 : 350;
          });
          const seg = [from[0], from[1], l.x, l.y];
          lineBoxes.forEach((o) => {
            if (hits(seg, o)) cost += 2500;
          });
          leaves.forEach((m) => {
            if (m !== l && hits(seg, m.box)) cost += 2500;
          });
          links.forEach((k) => {
            if (crosses(seg, k.seg)) cost += k.near ? 500 : 200;
          });
        }
        if (!best || cost < best.cost) best = { cost, leaves, from };
      }
    }
  });
  return best;
}

// ——— the phone: one column, grouped by step, the links drawn as arcs beside the points ———
// row: a practice's row; gap: between steps; dotX: where the points stand (the verbs take the 92 px before the arcs)
export const COL = { row: 44, gap: 14, dotX: 142, top: 0, bulge: 44 };
// the centre of each practice's row when nothing is open (the measured rows replace these once the page runs)
export const colCentres = () => {
  const out = {};
  let y = COL.top;
  STEPS.forEach((c, i) => {
    if (i) y += COL.gap;
    c.skills.forEach((id) => {
      out[id] = y + COL.row / 2;
      y += COL.row;
    });
  });
  return { at: out, height: y };
};
// an arc from one point to another, out to the left, wider the further apart they are
export const arcD = (y1, y2, x = COL.dotX) => {
  const span = Math.abs(y2 - y1);
  // a cubic with both handles 4/3 of the bulge out reaches exactly the bulge at its middle
  const bulge = Math.min(COL.bulge, 8 + span * 0.12);
  return `M${x} ${y1}C${x - bulge * 1.33} ${y1} ${x - bulge * 1.33} ${y2} ${x} ${y2}`;
};
