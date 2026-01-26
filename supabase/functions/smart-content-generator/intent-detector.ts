/**
 * Phase 3: Intent Detection Module
 * 
 * Analyzes user prompts to detect content intent categories.
 * Runs ONLY when INTENT_DETECTION_ENABLED feature flag is true.
 * 
 * Intent Categories:
 * - listing_promotion: Property listings, new listings, just listed, open house
 * - market_update: Market trends, stats, rates, predictions
 * - tips: Buyer/seller tips, advice, how-to, guides
 * - engagement: Questions, polls, opinions, community interaction
 * - branding: Agent branding, personal story, about me, testimonials
 * 
 * This module does NOT change content generation - it only provides signals
 * that can be used to improve output quality in future phases.
 */

// Intent categories with their detection patterns
export type IntentCategory = 
  | 'listing_promotion' 
  | 'market_update' 
  | 'tips' 
  | 'engagement' 
  | 'branding';

export interface IntentSignal {
  category: IntentCategory;
  confidence: number; // 0-100
  matchedPatterns: string[];
}

export interface IntentResult {
  primaryIntent: IntentSignal;
  secondaryIntents: IntentSignal[];
  rawPrompt: string;
  processingTimeMs: number;
}

// Pattern definitions for each intent category
// These are keyword/phrase patterns that indicate user intent
const INTENT_PATTERNS: Record<IntentCategory, RegExp[]> = {
  listing_promotion: [
    /\b(just listed|new listing|for sale|open house|price reduced)\b/i,
    /\b(listing|property|home for sale|house for sale)\b/i,
    /\b(bedrooms?|bathrooms?|sq\.?\s*ft|square feet|acres?)\b/i,
    /\b(showing|tour|schedule a visit|virtual tour)\b/i,
    /\b(mls|listed at|asking price|\$[\d,]+)\b/i,
    /\b(sold|under contract|pending|coming soon)\b/i,
    /\b(luxury home|dream home|starter home|investment property)\b/i,
  ],
  market_update: [
    /\b(market update|market report|market trends?)\b/i,
    /\b(interest rates?|mortgage rates?|fed rate)\b/i,
    /\b(inventory|housing supply|days on market)\b/i,
    /\b(median price|average price|home values?)\b/i,
    /\b(buyer'?s? market|seller'?s? market)\b/i,
    /\b(forecast|prediction|outlook|2024|2025|2026)\b/i,
    /\b(statistics|stats|data|numbers|percent|%)\b/i,
    /\b(appreciation|depreciation|growth|decline)\b/i,
  ],
  tips: [
    /\b(tips?|advice|guide|how to|how-to)\b/i,
    /\b(first[- ]time (buyer|seller|homeowner))\b/i,
    /\b(mistakes? to avoid|don'?t make this mistake)\b/i,
    /\b(things to know|what you need to know)\b/i,
    /\b(checklist|steps?|process|timeline)\b/i,
    /\b(save money|negotiate|preparation|prepare)\b/i,
    /\b(staging|curb appeal|home improvement)\b/i,
    /\b(inspection|appraisal|closing|escrow)\b/i,
  ],
  engagement: [
    /\b(what do you think|thoughts\??|opinions?\??)\b/i,
    /\b(poll|vote|choose|pick one|which one)\b/i,
    /\b(comment|share your|tell me|let me know)\b/i,
    /\b(question|q&a|ask me anything|ama)\b/i,
    /\b(agree or disagree|hot take|unpopular opinion)\b/i,
    /\b(this or that|would you rather)\b/i,
    /\b(community|neighborhood|local)\b/i,
    /\b(fun fact|did you know|trivia)\b/i,
  ],
  branding: [
    /\b(about me|meet your agent|who i am)\b/i,
    /\b(my story|why i|how i started)\b/i,
    /\b(testimonial|review|client success)\b/i,
    /\b(years of experience|sold \d+ homes?)\b/i,
    /\b(my approach|what makes me different)\b/i,
    /\b(behind the scenes|day in the life)\b/i,
    /\b(award|recognition|certified|designation)\b/i,
    /\b(values|mission|passion|dedicated)\b/i,
  ],
};

// Weights for pattern matches (some patterns are stronger signals than others)
const STRONG_SIGNAL_PATTERNS: Record<IntentCategory, RegExp[]> = {
  listing_promotion: [
    /\b(just listed|new listing|open house|for sale)\b/i,
    /\b(sold|under contract|pending)\b/i,
  ],
  market_update: [
    /\b(market update|market report|interest rates?)\b/i,
    /\b(buyer'?s? market|seller'?s? market)\b/i,
  ],
  tips: [
    /\b(tips?|how to|how-to|guide)\b/i,
    /\b(first[- ]time buyer|mistakes? to avoid)\b/i,
  ],
  engagement: [
    /\b(what do you think|poll|vote)\b/i,
    /\b(this or that|would you rather)\b/i,
  ],
  branding: [
    /\b(about me|meet your agent|my story)\b/i,
    /\b(testimonial|client success)\b/i,
  ],
};

/**
 * Detect intent from a user prompt
 * 
 * @param prompt - The user's content generation prompt
 * @returns IntentResult with primary and secondary intents
 */
export function detectIntent(prompt: string): IntentResult {
  const startTime = performance.now();
  
  const signals: IntentSignal[] = [];
  
  // Analyze prompt against each intent category
  for (const [category, patterns] of Object.entries(INTENT_PATTERNS) as [IntentCategory, RegExp[]][]) {
    const matchedPatterns: string[] = [];
    let baseScore = 0;
    
    // Check each pattern
    for (const pattern of patterns) {
      const match = prompt.match(pattern);
      if (match) {
        matchedPatterns.push(match[0]);
        baseScore += 15; // Base points per match
      }
    }
    
    // Boost score for strong signal patterns
    const strongPatterns = STRONG_SIGNAL_PATTERNS[category] || [];
    for (const pattern of strongPatterns) {
      if (pattern.test(prompt)) {
        baseScore += 25; // Strong signal bonus
      }
    }
    
    // Normalize to 0-100 scale
    const confidence = Math.min(100, baseScore);
    
    if (confidence > 0) {
      signals.push({
        category,
        confidence,
        matchedPatterns,
      });
    }
  }
  
  // Sort by confidence (highest first)
  signals.sort((a, b) => b.confidence - a.confidence);
  
  // Determine primary and secondary intents
  const primaryIntent: IntentSignal = signals[0] || {
    category: 'engagement', // Default to engagement if no patterns match
    confidence: 10,
    matchedPatterns: [],
  };
  
  // Secondary intents: any with confidence > 20 that aren't the primary
  const secondaryIntents = signals.slice(1).filter(s => s.confidence >= 20);
  
  const processingTimeMs = performance.now() - startTime;
  
  return {
    primaryIntent,
    secondaryIntents,
    rawPrompt: prompt,
    processingTimeMs,
  };
}

/**
 * Get intent-specific prompt enhancements
 * 
 * Returns additional prompt instructions based on detected intent.
 * This can be used to improve content generation quality.
 * 
 * @param intent - The detected intent result
 * @returns String with intent-specific instructions (or empty if none)
 */
export function getIntentPromptEnhancements(intent: IntentResult): string {
  const { primaryIntent } = intent;
  
  // Only apply enhancements for high-confidence intents
  if (primaryIntent.confidence < 40) {
    return '';
  }
  
  const enhancements: Record<IntentCategory, string> = {
    listing_promotion: `
INTENT: Property Listing Promotion
- Lead with the property's most compelling feature
- Include key specs naturally (beds, baths, sqft)
- Create urgency without being pushy
- Use sensory language to help readers visualize
- End with clear next steps (tour, DM, call)`,
    
    market_update: `
INTENT: Market Update/Insights
- Lead with the most surprising or relevant stat
- Explain what the data means for buyers/sellers
- Position yourself as a knowledgeable advisor
- Include a forward-looking insight
- End with an invitation to discuss further`,
    
    tips: `
INTENT: Educational Tips/Advice
- Use numbered or bulleted format for clarity
- Lead with the biggest pain point you're solving
- Be specific and actionable, not generic
- Share a personal anecdote if relevant
- End with encouragement or next steps`,
    
    engagement: `
INTENT: Community Engagement
- Ask an open-ended question that invites responses
- Keep the main content brief to encourage comments
- Be relatable and conversational
- Show genuine curiosity about your audience's opinions
- End with a direct question or call for interaction`,
    
    branding: `
INTENT: Personal Branding
- Be authentic and personal, not salesy
- Share a specific story or moment
- Connect your personal values to your work
- Show vulnerability or humor where appropriate
- End with what drives you in this business`,
  };
  
  return enhancements[primaryIntent.category] || '';
}

/**
 * Format intent result for logging/debugging
 */
export function formatIntentForLog(intent: IntentResult): string {
  const primary = intent.primaryIntent;
  const secondary = intent.secondaryIntents.map(s => `${s.category}(${s.confidence}%)`).join(', ');
  
  return `Intent: ${primary.category} (${primary.confidence}% confidence)` +
    (secondary ? ` | Secondary: ${secondary}` : '') +
    ` | Patterns: ${primary.matchedPatterns.slice(0, 3).join(', ')}` +
    ` | Time: ${intent.processingTimeMs.toFixed(1)}ms`;
}
