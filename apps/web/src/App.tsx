import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { PricingModal } from './components/PricingModal';
import { StudioProvider, useStudio } from './context/StudioContext';
import { LandingPage } from './pages/LandingPage';
import { StudioPage } from './pages/StudioPage';
import { TemplateDetailPage } from './pages/TemplateDetailPage';
import { TemplatesHubPage } from './pages/TemplatesHubPage';

const AppShell: React.FC = () => {
  const {
    passTier,
    pricingOpen,
    pricingDefaultPlan,
    openPricingModal,
    setPricingOpen,
    setPassToken,
  } = useStudio();

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111113]">
      <Navbar
        passTier={passTier}
        onOpenPricing={() => openPricingModal('reel')}
      />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/templates" element={<TemplatesHubPage />} />
        <Route path="/templates/:slug" element={<TemplateDetailPage />} />
        <Route path="*" element={<LandingPage />} />
      </Routes>
      <PricingModal
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        defaultPlan={pricingDefaultPlan}
        currentTier={passTier}
        onUnlocked={(token) => setPassToken(token)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <StudioProvider>
        <AppShell />
      </StudioProvider>
    </BrowserRouter>
  );
};
export default App;
