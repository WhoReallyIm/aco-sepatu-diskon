// src/persimpangan/math.ts
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var lerp = (a, b, t) => a + (b - a) * t;
var lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
var smooth = (t) => t * t * (3 - 2 * t);

// src/persimpangan/toon.ts
var CARD_W = 600;
var CARD_H = 1e3;
var SOLE_Y = 975;
var SEAT_Y = 932;
var ADULT_PX = 800;
var INK = "#241726";
var M_PER_PX = 1.7 / ADULT_PX;
var HEAD_H = ADULT_PX / 3.5;
var HEAD_W = HEAD_H / 0.94;
var LEG = HEAD_H * 1.4;
var LIMB = 15;
var LINE = 8;
var CX = 300;
var BASE = {
  scale: 1,
  legK: 1,
  torsoH: 220,
  armK: 1,
  bodyW: 76,
  hemW: 84,
  hemDrop: 18,
  sleeve: 0.72,
  rolled: false,
  pantsLen: 0.7,
  pantsW: [48, 33],
  cut: "rapi",
  tufts: false,
  neck: "kerah",
  pockets: true,
  apron: false,
  swing: 0.8,
  seatH: 175
};
var OUTFITS = {
  pintar: {
    ...BASE,
    skin: "#eeb98e",
    hair: "#2a1d24",
    jacket: "#2e4067",
    inner: "#aeb8c6",
    pants: "#454b5a",
    shoes: "#2f2a33",
    accent: "#a8452f",
    // tali & tas selempang
    lean: { berdiri: 5, jalan: 7 },
    stride: 92,
    bob: 20,
    cut: "tajam",
    swing: 1.35
  },
  bijak: {
    ...BASE,
    skin: "#d9a074",
    hair: "#4a3329",
    jacket: "#d6b585",
    inner: "#f4e8cf",
    pants: "#7b5a43",
    shoes: "#4c3426",
    accent: "#5f7d5a",
    // syal hijau lumut, pembeda dari latar keemasan
    lean: { berdiri: 0, jalan: 1 },
    stride: 64,
    bob: 12,
    hemW: 92,
    hemDrop: 40,
    cut: "rapi"
  },
  // Aco' ~9 th: 3,05 kepala, kaus hijau lumut, celana pendek selutut, jambul acak.
  aco: {
    ...BASE,
    skin: "#d9a074",
    hair: "#2a1d24",
    jacket: "#5f7d5a",
    inner: "#f4e8cf",
    pants: "#7b5a43",
    shoes: "#2f2a33",
    accent: "#5f7d5a",
    lean: { berdiri: 3, jalan: 5 },
    stride: 58,
    bob: 16,
    scale: 0.82,
    legK: 0.78,
    torsoH: 190,
    armK: 0.86,
    bodyW: 64,
    hemW: 74,
    hemDrop: 10,
    sleeve: 0.34,
    pantsLen: 1,
    pantsW: [46, 32],
    cut: "rapi",
    tufts: true,
    neck: "bulat",
    pockets: false,
    swing: 1.05,
    seatH: 150
  },
  // Ayah: tegap, kemeja biru lengan digulung, celana panjang abu.
  ayah: {
    ...BASE,
    skin: "#d9a074",
    hair: "#4a3329",
    jacket: "#2e4067",
    inner: "#aeb8c6",
    pants: "#454b5a",
    shoes: "#4c3426",
    accent: "#aeb8c6",
    lean: { berdiri: 0, jalan: 1 },
    stride: 64,
    bob: 12,
    hemW: 88,
    hemDrop: 26,
    sleeve: 0.5,
    rolled: true,
    pantsLen: 2,
    pantsW: [42, 28],
    cut: "rapi",
    pockets: false,
    swing: 0.8,
    seatH: 175
  },
  // Penjual: kemeja krem + celemek merah (warna stiker etalase), jambul rapi menyapu.
  penjual: {
    ...BASE,
    skin: "#eeb98e",
    hair: "#2a1d24",
    jacket: "#f4e8cf",
    inner: "#aeb8c6",
    pants: "#454b5a",
    shoes: "#4c3426",
    accent: "#a8452f",
    lean: { berdiri: 0, jalan: 2 },
    stride: 70,
    bob: 14,
    scale: 0.95,
    bodyW: 72,
    hemW: 84,
    hemDrop: 22,
    sleeve: 0.46,
    pantsLen: 2,
    pantsW: [42, 28],
    cut: "tajam",
    pockets: false,
    apron: true,
    swing: 0.9,
    seatH: 175
  }
};
var HEIGHT_M = { pintar: 1.7, bijak: 1.7, aco: 1.29, ayah: 1.7, penjual: 1.61 };
function shade(hex, k = 0.7) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round((n >> 16) * k * 0.96);
  const g = Math.round((n >> 8 & 255) * k * 0.95);
  const b = Math.round(Math.min(255, (n & 255) * k * 1.08 + 8));
  return `rgb(${r},${g},${b})`;
}
function cel(c, color, path, shadow, width = LINE) {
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
function curve(c, pts, width, color = INK) {
  c.beginPath();
  c.moveTo(...pts[0]);
  if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]);
  else pts.slice(1).forEach((p) => c.lineTo(...p));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function dot(c, [x, y], r, color = INK) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}
