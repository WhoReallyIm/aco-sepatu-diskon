// Menyambung potongan video (render --muted) lalu memasang audio dengan titik potong 00:52–00:53, memakai konstanta
// AUDIO_* di shots.ts (sumber kebenaran yang sama dengan komposisi Remotion).
// Pakai: node scripts/gabung.mjs <folder-potongan> <audio.mp3> <keluaran.mp4>
// Nama potongan: chunk-<from>-<to>.mp4 (inklusif). Butuh ffmpeg + ffprobe lengkap di PATH.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { load } from "./shim.mjs";

const [dir, audio, out] = process.argv.slice(2);
if (!dir || !audio || !out) {
  console.error("Pakai: node scripts/gabung.mjs <folder-potongan> <audio.mp3> <keluaran.mp4>");
  process.exit(2);
}
const E = await load("scripts/entry.ts", "out/entry.mjs");
const run = (bin, args) => execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const chunks = fs
  .readdirSync(dir)
  .map((f) => /^chunk-(\d+)-(\d+)\.mp4$/.exec(f))
  .filter(Boolean)
  .map((m) => ({ file: path.resolve(dir, m[0]), from: +m[1], to: +m[2] }))
  .sort((a, b) => a.from - b.from);
if (!chunks.length) throw new Error(`tidak ada chunk-*.mp4 di ${dir}`);
let expect = 0;
for (const c of chunks) {
  if (c.from !== expect) throw new Error(`potongan tidak menyambung: diharapkan mulai ${expect}, ada ${c.from}`);
  expect = c.to + 1;
}
if (expect !== E.TOTAL_FRAMES) throw new Error(`potongan berakhir di frame ${expect - 1}, harusnya ${E.TOTAL_FRAMES - 1}`);

fs.mkdirSync("out", { recursive: true });
const list = "out/daftar_potongan.txt";
fs.writeFileSync(list, chunks.map((c) => `file '${c.file.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
const joined = "out/video_gabungan.mp4";
run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", joined]);

// audio: segmen A lalu segmen B, persis seperti <AcokAudio /> (lihat shots.ts)
const A0 = E.AUDIO_A.startFrom / E.FPS;
const A1 = (E.AUDIO_A.startFrom + E.AUDIO_A.durationInFrames) / E.FPS;
const B0 = E.AUDIO_B.startFrom / E.FPS;
const B1 = (E.AUDIO_B.startFrom + E.AUDIO_B.durationInFrames) / E.FPS;
const filter = `[1:a]atrim=start=${A0}:end=${A1},asetpts=PTS-STARTPTS[a0];[1:a]atrim=start=${B0}:end=${B1},asetpts=PTS-STARTPTS[a1];[a0][a1]concat=n=2:v=0:a=1[a]`;
run("ffmpeg", ["-y", "-loglevel", "error", "-i", joined, "-i", audio, "-filter_complex", filter, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(E.TOTAL_FRAMES / E.FPS), "-movflags", "+faststart", out]);

const probe = JSON.parse(run("ffprobe", ["-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames,r_frame_rate,width,height", "-show_entries", "format=duration", "-of", "json", out]));
const frames = +probe.streams[0].nb_read_frames;
console.log(`keluaran ${out}: ${probe.streams[0].width}x${probe.streams[0].height}, ${frames} frame, ${(+probe.format.duration).toFixed(3)} dtk`);
console.log(`audio: ${A0.toFixed(3)}–${A1.toFixed(3)} dtk + ${B0.toFixed(3)}–${B1.toFixed(3)} dtk (dilewati ${(B0 - A1).toFixed(3)} dtk)`);
if (frames !== E.TOTAL_FRAMES) {
  console.error(`GAGAL: ${frames} frame, harusnya ${E.TOTAL_FRAMES}`);
  process.exit(1);
}
