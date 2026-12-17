// Where things go in the practice graph. The practices keep the hand-placed map of the first versions of the site
// (MAP in ../Graph/data: an open ring with HCI at its top, no two links crossing), normalised here to 0…1 of the
// field, so the resting graph is placed by CSS alone and is there in the first picture the list is drawn in.
// Names keep their size at every width; only the distances between points stretch.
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
// where each name sits beside its point: right, left, above or below
export const sideOf = (id) => MAP.side[id] || "right";
export const LINKS = EDGES.map(([a, b]) => ({ a, b, key: `${a}-${b}` }));
export const linked = (id) => new Set(EDGES.filter((e) => e.includes(id)).map((e) => (e[0] === id ? e[1] : e[0])));
// a practice's point grows with the projects it carries
export const dotR = (id) => 4 + 0.75 * Math.min(nodeOf(id).work.length, 4);

// The next practice from one, by arrow key, on the map: the nearest that way, keeping to the same row or column (an
// offset to the side counts five times), within 60 degrees of the arrow, or failing that anywhere on that side
export function nextOnMap(id, key, w, h) {
  const at = (n) => [(AT[n][0] / 100) * w, (AT[n][1] / 100) * h];
  const [x, y] = at(id);
  const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[key];
  const pick = (cone) => {
    let best = null;
    ORDER.forEach((n) => {
      if (n === id) return;
      const [nx, ny] = at(n);
      const along = (nx - x) * dir[0] + (ny - y) * dir[1];
      const across = Math.abs((nx - x) * dir[1] + (ny - y) * dir[0]);
      if (along <= 4 || across > along * cone) return;
      const score = along + across * 5;
      if (!best || score < best.score) best = { n, score };
    });
    return best && best.n;
  };
  return pick(Math.tan(Math.PI / 3)) || pick(Infinity) || id;
}

// ——— the projects of an open practice ———
const area = (a, b) => {
  const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  return x > 0 && y > 0 ? x * y : 0;
};
// does the segment a→b pass through the box (Liang-Barsky)
export const hits = ([ax, ay, bx, by], [x0, y0, x1, y1]) => {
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

// The open practice's step word: over its name or under it, at the name's start or end, the first place no link runs
// through and no other name or point is under (Ethnography's two links both leave to the right, so its word can only
// stand over the end of its name). A name over or under its point has the word beside it, on its line, so the graph
// needs no extra room at its top and bottom. Boxes are [x0, y0, x1, y1] in the field; above and below are the top and
// bottom of the point and name together.
export function placeVerb({ w, h, label, above, below, side, boxes, links, bounds, gap = 12 }) {
  const [start, end] = [label[0] + 7, label[2] - 7 - w];
  const up = above - gap - h;
  const down = below + gap;
  const level = (label[1] + label[3] - h) / 2;
  const beside = [[label[2] + gap, level], [label[0] - gap - w, level]];
  const tries = {
    right: [[start, up], [end, up], [start, down], [end, down]],
    left: [[end, up], [start, up], [end, down], [start, down]],
    above: [...beside, [start, up], [end, up]],
    below: [...beside, [start, down], [end, down]],
  }[side];
  let best = null;
  tries.forEach(([x, y], i) => {
    const b = [x, y, x + w, y + h];
    let cost = i;
    links.forEach((seg) => {
      if (hits(seg, [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3])) cost += 1e5;
    });
    boxes.forEach((o) => {
      if (area(b, o)) cost += 1e5;
    });
    if (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3]) cost += 1e5;
    if (!best || cost < best.cost) best = { cost, b };
  });
  return best.b;
}

