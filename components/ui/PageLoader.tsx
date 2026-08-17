"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface PageLoaderProps {
  text?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
}

const sizeMap = {
  sm: { box: 48, ring: 56, logo: 20, text: "text-xs" },
  md: { box: 64, ring: 80, logo: 24, text: "text-sm" },
  lg: { box: 80, ring: 100, logo: 28, text: "text-base" },
};

export function PageLoader({
  text = "Loading your workspace...",
  fullScreen = false,
  size = "lg",
}: PageLoaderProps) {
  const s = sizeMap[size];

  const content = (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col items-center justify-center gap-6"
    >
      {/* Orbital rings */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: s.ring, height: s.ring }}
      >
        <motion.div
          className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary border-r-primary/30"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-1 rounded-full border-2 border-transparent border-b-accent border-l-accent/20"
          animate={{ rotate: -360 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-2 rounded-full border border-primary/10"
          animate={{ scale: [1, 1.05, 1], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Logo center */}
        <motion.div
          className="relative z-10 rounded-xl bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center shadow-glow"
          style={{ width: s.box * 0.55, height: s.box * 0.55 }}
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <Sparkles
            style={{ width: s.logo, height: s.logo }}
            className="text-white"
          />
        </motion.div>

      </div>

      {/* Brand + text */}
      <div className="text-center space-y-2">
        <motion.h2
          className="font-heading font-semibold text-text-primary text-lg tracking-tight"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          ContentAI
        </motion.h2>
        {text && (
          <motion.p
            className={`text-text-secondary ${s.text}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {text}
          </motion.p>
        )}
        {/* Shimmer dots */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary"
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{
                duration: 1,
                repeat: Infinity,
                delay: i * 0.2,
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 backdrop-blur-md">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-accent/5 rounded-full blur-3xl" />
        </div>
        {content}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-16 min-h-[200px]">
      {content}
    </div>
  );
}
