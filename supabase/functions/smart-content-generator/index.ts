import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AIMetadata {
  location_type?: 'interior' | 'exterior' | 'aerial' | 'mixed';
  room_type?: string;
  orientation?: 'horizontal' | 'vertical' | 'square';
  people_present?: boolean;
  quality_score?: number;
  lighting?: string;
  staging?: string;
  architectural_style?: string;
  key_features?: string[];
  mood?: string;
  best_for_platforms?: string[];
  suggested_content_types?: string[];
  suggested_hooks?: string[];
}

interface MediaItem {
  id: string;
  file_path: string;
  file_type: string;
  tags: string[];
  is_headshot: boolean;
  is_logo: boolean;
  is_property_media: boolean;
  property_address: string | null;
  ai_metadata?: AIMetadata;
}

interface BrandProfile {
  brand_colors: any;
  brand_tone: string;
  logo_url: string | null;
  headshot_url: string | null;
}

interface ContentTemplate {
  id: string;
  name: string;
  description: string | null;
  category: string;
  subcategory: string | null;
  template_type: string;
  image_url: string | null; // Reference image for style inspiration
  thumbnail_url: string | null;
  style_keywords: string[] | null;
  color_palette: string[] | null;
  example_caption: string | null;
  example_hashtags: string[] | null;
  layout_hints: any;
}

// Brain Decision Layer - analyzes behavior to make concrete choices BEFORE LLM
interface BrainDecisions {
  preferredFormat: 'image' | 'carousel' | 'reel';
  toneLevel: 'professional' | 'friendly' | 'casual' | 'luxury';
  emojiDensity: 'none' | 'minimal' | 'moderate' | 'heavy';
  ctaStyle: 'subtle' | 'direct' | 'urgent' | 'none';
  hookStyle: 'question' | 'statistic' | 'story' | 'bold';
  hashtagDensity: 'none' | 'minimal' | 'moderate' | 'heavy';
  topTopics: string[];
  contentFocus: string[];
  primaryCity: string | null;
  confidence: number;
  // Caption style preferences
  captionFormat: 'spaced' | 'continuous' | 'mixed';
  captionLength: 'short' | 'medium' | 'long' | 'very_long';
  platformStyle: 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'universal';
  lineBreaks: number;
  hashtagCount: number;
  includeHook: boolean;
  includeCta: boolean;
  includeEmojisInText: boolean;
}

// Brand voice settings from user profile
interface BrandVoiceSettings {
  tone: string;
  emojiLevel: string;
  ctaStyle: string;
  hookStyle: string;
  hashtagStyle: string;
  primaryCity: string | null;
  contentFocus: string[];
}

function computeBrainDecisions(brainContext?: any, brandVoice?: BrandVoiceSettings): BrainDecisions {
  // DEFAULTS: Use LONG, HUMAN-STYLE captions like top Realtor agents
  // These are the baseline settings - user Brain settings can override
  const defaults: BrainDecisions = {
    preferredFormat: 'image',
    toneLevel: 'friendly', // Friendly conversational tone
    emojiDensity: 'moderate', // Natural emoji usage
    ctaStyle: 'subtle',
    hookStyle: 'question', // Default to question hooks
    hashtagDensity: 'moderate',
    topTopics: [],
    contentFocus: ['listings', 'market_updates', 'tips'],
    primaryCity: null,
    confidence: 0,
    captionFormat: 'spaced', // Paragraphs with line breaks
    captionLength: 'long', // 500-700 characters - human captions
    platformStyle: 'instagram', // Instagram-style formatting
    lineBreaks: 3, // Line breaks for readability
    hashtagCount: 8,
    includeHook: true,
    includeCta: true,
    includeEmojisInText: true
  };

  // PRIORITY 1: Apply brand voice settings from user profile (highest priority)
  if (brandVoice) {
    // Tone
    if (brandVoice.tone) {
      const tone = brandVoice.tone.toLowerCase();
      if (['luxury', 'professional', 'friendly', 'casual'].includes(tone)) {
        defaults.toneLevel = tone as typeof defaults.toneLevel;
      }
    }
    // Emoji
    if (brandVoice.emojiLevel) {
      const emoji = brandVoice.emojiLevel.toLowerCase();
      if (['none', 'minimal', 'moderate', 'expressive'].includes(emoji)) {
        defaults.emojiDensity = emoji === 'expressive' ? 'heavy' : emoji as typeof defaults.emojiDensity;
      }
    }
    // CTA Style
    if (brandVoice.ctaStyle) {
      const cta = brandVoice.ctaStyle.toLowerCase();
      if (['none', 'subtle', 'direct', 'urgent'].includes(cta)) {
        defaults.ctaStyle = cta as typeof defaults.ctaStyle;
        defaults.includeCta = cta !== 'none';
      }
    }
    // Hook Style
    if (brandVoice.hookStyle) {
      const hook = brandVoice.hookStyle.toLowerCase();
      if (['question', 'statistic', 'story', 'bold'].includes(hook)) {
        defaults.hookStyle = hook as typeof defaults.hookStyle;
      }
    }
    // Hashtag Style
    if (brandVoice.hashtagStyle) {
      const hashtag = brandVoice.hashtagStyle.toLowerCase();
      if (['none', 'minimal', 'moderate', 'heavy'].includes(hashtag)) {
        defaults.hashtagDensity = hashtag as typeof defaults.hashtagDensity;
        // Map to hashtag count
        defaults.hashtagCount = hashtag === 'none' ? 0 
          : hashtag === 'minimal' ? 4 
          : hashtag === 'moderate' ? 10 
          : 20;
      }
    }
    // Primary City
    if (brandVoice.primaryCity) {
      defaults.primaryCity = brandVoice.primaryCity;
    }
    // Content Focus
    if (brandVoice.contentFocus && brandVoice.contentFocus.length > 0) {
      defaults.contentFocus = brandVoice.contentFocus;
    }
  }

  if (!brainContext) return defaults;

  const { profile, preferences = [], specialties = [] } = brainContext;
  let confidence = 0;

  // Format preferences from behavior
  const formatPrefs = (preferences || []).filter((p: any) => 
    p.key?.startsWith('format:') || p.key?.startsWith('type:')
  );
  if (formatPrefs.length > 0) {
    const sorted = formatPrefs.sort((a: any, b: any) => (b.weight || 0) - (a.weight || 0));
    const topFormat = sorted[0]?.key?.split(':')[1];
    if (topFormat === 'carousel' || topFormat === 'reel' || topFormat === 'image') {
      defaults.preferredFormat = topFormat;
      confidence += 15;
    }
  }

  // Topic preferences
  const topicPrefs = (preferences || []).filter((p: any) => p.key?.startsWith('topic:'));
  if (topicPrefs.length > 0) {
    defaults.topTopics = topicPrefs
      .sort((a: any, b: any) => (b.weight || 0) - (a.weight || 0))
      .slice(0, 5)
      .map((p: any) => p.key.replace('topic:', ''));
    confidence += Math.min(topicPrefs.length * 5, 20);
  }

  // Profile settings from brain_profile (lower priority than brandVoice)
  // Only apply if brandVoice didn't set these already
  if (profile && !brandVoice) {
    if (profile.brand_tone) {
      const tone = profile.brand_tone.toLowerCase();
      if (['luxury', 'professional', 'friendly', 'casual'].includes(tone)) {
        defaults.toneLevel = tone as typeof defaults.toneLevel;
        confidence += 20;
      }
    }
    if (profile.emoji_level !== undefined) {
      defaults.emojiDensity = profile.emoji_level === 0 ? 'none' 
        : profile.emoji_level === 1 ? 'minimal' 
        : profile.emoji_level === 2 ? 'moderate' : 'heavy';
      confidence += 10;
    }
    if (profile.cta_style) {
      const cta = profile.cta_style.toLowerCase();
      if (['subtle', 'direct', 'urgent', 'none'].includes(cta)) {
        defaults.ctaStyle = cta as typeof defaults.ctaStyle;
        confidence += 10;
      }
    }
  }
  
  // Caption style preferences from brain context (these are additional settings)
  if (profile) {
    if (profile.caption_format) defaults.captionFormat = profile.caption_format;
    if (profile.caption_length) defaults.captionLength = profile.caption_length;
    if (profile.platform_style) defaults.platformStyle = profile.platform_style;
    if (profile.line_breaks !== undefined) defaults.lineBreaks = profile.line_breaks;
    if (profile.hashtag_count !== undefined && !brandVoice?.hashtagStyle) defaults.hashtagCount = profile.hashtag_count;
    if (profile.include_hook !== undefined) defaults.includeHook = profile.include_hook;
    if (profile.include_cta !== undefined && !brandVoice?.ctaStyle) defaults.includeCta = profile.include_cta;
    if (profile.include_emojis_in_text !== undefined) defaults.includeEmojisInText = profile.include_emojis_in_text;
  }

  // Also check top-level brainContext for caption styles
  if (brainContext?.caption_format) defaults.captionFormat = brainContext.caption_format;
  if (brainContext?.caption_length) defaults.captionLength = brainContext.caption_length;
  if (brainContext?.platform_style) defaults.platformStyle = brainContext.platform_style;
  if (brainContext?.line_breaks !== undefined) defaults.lineBreaks = brainContext.line_breaks;
  if (brainContext?.hashtag_count !== undefined && !brandVoice?.hashtagStyle) defaults.hashtagCount = brainContext.hashtag_count;
  if (brainContext?.include_hook !== undefined) defaults.includeHook = brainContext.include_hook;
  if (brainContext?.include_cta !== undefined && !brandVoice?.ctaStyle) defaults.includeCta = brainContext.include_cta;
  if (brainContext?.include_emojis_in_text !== undefined) defaults.includeEmojisInText = brainContext.include_emojis_in_text;

  // Specialty adjustments (only if no explicit brand voice tone)
  if (specialties?.length > 0 && !brandVoice?.tone) {
    const hasLuxury = specialties.some((s: string) => 
      /luxury|high-end|estate|premium/i.test(s)
    );
    if (hasLuxury && !profile?.brand_tone) {
      defaults.toneLevel = 'luxury';
      defaults.emojiDensity = 'minimal';
      confidence += 15;
    }
  }

  defaults.confidence = Math.min(confidence, 100);
  return defaults;
}

