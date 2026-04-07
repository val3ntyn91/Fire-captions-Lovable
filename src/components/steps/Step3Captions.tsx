import { useState, useRef, useEffect } from "react";
import { useCaptionStore, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { Plus, Trash2, Link, Unlink, Film } from "lucide-react";
import { motion } from "framer-motion";
import { formatTime } from "@/lib/format-time";
import { getPlayableSegments, totalEffectiveDuration } from "@/lib/segment-utils";

const MAX_CHARS = 20;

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

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const GROUP_COLORS = ["#FF6B35", "#00E5FF", "#A855F7", "#7FFF00", "#FF3366", "#FACC15", "#14B8A6"];

export function Step3Captions() {
  const { captions, addCaption, updateCaption, removeCaption, setCurrentStep, videoUrl, trimStart, trimEnd, videoSegments } = useCaptionStore();
  const [bulkText, setBulkText] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [defaultDuration, setDefaultDuration] = useState(0.8);
  const [defaultSize, setDefaultSize] = useState(20);

  const applyDefaultDuration = () => {
    captions.forEach((cap) => updateCaption(cap.id, { wordDuration: defaultDuration }));
  };

  const applyDefaultSize = () => {
    captions.forEach((cap) => updateCaption(cap.id, { fontSize: defaultSize }));
  };

  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoDuration, setVideoDuration] = useState(0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onLoaded = () => setVideoDuration(v.duration);
    v.addEventListener("loadedmetadata", onLoaded);
    return () => v.removeEventListener("loadedmetadata", onLoaded);
  }, [videoUrl]);

  // Use segment-utils to calculate true effective duration (respects splits + deletes + trim)
  const segments = getPlayableSegments(videoSegments, trimStart, trimEnd, videoDuration);
  const effectiveDuration = totalEffectiveDuration(segments);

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
    capitalize: false,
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
      const duration = 1.2;
      // Only add captions that fit within the edited video duration
      if (currentTime + duration <= effectiveDuration + 0.5) {
        addCaption({ text: line, start: currentTime, end: currentTime + duration, ...randomCap() });
      }
      currentTime += duration + 0.05;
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

    // Group duration = longest individual caption (they stack, so only need the max)
    const maxDuration = Math.max(...selected.map((c) => c.end - c.start));
    const newGroupEnd = earliestStart + maxDuration;
    const timeSaved = latestEnd - newGroupEnd;

    // Apply group to selected captions — all share the compressed time window
    for (const cap of selected) {
      updateCaption(cap.id, { groupId, start: earliestStart, end: newGroupEnd });
    }

    // Shift all captions that come after the group earlier by the time saved
    if (timeSaved > 0) {
      const nonSelected = captions.filter((c) => !selectedIds.has(c.id));
      for (const cap of nonSelected) {
        if (cap.start >= earliestStart + maxDuration || cap.start >= latestEnd) {
          updateCaption(cap.id, { start: cap.start - timeSaved, end: cap.end - timeSaved });
        }
      }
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-2"
    >
      {/* Hidden video for duration */}
      {videoUrl && <video ref={videoRef} src={videoUrl} className="hidden" preload="metadata" />}

      {/* Defaults bar */}
      <div className="col-span-full rounded-2xl border border-border bg-card p-4">
        <h3 className="mb-3 font-display text-sm tracking-wide text-foreground">Default Settings for All Captions</h3>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[140px]">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Duration ({defaultDuration.toFixed(1)}s)
            </label>
            <input
              type="range"
              min={0.3}
              max={4}
              step={0.1}
              value={defaultDuration}
              onChange={(e) => setDefaultDuration(parseFloat(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
            />
          </div>
          <button
            onClick={applyDefaultDuration}
            disabled={captions.length === 0}
            className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
          >
            Apply Duration
          </button>
          <div className="flex-1 min-w-[140px]">
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Size ({defaultSize}px)
            </label>
            <input
              type="range"
              min={10}
              max={36}
              step={1}
              value={defaultSize}
              onChange={(e) => setDefaultSize(parseInt(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
            />
          </div>
          <button
            onClick={applyDefaultSize}
            disabled={captions.length === 0}
            className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
          >
            Apply Size
          </button>
        </div>
      </div>

      {/* Left: Quick Split */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="mb-4 font-display text-lg tracking-wide text-foreground">Quick Split</h3>

        {/* Video info */}
        {effectiveDuration > 0 && (
          <div className="mb-4 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
            <Film className="h-3.5 w-3.5" />
            <span>Edited video: {formatTime(effectiveDuration)} — captions will fit within this duration</span>
          </div>
        )}

        <p className="mb-3 text-sm text-muted-foreground">
          Paste your full caption text below. Each line will be auto-split into {MAX_CHARS}-char segments with rotating animation styles.
        </p>
        <textarea
          value={bulkText}
          onChange={(e) => setBulkText(e.target.value)}
          placeholder="Type or paste your captions here..."
          className="mb-4 h-40 w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <button
          onClick={handleAutoSplit}
          disabled={!bulkText.trim()}
          className="w-full rounded-xl bg-primary px-6 py-3 font-display text-sm tracking-wider text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40"
        >
          AUTO SPLIT & ADD
        </button>
      </div>

      {/* Right: Caption List */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg tracking-wide text-foreground">
            Captions ({captions.length})
          </h3>
          <div className="flex items-center gap-2">
            {selectedIds.size >= 2 && (
              <button
                onClick={handleGroup}
                className="flex items-center gap-1 rounded-lg bg-primary/20 px-2.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/30"
                title="Group selected captions"
              >
                <Link className="h-3.5 w-3.5" /> Group
              </button>
            )}
            {anySelectedHasGroup && selectedIds.size > 0 && (
              <button
                onClick={handleUngroup}
                className="flex items-center gap-1 rounded-lg bg-destructive/20 px-2.5 py-1.5 text-xs font-bold text-destructive transition-colors hover:bg-destructive/30"
                title="Ungroup selected captions"
              >
                <Unlink className="h-3.5 w-3.5" /> Ungroup
              </button>
            )}
            <button
              onClick={handleAddNew}
              className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-foreground transition-colors hover:bg-secondary/70"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </div>

        {selectedIds.size > 0 && (
          <p className="mb-2 text-xs text-muted-foreground">
            {selectedIds.size} selected — {selectedIds.size >= 2 ? "click Group to stack them" : "select 1 more to group"}
          </p>
        )}

        <div className="max-h-[480px] space-y-3 overflow-y-auto pr-1">
          {captions.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No captions yet. Use Quick Split or add manually.
            </p>
          )}
          {captions.map((cap, idx) => {
            const isSelected = selectedIds.has(cap.id);
            const groupColor = cap.groupId ? groupColorMap.get(cap.groupId) : undefined;
            return (
              <div
                key={cap.id}
                className={`rounded-xl border p-3 transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background"
                }`}
              >
                {/* Row 1: checkbox, index, text, time, delete */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(cap.id)}
                    className="h-3.5 w-3.5 accent-primary"
                  />
                  {groupColor && (
                    <span
                      className="h-2.5 w-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: groupColor }}
                      title={`Group ${cap.groupId}`}
                    />
                  )}
                  <span className="text-[10px] font-bold text-primary">{idx + 1}</span>
                  <input
                    value={cap.text}
                    onChange={(e) => updateCaption(cap.id, { text: e.target.value })}
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-foreground focus:outline-none"
                  />
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">{cap.start.toFixed(1)}–{cap.end.toFixed(1)}s</span>
                  <button
                    onClick={() => removeCaption(cap.id)}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Row 2: Style pills */}
                <div className="mt-2 flex flex-wrap gap-1">
                  {AUTO_STYLES.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateCaption(cap.id, { style: s })}
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold transition-colors ${
                        cap.style === s
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\s/g, "")}
                    </button>
                  ))}
                </div>

                {/* Row 3: Colors + size */}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[9px] font-bold uppercase text-muted-foreground">Color</span>
                  <div className="flex gap-0.5">
                    {ALL_COLORS.map((c) => (
                      <button
                        key={c}
                        onClick={() => updateCaption(cap.id, { color: c })}
                        className={`h-3.5 w-3.5 rounded-full border transition-transform hover:scale-125 ${
                          cap.color === c ? "border-foreground scale-110" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <span className="ml-1 text-[9px] font-bold uppercase text-muted-foreground">Hi</span>
                  <div className="flex gap-0.5">
                    {ALL_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        onClick={() => updateCaption(cap.id, { highlightColor: c })}
                        className={`h-3.5 w-3.5 rounded-full border transition-transform hover:scale-125 ${
                          cap.highlightColor === c ? "border-foreground scale-110" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setCurrentStep(2)}
            className="rounded-xl px-6 py-3 font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Back
          </button>
          <button
            onClick={() => setCurrentStep(4)}
            disabled={captions.length === 0}
            className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0"
          >
            Next: Preview
          </button>
        </div>
      </div>
    </motion.div>
  );
}
