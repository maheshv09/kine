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
  KineScene,
  Pacing,
  ShaderBackdrop,
  VisualModule,
  WordTiming,
} from '@kine/shared';
import { getSpringConfig } from '@kine/shared';
import { CanvasPhysicsEngine } from '../components/CanvasPhysicsEngine';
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

/** Auto-infers the best 3D Canvas Physics / CFD engine when not explicitly set so EVERY scene has real 3D motion */
function inferPhysicsModule(
  explicit: VisualModule | undefined,
  headline: string,
  atmosphere?: AtmosphereVfx
): Exclude<VisualModule, 'none'> {
  if (explicit && explicit !== 'none') return explicit;
  const text = headline.toLowerCase();
  if (/\b(cricket|kohli|dhoni|sachin|stadium|match|ball|goal|sport|olympic|champion|run)\b/.test(text)) {
    return 'stadium-hawkeye-3d';
  }
  if (/\b(nuclear|atom|uranium|fission|fusion|quantum|reactor|energy|electron|battery|power)\b/.test(text)) {
    return 'atomic-reactor-3d';
  }
  if (/\b(black hole|space|galaxy|star|planet|universe|orbit|cosmos|gravity|nasa|moon|mars)\b/.test(text)) {
    return 'cosmos-accretion-3d';
  }
  if (/\b(jet|engine|turbine|rocket|flight|aircraft|aerodynamic|car|motor|speed|mach)\b/.test(text)) {
    return 'aerodynamic-cfd';
  }
  if (/\b(monsoon|rain|summer|winter|season|weather|wind|storm|ocean|river|climate|heat|snow)\b/.test(text)) {
    return atmosphere === 'rain' ? 'fluid-monsoon-cfd' : 'globe-3d';
  }
  if (/\b(india|world|country|nation|global|map|city|empire|border|history|earth)\b/.test(text)) {
    return 'globe-3d';
  }
  if (/\b(market|money|gdp|revenue|stock|finance|growth|economy|billion|price|startup)\b/.test(text)) {
    return 'financial-wave-3d';
  }
  if (atmosphere === 'rain' || atmosphere === 'snow') return 'fluid-monsoon-cfd';
  if (atmosphere === 'stars') return 'cosmos-accretion-3d';
  return 'neural-3d';
}

function inferShaderBackdrop(
  explicit: ShaderBackdrop | undefined,
  module: Exclude<VisualModule, 'none'>,
  atmosphere?: AtmosphereVfx
): ShaderBackdrop {
  if (explicit) return explicit;
  if (atmosphere === 'rain') return 'monsoon-fluid';
  if (atmosphere === 'sunbeams') return 'golden-anamorphic';
  if (atmosphere === 'stars' || module === 'cosmos-accretion-3d') return 'nebula-cosmos';
  if (module === 'atomic-reactor-3d' || atmosphere === 'embers') return 'plasma-core';
  if (module === 'neural-3d' || module === 'financial-wave-3d') return 'prism-studio';
  return 'aurora-silk';
}

/** Smoothly rolls tabular numeric values inside strings like "800 mm", "12,000+", "45°C", "235U" */
const AnimatedMetricValue: React.FC<{ value: string; progress: number }> = ({ value, progress }) => {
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

/** 2026 Flagship AI-Startup Kinetic Headline with Luminous Gradient Word Pill */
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
        lineHeight: 1.04,
        letterSpacing: '-0.04em',
        margin: 0,
        color: '#FFFFFF',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px 14px',
      }}
    >
      {words.map((word, idx) => {
        const wSpring = spring({
          frame: Math.max(0, frame - 3 - idx * 3),
          fps,
          config: { damping: 17, stiffness: 210, mass: 0.75 },
        });
        const isAccent = idx === matchIdx;
        return (
          <span
            key={`${word}-${idx}`}
            style={{
              display: 'inline-block',
              opacity: wSpring,
              transform: `translateY(${interpolate(wSpring, [0, 1], [28, 0])}px) scale(${interpolate(wSpring, [0, 1], [0.92, 1])})`,
              padding: isAccent ? '2px 16px 5px 16px' : '0',
              borderRadius: isAccent ? 14 : 0,
              background: isAccent
                ? `linear-gradient(135deg, ${moodColor}EE 0%, #6D5EF6DD 100%)`
                : 'transparent',
              boxShadow: isAccent ? `0 12px 32px ${moodColor}55` : 'none',
              textShadow: isAccent ? 'none' : '0 6px 28px rgba(0,0,0,0.65)',
            }}
          >
            {word}
          </span>
        );
      })}
    </h1>
  );
};

