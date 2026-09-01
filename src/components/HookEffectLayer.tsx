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
    return (
      <motion.div
        className="absolute inset-0 pointer-events-none bg-transparent"
        initial={{ scale: 0.7 }}
        animate={{ scale: 1 }}
        exit={{ scale: 1 }}
        transition={{ duration: duration, ease: "easeOut" }}
      />
    );
  }

  if (effect === "glitch-cut") {
    return (
      <motion.div 
        className="absolute inset-0 pointer-events-none overflow-hidden"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Red channel shift */}
        <motion.div
          className="absolute inset-0"
          style={{
            backgroundColor: "rgba(255, 0, 0, 0.3)",
          }}
          initial={{ x: -4 }}
          animate={{ x: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        />

        {/* Cyan channel shift */}
        <motion.div
          className="absolute inset-0"
          style={{
            backgroundColor: "rgba(0, 255, 255, 0.3)",
          }}
          initial={{ x: 4 }}
          animate={{ x: 0 }}
          transition={{ duration: 0.25, ease: "easeOut", delay: 0.05 }}
        />
      </motion.div>
    );
  }

  if (effect === "zoom-glitch-combo") {
    return (
      <motion.div className="absolute inset-0 pointer-events-none" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
        {/* Zoom effect */}
        <motion.div
          className="absolute inset-0 bg-transparent"
          initial={{ scale: 0.7 }}
          animate={{ scale: 1 }}
          transition={{ duration: duration * 0.6, ease: "easeOut" }}
        />

        {/* Glitch overlay */}
        <motion.div className="absolute inset-0 overflow-hidden">
          <motion.div
            className="absolute inset-0"
            style={{ backgroundColor: "rgba(255, 0, 0, 0.2)" }}
            initial={{ x: -3 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          />
          <motion.div
            className="absolute inset-0"
            style={{ backgroundColor: "rgba(0, 255, 255, 0.2)" }}
            initial={{ x: 3 }}
            animate={{ x: 0 }}
            transition={{ duration: 0.2, ease: "easeOut", delay: 0.05 }}
          />
        </motion.div>
      </motion.div>
    );
  }

  return null;
}
