import React, { createContext, useContext, useState } from 'react';
import { TEMPLATE_CATALOG, type KineStoryboard } from '@kine/shared';
import { getSavedPassToken, type GenerationMeta } from '../lib/api';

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
  hasStudioPass: boolean;
  pricingOpen: boolean;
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

  const setVoiceoverUrl = (next: string | null) => {
    setVoiceoverUrlState((prev) => {
      if (prev && prev.startsWith('blob:') && prev !== next) {
        URL.revokeObjectURL(prev);
      }
      return next;
    });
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
        hasStudioPass: Boolean(passToken),
        pricingOpen,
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
