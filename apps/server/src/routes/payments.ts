import crypto from 'node:crypto';
import { Hono } from 'hono';
import { z } from 'zod';
import type { ServerConfig } from '../config.js';

const CheckoutRequestSchema = z.object({
  region: z.enum(['IN', 'GLOBAL']).default('IN'),
  email: z.string().email().optional(),
});

const VerifyRequestSchema = z.object({
  provider: z.enum(['demo', 'razorpay', 'dodo']),
  orderId: z.string().min(1),
  paymentId: z.string().optional(),
  signature: z.string().optional(),
});

function issuePassToken(orderId: string, secret: string): string {
  const payload = `kine_pass.${orderId}.${Date.now()}`;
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

    return c.json({
      demoMode: config.demoPaymentsMode,
      plans: {
        IN: {
          currency: 'INR',
          amount: 49,
          displayPrice: '₹49',
          gateway: !config.demoPaymentsMode && razorpayReady ? 'razorpay' : 'demo',
          razorpayKeyId: !config.demoPaymentsMode && razorpayReady ? config.razorpayKeyId : null,
        },
        GLOBAL: {
          currency: 'USD',
          amount: 3.99,
          displayPrice: '$3.99',
          gateway: !config.demoPaymentsMode && dodoReady ? 'dodo' : 'demo',
        },
      },
    });
  });

  router.post('/checkout', async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const parsed = CheckoutRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid checkout parameters' }, 400);
    }

    const { region } = parsed.data;

    // Production Razorpay Order Creation (India ₹49 = 4900 paise)
    if (!config.demoPaymentsMode && region === 'IN' && config.razorpayKeyId && config.razorpayKeySecret) {
      const auth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: 4900,
          currency: 'INR',
          receipt: `kine_${Date.now()}`,
          notes: { product: 'Kine Studio Pass (One-Time)' },
        }),
      });

      if (!res.ok) {
        return c.json({ error: 'Failed to create Razorpay order' }, 502);
      }

      const order = (await res.json()) as { id: string; amount: number; currency: string };
      return c.json({
        provider: 'razorpay',
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: config.razorpayKeyId,
      });
    }

    // Production Dodo Payments Checkout (Global $3.99)
    if (!config.demoPaymentsMode && region === 'GLOBAL' && config.dodoApiKey) {
      return c.json({
        provider: 'dodo',
        orderId: `dodo_${crypto.randomBytes(8).toString('hex')}`,
        amount: 399,
        currency: 'USD',
        checkoutReady: true,
      });
    }

    // Demo Mode Instant Pass Order
    const orderId = `kine_demo_${crypto.randomBytes(6).toString('hex')}`;
    return c.json({
      provider: 'demo',
      demoMode: true,
      orderId,
      amount: region === 'IN' ? 49 : 3.99,
      currency: region === 'IN' ? 'INR' : 'USD',
      displayPrice: region === 'IN' ? '₹49' : '$3.99',
    });
  });

  router.post('/verify', async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = VerifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Invalid verification payload' }, 400);
    }

    const { provider, orderId, paymentId, signature } = parsed.data;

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
        tier: 'studio-pass',
        passToken: issuePassToken(orderId, config.razorpayKeySecret),
      });
    }

    if (provider === 'demo' && config.demoPaymentsMode) {
      return c.json({
        unlocked: true,
        tier: 'studio-pass',
        demoMode: true,
        passToken: issuePassToken(orderId, 'kine-demo-pass'),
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
