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
- DEFAULT TO "cinematic-explainer" (HYBRID PIXAR-3D CGI + REAL-WORLD PLACES + WEBGL 2.5D DEPTH-PARALLAX ENGINE) FOR ALMOST ALL PROMPTS!
  * For real-world landmarks, tourist spots, temples, forts, and real people (e.g. "Shaniwar Wada", "Sinhagad Fort", "Dagdusheth Halwai Ganpati Temple", "Aga Khan Palace", "Virat Kohli"), set "visualMode": "real-place" AND write exact landmark "visualQuery" (for authentic verified Beat 1 photography) PLUS a vivid Pixar-3D "visualPrompt" (for stylized animated Beat 2 hybrid cut!).
  * For ALL animated stories, characters (e.g. Tung Tung Sahur / Pixar stories), science, evaporation, human body, reproduction, history tales, and concepts, set "visualMode": "genai-3d" AND write a richly detailed Blender Cycles / Pixar 3D CGI "visualPrompt" (like a Pixar animated movie still with warm lighting, rich materials, expressive 3D characters, and zero text!).
- Use "versus-battle" WHENEVER the prompt compares two options ("X vs Y", "Compare A vs B", "Age 23 vs Age 33", "Service IT vs Product Startup")!
- Use "kinetic-data-chart" WHENEVER the prompt focuses on financial compounding, SIP returns, statistics, numbers, growth curves, or benchmarks!
- Use "system-explainer" ONLY for software microservice topology diagrams.
- Use "product-launch" ONLY for SaaS UI mockups.

EACH SCENE MUST INCLUDE:
- "id": "s1", "s2", "s3", "s4"...
- "durationSec": number between 4.8 and 6.5
- "badge": short concrete uppercase chapter eyebrow naming the ACTUAL subject (e.g. "01 · SHANIWAR WADA", "02 · SINHAGAD FORT", "03 · DAGDUSHETH TEMPLE", "01 · SOLAR HEATING")
- "headline": sharp cinematic headline (3–7 words max)
- "subheadline": crisp 1-sentence insight (max 110 chars)
- "voiceoverScript": PURE spoken narration sentences ONLY (13–20 words). NEVER include stage directions, NEVER write "Narrator:" or "Read aloud:", NEVER wrap in quotes! If the scene headline features a Bhagavad Gita shloka or famous quote (e.g. "Karmanye Vadhikaraste"), ALWAYS include that exact shloka/quote naturally at the start of "voiceoverScript" followed by its crisp modern meaning so the narrator actually reads it aloud!
- "accentMetric": bold concrete stat or year (e.g. "CH 2 · V 47", "1732 AD", "1,312 m", "86B Neurons")
- "accentMetricLabel": short uppercase label
- "visualMode": "real-place" | "genai-3d"
- "visualPrompt": CRITICAL! Write a richly detailed 28–45 word Pixar / Blender Cycles 3D CGI movie-still description of THIS scene's exact subject, environment, lighting, and character expression (always end with "3D Pixar Blender Cycles CGI animation still, warm volumetric lighting, shallow depth of field, ultra detailed, no text, no watermark").
- "visualQuery": concrete 3–4 word scenic/iconic Wikipedia/Wikimedia photography query. For real landmarks/people use exact names ("Shaniwar Wada Pune", "Sinhagad Fort Pune", "Dagdusheth Halwai Ganpati Temple"). For philosophical, corporate burnout, Bhagavad Gita, or mindset reels, NEVER write "Bhagavad Gita" or "ancient manuscript" (which pulls torn old paper!)—instead write evocative cinematic scenes like "Golden sunrise Himalayas mountains", "Varanasi ghats sunrise golden light", "Software developer laptop office night", "Modern city skyline sunset", "Calm mountain lake reflection"!
- "bRollQueries": 1 additional exact Wikimedia query for a second angle.
- "highlightKeyword": 1 bold keyword from "headline"
- "cameraMotion": vary across scenes: "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "drift-up"
- "atmosphere": match scene mood: "sunbeams" | "bokeh" | "embers" | "rain" | "snow" | "none"
- "moodColor": distinct luminous hex per scene

TEMPLATE-SPECIFIC VISUAL DATA (REQUIRED IN EVERY SCENE):

