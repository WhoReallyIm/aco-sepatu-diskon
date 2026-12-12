// Geometri tiga lokasi, murni CPU. Keluaran memakai tata letak atribut WORLD_VS di shade.ts:
//   per-vertex: aPos(vec3) aNrm(vec3) aCol(vec3) aSway(float);  per-instance: iPos(vec4 = xyz + skala), iVar(vec3 = putar-Y, seed, tint).
// Warna hanya dari PAL (hex yang sudah ada di toon.ts); variasi lewat kecerahan, bukan hex baru.
import type { V3 } from "./math";
import { LANE, PAL, ROOM, SHOP, WORLD_BOUNDS, type LocationId } from "./layout";

export type Mesh = {
  name: string;
  pos: Float32Array;
  nrm: Float32Array;
  col: Float32Array;
  sway: Float32Array;
  /** tinta inverted-hull (uInk) */
  ink: boolean;
  /** dua sisi, pangkal gelap-ujung terang (uLeaf) */
  leaf: boolean;
  /** dipakai GROUND_FS dengan peta paint.ts */
  ground: boolean;
};
export type Instances = { mesh: Mesh; iPos: Float32Array; iVar: Float32Array };
/** lampu/kaca bercahaya: dirender sebagai sprite lunak (SOFT_FS); tone "lampu" = warna matahari preset emas, "siang" = warna kabut preset aktif */
export type Glow = { pos: V3; r: number; tone: "lampu" | "siang"; a: number };
export type Built = {
  id: LocationId;
  meshes: Mesh[];
  instances: Instances[];
  glows: Glow[];
  /** mesh kecil di titik asal, dipindahkan per frame oleh shots.ts (props) */
  props: Record<string, Mesh>;
};

export const rgb = (hex: string): V3 => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const scale3 = (c: V3, k: number): V3 => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

class MB {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private s: number[] = [];
  constructor(private name: string, private flags: { ink?: boolean; leaf?: boolean; ground?: boolean } = {}) {}

