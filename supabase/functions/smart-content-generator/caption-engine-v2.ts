/**
 * Caption Engine V2 - Human Writing Mode
 * 
 * FEATURE FLAGS:
 * - CAPTION_ENGINE_V2_ENABLED: Activates human writing mode
 * - CAPTION_STYLE_LEARNING_ENABLED: Adds learned preferences (REQUIRES V2)
 * 
 * WRITING MODES:
 * - "human": Single-pass generation with anti-AI guardrails
 * - "human_plus_ai": Two-pass (human draft → AI polish) - PHASE B
 * 
 * PRIORITY ORDER (conflict resolution):
 * 1. Brand Voice (highest) - sets tone boundaries
 * 2. Intent (from Phase 3) - adjusts for context
 * 3. Learned Preferences - fine-tunes within boundaries
 * 4. Default Fallback - safe baseline
 */

// Anti-AI phrase blocklist - these make captions sound robotic
export const AI_PHRASE_BLOCKLIST = [
  // Common AI-generated phrases
  'unlock', 'nestled', 'dream home awaits', 'boasts', 'stunning',
  'exceptional', 'elevate', 'curated', 'seamless', 'unparalleled',
  'coveted', 'exquisite', 'bespoke', 'artisanal', 'synergy',
  'leveraging', 'robust', 'cutting-edge', 'state-of-the-art',
  'game-changer', 'paradigm', 'holistic', 'innovative solution',
  'transform your', 'discover the magic', 'immerse yourself',
  'embark on', 'redefine', 'reimagine', 'revolutionize',
  'your journey begins', 'escape to', 'indulge in',
  'where luxury meets', 'experience the epitome', 'a sanctuary',
  'welcome to your', 'this stunning', 'this exquisite',
  'meticulously crafted', 'thoughtfully designed', 'masterfully',
  'perfectly positioned', 'ideally located', 'prestigiously',
  'impeccably maintained', 'lovingly maintained', 'pride of ownership',
  'must-see', 'one-of-a-kind', 'rare opportunity', 'won\'t last long',
  
  // Overly formal/corporate phrases
  'utilize', 'facilitate', 'implement', 'optimize', 'streamline',
  'aforementioned', 'furthermore', 'henceforth', 'pursuant to',
  'in conclusion', 'in summary', 'to summarize',
  
  // Hyperbolic descriptors
  'absolutely stunning', 'truly remarkable', 'simply breathtaking',
  'nothing short of', 'beyond compare', 'second to none',
  'like no other', 'unlike anything', 'the ultimate',
];

// Human writing positive constraints - what good captions DO have
export const HUMAN_WRITING_CONSTRAINTS = {
  // Voice characteristics
  contractions: [
    "Use contractions naturally (I'm, you'll, it's, that's, we're, don't, can't, won't)",
    "Write the way you'd talk to a friend at a coffee shop",
  ],
  
  // Tone modifiers
  minimalHype: [
    "Avoid superlatives unless genuinely warranted",
    "Let the property speak for itself - don't oversell",
    "Use understated confidence instead of exclamation marks",
    "One exclamation max per caption, if any",
  ],
  
  // Structure variation
  avoidTemplatedStructure: [
    "Don't follow a rigid formula - vary your openings",
    "Mix up paragraph lengths (some short, some longer)",
    "Occasionally start with a short punchy sentence",
    "Don't always end with a CTA - sometimes just end naturally",
  ],
  
  // Local authenticity
  localDetail: [
    "Reference specific local landmarks, neighborhoods, or restaurants when relevant",
    "Mention local events, seasons, or community features",
    "Use local slang or phrases that resonate with the area",
  ],
  
  // Personal voice markers
  personalVoice: [
    "Include 'I' statements when sharing opinions or experiences",
    "Use phrases like 'honestly', 'I gotta say', 'here's the thing'",
    "Share brief personal reactions: 'This kitchen made me do a double-take'",
    "Occasionally use incomplete sentences for effect. Like this.",
  ],
  
  // Natural imperfections
  naturalFlow: [
    "It's okay to trail off with '...' occasionally",
    "Use dashes for asides - like this - for conversational rhythm",
    "Start some sentences with 'And' or 'But' for natural flow",
    "Ask rhetorical questions that don't need answers",
  ],
};