var poly = (pts) => (p) => {
  p.moveTo(...pts[0]);
  pts.slice(1).forEach((q) => p.lineTo(...q));
};
var FACES = {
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
  kesal: { eye: "buka", lid: 0.62, pupil: 8, look: [0.5, 0.75], brow: [-52, -24] }
};
function drawEyes(c, pose, cy) {
  const d = FACES[pose.face];
  const view = pose.view;
  const gap = HEAD_W * 0.26;
  const mid = CX + (view === "serong" ? 34 : 0);
  const y = cy + 12;
  const eyes = view === "samping" ? [{ x: CX + 66, side: 1, sx: 0.8 }] : [
    { x: mid - gap / 2, side: -1, sx: 1 },
    { x: mid + gap / 2, side: 1, sx: view === "serong" ? 0.86 : 1 }
  ];
  for (const e of eyes) {
    const R = 27 * (d.r ?? 1);
    const kind = pose.blink ? "tutup" : d.eye;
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
        [e.x - e.side * 26 * e.sx, y + inner + 6]
      ]),
      void 0,
      4
    );
  }
  if (d.sweat) {
    const x = view === "samping" ? CX + 8 : mid - 88;
    cel(c, "#bfe6ff", (p) => {
      p.moveTo(x, y - 62);
      p.bezierCurveTo(x + 24, y - 30, x + 14, y - 14, x, y - 14);
      p.bezierCurveTo(x - 14, y - 14, x - 24, y - 30, x, y - 62);
    }, void 0, 5);
  }
}
var MOUTHS = {
  netral: "datar",
  tenang: "tipis",
  senyum: "lebar",
  fokus: "tegas",
  terburu: "gigit",
  yakin: "miring",
  kaget: "menganga",
  takut: "gemetar",
  sakit: "meringis",
  menyesal: "turun",
  sadar: "o",
  sedih: "sedih",
  berpikir: "mikir",
  lega: "lega",
  kesal: "mengerucut"
};
var MOUTH_IN = "#6a2436";
var TONGUE = "#d9696b";
var TALK = {
  acoTanya: { shapes: ["o", "menganga", "tipis"], per: 4.5, phrase: 3, rest: 10, closed: "tipis" },
  // cepat, bertanya
  acoRengek: { shapes: ["sedih", "o", "menganga"], per: 6, phrase: 2, rest: 12, closed: "sedih" },
  // merengek
  ayah: { shapes: ["tipis", "o", "datar"], per: 10, phrase: 2, rest: 16, closed: "datar" },
  // pelan, berwibawa
  penjual: { shapes: ["lebar", "menganga", "lebar", "o"], per: 5.5, phrase: 3, rest: 8, closed: "lebar" }
  // membujuk
};
function talkMouth(kind, frame) {
  const t = TALK[kind];
  const span = t.phrase * t.shapes.length * t.per;
  const total = span + t.rest;
  const f = (frame % total + total) % total;
  if (f >= span) return t.closed;
  return t.shapes[Math.floor(f / t.per) % t.shapes.length];
}
function drawMouth(c, pose, cy) {
  const v = pose.view;
  const x = CX + (v === "samping" ? 72 : v === "serong" ? 38 : 0);
  const y = cy + 70;
  c.save();
  c.translate(x, y);
  c.scale(v === "samping" ? 0.6 : v === "serong" ? 0.9 : 1, 1);
  const q = (a, b, d, w = 7) => curve(c, [a, b, d], w);
  const fill = (path, inner = null) => {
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
  const teeth = (top, h) => {
    c.fillStyle = "#fffaf2";
    c.fillRect(-50, top, 100, h);
  };
  const tongue = (ty) => {
    c.fillStyle = TONGUE;
    c.beginPath();
    c.ellipse(4, ty, 18, 11, 0, 0, Math.PI * 2);
    c.fill();
  };
  switch (pose.mouth ?? MOUTHS[pose.face]) {
    case "datar":
      q([-17, 0], [0, 4], [17, 0]);
      break;
    case "tipis":
      q([-21, -2], [0, 11], [21, -2]);
      break;
    case "lebar":
      fill((p) => {
        p.moveTo(-33, -7);
        p.quadraticCurveTo(0, -1, 33, -7);
        p.bezierCurveTo(22, 30, -22, 30, -33, -7);
      }, () => {
        teeth(-12, 15);
        tongue(21);
      });
      break;
    case "tegas":
      q([-20, 3], [2, 6], [24, -5], 8);
      break;
    case "gigit":
      fill((p) => p.roundRect(-24, -8, 50, 21, 8), () => teeth(-12, 30));
      curve(c, [[-22, 3], [24, 2]], 4);
      break;
    case "miring":
      q([-23, 5], [8, 15], [27, -9], 8);
      q([24, -15], [31, -10], [33, -3], 5);
      break;
    case "menganga":
      fill((p) => p.ellipse(2, 8, 20, 27, 0.08, 0, Math.PI * 2), () => {
        teeth(-22, 12);
        tongue(31);
      });
      break;
    case "gemetar":
      fill((p) => {
        p.moveTo(-28, 9);
        p.quadraticCurveTo(-14, -12, 0, -2);
        p.quadraticCurveTo(14, -12, 28, 7);
        p.quadraticCurveTo(0, 24, -28, 9);
      }, () => tongue(19));
      break;
    case "meringis":
      fill((p) => {
        p.moveTo(-33, -3);
        p.quadraticCurveTo(0, -14, 33, -5);
        p.lineTo(27, 18);
        p.quadraticCurveTo(0, 9, -29, 20);
      }, () => teeth(-20, 45));
      q([-31, 8], [0, -1], [30, 7], 4);
      [-11, 11].forEach((dx) => curve(c, [[dx, -8], [dx, 12]], 3));
      break;
    case "turun":
      q([-20, 7], [0, -7], [20, 6]);
      break;
    case "o":
      fill((p) => p.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2));
      break;
    case "sedih":
      q([-24, 11], [0, -11], [24, 11]);
      break;
    case "mikir":
      q([-6, 4], [10, -3], [26, 1]);
      break;
    case "lega":
      q([-26, -4], [0, 17], [26, -4], 8);
      q([-31, -8], [-27, -5], [-26, 0], 4);
      q([31, -8], [27, -5], [26, 0], 4);
      break;
    case "mengerucut":
      fill((p) => p.ellipse(9, 5, 13, 9, 0, 0, Math.PI * 2));
      q([-12, -6], [-19, 0], [-14, 8], 4);
      break;
  }
  c.restore();
}
function headPath(cy) {
  const rx = HEAD_W / 2;
  const ry = HEAD_H / 2;
  return (p) => {
    p.moveTo(CX, cy - ry);
    p.bezierCurveTo(CX + rx * 0.86, cy - ry, CX + rx * 1.13, cy + ry * 0.12, CX + rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX + rx * 0.4, cy + ry * 1.09, CX - rx * 0.4, cy + ry * 1.09, CX - rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX - rx * 1.13, cy + ry * 0.12, CX - rx * 0.86, cy - ry, CX, cy - ry);
  };
}
function drawTufts(c, pose, cy) {
  const o = OUTFITS[pose.who];
  const t = cy - HEAD_H / 2;
  const spikes = pose.view === "samping" ? [
    [[CX - 34, t + 8], [CX + 14, t - 4], [CX - 18, t - 52]],
    [[CX + 20, t + 4], [CX + 62, t + 6], [CX + 66, t - 38]]
  ] : [
    [[CX - 66, t + 10], [CX - 22, t - 4], [CX - 74, t - 52]],
    [[CX - 14, t - 6], [CX + 30, t - 6], [CX + 10, t - 64]],
    [[CX + 40, t - 2], [CX + 78, t + 12], [CX + 100, t - 42]]
  ];
  spikes.forEach(([a, b, tip]) => cel(c, o.hair, poly([a, tip, b]), void 0, 6));
}
function drawHair(c, pose, cy) {
  const o = OUTFITS[pose.who];
  const sharp = o.cut === "tajam";
  const t = cy - HEAD_H / 2;
  const L = CX - HEAD_W / 2;
  const R = CX + HEAD_W / 2;
  const shadowSide = poly([[CX + 30, t - 60], [R + 60, t - 40], [R + 60, cy + 130], [CX + 76, cy + 90]]);
  const crown = (p, endY) => {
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
      p.lineTo(CX + 80 + shift, t + 56);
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
function drawHead(c, pose, cy) {
  const o = OUTFITS[pose.who];
  const back = pose.view === "belakang";
  const ear = (x) => cel(c, o.skin, (p) => p.ellipse(x, cy + 24, 17, 23, 0, 0, Math.PI * 2), void 0, 6);
  if (pose.view === "depan" || back) [-1, 1].forEach((s) => ear(CX + s * (HEAD_W / 2 - 4)));
  if (pose.view === "serong") ear(CX - HEAD_W / 2 + 6);
  const shadow = (p) => {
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
var massOnly = false;
function limb(c, a, joint, b, width = LIMB) {
  curve(c, [a, [2 * joint[0] - (a[0] + b[0]) / 2, 2 * joint[1] - (a[1] + b[1]) / 2], b], width);
}
function shoe(c, pose, x, y, dir, angle = 0) {
  const o = OUTFITS[pose.who];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (dir === 0) {
    cel(c, o.shoes, (p) => p.ellipse(0, -13, 29, 15, 0, 0, Math.PI * 2), void 0, 7);
  } else {
    c.scale(dir, 1);
    cel(c, o.shoes, (p) => {
      p.moveTo(-20, -2);
      p.quadraticCurveTo(-24, -30, 2, -29);
      p.quadraticCurveTo(48, -24, 46, -8);
      p.quadraticCurveTo(44, 0, 30, 0);
      p.lineTo(-14, 0);
    }, void 0, 7);
  }
  c.restore();
}
function leg(c, pose, hip, knee, foot, dir, angle = 0, bent = false) {
  if (massOnly) return;
  const o = OUTFITS[pose.who];
  const ankle = [foot[0], foot[1] - 20];
  limb(c, hip, knee, ankle);
  const [wInk, wFill] = o.pantsW;
  if (o.pantsLen > 1 && bent) {
    curve(c, [hip, knee], wInk);
    curve(c, [knee, ankle], wInk);
    curve(c, [hip, knee], wFill, o.pants);
    curve(c, [knee, ankle], wFill, o.pants);
  } else if (o.pantsLen > 1) {
    const ctrl = [2 * knee[0] - (hip[0] + ankle[0]) / 2, 2 * knee[1] - (hip[1] + ankle[1]) / 2];
    curve(c, [hip, ctrl, ankle], wInk);
    curve(c, [hip, ctrl, ankle], wFill, o.pants);
  } else {
    const mid = [hip[0] + (knee[0] - hip[0]) * o.pantsLen, hip[1] + (knee[1] - hip[1]) * o.pantsLen];
    curve(c, [hip, mid], wInk);
    curve(c, [hip, mid], wFill, o.pants);
  }
  shoe(c, pose, foot[0], foot[1], dir, angle);
}
function arm(c, pose, from, elbow, hand, point = false) {
  if (massOnly) return;
  const o = OUTFITS[pose.who];
  limb(c, from, elbow, hand);
  const cuff = [from[0] + (elbow[0] - from[0]) * o.sleeve, from[1] + (elbow[1] - from[1]) * o.sleeve];
  curve(c, [from, cuff], 44);
  curve(c, [from, cuff], 29, o.jacket);
  if (o.rolled) {
    const dx = elbow[0] - from[0];
    const dy = elbow[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const band = [[cuff[0] - nx * 16, cuff[1] - ny * 16], [cuff[0] + nx * 16, cuff[1] + ny * 16]];
    curve(c, band, 14);
    curve(c, band, 8, o.inner);
  }
  if (point) {
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const len = Math.hypot(dx, dy) || 1;
    curve(c, [hand, [hand[0] + dx / len * 30, hand[1] + dy / len * 30]], 7);
  }
  dot(c, hand, 17);
}
var BOX_BODY = "#d6b585";
var BOX_LID = "#7b5a43";
function drawShoeBox(c, x, y, w, h) {
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const sh = (top, bot) => poly([[x0 + w * 0.62, top], [x0 + w + 12, top], [x0 + w + 12, bot], [x0 + w * 0.7, bot]]);
  cel(c, BOX_BODY, (p) => p.roundRect(x0, y0, w, h, 6), sh(y0 - 10, y0 + h + 10), 7);
  cel(c, BOX_LID, (p) => p.roundRect(x0 - 6, y0 - 4, w + 12, h * 0.36, 6), sh(y0 - 14, y0 + h * 0.36 + 4), 7);
}
function drawApron(c, pose, top, hip, bottom) {
  const o = OUTFITS[pose.who];
  const v = pose.view;
  const narrow = v === "samping" ? 0.7 : v === "serong" ? 0.9 : 1;
  const w = o.bodyW * narrow;
  const hem = (o.hemW + 6) * narrow;
  const yT = top + 64;
  const yB = bottom + 84;
  if (v === "belakang") {
    [-1, 1].forEach((s) => {
      curve(c, [[CX + s * 34, top + 4], [CX - s * 22, hip - 30]], 11);
      curve(c, [[CX + s * 34, top + 4], [CX - s * 22, hip - 30]], 6, o.accent);
    });
    cel(c, o.accent, poly([[CX, hip - 28], [CX - 32, hip - 48], [CX - 32, hip - 10]]), void 0, 6);
    cel(c, o.accent, poly([[CX, hip - 28], [CX + 32, hip - 48], [CX + 32, hip - 10]]), void 0, 6);
    return;
  }
  const mid = CX + (v === "serong" ? 22 : v === "samping" ? w - 12 : 0);
  if (v === "samping") {
    cel(
      c,
      o.accent,
      poly([[CX + 2, yT], [CX + w + 6, yT], [CX + hem + 12, yB], [CX - 6, yB]]),
      poly([[CX + w * 0.5, yT - 10], [CX + hem + 30, yT - 10], [CX + hem + 30, yB + 10], [CX + w * 0.7, yB + 10]]),
      7
    );
    return;
  }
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
  const pt = yB - 70;
  curve(c, [[mid - 34 * narrow, pt], [mid + 34 * narrow, pt]], 5);
  curve(c, [[mid - 34 * narrow, pt], [mid - 30 * narrow, pt + 38]], 5);
  curve(c, [[mid + 34 * narrow, pt], [mid + 32 * narrow, pt + 38]], 5);
  curve(c, [[mid - 30 * narrow, pt + 38], [mid + 32 * narrow, pt + 38]], 5);
}
function drawTorso(c, pose, hip) {
  const o = OUTFITS[pose.who];
  const v = pose.view;
  const top = hip - o.torsoH;
  const narrow = v === "samping" ? 0.7 : v === "serong" ? 0.9 : 1;
  const w = o.bodyW * narrow;
  const hem = o.hemW * narrow;
  const bottom = hip + o.hemDrop;
  const jacket = (p) => {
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
      cel(c, o.inner, poly([[mid - 34, top + 2], [mid + 34, top + 2], [mid + 4, top + 108]]), void 0, 6);
      curve(c, [[mid + 3, top + 108], [mid + 1, bottom + 6]], 6);
      [-1, 1].forEach((s) => curve(c, [[mid + s * 36, top + 2], [mid + s * 30, top + 58], [mid + s * 4, top + 108]], 6));
      if (o.pockets) [-1, 1].forEach((s) => curve(c, [[CX + s * 30, hip - 42], [CX + s * 62 * narrow, hip - 48]], 6));
    } else {
      const neck = [[mid - 36, top + 6], [mid, top + 46], [mid + 36, top + 6]];
      curve(c, neck, 10);
      curve(c, neck, 5, o.inner);
    }
  } else {
    if (o.neck === "kerah") curve(c, [[mid - 4, top + 14], [mid + 4, top + 80], [CX + hem - 14, bottom - 2]], 5);
    else curve(c, [[mid - 8, top + 8], [mid + 8, top + 30]], 8);
  }
  if (o.apron) drawApron(c, pose, top, hip, bottom);
  if (pose.who === "pintar") {
    const swing = pose.action === "jalan" ? Math.sin((pose.phase ?? 0) * Math.PI * 4) * 8 : 0;
    const flip = v === "belakang" ? -1 : 1;
    const bx = CX + flip * (v === "samping" ? -34 : pose.action === "duduk" ? -80 : 66) + swing;
    const strap = [[CX + (pose.action === "duduk" ? 1 : -1) * flip * 40 * narrow, top + 4], [bx, hip - 22]];
    curve(c, strap, 22);
    curve(c, strap, 11, o.accent);
    cel(c, o.accent, (p) => p.roundRect(bx - 40, hip - 30, 80, 66, 14), poly([[bx + 12, hip - 60], [bx + 60, hip - 60], [bx + 60, hip + 60], [bx + 20, hip + 60]]), 7);
    curve(c, [[bx - 38, hip - 6], [bx, hip + 6], [bx + 38, hip - 6]], 6);
  }
}
function drawScarf(c, pose, hip) {
  if (pose.who !== "bijak") return;
  const o = OUTFITS.bijak;
  const top = hip - o.torsoH;
  const v = pose.view;
  const w = v === "samping" ? 46 : 66;
  if (v !== "belakang") {
    const x = CX + (v === "samping" ? 24 : v === "serong" ? 34 : 24);
    cel(c, o.accent, poly([[x - 18, top + 14], [x + 18, top + 14], [x + 24, top + 108], [x - 12, top + 114]]), void 0, 7);
  }
  cel(c, o.accent, (p) => {
    p.moveTo(CX - w, top - 4);
    p.quadraticCurveTo(CX, top + 14, CX + w, top - 4);
    p.quadraticCurveTo(CX + w + 12, top + 20, CX + w - 4, top + 30);
    p.quadraticCurveTo(CX, top + 54, CX - w + 4, top + 30);
    p.quadraticCurveTo(CX - w - 12, top + 20, CX - w, top - 4);
  }, poly([[CX + 22, top - 30], [CX + 100, top - 30], [CX + 100, top + 70], [CX + 36, top + 70]]), 7);
}
var gesturesOf = (pose) => pose.gesture === void 0 ? [] : Array.isArray(pose.gesture) ? pose.gesture : [pose.gesture];
function drawFigure(c, pose) {
  const o = OUTFITS[pose.who];
  const gs = gesturesOf(pose);
  const has = (g) => gs.includes(g);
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
  const lean = ((pose.lean ?? (a === "jalan" ? o.lean.jalan : a === "duduk" ? 6 : kursi ? 4 : a === "berdiri" ? o.lean.berdiri : 0)) + slump * 5) * Math.PI / 180;
  const k = o.bodyW / 76;
  const hipW = (v === "samping" ? 8 : v === "serong" ? 26 : 38) * k;
  const shW = (v === "samping" ? 6 : v === "serong" ? 60 : 68) * k;
  const sy = top + 40 + slump * 14;
  const A = o.armK;
  const sit = a === "duduk" ? -80 : 0;
  const upper = (fn) => {
    c.save();
    c.translate(sit, 0);
    c.translate(CX, hip);
    c.rotate(profile ? lean : 0);
    c.translate(-CX, -hip);
    fn();
    c.restore();
  };
  const box = has("bawa_kotak") ? { x: profile ? CX + 84 : CX, y: sy + 160, w: profile ? 118 : 150, h: 66 } : has("peluk_kotak") ? { x: profile ? CX + 74 : CX, y: hip - 66, w: profile ? 108 : 138, h: 62 } : null;
  const legs = [-1, 1].map((s) => {
    const h = [CX + sit + s * hipW, hip];
    if (has("tendang") && (a === "berdiri" || a === "jalan") && profile) {
      return s > 0 ? { hip: h, knee: [h[0] + 70, hip + (SOLE_Y - hip) * 0.55 - 8], foot: [h[0] + 150, SOLE_Y - 40], angle: -0.35 } : { hip: h, knee: [h[0] - 6, (hip + SOLE_Y) / 2], foot: [CX - hipW - 10, SOLE_Y] };
    }
    if (a === "jalan") {
      const sw = Math.sin(ph) * s;
      const up = Math.max(0, Math.cos(ph) * s) * 40;
      const x = h[0] + (profile ? sw * o.stride : sw * 6);
      return { hip: h, knee: [(h[0] + x) / 2 + (profile ? 12 + up * 0.5 : 0), (hip + SOLE_Y) / 2 - up * 0.4], foot: [x, SOLE_Y - up] };
    }
    if (a === "jatuh") {
      return s < 0 ? { hip: h, knee: [CX - 96, hip + 118], foot: [CX - 150, hip + 236], angle: 0.6 } : { hip: h, knee: [CX + 122, hip + 66], foot: [CX + 150, hip + 196], angle: -0.7 };
    }
    if (a === "duduk") {
      return s < 0 ? { hip: h, knee: [CX + 90, SOLE_Y - 22], foot: [CX + 226, SOLE_Y] } : { hip: h, knee: [CX + 104, hip - 146], foot: [CX + 142, SOLE_Y - 6] };
    }
    if (kursi) {
      const thigh = legLen * 0.55;
      if (profile) {
        return s < 0 ? { hip: h, knee: [h[0] + thigh * 0.92, hip - 4], foot: [h[0] + thigh * 0.92 + 10, SOLE_Y] } : { hip: h, knee: [h[0] + thigh, hip], foot: [h[0] + thigh + 14, SOLE_Y] };
      }
      return { hip: h, knee: [h[0] + s * 18, hip + 26], foot: [CX + s * (hipW + 22), SOLE_Y] };
    }
    return { hip: h, knee: [h[0] + s * 4, (hip + SOLE_Y) / 2], foot: [CX + s * (hipW + 8), SOLE_Y] };
  });
  const pointer = has("tunjuk") ? has("tarik_baju") ? -1 : 1 : 0;
  const gestureArm = (s, from) => {
    const fx = from[0];
    const near = s > 0;
    if (has("tempel_kaca")) {
      if (profile)
        return near ? { from, elbow: [fx + 60, sy + 52], hand: [fx + 150, sy + 14], front: true } : { from, elbow: [fx + 54, sy + 40], hand: [fx + 132, sy - 4], front: false };
      return { from, elbow: [CX + s * 118, sy + 34], hand: [CX + s * 92, sy - 48], front: false };
    }
    if (has("peluk_kotak") && box) {
      if (profile)
        return near ? { from, elbow: [fx + 26, hip - 76], hand: [box.x + 40, box.y - 30], front: true } : { from, elbow: [fx + 24, hip - 80], hand: [box.x - 6, box.y - 34], front: true };
      return { from, elbow: [CX + s * 100, hip - 74], hand: [box.x + s * 52, box.y - 30], front: true };
    }
    if (has("bawa_kotak") && box) {
      if (profile)
        return near ? { from, elbow: [fx + 30, sy + 130], hand: [box.x + 34, box.y + 26], front: true } : { from, elbow: [fx - 6, sy + 124], hand: [box.x - 36, box.y + 22], front: false };
      return { from, elbow: [CX + s * 98, sy + 128], hand: [box.x + s * (box.w / 2 + 2), box.y + 8], front: true };
    }
    if (has("tarik_baju") && near) {
      return profile ? { from, elbow: [fx + 44, sy + 96], hand: [fx + 104, sy + 122], front: true } : { from, elbow: [CX + s * 112, sy + 92], hand: [CX + s * 152, sy + 112], front: false };
    }
    if (pointer === s) {
      return profile ? { from, elbow: [fx + 66, sy + 14], hand: [fx + 142, sy - 34], front: near, point: true } : { from, elbow: [CX + s * 116, sy + 10], hand: [CX + s * 170, sy - 50], front: false, point: true };
    }
    if (has("usap_kepala") && near) {
      return { from, elbow: [fx + 66, sy - 22], hand: [fx + 108, sy - 104], front: true };
    }
    if (has("tepuk_bahu") && near) {
      return { from, elbow: [fx + 66, sy + 84], hand: [fx + 112, sy + 58], front: true };
    }
    if (has("tangan_terbuka")) {
      if (profile)
        return near ? { from, elbow: [fx + 58, sy + 96], hand: [fx + 142, sy + 112], front: true } : { from, elbow: [fx + 52, sy + 76], hand: [fx + 126, sy + 54], front: false };
      return { from, elbow: [CX + s * 114, sy + 96], hand: [CX + s * 158, sy + 58], front: false };
    }
    if (has("saku")) {
      if (profile)
        return near ? { from, elbow: [fx - 30, sy + 108], hand: [CX + 22, hip + 10], front: false } : { from, elbow: [fx - 62, sy + 112], hand: [CX - 6, hip + 8], front: false };
      return { from, elbow: [CX + s * 118, sy + 108], hand: [CX + s * 70, hip + 14], front: false };
    }
    if (has("pangku") || kursi) {
      if (profile)
        return near ? { from, elbow: [fx + 30, hip - 86], hand: [CX + 92, hip - 20], front: true } : { from, elbow: [fx + 34, hip - 84], hand: [CX + 112, hip - 16], front: false };
      return { from, elbow: [CX + s * 104, hip - 84], hand: [CX + s * 54, hip - 2], front: true };
    }
    return null;
  };
  const arms = [-1, 1].map((s) => {
    const from = [CX + s * shW, sy];
    const g = gestureArm(s, from);
    if (g) return g;
    if (a === "jatuh") {
      return { from, elbow: [CX + s * 150, sy - 6 - s * 20], hand: [CX + s * 178, sy - 118 - s * 28], front: true };
    }
    if (a === "duduk") {
      const hand = s < 0 ? [CX + 200, hip - 88] : [CX + 212, hip - 46];
      return { from, elbow: [(from[0] + hand[0]) / 2 - 4, (from[1] + hand[1]) / 2 + (s < 0 ? 40 : -4)], hand, front: true };
    }
    if (a === "napas") {
      return s > 0 ? { from, elbow: [CX + 118, sy + 92], hand: [CX + 18, sy + 78], front: true } : { from, elbow: [CX - 96, sy + 98], hand: [CX - 100, sy + 184], front: false };
    }
    if (a === "jalan") {
      const sw = -Math.sin(ph) * s;
      const fast = o.swing;
      return profile ? { from, elbow: [from[0] + sw * 46 * fast - 10, sy + 90 * A], hand: [from[0] + sw * 100 * fast, sy + 164 * A - Math.abs(sw) * 24], front: s > 0 } : { from, elbow: [CX + s * 112, sy + 88 * A], hand: [CX + s * (118 + sw * 10), sy + 172 * A - Math.max(0, sw) * 24], front: false };
    }
    const x = v === "samping" ? CX + s * 12 - 4 : CX + s * 104;
    return { from, elbow: [v === "samping" ? x - 8 : CX + s * 100, sy + 94 * A], hand: [x + (v === "samping" ? 6 : 0), sy + 182 * A], front: v === "samping" && s > 0 };
  });
  const legsAfter = a === "duduk" || kursi && v !== "belakang";
  upper(() => arms.filter((m) => !m.front).forEach((m) => arm(c, pose, m.from, m.elbow, m.hand, m.point)));
  if (!legsAfter) legs.forEach((l) => leg(c, pose, l.hip, l.knee, l.foot, dir, l.angle, kursi));
  upper(() => drawTorso(c, pose, hip));
  if (legsAfter) legs.forEach((l) => leg(c, pose, l.hip, l.knee, l.foot, a === "duduk" ? 1 : dir, l.angle, kursi));
  if (box && !massOnly) upper(() => drawShoeBox(c, box.x, box.y, box.w, box.h));
  upper(() => {
    const nod = pose.nod ?? 0;
    const tilt = ((pose.tilt ?? 0) + nod * 4) * Math.PI / 180;
    const ny = headY + HEAD_H * 0.5 + 8;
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
var scratch = null;
function drawCharacter(c, pose) {
  scratch ??= document.createElement("canvas");
  scratch.width = CARD_W;
  scratch.height = CARD_H;
  const s = scratch.getContext("2d");
  s.lineCap = "round";
  s.lineJoin = "round";
  const sc = OUTFITS[pose.who].scale;
  if (sc !== 1) {
    s.translate(CX, SOLE_Y);
    s.scale(sc, sc);
    s.translate(-CX, -SOLE_Y);
  }
  if (pose.action === "jatuh") {
    s.translate(CX, 600);
    s.rotate(-0.5);
    s.scale(0.9, 0.9);
    s.translate(-CX, -600);
  }
  drawFigure(s, pose);
  if (pose.rim) {
    const mass = document.createElement("canvas");
    mass.width = CARD_W;
    mass.height = CARD_H;
    const m = mass.getContext("2d");
    m.lineCap = "round";
    m.lineJoin = "round";
    m.setTransform(s.getTransform());
    massOnly = true;
    drawFigure(m, pose);
    massOnly = false;
    const r = document.createElement("canvas");
    r.width = CARD_W;
    r.height = CARD_H;
    const k = r.getContext("2d");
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

// src/persimpangan/lights.ts
var PRESETS = {
  kabut: { sunAz: 42, sunEl: 15, sun: [0.86, 0.83, 0.82], amb: [0.48, 0.53, 0.68], skyTop: [0.5, 0.62, 0.8], skyHor: [0.8, 0.83, 0.87], fog: [0.73, 0.77, 0.83], fogNear: 9, fogFar: 125, mist: 1, motes: 0.25, sat: 0.92, split: 1, glow: 0.35, rim: "#e6eeff" },
  dingin: { sunAz: 60, sunEl: 22, sun: [0.74, 0.75, 0.8], amb: [0.45, 0.5, 0.66], skyTop: [0.44, 0.54, 0.7], skyHor: [0.7, 0.74, 0.8], fog: [0.63, 0.68, 0.75], fogNear: 8, fogFar: 105, mist: 0.85, motes: 0.15, sat: 0.85, split: 0.15, glow: 0.12, rim: "#cfe0ff" },
  bahaya: { sunAz: 100, sunEl: 34, sun: [0.88, 0.84, 0.84], amb: [0.36, 0.39, 0.56], skyTop: [0.36, 0.45, 0.62], skyHor: [0.66, 0.68, 0.74], fog: [0.55, 0.58, 0.66], fogNear: 8, fogFar: 100, mist: 0.5, motes: 0.1, sat: 0.84, split: 0, glow: 0.1, rim: "#d5e2ff" },
  lembut: { sunAz: 50, sunEl: 26, sun: [0.92, 0.85, 0.78], amb: [0.47, 0.5, 0.66], skyTop: [0.48, 0.61, 0.8], skyHor: [0.82, 0.82, 0.83], fog: [0.7, 0.73, 0.79], fogNear: 18, fogFar: 155, mist: 0.45, motes: 0.35, sat: 0.92, split: 0.35, glow: 0.2, rim: "#ffeeda" },
  jernih: { sunAz: 55, sunEl: 24, sun: [1, 0.92, 0.8], amb: [0.5, 0.52, 0.68], skyTop: [0.38, 0.6, 0.86], skyHor: [0.86, 0.87, 0.88], fog: [0.76, 0.8, 0.86], fogNear: 22, fogFar: 200, mist: 0.4, motes: 0.45, sat: 1, split: 1, glow: 0.35, rim: "#ffeccb" },
  emas: { sunAz: 24, sunEl: 11, sun: [1.3, 0.94, 0.58], amb: [0.5, 0.42, 0.66], skyTop: [0.54, 0.5, 0.68], skyHor: [1, 0.77, 0.49], fog: [0.98, 0.74, 0.52], fogNear: 14, fogFar: 175, mist: 0.55, motes: 1, sat: 1.1, split: 0.3, glow: 1, rim: "#ffd59a" },
  pagi: { sunAz: 38, sunEl: 19, sun: [1.16, 0.97, 0.74], amb: [0.5, 0.49, 0.68], skyTop: [0.44, 0.62, 0.86], skyHor: [0.98, 0.86, 0.7], fog: [0.86, 0.8, 0.76], fogNear: 40, fogFar: 260, mist: 0.35, motes: 0.5, sat: 1.04, split: 0.8, glow: 0.5, rim: "#ffe0b0" }
};
function mixPreset(a, b, t) {
  const out = { ...a };
  for (const k of Object.keys(a)) {
    const x = a[k];
    const y = b[k];
    if (typeof x === "number") out[k] = lerp(x, y, t);
    else if (Array.isArray(x)) out[k] = lerp3(x, y, t);
    else out[k] = t < 0.5 ? x : y;
  }
  return out;
}
function lightAt(shotId, name, frame) {
  if (shotId === "5D") return mixPreset(PRESETS.jernih, PRESETS.emas, smooth(clamp((frame - 1505) / 80)));
  if (shotId === "S05") return mixPreset(PRESETS.emas, PRESETS.kabut, smooth(clamp((frame - 840) / 120)));
  if (shotId === "S11") return mixPreset(PRESETS.lembut, PRESETS.emas, smooth(clamp((frame - 2610) / 150)));
  return PRESETS[name];
}

// src/persimpangan/layout.ts
var AYAH_STAND_PX = 773;
var WORLD_M_PER_PX = 1.7 / AYAH_STAND_PX;
var CARD_WORLD = {
  w: 600 * WORLD_M_PER_PX,
  h: 1e3 * WORLD_M_PER_PX,
  /** telapak kaki berada segini di atas tepi bawah kartu (uAnchor.y = 0.025) */
  soleFromBottom: (1e3 - SOLE_Y) * WORLD_M_PER_PX,
  anchor: [0.5, (1e3 - SOLE_Y) / 1e3]
};
var HEAD_H2 = 800 / 3.5;
var LEG2 = HEAD_H2 * 1.4;
var seatHipM = (who) => OUTFITS[who].seatH * OUTFITS[who].scale * WORLD_M_PER_PX;
var seatLiftM = (who) => seatHipM("ayah") - seatHipM(who);
function headCenterM(who, seated = false) {
  const o = OUTFITS[who];
  const hip = seated ? SOLE_Y - o.seatH : SOLE_Y - LEG2 * o.legK;
  const headY = hip - o.torsoH - HEAD_H2 / 2 + 20;
  return (SOLE_Y - headY) * o.scale * WORLD_M_PER_PX + (seated ? seatLiftM(who) : 0);
}
var topM = (who) => HEIGHT_M[who];
var PAL = {
  kardus: "#d6b585",
  cokelat: "#7b5a43",
  krem: "#f4e8cf",
  abuBiru: "#aeb8c6",
  abuGelap: "#454b5a",
  lumut: "#5f7d5a",
  merah: "#a8452f",
  // stiker etalase, celemek, awning
  biruTua: "#2e4067",
  kayuGelap: "#4c3426",
  arang: "#2f2a33"
};
var SHOP = {
  wallZ: 0,
  glass: { x0: -2.4, x1: 2.4, y0: 0.55, y1: 2.55 },
  /** Stiker diskon: bentuk merah polos, tanpa angka atau huruf. */
  stickers: [
    { x: 0.8, y: 1.35, r: 0.15 },
    { x: -1.5, y: 1.95, r: 0.1 }
  ],
  door: { x0: 3, x1: 4, h: 2.2 },
  wallH: 3.6,
  sidewalkZ1: 4.2,
  curbZ1: 4.45,
  roadZ1: 10.5,
  interiorBackZ: -3.5,
  shelfY: [0.45, 1, 1.55],
  /** Titik fokus DOF di etalase. */
  heroShoe: [0.8, 1.08, -0.65],
  /** Aco' berhenti di sini, telapak menempel kaca. */
  acoGlass: [0.8, 0, 0.3],
  /** Ayah dan Aco' berdiri sejajar di kiri stiker (x = 0,8) agar stiker tidak jatuh persis di belakang kepala saat dua-shot. */
  ayahSpot: [-0.7, 0, 1.3],
  acoSpot: [-0.3, 0, 1.3],
  penjualOut: [2.2, 0, 0.9],
  doorSpot: [3.5, 0, -0.3]
};
var LANE = {
  halfWidth: 1.3,
  x0: -12,
  x1: 50,
  fenceZ: -2.1,
  houseX: 36,
  houseD: 8,
  houseHalfW: 3,
  houseH: 3
};
var ROOM = {
  x0: -3.2,
  x1: 3.2,
  z0: -3,
  z1: 3.8,
  h: 2.7,
  sofa: { x: 0.5, z: -2.3, w: 2.2, d: 0.9, back: 0.95 },
  // muka sofa di z = -1,85, 5 cm di belakang bidang kartu duduk
  table: { x: 0.5, z: -0.75, w: 1.1, d: 0.6, top: 0.54 },
  doorZ: [0, 0.95],
  doorH: 2.1,
  /** posisi duduk (bidang kartu), 0,1 m di depan muka sofa (z = -1,9) supaya betis dan kaki tidak terbenam di badan sofa; Aco' di sisi kanan layar Ayah, jarak 0,38 m = jangkauan tepuk bahu */
  ayahSeat: [0.3, 0, -1.8],
  acoSeat: [0.68, 0, -1.8],
  /** pintu masuk Ayah dan posisi berdiri di meja */
  ayahDoor: [3, 0, 0.45],
  ayahAtTable: [1.18, 0, -0.58],
  boxOnTable: [0.58, 0.59, -0.75]
};
var WORLD_BOUNDS = {
  trotoar: [-14, -6, 30, 22],
  jalan: [-14, -26, 70, 52],
  ruang: [ROOM.x0, ROOM.z0, ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0]
};

// src/persimpangan/shots.ts
var FPS = 30;
var TOTAL_FRAMES = 3030;
var AUDIO_SRC = "audio/vo_acok.mp3";
var AUDIO_CUT_FROM_FRAME = 1555;
var AUDIO_CUT_TO_FRAME = 1605;
var AUDIO_A = { from: 0, durationInFrames: 1555, startFrom: 0 };
var AUDIO_B = { from: 1555, durationInFrames: 1475, startFrom: 1605 };
var AUDIO_SOURCE_MIN_FRAMES = AUDIO_B.startFrom + AUDIO_B.durationInFrames;
var AUDIO_CUT_FROM_SEC = AUDIO_CUT_FROM_FRAME / FPS;
var AUDIO_CUT_TO_SEC = AUDIO_CUT_TO_FRAME / FPS;
var BICARA = {
  penjual: [[440, 600]],
  acoRengek: [[560, 715]],
  acoTanya: [[1790, 1960]],
  ayah: [[2e3, 2250], [2420, 2600]]
};
var speaking = (w, f) => w.some(([a, b]) => f >= a && f < b);
var D2R = Math.PI / 180;
var ramp = (f, a, b) => clamp((f - a) / (b - a));
var sm = (f, a, b) => smooth(ramp(f, a, b));
var lerpYaw = (a, b, t) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
var walkPhase = (dist, stride) => (dist / stride % 1 + 1) % 1;
var cam = (pos, look, fov, roll = 0) => ({ pos, look, fov, roll });
var EASE = { lin: (t) => t, out: (t) => 1 - (1 - t) ** 2.2, inout: smooth };
function dolly(a, b, from, to, ease = "lin", extrap = false) {
  return (f) => {
    const raw = (f - from) / (to - from);
    const k = extrap ? Math.max(-0.3, Math.min(1.3, raw)) : EASE[ease](clamp(raw));
    return { pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k) };
  };
}
var none = () => null;
var noDof = () => 0;
var noProps = () => [];
var YAW_GLASS = -Math.PI / 2 + 0.26;
var YAW_S04 = Math.atan2(0.5, -0.87);
var YAW_DOOR = Math.atan2(-1.3, 3.2);
var BRAKE_FRAME = 150;
var ACO_WALK_SPEED = 0.033;
var ACO_STOP_X = SHOP.acoGlass[0];
var EMAS_RIM = PRESETS.emas.rim;
function acoTrotoar(f) {
  const g = SHOP.acoGlass;
  const s = SHOP.acoSpot;
  const mk = (pos, yaw, pose, extra = {}) => ({ id: "aco", who: "aco", pos, yaw, mode: "card", pose, ...extra });
  if (f < BRAKE_FRAME) {
    const x2 = ACO_STOP_X - ACO_WALK_SPEED * (BRAKE_FRAME - f);
    return mk([x2, 0, 0.9], 0, { action: "jalan", face: "netral", phase: walkPhase(x2, 0.8) }, { mode: f < 120 ? "reflection" : "card" });
  }
  if (f < 190) {
    const t = sm(f, BRAKE_FRAME, 190);
    const brake = f < 165 ? { action: "berdiri", lean: 9, face: "kaget" } : { action: "berdiri", gesture: "tempel_kaca", face: "kaget", rim: EMAS_RIM };
    return mk([g[0], 0, lerp(0.9, g[2], t)], lerpYaw(0, YAW_GLASS, t), brake);
  }
  if (f < 480) {
    return mk([g[0], 0, g[2]], YAW_GLASS, { action: "berdiri", gesture: "tempel_kaca", face: "kaget", rim: EMAS_RIM, blink: f % 80 < 4 });
  }
  if (f < 540) {
    const t = sm(f, 480, 540);
    return mk([lerp(g[0], s[0], t), 0, lerp(g[2], s[2], t)], lerpYaw(YAW_GLASS, YAW_S04, t), { action: "jalan", face: "fokus", phase: walkPhase((f - 480) * 0.03, 0.8) });
  }
  if (f < 720) {
    const pose = { action: "berdiri", gesture: ["tarik_baju", "tunjuk"], face: "fokus" };
    return mk([s[0], 0, s[2]], YAW_S04, pose, speaking(BICARA.acoRengek, f) ? { talk: "acoRengek" } : {});
  }
  if (f < 905) {
    const sad = f < 800 ? { action: "berdiri", face: "tenang" } : { action: "berdiri", face: "menyesal", slump: 0.6 * sm(f, 800, 830) };
    return mk([s[0], 0, s[2]], f < 880 ? Math.PI / 2 : lerpYaw(Math.PI / 2, 0, sm(f, 880, 905)), sad);
  }
  const x = s[0] + 0.028 * (f - 905);
  return mk([x, 0, s[2]], 0, { action: "jalan", face: "menyesal", slump: 0.7, phase: walkPhase(x, 0.8) });
}
function ayahTrotoar(f) {
  const a = SHOP.ayahSpot;
  const mk = (pos, yaw, pose) => ({ id: "ayah", who: "ayah", pos, yaw, mode: "card", pose });
  if (f < 300) {
    const x2 = Math.max(-9, a[0] - 0.04 * (300 - f));
    return mk([x2, 0, a[2]], 0, { action: f < 296 ? "jalan" : "berdiri", face: "tenang", phase: walkPhase(x2, 1.1) });
  }
  if (f < 570) return mk([a[0], 0, a[2]], lerpYaw(0, YAW_DOOR, sm(f, 300, 312)), { action: "berdiri", face: "tenang" });
  if (f < 720) return mk([a[0], 0, a[2]], lerpYaw(YAW_DOOR, 0, sm(f, 570, 582)), { action: "berdiri", face: "tenang", look: 0.5 });
  if (f < 860) {
    const pose = f < 800 ? { action: "berdiri", face: "tenang", look: -0.9 } : f < 850 ? { action: "berdiri", face: "tenang", gesture: "usap_kepala" } : { action: "berdiri", face: "tenang" };
    return mk([a[0], 0, a[2]], Math.PI / 2, pose);
  }
  if (f < 880) {
    const w = Math.sin((f - 860) * 0.5);
    return mk([a[0], 0, a[2]], lerpYaw(Math.PI / 2, 0, sm(f, 868, 880)), { action: "berdiri", face: "tenang", tilt: 5 * w, look: 0.6 * w });
  }
  const x = a[0] + 0.035 * (f - 880);
  return mk([x, 0, a[2]], 0, { action: "jalan", face: "tenang", phase: walkPhase(x, 1.1) });
}
function penjualTrotoar(f) {
  const door = SHOP.doorSpot;
  const out = SHOP.penjualOut;
  const mk = (pos, yaw, pose, extra = {}) => ({ id: "penjual", who: "penjual", pos, yaw, mode: "card", pose, ...extra });
  const yawOut = Math.atan2(out[2] - door[2], out[0] - door[0]);
  if (f < 340 || f >= 690) return mk(door, yawOut, { action: "berdiri", face: "senyum" }, { mode: "hidden" });
  if (f < 440) {
    const t2 = sm(f, 340, 440);
    return mk([lerp(door[0], out[0], t2), 0, lerp(door[2], out[2], t2)], yawOut, { action: "jalan", face: "senyum", phase: walkPhase((f - 340) * 0.025, 0.95) });
  }
  if (f < 600) {
    const face = Math.floor((f - 440) / 24) % 2 === 0 ? "yakin" : "senyum";
    return mk(out, yawOut, { action: "berdiri", lean: 10, gesture: "tangan_terbuka", face }, speaking(BICARA.penjual, f) ? { talk: "penjual" } : {});
  }
  const t = sm(f, 600, 680);
  return mk([lerp(out[0], door[0], t), 0, lerp(out[2], door[2], t)], lerpYaw(yawOut, yawOut + Math.PI, sm(f, 600, 612)), { action: "jalan", face: "senyum", phase: walkPhase((f - 600) * 0.02, 0.95) });
}
var KICK = { pauseFrom: 1075, kickFrom: 1086, kickTo: 1098, resume: 1105 };
var acoJalanX = (f) => 2 + 0.03 * (Math.min(f, KICK.pauseFrom) - 960) + 0.03 * Math.max(0, f - KICK.resume);
function acoJalan(f) {
  const x = acoJalanX(f);
  const base = { id: "aco", who: "aco", mode: "card", pos: [x, 0, 0], yaw: 0 };
  if (f >= KICK.pauseFrom && f < KICK.resume) {
    const pose = f >= KICK.kickFrom && f < KICK.kickTo ? { action: "berdiri", gesture: ["saku", "tendang"], slump: 0.6, face: "kesal" } : { action: "berdiri", gesture: "saku", slump: 0.8, face: "kesal" };
    return { ...base, pose };
  }
  return { ...base, pose: { action: "jalan", gesture: "saku", slump: 0.8, face: "kesal", phase: walkPhase(x, 0.8) } };
}
function ayahJalan(f) {
  const x = 3.3 + 0.033 * (f - 960);
  return { id: "ayah", who: "ayah", pos: [x, 0, 0.15], yaw: 0, mode: "card", pose: { action: "jalan", face: "tenang", phase: walkPhase(x, 1.1) } };
}
function kerikil(f) {
  const start = [acoJalanX(KICK.kickFrom) + 0.62, 0.03, 0.05];
  if (f < 1092) return { id: "kerikil", pos: start, visible: true };
  const t = clamp((f - 1092) / 38);
  return { id: "kerikil", pos: [start[0] + 3.2 * t, 0.03 + 0.45 * 4 * t * (1 - t), start[2] + 0.12 * t], visible: true };
}
function acoRuang(f) {
  const seat = ROOM.acoSeat;
  const pos = [seat[0], seatLiftM("aco"), seat[2]];
  const mk = (yaw, pose, extra = {}) => ({ id: "aco", who: "aco", pos, yaw, mode: f < 1530 ? "hidden" : "card", pose, ...extra });
  const yawFace = Math.PI / 2;
  const yawWatchAyah = Math.atan2(ROOM.ayahAtTable[2] - seat[2], ROOM.ayahAtTable[0] - seat[0]);
  const yawAyahSeat = 2.2;
  if (f < 1760) {
    const slump = f < 1558 ? 0.5 : 0.5 * (1 - sm(f, 1558, 1578));
    const yaw = f < 1580 ? yawFace : f < 1700 ? lerpYaw(yawFace, yawWatchAyah, sm(f, 1580, 1620)) : lerpYaw(yawWatchAyah, yawAyahSeat, sm(f, 1700, 1760));
    return mk(yaw, { action: "duduk_kursi", face: f < 1560 ? "netral" : "sadar", slump, blink: f % 90 < 4 });
  }
  if (f < 1980) {
    return mk(yawAyahSeat, { action: "duduk_kursi", gesture: "tunjuk", face: "fokus" }, speaking(BICARA.acoTanya, f) ? { talk: "acoTanya" } : {});
  }
  if (f < 2610) {
    const sad = f >= 2250 && f < 2340;
    return mk(Math.PI / 2 + 0.25, { action: "duduk_kursi", gesture: "pangku", face: sad ? "menyesal" : "tenang", slump: 0.3, blink: f % 110 < 4 });
  }
  if (f < 2820) {
    const nod = f >= 2650 && f < 2710 ? 0.6 * Math.abs(Math.sin((f - 2650) / 9.5)) : 0;
    return mk(Math.PI / 2, { action: "duduk_kursi", gesture: "peluk_kotak", face: f < 2760 ? "tenang" : "lega", nod, blink: f % 100 < 4 });
  }
  return mk(Math.PI / 2, { action: "duduk_kursi", gesture: "pangku", face: "lega", blink: f % 100 < 4 });
}
function ayahRuang(f) {
  const d = ROOM.ayahDoor;
  const t0 = ROOM.ayahAtTable;
  const seat = ROOM.ayahSeat;
  const mk = (pos, yaw2, pose, extra = {}) => ({ id: "ayah", who: "ayah", pos, yaw: yaw2, mode: f < 1530 ? "hidden" : "card", pose, ...extra });
  if (f < 1600) {
    const t = sm(f, 1530, 1600);
    return mk([lerp(d[0], t0[0], t), 0, lerp(d[2], t0[2], t)], Math.PI, { action: "jalan", gesture: "bawa_kotak", face: "tenang", phase: walkPhase((f - 1530) * 0.027, 1.1) });
  }
  const yawTable = Math.atan2(-0.2, -0.8);
  if (f < 1640) return mk(t0, yawTable, f < 1622 ? { action: "berdiri", gesture: "bawa_kotak", face: "tenang" } : { action: "berdiri", face: "tenang" });
  if (f < 1700) {
    const t = sm(f, 1640, 1700);
    return mk([lerp(t0[0], seat[0], t), 0, lerp(t0[2], seat[2], t)], Math.atan2(seat[2] - t0[2], seat[0] - t0[0]), { action: "jalan", face: "tenang", phase: walkPhase((f - 1640) * 0.033, 1.1) });
  }
  const yaw = Math.PI / 2 - 0.15;
  if (f < 1990) return mk(seat, yaw, { action: "duduk_kursi", gesture: "pangku", face: "tenang" });
  if (f < 2610) {
    return mk(seat, yaw, { action: "duduk_kursi", gesture: "tepuk_bahu", face: "tenang", tilt: 4 }, speaking(BICARA.ayah, f) ? { talk: "ayah" } : {});
  }
  return mk(seat, yaw, { action: "duduk_kursi", gesture: "pangku", face: "tenang" });
}
function kotakMeja(f) {
  return { id: "kotak", pos: ROOM.boxOnTable, visible: f >= 1622 && f < 2600 || f >= 2820 };
}
var A_AYAH = SHOP.ayahSpot;
var DIR_DOOR = (() => {
  const dx = SHOP.doorSpot[0] - A_AYAH[0];
  const dz = SHOP.doorSpot[2] + 0.3 - A_AYAH[2];
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
})();
var ots = (back, side) => [A_AYAH[0] - DIR_DOOR[0] * back + -DIR_DOOR[1] * side, 1.3, A_AYAH[2] - DIR_DOOR[1] * back + DIR_DOOR[0] * side];
var stickerPt = [SHOP.stickers[0].x, SHOP.stickers[0].y, 0];
function cS02a(f) {
  const t = sm(f, 120, 200);
  const ax = acoTrotoar(f).pos[0];
  return cam(
    [lerp(3.05, 2.95, t), lerp(0.45, 0.7, t), lerp(1.5, 0.95, t)],
    [lerp(Math.min(ax + 0.2, 0.72), 0.72, t), lerp(0.55, 0.9, t), lerp(0.55, -0.04, t)],
    lerp(40, 46, t)
  );
}
function cS02b(f) {
  const t = sm(f, 200, 300);
  const faceY = headCenterM("aco");
  return cam(
    [lerp(2.95, 2.85, t), lerp(0.7, 1.02, t), lerp(0.95, 0.65, t)],
    [lerp(0.72, 0.7, t), lerp(0.9, faceY, t), lerp(-0.04, -0.08, t)],
    lerp(46, 45, t)
  );
}
var smoothAcoX = (f) => {
  let s = 0;
  for (let i = 0; i < 20; i++) s += acoJalanX(f - i);
  return s / 20 + 0.2;
};
function cS06(f, ext = false) {
  const t = ext ? (f - 960) / 390 : ramp(f, 960, 1350);
  const x = smoothAcoX(f);
  const z = lerp(3, 3.4, t);
  return cam([x, 0.5, z], [x, 0.5 + z * Math.tan(6 * D2R), 0], 38);
}
var SEAT_Y_FACE = (who) => headCenterM(who, true);
var faceAco = SEAT_Y_FACE("aco");
var faceAyah = SEAT_Y_FACE("ayah");
var AS = ROOM.acoSeat;
var YS = ROOM.ayahSeat;
var trotoarActors = (f) => [acoTrotoar(f), ayahTrotoar(f), penjualTrotoar(f)];
var SHOTS = [
  {
    id: "S01",
    segment: 1,
    label: "ECU stiker merah, push-out cepat ke sepatu etalase",
    moves: "extreme close-up \u2192 fast push-out",
    from: 0,
    to: 120,
    scene: "trotoar",
    preset: "emas",
    cam: dolly(cam([0.8, 1.2, 0.6], [0.8, 1.2, 0], 28), cam([0.4, 1.25, 4.4], [0.4, 1.15, 0], 46), 0, 120, "out"),
    dof: (f) => 12 * (1 - sm(f, 70, 110) * 0.4),
    focus: (f) => lerp3(stickerPt, SHOP.heroShoe, sm(f, 30, 90)),
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S02a",
    segment: 2,
    label: "Low-angle menyamping: kaki berhenti mendadak",
    moves: "low-angle samping",
    from: 120,
    to: 200,
    scene: "trotoar",
    preset: "emas",
    cam: cS02a,
    dof: noDof,
    focus: none,
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S02b",
    segment: 2,
    label: "Tilt-up + push-in orbit ke wajah Aco' (telapak di kaca)",
    moves: "tilt-up + push-in",
    from: 200,
    to: 300,
    scene: "trotoar",
    preset: "emas",
    cam: cS02b,
    dof: (f) => 14 * sm(f, 215, 290),
    focus: () => "aco",
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S03",
    segment: 3,
    label: "Over-the-shoulder dari belakang bahu Ayah ke pintu toko",
    moves: "over-the-shoulder, slow push-in",
    from: 300,
    to: 570,
    scene: "trotoar",
    preset: "emas",
    cam: dolly(cam(ots(2.5, 0.45), [3.1, 1.15, 0.35], 40), cam(ots(2.1, 0.45), [2.6, 1.2, 0.55], 34), 300, 570),
    dof: noDof,
    focus: none,
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S04",
    segment: 4,
    label: "MCU tangan & wajah Aco' mendongak, merengek",
    moves: "medium close-up, push-in halus",
    from: 570,
    to: 720,
    scene: "trotoar",
    preset: "emas",
    cam: dolly(cam([0.9, 1, 3.9], [-0.5, 1.1, 1.3], 28), cam([0.55, 1, 3.5], [-0.45, 1.1, 1.3], 24), 570, 720),
    dof: (f) => 12 * sm(f, 575, 610),
    focus: () => "aco",
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S05",
    segment: 5,
    label: "Two-shot sejajar, dolly-out; Ayah usap kepala, menggeleng, berbalik pulang",
    moves: "medium two-shot, dolly-out",
    from: 720,
    to: 960,
    scene: "trotoar",
    preset: "emas",
    cam: dolly(cam([-0.5, 1.05, 4.9], [-0.5, 1, 1.3], 34), cam([0.1, 1.1, 6.4], [0.2, 1, 1.3], 34), 720, 960, "lin", true),
    dof: noDof,
    focus: none,
    actors: trotoarActors,
    props: noProps
  },
  {
    id: "S06",
    segment: 6,
    label: "Low-angle tracking samping, Aco' tertinggal sambil menendang kerikil",
    moves: "low-angle tracking samping kiri \u2192 kanan",
    from: 960,
    to: 1350,
    scene: "jalan",
    preset: "kabut",
    cam: (f) => cS06(f, true),
    dof: noDof,
    focus: none,
    actors: (f) => [acoJalan(f), ayahJalan(f)],
    props: (f) => [kerikil(f)]
  },
  {
    id: "S07a",
    segment: 7,
    label: "Push-in pelan ke jendela rumah yang menyala",
    moves: "push-in menembus ruang transisi",
    from: 1350,
    to: 1440,
    scene: "jalan",
    preset: "kabut",
    cam: dolly(cam([20, 1.4, 0.6], [34, 1.5, 0.2], 40), cam([24.4, 1.4, 0.55], [34, 1.5, 0.2], 36), 1350, 1440, "lin", true),
    dof: noDof,
    focus: none,
    actors: () => [],
    props: noProps
  },
  {
    id: "S07c",
    segment: 7,
    label: "Pull-back membuka ruang tamu kosong",
    moves: "camera mundur membuka ruang baru",
    from: 1440,
    to: 1530,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([-1, 1.3, -0.1], [-1.4, 1.4, -3], 44), cam([-0.9, 1.25, 2.6], [-1.2, 0.95, -2.8], 38), 1440, 1530, "lin", true),
    dof: noDof,
    focus: none,
    actors: () => [],
    props: noProps
  },
  {
    id: "S08",
    segment: 8,
    label: "Medium sudut meja tamu: Ayah masuk membawa kotak, Aco' menegak kaget",
    moves: "medium shot, push-in lembut",
    from: 1530,
    to: 1740,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([-0.45, 0.98, 1.75], [0.58, 0.76, -1.4], 38), cam([-0.18, 0.96, 1.15], [0.62, 0.78, -1.6], 34), 1530, 1740),
    dof: noDof,
    focus: none,
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S09",
    segment: 9,
    label: "Three-quarter CU Aco' bertanya, kotak buram di latar depan",
    moves: "three-quarter close-up, slow push-in",
    from: 1740,
    to: 1980,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([1.15, 0.78, 1], [AS[0], faceAco - 0.06, AS[2]], 27), cam([1.05, 0.78, 0.65], [AS[0], faceAco - 0.06, AS[2]], 25), 1740, 1980),
    dof: (f) => 14 * sm(f, 1745, 1780),
    focus: () => "aco",
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S10a",
    segment: 10,
    label: "MCU Ayah menasihati, tangan di bahu Aco'",
    moves: "medium close-up stabil, push-in sangat halus",
    from: 1980,
    to: 2250,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([0.48, 1.02, 1.55], [0.5, 0.86, YS[2]], 32), cam([0.48, 1.02, 1.25], [0.5, 0.86, YS[2]], 30), 1980, 2250),
    dof: noDof,
    focus: none,
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S10b",
    segment: 10,
    label: "Reaksi Aco' mendengar, mulut tertutup",
    moves: "potong ke reaksi, hold dengan creep",
    from: 2250,
    to: 2400,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([0.7, 0.9, 0.7], [AS[0], faceAco, AS[2]], 22), cam([0.68, 0.9, 0.6], [AS[0], faceAco, AS[2]], 22), 2250, 2400),
    dof: (f) => 12 * sm(f, 2252, 2280),
    focus: () => "aco",
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S10c",
    segment: 10,
    label: "Kembali ke Ayah, melanjutkan nasihat",
    moves: "kembali ke MCU Ayah, push-in sangat halus",
    from: 2400,
    to: 2610,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([0.48, 1.02, 1.28], [0.5, 0.86, YS[2]], 30), cam([0.48, 1.02, 1.1], [0.5, 0.86, YS[2]], 29), 2400, 2610),
    dof: noDof,
    focus: none,
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S11",
    segment: 11,
    label: "CU lembut Aco' memeluk kotak, mengangguk",
    moves: "close-up lembut, push-in perlahan",
    from: 2610,
    to: 2820,
    scene: "ruang",
    preset: "lembut",
    cam: dolly(cam([0.7, 0.9, 1.2], [AS[0], faceAco, AS[2]], 20), cam([0.7, 0.9, 0.8], [AS[0], faceAco, AS[2]], 18), 2610, 2820),
    dof: (f) => 14 * sm(f, 2612, 2650),
    focus: () => "aco",
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  },
  {
    id: "S12",
    segment: 12,
    label: "Two-shot, pull-back perlahan, hold di frame akhir",
    moves: "medium two-shot, pull-back, hold",
    from: 2820,
    to: 3030,
    scene: "ruang",
    preset: "emas",
    cam: (f) => {
      const c = dolly(cam([0.5, 1.1, 1.6], [0.5, 0.85, YS[2]], 36), cam([0.9, 1.3, 3], [0.5, 0.85, YS[2]], 38), 2820, 2985)(f);
      const k = Math.max(0, f - 2985);
      return { ...c, pos: [c.pos[0], c.pos[1], c.pos[2] + k * 4e-4] };
    },
    dof: noDof,
    focus: none,
    actors: (f) => [acoRuang(f), ayahRuang(f)],
    props: (f) => [kotakMeja(f)]
  }
];
var SUN_TURN = {
  S01: 80,
  S02a: 80,
  S02b: 80,
  S03: 80,
  S04: 80,
  S05: 80,
  S07c: 100,
  S08: 100,
  S09: 100,
  S10a: 100,
  S10b: 100,
  S10c: 100,
  S11: 100,
  S12: 100
};
for (const s of SHOTS) s.sunTurn = SUN_TURN[s.id] ?? 0;
var DISSOLVES = [
  { from: 953, to: 968, out: "S05", in: "S06" },
  { from: 1433, to: 1448, out: "S07a", in: "S07c" }
];
var shotAt = (f) => SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];
var norm2 = (x, z) => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};
function headWorld(a) {
  const seated = a.pose.action === "duduk_kursi";
  return [a.pos[0], seated ? headCenterM(a.who, true) : a.pos[1] + headCenterM(a.who, false), a.pos[2]];
}
var mirrored = (a) => ({ ...a, pos: [a.pos[0], a.pos[1], -a.pos[2]], yaw: -a.yaw });
function resolvePose(a, c, f) {
  const fwd = norm2(c.look[0] - c.pos[0], c.look[2] - c.pos[2]);
  const right = [-fwd[1], fwd[0]];
  const toCam = norm2(c.pos[0] - a.pos[0], c.pos[2] - a.pos[2]);
  const face = [Math.cos(a.yaw), Math.sin(a.yaw)];
  const ang = Math.acos(clamp(face[0] * toCam[0] + face[1] * toCam[1], -1, 1)) / D2R;
  const view = ang < 28 ? "depan" : ang < 66 ? "serong" : ang < 128 ? "samping" : "belakang";
  const flip = (view === "serong" || view === "samping") && face[0] * right[0] + face[1] * right[1] < 0;
  const mouth = a.talk ? talkMouth(a.talk, f) : a.pose.mouth;
  return { ...a.pose, who: a.who, view, flip, ...mouth ? { mouth } : {} };
}

