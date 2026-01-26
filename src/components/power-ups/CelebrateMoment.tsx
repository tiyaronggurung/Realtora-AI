import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, TrendingUp, ArrowRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { ConfettiCelebration } from './ConfettiCelebration';

interface CelebrateMomentProps {
  isAboveAverage: boolean;
  areaLabel: string;
  metricHighlight?: string;
  onDismiss?: () => void;
  /** Minimum posts required to trigger celebration */
  minPostsRequired?: number;
  /** Current user's post count in the period */
  userPostCount?: number;
  /** Minimum sample size in benchmark data (for real mode) */
  minSampleSize?: number;
  /** Actual sample size in benchmark data */
  benchmarkSampleSize?: number;
  /** Whether using real data (enforces sample size check) */
  isRealData?: boolean;
}

const SESSION_KEY = 'realtora:celebrate_shown';

const DEFAULT_MIN_POSTS = 3;
const DEFAULT_MIN_SAMPLE_SIZE = 10;

export function CelebrateMoment({ 
  isAboveAverage, 
  areaLabel, 
  metricHighlight,
  onDismiss,
  minPostsRequired = DEFAULT_MIN_POSTS,
  userPostCount = 0,
  minSampleSize = DEFAULT_MIN_SAMPLE_SIZE,
  benchmarkSampleSize = 0,
  isRealData = false,
}: CelebrateMomentProps) {
  const navigate = useNavigate();
  const [showCelebration, setShowCelebration] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    // Only show once per session
    const hasShown = sessionStorage.getItem(SESSION_KEY);
    
    // Enforce minimum post count constraint
    const hasEnoughPosts = userPostCount >= minPostsRequired;
    
    // Enforce sample size constraint in real mode
    const hasEnoughSampleSize = isRealData 
      ? benchmarkSampleSize >= minSampleSize 
      : true; // Mock mode doesn't require sample size check
    
    const shouldCelebrate = isAboveAverage && !hasShown && hasEnoughPosts && hasEnoughSampleSize;
    
    if (shouldCelebrate) {
      // Small delay for dramatic effect
      const timer = setTimeout(() => {
        setShowCelebration(true);
        setShowConfetti(true);
        sessionStorage.setItem(SESSION_KEY, 'true');
        
        // Show card after confetti starts
        setTimeout(() => setShowCard(true), 500);
        
        // Stop confetti after a few seconds
        setTimeout(() => setShowConfetti(false), 4000);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [isAboveAverage, userPostCount, minPostsRequired, isRealData, benchmarkSampleSize, minSampleSize]);

  const handleDismiss = useCallback(() => {
    setShowCard(false);
    setShowCelebration(false);
    onDismiss?.();
  }, [onDismiss]);

  const handleCreatePost = useCallback(() => {
    handleDismiss();
    navigate('/dashboard/create', { state: { preset: 'top_performer' } });
  }, [handleDismiss, navigate]);

  if (!showCelebration) return null;

  return (
    <>
      {/* Confetti Effect */}
      <ConfettiCelebration isActive={showConfetti} />
      
      {/* Celebration Card */}
      <AnimatePresence>
        {showCard && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ 
              type: 'spring', 
              stiffness: 300, 
              damping: 25,
              delay: 0.2 
            }}
            className="fixed bottom-20 right-4 z-50 max-w-sm"
          >
            <Card className="border-2 border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 via-orange-500/5 to-transparent shadow-xl">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* Animated Icon */}
                    <motion.div
                      animate={{ 
                        rotate: [0, -10, 10, -10, 0],
                        scale: [1, 1.1, 1, 1.1, 1]
                      }}
                      transition={{ 
                        duration: 0.6, 
                        repeat: 2,
                        repeatDelay: 1
                      }}
                      className="p-2 rounded-full bg-yellow-500/20"
                    >
                      <Sparkles className="w-5 h-5 text-yellow-500" />
                    </motion.div>
                    
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground flex items-center gap-2">
                        You're trending up! 🎉
                        <TrendingUp className="w-4 h-4 text-green-500" />
                      </p>
                      <p className="text-sm text-muted-foreground">
                        You're outperforming agents in {areaLabel}
                        {metricHighlight && (
                          <span className="block text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                            {metricHighlight}
                          </span>
                        )}
                      </p>
                      
                      <Button
                        size="sm"
                        className="mt-2 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white gap-1"
                        onClick={handleCreatePost}
                      >
                        Create like your top post
                        <ArrowRight className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleDismiss}
                    className="text-muted-foreground/50 hover:text-muted-foreground transition-colors"
                    aria-label="Dismiss"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// Hook to check and reset celebration state (for testing)
export function useCelebrateMoment() {
  const resetCelebration = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
  }, []);

  const hasShownThisSession = useCallback(() => {
    return sessionStorage.getItem(SESSION_KEY) === 'true';
  }, []);

  return { resetCelebration, hasShownThisSession };
}
