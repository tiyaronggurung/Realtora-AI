import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  TrendingDown,
  Eye,
  MessageCircle,
  Heart,
  Share2,
  Calendar,
  ChevronDown,
  ChevronRight,
  Users,
  MapPin,
  BarChart3,
  Zap,
  Lightbulb,
  ArrowRight,
  Sparkles,
  HelpCircle,
  X,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useInsightTracking } from "@/hooks/use-insight-tracking";
import { useTipPreferences } from "@/hooks/use-tip-preferences";
import { useBenchmarks } from "@/hooks/use-benchmarks";
import { 
  usePerformanceHistory, 
  useOverviewStats, 
  useUserPerformanceStats, 
  useAreaBenchmarks,
  type AreaBenchmark as PerformanceAreaBenchmark,
} from "@/hooks/use-performance-data";
import type { BenchmarkPeriod } from "@/hooks/use-benchmarks-mode";
import { 
  generateInsight, 
  generateAllInsights, 
  formatInsightReason,
  type UserStats,
  type AreaBenchmark,
} from "@/lib/insight-generator";
import type { Insight, InsightType } from "@/hooks/use-insight-tracking";
import { CelebrateMoment } from "@/components/power-ups/CelebrateMoment";

// Time period options - maps to BenchmarkPeriod
type TimePeriod = '7d' | '30d' | '90d';

const periodToDays: Record<TimePeriod, BenchmarkPeriod> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

// Top performing content by time period (static mock - not yet in hooks)
const getTopPerformingContent = (period: TimePeriod) => {
  const contentByPeriod = {
    '7d': [
      { id: 1, title: "Luxury Downtown Loft Tour", type: "Reel", views: 1180, likes: 98, comments: 12, shares: 6, trend: "up" as const, change: "+45%", date: "Today" },
      { id: 2, title: "Quick Home Staging Tips", type: "Story", views: 890, likes: 72, comments: 8, shares: 4, trend: "up" as const, change: "+32%", date: "Yesterday" },
      { id: 3, title: "Market Update This Week", type: "Image", views: 720, likes: 58, comments: 5, shares: 3, trend: "up" as const, change: "+18%", date: "3 days ago" },
    ],
    '30d': [
      { id: 1, title: "Luxury Downtown Loft Tour", type: "Reel", views: 4521, likes: 342, comments: 45, shares: 23, trend: "up" as const, change: "+156%", date: "Dec 10" },
      { id: 2, title: "5 Tips for First-Time Buyers", type: "Carousel", views: 2834, likes: 198, comments: 67, shares: 45, trend: "up" as const, change: "+89%", date: "Dec 8" },
      { id: 3, title: "Market Update December", type: "Image", views: 1567, likes: 123, comments: 12, shares: 8, trend: "down" as const, change: "-12%", date: "Dec 5" },
      { id: 4, title: "New Listing: Modern Condo", type: "Reel", views: 3245, likes: 267, comments: 34, shares: 19, trend: "up" as const, change: "+67%", date: "Dec 3" },
    ],
    '90d': [
      { id: 1, title: "Fall Market Trends 2024", type: "Carousel", views: 8920, likes: 687, comments: 89, shares: 52, trend: "up" as const, change: "+234%", date: "Oct 15" },
      { id: 2, title: "Luxury Downtown Loft Tour", type: "Reel", views: 6521, likes: 512, comments: 72, shares: 38, trend: "up" as const, change: "+178%", date: "Dec 10" },
      { id: 3, title: "Holiday Home Prep Guide", type: "Carousel", views: 5234, likes: 398, comments: 56, shares: 31, trend: "up" as const, change: "+145%", date: "Nov 22" },
      { id: 4, title: "5 Tips for First-Time Buyers", type: "Carousel", views: 4834, likes: 298, comments: 87, shares: 55, trend: "up" as const, change: "+112%", date: "Dec 8" },
    ],
  };
  return contentByPeriod[period];
};

const engagementTypes = [
  { label: "Views", icon: Eye, color: "text-accent", bgColor: "bg-accent/10" },
  { label: "Likes", icon: Heart, color: "text-pink-500", bgColor: "bg-pink-500/10" },
  { label: "Comments", icon: MessageCircle, color: "text-info", bgColor: "bg-info/10" },
  { label: "Shares", icon: Share2, color: "text-success", bgColor: "bg-success/10" },
];