0A. If templateId === "cinematic-explainer" (DEFAULT FLAGSHIP HYBRID PIXAR-3D CGI + REAL-WORLD PLACES + WEBGL 2.5D PARALLAX):
   Include in EVERY scene:
   - "visualMode": "real-place" (for real famous monuments, tourist spots, temples, forts, real cities, real people like Sinhagad Fort, Shaniwar Wada, Dagdusheth Halwai Ganpati Temple, Aga Khan Palace, Virat Kohli) OR "genai-3d" (for Pixar-3D animated stories, characters like Tung Tung Sahur, evaporation, human body, reproduction, nuclear reactors, space, sci-fi, concepts!)
   - "visualPrompt": vivid 28–45 word Pixar / Blender Cycles 3D CGI animated movie-still description of THIS scene (always end with "3D Pixar Blender Cycles CGI animation still, warm volumetric lighting, shallow depth of field, ultra detailed, no text, no watermark")
   - "visualQuery": exact concrete 3–4 word Wikipedia/Wikimedia entity name (e.g. "Shaniwar Wada Pune", "Sinhagad Fort Pune", "Dagdusheth Halwai Ganpati Temple", "Aga Khan Palace Pune", "India national cricket team", "Suryakumar Yadav", "Jasprit Bumrah", "Hardik Pandya", "Narendra Modi Stadium Ahmedabad"). NEVER write generic queries like "Cricket bat and ball stadium" or "Cricket World Cup trophy"! For sports/team topics, ALWAYS name the specific team, players, captain, and iconic stadiums!
   - "bRollQueries": 1 additional exact angle query
   - "highlightKeyword": 1 bold word from "headline"
   - "cameraMotion": vary across scenes: "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "drift-up"
   - "atmosphere": "sunbeams" | "bokeh" | "embers" | "rain" | "snow" | "none"
   - "moodColor": distinct luminous hex per scene

0B. If templateId === "three-3d-animation" (ONLY WHEN EXPLICITLY LOCKED BY USER):
   Populate "vfxStage": { "environment": "ocean-water"|"alpine-terrain"|"bio-microscopic"|"cosmos-nebula"|"dark-studio-grid"|"golden-courtyard", "vfx": "rising-vapor"|"solar-rays"|"rain-storm"|"snow-blizzard"|"flowing-stream"|"neural-sparks"|"shockwave-rings"|"none", "actors": [ { "id": "a1", "kind": "sun-star"|"volumetric-cloud"|"h2o-molecule"|"molecule-cluster"|"atom-bohr"|"organic-cell"|"cell-mitosis"|"micro-swimmers"|"dna-helix"|"brain-3d"|"heart-lungs-3d"|"skeleton-3d"|"stomach-digestive-3d"|"red-blood-cells"|"human-holo-body"|"reactor-core"|"turbine-rotor"|"black-hole", "label": "SHORT PIN", "position": [0, 1.4, -1.85], "scale": 1.15 } ] }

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

/** Fast 600ms Live Wikipedia Factual Grounding for recent/real-world events (e.g. 2026 T20 World Cup, IPL, landmarks, biographies) */
async function fetchLiveTopicContext(prompt: string): Promise<string> {
  const cleaned = prompt
    .replace(/\b(create|make|generate|explain|video|reel|short|in detail|about|on|the|a|an|of)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 4) return '';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const sr = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleaned)}&srlimit=2&format=json`,
      { headers: { 'User-Agent': 'KineMotionStudio/1.0' }, signal: controller.signal }
    );
    if (!sr.ok) return '';
    const sd = (await sr.json()) as { query?: { search?: Array<{ title?: string }> } };
    const titles = (sd.query?.search || []).map((x) => x.title).filter(Boolean) as string[];
    if (titles.length === 0) return '';

    const extracts = await Promise.all(
      titles.slice(0, 2).map(async (title) => {
        const res = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&exchars=1200&titles=${encodeURIComponent(title)}&format=json`,
          { headers: { 'User-Agent': 'KineMotionStudio/1.0' }, signal: controller.signal }
        );
        if (!res.ok) return '';
        const d = (await res.json()) as {
          query?: { pages?: Record<string, { title?: string; extract?: string }> };
        };
        const page = Object.values(d.query?.pages || {})[0];
        return page?.extract ? `[${page.title}]: ${page.extract.slice(0, 1100)}` : '';
      })
    );
    return extracts.filter(Boolean).join('\n');
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function buildUserPrompt(req: GenerateRequest, liveContext = ''): string {
  const format = req.videoFormat || 'reel';
  const parts = [`Create a complete Kine Director-JSON storyboard for:\n"${req.prompt}"`];
  if (liveContext) {
    parts.push(
      `LIVE VERIFIED FACTUAL BRIEFING (use these exact real-world facts, dates, hosts, players, venues, and specific outcomes—do NOT produce generic filler!):\n${liveContext}`
    );
  }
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

  const liveContext = await fetchLiveTopicContext(req.prompt);
  const userPrompt = buildUserPrompt(req, liveContext);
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