// Brand voice to constraint mapping (caps certain behaviors)
export const BRAND_VOICE_CAPS: Record<string, {
  maxEmojis: number;
  allowSlang: boolean;
  formality: 'low' | 'medium' | 'high';
  contractionLevel: 'always' | 'sometimes' | 'rarely';
}> = {
  luxury_professional: {
    maxEmojis: 1,
    allowSlang: false,
    formality: 'high',
    contractionLevel: 'sometimes',
  },
  professional: {
    maxEmojis: 2,
    allowSlang: false,
    formality: 'medium',
    contractionLevel: 'sometimes',
  },
  friendly_approachable: {
    maxEmojis: 3,
    allowSlang: true,
    formality: 'low',
    contractionLevel: 'always',
  },
  bold_confident: {
    maxEmojis: 2,
    allowSlang: true,
    formality: 'low',
    contractionLevel: 'always',
  },
  educational_expert: {
    maxEmojis: 2,
    allowSlang: false,
    formality: 'medium',
    contractionLevel: 'sometimes',
  },
  conversational_casual: {
    maxEmojis: 4,
    allowSlang: true,
    formality: 'low',
    contractionLevel: 'always',
  },
  // Default fallback
  conversational_professional: {
    maxEmojis: 3,
    allowSlang: false,
    formality: 'medium',
    contractionLevel: 'always',
  },
};

// ============= PHASE C: CAPTION STYLE LEARNING =============

/**
 * Platform-specific caption targets
 * Only Instagram 2200 is a hard cap; others are soft targets (recommendations)
 */
export const PLATFORM_CAPTION_TARGETS: Record<string, {
  short: { min: number; max: number };
  medium: { min: number; max: number };
  long: { min: number; max: number };
  hardCap: number | null; // Only Instagram has a hard cap
}> = {
  instagram: {
    short: { min: 100, max: 200 },
    medium: { min: 300, max: 500 },
    long: { min: 500, max: 700 },
    hardCap: 2200, // Instagram's actual limit
  },
  facebook: {
    short: { min: 80, max: 150 },
    medium: { min: 200, max: 400 },
    long: { min: 400, max: 600 },
    hardCap: null, // No hard cap (FB allows 63,206)
  },
  tiktok: {
    short: { min: 50, max: 100 },
    medium: { min: 100, max: 200 },
    long: { min: 200, max: 300 },
    hardCap: null, // Soft targets only (actual limit is 4000)
  },
  linkedin: {
    short: { min: 100, max: 200 },
    medium: { min: 250, max: 400 },
    long: { min: 400, max: 600 },
    hardCap: null, // No hard cap (3000 before truncation)
  },
  youtube: {
    short: { min: 80, max: 150 },
    medium: { min: 150, max: 300 },
    long: { min: 300, max: 500 },
    hardCap: null, // No hard cap
  },
  // Default for unknown platforms
  universal: {
    short: { min: 100, max: 200 },
    medium: { min: 300, max: 500 },
    long: { min: 500, max: 700 },
    hardCap: null,
  },
};

/**
 * Learned preferences from user behavior
 * These values are refined by user actions (edits, approvals, skips)
 */
export interface LearnedPreferences {
  captionLength: 'short' | 'medium' | 'long';
  emojiLevel: number; // 0-5
  ctaStyle: 'none' | 'soft' | 'direct';
  sentenceStructure: 'punchy' | 'balanced' | 'flowing';
  lineBreaks: number; // 1-5
  // Meta tracking for learning
  exportCount: number;
  lastUpdated: string | null;
}

/**
 * Default learned preferences (cold start baseline)
 */
export const DEFAULT_LEARNED_PREFERENCES: LearnedPreferences = {
  captionLength: 'medium',
  emojiLevel: 2,
  ctaStyle: 'soft',
  sentenceStructure: 'balanced',
  lineBreaks: 3,
  exportCount: 0,
  lastUpdated: null,
};

/**
 * Load learned preferences from brain_profile
 * Falls back to defaults if not available
 */
