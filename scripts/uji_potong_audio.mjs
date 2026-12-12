// Bukti empiris titik potong audio, murni Node. Audio uji bernada penanda: 440 Hz sepanjang waktu; 1000 Hz hanya di jendela
// bocor (AUDIO_CUT_FROM..AUDIO_CUT_TO, 00:51,83–00:53,50); 2000 Hz di 0,5 dtk tepat sesudah jendela. Rentang yang melintasi
// frame 1555 dirender lewat Remotion, audio keluarannya didekode, lalu kekuatan tiap nada diukur (Goertzel):
// 1000 Hz TIDAK boleh terdengar, 2000 Hz harus mulai tepat di titik potong.
// Pakai: node scripts/uji_potong_audio.mjs [path-chromium]   (tanpa argumen, Remotion memakai browsernya sendiri)
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { load } from "./shim.mjs";
import { SR, dB, markerSamples, readWav, writeWav } from "./audio_lib.mjs";

const E = await load("scripts/entry.ts", "out/entry.mjs");
const bin = "node_modules/.bin/remotion";
const mp3 = "public/audio/vo_acok.mp3";
const bak = mp3 + ".bak-uji";
const browser = process.argv[2] ? ["--browser-executable=" + process.argv[2], "--chrome-mode=headless-shell"] : [];
const a = E.AUDIO_CUT_FROM_SEC;
const b = E.AUDIO_CUT_TO_SEC;

if (fs.existsSync(mp3)) fs.copyFileSync(mp3, bak);
try {
  const s = markerSamples(105, a, b);
  writeWav("out/uji_marker.wav", s);
  execFileSync(bin, ["ffmpeg", "-y", "-loglevel", "error", "-i", "out/uji_marker.wav", "-q:a", "2", mp3]);
  const f0 = 1530, f1 = 1640, out = "out/uji_potong.mp4";
  const r = spawnSync(bin, ["render", "AcoSepatuDiskon", out, `--frames=${f0}-${f1}`, "--scale=0.25", "--concurrency=1", ...browser], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("render gagal:\n" + (r.stderr || r.stdout).slice(-800));
  execFileSync(bin, ["ffmpeg", "-y", "-loglevel", "error", "-i", out, "-vn", "-ac", "1", "-ar", String(SR), "-f", "wav", "out/uji_potong.wav"]);
  const o = readWav("out/uji_potong.wav");
  const cutAt = (E.AUDIO_CUT_FROM_FRAME - f0) / E.FPS, total = Math.min(o.length / SR, (f1 - f0 + 1) / E.FPS);
  const rows = [
    ["440 Hz (isi biasa), sebelum potong", dB(o, 440, 0.1, cutAt - 0.1), (v) => v > -20],
    ["440 Hz (isi biasa), sesudah potong", dB(o, 440, cutAt + 0.6, total - 0.1), (v) => v > -20],
    ["1000 Hz (bagian bocor) sepanjang klip", Math.max(dB(o, 1000, 0.1, cutAt - 0.1), dB(o, 1000, cutAt + 0.05, total - 0.1)), (v) => v < -45],
    [`2000 Hz sebelum potong (0,1–${(cutAt - 0.1).toFixed(2)} dtk)`, dB(o, 2000, 0.1, cutAt - 0.1), (v) => v < -45],
    [`2000 Hz tepat sesudah potong (${(cutAt + 0.05).toFixed(2)}–${(cutAt + 0.45).toFixed(2)} dtk)`, dB(o, 2000, cutAt + 0.05, cutAt + 0.45), (v) => v > -20],
    [`2000 Hz sesudahnya (${(cutAt + 0.6).toFixed(2)}–${(total - 0.1).toFixed(2)} dtk)`, dB(o, 2000, cutAt + 0.6, total - 0.1), (v) => v < -45],
  ];
  console.log(`rentang frame ${f0}-${f1}; titik potong frame ${E.AUDIO_CUT_FROM_FRAME} = klip ${cutAt.toFixed(3)} dtk; klip ${total.toFixed(2)} dtk`);
  let bad = 0;
  for (const [name, v, ok] of rows) { const pass = ok(v); if (!pass) bad++; console.log(`${pass ? "OK   " : "GAGAL"} ${v.toFixed(1).padStart(7)} dB  ${name}`); }
  process.exitCode = bad ? 1 : 0;
} finally {
  if (fs.existsSync(bak)) { fs.copyFileSync(bak, mp3); fs.rmSync(bak); } else fs.rmSync(mp3, { force: true });
}
