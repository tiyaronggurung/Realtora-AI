import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

// Brain Decision Layer - analyzes behavior to make concrete choices BEFORE LLM
interface BrainDecisions {
  preferredFormat: 'image' | 'carousel' | 'reel';
  toneLevel: 'professional' | 'friendly' | 'casual' | 'luxury';
  emojiDensity: 'none' | 'minimal' | 'moderate' | 'heavy';
  ctaStyle: 'subtle' | 'direct' | 'urgent' | 'none';
  topTopics: string[];
  confidence: number;
  captionFormat: 'spaced' | 'continuous' | 'mixed';
  captionLength: 'short' | 'medium' | 'long' | 'very_long';
  platformStyle: 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'universal';
  lineBreaks: number;
  hashtagCount: number;
  includeHook: boolean;
  includeCta: boolean;
  includeEmojisInText: boolean;
}

function computeBrainDecisions(brainContext?: any): BrainDecisions {
  const defaults: BrainDecisions = {
    preferredFormat: 'image',
    toneLevel: 'professional',
    emojiDensity: 'minimal',
    ctaStyle: 'subtle',
    topTopics: [],
    confidence: 0,
    captionFormat: 'spaced',
    captionLength: 'long',
    platformStyle: 'instagram',
    lineBreaks: 2,
    hashtagCount: 7,
    includeHook: true,
    includeCta: true,
    includeEmojisInText: true
  };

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

  // Topic preferences (performance-based learning)
  const topicPrefs = (preferences || []).filter((p: any) => p.key?.startsWith('topic:'));
  if (topicPrefs.length > 0) {
    defaults.topTopics = topicPrefs
      .sort((a: any, b: any) => (b.weight || 0) - (a.weight || 0))
      .slice(0, 5)
      .map((p: any) => p.key.replace('topic:', ''));
    confidence += Math.min(topicPrefs.length * 5, 20);
  }

  // Profile settings override behavior (Brand Profile Integration)
  if (profile) {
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
    // Caption style preferences from brain profile
    if (profile.caption_format) defaults.captionFormat = profile.caption_format;
    if (profile.caption_length) defaults.captionLength = profile.caption_length;
    if (profile.platform_style) defaults.platformStyle = profile.platform_style;
    if (profile.line_breaks !== undefined) defaults.lineBreaks = profile.line_breaks;
    if (profile.hashtag_count !== undefined) defaults.hashtagCount = profile.hashtag_count;
    if (profile.include_hook !== undefined) defaults.includeHook = profile.include_hook;
    if (profile.include_cta !== undefined) defaults.includeCta = profile.include_cta;
    if (profile.include_emojis_in_text !== undefined) defaults.includeEmojisInText = profile.include_emojis_in_text;
  }

  // Specialty adjustments
  if (specialties?.length > 0) {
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
    subtle: 'End with a soft, inviting question.',
    direct: 'Clear call-to-action telling readers what to do.',
    urgent: 'Create urgency with time-sensitive language.'
  };
  const lengthMap: Record<string, string> = {
    short: 'Keep caption under 150 characters.',
    medium: 'Caption should be 150-300 characters.',
    long: 'Caption should be 400-600 characters with full narrative.',
    very_long: 'Caption should be 600+ characters with rich storytelling.'
  };

  const parts = [
    `TONE: ${toneMap[d.toneLevel]}`,
    `EMOJIS: ${emojiMap[d.emojiDensity]}`,
    `CTA: ${ctaMap[d.ctaStyle]}`,
    `LENGTH: ${lengthMap[d.captionLength]}`,
    `HASHTAGS: Include exactly ${d.hashtagCount} hashtags.`,
    d.includeHook ? 'Start with an attention-grabbing hook.' : 'Skip the hook, start with main content.',
    d.includeEmojisInText ? 'Use emojis throughout the text where natural.' : 'Minimal emojis in text.'
  ];

  if (d.topTopics.length > 0) {
    parts.push(`TOPIC AFFINITY: Agent engages most with: ${d.topTopics.join(', ')}. Incorporate similar themes.`);
  }

  return parts.join('\n');
}

