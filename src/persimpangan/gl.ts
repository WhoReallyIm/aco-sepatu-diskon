// Pembantu WebGL2: kompilasi program (tanpa three.js), uniform, tekstur, dan target render.
export type GL = WebGL2RenderingContext;

const HEADER = "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n";

function shader(gl: GL, type: number, src: string, label: string): WebGLShader {
  const s = gl.createShader(type) as WebGLShader;
  gl.shaderSource(s, HEADER + src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) ?? "";
    throw new Error(`Shader ${label} gagal dikompilasi: ${log}`);
  }
  return s;
}

export class Prog {
  readonly p: WebGLProgram;
  private cache = new Map<string, WebGLUniformLocation | null>();
  constructor(private gl: GL, vs: string, fs: string, label: string) {
    const p = gl.createProgram() as WebGLProgram;
    gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, vs, label + ".vs"));
    gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs, label + ".fs"));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Program ${label} gagal di-link: ${gl.getProgramInfoLog(p)}`);
    this.p = p;
  }
  use(): this {
    this.gl.useProgram(this.p);
    return this;
  }
  private loc(n: string): WebGLUniformLocation | null {
    if (!this.cache.has(n)) this.cache.set(n, this.gl.getUniformLocation(this.p, n));
    return this.cache.get(n) ?? null;
  }
  f1(n: string, v: number): void { const l = this.loc(n); if (l) this.gl.uniform1f(l, v); }
  i1(n: string, v: number): void { const l = this.loc(n); if (l) this.gl.uniform1i(l, v); }
  f2(n: string, a: number, b: number): void { const l = this.loc(n); if (l) this.gl.uniform2f(l, a, b); }
  f3(n: string, v: ArrayLike<number>): void { const l = this.loc(n); if (l) this.gl.uniform3f(l, v[0], v[1], v[2]); }
  f4(n: string, a: number, b: number, c: number, d: number): void { const l = this.loc(n); if (l) this.gl.uniform4f(l, a, b, c, d); }
  m4(n: string, m: Float32Array): void { const l = this.loc(n); if (l) this.gl.uniformMatrix4fv(l, false, m); }
}

export type Tex = { t: WebGLTexture; w: number; h: number };

/** Tekstur dari kanvas. premultiply = true untuk kartu/sprite (CARD_FS membagi rgb dengan alfa). */
export function texFromCanvas(gl: GL, src: HTMLCanvasElement, premultiply: boolean, existing?: Tex): Tex {
  const t = existing?.t ?? (gl.createTexture() as WebGLTexture);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return { t, w: src.width, h: src.height };
}

/** Target warna RGBA16F tanpa depth (bloom). */
export function colorTarget(gl: GL, w: number, h: number): { fbo: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number } {
  const tex = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer bloom tidak lengkap");
  return { fbo, tex, w, h };
}

/** Target hasil resolve MSAA: warna RGBA16F + tekstur depth (dibaca DOF). */
export function resolveTarget(gl: GL, w: number, h: number): { fbo: WebGLFramebuffer; color: WebGLTexture; depth: WebGLTexture } {
  const color = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, color);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const depth = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer resolve tidak lengkap");
  return { fbo, color, depth };
}

/** Target MSAA (renderbuffer) RGBA16F + depth24. */
export function msaaTarget(gl: GL, w: number, h: number, samples: number): WebGLFramebuffer {
  const col = gl.createRenderbuffer() as WebGLRenderbuffer;
  gl.bindRenderbuffer(gl.RENDERBUFFER, col);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA16F, w, h);
  const dep = gl.createRenderbuffer() as WebGLRenderbuffer;
  gl.bindRenderbuffer(gl.RENDERBUFFER, dep);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  const fbo = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer MSAA tidak lengkap");
  return fbo;
}
