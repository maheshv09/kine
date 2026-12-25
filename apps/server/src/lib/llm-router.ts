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

const DIRECTOR_SYSTEM_PROMPT = `You are Kine's Executive 3D Animation & Documentary Director (inspired by Pixar shorts, @animate.cloud 3D Reels, @eliotroom clay stories, and Netflix Explained). Convert any user prompt into a broadcast-grade 60fps Director-JSON storyboard.

Return ONLY raw JSON (no markdown fences, no commentary) matching this exact structure:
{
  "id": "short-slug-id",
  "title": "Punchy Editorial Title (max 60 chars)",
  "subtitle": "Crisp 1-line subtitle (max 90 chars)",
  "templateId": "three-3d-animation" | "cinematic-explainer" | "system-explainer" | "kinetic-data-chart" | "story-timeline" | "viral-hook-reel" | "versus-battle" | "product-launch" | "animated-scene",
  "themeId": "warm-cream" | "swiss-paper" | "midnight-chalk" | "obsidian-studio",
  "aspectRatio": "16:9" | "9:16" | "1:1",
  "fps": 60,
  "pacing": "balanced" | "cinematic" | "snappy",
  "showGrid": true,
  "showGrain": true,
  "sfxEnabled": true,
  "musicMood": "cinematic" | "calm" | "upbeat" | "dramatic" | "none",
  "voiceName": "Kore" | "Charon" | "Puck" | "Aoede" | "Fenrir",
  "brandTag": "kine.",
  "scenes": [ ...3 to 4 distinct escalating scenes... ]
}

TEMPLATE SELECTION RULES (if user did not lock templateId):
- DEFAULT TO "cinematic-explainer" FOR ALMOST ALL EDUCATIONAL, SCIENCE, ANATOMY, BIOLOGY, NATURE, TRAVEL, HISTORY, SPORTS, CULTURE & EXPLAINER PROMPTS! Every scene in "cinematic-explainer" renders bespoke FLUX.1-schnell 3D Pixar/Octane cinema visuals + verified HD imagery with 60fps 3D spatial depth-parallax, sweeping volumetric light, dynamic multi-shot cuts, and synced neural voiceover!
- Use "three-3d-animation" ONLY when the prompt is an everyday character skit / social street story / person coding at a desk (e.g. "If someone waves at you on the sidewalk...", "A developer coding at 2 AM").
- Use "versus-battle" ONLY for explicit "X vs Y" benchmark comparisons (e.g. "React vs Vue").
- Use "kinetic-data-chart" ONLY when the user explicitly asks for bar/line financial charts.
- Use "system-explainer" ONLY for software microservice topology diagrams (e.g. "Kafka architecture").
- Use "product-launch" ONLY for SaaS landing UI mockups.

EACH SCENE MUST INCLUDE:
- "id": "s1", "s2", "s3", "s4"...
- "durationSec": number between 4.8 and 6.5
- "badge": short concrete uppercase chapter eyebrow naming the ACTUAL subject of that scene (e.g. "01 · THE BRAIN", "02 · HEART & LUNGS", "03 · SKELETAL FRAME", "04 · DIGESTIVE SYSTEM" — NEVER vague poetic labels like "THE ALCHEMY"!)
- "headline": sharp, concrete cinematic headline naming the real subject (3–7 words max)
- "subheadline": crisp 1-sentence factual insight (max 110 chars)
- "voiceoverScript": PURE spoken story/narration sentences ONLY (12–18 words max). NEVER include stage directions, NEVER write "Narrator:" or "Read aloud:", NEVER wrap in quotes!
- "accentMetric": bold concrete stat or year (e.g. "86B Neurons", "100,000 Beats/Day", "206 Bones", "1732 AD")
- "accentMetricLabel": short uppercase label (e.g. "NEURAL NETWORK", "CARDIAC OUTPUT", "SKELETON")
- "visualPrompt": CRITICAL! Write a richly detailed, concrete 1-sentence 3D Pixar / Unreal Engine 5 / Kurzgesagt cinema render prompt depicting the EXACT unique subject of THIS scene so every scene generates a distinct, jaw-dropping 3D visual (e.g. "Stylized 3D Pixar and Kurzgesagt anatomical cinema render of a glowing human heart and branching lungs inside a translucent glass torso, dramatic bioluminescent rim lighting, octane 3D render, ultra sharp, no text, no watermark"). NEVER repeat the same subject across scenes!
- "visualQuery": concrete 3–4 word literal encyclopedic search query for the EXACT subject of THIS scene (e.g. "Human brain anatomy", "Human heart and lungs", "Human skeleton bones", "Human digestive system stomach", "Shaniwar Wada Fort Pune", "Aga Khan Palace Pune"). Every scene MUST have a DIFFERENT visualQuery!
- "bRollQueries": 1–2 distinct secondary 3–4 word visual queries showing a second angle/detail of THIS scene's subject (e.g. ["Neuron synapse illustration"], ["Red blood cells artery"]).

TEMPLATE-SPECIFIC VISUAL DATA (REQUIRED IN EVERY SCENE):

0A. If templateId === "cinematic-explainer" (DEFAULT FLAGSHIP GENAI 3D PIXAR/OCTANE RENDERS + 3D DEPTH PARALLAX + VERIFIED HD B-ROLL):
   Include in EVERY scene:
   - "visualPrompt": vivid 25–40 word 3D Pixar / Unreal Engine 5 / Kurzgesagt octane 3D render description of THIS scene's exact subject (always end with "dramatic volumetric studio lighting, octane 3D render, ultra detailed, no text, no letters")
   - "visualQuery": concrete 3–4 word literal subject query (unique per scene!)
   - "bRollQueries": 1–2 additional unique concrete queries for multi-shot B-roll cuts
   - "highlightKeyword": 1 bold keyword from "headline"
   - "cameraMotion": vary across scenes: "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "drift-up"
   - "atmosphere": match the scene mood: "bokeh" | "sunbeams" | "embers" | "rain" | "snow" | "none"
   - "moodColor": distinct luminous hex per scene matching the visual palette (e.g. "#F59E0B" amber neural, "#EF4444" arterial crimson, "#38BDF8" oxygen cyan, "#10B981" emerald, "#8B5CF6" violet)

0B. If templateId === "three-3d-animation" (LIVE THREE.JS 3D CHARACTER WORLD):
   Include "threeStage" in EVERY scene:
   - "preset": "city-sidewalk" | "cozy-desk-room" | "heritage-fort-palace" | "nature-valley" | "anatomy-holo-stage" | "science-reactor-lab" | "cricket-stadium" | "space-cosmos" | "studio-stage"
     (Use "anatomy-holo-stage" for human body, organs, brain, heart, skeleton, DNA, medicine, biology!)
   - "landmarkKind": "fort-gate" | "mountain-fort" | "palace-arches" | "temple-gopuram" | "iron-tower" | "modern-skyline"
   - "timeOfDay": "daylight" | "golden-hour" | "warm-indoor" | "monsoon-overcast" | "night-neon"
   - "cameraShot": "over-shoulder" | "side-profile-close" | "wide-establishing" | "hero-orbit" | "dolly-in" | "low-angle-epic"
   - "weather": "clear" | "sunbeams" | "rain" | "snow" | "embers"
   - "accentColor": hex color
   - "propLabel": short 1–3 word screen/hologram label
   - "characters": 1 to 3 objects with "id", "action" ("walk"|"wave"|"type-at-desk"|"explain-gesture"|"point-at-landmark"|"look-around"|"celebrate"|"bat-swing"), "expression", "shirtColor", "pantsColor", "skinTone", "hairStyle", "hairColor"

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
7. If templateId === "animated-scene":
   - "motionStage": { "backdropFrom": "#0C1424", "backdropTo": "#16253F", "accentGlowColor": "#38BDF8", "caption": "...", "elements": [12..16 clean vector shapes using "anim": "spin"|"orbit"|"flow-along"|"pulse"|"radiate"|"slide-y"|"float"|"fade-in"] }

Write compelling, vivid, broadcast-ready scripts and pick crisp, real, iconic visualQuery terms so every single scene looks like a real documentary!`;