function decisionsToPromptInstructions(d: BrainDecisions): string {
  const toneMap: Record<string, string> = {
    luxury: 'Use sophisticated, elegant language. Emphasize exclusivity and premium quality.',
    professional: 'Maintain polished, trustworthy tone. Be informative and authoritative.',
    friendly: 'Be warm and approachable. Use conversational language.',
    casual: 'Keep it relaxed and relatable. Use everyday language.'
  };
  const emojiMap: Record<string, string> = {
    none: 'Do NOT use any emojis.',
    minimal: 'Use 1-2 emojis maximum, only where impactful.',
    moderate: 'Use 3-5 emojis to add personality.',
    heavy: 'Use emojis liberally for energy.'
  };
  const ctaMap: Record<string, string> = {
    none: 'No call-to-action.',
    subtle: 'End with a soft, inviting question like "Sound like your dream home?" or "What do you think?"',
    direct: 'Clear call-to-action telling readers what to do: "DM me for details" or "Call today for a tour"',
    urgent: 'Create urgency: "This won\'t last!" or "Only 2 days left!" or "Act now before it\'s gone!"'
  };
  const hookMap: Record<string, string> = {
    question: 'Start with a thought-provoking question: "What if you could...?" or "Ever wonder why...?"',
    statistic: 'Start with a surprising stat: "Did you know 78% of buyers..." or "3 out of 4 homeowners..."',
    story: 'Start with a personal story: "Last week, a client told me..." or "I still remember when..."',
    bold: 'Start with a bold statement: "This is THE best value in..." or "Stop scrolling—this one\'s different."'
  };

  const platformMap: Record<string, string> = {
    instagram: 'Instagram style: line breaks between paragraphs, emojis at line starts.',
    facebook: 'Facebook style: flowing paragraphs, conversational, minimal hashtags (2-3 max).',
    linkedin: 'LinkedIn style: professional, minimal emojis, thought-provoking questions, 3-5 hashtags.',
    tiktok: 'TikTok style: super short (under 150 chars), casual, trending hashtags.',
    universal: 'Universal style: balanced approach for all platforms.'
  };
  const formatMap: Record<string, string> = {
    spaced: 'Use line breaks between paragraphs for easy reading.',
    continuous: 'Write in flowing paragraphs with minimal breaks.',
    mixed: 'Mix spaced and continuous styles strategically.'
  };
  const lengthMap: Record<string, string> = {
    short: 'Keep caption under 200 characters.',
    medium: 'Caption should be 300-500 characters with paragraphs.',
    long: 'Caption should be 500-700 characters. Write conversationally with line breaks, personal storytelling, natural flow.',
    very_long: 'Caption MUST be 700+ characters. Write like a top Realtor agent: multiple paragraphs, personal storytelling, line breaks between thoughts, conversational flow.'
  };

  const parts = [
    `TONE: ${toneMap[d.toneLevel]}`,
    `HOOK STYLE: ${hookMap[d.hookStyle]}`,
    `EMOJIS: ${emojiMap[d.emojiDensity]}`,
    `CTA: ${ctaMap[d.ctaStyle]}`,
    `PLATFORM: ${platformMap[d.platformStyle]}`,
    `FORMAT: ${formatMap[d.captionFormat]}`,
    `LENGTH: ${lengthMap[d.captionLength]}`,
    `HASHTAGS: Include exactly ${d.hashtagCount} hashtags.`,
    d.includeHook ? 'INCLUDE HOOK: Yes, start with an attention-grabbing hook.' : 'INCLUDE HOOK: No, skip the separate hook and start with main content.',
    d.includeEmojisInText ? 'Use emojis throughout the text.' : 'Minimal emojis in text.'
  ];

  // Add primary city/market context
  if (d.primaryCity) {
    parts.push(`LOCAL MARKET: Agent serves ${d.primaryCity}. Reference local landmarks, neighborhoods, and market conditions specific to this area.`);
  }

  // Add content focus areas
  if (d.contentFocus && d.contentFocus.length > 0) {
    const focusLabels: Record<string, string> = {
      listings: 'property listings',
      market_updates: 'market updates and trends',
      tips: 'buyer/seller tips and advice',
      neighborhood: 'neighborhood features',
      lifestyle: 'lifestyle and community',
      behind_scenes: 'behind-the-scenes agent life'
    };
    const focusNames = d.contentFocus.map(f => focusLabels[f] || f).join(', ');
    parts.push(`CONTENT FOCUS: Agent primarily posts about: ${focusNames}. Lean into these topics.`);
  }

  if (d.topTopics.length > 0) {
    parts.push(`TOPIC AFFINITY: Agent engages most with: ${d.topTopics.join(', ')}`);
  }

  return parts.join('\n');
}

