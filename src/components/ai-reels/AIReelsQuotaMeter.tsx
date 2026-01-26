import { motion } from 'framer-motion';
import { Sparkles, Crown, AlertCircle, Clock } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface AIReelsQuotaMeterProps {
  used: number;
  limit: number;
  tier: string;
  resetDate?: Date;
  rateLimited?: boolean;
  retryAfterMinutes?: number;
  onUpgradeClick?: () => void;
}

export function AIReelsQuotaMeter({ 
  used, 
  limit, 
  tier, 
  resetDate,
  rateLimited,
  retryAfterMinutes,
  onUpgradeClick
}: AIReelsQuotaMeterProps) {
  const navigate = useNavigate();
  const remaining = limit === -1 ? -1 : Math.max(0, limit - used);
  const percentage = limit > 0 ? (used / limit) * 100 : 0;
  const isUnlimited = limit === -1 || tier === 'agency';
  const isExhausted = remaining === 0 && !isUnlimited;
  const isFree = tier === 'free';

  // Calculate next reset (Sunday midnight UTC)
  const getNextReset = () => {
    if (resetDate) return resetDate;
    const now = new Date();
    const daysUntilSunday = (7 - now.getUTCDay()) % 7 || 7;
    const nextSunday = new Date(now);
    nextSunday.setUTCDate(now.getUTCDate() + daysUntilSunday);
    nextSunday.setUTCHours(0, 0, 0, 0);
    return nextSunday;
  };

  const nextReset = getNextReset();
  const daysUntilReset = Math.ceil((nextReset.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  if (isFree) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20"
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-amber-500/20">
            <Crown className="h-5 w-5 text-amber-500" />
          </div>
          <div className="flex-1">
            <h4 className="font-medium text-foreground">Upgrade to Pro</h4>
            <p className="text-sm text-muted-foreground mt-1">
              AI Reels are available on Pro and Agency plans. Create stunning video content from your photos.
            </p>
            <Button 
              size="sm" 
              className="mt-3"
              onClick={() => navigate('/pricing')}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Upgrade Now
            </Button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-xl bg-card border"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium">Weekly Quota</span>
        </div>
        {isUnlimited ? (
          <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
            Unlimited
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">
            {remaining} remaining
          </span>
        )}
      </div>

      {/* Rate limit warning */}
      {rateLimited && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="flex items-center gap-2 mb-3 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30"
        >
          <Clock className="h-4 w-4 text-amber-600 shrink-0" />
          <span className="text-sm text-amber-700 dark:text-amber-400">
            {retryAfterMinutes 
              ? `Rate limit reached. Try again in ${retryAfterMinutes} minute${retryAfterMinutes > 1 ? 's' : ''}.`
              : 'Rate limit reached. Please wait a few minutes.'
            }
          </span>
        </motion.div>
      )}

      {!isUnlimited && (
        <>
          <Progress 
            value={percentage} 
            className={`h-2 ${isExhausted ? 'bg-destructive/20' : ''}`}
          />
          
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {used} / {limit} used this week
            </span>
            <span className="text-xs text-muted-foreground">
              Resets in {daysUntilReset} day{daysUntilReset !== 1 ? 's' : ''}
            </span>
          </div>

          {isExhausted && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="flex items-center gap-2 mt-3 p-2 rounded-lg bg-destructive/10 text-destructive text-sm"
            >
              <AlertCircle className="h-4 w-4" />
              <span>Weekly limit reached</span>
              {tier === 'pro' && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="ml-auto text-xs"
                  onClick={onUpgradeClick || (() => navigate('/pricing'))}
                >
                  Upgrade
                </Button>
              )}
            </motion.div>
          )}
        </>
      )}

      {isUnlimited && (
        <p className="text-xs text-muted-foreground">
          {used} reels created this week • Agency plan
        </p>
      )}
    </motion.div>
  );
}
