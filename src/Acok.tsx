// Komposisi utama. Layar 100% bersih: hanya satu <canvas> WebGL2 dan trek audio. Tanpa teks, label, angka, atau subtitel.
// Tiap frame digambar sinkron di useLayoutEffect di bawah delayRender, sehingga Remotion baru mengambil gambar
// setelah WebGL selesai. World.draw(frame) murni dan deterministik (boleh dirender paralel/tidak berurutan).
import React, { useLayoutEffect, useRef } from "react";
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
  Interactive,
} from "remotion";
import { AcokAudio } from "./persimpangan/audio";
import { AcokOverlay } from "./persimpangan/Overlay";
import { World } from "./persimpangan/world";

export const Acok: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  // devicePixelRatio mengikuti --scale; ukuran buffer kanvas = lebar/tinggi * dpr
  const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const bw = Math.round(width * dpr);
  const bh = Math.round(height * dpr);

  useLayoutEffect(() => {
    const handle = delayRender(`acok frame ${frame}`, { timeoutInMilliseconds: 300000 });
    try {
      if (!worldRef.current || worldRef.current.key !== `${bw}x${bh}`) {
        worldRef.current = new World(canvasRef.current as HTMLCanvasElement, bw, bh);
      }
      worldRef.current.draw(frame);
    } finally {
      continueRender(handle);
    }
  }, [frame, bw, bh]);

  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        <canvas key={`${bw}x${bh}`} ref={canvasRef} style={{ width, height, display: "block" }} />
        <AcokOverlay />
        <AcokAudio />
      </AbsoluteFill>
    </>
  );
};