// src/persimpangan/build.ts
var rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
};
var scale3 = (c, k) => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var dot2 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
var MB = class {
  constructor(name, flags = {}) {
    this.name = name;
    this.flags = flags;
  }
  name;
  flags;
  p = [];
  n = [];
  c = [];
  s = [];
  /** Segitiga; `away` memaksa normal menjauhi titik itu (urutan vertex dibalik bila perlu). */
  tri(a, b, c, col, sw = [0, 0, 0], away) {
    let nrm = norm(cross(sub(b, a), sub(c, a)));
    let B = b;
    let C2 = c;
    let sB = sw[1];
    let sC = sw[2];
    if (away) {
      const cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (dot2(nrm, sub(cen, away)) < 0) {
        B = c;
        C2 = b;
        sB = sw[2];
        sC = sw[1];
        nrm = [-nrm[0], -nrm[1], -nrm[2]];
      }
    }
    [a, B, C2].forEach((v, i) => {
      this.p.push(v[0], v[1], v[2]);
      this.n.push(nrm[0], nrm[1], nrm[2]);
      this.c.push(col[0], col[1], col[2]);
      this.s.push(i === 0 ? sw[0] : i === 1 ? sB : sC);
    });
  }
  quad(a, b, c, d, col, away) {
    this.tri(a, b, c, col, [0, 0, 0], away);
    this.tri(a, c, d, col, [0, 0, 0], away);
  }
  /** Balok berporos sumbu, boleh diputar yaw di sekitar pusatnya. */
  box(cx, cy, cz, sx, sy, sz, col, yaw = 0) {
    const co = Math.cos(yaw);
    const si = Math.sin(yaw);
    const ctr = [cx, cy, cz];
    const v = (dx, dy, dz) => [cx + dx * co - dz * si, cy + dy, cz + dx * si + dz * co];
    const x = sx / 2;
    const y = sy / 2;
    const z = sz / 2;
    const f = [
      [v(x, -y, -z), v(x, y, -z), v(x, y, z), v(x, -y, z)],
      [v(-x, -y, z), v(-x, y, z), v(-x, y, -z), v(-x, -y, -z)],
      [v(-x, y, -z), v(-x, y, z), v(x, y, z), v(x, y, -z)],
      [v(-x, -y, z), v(-x, -y, -z), v(x, -y, -z), v(x, -y, z)],
      [v(-x, -y, z), v(x, -y, z), v(x, y, z), v(-x, y, z)],
      [v(x, -y, -z), v(-x, -y, -z), v(-x, y, -z), v(x, y, -z)]
    ];
    f.forEach((q) => this.quad(q[0], q[1], q[2], q[3], col, ctr));
  }
  /** Silinder tegak (batang pohon, tiang). rTop < r = kerucut terpancung. */
  cyl(cx, y0, cz, r, h, seg, col, rTop = r) {
    const ctr = [cx, y0 + h / 2, cz];
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2;
      const a1 = (i + 1) / seg * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r];
      const b1 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
      const t0 = [cx + Math.cos(a0) * rTop, y0 + h, cz + Math.sin(a0) * rTop];
      const t1 = [cx + Math.cos(a1) * rTop, y0 + h, cz + Math.sin(a1) * rTop];
      this.quad(b0, b1, t1, t0, col, ctr);
      this.tri([cx, y0 + h, cz], t0, t1, col, [0, 0, 0], ctr);
    }
  }
  /** Gumpalan low-poly (ikosahedron bergeser acak) untuk tajuk pohon, semak, bukit. */
  blob(cx, cy, cz, rx, ry, rz, col, seed) {
    const R = rng(seed);
    const t = (1 + Math.sqrt(5)) / 2;
    const raw = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1]
    ];
    const vs = raw.map((q) => {
      const n = norm(q);
      const j = 0.84 + R() * 0.3;
      return [cx + n[0] * rx * j, cy + n[1] * ry * j, cz + n[2] * rz * j];
    });
    const F = [
      [0, 11, 5],
      [0, 5, 1],
      [0, 1, 7],
      [0, 7, 10],
      [0, 10, 11],
      [1, 5, 9],
      [5, 11, 4],
      [11, 10, 2],
      [10, 7, 6],
      [7, 1, 8],
      [3, 9, 4],
      [3, 4, 2],
      [3, 2, 6],
      [3, 6, 8],
      [3, 8, 9],
      [4, 9, 5],
      [2, 4, 11],
      [6, 2, 10],
      [8, 6, 7],
      [9, 8, 1]
    ];
    F.forEach((f) => this.tri(vs[f[0]], vs[f[1]], vs[f[2]], col, [0, 0, 0], [cx, cy, cz]));
  }
  /** Atap pelana: bubungan sejajar sumbu z. */
  gable(cx, y0, cz, w, h, d, col) {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    const ctr = [cx, y0 + h / 3, cz];
    const r0 = [cx, y0 + h, z0];
    const r1 = [cx, y0 + h, z1];
    this.quad([x0, y0, z0], [x0, y0, z1], r1, r0, col, ctr);
    this.quad([x1, y0, z1], [x1, y0, z0], r0, r1, col, ctr);
    this.tri([x0, y0, z0], r0, [x1, y0, z0], col, [0, 0, 0], ctr);
    this.tri([x0, y0, z1], [x1, y0, z1], r1, col, [0, 0, 0], ctr);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, ctr);
  }
  /** Bintang bergerigi rata menghadap +z (stiker etalase). Polos, tanpa tulisan. */
  star(cx, cy, cz, rOut, rIn, n, col) {
    const away = [cx, cy, cz - 1];
    for (let i = 0; i < n * 2; i++) {
      const a0 = i / (n * 2) * Math.PI * 2;
      const a1 = (i + 1) / (n * 2) * Math.PI * 2;
      const r0 = i % 2 === 0 ? rOut : rIn;
      const r1 = (i + 1) % 2 === 0 ? rOut : rIn;
      this.tri([cx, cy, cz], [cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, cz], [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, cz], col, [0, 0, 0], away);
    }
  }
  /** Rumpun ilalang: tiga bilah melengkung, pangkal diam (sway 0) dan ujung bergoyang (sway 1). */
  tuft(h, w, col, seed) {
    const R = rng(seed);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI + R() * 0.5;
      const lean = 0.05 + R() * 0.09;
      const hh = h * (0.7 + R() * 0.5);
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const base0 = [-dz * w, 0, dx * w];
      const base1 = [dz * w, 0, -dx * w];
      const mid0 = [-dz * w * 0.6 + dx * lean * 0.5, hh * 0.55, dx * w * 0.6 + dz * lean * 0.5];
      const mid1 = [dz * w * 0.6 + dx * lean * 0.5, hh * 0.55, -dx * w * 0.6 + dz * lean * 0.5];
      const tip = [dx * lean * 2, hh, dz * lean * 2];
      this.quad(base0, base1, mid1, mid0, col);
      this.tri(mid0, mid1, tip, col, [0.45, 0.45, 1]);
    }
  }
  finish() {
    return {
      name: this.name,
      pos: new Float32Array(this.p),
      nrm: new Float32Array(this.n),
      col: new Float32Array(this.c),
      sway: new Float32Array(this.s),
      ink: !!this.flags.ink,
      leaf: !!this.flags.leaf,
      ground: !!this.flags.ground
    };
  }
};
var C = {
  kardus: rgb(PAL.kardus),
  cokelat: rgb(PAL.cokelat),
  krem: rgb(PAL.krem),
  abuBiru: rgb(PAL.abuBiru),
  abuGelap: rgb(PAL.abuGelap),
  lumut: rgb(PAL.lumut),
  merah: rgb(PAL.merah),
  biruTua: rgb(PAL.biruTua),
  kayuGelap: rgb(PAL.kayuGelap),
  arang: rgb(PAL.arang)
};
function groundMesh(id) {
  const [x0, z0, w, d] = WORLD_BOUNDS[id];
  const g = new MB("tanah", { ground: true });
  g.quad([x0, 0, z0 + d], [x0 + w, 0, z0 + d], [x0 + w, 0, z0], [x0, 0, z0], C.kardus, [x0 + w / 2, -1, z0 + d / 2]);
  return g.finish();
}
function shoe2(b, x, y, z, yaw, upper) {
  const co = Math.cos(yaw);
  const si = Math.sin(yaw);
  const at = (dx, dy, dz) => [x + dx * co - dz * si, y + dy, z + dx * si + dz * co];
  const p = (dx, dy, dz, sx, sy, sz, col) => {
    const c = at(dx, dy, dz);
    b.box(c[0], c[1], c[2], sx, sy, sz, col, yaw);
  };
  p(0, 0.02, 0, 0.3, 0.04, 0.11, C.krem);
  p(-0.045, 0.075, 0, 0.2, 0.07, 0.1, upper);
  p(0.08, 0.06, 0, 0.1, 0.05, 0.1, scale3(upper, 1.12));
  p(-0.1, 0.135, 0, 0.06, 0.07, 0.09, upper);
}
function buildTrotoar() {
  const R = rng(11);
  const bld = new MB("bangunan");
  const tree = new MB("pohon", { ink: true });
  const { glass, door } = SHOP;
  const W = SHOP.wallH;
  const T = 0.3;
  const wall = (x0, x1, y0, y1, col) => bld.box((x0 + x1) / 2, (y0 + y1) / 2, -T / 2, x1 - x0, y1 - y0, T, col);
  wall(-14, glass.x0, 0, W, C.krem);
  wall(glass.x1, door.x0, 0, W, C.krem);
  wall(door.x1, 16, 0, W, C.krem);
  wall(glass.x0, glass.x1, 0, glass.y0, C.abuGelap);
  wall(glass.x0, glass.x1, glass.y1, W, C.krem);
  wall(door.x0, door.x1, door.h, W, C.krem);
  wall(-14, 16, 0, 0.35, C.abuGelap);
  bld.box((glass.x0 + glass.x1) / 2, glass.y0, 0.03, glass.x1 - glass.x0 + 0.12, 0.08, 0.08, C.cokelat);
  bld.box((glass.x0 + glass.x1) / 2, glass.y1, 0.03, glass.x1 - glass.x0 + 0.12, 0.08, 0.08, C.cokelat);
  bld.box(glass.x0, (glass.y0 + glass.y1) / 2, 0.03, 0.08, glass.y1 - glass.y0, 0.08, C.cokelat);
  bld.box(glass.x1, (glass.y0 + glass.y1) / 2, 0.03, 0.08, glass.y1 - glass.y0, 0.08, C.cokelat);
  bld.box(door.x0, door.h / 2, 0.03, 0.08, door.h, 0.08, C.cokelat);
  bld.box(door.x1, door.h / 2, 0.03, 0.08, door.h, 0.08, C.cokelat);
  bld.box((door.x0 + door.x1) / 2, door.h, 0.03, door.x1 - door.x0 + 0.08, 0.08, 0.08, C.cokelat);
  bld.box(door.x0 + 0.04, door.h / 2, -0.5, 0.05, door.h - 0.05, 0.9, C.cokelat);
  const aw0 = glass.x0 - 0.3;
  const aw1 = door.x1 + 0.3;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const x = aw0 + (i + 0.5) / n * (aw1 - aw0);
    bld.box(x, 2.85 - 0.02 * (i % 2), 0.42, (aw1 - aw0) / n, 0.05, 0.9, i % 2 === 0 ? C.merah : C.krem);
  }
  bld.box(1, W / 2, SHOP.interiorBackZ, 22, W, 0.2, C.krem);
  bld.box(-8, W / 2, -1.75, 0.2, W, 3.5, C.krem);
  bld.box(10, W / 2, -1.75, 0.2, W, 3.5, C.krem);
  bld.box(1, W + 0.1, -1.75, 22, 0.2, 3.7, C.krem);
  bld.box(0, 1.35, -1.2, 4.8, 2.2, 0.06, C.biruTua);
  SHOP.shelfY.forEach((y) => bld.box(0, y - 0.02, -0.7, 4.7, 0.04, 0.9, C.cokelat));
  const uppers = [C.arang, C.merah, C.abuBiru, C.lumut, C.kardus, C.biruTua];
  SHOP.shelfY.forEach((y, tier) => {
    for (let i = 0; i < 6; i++) {
      const x = -2 + i * 0.78 + tier % 2 * 0.2;
      const hero = tier === 1 && i === 3;
      shoe2(bld, hero ? 0.8 : x, y, hero ? -0.65 : -0.55 - R() * 0.15, hero ? -0.3 : -0.25 + R() * 0.5, hero ? C.merah : uppers[(i + tier * 2) % uppers.length]);
    }
  });
  SHOP.stickers.forEach((s) => bld.star(s.x, s.y, 0.02, s.r, s.r * 0.78, 14, C.merah));
  bld.box(-17, 2.2, -2, 6, 4.4, 4, C.kardus);
  bld.box(19, 2.6, -2, 6, 5.2, 4, C.abuBiru);
  bld.cyl(-3.6, 0, 3.8, 0.05, 3.4, 8, C.arang);
  bld.box(-3.6, 3.45, 3.8, 0.5, 0.12, 0.2, C.arang);
  bld.box(-2.9, 0.25, 0.45, 0.32, 0.5, 0.32, C.abuGelap);
  bld.box(1, 0.06, (SHOP.sidewalkZ1 + SHOP.curbZ1) / 2, 30, 0.12, SHOP.curbZ1 - SHOP.sidewalkZ1, C.abuBiru);
  const far = [
    [-9, 5, 4.4, C.krem],
    [-3, 6.5, 5.5, C.abuBiru],
    [3, 7.2, 4.6, C.kardus],
    [9, 6, 5, C.krem],
    [15, 8, 4.8, C.abuBiru]
  ];
  far.forEach(([x, h, w, col]) => bld.box(x, h / 2, 14.5, w, h, 3, col));
  [[-4.6, 3.9], [5.8, 3.9]].forEach(([x, z], i) => {
    tree.cyl(x, 0, z, 0.12, 1.9, 7, C.kayuGelap, 0.08);
    tree.blob(x, 2.7, z, 0.95, 0.85, 0.95, C.lumut, 30 + i);
    tree.blob(x + 0.5, 3.1, z - 0.15, 0.7, 0.65, 0.7, scale3(C.lumut, 1.12), 40 + i);
  });
  const glows = [
    { pos: [0, 2.4, -0.45], r: 2.6, tone: "lampu", a: 0.5 },
    { pos: [-1.6, 2.4, -0.45], r: 1.6, tone: "lampu", a: 0.35 },
    { pos: [1.7, 2.4, -0.45], r: 1.6, tone: "lampu", a: 0.35 },
    { pos: [0.8, 1.2, -0.9], r: 1.1, tone: "lampu", a: 0.4 },
    { pos: [3.5, 1.2, -0.7], r: 1.4, tone: "lampu", a: 0.3 }
  ];
  return { id: "trotoar", meshes: [groundMesh("trotoar"), bld.finish(), tree.finish()], instances: [], glows, props: {} };
}
function buildJalan() {
  const R = rng(23);
  const bld = new MB("bangunan");
  const tree = new MB("pohon", { ink: true });
  const hill = new MB("bukit");
  const { houseX, houseD, houseHalfW, houseH } = LANE;
  for (let x = LANE.x0; x < houseX - 2; x += 1.6) {
    bld.box(x, 0.45, LANE.fenceZ, 0.1, 0.9, 0.1, C.cokelat);
    bld.box(x + 0.8, 0.35, LANE.fenceZ, 1.6, 0.07, 0.05, C.cokelat);
    bld.box(x + 0.8, 0.68, LANE.fenceZ, 1.6, 0.07, 0.05, C.cokelat);
  }
  for (let x = -6; x < houseX - 4; x += 12) {
    bld.cyl(x, 0, -3.4, 0.07, 5.2, 7, C.kayuGelap);
    bld.box(x, 5, -3.4, 0.08, 0.08, 1.2, C.kayuGelap);
  }
  for (let x = LANE.x0 - 4; x < houseX + 8; x += 5 + R() * 2.5) {
    [-1, 1].forEach((side) => {
      const z = side * (6.5 + R() * 4.5) - (side < 0 ? 1.5 : 0);
      const s = 0.85 + R() * 0.7;
      tree.cyl(x, 0, z, 0.14 * s, 2 * s, 7, C.kayuGelap, 0.09 * s);
      tree.blob(x, 2.9 * s, z, 1.2 * s, 1 * s, 1.2 * s, scale3(C.lumut, 0.9 + R() * 0.25), Math.floor(R() * 1e6));
      tree.blob(x + 0.55 * s, 3.4 * s, z + 0.2 * s, 0.85 * s, 0.75 * s, 0.85 * s, scale3(C.lumut, 1.1), Math.floor(R() * 1e6));
    });
  }
  hill.blob(10, 1, -62, 46, 9, 22, scale3(C.lumut, 0.85), 901);
  hill.blob(52, 1, -58, 38, 11, 20, scale3(C.lumut, 0.78), 902);
  hill.blob(-30, 1, -60, 34, 8, 18, scale3(C.lumut, 0.9), 903);
  bld.box(houseX + houseD / 2, houseH / 2, 0, houseD, houseH, houseHalfW * 2, C.krem);
  bld.gable(houseX + houseD / 2, houseH, 0, houseD + 0.6, 1.5, houseHalfW * 2 + 0.8, C.merah);
  bld.box(houseX - 0.02, 1.05, 0, 0.06, 2.1, 0.95, C.cokelat);
  [-1.7, 1.7].forEach((z) => {
    bld.box(houseX - 0.03, 1.45, z, 0.05, 1, 1.05, C.cokelat);
    bld.box(houseX - 0.05, 1.45, z, 0.03, 0.88, 0.93, C.krem);
  });
  bld.box(houseX - 0.5, 0.06, 0, 1.6, 0.12, 1.8, C.abuBiru);
  const tuft = new MB("ilalang", { leaf: true });
  tuft.tuft(0.62, 0.035, C.lumut, 5);
  const tm = tuft.finish();
  const iPos = [];
  const iVar = [];
  const blocks = (x, z, s) => z > 0 && x < 16 && (z < 2.3 || s > 0.45);
  const put = (x, z, s) => {
    if (blocks(x, z, s)) return;
    iPos.push(x, 0, z, s);
    iVar.push(R() * Math.PI * 2, R() * 100, R());
  };
  for (let x = LANE.x0; x < houseX + 4; x += 0.28) {
    [-1, 1].forEach((side) => {
      if (R() < 0.35) return;
      const z = side * (LANE.halfWidth + 0.15 + R() * 1.4);
      const s = 0.8 + R() * 0.9;
      put(x + R() * 0.3, z, side > 0 && x < 16 ? 0.3 + R() * 0.15 : s);
    });
  }
  for (let x = LANE.x0; x < 16; x += 0.5) if (R() < 0.8) put(x + R() * 0.4, 2.35 + R() * 0.4, 0.3 + R() * 0.15);
  for (let x = LANE.x0; x < houseX; x += 1.1) {
    const side = R() < 0.5 ? -1 : 1;
    put(x, side * (2.4 + R() * 3), 1.3 + R() * 0.8);
  }
  const peb = new MB("kerikil");
  peb.blob(0, 0.03, 0, 0.045, 0.03, 0.04, scale3(C.abuGelap, 1.1), 77);
  const glows = [
    { pos: [houseX - 0.4, 1.45, -1.7], r: 2.2, tone: "lampu", a: 0.7 },
    { pos: [houseX - 0.4, 1.45, 1.7], r: 2.2, tone: "lampu", a: 0.7 },
    { pos: [houseX - 0.3, 1.1, 0], r: 1.4, tone: "lampu", a: 0.3 }
  ];
  return {
    id: "jalan",
    meshes: [groundMesh("jalan"), bld.finish(), tree.finish(), hill.finish()],
    instances: [{ mesh: tm, iPos: new Float32Array(iPos), iVar: new Float32Array(iVar) }],
    glows,
    props: { kerikil: peb.finish() }
  };
}
function buildRuang() {
  const bld = new MB("bangunan");
  const plant = new MB("tanaman", { ink: true });
  const { x0, x1, z0, z1, h } = ROOM;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  bld.box(cx, h / 2, z0 - 0.1, x1 - x0 + 0.4, h, 0.2, C.krem);
  bld.box(cx, h / 2, z1 + 0.1, x1 - x0 + 0.4, h, 0.2, C.krem);
  bld.box(x0 - 0.1, h / 2, cz, 0.2, h, z1 - z0, C.krem);
  bld.box(cx, h + 0.1, cz, x1 - x0 + 0.4, 0.2, z1 - z0 + 0.4, C.krem);
  const [d0, d1] = ROOM.doorZ;
  bld.box(x1 + 0.1, h / 2, (z0 + d0) / 2, 0.2, h, d0 - z0, C.krem);
  bld.box(x1 + 0.1, h / 2, (d1 + z1) / 2, 0.2, h, z1 - d1, C.krem);
  bld.box(x1 + 0.1, (ROOM.doorH + h) / 2, (d0 + d1) / 2, 0.2, h - ROOM.doorH, d1 - d0, C.krem);
  bld.box(x1 + 1.2, h / 2, (d0 + d1) / 2, 0.1, h, 1.4, C.arang);
  bld.box(x1 - 0.02, ROOM.doorH / 2, d0, 0.08, ROOM.doorH, 0.08, C.cokelat);
  bld.box(x1 - 0.02, ROOM.doorH / 2, d1, 0.08, ROOM.doorH, 0.08, C.cokelat);
  bld.box(x1 - 0.02, ROOM.doorH, (d0 + d1) / 2, 0.08, 0.08, d1 - d0 + 0.08, C.cokelat);
  bld.box(cx, 0.05, z0 + 0.03, x1 - x0, 0.1, 0.05, C.cokelat);
  bld.box(x0 + 0.03, 0.05, cz, 0.05, 0.1, z1 - z0, C.cokelat);
  bld.box(-1.6, 1.55, z0 + 0.02, 1.3, 1.3, 0.04, C.abuBiru);
  bld.box(-1.6, 2.22, z0 + 0.05, 1.5, 0.08, 0.08, C.cokelat);
  bld.box(-1.6, 0.9, z0 + 0.05, 1.5, 0.08, 0.1, C.cokelat);
  bld.box(-2.4, 1.55, z0 + 0.06, 0.3, 1.5, 0.1, C.merah);
  bld.box(-0.8, 1.55, z0 + 0.06, 0.3, 1.5, 0.1, C.merah);
  bld.box(0.5, 1.75, z0 + 0.03, 1, 0.65, 0.04, C.cokelat);
  bld.box(0.5, 1.75, z0 + 0.055, 0.88, 0.53, 0.03, C.lumut);
  bld.box(1.75, 1.8, z0 + 0.03, 0.5, 0.65, 0.04, C.cokelat);
  bld.box(1.75, 1.8, z0 + 0.055, 0.4, 0.55, 0.03, C.kardus);
  bld.box(x0 + 0.2, 1, -0.8, 0.35, 2, 1.6, C.cokelat);
  const spines = [C.biruTua, C.lumut, C.merah, C.kardus, C.abuBiru];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) bld.box(x0 + 0.4, 0.3 + r * 0.45, -1.45 + i * 0.25, 0.1, 0.34, 0.2, spines[(i + r) % spines.length]);
  const s = ROOM.sofa;
  const seat = 0.385;
  bld.box(s.x, seat / 2, s.z, s.w, seat, s.d, C.abuBiru);
  bld.box(s.x, seat + 0.03, s.z + 0.06, s.w - 0.5, 0.06, s.d - 0.2, scale3(C.abuBiru, 1.08));
  bld.box(s.x, s.back / 2 + 0.1, s.z - s.d / 2 + 0.1, s.w, s.back - 0.2, 0.2, C.abuBiru);
  [-1, 1].forEach((k) => bld.box(s.x + k * (s.w / 2 - 0.1), 0.35, s.z, 0.2, 0.7, s.d, scale3(C.abuBiru, 0.92)));
  bld.box(s.x - 0.85, seat + 0.2, s.z - 0.2, 0.4, 0.38, 0.14, C.merah, 0.3);
  const t = ROOM.table;
  bld.box(t.x, t.top - 0.025, t.z, t.w, 0.05, t.d, C.cokelat);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bld.box(t.x + a * (t.w / 2 - 0.06), (t.top - 0.05) / 2, t.z + b * (t.d / 2 - 0.06), 0.06, t.top - 0.05, 0.06, C.kayuGelap));
  bld.cyl(-0.95, 0, -2.6, 0.04, 1.5, 7, C.arang);
  bld.cyl(-0.95, 1.4, -2.6, 0.3, 0.3, 8, C.krem, 0.18);
  bld.box(-0.95, 0.02, -2.6, 0.3, 0.04, 0.3, C.arang);
  bld.box(-2.7, 0.3, -2.5, 0.35, 0.6, 0.35, C.cokelat);
  plant.blob(-2.7, 0.95, -2.5, 0.4, 0.38, 0.4, C.lumut, 61);
  plant.blob(-2.55, 1.2, -2.4, 0.25, 0.25, 0.25, scale3(C.lumut, 1.15), 62);
  const box = new MB("kotak");
  box.box(0, 0, 0, 0.33, 0.1, 0.2, C.kardus);
  box.box(0, 0.05, 0, 0.35, 0.04, 0.22, C.cokelat);
  const glows = [
    { pos: [-0.95, 1.5, -2.5], r: 1.7, tone: "lampu", a: 0.65 },
    { pos: [-1.6, 1.55, z0 + 0.15], r: 2, tone: "siang", a: 0.45 },
    { pos: [0.5, 2.55, -0.5], r: 2.6, tone: "lampu", a: 0.25 }
  ];
  return { id: "ruang", meshes: [groundMesh("ruang"), bld.finish(), plant.finish()], instances: [], glows, props: { kotak: box.finish() } };
}
var cache = {};
function buildLocation(id) {
  cache[id] ??= id === "trotoar" ? buildTrotoar() : id === "jalan" ? buildJalan() : buildRuang();
  return cache[id];
}

