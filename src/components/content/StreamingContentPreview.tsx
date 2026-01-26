import { motion } from "framer-motion";
import { Sparkles, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface StreamedContent {
  hook: string;
  caption: string;
  hashtags: string[];
  impactScore: number;
  script: string;
  isComplete: boolean;
}

interface StreamingContentPreviewProps {
  content: StreamedContent | null;
  rawText: string;
  isStreaming: boolean;
}

export function StreamingContentPreview({
  content,
  rawText,
  isStreaming,
}: StreamingContentPreviewProps) {
  if (!content && !rawText) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <Card className="border-accent/30 bg-gradient-to-br from-background to-accent/5">
        <CardContent className="p-6 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <motion.div
                animate={isStreaming ? { rotate: 360 } : {}}
                transition={{ duration: 2, repeat: isStreaming ? Infinity : 0, ease: "linear" }}
              >
                <Sparkles className="w-5 h-5 text-accent" />
              </motion.div>
              <span className="font-semibold text-foreground">
                {isStreaming ? "Generating content..." : "Content ready!"}
              </span>
            </div>
            {content?.impactScore ? (
              <Badge className="bg-accent text-accent-foreground">
                Impact: {content.impactScore}/100
              </Badge>
            ) : isStreaming ? (
              <Badge variant="outline" className="text-muted-foreground">
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                Calculating...
              </Badge>
            ) : null}
          </div>

          {/* Hook */}
          {content?.hook && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-1"
            >
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Hook
              </p>
              <p className="text-lg font-bold text-foreground leading-tight">
                "{content.hook}"
                {isStreaming && <span className="animate-pulse">|</span>}
              </p>
            </motion.div>
          )}

          {/* Caption */}
          {content?.caption && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-1"
            >
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Caption
              </p>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-sm text-foreground whitespace-pre-line">
                  {content.caption}
                  {isStreaming && !content.hashtags?.length && (
                    <span className="animate-pulse">|</span>
                  )}
                </p>
              </div>
            </motion.div>
          )}

          {/* Hashtags */}
          {content?.hashtags && content.hashtags.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-1"
            >
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Hashtags
              </p>
              <div className="flex flex-wrap gap-1">
                {content.hashtags.map((tag, i) => (
                  <motion.span
                    key={`${tag}-${i}`}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="text-xs text-accent"
                  >
                    #{tag}
                  </motion.span>
                ))}
                {isStreaming && !content.impactScore && (
                  <span className="text-xs text-muted-foreground animate-pulse">...</span>
                )}
              </div>
            </motion.div>
          )}

          {/* Script (if video) */}
          {content?.script && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-1"
            >
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Script
              </p>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-sm text-foreground whitespace-pre-line">
                  {content.script}
                </p>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
