// Le banc de la bronche — UE 2.8, processus obstructifs.
// Une pompe pousse l'air à chaque cycle ; une vanne à iris le laisse entrer
// largement et se referme au retour. Ce qui n'est pas ressorti s'accumule
// sous le piston du cylindre : c'est la distension.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import { kitScript } from "../../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 760;
const HEIGHT = 430;

const PLATE = { x: -158, y: -74, w: 330, d: 148, r: 8 };
const PLATE_H = 12;
const FOOT_H = 5;

/* --- la pompe (le thorax) --- */
const PUMP = [-108, 2];
const PUMP_R = 21;
const PUMP_BASE = 14;
const PUMP_TOP = 94;
const PISTON_LOW = 24;
const PISTON_HIGH = 74;
const ROD_TOP = 122;

/* --- le conduit --- */
const DUCT_Z = 18;
const DUCT_H = 14;

/* --- la vanne à iris (la bronche) --- */
const IRIS = [10, 2];
const IRIS_R = 30;
const IRIS_Z = 16;
const IRIS_TOP = 46;
const BORE = 14;          // alésage : la lumière maximale
const BLADES = 7;
const KNOB = [10, 52];

/* --- le cylindre de mesure (l'alvéole) --- */
const TUBE = [118, 2];
const TUBE_R = 24;
const TUBE_BASE = 14;
const TUBE_TOP = 112;
const PIST_LOW = 22;
const PIST_RISE = 68;

/* --- le cadran --- */
const DIAL = [58, -46];
const DIAL_R = 19;
const DIAL_Z = 64;
const DIAL_H = 10;
const DIAL_TOP = DIAL_Z + DIAL_H;

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    [PUMP[0], PUMP[1], ROD_TOP + 4],
    [TUBE[0] + TUBE_R, TUBE[1], TUBE_TOP + 10],
    [DIAL[0], DIAL[1], DIAL_TOP + 2],
  ],
  WIDTH,
  HEIGHT,
  { pad: 26, azimuth: 44 },
);

