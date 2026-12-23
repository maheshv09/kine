import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { AtmosphereVfx, KineScene, Pacing } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';

interface Props {
  scene: KineScene;
  sceneIndex: number;
  totalScenes: number;
  sceneDurationFrames: number;
  pacing: Pacing;
  brandTag?: string;
  showWatermark?: boolean;
}

/** Deterministic pseudo-random in [0, 1) */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

const AtmosphereOverlay: React.FC<{
  kind: AtmosphereVfx;
  frame: number;
  fps: number;
  moodColor: string;
}> = ({ kind, frame, fps, moodColor }) => {
  if (kind === 'none') return null;
  const t = frame / fps;

  if (kind === 'rain') {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {/* Subtle moody monsoon storm flash */}
        <rect
          width="1920"
          height="1080"
          fill="#BAE6FD"
          opacity={Math.pow(Math.max(0, Math.sin(t * 2.1 + 1.2)), 26) * 0.16}
        />
        {Array.from({ length: 64 }).map((_, i) => {
          const depth = 0.45 + hash(i + 1) * 0.55;
          const speed = 920 * depth;
          const xBase = hash(i + 20) * 2300 - 150;
          const yOffset = hash(i + 50) * 1280;
          const y = ((yOffset + t * speed) % 1280) - 100;
          const x = xBase - (y * 0.22);
          const len = 42 + depth * 56;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x - len * 0.22}
              y2={y + len}
              stroke="#E0F2FE"
              strokeWidth={1.2 + depth * 1.4}
              strokeOpacity={0.22 + depth * 0.32}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    );
  }

  if (kind === 'sunbeams') {
    const rot = Math.sin(t * 0.4) * 5;
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <defs>
          <radialGradient id="kineSunGlow" cx="85%" cy="12%" r="68%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.45" />
            <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#kineSunGlow)" />
        <g transform={`rotate(${rot} 1680 80)`} opacity={0.22}>
          {[-28, -14, 0, 14, 26].map((deg, idx) => (
            <polygon
              key={idx}
              points="1680,80 1200,1180 1380,1180"
              fill="#FEF3C7"
              transform={`rotate(${deg} 1680 80)`}
            />
          ))}
        </g>
        {Array.from({ length: 28 }).map((_, i) => {
          const bx = hash(i + 3) * 1920;
          const by = hash(i + 9) * 1080;
          const dx = Math.sin(t * 0.7 + i) * 32;
          const dy = Math.cos(t * 0.55 + i) * 24;
          return (
            <circle
              key={i}
              cx={bx + dx}
              cy={by + dy}
              r={2.5 + hash(i + 40) * 5}
              fill="#FEF08A"
              opacity={0.18 + Math.abs(Math.sin(t + i)) * 0.25}
            />
          );
        })}
      </svg>
    );
  }

  if (kind === 'snow') {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {Array.from({ length: 54 }).map((_, i) => {
          const depth = 0.4 + hash(i + 4) * 0.6;
          const xBase = hash(i + 17) * 1920;
          const yStart = hash(i + 31) * 1160;
          const y = ((yStart + t * (95 + depth * 110)) % 1160) - 40;
          const x = xBase + Math.sin(t * (1.2 + depth) + i) * (28 + depth * 22);
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.2 + depth * 5.2}
              fill="#FFFFFF"
              opacity={0.35 + depth * 0.5}
            />
          );
        })}
      </svg>
    );
  }

  if (kind === 'embers') {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {Array.from({ length: 42 }).map((_, i) => {
          const depth = 0.4 + hash(i + 7) * 0.6;
          const xBase = hash(i + 15) * 1920;
          const yStart = hash(i + 29) * 1180;
          const y = 1140 - ((yStart + t * (120 + depth * 140)) % 1180);
          const x = xBase + Math.sin(t * 2 + i * 1.4) * 34;
          const col = i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#FB923C' : moodColor;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2.5 + depth * 5.5}
              fill={col}
              opacity={(0.25 + depth * 0.55) * (0.65 + 0.35 * Math.sin(t * 5 + i))}
            />
          );
        })}
      </svg>
    );
  }

  if (kind === 'petals') {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {Array.from({ length: 34 }).map((_, i) => {
          const depth = 0.45 + hash(i + 5) * 0.55;
          const xBase = hash(i + 11) * 2040;
          const yStart = hash(i + 22) * 1160;
          const y = ((yStart + t * (85 + depth * 75)) % 1160) - 40;
          const x = xBase + Math.sin(t * 1.4 + i) * 58 - t * 25;
          const rot = (t * 60 + i * 47) % 360;
          const col = i % 2 === 0 ? '#FDBA74' : '#FDA4AF';
          return (
            <ellipse
              key={i}
              cx={((x % 2040) + 2040) % 2040 - 60}
              cy={y}
              rx={5 + depth * 6}
              ry={3 + depth * 3}
              fill={col}
              opacity={0.35 + depth * 0.4}
              transform={`rotate(${rot} ${((x % 2040) + 2040) % 2040 - 60} ${y})`}
            />
          );
        })}
      </svg>
    );
  }

  if (kind === 'stars') {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {Array.from({ length: 65 }).map((_, i) => {
          const cx = hash(i + 1) * 1920;
          const cy = hash(i + 70) * 1080;
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * (1.2 + hash(i + 5) * 2) + i));
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={1.5 + hash(i + 12) * 2.8}
              fill={i % 5 === 0 ? '#BAE6FD' : '#FFFFFF'}
              opacity={twinkle * 0.75}
            />
          );
        })}
      </svg>
    );
  }

  // Default: warm dreamy cinema bokeh light orbs
  return (
    <svg
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      {Array.from({ length: 18 }).map((_, i) => {
        const bx = hash(i + 8) * 1920;
        const by = hash(i + 24) * 1080;
        const dx = Math.sin(t * 0.45 + i * 1.1) * 44;
        const dy = Math.cos(t * 0.38 + i * 0.9) * 32;
        return (
          <circle
            key={i}
            cx={bx + dx}
            cy={by + dy}
            r={18 + hash(i + 41) * 44}
            fill={i % 2 === 0 ? moodColor : '#FEF3C7'}
            opacity={0.07 + Math.abs(Math.sin(t * 0.8 + i)) * 0.08}
          />
        );
      })}
    </svg>
  );
};

