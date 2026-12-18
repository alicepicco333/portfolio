// The practice graph, shared by the home map, the header mark and the project pages.
// Skills have no parent nodes: each links to the ones it actually feeds into. Positions are
// hand-placed in 3D (x, y, z in -1…1) so the shape stays asymmetric.
// `work` lists the projects (by id) where each skill shows up, every project on the site included (since December 2026
// also the seven earlier ones, from their own tags); `tools` are the methods and tools behind the skill, taken from
// what those projects actually used. The verbs under About leave the earlier projects out (components/Verbs).
// Ten skills since the November 2026 audit (eleven with speculative design, added for Glove, Visor, Rover): semantic web joined ontologies, digital humanities joined
// digital archives, cultural analytics joined data visualization, and creative coding and performance
// joined live coding, so the HCI side of the map carries the weight of the selected work.
export const NODES = [
  { id: "anth", label: "Ethnography", p: [-0.9, -0.7, 0.3], work: ["0"], tools: ["Fieldwork", "Critical theory"] },
  { id: "ur", label: "User research", p: [-0.2, -0.85, 0.55], work: ["20", "17", "22"], tools: ["Interviews", "Personas", "Think-aloud tests"] },
  { id: "arch", label: "Digital archives", p: [-0.95, 0.55, -0.5], work: ["13", "0", "1", "21"], tools: ["Cataloging", "METS and EAD3", "Digitization"] },
  { id: "onto", label: "Ontologies", p: [-0.55, 0.8, -0.75], work: ["12", "2"], tools: ["OWL", "RDF", "SPARQL", "Wikidata"] },
  { id: "hci", label: "HCI", p: [0.15, -0.55, 0.35], work: ["18", "20", "17", "22"], tools: ["Usability testing", "SUS", "Critical data studies"] },
  { id: "ux", label: "UX design", p: [0.55, -0.8, 0.15], work: ["20", "23", "11", "0"], tools: ["Figma", "Prototyping", "Information architecture"] },
  { id: "ixd", label: "Interaction design", p: [0.35, -0.05, 0.75], work: ["18", "20", "23", "0", "22"], tools: ["Multimodal interaction", "Arduino"] },
  { id: "dv", label: "Data visualization", p: [0.05, 0.2, -0.35], work: ["12", "3", "15"], tools: ["D3.js", "Web scraping", "CLIP"] },
  { id: "vis", label: "Visual design", p: [0.85, -0.35, -0.25], work: ["11", "23", "0", "20"], tools: ["Typography", "Visual identity"] },
  { id: "spec", label: "Speculative design", p: [0.7, 0.2, 0.55], work: ["18"], tools: ["Worldbuilding", "Personas", "Design fiction"] },
  { id: "live", label: "Live coding", p: [0.45, 0.95, -0.3], work: ["14", "5", "10"], tools: ["Hydra", "Audio-reactive visuals", "Projection"] },
];

export const EDGES = [
  ["anth", "ur"], ["anth", "arch"], ["arch", "onto"], ["arch", "dv"],
  ["ur", "hci"], ["hci", "ux"], ["hci", "ixd"], ["ux", "vis"],
  ["dv", "vis"], ["dv", "live"], ["ixd", "live"], ["ixd", "spec"],
];

export const neighbours = (id) => EDGES.filter((e) => e.includes(id)).map((e) => (e[0] === id ? e[1] : e[0]));
export const nodeOf = (id) => NODES.find((n) => n.id === id);
export const labelOf = (id) => nodeOf(id).label;

// Skills a project draws on, in graph order.
export const skillsOfProject = (projectId) => NODES.filter((n) => n.work.includes(projectId));

// The skills fall into five named clusters. Their order is also the order of the spokes on a
// project sigil and of the anchors around the work wheel.
export const CLUSTERS = [
  { id: "listening", label: "Listening", skills: ["anth", "ur", "hci"] },
  { id: "shaping", label: "Shaping", skills: ["ux", "vis", "ixd", "spec"] },
  { id: "playing", label: "Playing", skills: ["live"] },
  { id: "counting", label: "Counting", skills: ["dv"] },
  { id: "ordering", label: "Ordering", skills: ["onto", "arch"] },
];
export const RING = CLUSTERS.flatMap((c) => c.skills);
export const clusterOf = (id) => CLUSTERS.find((c) => c.skills.includes(id));

// One line per skill for the map's card.
export const SKILL_NOTES = {
  anth: "Fieldwork and participant observation: how people actually live with technology, observed rather than assumed.",
  ur: "Interviews, personas and think-aloud tests that turn what people need into design decisions.",
  hci: "Usability testing and a critical eye on how interfaces shape what people can do.",
  ux: "Information architecture, flows and prototypes in Figma, taken through to tested screens.",
  vis: "Typography, layout and visual identity that carry a project's tone.",
  ixd: "How an interface responds: states, transitions and multimodal input, prototyped and tested.",
  spec: "Worlds built from research, with personas and design fiction, to design for needs and places that do not exist yet.",
  live: "Code as a material for image and sound: audio-reactive visuals in Hydra, written live and projected for an audience.",
  dv: "Charts, maps and interactive views in D3, built from scraped data and CLIP image labels, that make culture explorable at scale.",
  onto: "OWL models and linked data in RDF, SPARQL and Wikidata that make a domain classifiable and queryable, as in The Meme Ontology.",
  arch: "METS and EAD3 metadata for digitized collections, and object records with their sources, so archives stay findable.",
};

// The practice map over the list (components/PracticeGraph): a fixed, hand-placed layout, drawn in a 1440 x 920 frame and
// stretched to the screen (only the distances stretch; names keep their size). Every skill sits on a grid of five even
// columns and no two links cross: the ring of seven (ethnography, user research, HCI, UX design, visual design, data
// visualization, digital archives) runs round the edge, the HCI path (HCI, interaction design, live coding) down the
// middle, speculative design under interaction design, ontologies outside the archives.
export const MAP = {
  W: 1440,
  H: 920,
  pos: {
    hci: [630, 100],
    ur: [250, 230], ux: [1010, 230],
    ixd: [660, 400],
    anth: [40, 500], vis: [1220, 500],
    spec: [470, 560],
    live: [820, 640],
    onto: [230, 690],
    arch: [300, 860], dv: [1000, 860],
  },
  // where each name sits beside its point, so no link runs through a name: right unless named here. HCI's links leave
  // it to both sides, so its name stands over it; Digital archives' run left, up and right, so its name hangs under it;
  // User research's link to HCI rises to the right, so its name stands to the left; Speculative design's one link rises
  // to the right close over where its name would start, so its name hangs under it
  side: { hci: "above", arch: "below", ur: "left", spec: "below" },
};

// Rotate a 3D point and project it onto a W×H canvas.
export function project3d([x, y, z], ay, ax, g) {
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const y1 = y * cx - z1 * sx;
  const z2 = y * sx + z1 * cx;
  const scale = 2.8 / (2.8 + z2); // perspective
  return { x: g.W / 2 + x1 * scale * g.sx, y: g.H / 2 + g.dy + y1 * scale * g.sy, z: z2, scale };
}
