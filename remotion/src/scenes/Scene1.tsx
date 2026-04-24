import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["400", "700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["400", "700", "900"] });

export const Scene1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const ringScale = spring({ frame, fps, config: { damping: 12, stiffness: 80 } });
  const titleY = spring({ frame: frame - 20, fps, config: { damping: 15 } });
  const subY = spring({ frame: frame - 45, fps, config: { damping: 15 } });
  const tagOp = interpolate(frame, [70, 90], [0, 1], { extrapolateRight: "clamp" });
  const pulse = 1 + Math.sin(frame / 8) * 0.04;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl" }}>
      {/* Holographic rings */}
      {[0, 1, 2, 3].map((i) => {
        const s = ringScale * (1 + i * 0.35) * pulse;
        const op = interpolate(ringScale, [0, 1], [0, 0.5 - i * 0.1]);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: 400,
              height: 400,
              border: `2px solid rgba(0,240,255,${op})`,
              borderRadius: "50%",
              transform: `scale(${s}) rotate(${frame * (i % 2 ? 0.3 : -0.3)}deg)`,
              boxShadow: `0 0 60px rgba(0,240,255,${op * 0.6})`,
            }}
          />
        );
      })}

      <div
        style={{
          position: "absolute",
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: "radial-gradient(circle, #00f0ff, #6366f1 60%, transparent)",
          transform: `scale(${ringScale * pulse})`,
          filter: "blur(2px)",
          opacity: 0.9,
        }}
      />

      <div
        style={{
          fontFamily: orbitron.fontFamily,
          fontSize: 28,
          letterSpacing: 12,
          color: "#00f0ff",
          opacity: tagOp,
          marginBottom: 280,
          fontWeight: 700,
          textShadow: "0 0 20px #00f0ff",
        }}
      >
        SOUK • HN • 2026
      </div>

      <div style={{ position: "absolute", textAlign: "center", marginTop: 100 }}>
        <div
          style={{
            fontFamily: cairo.fontFamily,
            fontSize: 140,
            fontWeight: 900,
            color: "#fff",
            transform: `translateY(${interpolate(titleY, [0, 1], [60, 0])}px)`,
            opacity: titleY,
            letterSpacing: -2,
            textShadow: "0 0 40px rgba(99,102,241,0.6)",
            lineHeight: 1,
          }}
        >
          سوق المستقبل
        </div>
        <div
          style={{
            fontFamily: orbitron.fontFamily,
            fontSize: 36,
            color: "rgba(255,255,255,0.7)",
            marginTop: 20,
            transform: `translateY(${interpolate(subY, [0, 1], [40, 0])}px)`,
            opacity: subY,
            letterSpacing: 8,
            fontWeight: 400,
          }}
        >
          THE NEXT ERA OF E-COMMERCE
        </div>
      </div>
    </AbsoluteFill>
  );
};
