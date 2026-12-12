// Karakter 2D di Canvas2D, cel-shaded bertinta, mata + alis + mulut ekspresif.
// Dipakai untuk "Persimpangan Pagi" (pintar, bijak) dan "Kisah Aco' & Sepatu Diskon" (aco, ayah, penjual).
// Kanvas 600x1000, telapak kaki di y = 975, dewasa 800 px = 1,7 m, 3,5 tinggi kepala.
export const CARD_W = 600;
export const CARD_H = 1000;
export const SOLE_Y = 975;
export const SEAT_Y = 932; // pinggul saat duduk di tanah, di bibir lubang
export const ADULT_PX = 800; // tinggi kartu 1000 px = 2,125 m
export const INK = "#241726";
export const M_PER_PX = 1.7 / ADULT_PX; // 2,125 mm per piksel kartu dewasa berskala 1

const HEAD_H = ADULT_PX / 3.5; // 229 px
const HEAD_W = HEAD_H / 0.94; // kepala bean, tinggi/lebar 0,94
const LEG = HEAD_H * 1.4; // 320 px
const LIMB = 15; // ~0,06 lebar kepala
const LINE = 8; // garis tinta dasar
const CX = 300;

export type View = "depan" | "serong" | "samping" | "belakang"; // serong & samping menghadap KANAN
export type Face =
  | "netral" | "tenang" | "senyum" | "fokus" | "terburu" | "yakin" | "kaget"
  | "takut" | "sakit" | "menyesal" | "sadar" | "sedih" | "berpikir" | "lega" | "kesal";
export type Action = "berdiri" | "jalan" | "jatuh" | "duduk" | "napas" | "duduk_kursi";
export type Who = "pintar" | "bijak" | "aco" | "ayah" | "penjual";

/**
 * Gestur menimpa target lengan/kaki aksi dasar. Boleh digabung (array), mis. ["saku", "tendang"].
 * Gestur satu lengan memakai lengan DEKAT (s>0, sisi yang menghadap arah pandang) kecuali dijelaskan lain.
 */
export type Gesture =
  | "tempel_kaca" // kedua telapak menempel kaca di depan tubuh
  | "tarik_baju" // lengan dekat menarik ujung baju orang di sisinya
  | "tunjuk" // satu lengan menunjuk (bila digabung tarik_baju: lengan jauh)
  | "saku" // kedua tangan di saku
  | "tendang" // kaki dekat mengayun menendang, kaki tumpu lurus
  | "usap_kepala" // lengan dekat terangkat ke kepala orang di sisinya
  | "tepuk_bahu" // lengan dekat turun ke bahu orang di sisinya
  | "tangan_terbuka" // kedua telapak terbuka mempersilakan
  | "bawa_kotak" // kedua tangan membawa kotak sepatu di depan pinggang
  | "peluk_kotak" // kedua lengan memeluk kotak sepatu di pangkuan
  | "pangku"; // kedua tangan di pangkuan

export type Pose = {
  who: Who;
  view: View;
  action: Action;
  face: Face;
  flip?: boolean; // cermin: menghadap kiri
  phase?: number; // 0..1 siklus jalan
  lean?: number; // derajat condong ke depan; bawaan per karakter
  look?: number; // -1..1 lirikan
  blink?: boolean;
  dirt?: number; // 0..1 debu, noda, memar
  rim?: string; // cahaya tepi dalam (golden hour), mis. "#ffcf9e"
  mouth?: Mouth; // menimpa mulut bawaan wajah (untuk siklus bicara)
  gesture?: Gesture | Gesture[];
  tilt?: number; // derajat kepala miring (+ = ke arah kanan layar sebelum flip)
  nod?: number; // -1..1 anggukan: kepala turun + condong
  slump?: number; // 0..1 bahu merosot: bahu dan kepala turun, badan condong
};

type Cut = "tajam" | "rapi";

type Outfit = {
  skin: string; hair: string; jacket: string; inner: string; pants: string; shoes: string; accent: string;
  lean: { berdiri: number; jalan: number };
  stride: number; bob: number;
  // bentuk badan; nilai BASE = persis tokoh lama
  scale: number; // skala kartu terhadap dewasa (menjaga tinggi relatif)
  legK: number; // pengali panjang tungkai
  torsoH: number; // tinggi badan, pinggul → bahu
  armK: number; // pengali panjang lengan saat tergantung
  bodyW: number; // setengah lebar bahu (px)
  hemW: number; // setengah lebar ujung bawah baju
  hemDrop: number; // ujung bawah baju di bawah pinggul
  sleeve: number; // 0..1 panjang lengan baju sepanjang lengan atas
  rolled: boolean; // lengan digulung: pita manset
  pantsLen: number; // <=1: pipa pendek sepanjang paha→lutut; >1: celana panjang sampai pergelangan
  pantsW: [number, number]; // [tinta, isi] tebal pipa celana
  cut: Cut; // tajam = jambul menyapu, rapi = bulat
  tufts: boolean; // jambul acak di ubun-ubun
  neck: "kerah" | "bulat"; // kerah V + kancing, atau kaus berleher bulat
  pockets: boolean;
  apron: boolean;
  swing: number; // ayunan lengan saat jalan
  seatH: number; // tinggi pinggul dari lantai saat duduk di kursi (px kartu)
};

const BASE: Omit<Outfit, "skin" | "hair" | "jacket" | "inner" | "pants" | "shoes" | "accent" | "lean" | "stride" | "bob"> = {
  scale: 1, legK: 1, torsoH: 220, armK: 1, bodyW: 76, hemW: 84, hemDrop: 18,
  sleeve: 0.72, rolled: false, pantsLen: 0.7, pantsW: [48, 33],
  cut: "rapi", tufts: false, neck: "kerah", pockets: true, apron: false, swing: 0.8, seatH: 175,
};

export const OUTFITS: Record<Who, Outfit> = {
  pintar: {
    ...BASE,
    skin: "#eeb98e", hair: "#2a1d24", jacket: "#2e4067", inner: "#aeb8c6", pants: "#454b5a", shoes: "#2f2a33",
    accent: "#a8452f", // tali & tas selempang
    lean: { berdiri: 5, jalan: 7 }, stride: 92, bob: 20,
    cut: "tajam", swing: 1.35,
  },
  bijak: {
    ...BASE,
    skin: "#d9a074", hair: "#4a3329", jacket: "#d6b585", inner: "#f4e8cf", pants: "#7b5a43", shoes: "#4c3426",
    accent: "#5f7d5a", // syal hijau lumut, pembeda dari latar keemasan
    lean: { berdiri: 0, jalan: 1 }, stride: 64, bob: 12,
    hemW: 92, hemDrop: 40, cut: "rapi",
  },
  // Aco' ~9 th: 3,05 kepala, kaus hijau lumut, celana pendek selutut, jambul acak.
  aco: {
    ...BASE,
    skin: "#d9a074", hair: "#2a1d24", jacket: "#5f7d5a", inner: "#f4e8cf", pants: "#7b5a43", shoes: "#2f2a33",
    accent: "#5f7d5a",
    lean: { berdiri: 3, jalan: 5 }, stride: 58, bob: 16,
    scale: 0.82, legK: 0.78, torsoH: 190, armK: 0.86, bodyW: 64, hemW: 74, hemDrop: 10,
    sleeve: 0.34, pantsLen: 1, pantsW: [46, 32],
    cut: "rapi", tufts: true, neck: "bulat", pockets: false, swing: 1.05, seatH: 150,
  },
  // Ayah: tegap, kemeja biru lengan digulung, celana panjang abu.
  ayah: {
    ...BASE,
    skin: "#d9a074", hair: "#4a3329", jacket: "#2e4067", inner: "#aeb8c6", pants: "#454b5a", shoes: "#4c3426",
    accent: "#aeb8c6",
    lean: { berdiri: 0, jalan: 1 }, stride: 64, bob: 12,
    hemW: 88, hemDrop: 26, sleeve: 0.5, rolled: true, pantsLen: 2, pantsW: [42, 28],
    cut: "rapi", pockets: false, swing: 0.8, seatH: 175,
  },
  // Penjual: kemeja krem + celemek merah (warna stiker etalase), jambul rapi menyapu.
  penjual: {
    ...BASE,
    skin: "#eeb98e", hair: "#2a1d24", jacket: "#f4e8cf", inner: "#aeb8c6", pants: "#454b5a", shoes: "#4c3426",
    accent: "#a8452f",
    lean: { berdiri: 0, jalan: 2 }, stride: 70, bob: 14,
    scale: 0.95, bodyW: 72, hemW: 84, hemDrop: 22, sleeve: 0.46, pantsLen: 2, pantsW: [42, 28],
    cut: "tajam", pockets: false, apron: true, swing: 0.9, seatH: 175,
  },
};

