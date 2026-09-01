import { useState, useRef, useEffect, useCallback, useMemo, memo } from "react";
import { Fragment } from "react";
import { useCaptionStore, type CaptionSegment, type FontChoice, type StylePreset } from "@/lib/caption-context";
import { Play, Pause, SkipBack, Trash2, Volume2, VolumeX, Undo2, CircleAlert as AlertCircle } from "lucide-react";
import { formatTime } from "@/lib/format-time";
import { motion, AnimatePresence } from "framer-motion";
import { CaptionCard } from "./CaptionCard";
import { VFXLayer } from "@/components/VFXLayer";
import { HookEffectLayer } from "@/components/HookEffectLayer";
import { HookEffectsManager } from "./HookEffectsManager";
import {
  getPlayableSegments,
  totalEffectiveDuration,
  effectiveToReal,
  realToEffective,
  findSegmentIndex,
  type PlayableSegment,
} from "@/lib/segment-utils";

const ALL_STYLE_OPTIONS: StylePreset[] = [
  "bold-pop", "typewriter", "slide-in", "zoom-pulse",
  "energetic-flicker", "karaoke", "shake", "clean-modern",
  "bounce-drop", "glitch", "wave", "neon-glow",
  "spin-in", "elastic", "fade-scale", "stomp", "electric-surge",
  "inferno-blaze", "frost-shatter", "neon-flare", "shockwave", "plasma-burst",
];

