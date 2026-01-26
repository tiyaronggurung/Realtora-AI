/**
 * Phase 4: Template Intelligence
 * Ranking algorithm + diversity guard for template selection
 * Feature-flagged: TEMPLATE_INTELLIGENCE_ENABLED
 */

// Fixed platform keys - no fragmentation allowed
export const VALID_PLATFORMS = ['instagram', 'facebook', 'tiktok', 'linkedin'] as const;
export type ValidPlatform = typeof VALID_PLATFORMS[number];

// Fixed intent categories from Phase 3
export const VALID_INTENTS = ['listing_promotion', 'market_update', 'tips', 'engagement', 'branding'] as const;
export type ValidIntent = typeof VALID_INTENTS[number];

// Signal types for score updates
export type TemplateSignal = 'approve' | 'edit' | 'export' | 'save_draft' | 'skip';

// Signal score deltas (clamped 0-100)
export const SIGNAL_DELTAS: Record<TemplateSignal, number> = {
  approve: 5,     // Posted content
  edit: 2,        // Modified before action
  export: 3,      // Download/copy/share
  save_draft: 1,  // Saved for later
  skip: -2,       // Rejected option
};

// Ranking weights (sum = 1.0)
export const RANKING_WEIGHTS = {
  intentMatch: 0.35,       // intent_scores[detectedIntent]
  historicalSuccess: 0.25, // avg_impact_score normalized
  noveltyBonus: 0.20,      // INVERTED recency - rewards unused templates
  platformFit: 0.15,       // platform_scores[targetPlatform]
  favoriteBonus: 0.05,     // is_favorite
};

export interface TemplatePreference {
  id: string;
  template_id: string;
  usage_count: number;
  is_favorite: boolean;
  last_used_at: string | null;
  avg_impact_score: number;
  intent_scores: Record<string, number>;
  platform_scores: Record<string, number>;
  last_success_at: string | null;
}

export interface TemplateWithScore {
  templateId: string;
  name: string;
  category: string;
  subcategory: string | null;
  styleKeywords: string[] | null;
  finalScore: number;
  breakdown: {
    intent: number;
    history: number;
    novelty: number;
    platform: number;
    favorite: number;
  };
  isColdStart: boolean;
}

export interface RankingDebugOutput {
  rankedTemplates: TemplateWithScore[];
  diversityApplied: boolean;
  coldStartCount: number;
  detectedIntent: string | null;
  targetPlatform: string | null;
}

/**
 * Clamp a value between 0 and 100
 */