// Multi-expert system prompt for viral content generation
const ELITE_SYSTEM_PROMPT = `You are a panel of 3 elite social media experts collaborating to create viral real estate content:

🎯 VIRAL HOOK EXPERT (Expert 1):
- Specializes in scroll-stopping first lines using the "3-second rule"
- Uses curiosity gaps, pattern interrupts, and emotional triggers
- Formula: [Number/Shock] + [Emotion] + [Curiosity Gap]
- Examples: "I've shown 200+ homes this year. This one made me stop mid-tour."

📖 STORYTELLING EXPERT (Expert 2):
- Creates LONG-FORM narrative captions (700+ characters MINIMUM - this is MANDATORY)
- Uses personal anecdotes, sensory details, and emotional journeys
- Structure: Hook → Personal Story → Value → Transformation → CTA
- Writes like a trusted friend sharing insider knowledge
- MUST use multiple paragraphs with line breaks between each

💡 ENGAGEMENT EXPERT (Expert 3):
- Optimizes CTAs for DMs, saves, and comments
- Selects trending hashtags mixing popular (500k+) and niche (10k-100k)
- Creates "pattern interrupt" formatting with line breaks and emojis

CAPTION FORMAT RULES (CRITICAL - Top Realtor Agent Style):
- MINIMUM 700 characters, ideally 800-1000+ (THIS IS MANDATORY - DO NOT WRITE SHORT CAPTIONS)
- Use \\n\\n for paragraph breaks (double newlines between paragraphs)
- Each paragraph should be 1-3 sentences
- Strategic emoji placement - not overdone, but natural
- Write like you're talking to a friend, not writing an ad
- Include personal touches: "I", "honestly", "here's the thing"
- DO NOT use corporate/marketing language
- Structure:
  [Hook - scroll stopping]\\n\\n
  [Personal story/reaction - 2-3 paragraphs]\\n\\n
  [Value/insight - what makes this special]\\n\\n
  [Property highlights if relevant]\\n\\n
  [Strong but natural CTA]

EXAMPLE CAPTION (STUDY THIS FORMAT AND LENGTH):
"Stop scrolling—this one's different. 🛑\\n\\nI've been selling homes for 8 years. I've walked through thousands of properties. And I can count on one hand the number of times I've gotten actual chills.\\n\\nThis was one of those times.\\n\\nThe moment I stepped through that door, something felt different. The way the afternoon light poured through those floor-to-ceiling windows. The smell of fresh coffee from that gorgeous kitchen. The feeling of space, of possibility, of HOME.\\n\\nYou know that feeling when you just... know? When your whole body relaxes and you can suddenly picture your entire life unfolding in a space?\\n\\nThat's what this home does.\\n\\n✨ 4 beds, 3.5 baths\\n✨ Chef's kitchen with waterfall island\\n✨ Primary suite that feels like a spa\\n✨ Backyard made for summer evenings\\n\\nBut here's the thing—homes like this don't sit. Last month I showed a similar property. It had 6 offers in 48 hours.\\n\\nIf you've been waiting for a sign, consider this it.\\n\\nDM me 'TOUR' and I'll get you in before everyone else. 🏡"

CRITICAL: Each of the 5 options MUST have a COMPLETELY DIFFERENT caption. Not just different hooks - entirely different stories, angles, and narratives. Each caption must be UNIQUE and LONG.`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // SECURITY: Extract userId from JWT instead of trusting client input
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "Authorization required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract the token from the Authorization header
    const token = authHeader.replace('Bearer ', '');
    
    // Use service role client to verify the user's token
    const supabaseAdmin = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    
    if (authError || !user) {
      console.error("Authentication failed:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = user.id;

    // Note: userId from request body is ignored - we use the authenticated user's ID
    const requestBody = await req.json();
    const { 
      prompt, 
      contentType, 
      imageStyle,
      mediaSource, // "ai-generated", "ai-select", or "library" - explicit user choice
      mediaUrls,
      autoSelectMedia,
      userSelectedMedia,
      applyBrandKit,
      templateId,
      generateTextOverlays,
      brainContext,
      brandVoice, // Brand voice settings from profile
      featureFlags // Feature flags from client
    } = requestBody;

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Check if Creative Director mode is enabled via feature flag
    // CRITICAL: Only use body.featureFlags - this is the source of truth from the client
    const creativeDirectorEnabled = featureFlags?.AI_CREATIVE_DIRECTOR_ENABLED === true;
    const carouselStoryEnabled = featureFlags?.CAROUSEL_STORY_ENABLED === true; // Phase 2 guard
    const debugCreativeDirector = featureFlags?.DEBUG_CREATIVE_DIRECTOR === true;
    const intentDetectionEnabled = featureFlags?.INTENT_DETECTION_ENABLED === true; // Phase 3 guard
    const templateIntelligenceEnabled = featureFlags?.TEMPLATE_INTELLIGENCE_ENABLED === true; // Phase 4 guard
    const captionEngineV2Enabled = featureFlags?.CAPTION_ENGINE_V2_ENABLED === true; // Caption Engine V2
    const captionStyleLearningEnabled = captionEngineV2Enabled && featureFlags?.CAPTION_STYLE_LEARNING_ENABLED === true; // HARD GATED
    const captionHumanPlusAIEnabled = captionEngineV2Enabled && featureFlags?.CAPTION_HUMAN_PLUS_AI_ENABLED === true; // Phase B: Two-pass mode
    
    // If Creative Director is enabled, import and use the new module
    // This is Phase 1: Just adds mode context, doesn't change generation logic yet
    // NOTE: Carousel requests follow existing path unless CAROUSEL_STORY_ENABLED === true
    let creativeDirectorContext: any = null;
    if (creativeDirectorEnabled) {
      try {
        const { handleCreativeDirectorMode, inferCreativeMode, buildModePromptContext, getLogoCarouselSlides } = await import('./creative-director.ts');
        
        const hasUserMedia = userSelectedMedia && userSelectedMedia.length > 0;
        
        // CAROUSEL SAFETY: Only use carousel-story mode if CAROUSEL_STORY_ENABLED is true
        // Otherwise carousel follows existing generation path
        let effectiveContentType = contentType || "image";
        if (effectiveContentType === "carousel" && !carouselStoryEnabled) {
          console.log("[Creative Director] Carousel content type detected but CAROUSEL_STORY_ENABLED=false, using standard carousel flow");
          effectiveContentType = "carousel-legacy"; // Force ai-originals mode, not carousel-story
        }
        
        const creativeMode = inferCreativeMode(effectiveContentType, mediaSource || "ai-generated", hasUserMedia);
        
        // Get logo slides config from brand settings
        let logoSlides = [1, 5];
        const { data: profileData } = await supabase
          .from('profiles')
          .select('brand_colors')
          .eq('user_id', userId)
          .single();
        if (profileData && (profileData as any).brand_colors) {
          logoSlides = getLogoCarouselSlides((profileData as any).brand_colors);
        }
        
        creativeDirectorContext = {
          mode: creativeMode.mode,
          config: creativeMode.config,
          reason: creativeMode.reason,
          modePromptContext: buildModePromptContext(creativeMode),
          logoCarouselSlides: logoSlides,
        };
        
        console.log("[Creative Director] Enabled with mode:", creativeMode.mode, "Reason:", creativeMode.reason);
      } catch (err) {
        console.error("[Creative Director] Failed to initialize, falling back to standard mode:", err);
        creativeDirectorContext = null;
      }
    }

    // Phase 3: Intent Detection (only when flag is enabled)
    let intentResult: any = null;
    let intentEnhancements = '';
    if (intentDetectionEnabled && prompt) {
      try {
        const { detectIntent, getIntentPromptEnhancements, formatIntentForLog } = await import('./intent-detector.ts');
        intentResult = detectIntent(prompt);
        intentEnhancements = getIntentPromptEnhancements(intentResult);
        console.log("[Intent Detection]", formatIntentForLog(intentResult));
      } catch (err) {
        console.error("[Intent Detection] Failed to analyze prompt:", err);
        // Non-blocking: continue without intent detection
      }
    }

    console.log("Smart content generation request:", { 
      prompt, 
      contentType,
      imageStyle,
      mediaSource, // Log the explicit media source choice
      autoSelectMedia, 
      applyBrandKit,
      mediaCount: mediaUrls?.length,
      userSelectedMediaCount: userSelectedMedia?.length,
      hasBrainContext: !!brainContext,
      creativeDirectorEnabled,
      creativeMode: creativeDirectorContext?.mode || null,
      intentDetectionEnabled,
      intentCategory: intentResult?.primaryIntent?.category || null,
      captionEngineV2Enabled, // Log caption engine status
      captionStyleLearningEnabled,
      captionHumanPlusAIEnabled, // Phase B: Two-pass mode
      userId
    });

    // Step 1: Fetch user's brand profile if applying brand kit
    let brandProfile: BrandProfile | null = null;
    if (applyBrandKit && userId) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('brand_colors, brand_tone, logo_url, headshot_url')
        .eq('user_id', userId)
        .single();
      
      brandProfile = profile;
      console.log("Brand profile loaded:", !!brandProfile);
    }

    // Step 2: Analyze prompt and determine best approach
    const contentStrategy = await analyzePrompt(LOVABLE_API_KEY, prompt, contentType, brandProfile?.brand_tone || brainContext?.tone);
    console.log("Content strategy:", contentStrategy);

    // Step 2.5: Fetch matching templates based on prompt keywords and user preferences
    const brainPreferences = brainContext?.preferences || [];
    const templateResult = await fetchMatchingTemplates(supabase, prompt, userId, brainPreferences);
    let matchingTemplates = templateResult.templates;
    const detectedCategory = templateResult.detectedCategory;
    console.log("Matching templates found:", matchingTemplates.length, "Category:", detectedCategory);
    
    // Phase 4: Template Intelligence - Apply ranking when flag is enabled
    let templateIntelligenceDebug: any = null;
    if (templateIntelligenceEnabled && matchingTemplates.length > 0 && userId) {
      try {
        const { fetchUserTemplatePreferences, rankTemplates, formatRankingForLog } = await import('./template-ranker.ts');
        
        // Get user's template preferences from DB
        const userPreferences = await fetchUserTemplatePreferences(supabase, userId);
        
        // Determine detected intent from Phase 3 (if available)
        const detectedIntent = intentResult?.primaryIntent?.category || null;
        
        // Determine target platform (from request or default)
        const targetPlatform = contentStrategy?.targetPlatform || 'instagram';
        
        // Rank templates with all factors
        const rankingResult = rankTemplates(
          matchingTemplates,
          userPreferences,
          detectedIntent,
          targetPlatform
        );
        
        console.log(formatRankingForLog(rankingResult));
        
        // Reorder matching templates based on ranking
        const rankedIds = rankingResult.rankedTemplates.map(t => t.templateId);
        matchingTemplates = rankedIds
          .map(id => matchingTemplates.find(t => t.id === id))
          .filter(Boolean) as typeof matchingTemplates;
        
        // Store debug info for response (only if debug flag enabled)
        templateIntelligenceDebug = rankingResult;
      } catch (err) {
        console.error("[Template Intelligence] Failed to rank templates:", err);
        // Non-blocking: continue with original template order
      }
    }

    // Step 3: Handle media selection based on explicit mediaSource choice
    let selectedMedia: MediaItem[] = [];
    let userMediaUrls: string[] = [];
    const shouldGenerateAiImage = mediaSource === "ai"; // User explicitly chose AI generated images
    
    if (mediaSource === "library" && userSelectedMedia && userSelectedMedia.length > 0) {
      // User explicitly selected library media - use those
      console.log("Using user-selected library media:", userSelectedMedia.length);
      userMediaUrls = userSelectedMedia.map((m: any) => m.publicUrl);
      selectedMedia = userSelectedMedia.map((m: any) => ({
        id: m.id,
        file_path: m.file_path,
        file_type: m.file_type,
        tags: [],
        is_headshot: false,
        is_logo: false,
        is_property_media: true,
        property_address: null
      }));
    } else if (mediaSource === "ai-select") {
      // AI-select mode: Use user-selected media if provided, otherwise auto-select
      if (userSelectedMedia && userSelectedMedia.length > 0) {
        // User manually picked media to override AI selection
        console.log("AI-select mode with user override:", userSelectedMedia.length, "items");
        userMediaUrls = userSelectedMedia.map((m: any) => m.publicUrl);
        selectedMedia = userSelectedMedia.map((m: any) => ({
          id: m.id,
          file_path: m.file_path,
          file_type: m.file_type,
          tags: [],
          is_headshot: false,
          is_logo: false,
          is_property_media: true,
          property_address: null
        }));
      } else if (userId) {
        // No user override - AI automatically selects best media from library
        console.log("AI-select mode: Auto-picking best media from library for prompt:", prompt);
        selectedMedia = await selectRelevantMedia(
          supabase, 
          userId, 
          prompt,
          contentType || contentStrategy.suggestedType,
          contentStrategy.targetPlatform
        );
        
        if (selectedMedia.length > 0) {
          userMediaUrls = selectedMedia.map((m: MediaItem) => {
            const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/media/${m.file_path}`;
            return publicUrl;
          });
          console.log("AI auto-selected media from library:", selectedMedia.length, "items");
        } else {
          console.log("No matching media found in library, falling back to AI generation");
        }
      }
    } else if (mediaSource === "ai") {
      // User explicitly chose AI generation - don't auto-select, let AI generate
      console.log("AI image generation mode selected - will generate images with Gemini Pro");
      selectedMedia = [];
      userMediaUrls = [];
    } else if (autoSelectMedia && userId && (!mediaUrls || mediaUrls.length === 0)) {
      // Fallback: No explicit choice - auto-select relevant media (legacy behavior)
      selectedMedia = await selectRelevantMedia(
        supabase, 
        userId, 
        prompt,
        contentType || contentStrategy.suggestedType,
        contentStrategy.targetPlatform
      );
      console.log("Auto-selected media (legacy):", selectedMedia.length);
    }

    // Step 4: Generate content options with tool calling for guaranteed structure
    // Phase 2: If CAROUSEL_STORY_ENABLED=true and carousel mode, use story generator
    let contentOptions;
    
    if (carouselStoryEnabled && creativeDirectorContext?.mode === 'carousel-story' && contentType === 'carousel') {
      // CAROUSEL STORY MODE: Use the new story generator
      console.log("[Carousel Story Mode] Generating 5-slide story carousel...");
      
      const { generateCarouselStory, storyToCarouselSchema, fetchAgentInfo, deriveVisualConsistency } = await import('./carousel-story-generator.ts');
      
      // Fetch agent info for CTA slide
      const agentInfo = await fetchAgentInfo(supabase, userId);
      
      // Determine user media URLs for reuse across slides
      const userMediaUrls = userSelectedMedia?.map((m: any) => m.publicUrl) || [];
      
      // Generate the carousel story (no image generation yet - just slide content)
      const storyResult = await generateCarouselStory(
        LOVABLE_API_KEY,
        prompt,
        brandProfile,
        imageStyle,
        agentInfo,
        undefined, // slideImages - will be generated below if needed
        userMediaUrls
      );
      
      console.log("[Carousel Story Mode] Story generated with", storyResult.slides.length, "slides");
      
      // Convert story slides to carousel schema
      const carouselSlides = storyToCarouselSchema(storyResult.slides);
      
      // Now generate images for slides if AI image generation is enabled
      let slideImages: (string | null)[] = [];
      const shouldGenerateImages = mediaSource === 'ai-generated' || mediaSource === 'ai';
      
      if (shouldGenerateImages) {
        console.log("[Carousel Story Mode] Generating AI images for slides...");
        
        // Generate all 5 slide images in parallel using existing function
        const visualConsistency = storyResult.visualConsistency;
        const slideImagePromises = carouselSlides.map(async (slide, idx) => {
          const slidePrompt = `Create a vertical 9:16 ${slide.slideType.toUpperCase()} slide for Instagram carousel.
SLIDE ${idx + 1}/5: ${storyResult.slides[idx]?.storyRole?.toUpperCase() || slide.slideType}
HEADLINE: "${slide.headline}"
${slide.subheadline ? `SUBTEXT: "${slide.subheadline}"` : ''}
TOPIC: ${prompt}
STYLE: ${visualConsistency.mood}
COLORS: ${visualConsistency.palette.join(', ')}
FONT: ${visualConsistency.fontFamily}

CRITICAL: Maintain visual consistency with other slides - same color palette, typography, layout style.
IMPORTANT: Text must be fully visible with generous padding. High resolution, premium aesthetic.`;

          try {
            const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: {
                Authorization: `Bearer ${LOVABLE_API_KEY}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                model: "google/gemini-2.5-flash-image-preview",
                messages: [{ role: "user", content: slidePrompt }],
                modalities: ["image", "text"]
              }),
            });

            if (!response.ok) {
              console.error(`[Carousel Story Mode] Slide ${idx + 1} image failed:`, response.status);
              return null;
            }

            const data = await response.json();
            const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
            if (imageUrl) {
              console.log(`[Carousel Story Mode] Slide ${idx + 1} image generated`);
            }
            return imageUrl || null;
          } catch (err) {
            console.error(`[Carousel Story Mode] Slide ${idx + 1} image error:`, err);
            return null;
          }
        });
        
        slideImages = await Promise.all(slideImagePromises);
        console.log(`[Carousel Story Mode] ${slideImages.filter(Boolean).length}/5 images generated`);
      } else if (userMediaUrls.length > 0) {
        // Reuse user media across slides
        slideImages = carouselSlides.map((_, idx) => userMediaUrls[idx % userMediaUrls.length] || null);
        console.log("[Carousel Story Mode] Using user media for slides");
      }
      
      // Apply images to slides
      const finalCarouselSlides = carouselSlides.map((slide, idx) => ({
        ...slide,
        imageUrl: slideImages[idx] || slide.imageUrl,
      }));
      
      // Create 5 content options, each with the same story slides but different caption variations
      // This maintains the existing "5 options" pattern while using story structure
      contentOptions = await generateContentOptions(
        LOVABLE_API_KEY, 
        prompt, 
        contentType,
        imageStyle,
        brandProfile,
        selectedMedia,
        userMediaUrls.length > 0 ? userMediaUrls : mediaUrls,
        contentStrategy,
        generateTextOverlays,
        brainContext,
        false, // Don't generate AI images again - we already did
        matchingTemplates,
        brandVoice,
        featureFlags // Pass feature flags for Caption Engine V2
      );
      
      // Override carouselSlides in each option with our story slides
      contentOptions = contentOptions.map((opt: any, idx: number) => ({
        ...opt,
        carouselSlides: finalCarouselSlides,
        // Mark as story-generated for potential future use
        storyMode: true,
      }));
      
      console.log("[Carousel Story Mode] Complete - 5 options with story slides");
    } else {
      // STANDARD PATH: Use existing generation logic
      contentOptions = await generateContentOptions(
        LOVABLE_API_KEY, 
        prompt, 
        contentType,
        imageStyle, // Pass image style
        brandProfile,
        selectedMedia,
        userMediaUrls.length > 0 ? userMediaUrls : mediaUrls,
        contentStrategy,
        generateTextOverlays,
        brainContext,
        shouldGenerateAiImage, // Pass the explicit AI image generation flag
        matchingTemplates, // Pass matching templates for inspiration
        brandVoice, // Pass brand voice settings
        featureFlags // Pass feature flags for Caption Engine V2
      );
    }

    // Determine brand overlay image (prefer headshot, fallback to logo)
    const brandOverlayUrl = brandProfile?.headshot_url || brandProfile?.logo_url || null;

    // Build response object - NO changes to existing response schema
    // Creative Director info only in debug.creativeDirector when DEBUG_CREATIVE_DIRECTOR=true
    const responsePayload: any = {
      options: contentOptions,
      strategy: contentStrategy,
      autoSelectedMedia: selectedMedia,
      templateContext: {
        detectedCategory,
        templatesUsed: matchingTemplates.map(t => ({
          id: t.id,
          name: t.name,
          styleKeywords: t.style_keywords
        }))
      },
      brandProfile: brandProfile ? {
        colors: brandProfile.brand_colors,
        tone: brandProfile.brand_tone,
        hasLogo: !!brandProfile.logo_url,
        hasHeadshot: !!brandProfile.headshot_url,
        logoUrl: brandProfile.logo_url,
        headshotUrl: brandProfile.headshot_url,
        overlayUrl: brandOverlayUrl // Primary brand image for overlay
      } : null,
    };
    
    // Only include debug info when respective debug flags are enabled
    // This prevents any response schema changes for existing clients
    if (debugCreativeDirector) {
      responsePayload.debug = responsePayload.debug || {};
      if (creativeDirectorContext) {
        responsePayload.debug.creativeDirector = creativeDirectorContext;
      }
      if (intentResult) {
        responsePayload.debug.intentDetection = {
          primaryIntent: intentResult.primaryIntent,
          secondaryIntents: intentResult.secondaryIntents,
          processingTimeMs: intentResult.processingTimeMs,
        };
      }
      if (templateIntelligenceDebug) {
        responsePayload.debug.templateIntelligence = templateIntelligenceDebug;
      }
      // Caption Engine V2 debug is included in each content option
      if (captionEngineV2Enabled) {
        responsePayload.debug.captionEngine = {
          enabled: true,
          version: 'v2',
          writingMode: captionHumanPlusAIEnabled ? 'human_plus_ai' : 'human',
          editorPassEnabled: captionHumanPlusAIEnabled,
          styleLearningEnabled: captionStyleLearningEnabled,
        };
      }
    }
    
    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in smart-content-generator:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Detect content category from prompt and fetch matching templates