const ALL_COLORS = [
  "#FFE033", "#FF6B35", "#00E5FF", "#FF3366", "#7FFF00",
  "#FFFFFF", "#A855F7", "#F97316", "#EF4444", "#3B82F6",
  "#FACC15", "#14B8A6",
];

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
  const GAP = 5;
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
    const totalHeight = (group.length - 1) * GAP;
    const startY = BASE_Y - totalHeight / 2;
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
      return { initial: { opacity: 0, x: -20 }, animate: { opacity: [0, 1, 0.4, 1], x: [-20, 8, -4, 0] }, exit: { opacity: 0, transition: { duration: 0.05 } }, transition: { type: "tween" as const, duration: 0.3 } };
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
    case "electric-surge":
      return {
        initial: { opacity: 0, scale: 0.4, y: -20 },
        animate: {
          opacity: [0, 0.3, 1, 0.95, 1],
          scale: [0.4, 1.3, 0.95, 1.08, 1],
          y: [-20, 8, -3, 2, 0],
          filter: [
            "blur(0px) brightness(0.5)",
            "blur(2px) brightness(2.2)",
            "blur(0px) brightness(1)",
            "blur(1px) brightness(1.8)",
            "blur(0px) brightness(1)"
          ],
          textShadow: [
            "0px 0px 0px rgba(0, 229, 255, 0)",
            "0px 0px 20px rgba(0, 229, 255, 1), 0px 0px 40px rgba(0, 229, 255, 0.6)",
            "0px 0px 10px rgba(0, 229, 255, 0.8), inset 0px 0px 15px rgba(0, 229, 255, 0.4)",
            "0px 0px 30px rgba(0, 229, 255, 1), 0px 0px 60px rgba(0, 229, 255, 0.5)",
            "0px 0px 15px rgba(0, 229, 255, 0.8), inset 0px 0px 10px rgba(0, 229, 255, 0.3)"
          ]
        },
        exit: {
          opacity: 0,
          scale: 1.2,
          filter: "blur(2px) brightness(0.3)",
          transition: { duration: 0.12 }
        },
        transition: { type: "tween" as const, duration: 0.55, ease: "easeOut" }
      };
    case "inferno-blaze":
      return {
        initial: { opacity: 0, scale: 0.3, y: -30, rotate: -15 },
        animate: {
          opacity: [0, 0.4, 1, 0.98, 1],
          scale: [0.3, 1.4, 0.92, 1.1, 1],
          y: [-30, 10, -4, 3, 0],
          rotate: [-15, 5, -2, 1, 0],
          filter: [
            "blur(0px) brightness(0.4) hue-rotate(-10deg)",
            "blur(3px) brightness(2.8) hue-rotate(20deg)",
            "blur(1px) brightness(1.2) hue-rotate(5deg)",
            "blur(2px) brightness(2.4) hue-rotate(15deg)",
            "blur(0px) brightness(1) hue-rotate(0deg)"
          ],
          textShadow: [
            "0px 0px 0px rgba(255, 107, 53, 0)",
            "0px 0px 25px rgba(255, 107, 53, 1), 0px 0px 50px rgba(255, 69, 0, 0.8)",
            "0px 0px 15px rgba(255, 107, 53, 0.8), inset 0px 0px 20px rgba(255, 200, 50, 0.4)",
            "0px 0px 35px rgba(255, 107, 53, 1), 0px 0px 70px rgba(255, 69, 0, 0.6)",
            "0px 0px 20px rgba(255, 107, 53, 0.8), inset 0px 0px 15px rgba(255, 140, 0, 0.3)"
          ]
        },
        exit: { opacity: 0, scale: 1.3, filter: "blur(3px) brightness(0.2) hue-rotate(30deg)", transition: { duration: 0.1 } },
        transition: { type: "tween" as const, duration: 0.5, ease: "easeOut" }
      };
    case "frost-shatter":
      return {
        initial: { opacity: 0, scale: 0.2, y: 25 },
        animate: {
          opacity: [0, 0.2, 1, 0.96, 1],
          scale: [0.2, 1.25, 0.98, 1.06, 1],
          y: [25, -8, 4, -1, 0],
          filter: [
            "blur(1px) brightness(0.6) saturate(0.5)",
            "blur(2px) brightness(1.9) saturate(1.2)",
            "blur(0px) brightness(1.1) saturate(1)",
            "blur(1px) brightness(1.7) saturate(1.1)",
            "blur(0px) brightness(1) saturate(1)"
          ],
          textShadow: [
            "0px 0px 0px rgba(0, 200, 255, 0)",
            "0px 0px 20px rgba(100, 220, 255, 1), 0px 0px 40px rgba(0, 150, 255, 0.7)",
            "0px 0px 15px rgba(100, 200, 255, 0.9), inset 0px 0px 20px rgba(150, 230, 255, 0.5)",
            "0px 0px 30px rgba(100, 220, 255, 1), 0px 0px 60px rgba(0, 180, 255, 0.6)",
            "0px 0px 18px rgba(100, 200, 255, 0.8), inset 0px 0px 12px rgba(150, 220, 255, 0.3)"
          ]
        },
        exit: { opacity: 0, scale: 0.8, filter: "blur(2px) brightness(0.4)", transition: { duration: 0.12 } },
        transition: { type: "tween" as const, duration: 0.52, ease: "easeOut" }
      };
    case "neon-flare":
      return {
        initial: { opacity: 0, scale: 0.5, x: -30 },
        animate: {
          opacity: [0, 0.2, 1, 0.94, 1],
          scale: [0.5, 1.15, 0.96, 1.05, 1],
          x: [-30, 12, -2, 1, 0],
          filter: [
            "blur(0px) brightness(0.3) contrast(0.8)",
            "blur(1px) brightness(2.5) contrast(2)",
            "blur(0px) brightness(1.3) contrast(1.2)",
            "blur(1px) brightness(2.2) contrast(1.8)",
            "blur(0px) brightness(1) contrast(1)"
          ],
          textShadow: [
            "0px 0px 0px rgba(255, 0, 200, 0)",
            "0px 0px 25px rgba(255, 0, 150, 1), 0px 0px 40px rgba(255, 100, 255, 0.8)",
            "0px 0px 15px rgba(200, 50, 255, 0.8), inset 0px 0px 18px rgba(255, 100, 255, 0.4)",
            "0px 0px 35px rgba(255, 50, 200, 1), 0px 0px 65px rgba(255, 100, 255, 0.6)",
            "0px 0px 20px rgba(200, 50, 255, 0.8), inset 0px 0px 14px rgba(255, 100, 255, 0.3)"
          ]
        },
        exit: { opacity: 0, scale: 1.2, filter: "blur(2px) brightness(0.2)", transition: { duration: 0.1 } },
        transition: { type: "tween" as const, duration: 0.48, ease: "easeOut" }
      };
    case "shockwave":
      return {
        initial: { opacity: 0, scale: 1.5, y: 0 },
        animate: {
          opacity: [0, 0.5, 1, 0.97, 1],
          scale: [1.5, 0.85, 1.02, 0.98, 1],
          y: [0, -15, 5, -2, 0],
          filter: [
            "blur(3px) brightness(0.7)",
            "blur(1px) brightness(2.3)",
            "blur(0px) brightness(1.1)",
            "blur(1px) brightness(2)",
            "blur(0px) brightness(1)"
          ],
          textShadow: [
            "0px 0px 0px rgba(255, 255, 255, 0)",
            "0px 0px 30px rgba(255, 255, 255, 1), 0px 0px 60px rgba(200, 200, 255, 0.7)",
            "0px 0px 15px rgba(200, 200, 255, 0.9), inset 0px 0px 25px rgba(255, 255, 200, 0.4)",
            "0px 0px 40px rgba(255, 255, 255, 1), 0px 0px 80px rgba(150, 150, 255, 0.6)",
            "0px 0px 22px rgba(200, 200, 255, 0.8), inset 0px 0px 18px rgba(255, 255, 150, 0.3)"
          ]
        },
        exit: { opacity: 0, scale: 0.7, filter: "blur(3px) brightness(0.2)", transition: { duration: 0.11 } },
        transition: { type: "tween" as const, duration: 0.54, ease: "easeOut" }
      };
    case "plasma-burst":
      return {
        initial: { opacity: 0, scale: 0.35, rotate: 20 },
        animate: {
          opacity: [0, 0.35, 1, 0.96, 1],
          scale: [0.35, 1.35, 0.94, 1.09, 1],
          rotate: [20, -10, 3, -1, 0],
          filter: [
            "blur(1px) brightness(0.4) saturate(1.5)",
            "blur(2px) brightness(2.6) saturate(2)",
            "blur(0px) brightness(1.2) saturate(1.3)",
            "blur(1px) brightness(2.3) saturate(1.8)",
            "blur(0px) brightness(1) saturate(1)"
          ],
          textShadow: [
            "0px 0px 0px rgba(200, 0, 255, 0)",
            "0px 0px 22px rgba(200, 100, 255, 1), 0px 0px 45px rgba(150, 50, 255, 0.8)",
            "0px 0px 15px rgba(180, 100, 255, 0.9), inset 0px 0px 22px rgba(200, 150, 255, 0.5)",
            "0px 0px 32px rgba(200, 100, 255, 1), 0px 0px 65px rgba(150, 50, 255, 0.7)",
            "0px 0px 18px rgba(180, 100, 255, 0.85), inset 0px 0px 16px rgba(200, 150, 255, 0.35)"
          ]
        },
        exit: { opacity: 0, scale: 1.25, filter: "blur(2px) brightness(0.25)", transition: { duration: 0.11 } },
        transition: { type: "tween" as const, duration: 0.56, ease: "easeOut" }
      };
    default:
      return { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0, transition: { duration: 0.08 } }, transition: { type: "tween" as const, duration: 0.12 } };
  }
}

