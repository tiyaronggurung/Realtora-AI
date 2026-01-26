// Creative Director Mode Types
// Phase 1: Mode inference and branching

/**
 * Creative Mode determines HOW content is generated:
 * - ai-originals: Generate 5 different images (no user media)
 * - style-my-media: Same user image, 5 different design treatments
 * - carousel-story: 5 slides with narrative roles
 */
export type CreativeMode = 
  | "ai-originals"      // No user media → generate 5 different images
  | "style-my-media"    // User media from My Library → same image, 5 design treatments
  | "carousel-story";   // Always 5 slides with narrative roles

/**
 * Configuration for each creative mode
 */
export interface CreativeModeConfig {
  mode: CreativeMode;
  preserveOriginalImage: boolean;  // true for style-my-media
  slideCount?: number;              // 5 for carousel
  generateVariations: number;       // 5 options
}

/**
 * Media source options from the UI
 */
export type MediaSourceType = "ai-generated" | "ai-select" | "library";

/**
 * Carousel slide role definitions (for carousel-story mode)
 */
export type SlideRole = 
  | "hook"      // Slide 1: Stop the scroll, provoke curiosity
  | "context"   // Slide 2: Set the scene, establish relevance
  | "value"     // Slide 3: Core insight/benefit
  | "proof"     // Slide 4: Social proof, data, testimonial
  | "cta";      // Slide 5: Clear call-to-action

/**
 * Carousel slide structure
 */
export interface CarouselSlide {
  position: 1 | 2 | 3 | 4 | 5;
  role: SlideRole;
  headline: string;        // Max 8 words
  subtext?: string;        // Max 20 words
  imagePrompt: string;     // For AI generation
  imageUrl?: string;       // Generated/selected image
}

/**
 * Mode inference result
 */
export interface CreativeModeInference {
  mode: CreativeMode;
  config: CreativeModeConfig;
  reason: string;  // Why this mode was selected
}

/**
 * Infer creative mode based on content type and media source
 * 
 * Rules:
 * - Carousel content type → carousel-story
 * - My Library with media → style-my-media (same image, different treatments)
 * - AI Generated or AI Picks → ai-originals (different images)
 */
export function inferCreativeMode(
  contentType: string,
  mediaSource: MediaSourceType,
  hasUserMedia: boolean
): CreativeModeInference {
  // Rule 1: Carousel always uses carousel-story mode
  if (contentType === "carousel") {
    return {
      mode: "carousel-story",
      config: {
        mode: "carousel-story",
        preserveOriginalImage: false,
        slideCount: 5,
        generateVariations: 5,
      },
      reason: "Carousel content type selected - using 5-slide story structure"
    };
  }
  
  // Rule 2: My Library with actual media = style-my-media
  // User's own photos should be preserved and styled, not replaced
  if (mediaSource === "library" && hasUserMedia) {
    return {
      mode: "style-my-media",
      config: {
        mode: "style-my-media",
        preserveOriginalImage: true,
        generateVariations: 5,
      },
      reason: "User selected My Library - preserving original image with 5 style treatments"
    };
  }
  
  // Rule 3: AI Generated or AI Picks = ai-originals
  // Generate 5 different images with different concepts
  return {
    mode: "ai-originals",
    config: {
      mode: "ai-originals",
      preserveOriginalImage: false,
      generateVariations: 5,
    },
    reason: mediaSource === "ai-generated" 
      ? "AI Generated selected - creating 5 unique image concepts"
      : "AI Picks selected - generating 5 original images with template inspiration"
  };
}

/**
 * Get mode display name for UI
 */
export function getCreativeModeDisplayName(mode: CreativeMode): string {
  switch (mode) {
    case "ai-originals":
      return "AI Originals";
    case "style-my-media":
      return "Style My Media";
    case "carousel-story":
      return "Carousel Story";
  }
}

/**
 * Get mode description for UI
 */
export function getCreativeModeDescription(mode: CreativeMode): string {
  switch (mode) {
    case "ai-originals":
      return "5 unique AI-generated images with different visual concepts";
    case "style-my-media":
      return "Your photo with 5 professional design treatments";
    case "carousel-story":
      return "5-slide story: Hook → Context → Value → Proof → CTA";
  }
}
