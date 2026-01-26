import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBenchmarksMode, BENCHMARK_CONFIG, type BenchmarkPeriod } from "./use-benchmarks-mode";

// =============================================
// TYPES
// =============================================

export type GeoLevel = "zipcode" | "city" | "state";
export type MapLayer = "posting_density" | "engagement_intensity" | "active_creators" | "your_rank";

export interface AreaMapStat {
  level: GeoLevel;
  area_key: string;
  area_label: string;
  center?: { lat: number; lng: number };
  posts_count: number;
  active_users: number;
  avg_views: number;
  avg_engagement_rate: number; // 0-1
  engagement_total: number;
  sample_size?: number;
  updated_at?: string;
  // Opportunity zone classification
  is_opportunity?: boolean;
  is_oversaturated?: boolean;
}

export interface UserOverlay {
  level: GeoLevel;
  area_key: string;
  percentile: number; // 0-100
  isAboveAvgAll: boolean;
}

export interface MapPerformanceResponse {
  areas: AreaMapStat[];
  userOverlay?: UserOverlay;
  meta: {
    mode: "mock" | "real";
    periodDays: BenchmarkPeriod;
    level: GeoLevel;
    layer: MapLayer;
    fallbackUsed?: GeoLevel;
    fallbackReason?: string;
  };
}

export interface UseMapPerformanceDataOptions {
  periodDays: BenchmarkPeriod;
  level: GeoLevel;
  layer: MapLayer;
  showOpportunities?: boolean;
}

// =============================================
// STABLE MOCK DATA (seeded by params for consistency)
// =============================================

// Seed function to generate consistent pseudo-random values
function seededRandom(seed: string): () => number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  let state = Math.abs(hash);
  return () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
}

// Major US cities with coordinates for mock data
const MOCK_CITY_DATA: Array<{ name: string; state: string; lat: number; lng: number; population: number }> = [
  { name: "Los Angeles", state: "CA", lat: 34.0522, lng: -118.2437, population: 3900000 },
  { name: "New York", state: "NY", lat: 40.7128, lng: -74.0060, population: 8400000 },
  { name: "Chicago", state: "IL", lat: 41.8781, lng: -87.6298, population: 2700000 },
  { name: "Houston", state: "TX", lat: 29.7604, lng: -95.3698, population: 2300000 },
  { name: "Phoenix", state: "AZ", lat: 33.4484, lng: -112.0740, population: 1600000 },
  { name: "San Diego", state: "CA", lat: 32.7157, lng: -117.1611, population: 1400000 },
  { name: "Dallas", state: "TX", lat: 32.7767, lng: -96.7970, population: 1300000 },
  { name: "San Antonio", state: "TX", lat: 29.4241, lng: -98.4936, population: 1500000 },
  { name: "Austin", state: "TX", lat: 30.2672, lng: -97.7431, population: 1000000 },
  { name: "Miami", state: "FL", lat: 25.7617, lng: -80.1918, population: 470000 },
  { name: "Denver", state: "CO", lat: 39.7392, lng: -104.9903, population: 720000 },
  { name: "Seattle", state: "WA", lat: 47.6062, lng: -122.3321, population: 750000 },
  { name: "Boston", state: "MA", lat: 42.3601, lng: -71.0589, population: 690000 },
  { name: "Atlanta", state: "GA", lat: 33.7490, lng: -84.3880, population: 500000 },
  { name: "Nashville", state: "TN", lat: 36.1627, lng: -86.7816, population: 700000 },
];

const MOCK_STATE_DATA: Array<{ code: string; name: string; lat: number; lng: number }> = [
  { code: "CA", name: "California", lat: 36.7783, lng: -119.4179 },
  { code: "TX", name: "Texas", lat: 31.9686, lng: -99.9018 },
  { code: "FL", name: "Florida", lat: 27.9944, lng: -81.7603 },
  { code: "NY", name: "New York", lat: 42.1657, lng: -74.9481 },
  { code: "IL", name: "Illinois", lat: 40.6331, lng: -89.3985 },
  { code: "AZ", name: "Arizona", lat: 34.0489, lng: -111.0937 },
  { code: "CO", name: "Colorado", lat: 39.5501, lng: -105.7821 },
  { code: "WA", name: "Washington", lat: 47.7511, lng: -120.7401 },
  { code: "GA", name: "Georgia", lat: 32.1656, lng: -82.9001 },
  { code: "TN", name: "Tennessee", lat: 35.5175, lng: -86.5804 },
];

// Generate mock zipcode data around cities
function generateMockZipcodes(city: typeof MOCK_CITY_DATA[0], count: number, random: () => number): Array<{ zip: string; lat: number; lng: number }> {
  const zipcodes: Array<{ zip: string; lat: number; lng: number }> = [];
  const baseZip = Math.floor(10000 + random() * 89999);
  
  for (let i = 0; i < count; i++) {
    zipcodes.push({
      zip: String(baseZip + i),
      lat: city.lat + (random() - 0.5) * 0.2,
      lng: city.lng + (random() - 0.5) * 0.2,
    });
  }
  
  return zipcodes;
}