// Comparison function for memo that only cares about caption data and props,
// not callback references, to prevent video reset when colors change
function arePropsEqual(prevProps: any, nextProps: any) {
  return (
    prevProps.cap.id === nextProps.cap.id &&
    prevProps.cap.text === nextProps.cap.text &&
    prevProps.cap.start === nextProps.cap.start &&
    prevProps.cap.end === nextProps.cap.end &&
    prevProps.cap.style === nextProps.cap.style &&
    prevProps.cap.fontFamily === nextProps.cap.fontFamily &&
    prevProps.cap.color === nextProps.cap.color &&
    prevProps.cap.highlightColor === nextProps.cap.highlightColor &&
    prevProps.cap.outlineColor === nextProps.cap.outlineColor &&
    prevProps.cap.vfxEffect === nextProps.cap.vfxEffect &&
    prevProps.cap.fontSize === nextProps.cap.fontSize &&
    prevProps.cap.outline === nextProps.cap.outline &&
    prevProps.cap.glowEnabled === nextProps.cap.glowEnabled &&
    prevProps.cap.posX === nextProps.cap.posX &&
    prevProps.cap.posY === nextProps.cap.posY &&
    prevProps.cap.wordDuration === nextProps.cap.wordDuration &&
    prevProps.cap.groupId === nextProps.cap.groupId &&
    prevProps.cap.capitalize === nextProps.cap.capitalize &&
    prevProps.displayY === nextProps.displayY &&
    prevProps.currentTime === nextProps.currentTime &&
    prevProps.isSelected === nextProps.isSelected
  );
}

