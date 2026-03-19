import { useState, useRef, useEffect, useCallback } from "react";
import { useCaptionStore, type CaptionSegment, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { Play, Pause, SkipBack, ChevronUp, ChevronDown, Trash2, Scissors, ArrowLeftToLine, ArrowRightToLine, RotateCcw } from "lucide-react";
import { formatTime } from "@/lib/format-time";
import { motion, AnimatePresence } from "framer-motion";
import { VideoSegmentTimeline } from "./VideoSegmentTimeline";

const FRAME_W = 270;
const FRAME_H = 480;
const MAX_CHARS = 20;


function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

const FONT_MAP: Record<FontChoice, { css: string; label: string; sample: string; caps: boolean }> = {
  "russo-one": { css: "'Russo One', sans-serif", label: "Russo One", sample: "AXE", caps: true },
  "bebas-neue": { css: "'Bebas Neue', cursive", label: "Bebas Neue", sample: "AXE", caps: true },
  "anton": { css: "'Anton', sans-serif", label: "Anton", sample: "AXE", caps: true },
  "bangers": { css: "'Bangers', cursive", label: "Bangers", sample: "AXE", caps: true },
  "oswald": { css: "'Oswald', sans-serif", label: "Oswald", sample: "AXE", caps: true },
  "permanent-marker": { css: "'Permanent Marker', cursive", label: "Marker", sample: "Axe", caps: false },
  "inter": { css: "Inter, sans-serif", label: "Inter", sample: "AXE", caps: false },
  "righteous": { css: "'Righteous', cursive", label: "Righteous", sample: "Axe", caps: false },
  "bungee": { css: "'Bungee', cursive", label: "Bungee", sample: "AXE", caps: true },
  "passion-one": { css: "'Passion One', cursive", label: "Passion", sample: "AXE", caps: true },
  "black-ops-one": { css: "'Black Ops One', cursive", label: "Black Ops", sample: "AXE", caps: true },
  "alfa-slab": { css: "'Alfa Slab One', cursive", label: "Alfa Slab", sample: "AXE", caps: true },
  "monoton": { css: "'Monoton', cursive", label: "Monoton", sample: "AXE", caps: false },
};

const PRESETS: { value: StylePreset; label: string; emoji: string }[] = [
  { value: "bold-pop", label: "Bold Pop", emoji: "💥" },
  { value: "karaoke", label: "Karaoke", emoji: "🎤" },
  { value: "energetic-flicker", label: "Flicker", emoji: "⚡" },
  { value: "clean-modern", label: "Clean", emoji: "✨" },
  { value: "typewriter", label: "Typewriter", emoji: "⌨️" },
  { value: "slide-in", label: "Slide In", emoji: "➡️" },
  { value: "zoom-pulse", label: "Zoom", emoji: "🔍" },
  { value: "shake", label: "Shake", emoji: "🔥" },
  { value: "bounce-drop", label: "Bounce", emoji: "🏀" },
  { value: "glitch", label: "Glitch", emoji: "📺" },
  { value: "wave", label: "Wave", emoji: "🌊" },
  { value: "neon-glow", label: "Neon", emoji: "💡" },
  { value: "spin-in", label: "Spin", emoji: "🌀" },
  { value: "elastic", label: "Elastic", emoji: "🪀" },
  { value: "fade-scale", label: "Fade", emoji: "🫧" },
  { value: "stomp", label: "Stomp", emoji: "👊" },
];

const HIGHLIGHT_COLORS = [
  { value: "#FFE033", label: "Gold" },
  { value: "#FF6B35", label: "Fire" },
  { value: "#00E5FF", label: "Cyan" },
  { value: "#FF3366", label: "Pink" },
  { value: "#7FFF00", label: "Lime" },
  { value: "#FFFFFF", label: "White" },
  { value: "#A855F7", label: "Purple" },
  { value: "#F97316", label: "Orange" },
  { value: "#EF4444", label: "Red" },
  { value: "#3B82F6", label: "Blue" },
  { value: "#FACC15", label: "Yellow" },
  { value: "#14B8A6", label: "Teal" },
];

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
  // Find the earliest start of any caption NOT in this group that starts after the group's start
  const groupCaps = captions.filter(c => c.groupId === groupId);
  const groupStart = Math.min(...groupCaps.map(c => c.start));
  let nextStart = Infinity;
  for (const cap of captions) {
    if (cap.groupId !== groupId && cap.start > groupStart) {
      nextStart = Math.min(nextStart, cap.start);
    }
  }
  if (nextStart === Infinity) {
    // No next caption; use max effective end of group members
    return Math.max(...groupCaps.map(c => getEffectiveEnd(c)));
  }
  return nextStart;
}