function generateMockData(
  options: UseMapPerformanceDataOptions,
  userId?: string
): MapPerformanceResponse {
  const { periodDays, level, layer } = options;
  
  // Create stable seed from options + userId
  const seed = `${userId || "anon"}-${periodDays}-${level}-${layer}`;
  const random = seededRandom(seed);
  
  const areas: AreaMapStat[] = [];
  
  // Period multipliers for realistic scaling
  const periodMultiplier = periodDays === 7 ? 1 : periodDays === 30 ? 4 : 12;
  
  if (level === "state") {
    MOCK_STATE_DATA.forEach((state) => {
      const basePosts = Math.floor(100 + random() * 400) * periodMultiplier;
      const baseUsers = Math.floor(20 + random() * 80);
      const engRate = 0.02 + random() * 0.06;
      const avgViews = Math.floor(500 + random() * 2000);
      
      areas.push({
        level: "state",
        area_key: state.code.toLowerCase(),
        area_label: state.name,
        center: { lat: state.lat, lng: state.lng },
        posts_count: basePosts,
        active_users: baseUsers,
        avg_views: avgViews,
        avg_engagement_rate: engRate,
        engagement_total: Math.floor(basePosts * engRate * avgViews),
        sample_size: Math.floor(50 + random() * 200),
        updated_at: new Date().toISOString(),
        is_opportunity: random() > 0.7 && basePosts < 200 * periodMultiplier && engRate > 0.05,
        is_oversaturated: random() > 0.8 && basePosts > 350 * periodMultiplier && engRate < 0.03,
      });
    });
  } else if (level === "city") {
    MOCK_CITY_DATA.forEach((city) => {
      const popFactor = city.population / 1000000;
      const basePosts = Math.floor((50 + random() * 150) * popFactor) * periodMultiplier;
      const baseUsers = Math.floor((10 + random() * 40) * popFactor);
      const engRate = 0.025 + random() * 0.055;
      const avgViews = Math.floor(800 + random() * 2500);
      
      areas.push({
        level: "city",
        area_key: `${city.name.toLowerCase().replace(/\s/g, "_")}_${city.state.toLowerCase()}`,
        area_label: `${city.name}, ${city.state}`,
        center: { lat: city.lat, lng: city.lng },
        posts_count: basePosts,
        active_users: baseUsers,
        avg_views: avgViews,
        avg_engagement_rate: engRate,
        engagement_total: Math.floor(basePosts * engRate * avgViews),
        sample_size: Math.floor(30 + random() * 100),
        updated_at: new Date().toISOString(),
        is_opportunity: random() > 0.65 && basePosts < 80 * periodMultiplier && engRate > 0.045,
        is_oversaturated: random() > 0.75 && basePosts > 200 * periodMultiplier && engRate < 0.035,
      });
    });
  } else {
    // Zipcode level - generate around first 5 cities
    MOCK_CITY_DATA.slice(0, 5).forEach((city) => {
      const zipcodes = generateMockZipcodes(city, 3, random);
      
      zipcodes.forEach((zip) => {
        const basePosts = Math.floor(10 + random() * 50) * periodMultiplier;
        const baseUsers = Math.floor(3 + random() * 15);
        const engRate = 0.02 + random() * 0.07;
        const avgViews = Math.floor(400 + random() * 1800);
        
        areas.push({
          level: "zipcode",
          area_key: zip.zip,
          area_label: zip.zip,
          center: { lat: zip.lat, lng: zip.lng },
          posts_count: basePosts,
          active_users: baseUsers,
          avg_views: avgViews,
          avg_engagement_rate: engRate,
          engagement_total: Math.floor(basePosts * engRate * avgViews),
          sample_size: Math.floor(20 + random() * 60),
          updated_at: new Date().toISOString(),
          is_opportunity: random() > 0.6 && basePosts < 25 * periodMultiplier && engRate > 0.05,
          is_oversaturated: random() > 0.7 && basePosts > 40 * periodMultiplier && engRate < 0.03,
        });
      });
    });
  }
  
  // Generate user overlay if requested
  let userOverlay: UserOverlay | undefined;
  if (layer === "your_rank" && userId) {
    const randomArea = areas[Math.floor(random() * areas.length)];
    userOverlay = {
      level,
      area_key: randomArea?.area_key || "unknown",
      percentile: Math.floor(60 + random() * 35), // 60-95 percentile for demo
      isAboveAvgAll: random() > 0.3,
    };
  }
  
  return {
    areas,
    userOverlay,
    meta: {
      mode: "mock",
      periodDays,
      level,
      layer,
    },
  };
}

