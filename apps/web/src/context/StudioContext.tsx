import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { TEMPLATE_CATALOG, type KineStoryboard, type PlanTier } from '@kine/shared';
import {
  getPassTierFromToken,
  getSavedPassToken,
  type GenerationMeta,
} from '../lib/api';
import { enhanceStoryboardWithClientGenAi } from '../lib/client-genai';

interface StudioContextValue {
  storyboard: KineStoryboard;
  setStoryboard: React.Dispatch<React.SetStateAction<KineStoryboard>>;
  loadGeneratedStoryboard: (nextBoard: KineStoryboard, meta: GenerationMeta) => void;
  genAiRenderProgress: string | null;
  voiceoverUrl: string | null;
  setVoiceoverUrl: (url: string | null) => void;
  voiceoverLabel: string | null;
  setVoiceoverLabel: (label: string | null) => void;
  lastGenMeta: GenerationMeta | null;
  setLastGenMeta: (meta: GenerationMeta | null) => void;
  passToken: string | null;
  setPassToken: (token: string | null) => void;
  passTier: PlanTier | null;
  hasStudioPass: boolean;
  pricingOpen: boolean;
  pricingDefaultPlan: PlanTier;
  openPricingModal: (plan?: PlanTier) => void;
  setPricingOpen: (open: boolean) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storyboard, setStoryboard] = useState<KineStoryboard>(() =>
    structuredClone(TEMPLATE_CATALOG[0].storyboard)
  );
  const [voiceoverUrl, setVoiceoverUrlState] = useState<string | null>(null);
  const [voiceoverLabel, setVoiceoverLabel] = useState<string | null>(null);
  const [lastGenMeta, setLastGenMeta] = useState<GenerationMeta | null>(null);
  const [genAiRenderProgress, setGenAiRenderProgress] = useState<string | null>(null);
  const [passToken, setPassToken] = useState<string | null>(() => getSavedPassToken());
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricingDefaultPlan, setPricingDefaultPlan] = useState<PlanTier>('reel');

  const genAbortRef = useRef<AbortController | null>(null);

  const loadGeneratedStoryboard = useCallback(
    (nextBoard: KineStoryboard, meta: GenerationMeta) => {
      genAbortRef.current?.abort();
      setStoryboard(nextBoard);
      setLastGenMeta(meta);

      if (nextBoard.templateId !== 'cinematic-explainer') {
        setGenAiRenderProgress(null);
        return;
      }

      const controller = new AbortController();
      genAbortRef.current = controller;
      setGenAiRenderProgress(`Rendering Pixar-3D CGI (0/${nextBoard.scenes.length})…`);

      void enhanceStoryboardWithClientGenAi(nextBoard, {
        signal: controller.signal,
        onSceneEnhanced: (sceneId, blobUrl, asSecondaryHybridShot, done, total) => {
          setGenAiRenderProgress(
            done >= total
              ? `✓ ${done} Pixar-3D CGI Renders`
              : `Rendering Pixar-3D CGI (${done}/${total})…`
          );
          setStoryboard((prev) => {
            if (prev.id !== nextBoard.id) return prev;
            return {
              ...prev,
              scenes: prev.scenes.map((sc) => {
                if (sc.id !== sceneId) return sc;
                const existingShots = (sc.bRollShots || []).filter((s) =>
                  Boolean(s.imageUrl || s.videoUrl)
                );
                const aiShot = {
                  imageUrl: blobUrl,
                  imageFit: 'cover' as const,
                  attribution: 'Pixar-3D CGI',
                };

                // HYBRID MODE:
                // - On real-world places (Sinhagad Fort, Dagdusheth Temple), keep verified real photo as Shot 1 + Pixar-3D as Shot 2!
                // - On animated stories/science/characters, put Pixar-3D CGI first as Shot 1!
                if (asSecondaryHybridShot && existingShots.length > 0) {
                  return {
                    ...sc,
                    bRollShots: [existingShots[0], aiShot],
                  };
                }
                return {
                  ...sc,
                  imageUrl: blobUrl,
                  imageFit: 'cover',
                  imageAttribution: 'Pixar-3D CGI',
                  bRollShots: [aiShot, ...existingShots.slice(0, 1)],
                };
              }),
            };
          });
        },
      }).finally(() => {
        if (!controller.signal.aborted) {
          setGenAiRenderProgress((cur) =>
            cur && cur.startsWith('Rendering') ? null : cur
          );
        }
      });
    },
    []
  );

  const setVoiceoverUrl = (next: string | null) => {
    setVoiceoverUrlState((prev) => {
      if (prev && prev.startsWith('blob:') && prev !== next) {
        URL.revokeObjectURL(prev);
      }
      return next;
    });
  };

  const passTier = getPassTierFromToken(passToken);

  const openPricingModal = (plan: PlanTier = 'reel') => {
    setPricingDefaultPlan(plan);
    setPricingOpen(true);
  };

  return (
    <StudioContext.Provider
      value={{
        storyboard,
        setStoryboard,
        loadGeneratedStoryboard,
        genAiRenderProgress,
        voiceoverUrl,
        setVoiceoverUrl,
        voiceoverLabel,
        setVoiceoverLabel,
        lastGenMeta,
        setLastGenMeta,
        passToken,
        setPassToken,
        passTier,
        hasStudioPass: Boolean(passTier),
        pricingOpen,
        pricingDefaultPlan,
        openPricingModal,
        setPricingOpen,
      }}
    >
      {children}
    </StudioContext.Provider>
  );
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider');
  }
  return ctx;
}
