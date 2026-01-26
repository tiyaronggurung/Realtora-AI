import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type ConversionStatus = 'idle' | 'uploading' | 'processing' | 'completed' | 'failed' | 'timeout';

// Export preset definitions matching edge function
export type ExportPreset = 'instagram-reels' | 'tiktok' | 'youtube-shorts' | 'square' | 'landscape';

export const EXPORT_PRESETS: Record<ExportPreset, { label: string; width: number; height: number; aspectRatio: string; platform: string }> = {
  'instagram-reels': { label: 'Instagram Reels', width: 1080, height: 1920, aspectRatio: '9:16', platform: 'Instagram' },
  'tiktok': { label: 'TikTok', width: 1080, height: 1920, aspectRatio: '9:16', platform: 'TikTok' },
  'youtube-shorts': { label: 'YouTube Shorts', width: 1080, height: 1920, aspectRatio: '9:16', platform: 'YouTube' },
  'square': { label: 'Square', width: 1080, height: 1080, aspectRatio: '1:1', platform: 'Instagram/Facebook' },
  'landscape': { label: 'Landscape', width: 1920, height: 1080, aspectRatio: '16:9', platform: 'YouTube' },
};

// Get default preset based on aspect ratio
export function getDefaultPreset(aspectRatio: string): ExportPreset {
  switch (aspectRatio) {
    case '9:16':
      return 'instagram-reels';
    case '1:1':
      return 'square';
    case '16:9':
      return 'landscape';
    default:
      return 'instagram-reels';
  }
}

// Get available presets for an aspect ratio
export function getPresetsForAspectRatio(aspectRatio: string): ExportPreset[] {
  switch (aspectRatio) {
    case '9:16':
      return ['instagram-reels', 'tiktok', 'youtube-shorts'];
    case '1:1':
      return ['square'];
    case '16:9':
      return ['landscape'];
    default:
      return ['instagram-reels'];
  }
}

