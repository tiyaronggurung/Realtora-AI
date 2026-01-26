import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  ListFilter, Clock, CheckCircle, XCircle, 
  Sparkles, ArrowLeft, RefreshCw
} from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AIReelsQueueCard } from '@/components/ai-reels/AIReelsQueueCard';
import { AIReelsDetailDrawer } from '@/components/ai-reels/AIReelsDetailDrawer';
import { useAIReelsHistory, AIReelRecord } from '@/hooks/use-ai-reels-history';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const CALM_EASING = [0.16, 1, 0.3, 1] as const;

type QueueFilter = 'all' | 'active' | 'completed' | 'failed';

export default function AIReelsQueue() {
  const navigate = useNavigate();
  const { reels, loading, fetchReels, pendingReels, updateReel } = useAIReelsHistory();
  const [selectedReel, setSelectedReel] = useState<AIReelRecord | null>(null);
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [isPolling, setIsPolling] = useState(false);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Filter reels based on current filter
  const filteredReels = reels.filter(reel => {
    switch (filter) {
      case 'active':
        return reel.status === 'pending' || reel.status === 'processing';
      case 'completed':
        return reel.status === 'completed';
      case 'failed':
        return reel.status === 'failed';
      default:
        return true;
    }
  });

  // Counts for tabs
  const activeCount = reels.filter(r => r.status === 'pending' || r.status === 'processing').length;
  const completedCount = reels.filter(r => r.status === 'completed').length;
  const failedCount = reels.filter(r => r.status === 'failed').length;

  // Poll for pending reels
  useEffect(() => {
    if (pendingReels.length === 0) {
      setIsPolling(false);
      return;
    }

    setIsPolling(true);

    const pollPendingReels = async () => {
      for (const reel of pendingReels) {
        if (!reel.luma_generation_id) continue;

        try {
          const { data } = await supabase.functions.invoke('generate-ai-reel', {
            body: { action: 'check-status', generationId: reel.luma_generation_id }
          });

          if (data?.status === 'completed' && data.videoUrl) {
            updateReel(reel.id, { 
              status: 'completed', 
              output_video_url: data.videoUrl 
            });
            toast.success('AI Reel completed!', {
              description: 'Your reel is ready to view'
            });
          } else if (data?.status === 'failed') {
            updateReel(reel.id, { 
              status: 'failed', 
              error: data.error 
            });
            toast.error('AI Reel failed', {
              description: data.error || 'Generation could not complete'
            });
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }
    };

    // Poll every 5 seconds
    pollingRef.current = setInterval(pollPendingReels, 5000);
    pollPendingReels(); // Initial poll

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [pendingReels, updateReel]);

  const handleResume = (reel: AIReelRecord) => {
    // Navigate to AI Reels page with context to show this reel's progress
    navigate('/dashboard/ai-reels', { 
      state: { resumeReelId: reel.id }
    });
  };

  const handleViewDetails = (reel: AIReelRecord) => {
    setSelectedReel(reel);
  };

  const handleRetry = async (reel: AIReelRecord) => {
    // Navigate to AI Reels with retry context
    navigate('/dashboard/ai-reels', {
      state: { 
        retryReel: {
          id: reel.id,
          imageUrl: reel.input_image_url,
          presetId: reel.preset_id
        }
      }
    });
  };

  const handleRefresh = () => {
    fetchReels();
    toast.info('Queue refreshed');
  };

  return (
    <DashboardLayout>
      <div className="container max-w-4xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: CALM_EASING }}
          className="mb-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => navigate('/dashboard/ai-reels')}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-serif font-medium text-foreground">
                Generation Queue
              </h1>
              <p className="text-muted-foreground text-sm">
                Track your AI Reels generation progress
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={handleRefresh}
            >
              <RefreshCw className={`h-4 w-4 ${isPolling ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {/* Active generation indicator */}
          {activeCount > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-xl bg-gradient-to-r from-violet-500/10 via-accent/10 to-blue-500/10 border border-accent/20"
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <motion.div
                    animate={{ scale: [1, 1.5, 1], opacity: [1, 0, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute inset-0 rounded-full bg-accent/30"
                  />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {activeCount} {activeCount === 1 ? 'reel' : 'reels'} generating
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Estimated time: ~90-120 seconds per reel
                  </p>
                </div>
                <Badge variant="outline" className="bg-accent/10">
                  <Clock className="h-3 w-3 mr-1" />
                  Live
                </Badge>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Tabs */}
        <Tabs value={filter} onValueChange={(v) => setFilter(v as QueueFilter)} className="mb-6">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="all" className="gap-1">
              <ListFilter className="h-3.5 w-3.5" />
              All
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                {reels.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="active" className="gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              Active
              {activeCount > 0 && (
                <Badge className="ml-1 h-5 px-1.5 bg-accent">
                  {activeCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="completed" className="gap-1">
              <CheckCircle className="h-3.5 w-3.5" />
              Done
              <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                {completedCount}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="failed" className="gap-1">
              <XCircle className="h-3.5 w-3.5" />
              Failed
              {failedCount > 0 && (
                <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                  {failedCount}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Queue List */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          {loading ? (
            // Skeleton loaders
            [...Array(3)].map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
            ))
          ) : filteredReels.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <div className="p-4 rounded-full bg-muted inline-block mb-4">
                {filter === 'active' ? (
                  <Sparkles className="h-8 w-8 text-muted-foreground" />
                ) : filter === 'completed' ? (
                  <CheckCircle className="h-8 w-8 text-muted-foreground" />
                ) : filter === 'failed' ? (
                  <XCircle className="h-8 w-8 text-muted-foreground" />
                ) : (
                  <ListFilter className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <h3 className="text-lg font-medium mb-2">
                {filter === 'active' 
                  ? 'No Active Generations' 
                  : filter === 'completed'
                    ? 'No Completed Reels'
                    : filter === 'failed'
                      ? 'No Failed Reels'
                      : 'No Reels Yet'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {filter === 'active'
                  ? 'Start creating to see your reels here'
                  : 'Generate AI Reels to see them in this list'}
              </p>
              <Button onClick={() => navigate('/dashboard/ai-reels')}>
                Create AI Reel
              </Button>
            </motion.div>
          ) : (
            filteredReels.map((reel, index) => (
              <motion.div
                key={reel.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <AIReelsQueueCard
                  reel={reel}
                  onResume={handleResume}
                  onViewDetails={handleViewDetails}
                  onRetry={handleRetry}
                />
              </motion.div>
            ))
          )}
        </motion.div>

        {/* Detail Drawer */}
        <AIReelsDetailDrawer
          reel={selectedReel}
          open={!!selectedReel}
          onClose={() => setSelectedReel(null)}
          onUpdate={(id, updates) => {
            updateReel(id, updates);
          }}
          onImproveReel={() => {
            if (selectedReel) {
              handleRetry(selectedReel);
            }
          }}
        />
      </div>
    </DashboardLayout>
  );
}