// The projects hang off the open practice as a short column of names, each on a line from the practice: from the
// outer end of its name, or from its point, so a column can also stand over or under the name. Every column position
// from each start is tried; the one kept covers no label, verb or point, has no link of the graph under a name, stays
// inside the graph, keeps its lines out of the other names, and stands near the practice, level with it. Where one
// column finds no clear place (a practice with four projects in a crowded part of the graph), the names split into two
// columns from two starts, the first ones in one and the rest in the other, in their order.
//   origins: [{ dir, at: [x, y], min }] where lines can start, which way the column reads from there (1: names to the
//   right, -1: to the left) and how far out the column starts at least; items: [{ id, w, h, line, padY }] the names'
//   sizes; boxes: what no name may cover; lineBoxes: what no line should run through; links: [{ seg, near }] the
//   graph's links (near: drawn bold, as one of the open practice's own); bounds: [x0, y0, x1, y1]; split: two columns,
//   the first one holding this many names
// Costs: 1e5 and up for a name over something or struck through; 2e4 for a line through a name; under CLEAN is clean.
export const CLEAN = 1e4;
const grow4 = (b) => [b[0] - 4, b[1] - 4, b[2] + 4, b[3] + 4];
export function placeLeaves({ origins, items, boxes, lineBoxes, links, bounds, split = 0, mark = 14, pitch = 6 }) {
  // one column from one start; step: the grid in px (finer for one column, coarser for the many two-column tries).
  // A place is dropped as soon as it costs more than the best so far.
  const column = ({ dir, at: from, min }, list, more = null, step = 8) => {
    const [bx, lk, lb] = more ? [[...boxes, ...more.boxes], [...links, ...more.links], [...lineBoxes, ...more.boxes]] : [boxes, links, lineBoxes];
    const total = list.reduce((s, it) => s + it.h, 0) + (list.length - 1) * pitch;
    let best = null;
    for (let dx = min; dx <= 480; dx += 2 * step) {
      for (let off = -total - 240; off <= 240; off += step) {
        // near and level is better, but not so near that the lines are stubs
        let cost = Math.abs(dx - 90) * 1.2 + Math.abs(off + total / 2) * 0.9 + (dir < 0 ? 20 : 0);
        const cap = best ? best.cost : Infinity;
        // the names' boxes and line ends, built as objects only for a new best
        let y = from[1] + off;
        const x = from[0] + dir * dx;
        const bxs = list.map((it) => {
          const box = dir > 0 ? [x - 6, y, x + mark + it.w, y + it.h] : [x - mark - it.w, y, x + 6, y + it.h];
          y += it.h + pitch;
          return box;
        });
        for (let i = 0; i < list.length && cost < cap; i += 1) {
          const b = bxs[i];
          if (b[0] < bounds[0] || b[1] < bounds[1] || b[2] > bounds[2] || b[3] > bounds[3]) cost += 1e7;
          for (let j = 0; j < bx.length && cost < cap; j += 1) {
            const a = area(b, bx[j]);
            if (a) cost += 1e5 + a * 20;
          }
          // a link under a name strikes it through: as bad as covering a label
          const pad = [b[0] - 3, b[1] - 2, b[2] + 3, b[3] + 2];
          for (let j = 0; j < lk.length && cost < cap; j += 1) if (hits(lk[j].seg, pad)) cost += 1e5;
          const seg = [from[0], from[1], x, b[1] + list[i].line / 2 + list[i].padY];
          for (let j = 0; j < lb.length && cost < cap; j += 1) if (hits(seg, lb[j])) cost += 2e4;
          for (let j = 0; j < list.length && cost < cap; j += 1) if (j !== i && hits(seg, bxs[j])) cost += 2e4;
          for (let j = 0; j < lk.length && cost < cap; j += 1) if (crosses(seg, lk[j].seg)) cost += lk[j].near ? 500 : 200;
        }
        if (cost < cap) {
          const leaves = list.map((it, i) => ({ ...it, x, y: bxs[i][1] + it.line / 2 + it.padY, top: bxs[i][1], box: bxs[i], dir, from }));
          best = { cost, leaves };
        }
      }
    }
    return best;
  };
  let best = null;
  const keep = (b) => {
    if (!best || b.cost < best.cost) best = b;
  };
  if (!split) {
    origins.forEach((o) => keep(column(o, items)));
    return best;
  }
  // two columns: the first k names from one start, the rest from any start, placed around the first column's names
  // and lines
  const k = split;
  origins.forEach((o) => {
    const a = column(o, items.slice(0, k), null, 12);
    if (a.cost >= CLEAN) return;
    const more = { boxes: a.leaves.map((l) => grow4(l.box)), links: a.leaves.map((l) => ({ seg: [l.from[0], l.from[1], l.x, l.y], near: true })) };
    origins.forEach((p) => {
      const b = column(p, items.slice(k), more, 12);
      // two columns read as less of a group than one: a split has to buy a clear place
      keep({ cost: a.cost + b.cost + 150, leaves: [...a.leaves, ...b.leaves] });
    });
  });
  return best || { cost: Infinity, leaves: [] };
}