/** Tinggi tokoh berdiri (m), terukur dari bbox alfa pose berdiri-depan (scripts/ukur.mjs); Ayah = 782 px = 1,70 m. */
export const HEIGHT_M: Record<Who, number> = { pintar: 1.7, bijak: 1.7, aco: 1.29, ayah: 1.7, penjual: 1.61 };

/** Skala kartu per tokoh (sudah diterapkan di drawCharacter; world.ts tidak perlu menskalakan lagi). */
export const cardScale = (who: Who): number => OUTFITS[who].scale;

/** Tinggi pinggul (m) saat duduk di kursi/sofa, dilihat dari lantai kartu. */
export const seatHipM = (who: Who): number => OUTFITS[who].seatH * OUTFITS[who].scale * M_PER_PX;

/** Seberapa tinggi (m) kartu harus diangkat dari lantai agar pinggul tokoh sejajar dengan pinggul Ayah di sofa yang sama. Kaki anak jadi menggantung. */
export const seatLiftM = (who: Who): number => seatHipM("ayah") - seatHipM(who);

type P = [number, number];
type Ctx = CanvasRenderingContext2D;

function shade(hex: string, k = 0.7): string {
  const n = parseInt(hex.slice(1), 16);
  // bayangan digeser ke ungu-biru, tidak pernah ke cokelat
  const r = Math.round((n >> 16) * k * 0.96);
  const g = Math.round(((n >> 8) & 255) * k * 0.95);
  const b = Math.round(Math.min(255, (n & 255) * k * 1.08 + 8));
  return `rgb(${r},${g},${b})`;
}

/**
 * Bentuk cel-shaded: siluet tinta digeser ke bawah-kanan (garis lebih tebal di sisi bayangan),
 * warna dasar, satu bidang bayangan bertepi keras, lalu garis tinta.
 */
function cel(c: Ctx, color: string, path: (p: Path2D) => void, shadow?: (p: Path2D) => void, width = LINE): void {
  const body = new Path2D();
  path(body);
  body.closePath();
  c.save();
  c.translate(3, 4);
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.fill(body);
  c.stroke(body);
  c.restore();
  c.fillStyle = color;
  c.fill(body);
  if (shadow) {
    const s = new Path2D();
    shadow(s);
    s.closePath();
    c.save();
    c.clip(body);
    c.fillStyle = shade(color);
    c.fill(s);
    c.restore();
  }
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.stroke(body);
}

function curve(c: Ctx, pts: P[], width: number, color = INK): void {
  c.beginPath();
  c.moveTo(...pts[0]);
  if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]);
  else pts.slice(1).forEach((p) => c.lineTo(...p));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function dot(c: Ctx, [x, y]: P, r: number, color = INK): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

const poly = (pts: P[]) => (p: Path2D) => {
  p.moveTo(...pts[0]);
  pts.slice(1).forEach((q) => p.lineTo(...q));
};

// ───────────────────────── wajah (mata + alis saja) ─────────────────────────

type Eye = "buka" | "tutup" | "senang" | "pejam"; // tutup = lengkung turun, pejam = > <
type FaceDef = {
  eye: Eye;
  lid: number; // 0..1 bukaan kelopak atas
  r?: number; // skala mata
  pupil: number;
  look: [number, number];
  brow: [number, number]; // [ujung luar, ujung dalam] relatif pusat mata; negatif = naik
  browR?: [number, number];
  sweat?: boolean;
};

export const FACES: Record<Face, FaceDef> = {
  netral: { eye: "buka", lid: 1, pupil: 9, look: [0.2, 0], brow: [-46, -46] },
  tenang: { eye: "buka", lid: 0.7, pupil: 9, look: [0.2, 0.1], brow: [-48, -55] },
  senyum: { eye: "senang", lid: 1, pupil: 9, look: [0, 0], brow: [-46, -54] },
  fokus: { eye: "buka", lid: 0.72, pupil: 8, look: [0.6, 0], brow: [-47, -32] },
  terburu: { eye: "buka", lid: 0.9, pupil: 7, look: [0.9, 0], brow: [-52, -30], sweat: true },
  yakin: { eye: "buka", lid: 0.7, pupil: 9, look: [0.5, -0.1], brow: [-52, -40], browR: [-62, -50] },
  kaget: { eye: "buka", lid: 1, r: 1.16, pupil: 5, look: [0, 0.2], brow: [-60, -68] },
  takut: { eye: "buka", lid: 1, r: 1.1, pupil: 5, look: [0, 0.8], brow: [-42, -70], sweat: true },
  sakit: { eye: "pejam", lid: 1, pupil: 9, look: [0, 0], brow: [-36, -58] },
  menyesal: { eye: "buka", lid: 0.55, pupil: 8, look: [0.1, 0.8], brow: [-34, -60] },
  sadar: { eye: "buka", lid: 1, pupil: 8, look: [0.3, 0.2], brow: [-44, -60] },
  sedih: { eye: "tutup", lid: 1, pupil: 9, look: [0, 0], brow: [-34, -58] },
  berpikir: { eye: "buka", lid: 0.85, pupil: 9, look: [-0.8, -0.7], brow: [-44, -44], browR: [-62, -56] },
  lega: { eye: "tutup", lid: 1, pupil: 9, look: [0, 0], brow: [-50, -56] },
  // kesal: alis menukik tajam ke dalam, kelopak berat, pandangan turun-samping (untuk Aco' yang ngambek)
  kesal: { eye: "buka", lid: 0.62, pupil: 8, look: [0.5, 0.75], brow: [-52, -24] },
};

