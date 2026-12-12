// Tata letak tiga lokasi "Kisah Aco' & Sepatu Diskon" + ukuran dunia tokoh.
// Satuan meter, y ke atas. Setiap lokasi punya kerangka koordinat sendiri (kamera "maju" = -z).
//   trotoar : dinding toko di bidang z = 0, trotoar & jalan di z > 0, kamera di jalan menghadap -z.
//   jalan   : jalan setapak sepanjang sumbu x (z = 0), rumah di ujung x = 36.
//   ruang   : ruang tamu, dinding belakang z = -3, sofa menghadap +z (ke kamera).
// Tidak ada hex baru: semua warna dari palet OUTFITS di toon.ts (lihat PAL).
import type { V3 } from "./math";
import { HEIGHT_M, OUTFITS, SOLE_Y, type Who } from "./toon";

export type LocationId = "trotoar" | "jalan" | "ruang";

// ───────── ukuran dunia tokoh (kunci: Aco' 1,29 m vs Ayah 1,70 m = 0,76) ─────────
/** Piksel kartu dari telapak (y=975) ke puncak rambut Ayah berdiri; terukur dari render, diverifikasi scripts/cek_shots.mjs. */
export const AYAH_STAND_PX = 773;
/** 1 piksel kartu = berapa meter di dunia. Ayah = 1,70 m persis; skala kartu Aco' (0,82) dan Penjual (0,95) sudah dibakar di toon.ts. */
export const WORLD_M_PER_PX = 1.7 / AYAH_STAND_PX;
/** Ukuran kartu billboard di dunia. Catatan: sedikit lebih besar (~3,5%) daripada 1000 px = 2,125 m di SKILL.md, supaya Ayah tepat 1,70 m. */
export const CARD_WORLD = {
  w: 600 * WORLD_M_PER_PX,
  h: 1000 * WORLD_M_PER_PX,
  /** telapak kaki berada segini di atas tepi bawah kartu (uAnchor.y = 0.025) */
  soleFromBottom: (1000 - SOLE_Y) * WORLD_M_PER_PX,
  anchor: [0.5, (1000 - SOLE_Y) / 1000] as [number, number],
};

const HEAD_H = 800 / 3.5;
const LEG = HEAD_H * 1.4;

/** Tinggi pinggul (m) saat duduk di kursi/sofa. */
export const seatHipM = (who: Who): number => OUTFITS[who].seatH * OUTFITS[who].scale * WORLD_M_PER_PX;
/** Kartu duduk harus diangkat segini (m) dari lantai agar pinggul sejajar dengan Ayah di sofa yang sama. Kaki anak jadi menggantung. */
export const seatLiftM = (who: Who): number => seatHipM("ayah") - seatHipM(who);
/** Tinggi pusat kepala (m) dari lantai; dipakai kamera untuk membidik wajah dan untuk fokus DOF. */
export function headCenterM(who: Who, seated = false): number {
  const o = OUTFITS[who];
  const hip = seated ? SOLE_Y - o.seatH : SOLE_Y - LEG * o.legK;
  const headY = hip - o.torsoH - HEAD_H / 2 + 20;
  return (SOLE_Y - headY) * o.scale * WORLD_M_PER_PX + (seated ? seatLiftM(who) : 0);
}
/** Tinggi puncak kepala berdiri (m). */
export const topM = (who: Who): number => HEIGHT_M[who];

// ───────── palet bangunan: hanya hex yang sudah ada di toon.ts ─────────
export const PAL = {
  kardus: "#d6b585",
  cokelat: "#7b5a43",
  krem: "#f4e8cf",
  abuBiru: "#aeb8c6",
  abuGelap: "#454b5a",
  lumut: "#5f7d5a",
  merah: "#a8452f", // stiker etalase, celemek, awning
  biruTua: "#2e4067",
  kayuGelap: "#4c3426",
  arang: "#2f2a33",
} as const;

// ───────── lokasi 1: trotoar toko sepatu ─────────
export const SHOP = {
  wallZ: 0,
  glass: { x0: -2.4, x1: 2.4, y0: 0.55, y1: 2.55 },
  /** Stiker diskon: bentuk merah polos, tanpa angka atau huruf. */
  stickers: [
    { x: 0.8, y: 1.35, r: 0.15 },
    { x: -1.5, y: 1.95, r: 0.1 },
  ],
  door: { x0: 3.0, x1: 4.0, h: 2.2 },
  wallH: 3.6,
  sidewalkZ1: 4.2,
  curbZ1: 4.45,
  roadZ1: 10.5,
  interiorBackZ: -3.5,
  shelfY: [0.45, 1.0, 1.55],
  /** Titik fokus DOF di etalase. */
  heroShoe: [0.8, 1.08, -0.65] as V3,
  /** Aco' berhenti di sini, telapak menempel kaca. */
  acoGlass: [0.8, 0, 0.3] as V3,
  /** Ayah dan Aco' berdiri sejajar di kiri stiker (x = 0,8) agar stiker tidak jatuh persis di belakang kepala saat dua-shot. */
  ayahSpot: [-0.7, 0, 1.3] as V3,
  acoSpot: [-0.3, 0, 1.3] as V3,
  penjualOut: [2.2, 0, 0.9] as V3,
  doorSpot: [3.5, 0, -0.3] as V3,
};

// ───────── lokasi 2: jalan pulang sore-senja ─────────
export const LANE = {
  halfWidth: 1.3,
  x0: -12,
  x1: 50,
  fenceZ: -2.1,
  houseX: 36,
  houseD: 8,
  houseHalfW: 3,
  houseH: 3,
};

// ───────── lokasi 3: ruang tamu hangat ─────────
export const ROOM = {
  x0: -3.2,
  x1: 3.2,
  z0: -3.0,
  z1: 3.8,
  h: 2.7,
  sofa: { x: 0.5, z: -2.3, w: 2.2, d: 0.9, back: 0.95 }, // muka sofa di z = -1,85, 5 cm di belakang bidang kartu duduk
  table: { x: 0.5, z: -0.75, w: 1.1, d: 0.6, top: 0.54 },
  doorZ: [0.0, 0.95] as [number, number],
  doorH: 2.1,
  /** posisi duduk (bidang kartu), 0,1 m di depan muka sofa (z = -1,9) supaya betis dan kaki tidak terbenam di badan sofa; Aco' di sisi kanan layar Ayah, jarak 0,38 m = jangkauan tepuk bahu */
  ayahSeat: [0.3, 0, -1.8] as V3,
  acoSeat: [0.68, 0, -1.8] as V3,
  /** pintu masuk Ayah dan posisi berdiri di meja */
  ayahDoor: [3.0, 0, 0.45] as V3,
  ayahAtTable: [1.18, 0, -0.58] as V3,
  boxOnTable: [0.58, 0.59, -0.75] as V3,
};

/** [x0, z0, lebar, dalam] peta tanah (uBounds) per lokasi. */
export const WORLD_BOUNDS: Record<LocationId, [number, number, number, number]> = {
  trotoar: [-14, -6, 30, 22],
  jalan: [-14, -26, 70, 52],
  ruang: [ROOM.x0, ROOM.z0, ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0],
};
