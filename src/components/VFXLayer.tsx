import { motion } from "framer-motion";
import { type VFXEffect } from "@/lib/caption-context";

interface VFXLayerProps {
  effect: VFXEffect;
  isActive: boolean;
}

export function VFXLayer({ effect, isActive }: VFXLayerProps) {
  if (!isActive || effect === "none") return null;

  if (effect === "lightning") {
    return (
      <motion.svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: isActive ? [0, 1, 0.3, 1, 0] : 0 }}
        transition={{ duration: 0.6, repeat: isActive ? Infinity : 0, repeatDelay: 0.4 }}
      >
        <defs>
          <filter id="lightning-glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Horizontal lightning bolt */}
        <path
          d="M 10,30 L 30,50 L 20,50 L 40,80 L 30,80 L 50,120"
          stroke="#00E5FF"
          strokeWidth="2"
          fill="none"
          filter="url(#lightning-glow)"
        />
        {/* Vertical lightning bolt */}
        <path
          d="M 80,10 L 85,40 L 78,40 L 90,70 L 80,70 L 95,110"
          stroke="#00E5FF"
          strokeWidth="2"
          fill="none"
          filter="url(#lightning-glow)"
        />
      </motion.svg>
    );
  }

  if (effect === "flames") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bottom-0 w-20 h-24 bg-gradient-to-t from-orange-600 via-red-500 to-transparent rounded-full blur-xl"
            style={{
              left: `${20 + i * 30}%`,
              filter: "blur(12px)",
            }}
            animate={{
              y: [0, -40, -20, -60, 0],
              opacity: [0, 1, 0.8, 0.6, 0],
              scaleX: [0.8, 1.2, 1, 1.1, 0.9],
            }}
            transition={{
              duration: 1.2 + i * 0.1,
              repeat: Infinity,
              repeatDelay: 0.3,
            }}
          />
        ))}
      </div>
    );
  }

  if (effect === "smoke") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(4)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bottom-0 w-32 h-32 bg-gradient-to-t from-gray-400 to-transparent rounded-full blur-2xl"
            style={{
              left: `${10 + i * 25}%`,
              opacity: 0.4,
            }}
            animate={{
              y: [-20, -100],
              opacity: [0.3, 0],
              scaleX: [0.6, 1.4],
            }}
            transition={{
              duration: 2.5 + i * 0.2,
              repeat: Infinity,
              repeatDelay: 0.5,
              ease: "easeOut",
            }}
          />
        ))}
      </div>
    );
  }

  if (effect === "sparks") {
    return (
      <motion.div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-yellow-300 rounded-full"
            style={{
              left: "50%",
              top: "50%",
            }}
            animate={{
              x: Math.cos((i / 12) * Math.PI * 2) * 60,
              y: Math.sin((i / 12) * Math.PI * 2) * 60,
              opacity: [1, 0],
            }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              repeatDelay: 0.5,
              delay: i * 0.05,
            }}
          />
        ))}
      </motion.div>
    );
  }

  if (effect === "frost-particles") {
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-blue-200 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              boxShadow: "0 0 8px rgba(147, 197, 253, 0.8)",
            }}
            animate={{
              y: [0, 30, 0],
              opacity: [0.3, 1, 0.3],
              scale: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 2 + i * 0.2,
              repeat: Infinity,
              repeatDelay: 0.3,
            }}
          />
        ))}
      </div>
    );
  }

  return null;
}
