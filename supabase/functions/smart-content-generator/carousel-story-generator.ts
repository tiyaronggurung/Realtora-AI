// Carousel Story Generator - Phase 2
// Generates 5-slide story carousels with defined narrative roles:
// Hook → Context → Value → Proof → CTA
// Maintains visual consistency and enforces text limits

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

/**
 * Slide role definitions with text limits and purposes
 */
export const STORY_ROLES = {
  hook: {
    position: 1,
    purpose: "Stop the scroll with intrigue or bold statement",
    textLimit: { headline: 8, subtext: 0 }, // No subtext on hook
    slideType: "cover", // Map to existing schema
    defaultHeadline: "Stop. Read This.",
    defaultSubheadline: "",
  },
  context: {
    position: 2,
    purpose: "Establish relevance and set the scene",
    textLimit: { headline: 6, subtext: 15 },
    slideType: "feature",
    defaultHeadline: "Here's the deal...",
    defaultSubheadline: "What you need to know about this",
  },
  value: {
    position: 3,
    purpose: "Deliver the core insight or benefit",
    textLimit: { headline: 6, subtext: 20 },
    slideType: "stats",
    defaultHeadline: "The big picture",
    defaultSubheadline: "Why this matters to you right now",
  },
  proof: {
    position: 4,
    purpose: "Build credibility with evidence",
    textLimit: { headline: 5, subtext: 15 },
    slideType: "testimonial",
    defaultHeadline: "See for yourself",
    defaultSubheadline: "Real results from real clients",
  },
  cta: {
    position: 5,
    purpose: "Drive action with clear next step",
    textLimit: { headline: 5, subtext: 10 },
    slideType: "cta",
    defaultHeadline: "Let's talk",
    defaultSubheadline: "DM me for details",
  },
} as const;

export type StoryRole = keyof typeof STORY_ROLES;

/**
 * Story slide structure (maps to existing carouselSlides schema)
 */
export interface StorySlide {
  id: number;
  slideType: string; // Matches existing schema
  storyRole: StoryRole; // New field for story context
  headline: string;
  subheadline: string;
  imageUrl?: string;
  imagePrompt?: string;
}

/**
 * Visual consistency config for carousel
 */
export interface VisualConsistency {
  palette: string[];
  fontFamily: string;
  layoutStyle: string;
  mood: string;
}

/**
 * Agent info for CTA slide
 */
export interface AgentInfo {
  displayName: string | null;
  phone?: string;
  email?: string;
  primaryCity?: string;
}

/**
 * Truncate text to word limit
 */
function truncateToWords(text: string, maxWords: number): string {
  if (!text) return "";
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(" ") + "...";
}

/**
 * Enforce text limits on slide content
 */
function enforceTextLimits(
  headline: string,
  subtext: string,
  role: StoryRole
): { headline: string; subheadline: string } {
  const limits = STORY_ROLES[role].textLimit;
  return {
    headline: truncateToWords(headline, limits.headline),
    subheadline: limits.subtext > 0 ? truncateToWords(subtext, limits.subtext) : "",
  };
}

/**
 * Build CTA slide with agent info
 */
function buildCtaSlide(
  agentInfo: AgentInfo | null,
  generatedHeadline?: string
): { headline: string; subheadline: string } {
  const defaultCta = STORY_ROLES.cta;
  
  let headline = generatedHeadline || defaultCta.defaultHeadline;
  let subheadline: string = defaultCta.defaultSubheadline;
  
  // Include agent name in CTA if available
  if (agentInfo?.displayName) {
    subheadline = "DM " + agentInfo.displayName;
    if (agentInfo.primaryCity) {
      subheadline = subheadline + " • " + agentInfo.primaryCity;
    }
  }
  
  // Enforce limits on the final content
  const limits = STORY_ROLES.cta.textLimit;
  return {
    headline: truncateToWords(headline, limits.headline),
    subheadline: truncateToWords(subheadline, limits.subtext),
  };
}

/**
 * Build the carousel story prompt for AI generation
 */