function buildUserPrompt(req: GenerateRequest): string {
  const format = req.videoFormat || 'reel';
  const parts = [`Create a complete Kine Director-JSON storyboard for:\n"${req.prompt}"`];
  if (req.templateId) {
    parts.push(`Locked templateId: "${req.templateId}" (populate its exact template-specific fields in every scene).`);
  }
  if (req.themeId) {
    parts.push(`Locked themeId: "${req.themeId}".`);
  }
  if (req.aspectRatio) {
    parts.push(`Locked aspectRatio: "${req.aspectRatio}".`);
  } else {
    parts.push(`Default aspectRatio: "${format === 'long-form' ? '16:9' : '9:16'}".`);
  }
  if (req.pacing) {
    parts.push(`Locked pacing: "${req.pacing}".`);
  }

  if (format === 'long-form') {
    parts.push(
      'VIDEO FORMAT: LONG-FORM YOUTUBE DOCUMENTARY ("videoFormat": "long-form"). Generate 7 rich, escalating chapters (total ~75–95 seconds): 1) Dramatic Hook, 2) Context / Origin, 3) Core Mechanism Part 1, 4) Core Mechanism Part 2, 5) Real-World Case / Example, 6) Key Numbers / Impact, 7) Future Outlook & Memorable Closing. Write engaging 16–22 word documentary narration per chapter with distinct visualQuery & bRollQueries on every chapter!'
    );
  } else {
    parts.push(
      'VIDEO FORMAT: SHORT / REEL ("videoFormat": "reel"). Generate 3 to 4 snappy, high-retention scenes (total ~25–35 seconds) with tight 11–16 word punchy narration per scene, vivid facts, and crisp visualQuery + bRollQueries.'
    );
  }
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
    if (templateId === 'three-3d-animation' && !scene.threeStage) {
      return {
        ...scene,
        threeStage: {
          captionStyle: 'viral-reel' as const,
          accentColor: scene.moodColor || '#6D5EF6',
        },
      };
    }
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
      const format = req.videoFormat || 'reel';
      const normalized = normalizeStoryboard(parsedJson, {
        templateId: req.templateId,
        videoFormat: format,
        themeId: req.themeId,
        aspectRatio: req.aspectRatio ?? (format === 'long-form' ? '16:9' : '9:16'),
        pacing: req.pacing,
        voiceName: req.voiceName,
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
