import { type CaptionSegment, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { Trash2, ChevronDown, Type, Palette, Sparkles, Settings2, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { type VFXEffect } from "@/lib/caption-context";

const STYLE_OPTIONS: { value: StylePreset; label: string; emoji: string }[] = [
  { value: "bold-pop", label: "Bold Pop", emoji: "💥" },
  { value: "karaoke", label: "Karaoke", emoji: "🎤" },
  { value: "typewriter", label: "Typewriter", emoji: "⌨️" },
  { value: "slide-in", label: "Slide In", emoji: "➡️" },
  { value: "zoom-pulse", label: "Zoom", emoji: "🔍" },
  { value: "energetic-flicker", label: "Flicker", emoji: "✨" },
  { value: "shake", label: "Shake", emoji: "📳" },
  { value: "clean-modern", label: "Clean", emoji: "✓" },
  { value: "bounce-drop", label: "Bounce", emoji: "⬇️" },
  { value: "glitch", label: "Glitch", emoji: "📡" },
  { value: "wave", label: "Wave", emoji: "〰️" },
  { value: "neon-glow", label: "Neon", emoji: "💡" },
  { value: "spin-in", label: "Spin", emoji: "🌀" },
  { value: "elastic", label: "Elastic", emoji: "🪀" },
  { value: "fade-scale", label: "Fade", emoji: "👻" },
  { value: "stomp", label: "Stomp", emoji: "🦶" },
  { value: "electric-surge", label: "Electric", emoji: "⚡" },
  { value: "inferno-blaze", label: "Inferno", emoji: "🔥" },
  { value: "frost-shatter", label: "Frost", emoji: "❄️" },
  { value: "neon-flare", label: "Flare", emoji: "💜" },
  { value: "shockwave", label: "Shockwave", emoji: "💢" },
  { value: "plasma-burst", label: "Plasma", emoji: "🌌" },
];

const FONT_OPTIONS: { value: FontChoice; label: string; css: string }[] = [
  { value: "russo-one", label: "Russo One", css: "'Russo One', sans-serif" },
  { value: "bebas-neue", label: "Bebas Neue", css: "'Bebas Neue', cursive" },
  { value: "anton", label: "Anton", css: "'Anton', sans-serif" },
  { value: "bangers", label: "Bangers", css: "'Bangers', cursive" },
  { value: "oswald", label: "Oswald", css: "'Oswald', sans-serif" },
  { value: "permanent-marker", label: "Marker", css: "'Permanent Marker', cursive" },
  { value: "inter", label: "Inter", css: "Inter, sans-serif" },
  { value: "righteous", label: "Righteous", css: "'Righteous', cursive" },
  { value: "bungee", label: "Bungee", css: "'Bungee', cursive" },
  { value: "passion-one", label: "Passion", css: "'Passion One', cursive" },
  { value: "black-ops-one", label: "Black Ops", css: "'Black Ops One', cursive" },
  { value: "alfa-slab", label: "Alfa Slab", css: "'Alfa Slab One', cursive" },
  { value: "monoton", label: "Monoton", css: "'Monoton', cursive" },
];

const COLOR_PALETTE = [
  "#FFE033", "#FF6B35", "#00E5FF", "#FF3366", "#7FFF00",
  "#FFFFFF", "#A855F7", "#F97316", "#EF4444", "#3B82F6",
  "#FACC15", "#14B8A6", "#000000", "#EC4899",
];

const VFX_OPTIONS: { value: VFXEffect; label: string; emoji: string }[] = [
  { value: "none", label: "None", emoji: "○" },
  { value: "lightning", label: "Lightning", emoji: "⚡" },
  { value: "flames", label: "Flames", emoji: "🔥" },
  { value: "smoke", label: "Smoke", emoji: "💨" },
  { value: "sparks", label: "Sparks", emoji: "✨" },
  { value: "frost-particles", label: "Frost", emoji: "❄️" },
];

type ExpandedSection = "animation" | "font" | "colors" | "options" | "vfx" | null;

function getStyleLabel(style: StylePreset): string {
  return STYLE_OPTIONS.find(s => s.value === style)?.label ?? style;
}

function getStyleEmoji(style: StylePreset): string {
  return STYLE_OPTIONS.find(s => s.value === style)?.emoji ?? "✨";
}

function getFontLabel(font: FontChoice): string {
  return FONT_OPTIONS.find(f => f.value === font)?.label ?? font;
}

function getFontCSS(font: FontChoice): string {
  return FONT_OPTIONS.find(f => f.value === font)?.css ?? "Inter, sans-serif";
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
  groupColor?: string;
  groupSize?: number;
  visibilityStatus?: "partly" | "outside";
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
  groupSize = 0,
  visibilityStatus,
  onModify,
}: CaptionCardProps) {
  const [expandedSection, setExpandedSection] = useState<ExpandedSection>(null);

  const toggleSection = (section: ExpandedSection) => {
    setExpandedSection(prev => prev === section ? null : section);
  };

  return (
    <div
      style={groupColor && !visibilityStatus ? {
        borderColor: groupColor,
        backgroundColor: `color-mix(in srgb, ${groupColor} 14%, transparent)`,
      } : undefined}
      className={`group rounded-xl border transition-all duration-300 ease-in-out cursor-pointer ${
        visibilityStatus
          ? "border-destructive/60 bg-destructive/10"
          : groupColor
            ? ""
            : isActive
              ? "border-primary/70 bg-gradient-to-br from-primary/10 to-primary/5 shadow-md shadow-primary/20 ring-1 ring-primary/30"
              : "border-border bg-card hover:border-primary/50 hover:bg-gradient-to-br hover:from-primary/8 hover:to-primary/3 hover:shadow-md hover:shadow-primary/15 hover:ring-1 hover:ring-primary/20"
      }`}
      onClick={onSelect}
    >
      {/* Header row */}
      <div className="flex items-center gap-2 px-3 py-2.5">
        {leading}
        {groupColor && groupSize > 1 && (
          <span
            className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap ${visibilityStatus ? "bg-destructive/20 text-destructive" : ""}`}
            style={visibilityStatus ? undefined : { color: groupColor, backgroundColor: `color-mix(in srgb, ${groupColor} 18%, transparent)` }}
          >
            Grouped({groupSize})
          </span>
        )}
        {visibilityStatus && (
          <span className="rounded-md bg-destructive/20 px-1.5 py-0.5 text-[9px] font-bold text-destructive whitespace-nowrap">
            {visibilityStatus === "partly" ? "Partly visible" : "Not visible"}
          </span>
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
          className="min-w-0 flex-1 rounded-md border border-border/50 bg-background/20 px-1.5 py-1 text-sm font-medium text-foreground placeholder:text-muted-foreground transition-colors hover:border-primary/40 focus:border-primary/60 focus:bg-background/40 focus:outline-none"
        />
        <div className="flex items-center gap-1 text-[9px] text-muted-foreground whitespace-nowrap">
          <input type="number" min="0" step="0.1" value={caption.start.toFixed(1)}
            onChange={(e) => onUpdate({ start: Math.max(0, Number(e.target.value)) })}
            onClick={(e) => e.stopPropagation()}
            className="w-11 appearance-none rounded border border-border bg-background px-1 py-0.5 text-center text-[9px] text-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" aria-label="Caption start time" />
          <span>–</span>
          <input type="number" min="0" step="0.1" value={caption.end.toFixed(1)}
            onChange={(e) => onUpdate({ end: Math.max(caption.start + 0.1, Number(e.target.value)) })}
            onClick={(e) => e.stopPropagation()}
            className="w-11 appearance-none rounded border border-border bg-background px-1 py-0.5 text-center text-[9px] text-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" aria-label="Caption end time" />
          <span>s</span>
        </div>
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
          title={getStyleLabel(caption.style)}
        >
          <span className="text-[11px]">{STYLE_OPTIONS.find(s => s.value === caption.style)?.emoji || "✨"}</span>
          {getStyleLabel(caption.style)}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
            expandedSection === "font"
              ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
              : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
          }`}
          onClick={(e) => { e.stopPropagation(); toggleSection("font"); }}
          style={{ fontFamily: FONT_OPTIONS.find(f => f.value === caption.fontFamily)?.css }}
          title={getFontLabel(caption.fontFamily)}
        >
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
        {caption.vfxEffect !== "none" && (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold transition-all duration-300 ease-in-out cursor-pointer ${
              expandedSection === "vfx"
                ? "bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-sm scale-105"
                : "bg-secondary/80 text-muted-foreground hover:bg-gradient-to-br hover:from-primary/20 hover:to-primary/10 hover:text-primary hover:scale-105 hover:shadow-sm"
            }`}
            onClick={(e) => { e.stopPropagation(); toggleSection("vfx"); }}
          >
            <Zap className="h-2.5 w-2.5" />
            {VFX_OPTIONS.find(v => v.value === caption.vfxEffect)?.emoji} {VFX_OPTIONS.find(v => v.value === caption.vfxEffect)?.label}
          </span>
        )}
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
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10px] font-bold transition-all ${
                          caption.style === s.value
                            ? "bg-primary text-primary-foreground shadow-md ring-1 ring-primary/50"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                        title={s.label}
                      >
                        <span className="text-sm">{s.emoji}</span>
                        <span>{s.label}</span>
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
                        style={{ fontFamily: f.css }}
                        className={`rounded-md px-3 py-1.5 text-[11px] font-bold transition-all ${
                          caption.fontFamily === f.value
                            ? "bg-primary text-primary-foreground shadow-md ring-1 ring-primary/50"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                        title={f.label}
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
                          onClick={() => onUpdate({ color: c, outline: true, outlineColor: c.toUpperCase() === "#000000" ? "#FFFFFF" : "#000000" })}
                          className={`h-5 w-5 rounded-full border-2 transition-all hover:scale-110 ${
                            caption.color === c ? "border-primary scale-110 ring-1 ring-primary/30" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                          title="Text color"
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Highlight/Glow Color</label>
                      <Switch checked={caption.glowEnabled} onCheckedChange={(checked) => onUpdate({ glowEnabled: checked })} />
                    </div>
                    <p className="mb-2 text-[8px] text-muted-foreground italic">
                      {caption.glowEnabled ? "Applied to highlight and glow effects" : "Disabled"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_PALETTE.map((c) => (
                        <button
                          key={c}
                          onClick={() => onUpdate({ highlightColor: c })}
                          disabled={!caption.glowEnabled}
                          className={`h-5 w-5 rounded-full border-2 transition-all hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40 ${
                            caption.highlightColor === c ? "border-primary scale-110 ring-1 ring-primary/30" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                          title="Highlight/glow color"
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Font Outline Color</label>
                      <Switch checked={caption.outline} onCheckedChange={(checked) => onUpdate({ outline: checked })} />
                    </div>
                    <p className="mb-2 text-[8px] text-muted-foreground italic">{caption.outline ? "Color of text outline/stroke" : "Disabled"}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {COLOR_PALETTE.map((c) => (
                        <button
                          key={c}
                          onClick={() => onUpdate({ outlineColor: c })}
                          disabled={!caption.outline}
                          className={`h-5 w-5 rounded-full border-2 transition-all hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40 ${
                            caption.outlineColor === c ? "border-primary scale-110 ring-1 ring-primary/30" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c }}
                          title="Font outline color"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {expandedSection === "options" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Capitalize</label>
                      <Switch
                        checked={caption.capitalize}
                        onCheckedChange={(checked) => onUpdate({ capitalize: checked })}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Font Outline</label>
                      <p className="text-[8px] text-muted-foreground">Toggle outline color</p>
                    </div>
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

              {expandedSection === "vfx" && (
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">VFX Effect</label>
                  <div className="flex flex-wrap gap-1">
                    {VFX_OPTIONS.map((v) => (
                      <button
                        key={v.value}
                        onClick={() => onUpdate({ vfxEffect: v.value })}
                        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10px] font-bold transition-all ${
                          caption.vfxEffect === v.value
                            ? "bg-primary text-primary-foreground shadow-md ring-1 ring-primary/50"
                            : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                        }`}
                        title={v.label}
                      >
                        <span className="text-sm">{v.emoji}</span>
                        <span>{v.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[8px] text-muted-foreground">Visual effects layer on top of the caption animation</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
