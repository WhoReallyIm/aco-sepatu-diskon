// Tabel shot "Kisah Aco' & Sepatu Diskon": 12 segmen blueprint = 14 shot (segmen 10 dipecah tiga), 3.030 frame, 30 fps.
// Meter, y ke atas, maju = -z. Sudut kamera dalam derajat. Tiap lokasi punya kerangka koordinat sendiri (lihat layout.ts).
import { clamp, lerp, lerp3, smooth, type V3 } from "./math";
import type { Pose } from "./toon";
import { talkMouth, type TalkKind } from "./toon";
import { type PresetName, PRESETS } from "./lights";
import { ROOM, SHOP, headCenterM, seatLiftM, type LocationId } from "./layout";

// ════════════════════════ KONSTANTA UTAMA (ubah di sini) ════════════════════════
export const FPS = 30;
export const TOTAL_FRAMES = 3030; // 101 dtk

/** Audio: bagian tag bocor pada 00:52–00:53 dilewati dengan dua segmen berurutan. */
export const AUDIO_SRC = "audio/vo_acok.mp3"; // public/audio/vo_acok.mp3
export const AUDIO_CUT_FROM_FRAME = 1555; // titik potong: audio berhenti di frame ini (00:51,83)
export const AUDIO_CUT_TO_FRAME = 1605; // audio dilanjutkan dari frame ini (00:53,50) = startFrom segmen B
export const AUDIO_A = { from: 0, durationInFrames: 1555, startFrom: 0 }; // timeline 0..1555 ← audio 0..1555
export const AUDIO_B = { from: 1555, durationInFrames: 1475, startFrom: 1605 }; // timeline 1555..3030 ← audio 1605..3080
/** Berkas audio sumber minimal sepanjang ini agar segmen B tidak kehabisan suara (3.080 frame = 102,67 dtk). */
export const AUDIO_SOURCE_MIN_FRAMES = AUDIO_B.startFrom + AUDIO_B.durationInFrames;
export const AUDIO_CUT_FROM_SEC = AUDIO_CUT_FROM_FRAME / FPS;
export const AUDIO_CUT_TO_SEC = AUDIO_CUT_TO_FRAME / FPS;

/**
 * Jendela bicara [dari, sampai) dalam frame: kapan mulut tiap tokoh bergerak (siklus TALK di toon.ts, dengan jeda alami).
 * PERKIRAAN dari blueprint, BELUM disetel ke voice-over asli: setelah vo_acok.mp3 tersedia, geser angka-angka ini
 * agar sejajar dengan kalimat yang diucapkan (ingat: timeline setelah frame 1555 memakai audio mulai 1605).
 */
