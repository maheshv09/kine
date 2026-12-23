import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

export const StoryTimelineScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const heroSpring = spring({ frame, fps, config: springCfg });
  const spineProgress = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 24, stiffness: 90 } });

  // Smooth numeric rolling year effect when year is numeric (e.g., 1889)
  const rawYear = scene.year || '1889';
  const parsedYear = /^\d{4}$/.test(rawYear) ? Number(rawYear) : null;
  const displayYear =
    parsedYear !== null
      ? String(Math.round(interpolate(heroSpring, [0, 1], [parsedYear - 18, parsedYear])))
      : rawYear;

  const milestones = (
    scene.milestones && scene.milestones.length > 0
      ? scene.milestones
      : [
          { year: 'Phase 1', title: 'Blueprint Drafted', detail: 'Initial design approved.' },
          { year: 'Phase 2', title: 'Rapid Assembly', detail: 'Modular execution begins.', highlight: true },
          { year: 'Phase 3', title: 'World Debut', detail: 'Landmark opens ahead of schedule.' },
        ]
  ).slice(0, 4);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isVertical ? 38 : 30, height: '100%', justifyContent: 'center' }}>
      {/* Dramatic Year + Headline Header */}
      <div
        style={{
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isVertical ? 'flex-start' : 'flex-end',
          gap: 26,
          opacity: heroSpring,
          transform: `translateY(${interpolate(heroSpring, [0, 1], [28, 0])}px)`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: isVertical ? '100%' : '72%' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 112 : isSquare ? 96 : 118,
                fontWeight: 600,
                letterSpacing: '-0.05em',
                lineHeight: 0.9,
                color: theme.accent,
              }}
            >
              {displayYear}
            </span>
            {scene.eraLabel && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: isVertical ? 20 : 18,
                  letterSpacing: '0.12em',
                  color: theme.muted,
                  textTransform: 'uppercase',
                  padding: '8px 16px',
                  borderRadius: 999,
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                }}
              >
                {scene.eraLabel}
              </span>
            )}
          </div>
          <h1
            style={{
              fontFamily: "'Instrument Sans', sans-serif",
              fontSize: isVertical ? 60 : isSquare ? 50 : 62,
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
            <p
              style={{
                fontSize: isVertical ? 27 : 23,
                lineHeight: 1.42,
                color: theme.muted,
                margin: 0,
                maxWidth: 960,
              }}
            >
              {scene.subheadline}
            </p>
          )}
        </div>

        {scene.accentMetric && (
          <div
            style={{
              backgroundColor: theme.surface,
              border: `1.5px solid ${theme.border}`,
              borderRadius: 22,
              padding: '20px 28px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: isVertical ? 'flex-start' : 'flex-end',
            }}
          >
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 15,
                color: theme.muted,
                letterSpacing: '0.1em',
              }}
            >
              {scene.accentMetricLabel || 'IMPACT'}
            </span>
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: 48,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: theme.ink,
                marginTop: 4,
              }}
            >
              {scene.accentMetric}
            </span>
          </div>
        )}
      </div>

      {/* Animated Timeline Track + Milestone Cards */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: isVertical ? 'column' : 'row',
          gap: isVertical ? 26 : 24,
          paddingTop: isVertical ? 0 : 40,
          paddingLeft: isVertical ? 46 : 0,
        }}
      >
        {/* Connecting Spine */}
        {isVertical ? (
          <div
            style={{
              position: 'absolute',
              left: 14,
              top: 16,
              bottom: 16,
              width: 4,
              backgroundColor: theme.border,
              borderRadius: 99,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: '100%',
                height: `${spineProgress * 100}%`,
                backgroundColor: theme.accent,
              }}
            />
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              left: 24,
              right: 24,
              top: 14,
              height: 4,
              backgroundColor: theme.border,
              borderRadius: 99,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${spineProgress * 100}%`,
                backgroundColor: theme.accent,
              }}
            />
          </div>
        )}

        {milestones.map((m, idx) => {
          const cardSpring = spring({
            frame: Math.max(0, frame - 12 - idx * 9),
            fps,
            config: springCfg,
          });
          const active = Boolean(m.highlight);

          return (
            <div
              key={`${m.year}-${idx}`}
              style={{
                position: 'relative',
                flex: 1,
                backgroundColor: active ? theme.ink : theme.surface,
                color: active ? theme.bg : theme.ink,
                border: `1.5px solid ${active ? theme.accent : theme.border}`,
                borderRadius: 24,
                padding: isVertical ? '28px 30px' : '30px 28px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                opacity: cardSpring,
                transform: `translateY(${interpolate(cardSpring, [0, 1], [26, 0])}px)`,
                boxShadow: theme.isDark ? 'none' : '0 14px 36px rgba(17,17,19,0.045)',
              }}
            >
              {/* Timeline Anchor Dot */}
              <div
                style={{
                  position: 'absolute',
                  top: isVertical ? 34 : -34,
                  left: isVertical ? -40 : 28,
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: active ? theme.accent : theme.surface,
                  border: `4px solid ${active ? theme.accent : theme.ink}`,
                }}
              />

              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 18,
                  fontWeight: 600,
                  color: active ? theme.accent : theme.accent,
                }}
              >
                {m.year}
              </span>
              <h3
                style={{
                  fontFamily: "'Instrument Sans', sans-serif",
                  fontSize: isVertical ? 34 : 30,
                  fontWeight: 600,
                  letterSpacing: '-0.03em',
                  margin: 0,
                  lineHeight: 1.15,
                }}
              >
                {m.title}
              </h3>
              <p
                style={{
                  fontSize: isVertical ? 24 : 21,
                  lineHeight: 1.4,
                  margin: 0,
                  color: active ? 'rgba(250,248,244,0.78)' : theme.muted,
                }}
              >
                {m.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
