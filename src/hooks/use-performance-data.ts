import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBenchmarksMode, BENCHMARK_CONFIG, type BenchmarkPeriod } from "./use-benchmarks-mode";

// Types for performance data
export interface UserPerformanceStats {
  avgViews: number;
  avgEngagement: number;
  avgPostsPerWeek: number;
  topContentType: string;
  totalViews: number;
  totalDms: number;
  followersGained: number;
}

export interface AreaBenchmark {
  label: string;
  agentCount: number;
  avgViews: number;
  avgEngagement: number;
  avgPostsPerWeek: number;
  topContentType: string;
  sampleSize: number;
}

export interface PerformanceHistoryPoint {
  label: string;
  views: number;
  engagement: number;
  dms: number;
}

// =============================================
// MOCK DATA (Used when benchmarks_mode = "mock")
// =============================================

const getMockPerformanceHistory = (period: BenchmarkPeriod): PerformanceHistoryPoint[] => {
  const dataByPeriod = {
    7: [
      { label: "Mon", views: 580, engagement: 45, dms: 2 },
      { label: "Tue", views: 720, engagement: 62, dms: 4 },
      { label: "Wed", views: 650, engagement: 51, dms: 3 },
      { label: "Thu", views: 890, engagement: 78, dms: 5 },
      { label: "Fri", views: 1020, engagement: 95, dms: 6 },
      { label: "Sat", views: 1180, engagement: 102, dms: 7 },
      { label: "Sun", views: 980, engagement: 88, dms: 4 },
    ],
    30: [
      { label: "Week 1", views: 4200, engagement: 320, dms: 18 },
      { label: "Week 2", views: 5100, engagement: 410, dms: 22 },
      { label: "Week 3", views: 4800, engagement: 380, dms: 20 },
      { label: "Week 4", views: 6200, engagement: 520, dms: 28 },
    ],
    90: [
      { label: "Oct", views: 14100, engagement: 980, dms: 52 },
      { label: "Nov", views: 18600, engagement: 1350, dms: 71 },
      { label: "Dec", views: 20300, engagement: 1520, dms: 88 },
    ],
  };
  return dataByPeriod[period];
};

const getMockOverviewStats = (period: BenchmarkPeriod) => {
  const statsByPeriod = {
    7: [
      { label: "Total Views", value: "6.0K", change: "+18%", up: true },
      { label: "Engagement", value: "5.2%", change: "+0.4%", up: true },
      { label: "New Followers", value: "34", change: "+12", up: true },
      { label: "Total DMs", value: "31", change: "+8", up: true },
    ],
    30: [
      { label: "Total Views", value: "20.3K", change: "+28%", up: true },
      { label: "Engagement", value: "4.9%", change: "+0.5%", up: true },
      { label: "New Followers", value: "127", change: "+45", up: true },
      { label: "Total DMs", value: "88", change: "+21", up: true },
    ],
    90: [
      { label: "Total Views", value: "53.0K", change: "+42%", up: true },
      { label: "Engagement", value: "4.6%", change: "+0.8%", up: true },
      { label: "New Followers", value: "312", change: "+156", up: true },
      { label: "Total DMs", value: "211", change: "+67", up: true },
    ],
  };
  return statsByPeriod[period];
};

const getMockUserStats = (period: BenchmarkPeriod): UserPerformanceStats => {
  const statsByPeriod = {
    7: { avgViews: 857, avgEngagement: 5.2, avgPostsPerWeek: 4.0, topContentType: "Reels", totalViews: 6020, totalDms: 31, followersGained: 34 },
    30: { avgViews: 4050, avgEngagement: 4.8, avgPostsPerWeek: 3.5, topContentType: "Reels", totalViews: 20300, totalDms: 88, followersGained: 127 },
    90: { avgViews: 4420, avgEngagement: 4.6, avgPostsPerWeek: 3.2, topContentType: "Carousels", totalViews: 53000, totalDms: 211, followersGained: 312 },
  };
  return statsByPeriod[period];
};

const getMockAreaBenchmarks = (level: string): AreaBenchmark => {
  const baseData = {
    zipcode: { label: "14201", agentCount: 12, avgViews: 1850, avgEngagement: 3.2, avgPostsPerWeek: 2.1, topContentType: "Reels", sampleSize: 84 },
    city: { label: "Buffalo", agentCount: 87, avgViews: 2100, avgEngagement: 3.8, avgPostsPerWeek: 2.5, topContentType: "Carousels", sampleSize: 609 },
    state: { label: "New York", agentCount: 1240, avgViews: 2450, avgEngagement: 4.1, avgPostsPerWeek: 3.2, topContentType: "Reels", sampleSize: 8680 },
  };
  return baseData[level as keyof typeof baseData] || baseData.city;
};

