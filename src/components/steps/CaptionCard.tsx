import { type CaptionSegment, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { Trash2, ChevronDown, Type, Palette, Sparkles, Settings2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

const STYLE_OPTIONS: { value: StylePreset; label: string }[] = [
  { value: "bold-pop", label: "Bold Pop" },
  { value: "karaoke", label: "Karaoke" },
  { value: "typewriter", label: "Typewriter" },
  { value: "slide-in", label: "Slide In" },
  { value: "zoom-pulse", label: "Zoom" },
  { value: "energetic-flicker", label: "Flicker" },
  { value: "shake", label: "Shake" },
  { value: "clean-modern", label: "Clean" },
  { value: "bounce-drop", label: "Bounce" },
  { value: "glitch", label: "Glitch" },
  { value: "wave", label: "Wave" },
  { value: "neon-glow", label: "Neon" },
  { value: "spin-in", label: "Spin" },
  { value: "elastic", label: "Elastic" },
  { value: "fade-scale", label: "Fade" },
  { value: "stomp", label: "Stomp" },
  { value: "electric-surge", label: "Electric" },
  { value: "inferno-blaze", label: "Inferno" },
  { value: "frost-shatter", label: "Frost" },
  { value: "neon-flare", label: "Flare" },
  { value: "shockwave", label: "Shockwave" },
  { value: "plasma-burst", label: "Plasma" },
];

const FONT_OPTIONS: { value: FontChoice; label: string }[] = [
  { value: "russo-one", label: "Russo One" },
  { value: "bebas-neue", label: "Bebas Neue" },
  { value: "anton", label: "Anton" },
  { value: "bangers", label: "Bangers" },
  { value: "oswald", label: "Oswald" },
  { value: "permanent-marker", label: "Marker" },
  { value: "inter", label: "Inter" },
  { value: "righteous", label: "Righteous" },
  { value: "bungee", label: "Bungee" },
  { value: "passion-one", label: "Passion" },
  { value: "black-ops-one", label: "Black Ops" },
  { value: "alfa-slab", label: "Alfa Slab" },
  { value: "monoton", label: "Monoton" },
];

const COLOR_PALETTE = [
  "#FFE033", "#FF6B35", "#00E5FF", "#FF3366", "#7FFF00",
  "#FFFFFF", "#A855F7", "#F97316", "#EF4444", "#3B82F6",
  "#FACC15", "#14B8A6", "#000000", "#EC4899",
];

type ExpandedSection = "animation" | "font" | "colors" | "options" | null;

function getStyleLabel(style: StylePreset): string {
  return STYLE_OPTIONS.find(s => s.value === style)?.label ?? style;
}

function getFontLabel(font: FontChoice): string {
  return FONT_OPTIONS.find(f => f.value === font)?.label ?? font;
}

interface CaptionCardProps {
  caption: CaptionSegment;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<CaptionSegment>) => void;
  onRemove: () => void;
  /** Render a leading element (e.g. checkbox for Step3) */
  leading?: React.ReactNode;
  /** Optional group color indicator */
  groupColor?: string;
  /** Optional callback for tracking modifications */
  onModify?: (field: string, value: string) => void;
}

export function CaptionCard({
  caption,
  index,
  isActive,
  onSelect,
  onUpdate,
  onRemove,
  leading,
  groupColor,
  onModify,
}: CaptionCardProps) {
  const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);

  const toggleSection = (section: ExpandedSection) => {
    setExpandedSection(prev => prev === section ? null : section);
  };

  return (
    <div
      className={`group rounded-xl border transition-all duration-300 ease-in-out cursor-pointer ${
        isActive
          ? "border-primary/70 bg-gradient-to-br from-primary/10 to-primary/5 shadow-md shadow-primary/20 ring-1 ring-primary/30"
          : "border-border bg-card hover:border-primary/50 hover:bg-gradient-to-br hover:from-primary/8 hover:to-primary/3 hover:shadow-md hover:shadow-primary/15 hover:ring-1 hover:ring-primary/20"
      }`}
      onClick={onSelect}
    >
      {/* Header row */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {leading}
        {groupColor && (
          <span
            className="h-2 w-2 rounded-full flex-shrink-0 ring-2 ring-background"
            style={{ backgroundColor: groupColor }}
          />
        )}
        <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded text-[9px] font-bold transition-all duration-300 ${
          isActive
            ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm ring-1 ring-primary/30"
            : "bg-secondary text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary"
        }`}>
          {index + 1}
        </span>
        <input
          value={caption.text}
          onChange={(e) => { e.stopPropagation(); onUpdate({ text: e.target.value }); }}
          onClick={(e) => e.stopPropagation()}
          className="min-w-0 flex-1 bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <span className="rounded-md bg-secondary/60 px-1.5 py-0.5 text-[9px] font-mono text-muted-foreground whitespace-nowrap">
          {caption.start.toFixed(1)}–{caption.end.toFixed(1)}s
        </span>
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="rounded p-1 text-muted-foreground/50 opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Summary badges (always visible) */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 pb-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
            expandedSection === "animation"
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
              : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
          }`}
          onClick={(e) => { e.stopPropagation(); toggleSection("animation"); }}
        >
          <Sparkles className="h-2.5 w-2.5" />
          {getStyleLabel(caption.style)}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
            expandedSection === "font"
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
              : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
          }`}
          onClick={(e) => { e.stopPropagation(); toggleSection("font"); }}
        >
          <Type className="h-2.5 w-2.5" />
          {getFontLabel(caption.fontFamily)}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
            expandedSection === "colors"
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
              : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
          }`}
          onClick={(e) => { e.stopPropagation(); toggleSection("colors"); }}
        >
          <Palette className="h-2.5 w-2.5" />
          <span className="inline-flex gap-0.5">
            <span className="h-2.5 w-2.5 rounded-full border border-background/50" style={{ backgroundColor: caption.color }} />
            <span className="h-2.5 w-2.5 rounded-full border border-background/50" style={{ backgroundColor: caption.highlightColor }} />
          </span>
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
            expandedSection === "options"
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
              : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
          }`}
          onClick={(e) => { e.stopPropagation(); toggleSection("options"); }}
        >
          <Settings2 className="h-2.5 w-2.5" />
          {caption.fontSize}px
        </span>
      </div>

      {/* Expandable settings sections */}
      <AnimatePresence>
        {expandedSection && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/50 px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
              {expandedSection === "animation" && (
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Animation Style</label>
                  <div className="flex flex-wrap gap-1">
                    {STYLE_OPTIONS.map((s) => (
                      <button
                        key={s.value}
                        onClick={() => onUpdate({ style: s.value })}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold transition-all ${
                          caption.style === s.value
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {expandedSection === "font" && (
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Font Family</label>
                  <div className="flex flex-wrap gap-1">
                    {FONT_OPTIONS.map((f) => (
                      <button
                        key={f.value}
                        onClick={() => onUpdate({ fontFamily: f.value })}
                        className={`rounded-md px-2 py-1 text-[10px] font-bold transition-all ${
                          caption.fontFamily === f.value
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {expandedSection === "colors" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Text Color</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_PALETTE.map((c) => (
                        <button
                          key={c}
                          onClick={() => onUpdate({ color: c })}
                          className={`h-5 w-5 rounded-full border-2 transition-all hover:scale-110 ${
                            caption.color === c ? "border-primary scale-110 ring-1 ring-primary/30" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Highlight Color</label>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_PALETTE.map((c) => (
                        <button
                          key={c}
                          onClick={() => onUpdate({ highlightColor: c })}
                          className={`h-5 w-5 rounded-full border-2 transition-all hover:scale-110 ${
                            caption.highlightColor === c ? "border-primary scale-110 ring-1 ring-primary/30" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {expandedSection === "options" && (
                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Capitalize</label>
                    <Switch
                      checked={caption.capitalize}
                      onCheckedChange={(checked) => onUpdate({ capitalize: checked })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Duration <span className="text-primary">{(caption.wordDuration ?? 1.2).toFixed(1)}s</span>
                    </label>
                    <input
                      type="range" min={0.3} max={4} step={0.1}
                      value={caption.wordDuration ?? 1.2}
                      onChange={(e) => onUpdate({ wordDuration: parseFloat(e.target.value) })}
                      className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Size <span className="text-primary">{caption.fontSize}px</span>
                    </label>
                    <input
                      type="range" min={10} max={36} step={1}
                      value={caption.fontSize}
                      onChange={(e) => onUpdate({ fontSize: parseInt(e.target.value) })}
                      className="mt-1 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
