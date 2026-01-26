import { useEffect } from "react";
import { motion } from "framer-motion";
import { 
  CheckCircle2, 
  Circle, 
  Video, 
  Download, 
  Globe, 
  Sparkles,
  ArrowRight,
  Clock,
  Zap
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useTrialActivation } from "@/hooks/use-trial-activation";

interface TrialChecklistModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CHECKLIST_ICONS: Record<string, typeof Video> = {
  mp4: Video,
  publish_kit: Download,
  lead_page: Globe,
};

export function TrialChecklistModal({ open, onOpenChange }: TrialChecklistModalProps) {
  const {
    daysRemaining,
    checklistItems,
    completedCount,
    totalCount,
    progressPercent,
    logChecklistOpened,
  } = useTrialActivation();
  
  // Log when modal opens
  useEffect(() => {
    if (open) {
      logChecklistOpened();
    }
  }, [open, logChecklistOpened]);
  
  const isComplete = completedCount === totalCount;
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            Get the most from your trial
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Progress Header */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>{daysRemaining} {daysRemaining === 1 ? "day" : "days"} remaining</span>
              </div>
              <span className="font-medium text-primary">
                {completedCount}/{totalCount} complete
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
          
          {/* Checklist Items */}
          <div className="space-y-3">
            {checklistItems.map((item, index) => {
              const Icon = CHECKLIST_ICONS[item.id] || Circle;
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ 
                    delay: index * 0.1, 
                    duration: 0.3,
                    ease: [0.16, 1, 0.3, 1] 
                  }}
                  className={`
                    flex items-start gap-3 p-4 rounded-xl border transition-all
                    ${item.completed 
                      ? "bg-primary/5 border-primary/20" 
                      : "bg-muted/30 border-border hover:border-primary/30"
                    }
                  `}
                >
                  <div className={`
                    flex items-center justify-center w-8 h-8 rounded-full shrink-0
                    ${item.completed ? "bg-primary/20" : "bg-muted"}
                  `}>
                    {item.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-primary" />
                    ) : (
                      <Icon className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className={`
                      text-sm font-medium
                      ${item.completed ? "text-primary" : "text-foreground"}
                    `}>
                      {item.label}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  
                  {item.completed && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="shrink-0"
                    >
                      <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
                        Done
                      </span>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
          
          {/* CTA Section */}
          <div className="pt-2">
            {isComplete ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center space-y-3"
              >
                <div className="flex items-center justify-center gap-2 text-primary">
                  <Sparkles className="w-5 h-5" />
                  <span className="font-medium">You're all set!</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  You've completed all trial activities. Keep creating!
                </p>
              </motion.div>
            ) : (
              <Link to="/dashboard/video" onClick={() => onOpenChange(false)}>
                <Button className="w-full gap-2">
                  <Zap className="w-4 h-4" />
                  Start with Video Creator
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            )}
          </div>
          
          {/* Quick tip */}
          {!isComplete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-center"
            >
              <p className="text-xs text-muted-foreground">
                💡 Tip: Use the Instagram preset + Modern template for quick results
              </p>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