// =============================================
// REAL DATA FETCHER (for when real mode is enabled)
// =============================================

async function fetchRealMapData(
  options: UseMapPerformanceDataOptions,
  userId?: string
): Promise<MapPerformanceResponse | null> {
  const { periodDays, level, layer } = options;
  
  // Sample size thresholds by level
  const thresholds: Record<GeoLevel, number> = {
    zipcode: 20,
    city: 30,
    state: 50,
  };
  
  // Try to fetch from area_benchmarks with geo level matching
  const { data, error } = await supabase
    .from("area_benchmarks")
    .select("*")
    .eq("area_type", level)
    .eq("period_days", periodDays)
    .gte("sample_size", thresholds[level]);
  
  if (error || !data || data.length === 0) {
    return null;
  }
  
  const areas: AreaMapStat[] = data.map((row) => ({
    level,
    area_key: row.area_value,
    area_label: row.area_value,
    posts_count: Math.floor(row.avg_posts_per_week * (periodDays / 7) * row.agent_count),
    active_users: row.agent_count,
    avg_views: Number(row.avg_views),
    avg_engagement_rate: Number(row.avg_engagement) / 100, // Assuming stored as percentage
    engagement_total: Math.floor(Number(row.avg_views) * Number(row.avg_engagement) / 100 * row.agent_count),
    sample_size: row.sample_size,
    updated_at: row.calculated_at,
  }));
  
  return {
    areas,
    meta: {
      mode: "real",
      periodDays,
      level,
      layer,
    },
  };
}

// =============================================
// MAIN HOOK
// =============================================

export function useMapPerformanceData(options: UseMapPerformanceDataOptions) {
  const { user } = useAuth();
  const { isMockMode, mode } = useBenchmarksMode();
  const { periodDays, level, layer, showOpportunities = false } = options;
  
  return useQuery<MapPerformanceResponse>({
    queryKey: ["map-performance-data", periodDays, level, layer, showOpportunities, user?.id, mode],
    queryFn: async (): Promise<MapPerformanceResponse> => {
      // Always use mock mode for now (locked to mock during testing)
      if (isMockMode || !user?.id) {
        return generateMockData(options, user?.id);
      }
      
      // Try real data with fallback chain
      const fallbackOrder: GeoLevel[] = ["zipcode", "city", "state"];
      const startIndex = fallbackOrder.indexOf(level);
      
      for (let i = startIndex; i < fallbackOrder.length; i++) {
        const currentLevel = fallbackOrder[i];
        const realData = await fetchRealMapData(
          { ...options, level: currentLevel },
          user.id
        );
        
        if (realData && realData.areas.length > 0) {
          // Add fallback info if we had to go broader
          if (currentLevel !== level) {
            realData.meta.fallbackUsed = currentLevel;
            realData.meta.fallbackReason = `Not enough data for ${level} yet — showing ${currentLevel} data instead.`;
          }
          return realData;
        }
      }
      
      // Ultimate fallback: return mock data
      const mockData = generateMockData(options, user.id);
      mockData.meta.fallbackReason = "Showing sample data — real data coming soon as more agents join.";
      return mockData;
    },
    staleTime: 3 * 60 * 1000, // 3 minutes
  });
}

// Helper to classify opportunity zones
export function classifyOpportunityZone(area: AreaMapStat, allAreas: AreaMapStat[]): "opportunity" | "oversaturated" | "normal" {
  if (allAreas.length === 0) return "normal";
  
  const avgPosts = allAreas.reduce((sum, a) => sum + a.posts_count, 0) / allAreas.length;
  const avgEngagement = allAreas.reduce((sum, a) => sum + a.avg_engagement_rate, 0) / allAreas.length;
  
  const lowPosts = area.posts_count < avgPosts * 0.6;
  const highEngagement = area.avg_engagement_rate > avgEngagement * 1.3;
  const highPosts = area.posts_count > avgPosts * 1.5;
  const lowEngagement = area.avg_engagement_rate < avgEngagement * 0.7;
  
  if (lowPosts && highEngagement) return "opportunity";
  if (highPosts && lowEngagement) return "oversaturated";
  return "normal";
}

// Export layer display config
export const MAP_LAYER_CONFIG: Record<MapLayer, { label: string; icon: string; description: string }> = {
  posting_density: {
    label: "Posting Density",
    icon: "FileText",
    description: "How many posts are being created in each area",
  },
  engagement_intensity: {
    label: "Engagement",
    icon: "Heart",
    description: "Average engagement rates across areas",
  },
  active_creators: {
    label: "Active Creators",
    icon: "Users",
    description: "Number of agents actively posting",
  },
  your_rank: {
    label: "Your Rank",
    icon: "Trophy",
    description: "See how you compare to others in your area",
  },
};