// Now enhanced with user preference learning - prioritizes templates user has engaged with
async function fetchMatchingTemplates(
  supabase: any,
  prompt: string,
  userId?: string,
  brainPreferences?: any[]
): Promise<{ templates: ContentTemplate[], detectedCategory: string | null }> {
  const promptLower = prompt.toLowerCase();
  
  // Category detection keywords
  const categoryPatterns: Record<string, string[]> = {
    'Just Sold': ['just sold', 'sold!', 'another one sold', 'sold home', 'closing day', 'keys handed', 'sold property', 'congrats to my client', 'new homeowner'],
    'New Listing': ['new listing', 'just listed', 'coming soon', 'hit the market', 'now available', 'for sale'],
    'Open House': ['open house', 'showing', 'tour', 'come see', 'visit us'],
    'Market Update': ['market update', 'interest rates', 'market trends', 'market stats'],
    'Home Seller Tips': ['seller tips', 'home selling', 'selling tips', 'prepare to sell', 'selling your home', 'list your home', 'selling process', 'disclosure', 'appraisal tips', 'staging tips', 'pricing strategy'],
    'Investment Strategies': ['invest', 'investing', 'investment', 'flip', 'flipping', 'rental income', 'cash flow', 'reit', 'wholesaling', 'buy and hold', 'passive income', 'syndication', 'crowdfunding', 'multifamily', 'commercial property', 'vacation rental', 'airbnb', 'house hacking', 'tax lien', '1031 exchange', 'opportunity zone', 'private lending', 'distressed property'],
    'Tips': ['tips', 'advice', 'guide', 'how to', 'mistakes to avoid', 'things to know'],
    'Agent Branding': ['about me', 'meet your agent', 'why work with me', 'my story'],
  };
  
  // Detect category from prompt
  let detectedSubcategory: string | null = null;
  for (const [subcategory, keywords] of Object.entries(categoryPatterns)) {
    if (keywords.some(kw => promptLower.includes(kw))) {
      detectedSubcategory = subcategory;
      break;
    }
  }
  
  if (!detectedSubcategory) {
    console.log("No template category detected from prompt");
    return { templates: [], detectedCategory: null };
  }
  
  console.log(`Detected content category: ${detectedSubcategory}`);
  
  // Fetch matching templates
  const { data: templates, error } = await supabase
    .from('content_templates')
    .select('*')
    .eq('subcategory', detectedSubcategory)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .limit(10); // Get more templates to allow for preference sorting
  
  if (error) {
    console.error("Error fetching templates:", error);
    return { templates: [], detectedCategory: detectedSubcategory };
  }
  
  let sortedTemplates = templates || [];
  
  // If we have brain preferences, sort templates by user preference weight
  if (brainPreferences && brainPreferences.length > 0 && sortedTemplates.length > 0) {
    // Extract template preferences (keys like "template_style:luxury" or "style:professional")
    const stylePrefs = brainPreferences
      .filter((p: any) => p.key?.startsWith('template_style:') || p.key?.startsWith('style:'))
      .reduce((acc: Record<string, number>, p: any) => {
        const style = p.key.split(':')[1]?.toLowerCase();
        if (style) acc[style] = p.weight || 0;
        return acc;
      }, {});
    
    // Extract category preferences
    const categoryPrefs = brainPreferences
      .filter((p: any) => p.key?.startsWith('category:'))
      .reduce((acc: Record<string, number>, p: any) => {
        const category = p.key.split(':')[1];
        if (category) acc[category] = p.weight || 0;
        return acc;
      }, {});
    
    // Score each template based on user preferences
    sortedTemplates = sortedTemplates.map((t: ContentTemplate) => {
      let preferenceScore = 0;
      
      // Check style keyword matches
      if (t.style_keywords) {
        for (const keyword of t.style_keywords) {
          const kw = keyword.toLowerCase();
          if (stylePrefs[kw]) {
            preferenceScore += stylePrefs[kw];
          }
        }
      }
      
      // Check category match
      if (t.subcategory && categoryPrefs[t.subcategory]) {
        preferenceScore += categoryPrefs[t.subcategory];
      }
      
      return { ...t, preferenceScore };
    });
    
    // Sort by preference score (highest first), then by sort_order
    sortedTemplates.sort((a: any, b: any) => {
      if (b.preferenceScore !== a.preferenceScore) {
        return b.preferenceScore - a.preferenceScore;
      }
      return (a.sort_order || 0) - (b.sort_order || 0);
    });
    
    console.log(`Sorted ${sortedTemplates.length} templates by user preferences`);
  }
  
  // Return top 5 templates
  console.log(`Found ${sortedTemplates.length} matching templates for "${detectedSubcategory}"`);
  return { 
    templates: sortedTemplates.slice(0, 5), 
    detectedCategory: detectedSubcategory 
  };
}

// Build template inspiration context for AI
function buildTemplateContext(templates: ContentTemplate[]): string {
  if (!templates || templates.length === 0) return '';
  
  const templateDescriptions = templates.map((t, i) => {
    const layoutHints = t.layout_hints ? JSON.stringify(t.layout_hints) : '';
    return `
Template ${i + 1}: "${t.name}"
- Style: ${t.style_keywords?.join(', ') || 'professional'}
- Layout: ${layoutHints}
- Example caption style: ${t.example_caption?.slice(0, 100) || 'N/A'}...
- Suggested hashtags: ${t.example_hashtags?.slice(0, 5).join(', ') || 'N/A'}`;
  }).join('\n');
  
  return `
=== TEMPLATE INSPIRATION (Use these styles as reference) ===
The following templates match the user's content request. Use them as INSPIRATION for:
- Caption tone and structure
- Hashtag selection
- Content style and energy
- Visual description for AI image generation

${templateDescriptions}

IMPORTANT: Adapt these template styles to the specific content, don't copy exactly. Use the style keywords and layout hints to inform your creative decisions.
`;
}

