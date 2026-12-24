import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(__dirname, '../../../.env');
dotenv.config({ path: rootEnvPath });
dotenv.config();

export type LlmProvider = 'gemini' | 'groq';

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  primaryLlmProvider: LlmProvider;
  geminiApiKey: string;
  geminiModel: string;
  groqApiKey: string;
  groqModel: string;
  demoPaymentsMode: boolean;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  dodoApiKey: string;
  dodoWebhookSecret: string;
  pixabayApiKey: string;
  coverrApiKey: string;
  pexelsApiKey: string;
  falApiKey: string;
  pollinationsApiKey: string;
}

export function loadConfig(): ServerConfig {
  const primaryRaw = (process.env.PRIMARY_LLM_PROVIDER || 'gemini').toLowerCase().trim();
  const primaryLlmProvider: LlmProvider = primaryRaw === 'groq' ? 'groq' : 'gemini';

  return {
    port: Number(process.env.PORT || 3000),
    nodeEnv: process.env.NODE_ENV || 'development',
    primaryLlmProvider,
    geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    groqApiKey: (process.env.GROQ_API_KEY || '').trim(),
    groqModel: (process.env.GROQ_MODEL || 'openai/gpt-oss-120b').trim(),
    demoPaymentsMode: (process.env.DEMO_PAYMENTS_MODE || 'true').toLowerCase() !== 'false',
    razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
    dodoApiKey: (process.env.DODO_API_KEY || '').trim(),
    dodoWebhookSecret: (process.env.DODO_WEBHOOK_SECRET || '').trim(),
    pixabayApiKey: (process.env.PIXABAY_API_KEY || '').trim(),
    coverrApiKey: (process.env.COVERR_API_KEY || '').trim(),
    pexelsApiKey: (process.env.PEXELS_API_KEY || '').trim(),
    falApiKey: (process.env.FAL_KEY || '').trim(),
    pollinationsApiKey: (process.env.POLLINATIONS_API_KEY || '').trim(),
  };
}
