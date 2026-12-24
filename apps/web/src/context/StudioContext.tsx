import React, { createContext, useContext, useState } from 'react';
import { TEMPLATE_CATALOG, type KineStoryboard, type PlanTier } from '@kine/shared';
import {
  getPassTierFromToken,
  getSavedPassToken,
  type GenerationMeta,
} from '../lib/api';

interface StudioContextValue {
  storyboard: KineStoryboard;
  setStoryboard: React.Dispatch<React.SetStateAction<KineStoryboard>>;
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
  const [passToken, setPassToken] = useState<string | null>(() => getSavedPassToken());
  const [pricingOpen, setPricingOpen] = useState(false);
  const [pricingDefaultPlan, setPricingDefaultPlan] = useState<PlanTier>('reel');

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
