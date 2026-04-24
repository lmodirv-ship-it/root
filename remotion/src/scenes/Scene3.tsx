import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["700"] });

const products = [
  { name: "إلكترونيات", price: "899", img: "📱", c: "#00f0ff" },
  { name: "أزياء فاخرة", price: "459", img: "👗", c: "#ec4899" },
  { name: "أثاث طنجة", price: "1,299", img: "🛋️", c: "#f59e0b" },
  { name: "ساعات ذكية", price: "599", img: "⌚", c: "#a855f7" },
  { name: "مفروشات", price: "799", img: "🛏️", c: "#10b981" },
  { name: "إكسسوارات", price: "199", img: "💎", c: "#3b82f6" },
];

export const Scene3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titleOp = spring({ frame, fps, config: { damping: 15 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", direction: "rtl", padding: 60 }}>
      <div
        style={{
          fontFamily: cairo.fontFamily,
          fontSize: 72,
          fontWeight: 900,
          color: "#fff",
          opacity: titleOp,
          marginBottom: 60,
        }}
      >
        كتالوج <span style={{ color: "#ec4899", textShadow: "0 0 30px #ec4899" }}>لانهائي</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28, width: 1500 }}>
        {products.map((p, i) => {
          const delay = 20 + i * 8;
          const sp = spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 100 } });
          const rotate = interpolate(sp, [0, 1], [-15, 0]);
          return (
            <div
              key={i}
              style={{
                height: 280,
                borderRadius: 24,
                background: `linear-gradient(135deg, ${p.c}22, ${p.c}05)`,
                border: `1.5px solid ${p.c}66`,
                padding: 28,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: sp,
                transform: `translateY(${interpolate(sp, [0, 1], [60, 0])}px) rotateY(${rotate}deg)`,
                boxShadow: `0 20px 60px ${p.c}33`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div style={{ position: "absolute", top: -20, right: -20, fontSize: 180, opacity: 0.25 }}>{p.img}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ fontFamily: orbitron.fontFamily, fontSize: 12, color: p.c, letterSpacing: 3, fontWeight: 700, padding: "6px 12px", border: `1px solid ${p.c}`, borderRadius: 4 }}>
                  IN STOCK
                </div>
              </div>
              <div>
                <div style={{ fontFamily: cairo.fontFamily, fontSize: 36, color: "#fff", fontWeight: 900 }}>{p.name}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 8 }}>
                  <span style={{ fontFamily: orbitron.fontFamily, fontSize: 44, color: p.c, fontWeight: 700, textShadow: `0 0 20px ${p.c}` }}>
                    {p.price}
                  </span>
                  <span style={{ fontFamily: cairo.fontFamily, fontSize: 20, color: "rgba(255,255,255,0.7)" }}>درهم</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
