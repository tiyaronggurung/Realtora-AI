import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/use-admin";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  XCircle,
  TrendingUp,
  Zap,
  DollarSign,
  BarChart3,
  Plus,
  Ban,
  RotateCcw,
  Eye,
  EyeOff
} from "lucide-react";
import { format, subDays, subHours } from "date-fns";

interface ReelGeneration {
  id: string;
  user_id: string;
  status: string;
  preset_id: string | null;
  quality_score: number | null;
  created_at: string;
  error: string | null;
  retry_count: number;
  user_email?: string;
}

interface Metrics {
  successRate24h: number;
  successRate7d: number;
  avgCompletionTime: number;
  totalGenerations24h: number;
  totalGenerations7d: number;
  failureReasons: Record<string, number>;
  presetStats: { preset_id: string; count: number; avg_quality: number }[];
  estimatedCost24h: number;
}

type FilterType = "all" | "failed" | "rate_limited" | "low_quality" | "high_usage";

export default function AdminAIReelsOps() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdmin();
  
  const [generations, setGenerations] = useState<ReelGeneration[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!adminLoading && !isAdmin) {
      navigate("/dashboard");
    }
  }, [isAdmin, adminLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin, filter]);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchGenerations(), fetchMetrics()]);
    setLoading(false);
  };

  const fetchGenerations = async () => {
    let query = supabase
      .from("ai_reels_usage")
      .select("id, user_id, status, preset_id, quality_score, created_at, error, retry_count")
      .order("created_at", { ascending: false })
      .limit(100);

    if (filter === "failed") {
      query = query.eq("status", "failed");
    } else if (filter === "low_quality") {
      query = query.lt("quality_score", 0.5).not("quality_score", "is", null);
    }

    const { data, error } = await query;
    
    if (error) {
      console.error("Error fetching generations:", error);
      return;
    }

    // Fetch user emails for display
    const userIds = [...new Set(data?.map(g => g.user_id) || [])];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, display_name")
      .in("user_id", userIds);

    const profileMap = new Map(profiles?.map(p => [p.user_id, p.display_name]) || []);

    setGenerations(
      (data || []).map(g => ({
        ...g,
        user_email: profileMap.get(g.user_id) || g.user_id.slice(0, 8)
      }))
    );
  };

  const fetchMetrics = async () => {
    const now = new Date();
    const twentyFourHoursAgo = subHours(now, 24);
    const sevenDaysAgo = subDays(now, 7);

    // Fetch all generations for metrics calculation
    const { data: all7d } = await supabase
      .from("ai_reels_usage")
      .select("status, created_at, quality_score, preset_id, error, status_updated_at")
      .gte("created_at", sevenDaysAgo.toISOString());

    if (!all7d) return;

    const all24h = all7d.filter(g => new Date(g.created_at) >= twentyFourHoursAgo);

    // Success rates
    const completed24h = all24h.filter(g => g.status === "completed").length;
    const completed7d = all7d.filter(g => g.status === "completed").length;

    // Average completion time (for completed jobs)
    const completedWithTime = all7d.filter(g => 
      g.status === "completed" && g.status_updated_at && g.created_at
    );
    const avgTime = completedWithTime.length > 0
      ? completedWithTime.reduce((sum, g) => {
          const start = new Date(g.created_at).getTime();
          const end = new Date(g.status_updated_at!).getTime();
          return sum + (end - start) / 1000;
        }, 0) / completedWithTime.length
      : 0;

    // Failure reasons distribution
    const failures = all7d.filter(g => g.status === "failed" && g.error);
    const failureReasons: Record<string, number> = {};
    failures.forEach(f => {
      const reason = f.error?.split(":")[0] || "Unknown";
      failureReasons[reason] = (failureReasons[reason] || 0) + 1;
    });

    // Preset stats
    const presetMap = new Map<string, { count: number; qualitySum: number; qualityCount: number }>();
    all7d.forEach(g => {
      const preset = g.preset_id || "default";
      const current = presetMap.get(preset) || { count: 0, qualitySum: 0, qualityCount: 0 };
      current.count++;
      if (g.quality_score !== null) {
        current.qualitySum += g.quality_score;
        current.qualityCount++;
      }
      presetMap.set(preset, current);
    });

    const presetStats = Array.from(presetMap.entries())
      .map(([preset_id, stats]) => ({
        preset_id,
        count: stats.count,
        avg_quality: stats.qualityCount > 0 ? stats.qualitySum / stats.qualityCount : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Estimated cost (assume $0.05 per generation attempt)
    const costPer = 0.05;

    setMetrics({
      successRate24h: all24h.length > 0 ? (completed24h / all24h.length) * 100 : 0,
      successRate7d: all7d.length > 0 ? (completed7d / all7d.length) * 100 : 0,
      avgCompletionTime: avgTime,
      totalGenerations24h: all24h.length,
      totalGenerations7d: all7d.length,
      failureReasons,
      presetStats,
      estimatedCost24h: all24h.length * costPer
    });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
    toast.success("Data refreshed");
  };

  const disableUserAIReels = async (userId: string) => {
    const { error } = await supabase
      .from("feature_flags")
      .upsert({
        user_id: userId,
        ai_video_lite_enabled: false,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (error) {
      toast.error("Failed to disable AI Reels for user");
      return;
    }
    toast.success("AI Reels disabled for user");
  };

  const enableUserAIReels = async (userId: string) => {
    const { error } = await supabase
      .from("feature_flags")
      .upsert({
        user_id: userId,
        ai_video_lite_enabled: true,
        updated_at: new Date().toISOString()
      }, { onConflict: "user_id" });

    if (error) {
      toast.error("Failed to enable AI Reels for user");
      return;
    }
    toast.success("AI Reels enabled for user");
  };

  const grantQuotaCredit = async (userId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from("ai_reels_quota_overrides")
      .insert({
        user_id: userId,
        delta: 1,
        reason: "Admin granted +1 quota credit",
        created_by: user.id,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24h
      });

    if (error) {
      toast.error("Failed to grant quota credit");
      return;
    }
    toast.success("+1 quota credit granted (expires in 24h)");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30"><CheckCircle2 className="w-3 h-3 mr-1" />Completed</Badge>;
      case "failed":
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      case "processing":
        return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30"><Clock className="w-3 h-3 mr-1" />Processing</Badge>;
      case "pending":
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (adminLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">AI Reels Operations</h1>
            <p className="text-muted-foreground text-sm">Monitor and manage AI Reels generation</p>
          </div>
        </div>
        <Button onClick={handleRefresh} disabled={refreshing} variant="outline">
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Metrics Cards */}
      {metrics && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                Success Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.successRate24h.toFixed(1)}%</div>
              <p className="text-xs text-muted-foreground">
                24h ({metrics.totalGenerations24h} total) · 7d: {metrics.successRate7d.toFixed(1)}%
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                Avg Completion Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{(metrics.avgCompletionTime / 60).toFixed(1)}m</div>
              <p className="text-xs text-muted-foreground">
                {metrics.avgCompletionTime.toFixed(0)}s average
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-emerald-500" />
                Est. Cost (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${metrics.estimatedCost24h.toFixed(2)}</div>
              <p className="text-xs text-muted-foreground">
                {metrics.totalGenerations24h} calls @ $0.05/call
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-blue-500" />
                7-Day Volume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.totalGenerations7d}</div>
              <p className="text-xs text-muted-foreground">
                ~{(metrics.totalGenerations7d / 7).toFixed(0)}/day average
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Failure Reasons & Top Presets */}
      {metrics && (
        <div className="grid gap-4 md:grid-cols-2 mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                Failure Reasons (7d)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(metrics.failureReasons).length === 0 ? (
                <p className="text-muted-foreground text-sm">No failures recorded</p>
              ) : (
                <div className="space-y-2">
                  {Object.entries(metrics.failureReasons).slice(0, 5).map(([reason, count]) => (
                    <div key={reason} className="flex justify-between items-center">
                      <span className="text-sm truncate max-w-[200px]">{reason}</span>
                      <Badge variant="outline">{count}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-purple-500" />
                Top Presets (7d)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {metrics.presetStats.length === 0 ? (
                <p className="text-muted-foreground text-sm">No presets used</p>
              ) : (
                <div className="space-y-2">
                  {metrics.presetStats.map(preset => (
                    <div key={preset.preset_id} className="flex justify-between items-center">
                      <span className="text-sm">{preset.preset_id}</span>
                      <div className="flex gap-2">
                        <Badge variant="outline">{preset.count} uses</Badge>
                        {preset.avg_quality > 0 && (
                          <Badge className="bg-primary/20 text-primary">
                            {(preset.avg_quality * 100).toFixed(0)}% quality
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Generations Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Generations</CardTitle>
            <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Generations</SelectItem>
                <SelectItem value="failed">Failed Only</SelectItem>
                <SelectItem value="low_quality">Low Quality (&lt;50%)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Preset</TableHead>
                  <TableHead>Quality</TableHead>
                  <TableHead>Retries</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {generations.map(gen => (
                  <TableRow key={gen.id}>
                    <TableCell className="font-mono text-xs">
                      {gen.user_email}
                    </TableCell>
                    <TableCell>{getStatusBadge(gen.status)}</TableCell>
                    <TableCell className="text-sm">{gen.preset_id || "default"}</TableCell>
                    <TableCell>
                      {gen.quality_score !== null ? (
                        <span className={gen.quality_score < 0.5 ? "text-red-400" : "text-green-400"}>
                          {(gen.quality_score * 100).toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>{gen.retry_count}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {format(new Date(gen.created_at), "MMM d, HH:mm")}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => disableUserAIReels(gen.user_id)}
                          title="Disable AI Reels for user"
                        >
                          <Ban className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => enableUserAIReels(gen.user_id)}
                          title="Enable AI Reels for user"
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => grantQuotaCredit(gen.user_id)}
                          title="Grant +1 quota credit"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
