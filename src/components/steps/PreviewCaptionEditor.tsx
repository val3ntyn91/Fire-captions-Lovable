import { useCaptionStore, type CaptionSegment, type StylePreset, type FontChoice } from "@/lib/caption-context";
import { X, ChevronDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";

const ALL_STYLES: { value: StylePreset; label: string }[] = [
  { value: "bold-pop", label: "Bold Pop" },
  { value: "karaoke", label: "Karaoke" },
  { value: "typewriter", label: "Typewriter" },
  { value: "slide-in", label: "Slide In" },
  { value: "zoom-pulse", label: "Zoom Pulse" },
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
];

const ALL_FONTS: { value: FontChoice; label: string }[] = [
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

const ALL_COLORS = [
  "#FFE033", "#FF6B35", "#00E5FF", "#FF3366", "#7FFF00",
  "#FFFFFF", "#A855F7", "#F97316", "#EF4444", "#3B82F6",
  "#FACC15", "#14B8A6", "#000000", "#EC4899",
];

type Section = "text" | "animation" | "font" | "colors" | "options" | null;

function SectionHeader({ label, section, openSection, toggle }: { label: string; section: Section; openSection: Section; toggle: (s: Section) => void }) {
  const isOpen = openSection === section;
  return (
    <button
      onClick={() => toggle(isOpen ? null : section)}
      className="flex w-full items-center justify-between py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
    >
      {label}
      <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
    </button>
  );
}

interface Props {
  caption: CaptionSegment;
  onClose: () => void;
}

export function PreviewCaptionEditor({ caption, onClose }: Props) {
  const { updateCaption } = useCaptionStore();
  const [openSection, setOpenSection] = useState<Section>(null);

  const update = (updates: Partial<CaptionSegment>) => {
    updateCaption(caption.id, updates);
  };

  return (
    <div className="w-full max-w-[320px] rounded-2xl border border-border bg-card shadow-lg">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-sm font-bold text-foreground">Caption Editor</span>
        <button onClick={onClose} className="rounded p-1 text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="divide-y divide-border px-4">
        {/* Text */}
        <div className="py-2">
          <SectionHeader label="Text" section="text" openSection={openSection} toggle={setOpenSection} />
          {openSection === "text" && (
            <input
              value={caption.text}
              onChange={(e) => update({ text: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          )}
        </div>

        {/* Animation */}
        <div className="py-2">
          <SectionHeader label="Animation" section="animation" openSection={openSection} toggle={setOpenSection} />
          {openSection === "animation" && (
            <div className="mt-1 flex flex-wrap gap-1">
              {ALL_STYLES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => update({ style: s.value })}
                  className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
                    caption.style === s.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Font */}
        <div className="py-2">
          <SectionHeader label="Font" section="font" openSection={openSection} toggle={setOpenSection} />
          {openSection === "font" && (
            <div className="mt-1 flex flex-wrap gap-1">
              {ALL_FONTS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => update({ fontFamily: f.value })}
                  className={`rounded-md px-2 py-1 text-[10px] font-bold transition-colors ${
                    caption.fontFamily === f.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Colors */}
        <div className="py-2">
          <SectionHeader label="Colors" section="colors" openSection={openSection} toggle={setOpenSection} />
          {openSection === "colors" && (
            <div className="mt-1 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Color</label>
                <div className="flex flex-wrap gap-1">
                  {ALL_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => update({ color: c, outline: true, outlineColor: c.toUpperCase() === "#000000" ? "#FFFFFF" : "#000000" })}
                      className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                        caption.color === c ? "border-foreground scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Highlight</label>
                <div className="flex flex-wrap gap-1">
                  {ALL_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => update({ highlightColor: c })}
                      className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                        caption.highlightColor === c ? "border-foreground scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Options */}
        <div className="py-2">
          <SectionHeader label="Options" section="options" openSection={openSection} toggle={setOpenSection} />
          {openSection === "options" && (
            <div className="mt-1 grid grid-cols-3 gap-3">
              <div className="flex flex-col items-start gap-1">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Caps</label>
                <Switch
                  checked={caption.capitalize}
                  onCheckedChange={(checked) => update({ capitalize: checked })}
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Duration ({(caption.wordDuration ?? 1.2).toFixed(1)}s)
                </label>
                <input
                  type="range"
                  min={0.3}
                  max={4}
                  step={0.1}
                  value={caption.wordDuration ?? 1.2}
                  onChange={(e) => update({ wordDuration: parseFloat(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Size ({caption.fontSize}px)
                </label>
                <input
                  type="range"
                  min={10}
                  max={36}
                  step={1}
                  value={caption.fontSize}
                  onChange={(e) => update({ fontSize: parseInt(e.target.value) })}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
