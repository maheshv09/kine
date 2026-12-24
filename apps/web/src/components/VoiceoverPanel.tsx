import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Music, Sparkles, Square, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import {
  formatTimecode,
  getSceneTimings,
  type KineStoryboard,
  type MusicMood,
  type VoiceName,
} from '@kine/shared';
import { synthesizeSceneVoiceApi } from '../lib/api';

interface VoiceoverPanelProps {
  storyboard: KineStoryboard;
  onUpdateStoryboard: (updater: (prev: KineStoryboard) => KineStoryboard) => void;
  voiceoverUrl: string | null;
  voiceoverLabel: string | null;
  onSetVoiceover: (url: string | null, label: string | null) => void;
  onSeekToFrame?: (frame: number) => void;
}

export const VoiceoverPanel: React.FC<VoiceoverPanelProps> = ({
  storyboard,
  onUpdateStoryboard,
  voiceoverUrl,
  voiceoverLabel,
  onSetVoiceover,
  onSeekToFrame,
}) => {
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [synthesizingIdx, setSynthesizingIdx] = useState<number | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const handleSynthesizeSceneVoice = async (sceneIdx: number, script: string) => {
    if (!script.trim()) return;
    setSynthesizingIdx(sceneIdx);
    setTtsError(null);
    try {
      const res = await synthesizeSceneVoiceApi(script, storyboard.voiceName || 'Kore');
      const syncedDuration = Math.max(2.6, Math.min(26.0, Number((res.durationSec + 0.35).toFixed(2))));
      onUpdateStoryboard((prev) => ({
        ...prev,
        masterAudioUrl: undefined,
        scenes: prev.scenes.map((sc, i) =>
          i === sceneIdx
            ? {
                ...sc,
                voiceoverAudioUrl: res.audioUrl,
                wordTimings: res.wordTimings,
                audioEnvelope: res.audioEnvelope,
                durationSec: syncedDuration,
              }
            : sc
        ),
      }));
    } catch (err) {
      setTtsError(err instanceof Error ? err.message : 'AI voice synthesis failed');
    } finally {
      setSynthesizingIdx(null);
    }
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { timings, totalDurationSec } = getSceneTimings(storyboard);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Browser microphone recording is unavailable in this context.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        onSetVoiceover(url, `Recorded VO (${recordSec || 1}s)`);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => {
        setRecordSec((s) => s + 1);
      }, 1000);
    } catch (err) {
      setMicError(
        err instanceof Error ? err.message : 'Microphone permission denied.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onSetVoiceover(url, file.name);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Ambient Documentary Soundtrack & AI Voice Selector */}
      <div className="space-y-3 rounded-2xl border border-[#E6E1D8] bg-white p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#111113]">
          <Music className="h-4 w-4 text-[#E04F33]" />
          <span>Soundtrack & AI Narrator Voice</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
              Ambient Music
            </label>
            <select
              value={storyboard.musicMood || 'cinematic'}
              onChange={(e) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  musicMood: e.target.value as MusicMood,
                }))
              }
              className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[#111113]"
            >
              <option value="cinematic">Cinematic Pad</option>
              <option value="calm">Calm Editorial</option>
              <option value="upbeat">Upbeat Pulse</option>
              <option value="dramatic">Dramatic Score</option>
              <option value="none">Muted (Off)</option>
            </select>
          </div>

          <div>
            <label className="font-mono-code block text-[10px] uppercase text-[#635F59]">
              AI Voice Style
            </label>
            <select
              value={storyboard.voiceName || 'Kore'}
              onChange={(e) =>
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  voiceName: e.target.value as VoiceName,
                }))
              }
              className="mt-1 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs font-medium outline-none focus:border-[#111113]"
            >
              <option value="Kore">Kore (Warm Studio)</option>
              <option value="Charon">Charon (Deep Doc)</option>
              <option value="Puck">Puck (Energetic)</option>
              <option value="Aoede">Aoede (Smooth)</option>
              <option value="Fenrir">Fenrir (Bold)</option>
            </select>
          </div>
        </div>
        {ttsError && (
          <p className="rounded-lg bg-[#FDECE8] px-2.5 py-1.5 text-[11px] text-[#E04F33]">
            {ttsError}
          </p>
        )}
      </div>

      {/* Synthesized Micro-SFX Toggle */}
      <div className="rounded-2xl border border-[#E6E1D8] bg-white p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {storyboard.sfxEnabled ? (
              <Volume2 className="h-4 w-4 text-[#111113]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#635F59]" />
            )}
            <div>
              <div className="text-xs font-semibold text-[#111113]">Scene Transition Micro-SFX</div>
              <div className="text-[11px] text-[#635F59]">
                Synthesized tactile pops & air whooshes (₹0 bundled)
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Toggle scene transition micro-SFX"
            onClick={() =>
              onUpdateStoryboard((prev) => ({ ...prev, sfxEnabled: !prev.sfxEnabled }))
            }
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              storyboard.sfxEnabled ? 'bg-[#111113]' : 'bg-[#D9D3C7]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                storyboard.sfxEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Human Voiceover Recorder & Upload */}
      <div className="rounded-2xl border border-[#E6E1D8] bg-white p-3.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#111113]">Human Voiceover Track</div>
            <div className="text-[11px] text-[#635F59]">
              Record authentic narration (YouTube monetization-safe)
            </div>
          </div>
          <span className="font-mono-code text-[11px] text-[#635F59]">{totalDurationSec}s</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#111113] px-3 py-2 text-xs font-medium text-[#FAF8F4] hover:bg-[#27272B]"
            >
              <Mic className="h-3.5 w-3.5 text-[#E04F33]" />
              Record Mic
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#E04F33] px-3 py-2 text-xs font-medium text-white"
            >
              <Square className="h-3 w-3 fill-white" />
              Stop ({formatTimecode(recordSec)})
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#111113] hover:bg-[#F2EFE9]"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload MP3/WAV
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleUpload}
            className="hidden"
          />
        </div>

        {micError && (
          <p className="mt-2 rounded-lg bg-[#FDECE8] px-2.5 py-1.5 text-[11px] text-[#E04F33]">
            {micError}
          </p>
        )}

        {voiceoverUrl && (
          <div className="mt-3 space-y-2 rounded-xl border border-[#E6E1D8] bg-[#FAF8F4] p-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-[#111113]">
                {voiceoverLabel || 'Attached Voiceover'}
              </span>
              <button
                type="button"
                onClick={() => onSetVoiceover(null, null)}
                className="rounded-md p-1 text-[#635F59] hover:bg-[#F2EFE9] hover:text-[#E04F33]"
                title="Remove voiceover"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <audio controls src={voiceoverUrl} className="h-8 w-full" />
          </div>
        )}
      </div>

      {/* Auto-Generated Timed Teleprompter Script */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-[#635F59]">
            Timed Narration Script
          </span>
          <span className="font-mono-code text-[11px] text-[#15803D]">0 AI Credits</span>
        </div>

        {timings.map((t) => (
          <div
            key={t.scene.id}
            className="rounded-2xl border border-[#E6E1D8] bg-white p-3 transition-colors hover:border-[#CFC8BC]"
          >
            <div className="mb-1.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSeekToFrame?.(t.startFrame)}
                className="font-mono-code text-[11px] font-medium text-[#E04F33] hover:underline"
              >
                {formatTimecode(t.startSec)} – {formatTimecode(t.endSec)}
              </button>
              <div className="flex items-center gap-2">
                <span className="font-mono-code text-[10px] text-[#635F59]">
                  Scene {t.index + 1} · {t.scene.durationSec}s
                </span>
                <button
                  type="button"
                  disabled={synthesizingIdx === t.index || !t.scene.voiceoverScript?.trim()}
                  onClick={() =>
                    handleSynthesizeSceneVoice(t.index, t.scene.voiceoverScript || '')
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#111113] px-2.5 py-0.5 text-[10px] font-medium text-[#FAF8F4] hover:bg-[#27272B] disabled:opacity-45"
                  title="Generate Neural AI Voiceover for this scene"
                >
                  {synthesizingIdx === t.index ? (
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-2.5 w-2.5 text-[#FBBF24]" />
                  )}
                  {t.scene.voiceoverAudioUrl ? 'Re-voice AI' : 'AI Voice'}
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              value={t.scene.voiceoverScript || ''}
              onChange={(e) => {
                const val = e.target.value;
                onUpdateStoryboard((prev) => ({
                  ...prev,
                  scenes: prev.scenes.map((sc, i) =>
                    i === t.index ? { ...sc, voiceoverScript: val } : sc
                  ),
                }));
              }}
              className="w-full resize-none rounded-lg border border-transparent bg-[#FAF8F4] px-2.5 py-1.5 text-xs leading-relaxed text-[#111113] outline-none focus:border-[#111113] focus:bg-white"
              placeholder="Spoken script for this scene..."
            />
          </div>
        ))}
      </div>
    </div>
  );
};