const at = (point) => k.iso(point, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (points) => [...points].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

/* ============ le modèle : tout vient d'ici ============ */
// Rayon de référence d'une bronche segmentaire, en millimètres.
const R0 = 4.0;
const MODEL = `
const R0 = ${R0};
// L'inspiration ouvre la bronche, l'expiration la referme : c'est pour ça
// que l'air entre encore quand il ne sort plus.
const rInsp = (obs) => R0 * (1 - 0.30 * obs);
const rExpi = (obs) => R0 * (1 - 0.92 * obs);
// Poiseuille : le débit suit la puissance quatrième du rayon.
const flow = (r) => Math.pow(r / R0, 4);
// Rapport inspiration / expiration : il s'allonge quand ça se bouche.
const share = (obs) => { const e = 2 + obs; return { insp: 1 / (1 + e), expi: e / (1 + e) }; };
const trappedAt = (obs) => {
  const s = share(obs);
  const inflow = s.insp * flow(rInsp(obs));
  const outflow = s.expi * flow(rExpi(obs));
  if (outflow <= 0) return 1;
  return Math.max(0, Math.min(1, (inflow / outflow - 1) / 6));
};
// Lumière utile au fil du cycle : ouverte à l'inspiration, fermée au retour.
const lumenAt = (obs, phase) => {
  const s = share(obs);
  const open = rInsp(obs) / R0, shut = rExpi(obs) / R0;
  if (phase < s.insp) return shut + (open - shut) * Math.sin(Math.PI * phase / s.insp);
  return shut + (open - shut) * 0.12 * Math.sin(Math.PI * (1 - (phase - s.insp) / s.expi));
};
`;

/* ============ la plaque de base ============ */
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 24))) {
    out.push(S(k.cylinder(x, y, 7.2, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.6, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid", inner: k.sideSeam(PLATE, -4, P) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 11);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.3, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));

  // réglette graduée le long du bord avant
  const strip = { x: -138, y: PLATE.y + 6, w: 290, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 5, 5, strip.y + strip.d - 0.8, 0.6, [2, 3.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));

  // plaque signalétique, trois filets gravés
  const tag = { x: -148, y: 46, w: 58, d: 18, r: 2 };
  out.push(S(k.slabOf(tag, 0, 0.8, P, 3, 0.3), { tone: "lo", crease: "none" }));
  out.push(L([6, 10, 14].map((dy) => k.lineOnTop([tag.x + 5, tag.y + dy], [tag.x + tag.w - 5 - (dy === 14 ? 16 : 0), tag.y + dy], 0.8, P)).join(""), { tone: "faint", free: "both" }));
  out.push(D([at([tag.x + 3, tag.y + 3, 0.8]), at([tag.x + tag.w - 3, tag.y + tag.d - 3, 0.8])], { size: 0.4, tone: "lo" }));
  return out.join("");
}

/* ============ la pompe ============ */
function pump() {
  const out = [];
  const [x, y] = PUMP;
  out.push(S(k.cylinder(x, y, 26, 0, PUMP_BASE, P, 36, 0.8), { tone: "lo" }));
  out.push(L(k.ring(x, y, 22, PUMP_BASE, P, 36), { tone: "faint" }));
  out.push(D(k.circleRing(x, y, 23, 6).map(([px, py]) => at([px, py, PUMP_BASE])), { size: 0.45, tone: "lo" }));
  // corps, avec ses frettes
  out.push(S(k.cylinder(x, y, PUMP_R, PUMP_BASE, PUMP_TOP - PUMP_BASE, P, 44, 0.6), { tone: "mid", crease: "lo" }));
  for (const z of [34, 54, 74]) out.push(L(k.sideArc(x, y, PUMP_R, z, P, 22), { tone: "faint" }));
  // bride haute et son joint
  out.push(S(k.cylinder(x, y, PUMP_R + 2.4, PUMP_TOP - 6, 6, P, 44, 0.5), { tone: "mid" }));
  out.push(L(k.ring(x, y, PUMP_R - 1.6, PUMP_TOP, P, 40), { tone: "lo" }));
  out.push(D(k.circleRing(x, y, PUMP_R - 0.4, 8).map(([px, py]) => at([px, py, PUMP_TOP])), { size: 0.42, tone: "lo" }));
  // orifice d'entrée, avec sa grille
  const inlet = { x: x - 44, y: y - 6, w: 26, d: 12, r: 6 };
  out.push(S(k.slabOf(inlet, 22, 12, P, 5, 0.5), { tone: "mid" }));
  out.push(S(k.slabOf({ x: inlet.x - 5, y: inlet.y - 2, w: 6, d: 16, r: 2 }, 20, 16, P, 4, 0.4), { tone: "lo" }));
  out.push(D(k.dotGrid(inlet.x - 3.6, inlet.y + 1.4, 2, 4, 3.1, 36, P), { size: 0.38, tone: "lo" }));
  return out.join("");
}

function piston(z) {
  const out = [];
  const [x, y] = PUMP;
  out.push(S(k.cylinder(x, y, PUMP_R - 2.2, z, 5.6, P, 40, 0.5), { tone: "hi", crease: "lo" }));
  out.push(L(k.ring(x, y, PUMP_R - 6, z + 5.6, P, 36), { tone: "faint" }));
  out.push(S(k.cylinder(x, y, 3.2, z + 5.6, ROD_TOP - z - 5.6, P, 20), { tone: "hi", crease: "none" }));
  out.push(S(k.cylinder(x, y, 8, ROD_TOP, 7, P, 32, 0.6), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, 8, ROD_TOP, ROD_TOP + 7, 34, P, 0.35), { tone: "lo" }));
  out.push(L(k.ring(x, y, 4.4, ROD_TOP + 7, P, 24), { tone: "lo" }));
  out.push(D([at([x, y, ROD_TOP + 7])], { size: 0.5, tone: "hi" }));
  return out.join("");
}

/* ============ le conduit ============ */
function duct() {
  const out = [];
  const bar = { x: PUMP[0] + 6, y: PUMP[1] - 7, w: IRIS[0] - PUMP[0] - 6, d: 14, r: 7 };
  out.push(S(k.slabOf(bar, DUCT_Z, DUCT_H, P, 7, 0.5), { tone: "mid", crease: "lo" }));
  for (const cx of [-62, -26]) {
    const collar = { x: cx - 4, y: bar.y - 2.6, w: 8, d: bar.d + 5.2, r: 3 };
    out.push(S(k.slabOf(collar, DUCT_Z - 1.4, DUCT_H + 2.8, P, 4, 0.4), { tone: "lo" }));
    out.push(D([at([cx, collar.y + 1.6, DUCT_Z + DUCT_H + 1.4]), at([cx, collar.y + collar.d - 1.6, DUCT_Z + DUCT_H + 1.4])], { size: 0.42, tone: "lo" }));
  }
  // prise de pression, avec son bouchon
  out.push(S(k.cylinder(-44, bar.y + 2, 4.2, DUCT_Z + DUCT_H, 9, P, 24, 0.4), { tone: "mid" }));
  out.push(L(k.knurl(-44, bar.y + 2, 4.2, DUCT_Z + DUCT_H + 4, DUCT_Z + DUCT_H + 9, 18, P, 0.3), { tone: "lo" }));
  out.push(D([at([-44, bar.y + 2, DUCT_Z + DUCT_H + 9])], { size: 0.42, tone: "lo" }));
  return out.join("");
}

/* ============ la vanne à iris ============ */
function irisBody() {
  const out = [];
  const [x, y] = IRIS;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: x - IRIS_R, y: y - IRIS_R, w: IRIS_R * 2, d: IRIS_R * 2, r: IRIS_R }, IRIS_Z, 0.1, P)}" style="filter:blur(5px)"/>`);
  out.push(S(k.cylinder(x, y, IRIS_R, IRIS_Z, IRIS_TOP - IRIS_Z, P, 56, 0.8), { tone: "mid", crease: "lo" }));
  out.push(L(k.sideArc(x, y, IRIS_R, IRIS_Z + 8, P, 28), { tone: "faint" }));
  out.push(L(k.sideArc(x, y, IRIS_R, IRIS_Z + 20, P, 28), { tone: "faint" }));
  out.push(L(k.ring(x, y, IRIS_R - 3.2, IRIS_TOP, P, 56), { tone: "lo" }));
  out.push(L(k.ring(x, y, BORE + 2.6, IRIS_TOP, P, 48), { tone: "lo" }));
  // vis de couvercle
  out.push(D(k.circleRing(x, y, IRIS_R - 6.4, 8).map(([px, py]) => at([px, py, IRIS_TOP])), { size: 0.45, tone: "lo" }));
  out.push(L(k.circleRing(x, y, IRIS_R - 6.4, 8).map(([px, py]) => k.ring(px, py, 1.9, IRIS_TOP, P, 12)).join(""), { tone: "faint" }));
  // came de commande et ses lumières de guidage
  out.push(L(k.ring(x, y, IRIS_R - 7.5, IRIS_TOP, P, 48), { tone: "faint" }));
  out.push(L(k.circleRing(x, y, IRIS_R - 7.5, 4).map(([px, py]) =>
    k.lineOnTop([x + (px - x) * 0.62, y + (py - y) * 0.62], [px, py], IRIS_TOP, P)).join(""), { tone: "faint" }));
  // alésage : le fond du logement, que les mâchoires découvrent
  out.push(S(k.cylinder(x, y, BORE, IRIS_TOP - 2.6, 2.6, P, 44), { tone: "lo", crease: "none" }));
  return out.join("");
}

