import type { InsightType, InsightSeverity, Insight, InsightReason, InsightCTA } from '@/hooks/use-insight-tracking';

export interface UserStats {
  avgViews: number;
  avgEngagement: number;
  avgPostsPerWeek: number;
  topContentType: string;
}

export interface AreaBenchmark {
  label: string;
  agentCount: number;
  avgViews: number;
  avgEngagement: number;
  avgPostsPerWeek: number;
  topContentType: string;
}

interface InsightConfig {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  bodyTemplate: (user: UserStats, area: AreaBenchmark, reason: InsightReason) => string;
  cta: InsightCTA;
  priority: number;
  condition: (user: UserStats, area: AreaBenchmark) => InsightReason | null;
}

const insightConfigs: InsightConfig[] = [
  // Rule 1: Low posting frequency
  {
    id: 'low_frequency',
    type: 'frequency',
    severity: 'warning',
    title: 'Post more often',
    bodyTemplate: (user, area, reason) => {
      const deficit = reason.benchmarkValue - reason.userValue;
      return `Posting ${deficit.toFixed(1)} more times per week could move you into the top 25% of agents in ${area.label}.`;
    },
    cta: { label: 'Schedule content', action: 'schedule', route: '/dashboard/calendar' },
    priority: 3,
    condition: (user, area) => {
      if (user.avgPostsPerWeek < area.avgPostsPerWeek) {
        return {
          userValue: user.avgPostsPerWeek,
          benchmarkValue: area.avgPostsPerWeek,
          comparison: 'below',
          metric: 'Posts per week',
        };
      }
      return null;
    },
  },
  // Rule 2: High views but low engagement
  {
    id: 'low_engagement_high_views',
    type: 'hooks',
    severity: 'info',
    title: 'Improve your hooks',
    bodyTemplate: () => 
      `Your content gets great reach, but engagement is below average. Try stronger hooks or ask questions in captions.`,
    cta: { label: 'Get hook ideas', action: 'hooks', route: '/dashboard/create' },
    priority: 4,
    condition: (user, area) => {
      if (user.avgViews > area.avgViews && user.avgEngagement < area.avgEngagement) {
        return {
          userValue: user.avgEngagement,
          benchmarkValue: area.avgEngagement,
          comparison: 'below',
          metric: 'Engagement rate',
        };
      }
      return null;
    },
  },
  // Rule 3: Low views despite good engagement
  {
    id: 'low_views_good_engagement',
    type: 'distribution',
    severity: 'info',
    title: 'Increase your frequency',
    bodyTemplate: () => 
      `Your engagement rate is excellent! Post more frequently to grow your audience and multiply those results.`,
    cta: { label: 'Create content', action: 'create', route: '/dashboard/create' },
    priority: 2,
    condition: (user, area) => {
      if (user.avgViews < area.avgViews && user.avgEngagement >= area.avgEngagement) {
        return {
          userValue: user.avgViews,
          benchmarkValue: area.avgViews,
          comparison: 'below',
          metric: 'Average views',
        };
      }
      return null;
    },
  },
  // Rule 4: Outperforming in ALL areas (strict check)
  {
    id: 'outperforming_all',
    type: 'diversify',
    severity: 'success',
    title: 'Try new formats',
    bodyTemplate: (user) => 
      `You're crushing it! Consider experimenting with ${user.topContentType === 'Reels' ? 'Carousels' : 'Reels'} to capture more audience segments.`,
    cta: { label: 'Explore formats', action: 'explore', route: '/dashboard/create' },
    priority: 1,
    condition: (user, area) => {
      // Quality check: ALL 3 metrics must be above average
      const allAbove = user.avgViews >= area.avgViews && 
                       user.avgEngagement >= area.avgEngagement && 
                       user.avgPostsPerWeek >= area.avgPostsPerWeek;
      if (allAbove) {
        // Use engagement as the showcase metric
        return {
          userValue: user.avgEngagement,
          benchmarkValue: area.avgEngagement,
          comparison: 'above',
          metric: 'All metrics',
        };
      }
      return null;
    },
  },
  // Rule 5: Celebrate milestone (new)
  {
    id: 'celebrate_views',
    type: 'celebrate',
    severity: 'success',
    title: 'Celebrate your reach!',
    bodyTemplate: (user, area) => {
      const multiplier = (user.avgViews / area.avgViews).toFixed(1);
      return `You're getting ${multiplier}x more views than the average agent. Share your winning strategy with a behind-the-scenes post!`;
    },
    cta: { label: 'Create BTS post', action: 'bts', route: '/dashboard/create' },
    priority: 0,
    condition: (user, area) => {
      if (user.avgViews > area.avgViews * 1.5) {
        return {
          userValue: user.avgViews,
          benchmarkValue: area.avgViews,
          comparison: 'above',
          metric: 'Average views',
        };
      }
      return null;
    },
  },
];