export function loadLearnedPreferences(brainProfile?: any): LearnedPreferences {
  if (!brainProfile) return { ...DEFAULT_LEARNED_PREFERENCES };

  return {
    captionLength: brainProfile.caption_length || 'medium',
    emojiLevel: brainProfile.emoji_level ?? 2,
    ctaStyle: brainProfile.cta_style || 'soft',
    sentenceStructure: brainProfile.sentence_length === 'punchy' ? 'punchy' 
      : brainProfile.sentence_length === 'flowing' ? 'flowing' 
      : 'balanced',
    lineBreaks: brainProfile.line_breaks ?? 3,
    exportCount: brainProfile.export_count ?? 0,
    lastUpdated: brainProfile.updated_at || null,
  };
}

/**
 * Clamp learned preferences to stay within Brand Voice boundaries
 * Brand Voice ALWAYS wins - learning can only refine within bounds
 */
export function clampToVoiceBoundaries(
  learned: LearnedPreferences,
  brandVoiceCaps: typeof BRAND_VOICE_CAPS[string]
): LearnedPreferences {
  const clamped = { ...learned };

  // Emoji level must not exceed brand voice max
  clamped.emojiLevel = Math.min(clamped.emojiLevel, brandVoiceCaps.maxEmojis);

  // Formal tones block 'direct' CTAs
  if (brandVoiceCaps.formality === 'high' && clamped.ctaStyle === 'direct') {
    clamped.ctaStyle = 'soft';
  }

  // Formal tones prefer balanced/flowing over punchy
  if (brandVoiceCaps.formality === 'high' && clamped.sentenceStructure === 'punchy') {
    clamped.sentenceStructure = 'balanced';
  }

  // Line breaks capped 1-5
  clamped.lineBreaks = Math.max(1, Math.min(5, clamped.lineBreaks));

  return clamped;
}

/**
 * Apply cold-start stabilization
 * For the first 5 exports, learning updates are at half strength to prevent early drift
 */
export function getColdStartMultiplier(exportCount: number): number {
  if (exportCount < 5) {
    return 0.5; // Half strength for first 5 exports
  }
  return 1.0; // Full strength after stabilization
}

/**
 * Calculate learning weight from user action
 * Includes consecutive regenerate penalty logic
 */
export function calculateLearningWeight(
  action: 'approve' | 'edit' | 'regenerate' | 'skip',
  consecutiveRegenerates: number,
  exportCount: number
): number {
  const coldStartMultiplier = getColdStartMultiplier(exportCount);
  
  let baseWeight = 0;
  switch (action) {
    case 'approve': // Export with edit_count: 0
      baseWeight = 2;
      break;
    case 'edit': // Export with edit_count > 0
      baseWeight = 1;
      break;
    case 'skip': // Select alternative
      baseWeight = -0.5;
      break;
    case 'regenerate':
      // Penalty only applies after 2+ consecutive regenerates without export
      if (consecutiveRegenerates >= 2) {
        baseWeight = -1;
      } else {
        baseWeight = 0; // No penalty for exploration (first regenerate)
      }
      break;
  }

  return baseWeight * coldStartMultiplier;
}

/**
 * Build the learned preferences prompt section
 * This is injected into the AI prompt as a refinement layer
 */
export function buildLearnedPreferencesPrompt(
  learned: LearnedPreferences,
  platform: string = 'instagram'
): string {
  const targets = PLATFORM_CAPTION_TARGETS[platform] || PLATFORM_CAPTION_TARGETS.universal;
  const lengthTarget = targets[learned.captionLength];

  const lines: string[] = [
    '',
    '=== LEARNED STYLE PREFERENCES ===',
    '(Refinement layer - does not override Brand Voice)',
    '',
    `📏 CAPTION LENGTH: ${learned.captionLength.toUpperCase()}`,
    `   Target: ${lengthTarget.min}-${lengthTarget.max} characters`,
    targets.hardCap ? `   Hard cap: ${targets.hardCap} characters (platform limit)` : '',
    '',
    `🎨 EMOJI DENSITY: Level ${learned.emojiLevel}/5`,
    learned.emojiLevel === 0 ? '   No emojis' 
      : learned.emojiLevel <= 2 ? '   Minimal emojis (1-2 max)' 
      : '   Moderate emojis throughout',
    '',
    `📢 CTA STYLE: ${learned.ctaStyle.toUpperCase()}`,
    learned.ctaStyle === 'none' ? '   Skip call-to-action' 
      : learned.ctaStyle === 'soft' ? '   End with a gentle invitation' 
      : '   Clear, direct call-to-action',
    '',
    `✍️ SENTENCE FLOW: ${learned.sentenceStructure.toUpperCase()}`,
    learned.sentenceStructure === 'punchy' ? '   Short, punchy sentences. Quick rhythm.' 
      : learned.sentenceStructure === 'flowing' ? '   Longer, flowing sentences with natural rhythm.' 
      : '   Mix of short and medium sentences.',
    '',
    `↩️ LINE BREAKS: ${learned.lineBreaks} breaks per caption`,
    '',
    '=== END LEARNED PREFERENCES ===',
  ].filter(Boolean);

  return lines.join('\n');
}

