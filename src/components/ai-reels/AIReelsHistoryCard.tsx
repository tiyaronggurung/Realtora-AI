import { motion } from 'framer-motion';
import { Play, Clock, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { AIReelRecord } from '@/hooks/use-ai-reels-history';
import { getPresetById } from '@/lib/ai-reel-presets';
import { cn } from '@/lib/utils';

interface AIReelsHistoryCardProps {
  reel: AIReelRecord;
  onClick: () => void;
}

const statusConfig = {
  pending: { icon: Loader2, color: 'text-amber-500', bg: 'bg-amber-500/10', label: 'Pending' },
  processing: { icon: Loader2, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Processing' },
  completed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Completed' },
  failed: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Failed' }
};

export function AIReelsHistoryCard({ reel, onClick }: AIReelsHistoryCardProps) {
  const status = statusConfig[reel.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const preset = reel.preset_id ? getPresetById(reel.preset_id) : null;
  const isProcessing = reel.status === 'pending' || reel.status === 'processing';

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="relative w-full rounded-xl overflow-hidden border bg-card hover:border-primary/50 transition-colors text-left"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[9/16] bg-muted">
        {reel.input_image_url ? (
          <img
            src={reel.input_image_url}
            alt="Reel thumbnail"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play className="h-8 w-8 text-muted-foreground" />
          </div>
        )}

        {/* Video overlay for completed */}
        {reel.status === 'completed' && reel.output_video_url && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
            <div className="p-3 rounded-full bg-white/20 backdrop-blur-sm">
              <Play className="h-6 w-6 text-white" />
            </div>
          </div>
        )}

        {/* Processing spinner overlay */}
        {isProcessing && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              <Loader2 className="h-8 w-8 text-white" />
            </motion.div>
          </div>
        )}

        {/* Status badge */}
        <div className={cn(
          'absolute top-2 right-2 px-2 py-1 rounded-full flex items-center gap-1.5',
          status.bg
        )}>
          <StatusIcon className={cn('h-3 w-3', status.color, isProcessing && 'animate-spin')} />
          <span className={cn('text-xs font-medium', status.color)}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-center gap-2 mb-1">
          {preset && (
            <span className="text-lg">{preset.icon}</span>
          )}
          <span className="text-sm font-medium truncate">
            {reel.title || preset?.name || 'AI Reel'}
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>{formatDistanceToNow(new Date(reel.created_at), { addSuffix: true })}</span>
        </div>
      </div>
    </motion.button>
  );
}
