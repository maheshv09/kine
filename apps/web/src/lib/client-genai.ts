import type { AspectRatio, KineScene, KineStoryboard } from '@kine/shared';

const REAL_WORLD_NAMED_SUBJECT_RE =
  /\b(shaniwar wada|sinhagad|aga khan palace|dagdusheth|taj mahal|red fort|qutub minar|india gate|gateway of india|hawa mahal|mysore palace|golden temple|charminar|konark|ajanta|ellora|eiffel tower|colosseum|statue of liberty|machu picchu|virat kohli|sachin tendulkar|ms dhoni|rohit sharma|narendra modi|shah rukh khan|elon musk|albert einstein)\b/i;

/** Returns true when a scene depicts a real famous landmark/tourist place or real celebrity where authentic photography should lead Beat 1 */
export function prefersAuthenticPhoto(scene: KineScene, storyboardTitle: string): boolean {
  if (scene.visualMode === 'real-place') return true;
  if (scene.visualMode === 'genai-3d') return false;
  const combined = `${storyboardTitle} ${scene.headline} ${scene.visualQuery || ''}`;
  if (REAL_WORLD_NAMED_SUBJECT_RE.test(combined)) return true;
  if (
    /\b(tourist places?|travel guide|things to do in|visit in)\b/i.test(storyboardTitle) &&
    /\b(fort|palace|temple|beach|museum|park|monument|church|mosque|lake|market)\b/i.test(combined)
  ) {
    return true;
  }
  return false;
}

function getTargetDimensions(aspectRatio: AspectRatio): { width: number; height: number } {
  switch (aspectRatio) {
    case '9:16':
      return { width: 576, height: 1024 };
    case '1:1':
      return { width: 768, height: 768 };
    case '16:9':
    default:
      return { width: 1024, height: 576 };
  }
}

export function buildPixar3DPrompt(scene: KineScene, storyboardTitle: string): string {
  const base =
    scene.visualPrompt?.trim() ||
    `${scene.headline}. ${scene.subheadline || ''}`.trim() ||
    storyboardTitle;

  const hasStyle = /\b(pixar|blender|cycles|octane|unreal|cgi)\b/i.test(base);
  const styleSuffix = hasStyle
    ? 'warm cinematic global illumination, soft rim lighting, shallow depth of field, rich PBR textures, ultra detailed 3D animated movie still, no text, no watermark'
    : '3D Pixar and Blender Cycles CGI animated movie still, expressive stylized 3D world with rich tactile textures, warm volumetric studio lighting, shallow depth of field, ultra sharp, no text, no letters, no watermark';

  return `${base}, ${styleSuffix}`;
}

async function callGradioFluxSpace(
  spaceBaseUrl: string,
  prompt: string,
  width: number,
  height: number,
  hasGuidanceParam: boolean,
  signal?: AbortSignal
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const seed = Math.floor(Math.random() * 2147483640);
    const data = hasGuidanceParam
      ? [prompt, seed, true, width, height, 3.5, 4]
      : [prompt, seed, true, width, height, 4];

    const callRes = await fetch(`${spaceBaseUrl}/gradio_api/call/infer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
      signal: controller.signal,
    });
    if (!callRes.ok) return null;
    const callJson = (await callRes.json()) as { event_id?: string };
    if (!callJson.event_id) return null;

    const sseRes = await fetch(
      `${spaceBaseUrl}/gradio_api/call/infer/${encodeURIComponent(callJson.event_id)}`,
      { signal: controller.signal }
    );
    if (!sseRes.ok) return null;
    const sseText = await sseRes.text();
    const urlMatch = sseText.match(/"url":\s*"([^"]+)"/);
    if (!urlMatch?.[1]) return null;

    const imgRes = await fetch(urlMatch[1], { signal: controller.signal });
    if (!imgRes.ok) return null;
    const blob = await imgRes.blob();
    if (blob.size < 4000) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}

async function callPollinationsFlux(
  prompt: string,
  width: number,
  height: number,
  signal?: AbortSignal
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const seed = Math.floor(Math.random() * 999999);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return null;
    const blob = await res.blob();
    if (blob.size < 5000) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Generates one bespoke 3D Pixar/Octane scene render directly from the user's browser IP at ₹0 cost,
 * failing over automatically across Cloudflare Flux-1-Schnell -> MultimodalArt Flux -> Pollinations Flux.
 */
export async function generateClient3DSceneImage(
  prompt: string,
  aspectRatio: AspectRatio,
  preferClusterIndex = 0,
  signal?: AbortSignal
): Promise<string | null> {
  const { width, height } = getTargetDimensions(aspectRatio);

  const providers: Array<() => Promise<string | null>> =
    preferClusterIndex % 2 === 0
      ? [
          () =>
            callGradioFluxSpace(
              'https://evalstate-flux1-schnell.hf.space',
              prompt,
              width,
              height,
              false,
              signal
            ),
          () =>
            callGradioFluxSpace(
              'https://multimodalart-flux-1-merged.hf.space',
              prompt,
              width,
              height,
              true,
              signal
            ),
          () => callPollinationsFlux(prompt, width, height, signal),
        ]
      : [
          () =>
            callGradioFluxSpace(
              'https://multimodalart-flux-1-merged.hf.space',
              prompt,
              width,
              height,
              true,
              signal
            ),
          () =>
            callGradioFluxSpace(
              'https://evalstate-flux1-schnell.hf.space',
              prompt,
              width,
              height,
              false,
              signal
            ),
          () => callPollinationsFlux(prompt, width, height, signal),
        ];

  for (const run of providers) {
    if (signal?.aborted) return null;
    const blobUrl = await run();
    if (blobUrl) return blobUrl;
  }
  return null;
}

/**
 * Hybrid Pixar-3D + Real-Place Browser-Edge Enhancer:
 * - For 'genai-3d' scenes (stories, characters, science, evaporation, anatomy, Tung Tung Sahur style):
 *   generates bespoke Pixar/Blender-Cycles 3D CGI as Shot 1!
 * - For 'real-place' scenes (Sinhagad Fort, Shaniwar Wada, Dagdusheth Temple, Aga Khan Palace):
 *   keeps the authentic verified Wikimedia landmark photo as Shot 1 AND appends a stylized Pixar-3D render as Shot 2 (true Hybrid)!
 */
export async function enhanceStoryboardWithClientGenAi(
  storyboard: KineStoryboard,
  options: {
    forceAllScenes?: boolean;
    signal?: AbortSignal;
    onSceneEnhanced: (
      sceneId: string,
      blobUrl: string,
      asSecondaryHybridShot: boolean,
      completedCount: number,
      totalTarget: number
    ) => void;
  }
): Promise<void> {
  if (storyboard.templateId !== 'cinematic-explainer') return;

  const targets = storyboard.scenes;
  if (targets.length === 0) return;

  let completed = 0;

  // Run cleanly staggered (1 scene at a time or fast pair on Flux clusters) so free endpoints never trip burst 402!
  for (let i = 0; i < targets.length; i++) {
    if (options.signal?.aborted) return;
    const scene = targets[i];
    const isRealPlace = !options.forceAllScenes && prefersAuthenticPhoto(scene, storyboard.title);
    const prompt = buildPixar3DPrompt(scene, storyboard.title);
    const blobUrl = await generateClient3DSceneImage(
      prompt,
      storyboard.aspectRatio,
      i,
      options.signal
    );
    if (blobUrl && !options.signal?.aborted) {
      completed++;
      options.onSceneEnhanced(scene.id, blobUrl, isRealPlace, completed, targets.length);
    }
  }
}
