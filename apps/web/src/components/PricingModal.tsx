import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CreditCard, Globe, IndianRupee, ShieldCheck, X } from 'lucide-react';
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
  hasStudioPass: boolean;
  onUnlocked: (token: string) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({
  open,
  onClose,
  hasStudioPass,
  onUnlocked,
}) => {
  const [region, setRegion] = useState<'IN' | 'GLOBAL'>('IN');
  const [email, setEmail] = useState('');
  const [config, setConfig] = useState<PaymentConfigResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const order = await createCheckoutOrder(region, email.trim() || undefined);
      if (order.provider === 'demo') {
        const verified = await verifyCheckoutOrder({
          provider: 'demo',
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
            className="w-full max-w-md rounded-3xl border border-[#E6E1D8] bg-[#FAF8F4] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono-code inline-flex items-center rounded-full bg-[#15803D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                  JIO-EFFECT ONE-TIME PASS
                </span>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#111113]">
                  Own Studio 1080p Forever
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

            {/* Region Switcher */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-[#E6E1D8] bg-[#F2EFE9] p-1">
              <button
                type="button"
                onClick={() => setRegion('IN')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-all ${
                  region === 'IN'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                <IndianRupee className="h-3.5 w-3.5" />
                India · ₹49 UPI
              </button>
              <button
                type="button"
                onClick={() => setRegion('GLOBAL')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition-all ${
                  region === 'GLOBAL'
                    ? 'bg-white text-[#111113] shadow-xs'
                    : 'text-[#635F59] hover:text-[#111113]'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Global · $3.99 Card
              </button>
            </div>

            {/* Price Card */}
            <div className="mt-4 rounded-2xl border border-[#E6E1D8] bg-white p-5">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="font-display text-4xl font-semibold text-[#111113]">
                    {region === 'IN' ? '₹49' : '$3.99'}
                  </span>
                  <span className="ml-2 text-xs text-[#635F59]">one-time · zero renewal</span>
                </div>
                <span className="font-mono-code text-xs text-[#635F59] line-through">
                  {region === 'IN' ? '₹3,200/mo' : '$39/mo'}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5 text-sm text-[#111113]">
                {[
                  'Unlimited 1080p 60fps MP4 local WebCodecs exports',
                  'Zero watermark · Commercial YouTube & client rights',
                  'All 6 broadcast templates + 4 editorial themes',
                  'Zero-credit live inspector & built-in VO recorder',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-xs">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-[#635F59]">
                Receipt Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.com"
                className="mt-1.5 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-sm text-[#111113] outline-none focus:border-[#111113]"
              />
            </div>

            {config?.demoMode && (
              <p className="font-mono-code mt-3 rounded-xl bg-[#F2EFE9] px-3 py-2 text-[11px] text-[#635F59]">
                DEMO_PAYMENTS_MODE=true · Instant sandbox pass activation enabled for testing.
              </p>
            )}

            {error && (
              <p className="mt-3 rounded-xl bg-[#FDECE8] px-3 py-2 text-xs text-[#E04F33]">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={loading || hasStudioPass}
              onClick={handleCheckout}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#111113] py-3 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B] disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              {hasStudioPass
                ? 'Studio Pass Already Active'
                : loading
                  ? 'Activating Pass…'
                  : config?.demoMode
                    ? `Activate Instant Demo Pass (${region === 'IN' ? '₹49' : '$3.99'})`
                    : `Pay ${region === 'IN' ? '₹49 via Razorpay UPI' : '$3.99 via Dodo Payments'}`}
            </button>

            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#635F59]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" />
              Powered by {region === 'IN' ? 'Razorpay UPI' : 'Dodo Payments'} · No recurring billing
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
