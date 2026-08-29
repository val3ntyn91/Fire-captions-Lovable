import { useState, useRef, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { useCaptionStore, type StylePreset, type FontChoice } from "@/lib/caption-context";
import {
  UploadCloud, Film, X, Play, Pause, SkipBack, Scissors,
  ArrowLeftToLine, ArrowRightToLine, RotateCcw,
  Plus, Trash2, Link, Unlink, Shuffle, Dices, Volume2, VolumeX, Undo2,
} from "lucide-react";
import { motion } from "framer-motion";
import { formatTime } from "@/lib/format-time";
import { getPlayableSegments, totalEffectiveDuration } from "@/lib/segment-utils";
import { VideoSegmentTimeline } from "./VideoSegmentTimeline";
import { HookEffectPanel } from "./HookEffectPanel";

const MAX_CHARS = 20;

const AUTO_STYLES: StylePreset[] = [
  "bold-pop", "typewriter", "slide-in", "zoom-pulse",
  "energetic-flicker", "karaoke", "shake", "clean-modern",
  "bounce-drop", "glitch", "wave", "neon-glow",
  "spin-in", "elastic", "fade-scale", "stomp", "electric-surge",
  "inferno-blaze", "frost-shatter", "neon-flare", "shockwave", "plasma-burst",
];

const ALL_FONTS: FontChoice[] = [
  "russo-one", "bebas-neue", "anton", "bangers", "oswald",
  "permanent-marker", "inter", "righteous", "bungee",
  "passion-one", "black-ops-one", "alfa-slab", "monoton",
];

const ALL_COLORS = [
  "#FFE033", "#FF6B35", "#00E5FF", "#FF3366", "#7FFF00",
  "#FFFFFF", "#A855F7", "#F97316", "#EF4444", "#3B82F6",
  "#FACC15", "#14B8A6",
];

const GROUP_COLORS = ["#FF6B35", "#00E5FF", "#A855F7", "#7FFF00", "#FF3366", "#FACC15", "#14B8A6"];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const FRAME_W = 270;
const FRAME_H = 480;

export function Step1Combined() {
  const {
    mediaFiles, addMediaFiles, removeMediaFile, currentMediaId, setCurrentMediaId,
    currentMediaFile, currentMediaUrl, setCurrentStep,
    captions, addCaption, updateCaption, removeCaption,
    trimStart, setTrimStart, trimEnd, setTrimEnd,
    videoSegments, addVideoSegment, setVideoSegments,
    undo, canUndo,
  } = useCaptionStore();

  // --- Video player state ---
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  // --- Caption state ---
  const [bulkText, setBulkText] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [defaultDuration, setDefaultDuration] = useState(0.8);
  const [defaultSize, setDefaultSize] = useState(20);

  // --- Upload ---
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles?.length > 0) {
      addMediaFiles(acceptedFiles);
    }
  }, [addMediaFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'video/mp4': ['.mp4'], 'video/quicktime': ['.mov'], 'video/webm': ['.webm'], 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/gif': ['.gif'], 'image/webp': ['.webp'] },
  });

  // Set first media as current if none selected
  useEffect(() => {
    if (mediaFiles.length > 0 && !currentMediaId) {
      setCurrentMediaId(mediaFiles[0].id);
    }
  }, [mediaFiles, currentMediaId, setCurrentMediaId]);

  // --- Video events ---
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => setCurrentTime(v.currentTime);
    const onPlay = () => { setIsPlaying(true); setIsPaused(false); };
    const onPause = () => { setIsPlaying(false); setIsPaused(true); };
    const onLoaded = () => setDuration(v.duration);
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("loadedmetadata", onLoaded);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("loadedmetadata", onLoaded);
    };
  }, [currentMediaUrl]);

  const segments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
  const effectiveDuration = totalEffectiveDuration(segments);
  const hiddenCaptionCount = captions.filter((caption) => effectiveDuration > 0 && caption.start >= effectiveDuration).length;

  const togglePlay = () => { const v = videoRef.current; if (!v) return; isPlaying ? v.pause() : v.play(); };
  const restart = () => { const v = videoRef.current; if (!v) return; v.currentTime = 0; v.play(); };

  const handleSplitVideo = () => {
    if (!isPaused || duration === 0) return;
    const splitTime = currentTime;
    if (videoSegments.length === 0) {
      addVideoSegment(0, splitTime);
      addVideoSegment(splitTime, duration);
    } else {
      const seg = videoSegments.find(s => splitTime > s.start && splitTime < s.end);
      if (seg) {
        const newSegs = videoSegments.filter(s => s.id !== seg.id);
        newSegs.push({ id: Math.random().toString(36).substr(2, 9), start: seg.start, end: splitTime, selected: false });
        newSegs.push({ id: Math.random().toString(36).substr(2, 9), start: splitTime, end: seg.end, selected: true });
        setVideoSegments(newSegs.sort((a, b) => a.start - b.start));
      }
    }
  };

  // --- Caption helpers ---
  const randomCap = () => ({
    style: randomFrom(AUTO_STYLES), fontFamily: randomFrom(ALL_FONTS),
    color: randomFrom(ALL_COLORS), highlightColor: randomFrom(ALL_COLORS),
    fontSize: 20, outline: true, outlineColor: "#000000", posX: 50, posY: 75, wordDuration: 1.2, groupId: null as string | null, capitalize: false,
    vfxEffect: "none" as const,
  });

  const randomizeOne = (id: string) => {
    updateCaption(id, { style: randomFrom(AUTO_STYLES), fontFamily: randomFrom(ALL_FONTS), color: randomFrom(ALL_COLORS), highlightColor: randomFrom(ALL_COLORS) });
  };

  const randomizeAll = () => {
    captions.forEach((c) => randomizeOne(c.id));
  };

  const splitToLines = (text: string): string[] => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = []; let current = "";
    for (const word of words) {
      if (word.length > MAX_CHARS) {
        if (current) { lines.push(current); current = ""; }
        for (let i = 0; i < word.length; i += MAX_CHARS) lines.push(word.slice(i, i + MAX_CHARS));
      } else if (!current) { current = word; }
      else if ((current + " " + word).length <= MAX_CHARS) { current += " " + word; }
      else { lines.push(current); current = word; }
    }
    if (current) lines.push(current);
    return lines;
  };

  const handleAutoSplit = () => {
    if (!bulkText.trim()) return;
    const lines = splitToLines(bulkText);
    const dur = 1.2;
    let t = captions.reduce((latest, caption) => Math.max(latest, caption.end), 0);

    lines.forEach((line) => {
      addCaption({ text: line, start: t, end: t + dur, ...randomCap() });
      t += dur + 0.05;
    });
    setBulkText("");
  };

  const handleAddNew = () => {
    const lastEnd = captions.length > 0 ? captions[captions.length - 1].end : 0;
    const newStart = lastEnd + 0.1;
    if (newStart < effectiveDuration) addCaption({ text: "NEW CAPTION", start: newStart, end: Math.min(newStart + 1.2, effectiveDuration), ...randomCap() });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  const handleGroup = () => {
    if (selectedIds.size < 2) return;
    const groupId = Math.random().toString(36).substr(2, 6);
    const selected = captions.filter((c) => selectedIds.has(c.id));
    const earliestStart = Math.min(...selected.map((c) => c.start));
    const latestEnd = Math.max(...selected.map((c) => c.end));
    const maxDuration = Math.max(...selected.map((c) => c.end - c.start));
    const newGroupEnd = earliestStart + maxDuration;
    const timeSaved = latestEnd - newGroupEnd;
    for (const cap of selected) updateCaption(cap.id, { groupId, start: earliestStart, end: newGroupEnd });
    if (timeSaved > 0) {
      const nonSelected = captions.filter((c) => !selectedIds.has(c.id));
      for (const cap of nonSelected) {
        if (cap.start >= earliestStart + maxDuration || cap.start >= latestEnd)
          updateCaption(cap.id, { start: cap.start - timeSaved, end: cap.end - timeSaved });
      }
    }
    setSelectedIds(new Set());
  };

  const handleUngroup = () => { for (const id of selectedIds) updateCaption(id, { groupId: null }); setSelectedIds(new Set()); };

  const groupColorMap = new Map<string, string>();
  let colorIdx = 0;
  for (const cap of captions) { if (cap.groupId && !groupColorMap.has(cap.groupId)) { groupColorMap.set(cap.groupId, GROUP_COLORS[colorIdx % GROUP_COLORS.length]); colorIdx++; } }
  const anySelectedHasGroup = [...selectedIds].some((id) => captions.find((c) => c.id === id)?.groupId);

  // ─── No media selected: show upload ───
  if (!currentMediaFile) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-full px-2 sm:px-4 md:max-w-2xl">
        <div
          {...getRootProps()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 sm:p-16 text-center transition-all ${
            isDragActive ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50"
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mb-4 h-16 w-16 text-muted-foreground" />
          <h2 className="mb-2 font-display text-2xl tracking-wide text-foreground">
            {isDragActive ? "Drop it like it's hot" : "Drag & Drop Videos or Photos Here"}
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">MP4, MOV, WebM, JPG, PNG, GIF, WebP up to 500MB each</p>
          <span className="rounded-xl bg-secondary px-6 py-3 font-bold text-foreground transition-colors hover:bg-secondary/70">Browse Files</span>
        </div>

        {/* Uploaded files list */}
        {mediaFiles.length > 0 && (
          <div className="mt-6 rounded-xl border border-border bg-card p-4">
            <h3 className="mb-3 text-sm font-bold text-foreground">Uploaded Files ({mediaFiles.length})</h3>
            <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
              {mediaFiles.map((media) => (
                <button
                  key={media.id}
                  onClick={() => setCurrentMediaId(media.id)}
                  className="flex items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition hover:border-primary hover:bg-primary/5"
                >
                  <div className="flex-shrink-0">
                    {media.type === 'video' ? (
                      <Film className="h-5 w-5 text-primary" />
                    ) : (
                      <img src={currentMediaUrl || ''} alt="" className="h-10 w-10 rounded object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{media.name}</p>
                    <p className="text-xs text-muted-foreground">{(media.file.size / (1024 * 1024)).toFixed(1)} MB</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  // ─── Media loaded: show edit + captions side by side ───
  const isVideo = currentMediaFile?.type === 'video';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-full px-2 sm:px-4 md:max-w-6xl">
      {/* Media info bar */}
      <div className="mb-4 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {currentMediaFile?.type === 'video' ? (
            <Film className="h-5 w-5 text-primary flex-shrink-0" />
          ) : (
            <span className="h-5 w-5 text-primary flex-shrink-0 text-xs font-bold">📷</span>
          )}
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-foreground truncate">{currentMediaFile?.name}</span>
            <span className="text-xs text-muted-foreground">{currentMediaFile && (currentMediaFile.file.size / (1024 * 1024)).toFixed(1)} MB</span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {mediaFiles.length > 1 && (
            <button
              onClick={() => {
                const currentIdx = mediaFiles.findIndex(m => m.id === currentMediaId);
                const nextIdx = (currentIdx + 1) % mediaFiles.length;
                setCurrentMediaId(mediaFiles[nextIdx].id);
              }}
              className="rounded-full p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
              title="Next media"
            >
              <SkipBack className="h-4 w-4 rotate-180" />
            </button>
          )}
          <button onClick={() => removeMediaFile(currentMediaId!)} className="rounded-full p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Upload area for adding more files */}
      <div
        {...getRootProps()}
        className={`mb-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 transition-all ${
          isDragActive ? "border-primary bg-primary/5" : "border-border bg-card/50 hover:border-primary/50"
        }`}
      >
        <input {...getInputProps()} />
        <Plus className="h-5 w-5 text-muted-foreground" />
        <span className="text-xs font-semibold text-muted-foreground">
          {isDragActive ? "Drop to add more" : "Drag to add more videos/photos"}
        </span>
      </div>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-[auto_1fr]">
        {/* ─── LEFT: Video Player + Edit Tools ─── */}
        <div className="flex flex-col items-center gap-4 lg:items-start">
          {/* Phone frame */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-border bg-black" style={{ width: FRAME_W, height: FRAME_H }}>
            {isVideo ? (
              <video ref={videoRef} src={currentMediaUrl!} className="h-full w-full object-cover" playsInline muted={isMuted} />
            ) : (
              <img src={currentMediaUrl!} alt={currentMediaFile?.name} className="h-full w-full object-cover" />
            )}
          </div>

          {/* Playback controls - only for videos */}
          {isVideo && (
          <>
          <div className="flex w-full max-w-[270px] items-center gap-2">
            <button onClick={restart} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70"><SkipBack className="h-4 w-4" /></button>
            <button onClick={togglePlay} className="rounded-lg bg-primary p-2 transition hover:bg-primary/90">
              {isPlaying ? <Pause className="h-4 w-4 text-primary-foreground" /> : <Play className="h-4 w-4 text-primary-foreground" />}
            </button>
            <button onClick={() => setIsMuted(!isMuted)} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70">
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <div className="relative flex-1">
              {duration > 0 && (
                <div className="absolute inset-0 flex items-center pointer-events-none">
                  <div className="relative h-1.5 w-full rounded-full">
                    {trimStart > 0 && <div className="absolute top-0 left-0 h-full rounded-l-full bg-destructive/30" style={{ width: `${(trimStart / duration) * 100}%` }} />}
                    {trimEnd !== null && trimEnd < duration && <div className="absolute top-0 right-0 h-full rounded-r-full bg-destructive/30" style={{ width: `${((duration - trimEnd) / duration) * 100}%` }} />}
                  </div>
                </div>
              )}
              <input type="range" min="0" max={duration || 1} step="0.01" value={currentTime}
                onChange={(e) => { const t = parseFloat(e.target.value); setCurrentTime(t); if (videoRef.current) videoRef.current.currentTime = t; }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
              />
            </div>
          </div>
          <div className="flex w-full max-w-[270px] justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>

          {/* Edit toolbar */}
          <div className="w-full max-w-[270px] rounded-xl border border-border bg-card p-2">
            <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Video Edit</p>
            <div className="grid grid-cols-4 gap-1">
              <button onClick={() => { setTrimStart(currentTime); if (trimEnd !== null && currentTime >= trimEnd) setTrimEnd(null); }}
                className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground">
                <ArrowLeftToLine className="h-3.5 w-3.5" />In
              </button>
              <button onClick={() => { setTrimEnd(currentTime); if (currentTime <= trimStart) setTrimStart(0); }}
                className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground">
                <ArrowRightToLine className="h-3.5 w-3.5" />Out
              </button>
              <button onClick={handleSplitVideo} disabled={!isPaused}
                className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground disabled:opacity-30">
                <Scissors className="h-3.5 w-3.5" />Split
              </button>
              <button onClick={() => { setTrimStart(0); setTrimEnd(null); }}
                className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground">
                <RotateCcw className="h-3.5 w-3.5" />Reset
              </button>
            </div>
            {(trimStart > 0 || trimEnd !== null) && (
              <div className="mt-2 flex items-center justify-between rounded-lg bg-primary/10 px-2 py-1 text-[10px] text-primary">
                <span>Trim: {formatTime(trimStart)} – {formatTime(trimEnd ?? duration)}</span>
                <span>{formatTime((trimEnd ?? duration) - trimStart)} total</span>
              </div>
            )}
          </div>

          <VideoSegmentTimeline duration={duration} currentTime={currentTime} isPaused={isPaused} onSplitVideo={handleSplitVideo} />
          </>
          )}
        </div>

        {/* ─── RIGHT: Media List + Captions ─── */}
        <div className="space-y-4">
          {/* Media files list */}
          {mediaFiles.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-3">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Media Files ({mediaFiles.length})</h3>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {mediaFiles.map((media) => (
                  <div
                    key={media.id}
                    onClick={() => setCurrentMediaId(media.id)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-sm transition cursor-pointer ${
                      currentMediaId === media.id
                        ? "border-primary bg-primary/10 font-semibold text-foreground"
                        : "border-border bg-background hover:border-primary/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {media.type === 'video' ? (
                      <Film className="h-4 w-4 flex-shrink-0" />
                    ) : (
                      <span className="h-4 w-4 flex-shrink-0 text-xs">📷</span>
                    )}
                    <span className="truncate flex-1">{media.name}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeMediaFile(media.id);
                      }}
                      className="rounded p-1 text-muted-foreground hover:text-destructive"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Default settings */}
          <div className="rounded-xl border border-border bg-card p-3">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Defaults</h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[120px]">
                <label className="mb-1 block text-[10px] font-bold uppercase text-muted-foreground">Duration ({defaultDuration.toFixed(1)}s)</label>
                <input type="range" min={0.3} max={4} step={0.1} value={defaultDuration}
                  onChange={(e) => setDefaultDuration(parseFloat(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>
              <button onClick={() => captions.forEach((c) => updateCaption(c.id, { wordDuration: defaultDuration }))} disabled={!captions.length}
                className="rounded-lg bg-primary px-2.5 py-1.5 text-[10px] font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40">Apply</button>
              <div className="flex-1 min-w-[120px]">
                <label className="mb-1 block text-[10px] font-bold uppercase text-muted-foreground">Size ({defaultSize}px)</label>
                <input type="range" min={10} max={36} step={1} value={defaultSize}
                  onChange={(e) => setDefaultSize(parseInt(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>
              <button onClick={() => captions.forEach((c) => updateCaption(c.id, { fontSize: defaultSize }))} disabled={!captions.length}
                className="rounded-lg bg-primary px-2.5 py-1.5 text-[10px] font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-40">Apply</button>
            </div>
          </div>

          {/* Hook / Entry Effect */}
          <HookEffectPanel />

          {/* Quick Split */}
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-2 text-sm font-bold text-foreground">Quick Split</h3>
            {effectiveDuration > 0 && (
              <div className="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-1.5 text-[10px] text-primary">
                <Film className="h-3 w-3" />
                <span>
                  Edited: {formatTime(effectiveDuration)} — {hiddenCaptionCount > 0 ? `${hiddenCaptionCount} caption${hiddenCaptionCount === 1 ? "" : "s"} outside video time` : "captions fit within this"}
                </span>
              </div>
            )}
            <textarea value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder="Paste caption text here..."
              className="mb-2 h-24 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <button onClick={handleAutoSplit} disabled={!bulkText.trim()}
              className="w-full rounded-lg bg-primary px-4 py-2 text-xs font-bold tracking-wider text-primary-foreground hover:bg-primary/90 disabled:opacity-40">
              AUTO SPLIT & ADD
            </button>
          </div>

          {/* Caption List */}
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">Captions ({captions.length})</h3>
              <div className="flex items-center gap-2">
                <button onClick={undo} disabled={!canUndo}
                  className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary/70 disabled:opacity-40">
                  <Undo2 className="h-4 w-4" /> Undo
                </button>
                <button onClick={randomizeAll} disabled={!captions.length}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent to-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0">
                  <Shuffle className="h-4 w-4" /> Randomize All
                </button>
                <button onClick={handleAddNew} className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary/70">
                  <Plus className="h-4 w-4" /> Add
                </button>
              </div>
            </div>

            {/* Group / Ungroup toolbar */}
            {selectedIds.size > 0 && (
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
                <span className="text-xs font-semibold text-primary">{selectedIds.size} selected</span>
                <span className="text-xs text-muted-foreground">—</span>
                {selectedIds.size >= 2 && (
                  <button onClick={handleGroup}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:shadow-primary/40">
                    <Link className="h-4 w-4" /> Group Selected
                  </button>
                )}
                {anySelectedHasGroup && (
                  <button onClick={handleUngroup}
                    className="flex items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm font-bold text-destructive transition-all hover:bg-destructive/20">
                    <Unlink className="h-4 w-4" /> Ungroup
                  </button>
                )}
                {selectedIds.size < 2 && !anySelectedHasGroup && (
                  <span className="text-xs text-muted-foreground">select 1 more to group</span>
                )}
              </div>
            )}

            <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
              {captions.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No captions yet. Use Quick Split or Add.</p>}
              {captions.map((cap, idx) => {
                const isSelected = selectedIds.has(cap.id);
                const groupColor = cap.groupId ? groupColorMap.get(cap.groupId) : undefined;
                const groupSize = cap.groupId ? captions.filter((caption) => caption.groupId === cap.groupId).length : 0;
                const isGrouped = groupSize > 1;
                const isOutsideVideo = effectiveDuration > 0 && cap.start >= effectiveDuration;
                const isPartlyOutsideVideo = effectiveDuration > 0 && cap.start < effectiveDuration && cap.end > effectiveDuration;
                const isTimeLimited = isOutsideVideo || isPartlyOutsideVideo;
                const groupedRowStyle = isGrouped && !isTimeLimited && groupColor ? {
                  borderColor: groupColor,
                  backgroundColor: `color-mix(in srgb, ${groupColor} 14%, transparent)`,
                } : undefined;
                return (
                  <div key={cap.id} style={groupedRowStyle} className={`rounded-xl border p-2.5 transition-colors ${isTimeLimited ? "border-destructive/60 bg-destructive/10" : isGrouped ? "border-primary/60 bg-primary/10" : isSelected ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleSelect(cap.id)}
                        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border-2 text-[10px] font-bold transition-all ${isSelected ? "border-primary bg-primary text-primary-foreground scale-110 shadow-md shadow-primary/30" : "border-muted-foreground/40 bg-background text-transparent hover:border-primary/60 hover:bg-primary/10"}`}>
                        ✓
                      </button>
                      <span className="text-[10px] font-bold text-primary">{idx + 1}</span>
                      <input value={cap.text} onChange={(e) => updateCaption(cap.id, { text: e.target.value })}
                        className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-foreground focus:outline-none" />
                      {isTimeLimited && (
                        <span className="rounded bg-destructive/20 px-1.5 py-0.5 text-[9px] font-bold text-destructive whitespace-nowrap">
                          {isOutsideVideo ? "Not visible" : "Partly visible"}
                        </span>
                      )}
                      {isGrouped && groupColor && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap ${isTimeLimited ? "bg-destructive/20 text-destructive" : ""}`}
                          style={isTimeLimited ? undefined : { color: groupColor, backgroundColor: `color-mix(in srgb, ${groupColor} 18%, transparent)` }}
                        >
                          Grouped({groupSize})
                        </span>
                      )}
                      <div className="flex items-center gap-1 text-[9px] text-muted-foreground whitespace-nowrap">
                        <input type="number" min="0" step="0.1" value={cap.start.toFixed(1)}
                          onChange={(e) => updateCaption(cap.id, { start: Math.max(0, Number(e.target.value)) })}
                          className="w-11 rounded border border-border bg-background px-1 py-0.5 text-center text-[9px] text-foreground" aria-label="Caption start time" />
                        <span>–</span>
                        <input type="number" min="0" step="0.1" value={cap.end.toFixed(1)}
                          onChange={(e) => updateCaption(cap.id, { end: Math.max(cap.start + 0.1, Number(e.target.value)) })}
                          className="w-11 rounded border border-border bg-background px-1 py-0.5 text-center text-[9px] text-foreground" aria-label="Caption end time" />
                        <span>s</span>
                      </div>
                      <button onClick={() => randomizeOne(cap.id)} className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground" title="Randomize style">
                        <Dices className="h-3.5 w-3.5" />
                      </button>
                      <button onClick={() => removeCaption(cap.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-0.5">
                      {AUTO_STYLES.map((s) => (
                        <button key={s} onClick={() => updateCaption(cap.id, { style: s })}
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${cap.style === s ? "bg-primary text-primary-foreground" : "bg-secondary/60 text-muted-foreground hover:text-foreground"}`}>
                          {s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\s/g, "")}
                        </button>
                      ))}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="text-[9px] font-bold uppercase text-muted-foreground">Color</span>
                      <div className="flex gap-0.5">
                        {ALL_COLORS.map((c) => (
                          <button key={c} onClick={() => updateCaption(cap.id, { color: c })}
                            className={`h-3.5 w-3.5 rounded-full border transition-transform hover:scale-125 ${cap.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <span className="ml-1 text-[9px] font-bold uppercase text-muted-foreground">Hi</span>
                      <div className="flex gap-0.5">
                        {ALL_COLORS.slice(0, 6).map((c) => (
                          <button key={c} onClick={() => updateCaption(cap.id, { highlightColor: c })}
                            className={`h-3.5 w-3.5 rounded-full border transition-transform hover:scale-125 ${cap.highlightColor === c ? "border-foreground scale-110" : "border-transparent"}`}
                            style={{ backgroundColor: c }} />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next button */}
          <div className="flex justify-end pt-2">
            <button onClick={() => setCurrentStep(2)} disabled={captions.length === 0}
              className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0">
              Next: Preview →
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