/** Word-by-word karaoke captions synced smoothly across the scene's voiceover span */
const KaraokeSubtitles: React.FC<{
  script: string;
  frame: number;
  durationFrames: number;
  accentColor: string;
  isVertical: boolean;
}> = ({ script, frame, durationFrames, accentColor, isVertical }) => {
  const words = script.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  // Speech window: starts ~6 frames in and finishes ~18 frames before scene end
  const activeSpan = Math.max(30, durationFrames - 24);
  const progress = Math.min(0.999, Math.max(0, (frame - 6) / activeSpan));
  const currentWordIndex = Math.floor(progress * words.length);

  // Show a crisp rolling 6-word broadcast subtitle chunk
  const chunkSize = isVertical ? 5 : 7;
  const chunkIndex = Math.floor(currentWordIndex / chunkSize);
  const chunkStart = chunkIndex * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        width: '100%',
      }}
    >
      <div
        style={{
          backgroundColor: 'rgba(10, 12, 18, 0.72)',
          backdropFilter: 'blur(14px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 20,
          padding: isVertical ? '18px 28px' : '16px 32px',
          maxWidth: isVertical ? '92%' : '76%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: isVertical ? '8px 12px' : '6px 12px',
          boxShadow: '0 16px 44px rgba(0, 0, 0, 0.38)',
        }}
      >
        {visibleWords.map((word, idx) => {
          const absIdx = chunkStart + idx;
          const isCurrent = absIdx === currentWordIndex;
          const isSpoken = absIdx < currentWordIndex;
          return (
            <span
              key={`${word}-${absIdx}`}
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 38 : 34,
                fontWeight: isCurrent ? 600 : 500,
                letterSpacing: '-0.02em',
                color: isCurrent ? '#FFFFFF' : isSpoken ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.52)',
                backgroundColor: isCurrent ? accentColor : 'transparent',
                padding: isCurrent ? '2px 10px' : '2px 2px',
                borderRadius: 10,
                transform: isCurrent ? 'scale(1.06)' : 'scale(1)',
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const CinematicExplainerScene: React.FC<Props> = ({
  scene,
  sceneIndex,
  totalScenes,
  sceneDurationFrames,
  pacing,
  brandTag = 'kine.',
  showWatermark = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const isSquare = Math.abs(height - width) < 20;
  const springCfg = getSpringConfig(pacing);

  // Smooth cinema cross-dissolve (14 frames in, 12 frames out)
  const fadeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const fadeOut =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 12, sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;
  const sceneOpacity = fadeIn * fadeOut;

  // Silky 60fps Ken Burns camera motion
  const camProgress = interpolate(frame, [0, sceneDurationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.sin),
  });
  const cam = scene.cameraMotion || (sceneIndex % 2 === 0 ? 'zoom-in' : 'pan-right');

  let scale = 1.08;
  let tx = 0;
  let ty = 0;
  if (cam === 'zoom-in') {
    scale = interpolate(camProgress, [0, 1], [1.04, 1.15]);
  } else if (cam === 'zoom-out') {
    scale = interpolate(camProgress, [0, 1], [1.16, 1.04]);
  } else if (cam === 'pan-left') {
    scale = 1.13;
    tx = interpolate(camProgress, [0, 1], [2.8, -2.8]);
  } else if (cam === 'pan-right') {
    scale = 1.13;
    tx = interpolate(camProgress, [0, 1], [-2.8, 2.8]);
  } else if (cam === 'drift-up') {
    scale = 1.12;
    ty = interpolate(camProgress, [0, 1], [2.4, -2.4]);
  }

  const moodColor = scene.moodColor || '#E04F33';
  const atmosphere: AtmosphereVfx = scene.atmosphere || 'bokeh';
  const isPortraitCard = scene.imageFit === 'portrait-card' && !isVertical;

  const titleSpring = spring({ frame: Math.max(0, frame - 6), fps, config: springCfg });
  const statSpring = spring({ frame: Math.max(0, frame - 14), fps, config: springCfg });
  const padX = isVertical ? 56 : isSquare ? 64 : 88;
  const padY = isVertical ? 74 : 52;
  const sceneProgress = Math.min(1, Math.max(0, frame / Math.max(1, sceneDurationFrames)));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0A0D14',
        color: '#FAF8F4',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        opacity: sceneOpacity,
      }}
    >
      {/* BACKGROUND CINEMATIC VISUAL LAYER */}
      {scene.imageUrl ? (
        isPortraitCard ? (
          <>
            {/* Blurred ambient cinema backdrop derived from the portrait itself */}
            <AbsoluteFill style={{ overflow: 'hidden' }}>
              <Img
                src={scene.imageUrl}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  filter: 'blur(38px) brightness(0.42) saturate(1.3)',
                  transform: `scale(${(scale + 0.08).toFixed(4)})`,
                }}
              />
            </AbsoluteFill>
            {/* Floating Crisp Editorial Portrait Frame on Right */}
            <div
              style={{
                position: 'absolute',
                right: padX,
                top: '13%',
                bottom: '21%',
                width: isSquare ? '40%' : '36%',
                borderRadius: 28,
                overflow: 'hidden',
                border: `2px solid rgba(255,255,255,0.2)`,
                boxShadow: '0 32px 90px rgba(0, 0, 0, 0.55)',
                transform: `translateY(${interpolate(titleSpring, [0, 1], [24, 0])}px) scale(${interpolate(camProgress, [0, 1], [1, 1.04])})`,
              }}
            >
              <Img
                src={scene.imageUrl}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center 18%',
                }}
              />
            </div>
          </>
        ) : (
          <AbsoluteFill style={{ overflow: 'hidden' }}>
            <Img
              src={scene.imageUrl}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center 35%',
                transform: `scale(${scale.toFixed(4)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`,
              }}
            />
          </AbsoluteFill>
        )
      ) : (
        /* Rich fallback cinematic gradient when no external image is attached */
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 75% 25%, ${moodColor}55 0%, #0E1525 58%, #070A12 100%)`,
          }}
        />
      )}

      {/* CINEMATIC COLOR GRADE & READABILITY SCRIMS */}
      <AbsoluteFill
        style={{
          background: isPortraitCard
            ? `linear-gradient(95deg, rgba(8,10,16,0.92) 0%, rgba(8,10,16,0.68) 54%, rgba(8,10,16,0.22) 100%)`
            : `linear-gradient(180deg, rgba(8,10,16,0.62) 0%, rgba(8,10,16,0.18) 38%, rgba(8,10,16,0.34) 64%, rgba(8,10,16,0.88) 100%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Subtle warm mood tint vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 20% 80%, ${moodColor}30 0%, transparent 55%)`,
          pointerEvents: 'none',
        }}
      />

      {/* LIVE 60FPS ATMOSPHERIC VFX OVERLAY (RAIN / SUNBEAMS / SNOW / EMBERS / PETALS / STARS / BOKEH) */}
      <AtmosphereOverlay kind={atmosphere} frame={frame} fps={fps} moodColor={moodColor} />

      {/* FOREGROUND EDITORIAL OVERLAY UI */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 54 : 38,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Documentary Header Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              backgroundColor: 'rgba(10, 12, 18, 0.56)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: 999,
              padding: '8px 18px',
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 999,
                backgroundColor: moodColor,
                boxShadow: `0 0 12px ${moodColor}`,
              }}
            />
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: isVertical ? 20 : 17,
                fontWeight: 500,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#F8FAFC',
              }}
            >
              {scene.badge || `CHAPTER 0${sceneIndex + 1}`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {showWatermark && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 15,
                  color: 'rgba(255,255,255,0.8)',
                  backgroundColor: 'rgba(10,12,18,0.55)',
                  border: '1px solid rgba(255,255,255,0.16)',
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
                color: '#FFFFFF',
                textShadow: '0 2px 12px rgba(0,0,0,0.45)',
              }}
            >
              {brandTag}
            </span>
          </div>
        </div>

        {/* Center / Lower-Third Editorial Headline + Floating Hero Stat */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical || isPortraitCard ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isVertical || isPortraitCard ? 'flex-start' : 'flex-end',
            gap: 24,
            maxWidth: isPortraitCard ? '54%' : '100%',
            marginTop: 'auto',
            marginBottom: isVertical ? 32 : 24,
          }}
        >
          <div
            style={{
              maxWidth: isPortraitCard ? '100%' : isVertical ? '100%' : '72%',
              opacity: titleSpring,
              transform: `translateY(${interpolate(titleSpring, [0, 1], [28, 0])}px)`,
            }}
          >
            <div
              style={{
                width: 56,
                height: 4,
                borderRadius: 99,
                backgroundColor: moodColor,
                marginBottom: 16,
              }}
            />
            <h1
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 70 : isSquare ? 58 : 74,
                fontWeight: 600,
                lineHeight: 1.03,
                letterSpacing: '-0.04em',
                margin: 0,
                color: '#FFFFFF',
                textShadow: '0 8px 34px rgba(0, 0, 0, 0.55)',
              }}
            >
              {scene.headline}
            </h1>
            {scene.subheadline && (
              <p
                style={{
                  fontSize: isVertical ? 28 : 24,
                  lineHeight: 1.4,
                  color: 'rgba(248, 250, 252, 0.88)',
                  marginTop: 14,
                  marginBottom: 0,
                  textShadow: '0 4px 18px rgba(0, 0, 0, 0.6)',
                }}
              >
                {scene.subheadline}
              </p>
            )}
          </div>

          {scene.accentMetric && (
            <div
              style={{
                backgroundColor: 'rgba(10, 12, 18, 0.68)',
                backdropFilter: 'blur(14px)',
                border: `1.5px solid ${moodColor}88`,
                borderRadius: 22,
                padding: isVertical ? '16px 26px' : '18px 30px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isVertical || isPortraitCard ? 'flex-start' : 'flex-end',
                opacity: statSpring,
                transform: `translateY(${interpolate(statSpring, [0, 1], [22, 0])}px)`,
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 14,
                  letterSpacing: '0.12em',
                  color: 'rgba(255,255,255,0.72)',
                  textTransform: 'uppercase',
                }}
              >
                {scene.accentMetricLabel || 'HIGHLIGHT'}
              </span>
              <span
                style={{
                  fontFamily: "'Instrument Sans', sans-serif",
                  fontSize: isVertical ? 52 : 56,
                  fontWeight: 600,
                  letterSpacing: '-0.04em',
                  color: '#FFFFFF',
                  lineHeight: 1.05,
                  marginTop: 4,
                }}
              >
                {scene.accentMetric}
              </span>
            </div>
          )}
        </div>

        {/* Synced Word-by-Word Karaoke Subtitles */}
        {scene.voiceoverScript && (
          <div style={{ marginBottom: 18 }}>
            <KaraokeSubtitles
              script={scene.voiceoverScript}
              frame={frame}
              durationFrames={sceneDurationFrames}
              accentColor={moodColor}
              isVertical={isVertical}
            />
          </div>
        )}

        {/* Razor-thin Cinema Chapter Progress Rail */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {Array.from({ length: totalScenes }).map((_, idx) => {
            const fill = idx < sceneIndex ? 1 : idx > sceneIndex ? 0 : sceneProgress;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 99,
                  backgroundColor: 'rgba(255, 255, 255, 0.22)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${fill * 100}%`,
                    height: '100%',
                    borderRadius: 99,
                    backgroundColor: idx === sceneIndex ? moodColor : '#FFFFFF',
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