const periodLabels: Record<TimePeriod, string> = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
};

// Area types for benchmark lookup
const areaTypeMap: Record<string, string> = {
  zipcode: "zipcode",
  city: "city",
  state: "state",
};

export default function PerformanceHistory() {
  const navigate = useNavigate();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("30d");
  const [expandedContentId, setExpandedContentId] = useState<number | null>(null);
  const [comparisonLevel, setComparisonLevel] = useState("city");
  const [showMoreTips, setShowMoreTips] = useState(false);
  const [insightDismissed, setInsightDismissed] = useState(false);
  
  // Convert UI period to BenchmarkPeriod for hooks
  const periodDays = periodToDays[timePeriod];
  
  // Use hooks for performance data (returns mock data when BENCHMARKS_MODE = "mock")
  const { data: performanceHistory = [] } = usePerformanceHistory(periodDays);
  const { data: overviewStats = [] } = useOverviewStats(periodDays);
  const { data: userStats } = useUserPerformanceStats(periodDays);
  const { data: areaBenchmarkData } = useAreaBenchmarks(comparisonLevel, undefined, periodDays);
  
  // Top performing content still uses static mock (not yet in hooks)
  const topPerformingContent = getTopPerformingContent(timePeriod);
  
  // Convert user stats to format expected by insight generator
  const yourStats: UserStats = userStats ? {
    avgViews: userStats.avgViews,
    avgEngagement: userStats.avgEngagement,
    avgPostsPerWeek: userStats.avgPostsPerWeek,
    topContentType: userStats.topContentType as UserStats['topContentType'],
  } : { avgViews: 0, avgEngagement: 0, avgPostsPerWeek: 0, topContentType: "Reels" };
  
  // Convert area benchmark to format expected by components
  const comparisonData = areaBenchmarkData ?? { 
    label: "", 
    agentCount: 0, 
    avgViews: 0, 
    avgEngagement: 0, 
    avgPostsPerWeek: 0, 
    topContentType: "Reels",
    sampleSize: 0,
  };
  
  const maxViews = performanceHistory.length > 0 
    ? Math.max(...performanceHistory.map((d) => d.views))
    : 1;
  
  const { 
    trackInsightViewed, 
    trackInsightCtaClicked, 
    trackInsightDismissed 
  } = useInsightTracking();
  
  const {
    shouldShowTip,
    snoozeTip,
    dismissTip,
    recordCtaClick,
    recordTipViewed,
  } = useTipPreferences();
  
  const { isAboveAllBenchmarks } = useBenchmarks();
  
  // Convert to AreaBenchmark format for insight generator
  const areaBenchmark: AreaBenchmark = {
    label: comparisonData.label,
    agentCount: comparisonData.agentCount,
    avgViews: comparisonData.avgViews,
    avgEngagement: comparisonData.avgEngagement,
    avgPostsPerWeek: comparisonData.avgPostsPerWeek,
    topContentType: comparisonData.topContentType,
  };
  
  // Check if user is above average (for celebrate moment)
  const showCelebrate = isAboveAllBenchmarks(yourStats, areaBenchmark);
  
  const insight = generateInsight(yourStats, areaBenchmark);
  const allInsights = generateAllInsights(yourStats, areaBenchmark);
  
  // Filter insights based on cooldown/snooze preferences
  const visibleInsights = allInsights.filter(i => shouldShowTip(i.type));
  const additionalInsights = visibleInsights.slice(1); // All except primary
  const primaryInsight = visibleInsights[0] || insight;

  // Track insight viewed on mount/change
  useEffect(() => {
    if (primaryInsight && !insightDismissed && shouldShowTip(primaryInsight.type)) {
      trackInsightViewed(primaryInsight);
      recordTipViewed(primaryInsight.type);
    }
  }, [primaryInsight?.id, insightDismissed, trackInsightViewed, primaryInsight, shouldShowTip, recordTipViewed]);

  const insightIcons: Record<InsightType, typeof Calendar> = {
    frequency: Calendar,
    hooks: MessageCircle,
    distribution: Eye,
    diversify: Sparkles,
    celebrate: Zap,
  };
  
  const severityColors = {
    info: 'text-info',
    warning: 'text-warning',
    success: 'text-success',
  };
  
  const InsightIcon = insightIcons[primaryInsight.type];

  const handleCtaClick = (clickedInsight: Insight) => {
    trackInsightCtaClicked(clickedInsight);
    recordCtaClick(clickedInsight.type);
    if (clickedInsight.cta.route) {
      navigate(clickedInsight.cta.route);
    }
  };

  const handleDismiss = () => {
    trackInsightDismissed(primaryInsight);
    dismissTip(primaryInsight.type);
    setInsightDismissed(true);
  };

  const handleSnooze = () => {
    snoozeTip(primaryInsight.type, 7);
    setInsightDismissed(true);
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-foreground">Performance History</h1>
            <p className="text-muted-foreground">Track your content engagement over time</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-secondary/50 rounded-lg">
            {(['7d', '30d', '90d'] as TimePeriod[]).map((period) => (
              <Button
                key={period}
                variant={timePeriod === period ? "default" : "ghost"}
                size="sm"
                onClick={() => setTimePeriod(period)}
                className={timePeriod === period ? "" : "text-muted-foreground hover:text-foreground"}
              >
                {period === '7d' ? '7D' : period === '30d' ? '30D' : '90D'}
              </Button>
            ))}
          </div>
        </motion.div>

        {/* Overview Stats */}
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {overviewStats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card>
                <CardContent className="p-3 md:p-4">
                  <div className="text-xs md:text-sm text-muted-foreground mb-1 truncate">{stat.label}</div>
                  <div className="flex items-end justify-between gap-2">
                    <span className="text-xl md:text-2xl font-bold text-foreground">{stat.value}</span>
                    <Badge variant={stat.up ? "success" : "destructive"} className="text-[10px] md:text-xs shrink-0">
                      {stat.up ? <TrendingUp className="w-3 h-3 mr-0.5" /> : <TrendingDown className="w-3 h-3 mr-0.5" />}
                      {stat.change}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Performance Chart (Visual like Zillow price history) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent" />
                Engagement Trend
              </CardTitle>
              <CardDescription>Your content performance for {periodLabels[timePeriod].toLowerCase()}</CardDescription>
            </CardHeader>
            <CardContent className="p-3 md:p-6">
              {/* Simple bar chart visualization */}
              <div className="relative h-36 md:h-48 flex items-end gap-2 md:gap-4 pt-6 md:pt-8">
                {performanceHistory.map((data, index) => {
                  const height = (data.views / maxViews) * 100;
                  return (
                    <motion.div
                      key={data.label}
                      initial={{ height: 0 }}
                      animate={{ height: `${height}%` }}
                      transition={{ delay: index * 0.1, duration: 0.5 }}
                      className="flex-1 flex flex-col items-center group"
                    >
                      <div className="relative w-full h-full">
                        <div
                          className="absolute bottom-0 w-full bg-gradient-to-t from-accent to-accent/50 rounded-t-md md:rounded-t-lg transition-all group-hover:from-accent group-hover:to-accent/70"
                          style={{ height: "100%" }}
                        />
                        {/* Tooltip on hover */}
                        <div className="absolute -top-14 md:-top-16 left-1/2 -translate-x-1/2 bg-card border border-border rounded-lg p-1.5 md:p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap">
                          <div className="text-[10px] md:text-xs font-medium text-foreground">{data.views.toLocaleString()} views</div>
                          <div className="text-[10px] md:text-xs text-muted-foreground">{data.engagement} engagements</div>
                          <div className="text-[10px] md:text-xs text-success">{data.dms} DMs</div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              {/* X-axis labels */}
              <div className="flex gap-2 md:gap-4 mt-2">
                {performanceHistory.map((data) => (
                  <div key={data.label} className="flex-1 text-center text-[10px] md:text-xs text-muted-foreground">
                    {data.label}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Top Performing Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Content</CardTitle>
              <CardDescription>Your best posts ranked by engagement</CardDescription>
            </CardHeader>
            <CardContent className="p-3 md:p-6">
              <div className="space-y-2 md:space-y-3">
                {topPerformingContent.map((content, index) => {
                  const isExpanded = expandedContentId === content.id;
                  
                  return (
                    <motion.div
                      key={content.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + index * 0.1 }}
                      className="rounded-lg md:rounded-xl bg-secondary/30 hover:bg-secondary/50 transition-colors overflow-hidden"
                    >
                      {/* Main Row - Tappable on mobile/tablet */}
                      <div 
                        className="flex items-center gap-2 md:gap-4 p-2.5 md:p-4 cursor-pointer lg:cursor-default"
                        onClick={() => setExpandedContentId(isExpanded ? null : content.id)}
                      >
                        {/* Rank */}
                        <div className={`w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center text-xs md:text-sm font-bold shrink-0 ${
                          index === 0 ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                        }`}>
                          {index + 1}
                        </div>

                        {/* Content Info */}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-foreground text-sm md:text-base truncate">{content.title}</div>
                          <div className="flex items-center gap-1.5 md:gap-2 text-[10px] md:text-xs text-muted-foreground">
                            <Badge variant="outline" className="text-[10px] md:text-xs px-1.5 py-0">{content.type}</Badge>
                            <span>{content.date}</span>
                          </div>
                        </div>

                        {/* Stats - visible on desktop */}
                        <div className="hidden lg:flex items-center gap-4">
                          {engagementTypes.map((type) => {
                            const value = type.label === "Views" ? content.views :
                                         type.label === "Likes" ? content.likes :
                                         type.label === "Comments" ? content.comments : content.shares;
                            return (
                              <div key={type.label} className="flex items-center gap-1">
                                <type.icon className={`w-4 h-4 ${type.color}`} />
                                <span className="text-sm text-foreground">{value.toLocaleString()}</span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Trend */}
                        <Badge variant={content.trend === "up" ? "success" : "destructive"} className="text-[10px] md:text-xs min-w-12 md:min-w-16 justify-center shrink-0">
                          {content.trend === "up" ? <TrendingUp className="w-3 h-3 mr-0.5" /> : <TrendingDown className="w-3 h-3 mr-0.5" />}
                          {content.change}
                        </Badge>

                        {/* Expand indicator - mobile/tablet only */}
                        <motion.div 
                          className="lg:hidden shrink-0"
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </motion.div>
                      </div>

                      {/* Expanded Stats - mobile/tablet only */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="lg:hidden overflow-hidden"
                          >
                            <div className="grid grid-cols-4 gap-2 px-2.5 pb-3 pt-1 border-t border-border/30">
                              {engagementTypes.map((type) => {
                                const value = type.label === "Views" ? content.views :
                                             type.label === "Likes" ? content.likes :
                                             type.label === "Comments" ? content.comments : content.shares;
                                return (
                                  <div key={type.label} className={`flex flex-col items-center gap-1 p-2 rounded-lg ${type.bgColor}`}>
                                    <type.icon className={`w-4 h-4 ${type.color}`} />
                                    <span className="text-xs font-semibold text-foreground">{value.toLocaleString()}</span>
                                    <span className="text-[9px] text-muted-foreground">{type.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Best Times to Post */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                Best Times to Post
              </CardTitle>
              <CardDescription>Based on your audience engagement patterns</CardDescription>
            </CardHeader>
            <CardContent className="p-3 md:p-6">
              <div className="grid grid-cols-3 gap-2 md:gap-4">
                {[
                  { day: "Tue", fullDay: "Tuesday", time: "6 PM", engagement: "High" },
                  { day: "Thu", fullDay: "Thursday", time: "2 PM", engagement: "High" },
                  { day: "Sat", fullDay: "Saturday", time: "10 AM", engagement: "Med" },
                ].map((slot, index) => (
                  <div key={index} className="p-2.5 md:p-4 rounded-lg md:rounded-xl bg-secondary/30 text-center">
                    <div className="text-sm md:text-lg font-semibold text-foreground">
                      <span className="md:hidden">{slot.day}</span>
                      <span className="hidden md:inline">{slot.fullDay}</span>
                    </div>
                    <div className="text-lg md:text-2xl font-bold text-accent my-0.5 md:my-1">{slot.time}</div>
                    <Badge variant={slot.engagement === "High" ? "success" : "secondary"} className="text-[10px] md:text-xs">
                      {slot.engagement}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Area Comparison Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card className="border-accent/20">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-accent" />
                    Compare with Area Agents
                    <InfoTooltip 
                      content={
                        <span>
                          Benchmarks are simulated for preview.
                          <br />
                          Real anonymized platform averages will be available soon.
                        </span>
                      }
                      side="right"
                      align="center"
                    />
                  </CardTitle>
                  <CardDescription className="mt-1">See how you stack up against other agents</CardDescription>
                </div>
                <Select value={comparisonLevel} onValueChange={setComparisonLevel}>
                  <SelectTrigger className="w-full sm:w-[160px] h-9">
                    <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zipcode">Zipcode</SelectItem>
                    <SelectItem value="city">City</SelectItem>
                    <SelectItem value="state">State</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
              {/* Location Badge */}
              <div className="flex items-center gap-2 mb-4">
                <Badge variant="outline" className="text-xs">
                  <MapPin className="w-3 h-3 mr-1" />
                  {comparisonLevel === "zipcode" ? "Zipcode" : comparisonLevel === "city" ? "City" : "State"}: {comparisonData.label}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {comparisonData.agentCount} agents
                </span>
              </div>

              {/* Comparison Metrics */}
              <div className="space-y-4">
                {/* Views Comparison */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-accent" />
                      <span className="text-muted-foreground">Avg Views</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{yourStats.avgViews.toLocaleString()}</span>
                      <span className="text-muted-foreground">vs</span>
                      <span className="text-muted-foreground">{comparisonData.avgViews.toLocaleString()}</span>
                      {yourStats.avgViews > comparisonData.avgViews ? (
                        <Badge variant="success" className="text-[10px]">
                          +{Math.round(((yourStats.avgViews - comparisonData.avgViews) / comparisonData.avgViews) * 100)}%
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          {Math.round(((yourStats.avgViews - comparisonData.avgViews) / comparisonData.avgViews) * 100)}%
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      className="absolute left-0 top-0 h-full bg-accent rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((yourStats.avgViews / (yourStats.avgViews + comparisonData.avgViews)) * 100, 100)}%` }}
                      transition={{ duration: 0.5, delay: 0.7 }}
                    />
                  </div>
                </div>

                {/* Engagement Rate Comparison */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-pink-500" />
                      <span className="text-muted-foreground">Engagement Rate</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{yourStats.avgEngagement}%</span>
                      <span className="text-muted-foreground">vs</span>
                      <span className="text-muted-foreground">{comparisonData.avgEngagement}%</span>
                      {yourStats.avgEngagement > comparisonData.avgEngagement ? (
                        <Badge variant="success" className="text-[10px]">
                          +{(yourStats.avgEngagement - comparisonData.avgEngagement).toFixed(1)}%
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          {(yourStats.avgEngagement - comparisonData.avgEngagement).toFixed(1)}%
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      className="absolute left-0 top-0 h-full bg-pink-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((yourStats.avgEngagement / (yourStats.avgEngagement + comparisonData.avgEngagement)) * 100, 100)}%` }}
                      transition={{ duration: 0.5, delay: 0.8 }}
                    />
                  </div>
                </div>

                {/* Posting Frequency Comparison */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-info" />
                      <span className="text-muted-foreground">Posts/Week</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{yourStats.avgPostsPerWeek}</span>
                      <span className="text-muted-foreground">vs</span>
                      <span className="text-muted-foreground">{comparisonData.avgPostsPerWeek}</span>
                      {yourStats.avgPostsPerWeek > comparisonData.avgPostsPerWeek ? (
                        <Badge variant="success" className="text-[10px]">
                          +{(yourStats.avgPostsPerWeek - comparisonData.avgPostsPerWeek).toFixed(1)}
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-[10px]">
                          {(yourStats.avgPostsPerWeek - comparisonData.avgPostsPerWeek).toFixed(1)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                    <motion.div 
                      className="absolute left-0 top-0 h-full bg-info rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((yourStats.avgPostsPerWeek / (yourStats.avgPostsPerWeek + comparisonData.avgPostsPerWeek)) * 100, 100)}%` }}
                      transition={{ duration: 0.5, delay: 0.9 }}
                    />
                  </div>
                </div>

                {/* Top Content Type */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 mt-4">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-accent" />
                    <span className="text-sm text-muted-foreground">Top Performing Content</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">You: {yourStats.topContentType}</Badge>
                    <Badge variant="outline" className="text-xs">Area: {comparisonData.topContentType}</Badge>
                  </div>
                </div>

                {/* Summary */}
                <div className="mt-4 p-3 rounded-lg bg-gradient-to-r from-accent/10 to-transparent border border-accent/20">
                  <div className="flex items-start gap-2">
                    <TrendingUp className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <p className="text-xs text-muted-foreground">
                      You're outperforming <span className="font-semibold text-accent">93%</span> of agents in {comparisonData.label}. Keep up the great work with your {yourStats.topContentType}!
                    </p>
                  </div>
                </div>

                {/* What to Do Next - AI Insight */}
                {!insightDismissed && shouldShowTip(primaryInsight.type) && (
                  <motion.div 
                    className="mt-4 p-4 rounded-xl bg-gradient-to-br from-primary/5 via-accent/5 to-transparent border border-primary/20"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 }}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg shrink-0 ${
                        primaryInsight.severity === 'success' ? 'bg-success/10' : 
                        primaryInsight.severity === 'warning' ? 'bg-warning/10' : 'bg-primary/10'
                      }`}>
                        <Lightbulb className={`w-4 h-4 ${severityColors[primaryInsight.severity] || 'text-primary'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-primary">{primaryInsight.title}</span>
                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-primary/30 text-primary/70">
                              AI Tip
                            </Badge>
                            {/* Why am I seeing this? tooltip */}
                            <TooltipProvider delayDuration={100}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button 
                                    className="text-muted-foreground/50 hover:text-muted-foreground transition-colors"
                                    aria-label="Why am I seeing this?"
                                  >
                                    <HelpCircle className="w-3 h-3" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent 
                                  side="top" 
                                  className="max-w-[200px] text-xs bg-popover border-border"
                                >
                                  <p className="font-medium mb-1">Why this tip?</p>
                                  <p className="text-muted-foreground">
                                    {formatInsightReason(primaryInsight.reason)}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <div className="flex items-center gap-1">
                            {/* Snooze button */}
                            <TooltipProvider delayDuration={100}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button 
                                    onClick={handleSnooze}
                                    className="text-muted-foreground/50 hover:text-muted-foreground transition-colors p-1"
                                    aria-label="Snooze for 7 days"
                                  >
                                    <Calendar className="w-3 h-3" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="text-xs">
                                  Snooze for 7 days
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <button 
                              onClick={handleDismiss}
                              className="text-muted-foreground/50 hover:text-muted-foreground transition-colors p-1"
                              aria-label="Dismiss tip"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-foreground leading-relaxed">
                          {primaryInsight.body}
                        </p>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="mt-2 h-7 px-2 text-xs text-primary hover:text-primary hover:bg-primary/10 gap-1"
                          onClick={() => handleCtaClick(primaryInsight)}
                        >
                          <InsightIcon className="w-3 h-3" />
                          {primaryInsight.cta.label}
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* More tips accordion */}
                    {additionalInsights.length > 0 && (
                      <Collapsible open={showMoreTips} onOpenChange={setShowMoreTips} className="mt-3">
                        <CollapsibleTrigger asChild>
                          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                            <ChevronRight className={`w-3 h-3 transition-transform ${showMoreTips ? 'rotate-90' : ''}`} />
                            {additionalInsights.length} more tip{additionalInsights.length > 1 ? 's' : ''}
                          </button>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2 space-y-2">
                          {additionalInsights.map((tip) => {
                            const TipIcon = insightIcons[tip.type];
                            return (
                              <div 
                                key={tip.id}
                                className="p-2 rounded-lg bg-secondary/30 border border-border/50"
                              >
                                <div className="flex items-start gap-2">
                                  <TipIcon className={`w-3.5 h-3.5 mt-0.5 ${severityColors[tip.severity]}`} />
                                  <div className="flex-1">
                                    <p className="text-xs font-medium text-foreground">{tip.title}</p>
                                    <p className="text-xs text-muted-foreground mt-0.5">{tip.body}</p>
                                    <Button 
                                      variant="ghost" 
                                      size="sm" 
                                      className="mt-1 h-6 px-1.5 text-[10px] text-muted-foreground hover:text-foreground gap-1"
                                      onClick={() => handleCtaClick(tip)}
                                    >
                                      {tip.cta.label}
                                      <ArrowRight className="w-2.5 h-2.5" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </motion.div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
      
      {/* Celebrate Moment - shows when user is above average */}
      <CelebrateMoment 
        isAboveAverage={showCelebrate}
        areaLabel={areaBenchmark.label}
        metricHighlight={`${((yourStats.avgEngagement / areaBenchmark.avgEngagement) * 100 - 100).toFixed(0)}% higher engagement than avg`}
      />
    </DashboardLayout>
  );
}
