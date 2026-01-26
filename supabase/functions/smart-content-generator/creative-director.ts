// Creative Director Module - Phase 1 + Phase 2
// Feature-flagged AI Creative Director system
// This module handles creative mode branching when AI_CREATIVE_DIRECTOR_ENABLED is true
// Phase 2 adds Carousel Story mode with 5-slide narrative structure

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

// Re-export carousel story generator for use in index.ts
export { 
  generateCarouselStory, 
  storyToCarouselSchema,
  fetchAgentInfo,
  deriveVisualConsistency,
  type StorySlide,
  type VisualConsistency,
  type AgentInfo,
} from './carousel-story-generator.ts';

// Creative Mode Types
export type CreativeMode = "ai-originals" | "style-my-media" | "carousel-story";
export type MediaSourceType = "ai-generated" | "ai-select" | "library";

export interface CreativeModeConfig {
  mode: CreativeMode;
  preserveOriginalImage: boolean;
  slideCount?: number;
  generateVariations: number;
}

export interface CreativeModeInference {
  mode: CreativeMode;
  config: CreativeModeConfig;
  reason: string;
}

// Carousel slide roles for Phase 2 (structure defined now, implementation later)
export const SLIDE_ROLES = {
  hook: {
    position: 1,
    purpose: "Stop the scroll with intrigue or bold statement",
    textLimit: { headline: 8, subtext: 0 },
  },
  context: {
    position: 2,
    purpose: "Establish relevance and set the scene",
    textLimit: { headline: 6, subtext: 15 },
  },
  value: {
    position: 3,
    purpose: "Deliver the core insight or benefit",
    textLimit: { headline: 6, subtext: 20 },
  },
  proof: {
    position: 4,
    purpose: "Build credibility with evidence",
    textLimit: { headline: 5, subtext: 15 },
  },
  cta: {
    position: 5,
    purpose: "Drive action with clear next step",
    textLimit: { headline: 5, subtext: 10 },
  },
} as const;

/**
 * Infer creative mode based on content type and media source
 * 
 * Rules (corrected per user feedback):
 * - Carousel content type → carousel-story (when CAROUSEL_STORY_ENABLED=true)
 * - My Library (mediaSource="library") with actual media → style-my-media
 * - AI Generated (mediaSource="ai-generated") → ai-originals
 * - AI Picks (mediaSource="ai-select") → ai-originals (NOT style-my-media)
 */
export function inferCreativeMode(
  contentType: string,
  mediaSource: MediaSourceType | string,
  hasUserMedia: boolean
): CreativeModeInference {
  // Rule 1: Carousel uses carousel-story mode ONLY when explicitly enabled
  // If contentType is "carousel-legacy", it means CAROUSEL_STORY_ENABLED=false
  // and we should use ai-originals mode instead (existing carousel flow)
  if (contentType === "carousel") {
    return {
      mode: "carousel-story",
      config: {
        mode: "carousel-story",
        preserveOriginalImage: false,
        slideCount: 5,
        generateVariations: 5,
      },
      reason: "Carousel content type with CAROUSEL_STORY_ENABLED=true - using 5-slide story structure"
    };
  }
  
  // carousel-legacy: Use ai-originals mode for backward compatibility
  if (contentType === "carousel-legacy") {
    return {
      mode: "ai-originals",
      config: {
        mode: "ai-originals",
        preserveOriginalImage: false,
        generateVariations: 5,
      },
      reason: "Carousel content type with CAROUSEL_STORY_ENABLED=false - using existing carousel flow with ai-originals mode"
    };
  }
  
  // Rule 2: ONLY My Library with actual media = style-my-media
  // AI Picks is NOT user media - it auto-selects from templates/library
  if (mediaSource === "library" && hasUserMedia) {
    return {
      mode: "style-my-media",
      config: {
        mode: "style-my-media",
        preserveOriginalImage: true,
        generateVariations: 5,
      },
      reason: "User selected My Library with their own media - preserving original image with 5 style treatments"
    };
  }
  
  // Rule 3: AI Generated OR AI Picks = ai-originals
  // Both generate new images - AI Picks just uses template inspiration
  return {
    mode: "ai-originals",
    config: {
      mode: "ai-originals",
      preserveOriginalImage: false,
      generateVariations: 5,
    },
    reason: mediaSource === "ai-generated" 
      ? "AI Generated selected - creating 5 unique image concepts"
      : mediaSource === "ai-select"
      ? "AI Picks selected - generating 5 original images with template inspiration"
      : "Default mode - generating 5 unique images"
  };
}

