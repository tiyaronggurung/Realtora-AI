import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, Sparkles, Film, CheckCircle, XCircle, 
  AlertTriangle, RefreshCw, ExternalLink, Flag
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { AIReelRecord } from '@/hooks/use-ai-reels-history';
import { formatDistanceToNow } from 'date-fns';

interface QueueStage {
  id: 'queued' | 'dreaming' | 'exporting' | 'completed' | 'failed';
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  estimatedTime?: string;
}

const QUEUE_STAGES: QueueStage[] = [
  { id: 'queued', label: 'Queued', icon: Clock, color: 'text-amber-500', estimatedTime: '~10s' },
  { id: 'dreaming', label: 'AI Dreaming', icon: Sparkles, color: 'text-violet-500', estimatedTime: '~60-90s' },
  { id: 'exporting', label: 'Exporting', icon: Film, color: 'text-blue-500', estimatedTime: '~10-20s' },
  { id: 'completed', label: 'Ready', icon: CheckCircle, color: 'text-green-500' },
  { id: 'failed', label: 'Failed', icon: XCircle, color: 'text-red-500' }
];

interface AIReelsQueueCardProps {
  reel: AIReelRecord;
  onResume: (reel: AIReelRecord) => void;
  onViewDetails: (reel: AIReelRecord) => void;
  onRetry: (reel: AIReelRecord) => void;
  onReport?: (reel: AIReelRecord) => void;
}

function mapStatusToStage(status: string, progress?: number): QueueStage['id'] {
  if (status === 'completed') return 'completed';
  if (status === 'failed') return 'failed';
  
  // Map pending/processing to more granular stages based on progress
  if (status === 'pending') {
    if (!progress || progress < 15) return 'queued';
    if (progress < 85) return 'dreaming';
    return 'exporting';
  }
  if (status === 'processing') {
    if (!progress || progress < 30) return 'dreaming';
    return 'exporting';
  }
  
  return 'queued';
}

function getProgressFromStage(stage: QueueStage['id']): number {
  switch (stage) {
    case 'queued': return 10;
    case 'dreaming': return 45;
    case 'exporting': return 85;
    case 'completed': return 100;
    case 'failed': return 0;
    default: return 0;
  }
}

export function AIReelsQueueCard({ reel, onResume, onViewDetails, onRetry, onReport }: AIReelsQueueCardProps) {
  const [isReporting, setIsReporting] = useState(false);

  const handleReport = async () => {
    setIsReporting(true);
    
    // Build report data
    const reportData = {
      generationId: reel.luma_generation_id || reel.id,
      reelId: reel.id,
      error: reel.error,
      presetId: reel.preset_id,
      createdAt: reel.created_at,
      inputImageUrl: reel.input_image_url,
    };

    try {
      // Import supabase dynamically to avoid circular deps
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { data, error } = await supabase.functions.invoke('report-failed-reel', {
        body: reportData
      });

      if (error) throw error;

      toast.success('Report sent to support', {
        description: 'Our team will investigate this issue'
      });
      onReport?.(reel);
    } catch (err) {
      console.error('Failed to send report:', err);
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(JSON.stringify(reportData, null, 2));
        toast.info('Report copied to clipboard', {
          description: 'Paste this in your support message'
        });
      } catch {
        toast.error('Failed to submit report');
      }
    }
    
    setIsReporting(false);
  };
  const [elapsedTime, setElapsedTime] = useState(0);
  const stage = mapStatusToStage(reel.status);
  const stageInfo = QUEUE_STAGES.find(s => s.id === stage) || QUEUE_STAGES[0];
  const StageIcon = stageInfo.icon;
  const progress = getProgressFromStage(stage);
  const isActive = stage === 'queued' || stage === 'dreaming' || stage === 'exporting';
  
  // Elapsed timer for active generations
  useEffect(() => {
    if (!isActive) return;
    
    const startTime = new Date(reel.created_at).getTime();
    const updateElapsed = () => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    };
    
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [reel.created_at, isActive]);

  const formatElapsed = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`
        relative bg-card border rounded-xl p-4 
        ${isActive ? 'border-accent/50 shadow-lg shadow-accent/5' : 'border-border'}
      `}
    >
      <div className="flex gap-4">
        {/* Thumbnail */}
        <div className="relative w-20 h-28 rounded-lg overflow-hidden bg-muted flex-shrink-0">
          {reel.input_image_url ? (
            <img 
              src={reel.input_image_url} 
              alt="Source" 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Film className="h-6 w-6 text-muted-foreground" />
            </div>
          )}
          
          {/* Status overlay for active */}
          {isActive && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <StageIcon className={`h-6 w-6 ${stageInfo.color}`} />
              </motion.div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="font-medium text-sm truncate">
                {reel.title || `Reel ${reel.id.slice(0, 8)}`}
              </h3>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(reel.created_at), { addSuffix: true })}
              </p>
            </div>
            <Badge 
              variant="outline" 
              className={`${stageInfo.color} border-current/30 bg-current/10`}
            >
              <StageIcon className="h-3 w-3 mr-1" />
              {stageInfo.label}
            </Badge>
          </div>

          {/* Progress for active items */}
          {isActive && (
            <div className="space-y-2 mb-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Elapsed: {formatElapsed(elapsedTime)}
                </span>
                <span className="text-muted-foreground">
                  Est: {stageInfo.estimatedTime}
                </span>
              </div>
              <Progress value={progress} className="h-1.5" />
              
              {/* Stage steps */}
              <div className="flex items-center justify-between mt-2">
                {QUEUE_STAGES.slice(0, 3).map((s, idx) => {
                  const isComplete = QUEUE_STAGES.findIndex(st => st.id === stage) > idx;
                  const isCurrent = s.id === stage;
                  const Icon = s.icon;
                  
                  return (
                    <div key={s.id} className="flex items-center gap-1">
                      <div className={`
                        w-5 h-5 rounded-full flex items-center justify-center text-xs
                        ${isComplete ? 'bg-green-500/20 text-green-500' : ''}
                        ${isCurrent ? 'bg-accent/20 text-accent' : ''}
                        ${!isComplete && !isCurrent ? 'bg-muted text-muted-foreground' : ''}
                      `}>
                        {isComplete ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : (
                          <Icon className={`h-3 w-3 ${isCurrent ? 'animate-pulse' : ''}`} />
                        )}
                      </div>
                      <span className={`text-[10px] hidden sm:inline ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {s.label}
                      </span>
                      {idx < 2 && (
                        <div className={`w-4 h-px mx-1 ${isComplete ? 'bg-green-500' : 'bg-border'}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Error message */}
          {stage === 'failed' && reel.error && (
            <div className="flex items-start gap-2 p-2 rounded-lg bg-destructive/10 text-destructive text-xs mb-3">
              <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
              <span className="line-clamp-2">{reel.error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2">
            {stage === 'failed' && (
              <>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-7 text-xs gap-1"
                  onClick={() => onRetry(reel)}
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-7 text-xs gap-1 text-muted-foreground"
                  onClick={handleReport}
                  disabled={isReporting}
                >
                  <Flag className="h-3 w-3" />
                  Report
                </Button>
              </>
            )}
            {stage === 'completed' && (
              <Button 
                size="sm" 
                className="h-7 text-xs gap-1"
                onClick={() => onViewDetails(reel)}
              >
                <ExternalLink className="h-3 w-3" />
                View Reel
              </Button>
            )}
            {isActive && (
              <Button 
                size="sm" 
                variant="ghost" 
                className="h-7 text-xs gap-1"
                onClick={() => onResume(reel)}
              >
                <ExternalLink className="h-3 w-3" />
                Resume
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
