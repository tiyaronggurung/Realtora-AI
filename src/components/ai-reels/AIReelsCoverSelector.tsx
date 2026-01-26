import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Image, Check, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface CoverCandidate {
  position: 'early' | 'middle' | 'late';
  blob: Blob;
  url: string;
  score: number;
}

interface AIReelsCoverSelectorProps {
  videoUrl: string;
  reelId: string;
  currentPosition?: string;
  onSelect: (position: string, blob: Blob) => void;
}

// Global cache for frame data across drawer opens
const frameCache = new Map<string, CoverCandidate[]>();

// Analyze frame quality (sharpness + brightness) - optimized
function analyzeFrameQuality(ctx: CanvasRenderingContext2D, width: number, height: number): number {
  // Sample every 4th pixel for performance
  const sampleStep = 4;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  
  let brightnessSum = 0;
  let edgeSum = 0;
  let sampleCount = 0;
  
  // Calculate brightness from sampled pixels
  for (let i = 0; i < data.length; i += 4 * sampleStep) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    brightnessSum += (r + g + b) / 3;
    sampleCount++;
  }
  
  const avgBrightness = brightnessSum / sampleCount;
  
  // Simplified sharpness via edge detection (sample grid)
  const gridStep = 8;
  for (let y = gridStep; y < height - gridStep; y += gridStep) {
    for (let x = gridStep; x < width - gridStep; x += gridStep) {
      const idx = (y * width + x) * 4;
      const center = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
      
      const topIdx = ((y - gridStep) * width + x) * 4;
      const bottomIdx = ((y + gridStep) * width + x) * 4;
      
      const top = (data[topIdx] + data[topIdx + 1] + data[topIdx + 2]) / 3;
      const bottom = (data[bottomIdx] + data[bottomIdx + 1] + data[bottomIdx + 2]) / 3;
      
      edgeSum += Math.abs(2 * center - top - bottom);
    }
  }
  
  const pixelCount = (width / gridStep) * (height / gridStep);
  const avgEdge = edgeSum / pixelCount;
  
  // Score: balance brightness (not too dark, not blown out) + sharpness
  const brightnessPenalty = Math.abs(avgBrightness - 128) / 128;
  const brightnessScore = (1 - brightnessPenalty) * 50;
  const sharpnessScore = Math.min(avgEdge / 2, 50);
  
  return Math.round(brightnessScore + sharpnessScore);
}

// Extract frame at specific time
async function extractFrame(
  video: HTMLVideoElement,
  timeRatio: number,
  position: 'early' | 'middle' | 'late'
): Promise<CoverCandidate | null> {
  return new Promise((resolve) => {
    const targetTime = video.duration * timeRatio;
    video.currentTime = Math.max(0.1, Math.min(targetTime, video.duration - 0.1));
    
    const timeout = setTimeout(() => {
      resolve(null);
    }, 5000); // 5s timeout per frame
    
    video.onseeked = () => {
      clearTimeout(timeout);
      
      const canvas = document.createElement('canvas');
      canvas.width = 540; // Reduced resolution for faster processing
      canvas.height = 960;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        resolve(null);
        return;
      }
      
      // Draw with cover fit
      const videoRatio = video.videoWidth / video.videoHeight;
      const canvasRatio = canvas.width / canvas.height;
      
      let drawWidth, drawHeight, offsetX, offsetY;
      
      if (videoRatio > canvasRatio) {
        drawHeight = canvas.height;
        drawWidth = canvas.height * videoRatio;
        offsetX = (canvas.width - drawWidth) / 2;
        offsetY = 0;
      } else {
        drawWidth = canvas.width;
        drawHeight = canvas.width / videoRatio;
        offsetX = 0;
        offsetY = (canvas.height - drawHeight) / 2;
      }
      
      ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
      
      const score = analyzeFrameQuality(ctx, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          resolve({
            position,
            blob,
            url: URL.createObjectURL(blob),
            score
          });
        } else {
          resolve(null);
        }
      }, 'image/jpeg', 0.85);
    };
  });
}