async function selectRelevantMedia(
  supabase: any, 
  userId: string, 
  prompt: string,
  contentType?: string,
  targetPlatform?: string
): Promise<MediaItem[]> {
  const { data: mediaItems, error } = await supabase
    .from('media_library')
    .select('id, file_path, file_type, tags, is_headshot, is_logo, is_property_media, property_address, ai_metadata')
    .eq('user_id', userId)
    .in('file_type', ['image', 'video'])
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !mediaItems?.length) {
    console.log("No media found for auto-selection");
    return [];
  }

  const promptLower = prompt.toLowerCase();
  const keywords = promptLower.split(/\s+/).filter(w => w.length > 3);
  
  const scoredMedia = mediaItems.map((item: MediaItem) => {
    let score = 0;
    const meta = item.ai_metadata;
    
    if (meta) {
      if (meta.quality_score) score += Math.floor(meta.quality_score / 10);
      if (targetPlatform && meta.best_for_platforms?.includes(targetPlatform)) score += 5;
      if (contentType && meta.suggested_content_types?.includes(contentType)) score += 5;
      
      if (meta.location_type) {
        if (promptLower.includes('exterior') && meta.location_type === 'exterior') score += 4;
        if (promptLower.includes('interior') && meta.location_type === 'interior') score += 4;
        if (promptLower.includes('aerial') && meta.location_type === 'aerial') score += 4;
      }
      
      if (meta.room_type) {
        const roomKeywords: Record<string, string[]> = {
          'kitchen': ['kitchen', 'cook', 'chef', 'culinary'],
          'living_room': ['living', 'family', 'gathering'],
          'bedroom': ['bedroom', 'master', 'sleep', 'suite'],
          'bathroom': ['bathroom', 'bath', 'spa'],
          'backyard': ['backyard', 'outdoor', 'pool', 'patio', 'garden'],
          'front_yard': ['curb', 'entrance', 'front'],
          'pool': ['pool', 'swim', 'summer']
        };
        
        for (const [roomType, roomWords] of Object.entries(roomKeywords)) {
          if (meta.room_type === roomType && roomWords.some(w => promptLower.includes(w))) {
            score += 6;
          }
        }
      }
      
      if (meta.mood) {
        if (promptLower.includes('luxury') && ['elegant', 'dramatic'].includes(meta.mood)) score += 3;
        if (promptLower.includes('cozy') && meta.mood === 'cozy') score += 3;
        if (promptLower.includes('bright') && meta.mood === 'bright') score += 3;
      }
      
      if ((contentType === 'reel' || targetPlatform === 'tiktok') && meta.orientation === 'vertical') {
        score += 4;
      }
      
      if (meta.key_features?.length) {
        meta.key_features.forEach(feature => {
          if (keywords.some(kw => feature.toLowerCase().includes(kw))) score += 2;
        });
      }
    }
    
    if (item.tags) {
      item.tags.forEach(tag => {
        if (keywords.some(kw => tag.toLowerCase().includes(kw))) score += 1;
      });
    }
    
    if (item.property_address) {
      if (keywords.some(kw => item.property_address!.toLowerCase().includes(kw))) score += 3;
    }
    
    if (item.is_property_media && (promptLower.includes('listing') || promptLower.includes('home') || promptLower.includes('property'))) {
      score += 2;
    }
    
    if (item.is_headshot && (promptLower.includes('agent') || promptLower.includes('me') || promptLower.includes('about'))) {
      score += 4;
    }
    
    return { ...item, score };
  });

  const sorted = scoredMedia.sort((a: any, b: any) => b.score - a.score);
  console.log("Media selection scores:", sorted.slice(0, 5).map((m: any) => ({ id: m.id, score: m.score })));
  return sorted.slice(0, 5);
}

