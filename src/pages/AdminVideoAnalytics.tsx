import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/use-admin";
import { Navigate } from "react-router-dom";
import { 
  Video, 
  Loader2, 
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  BarChart3,
  Users,
  FileVideo,
  Package,
  UserPlus,
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

interface DailyStats {
  date: string;
  conversions: number;
  succeeded: number;
  failed: number;
}

interface PresetStats {
  preset: string;
  count: number;
}

interface TemplateStats {
  template: string;
  count: number;
}

interface EventStats {
  event_name: string;
  count: number;
}

const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(var(--muted))",
  "hsl(var(--secondary))",
  "#10b981",
  "#f59e0b",
];

export default function AdminVideoAnalytics() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<"7" | "14" | "30">("7");
  
  // Stats
  const [totalConversions, setTotalConversions] = useState(0);
  const [successRate, setSuccessRate] = useState(0);
  const [avgDuration, setAvgDuration] = useState(0);
  const [uniqueUsers, setUniqueUsers] = useState(0);
  const [totalLeads, setTotalLeads] = useState(0);
  const [leadClicks, setLeadClicks] = useState(0);
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [presetStats, setPresetStats] = useState<PresetStats[]>([]);
  const [templateStats, setTemplateStats] = useState<TemplateStats[]>([]);
  const [recentEvents, setRecentEvents] = useState<EventStats[]>([]);
  
  const fetchAnalytics = async () => {
    setLoading(true);
    const days = parseInt(dateRange);
    const startDate = subDays(new Date(), days);
    
    try {
      // Total conversions and success rate
      const { data: jobsData, error: jobsError } = await supabase
        .from("video_jobs")
        .select("status, created_at, metadata, user_id")
        .gte("created_at", startDate.toISOString());
      
      if (jobsError) throw jobsError;
      
      const jobs = jobsData || [];
      const completed = jobs.filter(j => j.status === "completed");
      const failed = jobs.filter(j => j.status === "failed");
      
      setTotalConversions(jobs.length);
      setSuccessRate(jobs.length > 0 ? Math.round((completed.length / jobs.length) * 100) : 0);
      setUniqueUsers(new Set(jobs.map(j => j.user_id)).size);
      
      // Daily stats
      const dailyMap = new Map<string, DailyStats>();
      for (let i = 0; i < days; i++) {
        const date = format(subDays(new Date(), i), "yyyy-MM-dd");
        dailyMap.set(date, { date, conversions: 0, succeeded: 0, failed: 0 });
      }
      
      jobs.forEach(job => {
        const date = format(new Date(job.created_at), "yyyy-MM-dd");
        const existing = dailyMap.get(date);
        if (existing) {
          existing.conversions++;
          if (job.status === "completed") existing.succeeded++;
          if (job.status === "failed") existing.failed++;
        }
      });
      
      setDailyStats(
        Array.from(dailyMap.values())
          .reverse()
          .map(d => ({
            ...d,
            date: format(new Date(d.date), "MMM d"),
          }))
      );
      
      // Preset stats
      const presetMap = new Map<string, number>();
      completed.forEach(job => {
        const metadata = job.metadata as Record<string, unknown>;
        const preset = (metadata?.exportPreset as string) || "unknown";
        presetMap.set(preset, (presetMap.get(preset) || 0) + 1);
      });
      
      setPresetStats(
        Array.from(presetMap.entries())
          .map(([preset, count]) => ({ preset, count }))
          .sort((a, b) => b.count - a.count)
      );
      
      // Template stats
      const templateMap = new Map<string, number>();
      completed.forEach(job => {
        const metadata = job.metadata as Record<string, unknown>;
        const template = (metadata?.endCardTemplate as string) || "none";
        templateMap.set(template, (templateMap.get(template) || 0) + 1);
      });
      
      setTemplateStats(
        Array.from(templateMap.entries())
          .map(([template, count]) => ({ template, count }))
          .sort((a, b) => b.count - a.count)
      );
      
      // Recent analytics events
      const { data: eventsData } = await supabase
        .from("analytics_events")
        .select("event_name")
        .like("event_name", "video_lite_%")
        .gte("created_at", startDate.toISOString());
      
      const eventMap = new Map<string, number>();
      (eventsData || []).forEach(event => {
        eventMap.set(event.event_name, (eventMap.get(event.event_name) || 0) + 1);
      });
      
      setRecentEvents(
        Array.from(eventMap.entries())
          .map(([event_name, count]) => ({ event_name, count }))
          .sort((a, b) => b.count - a.count)
      );

      // Fetch lead stats
      setTotalLeads(eventMap.get("video_lite_lead_submit") || 0);
      setLeadClicks(eventMap.get("video_lite_lead_click") || 0);
      
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    if (isAdmin) {
      fetchAnalytics();
    }
  }, [isAdmin, dateRange]);
  
  if (adminLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }
  
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-accent">
              <Video className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Video Lite Analytics</h1>
              <p className="text-muted-foreground">Conversion metrics and usage insights</p>
            </div>
          </div>
          
          <Select value={dateRange} onValueChange={(v) => setDateRange(v as "7" | "14" | "30")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <FileVideo className="w-4 h-4" />
                Total Conversions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{totalConversions}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Success Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{successRate}%</p>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4" />
                Unique Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{uniqueUsers}</p>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Package className="w-4 h-4" />
                Publish Kits
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">
                {recentEvents.find(e => e.event_name === "video_lite_publish_kit_downloaded")?.count || 0}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Lead Generation Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-primary" />
                Leads Generated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary">{totalLeads}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Form submissions from video landing pages
              </p>
            </CardContent>
          </Card>
          
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                CTA Clicks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-foreground">{leadClicks}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Phone/email clicks on landing pages
              </p>
            </CardContent>
          </Card>
        </div>
        
        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Conversions Chart */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Conversions per Day</CardTitle>
              <CardDescription>MP4 conversions over time</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-[250px]">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={dailyStats}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }} 
                    />
                    <Bar dataKey="succeeded" name="Succeeded" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="failed" name="Failed" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
          
          {/* Preset Distribution */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Export Presets</CardTitle>
              <CardDescription>Most used export formats</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center h-[250px]">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : presetStats.length === 0 ? (
                <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                  No data yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={presetStats}
                      dataKey="count"
                      nameKey="preset"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ preset, percent }) => `${preset} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {presetStats.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Tables Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* End Card Templates */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Top End Card Templates</CardTitle>
              <CardDescription>Most popular template choices</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : templateStats.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No data yet</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Template</TableHead>
                      <TableHead className="text-right">Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {templateStats.slice(0, 5).map((stat) => (
                      <TableRow key={stat.template}>
                        <TableCell className="font-medium capitalize">{stat.template}</TableCell>
                        <TableCell className="text-right">{stat.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          
          {/* Analytics Events */}
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle className="text-lg">Analytics Events</CardTitle>
              <CardDescription>User interaction tracking</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : recentEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No events yet</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead className="text-right">Count</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentEvents.slice(0, 8).map((event) => (
                      <TableRow key={event.event_name}>
                        <TableCell className="font-medium">
                          <Badge variant="outline" className="font-mono text-xs">
                            {event.event_name.replace("video_lite_", "")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{event.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
