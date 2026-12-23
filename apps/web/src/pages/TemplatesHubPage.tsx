import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import {
  STUDIO_THEMES,
  TEMPLATE_CATALOG,
  TEMPLATE_DEFINITIONS,
  getSceneTimings,
  type TemplateCatalogItem,
} from '@kine/shared';
import { useStudio } from '../context/StudioContext';
import { usePageMeta } from '../lib/seo';

const CATEGORIES: Array<'All' | TemplateCatalogItem['category']> = [
  'All',
  'Science & How-It-Works',
  'System Design',
  'History & Story',
  'Data & Finance',
  'Tech Versus',
  'Startup Launch',
  'Viral Reel',
];

export const TemplatesHubPage: React.FC = () => {
  const [category, setCategory] = useState<'All' | TemplateCatalogItem['category']>('All');
  const { setStoryboard } = useStudio();
  const navigate = useNavigate();

  usePageMeta({
    title: 'Templates Hub — 12 Free 60fps Motion Graphics Starters | kine.',
    description:
      'Browse 12 broadcast-ready Remotion 4 motion graphics templates for system design, history timelines, financial charts, startup launches, and viral 9:16 reels. 1-click remix at ₹0 cost.',
  });

  const filtered =
    category === 'All'
      ? TEMPLATE_CATALOG
      : TEMPLATE_CATALOG.filter((item) => item.category === category);

  const handleRemix = (item: TemplateCatalogItem) => {
    setStoryboard(structuredClone(item.storyboard));
    navigate('/studio');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <span className="font-mono-code rounded-full bg-[#15803D]/10 px-3 py-1 text-xs font-medium text-[#15803D]">
            12 READY-TO-REMIX STORYBOARDS · ₹0 LLM COST
          </span>
          <h1 className="font-display mt-4 text-4xl font-semibold text-[#111113] sm:text-5xl">
            Programmatic Motion Templates Hub
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#635F59]">
            Every starter below ships with complete multi-scene Director-JSON and timed narration scripts. Click <strong>Remix in Studio</strong> to customize live and export crisp 60fps MP4s instantaneously.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = cat === category;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'border-[#111113] bg-[#111113] text-[#FAF8F4]'
                    : 'border-[#E6E1D8] bg-white text-[#635F59] hover:text-[#111113]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Templates Grid */}
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const theme = STUDIO_THEMES[item.storyboard.themeId];
            const tplMeta = TEMPLATE_DEFINITIONS[item.storyboard.templateId];
            const { totalDurationSec } = getSceneTimings(item.storyboard);

            return (
              <motion.article
                key={item.slug}
                layout
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E6E1D8] bg-white transition-shadow hover:shadow-[0_16px_42px_rgba(17,17,19,0.06)]"
              >
                {/* Visual Mini-Poster Thumbnail */}
                <Link
                  to={`/templates/${item.slug}`}
                  className="block border-b border-[#E6E1D8] p-5"
                  style={{ backgroundColor: theme.bg, color: theme.ink }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className="font-mono-code rounded-full px-2.5 py-0.5 font-medium"
                      style={{
                        backgroundColor: theme.surface,
                        color: theme.muted,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      {item.category}
                    </span>
                    <span
                      className="font-mono-code"
                      style={{ color: theme.accent }}
                    >
                      {item.storyboard.aspectRatio} · {totalDurationSec}s
                    </span>
                  </div>
                  <h2 className="font-display mt-5 line-clamp-2 text-2xl leading-tight font-semibold">
                    {item.storyboard.title}
                  </h2>
                  <p
                    className="mt-2 line-clamp-2 text-xs leading-relaxed"
                    style={{ color: theme.muted }}
                  >
                    {item.storyboard.subtitle}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <span
                      className="font-mono-code text-[10px] uppercase"
                      style={{ color: theme.muted }}
                    >
                      {tplMeta.name} · {item.storyboard.scenes.length}{' '}
                      {item.storyboard.scenes.length === 1 ? 'Scene' : 'Scenes'}
                    </span>
                  </div>
                </Link>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between gap-2 px-5 py-3.5">
                  <Link
                    to={`/templates/${item.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#635F59] hover:text-[#111113]"
                  >
                    <span>Preview & Script</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemix(item)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#111113] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4] hover:bg-[#27272B]"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    Remix in Studio
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
