import { motion } from 'framer-motion';
import { AlertTriangle, Info, RefreshCw, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { QualityCheckResult, QualityIssue, MAX_RETRY_COUNT, canRetryReel } from '@/lib/ai-reel-quality';
import { cn } from '@/lib/utils';

interface AIReelsQualityWarningProps {
  qualityResult: QualityCheckResult | null;
  retryCount: number;
  onImprove?: () => void;
  isImproving?: boolean;
  compact?: boolean;
}

export function AIReelsQualityWarning({ 
  qualityResult, 
  retryCount,
  onImprove,
  isImproving,
  compact = false 
}: AIReelsQualityWarningProps) {
  if (!qualityResult) return null;
  
  const canRetry = canRetryReel(retryCount);
  const hasErrors = qualityResult.issues.some(i => i.severity === 'error');
  const hasWarnings = qualityResult.issues.some(i => i.severity === 'warning');
  
  // If passed with no issues, show success badge in compact mode
  if (qualityResult.passed && !hasWarnings) {
    if (compact) {
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1 text-green-500">
                <CheckCircle className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">Quality OK</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">Video passed all quality checks (Score: {qualityResult.score}%)</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }
    return null;
  }
  
  // Compact mode for cards
  if (compact) {
    const Icon = hasErrors ? AlertTriangle : Info;
    const color = hasErrors ? 'text-destructive' : 'text-yellow-500';
    
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn("flex items-center gap-1", color)}>
              <Icon className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">
                {hasErrors ? 'Low Quality' : 'Check Quality'}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="max-w-[250px]">
            <div className="space-y-1">
              {qualityResult.issues.map((issue, i) => (
                <p key={i} className="text-xs">
                  • {issue.message}
                </p>
              ))}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
  
  // Full warning panel
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className={cn(
        "rounded-lg border p-4 space-y-3",
        hasErrors 
          ? "bg-destructive/10 border-destructive/30" 
          : "bg-yellow-500/10 border-yellow-500/30"
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn(
          "p-2 rounded-full",
          hasErrors ? "bg-destructive/20" : "bg-yellow-500/20"
        )}>
          <AlertTriangle className={cn(
            "h-4 w-4",
            hasErrors ? "text-destructive" : "text-yellow-500"
          )} />
        </div>
        
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className={cn(
              "text-sm font-medium",
              hasErrors ? "text-destructive" : "text-yellow-600 dark:text-yellow-400"
            )}>
              {hasErrors ? 'Quality Issues Detected' : 'Quality Warning'}
            </h4>
            <span className="text-xs text-muted-foreground">
              Score: {qualityResult.score}%
            </span>
          </div>
          
          <ul className="space-y-1">
            {qualityResult.issues.map((issue, index) => (
              <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                <span className={cn(
                  "inline-block w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0",
                  issue.severity === 'error' ? "bg-destructive" : "bg-yellow-500"
                )} />
                <span>
                  {issue.message}
                  {issue.fixSuggestion && (
                    <span className="block text-xs italic mt-0.5 text-muted-foreground/70">
                      💡 {issue.fixSuggestion}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      
      {/* Improve Button */}
      {canRetry && onImprove && (
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <span className="text-xs text-muted-foreground">
            Retries used: {retryCount}/{MAX_RETRY_COUNT}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={onImprove}
            disabled={isImproving}
            className="gap-2"
          >
            {isImproving ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Improving...
              </>
            ) : (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Improve Quality
              </>
            )}
          </Button>
        </div>
      )}
      
      {!canRetry && retryCount >= MAX_RETRY_COUNT && (
        <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
          Maximum retries reached. Try using a different image or preset.
        </p>
      )}
    </motion.div>
  );
}