interface VideoJob {
  id: string;
  status: string;
  progress: number | null;
  output_url: string | null;
  error: string | null;
  source_url: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

interface ConversionResult {
  jobId: string;
  status: ConversionStatus;
  mp4Url?: string;
  filename?: string;
  exportPreset?: ExportPreset;
  dimensions?: { width: number; height: number };
  error?: string;
  reused?: boolean;
  mediaSaved?: boolean;
  mediaSaveError?: string;
}

interface UseVideoConversionOptions {
  onComplete?: (mp4Url: string, filename: string) => void;
  onError?: (error: string) => void;
  maxPollingDuration?: number; // in ms, default 5 minutes
  initialPollInterval?: number; // in ms, default 2000
  maxPollInterval?: number; // in ms, default 10000
}

// Map common errors to user-friendly messages
function mapErrorMessage(error: string): string {
  const errorLower = error.toLowerCase();
  
  if (errorLower.includes('not authenticated') || errorLower.includes('unauthorized')) {
    return 'Please sign in to convert videos.';
  }
  if (errorLower.includes('upload failed')) {
    return 'Failed to upload video. Please check your connection and try again.';
  }
  if (errorLower.includes('too large') || errorLower.includes('file size')) {
    return 'Video is too large. Try using fewer photos or shorter duration.';
  }
  if (errorLower.includes('network') || errorLower.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }
  if (errorLower.includes('timeout')) {
    return 'Conversion is taking longer than expected. Please try again.';
  }
  
  return error;
}

export function useVideoConversion(options?: UseVideoConversionOptions) {
  const {
    maxPollingDuration = 5 * 60 * 1000, // 5 minutes
    initialPollInterval = 2000,
    maxPollInterval = 10000,
  } = options || {};

  const [status, setStatus] = useState<ConversionStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [mp4Url, setMp4Url] = useState<string | null>(null);
  const [filename, setFilename] = useState<string | null>(null);
  const [exportPreset, setExportPreset] = useState<ExportPreset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [mediaSaveError, setMediaSaveError] = useState<string | null>(null);
  
  const pollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollStartTimeRef = useRef<number | null>(null);
  const pollIntervalRef = useRef<number>(initialPollInterval);
  const pollFailuresRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const sourceUrlRef = useRef<string | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (pollTimeoutRef.current) {
        clearTimeout(pollTimeoutRef.current);
        pollTimeoutRef.current = null;
      }
    };
  }, []);

  const stopPolling = useCallback(() => {
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
    pollStartTimeRef.current = null;
    pollIntervalRef.current = initialPollInterval;
    pollFailuresRef.current = 0;
  }, [initialPollInterval]);

  const pollJobStatus = useCallback(async (id: string) => {
    if (!mountedRef.current) return;

    // Check polling timeout
    if (pollStartTimeRef.current) {
      const elapsed = Date.now() - pollStartTimeRef.current;
      if (elapsed > maxPollingDuration) {
        stopPolling();
        setStatus('timeout');
        setError('Conversion is taking longer than expected.');
        return;
      }
    }

    try {
      const { data, error: fetchError } = await supabase
        .from('video_jobs')
        .select('id, status, progress, output_url, error, metadata')
        .eq('id', id)
        .single();

      if (!mountedRef.current) return;

      if (fetchError) {
        console.error('[useVideoConversion] Poll error:', fetchError);
        pollFailuresRef.current += 1;
        
        // Exponential backoff on failures
        if (pollFailuresRef.current >= 3) {
          pollIntervalRef.current = Math.min(pollIntervalRef.current * 1.5, maxPollInterval);
        }
        
        // Schedule next poll
        pollTimeoutRef.current = setTimeout(() => pollJobStatus(id), pollIntervalRef.current);
        return;
      }

      // Reset failure count on success
      pollFailuresRef.current = 0;

      const job = data as VideoJob;
      setProgress(job.progress || 0);

      if (job.status === 'completed' && job.output_url) {
        stopPolling();
        setStatus('completed');
        setMp4Url(job.output_url);
        setProgress(100);
        
        // Extract filename and preset from metadata
        const metadata = job.metadata as Record<string, unknown>;
        const jobFilename = metadata?.filename as string || 'video-export.mp4';
        const jobPreset = metadata?.exportPreset as ExportPreset || 'instagram-reels';
        
        setFilename(jobFilename);
        setExportPreset(jobPreset);
        
        if (metadata?.mediaSaveError) {
          setMediaSaveError(metadata.mediaSaveError as string);
        }
        
        options?.onComplete?.(job.output_url, jobFilename);
      } else if (job.status === 'failed') {
        stopPolling();
        setStatus('failed');
        setError(job.error || 'Conversion failed');
        options?.onError?.(job.error || 'Conversion failed');
      } else {
        // Still processing - schedule next poll
        pollTimeoutRef.current = setTimeout(() => pollJobStatus(id), pollIntervalRef.current);
      }
    } catch (err) {
      console.error('[useVideoConversion] Poll error:', err);
      if (mountedRef.current) {
        pollFailuresRef.current += 1;
        pollIntervalRef.current = Math.min(pollIntervalRef.current * 1.5, maxPollInterval);
        pollTimeoutRef.current = setTimeout(() => pollJobStatus(id), pollIntervalRef.current);
      }
    }
  }, [maxPollingDuration, maxPollInterval, options, stopPolling]);

  // Resume existing job on mount (for page refresh)
  const checkExistingJob = useCallback(async (sourceUrl: string, preset?: ExportPreset): Promise<VideoJob | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: jobs } = await supabase
        .from('video_jobs')
        .select('*')
        .eq('user_id', user.id)
        .eq('source_url', sourceUrl)
        .in('status', ['processing', 'completed'])
        .order('created_at', { ascending: false })
        .limit(10);

      if (jobs && jobs.length > 0) {
        // If preset specified, find matching job
        if (preset) {
          const matchingJob = jobs.find(job => {
            const metadata = job.metadata as Record<string, unknown>;
            return metadata?.exportPreset === preset;
          });
          if (matchingJob) return matchingJob as VideoJob;
        }
        // Otherwise return most recent
        return jobs[0] as VideoJob;
      }
      return null;
    } catch (err) {
      console.error('[useVideoConversion] Check existing job error:', err);
      return null;
    }
  }, []);

  const resumeJob = useCallback(async (sourceUrl: string, preset?: ExportPreset): Promise<boolean> => {
    const existingJob = await checkExistingJob(sourceUrl, preset);
    
    if (!existingJob) return false;

    setJobId(existingJob.id);
    sourceUrlRef.current = sourceUrl;
    
    const metadata = existingJob.metadata as Record<string, unknown>;
    const jobFilename = metadata?.filename as string || 'video-export.mp4';
    const jobPreset = metadata?.exportPreset as ExportPreset || 'instagram-reels';
    
    setFilename(jobFilename);
    setExportPreset(jobPreset);

    if (existingJob.status === 'completed' && existingJob.output_url) {
      setStatus('completed');
      setMp4Url(existingJob.output_url);
      setProgress(100);
      return true;
    }

    if (existingJob.status === 'processing') {
      setStatus('processing');
      setProgress(existingJob.progress || 50);
      
      // Resume polling
      pollStartTimeRef.current = Date.now();
      pollTimeoutRef.current = setTimeout(() => pollJobStatus(existingJob.id), pollIntervalRef.current);
      return true;
    }

    return false;
  }, [checkExistingJob, pollJobStatus]);

  const startConversion = useCallback(async (
    webmBlob: Blob,
    aspectRatio: string,
    preset: ExportPreset,
    metadata?: Record<string, unknown>
  ): Promise<ConversionResult | null> => {
    // Stop any existing polling
    stopPolling();
    
    setStatus('uploading');
    setProgress(0);
    setError(null);
    setMp4Url(null);
    setFilename(null);
    setExportPreset(preset);
    setMediaSaveError(null);

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Not authenticated');
      }

      // Upload WebM to storage first
      const timestamp = Date.now();
      const filePath = `${user.id}/videos/temp-${timestamp}.webm`;
      
      setProgress(10);

      const { error: uploadError } = await supabase.storage
        .from('user-media')
        .upload(filePath, webmBlob, { 
          contentType: 'video/webm',
          upsert: true 
        });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('user-media')
        .getPublicUrl(filePath);

      const sourceUrl = urlData.publicUrl;
      sourceUrlRef.current = sourceUrl;
      setProgress(20);
      setStatus('processing');

      // Call conversion edge function with export preset
      const { data, error: fnError } = await supabase.functions.invoke('convert-video', {
        body: {
          sourceUrl,
          aspectRatio,
          exportPreset: preset,
          metadata,
        },
      });

      if (fnError) {
        throw new Error(fnError.message || 'Conversion request failed');
      }

      if (!data.success && data.status !== 'processing') {
        throw new Error(data.error || 'Conversion failed');
      }

      setJobId(data.jobId);
      setFilename(data.filename);
      setExportPreset(data.exportPreset);

      // Handle reused completed job
      if (data.reused && data.status === 'completed' && data.mp4Url) {
        setStatus('completed');
        setMp4Url(data.mp4Url);
        setProgress(100);
        if (!data.mediaSaved && data.mediaSaveError) {
          setMediaSaveError(data.mediaSaveError);
        }
        options?.onComplete?.(data.mp4Url, data.filename);
        return {
          jobId: data.jobId,
          status: 'completed',
          mp4Url: data.mp4Url,
          filename: data.filename,
          exportPreset: data.exportPreset,
          dimensions: data.dimensions,
          reused: true,
          mediaSaved: data.mediaSaved,
          mediaSaveError: data.mediaSaveError,
        };
      }

      // If already completed (synchronous Cloudinary), return immediately
      if (data.status === 'completed' && data.mp4Url) {
        setStatus('completed');
        setMp4Url(data.mp4Url);
        setProgress(100);
        if (!data.mediaSaved && data.mediaSaveError) {
          setMediaSaveError(data.mediaSaveError);
        }
        options?.onComplete?.(data.mp4Url, data.filename);
        return {
          jobId: data.jobId,
          status: 'completed',
          mp4Url: data.mp4Url,
          filename: data.filename,
          exportPreset: data.exportPreset,
          dimensions: data.dimensions,
          mediaSaved: data.mediaSaved,
          mediaSaveError: data.mediaSaveError,
        };
      }

      // Otherwise start polling
      setProgress(data.progress || 50);
      pollStartTimeRef.current = Date.now();
      pollIntervalRef.current = initialPollInterval;
      pollFailuresRef.current = 0;
      pollTimeoutRef.current = setTimeout(() => pollJobStatus(data.jobId), pollIntervalRef.current);

      return {
        jobId: data.jobId,
        status: 'processing',
        filename: data.filename,
        exportPreset: data.exportPreset,
        dimensions: data.dimensions,
        reused: data.reused,
      };

    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Conversion failed';
      const userMessage = mapErrorMessage(rawMessage);
      console.error('[useVideoConversion] Error:', rawMessage);
      setStatus('failed');
      setError(userMessage);
      options?.onError?.(userMessage);
      return null;
    }
  }, [options, pollJobStatus, stopPolling, initialPollInterval]);

  const retry = useCallback(async (
    webmBlob: Blob,
    aspectRatio: string,
    preset: ExportPreset,
    metadata?: Record<string, unknown>
  ) => {
    return startConversion(webmBlob, aspectRatio, preset, metadata);
  }, [startConversion]);

  const reset = useCallback(() => {
    stopPolling();
    setStatus('idle');
    setProgress(0);
    setMp4Url(null);
    setFilename(null);
    setExportPreset(null);
    setError(null);
    setJobId(null);
    setMediaSaveError(null);
    sourceUrlRef.current = null;
  }, [stopPolling]);

  // Manual refresh for timeout state
  const manualRefresh = useCallback(async () => {
    if (!jobId) return;

    setStatus('processing');
    setError(null);
    pollStartTimeRef.current = Date.now();
    pollIntervalRef.current = initialPollInterval;
    pollFailuresRef.current = 0;
    pollTimeoutRef.current = setTimeout(() => pollJobStatus(jobId), pollIntervalRef.current);
  }, [jobId, pollJobStatus, initialPollInterval]);

  // Retry saving to media library
  const retrySaveToLibrary = useCallback(async () => {
    if (!mp4Url || !jobId) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Check if already saved
      const { data: existing } = await supabase
        .from('media_library')
        .select('id')
        .eq('user_id', user.id)
        .eq('file_path', mp4Url)
        .maybeSingle();

      if (existing) {
        setMediaSaveError(null);
        toast.success('MP4 already saved to library!');
        return;
      }

      // Get job metadata
      const { data: job } = await supabase
        .from('video_jobs')
        .select('metadata')
        .eq('id', jobId)
        .single();

      const metadata = (job?.metadata as Record<string, unknown>) || {};
      const jobFilename = metadata.filename as string || filename || 'video-export.mp4';
      const jobPreset = metadata.exportPreset as ExportPreset || exportPreset || 'instagram-reels';

      // Insert media record
      const { error: insertError } = await supabase
        .from('media_library')
        .insert({
          user_id: user.id,
          file_name: jobFilename,
          file_path: mp4Url,
          file_type: 'video',
          mime_type: 'video/mp4',
          file_size: 0,
          property_address: metadata.address as string || null,
          tags: ['generated', 'video', 'mp4', 'video-lite', 'exported', jobPreset],
          ai_metadata: {
            exportPreset: jobPreset,
            jobId,
          },
        });

      if (insertError) throw insertError;

      setMediaSaveError(null);
      toast.success('MP4 saved to Media Library!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed';
      console.error('[useVideoConversion] Retry save error:', message);
      setMediaSaveError(message);
      toast.error('Failed to save to library. Please try again.');
    }
  }, [mp4Url, jobId, filename, exportPreset]);

  // Download MP4 with proper filename
  const downloadMp4 = useCallback(() => {
    if (!mp4Url) return;
    
    const link = document.createElement('a');
    link.href = mp4Url;
    link.download = filename || `realtora-video-${Date.now()}.mp4`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('MP4 download started!');
  }, [mp4Url, filename]);

  // Copy filename to clipboard
  const copyFilename = useCallback(async () => {
    if (!filename) return;
    
    try {
      await navigator.clipboard.writeText(filename);
      toast.success('Filename copied to clipboard!');
    } catch {
      toast.error('Failed to copy filename');
    }
  }, [filename]);

  return {
    status,
    progress,
    mp4Url,
    filename,
    exportPreset,
    error,
    jobId,
    mediaSaveError,
    isConverting: status === 'uploading' || status === 'processing',
    isComplete: status === 'completed',
    isFailed: status === 'failed',
    isTimeout: status === 'timeout',
    startConversion,
    retry,
    reset,
    resumeJob,
    manualRefresh,
    retrySaveToLibrary,
    downloadMp4,
    copyFilename,
  };
}
