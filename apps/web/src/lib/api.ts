import type { GenerateRequest, KineStoryboard, PlanTier, WordTiming } from '@kine/shared';

export interface GenerationMeta {
  provider: 'gemini' | 'groq';
  model: string;
  latencyMs: number;
  failoverUsed: boolean;
  voiceGenerated?: boolean;
  imagesResolved?: number;
}

export interface GenerateResponse {
  storyboard: KineStoryboard;
  meta: GenerationMeta;
}

export interface TierPriceSpec {
  currency: string;
  amount: number;
  displayPrice: string;
  gateway: string;
  razorpayKeyId?: string | null;
}

export interface PaymentConfigResponse {
  demoMode: boolean;
  tiers?: {
    reel: { name: string; IN: TierPriceSpec; GLOBAL: TierPriceSpec };
    pro: { name: string; IN: TierPriceSpec; GLOBAL: TierPriceSpec };
  };
  plans: {
    IN: TierPriceSpec;
    GLOBAL: TierPriceSpec;
  };
}

export async function generateStoryboardApi(req: GenerateRequest): Promise<GenerateResponse> {
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Generation failed (HTTP ${res.status})`);
  }
  return data as GenerateResponse;
}

export async function synthesizeSceneVoiceApi(
  text: string,
  voiceName: string
): Promise<{
  audioUrl: string;
  durationSec: number;
  wordTimings?: WordTiming[];
  audioEnvelope?: number[];
}> {
  const res = await fetch('/api/media/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceName }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Voice synthesis failed');
  return data as {
    audioUrl: string;
    durationSec: number;
    wordTimings?: WordTiming[];
    audioEnvelope?: number[];
  };
}

export async function searchSceneImageApi(query: string): Promise<{
  proxiedUrl: string;
  imageFit: 'cover' | 'portrait-card';
  attribution: string;
}> {
  const res = await fetch('/api/media/search-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No image found');
  return data as { proxiedUrl: string; imageFit: 'cover' | 'portrait-card'; attribution: string };
}

export async function fetchPaymentConfig(): Promise<PaymentConfigResponse> {
  const res = await fetch('/api/payments/config');
  if (!res.ok) {
    throw new Error('Could not load payment configuration');
  }
  return (await res.json()) as PaymentConfigResponse;
}

export async function createCheckoutOrder(
  region: 'IN' | 'GLOBAL',
  plan: PlanTier = 'reel',
  email?: string
) {
  const res = await fetch('/api/payments/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ region, plan, email: email || undefined }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Checkout failed');
  }
  return data as {
    provider: 'demo' | 'razorpay' | 'dodo';
    plan: PlanTier;
    demoMode?: boolean;
    orderId: string;
    amount: number;
    currency: string;
    displayPrice?: string;
    keyId?: string;
  };
}

export async function verifyCheckoutOrder(payload: {
  provider: 'demo' | 'razorpay' | 'dodo';
  plan: PlanTier;
  orderId: string;
  paymentId?: string;
  signature?: string;
}) {
  const res = await fetch('/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Payment verification failed');
  }
  return data as {
    unlocked: boolean;
    tier: PlanTier;
    passToken: string;
    demoMode?: boolean;
  };
}

const PASS_STORAGE_KEY = 'kine_studio_pass_token_v1';

export function getSavedPassToken(): string | null {
  try {
    return localStorage.getItem(PASS_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function savePassToken(token: string): void {
  try {
    localStorage.setItem(PASS_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function getPassTierFromToken(token: string | null): PlanTier | null {
  if (!token) return null;
  if (token.startsWith('kine_pass.pro.')) return 'pro';
  if (token.startsWith('kine_pass.')) return 'reel';
  return null;
}