function drawEyes(c: Ctx, pose: Pose, cy: number): void {
  const d = FACES[pose.face];
  const view = pose.view;
  const gap = HEAD_W * 0.26;
  const mid = CX + (view === "serong" ? 34 : 0);
  const y = cy + 12;
  const eyes: { x: number; side: number; sx: number }[] =
    view === "samping"
      ? [{ x: CX + 66, side: 1, sx: 0.8 }]
      : [
          { x: mid - gap / 2, side: -1, sx: 1 },
          { x: mid + gap / 2, side: 1, sx: view === "serong" ? 0.86 : 1 },
        ];
  for (const e of eyes) {
    const R = 27 * (d.r ?? 1);
    const kind: Eye = pose.blink ? "tutup" : d.eye;
    if (kind === "buka") {
      const white = new Path2D();
      white.ellipse(e.x, y, R * e.sx, R, 0, 0, Math.PI * 2);
      const top = y + R - 2 * R * d.lid;
      c.save();
      c.beginPath();
      c.rect(e.x - 60, top, 120, 120);
      c.clip();
      c.fillStyle = "#fffaf2";
      c.fill(white);
      const lx = pose.look ?? d.look[0];
      dot(c, [e.x + lx * 10 * e.sx, y + d.look[1] * 10 + (1 - d.lid) * 8], d.pupil);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.stroke(white);
      c.restore();
      if (d.lid < 1) {
        const half = Math.sqrt(Math.max(0, R * R - (top - y) ** 2)) * e.sx;
        curve(c, [[e.x - half - 2, top], [e.x + half + 2, top]], 8);
      }
    } else if (kind === "pejam") {
      curve(c, [[e.x + e.side * 22, y - 15], [e.x - e.side * 14, y], [e.x + e.side * 22, y + 15]], 9);
    } else {
      const k = kind === "senang" ? -1 : 1;
      curve(c, [[e.x - 23 * e.sx, y - k * 5], [e.x, y + k * 19], [e.x + 23 * e.sx, y - k * 5]], 9);
    }
    const [outer, inner] = e.side > 0 && d.browR ? d.browR : d.brow;
    cel(
      c,
      INK,
      poly([
        [e.x + e.side * 25 * e.sx, y + outer],
        [e.x - e.side * 24 * e.sx, y + inner - 6],
        [e.x - e.side * 26 * e.sx, y + inner + 6],
      ]),
      undefined,
      4,
    );
  }
  if (d.sweat) {
    const x = view === "samping" ? CX + 8 : mid - 88;
    cel(c, "#bfe6ff", (p) => {
      p.moveTo(x, y - 62);
      p.bezierCurveTo(x + 24, y - 30, x + 14, y - 14, x, y - 14);
      p.bezierCurveTo(x - 14, y - 14, x - 24, y - 30, x, y - 62);
    }, undefined, 5);
  }
}

// ───────────────────────── mulut ─────────────────────────

export type Mouth =
  | "datar" | "tipis" | "lebar" | "tegas" | "gigit" | "miring" | "menganga" | "gemetar" | "meringis"
  | "turun" | "o" | "sedih" | "mikir" | "lega" | "mengerucut";
export const MOUTHS: Record<Face, Mouth> = {
  netral: "datar", tenang: "tipis", senyum: "lebar", fokus: "tegas", terburu: "gigit", yakin: "miring", kaget: "menganga",
  takut: "gemetar", sakit: "meringis", menyesal: "turun", sadar: "o", sedih: "sedih", berpikir: "mikir", lega: "lega",
  kesal: "mengerucut",
};
const MOUTH_IN = "#6a2436";
const TONGUE = "#d9696b";

/**
 * Gerak bicara = pergantian bentuk mulut yang sudah ada tiap `per` frame, `phrase` putaran, lalu jeda `rest` frame
 * dengan mulut `closed`. Deterministik (tanpa Math.random). Di Tahap sinkron audio, jeda disejajarkan dengan napas di VO.
 */
export type TalkKind = "acoTanya" | "acoRengek" | "ayah" | "penjual";
type Talk = { shapes: Mouth[]; per: number; phrase: number; rest: number; closed: Mouth };
export const TALK: Record<TalkKind, Talk> = {
  acoTanya: { shapes: ["o", "menganga", "tipis"], per: 4.5, phrase: 3, rest: 10, closed: "tipis" }, // cepat, bertanya
  acoRengek: { shapes: ["sedih", "o", "menganga"], per: 6, phrase: 2, rest: 12, closed: "sedih" }, // merengek
  ayah: { shapes: ["tipis", "o", "datar"], per: 10, phrase: 2, rest: 16, closed: "datar" }, // pelan, berwibawa
  penjual: { shapes: ["lebar", "menganga", "lebar", "o"], per: 5.5, phrase: 3, rest: 8, closed: "lebar" }, // membujuk
};
export function talkMouth(kind: TalkKind, frame: number): Mouth {
  const t = TALK[kind];
  const span = t.phrase * t.shapes.length * t.per;
  const total = span + t.rest;
  const f = ((frame % total) + total) % total;
  if (f >= span) return t.closed;
  return t.shapes[Math.floor(f / t.per) % t.shapes.length];
}

function drawMouth(c: Ctx, pose: Pose, cy: number): void {
  const v = pose.view;
  const x = CX + (v === "samping" ? 72 : v === "serong" ? 38 : 0);
  const y = cy + 70;
  c.save();
  c.translate(x, y);
  c.scale(v === "samping" ? 0.6 : v === "serong" ? 0.9 : 1, 1);
  const q = (a: P, b: P, d: P, w = 7) => curve(c, [a, b, d], w);
  const fill = (path: (p: Path2D) => void, inner: (() => void) | null = null) => {
    const m = new Path2D();
    path(m);
    m.closePath();
    c.fillStyle = MOUTH_IN;
    c.fill(m);
    if (inner) {
      c.save();
      c.clip(m);
      inner();
      c.restore();
    }
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke(m);
  };
  const teeth = (top: number, h: number) => {
    c.fillStyle = "#fffaf2";
    c.fillRect(-50, top, 100, h);
  };
  const tongue = (ty: number) => {
    c.fillStyle = TONGUE;
    c.beginPath();
    c.ellipse(4, ty, 18, 11, 0, 0, Math.PI * 2);
    c.fill();
  };
  switch (pose.mouth ?? MOUTHS[pose.face]) {
    case "datar": q([-17, 0], [0, 4], [17, 0]); break;
    case "tipis": q([-21, -2], [0, 11], [21, -2]); break;
    case "lebar":
      fill((p) => { p.moveTo(-33, -7); p.quadraticCurveTo(0, -1, 33, -7); p.bezierCurveTo(22, 30, -22, 30, -33, -7); }, () => { teeth(-12, 15); tongue(21); });
      break;
    case "tegas": q([-20, 3], [2, 6], [24, -5], 8); break;
    case "gigit":
      fill((p) => p.roundRect(-24, -8, 50, 21, 8), () => teeth(-12, 30));
      curve(c, [[-22, 3], [24, 2]], 4);
      break;
    case "miring": q([-23, 5], [8, 15], [27, -9], 8); q([24, -15], [31, -10], [33, -3], 5); break;
    case "menganga":
      fill((p) => p.ellipse(2, 8, 20, 27, 0.08, 0, Math.PI * 2), () => { teeth(-22, 12); tongue(31); });
      break;
    case "gemetar":
      fill((p) => { p.moveTo(-28, 9); p.quadraticCurveTo(-14, -12, 0, -2); p.quadraticCurveTo(14, -12, 28, 7); p.quadraticCurveTo(0, 24, -28, 9); }, () => tongue(19));
      break;
    case "meringis":
      fill((p) => { p.moveTo(-33, -3); p.quadraticCurveTo(0, -14, 33, -5); p.lineTo(27, 18); p.quadraticCurveTo(0, 9, -29, 20); }, () => teeth(-20, 45));
      q([-31, 8], [0, -1], [30, 7], 4);
      [-11, 11].forEach((dx) => curve(c, [[dx, -8], [dx, 12]], 3));
      break;
    case "turun": q([-20, 7], [0, -7], [20, 6]); break;
    case "o": fill((p) => p.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2)); break;
    case "sedih": q([-24, 11], [0, -11], [24, 11]); break;
    case "mikir": q([-6, 4], [10, -3], [26, 1]); break;
    case "lega": q([-26, -4], [0, 17], [26, -4], 8); q([-31, -8], [-27, -5], [-26, 0], 4); q([31, -8], [27, -5], [26, 0], 4); break;
    case "mengerucut":
      // bibir dimonyongkan ke samping: bulatan kecil bergeser + guratan pipi
      fill((p) => p.ellipse(9, 5, 13, 9, 0, 0, Math.PI * 2));
      q([-12, -6], [-19, 0], [-14, 8], 4);
      break;
  }
  c.restore();
}

