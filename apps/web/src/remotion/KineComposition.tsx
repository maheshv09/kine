import React from 'react';
import { Audio, Sequence } from 'remotion';
import {
  STUDIO_THEMES,
  getSceneTimings,
  type KineScene,
  type KineStoryboard,
  type Pacing,
  type StudioTheme,
  type TemplateId,
} from '@kine/shared';
import {
  getAmbientMusicUri,
  getMicroPopSfxUri,
  getSoftWhooshSfxUri,
} from '../lib/sfx';
import { SceneChrome } from './SceneChrome';
import { AnimatedSceneTemplate } from './templates/AnimatedSceneTemplate';
import { CinematicExplainerScene } from './templates/CinematicExplainerScene';
import { KineticDataChartScene } from './templates/KineticDataChartScene';
import { ProductLaunchScene } from './templates/ProductLaunchScene';
import { StoryTimelineScene } from './templates/StoryTimelineScene';
import { SystemExplainerScene } from './templates/SystemExplainerScene';
import { ThreeAnimatedScene } from './templates/ThreeAnimatedScene';
import { VersusBattleScene } from './templates/VersusBattleScene';
import { ViralHookReelScene } from './templates/ViralHookReelScene';

export interface KineCompositionProps {
  storyboard: KineStoryboard;
  voiceoverUrl?: string | null;
  masterAudioUrl?: string | null;
  showWatermark?: boolean;
  mutedAudio?: boolean;
}

const renderTemplateBody = (
  templateId: TemplateId,
  scene: KineScene,
  theme: StudioTheme,
  pacing: Pacing
) => {
  switch (templateId) {
    case 'animated-scene':
      return <AnimatedSceneTemplate scene={scene} theme={theme} pacing={pacing} />;
    case 'system-explainer':
      return <SystemExplainerScene scene={scene} theme={theme} pacing={pacing} />;
    case 'kinetic-data-chart':
      return <KineticDataChartScene scene={scene} theme={theme} pacing={pacing} />;
    case 'story-timeline':
      return <StoryTimelineScene scene={scene} theme={theme} pacing={pacing} />;
    case 'viral-hook-reel':
      return <ViralHookReelScene scene={scene} theme={theme} pacing={pacing} />;
    case 'versus-battle':
      return <VersusBattleScene scene={scene} theme={theme} pacing={pacing} />;
    case 'product-launch':
    default:
      return <ProductLaunchScene scene={scene} theme={theme} pacing={pacing} />;
  }
};

export const KineComposition: React.FC<KineCompositionProps> = ({
  storyboard,
  voiceoverUrl = null,
  masterAudioUrl = null,
  showWatermark = false,
  mutedAudio = false,
}) => {
  const theme = STUDIO_THEMES[storyboard.themeId] || STUDIO_THEMES['warm-cream'];
  const { timings } = getSceneTimings(storyboard);
  const popSfx = getMicroPopSfxUri();
  const whooshSfx = getSoftWhooshSfxUri();
  const ambientMusicUri = getAmbientMusicUri(storyboard.musicMood || 'cinematic');
  const isThree3D = storyboard.templateId === 'three-3d-animation';
  const isCinematic = storyboard.templateId === 'cinematic-explainer';

  // Prefer single continuous preloaded master narration track (zero scene-boundary buffering/cuts!)
  const effectiveMasterVoice = voiceoverUrl || masterAudioUrl || storyboard.masterAudioUrl || null;
  const hasAnySceneVoice =
    Boolean(effectiveMasterVoice) || timings.some((t) => Boolean(t.scene.voiceoverAudioUrl));

  return (
    <>
      {timings.map((t) => (
        <Sequence
          key={`${t.scene.id}-${t.index}`}
          from={t.startFrame}
          durationInFrames={t.durationInFrames}
        >
          {isThree3D ? (
            <ThreeAnimatedScene
              scene={t.scene}
              sceneIndex={t.index}
              totalScenes={timings.length}
              sceneDurationFrames={t.durationInFrames}
              pacing={storyboard.pacing}
              brandTag={storyboard.brandTag || 'kine.'}
              showWatermark={showWatermark}
            />
          ) : isCinematic ? (
            <CinematicExplainerScene
              scene={t.scene}
              sceneIndex={t.index}
              totalScenes={timings.length}
              sceneDurationFrames={t.durationInFrames}
              pacing={storyboard.pacing}
              brandTag={storyboard.brandTag || 'kine.'}
              showWatermark={showWatermark}
            />
          ) : (
            <SceneChrome
              theme={theme}
              badge={t.scene.badge}
              brandTag={storyboard.brandTag || 'kine.'}
              sceneIndex={t.index}
              totalScenes={timings.length}
              sceneDurationFrames={t.durationInFrames}
              showGrid={storyboard.showGrid}
              showGrain={storyboard.showGrain}
              showWatermark={showWatermark}
            >
              {renderTemplateBody(storyboard.templateId, t.scene, theme, storyboard.pacing)}
            </SceneChrome>
          )}

          {/* Per-scene audio fallback ONLY when no stitched masterAudioUrl exists (e.g., after manual scene edits) */}
          {!effectiveMasterVoice && t.scene.voiceoverAudioUrl && !mutedAudio && (
            <Audio src={t.scene.voiceoverAudioUrl} volume={1} />
          )}

          {/* Micro-SFX only when not competing with a continuous narrated master track */}
          {storyboard.sfxEnabled && !effectiveMasterVoice && !mutedAudio && (
            <Audio src={t.index === 0 ? popSfx : whooshSfx} volume={0.24} />
          )}
        </Sequence>
      ))}

      {/* SINGLE CONTINUOUS MASTER NARRATION TRACK (0ms seek latency, zero cuts between scenes!) */}
      {effectiveMasterVoice && !mutedAudio && <Audio src={effectiveMasterVoice} volume={1} />}

      {/* Warm documentary ambient soundtrack bed (ducked cleanly underneath narration) */}
      {ambientMusicUri && !mutedAudio && (
        <Audio
          src={ambientMusicUri}
          loop
          volume={hasAnySceneVoice ? 0.16 : 0.3}
        />
      )}
    </>
  );
};
