import { motion, AnimatePresence } from 'framer-motion';
import { Image as ImageIcon, Play, Loader2, AlertCircle, Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface AIReelsPreviewPanelProps {
  imageUrl: string | null;
  videoUrl: string | null;
  isGenerating: boolean;
  progress: number;
  error: string | null;
  onRetry?: () => void;
}

export function AIReelsPreviewPanel({
  imageUrl,
  videoUrl,
  isGenerating,
  progress,
  error,
  onRetry
}: AIReelsPreviewPanelProps) {
  const hasContent = imageUrl || videoUrl;

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-2xl overflow-hidden bg-muted/30 border">
      <AnimatePresence mode="wait">
        {/* Empty state */}
        {!hasContent && !isGenerating && !error && (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="p-4 rounded-full bg-muted mb-4">
              <ImageIcon className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground mb-2">
              Select an Image
            </h3>
            <p className="text-sm text-muted-foreground max-w-[200px]">
              Choose a photo from your library to transform into a cinematic AI reel
            </p>
          </motion.div>
        )}

        {/* Image preview (before generation) */}
        {imageUrl && !videoUrl && !isGenerating && !error && (
          <motion.div
            key="image"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute inset-0"
          >
            <img
              src={imageUrl}
              alt="Source image"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-center">
              <span className="text-sm text-white/80">
                Ready to generate
              </span>
            </div>
          </motion.div>
        )}

        {/* Generating state */}
        {isGenerating && (
          <motion.div
            key="generating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Source image"
                className="w-full h-full object-cover opacity-50"
              />
            )}
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-8">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="mb-6"
              >
                <Loader2 className="h-12 w-12 text-primary" />
              </motion.div>
              <h3 className="text-lg font-medium text-white mb-2">
                Creating Your AI Reel
              </h3>
              <p className="text-sm text-white/70 mb-6 text-center">
                {progress < 20 && 'Initializing generation...'}
                {progress >= 20 && progress < 50 && 'AI is dreaming your video...'}
                {progress >= 50 && progress < 80 && 'Rendering motion...'}
                {progress >= 80 && 'Almost ready...'}
              </p>
              <div className="w-full max-w-[200px]">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-white/50 text-center mt-2">
                  {progress}% complete
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Video preview (completed) */}
        {videoUrl && !isGenerating && (
          <motion.div
            key="video"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute inset-0"
          >
            <video
              src={videoUrl}
              className="w-full h-full object-cover"
              controls
              autoPlay
              loop
              muted
              playsInline
            />
            <div className="absolute top-4 right-4">
              <Button
                size="sm"
                variant="secondary"
                className="gap-2"
                onClick={() => {
                  const a = document.createElement('a');
                  a.href = videoUrl;
                  a.download = `ai-reel-${Date.now()}.mp4`;
                  a.click();
                }}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </motion.div>
        )}

        {/* Error state */}
        {error && !isGenerating && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Source image"
                className="absolute inset-0 w-full h-full object-cover opacity-20"
              />
            )}
            <div className="relative z-10">
              <div className="p-4 rounded-full bg-destructive/20 mb-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                Generation Failed
              </h3>
              <p className="text-sm text-muted-foreground max-w-[250px] mb-4">
                {error}
              </p>
              {onRetry && (
                <Button onClick={onRetry} variant="outline" className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Try Again
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 9:16 aspect ratio indicator */}
      <div className="absolute top-4 left-4 px-2 py-1 rounded-md bg-black/50 text-white text-xs">
        9:16
      </div>
    </div>
  );
}