  /** Segitiga; `away` memaksa normal menjauhi titik itu (urutan vertex dibalik bila perlu). */
  tri(a: V3, b: V3, c: V3, col: V3, sw: [number, number, number] = [0, 0, 0], away?: V3): void {
    let nrm = norm(cross(sub(b, a), sub(c, a)));
    let B = b;
    let C = c;
    let sB = sw[1];
    let sC = sw[2];
    if (away) {
      const cen: V3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      if (dot(nrm, sub(cen, away)) < 0) {
        B = c;
        C = b;
        sB = sw[2];
        sC = sw[1];
        nrm = [-nrm[0], -nrm[1], -nrm[2]];
      }
    }
    [a, B, C].forEach((v, i) => {
      this.p.push(v[0], v[1], v[2]);
      this.n.push(nrm[0], nrm[1], nrm[2]);
      this.c.push(col[0], col[1], col[2]);
      this.s.push(i === 0 ? sw[0] : i === 1 ? sB : sC);
    });
  }
  quad(a: V3, b: V3, c: V3, d: V3, col: V3, away?: V3): void {
    this.tri(a, b, c, col, [0, 0, 0], away);
    this.tri(a, c, d, col, [0, 0, 0], away);
  }
  /** Balok berporos sumbu, boleh diputar yaw di sekitar pusatnya. */
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, col: V3, yaw = 0): void {
    const co = Math.cos(yaw);
    const si = Math.sin(yaw);
    const ctr: V3 = [cx, cy, cz];
    const v = (dx: number, dy: number, dz: number): V3 => [cx + dx * co - dz * si, cy + dy, cz + dx * si + dz * co];
    const x = sx / 2;
    const y = sy / 2;
    const z = sz / 2;
    const f: [V3, V3, V3, V3][] = [
      [v(x, -y, -z), v(x, y, -z), v(x, y, z), v(x, -y, z)],
      [v(-x, -y, z), v(-x, y, z), v(-x, y, -z), v(-x, -y, -z)],
      [v(-x, y, -z), v(-x, y, z), v(x, y, z), v(x, y, -z)],
      [v(-x, -y, z), v(-x, -y, -z), v(x, -y, -z), v(x, -y, z)],
      [v(-x, -y, z), v(x, -y, z), v(x, y, z), v(-x, y, z)],
      [v(x, -y, -z), v(-x, -y, -z), v(-x, y, -z), v(x, y, -z)],
    ];
    f.forEach((q) => this.quad(q[0], q[1], q[2], q[3], col, ctr));
  }
  /** Silinder tegak (batang pohon, tiang). rTop < r = kerucut terpancung. */
  cyl(cx: number, y0: number, cz: number, r: number, h: number, seg: number, col: V3, rTop = r): void {
    const ctr: V3 = [cx, y0 + h / 2, cz];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const b0: V3 = [cx + Math.cos(a0) * r, y0, cz + Math.sin(a0) * r];
      const b1: V3 = [cx + Math.cos(a1) * r, y0, cz + Math.sin(a1) * r];
      const t0: V3 = [cx + Math.cos(a0) * rTop, y0 + h, cz + Math.sin(a0) * rTop];
      const t1: V3 = [cx + Math.cos(a1) * rTop, y0 + h, cz + Math.sin(a1) * rTop];
      this.quad(b0, b1, t1, t0, col, ctr);
      this.tri([cx, y0 + h, cz], t0, t1, col, [0, 0, 0], ctr);
    }
  }
  /** Gumpalan low-poly (ikosahedron bergeser acak) untuk tajuk pohon, semak, bukit. */
  blob(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, col: V3, seed: number): void {
    const R = rng(seed);
    const t = (1 + Math.sqrt(5)) / 2;
    const raw: V3[] = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    const vs = raw.map((q) => {
      const n = norm(q);
      const j = 0.84 + R() * 0.3;
      return [cx + n[0] * rx * j, cy + n[1] * ry * j, cz + n[2] * rz * j] as V3;
    });
    const F = [
      [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
    ];
    F.forEach((f) => this.tri(vs[f[0]], vs[f[1]], vs[f[2]], col, [0, 0, 0], [cx, cy, cz]));
  }
  /** Atap pelana: bubungan sejajar sumbu z. */
  gable(cx: number, y0: number, cz: number, w: number, h: number, d: number, col: V3): void {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;
    const ctr: V3 = [cx, y0 + h / 3, cz];
    const r0: V3 = [cx, y0 + h, z0];
    const r1: V3 = [cx, y0 + h, z1];
    this.quad([x0, y0, z0], [x0, y0, z1], r1, r0, col, ctr);
    this.quad([x1, y0, z1], [x1, y0, z0], r0, r1, col, ctr);
    this.tri([x0, y0, z0], r0, [x1, y0, z0], col, [0, 0, 0], ctr);
    this.tri([x0, y0, z1], [x1, y0, z1], r1, col, [0, 0, 0], ctr);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, ctr);
  }
  /** Bintang bergerigi rata menghadap +z (stiker etalase). Polos, tanpa tulisan. */
  star(cx: number, cy: number, cz: number, rOut: number, rIn: number, n: number, col: V3): void {
    const away: V3 = [cx, cy, cz - 1];
    for (let i = 0; i < n * 2; i++) {
      const a0 = (i / (n * 2)) * Math.PI * 2;
      const a1 = ((i + 1) / (n * 2)) * Math.PI * 2;
      const r0 = i % 2 === 0 ? rOut : rIn;
      const r1 = (i + 1) % 2 === 0 ? rOut : rIn;
      this.tri([cx, cy, cz], [cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, cz], [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, cz], col, [0, 0, 0], away);
    }
  }
  /** Rumpun ilalang: tiga bilah melengkung, pangkal diam (sway 0) dan ujung bergoyang (sway 1). */
  tuft(h: number, w: number, col: V3, seed: number): void {
    const R = rng(seed);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + R() * 0.5;
      const lean = 0.05 + R() * 0.09;
      const hh = h * (0.7 + R() * 0.5);
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const base0: V3 = [-dz * w, 0, dx * w];
      const base1: V3 = [dz * w, 0, -dx * w];
      const mid0: V3 = [-dz * w * 0.6 + dx * lean * 0.5, hh * 0.55, dx * w * 0.6 + dz * lean * 0.5];
      const mid1: V3 = [dz * w * 0.6 + dx * lean * 0.5, hh * 0.55, -dx * w * 0.6 + dz * lean * 0.5];
      const tip: V3 = [dx * lean * 2, hh, dz * lean * 2];
      this.quad(base0, base1, mid1, mid0, col);
      this.tri(mid0, mid1, tip, col, [0.45, 0.45, 1]);
    }
  }
  finish(): Mesh {
    return {
      name: this.name,
      pos: new Float32Array(this.p),
      nrm: new Float32Array(this.n),
      col: new Float32Array(this.c),
      sway: new Float32Array(this.s),
      ink: !!this.flags.ink,
      leaf: !!this.flags.leaf,
      ground: !!this.flags.ground,
    };
  }
}

