import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Sparkles, Image as ImageIcon, ChevronDown, ChevronUp, 
  AlertCircle, Check, Info, ListFilter
} from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MediaSelectorDialog } from '@/components/media/MediaSelectorDialog';
import { AIReelsQuotaMeter } from '@/components/ai-reels/AIReelsQuotaMeter';
import { AIReelsPresetCard } from '@/components/ai-reels/AIReelsPresetCard';
import { AIReelsPreviewPanel } from '@/components/ai-reels/AIReelsPreviewPanel';
import { AIReelsHistoryCard } from '@/components/ai-reels/AIReelsHistoryCard';
import { AIReelsDetailDrawer } from '@/components/ai-reels/AIReelsDetailDrawer';
import { AIReelsIntensitySlider } from '@/components/ai-reels/AIReelsIntensitySlider';
import { AIReelsQualityWarning } from '@/components/ai-reels/AIReelsQualityWarning';
import { AIReelsHookSelector } from '@/components/ai-reels/AIReelsHookSelector';
import { AIReelsUpgradeModal } from '@/components/ai-reels/AIReelsUpgradeModal';
import { AI_REEL_PRESETS, AIReelPreset, composeAIReelPrompt, MotionIntensity } from '@/lib/ai-reel-presets';
import { AIReelHook, composeHookPrompt } from '@/lib/ai-reel-hooks';
import { runQualityChecks, QualityCheckResult, canRetryReel } from '@/lib/ai-reel-quality';
import { useAIReels } from '@/hooks/use-ai-reels';
import { useAIReelsHistory, AIReelRecord, AIReelFilter } from '@/hooks/use-ai-reels-history';
import { useAIReelsAnalytics } from '@/hooks/use-ai-reels-analytics';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const CALM_EASING = [0.16, 1, 0.3, 1] as const;

const filterOptions: { value: AIReelFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'In Progress' },
  { value: 'failed', label: 'Failed' },
  { value: 'this_week', label: 'This Week' }
];

