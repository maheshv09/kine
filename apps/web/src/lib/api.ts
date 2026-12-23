import type { GenerateRequest, KineStoryboard } from '@kine/shared';

export interface GenerationMeta {
  provider: 'gemini' | 'groq';
  model: string;
  latencyMs: number;
  failoverUsed: boolean;
  voiceGenerated?: boolean;
  imagesResolved?: number;
}

export async function synthesizeSceneVoiceApi(
  text: string,
  voiceName: string
): Promise<{ audioUrl: string; durationSec: number }> {
  const res = await fetch('/api/media/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceName }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Voice synthesis failed');
  return data as { audioUrl: string; durationSec: number };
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

export interface GenerateResponse {
  storyboard: KineStoryboard;
  meta: GenerationMeta;
}

export interface PaymentConfigResponse {
  demoMode: boolean;
  plans: {
    IN: {
      currency: string;
      amount: number;
      displayPrice: string;
      gateway: string;
      razorpayKeyId: string | null;
    };
    GLOBAL: {
      currency: string;
      amount: number;
      displayPrice: string;
      gateway: string;
    };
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

export async function fetchPaymentConfig(): Promise<PaymentConfigResponse> {
  const res = await fetch('/api/payments/config');
  if (!res.ok) {
    throw new Error('Could not load payment configuration');
  }
  return (await res.json()) as PaymentConfigResponse;
}

export async function createCheckoutOrder(region: 'IN' | 'GLOBAL', email?: string) {
  const res = await fetch('/api/payments/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ region, email: email || undefined }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Checkout failed');
  }
  return data as {
    provider: 'demo' | 'razorpay' | 'dodo';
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
    tier: string;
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