function knob() {
  const out = [];
  const [x, y] = KNOB;
  // embase et bielle vers la vanne
  out.push(S(k.slabOf({ x: x - 7, y: y - 6, w: 14, d: 12, r: 3 }, 0, 10, P, 4, 0.5), { tone: "lo" }));
  out.push(S(k.slabOf({ x: x - 3, y: IRIS[1] + 26, w: 6, d: y - IRIS[1] - 26 + 2, r: 3 }, 20, 5, P, 3, 0.4), { tone: "lo", crease: "none" }));
  out.push(D([at([x, IRIS[1] + 28, 25]), at([x, y - 2, 25])], { size: 0.42, tone: "lo" }));
  out.push(S(k.cylinder(x, y, 11, 10, 11, P, 40, 0.7), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, 11, 10, 21, P, 44, 0.35), { tone: "lo" }));
  out.push(L(k.ring(x, y, 5.4, 21, P, 28), { tone: "lo" }));
  out.push(D([at([x, y, 21])], { size: 0.5, tone: "hi" }));
  // cadran de réglage gravé dans la plaque
  const ticks = k.radialTicks(x, y, 17, 20, 5, 0, [1.6, 3.4], P, Math.PI * 0.4, Math.PI * 1.2);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 17, 0, P, 44), { tone: "faint" }));
  return out.join("");
}

