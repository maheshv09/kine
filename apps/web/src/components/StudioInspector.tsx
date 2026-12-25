import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Layers, Loader2, Mic, Palette, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import {
  TEMPLATE_LIST,
  THEME_LIST,
  type AspectRatio,
  type AtmosphereVfx,
  type CameraMotion,
  type KineScene,
  type KineStoryboard,
  type Pacing,
  type ShaderBackdrop,
  type TemplateId,
  type ThreeCharAction,
  type ThreeCharExpression,
  type ThreeLandmarkKind,
  type ThreePreset,
  type ThreeTimeOfDay,
  type VfxActorKind,
  type VfxEmitterKind,
  type VfxEnvironment,
  type VisualModule,
} from '@kine/shared';
import { searchSceneImageApi } from '../lib/api';
import { buildPixar3DPrompt, generateClient3DSceneImage } from '../lib/client-genai';
import { VoiceoverPanel } from './VoiceoverPanel';

interface StudioInspectorProps {
  storyboard: KineStoryboard;
  activeSceneIndex: number;
  onUpdateStoryboard: (updater: (prev: KineStoryboard) => KineStoryboard) => void;
  voiceoverUrl: string | null;
  voiceoverLabel: string | null;
  onSetVoiceover: (url: string | null, label: string | null) => void;
  onSeekToFrame: (frame: number) => void;
}

