import { useState } from "react";
import { useCaptionStore, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { Plus, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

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

export function Step1Editor() {
  const { captions, addCaption, updateCaption, removeCaption, setCurrentStep } = useCaptionStore();
  const [bulkText, setBulkText] = useState("");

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
    lines.forEach((line, idx) => {
      const style = AUTO_STYLES[idx % AUTO_STYLES.length];
      const duration = 1.2;
      addCaption({ text: line, start: currentTime, end: currentTime + duration, ...defaultCap(style) });
      currentTime += duration + 0.05;
    });
    setBulkText("");
  };

  const handleAddNew = () => {
    const lastEnd = captions.length > 0 ? captions[captions.length - 1].end : 0;
    addCaption({ text: "NEW CAPTION", start: lastEnd + 0.1, end: lastEnd + 1.3, ...defaultCap() });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-2"
    >
      {/* Left: Quick Split */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="mb-4 font-display text-lg tracking-wide text-foreground">Quick Split</h3>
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
          <button
            onClick={handleAddNew}
            className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-xs font-bold text-foreground transition-colors hover:bg-secondary/70"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>

        <div className="max-h-64 space-y-2 overflow-y-auto">
          {captions.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No captions yet. Use Quick Split or add manually.
            </p>
          )}
          {captions.map((cap, idx) => (
            <div
              key={cap.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2"
            >
              <span className="text-xs font-bold text-primary">{idx + 1}</span>
              <input
                value={cap.text}
                onChange={(e) => updateCaption(cap.id, { text: e.target.value.slice(0, MAX_CHARS) })}
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground focus:outline-none"
              />
              <span className="text-xs text-muted-foreground">{cap.start.toFixed(1)}s</span>
              <button
                onClick={() => removeCaption(cap.id)}
                className="text-muted-foreground transition-colors hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => setCurrentStep(2)}
            disabled={captions.length === 0}
            className="rounded-xl bg-gradient-to-r from-primary to-accent px-8 py-4 font-display text-xl tracking-wider text-primary-foreground shadow-xl shadow-primary/20 transition-all hover:-translate-y-1 hover:shadow-primary/40 disabled:opacity-40 disabled:hover:translate-y-0"
          >
            Next: Upload
          </button>
        </div>
      </div>
    </motion.div>
  );
}
