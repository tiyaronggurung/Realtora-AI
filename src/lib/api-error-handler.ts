import { toast } from "@/hooks/use-toast";

// Error types for categorization
export type APIErrorType = 
  | "network" 
  | "timeout" 
  | "rate_limit" 
  | "auth" 
  | "server" 
  | "validation" 
  | "unknown";

export interface APIError {
  type: APIErrorType;
  message: string;
  originalError?: unknown;
  retryable: boolean;
}

// User-friendly error messages
const ERROR_MESSAGES: Record<APIErrorType, { title: string; description: string }> = {
  network: {
    title: "Connection Issue",
    description: "Please check your internet connection and try again.",
  },
  timeout: {
    title: "Request Timed Out",
    description: "The server is taking too long. We'll retry automatically.",
  },
  rate_limit: {
    title: "Too Many Requests",
    description: "Please wait a moment before trying again.",
  },
  auth: {
    title: "Session Expired",
    description: "Please log in again to continue.",
  },
  server: {
    title: "Server Error",
    description: "Something went wrong on our end. Please try again.",
  },
  validation: {
    title: "Invalid Request",
    description: "Please check your input and try again.",
  },
  unknown: {
    title: "Something Went Wrong",
    description: "An unexpected error occurred. Please try again.",
  },
};

// Parse error response to determine type
export function parseAPIError(error: unknown): APIError {
  const errorMessage = error instanceof Error ? error.message : String(error);
  const lowerMessage = errorMessage.toLowerCase();

  // Network errors
  if (
    lowerMessage.includes("network") ||
    lowerMessage.includes("failed to fetch") ||
    lowerMessage.includes("net::err") ||
    lowerMessage.includes("connection")
  ) {
    return {
      type: "network",
      message: errorMessage,
      originalError: error,
      retryable: true,
    };
  }

  // Timeout errors
  if (
    lowerMessage.includes("timeout") ||
    lowerMessage.includes("timed out") ||
    lowerMessage.includes("aborted")
  ) {
    return {
      type: "timeout",
      message: errorMessage,
      originalError: error,
      retryable: true,
    };
  }

  // Rate limit errors
  if (
    lowerMessage.includes("rate limit") ||
    lowerMessage.includes("too many requests") ||
    lowerMessage.includes("429")
  ) {
    return {
      type: "rate_limit",
      message: errorMessage,
      originalError: error,
      retryable: true,
    };
  }

  // Auth errors
  if (
    lowerMessage.includes("unauthorized") ||
    lowerMessage.includes("unauthenticated") ||
    lowerMessage.includes("session") ||
    lowerMessage.includes("401") ||
    lowerMessage.includes("403")
  ) {
    return {
      type: "auth",
      message: errorMessage,
      originalError: error,
      retryable: false,
    };
  }

  // Server errors
  if (
    lowerMessage.includes("500") ||
    lowerMessage.includes("502") ||
    lowerMessage.includes("503") ||
    lowerMessage.includes("504") ||
    lowerMessage.includes("internal server")
  ) {
    return {
      type: "server",
      message: errorMessage,
      originalError: error,
      retryable: true,
    };
  }

  // Validation errors
  if (
    lowerMessage.includes("validation") ||
    lowerMessage.includes("invalid") ||
    lowerMessage.includes("required") ||
    lowerMessage.includes("400")
  ) {
    return {
      type: "validation",
      message: errorMessage,
      originalError: error,
      retryable: false,
    };
  }

  return {
    type: "unknown",
    message: errorMessage,
    originalError: error,
    retryable: true,
  };
}

// Show user-friendly toast with retry option
export function showErrorToast(
  error: APIError,
  options?: {
    onRetry?: () => void;
    customTitle?: string;
    customDescription?: string;
  }
) {
  const { title, description } = ERROR_MESSAGES[error.type];

  toast({
    variant: "destructive",
    title: options?.customTitle || title,
    description: options?.customDescription || description,
  });
  
  // If retryable and has retry callback, show a second actionable toast
  if (error.retryable && options?.onRetry) {
    setTimeout(() => {
      toast({
        title: "Want to try again?",
        description: "Click below to retry the operation.",
        action: {
          label: "Retry",
          onClick: options.onRetry!,
        } as any,
      });
    }, 500);
  }
}

// Retry configuration
export interface RetryConfig {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryableErrors?: APIErrorType[];
  onRetryAttempt?: (attempt: number, maxRetries: number) => void;
}

const DEFAULT_RETRY_CONFIG: Required<Omit<RetryConfig, 'onRetryAttempt'>> & Pick<RetryConfig, 'onRetryAttempt'> = {
  maxRetries: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
  retryableErrors: ["network", "timeout", "rate_limit", "server", "unknown"],
  onRetryAttempt: undefined,
};

