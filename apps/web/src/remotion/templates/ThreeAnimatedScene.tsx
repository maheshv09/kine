import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { KineScene, Pacing, WordTiming } from '@kine/shared';
import { getSpringConfig } from '@kine/shared';
import { ThreeVfxComposer } from '../three/ThreeVfxComposer';
import { ThreeWorldCanvas } from '../three/ThreeWorldCanvas';

interface Props {
  scene: KineScene;
  sceneIndex: number;
  totalScenes: number;
  sceneDurationFrames: number;
  pacing: Pacing;
  brandTag?: string;
  showWatermark?: boolean;
}

/**
 * Authentic Viral 3D Reel Captions (@animate.cloud / Modern Short-Form Style):
 * Bold crisp white words with dark outline & soft drop-shadow, 2–4 words at a time,
 * leaving 90% of the 3D animated world & characters completely unobstructed!
 */
const ViralReelOutlinedCaptions: React.FC<{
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

  // Tight 3-word (vertical) or 5-word (horizontal) punchy viral chunks (like "wave back")
  const chunkSize = isVertical ? 3 : 5;
  const chunkStart = Math.floor(currentWordIndex / chunkSize) * chunkSize;
  const visibleWords = words.slice(chunkStart, chunkStart + chunkSize);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: isVertical ? '8px 14px' : '8px 16px',
        padding: '0 24px',
      }}
    >
      {visibleWords.map((word, idx) => {
        const absIdx = chunkStart + idx;
        const isCurrent = absIdx === currentWordIndex;
        return (
          <span
            key={`${word}-${absIdx}`}
            style={{
              fontFamily: "'Instrument Sans', 'Inter', sans-serif",
              fontSize: isVertical ? 60 : 48,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: isCurrent ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)',
              WebkitTextStroke: isVertical ? '3px #111113' : '2.5px #111113',
              paintOrder: 'stroke fill',
              textShadow:
                '0 6px 18px rgba(0, 0, 0, 0.65), 0 2px 4px rgba(0, 0, 0, 0.85)',
              background: isCurrent ? accentColor : 'transparent',
              padding: isCurrent ? '2px 16px 6px 16px' : '2px 2px',
              borderRadius: 16,
              transform: isCurrent ? 'scale(1.07)' : 'scale(1)',
              boxShadow: isCurrent ? '0 10px 26px rgba(0,0,0,0.38)' : 'none',
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const ThreeAnimatedScene: React.FC<Props> = ({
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
  const springCfg = getSpringConfig(pacing);

  const durationSec = sceneDurationFrames / fps;
  const accentColor = scene.threeStage?.accentColor || scene.moodColor || '#6D5EF6';

  // Sample real WAV RMS loudness envelope so 3D characters' speech & gestures sync to the narrator's voice!
  const env = scene.audioEnvelope;
  const normProg = Math.min(0.999, Math.max(0, frame / Math.max(1, sceneDurationFrames)));
  const audioLevel =
    env && env.length > 0
      ? env[Math.min(env.length - 1, Math.floor(normProg * env.length))]
      : 0.35 + 0.25 * Math.abs(Math.sin((frame / fps) * 4.5));

  const headerSpring = spring({ frame, fps, config: springCfg });
  const titleCardOpacity = interpolate(
    frame,
    [0, 12, Math.min(135, Math.floor(sceneDurationFrames * 0.48)), Math.min(165, Math.floor(sceneDurationFrames * 0.6))],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const sceneEnter = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const sceneExit =
    sceneIndex < totalScenes - 1
      ? interpolate(frame, [sceneDurationFrames - 8, sceneDurationFrames], [1, 0], {
          extrapolateLeft: 'clamp',
        })
      : 1;

  const padX = isVertical ? 48 : 72;
  const padY = isVertical ? 60 : 44;

  // Use the HDRI PBR + UnrealBloom 3D VFX Scene Composer whenever vfxStage is defined
  // OR whenever the scene is not explicitly locked to a character-skit world preset!
  const explicitCharWorld =
    !scene.vfxStage &&
    Boolean(
      scene.threeStage?.preset &&
        (scene.threeStage.preset === 'city-sidewalk' ||
          scene.threeStage.preset === 'cozy-desk-room' ||
          scene.threeStage.preset === 'heritage-fort-palace' ||
          scene.threeStage.preset === 'cricket-stadium')
    );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0E1117',
        overflow: 'hidden',
        opacity: sceneEnter * sceneExit,
      }}
    >
      {/* FULL-BLEED 60FPS THREE.JS 3D VFX & PBR SIMULATION OR 3D CHARACTER WORLD */}
      {explicitCharWorld ? (
        <ThreeWorldCanvas
          scene={scene}
          audioLevel={audioLevel}
          durationSec={durationSec}
        />
      ) : (
        <ThreeVfxComposer
          scene={scene}
          audioLevel={audioLevel}
          durationSec={durationSec}
        />
      )}

      {/* Gentle bottom cinema vignette so crisp white outlined captions always pop cleanly */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(10,12,18,0.28) 0%, rgba(10,12,18,0.0) 22%, rgba(10,12,18,0.0) 68%, rgba(10,12,18,0.52) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* CLEAN MINIMAL FOREGROUND OVERLAY (ZERO CLUTTERED DEBUG BADGES!) */}
      <AbsoluteFill
        style={{
          paddingLeft: padX,
          paddingRight: padX,
          paddingTop: padY,
          paddingBottom: isVertical ? 148 : 54,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          pointerEvents: 'none',
        }}
      >
        {/* Top Discreet Chapter Eyebrow + Brand Mark */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [-12, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                backgroundColor: 'rgba(15, 17, 23, 0.56)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: 999,
                padding: '7px 18px',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: accentColor,
                }}
              />
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: isVertical ? 17 : 14,
                  fontWeight: 600,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: '#FFFFFF',
                }}
              >
                {scene.badge || `SCENE 0${sceneIndex + 1}`}
              </span>
            </div>

            {scene.accentMetric && (
              <div
                style={{
                  backgroundColor: 'rgba(15, 17, 23, 0.56)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  borderRadius: 999,
                  padding: '7px 16px',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: isVertical ? 16 : 14,
                  fontWeight: 600,
                  color: '#FDE68A',
                }}
              >
                {scene.accentMetric}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {showWatermark && (
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13,
                  color: 'rgba(255,255,255,0.88)',
                  backgroundColor: 'rgba(15,17,23,0.52)',
                  padding: '5px 12px',
                  borderRadius: 999,
                }}
              >
                720p preview
              </span>
            )}
            <span
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 28 : 24,
                fontWeight: 600,
                letterSpacing: '-0.04em',
                color: '#FFFFFF',
                textShadow: '0 2px 12px rgba(0,0,0,0.5)',
              }}
            >
              {brandTag}
            </span>
          </div>
        </div>

        {/* Clean Cinema Chapter Title Intro (appears gracefully for first ~2.3s then fades out so the 3D scene breathes!) */}
        {titleCardOpacity > 0.02 && (
          <div
            style={{
              opacity: titleCardOpacity,
              transform: `translateY(${interpolate(titleCardOpacity, [0, 1], [14, 0])}px)`,
              maxWidth: isVertical ? '92%' : '54%',
              marginTop: isVertical ? 18 : 12,
              marginBottom: 'auto',
            }}
          >
            <div
              style={{
                fontFamily: "'Instrument Sans', sans-serif",
                fontSize: isVertical ? 48 : 42,
                fontWeight: 600,
                lineHeight: 1.08,
                letterSpacing: '-0.035em',
                color: '#FFFFFF',
                textShadow: '0 6px 24px rgba(0,0,0,0.68)',
              }}
            >
              {scene.headline}
            </div>
          </div>
        )}

        {/* Bottom Viral @animate.cloud Outlined Word-Synced Captions */}
        <div style={{ marginTop: 'auto' }}>
          <ViralReelOutlinedCaptions
            script={scene.voiceoverScript || scene.subheadline || scene.headline}
            wordTimings={scene.wordTimings}
            frame={frame}
            fps={fps}
            durationFrames={sceneDurationFrames}
            accentColor={accentColor}
            isVertical={isVertical}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
