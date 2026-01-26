import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  Check,
  Eye,
  MessageCircle,
  Send,
  Clock,
  Instagram,
  Facebook,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Plus,
  Calendar,
  Image,
  PlayCircle,
  BarChart3,
  ArrowUpRight,
  Loader2,
  FolderOpen,
  AlertCircle,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { format, formatDistanceToNow, isToday, isTomorrow, parseISO } from "date-fns";
import { PowerUpsPanel } from "@/components/power-ups/PowerUpsPanel";
import { PerplexityResearch } from "@/components/content/PerplexityResearch";
import { MarketInsightsCard } from "@/components/dashboard/MarketInsightsCard";
import { WeeklyIdeasCard } from "@/components/dashboard/WeeklyIdeasCard";
import { ConfidenceMeters } from "@/components/dashboard/ConfidenceMeters";
import { GuidedTourOverlay, StartTourButton } from "@/components/onboarding/GuidedTour";
import { WelcomeTourPrompt } from "@/components/onboarding/WelcomeTourPrompt";

// TikTok icon
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

const platformIcons: Record<string, any> = {
  instagram: Instagram,
  facebook: Facebook,
  tiktok: TikTokIcon,
};

const platformColors: Record<string, string> = {
  instagram: "text-pink-500",
  facebook: "text-blue-500",
  tiktok: "text-foreground",
};

interface ScheduledPost {
  id: string;
  content: string;
  hook: string | null;
  platforms: string[];
  scheduled_for: string;
  status: string;
  media_url: string | null;
}