/**
 * Get logo carousel slides configuration from brand settings
 * Returns which slides should show the logo (default: [1, 5])
 */
export function getLogoCarouselSlides(brandColors: any): number[] {
  // Check if brand_colors has logo_carousel_slides configured
  if (brandColors?.logo_carousel_slides && Array.isArray(brandColors.logo_carousel_slides)) {
    return brandColors.logo_carousel_slides;
  }
  
  // Default: logo on first and last slides only
  return [1, 5];
}

/**
 * Build mode-specific prompt instructions
 * Phase 1: Just adds mode context to existing prompts
 * Phase 2+: Will have full mode-specific generation logic
 */
export function buildModePromptContext(inference: CreativeModeInference): string {
  switch (inference.mode) {
    case "ai-originals":
      return `
=== CREATIVE MODE: AI ORIGINALS ===
Generate 5 VISUALLY DIFFERENT images. Each option should have:
- Unique visual concept/composition
- Same brand style but different creative approach
- Different angles, layouts, or focal points

Mode reason: ${inference.reason}
`;
    
    case "style-my-media":
      return `
=== CREATIVE MODE: STYLE MY MEDIA ===
Use the SAME user-provided image for all 5 options.
Each option should apply a DIFFERENT professional design treatment:
- Option 1: Bold overlays with strong typography
- Option 2: Minimal clean design with subtle accents
- Option 3: Luxury editorial with elegant framing
- Option 4: Warm friendly with soft gradients
- Option 5: Professional corporate with clean lines

DO NOT generate new images - style the user's existing image.
Mode reason: ${inference.reason}
`;
    
    case "carousel-story":
      return `
=== CREATIVE MODE: CAROUSEL STORY ===
Generate a 5-slide story with defined narrative roles:
- Slide 1 (HOOK): Stop the scroll - bold statement or intriguing question (max 8 words, no subtext)
- Slide 2 (CONTEXT): Set the scene - establish relevance (max 6 words headline, 15 words subtext)
- Slide 3 (VALUE): Core insight - the main benefit or lesson (max 6 words headline, 20 words subtext)
- Slide 4 (PROOF): Build credibility - social proof, stats, testimonial (max 5 words headline, 15 words subtext)
- Slide 5 (CTA): Drive action - clear next step with agent name (max 5 words headline, 10 words subtext)

Maintain visual consistency across all slides:
- Same color palette
- Same typography style
- Same layout approach

Mode reason: ${inference.reason}
`;
  }
}

/**
 * Main Creative Director handler
 * Called when AI_CREATIVE_DIRECTOR_ENABLED feature flag is true
 * 
 * Phase 1: Infers mode and adds context to existing generation
 * Phase 2: Adds carousel-story generation path
 */
export async function handleCreativeDirectorMode(
  requestBody: any,
  supabase: ReturnType<typeof createClient>,
  LOVABLE_API_KEY: string,
  userId: string
): Promise<{
  creativeMode: CreativeModeInference;
  modePromptContext: string;
  logoCarouselSlides: number[];
}> {
  const {
    contentType = "image",
    mediaSource = "ai-generated",
    userSelectedMedia = [],
  } = requestBody;

  // Infer the creative mode
  const hasUserMedia = userSelectedMedia && userSelectedMedia.length > 0;
  const creativeMode = inferCreativeMode(contentType, mediaSource, hasUserMedia);
  
  console.log("[Creative Director] Mode inferred:", {
    mode: creativeMode.mode,
    reason: creativeMode.reason,
    contentType,
    mediaSource,
    hasUserMedia
  });

  // Get logo carousel slides from user's brand settings
  let logoCarouselSlides = [1, 5]; // default
  try {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('brand_colors')
      .eq('user_id', userId)
      .single();
    
    if (!error && profile && (profile as any).brand_colors) {
      logoCarouselSlides = getLogoCarouselSlides((profile as any).brand_colors);
    }
  } catch (err) {
    console.log("[Creative Director] Could not load brand settings, using defaults");
  }

  // Build mode-specific prompt context
  const modePromptContext = buildModePromptContext(creativeMode);

  return {
    creativeMode,
    modePromptContext,
    logoCarouselSlides,
  };
}
