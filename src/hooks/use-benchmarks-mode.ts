import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BenchmarksMode = "mock" | "real";

/**
 * Hook to check whether benchmarks should use mock or real data.
 * Uses TWO-KEY SWITCH for safety:
 * 1. benchmarks_mode = "real"
 * 2. real_data_enabled = true
 * BOTH must be true for live data.
 * 
 * When ready for real data:
 * 1. Update app_settings.benchmarks_mode to "real"
 * 2. Set app_settings.real_data_enabled to true
 * 3. Ensure aggregation jobs are running
 * 4. Verify sample size thresholds are met
 */
export function useBenchmarksMode() {
  const { data, isLoading } = useQuery({
    queryKey: ["benchmarks-mode-config"],
    queryFn: async () => {
      const { data: settings, error } = await supabase
        .from("app_settings")
        .select("key, value")
        .in("key", ["benchmarks_mode", "real_data_enabled"]);
      
      if (error || !settings || settings.length === 0) {
        // Default to mock mode if config not found
        return { mode: "mock" as BenchmarksMode, realDataEnabled: false };
      }
      
      const modeRow = settings.find(s => s.key === "benchmarks_mode");
      const enabledRow = settings.find(s => s.key === "real_data_enabled");
      
      // Parse benchmarks_mode
      const modeValue = modeRow?.value;
      const parsedMode = typeof modeValue === "string" 
        ? modeValue.replace(/"/g, "") 
        : modeValue;
      
      // Parse real_data_enabled
      const enabledValue = enabledRow?.value;
      const realDataEnabled = enabledValue === true || enabledValue === "true";
      
      return {
        mode: (parsedMode === "real" ? "real" : "mock") as BenchmarksMode,
        realDataEnabled,
      };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const mode = data?.mode ?? "mock";
  const realDataEnabled = data?.realDataEnabled ?? false;
  
  // TWO-KEY SWITCH: Both must be true for live data
  const isRealMode = mode === "real" && realDataEnabled;

  return {
    mode,
    isLoading,
    isMockMode: !isRealMode,
    isRealMode,
    realDataEnabled,
  };
}

/**
 * Constants for benchmark thresholds
 */
export const BENCHMARK_CONFIG = {
  // Minimum sample size required before showing real benchmarks
  MIN_SAMPLE_SIZE: 5,
  // Minimum agents in area before showing comparison
  MIN_AGENT_COUNT: 3,
  // Days of data required for reliable stats
  MIN_DATA_DAYS: 7,
  // Supported periods for aggregation
  PERIODS: [7, 30, 90] as const,
} as const;

export type BenchmarkPeriod = typeof BENCHMARK_CONFIG.PERIODS[number];
