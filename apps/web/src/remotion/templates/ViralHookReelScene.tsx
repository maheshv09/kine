import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

export const ViralHookReelScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const baseSpring = getSpringConfig(pacing);
  const slamSpring = { damping: 14, stiffness: baseSpring.stiffness + 80, mass: 0.65 };

  const words =
    scene.kineticWords && scene.kineticWords.length > 0
      ? scene.kineticWords
      : scene.headline.toUpperCase().split(/\s+/).filter(Boolean).slice(0, 7);

  const highlightSet = new Set((scene.highlightWords || []).map((w) => w.toUpperCase()));
  const statPills = scene.statPills || [];
  const subSpring = spring({
    frame: Math.max(0, frame - words.length * 6 - 4),
    fps,
    config: baseSpring,
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: isVertical ? 54 : 36,
        height: '100%',
      }}
    >
      {/* Kinetic Rhythm Waveform Strip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 34 }}>
        {Array.from({ length: 14 }).map((_, i) => {
          const h = 10 + Math.abs(Math.sin((frame + i * 7) * 0.18)) * 24;
          return (
            <div
              key={i}
              style={{
                width: 6,
                height: h,
                borderRadius: 99,
                backgroundColor: i % 3 === 0 ? theme.accent : theme.border,
              }}
            />
          );
        })}
      </div>

      {/* Word-by-Word Kinetic Slam Wall */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: isVertical ? '18px 20px' : '16px 22px',
          maxWidth: isVertical ? 920 : 1460,
        }}
      >
        {words.map((word, idx) => {
          const wordFrame = Math.max(0, frame - idx * 6);
          const s = spring({ frame: wordFrame, fps, config: slamSpring });
          const isAccent = highlightSet.has(word.toUpperCase());
          const scale = interpolate(s, [0, 1], [1.45, 1]);
          const y = interpolate(s, [0, 1], [34, 0]);
          const rotate = isAccent ? interpolate(s, [0, 1], [-5, -1.5]) : 0;

          return (
            <span
              key={`${word}-${idx}`}
              style={{
                display: 'inline-block',
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 96 : isSquare ? 82 : 108,
                fontWeight: 600,
                letterSpacing: '-0.045em',
                lineHeight: 1.0,
                padding: isAccent ? '12px 28px' : '6px 8px',
                borderRadius: isAccent ? 22 : 0,
                backgroundColor: isAccent ? theme.accent : 'transparent',
                color: isAccent ? theme.accentInk : theme.ink,
                opacity: s,
                transform: `translateY(${y}px) scale(${scale}) rotate(${rotate}deg)`,
              }}
            >
              {word}
            </span>
          );
        })}
      </div>

      {/* Punchline Subheadline */}
      {scene.subheadline && (
        <p
          style={{
            fontSize: isVertical ? 34 : 30,
            lineHeight: 1.38,
            color: theme.muted,
            maxWidth: isVertical ? 840 : 1040,
            margin: 0,
            opacity: subSpring,
            transform: `translateY(${interpolate(subSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          {scene.subheadline}
        </p>
      )}

      {/* Floating Stat Pills */}
      {statPills.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 20,
            marginTop: 8,
          }}
        >
          {statPills.map((pill, idx) => {
            const pSpring = spring({
              frame: Math.max(0, frame - words.length * 6 - 10 - idx * 6),
              fps,
              config: baseSpring,
            });
            return (
              <div
                key={`${pill.label}-${idx}`}
                style={{
                  backgroundColor: theme.surface,
                  border: `1.5px solid ${theme.border}`,
                  borderRadius: 999,
                  padding: isVertical ? '18px 34px' : '16px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  opacity: pSpring,
                  transform: `translateY(${interpolate(pSpring, [0, 1], [22, 0])}px)`,
                  boxShadow: theme.isDark ? 'none' : '0 14px 32px rgba(17,17,19,0.05)',
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: isVertical ? 20 : 18,
                    color: theme.muted,
                    textTransform: 'uppercase',
                  }}
                >
                  {pill.label}
                </span>
                <span
                  style={{
                    fontFamily: "'Instrument Sans', sans-serif",
                    fontSize: isVertical ? 30 : 28,
                    fontWeight: 600,
                    color: idx === 0 ? theme.accent : theme.positive,
                  }}
                >
                  {pill.value}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
