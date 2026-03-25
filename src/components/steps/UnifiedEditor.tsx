import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useDropzone } from "react-dropzone";
import { useCaptionStore, type CaptionSegment, type FontChoice, type StylePreset } from "@/lib/caption-context";
import { 
  Play, Pause, SkipBack, Pencil, ChevronUp, ChevronDown, 
  UploadCloud, Film, X, Plus, Trash2, Link, Unlink 
} from "lucide-react";
import { formatTime } from "@/lib/format-time";
import { motion, AnimatePresence } from "framer-motion";
import {
  getPlayableSegments,
  totalEffectiveDuration,
  effectiveToReal,
  realToEffective,
  findSegmentIndex,
} from "@/lib/segment-utils";
import { PreviewCaptionEditor } from "./PreviewCaptionEditor";

const FRAME_W = 270;
const FRAME_H = 480;
const MAX_CHARS = 20;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

const FONT_MAP: Record<FontChoice, { css: string; caps: boolean }> = {
  "russo-one": { css: "'Russo One', sans-serif", caps: true },
  "bebas-neue": { css: "'Bebas Neue', cursive", caps: true },
  "anton": { css: "'Anton', sans-serif", caps: true },
  "bangers": { css: "'Bangers', cursive", caps: true },
  "oswald": { css: "'Oswald', sans-serif", caps: true },
  "permanent-marker": { css: "'Permanent Marker', cursive", caps: false },
  "inter": { css: "Inter, sans-serif", caps: false },
  "righteous": { css: "'Righteous', cursive", caps: false },
  "bungee": { css: "'Bungee', cursive", caps: true },
  "passion-one": { css: "'Passion One', cursive", caps: true },
  "black-ops-one": { css: "'Black Ops One', cursive", caps: true },
  "alfa-slab": { css: "'Alfa Slab One', cursive", caps: true },
  "monoton": { css: "'Monoton', cursive", caps: false },
};