// ───────────────────────── kepala & rambut ─────────────────────────

function headPath(cy: number) {
  const rx = HEAD_W / 2;
  const ry = HEAD_H / 2;
  return (p: Path2D) => {
    p.moveTo(CX, cy - ry);
    p.bezierCurveTo(CX + rx * 0.86, cy - ry, CX + rx * 1.13, cy + ry * 0.12, CX + rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX + rx * 0.4, cy + ry * 1.09, CX - rx * 0.4, cy + ry * 1.09, CX - rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX - rx * 1.13, cy + ry * 0.12, CX - rx * 0.86, cy - ry, CX, cy - ry);
  };
}

/** Jambul acak Aco': segitiga bertinta yang pangkalnya ditutup mahkota rambut (digambar SEBELUM rambut). */
function drawTufts(c: Ctx, pose: Pose, cy: number): void {
  const o = OUTFITS[pose.who];
  const t = cy - HEAD_H / 2;
  const spikes: [P, P, P][] =
    pose.view === "samping"
      ? [
          [[CX - 34, t + 8], [CX + 14, t - 4], [CX - 18, t - 52]],
          [[CX + 20, t + 4], [CX + 62, t + 6], [CX + 66, t - 38]],
        ]
      : [
          [[CX - 66, t + 10], [CX - 22, t - 4], [CX - 74, t - 52]],
          [[CX - 14, t - 6], [CX + 30, t - 6], [CX + 10, t - 64]],
          [[CX + 40, t - 2], [CX + 78, t + 12], [CX + 100, t - 42]],
        ];
  spikes.forEach(([a, b, tip]) => cel(c, o.hair, poly([a, tip, b]), undefined, 6));
}

function drawHair(c: Ctx, pose: Pose, cy: number): void {
  const o = OUTFITS[pose.who];
  const sharp = o.cut === "tajam"; // belah tajam menyapu ke depan vs bulat rapi
  const t = cy - HEAD_H / 2;
  const L = CX - HEAD_W / 2;
  const R = CX + HEAD_W / 2;
  const shadowSide = poly([[CX + 30, t - 60], [R + 60, t - 40], [R + 60, cy + 130], [CX + 76, cy + 90]]);
  const crown = (p: Path2D, endY: number) => {
    p.moveTo(L + 2, endY);
    p.bezierCurveTo(L - 12, t - 8, CX - 55, t - 26, CX, t - 18);
    p.bezierCurveTo(CX + 70, t - 26, R + 12, t - 4, R - 2, endY);
  };
  if (o.tufts) drawTufts(c, pose, cy);
  if (pose.view === "belakang") {
    cel(c, o.hair, (p) => {
      crown(p, cy + 22);
      p.bezierCurveTo(R - 18, cy + 92, CX + 40, cy + 92, CX, cy + 84);
      p.bezierCurveTo(CX - 40, cy + 92, L + 18, cy + 92, L + 2, cy + 22);
    }, shadowSide);
    if (sharp) curve(c, [[CX - 30, t + 8], [CX + 20, t + 36], [CX + 70, t + 30]], 6);
    else curve(c, [[CX - 12, t + 26], [CX + 16, t + 14], [CX + 20, t + 46]], 6);
    return;
  }
  const side = pose.view === "samping";
  const shift = pose.view === "serong" ? 26 : 0;
  if (side) {
    cel(c, o.hair, (p) => {
      p.moveTo(R - 12, t + 62);
      p.bezierCurveTo(R - 24, t - 6, CX + 20, t - 28, CX - 20, t - 16);
      p.bezierCurveTo(L - 4, t - 4, L - 14, cy + 30, L + 22, cy + 76);
      p.quadraticCurveTo(CX - 52, cy + 74, CX - 42, cy + 26);
      p.quadraticCurveTo(CX - 34, cy - 40, CX + 22, cy - 52);
      p.quadraticCurveTo(CX + 78, cy - 58, R - 12, t + 62);
    }, poly([[L - 30, t - 30], [CX - 52, t - 30], [CX - 66, cy + 100], [L - 30, cy + 100]]));
    if (sharp)
      cel(c, o.hair, (p) => {
        p.moveTo(CX + 36, t - 8);
        p.quadraticCurveTo(R + 2, t - 22, R + 26, t + 6);
        p.quadraticCurveTo(R + 4, t + 8, R + 8, t + 34);
        p.quadraticCurveTo(R - 16, t + 30, R - 22, t + 56);
        p.quadraticCurveTo(CX + 70, t + 30, CX + 36, t - 8);
      });
    return;
  }
  if (sharp) {
    cel(c, o.hair, (p) => {
      crown(p, cy - 6);
      p.lineTo(R - 22, cy - 30);
      p.quadraticCurveTo(R - 30, t + 56, CX + 52 + shift, t + 52);
      p.lineTo(CX + 80 + shift, t + 56); // jambul runcing
      p.quadraticCurveTo(CX + 12 + shift, t + 52, CX - 34 + shift, t + 32);
      p.quadraticCurveTo(L + 30, t + 62, L + 22, cy - 28);
    }, shadowSide);
    curve(c, [[CX - 34 + shift, t + 42], [CX - 8, t + 4], [CX + 52, t + 2]], 6);
  } else {
    cel(c, o.hair, (p) => {
      crown(p, cy + 2);
      p.lineTo(R - 20, cy - 20);
      p.quadraticCurveTo(R - 24, t + 38, CX + 36 + shift, t + 34);
      p.quadraticCurveTo(CX + shift, t + 56, CX - 40 + shift, t + 38);
      p.quadraticCurveTo(L + 26, t + 52, L + 22, cy - 20);
    }, shadowSide);
  }
}