type InspectorTab = 'scene' | 'style' | 'audio';

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  storyboard,
  activeSceneIndex,
  onUpdateStoryboard,
  voiceoverUrl,
  voiceoverLabel,
  onSetVoiceover,
  onSeekToFrame,
}) => {
  const [tab, setTab] = useState<InspectorTab>('scene');
  const [imageQueryInput, setImageQueryInput] = useState('');
  const [searchingImg, setSearchingImg] = useState(false);
  const [generating3D, setGenerating3D] = useState(false);
  const [imgSearchErr, setImgSearchErr] = useState<string | null>(null);
  const scene = storyboard.scenes[activeSceneIndex] || storyboard.scenes[0];

  const handleGenerate3DAiVisual = async () => {
    if (!scene) return;
    setGenerating3D(true);
    setImgSearchErr(null);
    try {
      const customPrompt = imageQueryInput.trim()
        ? `${imageQueryInput.trim()}, stylized 3D Pixar and Kurzgesagt cinema animation render, dramatic volumetric studio lighting, octane 3D render, no text`
        : buildPixar3DPrompt(scene, storyboard.title);
      const blobUrl = await generateClient3DSceneImage(
        customPrompt,
        storyboard.aspectRatio,
        activeSceneIndex
      );
      if (!blobUrl) {
        throw new Error('Free 3D render cluster busy—try again in a moment');
      }
      const existingShots = (scene.bRollShots || []).filter((s) => Boolean(s.imageUrl || s.videoUrl));
      updateActiveScene({
        imageUrl: blobUrl,
        imageFit: 'cover',
        imageAttribution: 'FLUX.1 3D Cinema',
        bRollShots: [
          { imageUrl: blobUrl, imageFit: 'cover', attribution: 'FLUX.1 3D Cinema' },
          ...existingShots.slice(0, 1),
        ],
      });
    } catch (err) {
      setImgSearchErr(err instanceof Error ? err.message : '3D render failed');
    } finally {
      setGenerating3D(false);
    }
  };

  const handleSwapSceneImage = async () => {
    const q = imageQueryInput.trim() || scene?.visualQuery || scene?.headline || '';
    if (!q) return;
    setSearchingImg(true);
    setImgSearchErr(null);
    try {
      const hit = await searchSceneImageApi(q);
      updateActiveScene({
        visualQuery: q,
        imageUrl: hit.proxiedUrl,
        imageFit: hit.imageFit,
        imageAttribution: hit.attribution,
      });
    } catch (err) {
      setImgSearchErr(err instanceof Error ? err.message : 'No matching visual found');
    } finally {
      setSearchingImg(false);
    }
  };

  const updateActiveScene = (patch: Partial<KineScene>) => {
    onUpdateStoryboard((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s, idx) =>
        idx === activeSceneIndex ? { ...s, ...patch } : s
      ),
    }));
  };

  const tabs: Array<{ id: InspectorTab; label: string; icon: React.ReactNode }> = [
    { id: 'scene', label: 'Scene', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'style', label: 'Style', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'audio', label: 'Audio & VO', icon: <Mic className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside className="flex h-full flex-col border-l border-[#E6E1D8] bg-[#FAF8F4]">
      {/* Top Zero-Credit Header + Spring Tabs */}
      <div className="border-b border-[#E6E1D8] px-4 pt-3 pb-3">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-display text-sm font-semibold text-[#111113]">
            Quick Editor
          </span>
          <span className="font-mono-code rounded-full bg-[#15803D]/10 px-2 py-0.5 text-[10px] font-medium text-[#15803D]">
            0 LLM CREDITS · LIVE
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] p-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                  active ? 'text-[#111113]' : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="inspectorTabPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {t.icon}
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {tab === 'scene' && scene && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                  Eyebrow Badge
                </label>
                <input
                  type="text"
                  value={scene.badge || ''}
                  onChange={(e) => updateActiveScene({ badge: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#111113] outline-none focus:border-[#111113]"
                />
              </div>
              <div>
                <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                  Duration ({scene.durationSec.toFixed(1)}s)
                </label>
                <input
                  type="range"
                  min={2}
                  max={Math.max(18, Math.ceil(scene.durationSec))}
                  step={0.5}
                  value={scene.durationSec}
                  onChange={(e) =>
                    onUpdateStoryboard((prev) => ({
                      ...prev,
                      masterAudioUrl: undefined,
                      scenes: prev.scenes.map((s, idx) =>
                        idx === activeSceneIndex ? { ...s, durationSec: Number(e.target.value) } : s
                      ),
                    }))
                  }
                  className="mt-3 w-full accent-[#111113]"
                />
              </div>
            </div>

            <div>
              <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                Headline
              </label>
              <input
                type="text"
                value={scene.headline}
                onChange={(e) => updateActiveScene({ headline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs font-medium text-[#111113] outline-none focus:border-[#111113]"
              />
            </div>

            <div>
              <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                Subheadline
              </label>
              <textarea
                rows={2}
                value={scene.subheadline || ''}
                onChange={(e) => updateActiveScene({ subheadline: e.target.value })}
                className="mt-1 w-full resize-none rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#111113] outline-none focus:border-[#111113]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                  Hero Stat / Metric
                </label>
                <input
                  type="text"
                  value={scene.accentMetric || ''}
                  onChange={(e) => updateActiveScene({ accentMetric: e.target.value })}
                  placeholder="e.g. 520M+"
                  className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#111113] outline-none focus:border-[#111113]"
                />
              </div>
              <div>
                <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                  Metric Label
                </label>
                <input
                  type="text"
                  value={scene.accentMetricLabel || ''}
                  onChange={(e) => updateActiveScene({ accentMetricLabel: e.target.value })}
                  placeholder="e.g. DAILY TXNS"
                  className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#111113] outline-none focus:border-[#111113]"
                />
              </div>
            </div>

            {/* Template-Specific Live Data Editors */}
            {storyboard.templateId === 'three-3d-animation' && (
              <div className="space-y-3.5 border-t border-[#E6E1D8] pt-4">
                <span className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                  3D PBR VFX &amp; Simulation Stage (UnrealBloom + HDRI)
                </span>

                {/* Composable 3D VFX Controls (when vfxStage or general 3D VFX mode is active) */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      3D VFX World
                    </label>
                    <select
                      value={scene.vfxStage?.environment || 'dark-studio-grid'}
                      onChange={(e) =>
                        updateActiveScene({
                          vfxStage: {
                            ...(scene.vfxStage || {}),
                            environment: e.target.value as VfxEnvironment,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="ocean-water">3D Ocean Waves</option>
                      <option value="bio-microscopic">3D Microscopic Bio</option>
                      <option value="dark-studio-grid">Obsidian HDRI Studio</option>
                      <option value="alpine-terrain">3D Alpine Terrain</option>
                      <option value="cosmos-nebula">3D Deep Cosmos</option>
                      <option value="golden-courtyard">Golden Courtyard</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      3D Particle VFX
                    </label>
                    <select
                      value={scene.vfxStage?.vfx || 'neural-sparks'}
                      onChange={(e) =>
                        updateActiveScene({
                          vfxStage: {
                            ...(scene.vfxStage || {}),
                            vfx: e.target.value as VfxEmitterKind,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="rising-vapor">Rising Vapor &amp; Steam</option>
                      <option value="solar-rays">Solar Photon Beams</option>
                      <option value="neural-sparks">Bioluminescent Sparks</option>
                      <option value="flowing-stream">Flowing Particle Stream</option>
                      <option value="shockwave-rings">3D Shockwave Rings</option>
                      <option value="rain-storm">3D Monsoon Rain</option>
                      <option value="snow-blizzard">3D Snowfall</option>
                      <option value="none">Clean Studio</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Primary 3D PBR Model
                  </label>
                  <select
                    value={scene.vfxStage?.actors?.[0]?.kind || 'atom-bohr'}
                    onChange={(e) => {
                      const nextKind = e.target.value as VfxActorKind;
                      const prevActors = scene.vfxStage?.actors || [
                        { id: 'a1', kind: nextKind, label: scene.headline.slice(0, 20).toUpperCase() },
                      ];
                      updateActiveScene({
                        vfxStage: {
                          ...(scene.vfxStage || {}),
                          actors: prevActors.map((a, i) => (i === 0 ? { ...a, kind: nextKind } : a)),
                        },
                      });
                    }}
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                  >
                    <option value="h2o-molecule">3D H2O Water Molecules</option>
                    <option value="molecule-cluster">3D Escaping Vapor Cluster</option>
                    <option value="sun-star">3D Blazing Sun &amp; Corona</option>
                    <option value="volumetric-cloud">3D Volumetric Cloud</option>
                    <option value="cell-mitosis">3D Dividing Mitosis Cells</option>
                    <option value="organic-cell">3D Translucent Bio Cell</option>
                    <option value="micro-swimmers">3D Microscopic Swimmers</option>
                    <option value="dna-helix">3D Iridescent DNA Helix</option>
                    <option value="brain-3d">3D Firing Human Brain</option>
                    <option value="heart-lungs-3d">3D Beating Heart &amp; Lungs</option>
                    <option value="skeleton-3d">3D Ivory Skeleton &amp; Ribcage</option>
                    <option value="stomach-digestive-3d">3D Digestive Stomach</option>
                    <option value="red-blood-cells">3D Red Blood Cell Stream</option>
                    <option value="human-holo-body">3D Human Body Hologram</option>
                    <option value="reactor-core">3D Cutaway Nuclear Core</option>
                    <option value="turbine-rotor">3D Spinning Turbine</option>
                    <option value="atom-bohr">3D Gyroscopic Atom</option>
                    <option value="black-hole">3D Black Hole Accretion</option>
                    <option value="earth-planet">3D Orbital Planet</option>
                    <option value="plant-leaf-cell">3D Photosynthesis Leaf</option>
                    <option value="fort-gateway">3D Fort Gateway</option>
                    <option value="palace-domes">3D Palace Domes</option>
                  </select>
                </div>

                <div className="pt-1">
                  <span className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Or Switch to 3D Character World Preset
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      3D Environment
                    </label>
                    <select
                      value={scene.threeStage?.preset || 'city-sidewalk'}
                      onChange={(e) =>
                        updateActiveScene({
                          vfxStage: undefined,
                          threeStage: {
                            ...(scene.threeStage || {}),
                            preset: e.target.value as ThreePreset,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="city-sidewalk">3D City Street &amp; Trees</option>
                      <option value="cozy-desk-room">3D Cozy Desk Studio</option>
                      <option value="heritage-fort-palace">3D Fort &amp; Palace Monument</option>
                      <option value="anatomy-holo-stage">3D Human Body &amp; DNA Hologram</option>
                      <option value="nature-valley">3D Mountains &amp; Seasons</option>
                      <option value="science-reactor-lab">3D Reactor &amp; Science Lab</option>
                      <option value="cricket-stadium">3D Cricket Stadium</option>
                      <option value="space-cosmos">3D Space &amp; Planet</option>
                      <option value="studio-stage">3D Keynote Stage</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Lighting / Time
                    </label>
                    <select
                      value={scene.threeStage?.timeOfDay || 'golden-hour'}
                      onChange={(e) =>
                        updateActiveScene({
                          threeStage: {
                            ...(scene.threeStage || {}),
                            timeOfDay: e.target.value as ThreeTimeOfDay,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="daylight">Crisp Daylight</option>
                      <option value="golden-hour">Warm Golden Hour</option>
                      <option value="warm-indoor">Cozy Clay Indoor</option>
                      <option value="monsoon-overcast">Monsoon Sky</option>
                      <option value="night-neon">Starlight Night</option>
                    </select>
                  </div>
                </div>

                {(scene.threeStage?.preset === 'heritage-fort-palace' ||
                  Boolean(scene.threeStage?.landmarkKind)) && (
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      3D Monument Architecture
                    </label>
                    <select
                      value={scene.threeStage?.landmarkKind || 'fort-gate'}
                      onChange={(e) =>
                        updateActiveScene({
                          threeStage: {
                            ...(scene.threeStage || {}),
                            preset: 'heritage-fort-palace',
                            landmarkKind: e.target.value as ThreeLandmarkKind,
                          },
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="fort-gate">Maratha Fort Bastions &amp; Gate</option>
                      <option value="mountain-fort">Cliff-Top Hill Fort &amp; Peaks</option>
                      <option value="palace-arches">Royal Palace Arches &amp; Domes</option>
                      <option value="temple-gopuram">Carved Temple Spire</option>
                      <option value="iron-tower">Iron Lattice Monument Tower</option>
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Character Action
                    </label>
                    <select
                      value={scene.threeStage?.characters?.[0]?.action || 'wave'}
                      onChange={(e) => {
                        const existing = scene.threeStage?.characters || [{ id: 'c1' }];
                        const updated = existing.map((ch, idx) =>
                          idx === 0 ? { ...ch, action: e.target.value as ThreeCharAction } : ch
                        );
                        updateActiveScene({
                          threeStage: {
                            ...(scene.threeStage || {}),
                            characters: updated,
                          },
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="wave">Wave Hand (@animate.cloud)</option>
                      <option value="walk">Walk Forward</option>
                      <option value="type-at-desk">Type at Desk (@eliotroom)</option>
                      <option value="point-at-landmark">Point at Landmark</option>
                      <option value="explain-gesture">Talk &amp; Gesture</option>
                      <option value="look-around">Look Around</option>
                      <option value="celebrate">Celebrate</option>
                      <option value="bat-swing">Cricket Bat Swing</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Facial Expression
                    </label>
                    <select
                      value={scene.threeStage?.characters?.[0]?.expression || 'happy'}
                      onChange={(e) => {
                        const existing = scene.threeStage?.characters || [{ id: 'c1' }];
                        const updated = existing.map((ch, idx) =>
                          idx === 0
                            ? { ...ch, expression: e.target.value as ThreeCharExpression }
                            : ch
                        );
                        updateActiveScene({
                          threeStage: {
                            ...(scene.threeStage || {}),
                            characters: updated,
                          },
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="happy">Happy</option>
                      <option value="awkward">Awkward / Shy</option>
                      <option value="curious">Curious</option>
                      <option value="focused">Focused</option>
                      <option value="surprised">Surprised</option>
                      <option value="neutral">Neutral</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Character Outfit
                    </label>
                    <input
                      type="color"
                      value={scene.threeStage?.characters?.[0]?.shirtColor || '#F5F5F4'}
                      onChange={(e) => {
                        const existing = scene.threeStage?.characters || [{ id: 'c1' }];
                        const updated = existing.map((ch, idx) =>
                          idx === 0 ? { ...ch, shirtColor: e.target.value } : ch
                        );
                        updateActiveScene({
                          threeStage: {
                            ...(scene.threeStage || {}),
                            characters: updated,
                          },
                        });
                      }}
                      className="mt-1 h-8 w-full cursor-pointer rounded-xl border border-[#E6E1D8] bg-white p-1"
                    />
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Caption Highlight
                    </label>
                    <input
                      type="color"
                      value={scene.threeStage?.accentColor || scene.moodColor || '#6D5EF6'}
                      onChange={(e) =>
                        updateActiveScene({
                          moodColor: e.target.value,
                          threeStage: {
                            ...(scene.threeStage || {}),
                            accentColor: e.target.value,
                          },
                        })
                      }
                      className="mt-1 h-8 w-full cursor-pointer rounded-xl border border-[#E6E1D8] bg-white p-1"
                    />
                  </div>
                </div>
              </div>
            )}

            {storyboard.templateId === 'cinematic-explainer' && (
              <div className="space-y-3.5 border-t border-[#E6E1D8] pt-4">
                <span className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                  Cinematic Visual & Motion VFX
                </span>

                {/* Swap Scene Photo or Generate Bespoke FLUX 3D Render */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      GenAI 3D Render / HD Photo
                    </label>
                    <button
                      type="button"
                      disabled={generating3D}
                      onClick={handleGenerate3DAiVisual}
                      className="inline-flex items-center gap-1 rounded-full bg-[#6D5EF6] px-2.5 py-1 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {generating3D ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      {generating3D ? 'Rendering 3D…' : 'New 3D AI Render'}
                    </button>
                  </div>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="text"
                      value={imageQueryInput}
                      onChange={(e) => setImageQueryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSwapSceneImage();
                        }
                      }}
                      placeholder={scene.visualQuery || 'e.g. Kerala monsoon hills'}
                      className="min-w-0 flex-1 rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#111113]"
                    />
                    <button
                      type="button"
                      disabled={searchingImg}
                      onClick={handleSwapSceneImage}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#111113] px-3 py-1.5 text-xs font-medium text-[#FAF8F4] hover:bg-[#27272B] disabled:opacity-50"
                    >
                      {searchingImg ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                      Find
                    </button>
                  </div>
                  {imgSearchErr && (
                    <p className="mt-1 text-[11px] text-[#E04F33]">{imgSearchErr}</p>
                  )}
                </div>

                {/* Camera Motion + Natural Weather Atmosphere */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Cinema Camera
                    </label>
                    <select
                      value={scene.cameraMotion || 'zoom-in'}
                      onChange={(e) =>
                        updateActiveScene({
                          cameraMotion: e.target.value as CameraMotion,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="zoom-in">Slow Push-In</option>
                      <option value="zoom-out">Reveal Pull-Back</option>
                      <option value="pan-right">Pan Right</option>
                      <option value="pan-left">Pan Left</option>
                      <option value="drift-up">Aerial Rise</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Weather Atmosphere
                    </label>
                    <select
                      value={scene.atmosphere || 'none'}
                      onChange={(e) =>
                        updateActiveScene({
                          atmosphere: e.target.value as AtmosphereVfx,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value="none">Clean Documentary</option>
                      <option value="sunbeams">Golden Sunbeams</option>
                      <option value="rain">Monsoon Rain</option>
                      <option value="snow">Winter Snow</option>
                      <option value="embers">Warm Embers</option>
                      <option value="bokeh">Cinema Bokeh</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Keyword Pill
                    </label>
                    <input
                      type="text"
                      value={scene.highlightKeyword || ''}
                      onChange={(e) => updateActiveScene({ highlightKeyword: e.target.value })}
                      placeholder="Auto-detected"
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Mood Accent
                    </label>
                    <input
                      type="color"
                      value={scene.moodColor || '#6D5EF6'}
                      onChange={(e) => updateActiveScene({ moodColor: e.target.value })}
                      className="mt-1 h-8 w-full cursor-pointer rounded-xl border border-[#E6E1D8] bg-white p-1"
                    />
                  </div>
                </div>
              </div>
            )}

            {storyboard.templateId === 'animated-scene' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                    Animated Canvas Stage ({scene.motionStage?.elements?.length ?? 0} Layers)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="font-mono-code text-[10px] uppercase text-[#635F59]">
                      Backdrop Start
                    </span>
                    <input
                      type="color"
                      value={scene.motionStage?.backdropFrom || '#0C1424'}
                      onChange={(e) =>
                        updateActiveScene({
                          motionStage: {
                            ...(scene.motionStage || { elements: [] }),
                            backdropFrom: e.target.value,
                          },
                        })
                      }
                      className="mt-1 h-8 w-full cursor-pointer rounded-lg border border-[#E6E1D8] bg-white p-1"
                    />
                  </label>
                  <label className="block">
                    <span className="font-mono-code text-[10px] uppercase text-[#635F59]">
                      Backdrop End
                    </span>
                    <input
                      type="color"
                      value={scene.motionStage?.backdropTo || '#16253F'}
                      onChange={(e) =>
                        updateActiveScene({
                          motionStage: {
                            ...(scene.motionStage || { elements: [] }),
                            backdropTo: e.target.value,
                          },
                        })
                      }
                      className="mt-1 h-8 w-full cursor-pointer rounded-lg border border-[#E6E1D8] bg-white p-1"
                    />
                  </label>
                </div>

                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Stage Caption Pill
                  </label>
                  <input
                    type="text"
                    value={scene.motionStage?.caption || ''}
                    onChange={(e) =>
                      updateActiveScene({
                        motionStage: {
                          ...(scene.motionStage || { elements: [] }),
                          caption: e.target.value,
                        },
                      })
                    }
                    placeholder="Mechanism caption..."
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#111113]"
                  />
                </div>

                {/* Live Edit On-Canvas Diagram Callout Labels */}
                {(scene.motionStage?.elements || []).some((el) => el.type === 'text') && (
                  <div className="space-y-1.5">
                    <span className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      On-Canvas Callout Labels
                    </span>
                    {(scene.motionStage?.elements || []).map((el, eIdx) =>
                      el.type === 'text' ? (
                        <input
                          key={el.id + eIdx}
                          type="text"
                          value={el.text || ''}
                          onChange={(e) => {
                            const nextEls = (scene.motionStage?.elements || []).map((item, i) =>
                              i === eIdx ? { ...item, text: e.target.value } : item
                            );
                            updateActiveScene({
                              motionStage: {
                                ...(scene.motionStage || { elements: [] }),
                                elements: nextEls,
                              },
                            });
                          }}
                          className="w-full rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#111113]"
                        />
                      ) : null
                    )}
                  </div>
                )}
              </div>
            )}

            {storyboard.templateId === 'system-explainer' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                    Architecture Nodes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nodes = [...(scene.nodes || [])];
                      if (nodes.length >= 4) return;
                      const id = `n${Date.now().toString(36)}`;
                      nodes.push({ id, label: 'New Service', sublabel: 'Worker', kind: 'service' });
                      updateActiveScene({ nodes });
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-white px-2 py-0.5 text-[11px] font-medium hover:bg-[#F2EFE9]"
                  >
                    <Plus className="h-3 w-3" /> Add Node
                  </button>
                </div>

                {(scene.nodes || []).map((node, nIdx) => (
                  <div
                    key={node.id}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-white p-2"
                  >
                    <input
                      type="text"
                      name={`node-label-${nIdx}`}
                      value={node.label}
                      onChange={(e) => {
                        const nodes = (scene.nodes || []).map((n, i) =>
                          i === nIdx ? { ...n, label: e.target.value } : n
                        );
                        updateActiveScene({ nodes });
                      }}
                      placeholder="Node Name"
                      className="min-w-0 rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-[#111113]"
                    />
                    <input
                      type="text"
                      name={`node-sublabel-${nIdx}`}
                      value={node.sublabel || ''}
                      onChange={(e) => {
                        const nodes = (scene.nodes || []).map((n, i) =>
                          i === nIdx ? { ...n, sublabel: e.target.value } : n
                        );
                        updateActiveScene({ nodes });
                      }}
                      placeholder="Protocol"
                      className="min-w-0 rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none focus:ring-1 focus:ring-[#111113]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nodes = (scene.nodes || []).filter((_, i) => i !== nIdx);
                        updateActiveScene({ nodes });
                      }}
                      className="shrink-0 p-1 text-[#635F59] hover:text-[#E04F33]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                <div>
                  <label className="font-mono-code block text-[10px] uppercase tracking-wider text-[#635F59]">
                    Code / Payload Footer
                  </label>
                  <input
                    type="text"
                    value={scene.codeSnippet || ''}
                    onChange={(e) => updateActiveScene({ codeSnippet: e.target.value })}
                    className="font-mono-code mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-[11px] text-[#111113] outline-none focus:border-[#111113]"
                  />
                </div>
              </div>
            )}

            {storyboard.templateId === 'kinetic-data-chart' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                    Chart Data Points
                  </span>
                  <div className="flex items-center gap-1">
                    {(['bar', 'line'] as const).map((ct) => (
                      <button
                        key={ct}
                        type="button"
                        onClick={() => updateActiveScene({ chartType: ct })}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium uppercase ${
                          (scene.chartType || 'bar') === ct
                            ? 'bg-[#111113] text-[#FAF8F4]'
                            : 'bg-white text-[#635F59]'
                        }`}
                      >
                        {ct}
                      </button>
                    ))}
                  </div>
                </div>

                {(scene.chartData || []).map((datum, dIdx) => (
                  <div
                    key={`${datum.label}-${dIdx}`}
                    className="grid grid-cols-[1fr_72px_72px] gap-1.5 rounded-xl border border-[#E6E1D8] bg-white p-2"
                  >
                    <input
                      type="text"
                      value={datum.label}
                      onChange={(e) => {
                        const chartData = (scene.chartData || []).map((d, i) =>
                          i === dIdx ? { ...d, label: e.target.value } : d
                        );
                        updateActiveScene({ chartData });
                      }}
                      className="rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none"
                    />
                    <input
                      type="number"
                      value={datum.value}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        const chartData = (scene.chartData || []).map((d, i) =>
                          i === dIdx ? { ...d, value: val, displayValue: `${val}${scene.unit || ''}` } : d
                        );
                        updateActiveScene({ chartData });
                      }}
                      className="font-mono-code rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none"
                    />
                    <input
                      type="text"
                      value={datum.displayValue || ''}
                      onChange={(e) => {
                        const chartData = (scene.chartData || []).map((d, i) =>
                          i === dIdx ? { ...d, displayValue: e.target.value } : d
                        );
                        updateActiveScene({ chartData });
                      }}
                      placeholder="Label"
                      className="font-mono-code rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    const chartData = [...(scene.chartData || [])];
                    chartData.push({ label: 'Next', value: 100, displayValue: '100', highlight: true });
                    updateActiveScene({ chartData });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-white px-2.5 py-1 text-xs font-medium hover:bg-[#F2EFE9]"
                >
                  <Plus className="h-3 w-3" /> Add Bar / Point
                </button>
              </div>
            )}

            {storyboard.templateId === 'story-timeline' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Focal Year
                    </label>
                    <input
                      type="text"
                      value={scene.year || ''}
                      onChange={(e) => updateActiveScene({ year: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                      Era Label
                    </label>
                    <input
                      type="text"
                      value={scene.eraLabel || ''}
                      onChange={(e) => updateActiveScene({ eraLabel: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                </div>
                {(scene.milestones || []).map((m, mIdx) => (
                  <div key={mIdx} className="space-y-1.5 rounded-xl border border-[#E6E1D8] bg-white p-2.5">
                    <div className="grid grid-cols-[80px_1fr] gap-1.5">
                      <input
                        type="text"
                        value={m.year}
                        onChange={(e) => {
                          const milestones = (scene.milestones || []).map((item, i) =>
                            i === mIdx ? { ...item, year: e.target.value } : item
                          );
                          updateActiveScene({ milestones });
                        }}
                        className="font-mono-code rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs outline-none"
                      />
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => {
                          const milestones = (scene.milestones || []).map((item, i) =>
                            i === mIdx ? { ...item, title: e.target.value } : item
                          );
                          updateActiveScene({ milestones });
                        }}
                        className="rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs font-medium outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={m.detail}
                      onChange={(e) => {
                        const milestones = (scene.milestones || []).map((item, i) =>
                          i === mIdx ? { ...item, detail: e.target.value } : item
                        );
                        updateActiveScene({ milestones });
                      }}
                      className="w-full rounded-lg bg-[#FAF8F4] px-2 py-1 text-xs text-[#635F59] outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            {storyboard.templateId === 'viral-hook-reel' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Kinetic Slam Words (space-separated)
                  </label>
                  <input
                    type="text"
                    value={(scene.kineticWords || []).join(' ')}
                    onChange={(e) =>
                      updateActiveScene({
                        kineticWords: e.target.value.split(/\s+/).filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs font-semibold uppercase outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Highlighted Accent Words
                  </label>
                  <input
                    type="text"
                    value={(scene.highlightWords || []).join(' ')}
                    onChange={(e) =>
                      updateActiveScene({
                        highlightWords: e.target.value.split(/\s+/).filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs uppercase outline-none"
                  />
                </div>
              </div>
            )}

            {storyboard.templateId === 'versus-battle' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={scene.leftSide?.name || ''}
                    onChange={(e) =>
                      updateActiveScene({
                        leftSide: {
                          ...(scene.leftSide || { pros: [] }),
                          name: e.target.value,
                        },
                      })
                    }
                    placeholder="Left Contender"
                    className="rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs font-medium outline-none"
                  />
                  <input
                    type="text"
                    value={scene.rightSide?.name || ''}
                    onChange={(e) =>
                      updateActiveScene({
                        rightSide: {
                          ...(scene.rightSide || { pros: [] }),
                          name: e.target.value,
                        },
                      })
                    }
                    placeholder="Right Contender"
                    className="rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs font-medium outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Final Verdict Stamp
                  </label>
                  <input
                    type="text"
                    value={scene.verdict || ''}
                    onChange={(e) => updateActiveScene({ verdict: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>
            )}

            {storyboard.templateId === 'product-launch' && (
              <div className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    Window Mockup Hero Metric
                  </label>
                  <input
                    type="text"
                    value={scene.uiMockup?.heroMetric || ''}
                    onChange={(e) =>
                      updateActiveScene({
                        uiMockup: {
                          ...(scene.uiMockup || { windowTitle: 'Kine', features: [] }),
                          heroMetric: e.target.value,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs font-semibold outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                    CTA Pill Text
                  </label>
                  <input
                    type="text"
                    value={scene.uiMockup?.ctaLabel || ''}
                    onChange={(e) =>
                      updateActiveScene({
                        uiMockup: {
                          ...(scene.uiMockup || { windowTitle: 'Kine', features: [] }),
                          ctaLabel: e.target.value,
                        },
                      })
                    }
                    placeholder="Open Studio →"
                    className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'style' && (
          <div className="space-y-5">
            {/* Aspect Ratio */}
            <div>
              <label className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                Aspect Ratio
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    { id: '16:9', sub: 'YouTube' },
                    { id: '9:16', sub: 'Reels / Shorts' },
                    { id: '1:1', sub: 'LinkedIn / X' },
                  ] as Array<{ id: AspectRatio; sub: string }>
                ).map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() =>
                      onUpdateStoryboard((prev) => ({ ...prev, aspectRatio: ar.id }))
                    }
                    className={`rounded-xl border px-2.5 py-2 text-center transition-all ${
                      storyboard.aspectRatio === ar.id
                        ? 'border-[#111113] bg-[#111113] text-[#FAF8F4]'
                        : 'border-[#E6E1D8] bg-white text-[#111113] hover:bg-[#F2EFE9]'
                    }`}
                  >
                    <div className="font-mono-code text-xs font-semibold">{ar.id}</div>
                    <div className="text-[10px] opacity-75">{ar.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Studio Color Themes */}
            <div>
              <label className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                Studio Color Theme (1-Click Re-Skin)
              </label>
              <div className="mt-2 space-y-2">
                {THEME_LIST.map((theme) => {
                  const active = storyboard.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        onUpdateStoryboard((prev) => ({ ...prev, themeId: theme.id }))
                      }
                      className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition-all ${
                        active
                          ? 'border-[#111113] bg-white shadow-xs'
                          : 'border-[#E6E1D8] bg-white/60 hover:bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#111113]">{theme.name}</div>
                        <div className="text-[11px] text-[#635F59]">{theme.tagline}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        {theme.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 w-4 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Template Switcher */}
            <div>
              <label className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                Layout Template
              </label>
              <select
                value={storyboard.templateId}
                onChange={(e) =>
                  onUpdateStoryboard((prev) => ({
                    ...prev,
                    templateId: e.target.value as TemplateId,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 py-2.5 text-xs font-medium text-[#111113] outline-none focus:border-[#111113]"
              >
                {TEMPLATE_LIST.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.styleReference})
                  </option>
                ))}
              </select>
            </div>

            {/* Spring Motion Pacing */}
            <div>
              <label className="font-mono-code block text-[10px] font-semibold uppercase tracking-wider text-[#635F59]">
                Motion Pacing
              </label>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {(['snappy', 'balanced', 'cinematic'] as Pacing[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onUpdateStoryboard((prev) => ({ ...prev, pacing: p }))}
                    className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                      storyboard.pacing === p
                        ? 'border-[#111113] bg-[#111113] text-[#FAF8F4]'
                        : 'border-[#E6E1D8] bg-white text-[#635F59] hover:text-[#111113]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Tag & Surface Texture Toggles */}
            <div className="space-y-3 rounded-2xl border border-[#E6E1D8] bg-white p-3.5">
              <div>
                <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
                  Corner Brand Wordmark
                </label>
                <input
                  type="text"
                  value={storyboard.brandTag || ''}
                  onChange={(e) =>
                    onUpdateStoryboard((prev) => ({ ...prev, brandTag: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs outline-none focus:border-[#111113]"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between text-xs text-[#111113]">
                <span>Architectural Grid Overlay</span>
                <input
                  type="checkbox"
                  checked={storyboard.showGrid}
                  onChange={(e) =>
                    onUpdateStoryboard((prev) => ({ ...prev, showGrid: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#111113]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-xs text-[#111113]">
                <span>Subtle Paper / Film Grain</span>
                <input
                  type="checkbox"
                  checked={storyboard.showGrain}
                  onChange={(e) =>
                    onUpdateStoryboard((prev) => ({ ...prev, showGrain: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#111113]"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <VoiceoverPanel
            storyboard={storyboard}
            onUpdateStoryboard={onUpdateStoryboard}
            voiceoverUrl={voiceoverUrl}
            voiceoverLabel={voiceoverLabel}
            onSetVoiceover={(url, label) => onSetVoiceover(url, label)}
            onSeekToFrame={onSeekToFrame}
          />
        )}
      </div>
    </aside>
  );
};