/**
 * Format learned preferences for debug output
 */
export function formatLearnedPreferencesDebug(
  raw: LearnedPreferences,
  clamped: LearnedPreferences,
  brandVoiceCaps: typeof BRAND_VOICE_CAPS[string],
  platform: string
): Record<string, any> {
  const targets = PLATFORM_CAPTION_TARGETS[platform] || PLATFORM_CAPTION_TARGETS.universal;
  
  return {
    captionStyleLearning: {
      enabled: true,
      exportCount: raw.exportCount,
      coldStartActive: raw.exportCount < 5,
      coldStartMultiplier: getColdStartMultiplier(raw.exportCount),
      raw: {
        captionLength: raw.captionLength,
        emojiLevel: raw.emojiLevel,
        ctaStyle: raw.ctaStyle,
        sentenceStructure: raw.sentenceStructure,
        lineBreaks: raw.lineBreaks,
      },
      clamped: {
        captionLength: clamped.captionLength,
        emojiLevel: clamped.emojiLevel,
        ctaStyle: clamped.ctaStyle,
        sentenceStructure: clamped.sentenceStructure,
        lineBreaks: clamped.lineBreaks,
      },
      brandVoiceCap: {
        maxEmojis: brandVoiceCaps.maxEmojis,
        formality: brandVoiceCaps.formality,
      },
      platform,
      lengthTarget: targets[clamped.captionLength],
      hardCap: targets.hardCap,
    },
  };
}

// ============= END PHASE C =============

export type CaptionWritingMode = 'human' | 'human_plus_ai';

export interface CaptionEngineConfig {
  writingMode: CaptionWritingMode;
  brandVoice: string; // From profiles.brand_tone
  brandVoiceCaps: typeof BRAND_VOICE_CAPS[string];
  blockedPhrases: string[];
  humanConstraints: typeof HUMAN_WRITING_CONSTRAINTS;
  // Phase C: Learned preferences
  learnedPreferences?: LearnedPreferences;
  learnedPreferencesClamped?: LearnedPreferences;
  platform?: string;
  intent?: {
    type: string;
    confidence: number;
  };
}

/**
 * Build the Caption Engine V2 configuration
 * Applies priority: Brand Voice → Intent → Learned Preferences → Defaults
 */
export function buildCaptionEngineConfig(
  brandTone: string | null,
  writingMode: CaptionWritingMode = 'human',
  _intent?: { type: string; confidence: number },
  learnedPrefs?: LearnedPreferences,
  platform?: string
): CaptionEngineConfig {
  // Normalize brand tone or use default
  const normalizedTone = normalizeBrandTone(brandTone);
  
  // Get caps for this brand voice
  const caps = BRAND_VOICE_CAPS[normalizedTone] || BRAND_VOICE_CAPS.conversational_professional;
  
  // Clamp learned preferences to brand voice boundaries
  const clampedPrefs = learnedPrefs 
    ? clampToVoiceBoundaries(learnedPrefs, caps) 
    : undefined;
  
  return {
    writingMode,
    brandVoice: normalizedTone,
    brandVoiceCaps: caps,
    blockedPhrases: AI_PHRASE_BLOCKLIST,
    humanConstraints: HUMAN_WRITING_CONSTRAINTS,
    learnedPreferences: learnedPrefs,
    learnedPreferencesClamped: clampedPrefs,
    platform: platform || 'instagram',
  };
}

/**
 * Normalize brand tone string to a known key
 */
