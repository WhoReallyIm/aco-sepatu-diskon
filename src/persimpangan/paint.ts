// Peta tanah (uMap pada GROUND_FS) tiap lokasi, dilukis Canvas2D. Tanpa huruf/angka; hanya palet PAL.
// Garis dan butiran memakai alpha/kecerahan dari warna yang sama, bukan hex baru.
import { LANE, PAL, SHOP, WORLD_BOUNDS, type LocationId } from "./layout";

type Canvas = HTMLCanvasElement;
export const GROUND_PX = 1024;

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

export function paintGround(id: LocationId): Canvas {
  const [x0, z0, w, d] = WORLD_BOUNDS[id];
  const cv = document.createElement("canvas");
  cv.width = GROUND_PX;
  cv.height = Math.round((GROUND_PX * d) / w);
  const c = cv.getContext("2d") as CanvasRenderingContext2D;
  const k = cv.width / w;
  const X = (x: number) => (x - x0) * k;
  const Z = (z: number) => (z - z0) * k;
  const rect = (xa: number, za: number, xb: number, zb: number, col: string, a = 1) => {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.fillRect(X(xa), Z(za), (xb - xa) * k, (zb - za) * k);
    c.globalAlpha = 1;
  };
  const line = (xa: number, za: number, xb: number, zb: number, col: string, wd: number, a = 1) => {
    c.globalAlpha = a;
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.beginPath();
    c.moveTo(X(xa), Z(za));
    c.lineTo(X(xb), Z(zb));
    c.stroke();
    c.globalAlpha = 1;
  };
  const R = rng(id === "trotoar" ? 3 : id === "jalan" ? 4 : 5);
  const speckle = (xa: number, za: number, xb: number, zb: number, cols: string[], n: number, rmax: number, a: number) => {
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
    rect(x0, z0, x0 + w, z0 + d, PAL.lumut); // dasar: tanah di luar jalan
    // lantai toko: papan kayu terang-gelap
    rect(-8, -3.5, 10, SHOP.wallZ, PAL.kardus);
    for (let x = -8; x < 10; x += 0.4) line(x, -3.5, x, SHOP.wallZ, PAL.cokelat, 1.5, 0.35);
    // trotoar: lempeng abu-biru bergaris
    rect(x0, SHOP.wallZ, x0 + w, SHOP.sidewalkZ1, PAL.abuBiru);
    for (let x = x0; x < x0 + w; x += 1.2) line(x, SHOP.wallZ, x, SHOP.sidewalkZ1, PAL.abuGelap, 1.4, 0.3);
    for (let z = SHOP.wallZ; z < SHOP.sidewalkZ1; z += 1.2) line(x0, z, x0 + w, z, PAL.abuGelap, 1.4, 0.3);
    speckle(x0, SHOP.wallZ, x0 + w, SHOP.sidewalkZ1, [PAL.abuGelap, PAL.krem], 900, 1.6, 0.18);
    // bibir trotoar + selokan
    rect(x0, SHOP.sidewalkZ1, x0 + w, SHOP.curbZ1, PAL.abuBiru);
    rect(x0, SHOP.curbZ1, x0 + w, SHOP.curbZ1 + 0.25, PAL.abuGelap);
    // jalan aspal + marka putus-putus (garis polos)
    rect(x0, SHOP.curbZ1 + 0.25, x0 + w, SHOP.roadZ1, PAL.abuGelap);
    speckle(x0, SHOP.curbZ1, x0 + w, SHOP.roadZ1, [PAL.arang, PAL.abuBiru], 1400, 1.4, 0.2);
    for (let x = x0; x < x0 + w; x += 2.4) line(x, 7.5, x + 1.2, 7.5, PAL.krem, 5, 0.85);
    // trotoar seberang dan tanah
    rect(x0, SHOP.roadZ1, x0 + w, 12.6, PAL.abuBiru);
    speckle(x0, 12.6, x0 + w, z0 + d, [PAL.kardus, PAL.cokelat, PAL.lumut], 600, 2, 0.25);
  } else if (id === "jalan") {
    rect(x0, z0, x0 + w, z0 + d, PAL.lumut);
    speckle(x0, z0, x0 + w, z0 + d, [PAL.kardus, PAL.lumut, PAL.kayuGelap], 4000, 1.8, 0.25);
    // petak rumput lebih terang/gelap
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
    // jalan tanah padat: tepi gelap, alur roda, kerikil
    const hw = LANE.halfWidth;
    rect(LANE.x0 - 4, -hw - 0.25, LANE.houseX + 2, hw + 0.25, PAL.cokelat, 0.75);
    rect(LANE.x0 - 4, -hw, LANE.houseX + 2, hw, PAL.kardus);
    [-0.55, 0.55].forEach((z) => line(LANE.x0 - 4, z, LANE.houseX + 2, z, PAL.cokelat, 6, 0.4));
    speckle(LANE.x0 - 4, -hw, LANE.houseX + 2, hw, [PAL.cokelat, PAL.abuGelap, PAL.krem], 2600, 1.8, 0.4);
    // halaman rumah
    rect(LANE.houseX - 2.5, -3.5, LANE.houseX, 3.5, PAL.kardus, 0.5);
  } else {
    // lantai papan kayu sejajar sumbu x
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
    // karpet lumut bertepi merah dan krem
    rect(-1.3, -2.1, 2.5, 0.9, PAL.merah);
    rect(-1.2, -2.0, 2.4, 0.8, PAL.krem);
    rect(-1.1, -1.9, 2.3, 0.7, PAL.lumut);
    speckle(-1.1, -1.9, 2.3, 0.7, [PAL.krem, PAL.abuGelap], 700, 1.4, 0.15);
  }
  return cv;
}
