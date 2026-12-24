import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  Video,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { AtmosphereVfx, BRollShot, KineScene, Pacing, WordTiming } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';
import { ProceduralVisualModules } from '../components/ProceduralVisualModules';

interface Props {
  scene: KineScene;
  sceneIndex: number;
  totalScenes: number;
  sceneDurationFrames: number;
  pacing: Pacing;
  brandTag?: string;
  showWatermark?: boolean;
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smoothly rolls numeric values inside strings like "800 mm", "12,000+", "45°C", "235U" */
const AnimatedMetricValue: React.FC<{ value: string; progress: number }> = ({ value, progress }) => {
  const match = value.match(/^([^0-9-]*)([+-]?[\d,]+(?:\.\d+)?)(.*)$/);
  if (!match) return <>{value}</>;
  const [, prefix, numStr, suffix] = match;
  const hasComma = numStr.includes(',');
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  const target = Number(numStr.replace(/,/g, ''));
  if (!Number.isFinite(target)) return <>{value}</>;

  const current = target * progress;
  const formatted = decimals > 0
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

/** Vox-style headline with animated sweeping highlight brush behind the focal keyword */
const VoxHighlightedHeadline: React.FC<{
  headline: string;
  highlightKeyword?: string;
  moodColor: string;
  frame: number;
  fps: number;
  fontSize: number;
}> = ({ headline, highlightKeyword, moodColor, frame, fps, fontSize }) => {
  const words = headline.split(/\s+/).filter(Boolean);
  const brushSpring = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 20, stiffness: 140 } });

  // Pick explicit keyword or the punchiest word (longest word >= 4 chars)
  const targetWordLower = highlightKeyword?.trim().toLowerCase();
  let matchIdx = -1;
  if (targetWordLower) {
    matchIdx = words.findIndex((w) => w.toLowerCase().includes(targetWordLower));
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
        letterSpacing: '-0.04em',
        margin: 0,
        color: '#FFFFFF',
        textShadow: '0 8px 34px rgba(0, 0, 0, 0.55)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '4px 14px',
      }}
    >
      {words.map((word, idx) => {
        const wordSpring = spring({
          frame: Math.max(0, frame - 4 - idx * 3),
          fps,
          config: { damping: 18, stiffness: 200 },
        });
        const isHighlight = idx === matchIdx;
        return (
          <span
            key={`${word}-${idx}`}
            style={{
              position: 'relative',
              display: 'inline-block',
              opacity: wordSpring,
              transform: `translateY(${interpolate(wordSpring, [0, 1], [24, 0])}px)`,
              padding: isHighlight ? '0 10px' : '0',
            }}
          >
            {isHighlight && (
              <span
                style={{
                  position: 'absolute',
                  left: 0,
                  bottom: 4,
                  height: '38%',
                  width: `${brushSpring * 100}%`,
                  backgroundColor: moodColor,
                  opacity: 0.78,
                  borderRadius: 6,
                  zIndex: -1,
                }}
              />
            )}
            {word}
          </span>
        );
      })}
    </h1>
  );
};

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
        <rect
          width="1920"
          height="1080"
          fill="#BAE6FD"
          opacity={Math.pow(Math.max(0, Math.sin(t * 2.1 + 1.2)), 26) * 0.14}
        />
        {Array.from({ length: 60 }).map((_, i) => {
          const depth = 0.45 + hash(i + 1) * 0.55;
          const speed = 920 * depth;
          const xBase = hash(i + 20) * 2300 - 150;
          const yOffset = hash(i + 50) * 1280;
          const y = ((yOffset + t * speed) % 1280) - 100;
          const x = xBase - y * 0.22;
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
    const rot = Math.sin(t * 0.45) * 6;
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <defs>
          <radialGradient id="kineSunGlow2" cx="85%" cy="12%" r="68%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.4" />
            <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#kineSunGlow2)" />
        <g transform={`rotate(${rot} 1680 80)`} opacity={0.2}>
          {[-28, -14, 0, 14, 26].map((deg, idx) => (
            <polygon key={idx} points="1680,80 1200,1180 1380,1180" fill="#FEF3C7" transform={`rotate(${deg} 1680 80)`} />
          ))}
        </g>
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
        {Array.from({ length: 50 }).map((_, i) => {
          const depth = 0.4 + hash(i + 4) * 0.6;
          const xBase = hash(i + 17) * 1920;
          const yStart = hash(i + 31) * 1160;
          const y = ((yStart + t * (95 + depth * 110)) % 1160) - 40;
          const x = xBase + Math.sin(t * (1.2 + depth) + i) * (28 + depth * 22);
          return <circle key={i} cx={x} cy={y} r={2.2 + depth * 5} fill="#FFFFFF" opacity={0.35 + depth * 0.45} />;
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
        {Array.from({ length: 38 }).map((_, i) => {
          const depth = 0.4 + hash(i + 7) * 0.6;
          const xBase = hash(i + 15) * 1920;
          const yStart = hash(i + 29) * 1180;
          const y = 1140 - ((yStart + t * (120 + depth * 140)) % 1180);
          const x = xBase + Math.sin(t * 2 + i * 1.4) * 34;
          const col = i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#FB923C' : moodColor;
          return <circle key={i} cx={x} cy={y} r={2.5 + depth * 5} fill={col} opacity={0.28 + depth * 0.48} />;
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
        {Array.from({ length: 60 }).map((_, i) => {
          const cx = hash(i + 1) * 1920;
          const cy = hash(i + 70) * 1080;
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * (1.2 + hash(i + 5) * 2) + i));
          return <circle key={i} cx={cx} cy={cy} r={1.5 + hash(i + 12) * 2.6} fill="#FFFFFF" opacity={twinkle * 0.7} />;
        })}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
    >
      {Array.from({ length: 16 }).map((_, i) => {
        const bx = hash(i + 8) * 1920;
        const by = hash(i + 24) * 1080;
        const dx = Math.sin(t * 0.45 + i * 1.1) * 44;
        const dy = Math.cos(t * 0.38 + i * 0.9) * 32;
        return <circle key={i} cx={bx + dx} cy={by + dy} r={18 + hash(i + 41) * 42} fill={i % 2 === 0 ? moodColor : '#FEF3C7'} opacity={0.07} />;
      })}
    </svg>
  );
};

/** Exact word-by-word karaoke captions + true PCM RMS vocal waveform equalizer */
const KaraokeSubtitles: React.FC<{
  script: string;
  wordTimings?: WordTiming[];
  audioEnvelope?: number[];
  frame: number;
  fps: number;
  durationFrames: number;
  accentColor: string;
  isVertical: boolean;
}> = ({ script, wordTimings, audioEnvelope, frame, fps, durationFrames, accentColor, isVertical }) => {
  const words =
    wordTimings && wordTimings.length > 0
      ? wordTimings.map((w) => w.word)
      : script.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const currentSec = frame / fps;
  let currentWordIndex = 0;

  if (wordTimings && wordTimings.length > 0) {
    // Exact millisecond lookup against silence-trimmed syllable-weighted word timings
    const found = wordTimings.findIndex((wt) => currentSec < wt.endSec);
    currentWordIndex = found === -1 ? wordTimings.length - 1 : found;
  } else {
    const activeSpan = Math.max(30, durationFrames - 20);
    const progress = Math.min(0.999, Math.max(0, (frame - 4) / activeSpan));
    currentWordIndex = Math.floor(progress * words.length);
  }

  const chunkSize = isVertical ? 5 : 7;
  const chunkStart = Math.floor(currentWordIndex / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  // Sample real WAV RMS energy envelope if available so equalizer bars match actual voice loudness
  const totalSec = Math.max(0.5, durationFrames / fps);
  const envPos = Math.min(0.999, Math.max(0, currentSec / totalSec));
  const envVal =
    audioEnvelope && audioEnvelope.length > 0
      ? audioEnvelope[Math.min(audioEnvelope.length - 1, Math.floor(envPos * audioEnvelope.length))]
      : 0.45 + 0.35 * Math.abs(Math.sin(currentSec * 5.2));

  return (
    <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
      <div
        style={{
          backgroundColor: 'rgba(10, 12, 18, 0.78)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 22,
          padding: isVertical ? '16px 26px' : '14px 28px',
          maxWidth: isVertical ? '92%' : '80%',
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          boxShadow: '0 18px 48px rgba(0, 0, 0, 0.42)',
        }}
      >
        {/* True RMS-Driven Vocal Waveform Equalizer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 32, flexShrink: 0 }}>
          {[0.65, 1.0, 0.85, 1.15, 0.9, 0.6].map((mult, i) => {
            const jitter = 0.75 + 0.25 * Math.abs(Math.sin(currentSec * (9 + i * 1.9) + i));
            const amp = Math.max(6, Math.min(30, 5 + envVal * 24 * mult * jitter));
            return (
              <div
                key={i}
                style={{
                  width: 4,
                  height: amp,
                  borderRadius: 99,
                  backgroundColor: i % 2 === 0 ? accentColor : 'rgba(255,255,255,0.68)',
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: isVertical ? '6px 10px' : '6px 11px',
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
                  fontSize: isVertical ? 36 : 32,
                  fontWeight: isCurrent ? 600 : 500,
                  letterSpacing: '-0.02em',
                  color: isCurrent ? '#FFFFFF' : isSpoken ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.5)',
                  backgroundColor: isCurrent ? accentColor : 'transparent',
                  padding: isCurrent ? '2px 10px' : '2px 2px',
                  borderRadius: 10,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Renders either a moving HD <Video> or crisp <Img> inside a dynamic camera transform */
const ShotMedia: React.FC<{
  shot: BRollShot;
  scale: number;
  tx: number;
  ty: number;
  objectPos?: string;
}> = ({ shot, scale, tx, ty, objectPos = 'center 30%' }) => {
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: objectPos,
    transform: `scale(${scale.toFixed(4)}) translate(${tx.toFixed(2)}%, ${ty.toFixed(2)}%)`,
  };

  if (shot.videoUrl) {
    return <Video src={shot.videoUrl} muted loop style={style} />;
  }
  if (shot.imageUrl) {
    return <Img src={shot.imageUrl} style={style} />;
  }
  return null;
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
  const moodColor = scene.moodColor || '#E04F33';
  const atmosphere: AtmosphereVfx = scene.atmosphere || 'bokeh';
  const hasProceduralModule = Boolean(scene.visualModule && scene.visualModule !== 'none');

  // Assemble multi-shot B-Roll sequence (always at least 1 shot, typically 2-3 shots!)
  const shots: BRollShot[] = [];
  if (scene.bRollShots && scene.bRollShots.length > 0) {
    shots.push(...scene.bRollShots);
  } else if (scene.videoUrl || scene.imageUrl) {
    shots.push({
      imageUrl: scene.imageUrl,
      videoUrl: scene.videoUrl,
      imageFit: scene.imageFit,
    });
  }

  // Divide the scene into rhythmic multi-beat visual cuts (~every 3-4 seconds!)
  const totalBeats = hasProceduralModule ? 2 : Math.max(1, Math.min(shots.length, 3));
  const beatDuration = Math.max(60, Math.floor(sceneDurationFrames / totalBeats));
  const beatIndex = Math.min(totalBeats - 1, Math.floor(frame / beatDuration));
  const beatFrame = frame - beatIndex * beatDuration;
  const beatProgress = Math.min(1, beatFrame / Math.max(1, beatDuration));

  // Punchy entrance & inter-beat whip-pan / zoom-punch transition!
  const enterPunch = spring({ frame: beatFrame, fps, config: { damping: 16, stiffness: 220, mass: 0.7 } });
  const whipFlash =
    beatIndex > 0
      ? interpolate(beatFrame, [0, 5, 14], [0, 0.42, 0], { extrapolateRight: 'clamp' })
      : 0;
  const sceneFadeIn = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const sceneFadeOut =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 10, sceneDurationFrames], [1, 0], { extrapolateLeft: 'clamp' })
      : 1;

  // Dynamic camera motion per beat (alternates zoom-in / pan-right / zoom-punch!)
  const punchBoost = interpolate(enterPunch, [0, 1], [0.12, 0]);
  const camScale =
    beatIndex % 2 === 0
      ? interpolate(beatProgress, [0, 1], [1.05, 1.17]) + punchBoost
      : interpolate(beatProgress, [0, 1], [1.18, 1.06]) + punchBoost;
  const camTx =
    beatIndex % 2 === 0
      ? interpolate(beatProgress, [0, 1], [-2.5, 2.5])
      : interpolate(beatProgress, [0, 1], [2.5, -2.5]);
  const camTy = interpolate(beatProgress, [0, 1], [1.5, -1.5]);

  // Decide what visual is active on this beat:
  // If scene has a hand-crafted Procedural Physics/Map Module:
  //   Beat 0 -> Real establishing B-Roll shot (punchy visual hook!)
  //   Beat 1 -> LIVE 60fps Hand-Crafted Procedural Motion Module (fission, map, turbine, cosmos!)
  const showModuleNow = hasProceduralModule && (shots.length === 0 || beatIndex === 1);
  const activeShot: BRollShot | undefined = shots[beatIndex % Math.max(1, shots.length)];
  const isPortraitCard = Boolean(!showModuleNow && activeShot?.imageFit === 'portrait-card' && !isVertical);
  const is3dCardBeat = Boolean(!showModuleNow && !isPortraitCard && beatIndex === 1 && !isVertical && shots.length >= 2);

  const statSpring = spring({ frame: Math.max(0, frame - 12), fps, config: springCfg });
  const arrowDraw = spring({ frame: Math.max(0, beatFrame - 12), fps, config: { damping: 22, stiffness: 100 } });

  const padX = isVertical ? 54 : isSquare ? 62 : 84;
  const padY = isVertical ? 70 : 48;
  const sceneProgress = Math.min(1, Math.max(0, frame / Math.max(1, sceneDurationFrames)));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090C14',
        color: '#FAF8F4',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        opacity: sceneFadeIn * sceneFadeOut,
      }}
    >
      {/* LAYER 1: DYNAMIC MULTI-BEAT VISUAL STAGE */}
      {showModuleNow && scene.visualModule && scene.visualModule !== 'none' ? (
        /* LIVE 60FPS HAND-CRAFTED PROCEDURAL ANIMATION CUTAWAY */
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 50% 42%, ${moodColor}28 0%, #0D1526 56%, #070B14 100%)`,
          }}
        >
          {/* Faint establishing photo ghosted in deep background for cinema continuity */}
          {shots[0]?.imageUrl && (
            <AbsoluteFill style={{ opacity: 0.14 }}>
              <Img
                src={shots[0].imageUrl}
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px)' }}
              />
            </AbsoluteFill>
          )}
          <div
            style={{
              position: 'absolute',
              inset: isVertical ? '12% 4% 28% 4%' : '8% 6% 24% 6%',
              transform: `scale(${interpolate(enterPunch, [0, 1], [0.92, 1])})`,
            }}
          >
            <ProceduralVisualModules
              module={scene.visualModule}
              moodColor={moodColor}
              atmosphere={atmosphere}
              metric={scene.accentMetric}
              metricLabel={scene.accentMetricLabel}
              headline={scene.headline}
            />
          </div>
        </AbsoluteFill>
      ) : activeShot ? (
        isPortraitCard || is3dCardBeat ? (
          /* 3D FLOATING VOX DOCUMENTARY CARD (Portrait Spotlight OR Beat-2 3D Tilted Cutaway!) */
          <>
            <AbsoluteFill style={{ overflow: 'hidden' }}>
              <ShotMedia shot={activeShot} scale={camScale + 0.12} tx={0} ty={0} />
              <AbsoluteFill
                style={{
                  backdropFilter: 'blur(40px)',
                  backgroundColor: 'rgba(8, 11, 18, 0.72)',
                }}
              />
            </AbsoluteFill>

            {/* 3D Perspective Floating Editorial Frame on Right */}
            <div
              style={{
                position: 'absolute',
                right: padX,
                top: is3dCardBeat ? '14%' : '12%',
                bottom: '22%',
                width: is3dCardBeat ? '46%' : isSquare ? '40%' : '37%',
                perspective: 1400,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 28,
                  overflow: 'hidden',
                  border: `2px solid rgba(255,255,255,0.22)`,
                  boxShadow: `0 36px 96px rgba(0, 0, 0, 0.62), 0 0 40px ${moodColor}33`,
                  transform: `rotateY(${interpolate(beatProgress, [0, 1], [-8, -2])}deg) rotateX(${interpolate(beatProgress, [0, 1], [3, 0])}deg) scale(${interpolate(enterPunch, [0, 1], [0.9, 1])})`,
                }}
              >
                <ShotMedia
                  shot={activeShot}
                  scale={interpolate(beatProgress, [0, 1], [1.02, 1.1])}
                  tx={0}
                  ty={0}
                  objectPos={isPortraitCard ? 'center 18%' : 'center 40%'}
                />
              </div>
            </div>
          </>
        ) : (
          /* FULL-BLEED CINEMA B-ROLL WITH WHIP-PAN / ZOOM-PUNCH */
          <AbsoluteFill style={{ overflow: 'hidden' }}>
            <ShotMedia shot={activeShot} scale={camScale} tx={camTx} ty={camTy} />
          </AbsoluteFill>
        )
      ) : (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 75% 25%, ${moodColor}55 0%, #0E1525 58%, #070A12 100%)`,
          }}
        />
      )}

      {/* LAYER 2: CINEMA SCRIMS & ANAMORPHIC LIGHT-LEAK FLASH ON BEAT CUTS */}
      <AbsoluteFill
        style={{
          background:
            isPortraitCard || is3dCardBeat
              ? 'linear-gradient(95deg, rgba(8,10,16,0.92) 0%, rgba(8,10,16,0.62) 52%, rgba(8,10,16,0.16) 100%)'
              : showModuleNow
                ? 'linear-gradient(180deg, rgba(8,10,16,0.45) 0%, rgba(8,10,16,0.06) 35%, rgba(8,10,16,0.2) 66%, rgba(8,10,16,0.88) 100%)'
                : 'linear-gradient(180deg, rgba(8,10,16,0.6) 0%, rgba(8,10,16,0.14) 36%, rgba(8,10,16,0.34) 64%, rgba(8,10,16,0.9) 100%)',
          pointerEvents: 'none',
        }}
      />

      {whipFlash > 0.01 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(110deg, transparent 10%, ${moodColor} 50%, #FFFFFF 65%, transparent 92%)`,
            opacity: whipFlash,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* LAYER 3: LIVE 60FPS ATMOSPHERIC VFX */}
      <AtmosphereOverlay kind={atmosphere} frame={frame} fps={fps} moodColor={moodColor} />

      {/* LAYER 4: EDITORIAL HUD, VOX HIGHLIGHTER, HAND-DRAWN CALLOUTS & KARAOKE SUBTITLES */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 50 : 34,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Documentary Header Bar + Beat Indicator Pills */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 11,
                backgroundColor: 'rgba(10, 12, 18, 0.6)',
                backdropFilter: 'blur(12px)',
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
                  fontSize: isVertical ? 19 : 16,
                  fontWeight: 500,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: '#F8FAFC',
                }}
              >
                {scene.badge || `CHAPTER 0${sceneIndex + 1}`}
              </span>
            </div>

            {showModuleNow && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#0A0D14',
                  backgroundColor: moodColor,
                  padding: '6px 12px',
                  borderRadius: 999,
                }}
              >
                LIVE SIMULATION
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {showWatermark && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 14,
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

        {/* Lower-Third Dynamic Editorial Headline + Rolling Stat Counter */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical || isPortraitCard || is3dCardBeat ? 'column' : 'row',
            justifyContent: 'space-between',
            alignItems: isVertical || isPortraitCard || is3dCardBeat ? 'flex-start' : 'flex-end',
            gap: 22,
            maxWidth: isPortraitCard ? '54%' : is3dCardBeat ? '46%' : '100%',
            marginTop: 'auto',
            marginBottom: isVertical ? 26 : 18,
          }}
        >
          <div style={{ maxWidth: isPortraitCard || is3dCardBeat || isVertical ? '100%' : '72%' }}>
            {/* Vox Headline with Sweeping Brush Highlight */}
            <VoxHighlightedHeadline
              headline={scene.headline}
              highlightKeyword={scene.highlightKeyword}
              moodColor={moodColor}
              frame={frame}
              fps={fps}
              fontSize={
                showModuleNow
                  ? isVertical
                    ? 52
                    : 52
                  : isVertical
                    ? 66
                    : isSquare
                      ? 54
                      : 68
              }
            />

            {/* Hand-drawn SVG Editorial Accent Underline */}
            <svg width="240" height="14" viewBox="0 0 240 14" style={{ marginTop: 10, overflow: 'visible' }}>
              <path
                d="M 2 9 Q 75 2 155 8 T 236 5"
                fill="none"
                stroke={moodColor}
                strokeWidth="3.5"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - arrowDraw}
              />
            </svg>

            {scene.subheadline && !showModuleNow && (
              <p
                style={{
                  fontSize: isVertical ? 26 : 23,
                  lineHeight: 1.38,
                  color: 'rgba(248, 250, 252, 0.88)',
                  marginTop: 8,
                  marginBottom: 0,
                  textShadow: '0 4px 18px rgba(0, 0, 0, 0.65)',
                }}
              >
                {scene.subheadline}
              </p>
            )}
          </div>

          {scene.accentMetric && (
            <div
              style={{
                backgroundColor: 'rgba(10, 12, 18, 0.72)',
                backdropFilter: 'blur(16px)',
                border: `1.5px solid ${moodColor}99`,
                borderRadius: 22,
                padding: isVertical ? '14px 24px' : '16px 28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isVertical || isPortraitCard || is3dCardBeat ? 'flex-start' : 'flex-end',
                opacity: statSpring,
                transform: `translateY(${interpolate(statSpring, [0, 1], [24, 0])}px)`,
                flexShrink: 0,
                boxShadow: `0 16px 40px rgba(0,0,0,0.45), 0 0 24px ${moodColor}28`,
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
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
                  fontSize: isVertical ? 48 : 52,
                  fontWeight: 600,
                  letterSpacing: '-0.04em',
                  color: '#FFFFFF',
                  lineHeight: 1.05,
                  marginTop: 3,
                }}
              >
                <AnimatedMetricValue value={scene.accentMetric} progress={statSpring} />
              </span>
            </div>
          )}
        </div>

        {/* Synced Word-by-Word Karaoke Subtitles + True RMS Vocal Waveform */}
        {scene.voiceoverScript && (
          <div style={{ marginBottom: 14 }}>
            <KaraokeSubtitles
              script={scene.voiceoverScript}
              wordTimings={scene.wordTimings}
              audioEnvelope={scene.audioEnvelope}
              frame={frame}
              fps={fps}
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
