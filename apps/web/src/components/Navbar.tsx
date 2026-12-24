import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

import type { PlanTier } from '@kine/shared';

interface NavbarProps {
  passTier: PlanTier | null;
  onOpenPricing: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ passTier, onOpenPricing }) => {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E4F0] bg-[#FCFCFF]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Clean lowercase wordmark */}
        <Link
          to="/"
          className="font-display flex items-center gap-2 text-2xl font-semibold tracking-[-0.05em] text-[#0F0F14]"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#6D5EF6]" />
          <span>kine.</span>
        </Link>

        {/* 3 crisp navigation links */}
        <nav className="hidden items-center gap-8 text-sm font-medium text-[#635F59] md:flex">
          <Link
            to="/templates"
            className="transition-colors hover:text-[#111113]"
          >
            Templates
          </Link>
          {isHome ? (
            <>
              <a href="#pricing" className="transition-colors hover:text-[#111113]">
                Pricing
              </a>
              <a href="#how-its-49" className="transition-colors hover:text-[#111113]">
                How It’s ₹49
              </a>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenPricing}
                className="cursor-pointer transition-colors hover:text-[#111113]"
              >
                Pricing
              </button>
              <Link to="/#how-its-49" className="transition-colors hover:text-[#111113]">
                How It’s ₹49
              </Link>
            </>
          )}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-3">
          {passTier && (
            <span className="font-mono-code hidden items-center gap-1.5 rounded-full border border-[#15803D]/25 bg-[#15803D]/10 px-3 py-1 text-xs font-medium text-[#15803D] sm:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {passTier === 'pro' ? 'Long-Form Pro Active' : 'Reel Pass Active'}
            </span>
          )}
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111113] px-4 py-2 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B] active:scale-[0.98]"
          >
            <span>Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
};
