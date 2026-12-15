// How late it is in Amsterdam, and what the room looks like then. No three.js here: the waiting screen needs it too.
// night: 0 by day, 1 at night
export const amsterdam = () => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()).split(":").map(Number);
  const t = h + m / 60;
  const night = t < 6 || t >= 21 ? 1 : t < 8 ? (8 - t) / 2 : t > 17 ? (t - 17) / 4 : 0;
  return { text: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, night };
};

// the same mix the scene makes (in linear light), as CSS colours
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const out = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const hex = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const mix = (a, b, t) => `rgb(${hex(a).map((v, i) => out(v + (hex(b)[i] - v) * t)).join(" ")})`;
export const DAY = "#d5d6db";
export const DUSK = "#8f91c4";
export const NIGHT = "#0e0e10";
// The wall goes from day grey to night through neutral greys (the dusk shows in the light on the objects, not on the
// wall). It passes the middle greys quickly, and it skips the band of greys where neither near-black nor light text
// reaches 4.5:1 with a margin (wall luminance 0.142 to 0.2): there it steps over at the moment the text turns light.
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const L0 = lum(hex(DAY));
const L1 = lum(hex(NIGHT));
const C1 = (L0 - 0.2) / (L0 - L1);
const C2 = (L0 - 0.142) / (L0 - L1);
const curve = (n) => {
  const s = (x) => 1 / (1 + Math.exp(-12 * (x - 0.55)));
  const c = Math.min(1, Math.max(0, (s(n) - s(0)) / (s(1) - s(0))));
  if (c > C1 && c < C2) return c < (C1 + C2) / 2 ? C1 : C2;
  return c;
};
const wallLin = (n) => hex(DAY).map((v, i) => v + (hex(NIGHT)[i] - v) * curve(n));
export const wallRGB = (n) => wallLin(n).map(out);
// light text once the wall has stepped over
export const isDark = (n) => curve(n) >= C2;
// the name: ink on the light walls, light grey once the text turns light, night blue only when the wall is near black
export const nameAt = (n) => (isDark(n) ? { from: "#ecedf0", t: Math.min(1, Math.max(0, (curve(n) - 0.92) / 0.06)) } : { from: "#0e0e10", t: 0 });
export const roomAt = (n) => {
  const { from, t } = nameAt(n);
  return { background: `rgb(${wallRGB(n).join(" ")})`, color: mix(from, "#8c8cff", t) };
};