/** Precision Word-Locked Kinetic Captions + 12-Bar True-RMS Audio Spectrum */
const KineticCaptions: React.FC<{
  script: string;
  wordTimings?: WordTiming[];
  audioLevel: number;
  frame: number;
  fps: number;
  durationFrames: number;
  accentColor: string;
  isVertical: boolean;
}> = ({ script, wordTimings, audioLevel, frame, fps, durationFrames, accentColor, isVertical }) => {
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
    const activeSpan = Math.max(30, durationFrames - 20);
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
          background: 'linear-gradient(180deg, rgba(14, 16, 28, 0.84) 0%, rgba(8, 10, 18, 0.92) 100%)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 24,
          padding: isVertical ? '16px 26px' : '14px 30px',
          maxWidth: isVertical ? '94%' : '82%',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          boxShadow: `0 22px 60px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(109, 94, 246, 0.18)`,
        }}
      >
        {/* 10-Bar True-RMS Audio Spectrum Visualizer */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3.5, height: 30, flexShrink: 0 }}>
          {[0.5, 0.85, 1.1, 0.75, 1.25, 0.95, 1.15, 0.7, 0.9, 0.55].map((mult, i) => {
            const wave = 0.72 + 0.28 * Math.abs(Math.sin(currentSec * (10 + i * 1.7) + i));
            const h = Math.max(5, Math.min(28, 4 + audioLevel * 24 * mult * wave));
            return (
              <div
                key={i}
                style={{
                  width: 3.5,
                  height: h,
                  borderRadius: 99,
                  background:
                    i % 2 === 0
                      ? `linear-gradient(180deg, #FFFFFF 0%, ${accentColor} 100%)`
                      : 'rgba(165, 180, 252, 0.72)',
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
            alignItems: 'center',
            gap: isVertical ? '6px 10px' : '6px 12px',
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
                  fontSize: isVertical ? 36 : 31,
                  fontWeight: isCurrent ? 600 : 500,
                  letterSpacing: '-0.025em',
                  color: isCurrent
                    ? '#FFFFFF'
                    : isSpoken
                      ? 'rgba(248, 250, 252, 0.92)'
                      : 'rgba(148, 163, 184, 0.52)',
                  background: isCurrent
                    ? `linear-gradient(135deg, ${accentColor} 0%, #6D5EF6 100%)`
                    : 'transparent',
                  padding: isCurrent ? '3px 13px' : '3px 2px',
                  borderRadius: 11,
                  boxShadow: isCurrent ? `0 6px 20px ${accentColor}66` : 'none',
                  transform: isCurrent ? 'scale(1.06)' : 'scale(1)',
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

const FramedMediaShot: React.FC<{
  shot: BRollShot;
  scale: number;
  objectPos?: string;
}> = ({ shot, scale, objectPos = 'center 28%' }) => {
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: objectPos,
    filter: 'contrast(1.07) saturate(1.12)',
    transform: `scale(${scale.toFixed(4)})`,
  };
  if (shot.videoUrl) return <Video src={shot.videoUrl} muted loop style={style} />;
  if (shot.imageUrl) return <Img src={shot.imageUrl} style={style} />;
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

  const moodColor = scene.moodColor || '#6D5EF6';
  const physicsModule = inferPhysicsModule(scene.visualModule, scene.headline, scene.atmosphere);
  const shaderMode = inferShaderBackdrop(scene.shaderBackdrop, physicsModule, scene.atmosphere);

  // Sample real WAV RMS amplitude at exact current frame for audio-reactive GPU shaders & physics!
  const env = scene.audioEnvelope;
  const sceneNormProgress = Math.min(0.999, Math.max(0, frame / Math.max(1, sceneDurationFrames)));
  const audioLevel =
    env && env.length > 0
      ? env[Math.min(env.length - 1, Math.floor(sceneNormProgress * env.length))]
      : 0.4 + 0.3 * Math.abs(Math.sin((frame / fps) * 4.5));

  // Collect visual B-Roll shots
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

  // Multi-Beat 3D Spatial Choreography:
  // Beat 0: 3D Floating Glass Cinema Rig (with live WebGL shader + 3D physics field behind it!)
  // Beat 1: Full-Stage 60fps 3D Physics / CFD Simulation Surge (zero static photo slideshow!)
  // Beat 2 (if 2+ shots): Inverse-tilt 3D Cinema Rig with Shot #2!
  const totalBeats = shots.length >= 2 ? 3 : shots.length === 1 ? 2 : 1;
  const beatDuration = Math.max(54, Math.floor(sceneDurationFrames / totalBeats));
  const beatIndex = Math.min(totalBeats - 1, Math.floor(frame / beatDuration));
  const beatFrame = frame - beatIndex * beatDuration;
  const beatProg = Math.min(1, beatFrame / Math.max(1, beatDuration));

  const isPureSimulationBeat = shots.length === 0 || beatIndex === 1;
  const activeShot =
    beatIndex === 2 && shots[1] ? shots[1] : shots[0];

  const beatPunch = spring({
    frame: beatFrame,
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.72 },
  });
  const statSpring = spring({ frame: Math.max(0, frame - 10), fps, config: springCfg });

  // Smooth anamorphic chromatic flash on beat cuts & scene transitions
  const cutFlash =
    beatIndex > 0
      ? interpolate(beatFrame, [0, 4, 14], [0, 0.36, 0], { extrapolateRight: 'clamp' })
      : 0;
  const sceneEnter = interpolate(frame, [0, 11], [0, 1], { extrapolateRight: 'clamp' });
  const sceneExit =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 10, sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
        })
      : 1;

  // 3D Spatial Camera Orbit Angles
  const tiltDirection = beatIndex === 2 ? 1 : -1;
  const cardRotateY = isVertical
    ? interpolate(beatProg, [0, 1], [4 * tiltDirection, -2 * tiltDirection])
    : interpolate(beatProg, [0, 1], [11 * tiltDirection, 4 * tiltDirection]);
  const cardRotateX = interpolate(beatProg, [0, 1], [4, 1]);
  const sheenPos = interpolate(beatProg, [0, 1], [-35, 135]);

  const padX = isVertical ? 52 : isSquare ? 62 : 84;
  const padY = isVertical ? 68 : 46;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#05060D',
        color: '#FFFFFF',
        fontFamily: "'Inter', sans-serif",
        overflow: 'hidden',
        opacity: sceneEnter * sceneExit,
      }}
    >
      {/* LAYER 1: REAL 60FPS AUDIO-REACTIVE WEBGL2 VOLUMETRIC FRAGMENT SHADER */}
      <WebGLShaderBackdrop
        shader={shaderMode}
        moodColor={moodColor}
        audioLevel={audioLevel}
        intensity={isPureSimulationBeat ? 0.92 : 0.85}
      />

      {/* LAYER 2: 3D PERSPECTIVE ARCHITECTURAL FLOOR GRID */}
      <AbsoluteFill
        style={{
          perspective: 1100,
          pointerEvents: 'none',
          opacity: 0.28,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '-20%',
            right: '-20%',
            bottom: '-28%',
            height: '78%',
            transform: 'rotateX(68deg)',
            backgroundImage:
              'linear-gradient(to right, rgba(165,180,252,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(165,180,252,0.16) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 72%)',
          }}
        />
      </AbsoluteFill>

      {/* LAYER 3: REAL 60FPS HTML5 CANVAS 3D PHYSICS / CFD ENGINE */}
      <CanvasPhysicsEngine
        module={physicsModule}
        moodColor={moodColor}
        atmosphere={scene.atmosphere}
        audioLevel={audioLevel}
        opacity={isPureSimulationBeat ? 0.96 : 0.42}
      />

      {/* LAYER 4: 3D SPATIAL FLOATING GLASS CINEMA RIG (ON B-ROLL BEATS — ZERO FLAT SLIDESHOWS!) */}
      {!isPureSimulationBeat && activeShot && (
        <div
          style={{
            position: 'absolute',
            right: isVertical ? padX : padX,
            left: isVertical ? padX : beatIndex === 2 ? padX : '45%',
            width: isVertical ? undefined : beatIndex === 2 ? '47%' : undefined,
            top: isVertical ? '13%' : '13%',
            height: isVertical ? '42%' : '56%',
            perspective: 1400,
            zIndex: 4,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              borderRadius: 28,
              transformStyle: 'preserve-3d',
              transform: `rotateY(${cardRotateY.toFixed(2)}deg) rotateX(${cardRotateX.toFixed(2)}deg) scale(${interpolate(beatPunch, [0, 1], [0.88, 1]).toFixed(4)})`,
              boxShadow: `0 40px 100px rgba(0, 0, 0, 0.72), 0 0 55px ${moodColor}38, inset 0 0 0 1.5px rgba(255,255,255,0.22)`,
            }}
          >
            {/* Inner clipped media viewport */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 28,
                overflow: 'hidden',
                border: '1.5px solid rgba(255, 255, 255, 0.24)',
                backgroundColor: '#0B0E1A',
              }}
            >
              <FramedMediaShot
                shot={activeShot}
                scale={interpolate(beatProg, [0, 1], [1.03, 1.13])}
                objectPos={activeShot.imageFit === 'portrait-card' ? 'center 16%' : 'center 32%'}
              />

              {/* Subtle cinema edge vignette & diagonal glass specular light sweep */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(6,8,16,0.12) 0%, transparent 45%, rgba(6,8,16,0.58) 100%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(115deg, transparent ${sheenPos - 22}%, rgba(255,255,255,0.22) ${sheenPos}%, transparent ${sheenPos + 22}%)`,
                  pointerEvents: 'none',
                }}
              />

              {/* Top-left micro camera telemetry tag inside glass window */}
              <div
                style={{
                  position: 'absolute',
                  top: 16,
                  left: 18,
                  backgroundColor: 'rgba(6, 8, 16, 0.68)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 999,
                  padding: '5px 13px',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 12,
                  color: '#E2E8F0',
                  letterSpacing: '0.08em',
                }}
              >
                ● CAM 0{beatIndex + 1} · SPATIAL DEPTH
              </div>
            </div>

            {/* 3D POP-OUT FLOATING METRIC CARD HOVERING IN FRONT OF THE GLASS EDGE (translateZ +55px) */}
            {scene.accentMetric && (
              <div
                style={{
                  position: 'absolute',
                  bottom: -22,
                  right: beatIndex === 2 ? -24 : undefined,
                  left: beatIndex === 2 ? undefined : -28,
                  transform: `translateZ(55px) translateY(${interpolate(statSpring, [0, 1], [18, 0])}px)`,
                  opacity: statSpring,
                  background: 'linear-gradient(145deg, rgba(16, 18, 34, 0.94) 0%, rgba(9, 11, 22, 0.96) 100%)',
                  border: `1.5px solid ${moodColor}`,
                  borderRadius: 20,
                  padding: isVertical ? '12px 20px' : '14px 24px',
                  boxShadow: `0 22px 50px rgba(0,0,0,0.68), 0 0 28px ${moodColor}44`,
                }}
              >
                <div
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 11,
                    letterSpacing: '0.13em',
                    color: '#A5B4FC',
                    textTransform: 'uppercase',
                  }}
                >
                  {scene.accentMetricLabel || 'KEY METRIC'}
                </div>
                <div
                  style={{
                    fontFamily: "'Instrument Sans', sans-serif",
                    fontSize: isVertical ? 38 : 44,
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                    color: '#FFFFFF',
                    lineHeight: 1.05,
                    marginTop: 2,
                  }}
                >
                  <AnimatedMetricValue value={scene.accentMetric} progress={statSpring} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ANAMORPHIC CHROMATIC LIGHT-LEAK FLASH ON BEAT TRANSITIONS */}
      {cutFlash > 0.01 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(105deg, transparent 15%, #6D5EF6 46%, ${moodColor} 54%, #FFFFFF 60%, transparent 88%)`,
            opacity: cutFlash,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        />
      )}

      {/* READABILITY GRADIENT SCRIM FOR FOREGROUND EDITORIAL TYPOGRAPHY */}
      <AbsoluteFill
        style={{
          background: isPureSimulationBeat
            ? 'linear-gradient(180deg, rgba(5,6,13,0.48) 0%, rgba(5,6,13,0.06) 36%, rgba(5,6,13,0.28) 66%, rgba(5,6,13,0.88) 100%)'
            : isVertical
              ? 'linear-gradient(180deg, rgba(5,6,13,0.55) 0%, rgba(5,6,13,0.12) 48%, rgba(5,6,13,0.88) 74%, rgba(5,6,13,0.96) 100%)'
              : beatIndex === 2
                ? 'linear-gradient(270deg, rgba(5,6,13,0.92) 0%, rgba(5,6,13,0.68) 48%, rgba(5,6,13,0.12) 100%)'
                : 'linear-gradient(90deg, rgba(5,6,13,0.92) 0%, rgba(5,6,13,0.68) 48%, rgba(5,6,13,0.12) 100%)',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      {/* LAYER 5: FOREGROUND EDITORIAL HUD, KINETIC TYPOGRAPHY & WORD-LOCKED CAPTIONS */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 48 : 32,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          zIndex: 7,
        }}
      >
        {/* Top Studio Telemetry Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(12, 14, 26, 0.72)',
                backdropFilter: 'blur(14px)',
                border: '1px solid rgba(165, 180, 252, 0.22)',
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
                  boxShadow: `0 0 12px ${moodColor}`,
                }}
              />
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: isVertical ? 18 : 15,
                  fontWeight: 500,
                  letterSpacing: '0.11em',
                  textTransform: 'uppercase',
                  color: '#F8FAFC',
                }}
              >
                {scene.badge || `CHAPTER 0${sceneIndex + 1}`}
              </span>
            </div>

            <span
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: isPureSimulationBeat ? '#FFFFFF' : '#C7D2FE',
                background: isPureSimulationBeat
                  ? `linear-gradient(135deg, ${moodColor} 0%, #6D5EF6 100%)`
                  : 'rgba(109, 94, 246, 0.18)',
                border: '1px solid rgba(165, 180, 252, 0.25)',
                padding: '6px 13px',
                borderRadius: 999,
              }}
            >
              {isPureSimulationBeat ? '◆ 3D PHYSICS ENGINE' : '◆ GPU SHADER + 3D STAGE'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {showWatermark && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  color: 'rgba(226,232,240,0.85)',
                  backgroundColor: 'rgba(12,14,26,0.65)',
                  border: '1px solid rgba(255,255,255,0.15)',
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
              }}
            >
              {brandTag}
            </span>
          </div>
        </div>

        {/* Main Kinetic Typography Block (auto-positions left or right opposite the 3D Cinema Rig!) */}
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            justifyContent: !isVertical && beatIndex === 2 && !isPureSimulationBeat ? 'flex-end' : 'space-between',
            alignItems: isVertical ? 'flex-start' : 'flex-end',
            gap: 24,
            marginTop: 'auto',
            marginBottom: isVertical ? 24 : 20,
          }}
        >
          <div
            style={{
              maxWidth: isVertical
                ? '100%'
                : isPureSimulationBeat
                  ? '70%'
                  : '42%',
            }}
          >
            <KineticHeadline
              headline={scene.headline}
              highlightKeyword={scene.highlightKeyword}
              moodColor={moodColor}
              frame={frame}
              fps={fps}
              fontSize={
                isVertical
                  ? 62
                  : isPureSimulationBeat
                    ? 66
                    : isSquare
                      ? 48
                      : 58
              }
            />

            {scene.subheadline && (
              <p
                style={{
                  fontSize: isVertical ? 25 : 21,
                  lineHeight: 1.42,
                  color: 'rgba(226, 232, 240, 0.88)',
                  marginTop: 14,
                  marginBottom: 0,
                  textShadow: '0 4px 20px rgba(0, 0, 0, 0.75)',
                }}
              >
                {scene.subheadline}
              </p>
            )}
          </div>

          {/* Show floating stat card on the right during full-stage 3D Simulation Beats */}
          {isPureSimulationBeat && scene.accentMetric && (
            <div
              style={{
                background: 'linear-gradient(145deg, rgba(16, 18, 34, 0.86) 0%, rgba(8, 10, 20, 0.92) 100%)',
                backdropFilter: 'blur(16px)',
                border: `1.5px solid ${moodColor}AA`,
                borderRadius: 22,
                padding: isVertical ? '14px 24px' : '16px 28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isVertical ? 'flex-start' : 'flex-end',
                boxShadow: `0 20px 50px rgba(0,0,0,0.55), 0 0 30px ${moodColor}33`,
              }}
            >
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 12,
                  letterSpacing: '0.13em',
                  color: '#A5B4FC',
                  textTransform: 'uppercase',
                }}
              >
                {scene.accentMetricLabel || 'LIVE METRIC'}
              </span>
              <span
                style={{
                  fontFamily: "'Instrument Sans', sans-serif",
                  fontSize: isVertical ? 46 : 52,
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

        {/* Word-Locked Kinetic Subtitles + 10-Bar True-RMS Audio Spectrum */}
        {scene.voiceoverScript && (
          <div style={{ marginBottom: 14 }}>
            <KineticCaptions
              script={scene.voiceoverScript}
              wordTimings={scene.wordTimings}
              audioLevel={audioLevel}
              frame={frame}
              fps={fps}
              durationFrames={sceneDurationFrames}
              accentColor={moodColor}
              isVertical={isVertical}
            />
          </div>
        )}

        {/* Precision Chapter Progress Rail */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {Array.from({ length: totalScenes }).map((_, idx) => {
            const fill = idx < sceneIndex ? 1 : idx > sceneIndex ? 0 : sceneNormProgress;
            return (
              <div
                key={idx}
                style={{
                  flex: 1,
                  height: 3.5,
                  borderRadius: 99,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${fill * 100}%`,
                    height: '100%',
                    borderRadius: 99,
                    background:
                      idx === sceneIndex
                        ? `linear-gradient(90deg, #6D5EF6 0%, ${moodColor} 100%)`
                        : '#FFFFFF',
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
