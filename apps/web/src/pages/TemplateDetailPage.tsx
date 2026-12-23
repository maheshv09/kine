import React from 'react';
import { Player } from '@remotion/player';
import { ArrowLeft, ArrowUpRight, Clock, Film, Layers } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  TEMPLATE_DEFINITIONS,
  formatTimecode,
  getCatalogItemBySlug,
  getDimensions,
  getSceneTimings,
} from '@kine/shared';
import { useStudio } from '../context/StudioContext';
import { usePageMeta } from '../lib/seo';
import { KineComposition } from '../remotion/KineComposition';

export const TemplateDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { setStoryboard } = useStudio();

  const item = slug ? getCatalogItemBySlug(slug) : undefined;

  usePageMeta({
    title: item ? `${item.seoTitle} | kine.` : 'Template Not Found | kine.',
    description:
      item?.seoDescription ||
      'Explore broadcast-grade 60fps Remotion 4 motion graphics templates on Kine.',
  });

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#111113]">
          Template not found
        </h1>
        <p className="mt-2 text-sm text-[#635F59]">
          This starter slug does not exist in the catalog.
        </p>
        <Link
          to="/templates"
          className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#111113] px-5 py-2.5 text-sm font-medium text-[#FAF8F4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Templates Hub
        </Link>
      </div>
    );
  }

  const dims = getDimensions(item.storyboard.aspectRatio);
  const { timings, totalFrames, totalDurationSec } = getSceneTimings(item.storyboard);
  const tplDef = TEMPLATE_DEFINITIONS[item.storyboard.templateId];

  const handleRemix = () => {
    setStoryboard(structuredClone(item.storyboard));
    navigate('/studio');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/templates"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#635F59] hover:text-[#111113]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Templates
        </Link>

        {/* Header Row */}
        <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code rounded-full border border-[#E6E1D8] bg-white px-3 py-1 text-xs font-medium text-[#111113]">
                {item.category}
              </span>
              <span className="font-mono-code rounded-full bg-[#15803D]/10 px-3 py-1 text-xs font-medium text-[#15803D]">
                ₹0 Instant Remix
              </span>
            </div>
            <h1 className="font-display mt-3 text-3xl font-semibold text-[#111113] sm:text-5xl">
              {item.storyboard.title}
            </h1>
            <p className="mt-3 text-base text-[#635F59]">{item.seoDescription}</p>
          </div>

          <button
            type="button"
            onClick={handleRemix}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#111113] px-6 py-3.5 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B]"
          >
            <span>Remix in Studio</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>

        {/* Live Playable Preview */}
        <div className="mt-8 flex justify-center rounded-3xl border border-[#E6E1D8] bg-white p-4 shadow-xs sm:p-6">
          <div
            className="overflow-hidden rounded-2xl border border-[#E6E1D8]"
            style={{
              width:
                item.storyboard.aspectRatio === '9:16'
                  ? 'min(100%, 340px)'
                  : item.storyboard.aspectRatio === '1:1'
                    ? 'min(100%, 520px)'
                    : '100%',
              aspectRatio: `${dims.width} / ${dims.height}`,
            }}
          >
            <Player
              component={KineComposition}
              inputProps={{
                storyboard: item.storyboard,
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

        {/* Specs + Timed Voiceover Script Breakdown */}
        <div className="mt-10 grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="h-fit rounded-3xl border border-[#E6E1D8] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#111113]">
              Template Specifications
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#F2EFE9] pb-2.5">
                <dt className="flex items-center gap-2 text-[#635F59]">
                  <Layers className="h-4 w-4" /> Engine
                </dt>
                <dd className="font-medium text-[#111113]">{tplDef.name}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#F2EFE9] pb-2.5">
                <dt className="flex items-center gap-2 text-[#635F59]">
                  <Film className="h-4 w-4" /> Resolution
                </dt>
                <dd className="font-mono-code text-xs font-medium text-[#111113]">
                  {dims.width}×{dims.height} (60fps)
                </dd>
              </div>
              <div className="flex items-center justify-between pb-1">
                <dt className="flex items-center gap-2 text-[#635F59]">
                  <Clock className="h-4 w-4" /> Duration
                </dt>
                <dd className="font-mono-code text-xs font-medium text-[#111113]">
                  {totalDurationSec}s · {timings.length} scenes
                </dd>
              </div>
            </dl>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono-code rounded-full bg-[#FAF8F4] border border-[#E6E1D8] px-2.5 py-0.5 text-[11px] text-[#635F59]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6E1D8] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#111113]">
              Scene-by-Scene Timed Narration Script
            </h2>
            <p className="mt-1 text-xs text-[#635F59]">
              Record this script with your own voice inside Kine Studio to keep your videos authentic and monetization-safe.
            </p>
            <div className="mt-5 space-y-4">
              {timings.map((t) => (
                <div
                  key={t.scene.id}
                  className="rounded-2xl border border-[#E6E1D8] bg-[#FAF8F4] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-xs font-semibold text-[#E04F33]">
                      {formatTimecode(t.startSec)} – {formatTimecode(t.endSec)}
                    </span>
                    <span className="font-mono-code text-[11px] text-[#635F59]">
                      {t.scene.badge}
                    </span>
                  </div>
                  <h3 className="font-display mt-1.5 text-base font-semibold text-[#111113]">
                    {t.scene.headline}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#635F59]">
                    “{t.scene.voiceoverScript}”
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
