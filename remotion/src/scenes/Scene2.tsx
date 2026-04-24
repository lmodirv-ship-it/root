import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["700"] });

const stats = [
  { num: "10,000+", label: "منتج", en: "PRODUCTS", color: "#00f0ff" },
  { num: "500+", label: "متجر", en: "STORES", color: "#a855f7" },
  { num: "24/7", label: "توصيل", en: "DELIVERY", color: "#ec4899" },
  { num: "AI", label: "ذكاء اصطناعي", en: "POWERED", color: "#f59e0b" },
];

export const Scene2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleOp = spring({ frame, fps, config: { damping: 15 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl", padding: 80 }}>
      <div
        style={{
          fontFamily: cairo.fontFamily,
          fontSize: 80,
          fontWeight: 900,
          color: "#fff",
          opacity: titleOp,
          transform: `translateY(${interpolate(titleOp, [0, 1], [-40, 0])}px)`,
          marginBottom: 80,
          textAlign: "center",
        }}
      >
        منصة <span style={{ color: "#00f0ff", textShadow: "0 0 30px #00f0ff" }}>متكاملة</span> بحجم العالم
      </div>

      <div style={{ display: "flex", gap: 32, flexWrap: "wrap", justifyContent: "center", maxWidth: 1700 }}>
        {stats.map((s, i) => {
          const delay = 25 + i * 12;
          const sp = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 120 } });
          const float = Math.sin((frame - delay) / 20) * 8;
          return (
            <div
              key={i}
              style={{
                width: 360,
                height: 280,
                background: "linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02))",
                border: `2px solid ${s.color}55`,
                borderRadius: 28,
                padding: 36,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: sp,
                transform: `translateY(${interpolate(sp, [0, 1], [80, float])}px) scale(${interpolate(sp, [0, 1], [0.8, 1])})`,
                boxShadow: `0 0 60px ${s.color}33, inset 0 0 30px ${s.color}11`,
                backdropFilter: "blur(10px)" as never,
              }}
            >
              <div style={{ fontFamily: orbitron.fontFamily, fontSize: 16, color: s.color, letterSpacing: 4, fontWeight: 700 }}>
                {s.en}
              </div>
              <div style={{ fontFamily: orbitron.fontFamily, fontSize: 78, color: "#fff", fontWeight: 900, textShadow: `0 0 30px ${s.color}` }}>
                {s.num}
              </div>
              <div style={{ fontFamily: cairo.fontFamily, fontSize: 32, color: "rgba(255,255,255,0.85)", fontWeight: 700 }}>
                {s.label}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
