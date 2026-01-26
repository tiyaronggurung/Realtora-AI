import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSubscription } from './use-subscription';
import { toast } from 'sonner';
import { parseAIReelError, getInlineErrorMessage, AIReelError, isQuotaError } from '@/lib/ai-reel-errors';

export interface AIReelsUsage {
  used: number;
  limit: number;
  remaining: number;
  tier: string;
  rateLimited?: boolean;
  retryAfterMinutes?: number;
}

interface GenerationResult {
  generationId: string;
  usageId?: string;
  status: string;
  used: number;
  limit: number;
  error?: string;
  rateLimited?: boolean;
  retryAfterMinutes?: number;
}

interface StatusResult {
  status: 'queued' | 'dreaming' | 'completed' | 'failed';
  videoUrl?: string;
  error?: string;
}

// Generation state for idempotency
interface GenerationState {
  isActive: boolean;
  generationId: string | null;
  usageId: string | null;
}

export function useAIReels() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [usage, setUsage] = useState<AIReelsUsage | null>(null);
  const [lastError, setLastError] = useState<AIReelError | null>(null);
  const { subscription } = useSubscription();
  
  // Track current generation for idempotency and resume
  const generationStateRef = useRef<GenerationState>({
    isActive: false,
    generationId: null,
    usageId: null
  });

  const checkUsage = useCallback(async (): Promise<AIReelsUsage | null> => {
    console.log('[AI Reels] checkUsage: Starting usage check...');
    try {
      const { data, error } = await supabase.functions.invoke('generate-ai-reel', {
        body: { action: 'check-usage' }
      });

      console.log('[AI Reels] checkUsage: Response received', { data, error });

      if (error) throw error;
      
      const usageData: AIReelsUsage = {
        used: data.used,
        limit: data.limit,
        remaining: data.remaining,
        tier: data.tier,
        rateLimited: data.rateLimited,
        retryAfterMinutes: data.retryAfterMinutes
      };
      
      console.log('[AI Reels] checkUsage: Parsed usage data', usageData);
      
      setUsage(usageData);
      setLastError(null);
      return usageData;
    } catch (error) {
      console.error('[AI Reels] checkUsage: Failed to check usage', error);
      return null;
    }
  }, []);

  const canGenerateReel = useCallback((): boolean => {
    // Prevent double-clicks
    if (generationStateRef.current.isActive) return false;
    if (!usage) return false;
    if (usage.tier === 'free') return false;
    if (usage.rateLimited) return false;
    return usage.remaining > 0;
  }, [usage]);

  const generateReel = useCallback(async (
    imageUrl: string,
    prompt?: string,
    options?: { parentReelId?: string; hookId?: string }
  ): Promise<string | null> => {
    console.log('[AI Reels] generateReel: Called with', { 
      imageUrl: imageUrl?.substring(0, 50) + '...', 
      prompt, 
      options 
    });
    
    // Idempotency check - prevent duplicate generation
    if (generationStateRef.current.isActive) {
      console.warn('[AI Reels] generateReel: Generation already in progress, ignoring duplicate request');
      toast.info('Generation already in progress...');
      return null;
    }
    
    console.log('[AI Reels] generateReel: Starting generation...');
    generationStateRef.current.isActive = true;
    setIsGenerating(true);
    setGenerationProgress(0);
    setLastError(null);

    const startTime = Date.now();

    try {
      // Start generation with retry logic
      let genData: GenerationResult | null = null;
      let genRetries = 0;
      const maxGenRetries = 3;
      
      while (genRetries <= maxGenRetries) {
        console.log(`[AI Reels] generateReel: Attempt ${genRetries + 1}/${maxGenRetries + 1}`);
        try {
          console.log('[AI Reels] generateReel: Invoking generate-ai-reel function...');
          const { data, error: genError } = await supabase.functions.invoke('generate-ai-reel', {
            body: { 
              action: 'generate', 
              imageUrl, 
              prompt,
              parentReelId: options?.parentReelId,
              hookId: options?.hookId
            }
          });
          
          console.log('[AI Reels] generateReel: Function response', { data, genError });
          
          if (genError) throw genError;
          
          // Handle structured error responses
          if (data?.error) {
            console.log('[AI Reels] generateReel: Got error in response data', data);
            const parsed = parseAIReelError(data);
            setLastError(parsed);
            
            if (isQuotaError(parsed)) {
              console.log('[AI Reels] generateReel: Quota error detected', parsed);
              toast.error(getInlineErrorMessage(parsed));
              // Refresh usage to update UI
              await checkUsage();
              return null;
            }
            
            throw new Error(data.error);
          }
          
          console.log('[AI Reels] generateReel: Generation started successfully', data);
          genData = data;
          break;
        } catch (err: any) {
          genRetries++;
          console.warn(`[AI Reels] generateReel: Attempt ${genRetries}/${maxGenRetries} failed:`, err);
          
          // Don't retry quota/rate limit errors
          const parsed = parseAIReelError(err);
          if (isQuotaError(parsed)) {
            console.log('[AI Reels] generateReel: Quota error on retry, aborting', parsed);
            setLastError(parsed);
            toast.error(getInlineErrorMessage(parsed));
            await checkUsage();
            return null;
          }
          
          if (genRetries > maxGenRetries) {
            console.error('[AI Reels] generateReel: Max retries exceeded');
            throw err;
          }
          
          const delay = 1000 * Math.pow(2, genRetries - 1);
          console.log(`[AI Reels] generateReel: Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      if (!genData) throw new Error('Failed to start generation');

      const { generationId, usageId } = genData;
      console.log('[AI Reels] generateReel: Got generationId:', generationId, 'usageId:', usageId);
      
      // Store for resume capability
      generationStateRef.current.generationId = generationId;
      generationStateRef.current.usageId = usageId || null;
      
      setGenerationProgress(10);

      // Poll for completion with improved error handling
      let attempts = 0;
      const maxAttempts = 120; // 10 minutes max (5s intervals)
      let consecutiveErrors = 0;
      const maxConsecutiveErrors = 5;
      
      console.log('[AI Reels] generateReel: Starting polling loop...');
      
      while (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        attempts++;

        try {
          console.log(`[AI Reels] generateReel: Poll attempt ${attempts}/${maxAttempts}...`);
          const { data: statusData, error: statusError } = await supabase.functions.invoke('generate-ai-reel', {
            body: { action: 'check-status', generationId }
          });

          console.log('[AI Reels] generateReel: Poll response', { statusData, statusError });

          if (statusError) throw statusError;
          
          // Reset consecutive error counter on success
          consecutiveErrors = 0;

          const status = statusData as StatusResult;
          console.log('[AI Reels] generateReel: Current status:', status.status);
          
          // Update progress based on status
          if (status.status === 'queued') {
            setGenerationProgress(Math.min(20, 10 + attempts));
          } else if (status.status === 'dreaming') {
            setGenerationProgress(Math.min(90, 20 + (attempts * 2)));
          }

          if (status.status === 'completed' && status.videoUrl) {
            const elapsedTime = (Date.now() - startTime) / 1000;
            console.log('[AI Reels] generateReel: COMPLETED in', elapsedTime, 'seconds. Video URL:', status.videoUrl?.substring(0, 50) + '...');
            setGenerationProgress(100);
            toast.success('AI Reel generated successfully!');
            
            // Refresh usage
            await checkUsage();
            
            // Clear generation state
            generationStateRef.current = { isActive: false, generationId: null, usageId: null };
            
            return status.videoUrl;
          }

          if (status.status === 'failed') {
            console.error('[AI Reels] generateReel: Generation FAILED:', status.error);
            const parsed = parseAIReelError({ error: status.error, code: 'LUMA_FAILED' });
            setLastError(parsed);
            throw new Error(status.error || 'Generation failed');
          }
        } catch (pollError: any) {
          consecutiveErrors++;
          console.warn(`[AI Reels] generateReel: Poll attempt ${attempts} failed (${consecutiveErrors}/${maxConsecutiveErrors}):`, pollError);
          
          if (consecutiveErrors >= maxConsecutiveErrors) {
            console.error('[AI Reels] generateReel: Max consecutive errors reached, aborting');
            // Don't completely fail - allow resume
            const parsed = parseAIReelError({ 
              message: 'Lost connection. Your reel may still be processing.',
              code: 'NETWORK_ERROR'
            });
            setLastError(parsed);
            toast.error('Connection lost. Check "My AI Reels" to see if generation completed.');
            return null;
          }
          
          // Continue polling despite transient errors
        }
      }

      // Timeout reached
      console.error('[AI Reels] generateReel: TIMEOUT after', maxAttempts, 'attempts');
      const parsed = parseAIReelError({ message: 'Generation timed out', code: 'TIMEOUT' });
      setLastError(parsed);
      toast.error('Generation timed out. Check "My AI Reels" - your reel may still be processing.');
      return null;
    } catch (error: any) {
      console.error('[AI Reels] generateReel: FATAL ERROR:', error);
      
      const parsed = parseAIReelError(error);
      setLastError(parsed);
      toast.error(getInlineErrorMessage(parsed));
      
      return null;
    } finally {
      const totalTime = Date.now() - startTime;
      console.log('[AI Reels] generateReel: Finished. Total time:', totalTime, 'ms');
      setIsGenerating(false);
      setGenerationProgress(0);
      generationStateRef.current.isActive = false;
    }
  }, [checkUsage]);

  const getTierLabel = useCallback((): string => {
    if (!usage) return '';
    if (usage.tier === 'free') return 'Upgrade to Pro for AI Reels';
    if (usage.tier === 'agency') return 'Unlimited AI Reels';
    return `${usage.remaining}/${usage.limit} reels this week`;
  }, [usage]);
  
  const getRateLimitMessage = useCallback((): string | null => {
    if (!usage?.rateLimited) return null;
    if (usage.retryAfterMinutes) {
      return `Rate limit reached. Try again in ${usage.retryAfterMinutes} minute${usage.retryAfterMinutes > 1 ? 's' : ''}.`;
    }
    return 'Rate limit reached. Please wait a few minutes.';
  }, [usage]);

  return {
    isGenerating,
    generationProgress,
    usage,
    lastError,
    checkUsage,
    canGenerateReel,
    generateReel,
    getTierLabel,
    getRateLimitMessage,
    isProOrHigher: subscription?.tier === 'pro' || subscription?.tier === 'agency'
  };
}