export const BICARA = {
  penjual: [[440, 600]],
  acoRengek: [[560, 715]],
  acoTanya: [[1790, 1960]],
  ayah: [[2000, 2250], [2420, 2600]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;
const speaking = (w: readonly (readonly [number, number])[], f: number): boolean => w.some(([a, b]) => f >= a && f < b);

// ════════════════════════ tipe ════════════════════════
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type PoseBase = Omit<Pose, "who" | "view" | "flip">;
export type ActorState = {
  id: string;
  who: Pose["who"];
  pos: V3; // telapak kaki; kartu duduk Aco' sudah diangkat seatLiftM
  yaw: number; // arah hadap di bidang x-z (rad): 0 = +x, +π/2 = +z (menghadap jalan/kamera di trotoar)
  mode: "card" | "reflection" | "hidden"; // reflection = siluet pantulan di kaca (SOFT_FS, INK, a 0,35)
  pose: PoseBase;
  talk?: TalkKind; // bila ada, mulut berganti mengikuti TALK
};
export type PropState = { id: string; pos: V3; visible: boolean };
export type Shot = {
  id: string;
  segment: number;
  label: string;
  moves: string; // jenis gerak dari blueprint
  from: number;
  to: number; // eksklusif
  scene: LocationId;
  preset: PresetName; // dasar; cahaya sebenarnya lewat lightAt(id, preset, frame)
  /** derajat yang DITAMBAHKAN ke sunAz preset (preset tidak diubah). Matahari tetap dibekukan per shot, relatif arah kamera awal shot. */
  sunTurn?: number;
  cam: (f: number) => Cam;
  dof: (f: number) => number; // px pada tinggi 1920; 0 = tajam
  focus: (f: number) => V3 | string | null; // titik dunia atau id aktor
  actors: (f: number) => ActorState[];
  props: (f: number) => PropState[];
};
export type Dissolve = { from: number; to: number; out: string; in: string };

// ════════════════════════ pembantu ════════════════════════
const D2R = Math.PI / 180;
const ramp = (f: number, a: number, b: number): number => clamp((f - a) / (b - a));
const sm = (f: number, a: number, b: number): number => smooth(ramp(f, a, b));
const lerpYaw = (a: number, b: number, t: number): number => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
const walkPhase = (dist: number, stride: number): number => (((dist / stride) % 1) + 1) % 1;
const cam = (pos: V3, look: V3, fov: number, roll = 0): Cam => ({ pos, look, fov, roll });
// out: melambat di ujung tapi tidak mati total (pangkat 2,2), supaya frame terakhir tetap bergerak
const EASE = { lin: (t: number) => t, out: (t: number) => 1 - (1 - t) ** 2.2, inout: smooth };
/** Geser kamera lurus dari a ke b. extrap = lanjutkan linear di luar rentang (untuk frame dissolve di tetangga shot). */
function dolly(a: Cam, b: Cam, from: number, to: number, ease: keyof typeof EASE = "lin", extrap = false) {
  return (f: number): Cam => {
    const raw = (f - from) / (to - from);
    const k = extrap ? Math.max(-0.3, Math.min(1.3, raw)) : EASE[ease](clamp(raw));
    return { pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll, b.roll, k) };
  };
}
const none = (): null => null;
const noDof = (): number => 0;
const noProps = (): PropState[] => [];

// ════════════════════════ Lokasi 1: trotoar toko sepatu ════════════════════════
const YAW_GLASS = -Math.PI / 2 + 0.26; // menghadap kaca, sedikit miring ke arah +x
const YAW_S04 = Math.atan2(0.5, -0.87); // menghadap Ayah (kiri) dan sedikit ke jalan, sehingga wajahnya terlihat dari kamera di sisi kanan
const YAW_DOOR = Math.atan2(-1.3, 3.2); // Ayah menghadap pintu toko
const BRAKE_FRAME = 150;
const ACO_WALK_SPEED = 0.033; // m/frame (≈1,0 m/dtk)
const ACO_STOP_X = SHOP.acoGlass[0];
const EMAS_RIM = PRESETS.emas.rim;

function acoTrotoar(f: number): ActorState {
  const g = SHOP.acoGlass;
  const s = SHOP.acoSpot;
  const mk = (pos: V3, yaw: number, pose: PoseBase, extra: Partial<ActorState> = {}): ActorState => ({ id: "aco", who: "aco", pos, yaw, mode: "card", pose, ...extra });
  if (f < BRAKE_FRAME) {
    const x = ACO_STOP_X - ACO_WALK_SPEED * (BRAKE_FRAME - f);
    return mk([x, 0, 0.9], 0, { action: "jalan", face: "netral", phase: walkPhase(x, 0.8) }, { mode: f < 120 ? "reflection" : "card" });
  }
  if (f < 190) {
    const t = sm(f, BRAKE_FRAME, 190);
    const brake: PoseBase = f < 165 ? { action: "berdiri", lean: 9, face: "kaget" } : { action: "berdiri", gesture: "tempel_kaca", face: "kaget", rim: EMAS_RIM };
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
    const pose: PoseBase = { action: "berdiri", gesture: ["tarik_baju", "tunjuk"], face: "fokus" };
    return mk([s[0], 0, s[2]], YAW_S04, pose, speaking(BICARA.acoRengek, f) ? { talk: "acoRengek" } : {});
  }
  if (f < 905) {
    const sad: PoseBase = f < 800 ? { action: "berdiri", face: "tenang" } : { action: "berdiri", face: "menyesal", slump: 0.6 * sm(f, 800, 830) };
    return mk([s[0], 0, s[2]], f < 880 ? Math.PI / 2 : lerpYaw(Math.PI / 2, 0, sm(f, 880, 905)), sad);
  }
  const x = s[0] + 0.028 * (f - 905);
  return mk([x, 0, s[2]], 0, { action: "jalan", face: "menyesal", slump: 0.7, phase: walkPhase(x, 0.8) });
}

function ayahTrotoar(f: number): ActorState {
  const a = SHOP.ayahSpot;
  const mk = (pos: V3, yaw: number, pose: PoseBase): ActorState => ({ id: "ayah", who: "ayah", pos, yaw, mode: "card", pose });
  if (f < 300) {
    const x = Math.max(-9, a[0] - 0.04 * (300 - f));
    return mk([x, 0, a[2]], 0, { action: f < 296 ? "jalan" : "berdiri", face: "tenang", phase: walkPhase(x, 1.1) });
  }
  if (f < 570) return mk([a[0], 0, a[2]], lerpYaw(0, YAW_DOOR, sm(f, 300, 312)), { action: "berdiri", face: "tenang" });
  if (f < 720) return mk([a[0], 0, a[2]], lerpYaw(YAW_DOOR, 0, sm(f, 570, 582)), { action: "berdiri", face: "tenang", look: 0.5 });
  if (f < 860) {
    const pose: PoseBase =
      f < 800 ? { action: "berdiri", face: "tenang", look: -0.9 } : f < 850 ? { action: "berdiri", face: "tenang", gesture: "usap_kepala" } : { action: "berdiri", face: "tenang" };
    return mk([a[0], 0, a[2]], Math.PI / 2, pose);
  }
  if (f < 880) {
    // geleng pelan: kepala miring + lirikan bolak-balik
    const w = Math.sin((f - 860) * 0.5);
    return mk([a[0], 0, a[2]], lerpYaw(Math.PI / 2, 0, sm(f, 868, 880)), { action: "berdiri", face: "tenang", tilt: 5 * w, look: 0.6 * w });
  }
  const x = a[0] + 0.035 * (f - 880);
  return mk([x, 0, a[2]], 0, { action: "jalan", face: "tenang", phase: walkPhase(x, 1.1) });
}

function penjualTrotoar(f: number): ActorState {
  const door = SHOP.doorSpot;
  const out = SHOP.penjualOut;
  const mk = (pos: V3, yaw: number, pose: PoseBase, extra: Partial<ActorState> = {}): ActorState => ({ id: "penjual", who: "penjual", pos, yaw, mode: "card", pose, ...extra });
  const yawOut = Math.atan2(out[2] - door[2], out[0] - door[0]);
  if (f < 340 || f >= 690) return mk(door, yawOut, { action: "berdiri", face: "senyum" }, { mode: "hidden" });
  if (f < 440) {
    const t = sm(f, 340, 440);
    return mk([lerp(door[0], out[0], t), 0, lerp(door[2], out[2], t)], yawOut, { action: "jalan", face: "senyum", phase: walkPhase((f - 340) * 0.025, 0.95) });
  }
  if (f < 600) {
    // membujuk: condong ramah, telapak terbuka ke etalase, wajah bergantian yakin/senyum tiap 24 frame
    const face = Math.floor((f - 440) / 24) % 2 === 0 ? "yakin" : "senyum";
    return mk(out, yawOut, { action: "berdiri", lean: 10, gesture: "tangan_terbuka", face }, speaking(BICARA.penjual, f) ? { talk: "penjual" } : {});
  }
  const t = sm(f, 600, 680);
  return mk([lerp(out[0], door[0], t), 0, lerp(out[2], door[2], t)], lerpYaw(yawOut, yawOut + Math.PI, sm(f, 600, 612)), { action: "jalan", face: "senyum", phase: walkPhase((f - 600) * 0.02, 0.95) });
}

// ════════════════════════ Lokasi 2: jalan pulang (kerangka lokal; lorong sepanjang x, z = 0) ════════════════════════
const KICK = { pauseFrom: 1075, kickFrom: 1086, kickTo: 1098, resume: 1105 };
const acoJalanX = (f: number): number => 2 + 0.03 * (Math.min(f, KICK.pauseFrom) - 960) + 0.03 * Math.max(0, f - KICK.resume);
function acoJalan(f: number): ActorState {
  const x = acoJalanX(f);
  const base = { id: "aco", who: "aco" as const, mode: "card" as const, pos: [x, 0, 0] as V3, yaw: 0 };
  if (f >= KICK.pauseFrom && f < KICK.resume) {
    const pose: PoseBase =
      f >= KICK.kickFrom && f < KICK.kickTo
        ? { action: "berdiri", gesture: ["saku", "tendang"], slump: 0.6, face: "kesal" }
        : { action: "berdiri", gesture: "saku", slump: 0.8, face: "kesal" };
    return { ...base, pose };
  }
  return { ...base, pose: { action: "jalan", gesture: "saku", slump: 0.8, face: "kesal", phase: walkPhase(x, 0.8) } };
}
function ayahJalan(f: number): ActorState {
  const x = 3.3 + 0.033 * (f - 960);
  return { id: "ayah", who: "ayah", pos: [x, 0, 0.15], yaw: 0, mode: "card", pose: { action: "jalan", face: "tenang", phase: walkPhase(x, 1.1) } };
}
function kerikil(f: number): PropState {
  const start: V3 = [acoJalanX(KICK.kickFrom) + 0.62, 0.03, 0.05];
  if (f < 1092) return { id: "kerikil", pos: start, visible: true };
  const t = clamp((f - 1092) / 38);
  return { id: "kerikil", pos: [start[0] + 3.2 * t, 0.03 + 0.45 * 4 * t * (1 - t), start[2] + 0.12 * t], visible: true };
}

// ════════════════════════ Lokasi 3: ruang tamu hangat ════════════════════════
function acoRuang(f: number): ActorState {
  const seat = ROOM.acoSeat;
  const pos: V3 = [seat[0], seatLiftM("aco"), seat[2]];
  const mk = (yaw: number, pose: PoseBase, extra: Partial<ActorState> = {}): ActorState => ({ id: "aco", who: "aco", pos, yaw, mode: f < 1530 ? "hidden" : "card", pose, ...extra });
  const yawFace = Math.PI / 2;
  const yawWatchAyah = Math.atan2(ROOM.ayahAtTable[2] - seat[2], ROOM.ayahAtTable[0] - seat[0]);
  const yawAyahSeat = 2.2; // menoleh ke Ayah di sisi kirinya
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
function ayahRuang(f: number): ActorState {
  const d = ROOM.ayahDoor;
  const t0 = ROOM.ayahAtTable;
  const seat = ROOM.ayahSeat;
  const mk = (pos: V3, yaw: number, pose: PoseBase, extra: Partial<ActorState> = {}): ActorState => ({ id: "ayah", who: "ayah", pos, yaw, mode: f < 1530 ? "hidden" : "card", pose, ...extra });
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
function kotakMeja(f: number): PropState {
  return { id: "kotak", pos: ROOM.boxOnTable, visible: (f >= 1622 && f < 2600) || f >= 2820 };
}

// ════════════════════════ kamera per shot ════════════════════════
const A_AYAH = SHOP.ayahSpot;
const DIR_DOOR: [number, number] = (() => {
  const dx = SHOP.doorSpot[0] - A_AYAH[0];
  const dz = SHOP.doorSpot[2] + 0.3 - A_AYAH[2];
  const l = Math.hypot(dx, dz);
  return [dx / l, dz / l];
})();
/** Kamera di belakang bahu Ayah: mundur `back` m dari Ayah berlawanan arah pintu, geser `side` m ke kanan arah pandang. */
const ots = (back: number, side: number): V3 => [A_AYAH[0] - DIR_DOOR[0] * back + -DIR_DOOR[1] * side, 1.3, A_AYAH[2] - DIR_DOOR[1] * back + DIR_DOOR[0] * side];

const stickerPt: V3 = [SHOP.stickers[0].x, SHOP.stickers[0].y, 0];

// S02: sudut menyamping depan di sisi kaca etalase (+x): terlihat kaca + stiker + sepatu pajangan sekaligus profil wajah Aco' menghadap etalase
function cS02a(f: number): Cam {
  const t = sm(f, 120, 200);
  const ax = acoTrotoar(f).pos[0];
  return cam(
    [lerp(3.05, 2.95, t), lerp(0.45, 0.7, t), lerp(1.5, 0.95, t)],
    [lerp(Math.min(ax + 0.2, 0.72), 0.72, t), lerp(0.55, 0.9, t), lerp(0.55, -0.04, t)],
    lerp(40, 46, t),
  );
}
function cS02b(f: number): Cam {
  const t = sm(f, 200, 300);
  const faceY = headCenterM("aco");
  return cam(
    [lerp(2.95, 2.85, t), lerp(0.7, 1.02, t), lerp(0.95, 0.65, t)],
    [lerp(0.72, 0.7, t), lerp(0.9, faceY, t), lerp(-0.04, -0.08, t)],
    lerp(46, 45, t),
  );
}

// S06: tracking samping mengikuti Aco' (lag halus); dolly mundur pelan agar kamera tidak pernah diam
const smoothAcoX = (f: number): number => {
  let s = 0;
  for (let i = 0; i < 20; i++) s += acoJalanX(f - i);
  return s / 20 + 0.2;
};
function cS06(f: number, ext = false): Cam {
  const t = ext ? (f - 960) / 390 : ramp(f, 960, 1350);
  const x = smoothAcoX(f);
  const z = lerp(3.0, 3.4, t);
  return cam([x, 0.5, z], [x, 0.5 + z * Math.tan(6 * D2R), 0], 38);
}

const SEAT_Y_FACE = (who: "aco" | "ayah"): number => headCenterM(who, true);
const faceAco = SEAT_Y_FACE("aco");
const faceAyah = SEAT_Y_FACE("ayah");
const AS = ROOM.acoSeat;
const YS = ROOM.ayahSeat;

// ════════════════════════ tabel shot ════════════════════════
const trotoarActors = (f: number): ActorState[] => [acoTrotoar(f), ayahTrotoar(f), penjualTrotoar(f)];

export const SHOTS: Shot[] = [
  {
    id: "S01", segment: 1, label: "ECU stiker merah, push-out cepat ke sepatu etalase", moves: "extreme close-up → fast push-out",
    from: 0, to: 120, scene: "trotoar", preset: "emas",
    cam: dolly(cam([0.8, 1.2, 0.6], [0.8, 1.2, 0], 28), cam([0.4, 1.25, 4.4], [0.4, 1.15, 0], 46), 0, 120, "out"),
    dof: (f) => 12 * (1 - sm(f, 70, 110) * 0.4),
    focus: (f) => lerp3(stickerPt, SHOP.heroShoe, sm(f, 30, 90)),
    actors: trotoarActors,
    props: noProps,
  },
  {
    id: "S02a", segment: 2, label: "Low-angle menyamping: kaki berhenti mendadak", moves: "low-angle samping",
    from: 120, to: 200, scene: "trotoar", preset: "emas",
    cam: cS02a, dof: noDof, focus: none, actors: trotoarActors, props: noProps,
  },
  {
    id: "S02b", segment: 2, label: "Tilt-up + push-in orbit ke wajah Aco' (telapak di kaca)", moves: "tilt-up + push-in",
    from: 200, to: 300, scene: "trotoar", preset: "emas",
    cam: cS02b, dof: (f) => 14 * sm(f, 215, 290), focus: () => "aco", actors: trotoarActors, props: noProps,
  },
  {
    id: "S03", segment: 3, label: "Over-the-shoulder dari belakang bahu Ayah ke pintu toko", moves: "over-the-shoulder, slow push-in",
    from: 300, to: 570, scene: "trotoar", preset: "emas",
    cam: dolly(cam(ots(2.5, 0.45), [3.1, 1.15, 0.35], 40), cam(ots(2.1, 0.45), [2.6, 1.2, 0.55], 34), 300, 570),
    dof: noDof, focus: none, actors: trotoarActors, props: noProps,
  },
  {
    id: "S04", segment: 4, label: "MCU tangan & wajah Aco' mendongak, merengek", moves: "medium close-up, push-in halus",
    from: 570, to: 720, scene: "trotoar", preset: "emas",
    cam: dolly(cam([0.9, 1.0, 3.9], [-0.5, 1.1, 1.3], 28), cam([0.55, 1.0, 3.5], [-0.45, 1.1, 1.3], 24), 570, 720),
    dof: (f) => 12 * sm(f, 575, 610), focus: () => "aco", actors: trotoarActors, props: noProps,
  },
  {
    id: "S05", segment: 5, label: "Two-shot sejajar, dolly-out; Ayah usap kepala, menggeleng, berbalik pulang", moves: "medium two-shot, dolly-out",
    from: 720, to: 960, scene: "trotoar", preset: "emas",
    cam: dolly(cam([-0.5, 1.05, 4.9], [-0.5, 1.0, 1.3], 34), cam([0.1, 1.1, 6.4], [0.2, 1.0, 1.3], 34), 720, 960, "lin", true),
    dof: noDof, focus: none, actors: trotoarActors, props: noProps,
  },
  {
    id: "S06", segment: 6, label: "Low-angle tracking samping, Aco' tertinggal sambil menendang kerikil", moves: "low-angle tracking samping kiri → kanan",
    from: 960, to: 1350, scene: "jalan", preset: "kabut",
    cam: (f) => cS06(f, true), dof: noDof, focus: none,
    actors: (f) => [acoJalan(f), ayahJalan(f)], props: (f) => [kerikil(f)],
  },
  {
    id: "S07a", segment: 7, label: "Push-in pelan ke jendela rumah yang menyala", moves: "push-in menembus ruang transisi",
    from: 1350, to: 1440, scene: "jalan", preset: "kabut",
    cam: dolly(cam([20, 1.4, 0.6], [34, 1.5, 0.2], 40), cam([24.4, 1.4, 0.55], [34, 1.5, 0.2], 36), 1350, 1440, "lin", true),
    dof: noDof, focus: none, actors: () => [], props: noProps,
  },
  {
    id: "S07c", segment: 7, label: "Pull-back membuka ruang tamu kosong", moves: "camera mundur membuka ruang baru",
    from: 1440, to: 1530, scene: "ruang", preset: "lembut",
    cam: dolly(cam([-1.0, 1.3, -0.1], [-1.4, 1.4, -3.0], 44), cam([-0.9, 1.25, 2.6], [-1.2, 0.95, -2.8], 38), 1440, 1530, "lin", true),
    dof: noDof, focus: none, actors: () => [], props: noProps,
  },
  {
    id: "S08", segment: 8, label: "Medium sudut meja tamu: Ayah masuk membawa kotak, Aco' menegak kaget", moves: "medium shot, push-in lembut",
    from: 1530, to: 1740, scene: "ruang", preset: "lembut",
    cam: dolly(cam([-0.45, 0.98, 1.75], [0.58, 0.76, -1.4], 38), cam([-0.18, 0.96, 1.15], [0.62, 0.78, -1.6], 34), 1530, 1740),
    dof: noDof, focus: none, actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S09", segment: 9, label: "Three-quarter CU Aco' bertanya, kotak buram di latar depan", moves: "three-quarter close-up, slow push-in",
    from: 1740, to: 1980, scene: "ruang", preset: "lembut",
    cam: dolly(cam([1.15, 0.78, 1.0], [AS[0], faceAco - 0.06, AS[2]], 27), cam([1.05, 0.78, 0.65], [AS[0], faceAco - 0.06, AS[2]], 25), 1740, 1980),
    dof: (f) => 14 * sm(f, 1745, 1780), focus: () => "aco", actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S10a", segment: 10, label: "MCU Ayah menasihati, tangan di bahu Aco'", moves: "medium close-up stabil, push-in sangat halus",
    from: 1980, to: 2250, scene: "ruang", preset: "lembut",
    cam: dolly(cam([0.48, 1.02, 1.55], [0.5, 0.86, YS[2]], 32), cam([0.48, 1.02, 1.25], [0.5, 0.86, YS[2]], 30), 1980, 2250),
    dof: noDof, focus: none, actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S10b", segment: 10, label: "Reaksi Aco' mendengar, mulut tertutup", moves: "potong ke reaksi, hold dengan creep",
    from: 2250, to: 2400, scene: "ruang", preset: "lembut",
    cam: dolly(cam([0.7, 0.9, 0.7], [AS[0], faceAco, AS[2]], 22), cam([0.68, 0.9, 0.6], [AS[0], faceAco, AS[2]], 22), 2250, 2400),
    dof: (f) => 12 * sm(f, 2252, 2280), focus: () => "aco", actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S10c", segment: 10, label: "Kembali ke Ayah, melanjutkan nasihat", moves: "kembali ke MCU Ayah, push-in sangat halus",
    from: 2400, to: 2610, scene: "ruang", preset: "lembut",
    cam: dolly(cam([0.48, 1.02, 1.28], [0.5, 0.86, YS[2]], 30), cam([0.48, 1.02, 1.1], [0.5, 0.86, YS[2]], 29), 2400, 2610),
    dof: noDof, focus: none, actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S11", segment: 11, label: "CU lembut Aco' memeluk kotak, mengangguk", moves: "close-up lembut, push-in perlahan",
    from: 2610, to: 2820, scene: "ruang", preset: "lembut",
    cam: dolly(cam([0.7, 0.9, 1.2], [AS[0], faceAco, AS[2]], 20), cam([0.7, 0.9, 0.8], [AS[0], faceAco, AS[2]], 18), 2610, 2820),
    dof: (f) => 14 * sm(f, 2612, 2650), focus: () => "aco", actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
  {
    id: "S12", segment: 12, label: "Two-shot, pull-back perlahan, hold di frame akhir", moves: "medium two-shot, pull-back, hold",
    from: 2820, to: 3030, scene: "ruang", preset: "emas",
    cam: (f) => {
      const c = dolly(cam([0.5, 1.1, 1.6], [0.5, 0.85, YS[2]], 36), cam([0.9, 1.3, 3.0], [0.5, 0.85, YS[2]], 38), 2820, 2985)(f);
      // 45 frame terakhir: hold hidup, creep 0,4 mm/frame supaya kamera tidak pernah diam (aturan cek.mjs)
      const k = Math.max(0, f - 2985);
      return { ...c, pos: [c.pos[0], c.pos[1], c.pos[2] + k * 0.0004] };
    },
    dof: noDof, focus: none, actors: (f) => [acoRuang(f), ayahRuang(f)], props: (f) => [kotakMeja(f)],
  },
];

// Putaran matahari per shot: trotoar disinari sore dari samping (blueprint S02–S03); ruang tamu disinari dari belakang
// kamera agar dinding dan wajah hangat, bukan membelakangi matahari. Jalan pulang tetap backlight (kabut senja).
const SUN_TURN: Record<string, number> = {
  S01: 80, S02a: 80, S02b: 80, S03: 80, S04: 80, S05: 80,
  S07c: 100, S08: 100, S09: 100, S10a: 100, S10b: 100, S10c: 100, S11: 100, S12: 100,
};
for (const s of SHOTS) s.sunTurn = SUN_TURN[s.id] ?? 0;

/** Cross-dissolve 15 frame hanya pada pergantian tempat/waktu; shot `out` dan `in` dirender bersamaan (kamera diekstrapolasi linear). */
export const DISSOLVES: Dissolve[] = [
  { from: 953, to: 968, out: "S05", in: "S06" },
  { from: 1433, to: 1448, out: "S07a", in: "S07c" },
];

export const shotAt = (f: number): Shot => SHOTS.find((s) => f >= s.from && f < s.to) ?? SHOTS[SHOTS.length - 1];

// ════════════════════════ tampak kartu dari posisi kamera ════════════════════════
const norm2 = (x: number, z: number): [number, number] => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};

/** Pusat kepala di dunia (m). headCenterM(who, true) sudah memuat angkat kursi, jadi tidak ditambah pos.y lagi saat duduk. */
export function headWorld(a: ActorState): V3 {
  const seated = a.pose.action === "duduk_kursi";
  return [a.pos[0], seated ? headCenterM(a.who, true) : a.pos[1] + headCenterM(a.who, false), a.pos[2]];
}

/** Cermin ke seberang kaca (z → -z) untuk siluet pantulan. */
export const mirrored = (a: ActorState): ActorState => ({ ...a, pos: [a.pos[0], a.pos[1], -a.pos[2]], yaw: -a.yaw });

/**
 * Pilih tampak kartu (depan/serong/samping/belakang) dan flip dari arah hadap tokoh terhadap kamera;
 * mulut bicara dari TALK bila tokoh sedang berbicara. Kartu selalu billboard menghadap kamera.
 */
export function resolvePose(a: ActorState, c: Cam, f: number): Pose {
  const fwd = norm2(c.look[0] - c.pos[0], c.look[2] - c.pos[2]);
  const right: [number, number] = [-fwd[1], fwd[0]];
  const toCam = norm2(c.pos[0] - a.pos[0], c.pos[2] - a.pos[2]);
  const face: [number, number] = [Math.cos(a.yaw), Math.sin(a.yaw)];
  const ang = Math.acos(clamp(face[0] * toCam[0] + face[1] * toCam[1], -1, 1)) / D2R;
  const view: Pose["view"] = ang < 28 ? "depan" : ang < 66 ? "serong" : ang < 128 ? "samping" : "belakang";
  const flip = (view === "serong" || view === "samping") && face[0] * right[0] + face[1] * right[1] < 0;
  const mouth = a.talk ? talkMouth(a.talk, f) : a.pose.mouth;
  return { ...a.pose, who: a.who, view, flip, ...(mouth ? { mouth } : {}) };
}