const C = {
  kardus: rgb(PAL.kardus),
  cokelat: rgb(PAL.cokelat),
  krem: rgb(PAL.krem),
  abuBiru: rgb(PAL.abuBiru),
  abuGelap: rgb(PAL.abuGelap),
  lumut: rgb(PAL.lumut),
  merah: rgb(PAL.merah),
  biruTua: rgb(PAL.biruTua),
  kayuGelap: rgb(PAL.kayuGelap),
  arang: rgb(PAL.arang),
};

function groundMesh(id: LocationId): Mesh {
  const [x0, z0, w, d] = WORLD_BOUNDS[id];
  const g = new MB("tanah", { ground: true });
  g.quad([x0, 0, z0 + d], [x0 + w, 0, z0 + d], [x0 + w, 0, z0], [x0, 0, z0], C.kardus, [x0 + w / 2, -1, z0 + d / 2]);
  return g.finish();
}

/** Sepatu etalase low-poly: sol krem, badan, ujung, lidah. */
function shoe(b: MB, x: number, y: number, z: number, yaw: number, upper: V3): void {
  const co = Math.cos(yaw);
  const si = Math.sin(yaw);
  const at = (dx: number, dy: number, dz: number): [number, number, number] => [x + dx * co - dz * si, y + dy, z + dx * si + dz * co];
  const p = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number, col: V3) => {
    const c = at(dx, dy, dz);
    b.box(c[0], c[1], c[2], sx, sy, sz, col, yaw);
  };
  p(0, 0.02, 0, 0.3, 0.04, 0.11, C.krem);
  p(-0.045, 0.075, 0, 0.2, 0.07, 0.1, upper);
  p(0.08, 0.06, 0, 0.1, 0.05, 0.1, scale3(upper, 1.12));
  p(-0.1, 0.135, 0, 0.06, 0.07, 0.09, upper);
}

