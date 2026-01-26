import { useCallback, useMemo } from 'react';
import { useBenchmarksMode, BENCHMARK_CONFIG } from './use-benchmarks-mode';
import type { AreaBenchmark, UserStats } from '@/lib/insight-generator';

export type BenchmarkLevel = 'zip' | 'city' | 'state';

// Fallback order for benchmarks: zip -> city -> state
const FALLBACK_ORDER: BenchmarkLevel[] = ['zip', 'city', 'state'];

interface BenchmarkResult {
  benchmark: AreaBenchmark | null;
  level: BenchmarkLevel;
  userLocation: string;
  isRealData: boolean;
  sampleSize: number;
  /** Reason why benchmark is null (for UI display) */
  unavailableReason?: string;
}

interface UserLocation {
  zip?: string;
  city?: string;
  state?: string;
}

// Mock benchmarks by level (used during testing/development)
const MOCK_BENCHMARKS: Record<BenchmarkLevel, AreaBenchmark> = {
  zip: {
    label: '90210 Area',
    agentCount: 47,
    avgViews: 1850,
    avgEngagement: 4.2,
    avgPostsPerWeek: 3.2,
    topContentType: 'Reels',
  },
  city: {
    label: 'Los Angeles',
    agentCount: 523,
    avgViews: 2100,
    avgEngagement: 4.0,
    avgPostsPerWeek: 3.5,
    topContentType: 'Reels',
  },
  state: {
    label: 'California',
    agentCount: 2847,
    avgViews: 1920,
    avgEngagement: 3.8,
    avgPostsPerWeek: 3.0,
    topContentType: 'Carousels',
  },
};

// Mock user stats (used during testing/development)
const MOCK_USER_STATS: UserStats = {
  avgViews: 2450,
  avgEngagement: 4.8,
  avgPostsPerWeek: 2.3,
  topContentType: 'Reels',
};

/**
 * Single swap point for benchmarks.
 * Today: returns mock data.
 * Later: query area_benchmarks table.
 * 
 * UI + insight rules read ONLY from this output.
 * 
 * Fallback logic: zip -> city -> state
 * If none available, returns null with reason.
 */
export function useBenchmarks() {
  const { isMockMode } = useBenchmarksMode();

  /**
   * Try to get benchmark at a specific level.
   * Returns null if not available (used internally for fallback).
   */
  const tryGetBenchmarkAtLevel = useCallback((
    level: BenchmarkLevel,
    location: UserLocation
  ): BenchmarkResult | null => {
    if (isMockMode) {
      // Mock data always available
      const locationLabel = level === 'zip' ? location.zip :
                           level === 'city' ? location.city :
                           location.state;
      return {
        benchmark: MOCK_BENCHMARKS[level],
        level,
        userLocation: locationLabel || MOCK_BENCHMARKS[level].label,
        isRealData: false,
        sampleSize: MOCK_BENCHMARKS[level].agentCount,
      };
    }

    // TODO: Real data path - query area_benchmarks table
    // Return null if no data for this level (triggers fallback)
    return null;
  }, [isMockMode]);

  /**
   * Get benchmark data with automatic fallback.
   * Tries: zip -> city -> state
   * If none available, returns null with reason.
   */
  const getBenchmark = useCallback((
    preferredLevel: BenchmarkLevel,
    location: UserLocation = {}
  ): BenchmarkResult => {
    // Build fallback order starting from preferred level
    const startIndex = FALLBACK_ORDER.indexOf(preferredLevel);
    const orderedLevels = [
      ...FALLBACK_ORDER.slice(startIndex),
      ...FALLBACK_ORDER.slice(0, startIndex),
    ];

    // Try each level in order
    for (const level of orderedLevels) {
      const result = tryGetBenchmarkAtLevel(level, location);
      if (result?.benchmark) {
        return result;
      }
    }

    // No data available at any level
    if (isMockMode) {
      // Should never happen in mock mode, but fallback anyway
      return {
        benchmark: MOCK_BENCHMARKS['city'],
        level: 'city',
        userLocation: location.city || 'Your Area',
        isRealData: false,
        sampleSize: MOCK_BENCHMARKS['city'].agentCount,
      };
    }

    // Real mode with no data
    return {
      benchmark: null,
      level: preferredLevel,
      userLocation: location.city || location.state || 'Your Area',
      isRealData: true,
      sampleSize: 0,
      unavailableReason: 'Not enough data yet for your area. Keep posting!',
    };
  }, [isMockMode, tryGetBenchmarkAtLevel]);

  /**
   * Get user stats for comparison.
   * This is the SINGLE SWAP POINT for real vs mock user data.
   */
  const getUserStats = useCallback((timePeriod?: '7d' | '30d' | '90d'): UserStats => {
    if (isMockMode) {
      // Adjust mock stats slightly by time period
      const multipliers = {
        '7d': 0.9,
        '30d': 1.0,
        '90d': 1.1,
      };
      const mult = multipliers[timePeriod || '30d'];
      
      return {
        avgViews: Math.round(MOCK_USER_STATS.avgViews * mult),
        avgEngagement: Number((MOCK_USER_STATS.avgEngagement * mult).toFixed(1)),
        avgPostsPerWeek: Number((MOCK_USER_STATS.avgPostsPerWeek * mult).toFixed(1)),
        topContentType: MOCK_USER_STATS.topContentType,
      };
    }

    // TODO: Real data path - query user_performance_daily/weekly
    console.log('[Benchmarks] Real mode requested but falling back to mock for user stats');
    return MOCK_USER_STATS;
  }, [isMockMode]);

  /**
   * Check if user is above benchmark in all areas (for celebrate moments)
   * Returns false if benchmark is null (not enough data)
   */
  const isAboveAllBenchmarks = useCallback((
    userStats: UserStats,
    benchmark: AreaBenchmark | null
  ): boolean => {
    if (!benchmark) return false;
    
    return (
      userStats.avgViews >= benchmark.avgViews &&
      userStats.avgEngagement >= benchmark.avgEngagement &&
      userStats.avgPostsPerWeek >= benchmark.avgPostsPerWeek
    );
  }, []);

  /**
   * Get all available benchmark levels with data
   */
  const getAvailableLevels = useCallback((): BenchmarkLevel[] => {
    // In mock mode, all levels are available
    if (isMockMode) {
      return ['zip', 'city', 'state'];
    }

    // TODO: Query which levels have real data for user's location
    return ['city', 'state'];
  }, [isMockMode]);

  return {
    getBenchmark,
    getUserStats,
    isAboveAllBenchmarks,
    getAvailableLevels,
    isMockMode,
    minSampleSize: BENCHMARK_CONFIG.MIN_SAMPLE_SIZE,
  };
}

// Export mock data for use in tests or other components
export { MOCK_BENCHMARKS, MOCK_USER_STATS };
