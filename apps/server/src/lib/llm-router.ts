import {
  normalizeStoryboard,
  type GenerateRequest,
  type KineStoryboard,
  type TemplateId,
} from '@kine/shared';
import type { LlmProvider, ServerConfig } from '../config.js';

export interface GenerationMeta {
  provider: LlmProvider;
  model: string;
  latencyMs: number;
  failoverUsed: boolean;
  attempts: Array<{ provider: LlmProvider; model: string; ok: boolean; error?: string }>;
}

export interface GenerationResult {
  storyboard: KineStoryboard;
  meta: GenerationMeta;
}

const DIRECTOR_SYSTEM_PROMPT = `You are Kine's Principal Motion Graphics Art Director (inspired by Kurzgesagt, Vox, and 3Blue1Brown). Convert any user prompt into a rich, bespoke, 60fps Director-JSON storyboard for Remotion 4.

Return ONLY raw JSON (no markdown fences, no commentary) matching this exact structure:
{
  "id": "short-slug-id",
  "title": "Punchy Editorial Title (max 60 chars)",
  "subtitle": "Crisp 1-line subtitle (max 90 chars)",
  "templateId": "animated-scene" | "system-explainer" | "kinetic-data-chart" | "story-timeline" | "viral-hook-reel" | "versus-battle" | "product-launch",
  "themeId": "warm-cream" | "swiss-paper" | "midnight-chalk" | "obsidian-studio",
  "aspectRatio": "16:9" | "9:16" | "1:1",
  "fps": 60,
  "pacing": "snappy" | "balanced" | "cinematic",
  "showGrid": true,
  "showGrain": true,
  "sfxEnabled": true,
  "brandTag": "kine.",
  "scenes": [ ...3 distinct escalating scenes... ]
}

TEMPLATE SELECTION RULES (if user did not lock templateId):
- DEFAULT TO "animated-scene" for ANY science, physics, engineering, machinery, biology, space, nature, history mechanism, economics concept, or "how X works" topic (e.g. nuclear reactor, jet engine, black hole, human heart, photosynthesis, battery, rocket, internet cables, DNA, volcano, CPU transistor). ALWAYS prefer "animated-scene" when bespoke animated illustrations are more compelling than boxes!
- Use "system-explainer" ONLY for software/cloud backend microservices & API architectures (e.g. UPI payment switch, Kafka, Kubernetes, Stripe API).
- Use "kinetic-data-chart" ONLY when the user explicitly asks for numbers, benchmarks, financial growth curves, or statistics.
- Use "story-timeline" when the user explicitly asks for a chronological year-by-year history timeline.
- Use "viral-hook-reel" for 9:16 punchy kinetic typography hooks.
- Use "versus-battle" ONLY for explicit "X vs Y" comparisons.
- Use "product-launch" ONLY for SaaS/startup product pitch teasers.

EACH SCENE MUST INCLUDE:
- "id": "s1", "s2", "s3"
- "durationSec": number between 4.5 and 5.5
- "badge": short uppercase eyebrow like "01 · FISSION CORE"
- "headline": sharp editorial headline (3–8 words max)
- "subheadline": crisp 1-sentence insight (max 125 chars)
- "voiceoverScript": natural human spoken narration timed cleanly to durationSec (~2.4 words/sec)
- "accentMetric": bold stat (e.g. "320°C", "1,800 RPM", "200 MeV")
- "accentMetricLabel": short uppercase label for accentMetric

TEMPLATE-SPECIFIC VISUAL DATA (REQUIRED IN EVERY SCENE):

0. If templateId === "animated-scene" (BESPOKE KURZGESAGT-STYLE ANIMATED VECTOR CANVAS):
   Provide "motionStage" on a 1000x560 SVG stage with RICH, RECOGNIZABLE PHYSICAL ILLUSTRATIONS (NOT generic flowchart boxes!):
   {
     "backdropFrom": "#0C1424",
     "backdropTo": "#16253F",
     "accentGlowColor": "#38BDF8",
     "caption": "Concise visual caption of the animated mechanism",
     "elements": [ ...12 to 18 richly layered vector objects IN EVERY SINGLE SCENE... ]
   }
   STRICT ART DIRECTION RULES FOR "motionStage.elements":
   - ALWAYS generate ALL 3 SCENES, and EVERY scene (Scene 1, Scene 2, AND Scene 3) MUST have 12 to 18 rich vector elements! Never make Scene 2 or 3 sparse!
   - ALWAYS use a deep cinematic dark stage backdrop ("backdropFrom": "#0B1324" or "#111827" or "#0F172A", "backdropTo": "#16253F" or "#1E293B" or "#1E1B4B") so luminous colors (#38BDF8 cyan, #F97316 orange, #FACC15 gold, #4ADE80 emerald, #F43F5E crimson, #E2E8F0 slate) pop with Kurzgesagt contrast!
   - FULL-CANVAS COMPOSITION: Spread the illustration evenly across the entire 1000x560 stage (x: 80..920, y: 70..480) — NEVER cram everything on the left half!
   - Layer order (back to front):
     1) Physical cutaway housings / silhouettes / vessels / wings / chambers / organs (using "path", "rect" with rx, "ellipse", "polygon")
     2) Glowing active cores / combustion flames / fluid reservoirs ("glow": true, "anim": "pulse")
     3) At least 2 animated fluid/air/energy/particle streams ("type": "path", "anim": "flow-along", "particleCount": 5, "particleColor": "#7DD3FC", "particleRadius": 7, "speed": 1.6)
     4) At least 2 continuous mechanical/physical motions ("spin" with exact "originX"/"originY", "orbit" with "originX"/"originY"/"orbitRadius", "radiate" shockwaves, "slide-y" reciprocating rods/pistons or rising bubbles with amplitude -60, or "float" clouds)
     5) 3 crisp uppercase "text" callout labels directly annotating parts ("fontSize": 16, "fill": "#E2E8F0" or "#FEF08A", "textAnchor": "middle", "anim": "fade-in")
   - EXACT ELEMENT EXAMPLES (use the exact key name "anim", NEVER "animation"):
     {"id":"blade","type":"rect","x":240,"y":170,"width":22,"height":200,"rx":10,"fill":"#38BDF8","anim":"spin","speed":2.2,"originX":251,"originY":270}
     {"id":"stream","type":"path","d":"M 80 270 Q 320 210 620 270 L 920 270","fill":"none","stroke":"#38BDF8","strokeWidth":8,"anim":"flow-along","speed":1.8,"particleCount":6,"particleColor":"#FEF08A","particleRadius":7}
     {"id":"core","type":"circle","cx":500,"cy":270,"r":55,"fill":"#F97316","glow":true,"anim":"pulse","speed":2.0,"amplitude":14}
     {"id":"wave","type":"circle","cx":500,"cy":270,"r":65,"fill":"none","stroke":"#FACC15","strokeWidth":3,"glow":true,"anim":"radiate","speed":1.2,"amplitude":150}

1. If templateId === "system-explainer":
   - "nodes": 3 to 4 objects: { "id": "n1", "label": "Short Name", "sublabel": "Tech Detail", "kind": "client"|"gateway"|"service"|"db"|"queue"|"cache", "metric": "optional", "highlight": boolean }
   - "edges": 2 to 3 objects connecting node IDs: { "from": "n1", "to": "n2", "label": "Protocol" }
   - "codeSnippet": 1-line clean code/payload example
2. If templateId === "kinetic-data-chart":
   - "chartType": "bar" or "line"
   - "unit": "%" or "B" or "M" or "$" or "ms"
   - "sourceLabel": short attribution line
   - "chartData": 4 to 6 items: { "label": "2022", "value": 42, "displayValue": "42M", "delta": "+34%", "highlight": boolean }
   - "callout": optional 1-line takeaway
3. If templateId === "story-timeline":
   - "year": dramatic focal year string (e.g. "1889")
   - "eraLabel": short uppercase era tag
   - "milestones": 3 items: { "year": "1887", "title": "Short Title", "detail": "Concise 1-line fact", "highlight": boolean }
4. If templateId === "viral-hook-reel":
   - "kineticWords": 4 to 6 punchy UPPERCASE words for rapid kinetic slams
   - "highlightWords": 1 to 2 words from kineticWords to emphasize in accent pill
   - "statPills": 2 items: { "label": "Metric Name", "value": "Value" }
5. If templateId === "versus-battle":
   - "leftSide": { "name": "Option A", "tag": "Short tagline", "score": "92", "pros": ["Pro 1", "Pro 2"] }
   - "rightSide": { "name": "Option B", "tag": "Short tagline", "score": "88", "pros": ["Pro 1", "Pro 2"] }
   - "metrics": 3 items: { "label": "Speed", "leftValue": 78, "rightValue": 94, "leftDisplay": "120ms", "rightDisplay": "45ms", "winner": "left"|"right"|"tie" }
   - "verdict": punchy 1-line verdict on the final scene
6. If templateId === "product-launch":
   - "uiMockup": { "windowTitle": "App · Workspace", "urlBar": "app.domain.com", "heroMetric": "10× Faster", "heroMetricLabel": "SHORT LABEL", "features": [3 items: { "title": "Feature", "desc": "Short benefit", "tag": "Badge" }], "ctaLabel": "Try Free →" }

Make every scene genuinely visual, factual, dynamic, and memorable.`;

