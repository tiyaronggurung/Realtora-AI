import { useState, useCallback, useRef } from "react";
import { toast } from "@/hooks/use-toast";
import { 
  withRetry, 
  parseAPIError, 
  generateFallbackContent,
  type APIError,
  type RetryConfig
} from "@/lib/api-error-handler";

interface UseAPIErrorOptions {
  showRetryToast?: boolean;
  maxRetries?: number;
  context?: string;
}

interface APIErrorState {
  error: APIError | null;
  isRetrying: boolean;
  retryCount: number;
  lastAttempt: Date | null;
}

export function useAPIError(options: UseAPIErrorOptions = {}) {
  const { showRetryToast = true, maxRetries = 3, context = "API call" } = options;
  
  const [state, setState] = useState<APIErrorState>({
    error: null,
    isRetrying: false,
    retryCount: 0,
    lastAttempt: null,
  });

  const retryCallbackRef = useRef<(() => void) | null>(null);

  const clearError = useCallback(() => {
    setState({
      error: null,
      isRetrying: false,
      retryCount: 0,
      lastAttempt: null,
    });
  }, []);

  const handleError = useCallback((error: unknown, onRetry?: () => void) => {
    const parsed = parseAPIError(error);
    
    retryCallbackRef.current = onRetry || null;
    
    setState(prev => ({
      error: parsed,
      isRetrying: false,
      retryCount: prev.retryCount + 1,
      lastAttempt: new Date(),
    }));

    // Show appropriate toast based on error type
    if (showRetryToast) {
      const toastConfig = getToastConfig(parsed, onRetry);
      toast(toastConfig);
    }

    console.error(`[${context}]`, {
      type: parsed.type,
      message: parsed.message,
      retryable: parsed.retryable,
    });

    return parsed;
  }, [context, showRetryToast]);

  const executeWithRetry = useCallback(async <T>(
    operation: () => Promise<T>,
    fallback?: T | (() => T),
    config?: RetryConfig
  ): Promise<T | null> => {
    clearError();
    setState(prev => ({ ...prev, isRetrying: true }));

    try {
      const result = await withRetry(operation, {
        maxRetries,
        ...config,
        onRetryAttempt: (attempt, max) => {
          setState(prev => ({ ...prev, retryCount: attempt }));
          toast({
            title: "Retrying...",
            description: `Attempt ${attempt} of ${max}`,
          });
        },
      });
      
      setState(prev => ({ ...prev, isRetrying: false }));
      return result;
    } catch (error) {
      setState(prev => ({ ...prev, isRetrying: false }));
      handleError(error);

      // Return fallback if provided
      if (fallback !== undefined) {
        const fallbackValue = typeof fallback === "function" ? (fallback as () => T)() : fallback;
        toast({
          title: "Using backup content",
          description: "We couldn't reach the AI, but here's something to get you started.",
        });
        return fallbackValue;
      }

      return null;
    }
  }, [clearError, handleError, maxRetries]);

  const retry = useCallback(() => {
    if (retryCallbackRef.current) {
      clearError();
      retryCallbackRef.current();
    }
  }, [clearError]);

  return {
    error: state.error,
    isRetrying: state.isRetrying,
    retryCount: state.retryCount,
    hasError: state.error !== null,
    isRetryable: state.error?.retryable ?? false,
    clearError,
    handleError,
    executeWithRetry,
    retry,
    generateFallback: generateFallbackContent,
  };
}

function getToastConfig(error: APIError, onRetry?: () => void) {
  const configs: Record<APIError["type"], { title: string; description: string; variant?: "default" | "destructive" }> = {
    network: {
      title: "📡 Connection Issue",
      description: "Check your internet and try again.",
      variant: "destructive",
    },
    timeout: {
      title: "⏱️ Taking Too Long",
      description: "The server is busy. We'll keep trying.",
      variant: "default",
    },
    rate_limit: {
      title: "🚦 Slow Down",
      description: "Too many requests. Wait a moment and try again.",
      variant: "default",
    },
    auth: {
      title: "🔐 Session Expired",
      description: "Please log in again to continue.",
      variant: "destructive",
    },
    server: {
      title: "⚠️ Server Issue",
      description: "Something went wrong on our end. Trying again...",
      variant: "destructive",
    },
    validation: {
      title: "📝 Invalid Input",
      description: "Please check your input and try again.",
      variant: "destructive",
    },
    unknown: {
      title: "😕 Something Went Wrong",
      description: "An unexpected error occurred.",
      variant: "destructive",
    },
  };

  return configs[error.type];
}

// Specialized hook for content generation with fallback
export function useContentGenerationError() {
  const apiError = useAPIError({ context: "Content Generation" });

  const generateWithFallback = useCallback(async <T>(
    operation: () => Promise<T>,
    prompt: string
  ): Promise<T | null> => {
    try {
      const result = await apiError.executeWithRetry(operation);
      return result;
    } catch {
      // Return fallback content if operation fails completely
      toast({
        title: "Using backup content",
        description: "We couldn't reach the AI, but here's something to get you started.",
      });
      return null;
    }
  }, [apiError]);

  return {
    ...apiError,
    generateWithFallback,
    getFallbackContent: generateFallbackContent,
  };
}