// =============================================
// REAL DATA FETCHERS (Used when benchmarks_mode = "real")
// =============================================

const fetchRealUserStats = async (userId: string, periodDays: number): Promise<UserPerformanceStats | null> => {
  const { data, error } = await supabase.rpc("get_user_performance_stats", {
    _user_id: userId,
    _period_days: periodDays,
  });

  if (error || !data || data.length === 0) {
    return null;
  }

  const stats = data[0];
  return {
    avgViews: Number(stats.total_views) / (periodDays / 7) || 0,
    avgEngagement: Number(stats.avg_engagement_rate) || 0,
    avgPostsPerWeek: Number(stats.avg_posts_per_week) || 0,
    topContentType: "Reels", // TODO: Calculate from data
    totalViews: Number(stats.total_views) || 0,
    totalDms: Number(stats.total_dms) || 0,
    followersGained: Number(stats.followers_gained) || 0,
  };
};

const fetchRealAreaBenchmarks = async (areaType: string, areaValue: string, periodDays: number): Promise<AreaBenchmark | null> => {
  const { data, error } = await supabase
    .from("area_benchmarks")
    .select("*")
    .eq("area_type", areaType)
    .eq("area_value", areaValue)
    .eq("period_days", periodDays)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    label: data.area_value,
    agentCount: data.agent_count,
    avgViews: Number(data.avg_views),
    avgEngagement: Number(data.avg_engagement),
    avgPostsPerWeek: Number(data.avg_posts_per_week),
    topContentType: data.top_content_type || "Reels",
    sampleSize: data.sample_size,
  };
};

// =============================================
// MAIN HOOKS
// =============================================

/**
 * Hook to get user performance stats for a given period.
 * Returns mock data when in mock mode, real data when enabled.
 */
export function useUserPerformanceStats(period: BenchmarkPeriod = 30) {
  const { user } = useAuth();
  const { isMockMode } = useBenchmarksMode();

  return useQuery({
    queryKey: ["user-performance-stats", user?.id, period, isMockMode],
    queryFn: async () => {
      if (isMockMode || !user?.id) {
        return getMockUserStats(period);
      }

      const realStats = await fetchRealUserStats(user.id, period);
      // Fall back to mock if real data insufficient
      if (!realStats || realStats.totalViews === 0) {
        return getMockUserStats(period);
      }
      return realStats;
    },
    enabled: true,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Hook to get area benchmark data.
 * Returns mock data when in mock mode, real data when enabled.
 */
export function useAreaBenchmarks(areaType: string = "city", areaValue?: string, period: BenchmarkPeriod = 30) {
  const { isMockMode } = useBenchmarksMode();

  return useQuery({
    queryKey: ["area-benchmarks", areaType, areaValue, period, isMockMode],
    queryFn: async () => {
      if (isMockMode || !areaValue) {
        return getMockAreaBenchmarks(areaType);
      }

      const realBenchmarks = await fetchRealAreaBenchmarks(areaType, areaValue, period);
      // Fall back to mock if real data insufficient
      if (!realBenchmarks || realBenchmarks.sampleSize < BENCHMARK_CONFIG.MIN_SAMPLE_SIZE) {
        return getMockAreaBenchmarks(areaType);
      }
      return realBenchmarks;
    },
    enabled: true,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Hook to get performance history data for charts.
 * Returns mock data when in mock mode.
 */
export function usePerformanceHistory(period: BenchmarkPeriod = 30) {
  const { isMockMode } = useBenchmarksMode();

  return useQuery({
    queryKey: ["performance-history", period, isMockMode],
    queryFn: async () => {
      // Always return mock for now - real implementation would fetch from user_performance_daily
      return getMockPerformanceHistory(period);
    },
    enabled: true,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Hook to get overview stats for display cards.
 * Returns mock data when in mock mode.
 */
export function useOverviewStats(period: BenchmarkPeriod = 30) {
  const { isMockMode } = useBenchmarksMode();

  return useQuery({
    queryKey: ["overview-stats", period, isMockMode],
    queryFn: async () => {
      // Always return mock for now
      return getMockOverviewStats(period);
    },
    enabled: true,
    staleTime: 2 * 60 * 1000,
  });
}

// Re-export mock data getters for use in components that need direct access
export {
  getMockPerformanceHistory,
  getMockOverviewStats,
  getMockUserStats,
  getMockAreaBenchmarks,
};
