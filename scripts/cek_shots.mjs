// Pemeriksa logika semua 3.030 frame (padanan cek.mjs untuk proyek ini). Gagal = exit 1.
import { load, renderCard } from "./shim.mjs";
const E = await load("scripts/entry.ts", "out/entry.mjs");
const fails = [], warns = [];
const fail = (m) => fails.push(m), warn = (m) => warns.push(m);
const D2R = Math.PI / 180;

// 1. liputan frame + dissolve
let cur = 0;
for (const s of E.SHOTS) { if (s.from !== cur) fail(`celah/tumpang tindih sebelum ${s.id}: ${cur} vs ${s.from}`); cur = s.to; }
if (cur !== E.TOTAL_FRAMES) fail(`shot berakhir di ${cur}, harusnya ${E.TOTAL_FRAMES}`);
const ids = new Set(E.SHOTS.map((s) => s.id));
for (const d of E.DISSOLVES) {
  if (!ids.has(d.out) || !ids.has(d.in)) fail(`dissolve ${d.out}→${d.in} merujuk shot yang tidak ada`);
  if (d.to - d.from !== 15) fail(`dissolve ${d.from}-${d.to} bukan 15 frame`);
  const o = E.SHOTS.find((s) => s.id === d.out), i = E.SHOTS.find((s) => s.id === d.in);
  if (o && i && o.to !== i.from) fail(`dissolve ${d.out}→${d.in}: shot tidak bersebelahan`);
  if (o && i && o.scene === i.scene) fail(`dissolve ${d.out}→${d.in} di lokasi yang sama (hanya untuk ganti tempat/waktu)`);
}
for (let k = 1; k < E.SHOTS.length; k++) {
  const a = E.SHOTS[k - 1], b = E.SHOTS[k];
  if (a.scene === b.scene) continue;
  if (!E.DISSOLVES.some((d) => d.out === a.id && d.in === b.id)) fail(`ganti lokasi ${a.id}→${b.id} tanpa dissolve`);
}

// 2. audio
const A = E.AUDIO_A, B = E.AUDIO_B;
if (A.durationInFrames + B.durationInFrames !== E.TOTAL_FRAMES) fail("durasi audio A+B != total frame");
if (B.from !== A.from + A.durationInFrames) fail("segmen B tidak menyambung segmen A");
if (A.startFrom + A.durationInFrames !== E.AUDIO_CUT_FROM_FRAME) fail("akhir audio A != titik potong");
if (B.startFrom !== E.AUDIO_CUT_TO_FRAME) fail("startFrom B != AUDIO_CUT_TO_FRAME");
const gapSec = (E.AUDIO_CUT_TO_FRAME - E.AUDIO_CUT_FROM_FRAME) / E.FPS;
console.log(`audio: A 0..${E.AUDIO_CUT_FROM_SEC.toFixed(2)}s, B dari ${E.AUDIO_CUT_TO_SEC.toFixed(2)}s, bagian dilewati ${gapSec.toFixed(2)}s, sumber minimal ${E.AUDIO_SOURCE_MIN_FRAMES} frame = ${(E.AUDIO_SOURCE_MIN_FRAMES / E.FPS).toFixed(2)}s`);

// 3. tinggi tokoh di dunia, diukur dari piksel kartu
function topPx(who) {
  const cv = renderCard(E, { who, view: "depan", action: "berdiri", face: "tenang" });
  const d = cv.getContext("2d").getImageData(0, 0, 600, 1000).data;
  for (let y = 0; y < 1000; y++) for (let x = 0; x < 600; x++) if (d[(y * 600 + x) * 4 + 3] > 40) return y;
  return -1;
}
const H = {};
for (const w of ["aco", "ayah", "penjual"]) { const y0 = topPx(w); H[w] = (E.SOLE_Y - y0) * E.WORLD_M_PER_PX; }
if (Math.abs((E.SOLE_Y - topPx("ayah")) - E.AYAH_STAND_PX) > 1) fail(`AYAH_STAND_PX=${E.AYAH_STAND_PX} tapi terukur ${E.SOLE_Y - topPx("ayah")}`);
const ratio = H.aco / H.ayah;
console.log(`tinggi di dunia: Ayah ${H.ayah.toFixed(3)} m, Aco' ${H.aco.toFixed(3)} m (rasio ${ratio.toFixed(3)}), Penjual ${H.penjual.toFixed(3)} m, kartu ${E.CARD_WORLD.w.toFixed(3)}x${E.CARD_WORLD.h.toFixed(3)} m`);
if (Math.abs(H.ayah - 1.7) > 0.012) fail(`Ayah ${H.ayah.toFixed(3)} m != 1,70`);
if (Math.abs(H.aco - 1.29) > 0.03) fail(`Aco' ${H.aco.toFixed(3)} m != 1,29`);
if (Math.abs(ratio - 0.76) > 0.012) fail(`rasio Aco'/Ayah ${ratio.toFixed(3)} != 0,76`);

