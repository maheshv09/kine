import React, { useEffect, useRef, useState } from 'react';
import { canRenderMediaOnWeb, renderMediaOnWeb, type CanRenderMediaOnWebResult } from '@remotion/web-renderer';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Film,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getDimensions,
  getSceneTimings,
  type KineStoryboard,
  type PlanTier,
} from '@kine/shared';
import { KineComposition, type KineCompositionProps } from '../remotion/KineComposition';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  storyboard: KineStoryboard;
  voiceoverUrl: string | null;
  masterAudioUrl?: string | null;
  passTier: PlanTier | null;
  onRequestUpgrade: (neededPlan: PlanTier) => void;
}

type QualityTier = '720p' | '1080p';

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  storyboard,
  voiceoverUrl,
  masterAudioUrl = null,
  passTier,
  onRequestUpgrade,
}) => {
  const dims = getDimensions(storyboard.aspectRatio);
  const { totalFrames, totalDurationSec } = getSceneTimings(storyboard);
  const isLongForm =
    storyboard.videoFormat === 'long-form' ||
    storyboard.scenes.length > 4 ||
    totalDurationSec > 48;
  const requiredPlan: PlanTier = isLongForm ? 'pro' : 'reel';
  const hasStudioPass =
    passTier === 'pro' || (passTier === 'reel' && !isLongForm);

  const [quality, setQuality] = useState<QualityTier>(hasStudioPass ? '1080p' : '720p');
  const [capability, setCapability] = useState<CanRenderMediaOnWebResult | null>(null);
  const [checkingCap, setCheckingCap] = useState(false);

  const [rendering, setRendering] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [encodedFrames, setEncodedFrames] = useState(0);
  const [etaSec, setEtaSec] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [fileSizeMb, setFileSizeMb] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Scale factor: 720p preview uses 0.6667x of 1080p dimensions (rounded to even pixels inside renderer)
  const scale = quality === '1080p' ? 1 : 0.6667;
  const outWidth = Math.round((dims.width * scale) / 2) * 2;
  const outHeight = Math.round((dims.height * scale) / 2) * 2;

  useEffect(() => {
    if (hasStudioPass) {
      setQuality('1080p');
    }
  }, [hasStudioPass]);

  const hasAudioTrack = Boolean(
    storyboard.sfxEnabled ||
      (storyboard.musicMood && storyboard.musicMood !== 'none') ||
      voiceoverUrl ||
      masterAudioUrl ||
      storyboard.masterAudioUrl ||
      storyboard.scenes.some((s) => Boolean(s.voiceoverAudioUrl))
  );

  useEffect(() => {
    if (!open) return;
    let active = true;
    setCheckingCap(true);
    setErrorMsg(null);

    canRenderMediaOnWeb({
      width: dims.width,
      height: dims.height,
      scale,
      container: 'mp4',
      muted: !hasAudioTrack,
    })
      .then((res) => {
        if (active) setCapability(res);
      })
      .catch(() => {
        if (active) {
          setCapability({
            canRender: false,
            issues: [
              {
                type: 'webcodecs-unavailable',
                severity: 'error',
                message: 'WebCodecs API is unavailable in this browser environment.',
              },
            ],
            resolvedVideoCodec: null,
            resolvedAudioCodec: null,
            resolvedOutputTarget: 'arraybuffer',
          });
        }
      })
      .finally(() => {
        if (active) setCheckingCap(false);
      });

    return () => {
      active = false;
    };
  }, [open, dims.width, dims.height, scale, hasAudioTrack]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const handleStartExport = async () => {
    if (quality === '1080p' && !hasStudioPass) {
      onRequestUpgrade(requiredPlan);
      return;
    }

    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    setRendering(true);
    setErrorMsg(null);
    setProgressPct(0);
    setEncodedFrames(0);
    setEtaSec(null);

    const controller = new AbortController();
    abortRef.current = controller;

    const inputProps: KineCompositionProps = {
      storyboard,
      voiceoverUrl,
      masterAudioUrl: masterAudioUrl || storyboard.masterAudioUrl || null,
      showWatermark: quality === '720p' && !hasStudioPass,
      mutedAudio: false,
    };

    try {
      const result = await renderMediaOnWeb({
        composition: {
          id: storyboard.id.replace(/[^a-zA-Z0-9-]/g, '-') || 'kine-video',
          component: KineComposition as unknown as React.ComponentType<Record<string, unknown>>,
          width: dims.width,
          height: dims.height,
          fps: storyboard.fps || 60,
          durationInFrames: totalFrames,
          defaultProps: inputProps as unknown as Record<string, unknown>,
        },
        inputProps: inputProps as unknown as Record<string, unknown>,
        container: 'mp4',
        scale,
        muted: !hasAudioTrack,
        pageResponsiveness: 'medium',
        videoBitrate: quality === '1080p' ? 'high' : 'medium',
        signal: controller.signal,
        onProgress: (prog) => {
          setProgressPct(Math.min(100, Math.round(prog.progress * 100)));
          setEncodedFrames(prog.encodedFrames);
          if (typeof prog.renderEstimatedTime === 'number' && Number.isFinite(prog.renderEstimatedTime)) {
            setEtaSec(Math.max(1, Math.round(prog.renderEstimatedTime / 1000)));
          }
        },
      });

      const blob = await result.getBlob();
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);
      setFileSizeMb((blob.size / (1024 * 1024)).toFixed(2));
      setProgressPct(100);

      // Trigger automatic browser download immediately
      const slug = storyboard.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || 'kine-motion'}-${quality}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      if (!controller.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'Browser MP4 export failed';
        setErrorMsg(msg);
      }
    } finally {
      setRendering(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setRendering(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111113]/45 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!rendering) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#E6E1D8] bg-[#FAF8F4] p-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono-code inline-flex items-center gap-1.5 rounded-full bg-[#15803D]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                  <Cpu className="h-3 w-3" />
                  100% LOCAL WEBCODECS · ₹0 CLOUD GPU
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold text-[#111113]">
                  Export Studio MP4
                </h2>
                <p className="mt-1 text-sm text-[#635F59]">
                  Rendered directly on your device hardware. Nothing leaves your browser.
                </p>
              </div>
              <button
                type="button"
                disabled={rendering}
                onClick={onClose}
                className="rounded-full p-2 text-[#635F59] transition-colors hover:bg-[#F2EFE9] hover:text-[#111113] disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quality Selector */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={rendering}
                onClick={() => setQuality('720p')}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  quality === '720p'
                    ? 'border-[#111113] bg-white shadow-xs'
                    : 'border-[#E6E1D8] bg-[#F2EFE9]/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-semibold text-[#111113]">
                    720p Preview
                  </span>
                  <span className="font-mono-code rounded-full bg-[#F2EFE9] px-2 py-0.5 text-[11px] text-[#635F59]">
                    FREE
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#635F59]">
                  Fast H.264 draft export · 60fps · subtle preview badge
                </p>
              </button>

              <button
                type="button"
                disabled={rendering}
                onClick={() => setQuality('1080p')}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  quality === '1080p'
                    ? 'border-[#111113] bg-white shadow-xs'
                    : 'border-[#E6E1D8] bg-[#F2EFE9]/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-semibold text-[#111113]">
                    1080p HD 60fps
                  </span>
                  {hasStudioPass ? (
                    <span className="font-mono-code rounded-full bg-[#15803D]/12 px-2 py-0.5 text-[11px] text-[#15803D]">
                      UNLOCKED
                    </span>
                  ) : (
                    <span className="font-mono-code inline-flex items-center gap-1 rounded-full bg-[#111113] px-2 py-0.5 text-[11px] text-[#FAF8F4]">
                      <Lock className="h-2.5 w-2.5" /> {isLongForm ? '₹149' : '₹49'}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#635F59]">
                  Clean broadcast master · Zero watermark · High bitrate
                </p>
              </button>
            </div>

            {/* Export Telemetry Summary */}
            <div className="font-mono-code mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-[#E6E1D8] bg-white p-3 text-xs">
              <div>
                <div className="text-[10px] text-[#635F59]">RESOLUTION</div>
                <div className="mt-0.5 font-medium text-[#111113]">
                  {outWidth}×{outHeight}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#635F59]">DURATION</div>
                <div className="mt-0.5 font-medium text-[#111113]">
                  {totalDurationSec}s ({totalFrames}f)
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#635F59]">FRAMERATE</div>
                <div className="mt-0.5 font-medium text-[#111113]">{storyboard.fps} FPS MP4</div>
              </div>
            </div>

            {/* WebCodecs Capability Warning (Graceful Fallback) */}
            {!checkingCap && capability && !capability.canRender && (
              <div className="mt-4 rounded-2xl border border-[#E04F33]/35 bg-[#FDECE8] p-4 text-sm text-[#111113]">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F33]" />
                  <div>
                    <p className="font-semibold">Browser WebCodecs Required</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#635F59]">
                      Your current browser does not expose hardware MP4 encoding via WebCodecs.
                      Open this studio in the latest <strong>Google Chrome, Microsoft Edge, or Safari 17+</strong> to export crisp 60fps MP4s locally at ₹0 cost.
                    </p>
                    {capability.issues.length > 0 && (
                      <p className="font-mono-code mt-2 text-[11px] text-[#E04F33]">
                        {capability.issues[0].message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Live Rendering Progress */}
            {rendering && (
              <div className="mt-5 rounded-2xl border border-[#E6E1D8] bg-white p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111113]">
                    Encoding H.264 frames locally…
                  </span>
                  <span className="font-mono-code font-semibold text-[#E04F33]">
                    {progressPct}%
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F2EFE9]">
                  <div
                    className="h-full rounded-full bg-[#111113] transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="font-mono-code mt-2.5 flex items-center justify-between text-[11px] text-[#635F59]">
                  <span>
                    {encodedFrames} / {totalFrames} frames
                  </span>
                  <span>{etaSec ? `~${etaSec}s remaining` : 'Estimating time…'}</span>
                </div>
              </div>
            )}

            {/* Completed Banner */}
            {downloadUrl && !rendering && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#15803D]/30 bg-[#15803D]/10 p-4">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
                  <div>
                    <div className="text-sm font-semibold text-[#111113]">
                      MP4 Export Ready ({fileSizeMb} MB)
                    </div>
                    <div className="text-xs text-[#635F59]">
                      Download started automatically.
                    </div>
                  </div>
                </div>
                <a
                  href={downloadUrl}
                  download={`kine-${quality}.mp4`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#111113] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F4]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Save Again
                </a>
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 rounded-2xl border border-[#E04F33]/35 bg-[#FDECE8] p-3 text-xs text-[#E04F33]">
                {errorMsg}
              </div>
            )}

            {/* Footer Action Buttons */}
            <div className="mt-6 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#635F59]">
                <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                Tab stays responsive
              </span>

              <div className="flex items-center gap-2">
                {rendering ? (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="rounded-full border border-[#E6E1D8] bg-white px-4 py-2.5 text-sm font-medium text-[#111113] hover:bg-[#F2EFE9]"
                  >
                    Cancel Export
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={checkingCap || (capability !== null && !capability.canRender)}
                    onClick={handleStartExport}
                    className="inline-flex items-center gap-2 rounded-full bg-[#111113] px-5 py-2.5 text-sm font-medium text-[#FAF8F4] transition-all hover:bg-[#27272B] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Film className="h-4 w-4" />
                    {quality === '1080p' && !hasStudioPass
                      ? isLongForm
                        ? 'Unlock Long-Form Pro (₹149 / $9.99)'
                        : 'Unlock Reel Pass (₹49 / $3.99)'
                      : `Render ${quality} MP4`}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
