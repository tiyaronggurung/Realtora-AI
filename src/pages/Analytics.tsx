import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  Users,
  MessageCircle,
  TrendingUp,
  Check,
  Trophy,
  Sparkles,
  Calendar,
  Send,
  BarChart3,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PerplexityResearch } from "@/components/content/PerplexityResearch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Stats {
  postsThisMonth: number;
  totalPosts: number;
  scheduledCount: number;
  publishedCount: number;
}

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function Analytics() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    postsThisMonth: 0,
    totalPosts: 0,
    scheduledCount: 0,
    publishedCount: 0,
  });

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;
      
      setLoading(true);
      try {
        // Get posts this month
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const { count: postsThisMonth } = await supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .gte("created_at", startOfMonth.toISOString());

        // Get total posts
        const { count: totalPosts } = await supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id);

        // Get scheduled (pending) count
        const { count: scheduledCount } = await supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("status", "pending");

        // Get published count
        const { count: publishedCount } = await supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .in("status", ["published", "posted"]);

        setStats({
          postsThisMonth: postsThisMonth || 0,
          totalPosts: totalPosts || 0,
          scheduledCount: scheduledCount || 0,
          publishedCount: publishedCount || 0,
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [user]);

  const currentMonth = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });

  // Simulated engagement stats (would come from social APIs when connected)
  const engagementStats = {
    views: stats.publishedCount * 150 + Math.floor(Math.random() * 500),
    profileVisits: stats.publishedCount * 30 + Math.floor(Math.random() * 100),
    followers: stats.publishedCount * 5 + Math.floor(Math.random() * 50),
    dms: Math.floor(stats.publishedCount * 0.8) + Math.floor(Math.random() * 10),
  };

  const highlights = [
    { 
      text: `You created ${stats.postsThisMonth} posts this month`, 
      icon: Send,
      show: stats.postsThisMonth > 0 
    },
    { 
      text: `${stats.scheduledCount} posts are queued and ready`, 
      icon: Calendar,
      show: stats.scheduledCount > 0 
    },
    { 
      text: `${stats.publishedCount} posts have been published`, 
      icon: Check,
      show: stats.publishedCount > 0 
    },
  ].filter(h => h.show);

  return (
    <DashboardLayout>
      <div className="w-full max-w-2xl mx-auto space-y-4 sm:space-y-6 pb-20 md:pb-6 px-0">
        
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
          className="text-center"
        >
          <h1 className="text-lg sm:text-xl font-bold text-foreground mb-0.5 sm:mb-1">Your Results</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">{currentMonth}</p>
        </motion.div>

        {/* The #1 Outcome - Posts Published */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.7, ease: calmEasing }}
        >
          <Card className="bg-gradient-to-br from-success/10 to-transparent border-success/20 overflow-hidden">
            <CardContent className="p-4 sm:p-6 text-center">
              {loading ? (
                <div className="space-y-2 sm:space-y-3">
                  <Skeleton className="w-8 h-8 sm:w-10 sm:h-10 rounded-full mx-auto" />
                  <Skeleton className="h-10 sm:h-12 w-16 sm:w-20 mx-auto" />
                  <Skeleton className="h-3 sm:h-4 w-24 sm:w-32 mx-auto" />
                </div>
              ) : (
                <>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", delay: 0.3, duration: 0.6 }}
                  >
                    <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-success mx-auto mb-2 sm:mb-3" />
                  </motion.div>
                  <div className="text-4xl sm:text-5xl font-bold text-foreground mb-0.5 sm:mb-1">
                    {stats.postsThisMonth}
                  </div>
                  <div className="text-sm text-muted-foreground mb-2 sm:mb-3">posts created this month</div>
                  {stats.publishedCount > 0 && (
                    <div className="inline-flex items-center gap-1 text-success text-xs sm:text-sm">
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      {stats.publishedCount} already published
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Simple Stats */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-3 sm:p-4 text-center">
                  <Skeleton className="w-4 h-4 sm:w-5 sm:h-5 mx-auto mb-1.5 sm:mb-2" />
                  <Skeleton className="h-6 sm:h-8 w-10 sm:w-12 mx-auto mb-0.5 sm:mb-1" />
                  <Skeleton className="h-2.5 sm:h-3 w-14 sm:w-16 mx-auto" />
                </CardContent>
              </Card>
            ))
          ) : (
            [
              { value: stats.totalPosts, label: "total posts", icon: Send },
              { value: engagementStats.views.toLocaleString(), label: "estimated views", icon: Eye },
              { value: stats.scheduledCount, label: "scheduled", icon: Calendar },
              { value: engagementStats.followers, label: "potential reach", icon: Users },
            ].map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + index * 0.06, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -3 }}
              >
                <Card className="hover:border-accent/50 transition-colors h-full">
                  <CardContent className="p-3 sm:p-4 text-center">
                    <stat.icon className="w-4 h-4 sm:w-5 sm:h-5 text-accent mx-auto mb-1.5 sm:mb-2" />
                    <div className="text-xl sm:text-2xl font-bold text-foreground">{stat.value}</div>
                    <div className="text-[10px] sm:text-xs text-muted-foreground truncate">{stat.label}</div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>

        {/* Highlights */}
        {!loading && highlights.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7, ease: calmEasing }}
          >
            <Card>
              <CardContent className="p-4 sm:p-5">
                <h2 className="text-xs sm:text-sm font-medium text-muted-foreground mb-3 sm:mb-4 flex items-center gap-2">
                  <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  Highlights
                </h2>
                <div className="space-y-2.5 sm:space-y-3">
                  {highlights.map((item, index) => (
                    <motion.div
                      key={item.text}
                      initial={{ opacity: 0, x: -15 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.08, duration: 0.5, ease: calmEasing }}
                      className="flex items-center gap-2.5 sm:gap-3"
                    >
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent flex-shrink-0">
                        <item.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </div>
                      <span className="text-xs sm:text-sm text-foreground">{item.text}</span>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Empty State */}
        {!loading && stats.totalPosts === 0 && (
          <Card>
            <CardContent className="p-0">
              <EmptyState
                icon={BarChart3}
                title="Your success story starts here"
                description="Once you create your first post, you'll see all your results, engagement, and growth metrics in one place."
                variant="results"
                action={{
                  label: "Create Your First Post",
                  onClick: () => navigate("/dashboard/create")
                }}
              />
            </CardContent>
          </Card>
        )}

        {/* AI Competitor Analysis */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7, ease: calmEasing }}
        >
          <PerplexityResearch 
            defaultType="competitor_analysis"
          />
        </motion.div>

        {/* Tip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.6, ease: calmEasing }}
        >
          <Card className="border-info/30 bg-info/5">
            <CardContent className="p-3 sm:p-4 flex items-start gap-2.5 sm:gap-3">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-info/10 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-info" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-medium text-foreground mb-0.5 sm:mb-1">Connect your socials</p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Link your Instagram and Facebook to see real engagement metrics and enable auto-posting.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Simple Summary */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5, ease: calmEasing }}
          className="text-center py-4"
        >
          <p className="text-sm text-muted-foreground">
            Your brand is growing. We'll keep posting.
          </p>
        </motion.div>

      </div>
    </DashboardLayout>
  );
}
