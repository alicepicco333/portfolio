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
// wall). It passes the middle greys quickly: there neither near-black nor light text reaches 4.5:1.
const curve = (n) => {
  const s = (x) => 1 / (1 + Math.exp(-12 * (x - 0.55)));
  return Math.min(1, Math.max(0, (s(n) - s(0)) / (s(1) - s(0))));
};
const wallLin = (n) => hex(DAY).map((v, i) => v + (hex(NIGHT)[i] - v) * curve(n));
export const wallRGB = (n) => wallLin(n).map(out);
// light text once the wall is darker than the point where both inks are equally readable
export const isDark = (n) => {
  const [r, g, b] = wallLin(n);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.17;
};
// the name turns from ink to night blue as the wall darkens
export const nameMix = (n) => Math.min(1, Math.max(0, (curve(n) - 0.62) / 0.22));
export const roomAt = (n) => ({
  background: `rgb(${wallRGB(n).join(" ")})`,
  color: mix("#0e0e10", "#8c8cff", nameMix(n)),
});