function normalizeBrandTone(tone: string | null): string {
  if (!tone) return 'conversational_professional';
  
  const normalized = tone.toLowerCase().replace(/[^a-z_]/g, '_').replace(/_+/g, '_');
  
  // Map common variations
  const mappings: Record<string, string> = {
    'luxury': 'luxury_professional',
    'professional': 'professional',
    'friendly': 'friendly_approachable',
    'approachable': 'friendly_approachable',
    'bold': 'bold_confident',
    'confident': 'bold_confident',
    'educational': 'educational_expert',
    'expert': 'educational_expert',
    'casual': 'conversational_casual',
    'conversational': 'conversational_professional',
  };
  
  // Check direct match first
  if (BRAND_VOICE_CAPS[normalized]) return normalized;
  
  // Check mappings
  for (const [key, value] of Object.entries(mappings)) {
    if (normalized.includes(key)) return value;
  }
  
  return 'conversational_professional';
}

/**
 * Build the human writing prompt instructions
 * This is injected into the AI prompt to enforce human-style writing
 */
export function buildHumanWritingPrompt(config: CaptionEngineConfig): string {
  const lines: string[] = [
    '=== CAPTION ENGINE V2: HUMAN WRITING MODE ===',
    '',
    'CRITICAL: Write like a real human agent, NOT like AI-generated marketing copy.',
    '',
    '❌ BANNED PHRASES (never use these):',
    config.blockedPhrases.slice(0, 20).map(p => `  - "${p}"`).join('\n'),
    '  ... and similar AI-sounding phrases',
    '',
    '✅ HUMAN WRITING STYLE:',
  ];
  
  // Add constraints based on brand voice formality
  const { formality, contractionLevel, allowSlang, maxEmojis } = config.brandVoiceCaps;
  
  // Contractions
  if (contractionLevel === 'always') {
    lines.push(...config.humanConstraints.contractions);
  } else if (contractionLevel === 'sometimes') {
    lines.push("Use contractions occasionally but maintain some formal phrasing");
  }
  
  // Minimal hype
  lines.push('', '📝 TONE CONTROL:');
  lines.push(...config.humanConstraints.minimalHype);
  
  // Structure
  lines.push('', '📐 STRUCTURE VARIATION:');
  lines.push(...config.humanConstraints.avoidTemplatedStructure);
  
  // Personal voice (only for low/medium formality)
  if (formality !== 'high') {
    lines.push('', '🎙️ PERSONAL VOICE:');
    lines.push(...config.humanConstraints.personalVoice);
  }
  
  // Local detail
  lines.push('', '📍 LOCAL AUTHENTICITY:');
  lines.push(...config.humanConstraints.localDetail);
  
  // Natural flow
  if (formality === 'low') {
    lines.push('', '💬 NATURAL FLOW:');
    lines.push(...config.humanConstraints.naturalFlow);
  }
  
  // Slang permission
  if (!allowSlang) {
    lines.push('', '⚠️ Avoid slang or overly casual phrases - keep it professional but warm');
  }
  
  // Emoji cap
  lines.push('', `🎨 EMOJI LIMIT: Maximum ${maxEmojis} emoji${maxEmojis !== 1 ? 's' : ''} per caption`);
  
  // Phase C: Add learned preferences if available
  if (config.learnedPreferencesClamped) {
    lines.push(buildLearnedPreferencesPrompt(config.learnedPreferencesClamped, config.platform));
  }
  
  lines.push('', '=== END CAPTION ENGINE V2 ===');
  
  return lines.join('\n');
}

/**
 * Post-process caption to remove any AI phrases that slipped through
 * Returns the cleaned caption and a list of removed phrases
 */
export function sanitizeCaption(
  caption: string, 
  blockedPhrases: string[]
): { sanitized: string; removedPhrases: string[] } {
  let sanitized = caption;
  const removedPhrases: string[] = [];
  
  for (const phrase of blockedPhrases) {
    const regex = new RegExp(phrase, 'gi');
    if (regex.test(sanitized)) {
      removedPhrases.push(phrase);
      // Replace with empty string or contextually appropriate alternative
      sanitized = sanitized.replace(regex, '');
    }
  }
  
  // Clean up any double spaces or awkward punctuation left behind
  sanitized = sanitized
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/([.,!?])\s*([.,!?])/g, '$1')
    .trim();
  
  return { sanitized, removedPhrases };
}

/**
 * Check if Caption Engine V2 is enabled based on feature flags
 */
