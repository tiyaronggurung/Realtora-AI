import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Sparkles, X } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { useBannerConfig, GRADIENT_PRESETS } from '@/hooks/use-banner-config';

interface UrgencyBannerProps {
  onVisibilityChange?: (visible: boolean) => void;
}

export function UrgencyBanner({ onVisibilityChange }: UrgencyBannerProps) {
  const { config, loading } = useBannerConfig();
  
  const gradientStyle = useMemo(() => {
    if (config.gradientPreset === 'custom') {
      return {
        background: `linear-gradient(to right, ${config.customGradientFrom}, ${config.customGradientVia}, ${config.customGradientTo})`,
      };
    }
    const preset = GRADIENT_PRESETS[config.gradientPreset];
    return {
      background: `linear-gradient(to right, ${preset.from}, ${preset.via}, ${preset.to})`,
    };
  }, [config.gradientPreset, config.customGradientFrom, config.customGradientVia, config.customGradientTo]);
  
  const [spotsLeft, setSpotsLeft] = useState(config.initialSpots);
  const [isVisible, setIsVisible] = useState(config.enabled);
  
  // Simulate decreasing spots (for demo purposes - always enabled if showSpots is true)
  useEffect(() => {
    if (!config.showSpots) return;
    
    const interval = setInterval(() => {
      setSpotsLeft(prev => Math.max(config.minSpots, prev - (Math.random() > 0.7 ? 1 : 0)));
    }, 30000); // 30 second intervals
    return () => clearInterval(interval);
  }, [config.showSpots, config.minSpots]);

  // Sync visibility with enabled setting - always match config when it changes
  useEffect(() => {
    setIsVisible(config.enabled);
    onVisibilityChange?.(config.enabled);
  }, [config.enabled, onVisibilityChange]);

  // Reset spots when initialSpots changes
  useEffect(() => {
    setSpotsLeft(config.initialSpots);
  }, [config.initialSpots]);

  const handleClose = () => {
    setIsVisible(false);
    onVisibilityChange?.(false);
  };

  // Don't render anything while loading or if disabled
  if (loading || !config.enabled) {
    return null;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3 }}
          style={gradientStyle}
          className="fixed top-0 left-0 right-0 z-[60] text-white py-2.5 px-4 text-center overflow-hidden"
        >
          {/* Animated shine effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
          />
          
          <div className="container mx-auto flex items-center justify-center gap-3 text-sm md:text-base relative z-10 pr-8">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <Clock className="w-4 h-4" />
            </motion.div>
            
            <span className="font-medium">
              {config.emoji} <span className="font-bold">{config.highlight}</span> {config.message}
            </span>
            
            {config.showSpots && (
              <span className="hidden sm:inline-flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-xs font-bold">
                <Sparkles className="w-3 h-3" />
                Only {spotsLeft} spots left
              </span>
            )}
            
            {/* Close button */}
            <button
              onClick={handleClose}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/20 rounded-full transition-colors"
              aria-label="Close banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
