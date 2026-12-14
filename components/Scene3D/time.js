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
export const roomAt = (n) => ({
  background: n < 0.5 ? mix(DAY, DUSK, n * 2) : mix(DUSK, NIGHT, n * 2 - 1),
  color: mix("#0e0e10", "#8c8cff", Math.max(0, n * 1.6 - 0.6)),
});
export const isDark = (n) => n > 0.62;