// 4-7. per frame
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function basis(c) { const f = nrm(sub(c.look, c.pos)); const r = nrm(cross(f, [0, 1, 0])); const u = cross(r, f); return { f, r, u }; }
function proj(c, b, p) { const v = sub(p, c.pos); const z = dot(v, b.f); const t = Math.tan(c.fov * D2R / 2); return { z, x: dot(v, b.r) / (z * t * 9 / 16), y: dot(v, b.u) / (z * t) }; }
function distSeg(p, a, b) { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab))); return Math.hypot(...sub(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t])); }
const rows = [];
for (const s of E.SHOTS) {
  const r = { id: s.id, frames: s.to - s.from, minIn: Infinity, minAny: Infinity, who: "", pitch: 0, still: 0, maxStill: 0, faceTop: 1, faceBad: 0, nonfinite: false };
  let prev = null, run = 0, minMotion = Infinity;
  for (let f = s.from; f < s.to; f++) {
    const c = s.cam(f);
    const vals = [...c.pos, ...c.look, c.fov, c.roll];
    if (vals.some((v) => !Number.isFinite(v))) { r.nonfinite = true; continue; }
    const b = basis(c);
    r.pitch = Math.max(r.pitch, -Math.asin(b.f[1]) / D2R);
    if (prev) {
      const m = Math.max(Math.hypot(...sub(c.pos, prev.pos)), Math.hypot(...sub(c.look, prev.look)), Math.abs(c.fov - prev.fov) * 0.1);
      minMotion = Math.min(minMotion, m);
      run = m < 1e-4 ? run + 1 : 0; r.maxStill = Math.max(r.maxStill, run);
    }
    prev = c;
    for (const a of s.actors(f)) {
      if (a.mode !== "card") continue;
      const top = E.topM(a.who);
      const feet = [a.pos[0], a.pos[1], a.pos[2]], headTop = [a.pos[0], a.pos[1] + top, a.pos[2]];
      const dist = distSeg(c.pos, feet, headTop);
      const hc = E.headWorld(a);
      const pts = [feet, hc, headTop, [a.pos[0], a.pos[1] + top / 2, a.pos[2]]].map((p) => proj(c, b, p));
      const inFrame = pts.some((p) => p.z > 0.1 && Math.abs(p.x) <= 1.0 && Math.abs(p.y) <= 1.0);
      if (dist < r.minAny) r.minAny = dist;
      if (inFrame && dist < r.minIn) { r.minIn = dist; r.who = a.id; }
      const hp = proj(c, b, hc);
      const view = E.resolvePose(a, c, f).view;
      if (hp.z > 0.1 && Math.abs(hp.x) <= 1 && Math.abs(hp.y) <= 1 && view !== "belakang") {
        const top = (1 - hp.y) / 2; r.faceTop = Math.min(r.faceTop, top);
        if (top > 0.76) { r.faceBad++; }
      }
    }
  }
  r.minMotion = minMotion;
  rows.push(r);
  if (r.nonfinite) fail(`${s.id}: kamera NaN/Infinity`);
  if (r.maxStill >= 4) fail(`${s.id}: kamera diam ${r.maxStill + 1} frame berturut-turut`);
  if (r.pitch > 28) fail(`${s.id}: miring ke bawah ${r.pitch.toFixed(1)}° > 28°`);
  if (r.minIn < 2.0) fail(`${s.id}: lensa ${r.minIn.toFixed(2)} m dari ${r.who} (dalam frame) < 2,0 m`);
  if (r.minAny < 2.0) warn(`${s.id}: ada tokoh (luar frame) ${r.minAny.toFixed(2)} m dari lensa`);
  if (r.faceBad) fail(`${s.id}: wajah turun di bawah garis 76% pada ${r.faceBad} aktor-frame`);
}
// 8. S10b: Aco' mendengar, mulut tertutup
const closed = new Set(["datar", "tipis", "turun", "sedih", "lega", "mikir"]);
const s10b = E.SHOTS.find((s) => s.id === "S10b");
for (let f = s10b.from; f < s10b.to; f += 5) {
  const aco = s10b.actors(f).find((a) => a.id === "aco");
  const p = E.resolvePose(aco, s10b.cam(f), f);
  const m = p.mouth ?? E.MOUTHS[p.face];
  if (aco.talk || !closed.has(m)) { fail(`S10b f${f}: mulut Aco' terbuka (${m})`); break; }
}
// 9. urutan segmen 10: potong ke reaksi 2250–2400
const ten = E.SHOTS.filter((s) => s.segment === 10).map((s) => `${s.id}:${s.from}-${s.to}`).join("  ");
console.log("segmen 10 ->", ten);
const fmt = (n) => (Number.isFinite(n) ? n.toFixed(2) : "  -  ");
console.log("\nshot  frame  terdekat(dlm frame)  terdekat(semua)  miring  wajah-teratas  gerak-min/f");
for (const r of rows) console.log(`${r.id.padEnd(5)} ${String(r.frames).padStart(4)}  ${fmt(r.minIn).padStart(8)} m ${r.who.padEnd(7)}   ${fmt(r.minAny).padStart(8)} m   ${r.pitch.toFixed(1).padStart(5)}°   ${r.faceTop === 1 ? "   -  " : (r.faceTop * 100).toFixed(0).padStart(4) + "%"}      ${(r.minMotion * 1000).toFixed(2)} mm`);
console.log(`\nPERINGATAN (${warns.length}):`); warns.forEach((w) => console.log(" -", w));
console.log(`GAGAL (${fails.length}):`); fails.forEach((w) => console.log(" -", w));
process.exit(fails.length ? 1 : 0);