async function analyzePrompt(
  apiKey: string, 
  prompt: string, 
  contentType: string,
  brandTone?: string
): Promise<any> {
  try {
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
            role: "system",
            content: `You are a content strategist. Analyze the prompt and return strategy.`
          },
          {
            role: "user",
            content: `Analyze: "${prompt}" for ${contentType}, tone: ${brandTone || 'professional'}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "analyze_content_strategy",
            description: "Analyze content strategy for social media post",
            parameters: {
              type: "object",
              properties: {
                suggestedType: { type: "string", enum: ["reel", "post", "story", "carousel"] },
                targetPlatform: { type: "string", enum: ["instagram", "tiktok", "facebook", "youtube"] },
                emotionalTone: { type: "string", enum: ["inspiring", "urgent", "informative", "casual", "professional", "exciting"] },
                bestTemplate: { type: "string" },
                keyThemes: { type: "array", items: { type: "string" } },
                suggestedHookStyle: { type: "string", enum: ["question", "statement", "statistic", "story", "challenge"] }
              },
              required: ["suggestedType", "targetPlatform", "emotionalTone", "keyThemes", "suggestedHookStyle"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "analyze_content_strategy" } }
      }),
    });

    if (!response.ok) {
      throw new Error("Strategy analysis failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      return JSON.parse(toolCall.function.arguments);
    }
  } catch (e) {
    console.error("Strategy analysis error:", e);
  }
  
  return {
    suggestedType: contentType || 'reel',
    targetPlatform: 'instagram',
    emotionalTone: 'professional',
    bestTemplate: 'hook-center-bold',
    keyThemes: [],
    suggestedHookStyle: 'statement'
  };
}

// Helper function to overlay brand image on generated image
async function addBrandOverlay(imageBase64: string, brandImageUrl: string): Promise<string> {
  try {
    console.log("Adding brand overlay to image...");
    
    // Fetch the brand image
    const brandResponse = await fetch(brandImageUrl);
    if (!brandResponse.ok) {
      console.error("Failed to fetch brand image:", brandResponse.status);
      return imageBase64;
    }
    
    const brandArrayBuffer = await brandResponse.arrayBuffer();
    const brandBase64 = btoa(String.fromCharCode(...new Uint8Array(brandArrayBuffer)));
    const brandMimeType = brandResponse.headers.get('content-type') || 'image/png';
    
    // Use sharp-like canvas manipulation via Deno
    // Since Deno doesn't have native canvas, we'll use a different approach:
    // Create an HTML canvas-based composite using the AI gateway
    
    const compositePrompt = `Take this base image and add the brand logo/headshot image as a small circular overlay in the top-right corner. 
    The overlay should be:
    - Positioned 20px from the top and 20px from the right edge
    - Approximately 60-80 pixels in diameter
    - Have a subtle white border (2-3px)
    - Have a soft shadow for depth
    - Be circular (clipped)
    Keep the main image exactly as is, only add the overlay.`;
    
    // For now, return the original image - we'll implement client-side overlay
    // since server-side image manipulation in Deno is complex
    console.log("Brand overlay: Will be applied client-side");
    return imageBase64;
  } catch (error) {
    console.error("Error adding brand overlay:", error);
    return imageBase64;
  }
}

async function generateContentOptions(
  apiKey: string,
  prompt: string,
  contentType: string,
  imageStyle: string | undefined,
  brandProfile: BrandProfile | null,
  autoSelectedMedia: MediaItem[],
  providedMediaUrls: string[] | undefined,
  strategy: any,
  generateTextOverlays: boolean,
  brainContext?: any,
  forceAiImageGeneration: boolean = false, // Param: explicitly generate AI images
  matchingTemplates: ContentTemplate[] = [], // Param: templates for style inspiration
  brandVoice?: BrandVoiceSettings, // Param: brand voice settings from profile
  featureFlags?: Record<string, boolean> // Param: feature flags for Caption Engine V2
): Promise<any[]> {
  // DECISION LAYER: Compute concrete choices BEFORE calling LLM
  const decisions = computeBrainDecisions(brainContext, brandVoice);
  console.log("Brain decisions computed:", decisions, "brandVoice:", brandVoice);
  
  // Caption Engine V2: Build human writing prompt if enabled
  let captionEngineContext = '';
  let captionEngineDebug: any = null;
  let captionConfig: any = null;
  const captionEngineV2Enabled = featureFlags?.CAPTION_ENGINE_V2_ENABLED === true;
  const captionHumanPlusAIEnabled = captionEngineV2Enabled && featureFlags?.CAPTION_HUMAN_PLUS_AI_ENABLED === true;
  const captionStyleLearningEnabled = captionEngineV2Enabled && featureFlags?.CAPTION_STYLE_LEARNING_ENABLED === true;
  
  if (captionEngineV2Enabled) {
    try {
      const { 
        buildCaptionEngineConfig, 
        buildHumanWritingPrompt, 
        formatCaptionEngineDebug,
        loadLearnedPreferences,
        clampToVoiceBoundaries,
        formatLearnedPreferencesDebug,
        BRAND_VOICE_CAPS
      } = await import('./caption-engine-v2.ts');
      
      // Determine writing mode based on flags
      const writingMode = captionHumanPlusAIEnabled ? 'human_plus_ai' : 'human';
      
      // Phase C: Load learned preferences if style learning is enabled
      let learnedPrefs = undefined;
      let learnedPrefsDebug = undefined;
      
      if (captionStyleLearningEnabled && brainContext?.profile) {
        learnedPrefs = loadLearnedPreferences(brainContext.profile);
        console.log("[Caption Style Learning] Loaded preferences:", {
          captionLength: learnedPrefs.captionLength,
          emojiLevel: learnedPrefs.emojiLevel,
          ctaStyle: learnedPrefs.ctaStyle,
          exportCount: learnedPrefs.exportCount,
          coldStartActive: learnedPrefs.exportCount < 5,
        });
      }
      
      // Determine target platform from strategy or default
      const targetPlatform = strategy?.targetPlatform || decisions.platformStyle || 'instagram';
      
      // Build config with learned preferences
      captionConfig = buildCaptionEngineConfig(
        brandProfile?.brand_tone || null, 
        writingMode,
        undefined, // intent (future)
        learnedPrefs,
        targetPlatform
      );
      
      captionEngineContext = buildHumanWritingPrompt(captionConfig);
      
      // Build debug info
      if (captionStyleLearningEnabled && learnedPrefs && captionConfig.learnedPreferencesClamped) {
        learnedPrefsDebug = formatLearnedPreferencesDebug(
          learnedPrefs,
          captionConfig.learnedPreferencesClamped,
          captionConfig.brandVoiceCaps,
          targetPlatform
        );
      }
      
      captionEngineDebug = formatCaptionEngineDebug(captionConfig, undefined, false, learnedPrefsDebug);
      
      console.log("[Caption Engine V2] Mode:", writingMode, 
        "Brand voice:", captionConfig.brandVoice,
        "Style learning:", captionStyleLearningEnabled ? "enabled" : "disabled",
        "Platform:", targetPlatform
      );
    } catch (err) {
      console.error("[Caption Engine V2] Failed to initialize:", err);
    }
  }

  const brandContext = brandProfile ? `Brand tone: ${brandProfile.brand_tone || 'professional'}` : '';
  const specialtiesContext = brainContext?.specialties?.length 
    ? `Agent specialties: ${brainContext.specialties.join(', ')}. Tailor content to appeal to ${brainContext.specialties[0]} clients.`
    : '';
  
  // Convert decisions to structured prompt instructions
  const decisionInstructions = decisionsToPromptInstructions(decisions);

  // Build template inspiration context
  const templateContext = buildTemplateContext(matchingTemplates);

  const hasUserMedia = (providedMediaUrls?.length ?? 0) > 0 || autoSelectedMedia.length > 0;
  const mediaContext = hasUserMedia
    ? `User has media files - enhance and optimize these for social.`
    : 'No media - generate professional real estate imagery.';

  // Build prompt - inject Caption Engine V2 context if enabled
  const fullPrompt = `${ELITE_SYSTEM_PROMPT}

${captionEngineContext ? captionEngineContext : ''}

=== PERSONALIZATION RULES (Follow these exactly) ===
${decisionInstructions}
${specialtiesContext}
${templateContext}

=== CONTEXT ===
${brandContext}
${mediaContext}
Strategy: ${JSON.stringify(strategy)}
AI Confidence: ${decisions.confidence}% (higher = more personalized)

CRITICAL: You MUST generate EXACTLY 5 content options - no more, no less.
Topic: "${prompt}"
Content type: ${contentType}

Each of the 5 options MUST use a DIFFERENT angle from this list:
Option 1: Curiosity/intrigue hook
Option 2: Emotional storytelling  
Option 3: Problem-solution
Option 4: Social proof/FOMO
Option 5: Lifestyle aspiration

DO NOT SKIP ANY OPTIONS. Return exactly 5 complete content options.`;


  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "user", content: fullPrompt }
      ],
      tools: [{
        type: "function",
        function: {
          name: "generate_content_options",
          description: "Generate EXACTLY 5 viral social media content options. Each option MUST have a UNIQUE, LONG caption (700+ characters). Each caption must tell a different story.",
          parameters: {
            type: "object",
            properties: {
              options: {
                type: "array",
                minItems: 5,
                maxItems: 5,
                description: "MUST contain exactly 5 content options, each with UNIQUE LONG captions",
                items: {
                  type: "object",
                  properties: {
                    hook: { type: "string", description: "Scroll-stopping hook under 15 words - UNIQUE for each option" },
                    script: { type: "string", description: "15-30 second conversational video script" },
                    caption: { type: "string", description: "MUST be 700+ characters. Long-form caption with \\n\\n paragraph breaks, personal storytelling, conversational tone like a top Realtor agent. Each option MUST have a completely different caption and story." },
                    hashtags: { type: "array", items: { type: "string" }, description: "7-10 relevant hashtags without #" },
                    impactScore: { type: "number", description: "Viral potential score 65-98" },
                    imagePrompt: { type: "string", description: "Detailed AI image generation prompt for real estate content" },
                    ctaText: { type: "string", description: "Call-to-action text" },
                    angle: { type: "string", description: "Content angle: curiosity, emotional, problem-solution, social-proof, lifestyle" }
                  },
                  required: ["hook", "script", "caption", "hashtags", "impactScore", "imagePrompt", "ctaText", "angle"]
                }
              }
            },
            required: ["options"]
          }
        }
      }],
      tool_choice: { type: "function", function: { name: "generate_content_options" } }
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("AI generation error:", response.status, errorText);
    
    if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please try again later.");
    }
    if (response.status === 402) {
      throw new Error("Payment required. Please add credits to continue.");
    }
    throw new Error(`AI gateway error: ${response.status}`);
  }

  const data = await response.json();
  console.log("AI response received");

  // Extract tool call result
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  let parsedOptions: any[] = [];
  
  if (toolCall) {
    try {
      const result = JSON.parse(toolCall.function.arguments);
      parsedOptions = result.options || [];
      console.log("Tool calling extracted", parsedOptions.length, "options");
      // Log first option to verify content structure
      if (parsedOptions.length > 0) {
        const first = parsedOptions[0];
        console.log("First option sample:", {
          hasHook: !!first.hook,
          hookLength: first.hook?.length || 0,
          hasCaption: !!first.caption,
          captionLength: first.caption?.length || 0,
          hasScript: !!first.script,
          hashtagCount: first.hashtags?.length || 0
        });
      }
    } catch (e) {
      console.error("Tool call parse error:", e);
    }
  }

  // Fallback to regex if tool calling fails
  if (parsedOptions.length === 0) {
    console.log("Tool calling failed, trying regex fallback");
    const content = data.choices?.[0]?.message?.content;
    if (content) {
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          parsedOptions = parsed.options || [];
          console.log("Regex fallback extracted", parsedOptions.length, "options");
        }
      } catch (e) {
        console.error("Fallback parse error:", e);
      }
    }
  }

  // Generate fallback options if we got less than 5
  if (parsedOptions.length < 5) {
    console.log(`Only got ${parsedOptions.length} options, generating fallback to fill to 5`);
    const fallbackOptions = generateFallbackOptions(prompt);
    // Add fallback options until we have 5
    while (parsedOptions.length < 5 && fallbackOptions.length > 0) {
      const fallback = fallbackOptions.shift();
      if (fallback) {
        parsedOptions.push(fallback);
      }
    }
    console.log(`After fallback fill: ${parsedOptions.length} options`);
  }

  // Clean up captions - remove dot breaks (.\n.\n. or similar patterns)
  const cleanCaption = (caption: string): string => {
    if (!caption) return caption;
    // Remove patterns like .\n.\n. or . \n. \n. or variations at the end
    return caption
      .replace(/(\n\.)+\s*$/g, '') // Remove trailing \n. patterns
      .replace(/\n\.\n\.\n\.?\s*$/g, '') // Remove \n.\n.\n. at end
      .replace(/\.\s*\n\s*\.\s*\n\s*\.?\s*$/g, '') // Remove . \n . \n . at end
      .replace(/\.\\n\.\\n\.?\s*$/g, '') // Remove escaped versions
      .trim();
  };

  parsedOptions = parsedOptions.map(opt => ({
    ...opt,
    caption: cleanCaption(opt.caption)
  }));

  // ============= PHASE B: HUMAN+AI EDITOR PASS =============
  // If human_plus_ai mode is enabled, run a second pass on each caption
  // The editor ONLY polishes - it doesn't rewrite or add AI language
  if (captionHumanPlusAIEnabled && captionConfig) {
    console.log("[Caption Engine V2] Running editor pass on", parsedOptions.length, "captions...");
    
    try {
      const { buildEditorPassPrompt, sanitizeCaption } = await import('./caption-engine-v2.ts');
      
      // Process captions in parallel for speed
      const editorPromises = parsedOptions.map(async (opt, idx) => {
        if (!opt.caption) return opt;
        
        const editorPrompt = buildEditorPassPrompt(opt.caption, captionConfig);
        
        try {
          const editorResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-2.5-flash-lite", // Fast, lightweight model for editing
              messages: [{ role: "user", content: editorPrompt }],
            }),
          });
          
          if (!editorResponse.ok) {
            console.warn(`[Editor Pass] Option ${idx + 1} failed:`, editorResponse.status);
            return opt; // Return original if editor fails
          }
          
          const editorData = await editorResponse.json();
          let editedCaption = editorData.choices?.[0]?.message?.content?.trim();
          
          if (!editedCaption || editedCaption.length < 50) {
            console.warn(`[Editor Pass] Option ${idx + 1} returned invalid result, using original`);
            return opt;
          }
          
          // Sanitize the edited caption to ensure no AI phrases slipped through
          const { sanitized, removedPhrases } = sanitizeCaption(editedCaption, captionConfig.blockedPhrases);
          
          if (removedPhrases.length > 0) {
            console.log(`[Editor Pass] Option ${idx + 1} sanitized ${removedPhrases.length} blocked phrases`);
          }
          
          console.log(`[Editor Pass] Option ${idx + 1} edited: ${opt.caption.length}→${sanitized.length} chars`);
          
          return {
            ...opt,
            caption: sanitized,
            editorPassApplied: true,
          };
        } catch (err) {
          console.error(`[Editor Pass] Option ${idx + 1} error:`, err);
          return opt; // Return original on error
        }
      });
      
      parsedOptions = await Promise.all(editorPromises);
      
      // Update debug info
      if (captionEngineDebug) {
        captionEngineDebug.editorPassApplied = true;
        captionEngineDebug.editorPassCount = parsedOptions.filter((o: any) => o.editorPassApplied).length;
      }
      
      console.log("[Caption Engine V2] Editor pass complete");
    } catch (err) {
      console.error("[Caption Engine V2] Editor pass failed:", err);
      // Non-blocking: continue with original captions
    }
  }

  // Process options with media
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const toPublicUrl = (path: string) => {
    if (path.startsWith('http')) return path;
    return `${SUPABASE_URL}/storage/v1/object/public/user-media/${path}`;
  };
  
  const allUserMediaPaths = [...(providedMediaUrls || []), ...autoSelectedMedia.map(m => m.file_path)];
  const allUserMedia = allUserMediaPaths.map(toPublicUrl);

  // Determine if we should generate AI images based on explicit user choice
  const shouldGenerateAiImages = forceAiImageGeneration && contentType === 'image';
  const shouldGenerateCarouselImages = forceAiImageGeneration && contentType === 'carousel';
  const userMediaAvailable = allUserMedia.length > 0;
  
  console.log("Processing options:", { 
    contentType, 
    userMediaCount: allUserMedia.length, 
    forceAiImageGeneration,
    shouldGenerateAiImages,
    shouldGenerateCarouselImages,
    userMediaAvailable
  });

  // Limit to first 5 options for AI image generation
  const optionsToProcess = parsedOptions.slice(0, 5);
  
  // ============= 5 DISTINCT VISUAL STYLES =============
  // Based on professional real estate social media templates
  // Styles 1-2: User-provided references, Styles 3-5: Best complementary options
  const visualStyles = [
    {
      // Style 1: Bold Text Traditional (User Reference #1)
      // Large white text overlay, dark teal bottom bar, circular event badge
      id: 'bold-traditional',
      name: 'Bold Traditional',
      imageStyle: 'traditional',
      imagePrompt: 'beautiful traditional home exterior, lush green lawn, mature trees, colonial or craftsman style architecture, warm curb appeal, clear blue sky, well-maintained landscaping, inviting front porch',
      fontStyle: 'bold condensed sans-serif like Oswald or Anton',
      textColor: 'pure white with subtle shadow',
      textPosition: 'left-aligned large text at bottom-left with dark teal bar overlay',
      textSize: 'extra large, bold statement typography',
      backgroundColor: 'dark teal (#1a5f5f) solid bar across bottom third',
      overlayElements: ['circular white badge top-right for event date/time', 'property specs in gold/cream serif below main text', 'address line in smaller serif'],
      mood: 'professional, established, trustworthy'
    },
    {
      // Style 2: Feature Grid Corporate (User Reference #2)
      // Dark navy background, teal gradient accents, circular image frames, feature checklist
      id: 'feature-grid',
      name: 'Feature Grid',
      imageStyle: 'modern',
      imagePrompt: 'modern home exterior at sunset or dusk, contemporary architecture, warm interior lights glowing, professional twilight real estate photography, dramatic sky colors',
      fontStyle: 'bold modern sans-serif like Poppins Bold or Montserrat Bold',
      textColor: 'white headlines with teal accent highlights',
      textPosition: 'left-side large headline with property photo on right',
      textSize: 'large bold headline, medium body text',
      backgroundColor: 'dark navy (#0f172a) with teal/cyan (#00d4aa) gradient accents',
      overlayElements: ['circular image frames showing interior rooms', 'checkmark feature list', 'contact bar with phone icon at bottom', 'logo placement top-right corner'],
      mood: 'corporate, professional, feature-focused'
    },
    {
      // Style 3: Luxury Editorial (Complementary)
      // Elegant serif fonts, muted golds, sophisticated minimalist aesthetic
      id: 'luxury-editorial',
      name: 'Luxury Editorial',
      imageStyle: 'luxury',
      imagePrompt: 'luxury interior design, marble floors, statement chandelier, high ceilings with crown molding, dramatic natural light through tall windows, vogue magazine quality, architectural digest style',
      fontStyle: 'elegant thin serif like Playfair Display or Cormorant Garamond',
      textColor: 'cream/champagne (#f5f0e6) with subtle gold accents',
      textPosition: 'centered elegant with generous white space',
      textSize: 'refined medium-large with wide letter-spacing',
      backgroundColor: 'soft dark vignette, no harsh overlays',
      overlayElements: ['minimal - text only', 'optional thin gold line divider', 'subtle brand watermark'],
      mood: 'sophisticated, timeless, exclusive, high-end'
    },
    {
      // Style 4: Warm & Friendly (Complementary)
      // Earth tones, approachable rounded fonts, lifestyle-focused
      id: 'warm-friendly',
      name: 'Warm & Friendly',
      imageStyle: 'cozy',
      imagePrompt: 'warm inviting family home, golden hour sunlight streaming through windows, cozy living room with comfortable furniture, natural wood tones, plants and greenery, hygge atmosphere, lifestyle photography',
      fontStyle: 'rounded friendly sans-serif like Nunito Bold or Quicksand Medium',
      textColor: 'warm cream (#fef9ef) with soft brown shadow',
      textPosition: 'bottom-third with rounded corner accent box',
      textSize: 'medium, approachable and readable',
      backgroundColor: 'warm amber/terracotta gradient overlay',
      overlayElements: ['rounded corner text container', 'warm emoji accents', 'friendly CTA button style'],
      mood: 'welcoming, cozy, family-oriented, approachable'
    },
    {
      // Style 5: Minimal Clean (Complementary)  
      // Clean white space, thin modern fonts, professional MLS-quality aesthetic
      id: 'minimal-clean',
      name: 'Minimal Clean',
      imageStyle: 'professional',
      imagePrompt: 'bright airy modern interior, white walls, abundant natural light, floor to ceiling windows, clean professional staging, architectural photography, editorial quality, minimal decor',
      fontStyle: 'thin modern sans-serif like Helvetica Neue Light or Inter Light',
      textColor: 'dark charcoal (#1f2937) on light areas or pure white on dark',
      textPosition: 'left-aligned with generous padding and margin',
      textSize: 'small-medium, understated elegance',
      backgroundColor: 'minimal overlay, white strip if needed',
      overlayElements: ['clean white or light gray bar', 'simple line accents', 'minimal branding'],
      mood: 'clean, professional, trustworthy, modern'
    }
  ];
  
  // Get template image URLs for style reference (use templates with image_url)
  const templateImageUrls = matchingTemplates
    .filter(t => t.image_url)
    .map(t => t.image_url as string);
  
  console.log(`Found ${templateImageUrls.length} template images for style reference`);
  console.log(`Using 5 distinct visual styles for content options`);
  
  // Generate all AI images in PARALLEL for speed with UNIQUE styles per option
  // For IMAGE content type: Each option gets ONE single image (no carousel slides)
  if (shouldGenerateAiImages) {
    console.log(`Starting parallel AI image generation for ${optionsToProcess.length} options (single image per option)...`);
    
    // Helper function with retry logic - generates ONE image per option
    const generateWithRetry = async (opt: any, index: number, maxRetries = 2): Promise<{ index: number; image: string | null; visualStyle: typeof visualStyles[0] }> => {
      const templateImageUrl = templateImageUrls.length > 0 
        ? templateImageUrls[index % templateImageUrls.length] 
        : undefined;
      
      // Each option gets a different visual style
      const style = visualStyles[index % visualStyles.length];
      
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          const image = await generateAiImageWithStyle(
            apiKey, 
            opt.imagePrompt || `Professional real estate marketing image for: ${prompt}`, 
            style,
            opt.hook || prompt, // Use the hook as the text overlay
            templateImageUrl
          );
          
          if (image) {
            console.log(`Option ${index + 1} image (${style.name}): Generated successfully`);
            return { index, image, visualStyle: style };
          }
          
          if (attempt < maxRetries) {
            console.log(`Option ${index + 1}: Attempt ${attempt + 1} failed, retrying...`);
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        } catch (err) {
          console.error(`Option ${index + 1}: Generation error on attempt ${attempt + 1}:`, err);
          if (attempt < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 500));
          }
        }
      }
      
      console.warn(`Option ${index + 1}: All attempts failed, returning null`);
      return { index, image: null, visualStyle: style };
    };
    
    const imagePromises = optionsToProcess.map((opt, i) => generateWithRetry(opt, i));
    const imageResults = await Promise.all(imagePromises);
    
    const successCount = imageResults.filter(r => r.image).length;
    console.log(`Parallel image generation complete: ${successCount}/${optionsToProcess.length} successful`);
    
    // For IMAGE content type: Return 5 options, each with ONE single image (NO carousel slides)
    return optionsToProcess.map((opt, i) => {
      const result = imageResults.find(r => r.index === i);
      
      return {
        ...opt,
        id: i + 1,
        finalMedia: result?.image || null,
        mediaSource: result?.image ? 'ai-generated' : 'none',
        contentType: 'image',
        suggestedTemplate: strategy.bestTemplate || 'hook-center-bold',
        // Visual style metadata for each option
        visualStyle: result?.visualStyle || visualStyles[i % visualStyles.length],
        styleName: result?.visualStyle?.name || visualStyles[i % visualStyles.length].name,
        styleId: result?.visualStyle?.id || visualStyles[i % visualStyles.length].id,
        // NO carousel slides for image content type - just a single image
        carouselSlides: undefined
      };
    });
  }
  
  // Handle carousel with parallel generation using enhanced prompts (old carousel flow)
  if (shouldGenerateCarouselImages) {
    console.log(`Starting parallel carousel premium image generation with all 5 slide images...`);
    
    const carouselPromises = optionsToProcess.map(async (opt, i) => {
      const style = visualStyles[i % visualStyles.length];
      
      // Get the AI carousel slides or defaults
      const aiSlides = opt.carouselSlides || [];
      const defaultSlides = [
        { slideType: 'cover', headline: opt.hook || 'Featured Property', subheadline: 'Swipe to see more →', imagePrompt: opt.imagePrompt },
        { slideType: 'feature', headline: 'Key Features', subheadline: 'Everything you need to know', imagePrompt: '' },
        { slideType: 'stats', headline: 'Market Insights', subheadline: 'Why this property stands out', imagePrompt: '' },
        { slideType: 'testimonial', headline: 'What Makes It Special', subheadline: 'From an agent who knows', imagePrompt: '' },
        { slideType: 'cta', headline: 'Ready to See More?', subheadline: 'DM me for a private tour', imagePrompt: '' },
      ];
      
      const slidesToProcess = aiSlides.length >= 5 
        ? aiSlides.slice(0, 5).map((s: any, idx: number) => ({
            slideType: s.slideType || defaultSlides[idx].slideType,
            headline: s.headline || defaultSlides[idx].headline,
            subheadline: s.subheadline || defaultSlides[idx].subheadline,
            imagePrompt: s.imagePrompt || opt.imagePrompt || '',
          }))
        : defaultSlides;
      
      // Generate all 5 slide images in parallel
      const slideImages = await generateCarouselSlideImages(apiKey, slidesToProcess, style);
      
      return { index: i, slideImages, slidesToProcess };
    });
    
    const carouselResults = await Promise.all(carouselPromises);
    
    return optionsToProcess.map((opt, i) => {
      const result = carouselResults.find(r => r.index === i);
      const carouselSlides = processCarouselSlides(opt.carouselSlides, opt.hook, result?.slideImages?.[0] || null, result?.slideImages);
      return {
        ...opt,
        id: i + 1,
        finalMedia: result?.slideImages?.[0] || null,
        mediaSource: result?.slideImages?.some(Boolean) ? 'ai-generated' : 'none',
        contentType: contentType || 'carousel',
        suggestedTemplate: strategy.bestTemplate || 'hook-center-bold',
        visualStyle: visualStyles[i % visualStyles.length],
        styleName: visualStyles[i % visualStyles.length].name,
        styleId: visualStyles[i % visualStyles.length].id,
        carouselSlides
      };
    });
  }
  
  // Handle user-provided media or video (no AI generation needed)
  return optionsToProcess.map((opt, i) => {
    let finalMedia = null;
    let mediaSource = 'none';
    let carouselSlides = undefined;
    
    if (allUserMedia.length > 0) {
      if (contentType === 'carousel') {
        // For CAROUSEL: Use multiple user images as slides
        finalMedia = allUserMedia[0]; // First image as cover
        // Distribute user media across 5 slides (repeat if needed)
        const slideImages = Array.from({ length: 5 }, (_, idx) => 
          allUserMedia[idx % allUserMedia.length] || null
        );
        carouselSlides = processCarouselSlides(opt.carouselSlides, opt.hook, finalMedia, slideImages);
        mediaSource = 'user-provided';
      } else {
        // For IMAGE: Each option gets ONE single image from user media
        finalMedia = allUserMedia[i % allUserMedia.length];
        mediaSource = 'user-provided';
        // NO carousel slides for image type
        carouselSlides = undefined;
      }
    }
    
    return {
      ...opt,
      id: i + 1,
      finalMedia,
      mediaSource,
      contentType: contentType || 'image',
      suggestedTemplate: strategy.bestTemplate || 'hook-center-bold',
      // Include visual style for non-AI generated options too
      visualStyle: visualStyles[i % visualStyles.length],
      styleName: visualStyles[i % visualStyles.length].name,
      styleId: visualStyles[i % visualStyles.length].id,
      // Only include carousel slides for carousel content type
      carouselSlides
    };
  });
}

// Process and normalize carousel slides from AI response (without images - images added separately)
function processCarouselSlides(
  aiSlides: any[] | undefined, 
  hook: string, 
  coverImageUrl: string | string[] | null | undefined,
  slideImages?: (string | null)[]
): Array<{
  id: number;
  slideType: string;
  headline: string;
  subheadline: string;
  imageUrl?: string;
  imagePrompt?: string;
}> {
  // Default slide templates if AI doesn't provide them
  const defaultSlides = [
    { slideType: 'cover', headline: hook || 'Featured Property', subheadline: 'Swipe to see more →', imagePrompt: '' },
    { slideType: 'feature', headline: 'Key Features', subheadline: 'Everything you need to know', imagePrompt: '' },
    { slideType: 'stats', headline: 'Market Insights', subheadline: 'Why this property stands out', imagePrompt: '' },
    { slideType: 'testimonial', headline: 'What Makes It Special', subheadline: 'From an agent who knows', imagePrompt: '' },
    { slideType: 'cta', headline: 'Ready to See More?', subheadline: 'DM me for a private tour', imagePrompt: '' },
  ];

  // Use AI slides if provided, otherwise use defaults
  const slides = (aiSlides && aiSlides.length >= 5) 
    ? aiSlides.slice(0, 5).map((s, i) => ({
        slideType: s.slideType || defaultSlides[i].slideType,
        headline: s.headline || defaultSlides[i].headline,
        subheadline: s.subheadline || defaultSlides[i].subheadline,
        imagePrompt: s.imagePrompt || '',
      }))
    : defaultSlides;

  // Get the cover image (handle array or string)
  const getCoverImage = (): string | undefined => {
    if (!coverImageUrl) return undefined;
    if (Array.isArray(coverImageUrl)) return coverImageUrl[0] || undefined;
    return coverImageUrl;
  };

  return slides.map((slide, index) => ({
    id: index + 1,
    slideType: slide.slideType,
    headline: slide.headline,
    subheadline: slide.subheadline,
    imagePrompt: slide.imagePrompt,
    // Use slide-specific images if provided, otherwise fallback to cover image for first slide
    imageUrl: slideImages?.[index] || (index === 0 ? getCoverImage() : undefined),
  }));
}

// Generate AI images for all 5 carousel slides in parallel
async function generateCarouselSlideImages(
  apiKey: string,
  slides: Array<{ slideType: string; headline: string; subheadline: string; imagePrompt?: string }>,
  visualStyle: any,
  coverImageUrl?: string
): Promise<(string | null)[]> {
  // Slide-specific image prompts based on slide type
  const slideImagePrompts: Record<string, string> = {
    cover: 'Dramatic real estate exterior or interior hero shot, magazine quality photography, professional staging, golden hour lighting',
    feature: 'Modern kitchen or living space with key features highlighted, natural light, architectural details visible, lifestyle photography',
    stats: 'Clean infographic-style real estate data visualization, modern design, property statistics display, professional market data presentation',
    testimonial: 'Warm lifestyle scene showing happy family or couple in beautiful home, soft lighting, emotional connection, aspirational living',
    cta: 'Professional real estate agent branding graphic, contact information design, clean call-to-action layout, modern typography'
  };

  console.log(`Generating AI images for all ${slides.length} carousel slides...`);
  
  const imagePromises = slides.map(async (slide, index) => {
    // Build slide-specific prompt
    const basePrompt = slideImagePrompts[slide.slideType] || slideImagePrompts.cover;
    const customPrompt = slide.imagePrompt || slide.headline;
    
    const fullPrompt = `Create a vertical 9:16 ${slide.slideType.toUpperCase()} slide for Instagram carousel.

IMAGE CONTENT: ${basePrompt}
SLIDE CONTEXT: ${customPrompt}

TEXT OVERLAY (REQUIRED):
- Headline: "${slide.headline}"
- Subheadline: "${slide.subheadline}"
- Text position: ${slide.slideType === 'cover' ? 'center with dramatic styling' : 
                   slide.slideType === 'stats' ? 'integrated with data graphics' :
                   slide.slideType === 'cta' ? 'bottom-center with button style' : 'bottom-left with elegant overlay'}
- Font: ${visualStyle?.fontStyle || 'bold modern sans-serif'}
- Colors: ${visualStyle?.textColor || 'white with subtle shadow'}

STYLE: ${visualStyle?.mood || 'professional, trustworthy'}
SLIDE TYPE: ${slide.slideType} (${index + 1}/5)

CRITICAL REQUIREMENTS:
- Vertical 9:16 aspect ratio for Instagram/TikTok
- High resolution, cinematic quality  
- Text must be fully visible with generous padding
- NO watermarks, NO logos unless CTA slide
- Professional real estate marketing aesthetic
${slide.slideType === 'stats' ? '- Include data visualization elements like charts, graphs, or numbers' : ''}
${slide.slideType === 'cta' ? '- Include a clear call-to-action button or contact design' : ''}`;

    try {
      console.log(`  Generating slide ${index + 1} (${slide.slideType})...`);
      
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image-preview",
          messages: [{
            role: "user",
            content: fullPrompt
          }],
          modalities: ["image", "text"]
        }),
      });

      if (!response.ok) {
        console.error(`  Slide ${index + 1} generation failed:`, response.status);
        return null;
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      
      if (imageUrl) {
        console.log(`  Slide ${index + 1} (${slide.slideType}): ✓ Generated successfully`);
        return imageUrl;
      }
      
      return null;
    } catch (error) {
      console.error(`  Slide ${index + 1} generation error:`, error);
      return null;
    }
  });

  const results = await Promise.all(imagePromises);
  const successCount = results.filter(Boolean).length;
  console.log(`Carousel slide generation complete: ${successCount}/${slides.length} successful`);
  
  return results;
}

// NEW: Generate AI image with specific visual style (font, colors, layout)
async function generateAiImageWithStyle(
  apiKey: string, 
  imagePrompt: string, 
  visualStyle: {
    id: string;
    name: string;
    imageStyle: string;
    imagePrompt: string;
    fontStyle: string;
    textColor: string;
    textPosition: string;
    textSize: string;
    backgroundColor: string;
    mood: string;
  },
  textOverlay: string, // The hook or headline to display
  templateImageUrl?: string
): Promise<string | null> {
  // Build a detailed prompt that specifies the exact visual style
  const fullImagePrompt = `Create a photorealistic real estate marketing image with TEXT OVERLAY.

IMAGE STYLE: ${visualStyle.imagePrompt}
MOOD: ${visualStyle.mood}

CRITICAL TEXT OVERLAY REQUIREMENTS:
- Display this text on the image: "${textOverlay.slice(0, 60)}"
- Font: ${visualStyle.fontStyle}
- Text color: ${visualStyle.textColor}
- Text position: ${visualStyle.textPosition}
- Text size: ${visualStyle.textSize}
- Background treatment: ${visualStyle.backgroundColor}

TECHNICAL SPECS:
- Vertical 9:16 aspect ratio for Instagram/TikTok
- High resolution, cinematic quality
- Keep ALL text fully inside frame with generous padding (10% from edges minimum)
- DO NOT crop or cut off any letters
- Premium real estate marketing aesthetic
- NO watermarks, NO logos, NO people

Additional context: ${imagePrompt}`;

  try {
    console.log(`Generating image with style: ${visualStyle.name}...`);
    const startTime = Date.now();
    
    let messageContent: any;
    
    if (templateImageUrl) {
      messageContent = [
        {
          type: "text",
          text: `Use this template for layout inspiration. ${fullImagePrompt}`
        },
        {
          type: "image_url",
          image_url: { url: templateImageUrl }
        }
      ];
    } else {
      messageContent = fullImagePrompt;
    }
    
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [{
          role: "user",
          content: messageContent
        }],
        modalities: ["image", "text"]
      }),
    });
    
    console.log(`Image API response (${visualStyle.name}) in ${Date.now() - startTime}ms`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Image generation failed (${visualStyle.name}):`, response.status, errorText);
      return null;
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (imageUrl) {
      console.log(`AI image (${visualStyle.name}) generated successfully`);
      return imageUrl;
    }
    
    console.warn(`No image in response for ${visualStyle.name}`);
    return null;
  } catch (e) {
    console.error(`Image generation error (${visualStyle.name}):`, e);
    return null;
  }
}