export function buildCarouselStoryPrompt(
  topic: string,
  visualConsistency: VisualConsistency,
  agentInfo: AgentInfo | null
): string {
  const roleDescriptions = Object.entries(STORY_ROLES)
    .map(([role, config]) => 
      `Slide ${config.position} (${role.toUpperCase()}): ${config.purpose}
       - Headline: max ${config.textLimit.headline} words
       - Subtext: ${config.textLimit.subtext > 0 ? `max ${config.textLimit.subtext} words` : "NONE - no subtext"}`
    )
    .join("\n\n");

  return `Generate a 5-slide Instagram carousel story about: "${topic}"

=== SLIDE ROLES (MUST FOLLOW EXACTLY) ===
${roleDescriptions}

=== VISUAL CONSISTENCY (SAME ACROSS ALL SLIDES) ===
- Color palette: ${visualConsistency.palette.join(", ")}
- Font style: ${visualConsistency.fontFamily}
- Layout approach: ${visualConsistency.layoutStyle}
- Mood: ${visualConsistency.mood}

=== CTA SLIDE (SLIDE 5) REQUIREMENTS ===
${agentInfo?.displayName ? `Agent name: ${agentInfo.displayName}` : "Use generic CTA"}
${agentInfo?.primaryCity ? `Market: ${agentInfo.primaryCity}` : ""}
The CTA must include the agent's name and contact invitation.

=== CRITICAL RULES ===
1. Each slide MUST have a different headline - NO repetition
2. Headlines must be punchy and fit word limits
3. Maintain narrative flow: Hook → Context → Value → Proof → CTA
4. Each image should be visually cohesive (same style/palette)
5. Text overlay must be readable with clear contrast`;
}

/**
 * Process AI-generated slides into story format
 * Maps to existing carouselSlides schema while adding storyRole
 */
export function processStorySlides(
  aiSlides: any[] | undefined,
  agentInfo: AgentInfo | null,
  slideImages?: (string | null)[],
  userMediaUrls?: string[]
): StorySlide[] {
  const roles: StoryRole[] = ["hook", "context", "value", "proof", "cta"];
  
  return roles.map((role, index) => {
    const config = STORY_ROLES[role];
    const aiSlide = aiSlides?.[index];
    
    // Get headline and subheadline from AI or defaults
    let headline = aiSlide?.headline || config.defaultHeadline;
    let subheadline = aiSlide?.subheadline || config.defaultSubheadline;
    
    // Special handling for CTA slide - always include agent info
    if (role === "cta") {
      const ctaContent = buildCtaSlide(agentInfo, headline);
      headline = ctaContent.headline;
      subheadline = ctaContent.subheadline;
    } else {
      // Enforce text limits for other slides
      const enforced = enforceTextLimits(headline, subheadline, role);
      headline = enforced.headline;
      subheadline = enforced.subheadline;
    }
    
    // Determine image URL
    // Priority: 1) AI-generated slide image, 2) User media (reused across slides)
    let imageUrl: string | undefined;
    if (slideImages?.[index]) {
      imageUrl = slideImages[index] ?? undefined;
    } else if (userMediaUrls && userMediaUrls.length > 0) {
      // Reuse user's single image across all slides (or distribute if multiple)
      imageUrl = userMediaUrls[index % userMediaUrls.length];
    }
    
    return {
      id: index + 1,
      slideType: config.slideType, // Maps to existing schema
      storyRole: role, // New field for story context
      headline,
      subheadline,
      imageUrl,
      imagePrompt: aiSlide?.imagePrompt || "",
    };
  });
}

/**
 * Generate visual consistency config from brand profile
 */
export function deriveVisualConsistency(
  brandProfile: any | null,
  imageStyle?: string
): VisualConsistency {
  // Extract brand colors or use defaults
  let palette = ["#1a5f5f", "#f5f0e6", "#ffffff"]; // Default teal/cream/white
  
  if (brandProfile?.brand_colors) {
    const bc = brandProfile.brand_colors;
    palette = [
      bc.primary || palette[0],
      bc.accent || palette[1],
      bc.background || palette[2],
    ];
  }
  
  // Map image style to font family
  const fontMap: Record<string, string> = {
    luxury: "Playfair Display, serif",
    modern: "Inter, sans-serif",
    bold: "Oswald, sans-serif",
    friendly: "Poppins, sans-serif",
    clean: "DM Sans, sans-serif",
  };
  
  // Map image style to layout
  const layoutMap: Record<string, string> = {
    luxury: "centered elegant with generous whitespace",
    modern: "asymmetric with bold blocks",
    bold: "full-bleed with large text",
    friendly: "soft corners with warm overlays",
    clean: "minimal grid with subtle accents",
  };
  
  // Map image style to mood
  const moodMap: Record<string, string> = {
    luxury: "sophisticated, timeless, exclusive",
    modern: "fresh, professional, contemporary",
    bold: "confident, energetic, impactful",
    friendly: "warm, approachable, trustworthy",
    clean: "crisp, organized, polished",
  };
  
  const style = imageStyle || "modern";
  
  return {
    palette,
    fontFamily: fontMap[style] || fontMap.modern,
    layoutStyle: layoutMap[style] || layoutMap.modern,
    mood: moodMap[style] || moodMap.modern,
  };
}