/* ============ le cylindre de mesure ============ */
function tube() {
  const out = [];
  const [x, y] = TUBE;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: x - 29, y: y - 29, w: 58, d: 58, r: 29 }, 0, 0.1, P)}" style="filter:blur(5px)"/>`);
  out.push(S(k.cylinder(x, y, 29, 0, TUBE_BASE, P, 40, 0.8), { tone: "lo" }));
  out.push(L(k.ring(x, y, 25, TUBE_BASE, P, 40), { tone: "faint" }));
  out.push(D(k.circleRing(x, y, 26, 6).map(([px, py]) => at([px, py, TUBE_BASE])), { size: 0.45, tone: "lo" }));
  // conduit d'arrivée depuis la vanne
  const feed = { x: IRIS[0] + 18, y: y - 6, w: x - 25 - IRIS[0] - 18, d: 12, r: 6 };
  out.push(S(k.slabOf(feed, 6, 11, P, 6, 0.5), { tone: "mid", crease: "lo" }));
  out.push(D([at([feed.x + 4, y, 17]), at([feed.x + feed.w - 4, y, 17])], { size: 0.42, tone: "lo" }));
  // corps
  out.push(S(k.cylinder(x, y, TUBE_R, TUBE_BASE, TUBE_TOP - TUBE_BASE, P, 52, 0.6), { tone: "mid", crease: "faint" }));
  for (const z of [38, 62, 86]) out.push(L(k.sideArc(x, y, TUBE_R, z, P, 26), { tone: "faint" }));
  // repère du niveau de repos
  out.push(L(k.sideArc(x, y, TUBE_R, PIST_LOW + 5.6, P, 26), { tone: "hi" }));
  out.push(D([at([x - TUBE_R, y, PIST_LOW + 5.6]), at([x + TUBE_R, y, PIST_LOW + 5.6])], { size: 0.45, tone: "hi" }));
  // couronne haute et évent
  out.push(S(k.cylinder(x, y, TUBE_R + 2.2, TUBE_TOP - 6, 6, P, 52, 0.5), { tone: "mid" }));
  out.push(L(k.ring(x, y, TUBE_R - 2, TUBE_TOP, P, 44), { tone: "lo" }));
  out.push(D(k.circleRing(x, y, TUBE_R + 0.6, 8).map(([px, py]) => at([px, py, TUBE_TOP])), { size: 0.42, tone: "lo" }));
  return out.join("");
}

