import React, { useLayoutEffect, useRef } from 'react';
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
import { WebGL25DParallaxCanvas } from '../components/WebGL25DParallaxCanvas';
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

/** Smoothly rolls tabular numeric values inside strings like "800 mm", "100,000", "45°C" while keeping years intact */
const AnimatedMetricValue: React.FC<{ value: string; progress: number }> = ({ value, progress }) => {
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

/**
 * 60fps Depth-Sorted Volumetric Canvas VFX Overlay:
 * Renders soft radial-glow particles, volumetric sunbeam shafts, rain streaks, or snow with 3D parallax speed!
 */
const VolumetricVfxCanvas: React.FC<{
  atmosphere?: AtmosphereVfx;
  moodColor: string;
  audioLevel: number;
}> = ({ atmosphere = 'bokeh', moodColor, audioLevel }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cw = Math.round(width * 0.5);
  const ch = Math.round(height * 0.5);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, cw, ch);
    if (atmosphere === 'none') return;

    const t = frame / fps;

    // 1. Soft Volumetric Anamorphic God-Ray Shafts
    if (atmosphere === 'sunbeams' || atmosphere === 'bokeh' || atmosphere === 'embers') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayGrad = ctx.createLinearGradient(cw * 0.15, 0, cw * 0.78, ch * 0.85);
      rayGrad.addColorStop(0, `${moodColor}2E`);
      rayGrad.addColorStop(0.45, 'rgba(255, 240, 200, 0.07)');
      rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rayGrad;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    // 2. Depth-Sorted Parallax Particles
    if (atmosphere === 'rain') {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 65; i++) {
        const depth = 0.5 + (i % 5) * 0.25;
        const x = (((i * 97 + t * 48 * depth) % (cw + 80)) - 40);
        const y = (((i * 61 + t * 520 * depth) % (ch + 80)) - 40);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 7 * depth, y + 26 * depth);
        ctx.stroke();
      }
      return;
    }

    const count = atmosphere === 'snow' ? 48 : 34;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < count; i++) {
      const depth = 0.35 + ((i * 17) % 10) / 10; // 0.35 (far) .. 1.25 (foreground bokeh!)
      const baseX = ((i * 137.5) % 100) / 100;
      const baseY = ((i * 79.3) % 100) / 100;
      const driftX = Math.sin(t * (0.55 + depth * 0.3) + i) * 26 * depth;
      const dirY = atmosphere === 'snow' ? 1 : -1;
      const speedY = atmosphere === 'snow' ? 42 : 22;

      const x = ((baseX * cw + driftX) % cw + cw) % cw;
      const y = ((baseY * ch + dirY * t * speedY * depth) % ch + ch) % ch;
      const radius =
        (atmosphere === 'bokeh' ? 5 + (i % 4) * 4.5 : 2.2 + (i % 3) * 1.8) *
        depth *
        (1 + audioLevel * 0.22);

      const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
      const alpha = (0.16 + 0.22 * Math.sin(t * 2.4 + i) ** 2).toFixed(3);
      if (atmosphere === 'embers') {
        g.addColorStop(0, `rgba(255, 237, 213, ${alpha})`);
        g.addColorStop(0.45, `rgba(249, 115, 22, ${alpha})`);
      } else if (atmosphere === 'snow') {
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        g.addColorStop(0.6, `rgba(224, 242, 254, ${(Number(alpha) * 0.5).toFixed(3)})`);
      } else {
        g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        g.addColorStop(0.45, `${moodColor}44`);
      }
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }, [frame, fps, cw, ch, atmosphere, moodColor, audioLevel]);

  return (
    <canvas
      ref={canvasRef}
      width={cw}
      height={ch}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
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
          config: { damping: 18, stiffness: 215, mass: 0.72 },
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
                ? `linear-gradient(135deg, ${moodColor}F0 0%, #6D5EF6E6 100%)`
                : 'transparent',
              boxShadow: isAccent ? `0 10px 30px ${moodColor}55` : 'none',
              textShadow: isAccent ? 'none' : '0 4px 24px rgba(0,0,0,0.8)',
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
          background: 'rgba(10, 12, 20, 0.8)',
          backdropFilter: 'blur(18px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 22,
          padding: isVertical ? '14px 24px' : '12px 28px',
          maxWidth: isVertical ? '94%' : '82%',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          boxShadow: '0 20px 52px rgba(0, 0, 0, 0.55)',
        }}
      >
        {/* Live 7-Bar Audio-Reactive Vocal Spectrum */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 26, flexShrink: 0 }}>
          {[0.6, 1.0, 1.25, 0.85, 1.2, 0.9, 0.65].map((m, i) => {
            const osc = 0.72 + 0.28 * Math.abs(Math.sin(currentSec * (9 + i * 1.8) + i));
            const h = Math.max(5, Math.min(24, 4 + audioLevel * 20 * m * osc));
            return (
              <div
                key={i}
                style={{
                  width: 3,
                  height: h,
                  borderRadius: 99,
                  background: i % 2 === 0 ? accentColor : 'rgba(226, 232, 240, 0.75)',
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
                  fontSize: isVertical ? 36 : 30,
                  fontWeight: isCurrent ? 600 : 500,
                  letterSpacing: '-0.02em',
                  color: isCurrent
                    ? '#FFFFFF'
                    : isSpoken
                      ? 'rgba(248, 250, 252, 0.94)'
                      : 'rgba(203, 213, 225, 0.6)',
                  background: isCurrent
                    ? `linear-gradient(135deg, ${accentColor} 0%, #6D5EF6 100%)`
                    : 'transparent',
                  padding: isCurrent ? '2px 12px 4px 12px' : '2px 2px',
                  borderRadius: 10,
                  transform: isCurrent ? 'scale(1.05)' : 'scale(1)',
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

/**
 * Computes 3D Spatial Depth-Parallax Camera Motion:
 * Combines smooth dolly zoom, X/Y pan, subtle 3D perspective tilt, and whip-zoom punch on shot cuts!
 */
function compute3DParallaxTransform(
  motion: CameraMotion | undefined,
  progress: number,
  shotIndex: number,
  cutPunch: number,
  audioLevel: number
): string {
  const mode =
    motion ||
    (['zoom-in', 'pan-right', 'zoom-out', 'pan-left', 'drift-up'] as CameraMotion[])[
      shotIndex % 5
    ];

  // Subtle living organic micro-pulse + whip-cut zoom settle
  const breath = audioLevel * 0.012;
  const punchBoost = (1 - cutPunch) * 0.065;

  switch (mode) {
    case 'zoom-out': {
      const s = interpolate(progress, [0, 1], [1.18, 1.05]) + breath + punchBoost;
      const rx = interpolate(progress, [0, 1], [1.6, -0.8]);
      return `perspective(1200px) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(2)}deg)`;
    }
    case 'pan-left': {
      const x = interpolate(progress, [0, 1], [3.2, -3.2]);
      const ry = interpolate(progress, [0, 1], [-2.2, 2.2]);
      const s = 1.14 + breath + punchBoost;
      return `perspective(1200px) scale(${s.toFixed(4)}) translateX(${x.toFixed(2)}%) rotateY(${ry.toFixed(2)}deg)`;
    }
    case 'pan-right': {
      const x = interpolate(progress, [0, 1], [-3.2, 3.2]);
      const ry = interpolate(progress, [0, 1], [2.2, -2.2]);
      const s = 1.14 + breath + punchBoost;
      return `perspective(1200px) scale(${s.toFixed(4)}) translateX(${x.toFixed(2)}%) rotateY(${ry.toFixed(2)}deg)`;
    }
    case 'drift-up': {
      const y = interpolate(progress, [0, 1], [2.8, -2.8]);
      const rx = interpolate(progress, [0, 1], [-1.8, 1.8]);
      const s = 1.13 + breath + punchBoost;
      return `perspective(1200px) scale(${s.toFixed(4)}) translateY(${y.toFixed(2)}%) rotateX(${rx.toFixed(2)}deg)`;
    }
    case 'zoom-in':
    default: {
      const s = interpolate(progress, [0, 1], [1.05, 1.18]) + breath + punchBoost;
      const ry = interpolate(progress, [0, 1], [-1.5, 1.5]);
      return `perspective(1200px) scale(${s.toFixed(4)}) rotateY(${ry.toFixed(2)}deg)`;
    }
  }
}

const FullBleed3DParallaxShot: React.FC<{
  shot: BRollShot;
  transform: string;
  sheenOffset: number;
  moodColor: string;
  audioLevel: number;
  isVertical: boolean;
  cameraMotion?: CameraMotion;
  atmosphere?: AtmosphereVfx;
  shotProgress: number;
  cutPunch: number;
  shotIndex: number;
}> = ({
  shot,
  transform,
  sheenOffset,
  moodColor,
  audioLevel,
  isVertical,
  cameraMotion,
  atmosphere,
  shotProgress,
  cutPunch,
  shotIndex,
}) => {
  // Use REAL GPU WebGL 2.5D Depth-Parallax & Living Motion Shader for all image shots (both Pixar-3D CGI & Real Landmarks!)
  if (shot.imageUrl && !shot.videoUrl) {
    return (
      <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#070910' }}>
        <WebGL25DParallaxCanvas
          imageUrl={shot.imageUrl}
          cameraMotion={cameraMotion}
          atmosphere={atmosphere}
          moodColor={moodColor}
          audioLevel={audioLevel}
          shotProgress={shotProgress}
          cutPunch={cutPunch}
          shotIndex={shotIndex}
        />
      </AbsoluteFill>
    );
  }

  const mediaStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    objectPosition: 'center 38%',
    filter: `contrast(1.07) saturate(1.12) brightness(${(1 + audioLevel * 0.05).toFixed(3)})`,
    transform,
    transformOrigin: 'center center',
  };

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#070910' }}>
      {shot.videoUrl ? (
        <Video src={shot.videoUrl} muted loop style={mediaStyle} />
      ) : shot.imageUrl ? (
        <Img src={shot.imageUrl} style={mediaStyle} />
      ) : null}

      <AbsoluteFill
        style={{
          background: `linear-gradient(112deg, transparent ${sheenOffset - 26}%, rgba(255,255,255,0.11) ${sheenOffset}%, ${moodColor}18 ${sheenOffset + 10}%, transparent ${sheenOffset + 28}%)`,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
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

  // Audio-reactive loudness level from real WAV RMS envelope
  const env = scene.audioEnvelope;
  const sceneNorm = Math.min(0.999, Math.max(0, frame / Math.max(1, sceneDurationFrames)));
  const audioLevel =
    env && env.length > 0
      ? env[Math.min(env.length - 1, Math.floor(sceneNorm * env.length))]
      : 0.35 + 0.25 * Math.abs(Math.sin((frame / fps) * 4.2));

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
  const cutPunch = spring({
    frame: shotFrame,
    fps,
    config: { damping: 16, stiffness: 220, mass: 0.65 },
  });
  const cutFlash =
    activeShotIndex > 0
      ? interpolate(shotFrame, [0, 4, 15], [0, 0.28, 0], { extrapolateRight: 'clamp' })
      : 0;
  const sheenOffset = interpolate(shotProg, [0, 1], [-30, 130]);

  const statSpring = spring({ frame: Math.max(0, frame - 8), fps, config: springCfg });
  const sceneEnter =
    sceneIndex === 0 ? 1 : interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const sceneExit =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 9, sceneDurationFrames], [1, 0], {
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
      {/* LAYER 1: FULL-BLEED BESPOKE PIXAR-3D CGI OR VERIFIED REAL-PLACE WITH WEBGL 2.5D DEPTH PARALLAX */}
      {activeShot ? (
        <FullBleed3DParallaxShot
          shot={activeShot}
          transform={compute3DParallaxTransform(
            scene.cameraMotion,
            shotProg,
            sceneIndex * 2 + activeShotIndex,
            cutPunch,
            audioLevel
          )}
          sheenOffset={sheenOffset}
          moodColor={moodColor}
          audioLevel={audioLevel}
          isVertical={isVertical}
          cameraMotion={scene.cameraMotion}
          atmosphere={scene.atmosphere}
          shotProgress={shotProg}
          cutPunch={cutPunch}
          shotIndex={sceneIndex * 2 + activeShotIndex}
        />
      ) : (
        <WebGLShaderBackdrop
          shader={scene.shaderBackdrop || 'aurora-silk'}
          moodColor={moodColor}
          audioLevel={audioLevel}
          intensity={0.92}
        />
      )}

      {/* LAYER 2: 60FPS DEPTH-SORTED VOLUMETRIC CANVAS PARTICLES & GOD-RAYS */}
      <VolumetricVfxCanvas
        atmosphere={scene.atmosphere || 'bokeh'}
        moodColor={moodColor}
        audioLevel={audioLevel}
      />

      {/* ANAMORPHIC LIGHT-LEAK ON MULTI-SHOT WHIP CUTS */}
      {cutFlash > 0.01 && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(108deg, transparent 18%, #6D5EF6 46%, ${moodColor} 54%, #FFFFFF 60%, transparent 86%)`,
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
            ? 'linear-gradient(180deg, rgba(6,8,14,0.42) 0%, rgba(6,8,14,0.03) 36%, rgba(6,8,14,0.48) 68%, rgba(6,8,14,0.92) 100%)'
            : 'linear-gradient(180deg, rgba(6,8,14,0.38) 0%, rgba(6,8,14,0.04) 38%, rgba(6,8,14,0.65) 76%, rgba(6,8,14,0.92) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* LAYER 3: EDITORIAL CHAPTER GRAPHICS, ANIMATED TELEMETRY CARD & WORD-LOCKED CAPTIONS */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 148 : 46,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Top Clean Chapter Header + Multi-Chapter Progress Dots */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(10, 12, 20, 0.64)',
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
                  boxShadow: `0 0 12px ${moodColor}`,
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

            {/* Subtle Chapter Progress Segmented Pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              {Array.from({ length: totalScenes }, (_, idx) => {
                const fill = idx < sceneIndex ? 1 : idx === sceneIndex ? sceneNorm : 0;
                return (
                  <div
                    key={idx}
                    style={{
                      width: idx === sceneIndex ? 28 : 10,
                      height: 4,
                      borderRadius: 99,
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.round(fill * 100)}%`,
                        height: '100%',
                        backgroundColor: moodColor,
                      }}
                    />
                  </div>
                );
              })}
            </div>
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

        {/* Lower-Third Headline + Animated Vector Ring Stat Card */}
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
                background: 'rgba(12, 14, 24, 0.82)',
                backdropFilter: 'blur(18px)',
                border: `1.5px solid ${moodColor}BB`,
                borderRadius: 22,
                padding: isVertical ? '12px 22px' : '14px 24px',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                boxShadow: `0 20px 48px rgba(0,0,0,0.55), 0 0 28px ${moodColor}33`,
                opacity: statSpring,
                transform: `translateY(${interpolate(statSpring, [0, 1], [18, 0])}px)`,
              }}
            >
              {/* Animated 60fps SVG Orbital Gauge */}
              <svg width={44} height={44} viewBox="0 0 44 44" style={{ flexShrink: 0 }}>
                <circle
                  cx={22}
                  cy={22}
                  r={17}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth={3}
                />
                <circle
                  cx={22}
                  cy={22}
                  r={17}
                  fill="none"
                  stroke={moodColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={106.8}
                  strokeDashoffset={106.8 * (1 - Math.min(1, statSpring * 0.82 + sceneNorm * 0.18))}
                  transform="rotate(-90 22 22)"
                />
                <circle cx={22} cy={22} r={5 + audioLevel * 2.5} fill={moodColor} />
              </svg>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 11,
                    letterSpacing: '0.12em',
                    color: '#CBD5E1',
                    textTransform: 'uppercase',
                  }}
                >
                  {scene.accentMetricLabel || 'KEY METRIC'}
                </span>
                <span
                  style={{
                    fontFamily: "'Instrument Sans', sans-serif",
                    fontSize: isVertical ? 38 : 44,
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
            </div>
          )}
        </div>

        {/* Bottom Word-Locked Documentary Subtitles + Audio Spectrum */}
        <DocumentaryCaptions
          script={scene.voiceoverScript || scene.subheadline || scene.headline}
          wordTimings={scene.wordTimings}
          audioLevel={audioLevel}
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