function buildUserPrompt(req: GenerateRequest): string {
  const parts = [`Create a complete Kine Director-JSON storyboard for:\n"${req.prompt}"`];
  if (req.templateId) {
    parts.push(`Locked templateId: "${req.templateId}" (populate its exact template-specific fields in every scene).`);
  }
  if (req.themeId) {
    parts.push(`Locked themeId: "${req.themeId}".`);
  }
  if (req.aspectRatio) {
    parts.push(`Locked aspectRatio: "${req.aspectRatio}".`);
  }
  if (req.pacing) {
    parts.push(`Locked pacing: "${req.pacing}".`);
  }
  parts.push('Generate 3 distinct, escalating scenes with accurate facts, specific numbers, and tight copy.');
  return parts.join('\n');
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('Model response did not contain valid JSON');
  }
}

async function callGemini(apiKey: string, model: string, userPrompt: string): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: DIRECTOR_SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.55,
          maxOutputTokens: 6144,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Gemini HTTP ${res.status}: ${errBody.slice(0, 220)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    if (!text.trim()) {
      throw new Error('Gemini returned empty text');
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

async function callGroq(apiKey: string, model: string, userPrompt: string): Promise<string> {
  const endpoint = 'https://api.groq.com/openai/v1/chat/completions';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.55,
        max_tokens: 6144,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: DIRECTOR_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Groq HTTP ${res.status}: ${errBody.slice(0, 220)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? '';
    if (!text.trim()) {
      throw new Error('Groq returned empty content');
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

function buildFallbackChain(config: ServerConfig): Array<{ provider: LlmProvider; model: string }> {
  const geminiModels = Array.from(
    new Set([
      config.geminiModel,
      'gemini-3.5-flash-lite',
      'gemini-3.8-flash',
      'gemini-2.5-flash',
    ].filter(Boolean))
  );

  const groqModels = Array.from(
    new Set([
      config.groqModel,
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
      'llama-3.3-70b-versatile',
    ].filter(Boolean))
  );

  const geminiEntries = config.geminiApiKey
    ? geminiModels.map((model) => ({ provider: 'gemini' as const, model }))
    : [];

  const groqEntries = config.groqApiKey
    ? groqModels.map((model) => ({ provider: 'groq' as const, model }))
    : [];

  return config.primaryLlmProvider === 'groq'
    ? [...groqEntries, ...geminiEntries]
    : [...geminiEntries, ...groqEntries];
}

function ensureTemplateRichness(storyboard: KineStoryboard): KineStoryboard {
  const templateId: TemplateId = storyboard.templateId;
  const scenes = storyboard.scenes.map((scene, idx) => {
    if (
      templateId === 'animated-scene' &&
      (!scene.motionStage || !scene.motionStage.elements || scene.motionStage.elements.length === 0)
    ) {
      return {
        ...scene,
        motionStage: {
          backdropFrom: '#0C1424',
          backdropTo: '#16253F',
          accentGlowColor: '#38BDF8',
          caption: scene.headline,
          elements: [
            { id: `ring-${idx}`, type: 'circle' as const, cx: 500, cy: 270, r: 155, fill: 'none', stroke: '#38BDF8', strokeWidth: 2, strokeDasharray: '8 8', anim: 'spin' as const, delaySec: 0, speed: 0.45, amplitude: 18, originX: 500, originY: 270 },
            { id: `wave-${idx}`, type: 'circle' as const, cx: 500, cy: 270, r: 65, fill: 'none', stroke: '#F97316', strokeWidth: 3, glow: true, anim: 'radiate' as const, delaySec: 0, speed: 1.1, amplitude: 140 },
            { id: `core-${idx}`, type: 'circle' as const, cx: 500, cy: 270, r: 54, fill: '#F97316', glow: true, anim: 'pulse' as const, delaySec: 0, speed: 1.8, amplitude: 14 },
            { id: `orb-${idx}`, type: 'circle' as const, cx: 500, cy: 270, r: 12, fill: '#38BDF8', glow: true, anim: 'orbit' as const, delaySec: 0, speed: 1.5, amplitude: 18, originX: 500, originY: 270, orbitRadius: 155 },
            { id: `lbl-${idx}`, type: 'text' as const, x: 500, y: 480, text: scene.headline.toUpperCase().slice(0, 34), fill: '#E2E8F0', fontSize: 17, fontWeight: 600, textAnchor: 'middle' as const, anim: 'fade-in' as const, delaySec: 0.2, speed: 1, amplitude: 12 },
          ],
        },
      };
    }
    if (templateId === 'system-explainer' && (!scene.nodes || scene.nodes.length === 0)) {
      return {
        ...scene,
        nodes: [
          { id: `n${idx}-1`, label: 'Client', sublabel: 'Request', kind: 'client' as const },
          { id: `n${idx}-2`, label: 'Core Engine', sublabel: scene.badge || 'Process', kind: 'service' as const, highlight: true },
          { id: `n${idx}-3`, label: 'Storage', sublabel: 'Commit', kind: 'db' as const },
        ],
        edges: [
          { from: `n${idx}-1`, to: `n${idx}-2`, label: 'HTTPS' },
          { from: `n${idx}-2`, to: `n${idx}-3`, label: 'Write' },
        ],
      };
    }
    if (templateId === 'kinetic-data-chart' && (!scene.chartData || scene.chartData.length === 0)) {
      return {
        ...scene,
        chartType: scene.chartType || ('bar' as const),
        chartData: [
          { label: 'Phase 1', value: 28, displayValue: '28' },
          { label: 'Phase 2', value: 54, displayValue: '54', delta: '+93%' },
          { label: 'Phase 3', value: 89, displayValue: '89', delta: '+65%', highlight: true },
        ],
      };
    }
    if (templateId === 'story-timeline' && (!scene.milestones || scene.milestones.length === 0)) {
      return {
        ...scene,
        year: scene.year || `${2020 + idx * 2}`,
        milestones: [
          { year: `Step ${idx + 1}A`, title: scene.headline, detail: scene.subheadline || 'Key inflection point.', highlight: true },
          { year: `Step ${idx + 1}B`, title: 'Momentum Builds', detail: 'Adoption scales rapidly across markets.' },
        ],
      };
    }
    if (templateId === 'viral-hook-reel' && (!scene.kineticWords || scene.kineticWords.length === 0)) {
      const words = scene.headline
        .toUpperCase()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6);
      return {
        ...scene,
        kineticWords: words.length ? words : ['WATCH', 'THIS', 'BREAKDOWN'],
        highlightWords: words.length ? [words[words.length - 1]] : ['BREAKDOWN'],
        statPills: scene.statPills?.length
          ? scene.statPills
          : [
              { label: 'Framerate', value: '60 FPS' },
              { label: 'Cost', value: '$0 GPU' },
            ],
      };
    }
    if (templateId === 'versus-battle' && (!scene.leftSide || !scene.rightSide)) {
      return {
        ...scene,
        leftSide: scene.leftSide || { name: 'Option A', tag: 'Established', score: '88', pros: ['Mature ecosystem'] },
        rightSide: scene.rightSide || { name: 'Option B', tag: 'Challenger', score: '93', pros: ['Modern efficiency'] },
        metrics: scene.metrics?.length
          ? scene.metrics
          : [
              { label: 'Performance', leftValue: 80, rightValue: 94, leftDisplay: '80', rightDisplay: '94', winner: 'right' as const },
              { label: 'Adoption', leftValue: 92, rightValue: 76, leftDisplay: '92', rightDisplay: '76', winner: 'left' as const },
            ],
      };
    }
    if (templateId === 'product-launch' && !scene.uiMockup) {
      return {
        ...scene,
        uiMockup: {
          windowTitle: storyboard.title,
          urlBar: 'kine.app/studio',
          heroMetric: scene.accentMetric || '60 FPS',
          heroMetricLabel: scene.accentMetricLabel || 'STUDIO GRADE',
          features: [
            { title: scene.headline, desc: scene.subheadline || 'Crafted for speed and clarity.', tag: 'Live' },
          ],
          ctaLabel: 'Open Studio →',
        },
      };
    }
    return scene;
  });

  return { ...storyboard, scenes };
}

export async function generateStoryboardWithFailover(
  req: GenerateRequest,
  config: ServerConfig
): Promise<GenerationResult> {
  const chain = buildFallbackChain(config);
  if (chain.length === 0) {
    throw new Error('No LLM API keys configured. Set GEMINI_API_KEY and/or GROQ_API_KEY in .env.');
  }

  const userPrompt = buildUserPrompt(req);
  const attempts: GenerationMeta['attempts'] = [];
  const startedAt = Date.now();

  for (let i = 0; i < chain.length; i++) {
    const target = chain[i];
    try {
      const rawText =
        target.provider === 'gemini'
          ? await callGemini(config.geminiApiKey, target.model, userPrompt)
          : await callGroq(config.groqApiKey, target.model, userPrompt);

      const parsedJson = extractJsonObject(rawText);
      const normalized = normalizeStoryboard(parsedJson, {
        templateId: req.templateId,
        themeId: req.themeId,
        aspectRatio: req.aspectRatio,
        pacing: req.pacing,
      });
      const enriched = ensureTemplateRichness(normalized);

      attempts.push({ provider: target.provider, model: target.model, ok: true });
      return {
        storyboard: enriched,
        meta: {
          provider: target.provider,
          model: target.model,
          latencyMs: Date.now() - startedAt,
          failoverUsed: i > 0,
          attempts,
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      attempts.push({
        provider: target.provider,
        model: target.model,
        ok: false,
        error: message,
      });
    }
  }

  const summary = attempts.map((a) => `${a.provider}/${a.model}: ${a.error}`).join(' | ');
  throw new Error(`All LLM providers failed (${summary})`);
}
