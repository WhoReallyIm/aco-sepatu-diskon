// Mesin render WebGL2 langsung (BUKAN three.js) untuk "Kisah Aco' & Sepatu Diskon".
// Memakai semua shader di shade.ts apa adanya: langit, dunia + tanah, kartu karakter, sprite lunak, bloom, DOF, post.
// Satu frame = satu panggilan draw(frame): deterministik (tanpa Math.random, waktu = frame / FPS).
//
// Urutan per lapisan (shot): MSAA RGBA16F → langit → tanah → dunia (+ tinta inverted-hull) → ilalang → props →
// kartu karakter → bayangan kontak → cahaya lampu/kaca → pantulan etalase → partikel cahaya → resolve (warna+depth)
// → bright/blur (bloom) → POST_FS ke kanvas. Saat dissolve, dua lapisan digambar berurutan (kedua dengan alfa).
import { buildLocation, type Built, type Instances, type Mesh } from "./build";
import { colorTarget, msaaTarget, Prog, resolveTarget, texFromCanvas, type GL, type Tex } from "./gl";
import { CARD_WORLD, WORLD_BOUNDS, SHOP, type LocationId } from "./layout";
import { PRESETS, lightAt, type Preset } from "./lights";
import { basisOf, clamp, dot3, len3, mulMat, norm3, perspective, smooth, sub3, toPixels, viewMatrix, type Basis, type Mat4, type V3 } from "./math";
import { paintGround } from "./paint";
import { BLUR_FS, BRIGHT_FS, CARD_FS, CARD_VS, GROUND_FS, POST_FS, QUAD_VS, SKY_FS, SOFT_FS, WORLD_FS, WORLD_VS } from "./shade";
import { DISSOLVES, FPS, SHOTS, headWorld, mirrored, resolvePose, shotAt, type ActorState, type Cam, type Shot } from "./shots";
import { drawCharacter } from "./toon";

const NEAR = 0.1;
const FAR = 400;
const SAMPLES = 4;
const D2R = Math.PI / 180;
const INK_RGB: V3 = [0x24 / 255, 0x17 / 255, 0x26 / 255]; // INK #241726 di toon.ts
const VIGNETTE = 0.22; // ringan, sesuai SKILL.md
const BLOOM_THRESHOLD = 0.97;

type BloomTarget = ReturnType<typeof colorTarget>;
type Gpu = { vao: WebGLVertexArrayObject; count: number; mesh: Mesh; inst: number; instBuf: WebGLBuffer };
type SceneGpu = { built: Built; ground: Tex; meshes: Gpu[]; instanced: Gpu[]; props: Record<string, Gpu> };