function float(z) {
  const out = [];
  const [x, y] = TUBE;
  out.push(S(k.cylinder(x, y, TUBE_R - 2.4, z, 5.6, P, 48, 0.5), { tone: "hi", crease: "lo", lit: true }));
  out.push(L(k.ring(x, y, TUBE_R - 7, z + 5.6, P, 40), { tone: "lit" }));
  out.push(S(k.cylinder(x, y, 2.8, z + 5.6, 14, P, 18), { tone: "hi", crease: "none", lit: true }));
  out.push(D([at([x, y, z + 19.6])], { size: 0.5, tone: "lit" }));
  return out.join("");
}

/* ============ le cadran ============ */
function dial() {
  const out = [];
  const [x, y] = DIAL;
  out.push(S(k.slabOf({ x: x - 9, y: y - 9, w: 18, d: 18, r: 3 }, 0, 8, P, 4, 0.6), { tone: "lo" }));
  out.push(D([at([x - 5, y - 5, 8]), at([x + 5, y + 5, 8])], { size: 0.42, tone: "lo" }));
  out.push(S(k.cylinder(x, y, 4.2, 8, DIAL_Z - 8, P, 24), { tone: "mid", crease: "none" }));
  out.push(L([26, 44].map((z) => k.sideArc(x, y, 4.2, z, P, 14)).join(""), { tone: "faint" }));
  out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 56, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, DIAL_R, DIAL_TOP - 3.2, DIAL_TOP, 72, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, DIAL_R, DIAL_TOP - 3.2, P, 32), { tone: "faint" }));
  out.push(L(k.ring(x, y, DIAL_R - 2.4, DIAL_TOP, P, 56), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, DIAL_R - 3.2, 40, 5, DIAL_TOP, [1.3, 2.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.7, DIAL_TOP, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 9.5], DIAL_TOP, P, "x"), "%", { size: 2.6, tone: "lo", anchor: "middle" }));
  return out.join("");
}

const needleAt = (share) => {
  const angle = (-0.62 + share * 1.24) * Math.PI;
  const [x, y] = DIAL;
  return k.lineOnTop(
    [x - Math.sin(angle) * 1.7, y + Math.cos(angle) * 1.7],
    [x + Math.sin(angle) * (DIAL_R - 2.4), y - Math.cos(angle) * (DIAL_R - 2.4)],
    DIAL_TOP + 0.2,
    P,
  );
};

/* --- les mâchoires : dessinées une fois au repos, elles coulissent --- */
const JAW_T = BORE - 2;            // course : à fond, elles se touchent au centre
function jawPlan(side) {
  const [x, y] = IRIS;
  if (side === "e") return { x: x + BORE - 1, y: y - 9, w: 17, d: 18, r: 2 };
  if (side === "w") return { x: x - BORE + 1 - 17, y: y - 9, w: 17, d: 18, r: 2 };
  if (side === "n") return { x: x - 9, y: y - BORE + 1 - 17, w: 18, d: 17, r: 2 };
  return { x: x - 9, y: y + BORE - 1, w: 18, d: 17, r: 2 };
}
function jaw(side) {
  const plan = jawPlan(side);
  const out = [S(k.slabOf(plan, IRIS_TOP, 5, P, 3, 0.5), { tone: "hi", crease: "lo" })];
  const mid = [plan.x + plan.w / 2, plan.y + plan.d / 2];
  out.push(L(k.planOutline(k.insetPlan(plan, 3.4), IRIS_TOP + 5, P, 3), { tone: "faint" }));
  out.push(D([at([mid[0], mid[1], IRIS_TOP + 5])], { size: 0.45, tone: "lo" }));
  return `<g data-jaw="${side}">${out.join("")}</g>`;
}
const JAWS = ["n", "e", "w", "s"]
  .map((side) => { const pl = jawPlan(side); return { side, mid: [pl.x + pl.w / 2, pl.y + pl.d / 2] }; })
  .sort((a, b) => k.depthOf([a.mid[0], a.mid[1], IRIS_TOP], P) - k.depthOf([b.mid[0], b.mid[1], IRIS_TOP], P))
  .map((item) => jaw(item.side))
  .join("");

const IRIS_C = at([IRIS[0], IRIS[1], IRIS_TOP]);

