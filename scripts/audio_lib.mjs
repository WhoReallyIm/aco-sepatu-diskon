// Pembantu uji audio murni Node: tulis/baca WAV 16-bit mono dan ukur kekuatan nada (Goertzel, jendela Hann).
import fs from "node:fs";

export const SR = 44100;

export function writeWav(file, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  fs.writeFileSync(file, buf);
}

export function readWav(file) {
  const buf = fs.readFileSync(file);
  let p = 12;
  while (p < buf.length - 8) {
    const id = buf.toString("ascii", p, p + 4);
    const sz = buf.readUInt32LE(p + 4);
    if (id === "data") {
      const n = Math.floor(Math.min(sz, buf.length - p - 8) / 2);
      const s = new Float32Array(n);
      for (let i = 0; i < n; i++) s[i] = buf.readInt16LE(p + 8 + i * 2) / 32767;
      return s;
    }
    p += 8 + sz;
  }
  throw new Error("WAV tanpa data");
}

/** Amplitudo nada hz pada [t0, t1) detik, dalam dB (0 dB = amplitudo 1). */
export function dB(s, hz, t0, t1) {
  const i0 = Math.floor(t0 * SR);
  const i1 = Math.min(s.length, Math.floor(t1 * SR));
  const w = (2 * Math.PI * hz) / SR;
  const c = 2 * Math.cos(w);
  let q1 = 0;
  let q2 = 0;
  for (let i = i0; i < i1; i++) {
    const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - i0)) / (i1 - i0));
    const q0 = s[i] * win + c * q1 - q2;
    q2 = q1;
    q1 = q0;
  }
  const mag = Math.sqrt(q1 * q1 + q2 * q2 - c * q1 * q2);
  return 20 * Math.log10(Math.max((4 * mag) / (i1 - i0), 1e-6));
}

/** Audio uji bernada penanda: 440 Hz sepanjang waktu; 1000 Hz di jendela bocor [a,b); 2000 Hz di 0,5 dtk sesudah b. */
export function markerSamples(seconds, a, b) {
  const N = SR * seconds;
  const s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    s[i] = 0.25 * Math.sin(2 * Math.PI * 440 * t) + (t >= a && t < b ? 0.25 * Math.sin(2 * Math.PI * 1000 * t) : 0) + (t >= b && t < b + 0.5 ? 0.25 * Math.sin(2 * Math.PI * 2000 * t) : 0);
  }
  return s;
}
