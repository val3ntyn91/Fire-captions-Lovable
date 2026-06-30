import { motion } from "framer-motion";
import type { HookEffect } from "@/lib/caption-context";

interface HookEffectLayerProps {
  effect: HookEffect;
  isActive: boolean;
  duration: number; // in seconds
  timeInEffect?: number; // elapsed time within the effect (0 to duration)
}

export function HookEffectLayer({ effect, isActive, duration, timeInEffect = 0 }: HookEffectLayerProps) {
  if (!isActive || effect === "none") return null;

  // Calculate progress (0 to 1)
  const progress = Math.min(timeInEffect / duration, 1);

  if (effect === "zoom-punch") {
    // Start at 0.7, end at 1.0 - use animate for smooth transitions
    const targetScale = 0.7 + (progress * 0.3);

    return (
      <motion.div
        className="absolute inset-0 pointer-events-none"
        animate={{ scale: targetScale, opacity: 1 }}
        initial={{ scale: 0.7, opacity: 0.5 }}
        transition={{ type: "linear", duration: 0.05 }}
      />
    );
  }

  if (effect === "glitch-cut") {
    return (
      <motion.div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Red channel */}
        <motion.div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(45deg, #FF0000 0%, #FF0000 25%, transparent 25%, transparent 50%, #FF0000 50%, #FF0000 75%, transparent 75%)",
            backgroundSize: "4px 4px",
            mixBlendMode: "screen",
          }}
          initial={{ x: -8, opacity: 1 }}
          animate={{ x: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        />

        {/* Cyan channel */}
        <motion.div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(45deg, #00FFFF 0%, #00FFFF 25%, transparent 25%, transparent 50%, #00FFFF 50%, #00FFFF 75%, transparent 75%)",
            backgroundSize: "4px 4px",
            mixBlendMode: "screen",
          }}
          initial={{ x: 8, opacity: 1 }}
          animate={{ x: 0, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut", delay: 0.05 }}
        />

        {/* Glitch lines */}
        <motion.div
          className="absolute inset-0"
          style={{ background: "repeating-linear-gradient(0deg, rgba(255,0,0,0.3) 0px, rgba(255,0,0,0.3) 2px, transparent 2px, transparent 4px)" }}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </motion.div>
    );
  }

  if (effect === "zoom-glitch-combo") {
    return (
      <motion.div className="absolute inset-0 pointer-events-none">
        {/* Zoom background */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: duration * 0.7, ease: "easeOut" }}
        />

        {/* Glitch effect overlay */}
        <motion.div className="absolute inset-0 overflow-hidden">
          {/* Red channel glitch */}
          <motion.div
            className="absolute inset-0"
            style={{
              background: "repeating-linear-gradient(90deg, #FF0000 0px, #FF0000 2px, transparent 2px, transparent 4px)",
              mixBlendMode: "multiply",
            }}
            initial={{ x: -6, opacity: 1 }}
            animate={{ x: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          />

          {/* Cyan channel glitch */}
          <motion.div
            className="absolute inset-0"
            style={{
              background: "repeating-linear-gradient(90deg, #00FFFF 0px, #00FFFF 2px, transparent 2px, transparent 4px)",
              mixBlendMode: "screen",
            }}
            initial={{ x: 6, opacity: 1 }}
            animate={{ x: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut", delay: 0.08 }}
          />
        </motion.div>
      </motion.div>
    );
  }

  return null;
}
