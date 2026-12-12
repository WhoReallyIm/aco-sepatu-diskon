// Lapisan overlay teks HTML/CSS di atas kanvas WebGL2 (hook pembuka, refleksi narator, dan pertanyaan penutup).
// Ditempatkan di area aman vertikal (1080x1920) dengan bayangan gelap halus agar terbaca tanpa menutupi wajah.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

const { fontFamily } = loadFont("normal", {
  weights: ["700", "800"],
  subsets: ["latin"],
});

const TEXT_SHADOW = "0 4px 18px rgba(16, 11, 8, 0.72), 0 2px 6px rgba(16, 11, 8, 0.88)";

const SAFE_CONTAINER: React.CSSProperties = {
  paddingTop: 180,
  paddingBottom: 280,
  paddingLeft: 64,
  paddingRight: 64,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-start",
  pointerEvents: "none",
  fontFamily,
  textAlign: "center",
};

const CLOSING_TEXT_STYLE: React.CSSProperties = {
  maxWidth: 920,
  fontSize: 50,
  fontWeight: 800,
  lineHeight: 1.24,
  letterSpacing: "-0.015em",
  color: "#FFF9EF",
  textShadow: TEXT_SHADOW,
};

const fadeSlide = (frame: number, inFrom: number, inTo: number, outFrom?: number, outTo?: number) => {
  const enter = interpolate(frame, [inFrom, inTo], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const exit =
    outFrom !== undefined && outTo !== undefined
      ? interpolate(frame, [outFrom, outTo], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.in(Easing.cubic),
        })
      : 1;
  const opacity = enter * exit;
  const translateY = interpolate(enter, [0, 1], [16, 0]);
  return { opacity, transform: `translateY(${translateY.toFixed(2)}px)` };
};

export const AcokOverlay: React.FC = () => {
  const frame = useCurrentFrame();

  // Hook pembuka: frame 0–115
  if (frame >= 0 && frame <= 115) {
    const line1 = fadeSlide(frame, 0, 14, 101, 115);
    const line2 = fadeSlide(frame, 36, 52, 101, 115);

    return (
      <AbsoluteFill style={SAFE_CONTAINER}>
        <div
          style={{
            ...line1,
            maxWidth: 920,
            fontSize: 62,
            fontWeight: 800,
            lineHeight: 1.15,
            letterSpacing: "-0.02em",
            color: "#FFF9EF",
            textShadow: TEXT_SHADOW,
          }}
        >
          DISKON 70% TAPI TETAP MAHAL?
        </div>
        <div
          style={{
            ...line2,
            maxWidth: 880,
            marginTop: 20,
            fontSize: 44,
            fontWeight: 700,
            lineHeight: 1.25,
            letterSpacing: "-0.01em",
            color: "#FFE2A8",
            textShadow: TEXT_SHADOW,
          }}
        >
          Rupiah anjlok kok malah murah?
        </div>
      </AbsoluteFill>
    );
  }

  // Teks opini/refleksi narator: frame 2640–2820 (01:28–01:34)
  if (frame >= 2640 && frame < 2730) {
    const line = fadeSlide(frame, 2640, 2654, 2718, 2730);
    return (
      <AbsoluteFill style={SAFE_CONTAINER}>
        <div style={{ ...CLOSING_TEXT_STYLE, ...line }}>
          Label diskon sering bikin orang pas-pasan merasa berhemat.
        </div>
      </AbsoluteFill>
    );
  }

  if (frame >= 2730 && frame < 2820) {
    const line = fadeSlide(frame, 2730, 2744, 2808, 2820);
    return (
      <AbsoluteFill style={SAFE_CONTAINER}>
        <div style={{ ...CLOSING_TEXT_STYLE, ...line }}>
          Padahal, dia beli sesuatu yang belum sanggup dia tanggung.
        </div>
      </AbsoluteFill>
    );
  }

  // Teks penutup: frame 2820–3030
  if (frame >= 2820 && frame <= 3030) {
    const closing = fadeSlide(frame, 2820, 2838);

    return (
      <AbsoluteFill style={SAFE_CONTAINER}>
        <div style={{ ...CLOSING_TEXT_STYLE, ...closing }}>
          Tim Kalap Tanggal Kembar atau Tim Nunggu Dompet Siap?
        </div>
      </AbsoluteFill>
    );
  }

  return null;
};