export function isCaptionEngineV2Active(featureFlags?: Record<string, boolean>): boolean {
  return featureFlags?.CAPTION_ENGINE_V2_ENABLED === true;
}

/**
 * Check if Caption Style Learning is enabled (requires V2)
 */
export function isCaptionStyleLearningActive(featureFlags?: Record<string, boolean>): boolean {
  // HARD GATE: Style learning only works when V2 is enabled
  if (!isCaptionEngineV2Active(featureFlags)) return false;
  return featureFlags?.CAPTION_STYLE_LEARNING_ENABLED === true;
}

/**
 * Check if Human+AI mode is enabled (requires V2)
 */
export function isCaptionHumanPlusAIActive(featureFlags?: Record<string, boolean>): boolean {
  // HARD GATE: Human+AI mode only works when V2 is enabled
  if (!isCaptionEngineV2Active(featureFlags)) return false;
  return featureFlags?.CAPTION_HUMAN_PLUS_AI_ENABLED === true;
}

/**
 * Build the AI Editor Pass prompt for human_plus_ai mode
 * This is the second pass that lightly polishes the human draft
 * 
 * CRITICAL: The editor must NOT introduce new AI language or change the voice.
 * It only fixes: grammar, awkward phrasing, weak hooks, missing CTAs
 */
export function buildEditorPassPrompt(
  humanDraft: string,
  config: CaptionEngineConfig
): string {
  const { maxEmojis, formality, allowSlang } = config.brandVoiceCaps;
  
  const lines: string[] = [
    '=== CAPTION ENGINE V2: EDITOR PASS ===',
    '',
    'You are a LIGHT EDITOR, not a rewriter. The human draft is the source of truth.',
    '',
    'ORIGINAL HUMAN DRAFT:',
    '"""',
    humanDraft,
    '"""',
    '',
    '🎯 YOUR EDITING CONSTRAINTS (STRICT):',
    '',
    '✅ YOU MAY ONLY:',
    '- Fix obvious grammar or spelling errors',
    '- Smooth awkward sentence flow without changing meaning',
    '- Strengthen a weak opening hook (first line) if needed',
    '- Add a soft CTA if one is missing and appropriate',
    '- Adjust punctuation for better readability',
    '',
    '❌ YOU MUST NOT:',
    '- Add marketing language, hype, or AI phrases',
    '- Change the author\'s voice, personality, or style',
    '- Add emojis beyond the original count (max: ' + maxEmojis + ')',
    '- Introduce words like: ' + config.blockedPhrases.slice(0, 10).join(', '),
    '- Make the caption longer by more than 20%',
    '- Restructure paragraphs or change the overall flow',
    '- Remove personal anecdotes or local references',
    '',
    '📝 FORMALITY LEVEL: ' + formality,
    allowSlang ? '- Light slang is acceptable' : '- Keep language professional, no slang',
    '',
    '⚠️ IF THE DRAFT IS ALREADY GOOD: Return it unchanged or with minimal fixes.',
    'The goal is preservation, not transformation.',
    '',
    'Return ONLY the edited caption, nothing else.',
    '',
    '=== END EDITOR PASS ==='
  ];
  
  return lines.join('\n');
}

/**
 * Format debug info for Caption Engine V2
 */
export function formatCaptionEngineDebug(
  config: CaptionEngineConfig,
  sanitizeResult?: { removedPhrases: string[] },
  editorPassApplied?: boolean,
  learnedPrefsDebug?: Record<string, any>
): Record<string, any> {
  const debug: Record<string, any> = {
    captionEngine: 'v2',
    writingMode: config.writingMode,
    brandVoice: config.brandVoice,
    constraints: {
      maxEmojis: config.brandVoiceCaps.maxEmojis,
      formality: config.brandVoiceCaps.formality,
      allowSlang: config.brandVoiceCaps.allowSlang,
    },
    blockedPhrasesFiltered: sanitizeResult?.removedPhrases?.length || 0,
    removedPhrases: sanitizeResult?.removedPhrases || [],
    editorPassApplied: editorPassApplied || false,
  };
  
  // Add learned preferences debug if available
  if (learnedPrefsDebug) {
    Object.assign(debug, learnedPrefsDebug);
  }
  
  return debug;
}
