import React from 'react';
import {
  AbsoluteFill,
  Img,
  Video,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {
  AtmosphereVfx,
  BRollShot,
  CameraMotion,
  KineScene,
  Pacing,
  WordTiming,
} from '@kine/shared';
import { getSpringConfig } from '@kine/shared';
import { WebGLShaderBackdrop } from '../components/WebGLShaderBackdrop';

interface Props {
  scene: KineScene;
  sceneIndex: number;
  totalScenes: number;
  sceneDurationFrames: number;
  pacing: Pacing;
  brandTag?: string;
  showWatermark?: boolean;
}

/** Smoothly rolls tabular numeric values inside strings like "800 mm", "12,000+", "45°C", "1732 AD" */
const AnimatedMetricValue: React.FC<{ value: string; progress: number }> = ({ value, progress }) => {
  // Do not roll historical years like "1732 AD" or "1892" from 0 -> keep years crisp!
  if (/^\d{4}(\s*(AD|BC|CE))?$/i.test(value.trim())) {
    return <>{value}</>;
  }
  const match = value.match(/^([^0-9-]*)([+-]?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return <>{value}</>;
  const [, prefix, numStr, suffix] = match;
  const hasComma = numStr.includes(',');
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  const target = Number(numStr.replace(/,/g, ''));
  if (!Number.isFinite(target)) return <>{value}</>;

  const current = target * progress;
  const formatted =
    decimals > 0
      ? current.toFixed(decimals)
      : hasComma
        ? Math.round(current).toLocaleString('en-US')
        : String(Math.round(current));

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
};

/** Subtle filmic weather overlay (sunbeams / rain / snow / embers / bokeh) — never blocks real photography */
const SubtleWeatherAtmosphere: React.FC<{
  atmosphere?: AtmosphereVfx;
  frame: number;
  fps: number;
}> = ({ atmosphere, frame, fps }) => {
  if (!atmosphere || atmosphere === 'none') return null;
  const t = frame / fps;

  if (atmosphere === 'sunbeams') {
    const sway = Math.sin(t * 0.6) * 4;
    return (
      <AbsoluteFill
        style={{
          background: `linear-gradient(${122 + sway}deg, rgba(255, 226, 154, 0.24) 0%, rgba(255, 200, 110, 0.08) 38%, transparent 72%)`,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
    );
  }

  const count = atmosphere === 'rain' ? 42 : 24;
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {items.map((i) => {
        const seedX = ((i * 73 + 19) % 100);
        const speed = atmosphere === 'rain' ? 135 : atmosphere === 'snow' ? 24 : 16;
        const y = (((i * 41) + t * speed) % 112) - 6;
        if (atmosphere === 'rain') {
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${seedX}%`,
                top: `${y}%`,
                width: 1.5,
                height: 36,
                background: 'linear-gradient(180deg, transparent, rgba(224,242,254,0.45))',
                transform: 'rotate(11deg)',
              }}
            />
          );
        }
        const size = atmosphere === 'bokeh' ? 14 + (i % 4) * 8 : 5 + (i % 3) * 2;
        const color =
          atmosphere === 'embers'
            ? 'rgba(251, 146, 60, 0.65)'
            : atmosphere === 'petals'
              ? 'rgba(251, 207, 232, 0.6)'
              : 'rgba(255, 255, 255, 0.55)';
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${(seedX + Math.sin(t + i) * 3 + 100) % 100}%`,
              top: `${y}%`,
              width: size,
              height: size,
              borderRadius: 999,
              backgroundColor: color,
              filter: atmosphere === 'bokeh' ? 'blur(4px)' : undefined,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const KineticHeadline: React.FC<{
  headline: string;
  highlightKeyword?: string;
  moodColor: string;
  frame: number;
  fps: number;
  fontSize: number;
}> = ({ headline, highlightKeyword, moodColor, frame, fps, fontSize }) => {
  const words = headline.split(/\s+/).filter(Boolean);
  const targetLower = highlightKeyword?.trim().toLowerCase();
  let matchIdx = -1;
  if (targetLower) {
    matchIdx = words.findIndex((w) => w.toLowerCase().includes(targetLower));
  }
  if (matchIdx === -1 && words.length > 0) {
    let bestLen = 0;
    words.forEach((w, i) => {
      const clean = w.replace(/[^a-zA-Z0-9]/g, '');
      if (clean.length > bestLen) {
        bestLen = clean.length;
        matchIdx = i;
      }
    });
  }

  return (
    <h1
      style={{
        fontFamily: "'Instrument Sans', sans-serif",
        fontSize,
        fontWeight: 600,
        lineHeight: 1.05,
        letterSpacing: '-0.038em',
        margin: 0,
        color: '#FFFFFF',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px 13px',
      }}
    >
      {words.map((word, idx) => {
        const wSpring = spring({
          frame: Math.max(0, frame - 2 - idx * 2),
          fps,
          config: { damping: 18, stiffness: 210, mass: 0.75 },
        });
        const isAccent = idx === matchIdx;
        return (
          <span
            key={`${word}-${idx}`}
            style={{
              display: 'inline-block',
              opacity: wSpring,
              transform: `translateY(${interpolate(wSpring, [0, 1], [22, 0])}px)`,
              padding: isAccent ? '2px 15px 5px 15px' : '0',
              borderRadius: isAccent ? 13 : 0,
              background: isAccent
                ? `linear-gradient(135deg, ${moodColor}EE 0%, #6D5EF6DD 100%)`
                : 'transparent',
              boxShadow: isAccent ? `0 10px 28px ${moodColor}55` : 'none',
              textShadow: isAccent ? 'none' : '0 4px 24px rgba(0,0,0,0.75)',
            }}
          >
            {word}
          </span>
        );
      })}
    </h1>
  );
};

const DocumentaryCaptions: React.FC<{
  script: string;
  wordTimings?: WordTiming[];
  frame: number;
  fps: number;
  durationFrames: number;
  accentColor: string;
  isVertical: boolean;
}> = ({ script, wordTimings, frame, fps, durationFrames, accentColor, isVertical }) => {
  const words =
    wordTimings && wordTimings.length > 0
      ? wordTimings.map((w) => w.word)
      : script.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const currentSec = frame / fps;
  let currentWordIndex = 0;

  if (wordTimings && wordTimings.length > 0) {
    const found = wordTimings.findIndex((wt) => currentSec < wt.endSec);
    currentWordIndex = found === -1 ? wordTimings.length - 1 : found;
  } else {
    const activeSpan = Math.max(30, durationFrames - 18);
    const progress = Math.min(0.999, Math.max(0, (frame - 4) / activeSpan));
    currentWordIndex = Math.floor(progress * words.length);
  }

  const chunkSize = isVertical ? 4 : 6;
  const chunkStart = Math.floor(currentWordIndex / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
      <div
        style={{
          background: 'rgba(10, 12, 18, 0.78)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 22,
          padding: isVertical ? '14px 24px' : '12px 28px',
          maxWidth: isVertical ? '94%' : '80%',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: isVertical ? '6px 10px' : '6px 12px',
          boxShadow: '0 18px 48px rgba(0, 0, 0, 0.5)',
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
                fontSize: isVertical ? 36 : 30,
                fontWeight: isCurrent ? 600 : 500,
                letterSpacing: '-0.02em',
                color: isCurrent
                  ? '#FFFFFF'
                  : isSpoken
                    ? 'rgba(248, 250, 252, 0.94)'
                    : 'rgba(203, 213, 225, 0.62)',
                background: isCurrent ? accentColor : 'transparent',
                padding: isCurrent ? '2px 12px 4px 12px' : '2px 2px',
                borderRadius: 10,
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

function computeKenBurnsTransform(
  motion: CameraMotion | undefined,
  progress: number,
  shotIndex: number
): string {
  const mode =
    motion ||
    (['zoom-in', 'pan-right', 'zoom-out', 'pan-left'] as CameraMotion[])[shotIndex % 4];
  switch (mode) {
    case 'zoom-out': {
      const s = interpolate(progress, [0, 1], [1.14, 1.03]);
      return `scale(${s.toFixed(4)})`;
    }
    case 'pan-left': {
      const x = interpolate(progress, [0, 1], [2.4, -2.4]);
      return `scale(1.11) translateX(${x.toFixed(2)}%)`;
    }
    case 'pan-right': {
      const x = interpolate(progress, [0, 1], [-2.4, 2.4]);
      return `scale(1.11) translateX(${x.toFixed(2)}%)`;
    }
    case 'drift-up': {
      const y = interpolate(progress, [0, 1], [2.2, -2.2]);
      return `scale(1.1) translateY(${y.toFixed(2)}%)`;
    }
    case 'zoom-in':
    default: {
      const s = interpolate(progress, [0, 1], [1.03, 1.14]);
      return `scale(${s.toFixed(4)})`;
    }
  }
}

const FullBleedMediaShot: React.FC<{
  shot: BRollShot;
  transform: string;
  isVertical: boolean;
}> = ({ shot, transform, isVertical }) => {
  const isPortraitPhotoOnWide = !isVertical && shot.imageFit === 'portrait-card';

  const mediaStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: isPortraitPhotoOnWide ? 'contain' : 'cover',
    objectPosition: shot.imageFit === 'portrait-card' ? 'center 18%' : 'center 38%',
    filter: 'contrast(1.05) saturate(1.08)',
    transform,
  };

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0B0D14' }}>
      {/* Soft blurred ambient fill behind portrait biographies on 16:9 widescreen so nothing crops heads! */}
      {isPortraitPhotoOnWide && shot.imageUrl && (
        <Img
          src={shot.imageUrl}
          style={{
            position: 'absolute',
            inset: -40,
            width: 'calc(100% + 80px)',
            height: 'calc(100% + 80px)',
            objectFit: 'cover',
            filter: 'blur(34px) brightness(0.48) saturate(1.2)',
          }}
        />
      )}
      {shot.videoUrl ? (
        <Video src={shot.videoUrl} muted loop style={mediaStyle} />
      ) : shot.imageUrl ? (
        <Img src={shot.imageUrl} style={mediaStyle} />
      ) : null}
    </AbsoluteFill>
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

  const moodColor = scene.moodColor || '#6D5EF6';

  // Collect verified real B-Roll shots — NEVER interrupt real photos/videos with unrelated sci-fi globes/swirls!
  const shots: BRollShot[] = [];
  if (scene.bRollShots && scene.bRollShots.length > 0) {
    shots.push(...scene.bRollShots.filter((s) => Boolean(s.imageUrl || s.videoUrl)));
  } else if (scene.videoUrl || scene.imageUrl) {
    shots.push({
      imageUrl: scene.imageUrl,
      videoUrl: scene.videoUrl,
      imageFit: scene.imageFit,
      attribution: scene.imageAttribution,
    });
  }

  const shotCount = Math.max(1, shots.length);
  const shotDuration = Math.max(60, Math.ceil(sceneDurationFrames / shotCount));
  const activeShotIndex = Math.min(shots.length - 1, Math.floor(frame / shotDuration));
  const shotFrame = frame - Math.max(0, activeShotIndex) * shotDuration;
  const shotProg = Math.min(1, Math.max(0, shotFrame / Math.max(1, shotDuration)));

  const activeShot = activeShotIndex >= 0 ? shots[activeShotIndex] : undefined;
  const cutFlash =
    activeShotIndex > 0
      ? interpolate(shotFrame, [0, 5, 16], [0, 0.24, 0], { extrapolateRight: 'clamp' })
      : 0;

  const statSpring = spring({ frame: Math.max(0, frame - 8), fps, config: springCfg });
  const sceneEnter = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const sceneExit =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 10, sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
        })
      : 1;

  const padX = isVertical ? 52 : isSquare ? 62 : 84;
  const padY = isVertical ? 64 : 46;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070910',
        color: '#FFFFFF',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        opacity: sceneEnter * sceneExit,
      }}
    >
      {/* LAYER 1: FULL-BLEED VERIFIED HD PHOTOGRAPHY / VIDEO B-ROLL (OR SHADER FALLBACK IF NO MEDIA) */}
      {activeShot ? (
        <FullBleedMediaShot
          shot={activeShot}
          transform={computeKenBurnsTransform(scene.cameraMotion, shotProg, sceneIndex + activeShotIndex)}
          isVertical={isVertical}
        />
      ) : (
        <WebGLShaderBackdrop
          shader={scene.shaderBackdrop || 'aurora-silk'}
          moodColor={moodColor}
          audioLevel={0.4}
          intensity={0.9}
        />
      )}

      {/* LAYER 2: SUBTLE NATURAL WEATHER ATMOSPHERE (SUNBEAMS / RAIN / SNOW) */}
      <SubtleWeatherAtmosphere atmosphere={scene.atmosphere} frame={frame} fps={fps} />

      {/* SUBTLE WARM LIGHT-LEAK ON MULTI-SHOT B-ROLL CUTS */}
      {cutFlash > 0.01 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(110deg, transparent 20%, ${moodColor} 52%, #FFFFFF 60%, transparent 85%)`,
            opacity: cutFlash,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* CINEMA READABILITY GRADIENT SCRIM */}
      <AbsoluteFill
        style={{
          background: isVertical
            ? 'linear-gradient(180deg, rgba(6,8,14,0.45) 0%, rgba(6,8,14,0.04) 36%, rgba(6,8,14,0.52) 68%, rgba(6,8,14,0.92) 100%)'
            : 'linear-gradient(180deg, rgba(6,8,14,0.42) 0%, rgba(6,8,14,0.05) 38%, rgba(6,8,14,0.68) 76%, rgba(6,8,14,0.92) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* LAYER 3: CLEAN EDITORIAL DOCUMENTARY GRAPHICS & WORD-SYNCED CAPTIONS */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 64 : 36,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Clean Chapter Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              backgroundColor: 'rgba(10, 12, 20, 0.62)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: 999,
              padding: '8px 18px',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: moodColor,
                boxShadow: `0 0 10px ${moodColor}`,
              }}
            />
            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: isVertical ? 17 : 14,
                fontWeight: 600,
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
                  fontSize: 13,
                  color: 'rgba(226,232,240,0.88)',
                  backgroundColor: 'rgba(12,14,24,0.62)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  padding: '5px 13px',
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
                textShadow: '0 2px 12px rgba(0,0,0,0.55)',
              }}
            >
              {brandTag}
            </span>
          </div>
        </div>

        {/* Lower-Third Documentary Headline + Stat Card */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isVertical ? 'flex-start' : 'flex-end',
            gap: 22,
            marginTop: 'auto',
            marginBottom: isVertical ? 26 : 22,
          }}
        >
          <div style={{ maxWidth: isVertical ? '100%' : '68%' }}>
            <KineticHeadline
              headline={scene.headline}
              highlightKeyword={scene.highlightKeyword}
              moodColor={moodColor}
              frame={frame}
              fps={fps}
              fontSize={isVertical ? 58 : isSquare ? 48 : 56}
            />

            {scene.subheadline && (
              <p
                style={{
                  fontSize: isVertical ? 24 : 21,
                  lineHeight: 1.4,
                  color: 'rgba(241, 245, 249, 0.92)',
                  marginTop: 12,
                  marginBottom: 0,
                  textShadow: '0 3px 18px rgba(0, 0, 0, 0.85)',
                }}
              >
                {scene.subheadline}
              </p>
            )}
          </div>

          {scene.accentMetric && (
            <div
              style={{
                background: 'rgba(12, 14, 24, 0.78)',
                backdropFilter: 'blur(16px)',
                border: `1.5px solid ${moodColor}BB`,
                borderRadius: 20,
                padding: isVertical ? '12px 22px' : '14px 26px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isVertical ? 'flex-start' : 'flex-end',
                boxShadow: '0 18px 44px rgba(0,0,0,0.52)',
                opacity: statSpring,
                transform: `translateY(${interpolate(statSpring, [0, 1], [16, 0])}px)`,
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  letterSpacing: '0.12em',
                  color: '#CBD5E1',
                  textTransform: 'uppercase',
                }}
              >
                {scene.accentMetricLabel || 'HIGHLIGHT'}
              </span>
              <span
                style={{
                  fontFamily: "'Instrument Sans', sans-serif",
                  fontSize: isVertical ? 40 : 46,
                  fontWeight: 600,
                  letterSpacing: '-0.035em',
                  color: '#FFFFFF',
                  lineHeight: 1.06,
                  marginTop: 2,
                }}
              >
                <AnimatedMetricValue value={scene.accentMetric} progress={statSpring} />
              </span>
            </div>
          )}
        </div>

        {/* Bottom Word-Locked Documentary Subtitles */}
        <DocumentaryCaptions
          script={scene.voiceoverScript || scene.subheadline || scene.headline}
          wordTimings={scene.wordTimings}
          frame={frame}
          fps={fps}
          durationFrames={sceneDurationFrames}
          accentColor={moodColor}
          isVertical={isVertical}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
