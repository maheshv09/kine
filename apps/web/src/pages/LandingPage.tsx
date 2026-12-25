import React, { useEffect, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cpu,
  Film,
  Layers,
  Loader2,
  Mic,
  Palette,
  Play,
  ShieldCheck,
  Sliders,
  Smartphone,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HERO_DEMO_CHIPS,
  TEMPLATE_CATALOG,
  TEMPLATE_LIST,
  THEME_LIST,
  formatTimecode,
  getDimensions,
  getSceneTimings,
  type AspectRatio,
  type KineStoryboard,
  type TemplateId,
  type VideoFormat,
} from '@kine/shared';
import { KineticParticlesCanvas } from '../components/KineticParticlesCanvas';
import { useStudio } from '../context/StudioContext';
import { generateStoryboardApi } from '../lib/api';
import { usePageMeta } from '../lib/seo';
import { KineComposition } from '../remotion/KineComposition';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { setStoryboard, loadGeneratedStoryboard, passTier, openPricingModal } = useStudio();

  const [prompt, setPrompt] = useState('');
  const [videoFormat, setVideoFormat] = useState<VideoFormat>('reel');
  const [visualStyle, setVisualStyle] = useState<'hybrid-pixar' | 'vfx-3d' | 'charts'>('hybrid-pixar');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [previewBoard, setPreviewBoard] = useState<KineStoryboard>(() =>
    structuredClone(HERO_DEMO_CHIPS[0].storyboard)
  );
  const [activeChipSlug, setActiveChipSlug] = useState<string>(HERO_DEMO_CHIPS[0].slug);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [pricingRegion, setPricingRegion] = useState<'IN' | 'GLOBAL'>('IN');

  const playerRef = useRef<PlayerRef | null>(null);

  usePageMeta({
    title: 'kine. — Prompt to 60fps Studio Motion Graphics',
    description:
      'Prompt to 60fps studio motion graphics with zero cloud GPU fees. 6 broadcast Remotion 4 templates, live zero-credit quick editor, and 100% browser WebCodecs MP4 export. ₹49 India / $3.99 Global.',
  });

  const dims = getDimensions(previewBoard.aspectRatio);
  const { totalFrames, totalDurationSec } = getSceneTimings(previewBoard);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    const onFrame = (e: { detail: { frame: number } }) => {
      setCurrentFrame(e.detail.frame);
    };
    player.addEventListener('frameupdate', onFrame);
    return () => {
      player.removeEventListener('frameupdate', onFrame);
    };
  }, [previewBoard.id, previewBoard.aspectRatio]);

  const handleHeroGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) {
      setStoryboard(structuredClone(previewBoard));
      navigate('/studio');
      return;
    }

    setGenerating(true);
    setGenError(null);
    try {
      const templateOverride: TemplateId | undefined =
        visualStyle === 'hybrid-pixar'
          ? 'cinematic-explainer'
          : visualStyle === 'vfx-3d'
            ? 'three-3d-animation'
            : undefined;
      const res = await generateStoryboardApi({
        prompt: cleaned,
        videoFormat,
        templateId: templateOverride,
        aspectRatio: videoFormat === 'long-form' ? '16:9' : '9:16',
        themeId: previewBoard.themeId,
      });
      loadGeneratedStoryboard(res.storyboard, res.meta);
      navigate('/studio');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectChip = (slug: string) => {
    const found = HERO_DEMO_CHIPS.find((c) => c.slug === slug);
    if (!found) return;
    setActiveChipSlug(slug);
    setPreviewBoard(structuredClone(found.storyboard));
    setCurrentFrame(0);
    playerRef.current?.seekTo(0);
  };

  const handleOpenPreviewInStudio = () => {
    setStoryboard(structuredClone(previewBoard));
    navigate('/studio');
  };

  return (
    <div className="min-h-screen bg-[#FCFCFF] text-[#0F0F14]">
      {/* HERO SECTION WITH CRISP WHITE + SUBTLE VIOLET AMBIENCE & KINETIC MICRO-PARTICLES */}
      <section
        className="relative overflow-hidden border-b border-[#E6E4F0]"
        style={{
          background:
            'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(109, 94, 246, 0.09) 0%, rgba(139, 92, 246, 0.03) 45%, #FCFCFF 100%)',
        }}
      >
        <KineticParticlesCanvas />

        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-14 pb-18 sm:px-6 lg:px-8 lg:pt-20">
          {/* Editorial Eyebrow */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="flex justify-center"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2DFF5] bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[#5E5C6C] shadow-xs backdrop-blur-xs">
              <span className="inline-block h-2 w-2 rounded-full bg-[#6D5EF6]" />
              <span>Real Three.js 3D Characters &amp; Worlds + AI Voice</span>
              <span className="text-[#D4D0E8]">·</span>
              <span className="font-mono-code font-semibold text-[#6D5EF6]">
                ₹49/mo India · $3.99/mo Global
              </span>
            </div>
          </motion.div>

          {/* Centered Editorial Headline */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30, delay: 0.05 }}
            className="mx-auto mt-6 max-w-3xl text-center"
          >
            <h1 className="font-display text-4xl leading-[1.03] font-semibold tracking-[-0.04em] text-[#111113] sm:text-6xl lg:text-[68px]">
              Prompt to 60fps studio motion graphics.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#635F59] sm:text-lg">
              Broadcast-grade explainers, data charts, timelines, and viral reels—rendered natively on your device GPU. Zero cloud render queues. Zero $39/month subscriptions.
            </p>
          </motion.div>

          {/* Instant Hero Prompt Input Bar + Reel vs Long-Form Selector */}
          <motion.form
            onSubmit={handleHeroGenerate}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30, delay: 0.1 }}
            className="mx-auto mt-8 max-w-3xl"
          >
            {/* Reel vs Long-Form + 3D Animated vs Real HD Documentary Selectors */}
            <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex rounded-full border border-[#E6E1D8] bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setVideoFormat('reel')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    videoFormat === 'reel'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  Reel (9:16 · ~30s)
                </button>
                <button
                  type="button"
                  onClick={() => setVideoFormat('long-form')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    videoFormat === 'long-form'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  Long-Form (16:9 · ~75s+)
                </button>
              </div>

              <div className="inline-flex rounded-full border border-[#E2DFF5] bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setVisualStyle('hybrid-pixar')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    visualStyle === 'hybrid-pixar'
                      ? 'bg-[#6D5EF6] text-white'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  Hybrid Pixar-3D + Real Places
                </button>
                <button
                  type="button"
                  onClick={() => setVisualStyle('vfx-3d')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    visualStyle === 'vfx-3d'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  Live 3D Simulation
                </button>
                <button
                  type="button"
                  onClick={() => setVisualStyle('charts')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                    visualStyle === 'charts'
                      ? 'bg-[#111113] text-[#FAF8F4]'
                      : 'text-[#635F59] hover:text-[#111113]'
                  }`}
                >
                  Charts &amp; Diagrams
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-3xl border border-[#DDD7CB] bg-white p-2 shadow-[0_18px_50px_rgba(17,17,19,0.06)] sm:flex-row sm:items-center sm:rounded-full">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  videoFormat === 'long-form'
                    ? 'Direct a 7-chapter YouTube documentary: e.g. How nuclear reactors power cities...'
                    : 'Direct a 30s vertical Reel with AI voice: e.g. Seasons in India explained...'
                }
                className="w-full bg-transparent px-4 py-3 text-sm text-[#111113] placeholder:text-[#8E8980] outline-none sm:text-base"
              />
              <button
                type="submit"
                disabled={generating}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#111113] px-6 py-3 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B] active:scale-[0.98] disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {videoFormat === 'long-form' ? 'Directing 7 Chapters…' : 'Directing Reel…'}
                  </>
                ) : (
                  <>
                    <span>
                      {prompt.trim()
                        ? videoFormat === 'long-form'
                          ? 'Generate Long Video'
                          : 'Generate Reel'
                        : 'Open Studio'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
            {genError && (
              <p className="mt-2.5 text-center text-xs text-[#E04F33]">{genError}</p>
            )}
          </motion.form>

          {/* 4 One-Click Live Demo Chips */}
          <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {HERO_DEMO_CHIPS.map((chip) => {
              const active = activeChipSlug === chip.slug;
              return (
                <button
                  key={chip.slug}
                  type="button"
                  onClick={() => handleSelectChip(chip.slug)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'border-[#111113] bg-[#111113] text-[#FAF8F4]'
                      : 'border-[#E6E1D8] bg-white/90 text-[#635F59] hover:border-[#111113]/40 hover:text-[#111113]'
                  }`}
                >
                  {chip.featuredChip}
                </button>
              );
            })}
          </div>

          {/* LIVE EMBEDDED REMOTION PLAYER ABOVE THE FOLD */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, delay: 0.14 }}
            className="mx-auto mt-10 max-w-5xl"
          >
            <div className="overflow-hidden rounded-[28px] border border-[#E6E1D8] bg-white shadow-[0_24px_80px_rgba(17,17,19,0.08)]">
              {/* Studio Preview Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E1D8] bg-[#F2EFE9]/70 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111113]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#E04F33]" />
                    LIVE 60FPS PREVIEW
                  </span>
                  <span className="font-mono-code rounded-full border border-[#E6E1D8] bg-white px-2.5 py-0.5 text-[11px] text-[#635F59]">
                    {formatTimecode(currentFrame / 60)} / {formatTimecode(totalDurationSec)} · 60 FPS
                  </span>
                </div>

                {/* Live 1-Click Re-Skinning & Aspect Controls right on Homepage */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-white px-2.5 py-1">
                    {THEME_LIST.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={`Theme: ${t.name}`}
                        onClick={() =>
                          setPreviewBoard((prev) => ({ ...prev, themeId: t.id }))
                        }
                        className={`h-4 w-4 rounded-full border transition-transform ${
                          previewBoard.themeId === t.id
                            ? 'scale-125 border-[#111113] ring-2 ring-[#111113]/20'
                            : 'border-black/15 hover:scale-110'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${t.swatches[0]} 50%, ${t.swatches[2]} 50%)`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="hidden items-center rounded-full border border-[#E6E1D8] bg-white p-0.5 sm:flex">
                    {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((ar) => (
                      <button
                        key={ar}
                        type="button"
                        onClick={() =>
                          setPreviewBoard((prev) => ({ ...prev, aspectRatio: ar }))
                        }
                        className={`font-mono-code rounded-full px-2.5 py-0.5 text-[11px] transition-colors ${
                          previewBoard.aspectRatio === ar
                            ? 'bg-[#111113] text-[#FAF8F4]'
                            : 'text-[#635F59] hover:text-[#111113]'
                        }`}
                      >
                        {ar}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenPreviewInStudio}
                    className="inline-flex items-center gap-1 rounded-full bg-[#111113] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4] hover:bg-[#27272B]"
                  >
                    <span>Edit & Export MP4</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Embedded Remotion 4 Player Stage */}
              <div className="flex items-center justify-center bg-[#F2EFE9]/45 p-3 sm:p-5">
                <div
                  className="overflow-hidden rounded-2xl border border-[#E6E1D8] shadow-sm transition-all duration-300"
                  style={{
                    width:
                      previewBoard.aspectRatio === '9:16'
                        ? 'min(100%, 310px)'
                        : previewBoard.aspectRatio === '1:1'
                          ? 'min(100%, 480px)'
                          : '100%',
                    aspectRatio: `${dims.width} / ${dims.height}`,
                  }}
                >
                  <Player
                    ref={playerRef}
                    component={KineComposition}
                    inputProps={{
                      storyboard: previewBoard,
                      voiceoverUrl: null,
                      showWatermark: false,
                      mutedAudio: true,
                    }}
                    durationInFrames={totalFrames}
                    compositionWidth={dims.width}
                    compositionHeight={dims.height}
                    fps={60}
                    style={{ width: '100%', height: '100%' }}
                    controls
                    autoPlay
                    loop
                    acknowledgeRemotionLicense
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6 FLAGSHIP STUDIO TEMPLATES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono-code text-xs font-medium uppercase tracking-widest text-[#E04F33]">
              Generative Motion Canvas + Studio Engines
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold text-[#111113] sm:text-4xl">
              Custom animated illustrations—plus 6 editorial engines.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#635F59] sm:text-base">
              Ask Kine to explain a nuclear reactor, jet engine, or black hole and our AI directs bespoke 60fps vector animations—spinning turbines, orbiting atoms, flowing fluid loops, and live cutaway art—zero fragile code-gen.
            </p>
          </div>
          <Link
            to="/templates"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111113] hover:text-[#E04F33]"
          >
            <span>Browse all 12 starter templates</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATE_LIST.map((tpl) => {
            const matchingStarter = TEMPLATE_CATALOG.find(
              (c) => c.storyboard.templateId === tpl.id
            );
            return (
              <motion.div
                key={tpl.id}
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="flex flex-col justify-between rounded-3xl border border-[#E6E1D8] bg-white p-6 transition-shadow hover:shadow-[0_14px_38px_rgba(17,17,19,0.06)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code rounded-full bg-[#F2EFE9] px-2.5 py-1 text-[11px] font-medium text-[#635F59]">
                      {tpl.styleReference}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#635F59]">
                      {tpl.defaultAspectRatio} · 60fps
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-xl font-semibold text-[#111113]">
                    {tpl.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#635F59]">
                    {tpl.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#F2EFE9] pt-4">
                  <span className="text-xs text-[#635F59]">{tpl.bestFor.split(',')[0]}</span>
                  {matchingStarter && (
                    <button
                      type="button"
                      onClick={() => {
                        setStoryboard(structuredClone(matchingStarter.storyboard));
                        navigate('/studio');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#111113] hover:text-[#E04F33]"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Try in Studio
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* STUDIO CAPABILITIES STRIP */}
      <section className="border-y border-[#E6E1D8] bg-[#F2EFE9]/55 py-16">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            {
              icon: <Sliders className="h-5 w-5" />,
              title: 'Zero-Credit Quick Editor',
              desc: 'Edit any headline, bar chart number, node label, or duration live with 0 LLM tokens spent.',
            },
            {
              icon: <Palette className="h-5 w-5" />,
              title: '4 Editorial Color Themes',
              desc: '1-click re-skin between Warm Cream, Swiss Paper, Midnight Chalk, and Obsidian Studio.',
            },
            {
              icon: <Mic className="h-5 w-5" />,
              title: 'Timed Human VO Engine',
              desc: 'Auto-timed narration scripts + built-in mic recorder keep YouTube channels monetization-safe.',
            },
            {
              icon: <Film className="h-5 w-5" />,
              title: 'Local WebCodecs MP4',
              desc: 'Export 720p drafts or 1080p 60fps broadcast MP4s natively inside Chrome, Edge, or Safari.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-3xl border border-[#E6E1D8] bg-white p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FAF8F4] text-[#111113] border border-[#E6E1D8]">
                {feat.icon}
              </div>
              <h3 className="font-display mt-4 text-lg font-semibold text-[#111113]">
                {feat.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#635F59]">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT'S ₹49 / $3.99 (TRANSPARENT ARCHITECTURE BREAKDOWN) */}
      <section id="how-its-49" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-mono-code rounded-full bg-[#15803D]/10 px-3 py-1 text-xs font-medium text-[#15803D]">
            JIO-EFFECT UNIT ECONOMICS
          </span>
          <h2 className="font-display mt-4 text-3xl font-semibold text-[#111113] sm:text-5xl">
            How is Kine ₹49 instead of $39/month?
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#635F59] sm:text-base">
            Every legacy AI video SaaS charges recurring rent because they spin up expensive AWS Lambda or GPU fleets every time you press export. We eliminated cloud rendering completely.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E6E1D8] bg-[#F2EFE9]/75 p-7">
            <div className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[#635F59]">
              Legacy Cloud Video SaaS
            </div>
            <div className="font-display mt-2 text-3xl font-semibold text-[#635F59] line-through">
              $29 – $40 / month
            </div>
            <ul className="mt-6 space-y-3 text-sm text-[#635F59]">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E04F33]" />
                Rents cloud GPUs / Remotion Lambda per export (passed directly to your card)
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E04F33]" />
                Burns frontier LLM credits regenerating fragile raw code for tiny typo fixes
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#E04F33]" />
                Slow cloud render queues & generic robotic AI voices penalized on YouTube
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border-2 border-[#111113] bg-white p-7 shadow-[0_18px_50px_rgba(17,17,19,0.06)]">
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                Kine Local-First Engine
              </span>
              <span className="font-mono-code rounded-full bg-[#15803D]/12 px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                99% COST SAVED
              </span>
            </div>
            <div className="font-display mt-2 text-3xl font-semibold text-[#111113]">
              ₹49 India · $3.99 Global <span className="text-base font-normal text-[#635F59]">one-time</span>
            </div>
            <ul className="mt-6 space-y-3 text-sm text-[#111113]">
              <li className="flex items-start gap-2.5">
                <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <strong>₹0 Server GPU Cost:</strong> `@remotion/web-renderer` encodes MP4 natively via browser WebCodecs.
              </li>
              <li className="flex items-start gap-2.5">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <strong>Compact Director-JSON:</strong> Dual Gemini + Groq router generates strict typed schemas in ~1.5s.
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <strong>Zero-Credit Edits:</strong> Unlimited tweaks, theme switches, and human VO sync completely free.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* PRICING SECTION — FREE SANDBOX vs REEL PASS vs LONG-FORM PRO PASS */}
      <section id="pricing" className="border-t border-[#E6E1D8] bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-display text-3xl font-semibold text-[#111113] sm:text-5xl">
              Separate pricing for Reels &amp; Long-Form. Pay once.
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#635F59] sm:text-base">
              Start free with 720p drafts. Unlock watermark-free 1080p 60fps local WebCodecs exports for either short-form Reels or full YouTube documentaries—zero monthly rent.
            </p>
            <div className="mt-6 inline-flex rounded-full border border-[#E6E1D8] bg-[#FAF8F4] p-1">
              <button
                type="button"
                onClick={() => setPricingRegion('IN')}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  pricingRegion === 'IN'
                    ? 'bg-[#111113] text-[#FAF8F4]'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                India (₹ INR · UPI)
              </button>
              <button
                type="button"
                onClick={() => setPricingRegion('GLOBAL')}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  pricingRegion === 'GLOBAL'
                    ? 'bg-[#111113] text-[#FAF8F4]'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                Global ($ USD · Card)
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Tier 1: Free Sandbox */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#E6E1D8] bg-[#FAF8F4] p-7">
              <div>
                <span className="font-mono-code text-xs uppercase text-[#635F59]">
                  Creator Sandbox
                </span>
                <div className="font-display mt-2 text-4xl font-semibold text-[#111113]">
                  {pricingRegion === 'IN' ? '₹0' : '$0'}
                </div>
                <p className="mt-2 text-sm text-[#635F59]">
                  No credit card. Test both Reels and Long-Form videos immediately.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#111113]">
                  {[
                    'Both Reel (~30s) & Long-Form (~75s) AI generation',
                    'Gemini Neural Voiceover + Ambient Soundtrack',
                    'Unlimited zero-credit Quick Editor edits',
                    '720p 60fps local MP4 preview export',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to="/studio"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#111113] bg-white py-3 text-sm font-medium text-[#111113] hover:bg-[#F2EFE9]"
              >
                Open Studio Free
              </Link>
            </div>

            {/* Tier 2: Reel / Shorts Pass (₹49 / $3.99) */}
            <div className="flex flex-col justify-between rounded-3xl border border-[#111113] bg-white p-7 shadow-xs">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-xs uppercase text-[#E04F33]">
                    Reel &amp; Shorts Pass
                  </span>
                  <span className="font-mono-code rounded-full bg-[#F2EFE9] px-2.5 py-0.5 text-[11px] font-medium text-[#111113]">
                    9:16 · UP TO 45S
                  </span>
                </div>
                <div className="font-display mt-2 flex items-baseline gap-2 text-4xl font-semibold text-[#111113]">
                  <span>{pricingRegion === 'IN' ? '₹49' : '$3.99'}</span>
                  <span className="text-sm font-normal text-[#635F59]">/ month</span>
                </div>
                <p className="mt-2 text-sm text-[#635F59]">
                  Built for Instagram Reels, YouTube Shorts, and X viral clips.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-[#111113]">
                  {[
                    'Unlimited 1080p 60fps watermark-free Reels (up to 4 scenes)',
                    'Exact syllable-synced karaoke captions & live waveform',
                    'All 8 templates, 6 live cutaway sims & 4 themes',
                    'Commercial social rights · Zero subscriptions',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => openPricingModal('reel')}
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#111113] py-3 text-sm font-semibold text-[#FAF8F4] transition-colors hover:bg-[#27272B]"
              >
                {passTier === 'reel' || passTier === 'pro'
                  ? 'Reel Pass Unlocked ✓'
                  : `Unlock Reel Pass (${pricingRegion === 'IN' ? '₹49' : '$3.99'})`}
              </button>
            </div>

            {/* Tier 3: Long-Form Pro Pass (₹149 / $9.99) */}
            <div className="flex flex-col justify-between rounded-3xl border-2 border-[#111113] bg-[#111113] p-7 text-[#FAF8F4]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-xs uppercase text-[#FAF8F4]/70">
                    Long-Form + Reel Pro
                  </span>
                  <span className="font-mono-code rounded-full bg-[#E04F33] px-2.5 py-0.5 text-[11px] font-medium text-white">
                    BEST VALUE
                  </span>
                </div>
                <div className="font-display mt-2 flex items-baseline gap-2 text-4xl font-semibold">
                  <span>{pricingRegion === 'IN' ? '₹149' : '$9.99'}</span>
                  <span className="text-sm font-normal text-[#FAF8F4]/65">/ month</span>
                </div>
                <p className="mt-2 text-sm text-[#FAF8F4]/75">
                  Full YouTube documentaries (1–3 min, 7–12 chapters) + unlimited Reels.
                </p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {[
                    'Unlimited 1080p 60fps Long-Form YouTube Videos (up to 12 scenes)',
                    'Includes full Reel & Shorts Pass (9:16, 16:9, 1:1)',
                    'Full multi-chapter Neural Voiceover + Ambient Score mastering',
                    'Full commercial YouTube monetization & client rights forever',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => openPricingModal('pro')}
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#FAF8F4] py-3 text-sm font-semibold text-[#111113] transition-colors hover:bg-[#EFECE4]"
              >
                {passTier === 'pro'
                  ? 'Long-Form Pro Active ✓'
                  : `Unlock Long-Form Pro (${pricingRegion === 'IN' ? '₹149' : '$9.99'})`}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#E6E1D8] bg-[#FAF8F4] py-12">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <div className="font-display text-xl font-semibold text-[#111113]">kine.</div>
            <p className="mt-1 text-xs text-[#635F59]">
              $0-fixed-cost AI motion graphics studio · Remotion 4 + Browser WebCodecs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#635F59]">
            <Link to="/studio" className="hover:text-[#111113]">
              Studio
            </Link>
            <Link to="/templates" className="hover:text-[#111113]">
              Templates Hub (12)
            </Link>
            <Link
              to="/templates/how-upi-handles-500m-txns-day"
              className="hover:text-[#111113]"
            >
              UPI Explainer
            </Link>
            <Link
              to="/templates/how-the-eiffel-tower-was-built"
              className="hover:text-[#111113]"
            >
              Eiffel Timeline
            </Link>
            <Link
              to="/templates/react-vs-vue-2026-benchmarks"
              className="hover:text-[#111113]"
            >
              React vs Vue
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