const AUTO_STYLES: StylePreset[] = [
  "bold-pop", "typewriter", "slide-in", "zoom-pulse",
  "energetic-flicker", "karaoke", "shake", "clean-modern",
  "bounce-drop", "glitch", "wave", "neon-glow",
  "spin-in", "elastic", "fade-scale", "stomp",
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

function getChunks(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const chunks: string[] = [];
  let current = "";
  for (const word of words) {
    const w = word.slice(0, MAX_CHARS);
    if (!current) { current = w; }
    else if ((current + " " + w).length <= MAX_CHARS) { current += " " + w; }
    else { chunks.push(current); current = w; }
  }
  if (current) chunks.push(current);
  return chunks;
}

function getChunkDur(cap: CaptionSegment): number {
  if (cap.wordDuration !== null && cap.wordDuration > 0) return cap.wordDuration;
  return 1.2;
}

function getEffectiveEnd(cap: CaptionSegment): number {
  return cap.start + getChunks(cap.text).length * getChunkDur(cap);
}

const CAPTION_DELAY = 0.7;
const GROUP_STAGGER = 0.3;

function getGroupEndTime(groupId: string, captions: CaptionSegment[]): number {
  const groupCaps = captions.filter(c => c.groupId === groupId);
  const groupStart = Math.min(...groupCaps.map(c => c.start));
  let nextStart = Infinity;
  for (const cap of captions) {
    if (cap.groupId !== groupId && cap.start > groupStart) {
      nextStart = Math.min(nextStart, cap.start);
    }
  }
  if (nextStart === Infinity) {
    return Math.max(...groupCaps.map(c => getEffectiveEnd(c)));
  }
  return nextStart;
}

function getActiveCaptions(
  captions: CaptionSegment[],
  effectiveTime: number
): Array<CaptionSegment & { displayY: number }> {
  const BASE_Y = 75;
  const GAP = 6;
  const t = effectiveTime - CAPTION_DELAY;
  if (t < 0) return [];

  const active: CaptionSegment[] = [];
  for (const cap of captions) {
    if (cap.groupId) {
      const groupCaps = captions.filter(c => c.groupId === cap.groupId);
      groupCaps.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
      const idx = groupCaps.indexOf(cap);
      const staggeredStart = cap.start + idx * GROUP_STAGGER;
      const groupEnd = getGroupEndTime(cap.groupId, captions);
      if (t >= staggeredStart && t < groupEnd) active.push(cap);
    } else {
      const effEnd = getEffectiveEnd(cap);
      if (t >= cap.start && t < effEnd) active.push(cap);
    }
  }

  const result: Array<CaptionSegment & { displayY: number }> = [];
  const grouped = new Map<string, CaptionSegment[]>();
  const ungrouped: CaptionSegment[] = [];
  for (const cap of active) {
    if (cap.groupId) {
      const arr = grouped.get(cap.groupId) || [];
      arr.push(cap);
      grouped.set(cap.groupId, arr);
    } else {
      ungrouped.push(cap);
    }
  }
  for (const cap of ungrouped) result.push({ ...cap, displayY: BASE_Y });
  for (const [, group] of grouped) {
    group.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
    const totalHeight = group.length * GAP;
    const startY = BASE_Y - totalHeight / 2 + GAP / 2;
    group.forEach((cap, i) => result.push({ ...cap, displayY: startY + i * GAP }));
  }
  return result;
}

function getMotionProps(style: string) {
  switch (style) {
    case "bold-pop": case "karaoke":
      return { initial: { scale: 0.3, opacity: 0, y: 14 }, animate: { scale: [0.3, 1.22, 1], opacity: 1, y: 0 }, exit: { opacity: 0, scale: 0.85, transition: { duration: 0.08 } }, transition: { type: "spring" as const, stiffness: 500, damping: 22 } };
    case "energetic-flicker":
      return { initial: { opacity: 0, rotate: -4, scale: 0.85 }, animate: { opacity: [0, 1, 0.65, 1], rotate: [-4, 3, 0], scale: [0.85, 1.06, 1] }, exit: { opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.18 } };
    case "slide-in":
      return { initial: { x: -90, opacity: 0 }, animate: { x: 0, opacity: 1 }, exit: { x: 80, opacity: 0, transition: { duration: 0.1 } }, transition: { type: "spring" as const, stiffness: 380, damping: 28 } };
    case "zoom-pulse":
      return { initial: { scale: 0, opacity: 0 }, animate: { scale: [0, 1.35, 0.92, 1.06, 1], opacity: 1 }, exit: { scale: 0, opacity: 0, transition: { duration: 0.1 } }, transition: { type: "tween" as const, duration: 0.42 } };
    case "shake":
      return { initial: { opacity: 0, x: 0 }, animate: { opacity: 1, x: [0, -7, 7, -5, 5, -3, 3, 0] }, exit: { opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.32 } };
    case "bounce-drop":
      return { initial: { y: -60, opacity: 0 }, animate: { y: [-60, 8, -4, 2, 0], opacity: 1 }, exit: { y: 40, opacity: 0, transition: { duration: 0.1 } }, transition: { type: "tween" as const, duration: 0.5 } };
    case "glitch":
      return { initial: { opacity: 0, x: 0, skewX: 0 }, animate: { opacity: [0, 1, 0.7, 1, 0.8, 1], x: [0, -4, 6, -2, 3, 0], skewX: [0, -8, 5, -3, 0] }, exit: { opacity: 0, transition: { duration: 0.05 } }, transition: { type: "tween" as const, duration: 0.3 } };
    case "wave":
      return { initial: { y: 20, opacity: 0, rotate: -3 }, animate: { y: [20, -6, 3, -1, 0], opacity: 1, rotate: [-3, 2, -1, 0] }, exit: { y: -15, opacity: 0, transition: { duration: 0.1 } }, transition: { type: "tween" as const, duration: 0.5 } };
    case "neon-glow":
      return { initial: { opacity: 0, scale: 0.9 }, animate: { opacity: [0, 1, 0.7, 1], scale: [0.9, 1.05, 1] }, exit: { opacity: 0, transition: { duration: 0.15 } }, transition: { type: "tween" as const, duration: 0.4 } };
    case "spin-in":
      return { initial: { rotate: -180, scale: 0, opacity: 0 }, animate: { rotate: 0, scale: 1, opacity: 1 }, exit: { rotate: 90, scale: 0, opacity: 0, transition: { duration: 0.1 } }, transition: { type: "spring" as const, stiffness: 200, damping: 18 } };
    case "elastic":
      return { initial: { scaleX: 0, opacity: 0 }, animate: { scaleX: [0, 1.3, 0.85, 1.1, 1], opacity: 1 }, exit: { scaleX: 0, opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.45 } };
    case "fade-scale":
      return { initial: { opacity: 0, scale: 1.4 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.8, transition: { duration: 0.12 } }, transition: { type: "tween" as const, duration: 0.35 } };
    case "stomp":
      return { initial: { scale: 3, opacity: 0 }, animate: { scale: [3, 0.9, 1.05, 1], opacity: 1 }, exit: { scale: 0.5, opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.25 } };
    default:
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.12 } };
  }
}

