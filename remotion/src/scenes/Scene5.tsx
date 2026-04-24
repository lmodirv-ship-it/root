import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["700"] });

export const Scene5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const op = spring({ frame, fps, config: { damping: 15 } });

  const competitors = [
    { name: "AMAZON", score: 78, c: "#999" },
    { name: "JUMIA", score: 65, c: "#999" },
    { name: "TEMU", score: 72, c: "#999" },
    { name: "SOUK-HN", score: 98, c: "#00f0ff", winner: true },
  ];

  return (
    <AbsoluteFill style={{ direction: "rtl", padding: 100, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: cairo.fontFamily,
          fontSize: 80,
          fontWeight: 900,
          color: "#fff",
          opacity: op,
          marginBottom: 70,
          textAlign: "center",
        }}
      >
        نتفوق على <span style={{ color: "#00f0ff", textShadow: "0 0 30px #00f0ff" }}>العمالقة</span>
      </div>

      <div style={{ width: 1400, display: "flex", flexDirection: "column", gap: 32 }}>
        {competitors.map((c, i) => {
          const delay = 25 + i * 14;
          const sp = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 90 } });
          const barW = interpolate(sp, [0, 1], [0, c.score]);
          return (
            <div
              key={i}
              style={{
                opacity: sp,
                display: "flex",
                alignItems: "center",
                gap: 32,
              }}
            >
              <div
                style={{
                  width: 240,
                  fontFamily: orbitron.fontFamily,
                  fontSize: c.winner ? 42 : 32,
                  color: c.winner ? "#fff" : "#888",
                  fontWeight: c.winner ? 900 : 700,
                  textShadow: c.winner ? `0 0 20px ${c.c}` : "none",
                  letterSpacing: 2,
                }}
              >
                {c.name}
              </div>
              <div style={{ flex: 1, height: c.winner ? 56 : 40, background: "rgba(255,255,255,0.05)", borderRadius: 10, overflow: "hidden", border: `1px solid ${c.c}33` }}>
                <div
                  style={{
                    width: `${barW}%`,
                    height: "100%",
                    background: c.winner
                      ? `linear-gradient(90deg, ${c.c}, #a855f7, #ec4899)`
                      : `linear-gradient(90deg, ${c.c}, #555)`,
                    boxShadow: c.winner ? `0 0 30px ${c.c}` : "none",
                    borderRadius: 10,
                  }}
                />
              </div>
              <div
                style={{
                  width: 120,
                  fontFamily: orbitron.fontFamily,
                  fontSize: c.winner ? 48 : 36,
                  color: c.winner ? c.c : "#888",
                  fontWeight: 900,
                  textAlign: "left",
                  textShadow: c.winner ? `0 0 20px ${c.c}` : "none",
                }}
              >
                {Math.round(barW)}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
