import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { KineScene, Pacing, StudioTheme } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  theme: StudioTheme;
  pacing: Pacing;
}

export const ProductLaunchScene: React.FC<Props> = ({ scene, theme, pacing }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  const headerSpring = spring({ frame, fps, config: springCfg });
  const mockupSpring = spring({ frame: Math.max(0, frame - 8), fps, config: springCfg });
  const sheenX = interpolate(frame, [10, 130], [-40, 140], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const mockup = scene.uiMockup || {
    windowTitle: 'Studio Preview',
    urlBar: 'kine.app/studio',
    heroMetric: scene.accentMetric || '60 FPS',
    heroMetricLabel: scene.accentMetricLabel || 'NATIVE ENGINE',
    features: [
      { title: 'Zero Cloud GPUs', desc: 'Render straight in Chrome or Safari.', tag: 'WebCodecs' },
      { title: 'Instant Themes', desc: 'Re-skin your entire deck in one click.', tag: '4 Palettes' },
    ],
    ctaLabel: 'Open Studio →',
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: isVertical || isSquare ? '1fr' : '1fr 1.15fr',
        gap: isVertical ? 36 : 44,
        alignItems: 'center',
        height: '100%',
      }}
    >
      {/* Editorial Copy Column */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          opacity: headerSpring,
          transform: `translateY(${interpolate(headerSpring, [0, 1], [26, 0])}px)`,
        }}
      >
        <h1
          style={{
            fontFamily: "'Instrument Sans', sans-serif",
            fontSize: isVertical ? 68 : isSquare ? 56 : 74,
            fontWeight: 600,
            letterSpacing: '-0.045em',
            lineHeight: 1.03,
            margin: 0,
            color: theme.ink,
          }}
        >
          {scene.headline}
        </h1>
        {scene.subheadline && (
          <p
            style={{
              fontSize: isVertical ? 28 : 24,
              lineHeight: 1.44,
              color: theme.muted,
              margin: 0,
            }}
          >
            {scene.subheadline}
          </p>
        )}

        {mockup.ctaLabel && (
          <div style={{ marginTop: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: theme.ink,
                color: theme.bg,
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 26 : 24,
                fontWeight: 500,
                padding: '16px 32px',
                borderRadius: 999,
              }}
            >
              {mockup.ctaLabel}
            </span>
          </div>
        )}
      </div>

      {/* Elevated Minimalist UI Window Mockup with Sweeping Specular Sheen */}
      <div
        style={{
          position: 'relative',
          backgroundColor: theme.surface,
          border: `1.5px solid ${theme.border}`,
          borderRadius: 28,
          overflow: 'hidden',
          opacity: mockupSpring,
          transform: `translateY(${interpolate(mockupSpring, [0, 1], [34, 0])}px) scale(${interpolate(mockupSpring, [0, 1], [0.96, 1])})`,
          boxShadow: theme.isDark
            ? '0 24px 70px rgba(0,0,0,0.45)'
            : '0 26px 70px rgba(17,17,19,0.08)',
        }}
      >
        {/* Sweeping Spotlight Sheen */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(115deg, transparent ${sheenX - 18}%, ${theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)'} ${sheenX}%, transparent ${sheenX + 18}%)`,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        />

        {/* Window Chrome Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: `1px solid ${theme.border}`,
            backgroundColor: theme.surfaceAlt,
          }}
        >
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#E04F33' }} />
            <div style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#EAB308' }} />
            <div style={{ width: 12, height: 12, borderRadius: 99, backgroundColor: '#22C55E' }} />
          </div>
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 15,
              color: theme.muted,
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              padding: '5px 18px',
              borderRadius: 999,
            }}
          >
            {mockup.urlBar || mockup.windowTitle}
          </span>
          <span
            style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 14,
              color: theme.positive,
              fontWeight: 600,
            }}
          >
            ● LIVE
          </span>
        </div>

        {/* Mockup Interior */}
        <div style={{ padding: isVertical ? 30 : 32, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {mockup.heroMetric && (
            <div
              style={{
                backgroundColor: theme.surfaceAlt,
                border: `1px solid ${theme.border}`,
                borderRadius: 20,
                padding: '22px 26px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 14,
                    letterSpacing: '0.1em',
                    color: theme.muted,
                  }}
                >
                  {mockup.heroMetricLabel || 'STUDIO METRIC'}
                </div>
                <div
                  style={{
                    fontFamily: "'Instrument Sans', sans-serif",
                    fontSize: isVertical ? 54 : 58,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    color: theme.accent,
                    lineHeight: 1.05,
                    marginTop: 4,
                  }}
                >
                  {mockup.heroMetric}
                </div>
              </div>
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 16,
                  color: theme.ink,
                  padding: '10px 16px',
                  borderRadius: 12,
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                }}
              >
                {mockup.windowTitle}
              </div>
            </div>
          )}

          {/* Cascading Feature Pills */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mockup.features.slice(0, 3).map((feat, idx) => {
              const fSpring = spring({
                frame: Math.max(0, frame - 16 - idx * 8),
                fps,
                config: springCfg,
              });
              return (
                <div
                  key={feat.title + idx}
                  style={{
                    backgroundColor: theme.surfaceAlt,
                    border: `1px solid ${theme.border}`,
                    borderRadius: 18,
                    padding: '18px 22px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    opacity: fSpring,
                    transform: `translateX(${interpolate(fSpring, [0, 1], [28, 0])}px)`,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "'Instrument Sans', sans-serif",
                        fontSize: isVertical ? 26 : 24,
                        fontWeight: 600,
                        color: theme.ink,
                      }}
                    >
                      {feat.title}
                    </div>
                    <div style={{ fontSize: isVertical ? 20 : 19, color: theme.muted, marginTop: 3 }}>
                      {feat.desc}
                    </div>
                  </div>
                  {feat.tag && (
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 15,
                        fontWeight: 600,
                        color: theme.accent,
                        backgroundColor: theme.accentSoft,
                        padding: '6px 14px',
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      {feat.tag}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
