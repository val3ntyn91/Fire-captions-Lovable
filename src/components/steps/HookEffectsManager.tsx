import { useCaptionStore, type HookEffect } from "@/lib/caption-context";
import { Zap } from "lucide-react";
import { motion } from "framer-motion";

const HOOK_OPTIONS: { value: HookEffect; label: string; emoji: string }[] = [
  { value: "zoom-punch", label: "Zoom Punch", emoji: "🔍" },
  { value: "glitch-cut", label: "Glitch Cut", emoji: "📡" },
  { value: "zoom-glitch-combo", label: "Zoom + Glitch", emoji: "⚡" },
];

interface HookEffectsManagerProps {
  totalDuration: number;
}

export function HookEffectsManager({ totalDuration }: HookEffectsManagerProps) {
  const { hookSettings, setHookSettings } = useCaptionStore();

  const isEnabled = hookSettings.hooks.length > 0;
  const firstHook = hookSettings.hooks[0];
  const currentEffect = firstHook?.effect || "zoom-punch";
  const currentDuration = firstHook?.duration || 0.5;

  const toggleHook = () => {
    if (isEnabled) {
      // Disable all hooks
      setHookSettings({ hooks: [] });
    } else {
      // Enable with default zoom-punch at start
      setHookSettings({
        hooks: [
          {
            id: Math.random().toString(36).substr(2, 9),
            effect: "zoom-punch",
            startTime: 0,
            duration: 0.5,
          },
        ],
      });
    }
  };

  const updateEffect = (effect: HookEffect) => {
    if (!isEnabled) return;
    setHookSettings({
      hooks: hookSettings.hooks.map((h, i) => (i === 0 ? { ...h, effect } : h)),
    });
  };

  const updateDuration = (duration: number) => {
    if (!isEnabled) return;
    setHookSettings({
      hooks: hookSettings.hooks.map((h, i) => (i === 0 ? { ...h, duration } : h)),
    });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      {/* Toggle */}
      <button
        onClick={toggleHook}
        className={`w-full flex items-center justify-between gap-3 rounded-lg p-3 transition ${
          isEnabled
            ? "bg-primary/10 border border-primary hover:bg-primary/15"
            : "bg-secondary/50 border border-border hover:bg-secondary"
        }`}
      >
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4" />
          <span className="font-semibold text-sm">Hook Effect</span>
        </div>
        <motion.div
          animate={{ scale: isEnabled ? 1.1 : 1 }}
          className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold transition ${
            isEnabled ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          {isEnabled ? "ON" : "OFF"}
        </motion.div>
      </button>

      {/* Controls (only show when enabled) */}
      {isEnabled && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.2 }}
          className="space-y-3 pt-2 border-t border-border"
        >
          {/* Effect Type Selector */}
          <div>
            <label className="block text-xs font-bold uppercase text-muted-foreground mb-2">
              Effect Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {HOOK_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateEffect(opt.value)}
                  className={`rounded-lg border-2 p-2 text-center text-xs font-semibold transition ${
                    currentEffect === opt.value
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:border-primary/50"
                  }`}
                >
                  <span className="text-lg block mb-0.5">{opt.emoji}</span>
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Slider */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-bold uppercase text-muted-foreground">
                Duration
              </label>
              <span className="text-xs font-bold text-primary">{currentDuration.toFixed(1)}s</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="2"
              step="0.1"
              value={currentDuration}
              onChange={(e) => updateDuration(parseFloat(e.target.value))}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
            />
            <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
              <span>0.3s</span>
              <span>2s</span>
            </div>
          </div>

          {/* Info */}
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-2">
            <p className="text-[11px] text-muted-foreground">
              ⚡ Hook effect plays at the start for {currentDuration.toFixed(1)}s to stop scroll
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}
