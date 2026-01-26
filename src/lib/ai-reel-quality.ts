// AI Reel Quality Control utilities
// Lightweight QC checks for generated video reels

export interface QualityCheckResult {
  passed: boolean;
  score: number; // 0-100
  issues: QualityIssue[];
}

export interface QualityIssue {
  code: string;
  message: string;
  severity: 'error' | 'warning';
  fixSuggestion?: string;
}

// Maximum allowed retries per reel to control costs
export const MAX_RETRY_COUNT = 2;

// Expected duration range for AI reels (seconds)
export const EXPECTED_DURATION_RANGE = { min: 3, max: 12 };

// Video URL reachability check
async function checkVideoReachable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch {
    return false;
  }
}

// Duration check (requires actual video metadata)
function checkDuration(durationSeconds: number | null): QualityIssue | null {
  if (durationSeconds === null) {
    return {
      code: 'DURATION_UNKNOWN',
      message: 'Video duration could not be verified',
      severity: 'warning'
    };
  }
  
  if (durationSeconds < EXPECTED_DURATION_RANGE.min) {
    return {
      code: 'DURATION_TOO_SHORT',
      message: `Video is too short (${durationSeconds}s). Expected at least ${EXPECTED_DURATION_RANGE.min}s.`,
      severity: 'error',
      fixSuggestion: 'Try regenerating with a different preset or image'
    };
  }
  
  if (durationSeconds > EXPECTED_DURATION_RANGE.max) {
    return {
      code: 'DURATION_TOO_LONG',
      message: `Video is longer than expected (${durationSeconds}s)`,
      severity: 'warning'
    };
  }
  
  return null;
}

// Get video metadata from URL
export async function getVideoMetadata(url: string): Promise<{ 
  duration: number | null; 
  width: number | null; 
  height: number | null 
}> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';
    
    const timeout = setTimeout(() => {
      video.src = '';
      resolve({ duration: null, width: null, height: null });
    }, 10000); // 10 second timeout
    
    video.onloadedmetadata = () => {
      clearTimeout(timeout);
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight
      });
      video.src = '';
    };
    
    video.onerror = () => {
      clearTimeout(timeout);
      resolve({ duration: null, width: null, height: null });
    };
    
    video.src = url;
  });
}

// Check if video is vertical (9:16 aspect ratio)
function checkVerticalOrientation(width: number | null, height: number | null): QualityIssue | null {
  if (width === null || height === null) {
    return {
      code: 'ORIENTATION_UNKNOWN',
      message: 'Video orientation could not be verified',
      severity: 'warning'
    };
  }
  
  // Allow some tolerance for aspect ratio
  const aspectRatio = height / width;
  const expectedRatio = 16 / 9; // ~1.78 for vertical
  
  if (aspectRatio < 1.2) {
    return {
      code: 'NOT_VERTICAL',
      message: 'Video is not in vertical format (expected 9:16)',
      severity: 'error',
      fixSuggestion: 'The AI may have generated a horizontal video. Try regenerating.'
    };
  }
  
  return null;
}

// Run all quality checks on a completed reel
export async function runQualityChecks(
  videoUrl: string,
  durationSeconds?: number | null
): Promise<QualityCheckResult> {
  const issues: QualityIssue[] = [];
  let score = 100;
  
  // Check 1: Video URL is reachable
  const isReachable = await checkVideoReachable(videoUrl);
  if (!isReachable) {
    issues.push({
      code: 'VIDEO_UNREACHABLE',
      message: 'Video URL is not accessible',
      severity: 'error',
      fixSuggestion: 'The video may have failed to render. Try regenerating.'
    });
    score -= 50;
  }
  
  // Only run metadata checks if video is reachable
  if (isReachable) {
    const metadata = await getVideoMetadata(videoUrl);
    
    // Check 2: Duration
    const actualDuration = durationSeconds ?? metadata.duration;
    const durationIssue = checkDuration(actualDuration ? Math.round(actualDuration) : null);
    if (durationIssue) {
      issues.push(durationIssue);
      score -= durationIssue.severity === 'error' ? 30 : 10;
    }
    
    // Check 3: Vertical orientation
    const orientationIssue = checkVerticalOrientation(metadata.width, metadata.height);
    if (orientationIssue) {
      issues.push(orientationIssue);
      score -= orientationIssue.severity === 'error' ? 25 : 10;
    }
  }
  
  return {
    passed: score >= 60 && !issues.some(i => i.severity === 'error'),
    score: Math.max(0, score),
    issues
  };
}

// Check if a reel can be retried (hasn't exceeded max retries)
export function canRetryReel(currentRetryCount: number): boolean {
  return currentRetryCount < MAX_RETRY_COUNT;
}

// Get quality status label
export function getQualityLabel(score: number | null): 'excellent' | 'good' | 'low' | 'unknown' {
  if (score === null) return 'unknown';
  if (score >= 90) return 'excellent';
  if (score >= 60) return 'good';
  return 'low';
}

// Get quality color for UI
export function getQualityColor(label: 'excellent' | 'good' | 'low' | 'unknown'): string {
  switch (label) {
    case 'excellent': return 'text-green-500';
    case 'good': return 'text-blue-500';
    case 'low': return 'text-yellow-500';
    default: return 'text-muted-foreground';
  }
}