const PreviewCaptionBlock = memo(function PreviewCaptionBlock({
  cap, displayY, currentTime, isSelected, onSelect, onDragStart, onDragEnd,
}: {
  cap: CaptionSegment; displayY: number; currentTime: number; isSelected: boolean; onSelect: () => void;
  onDragStart: () => void;
  onDragEnd: (id: string, posX: number, posY: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });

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
  const textTransform = cap.capitalize ? ("uppercase" as const) : ("none" as const);
  const baseColor = cap.color;
  const highlightColor = cap.highlightColor || "#FFE033";
  const displayWords = displayChunk.split(/(\s+)/);
  const wordCount = displayWords.filter((word) => word.trim()).length;
  const highlightedWordCount = isKaraoke
    ? Math.min(wordCount, Math.floor((Math.max(0, currentTime - (cap.start + chunkIdx * chunkDur)) / chunkDur) * wordCount) + 1)
    : 0;

  // Use highlight color for glow effects when outline is enabled
  const glowColor = cap.glowEnabled ? cap.highlightColor : "transparent";
  const outlineColor = cap.outline ? (cap.outlineColor || "#000000") : "transparent";

  // Build text shadow - outline toggle controls whether glow is applied
  let textShadow: string;

  if (isFlicker) {
    // Flicker: always has glow effect in shadow, outline controls which color
    const flickerGlow = cap.glowEnabled ? glowColor : "transparent";
    textShadow = `-3px -3px 0 ${outlineColor}, 3px -3px 0 ${outlineColor}, -3px 3px 0 ${outlineColor}, 3px 3px 0 ${outlineColor}, 0 0 22px ${flickerGlow}`;
  } else if (isTypewriter) {
    // Typewriter: outline controls glow color (highlight vs none)
    const typewriterGlow = glowColor;
    textShadow = `-2px -2px 0 ${outlineColor}, 2px -2px 0 ${outlineColor}, -2px 2px 0 ${outlineColor}, 2px 2px 0 ${outlineColor}${cap.glowEnabled ? `, 0 0 10px ${typewriterGlow}` : ""}`;
  } else if (isNeon) {
    // Neon: glow and outline are independently controlled
    if (cap.glowEnabled) {
      textShadow = `0 0 7px ${glowColor}, 0 0 20px ${glowColor}, 0 0 40px ${glowColor}, 0 0 80px ${glowColor}, -2px -2px 0 ${outlineColor}, 2px -2px 0 ${outlineColor}, -2px 2px 0 ${outlineColor}, 2px 2px 0 ${outlineColor}`;
    } else {
      textShadow = `-2px -2px 0 ${outlineColor}, 2px -2px 0 ${outlineColor}, -2px 2px 0 ${outlineColor}, 2px 2px 0 ${outlineColor}`;
    }
  } else if (isGlitch) {
    // Glitch: outline controls additional glow layer
    textShadow = `-4px -2px 0 #ff0040, 4px 2px 0 #00ffff, -2px -2px 0 ${outlineColor}, 2px -2px 0 ${outlineColor}, -2px 2px 0 ${outlineColor}, 2px 2px 0 ${outlineColor}`;
    if (cap.glowEnabled) {
      textShadow += `, 0 0 18px ${glowColor}`;
    }
  } else {
    // Default shadow: outline controls whether glow/highlight is added
    textShadow = `-3px -3px 0 ${outlineColor}, 3px -3px 0 ${outlineColor}, -3px 3px 0 ${outlineColor}, 3px 3px 0 ${outlineColor}, 0 3px 18px rgba(0,0,0,0.9)`;
    if (cap.glowEnabled) {
      textShadow += `, 0 0 15px ${glowColor}, 0 0 30px ${glowColor}`;
    }
  }

  const motionProps = getMotionProps(cap.style);

  const isGrouped = !!cap.groupId;
  const usePosX = cap.posX ?? 50;
  const usePosY = isGrouped ? displayY : (cap.posY ?? displayY);

  return (
    <motion.div
      ref={containerRef}
      drag={isSelected}
      dragMomentum={false}
      dragElastic={0}
      onDragStart={() => {
        isDraggingRef.current = true;
        startPosRef.current = { x: usePosX, y: usePosY };
        onDragStart();
      }}
      onDragEnd={(_, info) => {
        isDraggingRef.current = false;
        const parent = containerRef.current?.parentElement;
        if (!parent) return;

        const parentRect = parent.getBoundingClientRect();
        const newPosX = clamp(startPosRef.current.x + (info.offset.x / parentRect.width) * 100, 5, 95);
        const newPosY = clamp(startPosRef.current.y + (info.offset.y / parentRect.height) * 100, 5, 95);
        onDragEnd(cap.id, newPosX, newPosY);
      }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (!isDraggingRef.current) {
          onSelect();
        }
      }}
      style={{
        position: "absolute", left: `${usePosX}%`, top: `${usePosY}%`,
        transform: "translateX(-50%) translateY(-50%)", zIndex: isSelected ? 20 : 10,
        display: "flex", justifyContent: "center", cursor: isSelected ? "grab" : "pointer",
      }}
      whileDrag={{ cursor: "grabbing" }}
    >
      <motion.div key={`${cap.id}-${chunkIdx}`} {...motionProps}>
        <span
          style={{
            fontFamily: fontInfo.css, fontSize: `${scaledFontSize}px`, fontWeight: "bold",
            color: baseColor, textShadow, textTransform, whiteSpace: "nowrap", userSelect: "none",
            outline: isSelected ? "2px solid hsl(var(--primary))" : "none",
            outlineOffset: "4px", borderRadius: "4px",
          }}
        >
          {displayWords.map((word, index) => {
            if (!isKaraoke || !word.trim()) return <Fragment key={`${word}-${index}`}>{word}</Fragment>;
            const wordIndex = displayWords.slice(0, index + 1).filter((item) => item.trim()).length;
            return (
              <span key={`${word}-${index}`} style={{ color: wordIndex <= highlightedWordCount ? highlightColor : baseColor }}>
                {word}
              </span>
            );
          })}
          {showCursor && <span className="animate-pulse ml-0.5">▌</span>}
        </span>
      </motion.div>
      <VFXLayer effect={cap.vfxEffect} isActive={currentTime >= cap.start && currentTime <= cap.end} />
      {isSelected && (
        <div className="absolute -top-5 left-1/2 -translate-x-1/2 rounded bg-primary px-1.5 py-0.5 text-[8px] font-bold text-primary-foreground whitespace-nowrap">
          Drag to move
        </div>
      )}
    </motion.div>
  );
}, arePropsEqual);

