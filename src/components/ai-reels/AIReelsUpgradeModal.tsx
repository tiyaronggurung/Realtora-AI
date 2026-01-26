import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  ArrowRight, 
  Check, 
  Zap, 
  Crown, 
  TrendingUp,
  Users,
  Palette,
  Infinity,
  Video,
  Target
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlanSelectionDialog } from '@/components/billing/PlanSelectionDialog';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface AIReelsUpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentTier: 'free' | 'pro' | 'agency';
  usedThisWeek: number;
  weeklyLimit: number;
}

interface UserStats {
  totalReels: number;
  totalLeads: number;
  postedReels: number;
}

export function AIReelsUpgradeModal({
  open,
  onOpenChange,
  currentTier,
  usedThisWeek,
  weeklyLimit,
}: AIReelsUpgradeModalProps) {
  const { user } = useAuth();
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [stats, setStats] = useState<UserStats>({ totalReels: 0, totalLeads: 0, postedReels: 0 });
  const [loading, setLoading] = useState(true);

  // Fetch user's real activity stats
  useEffect(() => {
    if (!open || !user) return;

    const fetchStats = async () => {
      setLoading(true);
      try {
        const [reelsResult, leadsResult, postedResult] = await Promise.all([
          // Total completed reels
          supabase
            .from('ai_reels_usage')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('status', 'completed'),
          // Total leads (CTA clicks from video_jobs + views from lead pages)
          supabase
            .from('video_lead_pages')
            .select('views_count')
            .eq('user_id', user.id),
          // Posted reels
          supabase
            .from('ai_reels_usage')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .not('posted_at', 'is', null)
        ]);

        const totalLeads = (leadsResult.data || []).reduce(
          (sum, page) => sum + (page.views_count || 0), 
          0
        );

        setStats({
          totalReels: reelsResult.count || 0,
          totalLeads,
          postedReels: postedResult.count || 0,
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [open, user]);

  const isProToAgency = currentTier === 'pro';
  const isFreeToAny = currentTier === 'free';

  // Contextual messaging based on activity
  const getHeadline = () => {
    if (stats.totalReels > 0 && stats.totalLeads > 0) {
      return `Your reels are working`;
    }
    if (stats.totalReels > 0) {
      return `You're creating momentum`;
    }
    return `Ready to scale your content?`;
  };

  const getSubheadline = () => {
    if (isProToAgency) {
      if (stats.totalReels >= 5) {
        return `You've maxed out your ${weeklyLimit} weekly reels. Agency gives you unlimited creation power.`;
      }
      return `Unlock unlimited reels and premium features to grow faster.`;
    }
    return `Upgrade to keep creating scroll-stopping content.`;
  };

  // Pro → Agency benefits
  const agencyBenefits = [
    { icon: Infinity, label: 'Unlimited AI Reels', desc: 'No weekly caps' },
    { icon: Zap, label: 'Priority Processing', desc: 'Faster generation queue' },
    { icon: Palette, label: 'Custom Branding', desc: 'Your colors, your logo' },
    { icon: Users, label: 'Team Access', desc: 'Coming soon' },
  ];

  // Free → Pro benefits
  const proBenefits = [
    { icon: Video, label: '5 AI Reels/week', desc: 'Create video content' },
    { icon: Target, label: 'Lead Capture Pages', desc: 'Convert viewers to clients' },
    { icon: Sparkles, label: 'Unlimited AI Posts', desc: 'All platforms included' },
    { icon: TrendingUp, label: 'Performance Analytics', desc: 'Track what works' },
  ];

  const benefits = isProToAgency ? agencyBenefits : proBenefits;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative"
          >
            {/* Gradient header */}
            <div className="bg-gradient-to-br from-primary/20 via-primary/10 to-background p-6 pb-8">
              <DialogHeader className="space-y-2">
                <div className="flex items-center gap-2">
                  <Crown className="h-5 w-5 text-primary" />
                  <Badge variant="secondary" className="text-xs">
                    {isProToAgency ? 'Agency' : 'Pro'}
                  </Badge>
                </div>
                <DialogTitle className="text-2xl font-normal tracking-tight">
                  {loading ? 'Loading...' : getHeadline()}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">
                  {getSubheadline()}
                </p>
              </DialogHeader>
            </div>

            {/* Stats cards */}
            {!loading && (stats.totalReels > 0 || stats.totalLeads > 0) && (
              <div className="px-6 -mt-4">
                <div className="grid grid-cols-2 gap-3">
                  {stats.totalReels > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="bg-card border rounded-xl p-4 text-center"
                    >
                      <div className="text-2xl font-semibold text-foreground">
                        {stats.totalReels}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Reels created
                      </div>
                    </motion.div>
                  )}
                  {stats.totalLeads > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="bg-card border rounded-xl p-4 text-center"
                    >
                      <div className="text-2xl font-semibold text-primary">
                        {stats.totalLeads}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Leads captured
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            )}

            {/* Benefits list */}
            <div className="p-6 space-y-4">
              <div className="space-y-3">
                {benefits.map((benefit, i) => (
                  <motion.div
                    key={benefit.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 + i * 0.05 }}
                    className="flex items-center gap-3"
                  >
                    <div className="p-2 rounded-lg bg-primary/10">
                      <benefit.icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{benefit.label}</div>
                      <div className="text-xs text-muted-foreground">{benefit.desc}</div>
                    </div>
                    <Check className="h-4 w-4 text-primary" />
                  </motion.div>
                ))}
              </div>

              {/* CTA */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="pt-4 space-y-3"
              >
                <Button
                  className="w-full group"
                  size="lg"
                  onClick={() => {
                    onOpenChange(false);
                    setShowPlanDialog(true);
                  }}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {isProToAgency ? 'Upgrade to Agency' : 'Start 7-Day Free Trial'}
                  <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
                
                <p className="text-xs text-center text-muted-foreground">
                  {isProToAgency 
                    ? '$359.99/mo · Unlimited everything'
                    : 'Card required · $0 today · Cancel anytime'
                  }
                </p>
              </motion.div>
            </div>
          </motion.div>
        </DialogContent>
      </Dialog>

      <PlanSelectionDialog
        open={showPlanDialog}
        onOpenChange={setShowPlanDialog}
        defaultToPro={!isProToAgency}
      />
    </>
  );
}
