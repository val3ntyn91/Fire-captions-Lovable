import { useCaptionStore, type HookEffect } from "@/lib/caption-context";
import { Switch } from "@/components/ui/switch";
import { ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

const HOOK_OPTIONS: { value: HookEffect; label: string; emoji: string; description: string }[] = [
  { value: "none", label: "None", emoji: "○", description: "No hook effect" },
  { value: "zoom-punch", label: "Zoom Punch", emoji: "🔍", description: "Hard zoom-in in 0.5s to stop the scroll" },
  { value: "glitch-cut", label: "Glitch Cut", emoji: "📡", description: "Distorted RGB split on opening frame" },
  { value: "zoom-glitch-combo", label: "Zoom + Glitch", emoji: "⚡", description: "Combined zoom and glitch effect" },
];

export function HookEffectPanel() {
  const { hookSettings, setHookSettings } = useCaptionStore();
  const [expanded, setExpanded] = useState(false);

  const currentOption = HOOK_OPTIONS.find(opt => opt.value === hookSettings.effect);
  const durationMs = hookSettings.duration * 1000;

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between gap-2 rounded-lg bg-secondary/50 p-3 transition hover:bg-secondary"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">{currentOption?.emoji}</span>
          <span className="font-semibold text-sm">Video Hook / Entry Effect</span>
        </div>
        <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-3 pt-3"
          >
            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Enable Hook Effect
              </span>
              <Switch
                checked={hookSettings.enabled}
                onCheckedChange={(checked) =>
                  setHookSettings({ ...hookSettings, enabled: checked })
                }
              />
            </div>

            {hookSettings.enabled && (
              <>
                {/* Effect selection */}
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Effect Type
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {HOOK_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        onClick={() =>
                          setHookSettings({
                            ...hookSettings,
                            effect: option.value,
                          })
                        }
                        className={`rounded-lg border-2 p-2.5 text-left transition ${
                          hookSettings.effect === option.value
                            ? "border-primary bg-primary/10"
                            : "border-border bg-secondary/30 hover:border-primary/50"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{option.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold leading-tight">{option.label}</p>
                            <p className="text-[10px] text-muted-foreground leading-tight truncate">
                              {option.description}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration slider */}
                {hookSettings.effect !== "none" && (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Duration
                      </p>
                      <span className="text-xs font-bold text-primary">
                        {durationMs.toFixed(0)}ms
                      </span>
                    </div>
                    <input
                      type="range"
                      min="500"
                      max="2000"
                      step="100"
                      value={durationMs}
                      onChange={(e) =>
                        setHookSettings({
                          ...hookSettings,
                          duration: parseInt(e.target.value) / 1000,
                        })
                      }
                      className="h-1.5 w-full appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary cursor-pointer"
                    />
                    <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                      <span>0.5s</span>
                      <span>2s</span>
                    </div>
                  </div>
                )}

                {/* Info text */}
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-2.5">
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Hook effects play during the first {hookSettings.duration.toFixed(1)}s of your video to grab viewer attention before they scroll away.
                  </p>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
