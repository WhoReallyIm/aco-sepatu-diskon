// Matematika kecil untuk mesin WebGL2 langsung (bukan three.js). Matriks kolom-utama (kolom pertama = elemen 0..3).
// Nama clamp, lerp, lerp3, smooth, V3 juga dipakai lights.ts dan shots.ts.
export type V3 = [number, number, number];
export type Mat4 = Float32Array;

export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const smooth = (t: number): number => t * t * (3 - 2 * t);

export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len3 = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm3 = (a: V3): V3 => {
  const l = len3(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export type Basis = { right: V3; up: V3; fwd: V3 };

/** Basis kamera dari posisi, titik bidik, dan roll (derajat). */
export function basisOf(pos: V3, look: V3, rollDeg = 0): Basis {
  const fwd = norm3(sub3(look, pos));
  const right0 = norm3(cross3(fwd, [0, 1, 0]));
  const up0 = cross3(right0, fwd);
  const r = (rollDeg * Math.PI) / 180;
  const co = Math.cos(r);
  const si = Math.sin(r);
  return {
    fwd,
    right: [right0[0] * co + up0[0] * si, right0[1] * co + up0[1] * si, right0[2] * co + up0[2] * si],
    up: [-right0[0] * si + up0[0] * co, -right0[1] * si + up0[1] * co, -right0[2] * si + up0[2] * co],
  };
}

export function perspective(fovYDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovYDeg * Math.PI) / 360);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export function viewMatrix(pos: V3, b: Basis): Mat4 {
  const m = new Float32Array(16);
  m[0] = b.right[0]; m[4] = b.right[1]; m[8] = b.right[2]; m[12] = -dot3(b.right, pos);
  m[1] = b.up[0]; m[5] = b.up[1]; m[9] = b.up[2]; m[13] = -dot3(b.up, pos);
  m[2] = -b.fwd[0]; m[6] = -b.fwd[1]; m[10] = -b.fwd[2]; m[14] = dot3(b.fwd, pos);
  m[15] = 1;
  return m;
}

export function mulMat(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
}

/** Titik dunia → piksel framebuffer (asal kiri-bawah); z <= 0 berarti di belakang kamera. */
export function toPixels(vp: Mat4, p: V3, w: number, h: number): { x: number; y: number; w: number } {
  const cx = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
  const cy = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
  const cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
  return { x: (cx / cw * 0.5 + 0.5) * w, y: (cy / cw * 0.5 + 0.5) * h, w: cw };
}
