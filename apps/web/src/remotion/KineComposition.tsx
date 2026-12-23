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
import { VersusBattleScene } from './templates/VersusBattleScene';
import { ViralHookReelScene } from './templates/ViralHookReelScene';

export interface KineCompositionProps {
  storyboard: KineStoryboard;
  voiceoverUrl?: string | null;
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
  showWatermark = false,
  mutedAudio = false,
}) => {
  const theme = STUDIO_THEMES[storyboard.themeId] || STUDIO_THEMES['warm-cream'];
  const { timings } = getSceneTimings(storyboard);
  const popSfx = getMicroPopSfxUri();
  const whooshSfx = getSoftWhooshSfxUri();
  const ambientMusicUri = getAmbientMusicUri(storyboard.musicMood || 'cinematic');
  const isCinematic = storyboard.templateId === 'cinematic-explainer';
  const hasAnySceneVoice = timings.some((t) => Boolean(t.scene.voiceoverAudioUrl));

  return (
    <>
      {timings.map((t) => (
        <Sequence
          key={`${t.scene.id}-${t.index}`}
          from={t.startFrame}
          durationInFrames={t.durationInFrames}
        >
          {isCinematic ? (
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

          {/* Per-scene AI Neural Voiceover (when user hasn't overridden with custom mic track) */}
          {!voiceoverUrl && t.scene.voiceoverAudioUrl && !mutedAudio && (
            <Audio src={t.scene.voiceoverAudioUrl} volume={1} />
          )}

          {/* Subtle synthesized micro-SFX on scene transition */}
          {storyboard.sfxEnabled && !mutedAudio && (
            <Audio src={t.index === 0 ? popSfx : whooshSfx} volume={0.26} />
          )}
        </Sequence>
      ))}

      {/* Warm documentary ambient soundtrack bed (ducked cleanly underneath narration) */}
      {ambientMusicUri && !mutedAudio && (
        <Audio
          src={ambientMusicUri}
          loop
          volume={voiceoverUrl || hasAnySceneVoice ? 0.2 : 0.32}
        />
      )}

      {/* Optional user-recorded or uploaded full human voiceover track */}
      {voiceoverUrl && !mutedAudio && <Audio src={voiceoverUrl} volume={1} />}
    </>
  );
};
