// Feature flags for controlled rollout
// Toggle in browser console: localStorage.setItem('brain_enabled', 'true')
// Toggle Creative Director: localStorage.setItem('AI_CREATIVE_DIRECTOR_ENABLED', 'true')
// Toggle Carousel Story Mode: localStorage.setItem('CAROUSEL_STORY_ENABLED', 'true')
// Toggle Debug Creative Director: localStorage.setItem('DEBUG_CREATIVE_DIRECTOR', 'true')
// Toggle Caption Engine V2: localStorage.setItem('CAPTION_ENGINE_V2_ENABLED', 'true')
// Toggle Human+AI Mode: localStorage.setItem('CAPTION_HUMAN_PLUS_AI_ENABLED', 'true')

export const FEATURE_FLAGS = {
  BRAIN_ENABLED: 'brain_enabled',
  AI_CREATIVE_DIRECTOR_ENABLED: 'AI_CREATIVE_DIRECTOR_ENABLED',
  CAROUSEL_STORY_ENABLED: 'CAROUSEL_STORY_ENABLED', // Phase 2: Carousel story mode
  DEBUG_CREATIVE_DIRECTOR: 'DEBUG_CREATIVE_DIRECTOR', // Debug info in response
  INTENT_DETECTION_ENABLED: 'INTENT_DETECTION_ENABLED', // Phase 3: Prompt intent detection
  TEMPLATE_INTELLIGENCE_ENABLED: 'TEMPLATE_INTELLIGENCE_ENABLED', // Phase 4: Template ranking
  CAPTION_ENGINE_V2_ENABLED: 'CAPTION_ENGINE_V2_ENABLED', // Caption Engine V2: Human writing modes
  CAPTION_STYLE_LEARNING_ENABLED: 'CAPTION_STYLE_LEARNING_ENABLED', // Caption style learning (requires V2)
  CAPTION_HUMAN_PLUS_AI_ENABLED: 'CAPTION_HUMAN_PLUS_AI_ENABLED', // Phase B: Two-pass human+AI mode (requires V2)
  AI_IMAGE_EDITOR_ENABLED: 'AI_IMAGE_EDITOR_ENABLED', // AI Image Editor: Erase/Inpaint tools
  AI_VIDEO_GENERATOR_ENABLED: 'AI_VIDEO_GENERATOR_ENABLED', // Video Lite: Photo slideshow generator
} as const;

export function isFeatureEnabled(flag: keyof typeof FEATURE_FLAGS): boolean {
  if (typeof window === 'undefined') return false;
  
  const key = FEATURE_FLAGS[flag];
  const value = localStorage.getItem(key);
  
  // Default: brain is ENABLED (true) unless explicitly disabled
  // All other flags default to OFF (false) unless explicitly enabled
  if (value === null) {
    return flag === 'BRAIN_ENABLED' ? true : false;
  }
  
  return value === 'true';
}

export function setFeatureFlag(flag: keyof typeof FEATURE_FLAGS, enabled: boolean): void {
  const key = FEATURE_FLAGS[flag];
  localStorage.setItem(key, String(enabled));
}

// Helper for Brain specifically
export function isBrainEnabled(): boolean {
  return isFeatureEnabled('BRAIN_ENABLED');
}

export function setBrainEnabled(enabled: boolean): void {
  setFeatureFlag('BRAIN_ENABLED', enabled);
}

// Helper for Creative Director mode
export function isCreativeDirectorEnabled(): boolean {
  return isFeatureEnabled('AI_CREATIVE_DIRECTOR_ENABLED');
}

export function setCreativeDirectorEnabled(enabled: boolean): void {
  setFeatureFlag('AI_CREATIVE_DIRECTOR_ENABLED', enabled);
}

// Helper for Carousel Story Mode (Phase 2)
export function isCarouselStoryEnabled(): boolean {
  return isFeatureEnabled('CAROUSEL_STORY_ENABLED');
}

// Helper for Debug Creative Director
export function isDebugCreativeDirectorEnabled(): boolean {
  return isFeatureEnabled('DEBUG_CREATIVE_DIRECTOR');
}

// Helper for Intent Detection (Phase 3)
export function isIntentDetectionEnabled(): boolean {
  return isFeatureEnabled('INTENT_DETECTION_ENABLED');
}

export function setIntentDetectionEnabled(enabled: boolean): void {
  setFeatureFlag('INTENT_DETECTION_ENABLED', enabled);
}

// Helper for Template Intelligence (Phase 4)
export function isTemplateIntelligenceEnabled(): boolean {
  return isFeatureEnabled('TEMPLATE_INTELLIGENCE_ENABLED');
}

export function setTemplateIntelligenceEnabled(enabled: boolean): void {
  setFeatureFlag('TEMPLATE_INTELLIGENCE_ENABLED', enabled);
}

// Helper for Caption Engine V2
export function isCaptionEngineV2Enabled(): boolean {
  return isFeatureEnabled('CAPTION_ENGINE_V2_ENABLED');
}

export function setCaptionEngineV2Enabled(enabled: boolean): void {
  setFeatureFlag('CAPTION_ENGINE_V2_ENABLED', enabled);
}

// Helper for Caption Style Learning (HARD GATED: requires V2)
export function isCaptionStyleLearningEnabled(): boolean {
  // HARD GATE: Style learning only works when V2 is enabled
  if (!isCaptionEngineV2Enabled()) return false;
  return isFeatureEnabled('CAPTION_STYLE_LEARNING_ENABLED');
}

export function setCaptionStyleLearningEnabled(enabled: boolean): void {
  setFeatureFlag('CAPTION_STYLE_LEARNING_ENABLED', enabled);
}

// Helper for Caption Human+AI Mode (HARD GATED: requires V2)
export function isCaptionHumanPlusAIEnabled(): boolean {
  // HARD GATE: Human+AI mode only works when V2 is enabled
  if (!isCaptionEngineV2Enabled()) return false;
  return isFeatureEnabled('CAPTION_HUMAN_PLUS_AI_ENABLED');
}

export function setCaptionHumanPlusAIEnabled(enabled: boolean): void {
  setFeatureFlag('CAPTION_HUMAN_PLUS_AI_ENABLED', enabled);
}

// Helper for AI Video Generator (Video Lite)
export function isVideoGeneratorEnabled(): boolean {
  return isFeatureEnabled('AI_VIDEO_GENERATOR_ENABLED');
}

export function setVideoGeneratorEnabled(enabled: boolean): void {
  setFeatureFlag('AI_VIDEO_GENERATOR_ENABLED', enabled);
}