export function Step4Preview() {
  const { captions, updateCaption, removeCaption, currentMediaUrl, setCurrentStep, trimStart, trimEnd, videoSegments, undo, canUndo, hookSettings } = useCaptionStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [effectiveTime, setEffectiveTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const segIndexRef = useRef(0);
  const [selectedCaptionId, setSelectedCaptionId] = useState<string | null>(null);
  const dragStateRef = useRef({ wasPlaying: false, savedTime: 0 });
  const [lastModification, setLastModification] = useState<{ id: string; field: string; value: string; timestamp: number } | null>(null);

  const segments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
  const totalDur = totalEffectiveDuration(segments);

  const selectedCaption = captions.find(c => c.id === selectedCaptionId) ?? null;

  const handleDragStart = useCallback(() => {
    if (videoRef.current) {
      dragStateRef.current.wasPlaying = isPlaying;
      dragStateRef.current.savedTime = videoRef.current.currentTime;
      if (isPlaying) {
        videoRef.current.pause();
      }
    }
  }, [isPlaying]);

  const handleDragEnd = useCallback((id: string, posX: number, posY: number) => {
    // Resume from saved time BEFORE updating caption to avoid video reset
    if (videoRef.current && dragStateRef.current.wasPlaying) {
      videoRef.current.currentTime = dragStateRef.current.savedTime;
      videoRef.current.play();
    }
    // Update caption after restoring video state
    updateCaption(id, { posX, posY });
  }, [updateCaption]);

  const handleCaptionSelect = useCallback((captionId: string) => {
    setSelectedCaptionId(captionId);
    // Seek to the caption's start time
    const caption = captions.find(c => c.id === captionId);
    if (caption && videoRef.current) {
      const currentSegments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
      const realT = effectiveToReal(caption.start + CAPTION_DELAY, currentSegments);
      const segIdx = findSegmentIndex(realT, currentSegments);
      if (segIdx >= 0) segIndexRef.current = segIdx;
      setEffectiveTime(caption.start + CAPTION_DELAY);
      videoRef.current.currentTime = realT;
    }
  }, [captions, videoSegments, trimStart, trimEnd, duration]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => {
      const t = v.currentTime;
      const currentSegIdx = segIndexRef.current;
      const seg = segments[currentSegIdx];

      // Check if we're still within the current segment
      if (seg && (t < seg.start || t >= seg.end)) {
        // We've left the current segment, find the correct one
        const newSegIdx = findSegmentIndex(t, segments);
        if (newSegIdx >= 0) {
          // Found a valid segment
          segIndexRef.current = newSegIdx;
        } else if (t >= seg.end) {
          // We've passed the end of current segment, try next segment
          const nextIdx = currentSegIdx + 1;
          if (nextIdx < segments.length) {
            segIndexRef.current = nextIdx;
            v.currentTime = segments[nextIdx].start;
          } else {
            // No more segments, stop playback
            v.pause();
            segIndexRef.current = segments.length - 1;
          }
        }
      }
      setEffectiveTime(realToEffective(v.currentTime, segments));
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onLoaded = () => {
      setDuration(v.duration);
      if (segments.length > 0) {
        v.currentTime = segments[0].start;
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
  }, [videoSegments, trimStart, trimEnd, duration, currentMediaUrl]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) {
      v.pause();
    } else {
      const currentSegments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
      const effT = realToEffective(v.currentTime, currentSegments);
      if (effT >= totalDur - 0.1) {
        segIndexRef.current = 0;
        v.currentTime = currentSegments[0]?.start ?? 0;
      }
      v.play();
    }
  }, [isPlaying, videoSegments, trimStart, trimEnd, duration, totalDur]);

  const restart = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    segIndexRef.current = 0;
    const currentSegments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
    v.currentTime = currentSegments[0]?.start ?? 0;
    v.play();
  }, [videoSegments, trimStart, trimEnd, duration]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const effT = parseFloat(e.target.value);
    const currentSegments = getPlayableSegments(videoSegments, trimStart, trimEnd, duration);
    const realT = effectiveToReal(effT, currentSegments);
    const segIdx = findSegmentIndex(realT, currentSegments);
    if (segIdx >= 0) segIndexRef.current = segIdx;
    setEffectiveTime(effT);
    if (videoRef.current) videoRef.current.currentTime = realT;
  }, [videoSegments, trimStart, trimEnd, duration]);

  const stackedCaptions = getActiveCaptions(captions, effectiveTime);
  const groupColorMap = new Map<string, string>();
  const groupColors = ["#FF6B35", "#00E5FF", "#A855F7", "#7FFF00", "#FF3366", "#FACC15", "#14B8A6"];
  captions.forEach((caption) => {
    if (caption.groupId && !groupColorMap.has(caption.groupId)) {
      groupColorMap.set(caption.groupId, groupColors[groupColorMap.size % groupColors.length]);
    }
  });

  return (
    <div className="mx-auto flex w-full max-w-full flex-col items-center gap-6 px-2 sm:px-4 md:max-w-6xl lg:flex-row lg:items-start lg:justify-center lg:gap-8">
      {/* Left: Video preview */}
      <div className="flex flex-col items-center gap-4">
        {totalDur > 0 && totalDur < duration && (
          <div className="flex items-center gap-3 rounded-xl bg-primary/10 px-4 py-2 text-sm text-primary">
            <span>Edited: {formatTime(totalDur)} (from {formatTime(duration)})</span>
          </div>
        )}

        {/* Phone frame */}
        <div
          className="relative overflow-hidden rounded-3xl border-2 border-border bg-black"
          style={{ width: FRAME_W, height: FRAME_H }}
          onClick={() => setSelectedCaptionId(null)}
        >
          {currentMediaUrl ? (
            <video ref={videoRef} src={currentMediaUrl} className="h-full w-full object-cover" playsInline muted={isMuted} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No video uploaded.
            </div>
          )}

          {/* Hook effect overlay - render first hook only */}
          {hookSettings.hooks.length > 0 && (() => {
            const hook = hookSettings.hooks[0];
            const isActive = effectiveTime >= hook.startTime && effectiveTime < hook.startTime + hook.duration;
            const timeInEffect = effectiveTime - hook.startTime;
            return (
              <HookEffectLayer
                key={hook.id}
                effect={hook.effect}
                isActive={isActive}
                duration={hook.duration}
                timeInEffect={Math.max(0, timeInEffect)}
              />
            );
          })()}

          <AnimatePresence>
            {stackedCaptions.map((item) => (
              <PreviewCaptionBlock
                key={item.id}
                cap={item}
                displayY={item.displayY}
                currentTime={effectiveTime}
                isSelected={selectedCaptionId === item.id}
                onSelect={() => setSelectedCaptionId(item.id)}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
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
          <button onClick={() => setIsMuted(!isMuted)} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70">
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button onClick={undo} disabled={!canUndo} className="rounded-lg bg-secondary p-2 transition hover:bg-secondary/70 disabled:opacity-40" title="Undo">
            <Undo2 className="h-4 w-4" />
          </button>
          <input
            type="range" min={0} max={totalDur || 1} step="0.01" value={effectiveTime}
            onChange={handleSliderChange}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
          />
        </div>
        <div className="flex w-full max-w-[270px] justify-between text-xs text-muted-foreground">
          <span>{formatTime(effectiveTime)}</span>
          <span>{formatTime(totalDur)}</span>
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
            onClick={() => setCurrentStep(1)}
            className="rounded-xl bg-secondary px-5 py-3 font-display text-sm uppercase tracking-wider text-foreground transition-all hover:bg-secondary/70"
          >
            ← Edit
          </button>
          <button
            onClick={() => setCurrentStep(3)}
            className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40"
          >
            Export →
          </button>
        </div>
      </div>

      {/* Right: All captions with inline editing */}
      <div className="w-full min-w-0 flex-1">
        <h3 className="mb-3 font-display text-sm tracking-wide text-foreground">
          All Captions ({captions.length})
        </h3>
        <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
          {captions.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No captions yet.</p>
          )}
          {captions.map((cap, i) => {
            const groupSize = cap.groupId ? captions.filter((caption) => caption.groupId === cap.groupId).length : 0;
            const visibilityStatus = totalDur > 0 && cap.start >= totalDur
              ? "outside" as const
              : totalDur > 0 && cap.end > totalDur
                ? "partly" as const
                : undefined;
            return (
              <CaptionCard
                key={cap.id}
                caption={cap}
                index={i}
                isActive={selectedCaptionId === cap.id}
                onSelect={() => handleCaptionSelect(cap.id)}
                onUpdate={(updates) => updateCaption(cap.id, updates)}
                onRemove={() => removeCaption(cap.id)}
                groupColor={cap.groupId ? groupColorMap.get(cap.groupId) : undefined}
                groupSize={groupSize}
                visibilityStatus={visibilityStatus}
                leading={
                  <input
                    type="checkbox"
                    checked={selectedCaptionId === cap.id}
                    onChange={() => handleCaptionSelect(cap.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="h-5 w-5 cursor-pointer rounded border-primary/50 bg-primary/20 accent-primary"
                    aria-label={`Select caption ${i + 1}`}
                  />
                }
              />
            );
          })}
        </div>

        {/* Hook Effects Manager */}
        <HookEffectsManager totalDuration={totalDur} />
      </div>
    </div>
  );
}
