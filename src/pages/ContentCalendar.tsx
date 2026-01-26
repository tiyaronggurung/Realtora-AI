import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Clock,
  Check,
  Calendar,
  Instagram,
  Facebook,
  CalendarDays,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { PerplexityResearch } from "@/components/content/PerplexityResearch";
import { ContentCalendar as ContentCalendarComponent } from "@/components/content/ContentCalendar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format, parseISO, isBefore, startOfDay } from "date-fns";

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

interface ScheduledPost {
  id: string;
  content: string;
  hook: string | null;
  platforms: string[];
  scheduled_for: string;
  status: string;
  media_url: string | null;
}

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function ContentCalendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPosts() {
      if (!user) return;
      
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("scheduled_posts")
          .select("id, content, hook, platforms, scheduled_for, status, media_url")
          .eq("user_id", user.id)
          .gte("scheduled_for", new Date().toISOString())
          .order("scheduled_for", { ascending: true })
          .limit(10);

        if (error) throw error;
        setPosts(data || []);
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, [user]);

  const upcomingPosts = posts
    .filter(post => post.status === "pending" && !isBefore(parseISO(post.scheduled_for), startOfDay(new Date())))
    .slice(0, 5);

  const handleScheduleNew = () => {
    navigate("/dashboard/create");
  };

  return (
    <DashboardLayout>
      <div className="w-full max-w-4xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-6 px-0">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: calmEasing }}
          className="flex items-center justify-between"
        >
          <h1 className="text-2xl md:text-3xl font-serif font-medium text-foreground">
            Your Posts
          </h1>
        </motion.div>

        {/* Calendar Component */}
        <ContentCalendarComponent onScheduleNew={handleScheduleNew} />

        {/* Coming Up */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.7, ease: calmEasing }}
        >
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-accent" />
                Coming Up
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30">
                      <Skeleton className="w-10 h-10 rounded-lg" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-3/4 mb-2" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : upcomingPosts.length > 0 ? (
                <div className="space-y-2">
                  {upcomingPosts.map((post, index) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0, x: -15 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.06, duration: 0.5, ease: calmEasing }}
                      className="flex items-center gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                        <Clock className="w-5 h-5 text-accent" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-foreground truncate">
                          {post.hook || post.content}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-muted-foreground">
                            {format(parseISO(post.scheduled_for), "MMM d")}
                          </span>
                          <div className="flex items-center gap-1">
                            {post.platforms.slice(0, 2).map((platform) => {
                              const Icon = platformIcons[platform] || Clock;
                              return <Icon key={platform} className="w-3 h-3 text-muted-foreground" />;
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-[10px] bg-accent/10 text-accent border-accent/30">
                          {format(parseISO(post.scheduled_for), "h:mm a")}
                        </Badge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={CalendarDays}
                  title="No upcoming posts"
                  description="Schedule your first post and we'll handle the rest automatically"
                  variant="calendar"
                  action={{
                    label: "Create Post",
                    onClick: () => navigate("/dashboard/create")
                  }}
                />
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Trending Topics */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7, ease: calmEasing }}
        >
          <PerplexityResearch 
            defaultType="content_ideas"
            onInsightSelect={(topic) => navigate(`/dashboard/create?topic=${encodeURIComponent(topic)}`)}
          />
        </motion.div>

        {/* Reassurance */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.5, ease: calmEasing }}
          className="text-center text-sm text-muted-foreground py-4"
        >
          We'll post these automatically. You don't need to do anything.
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