function getActiveCaptions(
  captions: CaptionSegment[],
  rawT: number
): Array<CaptionSegment & { displayY: number }> {
  const BASE_Y = 75;
  const GAP = 6;
  const t = rawT - CAPTION_DELAY;
  if (t < 0) return [];

  const result: Array<CaptionSegment & { displayY: number }> = [];

  // Find all active captions
  const active: CaptionSegment[] = [];
  for (const cap of captions) {
    if (cap.groupId) {
      // Grouped: stagger appearance, stay until group end
      const groupCaps = captions.filter(c => c.groupId === cap.groupId);
      groupCaps.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
      const idx = groupCaps.indexOf(cap);
      const staggeredStart = cap.start + idx * GROUP_STAGGER;
      const groupEnd = getGroupEndTime(cap.groupId, captions);
      if (t >= staggeredStart && t < groupEnd) {
        active.push(cap);
      }
    } else {
      const effEnd = getEffectiveEnd(cap);
      if (t >= cap.start && t < effEnd) {
        active.push(cap);
      }
    }
  }

  // Group by groupId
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

  for (const cap of ungrouped) {
    result.push({ ...cap, displayY: BASE_Y });
  }

  for (const [, group] of grouped) {
    group.sort((a, b) => captions.indexOf(a) - captions.indexOf(b));
    const totalHeight = group.length * GAP;
    const startY = BASE_Y - totalHeight / 2 + GAP / 2;
    group.forEach((cap, i) => {
      result.push({ ...cap, displayY: startY + i * GAP });
    });
  }

  return result;
}

function getMotionProps(style: StylePreset) {
  switch (style) {
    case "bold-pop":
    case "karaoke":
      return {
        initial: { scale: 0.3, opacity: 0, y: 14 },
        animate: { scale: [0.3, 1.22, 1], opacity: 1, y: 0 },
        exit: { opacity: 0, scale: 0.85, transition: { duration: 0.08 } },
        transition: { type: "spring" as const, stiffness: 500, damping: 22 },
      };
    case "energetic-flicker":
      return {
        initial: { opacity: 0, rotate: -4, scale: 0.85 },
        animate: { opacity: [0, 1, 0.65, 1], rotate: [-4, 3, 0], scale: [0.85, 1.06, 1] },
        exit: { opacity: 0, transition: { duration: 0.08 } },
        transition: { type: "tween" as const, duration: 0.18 },
      };
    case "slide-in":
      return {
        initial: { x: -90, opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: 80, opacity: 0, transition: { duration: 0.1 } },
        transition: { type: "spring" as const, stiffness: 380, damping: 28 },
      };
    case "zoom-pulse":
      return {
        initial: { scale: 0, opacity: 0 },
        animate: { scale: [0, 1.35, 0.92, 1.06, 1], opacity: 1 },
        exit: { scale: 0, opacity: 0, transition: { duration: 0.1 } },
        transition: { type: "tween" as const, duration: 0.42 },
      };
    case "shake":
      return {
        initial: { opacity: 0, x: 0 },
        animate: { opacity: 1, x: [0, -7, 7, -5, 5, -3, 3, 0] },
        exit: { opacity: 0, transition: { duration: 0.08 } },
        transition: { type: "tween" as const, duration: 0.32 },
      };
    case "bounce-drop":
      return {
        initial: { y: -60, opacity: 0 },
        animate: { y: [-60, 8, -4, 2, 0], opacity: 1 },
        exit: { y: 40, opacity: 0, transition: { duration: 0.1 } },
        transition: { type: "tween" as const, duration: 0.5 },
      };
    case "glitch":
      return {
        initial: { opacity: 0, x: 0, skewX: 0 },
        animate: { opacity: [0, 1, 0.7, 1, 0.8, 1], x: [0, -4, 6, -2, 3, 0], skewX: [0, -8, 5, -3, 0] },
        exit: { opacity: 0, transition: { duration: 0.05 } },
        transition: { type: "tween" as const, duration: 0.3 },
      };
    case "wave":
      return {
        initial: { y: 20, opacity: 0, rotate: -3 },
        animate: { y: [20, -6, 3, -1, 0], opacity: 1, rotate: [-3, 2, -1, 0] },
        exit: { y: -15, opacity: 0, transition: { duration: 0.1 } },
        transition: { type: "tween" as const, duration: 0.5 },
      };
    case "neon-glow":
      return {
        initial: { opacity: 0, scale: 0.9 },
        animate: { opacity: [0, 1, 0.7, 1], scale: [0.9, 1.05, 1] },
        exit: { opacity: 0, transition: { duration: 0.15 } },
        transition: { type: "tween" as const, duration: 0.4 },
      };
    case "spin-in":
      return {
        initial: { rotate: -180, scale: 0, opacity: 0 },
        animate: { rotate: 0, scale: 1, opacity: 1 },
        exit: { rotate: 90, scale: 0, opacity: 0, transition: { duration: 0.1 } },
        transition: { type: "spring" as const, stiffness: 200, damping: 18 },
      };
    case "elastic":
      return {
        initial: { scaleX: 0, opacity: 0 },
        animate: { scaleX: [0, 1.3, 0.85, 1.1, 1], opacity: 1 },
        exit: { scaleX: 0, opacity: 0, transition: { duration: 0.08 } },
        transition: { type: "tween" as const, duration: 0.45 },
      };
    case "fade-scale":
      return {
        initial: { opacity: 0, scale: 1.4 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0, scale: 0.8, transition: { duration: 0.12 } },
        transition: { type: "tween" as const, duration: 0.35 },
      };
    case "stomp":
      return {
        initial: { scale: 3, opacity: 0 },
        animate: { scale: [3, 0.9, 1.05, 1], opacity: 1 },
        exit: { scale: 0.5, opacity: 0, transition: { duration: 0.08 } },
        transition: { type: "tween" as const, duration: 0.25 },
      };
    default:
      return {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: { duration: 0.08 } },
        transition: { type: "tween" as const, duration: 0.12 },
      };
  }
}