interface Stats {
  postsThisMonth: number;
  scheduledCount: number;
  mediaCount: number;
  totalPosts: number;
}

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showWelcome, setShowWelcome] = useState(true);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({ postsThisMonth: 0, scheduledCount: 0, mediaCount: 0, totalPosts: 0 });
  const [upcomingPosts, setUpcomingPosts] = useState<ScheduledPost[]>([]);
  const [recentPosts, setRecentPosts] = useState<ScheduledPost[]>([]);
  const [displayName, setDisplayName] = useState<string>("");
  const hasMounted = useRef(false);

  // Track initial mount to prevent animation re-triggers
  useEffect(() => {
    hasMounted.current = true;
  }, []);

  // Fetch dashboard data - all queries run in parallel for faster loading
  useEffect(() => {
    async function fetchDashboardData() {
      if (!user) return;
      
      setLoading(true);
      
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      
      try {
        // Run ALL queries in parallel for much faster loading
        const [
          profileResult,
          scheduledCountResult,
          totalPostsResult,
          postsThisMonthResult,
          mediaCountResult,
          upcomingResult,
          recentResult
        ] = await Promise.all([
          supabase.from("profiles").select("display_name").eq("user_id", user.id).single(),
          supabase.from("scheduled_posts").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "pending"),
          supabase.from("scheduled_posts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
          supabase.from("scheduled_posts").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", startOfMonth.toISOString()),
          supabase.from("media_library").select("*", { count: "exact", head: true }).eq("user_id", user.id),
          supabase.from("scheduled_posts").select("id, content, hook, platforms, scheduled_for, status, media_url").eq("user_id", user.id).eq("status", "pending").gte("scheduled_for", new Date().toISOString()).order("scheduled_for", { ascending: true }).limit(3),
          supabase.from("scheduled_posts").select("id, content, hook, platforms, scheduled_for, status, media_url").eq("user_id", user.id).in("status", ["published", "posted"]).order("scheduled_for", { ascending: false }).limit(3)
        ]);

        if (profileResult.data?.display_name) {
          setDisplayName(profileResult.data.display_name.split(" ")[0]);
        }

        setStats({
          postsThisMonth: postsThisMonthResult.count || 0,
          scheduledCount: scheduledCountResult.count || 0,
          mediaCount: mediaCountResult.count || 0,
          totalPosts: totalPostsResult.count || 0,
        });
        setUpcomingPosts(upcomingResult.data || []);
        setRecentPosts(recentResult.data || []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, [user]);

  // Handle OAuth callback success/error
  useEffect(() => {
    const success = searchParams.get('success');
    const platform = searchParams.get('platform');
    const error = searchParams.get('error');
    
    if (success === 'true' && platform) {
      toast.success(`Successfully connected to ${platform}!`);
      searchParams.delete('success');
      searchParams.delete('platform');
      setSearchParams(searchParams);
    } else if (error) {
      toast.error(`Failed to connect: ${error}`);
      searchParams.delete('error');
      setSearchParams(searchParams);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setShowWelcome(false), 4000);
    return () => clearTimeout(timer);
  }, []);

  const formatScheduledTime = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return `Today, ${format(date, "h:mm a")}`;
    if (isTomorrow(date)) return `Tomorrow, ${format(date, "h:mm a")}`;
    return format(date, "MMM d, h:mm a");
  };


  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-4 md:space-y-5 lg:space-y-6 pb-20 md:pb-6">
        
        {/* Welcome Toast */}
        <AnimatePresence>
          {showWelcome && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center"
            >
              <div className="inline-flex items-center gap-2 bg-success/10 text-success px-4 py-2 rounded-full text-sm font-medium">
                <Sparkles className="w-4 h-4" />
                Your AI assistant is ready
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Moment - Matches landing page emotionally */}
        <motion.div
          initial={hasMounted.current ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: calmEasing }}
        >
          <Card className="overflow-hidden border-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 relative">
            {/* Subtle mesh overlay */}
            <div className="absolute inset-0 bg-mesh opacity-20 pointer-events-none" />
            <CardContent className="p-5 md:p-6 lg:p-8 relative">
              {/* Tablet-optimized: always row on md+, better spacing */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between md:gap-5 lg:gap-6">
                <div className="min-w-0 flex-1">
                  {/* AI Active indicator */}
                  <motion.div
                    initial={hasMounted.current ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.6, ease: calmEasing }}
                    className="flex items-center gap-2 mb-2 md:mb-3"
                  >
                    <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                    <span className="text-xs font-medium text-success uppercase tracking-wider">AI Active</span>
                  </motion.div>
                  
                  {/* Serif headline - tablet gets intermediate size */}
                  <h1 className="text-2xl md:text-3xl lg:text-4xl text-foreground mb-1.5 md:mb-2 lg:mb-3">
                    Your content runs on autopilot.
                  </h1>
                  
                  {/* Personalized subtext - constrained for readability on tablet */}
                  <p className="text-sm md:text-sm lg:text-base text-muted-foreground leading-relaxed max-w-md lg:max-w-none">
                    {displayName ? `Hey ${displayName}! ` : ""}We'll handle posts, captions, and scheduling — you focus on clients.
                  </p>
                </div>

                {/* Actions - inline on sm+, proper sizing for tablet */}
                <div className="flex items-center gap-2 md:gap-2.5 lg:gap-3 flex-shrink-0">
                  <StartTourButton variant="compact" />
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} data-tour="create-button" className="flex-1 sm:flex-none">
                    <Link to="/dashboard/create">
                      <Button size="lg" className="w-full sm:w-auto bg-gradient-primary shadow-glow text-white gap-2 md:text-sm lg:text-base md:px-4 lg:px-6">
                        <Plus className="w-5 h-5 md:w-4 md:h-4 lg:w-5 lg:h-5" />
                        <span className="hidden sm:inline">Create Content</span>
                        <span className="sm:hidden">Create</span>
                      </Button>
                    </Link>
                  </motion.div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Next Best Action Card - Focused guidance for new users */}
        {stats.totalPosts === 0 && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7, ease: calmEasing }}
          >
            <Card className="border-primary/30 bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 overflow-hidden">
              <CardContent className="p-4 md:p-5 lg:p-6">
                {/* Stack on mobile, row on sm+ with tablet-optimized gaps */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 lg:gap-5">
                  <div className="hidden sm:flex w-10 h-10 md:w-11 md:h-11 lg:w-12 lg:h-12 rounded-xl bg-gradient-primary items-center justify-center flex-shrink-0">
                    <Sparkles className="w-5 h-5 md:w-5.5 md:h-5.5 lg:w-6 lg:h-6 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground mb-0.5 md:mb-1 text-sm md:text-base">Get your first week of content live</h3>
                    <p className="text-xs md:text-sm text-muted-foreground line-clamp-2 md:line-clamp-1">Choose a topic and tone — we'll create your first post in seconds.</p>
                  </div>
                  <Link to="/dashboard/create" className="flex-shrink-0">
                    <Button className="w-full sm:w-auto bg-gradient-primary text-white gap-1.5 whitespace-nowrap text-sm md:text-sm">
                      <span className="hidden md:inline">Generate my first post</span>
                      <span className="md:hidden">Generate post</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Stats Grid - tablet-optimized spacing */}
        <div
          className="grid grid-cols-2 gap-2 md:gap-2.5 lg:gap-3 md:grid-cols-4"
          data-tour="stats-grid"
        >
          {loading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Card key={i} className="border-border/50">
                  <CardContent className="p-4">
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-8 w-12" />
                  </CardContent>
                </Card>
              ))}
            </>
          ) : (
            <>
              <motion.div 
                initial={hasMounted.current ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -3 }} 
                whileTap={{ scale: 0.98 }}
              >
                <Card className="border-border/40 hover:border-border transition-colors cursor-pointer h-full" onClick={() => navigate("/dashboard/scheduled")}>
                  <CardContent className="p-3 md:p-4">
                    <div className="flex items-center gap-2 text-muted-foreground/70 mb-1">
                      <Send className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-medium">This Month</span>
                    </div>
                    <div className="text-xl md:text-2xl font-bold text-foreground">{stats.postsThisMonth}</div>
                    <div className="text-[10px] md:text-xs text-muted-foreground/70">posts created</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div 
                initial={hasMounted.current ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -3 }} 
                whileTap={{ scale: 0.98 }}
              >
                <Card className="border-border/40 hover:border-border transition-colors cursor-pointer h-full" onClick={() => navigate("/dashboard/scheduled")}>
                  <CardContent className="p-3 md:p-4">
                    <div className="flex items-center gap-2 text-muted-foreground/70 mb-1">
                      <Clock className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-medium">Scheduled</span>
                    </div>
                    <div className="text-xl md:text-2xl font-bold text-foreground">{stats.scheduledCount}</div>
                    <div className="text-[10px] md:text-xs text-muted-foreground/70">posts queued</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div 
                initial={hasMounted.current ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -3 }} 
                whileTap={{ scale: 0.98 }}
              >
                <Card className="border-border/40 hover:border-border transition-colors cursor-pointer h-full" onClick={() => navigate("/dashboard/media")}>
                  <CardContent className="p-3 md:p-4">
                    <div className="flex items-center gap-2 text-muted-foreground/70 mb-1">
                      <Image className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-medium">Media</span>
                    </div>
                    <div className="text-xl md:text-2xl font-bold text-foreground">{stats.mediaCount}</div>
                    <div className="text-[10px] md:text-xs text-muted-foreground/70">files uploaded</div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div 
                initial={hasMounted.current ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -3 }} 
                whileTap={{ scale: 0.98 }}
              >
                <Card className="border-border/40 hover:border-border transition-colors cursor-pointer h-full" onClick={() => navigate("/dashboard/analytics")}>
                  <CardContent className="p-3 md:p-4">
                    <div className="flex items-center gap-2 text-muted-foreground/70 mb-1">
                      <BarChart3 className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-medium">Total</span>
                    </div>
                    <div className="text-xl md:text-2xl font-bold text-foreground">{stats.totalPosts}</div>
                    <div className="text-[10px] md:text-xs text-muted-foreground/70">all time posts</div>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          )}
        </div>

        {/* Confidence Meters - Resource usage indicators */}
        <ConfidenceMeters hasMounted={hasMounted.current} />

        {/* Two Column Layout - tablet-optimized gaps and padding */}
        <div className="grid gap-3 md:gap-4 lg:gap-5 md:grid-cols-2">
          {/* Upcoming Posts */}
          <motion.div
            initial={hasMounted.current ? false : { opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: calmEasing }}
            data-tour="upcoming-posts"
          >
            <Card className="h-full">
              <CardContent className="p-4 md:p-4 lg:p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-foreground flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-accent" />
                    Coming Up
                  </h2>
                  <Link to="/dashboard/scheduled">
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
                      View all
                      <ChevronRight className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                        <Skeleton className="w-10 h-10 rounded-lg" />
                        <div className="flex-1">
                          <Skeleton className="h-4 w-3/4 mb-2" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : upcomingPosts.length > 0 ? (
                  <div className="space-y-3">
                    {upcomingPosts.map((post, index) => (
                      <motion.div
                        key={post.id}
                        initial={hasMounted.current ? false : { opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.45 + index * 0.08, duration: 0.5, ease: calmEasing }}
                        className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                          <Clock className="w-5 h-5 text-accent" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {post.hook || post.content}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {formatScheduledTime(post.scheduled_for)}
                            </span>
                            <div className="flex items-center gap-1">
                              {post.platforms.slice(0, 2).map((platform) => {
                                const Icon = platformIcons[platform] || Send;
                                return (
                                  <Icon
                                    key={platform}
                                    className={`w-3 h-3 ${platformColors[platform] || "text-muted-foreground"}`}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px] bg-accent/10 text-accent border-accent/30">
                          Scheduled
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Calendar}
                    title="Nothing scheduled yet"
                    description="Your calendar is empty. Let's fill it with content that brings you leads."
                    variant="calendar"
                    compact
                    action={{
                      label: "Create First Post",
                      onClick: () => navigate("/dashboard/create")
                    }}
                  />
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Activity */}
          <motion.div
            initial={hasMounted.current ? false : { opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7, ease: calmEasing }}
          >
            <Card className="h-full">
              <CardContent className="p-4 md:p-4 lg:p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-foreground flex items-center gap-2">
                    <Send className="w-4 h-4 text-success" />
                    Recent Posts
                  </h2>
                  <Link to="/dashboard/analytics">
                    <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
                      Analytics
                      <ChevronRight className="w-3 h-3 ml-1" />
                    </Button>
                  </Link>
                </div>

                {loading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                        <Skeleton className="w-10 h-10 rounded-lg" />
                        <div className="flex-1">
                          <Skeleton className="h-4 w-3/4 mb-2" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : recentPosts.length > 0 ? (
                  <div className="space-y-3">
                    {recentPosts.map((post, index) => (
                      <motion.div
                        key={post.id}
                        initial={hasMounted.current ? false : { opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + index * 0.08, duration: 0.5, ease: calmEasing }}
                        className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors"
                      >
                        <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                          <Check className="w-5 h-5 text-success" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {post.hook || post.content}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(parseISO(post.scheduled_for), { addSuffix: true })}
                            </span>
                            <div className="flex items-center gap-1">
                              {post.platforms.slice(0, 2).map((platform) => {
                                const Icon = platformIcons[platform] || Send;
                                return (
                                  <Icon
                                    key={platform}
                                    className={`w-3 h-3 ${platformColors[platform] || "text-muted-foreground"}`}
                                  />
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px] bg-success/10 text-success border-success/30">
                          Published
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={Send}
                    title="No posts published yet"
                    description="Your published posts will appear here. Start creating and your brand grows."
                    variant="activity"
                    compact
                    action={{
                      label: "Create Content",
                      onClick: () => navigate("/dashboard/create")
                    }}
                  />
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Weekly Ideas - Context-aware content suggestions */}
        <WeeklyIdeasCard hasMounted={hasMounted.current} />

        {/* Your Market Insights */}
        <motion.div
          initial={hasMounted.current ? false : { opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7, ease: calmEasing }}
        >
          <MarketInsightsCard />
        </motion.div>

        {/* AI Market Research Widget */}
        <motion.div
          initial={hasMounted.current ? false : { opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.7, ease: calmEasing }}
        >
          <PerplexityResearch 
            compact={false}
            defaultType="market_trends"
          />
        </motion.div>

        {/* Power-Ups Quick Actions */}
        <motion.div 
          data-tour="quick-actions"
          initial={hasMounted.current ? false : { opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.7, ease: calmEasing }}
        >
          <PowerUpsPanel />
        </motion.div>

        {/* Tip of the Day */}
        <motion.div
          initial={hasMounted.current ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.6, ease: calmEasing }}
        >
          <Card className="border-info/30 bg-info/5">
            <CardContent className="p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-info/10 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 text-info" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Pro Tip</p>
                <p className="text-sm text-muted-foreground">
                  Upload photos to your Media Library first — AI will automatically select the best ones for your posts!
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>

      {/* Guided Tour Components */}
      <GuidedTourOverlay />
      <WelcomeTourPrompt />
    </DashboardLayout>
  );
}