export default function AIReels() {
  const navigate = useNavigate();
  const location = useLocation();
  const { 
    isGenerating, 
    generationProgress, 
    usage, 
    lastError,
    checkUsage, 
    canGenerateReel, 
    generateReel,
    getRateLimitMessage
  } = useAIReels();
  
  const { 
    reels, 
    loading: historyLoading, 
    filter, 
    setFilter, 
    fetchReels, 
    pendingReels,
    updateReel,
    updateReelInDb
  } = useAIReelsHistory();
  
  const { trackEvent } = useAIReelsAnalytics();

  // State
  const [selectedPreset, setSelectedPreset] = useState<AIReelPreset | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mediaDialogOpen, setMediaDialogOpen] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [selectedReelForDrawer, setSelectedReelForDrawer] = useState<AIReelRecord | null>(null);
  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  // Quality control state
  const [intensity, setIntensity] = useState<MotionIntensity>('medium');
  const [isRetryGeneration, setIsRetryGeneration] = useState(false);
  const [parentReelId, setParentReelId] = useState<string | null>(null);
  const [qualityResult, setQualityResult] = useState<QualityCheckResult | null>(null);
  const [isCheckingQuality, setIsCheckingQuality] = useState(false);
  // Hook state
  const [selectedHook, setSelectedHook] = useState<AIReelHook | null>(null);
  // Upgrade modal state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  // Refs for polling
  const mountedRef = useRef(true);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Check usage on mount
  useEffect(() => {
    checkUsage();
    trackEvent('ai_reels_viewed');
    return () => { mountedRef.current = false; };
  }, [checkUsage, trackEvent]);

  // Resume polling for pending reels
  useEffect(() => {
    if (pendingReels.length === 0) return;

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
            toast.success('AI Reel completed!');
          } else if (data?.status === 'failed') {
            updateReel(reel.id, { 
              status: 'failed', 
              error: data.error 
            });
          }
        } catch (error) {
          console.error('Polling error:', error);
        }
      }
    };

    // Poll every 5 seconds for pending reels
    pollingRef.current = setInterval(pollPendingReels, 5000);

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [pendingReels, updateReel]);

  // Run quality check when video is generated
  useEffect(() => {
    if (!generatedVideoUrl || isGenerating) {
      setQualityResult(null);
      return;
    }

    const checkQuality = async () => {
      setIsCheckingQuality(true);
      try {
        const result = await runQualityChecks(generatedVideoUrl);
        setQualityResult(result);
      } catch (error) {
        console.error('Quality check failed:', error);
      } finally {
        setIsCheckingQuality(false);
      }
    };

    checkQuality();
  }, [generatedVideoUrl, isGenerating]);

  const handlePresetSelect = (preset: AIReelPreset) => {
    setSelectedPreset(preset);
    trackEvent('ai_reels_preset_selected', { preset_id: preset.id });
  };

  const handleHookSelect = (hook: AIReelHook | null) => {
    setSelectedHook(hook);
    if (hook) {
      trackEvent('ai_reels_hook_selected' as any, { 
        hook_id: hook.id, 
        hook_category: hook.category 
      });
    }
  };

  const handleMediaSelect = (media: any[]) => {
    if (media.length > 0) {
      const item = media[0];
      const bucketName = item.is_starter ? 'starter-media' : 'user-media';
      const { data } = supabase.storage.from(bucketName).getPublicUrl(item.file_path);
      setSelectedImage(data.publicUrl);
      setGeneratedVideoUrl(null);
      setGenerationError(null);
      setQualityResult(null);
      // Reset retry state when selecting new image
      setIsRetryGeneration(false);
      setParentReelId(null);
    }
    setMediaDialogOpen(false);
  };

  const getFinalPrompt = useCallback(() => {
    if (!selectedPreset) return customPrompt || 'Create a smooth, cinematic video with subtle movement';
    
    // Start with hook if selected
    const userAdditions = selectedHook 
      ? composeHookPrompt(selectedHook, customPrompt)
      : customPrompt;
    
    return composeAIReelPrompt(selectedPreset, userAdditions, intensity, isRetryGeneration);
  }, [selectedPreset, customPrompt, intensity, isRetryGeneration, selectedHook]);

  const handleGenerate = async () => {
    if (!selectedImage) {
      toast.error('Please select an image first');
      return;
    }

    if (!canGenerateReel()) {
      // Show upgrade modal instead of just a toast
      setShowUpgradeModal(true);
      return;
    }

    setGenerationError(null);
    setQualityResult(null);
    const startTime = Date.now();

    trackEvent('ai_reels_generate_started', { 
      preset_id: selectedPreset?.id,
      intensity,
      is_retry: isRetryGeneration,
      hook_id: selectedHook?.id
    });

    const videoUrl = await generateReel(selectedImage, getFinalPrompt());

    if (videoUrl) {
      setGeneratedVideoUrl(videoUrl);
      trackEvent('ai_reels_generate_succeeded', { 
        preset_id: selectedPreset?.id,
        intensity,
        is_retry: isRetryGeneration,
        time_to_complete: Date.now() - startTime
      });
      fetchReels(); // Refresh history
      
      // Reset retry state after successful generation
      setIsRetryGeneration(false);
      setParentReelId(null);
    } else {
      setGenerationError('Generation failed. Please try again.');
      trackEvent('ai_reels_generate_failed', { 
        preset_id: selectedPreset?.id,
        intensity,
        is_retry: isRetryGeneration
      });
    }
  };

  const handleRetry = () => {
    setGenerationError(null);
    handleGenerate();
  };

  // Handle "Improve this Reel" from detail drawer
  const handleImproveReel = (reel: AIReelRecord) => {
    if (!canRetryReel(reel.retry_count)) {
      toast.error('Maximum retries reached for this reel');
      return;
    }

    // Set up the state for a retry generation
    setSelectedImage(reel.input_image_url);
    if (reel.preset_id) {
      const preset = AI_REEL_PRESETS.find(p => p.id === reel.preset_id);
      if (preset) setSelectedPreset(preset);
    }
    setIsRetryGeneration(true);
    setParentReelId(reel.id);
    setActiveTab('create');
    setGeneratedVideoUrl(null);
    setQualityResult(null);
    
    // Update the original reel's retry count
    updateReelInDb(reel.id, {
      retry_count: reel.retry_count + 1,
      last_retry_at: new Date().toISOString()
    });

    toast.info('Ready to generate improved version. Click "Generate AI Reel" to start.');
  };

  return (
    <DashboardLayout>
      <div className="container max-w-7xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: CALM_EASING }}
          className="mb-8 flex items-start justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-serif font-medium text-foreground mb-2">
              AI Reels Generator
            </h1>
            <p className="text-muted-foreground">
              Transform your photos into cinematic video reels with AI
            </p>
          </div>
          
          {/* Queue Button */}
          {pendingReels.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="gap-2 shrink-0"
              onClick={() => navigate('/dashboard/ai-reels/queue')}
            >
              <ListFilter className="h-4 w-4" />
              <span className="hidden sm:inline">Queue</span>
              <span className="px-1.5 py-0.5 text-xs bg-accent text-accent-foreground rounded-full">
                {pendingReels.length}
              </span>
            </Button>
          )}
        </motion.div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'create' | 'history')} className="mb-6">
          <TabsList>
            <TabsTrigger value="create" className="gap-2">
              <Sparkles className="h-4 w-4" />
              Create
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              My AI Reels
              {reels.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-muted rounded-full">
                  {reels.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="create" className="mt-6">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Left Panel - Inputs */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, ease: CALM_EASING, delay: 0.1 }}
                className="space-y-6"
              >
                {/* Quota Meter with rate limit info */}
                {usage && (
                  <AIReelsQuotaMeter 
                    used={usage.used} 
                    limit={usage.limit === -1 ? Infinity : usage.limit} 
                    tier={usage.tier}
                    rateLimited={usage.rateLimited}
                    retryAfterMinutes={usage.retryAfterMinutes}
                    onUpgradeClick={() => setShowUpgradeModal(true)}
                  />
                )}

                {/* Image Selection */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Source Image</Label>
                  <Button
                    variant="outline"
                    className="w-full h-24 border-dashed gap-3"
                    onClick={() => setMediaDialogOpen(true)}
                  >
                    {selectedImage ? (
                      <div className="flex items-center gap-3">
                        <img 
                          src={selectedImage} 
                          alt="Selected" 
                          className="h-16 w-16 object-cover rounded-lg"
                        />
                        <span className="text-sm">Change image</span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="h-6 w-6 text-muted-foreground" />
                        <span>Select from Media Library</span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Motion Presets */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Motion Style</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] sm:max-h-[400px] overflow-y-auto pr-2">
                    {AI_REEL_PRESETS.map((preset) => (
                      <AIReelsPresetCard
                        key={preset.id}
                        preset={preset}
                        selected={selectedPreset?.id === preset.id}
                        onSelect={handlePresetSelect}
                      />
                    ))}
                  </div>
                </div>

                {/* Intensity Slider */}
                <AIReelsIntensitySlider
                  value={intensity}
                  onChange={setIntensity}
                />

                {/* Hook Selector */}
                <AIReelsHookSelector
                  selectedHook={selectedHook}
                  onSelect={handleHookSelect}
                />

                {/* Retry indicator */}
                {isRetryGeneration && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-sm">
                    <span className="font-medium text-amber-600 dark:text-amber-400">🔄 Improvement Mode:</span>
                    <span className="text-muted-foreground ml-2">
                      Generating with enhanced stabilization
                    </span>
                  </div>
                )}

                {/* Advanced / Custom Prompt */}
                <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full justify-between">
                      <span className="flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        Advanced Options
                      </span>
                      {showAdvanced ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-4 space-y-4">
                    <div className="space-y-2">
                      <Label>Custom Additions (optional)</Label>
                      <Textarea
                        placeholder="Add custom instructions to enhance the motion..."
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <Label className="text-xs text-muted-foreground">Final Prompt Preview</Label>
                      <p className="text-sm mt-1">{getFinalPrompt()}</p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Generate Button */}
                <Button
                  size="lg"
                  className="w-full gap-2"
                  onClick={handleGenerate}
                  disabled={!selectedImage || isGenerating || !canGenerateReel()}
                >
                  {isGenerating ? (
                    <>Generating...</>
                  ) : (
                    <>
                      <Sparkles className="h-5 w-5" />
                      Generate AI Reel
                    </>
                  )}
                </Button>

                {!canGenerateReel() && usage && usage.tier !== 'free' && (
                  <p className="text-sm text-center text-muted-foreground">
                    Weekly limit reached. Resets on Sunday.
                  </p>
                )}
              </motion.div>

              {/* Right Panel - Preview */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, ease: CALM_EASING, delay: 0.2 }}
              >
                <AIReelsPreviewPanel
                  imageUrl={selectedImage}
                  videoUrl={generatedVideoUrl}
                  isGenerating={isGenerating}
                  progress={generationProgress}
                  error={generationError}
                  onRetry={handleRetry}
                />
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-6">
            {/* History Filters */}
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
              {filterOptions.map((opt) => (
                <Button
                  key={opt.value}
                  variant={filter === opt.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFilter(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>

            {/* History Grid */}
            {historyLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="aspect-[9/16] rounded-xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : reels.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16"
              >
                <div className="p-4 rounded-full bg-muted inline-block mb-4">
                  <Sparkles className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-medium mb-2">No AI Reels Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first AI Reel to see it here
                </p>
                <Button onClick={() => setActiveTab('create')}>
                  Create Your First Reel
                </Button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {reels.map((reel) => (
                  <AIReelsHistoryCard
                    key={reel.id}
                    reel={reel}
                    onClick={() => setSelectedReelForDrawer(reel)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Media Selector Dialog */}
        <MediaSelectorDialog
          open={mediaDialogOpen}
          onOpenChange={setMediaDialogOpen}
          onSelect={handleMediaSelect}
          maxSelection={1}
          filterType="image"
        />

        {/* Detail Drawer */}
        <AIReelsDetailDrawer
          reel={selectedReelForDrawer}
          open={!!selectedReelForDrawer}
          onClose={() => setSelectedReelForDrawer(null)}
          onUpdate={(id, updates) => {
            updateReelInDb(id, updates);
          }}
          onImproveReel={handleImproveReel}
        />

        {/* Activity-based upgrade modal */}
        <AIReelsUpgradeModal
          open={showUpgradeModal}
          onOpenChange={setShowUpgradeModal}
          currentTier={(usage?.tier || 'free') as 'free' | 'pro' | 'agency'}
          usedThisWeek={usage?.used || 0}
          weeklyLimit={usage?.limit || 0}
        />
      </div>
    </DashboardLayout>
  );
}