/**
 * Fetch agent info for CTA slide
 */
export async function fetchAgentInfo(
  supabase: any,
  userId: string
): Promise<AgentInfo | null> {
  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("display_name, primary_city")
      .eq("user_id", userId)
      .single();
    
    if (error || !profile) {
      return null;
    }
    
    return {
      displayName: profile.display_name || null,
      primaryCity: profile.primary_city || undefined,
    };
  } catch (err) {
    console.error("[Carousel Story] Failed to fetch agent info:", err);
    return null;
  }
}

/**
 * Main carousel story generation handler
 * Called when CAROUSEL_STORY_ENABLED=true and contentType=carousel
 * 
 * Returns story-formatted slides that map to existing carouselSlides schema
 */
export async function generateCarouselStory(
  apiKey: string,
  topic: string,
  brandProfile: any | null,
  imageStyle: string | undefined,
  agentInfo: AgentInfo | null,
  slideImages?: (string | null)[],
  userMediaUrls?: string[]
): Promise<{
  slides: StorySlide[];
  visualConsistency: VisualConsistency;
  storyPromptUsed: string;
}> {
  // Derive visual consistency from brand profile
  const visualConsistency = deriveVisualConsistency(brandProfile, imageStyle);
  
  // Build the story prompt
  const storyPrompt = buildCarouselStoryPrompt(topic, visualConsistency, agentInfo);
  
  console.log("[Carousel Story] Generating 5-slide story for topic:", topic);
  
  try {
    // Call AI to generate story slides
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "user",
            content: storyPrompt
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_story_slides",
            description: "Generate exactly 5 carousel story slides with narrative roles",
            parameters: {
              type: "object",
              properties: {
                slides: {
                  type: "array",
                  minItems: 5,
                  maxItems: 5,
                  items: {
                    type: "object",
                    properties: {
                      role: { 
                        type: "string", 
                        enum: ["hook", "context", "value", "proof", "cta"],
                        description: "Story role for this slide"
                      },
                      headline: { 
                        type: "string", 
                        description: "Slide headline - max 8 words for hook, 5-6 for others" 
                      },
                      subheadline: { 
                        type: "string", 
                        description: "Slide subtext - empty for hook, max 10-20 words for others" 
                      },
                      imagePrompt: { 
                        type: "string", 
                        description: "AI image generation prompt for this slide" 
                      },
                    },
                    required: ["role", "headline", "imagePrompt"]
                  }
                }
              },
              required: ["slides"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_story_slides" } }
      }),
    });

    if (!response.ok) {
      console.error("[Carousel Story] AI generation failed:", response.status);
      // Return default slides on failure
      return {
        slides: processStorySlides(undefined, agentInfo, slideImages, userMediaUrls),
        visualConsistency,
        storyPromptUsed: storyPrompt,
      };
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    let aiSlides: any[] = [];
    if (toolCall) {
      try {
        const result = JSON.parse(toolCall.function.arguments);
        aiSlides = result.slides || [];
        console.log("[Carousel Story] AI generated", aiSlides.length, "slides");
      } catch (e) {
        console.error("[Carousel Story] Parse error:", e);
      }
    }

    // Process AI slides into story format with enforced limits
    const slides = processStorySlides(aiSlides, agentInfo, slideImages, userMediaUrls);
    
    console.log("[Carousel Story] Final slides:", slides.map(s => ({
      role: s.storyRole,
      headline: s.headline,
      headlineWords: s.headline.split(/\s+/).length,
    })));

    return {
      slides,
      visualConsistency,
      storyPromptUsed: storyPrompt,
    };
  } catch (error) {
    console.error("[Carousel Story] Generation error:", error);
    // Return default slides on error
    return {
      slides: processStorySlides(undefined, agentInfo, slideImages, userMediaUrls),
      visualConsistency,
      storyPromptUsed: storyPrompt,
    };
  }
}

/**
 * Convert story slides to existing carouselSlides schema
 * This ensures backward compatibility - the response matches existing schema exactly
 */
export function storyToCarouselSchema(
  storySlides: StorySlide[]
): Array<{
  id: number;
  slideType: string;
  headline: string;
  subheadline: string;
  imageUrl?: string;
  imagePrompt?: string;
}> {
  // Map to existing schema, dropping storyRole (internal use only)
  return storySlides.map(slide => ({
    id: slide.id,
    slideType: slide.slideType,
    headline: slide.headline,
    subheadline: slide.subheadline,
    imageUrl: slide.imageUrl,
    imagePrompt: slide.imagePrompt,
  }));
}