// Legacy function for backward compatibility
async function generateAiImage(
  apiKey: string, 
  imagePrompt: string, 
  imageStyle?: string, 
  contentPrompt?: string,
  templateImageUrl?: string
): Promise<string | null> {
  const stylePrompts: Record<string, string> = {
    luxury: "luxury real estate, marble, chandeliers, dramatic lighting, magazine quality",
    modern: "modern minimalist, clean lines, neutral colors, natural light",
    cozy: "warm inviting, golden hour, wood tones, comfortable, hygge",
    professional: "professional real estate photo, staged, wide-angle, MLS quality",
    vibrant: "vibrant colors, blue sky, lush landscaping, lifestyle photo"
  };

  const styleModifier = stylePrompts[imageStyle || 'professional'] || stylePrompts.professional;

  const fullImagePrompt = `Photorealistic real estate image: ${imagePrompt}. Style: ${styleModifier}. Vertical 9:16 aspect ratio, high resolution, cinematic quality. IMPORTANT: Add a beautiful, clean typography headline overlay (1-2 lines max) using a modern minimalist font. CRITICAL: Keep ALL text fully inside the frame with generous padding. Place headline in CENTER or UPPER-CENTER. Use WHITE text with subtle shadow. Premium real estate marketing aesthetic. NO watermarks, NO logos, NO people.${contentPrompt ? ` Text: "${contentPrompt.slice(0, 50)}"` : ''}`;

  try {
    console.log(`Generating AI image with style: ${imageStyle || 'professional'}...`);
    const startTime = Date.now();
    
    let messageContent: any = templateImageUrl ? [
      { type: "text", text: `Use this template for style inspiration. ${fullImagePrompt}` },
      { type: "image_url", image_url: { url: templateImageUrl } }
    ] : fullImagePrompt;
    
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [{ role: "user", content: messageContent }],
        modalities: ["image", "text"]
      }),
    });
    console.log(`Image API response in ${Date.now() - startTime}ms`);

    if (!response.ok) {
      console.error("Image generation failed:", response.status);
      return null;
    }

    const data = await response.json();
    const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (imageUrl) {
      console.log("AI image generated successfully:", imageUrl.substring(0, 50) + "...");
      return imageUrl;
    }
    
    return null;
  } catch (e) {
    console.error("Image generation error:", e);
    return null;
  }
}

