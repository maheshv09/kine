import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CreditCard, Film, Globe, IndianRupee, ShieldCheck, Smartphone, X } from 'lucide-react';
import type { PlanTier } from '@kine/shared';
import {
  createCheckoutOrder,
  fetchPaymentConfig,
  savePassToken,
  verifyCheckoutOrder,
  type PaymentConfigResponse,
} from '../lib/api';

interface PricingModalProps {
  open: boolean;
  onClose: () => void;
  defaultPlan?: PlanTier;
  currentTier: PlanTier | null;
  onUnlocked: (token: string) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  open,
  onClose,
  defaultPlan = 'reel',
  currentTier,
  onUnlocked,
}) => {
  const [region, setRegion] = useState<'IN' | 'GLOBAL'>('IN');
  const [plan, setPlan] = useState<PlanTier>(defaultPlan);
  const [email, setEmail] = useState('');
  const [config, setConfig] = useState<PaymentConfigResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPlan(defaultPlan);
  }, [defaultPlan, open]);

  useEffect(() => {
    if (!open) return;
    fetchPaymentConfig()
      .then(setConfig)
      .catch(() => {
        setConfig({
          demoMode: true,
          plans: {
            IN: { currency: 'INR', amount: 49, displayPrice: '₹49', gateway: 'demo', razorpayKeyId: null },
            GLOBAL: { currency: 'USD', amount: 3.99, displayPrice: '$3.99', gateway: 'demo' },
          },
        });
      });
  }, [open]);

  const alreadyCovered =
    currentTier === 'pro' || (currentTier === 'reel' && plan === 'reel');

  const displayPrice =
    plan === 'pro'
      ? region === 'IN'
        ? '₹149'
        : '$9.99'
      : region === 'IN'
        ? '₹49'
        : '$3.99';

  const anchorPrice =
    plan === 'pro'
      ? region === 'IN'
        ? '₹4,900/mo'
        : '$59/mo'
      : region === 'IN'
        ? '₹2,400/mo'
        : '$29/mo';

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const order = await createCheckoutOrder(region, plan, email.trim() || undefined);
      if (order.provider === 'demo') {
        const verified = await verifyCheckoutOrder({
          provider: 'demo',
          plan,
          orderId: order.orderId,
        });
        if (verified.unlocked && verified.passToken) {
          savePassToken(verified.passToken);
          onUnlocked(verified.passToken);
          onClose();
        }
      } else {
        setError(
          `Live ${order.provider.toUpperCase()} order ${order.orderId} created. Complete hosted payment redirect to unlock.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/45 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#E6E1D8] bg-[#FAF8F4] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono-code inline-flex items-center rounded-full bg-[#15803D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                  ONE-TIME PASS · ZERO SUBSCRIPTION
                </span>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#111113]">
                  Choose Your 1080p Studio Pass
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-2 text-[#635F59] hover:bg-[#F2EFE9] hover:text-[#111113]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Format Tier Switcher: Reel vs Long-Form Pro */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPlan('reel')}
                className={`rounded-2xl border p-3.5 text-left transition-all ${
                  plan === 'reel'
                    ? 'border-[#111113] bg-white shadow-xs'
                    : 'border-[#E6E1D8] bg-[#F2EFE9]/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111113]">
                    <Smartphone className="h-3.5 w-3.5 text-[#E04F33]" />
                    Reel / Shorts Pass
                  </span>
                </div>
                <div className="font-display mt-1.5 text-xl font-semibold text-[#111113]">
                  {region === 'IN' ? '₹49' : '$3.99'}
                </div>
                <p className="mt-0.5 text-[11px] text-[#635F59]">
                  Reels, Shorts &amp; X clips up to 45s
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPlan('pro')}
                className={`rounded-2xl border p-3.5 text-left transition-all ${
                  plan === 'pro'
                    ? 'border-[#111113] bg-white shadow-xs'
                    : 'border-[#E6E1D8] bg-[#F2EFE9]/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111113]">
                    <Film className="h-3.5 w-3.5 text-[#15803D]" />
                    Long-Form Pro
                  </span>
                  <span className="font-mono-code rounded-full bg-[#111113] px-2 py-0.5 text-[9px] text-[#FAF8F4]">
                    ALL ACCESS
                  </span>
                </div>
                <div className="font-display mt-1.5 text-xl font-semibold text-[#111113]">
                  {region === 'IN' ? '₹149' : '$9.99'}
                </div>
                <p className="mt-0.5 text-[11px] text-[#635F59]">
                  YouTube Docs (1–3 min) + All Reels
                </p>
              </button>
            </div>

            {/* Region Switcher */}
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-[#E6E1D8] bg-[#F2EFE9] p-1">
              <button
                type="button"
                onClick={() => setRegion('IN')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-medium transition-all ${
                  region === 'IN'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                <IndianRupee className="h-3.5 w-3.5" />
                India (₹ UPI)
              </button>
              <button
                type="button"
                onClick={() => setRegion('GLOBAL')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-medium transition-all ${
                  region === 'GLOBAL'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Global ($ Card)
              </button>
            </div>

            {/* Selected Plan Perks */}
            <div className="mt-4 rounded-2xl border border-[#E6E1D8] bg-white p-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-display text-3xl font-semibold text-[#111113]">
                    {displayPrice}
                  </span>
                  <span className="ml-2 text-xs text-[#635F59]">one-time · zero renewal</span>
                </div>
                <span className="font-mono-code text-xs text-[#635F59] line-through">
                  {anchorPrice}
                </span>
              </div>

              <ul className="mt-3.5 space-y-2 text-xs text-[#111113]">
                {(plan === 'pro'
                  ? [
                      'Unlimited 1080p 60fps Long-Form YouTube Documentaries (7–12 chapters, 1–3 min)',
                      'Includes full Reel & Shorts Pass (9:16, 16:9, 1:1)',
                      'Exact syllable-synced Gemini Neural Voiceover + Ambient Soundtrack',
                      'Zero watermark · Commercial YouTube & client rights forever',
                    ]
                  : [
                      'Unlimited 1080p 60fps Reels, Shorts & X clips (up to 4 scenes / 45s)',
                      'Exact syllable-synced Gemini Neural Voiceover + Karaoke captions',
                      'All 8 studio templates, 6 live cutaway simulations & 4 themes',
                      'Zero watermark · Commercial social rights',
                    ]
                ).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Receipt email (optional)"
                className="w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-xs text-[#111113] outline-none focus:border-[#111113]"
              />
            </div>

            {config?.demoMode && (
              <p className="font-mono-code mt-2.5 rounded-xl bg-[#F2EFE9] px-3 py-1.5 text-[11px] text-[#635F59]">
                DEMO_PAYMENTS_MODE=true · Instant sandbox pass activation enabled.
              </p>
            )}

            {error && (
              <p className="mt-2.5 rounded-xl bg-[#FDECE8] px-3 py-2 text-xs text-[#E04F33]">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading || alreadyCovered}
              onClick={handleCheckout}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#111113] py-3 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B] disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              {alreadyCovered
                ? `${currentTier === 'pro' ? 'Long-Form Pro Pass' : 'Reel Pass'} Already Active`
                : loading
                  ? 'Activating Pass…'
                  : config?.demoMode
                    ? `Activate Instant ${plan === 'pro' ? 'Long-Form Pro' : 'Reel'} Pass (${displayPrice})`
                    : `Pay ${displayPrice} via ${region === 'IN' ? 'Razorpay UPI' : 'Dodo Payments'}`}
            </button>

            <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[#635F59]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
              Powered by {region === 'IN' ? 'Razorpay UPI' : 'Dodo Payments'} · No recurring billing
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
