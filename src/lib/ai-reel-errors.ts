// AI Reels Error Normalization
// Centralized error codes and user-friendly messages

export type AIReelErrorCode =
  | 'RATE_LIMITED'
  | 'QUOTA_EXCEEDED'
  | 'RETRY_LIMIT_EXCEEDED'
  | 'LUMA_FAILED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'VIDEO_UNREACHABLE'
  | 'AUTH_ERROR'
  | 'INVALID_INPUT'
  | 'SERVER_ERROR'
  | 'UNKNOWN';

export interface AIReelError {
  code: AIReelErrorCode;
  message: string;
  userMessage: string;
  retryable: boolean;
  retryAfterMinutes?: number;
}

// Error code mapping from various sources
const ERROR_PATTERNS: Array<{
  pattern: RegExp | string;
  code: AIReelErrorCode;
}> = [
  { pattern: /rate.?limit/i, code: 'RATE_LIMITED' },
  { pattern: /weekly.*limit/i, code: 'QUOTA_EXCEEDED' },
  { pattern: /daily.*limit/i, code: 'QUOTA_EXCEEDED' },
  { pattern: /retry.?limit/i, code: 'RETRY_LIMIT_EXCEEDED' },
  { pattern: /luma/i, code: 'LUMA_FAILED' },
  { pattern: /timeout/i, code: 'TIMEOUT' },
  { pattern: /network|fetch|connection/i, code: 'NETWORK_ERROR' },
  { pattern: /unauthorized|invalid.?token|auth/i, code: 'AUTH_ERROR' },
  { pattern: /invalid.*image|image.*required/i, code: 'INVALID_INPUT' },
];

// User-friendly error messages
const USER_MESSAGES: Record<AIReelErrorCode, string> = {
  RATE_LIMITED: 'You\'ve reached the rate limit. Please wait a few minutes.',
  QUOTA_EXCEEDED: 'Weekly limit reached. Resets on Sunday.',
  RETRY_LIMIT_EXCEEDED: 'Maximum retries reached. Please start a new generation.',
  LUMA_FAILED: 'AI generation failed. Please try again with a different image.',
  TIMEOUT: 'Generation timed out. Your reel may still be processing.',
  NETWORK_ERROR: 'Connection issue. Please check your internet and try again.',
  VIDEO_UNREACHABLE: 'Video failed to load. It may still be processing.',
  AUTH_ERROR: 'Session expired. Please sign in again.',
  INVALID_INPUT: 'Invalid image. Please select a different photo.',
  SERVER_ERROR: 'Server error. Please try again in a moment.',
  UNKNOWN: 'Something went wrong. Please try again.',
};

// Which errors can be retried
const RETRYABLE_ERRORS: Set<AIReelErrorCode> = new Set([
  'NETWORK_ERROR',
  'TIMEOUT',
  'SERVER_ERROR',
  'LUMA_FAILED',
]);

/**
 * Parse raw error into normalized AIReelError
 */
export function parseAIReelError(error: unknown): AIReelError {
  const rawMessage = extractErrorMessage(error);
  const code = classifyError(rawMessage, error);
  const retryAfterMinutes = extractRetryTime(error);
  
  return {
    code,
    message: rawMessage,
    userMessage: USER_MESSAGES[code],
    retryable: RETRYABLE_ERRORS.has(code),
    retryAfterMinutes,
  };
}

/**
 * Extract error message from various error shapes
 */
function extractErrorMessage(error: unknown): string {
  if (!error) return 'Unknown error';
  
  if (typeof error === 'string') return error;
  
  if (error instanceof Error) return error.message;
  
  if (typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    return (obj.message as string) || 
           (obj.error as string) || 
           JSON.stringify(error);
  }
  
  return String(error);
}

/**
 * Classify error into error code
 */
function classifyError(message: string, error: unknown): AIReelErrorCode {
  // Check for explicit error codes in response
  if (typeof error === 'object' && error !== null) {
    const obj = error as Record<string, unknown>;
    if (obj.rateLimited) return 'RATE_LIMITED';
    if (obj.quotaExceeded) return 'QUOTA_EXCEEDED';
  }
  
  // Pattern matching
  for (const { pattern, code } of ERROR_PATTERNS) {
    if (typeof pattern === 'string') {
      if (message.toLowerCase().includes(pattern.toLowerCase())) {
        return code;
      }
    } else if (pattern.test(message)) {
      return code;
    }
  }
  
  // Check HTTP status codes
  if (typeof error === 'object' && error !== null) {
    const obj = error as Record<string, unknown>;
    const status = obj.status as number;
    if (status === 429) return 'RATE_LIMITED';
    if (status === 401 || status === 403) return 'AUTH_ERROR';
    if (status >= 500) return 'SERVER_ERROR';
  }
  
  return 'UNKNOWN';
}

/**
 * Extract retry time from error response
 */
function extractRetryTime(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null) {
    const obj = error as Record<string, unknown>;
    if (typeof obj.retryAfterMinutes === 'number') {
      return obj.retryAfterMinutes;
    }
  }
  return undefined;
}

/**
 * Get inline error message for UI display
 */
export function getInlineErrorMessage(error: AIReelError): string {
  if (error.code === 'RATE_LIMITED' && error.retryAfterMinutes) {
    return `Rate limit reached. Try again in ${error.retryAfterMinutes} minute${error.retryAfterMinutes > 1 ? 's' : ''}.`;
  }
  return error.userMessage;
}

/**
 * Check if error is quota-related (prevents generation)
 */
export function isQuotaError(error: AIReelError): boolean {
  return error.code === 'QUOTA_EXCEEDED' || error.code === 'RATE_LIMITED';
}

/**
 * Check if error is retry-related
 */
export function isRetryError(error: AIReelError): boolean {
  return error.code === 'RETRY_LIMIT_EXCEEDED';
}