// Calculate delay with exponential backoff and jitter
function calculateDelay(attempt: number, config: { initialDelay: number; maxDelay: number; backoffMultiplier: number }): number {
  const exponentialDelay = config.initialDelay * Math.pow(config.backoffMultiplier, attempt);
  const cappedDelay = Math.min(exponentialDelay, config.maxDelay);
  // Add jitter (±20%)
  const jitter = cappedDelay * (0.8 + Math.random() * 0.4);
  return Math.floor(jitter);
}

// Sleep utility
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Main retry wrapper
export async function withRetry<T>(
  operation: () => Promise<T>,
  config?: RetryConfig
): Promise<T> {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: APIError | null = null;

  for (let attempt = 0; attempt <= finalConfig.maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = parseAPIError(error);

      // Check if error is retryable
      if (!finalConfig.retryableErrors.includes(lastError.type)) {
        throw error;
      }

      // Check if we have retries left
      if (attempt >= finalConfig.maxRetries) {
        console.error(`[API] All ${finalConfig.maxRetries} retries exhausted`, lastError);
        throw error;
      }

      // Notify about retry attempt
      if (finalConfig.onRetryAttempt) {
        finalConfig.onRetryAttempt(attempt + 1, finalConfig.maxRetries);
      }

      // Calculate delay and wait
      const delay = calculateDelay(attempt, finalConfig);
      console.log(
        `[API] Retry attempt ${attempt + 1}/${finalConfig.maxRetries} after ${delay}ms`,
        { error: lastError.message }
      );

      await sleep(delay);
    }
  }

  throw lastError?.originalError || new Error("Operation failed after retries");
}

// Convenience wrapper for Supabase edge function calls
export async function invokeWithRetry<T>(
  supabase: { functions: { invoke: (name: string, options?: { body?: unknown }) => Promise<{ data: T; error: Error | null }> } },
  functionName: string,
  body?: Record<string, unknown>,
  retryConfig?: RetryConfig
): Promise<T> {
  return withRetry(async () => {
    const { data, error } = await supabase.functions.invoke(functionName, { body });
    
    if (error) {
      throw error;
    }
    
    // Check for error in data response (common pattern)
    if (data && typeof data === 'object' && 'error' in data && (data as Record<string, unknown>).error) {
      throw new Error(String((data as Record<string, unknown>).error));
    }
    
    return data;
  }, retryConfig);
}

// Fallback content generator for when AI fails
export function generateFallbackContent(prompt: string): {
  hook: string;
  caption: string;
  hashtags: string[];
  impactScore: number;
} {
  const hooks = [
    "🏠 Looking for your dream home?",
    "📍 New listing alert!",
    "✨ Property spotlight of the day",
    "🔑 Your next chapter starts here",
    "🌟 Don't miss this opportunity!",
  ];

  const captions = [
    "Check out this amazing property! Perfect for those looking to make a move.\n\nContact me for more details and to schedule a viewing.",
    "This stunning home is now available! Great location, amazing features, and priced to sell.\n\nDM me to learn more!",
    "New on the market and ready for you! This property has everything you've been looking for.\n\nLet's connect!",
  ];

  const baseHashtags = [
    "realestate",
    "homeforsale",
    "property",
    "realtor",
    "dreamhome",
    "househunting",
    "newhome",
  ];

  return {
    hook: hooks[Math.floor(Math.random() * hooks.length)],
    caption: captions[Math.floor(Math.random() * captions.length)],
    hashtags: baseHashtags.slice(0, 5),
    impactScore: 65 + Math.floor(Math.random() * 15),
  };
}

// Hook for handling API errors with automatic toast
export function handleAPIError(
  error: unknown,
  context: string,
  options?: {
    onRetry?: () => void;
    showToast?: boolean;
    logError?: boolean;
  }
): APIError {
  const parsedError = parseAPIError(error);
  
  if (options?.logError !== false) {
    console.error(`[API Error] ${context}:`, {
      type: parsedError.type,
      message: parsedError.message,
      retryable: parsedError.retryable,
    });
  }

  if (options?.showToast !== false) {
    showErrorToast(parsedError, { onRetry: options?.onRetry });
  }

  return parsedError;
}

// Get user-friendly message for error type
export function getErrorMessage(error: unknown): string {
  const parsed = parseAPIError(error);
  return ERROR_MESSAGES[parsed.type].description;
}

// Check if error is retryable
export function isRetryableError(error: unknown): boolean {
  return parseAPIError(error).retryable;
}
