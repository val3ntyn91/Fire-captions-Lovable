import { useCaptionStore, type HookEffect, type HookInstance } from "@/lib/caption-context";
import { ChevronDown, Plus, Trash2, Clock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { formatTime } from "@/lib/format-time";

const HOOK_OPTIONS: { value: HookEffect; label: string; emoji: string; description: string }[] = [
  { value: "none", label: "None", emoji: "○", description: "No hook effect" },
  { value: "zoom-punch", label: "Zoom Punch", emoji: "🔍", description: "Hard zoom-in to stop scroll" },
  { value: "glitch-cut", label: "Glitch Cut", emoji: "📡", description: "Distorted RGB split" },
  { value: "zoom-glitch-combo", label: "Zoom + Glitch", emoji: "⚡", description: "Combined effect" },
];

interface HookEffectsManagerProps {
  totalDuration: number;
  currentTime: number;
}

export function HookEffectsManager({ totalDuration, currentTime }: HookEffectsManagerProps) {
  const { hookSettings, setHookSettings } = useCaptionStore();
  const [expanded, setExpanded] = useState(false);
  const [newHookEffect, setNewHookEffect] = useState<HookEffect>("zoom-punch");
  const [newHookTime, setNewHookTime] = useState("0.0");
  const [newHookDuration, setNewHookDuration] = useState("0.5");

  const addHook = () => {
    if (newHookEffect === "none") return;
    const startTime = parseFloat(newHookTime);
    if (isNaN(startTime) || startTime < 0 || startTime >= totalDuration) {
      alert(`Start time must be between 0 and ${totalDuration.toFixed(2)}`);
      return;
    }
    const duration = parseFloat(newHookDuration);
    if (isNaN(duration) || duration < 0.5 || duration > 2) {
      alert("Duration must be between 0.5 and 2 seconds");
      return;
    }

    const newHook: HookInstance = {
      id: Math.random().toString(36).substr(2, 9),
      effect: newHookEffect,
      startTime,
      duration,
    };

    setHookSettings({
      hooks: [...hookSettings.hooks, newHook].sort((a, b) => a.startTime - b.startTime),
    });

    setNewHookTime("0.0");
    setNewHookDuration("0.5");
    setNewHookEffect("zoom-punch");
  };

  const deleteHook = (id: string) => {
    setHookSettings({
      hooks: hookSettings.hooks.filter(h => h.id !== id),
    });
  };

  const updateHook = (id: string, updates: Partial<HookInstance>) => {
    setHookSettings({
      hooks: hookSettings.hooks.map(h => h.id === id ? { ...h, ...updates } : h),
    });
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between gap-2 rounded-lg bg-secondary/50 p-3 transition hover:bg-secondary"
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">⚡</span>
          <span className="font-semibold text-sm">Hook Effects ({hookSettings.hooks.length})</span>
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
            {/* Add New Hook Form */}
            <div className="space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
              <p className="text-xs font-bold uppercase text-primary">Add Hook Effect</p>

              {/* Effect Type */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1.5">
                  Effect Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {HOOK_OPTIONS.filter(opt => opt.value !== "none").map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setNewHookEffect(opt.value)}
                      className={`rounded-lg border-2 p-2 text-left text-xs transition ${
                        newHookEffect === opt.value
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <span className="text-base">{opt.emoji}</span> {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Time */}
              <div>
                <label className="block text-[10px] font-bold uppercase text-muted-foreground mb-1">
                  Start Time (seconds)
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalDuration}
                  step="0.1"
                  value={newHookTime}
                  onChange={(e) => setNewHookTime(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm font-mono focus:border-primary focus:outline-none"
                  placeholder="0.0"
                />
                <div className="mt-1 text-[10px] text-muted-foreground">
                  Max: {totalDuration.toFixed(2)}s
                </div>
              </div>

              {/* Duration */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Duration</label>
                  <span className="text-xs font-bold text-primary">{parseFloat(newHookDuration).toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={newHookDuration}
                  onChange={(e) => setNewHookDuration(e.target.value)}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-secondary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
              </div>

              {/* Add Button */}
              <button
                onClick={addHook}
                className="w-full rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/90 transition"
              >
                <Plus className="h-3 w-3 inline mr-1" /> Add Hook Effect
              </button>
            </div>

            {/* List of Hook Effects */}
            {hookSettings.hooks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-muted-foreground">Applied Effects</p>
                {hookSettings.hooks.map((hook) => {
                  const option = HOOK_OPTIONS.find(o => o.value === hook.effect);
                  const isActive = currentTime >= hook.startTime && currentTime < hook.startTime + hook.duration;

                  return (
                    <div
                      key={hook.id}
                      className={`rounded-lg border-2 p-2.5 transition ${
                        isActive
                          ? "border-primary bg-primary/10"
                          : "border-border bg-background"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{option?.emoji}</span>
                            <span className="font-bold text-sm">{option?.label}</span>
                            {isActive && (
                              <span className="inline-block ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/20 text-primary">
                                Playing
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTime(hook.startTime)}
                            </span>
                            <span>Duration: {hook.duration.toFixed(1)}s</span>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteHook(hook.id)}
                          className="rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition"
                          title="Delete hook effect"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {hookSettings.hooks.length === 0 && (
              <div className="rounded-lg border border-dashed border-muted-foreground/30 p-3 text-center text-xs text-muted-foreground">
                No hook effects added yet. Add one above to get started!
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
