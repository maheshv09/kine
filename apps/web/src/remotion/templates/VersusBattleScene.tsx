import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

export const VersusBattleScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const headerSpring = spring({ frame, fps, config: springCfg });
  const left = scene.leftSide || { name: 'Option A', tag: 'Established', score: '90', pros: ['Mature ecosystem'] };
  const right = scene.rightSide || { name: 'Option B', tag: 'Challenger', score: '94', pros: ['Blazing speed'] };
  const metrics = (scene.metrics || []).slice(0, 4);

  const verdictSpring = spring({
    frame: Math.max(0, frame - 34),
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.7 },
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 28 : 22, height: '100%', justifyContent: 'center' }}>
      {/* Title */}
      <div
        style={{
          textAlign: 'center',
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [22, 0])}px)`,
        }}
      >
        <h1
          style={{
            fontFamily: "'Instrument Sans', sans-serif",
            fontSize: isVertical ? 58 : isSquare ? 48 : 60,
            fontWeight: 600,
            letterSpacing: '-0.04em',
            lineHeight: 1.06,
            margin: 0,
            color: theme.ink,
          }}
        >
          {scene.headline}
        </h1>
        {scene.subheadline && (
          <p style={{ fontSize: isVertical ? 25 : 22, color: theme.muted, marginTop: 10, marginBottom: 0 }}>
            {scene.subheadline}
          </p>
        )}
      </div>

      {/* Split Contender Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'stretch',
          gap: isVertical ? 14 : 22,
        }}
      >
        {[
          { side: left, color: theme.ink, delay: 6 },
          { side: right, color: theme.accent, delay: 10 },
        ].map((entry, idx) => {
          const s = spring({ frame: Math.max(0, frame - entry.delay), fps, config: springCfg });
          const slideX = interpolate(s, [0, 1], [idx === 0 ? -36 : 36, 0]);
          return (
            <React.Fragment key={entry.side.name + idx}>
              {idx === 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div
                    style={{
                      width: isVertical ? 54 : 64,
                      height: isVertical ? 54 : 64,
                      borderRadius: 999,
                      backgroundColor: theme.ink,
                      color: theme.bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: isVertical ? 20 : 22,
                      fontWeight: 600,
                    }}
                  >
                    VS
                  </div>
                </div>
              )}
              <div
                style={{
                  backgroundColor: theme.surface,
                  border: `1.5px solid ${idx === 1 ? theme.accent : theme.border}`,
                  borderRadius: 24,
                  padding: isVertical ? '24px 22px' : '24px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  opacity: s,
                  transform: `translateX(${slideX}px)`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div
                      style={{
                        fontFamily: "'Instrument Sans', sans-serif",
                        fontSize: isVertical ? 32 : 34,
                        fontWeight: 600,
                        letterSpacing: '-0.03em',
                        color: theme.ink,
                      }}
                    >
                      {entry.side.name}
                    </div>
                    {entry.side.tag && (
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: 15,
                          color: idx === 1 ? theme.accent : theme.muted,
                          marginTop: 2,
                        }}
                      >
                        {entry.side.tag}
                      </div>
                    )}
                  </div>
                  {entry.side.score && (
                    <div
                      style={{
                        fontFamily: "'Instrument Sans', sans-serif",
                        fontSize: isVertical ? 36 : 42,
                        fontWeight: 600,
                        color: entry.color,
                        lineHeight: 1,
                      }}
                    >
                      {entry.side.score}
                    </div>
                  )}
                </div>
                {entry.side.pros?.slice(0, 2).map((pro, pIdx) => (
                  <div
                    key={pIdx}
                    style={{
                      fontSize: isVertical ? 19 : 19,
                      color: theme.muted,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ color: theme.positive, fontWeight: 700 }}>+</span>
                    <span>{pro}</span>
                  </div>
                ))}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Metric-by-Metric Progress Bars */}
      <div
        style={{
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          borderRadius: 24,
          padding: isVertical ? '26px 24px' : '24px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: isVertical ? 22 : 18,
        }}
      >
        {metrics.map((m, idx) => {
          const barSpring = spring({
            frame: Math.max(0, frame - 14 - idx * 7),
            fps,
            config: springCfg,
          });
          return (
            <div key={m.label + idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: isVertical ? 20 : 19,
                    fontWeight: 600,
                    color: m.winner === 'left' ? theme.positive : theme.ink,
                  }}
                >
                  {m.leftDisplay || `${m.leftValue}%`} {m.winner === 'left' ? '★' : ''}
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: isVertical ? 18 : 17,
                    color: theme.muted,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  {m.label}
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: isVertical ? 20 : 19,
                    fontWeight: 600,
                    color: m.winner === 'right' ? theme.accent : theme.ink,
                  }}
                >
                  {m.winner === 'right' ? '★ ' : ''}
                  {m.rightDisplay || `${m.rightValue}%`}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div
                  style={{
                    height: 14,
                    borderRadius: 99,
                    backgroundColor: theme.surfaceAlt,
                    display: 'flex',
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${m.leftValue * barSpring}%`,
                      height: '100%',
                      borderRadius: 99,
                      backgroundColor: m.winner === 'left' ? theme.positive : theme.ink,
                    }}
                  />
                </div>
                <div
                  style={{
                    height: 14,
                    borderRadius: 99,
                    backgroundColor: theme.surfaceAlt,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${m.rightValue * barSpring}%`,
                      height: '100%',
                      borderRadius: 99,
                      backgroundColor: m.winner === 'right' ? theme.accent : theme.muted,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Animated Verdict Stamp */}
      {scene.verdict && (
        <div
          style={{
            backgroundColor: theme.ink,
            color: theme.bg,
            borderRadius: 18,
            padding: isVertical ? '20px 26px' : '16px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            opacity: verdictSpring,
            transform: `scale(${interpolate(verdictSpring, [0, 1], [0.92, 1])})`,
          }}
        >
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
              fontWeight: 600,
              color: theme.accentInk,
              backgroundColor: theme.accent,
              padding: '5px 12px',
              borderRadius: 999,
            }}
          >
            VERDICT
          </span>
          <span
            style={{
              fontFamily: "'Instrument Sans', sans-serif",
              fontSize: isVertical ? 26 : 25,
              fontWeight: 500,
            }}
          >
            {scene.verdict}
          </span>
        </div>
      )}
    </div>
  );
};