const hash = (i: number, k: number): number => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export class World {
  /** ukuran buffer; Acok.tsx membangun ulang World bila berubah */
  readonly key: string;
  private gl: GL;
  private W: number;
  private H: number;
  private prog: Record<"world" | "ground" | "card" | "soft" | "sky" | "bright" | "blur" | "post", Prog>;
  private quadVao: WebGLVertexArrayObject;
  private msaa: WebGLFramebuffer;
  private res: { fbo: WebGLFramebuffer; color: WebGLTexture; depth: WebGLTexture };
  private bloomA: BloomTarget;
  private bloomB: BloomTarget;
  private scenes = new Map<LocationId, SceneGpu>();
  private cards = new Map<string, { canvas: HTMLCanvasElement; tex: Tex | null }>();
  private blob: Tex;
  private stickerTex: Tex;

  constructor(private canvas: HTMLCanvasElement, width: number, height: number) {
    this.W = width;
    this.H = height;
    this.key = `${width}x${height}`;
    canvas.width = width;
    canvas.height = height;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 tidak tersedia. Jalankan Chromium dengan --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader.");
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("EXT_color_buffer_float dibutuhkan (target RGBA16F).");
    gl.getExtension("OES_texture_float_linear");
    this.gl = gl;
    this.prog = {
      world: new Prog(gl, WORLD_VS, WORLD_FS, "world"),
      ground: new Prog(gl, WORLD_VS, GROUND_FS, "ground"),
      card: new Prog(gl, CARD_VS, CARD_FS, "card"),
      soft: new Prog(gl, CARD_VS, SOFT_FS, "soft"),
      sky: new Prog(gl, QUAD_VS, SKY_FS, "sky"),
      bright: new Prog(gl, QUAD_VS, BRIGHT_FS, "bright"),
      blur: new Prog(gl, QUAD_VS, BLUR_FS, "blur"),
      post: new Prog(gl, QUAD_VS, POST_FS, "post"),
    };
    // kuadrat 0..1 (kartu, sprite, layar penuh)
    this.quadVao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.quadVao);
    const qb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.msaa = msaaTarget(gl, width, height, Math.min(SAMPLES, gl.getParameter(gl.MAX_SAMPLES) as number));
    this.res = resolveTarget(gl, width, height);
    const bw = Math.max(2, Math.ceil(width / 2));
    const bh = Math.max(2, Math.ceil(height / 2));
    this.bloomA = colorTarget(gl, bw, bh);
    this.bloomB = colorTarget(gl, bw, bh);
    // sprite bulat lunak (alfa saja): bayangan kontak, lampu, partikel
    const bc = document.createElement("canvas");
    bc.width = 128;
    bc.height = 128;
    const b2 = bc.getContext("2d") as CanvasRenderingContext2D;
    const g = b2.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    b2.fillStyle = g;
    b2.fillRect(0, 0, 128, 128);
    this.blob = texFromCanvas(gl, bc, true);
    // stiker diskon "70%" menempel 3D di bidang kaca etalase
    const sc = document.createElement("canvas");
    sc.width = 256;
    sc.height = 256;
    const s2 = sc.getContext("2d") as CanvasRenderingContext2D;
    s2.font = "900 92px 'Arial Black', Arial, sans-serif";
    s2.textAlign = "center";
    s2.textBaseline = "middle";
    s2.lineJoin = "round";
    s2.lineWidth = 12;
    s2.strokeStyle = "#241726";
    s2.strokeText("70%", 128, 134);
    s2.fillStyle = "#FFFDF5";
    s2.fillText("70%", 128, 134);
    this.stickerTex = texFromCanvas(gl, sc, true);
  }

  // ───────────────────────── sumber daya per lokasi ─────────────────────────
  private upload(m: Mesh, inst?: Instances): Gpu {
    const gl = this.gl;
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    const attr = (loc: number, data: Float32Array, size: number, divisor = 0, usage: number = gl.STATIC_DRAW): WebGLBuffer => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      if (divisor) gl.vertexAttribDivisor(loc, divisor);
      return b;
    };
    attr(0, m.pos, 3);
    attr(1, m.nrm, 3);
    attr(2, m.col, 3);
    attr(3, m.sway, 1);
    const iPos = inst?.iPos ?? new Float32Array([0, 0, 0, 1]);
    const iVar = inst?.iVar ?? new Float32Array([0, 0, 0.5]);
    const instBuf = attr(4, iPos, 4, 1, inst ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW);
    attr(5, iVar, 3, 1);
    gl.bindVertexArray(null);
    return { vao, count: m.pos.length / 3, mesh: m, inst: iPos.length / 4, instBuf };
  }

  private scene(id: LocationId): SceneGpu {
    let s = this.scenes.get(id);
    if (s) return s;
    const built = buildLocation(id);
    const gl = this.gl;
    const gc = paintGround(id);
    const ground = texFromCanvas(gl, gc, false);
    s = {
      built,
      ground,
      meshes: built.meshes.map((m) => this.upload(m)),
      instanced: built.instances.map((i) => this.upload(i.mesh, i)),
      props: Object.fromEntries(Object.entries(built.props).map(([k, m]) => [k, this.upload(m)])),
    };
    this.scenes.set(id, s);
    return s;
  }

  // ───────────────────────── uniform bersama ─────────────────────────
  private fog(p: Prog, L: Preset, sunDir: V3, camPos: V3): void {
    p.f3("uFog", L.fog);
    p.f3("uSunCol", L.sun);
    p.f3("uAmb", L.amb);
    p.f3("uSunDir", sunDir);
    p.f3("uCam", camPos);
    p.f1("uFogNear", L.fogNear);
    p.f1("uFogFar", L.fogFar);
    p.f1("uSplit", L.split);
    p.f1("uGlow", L.glow);
    p.f1("uMist", L.mist);
  }

  /** Matahari dibekukan per shot, relatif arah kamera awal shot (0 = depan = backlight). */
  private sunDir(shot: Shot, L: Preset): V3 {
    const c0 = shot.cam(shot.from);
    const f = norm3([c0.look[0] - c0.pos[0], 0, c0.look[2] - c0.pos[2]]);
    const az = (L.sunAz + (shot.sunTurn ?? 0)) * D2R;
    const el = L.sunEl * D2R;
    const hx = f[0] * Math.cos(az) - f[2] * Math.sin(az);
    const hz = f[0] * Math.sin(az) + f[2] * Math.cos(az);
    return [hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)];
  }

  private cardTexture(key: string, pose: Parameters<typeof drawCharacter>[1]): Tex {
    let c = this.cards.get(key);
    if (!c) {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 1000;
      c = { canvas, tex: null };
      this.cards.set(key, c);
    }
    drawCharacter(c.canvas.getContext("2d") as CanvasRenderingContext2D, pose);
    c.tex = texFromCanvas(this.gl, c.canvas, true, c.tex ?? undefined);
    return c.tex;
  }

  // ───────────────────────── satu lapisan = satu shot pada frame f ─────────────────────────
  private layer(shot: Shot, f: number, alpha: number): void {
    const gl = this.gl;
    const { W, H } = this;
    const cam: Cam = shot.cam(f);
    const L = lightAt(shot.id, shot.preset, f);
    const sun = this.sunDir(shot, L);
    const B: Basis = basisOf(cam.pos, cam.look, cam.roll);
    const P = perspective(cam.fov, W / H, NEAR, FAR);
    const V = viewMatrix(cam.pos, B);
    const VP: Mat4 = mulMat(P, V);
    const time = f / FPS;
    const sc = this.scene(shot.scene);
    const actors = shot.actors(f);
    const rightH = norm3([B.right[0], 0, B.right[2]]);
    const tint: V3 = [0, 1, 2].map((i) => L.amb[i] + (L.sun[i] - L.amb[i]) * 0.65) as V3;

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.SCISSOR_TEST);
    gl.depthMask(true);
    gl.clearColor(L.fog[0], L.fog[1], L.fog[2], 1);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);

    // langit
    {
      const p = this.prog.sky.use();
      const tn = Math.tan((cam.fov * D2R) / 2);
      p.f3("uRight", B.right);
      p.f3("uUp", B.up);
      p.f3("uFwd", B.fwd);
      p.f3("uSkyTop", L.skyTop);
      p.f3("uSkyHor", L.skyHor);
      p.f3("uSunDir", sun);
      p.f3("uSunCol", L.sun);
      p.f3("uFog", L.fog);
      p.f2("uTan", tn * (W / H), tn);
      p.f1("uGlow", L.glow);
      p.f1("uTime", time);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    // tanah
    {
      const p = this.prog.ground.use();
      p.m4("uVP", VP);
      p.f1("uTime", time);
      p.f1("uInk", 0);
      this.fog(p, L, sun, cam.pos);
      const [bx, bz, bw, bd] = WORLD_BOUNDS[shot.scene];
      p.f4("uBounds", bx, bz, bw, bd);
      p.f3("uHole", [0, 0, -1]); // tanpa lubang
      p.i1("uMap", 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, sc.ground.t);
      sc.meshes.forEach((g) => {
        if (!g.mesh.ground) return;
        gl.bindVertexArray(g.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, g.count, g.inst);
      });
    }

    // dunia statis + tinta, ilalang, props
    {
      const p = this.prog.world.use();
      p.m4("uVP", VP);
      p.f1("uTime", time);
      p.f3("uCam", cam.pos);
      this.fog(p, L, sun, cam.pos);
      const draw = (g: Gpu, leaf: boolean, ink: boolean) => {
        p.f1("uLeaf", leaf ? 1 : 0);
        p.f1("uInk", ink ? 1 : 0);
        if (leaf) gl.disable(gl.CULL_FACE);
        else gl.enable(gl.CULL_FACE);
        gl.cullFace(ink ? gl.FRONT : gl.BACK);
        gl.bindVertexArray(g.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, g.count, g.inst);
        gl.cullFace(gl.BACK);
      };
      sc.meshes.forEach((g) => {
        if (g.mesh.ground) return;
        draw(g, false, false);
        if (g.mesh.ink) draw(g, false, true);
      });
      sc.instanced.forEach((g) => draw(g, true, false));
      for (const pr of shot.props(f)) {
        const g = sc.props[pr.id];
        if (!g || !pr.visible) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, g.instBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([pr.pos[0], pr.pos[1], pr.pos[2], 1]), gl.DYNAMIC_DRAW);
        draw(g, false, false);
      }
      gl.enable(gl.CULL_FACE);
    }

    gl.disable(gl.CULL_FACE);
    const drawCardQuad = (p: Prog, origin: V3, right: V3, up: V3, w: number, h: number, ax: number, ay: number) => {
      p.m4("uVP", VP);
      p.f3("uOrigin", origin);
      p.f3("uRight", right);
      p.f3("uUp", up);
      p.f2("uSize", w, h);
      p.f2("uAnchor", ax, ay);
      p.f1("uRot", 0);
      gl.bindVertexArray(this.quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    // kartu karakter & stiker 3D di kaca (potongan alfa, ditulis ke depth), urut jauh → dekat
    const visible = actors.filter((a) => a.mode === "card").sort((a, b) => len3(sub3(b.pos, cam.pos)) - len3(sub3(a.pos, cam.pos)));
    {
      const p = this.prog.card.use();
      this.fog(p, L, sun, cam.pos);
      p.f3("uTint", tint);
      p.i1("uMap", 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      if (shot.scene === "trotoar") {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.stickerTex.t);
        for (const st of SHOP.stickers) {
          drawCardQuad(p, [st.x, st.y, 0.024], [1, 0, 0], [0, 1, 0], st.r * 1.42, st.r * 1.42, 0.5, 0.5);
        }
      }
      for (const a of visible) {
        const tex = this.cardTexture(a.id, resolvePose(a, cam, f));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex.t);
        drawCardQuad(p, a.pos, rightH, [0, 1, 0], CARD_WORLD.w, CARD_WORLD.h, CARD_WORLD.anchor[0], CARD_WORLD.anchor[1]);
      }
    }

    // sprite lunak: premultiplied; depth test ya, depth write tidak
    {
      const p = this.prog.soft.use();
      this.fog(p, L, sun, cam.pos);
      p.i1("uMap", 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.blob.t);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // bayangan kontak + ekor bayangan menjauhi matahari
      const away = norm3([-sun[0], 0, -sun[2]]);
      const side: V3 = [-away[2], 0, away[0]];
      for (const a of visible) {
        const floor: V3 = [a.pos[0], 0.012, a.pos[2]]; // kartu duduk Aco' terangkat, bayangan tetap di lantai
        p.f4("uColor", INK_RGB[0], INK_RGB[1], INK_RGB[2], 0.42);
        drawCardQuad(p, floor, [1, 0, 0], [0, 0, 1], 0.7, 0.45, 0.5, 0.5);
        const tail = clamp(1.4 / Math.tan(Math.max(L.sunEl, 8) * D2R), 0.6, 2.4);
        p.f4("uColor", INK_RGB[0], INK_RGB[1], INK_RGB[2], 0.22);
        drawCardQuad(p, floor, side, away, 0.5, tail, 0.5, 0.05);
      }
      // cahaya lampu/kaca: aditif
      gl.blendFunc(gl.ONE, gl.ONE);
      for (const g of sc.built.glows) {
        const col = g.tone === "lampu" ? PRESETS.emas.sun : L.fog;
        p.f4("uColor", col[0], col[1], col[2], g.a * 0.55);
        drawCardQuad(p, g.pos, B.right, B.up, g.r * 2, g.r * 2, 0.5, 0.5);
      }
      // pantulan Aco' di kaca etalase: siluet tinta alfa 0,35, digambar di bidang kaca dan digunting ke jendela
      for (const a of actors.filter((x) => x.mode === "reflection")) {
        const m = mirrored(a);
        const tex = this.cardTexture(a.id + "_ref", resolvePose(m, cam, f));
        const gz = 0.03;
        const dz = m.pos[2] - cam.pos[2];
        if (Math.abs(dz) < 1e-4) continue;
        const t = (gz - cam.pos[2]) / dz;
        if (t <= 0) continue;
        const onGlass: V3 = [cam.pos[0] + (m.pos[0] - cam.pos[0]) * t, cam.pos[1] + (m.pos[1] - cam.pos[1]) * t, gz];
        const g = SHOP.glass;
        const corners = [toPixels(VP, [g.x0, g.y0, gz], W, H), toPixels(VP, [g.x1, g.y1, gz], W, H)];
        if (corners.some((c) => c.w <= 0)) continue;
        const sx = Math.max(0, Math.floor(Math.min(corners[0].x, corners[1].x)));
        const sy = Math.max(0, Math.floor(Math.min(corners[0].y, corners[1].y)));
        const ex = Math.min(W, Math.ceil(Math.max(corners[0].x, corners[1].x)));
        const ey = Math.min(H, Math.ceil(Math.max(corners[0].y, corners[1].y)));
        if (ex <= sx || ey <= sy) continue;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(sx, sy, ex - sx, ey - sy);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindTexture(gl.TEXTURE_2D, tex.t);
        p.f4("uColor", INK_RGB[0], INK_RGB[1], INK_RGB[2], 0.35);
        drawCardQuad(p, onGlass, rightH, [0, 1, 0], CARD_WORLD.w * t, CARD_WORLD.h * t, CARD_WORLD.anchor[0], CARD_WORLD.anchor[1]);
        gl.disable(gl.SCISSOR_TEST);
      }
      // partikel cahaya melayang, tertambat di dunia (titik awal kamera shot), kerapatan dari preset
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindTexture(gl.TEXTURE_2D, this.blob.t);
      const anchor = shot.cam(shot.from).pos;
      const n = Math.round(80 * L.motes);
      for (let i = 0; i < n; i++) {
        const pos: V3 = [
          anchor[0] + (hash(i, 1) - 0.5) * 14 + Math.sin(time * 0.21 + i) * 0.25,
          0.25 + hash(i, 2) * 2.6 + Math.sin(time * 0.33 + i * 1.7) * 0.18,
          anchor[2] + (hash(i, 3) - 0.5) * 14 + Math.cos(time * 0.17 + i * 0.7) * 0.25,
        ];
        const sz = 0.035 + hash(i, 4) * 0.04;
        p.f4("uColor", L.sun[0], L.sun[1], L.sun[2], 0.55);
        drawCardQuad(p, pos, B.right, B.up, sz, sz, 0.5, 0.5);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // resolve MSAA (warna + depth) sebelum bloom/DOF
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.res.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);

    // bloom: bright → blur H/V dua kali pada setengah resolusi
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.quadVao);
    const bw = this.bloomA.w;
    const bh = this.bloomA.h;
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    {
      const p = this.prog.bright.use();
      p.i1("uMap", 0);
      p.f2("uStep", 1 / W, 1 / H);
      p.f1("uThreshold", BLOOM_THRESHOLD);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.res.color);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    const blur = (src: WebGLTexture, dst: BloomTarget, dx: number, dy: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      const p = this.prog.blur.use();
      p.i1("uMap", 0);
      p.f2("uStep", dx, dy);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    for (const k of [1, 2]) {
      blur(this.bloomA.tex, this.bloomB, (k * 1.5) / bw, 0);
      blur(this.bloomB.tex, this.bloomA, 0, (k * 1.5) / bh);
    }

    // post ke kanvas (bersama dissolve: lapisan kedua memakai alfa)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    {
      const p = this.prog.post.use();
      const focusPt = this.focusPoint(shot, f, actors);
      const focus = focusPt ? Math.max(NEAR, dot3(sub3(focusPt, cam.pos), B.fwd)) : 10;
      const sd = dot3(sun, B.fwd);
      const tn = Math.tan((cam.fov * D2R) / 2);
      const sunUv: [number, number] = sd > 0.02 ? [(dot3(sun, B.right) / (sd * tn * (W / H))) * 0.5 + 0.5, (dot3(sun, B.up) / (sd * tn)) * 0.5 + 0.5] : [-4, -4];
      p.i1("uMap", 0);
      p.i1("uDepth", 1);
      p.i1("uBloom", 2);
      p.f2("uPx", 1 / W, 1 / H);
      p.f2("uSun", sunUv[0], sunUv[1]);
      p.f3("uSunCol", L.sun);
      p.f1("uNear", NEAR);
      p.f1("uFar", FAR);
      p.f1("uFocus", focus);
      p.f1("uDof", shot.dof(f) * (H / 1920)); // px skala dengan tinggi output / 1920
      p.f1("uSat", L.sat);
      p.f1("uGlow", L.glow);
      p.f1("uVignette", VIGNETTE);
      p.f1("uFade", 0);
      p.f1("uAlpha", alpha);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.res.color);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.res.depth);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
      if (alpha < 1) {
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      } else gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
      // lepas ikatan tekstur setelah post agar tidak terjadi feedback loop pada frame/lapisan berikutnya
      [2, 1, 0].forEach((u) => {
        gl.activeTexture(gl.TEXTURE0 + u);
        gl.bindTexture(gl.TEXTURE_2D, null);
      });
    }
    gl.bindVertexArray(null);
  }

  private focusPoint(shot: Shot, f: number, actors: ActorState[]): V3 | null {
    const fo = shot.focus(f);
    if (!fo) return null;
    if (typeof fo !== "string") return fo;
    const a = actors.find((x) => x.id === fo && x.mode === "card");
    return a ? headWorld(a) : null;
  }

  /** Gambar satu frame penuh ke kanvas. Dissolve 15 frame hanya di pergantian tempat/waktu (DISSOLVES). */
  draw(frame: number): void {
    const d = DISSOLVES.find((x) => frame >= x.from && frame < x.to);
    if (!d) {
      this.layer(shotAt(frame), frame, 1);
      return;
    }
    const out = SHOTS.find((s) => s.id === d.out) as Shot;
    const inn = SHOTS.find((s) => s.id === d.in) as Shot;
    this.layer(out, frame, 1);
    this.layer(inn, frame, smooth(clamp((frame - d.from + 0.5) / (d.to - d.from))));
  }
}