interface CaptionBlockProps {
  cap: CaptionSegment;
  displayY: number;
  currentTime: number;
  isSelected: boolean;
  isPaused: boolean;
  isEditing: boolean;
  onBodyMouseDown: (e: React.MouseEvent) => void;
  onCornerMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
  onTextChange: (text: string) => void;
  onEditDone: () => void;
}

function CaptionBlock({
  cap, displayY, currentTime, isSelected, isPaused, isEditing, onBodyMouseDown, onCornerMouseDown, onDoubleClick, onTextChange, onEditDone,
}: CaptionBlockProps) {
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

  let displayChunk = rawChunk;
  let showCursor = false;
  if (isTypewriter) {
    const timeInChunk = Math.max(0, currentTime - (cap.start + chunkIdx * chunkDur));
    const TYPING_SPEED = 0.05;
    const visibleCount = Math.min(rawChunk.length, Math.floor(timeInChunk / TYPING_SPEED) + 1);
    displayChunk = rawChunk.slice(0, visibleCount);
    showCursor = visibleCount < rawChunk.length;
  }

  // Auto-scale font size: reduce when more characters are shown
  const charCount = displayChunk.length;
  const scaledFontSize = charCount > 12
    ? Math.max(8, Math.round(cap.fontSize * (12 / charCount)))
    : charCount > 8
    ? Math.max(8, Math.round(cap.fontSize * 0.85))
    : cap.fontSize;

  const textTransform = fontInfo.caps ? ("uppercase" as const) : ("none" as const);
  const wordColor = isKaraoke ? (cap.highlightColor || "#FFE033") : cap.color;

  const isNeon = cap.style === "neon-glow";
  const isGlitch = cap.style === "glitch";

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
      style={{
        position: "absolute",
        left: "50%",
        top: `${displayY}%`,
        transform: "translateX(-50%) translateY(-50%)",
        zIndex: isSelected ? 20 : 10,
        display: "flex",
        justifyContent: "center",
      }}
    >
    <motion.div
      key={`${cap.id}-${isEditing ? 'edit' : chunkIdx}`}
      {...(isEditing ? { initial: { opacity: 1 }, animate: { opacity: 1 } } : motionProps)}
      style={{
        cursor: isPaused ? (isEditing ? "text" : "grab") : "default",
      }}
      onMouseDown={isEditing ? undefined : onBodyMouseDown}
      onDoubleClick={isPaused ? onDoubleClick : undefined}
    >
      {isSelected && isPaused && (
        <>
          <div className="absolute inset-0 rounded border-2 border-dashed border-primary/60" />
          {[
            "top-0 left-0", "top-0 right-0", "bottom-0 left-0", "bottom-0 right-0"
          ].map((cls, i) => (
            <div
              key={i}
              className={`absolute ${cls}`}
              style={{ transform: "translate(-50%, -50%)" }}
              onMouseDown={(e) => { e.stopPropagation(); onCornerMouseDown(e); }}
            >
              <div className="h-3 w-3 rounded-full border-2 border-primary bg-background cursor-nwse-resize" />
            </div>
          ))}
        </>
      )}

      {isEditing ? (
        <input
          autoFocus
          value={cap.text}
          onChange={(e) => onTextChange(e.target.value)}
          onBlur={onEditDone}
          onKeyDown={(e) => { if (e.key === 'Enter') onEditDone(); }}
          style={{
            fontFamily: fontInfo.css,
            fontSize: `${scaledFontSize}px`,
            fontWeight: "bold",
            color: wordColor,
            textShadow,
            textTransform,
            whiteSpace: "nowrap",
            background: "rgba(0,0,0,0.5)",
            border: "1px solid rgba(255,255,255,0.4)",
            borderRadius: "4px",
            padding: "2px 6px",
            outline: "none",
            textAlign: "center",
            minWidth: "60px",
          }}
        />
      ) : (
        <span
          style={{
            fontFamily: fontInfo.css,
            fontSize: `${scaledFontSize}px`,
            fontWeight: "bold",
            color: wordColor,
            textShadow,
            textTransform,
            whiteSpace: "nowrap",
            userSelect: "none",
          }}
        >
          {displayChunk}
          {showCursor && (
            <span className="animate-pulse ml-0.5">▌</span>
          )}
        </span>
      )}
    </motion.div>
    </div>
  );
}

