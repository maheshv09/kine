import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { StudioTheme } from '@kine/shared';

interface SceneChromeProps {
  theme: StudioTheme;
  badge?: string;
  brandTag?: string;
  sceneIndex: number;
  totalScenes: number;
  sceneDurationFrames: number;
  showGrid: boolean;
  showGrain: boolean;
  showWatermark?: boolean;
  children: React.ReactNode;
}

export const SceneChrome: React.FC<SceneChromeProps> = ({
  theme,
  badge,
  brandTag = 'kine.',
  sceneIndex,
  totalScenes,
  sceneDurationFrames,
  showGrid,
  showGrain,
  showWatermark = false,
  children,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;

  // Crisp 12-frame entrance & 10-frame exit crossfade
  const enterOpacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const exitOpacity =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 10, sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const opacity = enterOpacity * exitOpacity;

  const padX = isVertical ? 64 : isSquare ? 72 : 96;
  const padY = isVertical ? 84 : isSquare ? 64 : 60;
  const sceneProgress = Math.min(1, Math.max(0, frame / Math.max(1, sceneDurationFrames)));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.bg,
        color: theme.ink,
        fontFamily: "'Inter', -apple-system, sans-serif",
        overflow: 'hidden',
      }}
    >
      {/* Architectural hairline grid */}
      {showGrid && (
        <AbsoluteFill
          style={{
            backgroundImage: `linear-gradient(to right, ${theme.gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${theme.gridColor} 1px, transparent 1px)`,
            backgroundSize: isVertical ? '64px 64px' : '72px 72px',
          }}
        />
      )}

      {/* Subtle ambient editorial corner warmth */}
      <AbsoluteFill
        style={{
          background: theme.isDark
            ? `radial-gradient(circle at 85% 15%, ${theme.accentSoft} 0%, transparent 45%)`
            : `radial-gradient(circle at 88% 12%, ${theme.accentSoft} 0%, transparent 42%)`,
          opacity: 0.75,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle organic paper grain overlay */}
      {showGrain && (
        <AbsoluteFill
          style={{
            opacity: theme.isDark ? 0.04 : 0.03,
            backgroundImage:
              'radial-gradient(rgba(128,128,128,0.85) 1px, transparent 0)',
            backgroundSize: '14px 14px',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Main scene content container with crossfade */}
      <AbsoluteFill
        style={{
          opacity,
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: padY,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top editorial bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            marginBottom: isVertical ? 28 : 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: theme.accent,
              }}
            />
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: isVertical ? 22 : 18,
                fontWeight: 500,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
                color: theme.muted,
              }}
            >
              {badge || `SCENE 0${sceneIndex + 1}`}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
            }}
          >
            {showWatermark && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: isVertical ? 18 : 15,
                  color: theme.muted,
                  backgroundColor: theme.surface,
                  border: `1px solid ${theme.border}`,
                  padding: '6px 14px',
                  borderRadius: 999,
                }}
              >
                720p preview
              </span>
            )}
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 30 : 26,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: theme.ink,
              }}
            >
              {brandTag}
            </span>
          </div>
        </div>

        {/* Center Scene Body */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: 0,
          }}
        >
          {children}
        </div>

        {/* Bottom segmented chapter timeline rail */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginTop: isVertical ? 28 : 20,
          }}
        >
          {Array.from({ length: totalScenes }).map((_, idx) => {
            const fill =
              idx < sceneIndex ? 1 : idx > sceneIndex ? 0 : sceneProgress;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: 5,
                  borderRadius: 999,
                  backgroundColor: theme.border,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${fill * 100}%`,
                    height: '100%',
                    borderRadius: 999,
                    backgroundColor: idx === sceneIndex ? theme.accent : theme.ink,
                  }}
                />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