function drawHead(c: Ctx, pose: Pose, cy: number): void {
  const o = OUTFITS[pose.who];
  const back = pose.view === "belakang";
  const ear = (x: number) =>
    cel(c, o.skin, (p) => p.ellipse(x, cy + 24, 17, 23, 0, 0, Math.PI * 2), undefined, 6);
  if (pose.view === "depan" || back) [-1, 1].forEach((s) => ear(CX + s * (HEAD_W / 2 - 4)));
  if (pose.view === "serong") ear(CX - HEAD_W / 2 + 6);
  const shadow = (p: Path2D) => {
    p.moveTo(CX + 74, cy - 130);
    p.bezierCurveTo(CX + 112, cy - 20, CX + 74, cy + 92, CX - 36, cy + 128);
    p.lineTo(CX + 170, cy + 140);
    p.lineTo(CX + 170, cy - 130);
  };
  cel(c, o.skin, headPath(cy), shadow, 9);
  if (!back) {
    drawEyes(c, pose, cy);
    drawMouth(c, pose, cy);
  }
  drawHair(c, pose, cy);
  if (pose.view === "samping") {
    ear(CX - 28);
  }
  const dirt = pose.dirt ?? 0;
  if (dirt > 0 && !back) {
    c.save();
    c.globalAlpha = Math.min(1, dirt) * 0.7;
    c.fillStyle = "#8a6a4c";
    const x = pose.view === "samping" ? CX + 38 : CX - 66;
    c.beginPath();
    c.ellipse(x, cy + 62, 24, 13, -0.4, 0, Math.PI * 2);
    c.fill();
    dot(c, [x + 28, cy + 78], 5, "#8a6a4c");
    c.restore();
    [0, 14, 28].forEach((dx) => curve(c, [[x - 16 + dx, cy + 54], [x - 24 + dx, cy + 72]], 4));
  }
}

// ───────────────────────── badan ─────────────────────────

let massOnly = false; // true saat membuat masker cahaya tepi (kepala + badan saja)

/** Tungkai tongkat bertinta dengan sedikit lengkung lutut/siku. */
function limb(c: Ctx, a: P, joint: P, b: P, width = LIMB): void {
  curve(c, [a, [2 * joint[0] - (a[0] + b[0]) / 2, 2 * joint[1] - (a[1] + b[1]) / 2], b], width);
}

function shoe(c: Ctx, pose: Pose, x: number, y: number, dir: number, angle = 0): void {
  const o = OUTFITS[pose.who];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (dir === 0) {
    cel(c, o.shoes, (p) => p.ellipse(0, -13, 29, 15, 0, 0, Math.PI * 2), undefined, 7);
  } else {
    c.scale(dir, 1);
    cel(c, o.shoes, (p) => {
      p.moveTo(-20, -2);
      p.quadraticCurveTo(-24, -30, 2, -29);
      p.quadraticCurveTo(48, -24, 46, -8);
      p.quadraticCurveTo(44, 0, 30, 0);
      p.lineTo(-14, 0);
    }, undefined, 7);
  }
  c.restore();
}

/**
 * Celana. pantsLen <= 1: pipa pendek dari pinggul sampai sebagian paha→lutut (1 = selutut), lalu tungkai tongkat.
 * pantsLen > 1: celana panjang, pipa melengkung lewat lutut sampai pergelangan.
 */
function leg(c: Ctx, pose: Pose, hip: P, knee: P, foot: P, dir: number, angle = 0, bent = false): void {
  if (massOnly) return;
  const o = OUTFITS[pose.who];
  const ankle: P = [foot[0], foot[1] - 20];
  limb(c, hip, knee, ankle);
  const [wInk, wFill] = o.pantsW;
  if (o.pantsLen > 1 && bent) {
    // duduk: lutut ditekuk tajam, dua ruas lurus bersendi di lutut (kurva kuadrat jadi melengkung seperti belalai)
    curve(c, [hip, knee], wInk);
    curve(c, [knee, ankle], wInk);
    curve(c, [hip, knee], wFill, o.pants);
    curve(c, [knee, ankle], wFill, o.pants);
  } else if (o.pantsLen > 1) {
    const ctrl: P = [2 * knee[0] - (hip[0] + ankle[0]) / 2, 2 * knee[1] - (hip[1] + ankle[1]) / 2];
    curve(c, [hip, ctrl, ankle], wInk);
    curve(c, [hip, ctrl, ankle], wFill, o.pants);
  } else {
    const mid: P = [hip[0] + (knee[0] - hip[0]) * o.pantsLen, hip[1] + (knee[1] - hip[1]) * o.pantsLen];
    curve(c, [hip, mid], wInk);
    curve(c, [hip, mid], wFill, o.pants);
  }
  shoe(c, pose, foot[0], foot[1], dir, angle);
}

