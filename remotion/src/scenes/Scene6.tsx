import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["700", "900"] });

export const Scene6: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSp = spring({ frame, fps, config: { damping: 14 } });
  const subSp = spring({ frame: frame - 25, fps, config: { damping: 15 } });
  const ctaSp = spring({ frame: frame - 55, fps, config: { damping: 12, stiffness: 120 } });
  const urlSp = spring({ frame: frame - 75, fps, config: { damping: 15 } });
  const pulse = 1 + Math.sin(frame / 6) * 0.03;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
      {/* Burst rays */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 + frame * 0.3) * (Math.PI / 180);
        const len = interpolate(titleSp, [0, 1], [0, 800]);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 2,
              height: len,
              background: "linear-gradient(180deg, transparent, rgba(0,240,255,0.4), transparent)",
              transformOrigin: "center top",
              transform: `rotate(${angle}rad)`,
              opacity: 0.5,
            }}
          />
        );
      })}

      <div style={{ textAlign: "center", position: "relative" }}>
        <div
          style={{
            fontFamily: orbitron.fontFamily,
            fontSize: 22,
            color: "#00f0ff",
            letterSpacing: 14,
            opacity: titleSp,
            marginBottom: 30,
            fontWeight: 700,
            textShadow: "0 0 20px #00f0ff",
          }}
        >
          THE FUTURE IS HERE
        </div>

        <div
          style={{
            fontFamily: cairo.fontFamily,
            fontSize: 180,
            fontWeight: 900,
            color: "#fff",
            opacity: titleSp,
            transform: `scale(${interpolate(titleSp, [0, 1], [0.6, 1]) * pulse})`,
            letterSpacing: -4,
            textShadow: "0 0 60px rgba(0,240,255,0.8)",
            lineHeight: 1,
            background: "linear-gradient(135deg, #fff, #00f0ff, #a855f7)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            backgroundClip: "text",
          }}
        >
          ابدأ الآن
        </div>

        <div
          style={{
            fontFamily: cairo.fontFamily,
            fontSize: 44,
            color: "rgba(255,255,255,0.85)",
            opacity: subSp,
            transform: `translateY(${interpolate(subSp, [0, 1], [30, 0])}px)`,
            marginTop: 30,
            fontWeight: 700,
          }}>
          سوق المغرب الأول • التجربة المستقبلية
        </div>

        <div
          style={{
            display: "inline-block",
            marginTop: 60,
            padding: "28px 80px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #00f0ff, #a855f7, #ec4899)",
            opacity: ctaSp,
            transform: `scale(${ctaSp * pulse})`,
            boxShadow: "0 0 80px rgba(0,240,255,0.6), 0 20px 60px rgba(168,85,247,0.4)",
            fontFamily: orbitron.fontFamily,
            fontSize: 38,
            color: "#050816",
            fontWeight: 900,
            letterSpacing: 4,
          }}
        >
          SOUK-HN.LOVABLE.APP
        </div>

        <div
          style={{
            fontFamily: orbitron.fontFamily,
            fontSize: 18,
            color: "rgba(255,255,255,0.5)",
            opacity: urlSp,
            marginTop: 40,
            letterSpacing: 8,
            fontWeight: 400,
          }}
        >
          © 2026 — POWERED BY AI
        </div>
      </div>
    </AbsoluteFill>
  );
};