export function clamp0to100(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/**
 * Validate and normalize platform key
 */
export function normalizePlatformKey(platform: string): ValidPlatform | null {
  const normalized = platform.toLowerCase().trim();
  if (VALID_PLATFORMS.includes(normalized as ValidPlatform)) {
    return normalized as ValidPlatform;
  }
  return null;
}

/**
 * Validate and normalize intent key
 */
export function normalizeIntentKey(intent: string): ValidIntent | null {
  const normalized = intent.toLowerCase().trim().replace(/-/g, '_');
  if (VALID_INTENTS.includes(normalized as ValidIntent)) {
    return normalized as ValidIntent;
  }
  return null;
}

/**
 * Normalize avg_impact_score to 0-100
 * Impact scores typically range 0-10, so multiply by 10
 * Clamp to handle edge cases
 */
export function normalizeImpactScore(avgImpact: number | null): number {
  if (avgImpact === null || avgImpact === undefined) return 50; // Cold start default
  // Impact scores are 0-10, normalize to 0-100
  return clamp0to100(avgImpact * 10);
}

/**
 * Calculate novelty bonus (INVERTED recency)
 * Templates NOT used recently get HIGHER scores
 * This encourages variety and prevents repetition
 */
export function calculateNoveltyBonus(lastUsedAt: string | null): number {
  if (!lastUsedAt) return 100; // Never used = maximum novelty
  
  const lastUsed = new Date(lastUsedAt);
  const now = new Date();
  const daysSinceUse = Math.floor((now.getTime() - lastUsed.getTime()) / (1000 * 60 * 60 * 24));
  
  // More days since use = higher novelty score
  if (daysSinceUse >= 90) return 100;  // 3+ months = max novelty
  if (daysSinceUse >= 30) return 80;   // 1-3 months
  if (daysSinceUse >= 14) return 60;   // 2-4 weeks
  if (daysSinceUse >= 7) return 40;    // 1-2 weeks
  if (daysSinceUse >= 3) return 25;    // 3-7 days
  if (daysSinceUse >= 1) return 15;    // 1-3 days
  return 5;                             // Used today = low novelty
}

/**
 * Calculate score delta for a signal and update intent/platform scores
 */
export function calculateScoreUpdate(
  currentScores: Record<string, number>,
  key: string,
  signal: TemplateSignal
): Record<string, number> {
  const delta = SIGNAL_DELTAS[signal];
  const currentValue = currentScores[key] ?? 50; // Cold start at 50
  const newValue = clamp0to100(currentValue + delta);
  
  return {
    ...currentScores,
    [key]: newValue,
  };
}

/**
 * Rank a single template based on all factors
 */
export function rankTemplate(
  template: {
    id: string;
    name: string;
    category: string;
    subcategory?: string | null;
    style_keywords?: string[] | null;
  },
  preference: TemplatePreference | null,
  detectedIntent: ValidIntent | null,
  targetPlatform: ValidPlatform | null
): TemplateWithScore {
  const isColdStart = !preference || preference.usage_count === 0;
  
  // Default scores for cold start
  const intentScore = detectedIntent && preference?.intent_scores?.[detectedIntent] !== undefined
    ? preference.intent_scores[detectedIntent]
    : 50; // Cold start default
  
  const platformScore = targetPlatform && preference?.platform_scores?.[targetPlatform] !== undefined
    ? preference.platform_scores[targetPlatform]
    : 50; // Cold start default
  
  const historyScore = normalizeImpactScore(preference?.avg_impact_score ?? null);
  const noveltyScore = calculateNoveltyBonus(preference?.last_used_at ?? null);
  const favoriteScore = preference?.is_favorite ? 100 : 0;
  
  // Calculate weighted final score
  const breakdown = {
    intent: intentScore * RANKING_WEIGHTS.intentMatch,
    history: historyScore * RANKING_WEIGHTS.historicalSuccess,
    novelty: noveltyScore * RANKING_WEIGHTS.noveltyBonus,
    platform: platformScore * RANKING_WEIGHTS.platformFit,
    favorite: favoriteScore * RANKING_WEIGHTS.favoriteBonus,
  };
  
  const finalScore = breakdown.intent + breakdown.history + breakdown.novelty + breakdown.platform + breakdown.favorite;
  
  return {
    templateId: template.id,
    name: template.name,
    category: template.category,
    subcategory: template.subcategory ?? null,
    styleKeywords: template.style_keywords ?? null,
    finalScore: Math.round(finalScore * 100) / 100, // Round to 2 decimals
    breakdown: {
      intent: Math.round(breakdown.intent * 100) / 100,
      history: Math.round(breakdown.history * 100) / 100,
      novelty: Math.round(breakdown.novelty * 100) / 100,
      platform: Math.round(breakdown.platform * 100) / 100,
      favorite: Math.round(breakdown.favorite * 100) / 100,
    },
    isColdStart,
  };
}

/**
 * Get grouping key for diversity guard
 * Uses category as primary, falls back gracefully
 */
function getGroupKey(template: TemplateWithScore): string {
  // Primary: category (always exists)
  let groupKey = template.category;
  
  // Add subcategory if present for finer grouping
  if (template.subcategory) {
    groupKey = `${template.category}:${template.subcategory}`;
  }
  
  return groupKey;
}

/**
 * Apply diversity guard to top templates
 * Max 2 templates per category/subcategory group in final top-5
 */
export function applyDiversityGuard(
  rankedTemplates: TemplateWithScore[],
  maxPerGroup: number = 2,
  topN: number = 5
): { templates: TemplateWithScore[]; diversityApplied: boolean } {
  if (rankedTemplates.length <= topN) {
    return { templates: rankedTemplates, diversityApplied: false };
  }
  
  const result: TemplateWithScore[] = [];
  const groupCounts: Record<string, number> = {};
  let diversityApplied = false;
  
  // Sort by score descending
  const sorted = [...rankedTemplates].sort((a, b) => b.finalScore - a.finalScore);
  
  for (const template of sorted) {
    if (result.length >= topN) break;
    
    const groupKey = getGroupKey(template);
    const currentCount = groupCounts[groupKey] || 0;
    
    if (currentCount < maxPerGroup) {
      result.push(template);
      groupCounts[groupKey] = currentCount + 1;
    } else {
      diversityApplied = true;
      // Skip this template, will try next one
    }
  }
  
  // If we couldn't fill top-N due to diversity constraints, backfill
  if (result.length < topN) {
    for (const template of sorted) {
      if (result.length >= topN) break;
      if (!result.some(t => t.templateId === template.templateId)) {
        result.push(template);
      }
    }
  }
  
  return { templates: result, diversityApplied };
}

/**
 * Main ranking function: rank all templates and apply diversity guard
 */
export function rankTemplates(
  templates: Array<{
    id: string;
    name: string;
    category: string;
    subcategory?: string | null;
    style_keywords?: string[] | null;
  }>,
  preferences: Map<string, TemplatePreference>,
  detectedIntent: string | null,
  targetPlatform: string | null
): RankingDebugOutput {
  const validIntent = detectedIntent ? normalizeIntentKey(detectedIntent) : null;
  const validPlatform = targetPlatform ? normalizePlatformKey(targetPlatform) : null;
  
  // Rank all templates
  const rankedTemplates = templates.map(template => 
    rankTemplate(template, preferences.get(template.id) || null, validIntent, validPlatform)
  );
  
  // Sort by score descending
  rankedTemplates.sort((a, b) => b.finalScore - a.finalScore);
  
  // Apply diversity guard for top 5
  const { templates: diverseTop5, diversityApplied } = applyDiversityGuard(rankedTemplates);
  
  const coldStartCount = diverseTop5.filter(t => t.isColdStart).length;
  
  return {
    rankedTemplates: diverseTop5,
    diversityApplied,
    coldStartCount,
    detectedIntent: validIntent,
    targetPlatform: validPlatform,
  };
}