function arm(c: Ctx, pose: Pose, from: P, elbow: P, hand: P, point = false): void {
  if (massOnly) return;
  const o = OUTFITS[pose.who];
  limb(c, from, elbow, hand);
  const cuff: P = [from[0] + (elbow[0] - from[0]) * o.sleeve, from[1] + (elbow[1] - from[1]) * o.sleeve];
  curve(c, [from, cuff], 44);
  curve(c, [from, cuff], 29, o.jacket);
  if (o.rolled) {
    // pita manset lengan digulung
    const dx = elbow[0] - from[0];
    const dy = elbow[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const band: P[] = [[cuff[0] - nx * 16, cuff[1] - ny * 16], [cuff[0] + nx * 16, cuff[1] + ny * 16]];
    curve(c, band, 14);
    curve(c, band, 8, o.inner);
  }
  if (point) {
    // telunjuk: garis pendek searah lengan bawah
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const len = Math.hypot(dx, dy) || 1;
    curve(c, [hand, [hand[0] + (dx / len) * 30, hand[1] + (dy / len) * 30]], 7);
  }
  dot(c, hand, 17); // tangan titik tinta
}

/** Kotak sepatu: badan kardus + tutup cokelat, tanpa tulisan apa pun. */
const BOX_BODY = "#d6b585";
const BOX_LID = "#7b5a43";
export function drawShoeBox(c: Ctx, x: number, y: number, w: number, h: number): void {
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const sh = (top: number, bot: number) => poly([[x0 + w * 0.62, top], [x0 + w + 12, top], [x0 + w + 12, bot], [x0 + w * 0.7, bot]]);
  cel(c, BOX_BODY, (p) => p.roundRect(x0, y0, w, h, 6), sh(y0 - 10, y0 + h + 10), 7);
  cel(c, BOX_LID, (p) => p.roundRect(x0 - 6, y0 - 4, w + 12, h * 0.36, 6), sh(y0 - 14, y0 + h * 0.36 + 4), 7);
}

function drawApron(c: Ctx, pose: Pose, top: number, hip: number, bottom: number): void {
  const o = OUTFITS[pose.who];
  const v = pose.view;
  const narrow = v === "samping" ? 0.7 : v === "serong" ? 0.9 : 1;
  const w = o.bodyW * narrow;
  const hem = (o.hemW + 6) * narrow;
  const yT = top + 64;
  const yB = bottom + 84;
  if (v === "belakang") {
    // tali menyilang di punggung + simpul di pinggang
    [-1, 1].forEach((s) => {
      curve(c, [[CX + s * 34, top + 4], [CX - s * 22, hip - 30]], 11);
      curve(c, [[CX + s * 34, top + 4], [CX - s * 22, hip - 30]], 6, o.accent);
    });
    cel(c, o.accent, poly([[CX, hip - 28], [CX - 32, hip - 48], [CX - 32, hip - 10]]), undefined, 6);
    cel(c, o.accent, poly([[CX, hip - 28], [CX + 32, hip - 48], [CX + 32, hip - 10]]), undefined, 6);
    return;
  }
  const mid = CX + (v === "serong" ? 22 : v === "samping" ? w - 12 : 0);
  if (v === "samping") {
    cel(c, o.accent, poly([[CX + 2, yT], [CX + w + 6, yT], [CX + hem + 12, yB], [CX - 6, yB]]),
      poly([[CX + w * 0.5, yT - 10], [CX + hem + 30, yT - 10], [CX + hem + 30, yB + 10], [CX + w * 0.7, yB + 10]]), 7);
    return;
  }
  // tali leher ke bahu, digambar sebelum bib supaya ujungnya tertutup
  [-1, 1].forEach((s) => {
    curve(c, [[mid + s * 40 * narrow, yT + 4], [CX + s * 30 * narrow, top + 2]], 11);
    curve(c, [[mid + s * 40 * narrow, yT + 4], [CX + s * 30 * narrow, top + 2]], 6, o.accent);
  });
  cel(c, o.accent, (p) => {
    p.moveTo(mid - 46 * narrow, yT);
    p.lineTo(mid + 46 * narrow, yT);
    p.lineTo(mid + hem, yB - 8);
    p.quadraticCurveTo(mid, yB + 10, mid - hem, yB - 8);
  }, poly([[mid + 14, yT - 10], [mid + hem + 30, yT - 10], [mid + hem + 30, yB + 20], [mid + 26, yB + 20]]), 7);
  // saku celemek
  const pt = yB - 70;
  curve(c, [[mid - 34 * narrow, pt], [mid + 34 * narrow, pt]], 5);
  curve(c, [[mid - 34 * narrow, pt], [mid - 30 * narrow, pt + 38]], 5);
  curve(c, [[mid + 34 * narrow, pt], [mid + 32 * narrow, pt + 38]], 5);
  curve(c, [[mid - 30 * narrow, pt + 38], [mid + 32 * narrow, pt + 38]], 5);
}

function drawTorso(c: Ctx, pose: Pose, hip: number): void {
  const o = OUTFITS[pose.who];
  const v = pose.view;
  const top = hip - o.torsoH;
  const narrow = v === "samping" ? 0.7 : v === "serong" ? 0.9 : 1;
  const w = o.bodyW * narrow;
  const hem = o.hemW * narrow;
  const bottom = hip + o.hemDrop;
  const jacket = (p: Path2D) => {
    p.moveTo(CX - w + 12, top + 6);
    p.quadraticCurveTo(CX, top - 16, CX + w - 12, top + 6);
    p.quadraticCurveTo(CX + w + 6, top + 22, CX + w + 2, top + 74);
    p.lineTo(CX + hem, bottom);
    p.quadraticCurveTo(CX, bottom + 16, CX - hem, bottom);
    p.lineTo(CX - w - 2, top + 74);
    p.quadraticCurveTo(CX - w - 6, top + 22, CX - w + 12, top + 6);
  };
  cel(c, o.jacket, jacket, poly([[CX + w * 0.35, top - 20], [CX + 140, top - 20], [CX + 140, bottom + 30], [CX + w * 0.58, bottom + 30]]), 9);

  const mid = CX + (v === "serong" ? 22 : v === "samping" ? w - 12 : 0);
  if (v === "belakang") {
    if (o.neck === "kerah") curve(c, [[CX, top + 56], [CX + 2, bottom + 4]], 5);
    curve(c, [[CX - 46, top + 26], [CX, top + 44], [CX + 46, top + 26]], 6);
  } else if (v !== "samping") {
    if (o.neck === "kerah") {
      cel(c, o.inner, poly([[mid - 34, top + 2], [mid + 34, top + 2], [mid + 4, top + 108]]), undefined, 6);
      curve(c, [[mid + 3, top + 108], [mid + 1, bottom + 6]], 6);
      [-1, 1].forEach((s) => curve(c, [[mid + s * 36, top + 2], [mid + s * 30, top + 58], [mid + s * 4, top + 108]], 6));
      if (o.pockets) [-1, 1].forEach((s) => curve(c, [[CX + s * 30, hip - 42], [CX + s * 62 * narrow, hip - 48]], 6));
    } else {
      // kaus berleher bulat: bibir leher berpita
      const neck: P[] = [[mid - 36, top + 6], [mid, top + 46], [mid + 36, top + 6]];
      curve(c, neck, 10);
      curve(c, neck, 5, o.inner);
    }
  } else {
    if (o.neck === "kerah") curve(c, [[mid - 4, top + 14], [mid + 4, top + 80], [CX + hem - 14, bottom - 2]], 5);
    else curve(c, [[mid - 8, top + 8], [mid + 8, top + 30]], 8);
  }

  if (o.apron) drawApron(c, pose, top, hip, bottom);

  if (pose.who === "pintar") {
    // tali selempang + tas
    const swing = pose.action === "jalan" ? Math.sin((pose.phase ?? 0) * Math.PI * 4) * 8 : 0;
    const flip = v === "belakang" ? -1 : 1;
    const bx = CX + flip * (v === "samping" ? -34 : pose.action === "duduk" ? -80 : 66) + swing;
    const strap: P[] = [[CX + (pose.action === "duduk" ? 1 : -1) * flip * 40 * narrow, top + 4], [bx, hip - 22]];
    curve(c, strap, 22);
    curve(c, strap, 11, o.accent);
    cel(c, o.accent, (p) => p.roundRect(bx - 40, hip - 30, 80, 66, 14), poly([[bx + 12, hip - 60], [bx + 60, hip - 60], [bx + 60, hip + 60], [bx + 20, hip + 60]]), 7);
    curve(c, [[bx - 38, hip - 6], [bx, hip + 6], [bx + 38, hip - 6]], 6);
  }
}

/** Syal pria bijak, digambar setelah kepala agar menutup kerah. */
function drawScarf(c: Ctx, pose: Pose, hip: number): void {
  if (pose.who !== "bijak") return;
  const o = OUTFITS.bijak;
  const top = hip - o.torsoH;
  const v = pose.view;
  const w = v === "samping" ? 46 : 66;
  if (v !== "belakang") {
    const x = CX + (v === "samping" ? 24 : v === "serong" ? 34 : 24);
    cel(c, o.accent, poly([[x - 18, top + 14], [x + 18, top + 14], [x + 24, top + 108], [x - 12, top + 114]]), undefined, 7);
  }
  cel(c, o.accent, (p) => {
    p.moveTo(CX - w, top - 4);
    p.quadraticCurveTo(CX, top + 14, CX + w, top - 4);
    p.quadraticCurveTo(CX + w + 12, top + 20, CX + w - 4, top + 30);
    p.quadraticCurveTo(CX, top + 54, CX - w + 4, top + 30);
    p.quadraticCurveTo(CX - w - 12, top + 20, CX - w, top - 4);
  }, poly([[CX + 22, top - 30], [CX + 100, top - 30], [CX + 100, top + 70], [CX + 36, top + 70]]), 7);
}

// ───────────────────────── pose ─────────────────────────

const gesturesOf = (pose: Pose): Gesture[] =>
  pose.gesture === undefined ? [] : Array.isArray(pose.gesture) ? pose.gesture : [pose.gesture];

type ArmDef = { from: P; elbow: P; hand: P; front: boolean; point?: boolean };

function drawFigure(c: Ctx, pose: Pose): void {
  const o = OUTFITS[pose.who];
  const gs = gesturesOf(pose);
  const has = (g: Gesture) => gs.includes(g);
  const ph = (pose.phase ?? 0) * Math.PI * 2;
  const v = pose.view;
  const profile = v === "samping" || v === "serong";
  const dir = profile ? 1 : 0;
  const a = pose.action;
  const kursi = a === "duduk_kursi";
  const legLen = LEG * o.legK;
  const bob = a === "jalan" ? Math.abs(Math.cos(ph)) * o.bob : 0;
  const hip = a === "duduk" ? SEAT_Y : kursi ? SOLE_Y - o.seatH : SOLE_Y - legLen - bob + (a === "jalan" ? o.bob * 0.5 : 0);
  const top = hip - o.torsoH;
  const slump = pose.slump ?? 0;
  const headY = top - HEAD_H / 2 + 20 + slump * 12 + (a === "napas" ? -6 : 0);
  const lean =
    (((pose.lean ?? (a === "jalan" ? o.lean.jalan : a === "duduk" ? 6 : kursi ? 4 : a === "berdiri" ? o.lean.berdiri : 0)) + slump * 5) *
      Math.PI) /
    180;
  const k = o.bodyW / 76;
  const hipW = (v === "samping" ? 8 : v === "serong" ? 26 : 38) * k;
  const shW = (v === "samping" ? 6 : v === "serong" ? 60 : 68) * k;
  const sy = top + 40 + slump * 14;
  const A = o.armK;

  const sit = a === "duduk" ? -80 : 0; // badan digeser agar lutut tidak tertutup kepala
  const upper = (fn: () => void) => {
    c.save();
    c.translate(sit, 0);
    c.translate(CX, hip);
    c.rotate(profile ? lean : 0);
    c.translate(-CX, -hip);
    fn();
    c.restore();
  };

  // kotak sepatu yang dipegang/dipeluk (pusat + ukuran, koordinat badan)
  const box = has("bawa_kotak")
    ? { x: profile ? CX + 84 : CX, y: sy + 160, w: profile ? 118 : 150, h: 66 }
    : has("peluk_kotak")
      ? { x: profile ? CX + 74 : CX, y: hip - 66, w: profile ? 108 : 138, h: 62 }
      : null;

  // kaki
  type L = { hip: P; knee: P; foot: P; angle?: number };
  const legs: L[] = [-1, 1].map((s) => {
    const h: P = [CX + sit + s * hipW, hip];
    if (has("tendang") && (a === "berdiri" || a === "jalan") && profile) {
      return s > 0
        ? { hip: h, knee: [h[0] + 70, hip + (SOLE_Y - hip) * 0.55 - 8], foot: [h[0] + 150, SOLE_Y - 40], angle: -0.35 }
        : { hip: h, knee: [h[0] - 6, (hip + SOLE_Y) / 2], foot: [CX - hipW - 10, SOLE_Y] };
    }
    if (a === "jalan") {
      const sw = Math.sin(ph) * s;
      const up = Math.max(0, Math.cos(ph) * s) * 40;
      const x = h[0] + (profile ? sw * o.stride : sw * 6);
      return { hip: h, knee: [(h[0] + x) / 2 + (profile ? 12 + up * 0.5 : 0), (hip + SOLE_Y) / 2 - up * 0.4], foot: [x, SOLE_Y - up] };
    }
    if (a === "jatuh") {
      return s < 0
        ? { hip: h, knee: [CX - 96, hip + 118], foot: [CX - 150, hip + 236], angle: 0.6 }
        : { hip: h, knee: [CX + 122, hip + 66], foot: [CX + 150, hip + 196], angle: -0.7 };
    }
    if (a === "duduk") {
      return s < 0
        ? { hip: h, knee: [CX + 90, SOLE_Y - 22], foot: [CX + 226, SOLE_Y] } // kaki diluruskan
        : { hip: h, knee: [CX + 104, hip - 146], foot: [CX + 142, SOLE_Y - 6] }; // lutut ditekuk, betis memar
    }
    if (kursi) {
      const thigh = legLen * 0.55; // paha mendatar ke depan, betis tegak
      if (profile) {
        return s < 0
          ? { hip: h, knee: [h[0] + thigh * 0.92, hip - 4], foot: [h[0] + thigh * 0.92 + 10, SOLE_Y] }
          : { hip: h, knee: [h[0] + thigh, hip], foot: [h[0] + thigh + 14, SOLE_Y] };
      }
      // dari depan/belakang paha memendek (foreshortening), lutut sedikit ke luar
      return { hip: h, knee: [h[0] + s * 18, hip + 26], foot: [CX + s * (hipW + 22), SOLE_Y] };
    }
    return { hip: h, knee: [h[0] + s * 4, (hip + SOLE_Y) / 2], foot: [CX + s * (hipW + 8), SOLE_Y] };
  });

  // gestur lengan; null = pakai lengan bawaan aksi
  const pointer = has("tunjuk") ? (has("tarik_baju") ? -1 : 1) : 0;
  const gestureArm = (s: number, from: P): ArmDef | null => {
    const fx = from[0];
    const near = s > 0;
    if (has("tempel_kaca")) {
      if (profile)
        return near
          ? { from, elbow: [fx + 60, sy + 52], hand: [fx + 150, sy + 14], front: true }
          : { from, elbow: [fx + 54, sy + 40], hand: [fx + 132, sy - 4], front: false };
      return { from, elbow: [CX + s * 118, sy + 34], hand: [CX + s * 92, sy - 48], front: false };
    }
    if (has("peluk_kotak") && box) {
      if (profile)
        return near
          ? { from, elbow: [fx + 26, hip - 76], hand: [box.x + 40, box.y - 30], front: true }
          : { from, elbow: [fx + 24, hip - 80], hand: [box.x - 6, box.y - 34], front: true };
      return { from, elbow: [CX + s * 100, hip - 74], hand: [box.x + s * 52, box.y - 30], front: true };
    }
    if (has("bawa_kotak") && box) {
      if (profile)
        return near
          ? { from, elbow: [fx + 30, sy + 130], hand: [box.x + 34, box.y + 26], front: true }
          : { from, elbow: [fx - 6, sy + 124], hand: [box.x - 36, box.y + 22], front: false };
      return { from, elbow: [CX + s * 98, sy + 128], hand: [box.x + s * (box.w / 2 + 2), box.y + 8], front: true };
    }
    if (has("tarik_baju") && near) {
      return profile
        ? { from, elbow: [fx + 44, sy + 96], hand: [fx + 104, sy + 122], front: true }
        : { from, elbow: [CX + s * 112, sy + 92], hand: [CX + s * 152, sy + 112], front: false };
    }
    if (pointer === s) {
      return profile
        ? { from, elbow: [fx + 66, sy + 14], hand: [fx + 142, sy - 34], front: near, point: true }
        : { from, elbow: [CX + s * 116, sy + 10], hand: [CX + s * 170, sy - 50], front: false, point: true };
    }
    if (has("usap_kepala") && near) {
      return { from, elbow: [fx + 66, sy - 22], hand: [fx + 108, sy - 104], front: true };
    }
    if (has("tepuk_bahu") && near) {
      return { from, elbow: [fx + 66, sy + 84], hand: [fx + 112, sy + 58], front: true };
    }
    if (has("tangan_terbuka")) {
      if (profile)
        return near
          ? { from, elbow: [fx + 58, sy + 96], hand: [fx + 142, sy + 112], front: true }
          : { from, elbow: [fx + 52, sy + 76], hand: [fx + 126, sy + 54], front: false };
      return { from, elbow: [CX + s * 114, sy + 96], hand: [CX + s * 158, sy + 58], front: false };
    }
    if (has("saku")) {
      if (profile)
        return near
          ? { from, elbow: [fx - 30, sy + 108], hand: [CX + 22, hip + 10], front: false }
          : { from, elbow: [fx - 62, sy + 112], hand: [CX - 6, hip + 8], front: false };
      return { from, elbow: [CX + s * 118, sy + 108], hand: [CX + s * 70, hip + 14], front: false };
    }
    if (has("pangku") || kursi) {
      if (profile)
        return near
          ? { from, elbow: [fx + 30, hip - 86], hand: [CX + 92, hip - 20], front: true }
          : { from, elbow: [fx + 34, hip - 84], hand: [CX + 112, hip - 16], front: false };
      return { from, elbow: [CX + s * 104, hip - 84], hand: [CX + s * 54, hip - 2], front: true };
    }
    return null;
  };

  // lengan: [siku, tangan]
  const arms: ArmDef[] = [-1, 1].map((s) => {
    const from: P = [CX + s * shW, sy];
    const g = gestureArm(s, from);
    if (g) return g;
    if (a === "jatuh") {
      return { from, elbow: [CX + s * 150, sy - 6 - s * 20], hand: [CX + s * 178, sy - 118 - s * 28], front: true };
    }
    if (a === "duduk") {
      // kedua tangan memegang betis kaki yang ditekuk
      const hand: P = s < 0 ? [CX + 200, hip - 88] : [CX + 212, hip - 46];
      return { from, elbow: [(from[0] + hand[0]) / 2 - 4, (from[1] + hand[1]) / 2 + (s < 0 ? 40 : -4)], hand, front: true };
    }
    if (a === "napas") {
      return s > 0
        ? { from, elbow: [CX + 118, sy + 92], hand: [CX + 18, sy + 78], front: true } // tangan di dada
        : { from, elbow: [CX - 96, sy + 98], hand: [CX - 100, sy + 184], front: false };
    }
    if (a === "jalan") {
      const sw = -Math.sin(ph) * s;
      const fast = o.swing;
      return profile
        ? { from, elbow: [from[0] + sw * 46 * fast - 10, sy + 90 * A], hand: [from[0] + sw * 100 * fast, sy + 164 * A - Math.abs(sw) * 24], front: s > 0 }
        : { from, elbow: [CX + s * 112, sy + 88 * A], hand: [CX + s * (118 + sw * 10), sy + 172 * A - Math.max(0, sw) * 24], front: false };
    }
    const x = v === "samping" ? CX + s * 12 - 4 : CX + s * 104;
    return { from, elbow: [v === "samping" ? x - 8 : CX + s * 100, sy + 94 * A], hand: [x + (v === "samping" ? 6 : 0), sy + 182 * A], front: v === "samping" && s > 0 };
  });

  // urutan lapisan: lengan jauh → kaki → badan → (kaki duduk) → kotak → kepala → syal → lengan dekat
  const legsAfter = a === "duduk" || (kursi && v !== "belakang");
  upper(() => arms.filter((m) => !m.front).forEach((m) => arm(c, pose, m.from, m.elbow, m.hand, m.point)));
  if (!legsAfter) legs.forEach((l) => leg(c, pose, l.hip, l.knee, l.foot, dir, l.angle, kursi));
  upper(() => drawTorso(c, pose, hip));
  if (legsAfter) legs.forEach((l) => leg(c, pose, l.hip, l.knee, l.foot, a === "duduk" ? 1 : dir, l.angle, kursi));
  if (box && !massOnly) upper(() => drawShoeBox(c, box.x, box.y, box.w, box.h));
  upper(() => {
    const nod = pose.nod ?? 0;
    const tilt = (((pose.tilt ?? 0) + nod * 4) * Math.PI) / 180;
    const ny = headY + HEAD_H * 0.5 + 8; // titik leher
    c.save();
    c.translate(0, nod * 12);
    if (tilt !== 0) {
      c.translate(CX, ny);
      c.rotate(tilt);
      c.translate(-CX, -ny);
    }
    drawHead(c, pose, headY);
    c.restore();
    drawScarf(c, pose, hip);
    arms.filter((m) => m.front).forEach((m) => arm(c, pose, m.from, m.elbow, m.hand, m.point));
  });

  // debu & robekan di pakaian, memar di betis
  const dirt = pose.dirt ?? 0;
  if (dirt > 0) {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.55 * Math.min(1, dirt);
    c.fillStyle = "#b59a76";
    [[-40, -40, 34], [34, -96, 22], [48, -8, 28], [96, -62, 22], [-62, -150, 18]].forEach(([dx, dy, r]) => {
      c.beginPath();
      c.ellipse(CX + sit + dx, hip + dy, r, r * 0.65, 0.5, 0, Math.PI * 2);
      c.fill();
    });
    c.restore();
    if (a === "duduk") dot(c, [CX + 128, hip - 24], 15 * Math.min(1, dirt), "#7a4a86");
  }
}

let scratch: HTMLCanvasElement | null = null;

/** Gambar satu karakter ke konteks 600x1000 (kartu billboard). */
export function drawCharacter(c: Ctx, pose: Pose): void {
  scratch ??= document.createElement("canvas");
  scratch.width = CARD_W;
  scratch.height = CARD_H;
  const s = scratch.getContext("2d") as Ctx;
  s.lineCap = "round";
  s.lineJoin = "round";
  const sc = OUTFITS[pose.who].scale;
  if (sc !== 1) {
    // skala tinggi relatif tokoh: tetap berpijak di telapak kaki, garis tinta ikut mengecil bersama kartu
    s.translate(CX, SOLE_Y);
    s.scale(sc, sc);
    s.translate(-CX, -SOLE_Y);
  }
  if (pose.action === "jatuh") {
    // terguling ke belakang, berputar pada pusat badan
    s.translate(CX, 600);
    s.rotate(-0.5);
    s.scale(0.9, 0.9);
    s.translate(-CX, -600);
  }
  drawFigure(s, pose);

  if (pose.rim) {
    // cahaya tepi DALAM saja: kiri-atas, kepala & badan, garis tinta tetap utuh
    const mass = document.createElement("canvas");
    mass.width = CARD_W;
    mass.height = CARD_H;
    const m = mass.getContext("2d") as Ctx;
    m.lineCap = "round";
    m.lineJoin = "round";
    m.setTransform(s.getTransform());
    massOnly = true;
    drawFigure(m, pose);
    massOnly = false;
    const r = document.createElement("canvas");
    r.width = CARD_W;
    r.height = CARD_H;
    const k = r.getContext("2d") as Ctx;
    k.drawImage(mass, 0, 0);
    k.globalCompositeOperation = "source-in";
    k.fillStyle = pose.rim;
    k.fillRect(0, 0, CARD_W, CARD_H);
    k.globalCompositeOperation = "destination-out";
    k.drawImage(mass, 15, 10);
    k.globalCompositeOperation = "destination-in";
    k.drawImage(mass, 7, 6);
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = "source-atop";
    s.drawImage(r, 0, 0);
    s.globalCompositeOperation = "source-over";
  }

  c.clearRect(0, 0, CARD_W, CARD_H);
  c.save();
  if (pose.flip) {
    c.translate(CARD_W, 0);
    c.scale(-1, 1);
  }
  c.drawImage(scratch, 0, 0);
  c.restore();
}