export function Step3Preview() {
  const {
    captions,
    setCaptions,
    updateCaption,
    removeCaption,
    videoUrl,
    setCurrentStep,
    trimStart,
    setTrimStart,
    trimEnd,
    setTrimEnd,
    videoSegments,
    addVideoSegment,
    setVideoSegments,
  } = useCaptionStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);

  const dragRef = useRef<{
    capId: string; startMouseX: number; startMouseY: number;
    startPosX: number; startPosY: number;
  } | null>(null);

  const resizeRef = useRef<{
    capId: string; startY: number; startFontSize: number;
  } | null>(null);

  const stackedCaptions = getActiveCaptions(captions, currentTime);
  const selectedCap = captions.find((c) => c.id === selectedId) ?? null;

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
  }, []);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    isPlaying ? v.pause() : v.play();
  };

  const restart = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play();
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (resizeRef.current) {
        const dy = resizeRef.current.startY - e.clientY;
        const newSize = clamp(resizeRef.current.startFontSize + Math.round(dy / 2), 8, 200);
        updateCaption(resizeRef.current.capId, { fontSize: newSize });
        return;
      }
      if (dragRef.current && frameRef.current) {
        const rect = frameRef.current.getBoundingClientRect();
        const dx = ((e.clientX - dragRef.current.startMouseX) / rect.width) * 100;
        const dy = ((e.clientY - dragRef.current.startMouseY) / rect.height) * 100;
        updateCaption(dragRef.current.capId, {
          posX: clamp(dragRef.current.startPosX + dx, 5, 95),
          posY: clamp(dragRef.current.startPosY + dy, 5, 95),
        });
      }
    };
    const onUp = () => { dragRef.current = null; resizeRef.current = null; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [updateCaption]);

  const onBodyMouseDown = useCallback((e: React.MouseEvent, capId: string) => {
    e.preventDefault(); e.stopPropagation();
    const cap = captions.find((c) => c.id === capId);
    if (!cap) return;
    setSelectedId(capId);
    dragRef.current = { capId, startMouseX: e.clientX, startMouseY: e.clientY, startPosX: cap.posX, startPosY: cap.posY };
  }, [captions]);

  const onCornerMouseDown = useCallback((e: React.MouseEvent, capId: string) => {
    e.preventDefault(); e.stopPropagation();
    const cap = captions.find((c) => c.id === capId);
    if (!cap) return;
    resizeRef.current = { capId, startY: e.clientY, startFontSize: cap.fontSize };
  }, [captions]);

  const nudgeY = (delta: number) => {
    if (!selectedCap) return;
    updateCaption(selectedCap.id, { posY: clamp(selectedCap.posY + delta, 5, 95) });
  };

  const handleSplitVideo = () => {
    if (!isPaused || duration === 0) return;

    const splitTime = currentTime;

    if (videoSegments.length === 0) {
      addVideoSegment(0, splitTime);
      addVideoSegment(splitTime, duration);
    } else {
      const segmentToSplit = videoSegments.find(
        seg => splitTime > seg.start && splitTime < seg.end
      );

      if (segmentToSplit) {
        const newSegments = videoSegments.filter(seg => seg.id !== segmentToSplit.id);

        newSegments.push({
          id: Math.random().toString(36).substr(2, 9),
          start: segmentToSplit.start,
          end: splitTime,
          selected: false
        });
        newSegments.push({
          id: Math.random().toString(36).substr(2, 9),
          start: splitTime,
          end: segmentToSplit.end,
          selected: true
        });

        setVideoSegments(newSegments.sort((a, b) => a.start - b.start));
      }
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 lg:flex-row">
      {/* LEFT: phone frame */}
      <div className="flex flex-col items-center gap-3">
        <div className="flex gap-2">
          <button onClick={() => nudgeY(-5)} disabled={!selectedCap}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary transition hover:bg-secondary/70 disabled:opacity-30">
            <ChevronUp className="h-5 w-5" />
          </button>
          <button onClick={() => nudgeY(5)} disabled={!selectedCap}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary transition hover:bg-secondary/70 disabled:opacity-30">
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={frameRef}
          className="relative overflow-hidden rounded-3xl border-2 border-border bg-black"
          style={{ width: FRAME_W, height: FRAME_H }}
          onClick={(e) => { if (e.target === frameRef.current) setSelectedId(null); }}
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
              <CaptionBlock
                key={item.id}
                cap={item}
                displayY={item.displayY}
                currentTime={currentTime}
                isSelected={selectedId === item.id}
                isPaused={isPaused}
                isEditing={editingId === item.id}
                onBodyMouseDown={(e) => onBodyMouseDown(e, item.id)}
                onCornerMouseDown={(e) => onCornerMouseDown(e, item.id)}
                onDoubleClick={() => { if (isPaused) setEditingId(item.id); }}
                onTextChange={(text) => updateCaption(item.id, { text })}
                onEditDone={() => setEditingId(null)}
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
          {/* Timeline with trim markers */}
          <div className="relative flex-1">
            {/* Trim region overlay */}
            {duration > 0 && (
              <div className="absolute inset-0 flex items-center pointer-events-none">
                <div className="relative h-1.5 w-full rounded-full">
                  {trimStart > 0 && (
                    <div
                      className="absolute top-0 left-0 h-full rounded-l-full bg-destructive/30"
                      style={{ width: `${(trimStart / duration) * 100}%` }}
                    />
                  )}
                  {trimEnd !== null && trimEnd < duration && (
                    <div
                      className="absolute top-0 right-0 h-full rounded-r-full bg-destructive/30"
                      style={{ width: `${((duration - trimEnd) / duration) * 100}%` }}
                    />
                  )}
                </div>
              </div>
            )}
            <input
              type="range" min="0" max={duration || 1} step="0.01" value={currentTime}
              onChange={(e) => {
                const t = parseFloat(e.target.value);
                setCurrentTime(t);
                if (videoRef.current) videoRef.current.currentTime = t;
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
            />
          </div>
        </div>
        <div className="flex w-full max-w-[270px] justify-between text-xs text-muted-foreground">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Video Editing Toolbar */}
        <div className="w-full max-w-[270px] rounded-xl border border-border bg-card p-2">
          <p className="mb-2 text-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Video Edit</p>
          <div className="grid grid-cols-4 gap-1">
            <button
              onClick={() => {
                setTrimStart(currentTime);
                if (trimEnd !== null && currentTime >= trimEnd) setTrimEnd(null);
              }}
              className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
              title="Set trim start at playhead"
            >
              <ArrowLeftToLine className="h-3.5 w-3.5" />
              In
            </button>
            <button
              onClick={() => {
                setTrimEnd(currentTime);
                if (currentTime <= trimStart) setTrimStart(0);
              }}
              className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
              title="Set trim end at playhead"
            >
              <ArrowRightToLine className="h-3.5 w-3.5" />
              Out
            </button>
            <button
              onClick={() => {
                if (!isPaused) return;
                const splitTime = currentTime;
                // Split any caption that spans the current time
                const newCaptions = [...captions];
                const toAdd: CaptionSegment[] = [];
                for (const cap of newCaptions) {
                  if (cap.start < splitTime && cap.end > splitTime) {
                    const secondHalf: CaptionSegment = {
                      ...cap,
                      id: Math.random().toString(36).substr(2, 9),
                      start: splitTime,
                    };
                    cap.end = splitTime;
                    toAdd.push(secondHalf);
                  }
                }
                setCaptions([...newCaptions, ...toAdd].sort((a, b) => a.start - b.start));
              }}
              disabled={!isPaused}
              className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground disabled:opacity-30"
              title="Split caption at playhead"
            >
              <Scissors className="h-3.5 w-3.5" />
              Split
            </button>
            <button
              onClick={() => {
                setTrimStart(0);
                setTrimEnd(null);
              }}
              className="flex flex-col items-center gap-0.5 rounded-lg bg-secondary px-1 py-1.5 text-[10px] font-bold text-muted-foreground transition hover:bg-secondary/70 hover:text-foreground"
              title="Reset trim points"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
          {(trimStart > 0 || trimEnd !== null) && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-primary/10 px-2 py-1 text-[10px] text-primary">
              <span>Trim: {formatTime(trimStart)} – {formatTime(trimEnd ?? duration)}</span>
              <span>{formatTime((trimEnd ?? duration) - trimStart)} total</span>
            </div>
          )}
        </div>

        <p className="max-w-[270px] text-center text-xs text-muted-foreground">
          Pause and select a caption. Drag to move · double-click to edit text · drag corners to resize.
        </p>

        {/* Video Segment Timeline */}
        <VideoSegmentTimeline
          duration={duration}
          currentTime={currentTime}
          isPaused={isPaused}
          onSplitVideo={handleSplitVideo}
        />
      </div>

      {/* RIGHT: settings panel */}
      <div className="flex-1 space-y-4">
        {/* Caption list */}
        <div className="rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between px-4 py-3">
            <h3 className="font-display text-sm tracking-wide">Segments</h3>
            <span className="text-xs text-muted-foreground">{captions.length} total</span>
          </div>
          <div className="max-h-40 overflow-y-auto">
            {captions.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">No captions. Go back to add some.</p>
            )}
            {captions.map((cap, idx) => {
              const preset = PRESETS.find((p) => p.value === cap.style);
              return (
                <button
                  key={cap.id}
                  onClick={() => {
                    setSelectedId(cap.id);
                    // Jump video to this segment's start time
                    const seekTime = cap.start;
                    setCurrentTime(seekTime);
                    if (videoRef.current) {
                      videoRef.current.currentTime = seekTime;
                      videoRef.current.pause();
                    }
                  }}
                  className={`flex w-full items-center gap-3 border-l-2 px-4 py-2.5 text-left transition-colors ${
                    selectedId === cap.id
                      ? "border-primary bg-primary/15"
                      : "border-transparent hover:bg-secondary/50"
                  }`}
                >
                  <span className="text-xs font-bold text-primary">{idx + 1}</span>
                  <span className="text-sm">{preset?.emoji}</span>
                  <span className="flex-1 truncate text-sm">{cap.text || "(empty)"}</span>
                  <span className="text-xs text-muted-foreground">
                    {cap.start.toFixed(1)}s – {cap.end.toFixed(1)}s
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-caption editor */}
        {selectedCap ? (
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm tracking-wide">Edit Caption</h3>
              <button
                onClick={() => { removeCaption(selectedCap.id); setSelectedId(null); }}
                className="p-1 text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Text */}
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Text</span>
                <span>{selectedCap.text.length} chars</span>
              </div>
              <input
                value={selectedCap.text}
                onChange={(e) => updateCaption(selectedCap.id, { text: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-display text-base uppercase tracking-wide focus:border-primary focus:outline-none"
              />
            </div>

            {/* Timing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">Start (s)</label>
                <input
                  type="number" step="0.1" value={selectedCap.start}
                  onChange={(e) => updateCaption(selectedCap.id, { start: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted-foreground">End (s)</label>
                <input
                  type="number" step="0.1" value={selectedCap.end}
                  onChange={(e) => updateCaption(selectedCap.id, { end: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Animation */}
            <div>
              <p className="mb-2 text-xs text-muted-foreground">Animation</p>
              <div className="grid grid-cols-4 gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => updateCaption(selectedCap.id, { style: p.value })}
                    className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-xs font-bold uppercase tracking-wide transition-all ${
                      selectedCap.style === p.value
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{p.emoji}</span>
                    <span>{p.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font family */}
            <div>
              <p className="mb-2 text-xs text-muted-foreground">Font</p>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.entries(FONT_MAP) as [FontChoice, typeof FONT_MAP[FontChoice]][]).map(([id, info]) => (
                  <button
                    key={id}
                    onClick={() => updateCaption(selectedCap.id, { fontFamily: id })}
                    className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-center transition-all ${
                      (selectedCap.fontFamily ?? "russo-one") === id
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span style={{ fontFamily: info.css }}>{info.sample}</span>
                    <span className="text-[10px]">{info.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Font size */}
            <div>
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Font Size</span>
                <span>{selectedCap.fontSize}px</span>
              </div>
              <input
                type="range" min="8" max="80" step="1" value={selectedCap.fontSize}
                onChange={(e) => updateCaption(selectedCap.id, { fontSize: parseInt(e.target.value) })}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
              />
            </div>

            {/* Text Color */}
            <div>
              <p className="mb-2 text-xs text-muted-foreground">Text Color</p>
              <div className="flex flex-wrap gap-2">
                {HIGHLIGHT_COLORS.map((hc) => (
                  <button
                    key={hc.value}
                    onClick={() => updateCaption(selectedCap.id, { color: hc.value })}
                    className={`h-7 w-7 rounded-full border-2 transition-all ${
                      selectedCap.color === hc.value
                        ? "scale-125 border-foreground shadow-lg"
                        : "border-transparent hover:scale-110 hover:border-foreground/50"
                    }`}
                    style={{ backgroundColor: hc.value }}
                  />
                ))}
              </div>
            </div>

            {/* Highlight color for karaoke */}
            {(selectedCap.style === "karaoke" || selectedCap.style === "typewriter") && (
              <div>
                <p className="mb-2 text-xs text-muted-foreground">
                  {selectedCap.style === "typewriter" ? "Cursor Color" : "Highlight Color"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {HIGHLIGHT_COLORS.map((hc) => (
                    <button
                      key={hc.value}
                      onClick={() => updateCaption(selectedCap.id, { highlightColor: hc.value })}
                      className={`h-7 w-7 rounded-full border-2 transition-all ${
                        selectedCap.highlightColor === hc.value
                          ? "scale-125 border-foreground shadow-lg"
                          : "border-transparent hover:scale-110 hover:border-foreground/50"
                      }`}
                      style={{ backgroundColor: hc.value }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Position */}
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground">Position</span>
              <button onClick={() => nudgeY(-5)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary transition hover:bg-secondary/70">
                <ChevronUp className="h-4 w-4" />
              </button>
              <button onClick={() => nudgeY(5)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary transition hover:bg-secondary/70">
                <ChevronDown className="h-4 w-4" />
              </button>
              <span className="text-xs text-muted-foreground">
                Y: {Math.round(selectedCap.posY)}% · X: {Math.round(selectedCap.posX)}%
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <p className="text-3xl">☝️</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Select a segment from the list above to edit its settings.
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between pt-2">
          <button
            onClick={() => setCurrentStep(2)}
            className="rounded-xl bg-secondary px-5 py-3 font-display text-sm uppercase tracking-wider text-foreground transition-all hover:bg-secondary/70"
          >
            ← Back
          </button>
          <button
            onClick={() => setCurrentStep(4)}
            className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
          >
            Next: Export →
          </button>
        </div>
      </div>
    </div>
  );
}