// ───────────────────────── 1. trotoar toko sepatu ─────────────────────────
function buildTrotoar(): Built {
  const R = rng(11);
  const bld = new MB("bangunan");
  const tree = new MB("pohon", { ink: true });
  const { glass, door } = SHOP;
  const W = SHOP.wallH;
  const T = 0.3;
  const wall = (x0: number, x1: number, y0: number, y1: number, col: V3) => bld.box((x0 + x1) / 2, (y0 + y1) / 2, -T / 2, x1 - x0, y1 - y0, T, col);
  // dinding depan dengan bukaan etalase dan pintu
  wall(-14, glass.x0, 0, W, C.krem);
  wall(glass.x1, door.x0, 0, W, C.krem);
  wall(door.x1, 16, 0, W, C.krem);
  wall(glass.x0, glass.x1, 0, glass.y0, C.abuGelap);
  wall(glass.x0, glass.x1, glass.y1, W, C.krem);
  wall(door.x0, door.x1, door.h, W, C.krem);
  wall(-14, 16, 0, 0.35, C.abuGelap); // lis bawah menerus (di depan, tipis)
  // kusen
  bld.box((glass.x0 + glass.x1) / 2, glass.y0, 0.03, glass.x1 - glass.x0 + 0.12, 0.08, 0.08, C.cokelat);
  bld.box((glass.x0 + glass.x1) / 2, glass.y1, 0.03, glass.x1 - glass.x0 + 0.12, 0.08, 0.08, C.cokelat);
  bld.box(glass.x0, (glass.y0 + glass.y1) / 2, 0.03, 0.08, glass.y1 - glass.y0, 0.08, C.cokelat);
  bld.box(glass.x1, (glass.y0 + glass.y1) / 2, 0.03, 0.08, glass.y1 - glass.y0, 0.08, C.cokelat);
  bld.box(door.x0, door.h / 2, 0.03, 0.08, door.h, 0.08, C.cokelat);
  bld.box(door.x1, door.h / 2, 0.03, 0.08, door.h, 0.08, C.cokelat);
  bld.box((door.x0 + door.x1) / 2, door.h, 0.03, door.x1 - door.x0 + 0.08, 0.08, 0.08, C.cokelat);
  // daun pintu terbuka ke dalam
  bld.box(door.x0 + 0.04, door.h / 2, -0.5, 0.05, door.h - 0.05, 0.9, C.cokelat);
  // awning belang merah-krem, polos tanpa tulisan
  const aw0 = glass.x0 - 0.3;
  const aw1 = door.x1 + 0.3;
  const n = 14;
  for (let i = 0; i < n; i++) {
    const x = aw0 + ((i + 0.5) / n) * (aw1 - aw0);
    bld.box(x, 2.85 - 0.02 * (i % 2), 0.42, (aw1 - aw0) / n, 0.05, 0.9, i % 2 === 0 ? C.merah : C.krem);
  }
  // interior: lantai ikut peta tanah; dinding belakang, samping, langit-langit
  bld.box(1, W / 2, SHOP.interiorBackZ, 22, W, 0.2, C.krem);
  bld.box(-8, W / 2, -1.75, 0.2, W, 3.5, C.krem);
  bld.box(10, W / 2, -1.75, 0.2, W, 3.5, C.krem);
  bld.box(1, W + 0.1, -1.75, 22, 0.2, 3.7, C.krem);
  // panel latar etalase + tiga rak
  bld.box(0, 1.35, -1.2, 4.8, 2.2, 0.06, C.biruTua);
  SHOP.shelfY.forEach((y) => bld.box(0, y - 0.02, -0.7, 4.7, 0.04, 0.9, C.cokelat));
  const uppers: V3[] = [C.arang, C.merah, C.abuBiru, C.lumut, C.kardus, C.biruTua];
  SHOP.shelfY.forEach((y, tier) => {
    for (let i = 0; i < 6; i++) {
      const x = -2.0 + i * 0.78 + (tier % 2) * 0.2;
      const hero = tier === 1 && i === 3;
      shoe(bld, hero ? 0.8 : x, y, hero ? -0.65 : -0.55 - R() * 0.15, hero ? -0.3 : -0.25 + R() * 0.5, hero ? C.merah : uppers[(i + tier * 2) % uppers.length]);
    }
  });
  // stiker diskon: bentuk merah polos menempel di kaca
  SHOP.stickers.forEach((s) => bld.star(s.x, s.y, 0.02, s.r, s.r * 0.78, 14, C.merah));
  // toko tetangga
  bld.box(-17, 2.2, -2, 6, 4.4, 4, C.kardus);
  bld.box(19, 2.6, -2, 6, 5.2, 4, C.abuBiru);
  // tiang lampu, bolder, tempat sampah
  bld.cyl(-3.6, 0, 3.8, 0.05, 3.4, 8, C.arang);
  bld.box(-3.6, 3.45, 3.8, 0.5, 0.12, 0.2, C.arang);
  bld.box(-2.9, 0.25, 0.45, 0.32, 0.5, 0.32, C.abuGelap);
  // trotoar-tepi: batas jalan
  bld.box(1, 0.06, (SHOP.sidewalkZ1 + SHOP.curbZ1) / 2, 30, 0.12, SHOP.curbZ1 - SHOP.sidewalkZ1, C.abuBiru);
  // seberang jalan: deretan bangunan jauh
  const far: [number, number, number, V3][] = [
    [-9, 5, 4.4, C.krem], [-3, 6.5, 5.5, C.abuBiru], [3, 7.2, 4.6, C.kardus], [9, 6, 5, C.krem], [15, 8, 4.8, C.abuBiru],
  ];
  far.forEach(([x, h, w, col]) => bld.box(x, h / 2, 14.5, w, h, 3, col));
  // pohon pinggir jalan
  [[-4.6, 3.9], [5.8, 3.9]].forEach(([x, z], i) => {
    tree.cyl(x, 0, z, 0.12, 1.9, 7, C.kayuGelap, 0.08);
    tree.blob(x, 2.7, z, 0.95, 0.85, 0.95, C.lumut, 30 + i);
    tree.blob(x + 0.5, 3.1, z - 0.15, 0.7, 0.65, 0.7, scale3(C.lumut, 1.12), 40 + i);
  });
  const glows: Glow[] = [
    { pos: [0, 2.4, -0.45], r: 2.6, tone: "lampu", a: 0.5 },
    { pos: [-1.6, 2.4, -0.45], r: 1.6, tone: "lampu", a: 0.35 },
    { pos: [1.7, 2.4, -0.45], r: 1.6, tone: "lampu", a: 0.35 },
    { pos: [0.8, 1.2, -0.9], r: 1.1, tone: "lampu", a: 0.4 },
    { pos: [3.5, 1.2, -0.7], r: 1.4, tone: "lampu", a: 0.3 },
  ];
  return { id: "trotoar", meshes: [groundMesh("trotoar"), bld.finish(), tree.finish()], instances: [], glows, props: {} };
}