const start = { obs: 0.5 };
const startTrap = (() => {
  const s = (obs) => { const e = 2 + obs; return { insp: 1 / (1 + e), expi: e / (1 + e) }; };
  const rI = (obs) => R0 * (1 - 0.30 * obs);
  const rE = (obs) => R0 * (1 - 0.92 * obs);
  const f = (r) => Math.pow(r / R0, 4);
  const sh = s(start.obs);
  const inflow = sh.insp * f(rI(start.obs));
  const outflow = sh.expi * f(rE(start.obs));
  return Math.max(0, Math.min(1, (inflow / outflow - 1) / 6));
})();

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Un banc d'essai sur une plaque. À gauche, une pompe à piston pousse l'air dans un conduit. Au centre, une vanne à mâchoires dont la molette règle le degré d'obstruction : les quatre mâchoires s'écartent quand la pompe aspire et se referment sur la lumière quand elle refoule. À droite, un cylindre de mesure dont le piston flottant monte de tout ce qui n'est pas ressorti, et un cadran qui affiche ce volume piégé.",
  body: [
    plate(),
    pump(),
    duct(),
    knob(),
    irisBody(),
    `<g data-part="hole">${S(k.cylinder(IRIS[0], IRIS[1], BORE - 1.2, IRIS_TOP, 0.4, P, 44), { tone: "lo", crease: "none", flat: true })}${L(k.ring(IRIS[0], IRIS[1], BORE - 1.2, IRIS_TOP + 0.4, P, 44), { tone: "lit" })}</g>`,
    JAWS,
    tube(),
    `<g data-part="piston" transform="${k.translateAlong(P, [0, 0, PISTON_HIGH - PISTON_LOW])}">${piston(PISTON_LOW)}</g>`,
    `<g data-part="float" transform="${k.translateAlong(P, [0, 0, startTrap * PIST_RISE])}">${float(PIST_LOW)}</g>`,
    dial(),
    `<path data-part="needle" class="iso-line" data-tone="lit" d="${needleAt(startTrap)}" style="stroke-width:1.1"/>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const DIAL = ${JSON.stringify(DIAL)}, DIAL_R = ${DIAL_R}, DIAL_TOP = ${DIAL_TOP};
const PISTON_LOW = ${PISTON_LOW}, PISTON_HIGH = ${PISTON_HIGH}, PIST_RISE = ${PIST_RISE};
const BORE = ${BORE};
const IRIS_C = ${JSON.stringify(IRIS_C)}, JAW_T = ${JAW_T};
${MODEL}
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const hole = svg.querySelector('[data-part="hole"]');
const jaws = { e: svg.querySelector('[data-jaw="e"]'), w: svg.querySelector('[data-jaw="w"]'),
  n: svg.querySelector('[data-jaw="n"]'), s: svg.querySelector('[data-jaw="s"]') };
const pistonG = svg.querySelector('[data-part="piston"]');
const floatG = svg.querySelector('[data-part="float"]');
const needle = svg.querySelector('[data-part="needle"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const needleAt = ${needleAt.toString().split("k.").join("")};

let obs = ${start.obs}, want = obs;
let trapped = ${startTrap};
let phase = 0, last = 0, touring = true, visible = false, idle = 0;
const CYCLE = 2.4;

function draw() {
  const lum = lumenAt(obs, phase);
  const scale = clamp(lum, 0.06, 1);
  hole.setAttribute("transform", "translate(" + IRIS_C[0].toFixed(2) + "," + IRIS_C[1].toFixed(2) + ") scale(" + scale.toFixed(4) + ") translate(" + (-IRIS_C[0]).toFixed(2) + "," + (-IRIS_C[1]).toFixed(2) + ")");
  const travel = JAW_T * (1 - scale);
  jaws.e.setAttribute("transform", translateAlong(P, [-travel, 0, 0]));
  jaws.w.setAttribute("transform", translateAlong(P, [travel, 0, 0]));
  jaws.n.setAttribute("transform", translateAlong(P, [0, travel, 0]));
  jaws.s.setAttribute("transform", translateAlong(P, [0, -travel, 0]));
  const s = share(obs);
  const up = phase < s.insp ? Math.sin(Math.PI * phase / s.insp) : 0;
  const pz = PISTON_HIGH - up * (PISTON_HIGH - PISTON_LOW);
  pistonG.setAttribute("transform", translateAlong(P, [0, 0, pz - PISTON_LOW]));
  floatG.setAttribute("transform", translateAlong(P, [0, 0, trapped * PIST_RISE]));
  needle.setAttribute("d", needleAt(trapped));
  const debit = Math.round(flow(rExpi(obs)) / Math.max(1e-6, flow(rInsp(obs))) * 100);
  const text = "obstruction " + Math.round(obs * 100) + " % · expiration " + debit + " % · piégé +" + Math.round(trapped * 100) + " %";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(Math.round(obs * 100)));
  stage.setAttribute("aria-valuetext", text);
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring && !calm) want = 0.5 - 0.5 * Math.cos(now / 5200);
  obs += (want - obs) * (1 - Math.exp(-dt / 0.30));
  if (Math.abs(want - obs) < 0.002) obs = want;
  if (!calm) phase = (phase + dt / CYCLE) % 1;
  const target = trappedAt(obs);
  trapped += (target - trapped) * (1 - Math.exp(-dt / 1.6));
  if (Math.abs(target - trapped) < 0.002) trapped = target;
  draw();
  frame = visible && !calm ? requestAnimationFrame(tick) : 0;
}
let frame = 0;
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => {
  touring = false; want = clamp(next, 0, 1);
  clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; run(); }, 4200);
  run();
};
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) { touring = false; phase = 0.18; }
stage.addEventListener("pointermove", (event) => {
  const box = svg.getBoundingClientRect();
  steer(clamp(((event.clientX - box.left) / box.width - 0.18) / 0.64, 0, 1));
});
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowUp") to = want + 0.1;
  if (event.key === "ArrowLeft" || event.key === "ArrowDown") to = want - 0.1;
  if (event.key === "Home") to = 0;
  if (event.key === "End") to = 1;
  if (to === null) return;
  event.preventDefault();
  steer(to);
});
draw();
`;

const body = k.plateHtml({
  fig: "Fig 2",
  title: "Le banc de la bronche",
  hint: "Survolez : le degré d'obstruction",
  readout: `obstruction ${Math.round(start.obs * 100)} % · expiration ${Math.round((Math.pow((1 - 0.92 * start.obs), 4) / Math.pow((1 - 0.30 * start.obs), 4)) * 100)} % · piégé +${Math.round(startTrap * 100)} %`,
  keys: [
    { mark: "lit", label: "Le piston flottant et l'aiguille : le volume qui ne ressort pas" },
    { mark: "raised", label: "Les mâchoires de la vanne : la paroi qui se referme sur la lumière" },
    { mark: "dim", label: "Le repère gravé sur le cylindre : le niveau de repos" },
  ],
  caption:
    "La pompe pousse l'air à chaque cycle. Les mâchoires s'écartent quand elle aspire et se referment quand elle refoule, parce qu'une bronche n'est pas rigide : elle est tirée ouverte à l'inspiration et comprimée à l'expiration. Comme le débit suit la puissance quatrième du rayon, une lumière réduite de moitié ne laisse plus passer qu'un seizième du débit : l'air entre encore et ne ressort plus. Le piston monte de la différence, cycle après cycle, jusqu'à ce que la distension elle-même pousse assez fort pour vider autant qu'on remplit.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Banc de la bronche : les flèches règlent le degré d'obstruction" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(start.obs * 100)}">${svg}</div>`,
});

const name = theme === "light" ? "bronche-light.html" : "bronche.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Le banc de la bronche", theme, body, script: kitScript() + live, width: 820 }));
console.log("wrote", name);
