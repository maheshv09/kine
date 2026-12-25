import React, { useEffect, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  Loader2,
  Plus,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  TEMPLATE_LIST,
  THEME_LIST,
  createDefaultScene,
  formatTimecode,
  getDimensions,
  getSceneTimings,
  type AspectRatio,
  type TemplateId,
  type VideoFormat,
} from '@kine/shared';
import { ExportModal } from '../components/ExportModal';
import { StudioInspector } from '../components/StudioInspector';
import { useStudio } from '../context/StudioContext';
import { generateStoryboardApi } from '../lib/api';
import { usePreloadedAudioUrl } from '../lib/audio-preload';
import { enhanceStoryboardWithClientGenAi } from '../lib/client-genai';
import { usePageMeta } from '../lib/seo';
import { KineComposition } from '../remotion/KineComposition';

export const StudioPage: React.FC = () => {
  const {
    storyboard,
    setStoryboard,
    voiceoverUrl,
    setVoiceoverUrl,
    voiceoverLabel,
    setVoiceoverLabel,
    lastGenMeta,
    setLastGenMeta,
    passTier,
    openPricingModal,
  } = useStudio();

  const [promptInput, setPromptInput] = useState('');
  const [videoFormat, setVideoFormat] = useState<VideoFormat>(
    storyboard.videoFormat === 'long-form' ? 'long-form' : 'reel'
  );
  const [lockedTemplate, setLockedTemplate] = useState<TemplateId | 'auto'>('auto');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [genAiRenderProgress, setGenAiRenderProgress] = useState<string | null>(null);

  const playerRef = useRef<PlayerRef | null>(null);
  const genAiAbortRef = useRef<AbortController | null>(null);
  const enhancedIdsRef = useRef<Set<string>>(new Set());
  const { blobUrl: preloadedMasterAudio, loading: loadingAudio } = usePreloadedAudioUrl(
    storyboard.masterAudioUrl
  );

  // Automatically upgrade newly AI-directed cinematic storyboards with bespoke browser-edge FLUX.1-schnell 3D Pixar/Octane renders!
  useEffect(() => {
    if (!lastGenMeta || storyboard.templateId !== 'cinematic-explainer') return;
    if (enhancedIdsRef.current.has(storyboard.id)) return;
    enhancedIdsRef.current.add(storyboard.id);

    genAiAbortRef.current?.abort();
    const controller = new AbortController();
    genAiAbortRef.current = controller;

    setGenAiRenderProgress('Rendering 3D AI Scenes…');
    void enhanceStoryboardWithClientGenAi(storyboard, {
      signal: controller.signal,
      onSceneEnhanced: (sceneId, blobUrl, done, total) => {
        setGenAiRenderProgress(
          done >= total ? `✓ ${done} FLUX 3D Renders` : `Rendering 3D AI (${done}/${total})…`
        );
        setStoryboard((prev) => ({
          ...prev,
          scenes: prev.scenes.map((sc) => {
            if (sc.id !== sceneId) return sc;
            const existingShots = (sc.bRollShots || []).filter((s) => Boolean(s.imageUrl || s.videoUrl));
            return {
              ...sc,
              imageUrl: blobUrl,
              imageFit: 'cover',
              imageAttribution: 'FLUX.1 3D Cinema',
              bRollShots: [
                { imageUrl: blobUrl, imageFit: 'cover', attribution: 'FLUX.1 3D Cinema' },
                ...existingShots.slice(0, 1),
              ],
            };
          }),
        }));
      },
    }).finally(() => {
      if (!controller.signal.aborted) {
        setGenAiRenderProgress((cur) =>
          cur && cur.startsWith('Rendering') ? null : cur
        );
      }
    });

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyboard.id, storyboard.templateId]);

  // Start cleanly at frame 0 the instant the stitched master WAV finishes preloading into local RAM
  useEffect(() => {
    if (preloadedMasterAudio && playerRef.current) {
      playerRef.current.seekTo(0);
      setCurrentFrame(0);
    }
  }, [preloadedMasterAudio]);

  usePageMeta({
    title: `${storyboard.title} — kine. Studio`,
    description:
      'Live 60fps Remotion 4 motion graphics studio with zero-credit quick editor and 100% browser WebCodecs MP4 rendering.',
  });

  const dims = getDimensions(storyboard.aspectRatio);
  const { timings, totalFrames, totalDurationSec } = getSceneTimings(storyboard);

  // Keep activeSceneIndex in bounds if scenes are deleted or replaced
  useEffect(() => {
    if (activeSceneIndex >= storyboard.scenes.length) {
      setActiveSceneIndex(Math.max(0, storyboard.scenes.length - 1));
    }
  }, [storyboard.scenes.length, activeSceneIndex]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      const f = e.detail.frame;
      setCurrentFrame(f);
      const foundIdx = timings.findIndex(
        (t) => f >= t.startFrame && f < t.startFrame + t.durationInFrames
      );
      if (foundIdx !== -1 && foundIdx !== activeSceneIndex) {
        setActiveSceneIndex(foundIdx);
      }
    };
    player.addEventListener('frameupdate', onFrame);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
    };
  }, [timings, activeSceneIndex]);

  const seekToFrame = (frame: number) => {
    playerRef.current?.seekTo(frame);
    setCurrentFrame(frame);
  };

  const handleSelectScene = (idx: number) => {
    setActiveSceneIndex(idx);
    const target = timings[idx];
    if (target) {
      seekToFrame(target.startFrame + Math.min(24, Math.floor(target.durationInFrames / 3)));
    }
  };

  const handleAddScene = () => {
    if (storyboard.scenes.length >= 10) return;
    const nextScene = createDefaultScene(storyboard.templateId, storyboard.scenes.length);
    setStoryboard((prev) => ({
      ...prev,
      scenes: [...prev.scenes, nextScene],
    }));
    setActiveSceneIndex(storyboard.scenes.length);
  };

  const handleDuplicateScene = (idx: number) => {
    if (storyboard.scenes.length >= 12) return;
    setStoryboard((prev) => {
      const copy = structuredClone(prev.scenes[idx]);
      copy.id = `scene-${Date.now().toString(36)}`;
      const next = [...prev.scenes];
      next.splice(idx + 1, 0, copy);
      return { ...prev, masterAudioUrl: undefined, scenes: next };
    });
    setActiveSceneIndex(idx + 1);
  };

  const handleDeleteScene = (idx: number) => {
    if (storyboard.scenes.length <= 1) return;
    setStoryboard((prev) => ({
      ...prev,
      masterAudioUrl: undefined,
      scenes: prev.scenes.filter((_, i) => i !== idx),
    }));
    setActiveSceneIndex(Math.max(0, idx - 1));
  };

  const handleMoveScene = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= storyboard.scenes.length) return;
    setStoryboard((prev) => {
      const next = [...prev.scenes];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, masterAudioUrl: undefined, scenes: next };
    });
    setActiveSceneIndex(targetIdx);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned) return;
    setGenerating(true);
    setGenError(null);
    try {
      const targetAspect: AspectRatio =
        videoFormat === 'long-form' ? '16:9' : storyboard.aspectRatio === '1:1' ? '1:1' : '9:16';
      const res = await generateStoryboardApi({
        prompt: cleaned,
        videoFormat,
        templateId: lockedTemplate === 'auto' ? undefined : lockedTemplate,
        themeId: storyboard.themeId,
        aspectRatio: targetAspect,
        pacing: storyboard.pacing,
        voiceName: storyboard.voiceName,
      });
      setStoryboard(res.storyboard);
      setLastGenMeta(res.meta);
      setActiveSceneIndex(0);
      seekToFrame(0);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Director generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(storyboard, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] flex-col bg-[#FAF8F4] text-[#111113] lg:h-[calc(100vh-64px)] lg:overflow-hidden">
      {/* STUDIO TOP TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D8] bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/templates"
            className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#635F59] hover:text-[#111113]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Templates
          </Link>
          <input
            type="text"
            value={storyboard.title}
            onChange={(e) =>
              setStoryboard((prev) => ({ ...prev, title: e.target.value }))
            }
            className="font-display min-w-[180px] max-w-xs truncate rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[#111113] outline-none hover:border-[#E6E1D8] focus:border-[#111113] focus:bg-[#FAF8F4] sm:text-base"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Aspect Switcher */}
          <div className="flex items-center rounded-full border border-[#E6E1D8] bg-[#FAF8F4] p-0.5">
            {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((ar) => (
              <button
                key={ar}
                type="button"
                onClick={() => setStoryboard((prev) => ({ ...prev, aspectRatio: ar }))}
                className={`font-mono-code rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                  storyboard.aspectRatio === ar
                    ? 'bg-[#111113] text-[#FAF8F4]'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>

          {/* 1-Click Theme Swatches */}
          <div className="hidden items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1.5 sm:flex">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.name}
                onClick={() => setStoryboard((prev) => ({ ...prev, themeId: t.id }))}
                className={`h-4 w-4 rounded-full border transition-transform ${
                  storyboard.themeId === t.id
                    ? 'scale-125 border-[#111113] ring-2 ring-[#111113]/20'
                    : 'border-black/15 hover:scale-110'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${t.swatches[0]} 50%, ${t.swatches[2]} 50%)`,
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyJson}
            className="hidden items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs font-medium text-[#635F59] hover:bg-[#F2EFE9] hover:text-[#111113] md:inline-flex"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedJson ? 'JSON Copied' : 'Director JSON'}
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111113] px-4 py-1.5 text-xs font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B]"
          >
            <Download className="h-3.5 w-3.5" />
            Export MP4
          </button>
        </div>
      </div>

      {/* MAIN STUDIO SPLIT LAYOUT */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[1fr_360px] lg:overflow-hidden">
        {/* LEFT STAGE: AI PROMPT BAR + LIVE PLAYER + TIMELINE SCRUBBER */}
        <div className="flex flex-col justify-between overflow-y-auto bg-[#F2EFE9]/55">
          {/* AI Director Prompt Strip */}
          <div className="border-b border-[#E6E1D8] bg-[#FAF8F4] px-4 py-3">
            <form onSubmit={handleGenerate} className="flex flex-col gap-2 sm:flex-row">
              {/* Reel (~30s) vs Long-Form (~75s+) Format Toggle */}
              <div className="inline-flex shrink-0 items-center rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setVideoFormat('reel');
                    setStoryboard((prev) => ({ ...prev, videoFormat: 'reel', aspectRatio: '9:16' }));
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                    videoFormat === 'reel'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  Reel (~30s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVideoFormat('long-form');
                    setStoryboard((prev) => ({ ...prev, videoFormat: 'long-form', aspectRatio: '16:9' }));
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                    videoFormat === 'long-form'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  <Film className="h-3 w-3" />
                  Long-Form (~75s)
                </button>
              </div>

              <select
                value={lockedTemplate}
                onChange={(e) => setLockedTemplate(e.target.value as TemplateId | 'auto')}
                className="rounded-xl border border-[#E6E1D8] bg-white px-3 py-2 text-xs font-medium text-[#111113] outline-none focus:border-[#111113]"
              >
                <option value="auto">Auto-pick Template</option>
                {TEMPLATE_LIST.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Direct a new video with AI: e.g. How Kubernetes schedules pods, or India GDP growth 2015–2026..."
                className="flex-1 rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-xs text-[#111113] placeholder:text-[#8E8980] outline-none focus:border-[#111113]"
              />

              <button
                type="submit"
                disabled={generating || !promptInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111113] px-4 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#27272B] disabled:opacity-45"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Directing…
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    Direct
                  </>
                )}
              </button>
            </form>

            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#635F59]">
              <span>
                Dual-LLM Router: Free Gemini + Groq auto-failover · Live edits below cost 0 credits.
              </span>
              {lastGenMeta && (
                <span className="font-mono-code text-[11px] text-[#15803D]">
                  ✓ {lastGenMeta.provider}/{lastGenMeta.model} · {(lastGenMeta.latencyMs / 1000).toFixed(1)}s
                  {lastGenMeta.voiceGenerated ? ' · Neural Voice ✓' : ''}
                  {genAiRenderProgress
                    ? ` · ${genAiRenderProgress}`
                    : lastGenMeta.imagesResolved
                      ? ` · ${lastGenMeta.imagesResolved} HD Visuals`
                      : ''}
                </span>
              )}
              {genError && <span className="text-[#E04F33]">{genError}</span>}
            </div>
          </div>

          {/* LIVE REMOTION PLAYER VIEWPORT */}
          <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-6">
            <div className="mb-2.5 flex w-full max-w-4xl items-center justify-between">
              <div className="font-mono-code flex items-center gap-2 text-[11px] text-[#635F59]">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-white px-2.5 py-0.5 text-[#111113]">
                  <Film className="h-3 w-3 text-[#E04F33]" />
                  {formatTimecode(currentFrame / 60)} / {formatTimecode(totalDurationSec)} · 60 FPS
                </span>
                <span>
                  {dims.width}×{dims.height}
                </span>
              </div>
              <span className="font-mono-code text-[11px] text-[#635F59]">
                Scene {activeSceneIndex + 1} of {storyboard.scenes.length}
              </span>
            </div>

            <div
              className="overflow-hidden rounded-2xl border border-[#DDD7CB] bg-white shadow-[0_20px_60px_rgba(17,17,19,0.08)]"
              style={{
                width:
                  storyboard.aspectRatio === '9:16'
                    ? 'min(100%, 290px)'
                    : storyboard.aspectRatio === '1:1'
                      ? 'min(100%, 440px)'
                      : 'min(100%, 880px)',
                aspectRatio: `${dims.width} / ${dims.height}`,
              }}
            >
              <Player
                ref={playerRef}
                component={KineComposition}
                inputProps={{
                  storyboard: loadingAudio ? { ...storyboard, masterAudioUrl: undefined } : storyboard,
                  voiceoverUrl,
                  masterAudioUrl: loadingAudio ? null : preloadedMasterAudio,
                  showWatermark: false,
                  mutedAudio: loadingAudio,
                }}
                durationInFrames={totalFrames}
                compositionWidth={dims.width}
                compositionHeight={dims.height}
                fps={60}
                style={{ width: '100%', height: '100%' }}
                controls
                autoPlay={!loadingAudio}
                loop
                acknowledgeRemotionLicense
              />
            </div>
          </div>

          {/* MINI SCENE TIMELINE SCRUBBER */}
          <div className="border-t border-[#E6E1D8] bg-white px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#635F59]">
                  Scene Timeline
                </span>
                <span className="font-mono-code text-[11px] text-[#635F59]">
                  ({totalDurationSec}s total)
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddScene}
                className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1 text-xs font-medium text-[#111113] hover:bg-[#F2EFE9]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Scene
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {timings.map((t) => {
                const active = t.index === activeSceneIndex;
                return (
                  <div
                    key={t.scene.id}
                    onClick={() => handleSelectScene(t.index)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleSelectScene(t.index);
                    }}
                    className={`group flex min-w-[170px] flex-1 cursor-pointer flex-col justify-between rounded-2xl border p-2.5 transition-all ${
                      active
                        ? 'border-[#111113] bg-[#111113] text-[#FAF8F4]'
                        : 'border-[#E6E1D8] bg-[#FAF8F4] text-[#111113] hover:border-[#BDB6A8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-code text-[10px] font-semibold ${
                          active ? 'text-[#E04F33]' : 'text-[#635F59]'
                        }`}
                      >
                        0{t.index + 1} · {t.scene.durationSec}s
                      </span>
                      <div
                        className="flex items-center gap-0.5 opacity-80"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={t.index === 0}
                          onClick={() => handleMoveScene(t.index, -1)}
                          className="rounded p-0.5 hover:bg-black/15 disabled:opacity-25"
                          title="Move left"
                        >
                          <ChevronLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={t.index === timings.length - 1}
                          onClick={() => handleMoveScene(t.index, 1)}
                          className="rounded p-0.5 hover:bg-black/15 disabled:opacity-25"
                          title="Move right"
                        >
                          <ChevronRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateScene(t.index)}
                          className="rounded p-0.5 hover:bg-black/15"
                          title="Duplicate scene"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={timings.length <= 1}
                          onClick={() => handleDeleteScene(t.index)}
                          className="rounded p-0.5 hover:text-[#E04F33] disabled:opacity-25"
                          title="Delete scene"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-1.5 truncate text-xs font-medium">
                      {t.scene.headline}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: FIGMA-STYLE ZERO-CREDIT STUDIO INSPECTOR */}
        <div className="lg:h-full lg:overflow-hidden">
          <StudioInspector
            storyboard={storyboard}
            activeSceneIndex={activeSceneIndex}
            onUpdateStoryboard={setStoryboard}
            voiceoverUrl={voiceoverUrl}
            voiceoverLabel={voiceoverLabel}
            onSetVoiceover={(url, label) => {
              setVoiceoverUrl(url);
              setVoiceoverLabel(label);
            }}
            onSeekToFrame={seekToFrame}
          />
        </div>
      </div>

      {/* LOCAL WEBCODECS MP4 EXPORT MODAL */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        storyboard={storyboard}
        voiceoverUrl={voiceoverUrl}
        masterAudioUrl={preloadedMasterAudio}
        passTier={passTier}
        onRequestUpgrade={(neededPlan) => {
          setExportOpen(false);
          openPricingModal(neededPlan);
        }}
      />
    </div>
  );
};