function PreviewCaptionBlock({
  cap, displayY, currentTime, isSelected, onSelect,
}: {
  cap: CaptionSegment; displayY: number; currentTime: number; isSelected: boolean; onSelect: () => void;
}) {
  const chunks = getChunks(cap.text);
  if (chunks.length === 0) return null;

  const chunkDur = getChunkDur(cap);
  const rawIdx = Math.floor((currentTime - cap.start) / chunkDur);
  const chunkIdx = clamp(rawIdx, 0, chunks.length - 1);
  const rawChunk = chunks[chunkIdx];

  const fontInfo = FONT_MAP[cap.fontFamily ?? "russo-one"] ?? FONT_MAP["russo-one"];
  const isKaraoke = cap.style === "karaoke";
  const isFlicker = cap.style === "energetic-flicker";
  const isTypewriter = cap.style === "typewriter";
  const isNeon = cap.style === "neon-glow";
  const isGlitch = cap.style === "glitch";

  let displayChunk = rawChunk;
  let showCursor = false;
  if (isTypewriter) {
    const timeInChunk = Math.max(0, currentTime - (cap.start + chunkIdx * chunkDur));
    const visibleCount = Math.min(rawChunk.length, Math.floor(timeInChunk / 0.05) + 1);
    displayChunk = rawChunk.slice(0, visibleCount);
    showCursor = visibleCount < rawChunk.length;
  }

  const charCount = displayChunk.length;
  const scaledFontSize = charCount > 12 ? Math.max(8, Math.round(cap.fontSize * (12 / charCount))) : charCount > 8 ? Math.max(8, Math.round(cap.fontSize * 0.85)) : cap.fontSize;
  const textTransform = fontInfo.caps ? ("uppercase" as const) : ("none" as const);
  const wordColor = isKaraoke ? (cap.highlightColor || "#FFE033") : cap.color;

  const textShadow = isFlicker
    ? `-3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 0 22px ${cap.color}`
    : isTypewriter
    ? `-2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000, 0 0 10px rgba(0,230,255,0.35)`
    : isNeon
    ? `0 0 7px ${wordColor}, 0 0 20px ${wordColor}, 0 0 40px ${wordColor}, 0 0 80px ${wordColor}, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000`
    : isGlitch
    ? `-3px -3px 0 #ff0040, 3px 3px 0 #00ffff, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000`
    : `-3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 3px 18px rgba(0,0,0,0.9)`;

  const motionProps = getMotionProps(cap.style);

  return (
    <div
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      style={{
        position: "absolute", left: "50%", top: `${displayY}%`,
        transform: "translateX(-50%) translateY(-50%)", zIndex: 10,
        display: "flex", justifyContent: "center", cursor: "pointer",
      }}
    >
      <motion.div key={`${cap.id}-${chunkIdx}`} {...motionProps}>
        <span
          style={{
            fontFamily: fontInfo.css, fontSize: `${scaledFontSize}px`, fontWeight: "bold",
            color: wordColor, textShadow, textTransform, whiteSpace: "nowrap", userSelect: "none",
            outline: isSelected ? "2px solid hsl(var(--primary))" : "none",
            outlineOffset: "4px", borderRadius: "4px",
          }}
        >
          {displayChunk}
          {showCursor && <span className="animate-pulse ml-0.5">▌</span>}
        </span>
      </motion.div>
    </div>
  );
}

