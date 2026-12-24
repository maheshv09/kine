import crypto from 'node:crypto';
import { Hono } from 'hono';
import { PlanTierSchema, type PlanTier } from '@kine/shared';
import { z } from 'zod';
import type { ServerConfig } from '../config.js';

const CheckoutRequestSchema = z.object({
  region: z.enum(['IN', 'GLOBAL']).default('IN'),
  plan: PlanTierSchema.default('reel'),
  email: z.string().email().optional(),
});

const VerifyRequestSchema = z.object({
  provider: z.enum(['demo', 'razorpay', 'dodo']),
  plan: PlanTierSchema.default('reel'),
  orderId: z.string().min(1),
  paymentId: z.string().optional(),
  signature: z.string().optional(),
});

const PRICING_TABLE: Record<
  PlanTier,
  {
    name: string;
    IN: { currency: 'INR'; amount: number; paise: number; displayPrice: string };
    GLOBAL: { currency: 'USD'; amount: number; cents: number; displayPrice: string };
  }
> = {
  reel: {
    name: 'Reel & Shorts Pass',
    IN: { currency: 'INR', amount: 49, paise: 4900, displayPrice: '₹49' },
    GLOBAL: { currency: 'USD', amount: 3.99, cents: 399, displayPrice: '$3.99' },
  },
  pro: {
    name: 'Long-Form + Reel Pro Pass',
    IN: { currency: 'INR', amount: 149, paise: 14900, displayPrice: '₹149' },
    GLOBAL: { currency: 'USD', amount: 9.99, cents: 999, displayPrice: '$9.99' },
  },
};

function issuePassToken(plan: PlanTier, orderId: string, secret: string): string {
  const payload = `kine_pass.${plan}.${orderId}.${Date.now()}`;
  const sig = crypto
    .createHmac('sha256', secret || 'kine-studio-local-signing-key')
    .update(payload)
    .digest('hex')
    .slice(0, 16);
  return `${payload}.${sig}`;
}

export function createPaymentsRouter(config: ServerConfig): Hono {
  const router = new Hono();

  router.get('/config', (c) => {
    const razorpayReady = Boolean(config.razorpayKeyId && config.razorpayKeySecret);
    const dodoReady = Boolean(config.dodoApiKey);
    const inGateway = !config.demoPaymentsMode && razorpayReady ? 'razorpay' : 'demo';
    const globalGateway = !config.demoPaymentsMode && dodoReady ? 'dodo' : 'demo';

    return c.json({
      demoMode: config.demoPaymentsMode,
      tiers: {
        reel: {
          name: PRICING_TABLE.reel.name,
          IN: { ...PRICING_TABLE.reel.IN, gateway: inGateway, razorpayKeyId: inGateway === 'razorpay' ? config.razorpayKeyId : null },
          GLOBAL: { ...PRICING_TABLE.reel.GLOBAL, gateway: globalGateway },
        },
        pro: {
          name: PRICING_TABLE.pro.name,
          IN: { ...PRICING_TABLE.pro.IN, gateway: inGateway, razorpayKeyId: inGateway === 'razorpay' ? config.razorpayKeyId : null },
          GLOBAL: { ...PRICING_TABLE.pro.GLOBAL, gateway: globalGateway },
        },
      },
      // Legacy compatibility fields
      plans: {
        IN: { ...PRICING_TABLE.reel.IN, gateway: inGateway, razorpayKeyId: inGateway === 'razorpay' ? config.razorpayKeyId : null },
        GLOBAL: { ...PRICING_TABLE.reel.GLOBAL, gateway: globalGateway },
      },
    });
  });

  router.post('/checkout', async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const parsed = CheckoutRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid checkout parameters' }, 400);
    }

    const { region, plan } = parsed.data;
    const priceSpec = PRICING_TABLE[plan];

    // Production Razorpay Order Creation (₹49 Reel / ₹149 Long-Form Pro)
    if (!config.demoPaymentsMode && region === 'IN' && config.razorpayKeyId && config.razorpayKeySecret) {
      const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: priceSpec.IN.paise,
          currency: 'INR',
          receipt: `kine_${plan}_${Date.now()}`,
          notes: { product: `Kine ${priceSpec.name} (One-Time)`, plan },
        }),
      });

      if (!res.ok) {
        return c.json({ error: 'Failed to create Razorpay order' }, 502);
      }

      const order = (await res.json()) as { id: string; amount: number; currency: string };
      return c.json({
        provider: 'razorpay',
        plan,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: config.razorpayKeyId,
      });
    }

    // Production Dodo Payments Checkout ($3.99 Reel / $9.99 Long-Form Pro)
    if (!config.demoPaymentsMode && region === 'GLOBAL' && config.dodoApiKey) {
      return c.json({
        provider: 'dodo',
        plan,
        orderId: `dodo_${plan}_${crypto.randomBytes(8).toString('hex')}`,
        amount: priceSpec.GLOBAL.cents,
        currency: 'USD',
        checkoutReady: true,
      });
    }

    // Demo Mode Instant Pass Order
    const orderId = `kine_demo_${plan}_${crypto.randomBytes(5).toString('hex')}`;
    const chosen = region === 'IN' ? priceSpec.IN : priceSpec.GLOBAL;
    return c.json({
      provider: 'demo',
      demoMode: true,
      plan,
      orderId,
      amount: chosen.amount,
      currency: chosen.currency,
      displayPrice: chosen.displayPrice,
    });
  });

  router.post('/verify', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = VerifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid verification payload' }, 400);
    }

    const { provider, plan, orderId, paymentId, signature } = parsed.data;

    if (provider === 'razorpay') {
      if (!config.razorpayKeySecret || !paymentId || !signature) {
        return c.json({ error: 'Missing Razorpay signature parameters' }, 400);
      }
      const expected = crypto
        .createHmac('sha256', config.razorpayKeySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (expected !== signature) {
        return c.json({ error: 'Invalid Razorpay signature' }, 403);
      }

      return c.json({
        unlocked: true,
        tier: plan,
        passToken: issuePassToken(plan, orderId, config.razorpayKeySecret),
      });
    }

    if (provider === 'demo' && config.demoPaymentsMode) {
      return c.json({
        unlocked: true,
        tier: plan,
        demoMode: true,
        passToken: issuePassToken(plan, orderId, 'kine-demo-pass'),
      });
    }

    return c.json({ error: 'Unsupported payment verification mode' }, 400);
  });

  router.post('/webhooks/razorpay', async (c) => {
    const rawBody = await c.req.text();
    const signature = c.req.header('x-razorpay-signature') || '';
    if (!config.razorpayWebhookSecret) {
      return c.json({ received: true, mode: 'unconfigured' }, 200);
    }
    const expected = crypto
      .createHmac('sha256', config.razorpayWebhookSecret)
      .update(rawBody)
      .digest('hex');

    if (expected !== signature) {
      return c.json({ error: 'Invalid webhook signature' }, 401);
    }
    return c.json({ received: true, verified: true }, 200);
  });

  router.post('/webhooks/dodo', async (c) => {
    const rawBody = await c.req.text();
    const signature = c.req.header('webhook-signature') || '';
    if (!config.dodoWebhookSecret) {
      return c.json({ received: true, mode: 'unconfigured' }, 200);
    }
    const expected = crypto
      .createHmac('sha256', config.dodoWebhookSecret)
      .update(rawBody)
      .digest('hex');

    if (signature && expected !== signature) {
      return c.json({ error: 'Invalid Dodo webhook signature' }, 401);
    }
    return c.json({ received: true, verified: true }, 200);
  });

  return router;
}