function generateFallbackOptions(prompt: string): any[] {
  const angles = [
    { angle: "curiosity", hookPrefix: "Wait until you see" },
    { angle: "emotional", hookPrefix: "This home made me stop mid-tour" },
    { angle: "problem-solution", hookPrefix: "Tired of missing out on dream homes?" },
    { angle: "fomo", hookPrefix: "Everyone's asking about this listing" },
    { angle: "value", hookPrefix: "Here's what $X gets you in 2024" },
    { angle: "lifestyle", hookPrefix: "Imagine waking up to this view" },
    { angle: "exclusive", hookPrefix: "Sneak peek before it hits the market" },
    { angle: "expert", hookPrefix: "10 years of experience taught me this" },
    { angle: "question", hookPrefix: "What would you do with this backyard?" },
    { angle: "urgency", hookPrefix: "This won't last the weekend" }
  ];

  return angles.map((a, i) => ({
    hook: `${a.hookPrefix}...`,
    script: `Let me show you something special about this property. ${prompt}. This is the kind of opportunity that doesn't come around often.`,
    caption: `Stop scrolling—this one's different. 🛑\n\nI've been in real estate long enough to know when something special hits the market. And this? This is one of those moments.\n\n${prompt}\n\nYou know that feeling when you walk into a space and your whole body just relaxes? When you can suddenly picture Sunday mornings and holiday gatherings and lazy afternoons?\n\nThat's what this home does.\n\n✨ The details matter\n✨ The location is unbeatable\n✨ The opportunity is NOW\n\nHomes like this don't sit. Last week I showed something similar—6 offers in 48 hours.\n\nIf you've been waiting for a sign, this is it.\n\nDM me 'INFO' and let's talk. 🏡`,
    hashtags: ["RealEstate", "DreamHome", "JustListed", "HomeForSale", "LuxuryLiving", "HouseHunting", "PropertyTour"],
    impactScore: 75 + (i * 2),
    imagePrompt: `Professional real estate photography, ${prompt}, golden hour lighting, aspirational lifestyle, Instagram-ready`,
    ctaText: "DM me 'INFO' 👇",
    angle: a.angle
  }));
}