// ───────────────────────── 2. jalan pulang ─────────────────────────
function buildJalan(): Built {
  const R = rng(23);
  const bld = new MB("bangunan");
  const tree = new MB("pohon", { ink: true });
  const hill = new MB("bukit");
  const { houseX, houseD, houseHalfW, houseH } = LANE;
  // pagar kayu di sisi jauh
  for (let x = LANE.x0; x < houseX - 2; x += 1.6) {
    bld.box(x, 0.45, LANE.fenceZ, 0.1, 0.9, 0.1, C.cokelat);
    bld.box(x + 0.8, 0.35, LANE.fenceZ, 1.6, 0.07, 0.05, C.cokelat);
    bld.box(x + 0.8, 0.68, LANE.fenceZ, 1.6, 0.07, 0.05, C.cokelat);
  }
  // tiang listrik
  for (let x = -6; x < houseX - 4; x += 12) {
    bld.cyl(x, 0, -3.4, 0.07, 5.2, 7, C.kayuGelap);
    bld.box(x, 5.0, -3.4, 0.08, 0.08, 1.2, C.kayuGelap);
  }
  // pepohonan dua baris
  for (let x = LANE.x0 - 4; x < houseX + 8; x += 5 + R() * 2.5) {
    [-1, 1].forEach((side) => {
      const z = side * (6.5 + R() * 4.5) - (side < 0 ? 1.5 : 0);
      const s = 0.85 + R() * 0.7;
      tree.cyl(x, 0, z, 0.14 * s, 2.0 * s, 7, C.kayuGelap, 0.09 * s);
      tree.blob(x, 2.9 * s, z, 1.2 * s, 1.0 * s, 1.2 * s, scale3(C.lumut, 0.9 + R() * 0.25), Math.floor(R() * 1e6));
      tree.blob(x + 0.55 * s, 3.4 * s, z + 0.2 * s, 0.85 * s, 0.75 * s, 0.85 * s, scale3(C.lumut, 1.1), Math.floor(R() * 1e6));
    });
  }
  // bukit jauh
  hill.blob(10, 1, -62, 46, 9, 22, scale3(C.lumut, 0.85), 901);
  hill.blob(52, 1, -58, 38, 11, 20, scale3(C.lumut, 0.78), 902);
  hill.blob(-30, 1, -60, 34, 8, 18, scale3(C.lumut, 0.9), 903);
  // rumah di ujung jalan: dinding menghadap -x
  bld.box(houseX + houseD / 2, houseH / 2, 0, houseD, houseH, houseHalfW * 2, C.krem);
  bld.gable(houseX + houseD / 2, houseH, 0, houseD + 0.6, 1.5, houseHalfW * 2 + 0.8, C.merah);
  bld.box(houseX - 0.02, 1.05, 0, 0.06, 2.1, 0.95, C.cokelat);
  [-1.7, 1.7].forEach((z) => {
    bld.box(houseX - 0.03, 1.45, z, 0.05, 1.0, 1.05, C.cokelat);
    bld.box(houseX - 0.05, 1.45, z, 0.03, 0.88, 0.93, C.krem); // kaca menyala
  });
  bld.box(houseX - 0.5, 0.06, 0, 1.6, 0.12, 1.8, C.abuBiru); // undakan
  // ilalang di tepi jalan: instance
  const tuft = new MB("ilalang", { leaf: true });
  tuft.tuft(0.62, 0.035, C.lumut, 5);
  const tm = tuft.finish();
  const iPos: number[] = [];
  const iVar: number[] = [];
  // blocks(): ilalang yang berdiri di antara kamera tracking S06 (z = 3,0-3,4, y = 0,5) dan Aco' (z = 0) tidak boleh
  // menutup subjek. Di koridor x < 16 sisi dekat (z > 0) hanya boleh rumpun pendek yang jauh dari garis pandang.
  const blocks = (x: number, z: number, s: number): boolean => z > 0 && x < 16 && (z < 2.3 || s > 0.45);
  const put = (x: number, z: number, s: number) => {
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
  // rumpun pendek di sisi dekat, jauh dari garis pandang, untuk tekstur latar depan
  for (let x = LANE.x0; x < 16; x += 0.5) if (R() < 0.8) put(x + R() * 0.4, 2.35 + R() * 0.4, 0.3 + R() * 0.15);
  // bunga/pucuk kering lebih tinggi, jarang
  for (let x = LANE.x0; x < houseX; x += 1.1) {
    const side = R() < 0.5 ? -1 : 1;
    put(x, side * (2.4 + R() * 3), 1.3 + R() * 0.8);
  }
  const peb = new MB("kerikil");
  peb.blob(0, 0.03, 0, 0.045, 0.03, 0.04, scale3(C.abuGelap, 1.1), 77);
  const glows: Glow[] = [
    { pos: [houseX - 0.4, 1.45, -1.7], r: 2.2, tone: "lampu", a: 0.7 },
    { pos: [houseX - 0.4, 1.45, 1.7], r: 2.2, tone: "lampu", a: 0.7 },
    { pos: [houseX - 0.3, 1.1, 0], r: 1.4, tone: "lampu", a: 0.3 },
  ];
  return {
    id: "jalan",
    meshes: [groundMesh("jalan"), bld.finish(), tree.finish(), hill.finish()],
    instances: [{ mesh: tm, iPos: new Float32Array(iPos), iVar: new Float32Array(iVar) }],
    glows,
    props: { kerikil: peb.finish() },
  };
}

// ───────────────────────── 3. ruang tamu ─────────────────────────
function buildRuang(): Built {
  const bld = new MB("bangunan");
  const plant = new MB("tanaman", { ink: true });
  const { x0, x1, z0, z1, h } = ROOM;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  // cangkang ruangan (tebal tipis, normal ke dalam diatur lewat `away` di pusat)
  bld.box(cx, h / 2, z0 - 0.1, x1 - x0 + 0.4, h, 0.2, C.krem); // belakang
  bld.box(cx, h / 2, z1 + 0.1, x1 - x0 + 0.4, h, 0.2, C.krem); // depan (di belakang kamera)
  bld.box(x0 - 0.1, h / 2, cz, 0.2, h, z1 - z0, C.krem); // kiri
  bld.box(cx, h + 0.1, cz, x1 - x0 + 0.4, 0.2, z1 - z0 + 0.4, C.krem); // langit-langit
  // dinding kanan dengan bukaan pintu
  const [d0, d1] = ROOM.doorZ;
  bld.box(x1 + 0.1, h / 2, (z0 + d0) / 2, 0.2, h, d0 - z0, C.krem);
  bld.box(x1 + 0.1, h / 2, (d1 + z1) / 2, 0.2, h, z1 - d1, C.krem);
  bld.box(x1 + 0.1, (ROOM.doorH + h) / 2, (d0 + d1) / 2, 0.2, h - ROOM.doorH, d1 - d0, C.krem);
  bld.box(x1 + 1.2, h / 2, (d0 + d1) / 2, 0.1, h, 1.4, C.arang); // lorong gelap di luar
  bld.box(x1 - 0.02, ROOM.doorH / 2, d0, 0.08, ROOM.doorH, 0.08, C.cokelat);
  bld.box(x1 - 0.02, ROOM.doorH / 2, d1, 0.08, ROOM.doorH, 0.08, C.cokelat);
  bld.box(x1 - 0.02, ROOM.doorH, (d0 + d1) / 2, 0.08, 0.08, d1 - d0 + 0.08, C.cokelat);
  // lis bawah
  bld.box(cx, 0.05, z0 + 0.03, x1 - x0, 0.1, 0.05, C.cokelat);
  bld.box(x0 + 0.03, 0.05, cz, 0.05, 0.1, z1 - z0, C.cokelat);
  // jendela di dinding belakang + tirai
  bld.box(-1.6, 1.55, z0 + 0.02, 1.3, 1.3, 0.04, C.abuBiru);
  bld.box(-1.6, 2.22, z0 + 0.05, 1.5, 0.08, 0.08, C.cokelat);
  bld.box(-1.6, 0.9, z0 + 0.05, 1.5, 0.08, 0.1, C.cokelat);
  bld.box(-2.4, 1.55, z0 + 0.06, 0.3, 1.5, 0.1, C.merah);
  bld.box(-0.8, 1.55, z0 + 0.06, 0.3, 1.5, 0.1, C.merah);
  // bingkai gambar di atas sofa
  bld.box(0.5, 1.75, z0 + 0.03, 1.0, 0.65, 0.04, C.cokelat);
  bld.box(0.5, 1.75, z0 + 0.055, 0.88, 0.53, 0.03, C.lumut);
  bld.box(1.75, 1.8, z0 + 0.03, 0.5, 0.65, 0.04, C.cokelat);
  bld.box(1.75, 1.8, z0 + 0.055, 0.4, 0.55, 0.03, C.kardus);
  // rak buku di dinding kiri
  bld.box(x0 + 0.2, 1.0, -0.8, 0.35, 2.0, 1.6, C.cokelat);
  const spines = [C.biruTua, C.lumut, C.merah, C.kardus, C.abuBiru];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) bld.box(x0 + 0.4, 0.3 + r * 0.45, -1.45 + i * 0.25, 0.1, 0.34, 0.2, spines[(i + r) % spines.length]);
  // sofa menghadap +z, tinggi dudukan = pinggul Ayah (seatHip) agar kartu duduk pas
  const s = ROOM.sofa;
  const seat = 0.385;
  bld.box(s.x, seat / 2, s.z, s.w, seat, s.d, C.abuBiru);
  bld.box(s.x, seat + 0.03, s.z + 0.06, s.w - 0.5, 0.06, s.d - 0.2, scale3(C.abuBiru, 1.08));
  bld.box(s.x, s.back / 2 + 0.1, s.z - s.d / 2 + 0.1, s.w, s.back - 0.2, 0.2, C.abuBiru);
  [-1, 1].forEach((k) => bld.box(s.x + k * (s.w / 2 - 0.1), 0.35, s.z, 0.2, 0.7, s.d, scale3(C.abuBiru, 0.92)));
  bld.box(s.x - 0.85, seat + 0.2, s.z - 0.2, 0.4, 0.38, 0.14, C.merah, 0.3);
  // meja tamu
  const t = ROOM.table;
  bld.box(t.x, t.top - 0.025, t.z, t.w, 0.05, t.d, C.cokelat);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bld.box(t.x + a * (t.w / 2 - 0.06), (t.top - 0.05) / 2, t.z + b * (t.d / 2 - 0.06), 0.06, t.top - 0.05, 0.06, C.kayuGelap));
  // karpet dilukis di peta tanah (paint.ts), bukan geometri
  // lampu lantai + tanaman
  bld.cyl(-0.95, 0, -2.6, 0.04, 1.5, 7, C.arang);
  bld.cyl(-0.95, 1.4, -2.6, 0.3, 0.3, 8, C.krem, 0.18);
  bld.box(-0.95, 0.02, -2.6, 0.3, 0.04, 0.3, C.arang);
  bld.box(-2.7, 0.3, -2.5, 0.35, 0.6, 0.35, C.cokelat);
  plant.blob(-2.7, 0.95, -2.5, 0.4, 0.38, 0.4, C.lumut, 61);
  plant.blob(-2.55, 1.2, -2.4, 0.25, 0.25, 0.25, scale3(C.lumut, 1.15), 62);
  const box = new MB("kotak");
  box.box(0, 0, 0, 0.33, 0.1, 0.2, C.kardus);
  box.box(0, 0.05, 0, 0.35, 0.04, 0.22, C.cokelat);
  const glows: Glow[] = [
    { pos: [-0.95, 1.5, -2.5], r: 1.7, tone: "lampu", a: 0.65 },
    { pos: [-1.6, 1.55, z0 + 0.15], r: 2.0, tone: "siang", a: 0.45 },
    { pos: [0.5, 2.55, -0.5], r: 2.6, tone: "lampu", a: 0.25 },
  ];
  return { id: "ruang", meshes: [groundMesh("ruang"), bld.finish(), plant.finish()], instances: [], glows, props: { kotak: box.finish() } };
}

const cache: Partial<Record<LocationId, Built>> = {};
export function buildLocation(id: LocationId): Built {
  cache[id] ??= id === "trotoar" ? buildTrotoar() : id === "jalan" ? buildJalan() : buildRuang();
  return cache[id] as Built;
}

