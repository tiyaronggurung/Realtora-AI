import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export function HeroVisual() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0.2]);

  return (
    <div ref={containerRef} className="absolute inset-0 -z-10 overflow-hidden">
      {/* Deep warm background */}
      <div className="absolute inset-0 bg-background" />
      
      {/* Calm, soft gradient - Hims/Hers style */}
      <motion.div
        className="absolute inset-0"
        style={{ opacity }}
      >
        <div 
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 80% 50% at 50% 0%, hsl(var(--primary) / 0.06) 0%, transparent 50%),
              radial-gradient(ellipse 60% 40% at 100% 30%, hsl(var(--accent) / 0.04) 0%, transparent 50%),
              radial-gradient(ellipse 50% 50% at 0% 60%, hsl(var(--purple) / 0.03) 0%, transparent 50%)
            `,
          }}
        />
      </motion.div>

      {/* Single large soft orb - very subtle, warm */}
      <motion.div
        className="absolute -top-[40%] left-1/2 -translate-x-1/2 w-[150vw] h-[100vh] pointer-events-none"
        style={{ 
          background: "radial-gradient(ellipse at center, hsl(var(--primary) / 0.04) 0%, transparent 50%)",
          filter: "blur(120px)",
          opacity,
        }}
        animate={{ 
          scale: [1, 1.02, 1],
        }}
        transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Warm accent - bottom right, very subtle */}
      <motion.div
        className="absolute bottom-[5%] right-[10%] w-[40vw] h-[40vw] max-w-[400px] max-h-[400px] rounded-full pointer-events-none"
        style={{ 
          background: "radial-gradient(circle, hsl(var(--accent) / 0.05) 0%, transparent 60%)",
          filter: "blur(100px)",
        }}
        animate={{ 
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Elegant horizontal line accent */}
      <motion.div
        className="absolute top-1/2 left-0 right-0 h-[1px] pointer-events-none"
        style={{
          background: "linear-gradient(90deg, transparent 10%, hsl(var(--border) / 0.2) 30%, hsl(var(--border) / 0.3) 50%, hsl(var(--border) / 0.2) 70%, transparent 90%)",
          opacity,
        }}
      />

      {/* Vignette - soft, warm */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(ellipse 80% 70% at 50% 50%, transparent 20%, hsl(var(--background) / 0.6) 60%, hsl(var(--background)) 100%)
          `,
        }}
      />

      {/* Top edge fade - softer */}
      <div 
        className="absolute top-0 left-0 right-0 h-48 pointer-events-none"
        style={{
          background: "linear-gradient(180deg, hsl(var(--background)) 0%, transparent 100%)",
        }}
      />

      {/* Bottom edge fade */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-64 pointer-events-none"
        style={{
          background: "linear-gradient(0deg, hsl(var(--background)) 0%, transparent 100%)",
        }}
      />
    </div>
  );
}