// src/persimpangan/paint.ts
var GROUND_PX = 1024;
function rng2(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function paintGround(id) {
  const [x0, z0, w, d] = WORLD_BOUNDS[id];
  const cv = document.createElement("canvas");
  cv.width = GROUND_PX;
  cv.height = Math.round(GROUND_PX * d / w);
  const c = cv.getContext("2d");
  const k = cv.width / w;
  const X = (x) => (x - x0) * k;
  const Z = (z) => (z - z0) * k;
  const rect = (xa, za, xb, zb, col, a = 1) => {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.fillRect(X(xa), Z(za), (xb - xa) * k, (zb - za) * k);
    c.globalAlpha = 1;
  };
  const line = (xa, za, xb, zb, col, wd, a = 1) => {
    c.globalAlpha = a;
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.beginPath();
    c.moveTo(X(xa), Z(za));
    c.lineTo(X(xb), Z(zb));
    c.stroke();
    c.globalAlpha = 1;
  };
  const R = rng2(id === "trotoar" ? 3 : id === "jalan" ? 4 : 5);
  const speckle = (xa, za, xb, zb, cols, n, rmax, a) => {
    for (let i = 0; i < n; i++) {
      c.globalAlpha = a * (0.4 + R() * 0.6);
      c.fillStyle = cols[Math.floor(R() * cols.length)];
      c.beginPath();
      c.arc(X(xa + R() * (xb - xa)), Z(za + R() * (zb - za)), 0.6 + R() * rmax, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };
  if (id === "trotoar") {
    rect(x0, z0, x0 + w, z0 + d, PAL.lumut);
    rect(-8, -3.5, 10, SHOP.wallZ, PAL.kardus);
    for (let x = -8; x < 10; x += 0.4) line(x, -3.5, x, SHOP.wallZ, PAL.cokelat, 1.5, 0.35);
    rect(x0, SHOP.wallZ, x0 + w, SHOP.sidewalkZ1, PAL.abuBiru);
    for (let x = x0; x < x0 + w; x += 1.2) line(x, SHOP.wallZ, x, SHOP.sidewalkZ1, PAL.abuGelap, 1.4, 0.3);
    for (let z = SHOP.wallZ; z < SHOP.sidewalkZ1; z += 1.2) line(x0, z, x0 + w, z, PAL.abuGelap, 1.4, 0.3);
    speckle(x0, SHOP.wallZ, x0 + w, SHOP.sidewalkZ1, [PAL.abuGelap, PAL.krem], 900, 1.6, 0.18);
    rect(x0, SHOP.sidewalkZ1, x0 + w, SHOP.curbZ1, PAL.abuBiru);
    rect(x0, SHOP.curbZ1, x0 + w, SHOP.curbZ1 + 0.25, PAL.abuGelap);
    rect(x0, SHOP.curbZ1 + 0.25, x0 + w, SHOP.roadZ1, PAL.abuGelap);
    speckle(x0, SHOP.curbZ1, x0 + w, SHOP.roadZ1, [PAL.arang, PAL.abuBiru], 1400, 1.4, 0.2);
    for (let x = x0; x < x0 + w; x += 2.4) line(x, 7.5, x + 1.2, 7.5, PAL.krem, 5, 0.85);
    rect(x0, SHOP.roadZ1, x0 + w, 12.6, PAL.abuBiru);
    speckle(x0, 12.6, x0 + w, z0 + d, [PAL.kardus, PAL.cokelat, PAL.lumut], 600, 2, 0.25);
  } else if (id === "jalan") {
    rect(x0, z0, x0 + w, z0 + d, PAL.lumut);
    speckle(x0, z0, x0 + w, z0 + d, [PAL.kardus, PAL.lumut, PAL.kayuGelap], 4e3, 1.8, 0.25);
    for (let i = 0; i < 60; i++) {
      const cx = x0 + R() * w;
      const cz = z0 + R() * d;
      c.globalAlpha = 0.16;
      c.fillStyle = R() < 0.5 ? PAL.kardus : PAL.kayuGelap;
      c.beginPath();
      c.ellipse(X(cx), Z(cz), (3 + R() * 6) * k, (2 + R() * 4) * k, R() * 3, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    const hw = LANE.halfWidth;
    rect(LANE.x0 - 4, -hw - 0.25, LANE.houseX + 2, hw + 0.25, PAL.cokelat, 0.75);
    rect(LANE.x0 - 4, -hw, LANE.houseX + 2, hw, PAL.kardus);
    [-0.55, 0.55].forEach((z) => line(LANE.x0 - 4, z, LANE.houseX + 2, z, PAL.cokelat, 6, 0.4));
    speckle(LANE.x0 - 4, -hw, LANE.houseX + 2, hw, [PAL.cokelat, PAL.abuGelap, PAL.krem], 2600, 1.8, 0.4);
    rect(LANE.houseX - 2.5, -3.5, LANE.houseX, 3.5, PAL.kardus, 0.5);
  } else {
    rect(x0, z0, x0 + w, z0 + d, PAL.cokelat);
    for (let z = z0; z < z0 + d; z += 0.14) {
      c.globalAlpha = 0.18 + R() * 0.16;
      c.fillStyle = R() < 0.5 ? PAL.kardus : PAL.kayuGelap;
      c.fillRect(X(x0), Z(z), w * k, 0.14 * k);
      line(x0, z, x0 + w, z, PAL.kayuGelap, 1.5, 0.5);
    }
    c.globalAlpha = 1;
    for (let z = z0; z < z0 + d; z += 0.14) {
      const off = R() * 1.2;
      for (let x = x0 + off; x < x0 + w; x += 1.1 + R() * 0.5) line(x, z, x, z + 0.14, PAL.kayuGelap, 1.5, 0.45);
    }
    rect(-1.3, -2.1, 2.5, 0.9, PAL.merah);
    rect(-1.2, -2, 2.4, 0.8, PAL.krem);
    rect(-1.1, -1.9, 2.3, 0.7, PAL.lumut);
    speckle(-1.1, -1.9, 2.3, 0.7, [PAL.krem, PAL.abuGelap], 700, 1.4, 0.15);
  }
  return cv;
}
export {
  AUDIO_A,
  AUDIO_B,
  AUDIO_CUT_FROM_FRAME,
  AUDIO_CUT_FROM_SEC,
  AUDIO_CUT_TO_FRAME,
  AUDIO_CUT_TO_SEC,
  AUDIO_SOURCE_MIN_FRAMES,
  AUDIO_SRC,
  AYAH_STAND_PX,
  BICARA,
  CARD_WORLD,
  DISSOLVES,
  FACES,
  FPS,
  GROUND_PX,
  HEIGHT_M,
  LANE,
  MOUTHS,
  OUTFITS,
  PAL,
  PRESETS,
  ROOM,
  SHOP,
  SHOTS,
  SOLE_Y,
  TOTAL_FRAMES,
  WORLD_BOUNDS,
  WORLD_M_PER_PX,
  buildLocation,
  drawCharacter,
  headCenterM,
  headWorld,
  lightAt,
  mirrored,
  mixPreset,
  paintGround,
  resolvePose,
  rgb,
  seatHipM,
  seatLiftM,
  shotAt,
  topM
};