export function AIReelsCoverSelector({ 
  videoUrl, 
  reelId,
  currentPosition = 'middle',
  onSelect 
}: AIReelsCoverSelectorProps) {
  const [candidates, setCandidates] = useState<CoverCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPosition, setSelectedPosition] = useState<string>(currentPosition);
  const [isSaving, setIsSaving] = useState(false);
  const mountedRef = useRef(true);
  
  // Check cache on mount
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const extractCandidates = useCallback(async (forceRefresh = false) => {
    // Check cache first (unless forcing refresh)
    const cacheKey = `${reelId}-${videoUrl}`;
    if (!forceRefresh && frameCache.has(cacheKey)) {
      const cached = frameCache.get(cacheKey)!;
      setCandidates(cached);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    
    const timeout = setTimeout(() => {
      if (mountedRef.current) {
        setIsLoading(false);
        toast.error('Failed to load video for cover extraction');
      }
      video.src = '';
    }, 15000); // 15s overall timeout
    
    video.onloadedmetadata = async () => {
      clearTimeout(timeout);
      
      const timeRatios = [
        { position: 'early' as const, ratio: 0.15 },
        { position: 'middle' as const, ratio: 0.5 },
        { position: 'late' as const, ratio: 0.85 }
      ];
      
      const results: CoverCandidate[] = [];
      
      // Extract frames sequentially (required for video seeking)
      for (const { position, ratio } of timeRatios) {
        if (!mountedRef.current) break;
        
        const candidate = await extractFrame(video, ratio, position);
        if (candidate && mountedRef.current) {
          results.push(candidate);
          // Update UI progressively
          setCandidates([...results]);
        }
      }
      
      if (!mountedRef.current) {
        results.forEach(c => URL.revokeObjectURL(c.url));
        return;
      }
      
      // Sort by score and cache
      results.sort((a, b) => b.score - a.score);
      frameCache.set(cacheKey, results);
      setCandidates(results);
      
      // Auto-select best if significantly better
      if (results.length > 0 && currentPosition === 'middle') {
        const best = results[0];
        const middle = results.find(c => c.position === 'middle');
        if (middle && best.position !== 'middle' && best.score > middle.score + 15) {
          setSelectedPosition(best.position);
        }
      }
      
      setIsLoading(false);
      video.src = '';
    };
    
    video.onerror = () => {
      clearTimeout(timeout);
      if (mountedRef.current) {
        setIsLoading(false);
        toast.error('Failed to extract cover frames');
      }
    };
    
    video.src = videoUrl;
    video.load();
  }, [videoUrl, reelId, currentPosition]);

  useEffect(() => {
    extractCandidates();
    
    return () => {
      // Don't revoke URLs if they're in cache
      const cacheKey = `${reelId}-${videoUrl}`;
      if (!frameCache.has(cacheKey)) {
        candidates.forEach(c => URL.revokeObjectURL(c.url));
      }
    };
  }, [extractCandidates]);

  const handleSelect = async (candidate: CoverCandidate) => {
    setSelectedPosition(candidate.position);
    setIsSaving(true);
    
    try {
      // Save preference to database
      await supabase
        .from('ai_reels_usage')
        .update({ preferred_cover_position: candidate.position })
        .eq('id', reelId);
      
      onSelect(candidate.position, candidate.blob);
      toast.success(`Cover updated to ${candidate.position} frame`);
    } catch (error) {
      console.error('Failed to save cover preference:', error);
      toast.error('Failed to save preference');
    } finally {
      setIsSaving(false);
    }
  };

  const positionLabels = {
    early: 'Opening',
    middle: 'Mid-point',
    late: 'Ending'
  };

  const bestCandidate = candidates[0];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Image className="h-4 w-4" />
          <h4 className="text-sm font-medium">Cover Image</h4>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => extractCandidates(true)}
          disabled={isLoading}
          className="text-xs gap-1"
        >
          <RefreshCw className={cn("h-3 w-3", isLoading && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Skeleton loaders while extracting */}
      {isLoading && candidates.length === 0 && (
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="aspect-[9/16] rounded-lg" />
          ))}
        </div>
      )}

      {/* Progressive rendering of candidates */}
      {(candidates.length > 0 || !isLoading) && (
        <div className="grid grid-cols-3 gap-2">
          <AnimatePresence mode="popLayout">
            {candidates.map((candidate) => (
              <motion.button
                key={candidate.position}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => handleSelect(candidate)}
                disabled={isSaving}
                className={cn(
                  'relative aspect-[9/16] rounded-lg overflow-hidden border-2 transition-all',
                  selectedPosition === candidate.position
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-border hover:border-primary/50'
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <img
                  src={candidate.url}
                  alt={`${candidate.position} frame`}
                  className="w-full h-full object-cover"
                />
                
                {/* Overlay with info */}
                <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                  <p className="text-white text-[10px] font-medium">
                    {positionLabels[candidate.position]}
                  </p>
                </div>

                {/* Best badge */}
                {candidate === bestCandidate && (
                  <Badge 
                    className="absolute top-1 left-1 text-[9px] px-1.5 py-0 bg-emerald-500"
                  >
                    Best
                  </Badge>
                )}

                {/* Selected check */}
                {selectedPosition === candidate.position && (
                  <div className="absolute top-1 right-1">
                    <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                      <Check className="h-3 w-3 text-primary-foreground" />
                    </div>
                  </div>
                )}

                {/* Quality score */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2">
                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-black/50 text-white">
                    {candidate.score}%
                  </Badge>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
          
          {/* Show placeholders for remaining loading frames */}
          {isLoading && candidates.length < 3 && (
            [...Array(3 - candidates.length)].map((_, i) => (
              <Skeleton key={`loading-${i}`} className="aspect-[9/16] rounded-lg" />
            ))
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center">
        Select the best frame for your video thumbnail
      </p>
    </div>
  );
}