// Multi-expert system prompt for viral content generation
const POWER_UP_SYSTEM = `You are a panel of 3 elite social media experts creating viral real estate content:

🎯 VIRAL HOOK EXPERT: Creates scroll-stopping hooks using curiosity, emotion, and the 3-second rule
📖 STORYTELLING EXPERT: Writes LONG narrative captions (400-700+ characters minimum)
💡 ENGAGEMENT EXPERT: Optimizes CTAs for DMs, saves, comments

CAPTION REQUIREMENTS (CRITICAL):
- MINIMUM 400 characters, ideally 500-700
- Use \\n for line breaks throughout
- Multiple short paragraphs (1-2 sentences each)
- Emojis at START of new lines/sections
- Personal storytelling tone - write like a trusted friend
- Include transformation/value section
- End with strong CTA

CAPTION STRUCTURE:
[Hook - scroll stopping]\\n\\n
[Personal story/context - 2-3 paragraphs]\\n\\n
[Value/insight - bullet points with emojis]\\n\\n
[Transformation - what changes for them]\\n\\n
[Strong CTA]

EXAMPLE FORMAT:
"Stop scrolling—this one's different. 🛑\\n\\nI've been selling homes for 8 years. I've walked through thousands of properties. And I can count on one hand the times I've gotten actual chills.\\n\\nThis was one of those times.\\n\\nThe moment I stepped through that door, something felt different. The way the afternoon light poured through those floor-to-ceiling windows. The feel of space, of possibility, of HOME.\\n\\nYou know that feeling when you just... know?\\n\\n✨ 4 beds, 3.5 baths\\n✨ Chef's kitchen with waterfall island\\n✨ Primary suite that feels like a spa\\n\\nHomes like this don't sit. Last month I showed something similar—6 offers in 48 hours.\\n\\nIf you've been waiting for a sign, this is it.\\n\\nDM me 'TOUR' and I'll get you in first. 🏡"`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // SECURITY: Extract userId from JWT instead of trusting client input
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "Authorization required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the JWT and get the user
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    
    if (authError || !user) {
      console.error("Authentication failed:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = user.id;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const { powerUpId, actionType, inputs } = await req.json();

    console.log(`Executing power-up: ${actionType} for user: ${userId}`);

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // ========== ADVANCED FEATURE 1: Fetch Brand Profile & Brain Context ==========
    const [profileResult, brainProfileResult, preferencesResult, performanceResult, marketResearchResult] = await Promise.all([
      supabase.from("profiles").select("display_name, brand_tone, emoji_usage, specialties, service_areas").eq("user_id", userId).maybeSingle(),
      supabase.from("brain_profile").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("brain_preferences").select("key, weight, count").eq("user_id", userId).order("weight", { ascending: false }).limit(20),
      // ADVANCED FEATURE 4: Performance-Based Learning - fetch top performing content
      supabase.from("brain_performance").select("metrics, engagement_score, platform").eq("user_id", userId).order("engagement_score", { ascending: false }).limit(10),
      // ADVANCED FEATURE 3: Real-Time Market Context
      supabase.from("user_market_research").select("market_snapshot, hot_neighborhoods, top_content_ideas, avg_home_price").eq("user_id", userId).maybeSingle()
    ]);

    const profile = profileResult.data;
    const brainProfile = brainProfileResult.data;
    const preferences = preferencesResult.data || [];
    const performanceData = performanceResult.data || [];
    const marketResearch = marketResearchResult.data;

    // Build brain context for decisions
    const brainContext = {
      profile: brainProfile,
      preferences,
      specialties: profile?.specialties || []
    };

    // Compute brain decisions (Brand Profile Integration)
    const decisions = computeBrainDecisions(brainContext);
    const brandInstructions = decisionsToPromptInstructions(decisions);

    console.log(`Brain decisions computed - confidence: ${decisions.confidence}%, tone: ${decisions.toneLevel}`);

    // ========== ADVANCED FEATURE 3: Real-Time Market Context ==========
    let marketContext = "";
    if (marketResearch) {
      marketContext = `\n\nMARKET INTELLIGENCE (Use naturally in content):
- Market Snapshot: ${marketResearch.market_snapshot || "Active market"}
- Hot Neighborhoods: ${marketResearch.hot_neighborhoods?.join(", ") || "Various"}
- Average Home Price: ${marketResearch.avg_home_price || "Competitive"}
- Trending Content Ideas: ${marketResearch.top_content_ideas?.slice(0, 3).join("; ") || "Tips, updates, listings"}`;
    }

    // ========== ADVANCED FEATURE 4: Performance-Based Learning ==========
    let performanceContext = "";
    if (performanceData.length > 0) {
      const avgScore = performanceData.reduce((sum, p) => sum + (p.engagement_score || 0), 0) / performanceData.length;
      const topPlatforms = [...new Set(performanceData.slice(0, 3).map(p => p.platform))];
      performanceContext = `\n\nPERFORMANCE INSIGHTS (Optimize for what works):
- Top performing platforms: ${topPlatforms.join(", ")}
- Average engagement score: ${avgScore.toFixed(1)}
- Style that resonates: ${decisions.topTopics.length > 0 ? decisions.topTopics.join(", ") : "General real estate content"}`;
    }

    // Handle market_research action type with Perplexity
    if (actionType === "market_research") {
      const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
      if (!PERPLEXITY_API_KEY) {
        throw new Error("PERPLEXITY_API_KEY is not configured for market research");
      }

      const location = inputs["Location/Market"] || profile?.service_areas?.[0] || "local real estate market";
      const focus = inputs["Research Focus"] || "market trends and insights";

      const perplexityResponse = await fetch("https://api.perplexity.ai/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "sonar",
          messages: [
            {
              role: "system",
              content: "You are a real estate market research expert. Provide concise, actionable insights with specific data points and trends. Format with bullet points and clear sections."
            },
            {
              role: "user",
              content: `Provide comprehensive real estate market research for ${location} focused on: ${focus}. Include:
1. Current market conditions and trends
2. Key statistics (median prices, inventory, days on market)
3. Buyer/seller dynamics
4. Competitive landscape
5. Content ideas for social media based on these insights
6. 3 actionable takeaways for a real estate agent`
            }
          ],
          max_tokens: 1500,
          return_citations: true,
        }),
      });

      if (!perplexityResponse.ok) {
        const errorText = await perplexityResponse.text();
        console.error("Perplexity API error:", perplexityResponse.status, errorText);
        throw new Error(`Perplexity API error: ${perplexityResponse.status}`);
      }

      const perplexityData = await perplexityResponse.json();
      const researchContent = perplexityData.choices?.[0]?.message?.content || "No research data available";
      const citations = perplexityData.citations || [];

      return new Response(JSON.stringify({
        hook: `📊 Market Intelligence: ${location}`,
        caption: researchContent,
        hashtags: ["marketresearch", "realestate", "markettrends", "localmarket", "realtorlife", "marketupdate", "realestateagent"],
        impactScore: 85,
        whyThisWorks: "Real-time market data positions you as the local expert. Sharing valuable insights builds trust and attracts both buyers and sellers looking for a knowledgeable agent.",
        citations: citations,
        researchType: "market_research"
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build the prompt with all context
    const prompt = buildPrompt(actionType, inputs, profile);
    const specialtiesContext = profile?.specialties?.length 
      ? `\n\nAgent specializes in: ${profile.specialties.join(', ')}. Tailor content to highlight relevant expertise.`
      : '';

    // ========== ADVANCED FEATURE 2: Multiple Caption Styles ==========
    // Generate 3 different caption styles in a single call for user choice
    const fullSystemPrompt = `${POWER_UP_SYSTEM}

PERSONALIZATION RULES:
${brandInstructions}
${marketContext}
${performanceContext}
${specialtiesContext}`;

    console.log("Generating 3 caption styles with full context...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: fullSystemPrompt },
          { role: "user", content: `${prompt}\n\nGenerate 3 DIFFERENT caption styles:\n1. VIRAL HOOK STYLE - Bold, provocative, pattern-interrupt opening\n2. STORYTELLING STYLE - Personal narrative, emotional journey\n3. EDUCATIONAL STYLE - Value-first, tips and insights\n\nEach MUST be 400-700 characters with proper \\n line breaks.` }
        ],
        tools: [{
          type: "function",
          function: {
            name: "generate_power_up_content",
            description: "Generate 3 viral social media caption styles for real estate power-up",
            parameters: {
              type: "object",
              properties: {
                // Primary content (viral hook style - default)
                hook: { type: "string", description: "Scroll-stopping opening line under 15 words" },
                caption: { type: "string", description: "VIRAL HOOK STYLE caption 400-700 chars with \\n line breaks. Bold, provocative opening." },
                hashtags: { type: "array", items: { type: "string" }, description: "7-10 relevant hashtags without #" },
                impactScore: { type: "number", description: "Viral potential score 65-98" },
                whyThisWorks: { type: "string", description: "2-3 sentence explanation of why this will perform well" },
                script: { type: "string", description: "15-30 second video script if applicable" },
                // Alternative style 1: Storytelling
                caption_storytelling: { type: "string", description: "STORYTELLING STYLE caption 400-700 chars. Personal narrative, emotional journey." },
                hook_storytelling: { type: "string", description: "Story-focused hook line" },
                // Alternative style 2: Educational
                caption_educational: { type: "string", description: "EDUCATIONAL STYLE caption 400-700 chars. Value-first, tips and insights." },
                hook_educational: { type: "string", description: "Value-focused hook line" },
                // AI reasoning transparency
                aiInsights: { type: "string", description: "Brief explanation of personalization applied (brand tone, market data, performance patterns)" }
              },
              required: ["hook", "caption", "hashtags", "impactScore", "whyThisWorks", "caption_storytelling", "hook_storytelling", "caption_educational", "hook_educational"]
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_power_up_content" } }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response received with 3 caption styles");

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error("No tool call in response");
    }

    const content = JSON.parse(toolCall.function.arguments);

    // Structure response with all 3 caption styles for frontend selection
    const enhancedContent = {
      ...content,
      // Package all 3 styles for frontend to display
      captionStyles: [
        {
          id: "viral",
          name: "🔥 Viral Hook",
          description: "Bold, provocative, pattern-interrupt",
          hook: content.hook,
          caption: content.caption,
          recommended: true
        },
        {
          id: "storytelling",
          name: "📖 Storytelling",
          description: "Personal narrative, emotional journey",
          hook: content.hook_storytelling,
          caption: content.caption_storytelling,
          recommended: false
        },
        {
          id: "educational",
          name: "💡 Educational",
          description: "Value-first, tips and insights",
          hook: content.hook_educational,
          caption: content.caption_educational,
          recommended: false
        }
      ],
      // Include brain context info for transparency
      brainInsights: {
        confidence: decisions.confidence,
        appliedTone: decisions.toneLevel,
        appliedLength: decisions.captionLength,
        topPerformingTopics: decisions.topTopics.slice(0, 3),
        hasMarketData: !!marketResearch,
        hasPerformanceData: performanceData.length > 0
      }
    };

    // Log usage for learning
    try {
      await supabase.from("power_ups_usage").insert({
        user_id: userId,
        power_up_id: powerUpId,
        input_data: inputs,
        output_data: { impactScore: content.impactScore, style: "viral" },
        status: "completed",
        completed_at: new Date().toISOString()
      });
    } catch (logErr) {
      console.error("Failed to log power-up usage:", logErr);
    }

    return new Response(JSON.stringify(enhancedContent), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error in execute-power-up:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function buildPrompt(actionType: string, inputs: Record<string, string>, profile?: any): string {
  const agentName = profile?.display_name || "your real estate agent";
  const serviceAreas = profile?.service_areas?.join(", ") || "the local area";
  
  switch (actionType) {
    case "just_sold":
      return `Create a "Just Sold" celebration post for ${agentName}:
Property: ${inputs["Property Address"] || "Beautiful home"}
Sale Price: ${inputs["Sale Price"] || "Great price"}
Details: ${inputs["Additional Details (optional)"] || "Another happy client"}
Service Area: ${serviceAreas}

Make it celebratory, professional, and emotionally resonant. Tell the story of the journey. This is a WIN moment.`;

    case "new_listing":
      return `Create a "New Listing" announcement post for ${agentName}:
Property: ${inputs["Property Address"] || "Amazing property"}
Price: ${inputs["Listing Price"] || "Priced to sell"}
Features: ${inputs["Key Features"] || "Must-see features"}
Service Area: ${serviceAreas}

Create excitement and urgency. Paint a picture of the lifestyle. Make people feel like they're missing out if they don't act.`;

    case "open_house":
      return `Create an "Open House" invitation post for ${agentName}:
Property: ${inputs["Property Address"] || "Beautiful home"}
Date/Time: ${inputs["Date & Time"] || "This weekend"}
Notes: ${inputs["Special Notes (optional)"] || ""}
Service Area: ${serviceAreas}

Make it feel like an exclusive event they can't miss. Create FOMO. Paint a picture of what they'll experience.`;

    case "price_drop":
      return `Create a "Price Drop" alert post for ${agentName}:
Property: ${inputs["Property Address"] || "Amazing property"}
Original Price: ${inputs["Original Price"] || "Was higher"}
New Price: ${inputs["New Price"] || "Now reduced"}
Service Area: ${serviceAreas}

Emphasize the incredible value and create URGENCY. This is their chance. Someone will snap this up fast.`;

    case "market_update":
      return `Create a local market update post for ${agentName}:
Location: ${inputs["Location/Neighborhood"] || serviceAreas}
Focus: ${inputs["Focus Area (optional)"] || "Current trends"}

Position yourself as the local expert. Provide genuine value and insider knowledge. Make people want to follow you for more insights.`;

    case "neighborhood":
      return `Create a neighborhood spotlight post for ${agentName}:
Neighborhood: ${inputs["Neighborhood Name"] || "Great area"}
City: ${inputs["City/Region"] || serviceAreas}
Highlights: ${inputs["Highlights (optional)"] || "Amazing community"}

Showcase what makes this area special. Paint a picture of the lifestyle. Make people dream about living there.`;

    case "buyer_tips":
      return `Create a buyer tips post for ${agentName} targeting:
Audience: ${inputs["Target Audience"] || "Home buyers"}
Topic: ${inputs["Specific Topic (optional)"] || "Smart buying strategies"}
Service Area: ${serviceAreas}

Provide genuinely valuable, actionable advice. Position yourself as a trusted advisor. Make them want to work with you.`;

    case "seller_tips":
      return `Create a seller tips post for ${agentName} targeting:
Audience: ${inputs["Target Audience"] || "Home sellers"}
Topic: ${inputs["Specific Topic (optional)"] || "Maximize your sale"}
Service Area: ${serviceAreas}

Provide insider knowledge that feels exclusive. Show your expertise. Make them confident you're the right agent.`;

    case "weekly_pack":
      return `Create content for ${agentName}'s weekly content pack focused on:
Focus Areas: ${inputs["Focus Areas"] || "Market updates, tips, motivation"}
Properties: ${inputs["Any Specific Properties to Feature"] || "General content"}
Service Area: ${serviceAreas}

This should be engaging, value-packed content that keeps your audience coming back.`;

    case "listing_kit":
      return `Create the main announcement post for ${agentName}'s listing kit:
Property: ${inputs["Property Address"] || "Featured property"}
Price: ${inputs["Listing Price"] || "Attractive price"}
Features: ${inputs["Key Features & Selling Points"] || "Amazing features"}
Service Area: ${serviceAreas}

This is the HERO post. Make it irresistible. Paint the dream. Create urgency.`;

    default:
      return `Create engaging real estate social media content for ${agentName} based on: ${JSON.stringify(inputs)}
Service Area: ${serviceAreas}

Make it personal, valuable, and emotionally resonant. Write like a trusted friend sharing insider knowledge.`;
  }
}
