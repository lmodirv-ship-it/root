import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { loadFont as loadCairo } from "@remotion/google-fonts/Cairo";
import { loadFont as loadOrbitron } from "@remotion/google-fonts/Orbitron";

const cairo = loadCairo("normal", { weights: ["700", "900"], subsets: ["arabic"] });
const orbitron = loadOrbitron("normal", { weights: ["700"] });

export const Scene4: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const op = spring({ frame, fps, config: { damping: 15 } });
  const brainScale = spring({ frame: frame - 15, fps, config: { damping: 12 } });

  const features = [
    "تصفح ذكي بالذكاء الاصطناعي",
    "توصيات مخصصة لكل عميل",
    "محادثة فورية مع الوكلاء الذكيين",
    "تحليلات مستقبلية للمبيعات",
  ];

  return (
    <AbsoluteFill style={{ direction: "rtl", padding: 100, alignItems: "center" }}>
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", gap: 80 }}>
        {/* Right side - Brain visual */}
        <div style={{ flex: 1, position: "relative", height: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = (frame * (i % 2 ? 0.5 : -0.5) + i * 72) * (Math.PI / 180);
            const r = 200 + i * 30;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  width: r * 2,
                  height: r * 2,
                  border: `1.5px solid rgba(168,85,247,${0.4 - i * 0.06})`,
                  borderRadius: "50%",
                  transform: `scale(${brainScale}) rotate(${angle * 30}deg)`,
                  borderStyle: i % 2 ? "dashed" : "solid",
                }}
              />
            );
          })}
          {/* Orbital nodes */}
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (frame * 1.2 + i * 45) * (Math.PI / 180);
            const r = 240;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "#a855f7",
                  boxShadow: "0 0 20px #a855f7",
                  transform: `translate(${Math.cos(angle) * r}px, ${Math.sin(angle) * r}px) scale(${brainScale})`,
                }}
              />
            );
          })}
          <div
            style={{
              fontFamily: orbitron.fontFamily,
              fontSize: 96,
              fontWeight: 900,
              color: "#fff",
              textShadow: "0 0 40px #a855f7",
              transform: `scale(${brainScale})`,
              letterSpacing: -4,
            }}
          >
            AI
          </div>
        </div>

        {/* Left side - Text */}
        <div style={{ flex: 1, opacity: op }}>
          <div style={{ fontFamily: orbitron.fontFamily, fontSize: 18, color: "#a855f7", letterSpacing: 6, marginBottom: 20, fontWeight: 700 }}>
            INTELLIGENT • AUTONOMOUS • PROACTIVE
          </div>
          <div style={{ fontFamily: cairo.fontFamily, fontSize: 88, fontWeight: 900, color: "#fff", lineHeight: 1.05, marginBottom: 40 }}>
            مدعوم بـ<br />
            <span style={{ color: "#a855f7", textShadow: "0 0 30px #a855f7" }}>وكلاء ذكاء</span>
          </div>
          {features.map((f, i) => {
            const delay = 30 + i * 10;
            const fp = spring({ frame: frame - delay, fps, config: { damping: 14 } });
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  marginBottom: 22,
                  opacity: fp,
                  transform: `translateX(${interpolate(fp, [0, 1], [-40, 0])}px)`,
                }}
              >
                <div style={{ width: 8, height: 8, background: "#a855f7", borderRadius: "50%", boxShadow: "0 0 12px #a855f7" }} />
                <div style={{ fontFamily: cairo.fontFamily, fontSize: 30, color: "rgba(255,255,255,0.9)", fontWeight: 700 }}>
                  {f}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