// Default fallback insight
const defaultInsight: Insight = {
  id: 'default_consistency',
  type: 'frequency',
  severity: 'info',
  title: 'Stay consistent',
  body: 'Keep consistent with your posting schedule to maintain your momentum.',
  cta: { label: 'View calendar', action: 'calendar', route: '/dashboard/calendar' },
  reason: {
    userValue: 0,
    benchmarkValue: 0,
    comparison: 'equal',
    metric: 'Consistency',
  },
  priority: 0,
};

/**
 * Generates the highest-priority actionable insight based on user stats vs area benchmark.
 * Only returns ONE insight at a time to avoid overload.
 */
export function generateInsight(userStats: UserStats, areaBenchmark: AreaBenchmark): Insight {
  const matchedInsights: Insight[] = [];

  for (const config of insightConfigs) {
    const reason = config.condition(userStats, areaBenchmark);
    if (reason) {
      matchedInsights.push({
        id: config.id,
        type: config.type,
        severity: config.severity,
        title: config.title,
        body: config.bodyTemplate(userStats, areaBenchmark, reason),
        cta: config.cta,
        reason,
        priority: config.priority,
      });
    }
  }

  // Return highest priority insight (higher number = higher priority)
  if (matchedInsights.length > 0) {
    return matchedInsights.sort((a, b) => b.priority - a.priority)[0];
  }

  return defaultInsight;
}

/**
 * Generate all matching insights (for "More tips" accordion)
 */
export function generateAllInsights(userStats: UserStats, areaBenchmark: AreaBenchmark): Insight[] {
  const insights: Insight[] = [];

  for (const config of insightConfigs) {
    const reason = config.condition(userStats, areaBenchmark);
    if (reason) {
      insights.push({
        id: config.id,
        type: config.type,
        severity: config.severity,
        title: config.title,
        body: config.bodyTemplate(userStats, areaBenchmark, reason),
        cta: config.cta,
        reason,
        priority: config.priority,
      });
    }
  }

  return insights.sort((a, b) => b.priority - a.priority);
}

/**
 * Format the "Why am I seeing this?" explanation
 */
export function formatInsightReason(reason: InsightReason): string {
  const { userValue, benchmarkValue, comparison, metric } = reason;
  
  const formatValue = (v: number, metric: string): string => {
    if (metric.toLowerCase().includes('rate') || metric.toLowerCase().includes('engagement')) {
      return `${v.toFixed(1)}%`;
    }
    if (metric.toLowerCase().includes('views')) {
      return v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v.toString();
    }
    return v.toFixed(1);
  };

  const userFormatted = formatValue(userValue, metric);
  const benchmarkFormatted = formatValue(benchmarkValue, metric);

  if (comparison === 'above') {
    return `Your ${metric.toLowerCase()}: ${userFormatted} vs area avg: ${benchmarkFormatted}`;
  } else if (comparison === 'below') {
    return `Your ${metric.toLowerCase()}: ${userFormatted} vs area avg: ${benchmarkFormatted}`;
  }
  return `${metric}: ${userFormatted}`;
}