export function UnifiedEditor() {
  const { 
    captions, addCaption, updateCaption, removeCaption, 
    videoUrl, videoFile, setVideoFile, setCurrentStep,
    trimStart, trimEnd, videoSegments 
  } = useCaptionStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [effectiveTime, setEffectiveTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const segIndexRef = useRef(0);
  const [selectedCaptionId, setSelectedCaptionId] = useState<string | null>(null);
  const [showCaptionList, setShowCaptionList] = useState(true);
  const [bulkText, setBulkText] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"quick" | "list">("quick");

  const segments = useMemo(
    () => getPlayableSegments(videoSegments, trimStart, trimEnd, duration),
    [videoSegments, trimStart, trimEnd, duration]
  );
  const totalDur = totalEffectiveDuration(segments);
  const effectiveDuration = totalDur || duration;

  const selectedCaption = captions.find(c => c.id === selectedCaptionId) ?? null;

  // Dropzone for video upload
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles && acceptedFiles.length > 0) {
      setVideoFile(acceptedFiles[0]);
    }
  }, [setVideoFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'video/mp4': ['.mp4'],
      'video/quicktime': ['.mov'],
      'video/webm': ['.webm']
    },
    maxFiles: 1,
    noClick: !!videoFile,
    noDrag: !!videoFile
  });

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const currentSegments = segments;
    const onTime = () => {
      const t = v.currentTime;
      const currentSegIdx = segIndexRef.current;
      const seg = currentSegments[currentSegIdx];
      if (seg && t >= seg.end - 0.03) {
        const nextIdx = currentSegIdx + 1;
        if (nextIdx < currentSegments.length) {
          segIndexRef.current = nextIdx;
          v.currentTime = currentSegments[nextIdx].start;
        } else {
          v.pause();
          segIndexRef.current = currentSegments.length - 1;
        }
      }
      setEffectiveTime(realToEffective(v.currentTime, currentSegments));
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onLoaded = () => {
      setDuration(v.duration);
      if (currentSegments.length > 0) {
        v.currentTime = currentSegments[0].start;
        segIndexRef.current = 0;
      }
    };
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
  }, [segments]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      v.pause();
    } else {
      const effT = realToEffective(v.currentTime, segments);
      if (effT >= totalDur - 0.1) {
        segIndexRef.current = 0;
        v.currentTime = segments[0]?.start ?? 0;
      }
      v.play();
    }
  }, [isPlaying, segments, totalDur]);

  const restart = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    segIndexRef.current = 0;
    v.currentTime = segments[0]?.start ?? 0;
    v.play();
  }, [segments]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const effT = parseFloat(e.target.value);
    const realT = effectiveToReal(effT, segments);
    const segIdx = findSegmentIndex(realT, segments);
    if (segIdx >= 0) segIndexRef.current = segIdx;
    setEffectiveTime(effT);
    if (videoRef.current) videoRef.current.currentTime = realT;
  }, [segments]);

  // Caption helpers
  const randomCap = () => ({
    style: randomFrom(AUTO_STYLES),
    fontFamily: randomFrom(ALL_FONTS),
    color: randomFrom(ALL_COLORS),
    highlightColor: randomFrom(ALL_COLORS),
    fontSize: 20,
    outline: true,
    posX: 50,
    posY: 75,
    wordDuration: 1.2,
    groupId: null as string | null,
  });

  const splitToLines = (text: string): string[] => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word.slice(0, MAX_CHARS);
      } else if ((current + " " + word).length <= MAX_CHARS) {
        current += " " + word;
      } else {
        lines.push(current);
        current = word.slice(0, MAX_CHARS);
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  const handleAutoSplit = () => {
    if (!bulkText.trim()) return;
    const lines = splitToLines(bulkText);
    let currentTime = 0;
    lines.forEach((line) => {
      const dur = 1.2;
      if (currentTime + dur <= effectiveDuration + 0.5) {
        addCaption({ text: line, start: currentTime, end: currentTime + dur, ...randomCap() });
      }
      currentTime += dur + 0.05;
    });
    setBulkText("");
  };

  const handleAddNew = () => {
    const lastEnd = captions.length > 0 ? captions[captions.length - 1].end : 0;
    const newStart = lastEnd + 0.1;
    if (newStart < effectiveDuration) {
      addCaption({ text: "NEW CAPTION", start: newStart, end: Math.min(newStart + 1.2, effectiveDuration), ...randomCap() });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleGroup = () => {
    if (selectedIds.size < 2) return;
    const groupId = Math.random().toString(36).substr(2, 6);
    const selected = captions.filter((c) => selectedIds.has(c.id));
    const earliestStart = Math.min(...selected.map((c) => c.start));
    const latestEnd = Math.max(...selected.map((c) => c.end));
    for (const cap of selected) {
      updateCaption(cap.id, { groupId, start: earliestStart, end: latestEnd });
    }
    setSelectedIds(new Set());
  };

  const handleUngroup = () => {
    for (const id of selectedIds) {
      updateCaption(id, { groupId: null });
    }
    setSelectedIds(new Set());
  };

  const groupColorMap = new Map<string, string>();
  let colorIdx = 0;
  for (const cap of captions) {
    if (cap.groupId && !groupColorMap.has(cap.groupId)) {
      groupColorMap.set(cap.groupId, GROUP_COLORS[colorIdx % GROUP_COLORS.length]);
      colorIdx++;
    }
  }

  const anySelectedHasGroup = [...selectedIds].some((id) => captions.find((c) => c.id === id)?.groupId);

  const stackedCaptions = getActiveCaptions(captions, effectiveTime);

  // No video uploaded state
  if (!videoFile) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl px-4"
      >
        <div
          {...getRootProps()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 text-center transition-all ${
            isDragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-card hover:border-primary/50"
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mb-4 h-16 w-16 text-muted-foreground" />
          <h2 className="mb-2 font-display text-2xl tracking-wide text-foreground">
            {isDragActive ? "Drop it like it's hot" : "Drag & Drop Video Here"}
          </h2>
          <p className="mb-6 text-sm text-muted-foreground">MP4, MOV, or WebM up to 500MB</p>
          <span className="rounded-xl bg-secondary px-6 py-3 font-bold text-foreground transition-colors hover:bg-secondary/70">
            Browse Files
          </span>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex max-w-6xl flex-col gap-6 px-4 lg:flex-row lg:items-start lg:justify-center lg:gap-8"
    >
      {/* Left: Video preview */}
      <div className="flex flex-col items-center gap-4">
        {/* Video info header */}
        <div className="flex w-full max-w-[270px] items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-foreground truncate max-w-[140px]">
              {videoFile.name}
            </span>
          </div>
          <button
            onClick={() => setVideoFile(null)}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {totalDur > 0 && totalDur < duration && (
          <div className="flex items-center gap-3 rounded-xl bg-primary/10 px-4 py-2 text-xs text-primary">
            <span>Edited: {formatTime(totalDur)} (from {formatTime(duration)})</span>
          </div>
        )}

        {/* Phone frame */}
        <div
          className="relative overflow-hidden rounded-3xl border-2 border-border bg-black"
          style={{ width: FRAME_W, height: FRAME_H }}
          onClick={() => setSelectedCaptionId(null)}
        >
          {videoUrl ? (
            <video ref={videoRef} src={videoUrl} className="h-full w-full object-cover" playsInline />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No video uploaded.
            </div>
          )}

          <AnimatePresence>
            {stackedCaptions.map((item) => (
              <PreviewCaptionBlock
                key={item.id}
                cap={item}
                displayY={item.displayY}
                currentTime={effectiveTime}
                isSelected={selectedCaptionId === item.id}
                onSelect={() => setSelectedCaptionId(item.id)}
              />
            ))}
          </AnimatePresence>
        </div>

        {/* Playback controls */}
        <div className="flex w-full max-w-[270px] items-center gap-2">
          <button onClick={restart} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70">
            <SkipBack className="h-4 w-4" />
          </button>
          <button onClick={togglePlay} className="rounded-lg bg-primary p-2 transition hover:bg-primary/90">
            {isPlaying ? <Pause className="h-4 w-4 text-primary-foreground" /> : <Play className="h-4 w-4 text-primary-foreground" />}
          </button>
          <input
            type="range" min={0} max={totalDur || 1} step="0.01" value={effectiveTime}
            onChange={handleSliderChange}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
          />
        </div>
        <div className="flex w-full max-w-[270px] justify-between text-xs text-muted-foreground">
          <span>{formatTime(effectiveTime)}</span>
          <span>{formatTime(totalDur || duration)}</span>
        </div>

        {segments.length > 1 && (
          <div className="flex w-full max-w-[270px] items-center gap-1">
            <span className="text-[10px] text-muted-foreground">{segments.length} segments</span>
            <div className="flex flex-1 gap-0.5">
              {segments.map((seg, i) => {
                const pct = ((seg.end - seg.start) / totalDur) * 100;
                return <div key={i} className="h-1 rounded-full bg-primary/60" style={{ width: `${pct}%` }} />;
              })}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex w-full max-w-[270px] justify-between pt-2">
          <button
            onClick={() => setCurrentStep(2)}
            className="rounded-xl bg-secondary px-5 py-3 font-display text-sm uppercase tracking-wider text-foreground transition-all hover:bg-secondary/70"
          >
            Trim Video
          </button>
          <button
            onClick={() => setCurrentStep(3)}
            disabled={captions.length === 0}
            className="rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-3 font-display text-base tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0"
          >
            Export
          </button>
        </div>
      </div>

      {/* Right: Caption tools */}
      <div className="w-full max-w-[380px] space-y-4">
        {/* Tabs */}
        <div className="flex gap-2 rounded-xl bg-secondary/50 p-1">
          <button
            onClick={() => setActiveTab("quick")}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              activeTab === "quick" 
                ? "bg-background text-foreground shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Quick Split
          </button>
          <button
            onClick={() => setActiveTab("list")}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              activeTab === "list" 
                ? "bg-background text-foreground shadow-sm" 
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Captions ({captions.length})
          </button>
        </div>

        {/* Quick Split Tab */}
        {activeTab === "quick" && (
          <div className="rounded-2xl border border-border bg-card p-5">
            {effectiveDuration > 0 && (
              <div className="mb-3 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
                <Film className="h-3.5 w-3.5" />
                <span>Video: {formatTime(effectiveDuration)} — captions fit within this</span>
              </div>
            )}
            <p className="mb-3 text-sm text-muted-foreground">
              Paste your caption text. Each line auto-splits into {MAX_CHARS}-char segments with random animations.
            </p>
            <textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder="Type or paste your captions here..."
              className="mb-4 h-32 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <button
              onClick={handleAutoSplit}
              disabled={!bulkText.trim()}
              className="w-full rounded-xl bg-primary px-6 py-3 font-display text-sm tracking-wider text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40"
            >
              AUTO SPLIT & ADD
            </button>
          </div>
        )}

        {/* Captions List Tab */}
        {activeTab === "list" && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm tracking-wide text-foreground">
                All Captions
              </h3>
              <div className="flex items-center gap-2">
                {selectedIds.size >= 2 && (
                  <button
                    onClick={handleGroup}
                    className="flex items-center gap-1 rounded-lg bg-primary/20 px-2 py-1 text-[10px] font-bold text-primary transition-colors hover:bg-primary/30"
                  >
                    <Link className="h-3 w-3" /> Group
                  </button>
                )}
                {anySelectedHasGroup && selectedIds.size > 0 && (
                  <button
                    onClick={handleUngroup}
                    className="flex items-center gap-1 rounded-lg bg-destructive/20 px-2 py-1 text-[10px] font-bold text-destructive transition-colors hover:bg-destructive/30"
                  >
                    <Unlink className="h-3 w-3" /> Ungroup
                  </button>
                )}
                <button
                  onClick={handleAddNew}
                  className="flex items-center gap-1 rounded-lg bg-secondary px-2 py-1.5 text-[10px] font-bold text-foreground transition-colors hover:bg-secondary/70"
                >
                  <Plus className="h-3 w-3" /> Add
                </button>
              </div>
            </div>

            {selectedIds.size > 0 && (
              <p className="mb-2 text-[10px] text-muted-foreground">
                {selectedIds.size} selected — {selectedIds.size >= 2 ? "click Group to stack" : "select 1 more to group"}
              </p>
            )}

            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {captions.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No captions yet. Use Quick Split or add manually.
                </p>
              )}
              {captions.map((cap, idx) => {
                const isSelected = selectedIds.has(cap.id);
                const groupColor = cap.groupId ? groupColorMap.get(cap.groupId) : undefined;
                return (
                  <div
                    key={cap.id}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/10"
                        : selectedCaptionId === cap.id
                        ? "border-primary/50 bg-primary/5"
                        : "border-border bg-background"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(cap.id)}
                      className="h-3 w-3 accent-primary"
                    />
                    {groupColor && (
                      <span
                        className="h-2 w-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: groupColor }}
                      />
                    )}
                    <span className="text-[10px] font-bold text-primary">{idx + 1}</span>
                    <button
                      onClick={() => {
                        setSelectedCaptionId(cap.id);
                        const realT = effectiveToReal(cap.start + CAPTION_DELAY, segments);
                        const segIdx = findSegmentIndex(realT, segments);
                        if (segIdx >= 0) segIndexRef.current = segIdx;
                        setEffectiveTime(cap.start + CAPTION_DELAY);
                        if (videoRef.current) videoRef.current.currentTime = realT;
                      }}
                      className="min-w-0 flex-1 truncate text-left text-xs text-foreground hover:text-primary"
                    >
                      {cap.text}
                    </button>
                    <span className="text-[10px] text-muted-foreground">{cap.start.toFixed(1)}s</span>
                    <button
                      onClick={() => removeCaption(cap.id)}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Caption Editor */}
        <div>
          <button
            onClick={() => setShowCaptionList(!showCaptionList)}
            className="mb-2 flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-secondary/50"
          >
            <span className="flex items-center gap-2">
              <Pencil className="h-4 w-4 text-primary" />
              Style Editor
            </span>
            {showCaptionList ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showCaptionList && (
            selectedCaption ? (
              <PreviewCaptionEditor
                caption={selectedCaption}
                onClose={() => setSelectedCaptionId(null)}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
                Click a caption on the video or select from the list to edit styling
              </div>
            )
          )}
        </div>
      </div>
    </motion.div>
  );
}
