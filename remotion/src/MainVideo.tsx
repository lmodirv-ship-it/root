import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { TransitionSeries, springTiming, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Scene1 } from "./scenes/Scene1";
import { Scene2 } from "./scenes/Scene2";
import { Scene3 } from "./scenes/Scene3";
import { Scene4 } from "./scenes/Scene4";
import { Scene5 } from "./scenes/Scene5";
import { Scene6 } from "./scenes/Scene6";

const Stars: React.FC = () => {
  const frame = useCurrentFrame();
  const stars = React.useMemo(
    () =>
      Array.from({ length: 80 }).map((_, i) => ({
        x: (i * 137.5) % 100,
        y: (i * 73.3) % 100,
        s: 0.5 + ((i * 13) % 30) / 10,
        d: (i * 7) % 60,
      })),
    []
  );
  return (
    <AbsoluteFill>
      {stars.map((s, i) => {
        const tw = 0.3 + 0.7 * Math.abs(Math.sin((frame + s.d) / 30));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.s,
              height: s.s,
              background: "#fff",
              borderRadius: "50%",
              opacity: tw * 0.8,
              boxShadow: `0 0 ${s.s * 2}px #00f0ff`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Grid: React.FC = () => {
  const frame = useCurrentFrame();
  const offset = (frame * 0.5) % 60;
  return (
    <AbsoluteFill style={{ opacity: 0.12 }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(0,240,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.6) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          backgroundPosition: `${offset}px ${offset}px`,
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
    </AbsoluteFill>
  );
};

const Glow: React.FC = () => {
  const frame = useCurrentFrame();
  const x = 50 + Math.sin(frame / 80) * 20;
  const y = 50 + Math.cos(frame / 100) * 15;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 60% 50% at ${x}% ${y}%, rgba(99,102,241,0.35), transparent 60%), radial-gradient(ellipse 50% 40% at ${100 - x}% ${100 - y}%, rgba(236,72,153,0.25), transparent 60%)`,
      }}
    />
  );
};

export const MainVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #050816 0%, #0a0e2c 50%, #050816 100%)" }}>
      <Glow />
      <Grid />
      <Stars />
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={130}>
          <Scene1 />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 20 })} />
        <TransitionSeries.Sequence durationInFrames={140}>
          <Scene2 />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-right" })} timing={springTiming({ config: { damping: 200 }, durationInFrames: 25 })} />
        <TransitionSeries.Sequence durationInFrames={140}>
          <Scene3 />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={springTiming({ config: { damping: 200 }, durationInFrames: 25 })} />
        <TransitionSeries.Sequence durationInFrames={140}>
          <Scene4 />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 20 })} />
        <TransitionSeries.Sequence durationInFrames={140}>
          <Scene5 />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={springTiming({ config: { damping: 200 }, durationInFrames: 25 })} />
        <TransitionSeries.Sequence durationInFrames={150}>
          <Scene6 />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
