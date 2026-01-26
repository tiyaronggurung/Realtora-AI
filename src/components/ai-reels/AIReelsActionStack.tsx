import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Download, Save, FileArchive, Link, Loader2, Check, 
  ChevronDown, ChevronUp, Sparkles, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { AIReelRecord } from '@/hooks/use-ai-reels-history';
import { useAIReelsPipeline } from '@/hooks/use-ai-reels-pipeline';
import { AIReelsLeadMetrics } from './AIReelsLeadMetrics';

interface AIReelsActionStackProps {
  reel: AIReelRecord;
  onUpdate: (updates: Partial<AIReelRecord>) => void;
}

type ActionStep = 'save' | 'convert' | 'download' | 'kit' | 'lead';

export function AIReelsActionStack({ reel, onUpdate }: AIReelsActionStackProps) {
  const {
    saveToLibrary,
    convertToMp4,
    generatePublishKit,
    createAIReelLeadPage,
    isSaving,
    isConverting,
    isGeneratingKit,
    isCreatingLeadPage,
    conversionProgress,
    kitProgress
  } = useAIReelsPipeline();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [recentAction, setRecentAction] = useState<ActionStep | null>(null);

  // Status checks
  const isSaved = !!reel.library_media_id;
  const hasMp4 = !!reel.mp4_media_id;
  const hasKit = !!reel.publish_kit_media_id;
  const hasLeadPage = !!reel.lead_page_slug;

  const handleSave = async () => {
    const mediaId = await saveToLibrary(reel);
    if (mediaId) {
      onUpdate({ library_media_id: mediaId });
      setRecentAction('save');
    }
  };

  const handleConvertAndDownload = async () => {
    const result = await convertToMp4(reel, true);
    if (result) {
      onUpdate({ mp4_media_id: result.mediaId });
      setRecentAction('convert');
    }
  };

  const handleDownloadWebM = () => {
    if (!reel.output_video_url) return;
    const a = document.createElement('a');
    a.href = reel.output_video_url;
    a.download = `ai-reel-${reel.id}.webm`;
    a.click();
    setRecentAction('download');
  };

  const handleGenerateKit = async () => {
    const result = await generatePublishKit({ reel });
    if (result.success && result.mediaId) {
      onUpdate({ publish_kit_media_id: result.mediaId });
      setRecentAction('kit');
    }
  };

  const handleCreateLeadPage = async () => {
    const result = await createAIReelLeadPage(reel);
    if (result) {
      onUpdate({ lead_page_slug: result.slug });
      setRecentAction('lead');
    }
  };

  const ActionButton = ({
    onClick,
    loading,
    done,
    icon: Icon,
    loadingIcon,
    doneIcon,
    label,
    loadingLabel,
    doneLabel,
    variant = 'outline',
    disabled,
    progress
  }: {
    onClick: () => void;
    loading: boolean;
    done: boolean;
    icon: typeof Save;
    loadingIcon?: typeof Loader2;
    doneIcon?: typeof Check;
    label: string;
    loadingLabel?: string;
    doneLabel?: string;
    variant?: 'outline' | 'secondary' | 'default';
    disabled?: boolean;
    progress?: number;
  }) => {
    const LoadingIcon = loadingIcon || Loader2;
    const DoneIcon = doneIcon || Check;
    
    return (
      <div className="relative">
        <Button
          variant={done ? 'secondary' : variant}
          className="w-full gap-2 justify-start"
          onClick={onClick}
          disabled={loading || disabled}
        >
          {loading ? (
            <LoadingIcon className="h-4 w-4 animate-spin" />
          ) : done ? (
            <DoneIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Icon className="h-4 w-4" />
          )}
          <span className="flex-1 text-left">
            {loading ? (loadingLabel || label) : done ? (doneLabel || label) : label}
          </span>
        </Button>
        {loading && progress !== undefined && progress > 0 && (
          <Progress value={progress} className="h-1 mt-1" />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Primary Actions */}
      <div className="space-y-2">
        {/* Download Section */}
        <div className="grid grid-cols-2 gap-2">
          <ActionButton
            onClick={handleConvertAndDownload}
            loading={isConverting}
            done={hasMp4 && recentAction === 'convert'}
            icon={Download}
            label="MP4"
            loadingLabel="Converting..."
            progress={conversionProgress}
          />
          <ActionButton
            onClick={handleDownloadWebM}
            loading={false}
            done={recentAction === 'download'}
            icon={Download}
            label="WebM"
          />
        </div>

        {/* Save to Library */}
        <ActionButton
          onClick={handleSave}
          loading={isSaving}
          done={isSaved}
          icon={Save}
          label="Save to Library"
          loadingLabel="Saving..."
          doneLabel="Saved to Library"
          disabled={isSaved}
        />

        {/* Publish Kit */}
        <ActionButton
          onClick={handleGenerateKit}
          loading={isGeneratingKit}
          done={hasKit && recentAction === 'kit'}
          icon={FileArchive}
          label="Download Publish Kit"
          loadingLabel="Generating Kit..."
          doneLabel="Kit Downloaded"
          variant="secondary"
          progress={kitProgress}
        />
      </div>

      <Separator />

      {/* Lead Capture Section */}
      <div className="space-y-3">
        {hasLeadPage ? (
          <AIReelsLeadMetrics 
            slug={reel.lead_page_slug!} 
            reelId={reel.id}
            onCopy={() => setRecentAction('lead')}
          />
        ) : (
          <ActionButton
            onClick={handleCreateLeadPage}
            loading={isCreatingLeadPage}
            done={false}
            icon={Link}
            label="Create Lead Capture Page"
            loadingLabel="Creating Page..."
            variant="default"
          />
        )}
      </div>

      {/* Completion badges */}
      {(isSaved || hasMp4 || hasKit || hasLeadPage) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap gap-2 pt-2"
        >
          {isSaved && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-muted rounded-full">
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Library
            </span>
          )}
          {hasMp4 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-muted rounded-full">
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              MP4
            </span>
          )}
          {hasKit && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-muted rounded-full">
              <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              Kit
            </span>
          )}
          {hasLeadPage && (
            <span className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-primary/10 text-primary rounded-full">
              <Award className="h-3 w-3" />
              Lead Page
            </span>
          )}
        </motion.div>
      )}
    </div>
  );
}
