import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  X, Download, Save, FileArchive, Link, Play, 
  Clock, Calendar, Sparkles, Loader2, Check, RefreshCw, AlertTriangle,
  Send
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { AIReelRecord } from '@/hooks/use-ai-reels-history';
import { getPresetById } from '@/lib/ai-reel-presets';
import { 
  runQualityChecks, 
  QualityCheckResult, 
  canRetryReel, 
  MAX_RETRY_COUNT 
} from '@/lib/ai-reel-quality';
import { AIReelsQualityWarning } from './AIReelsQualityWarning';
import { AIReelsActionStack } from './AIReelsActionStack';
import { AIReelsNextSteps } from './AIReelsNextSteps';
import { AIReelsCoverSelector } from './AIReelsCoverSelector';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useAIReelsAnalytics } from '@/hooks/use-ai-reels-analytics';
import { toast } from 'sonner';

interface AIReelsDetailDrawerProps {
  reel: AIReelRecord | null;
  open: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<AIReelRecord>) => void;
  onImproveReel?: (reel: AIReelRecord) => void;
}

export function AIReelsDetailDrawer({ 
  reel, 
  open, 
  onClose, 
  onUpdate,
  onImproveReel 
}: AIReelsDetailDrawerProps) {
  const { user } = useAuth();
  const { trackEvent } = useAIReelsAnalytics();
  const [qualityResult, setQualityResult] = useState<QualityCheckResult | null>(null);
  const [isCheckingQuality, setIsCheckingQuality] = useState(false);

  // Run quality check when reel changes
  useEffect(() => {
    if (!reel || !reel.output_video_url || reel.status !== 'completed') {
      setQualityResult(null);
      return;
    }

    // If we already have cached quality data
    if (reel.quality_score !== null && reel.quality_issues !== null) {
      setQualityResult({
        passed: reel.quality_score >= 60,
        score: reel.quality_score,
        issues: reel.quality_issues.map(msg => ({ 
          code: 'CACHED', 
          message: msg, 
          severity: 'warning' as const 
        }))
      });
      return;
    }

    // Run fresh quality check
    const checkQuality = async () => {
      setIsCheckingQuality(true);
      try {
        const result = await runQualityChecks(reel.output_video_url!, reel.duration_seconds);
        setQualityResult(result);
        
        // Cache the result in database
        if (user) {
          await supabase
            .from('ai_reels_usage')
            .update({ 
              quality_score: result.score,
              quality_issues: result.issues.map(i => i.message)
            })
            .eq('id', reel.id);
          
          onUpdate(reel.id, {
            quality_score: result.score,
            quality_issues: result.issues.map(i => i.message)
          });
        }
      } catch (error) {
        console.error('Quality check failed:', error);
      } finally {
        setIsCheckingQuality(false);
      }
    };

    checkQuality();
  }, [reel?.id, reel?.output_video_url, reel?.status, reel?.quality_score, reel?.quality_issues, user, onUpdate]);

  if (!reel) return null;

  const preset = reel.preset_id ? getPresetById(reel.preset_id) : null;
  const isCompleted = reel.status === 'completed';
  const canImprove = isCompleted && canRetryReel(reel.retry_count);

  const handleImprove = () => {
    if (onImproveReel && canImprove) {
      onImproveReel(reel);
      onClose();
    }
  };

  const handleReelUpdate = (updates: Partial<AIReelRecord>) => {
    onUpdate(reel.id, updates);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {preset && <span className="text-xl">{preset.icon}</span>}
            {reel.title || preset?.name || 'AI Reel'}
          </SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Video Preview */}
          {reel.output_video_url && (
            <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-muted">
              <video
                src={reel.output_video_url}
                className="w-full h-full object-cover"
                controls
                autoPlay
                loop
                muted
                playsInline
              />
            </div>
          )}

          {/* Source Image (if no video yet) */}
          {!reel.output_video_url && reel.input_image_url && (
            <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-muted">
              <img
                src={reel.input_image_url}
                alt="Source"
                className="w-full h-full object-cover"
              />
              {(reel.status === 'pending' || reel.status === 'processing') && (
                <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-primary" />
                    <p className="text-sm text-muted-foreground">Generating...</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quality Warning */}
          {isCompleted && (
            <AIReelsQualityWarning
              qualityResult={qualityResult}
              retryCount={reel.retry_count}
              onImprove={canImprove ? handleImprove : undefined}
            />
          )}

          {/* Action Stack - Main Pipeline Integration */}
          {isCompleted && reel.output_video_url && (
            <>
              <AIReelsActionStack 
                reel={reel} 
                onUpdate={handleReelUpdate}
              />

              {/* Cover Image Selector */}
              <AIReelsCoverSelector
                videoUrl={reel.output_video_url}
                reelId={reel.id}
                currentPosition={reel.preferred_cover_position || 'middle'}
                onSelect={(position) => {
                  handleReelUpdate({ preferred_cover_position: position });
                }}
              />

              {/* Next Steps Panel (shows after kit/lead page created) */}
              <AIReelsNextSteps
                reel={reel}
                onUpdate={handleReelUpdate}
              />

              {/* Posted badge in header area */}
              {reel.posted_at && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-medium text-emerald-600">
                    Posted {format(new Date(reel.posted_at), 'MMM d, yyyy')}
                  </span>
                </div>
              )}
            </>
          )}

          {/* Improve Quality Button (shows only for low quality) */}
          {canImprove && qualityResult && !qualityResult.passed && (
            <Button 
              variant="outline"
              className="w-full gap-2 border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
              onClick={handleImprove}
            >
              <RefreshCw className="h-4 w-4" />
              Improve Quality ({reel.retry_count}/{MAX_RETRY_COUNT} retries used)
            </Button>
          )}

          <Separator />

          {/* Details */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Details</h4>
            
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Created
                </span>
                <span>{format(new Date(reel.created_at), 'MMM d, yyyy h:mm a')}</span>
              </div>

              {preset && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Motion Style
                  </span>
                  <span>{preset.name}</span>
                </div>
              )}

              {reel.duration_seconds && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Duration
                  </span>
                  <span>{reel.duration_seconds}s</span>
                </div>
              )}

              {qualityResult && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground flex items-center gap-2">
                    {qualityResult.passed ? (
                      <Check className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    )}
                    Quality Score
                  </span>
                  <span className={qualityResult.passed ? 'text-green-500' : 'text-amber-500'}>
                    {qualityResult.score}%
                  </span>
                </div>
              )}
            </div>

            {reel.prompt && (
              <div className="mt-4">
                <h5 className="text-xs font-medium text-muted-foreground mb-2">Prompt</h5>
                <p className="text-sm bg-muted/50 p-3 rounded-lg">
                  {reel.prompt}
                </p>
              </div>
            )}

            {reel.error && (
              <div className="mt-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <strong>Error:</strong> {reel.error}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
