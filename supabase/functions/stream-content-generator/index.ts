import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Platform-specific style guides
const platformStyles: Record<string, string> = {
  instagram: `
INSTAGRAM STYLE:
- Use line breaks between paragraphs (hit enter twice)
- Start paragraphs with emojis when appropriate
- Use vertical spacing for readability
- Include a mix of short punchy lines and longer narrative
- End with dot breaks before hashtags:
.
.
.
- Hashtags at the very end (7-15 hashtags)
- Mix of popular and niche hashtags`,

  facebook: `
FACEBOOK STYLE:
- Write in flowing paragraphs (less line breaks than Instagram)
- More conversational and story-focused
- Longer sentences are okay
- Can use emojis sparingly within text
- No hashtag stacking at end (use 2-3 hashtags naturally in text or none)
- Focus on engagement questions at the end
- Encourage comments and shares`,

  linkedin: `
LINKEDIN STYLE:
- Professional but personable tone
- Use line breaks for key points
- Start with a hook that speaks to professionals
- Include business insights or lessons learned
- Minimal emoji use (1-2 max, professional ones only)
- End with a thought-provoking question
- 3-5 relevant hashtags maximum`,

  tiktok: `
TIKTOK STYLE:
- Super short and punchy
- Maximum 150 characters for captions
- Use trending hashtags
- Include a call-to-action (follow, like, comment)
- Casual, Gen-Z friendly language
- Emojis are great
- Reference the video content directly`,

  universal: `
UNIVERSAL STYLE:
- Balanced approach that works everywhere
- Moderate line breaks for readability
- Professional but approachable tone
- 5-7 hashtags at the end
- Works across all platforms with minor tweaks`
};

// Caption format guides
const formatStyles: Record<string, string> = {
  spaced: `
FORMAT: SPACED (Instagram-style)
- Use multiple line breaks between paragraphs
- Each thought gets its own line
- Plenty of white space for easy reading
- Use:
  
  Like this with space between thoughts
  
  And another paragraph here`,

  continuous: `
FORMAT: CONTINUOUS (Facebook-style)
- Write in flowing paragraphs
- Minimal line breaks
- More like traditional writing
- Natural sentence flow within paragraphs
- Like this where everything flows together in a more traditional paragraph style that keeps the reader engaged without visual breaks.`,

  mixed: `
FORMAT: MIXED
- Combine both styles strategically
- Use spaced format for lists and key points
- Use continuous for storytelling sections
- Best of both worlds approach`
};

// Length guides
const lengthGuides: Record<string, string> = {
  short: 'Keep caption under 150 characters. Punchy and direct.',
  medium: 'Caption should be 150-300 characters. Balanced and engaging.',
  long: 'Caption should be 300-600 characters. Room for storytelling.',
  very_long: 'Caption should be 600+ characters. Full narrative with multiple sections.'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { prompt, contentType, brandTone, brainContext } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Streaming content generation:", { prompt, contentType, brainContext });

    // Extract caption style preferences
    const captionFormat = brainContext?.captionFormat || 'spaced';
    const captionLength = brainContext?.captionLength || 'medium';
    const platformStyle = brainContext?.platformStyle || 'instagram';
    const lineBreaks = brainContext?.lineBreaks ?? 2;
    const hashtagCount = brainContext?.hashtagCount ?? 7;
    const includeHook = brainContext?.includeHook ?? true;
    const includeCta = brainContext?.includeCta ?? true;
    const includeEmojisInText = brainContext?.includeEmojisInText ?? true;

    const brandContext = brandTone ? `Brand tone: ${brandTone}` : '';
    const specialtiesContext = brainContext?.specialties?.length 
      ? `Agent specialties: ${brainContext.specialties.join(', ')}. Create content that resonates with ${brainContext.specialties[0]} market clients.`
      : '';
    
    const brainHints = brainContext ? `
User preferences:
- Tone: ${brainContext.tone || 'professional'}
- Emoji level: ${brainContext.emojiLevel || 'moderate'}
- CTA style: ${brainContext.ctaStyle || 'subtle'}
- Top topics: ${brainContext.topTopics?.join(', ') || 'general real estate'}
${specialtiesContext}` : '';

    // Build caption style instructions
    const captionStyleInstructions = `
CAPTION STYLE REQUIREMENTS:
${platformStyles[platformStyle] || platformStyles.universal}

${formatStyles[captionFormat] || formatStyles.spaced}

LENGTH REQUIREMENT: ${lengthGuides[captionLength] || lengthGuides.medium}

LINE BREAKS: Use approximately ${lineBreaks} blank lines between major sections.
HASHTAG COUNT: Include exactly ${hashtagCount} hashtags.
${includeHook ? 'HOOK: YES - Start with a scroll-stopping hook' : 'HOOK: NO - Skip the separate hook, start with the main content'}
${includeCta ? 'CTA: YES - End with a clear call-to-action' : 'CTA: NO - End naturally without a pushy CTA'}
${includeEmojisInText ? 'EMOJIS: Use emojis strategically throughout the text' : 'EMOJIS: Minimal to no emojis in the main text'}
`;

    const systemPrompt = `You are a panel of 3 elite social media experts creating viral real estate content.

🎯 VIRAL HOOK EXPERT: Creates scroll-stopping hooks using the 3-second rule
📖 STORYTELLING EXPERT: Writes engaging narrative captions tailored to platform
💡 ENGAGEMENT EXPERT: Optimizes CTAs, hashtags, and formatting

${brandContext}
${brainHints}

${captionStyleInstructions}

Generate a single high-quality content piece. Stream your response naturally.

FORMAT YOUR RESPONSE EXACTLY LIKE THIS:
${includeHook ? '\nHOOK: [Scroll-stopping hook - max 15 words, use curiosity/emotion]\n' : ''}
CAPTION: [Write the caption following ALL the style requirements above]

HASHTAGS: [${hashtagCount} relevant hashtags, comma-separated]

IMPACT: [Score 1-100 based on viral potential]

SCRIPT: [15-30 second conversational video script]`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Create ${contentType || 'image post'} content about: ${prompt}\n\nRemember to follow all the caption style requirements exactly as specified.` }
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI Gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    return new Response(response.body, {
      headers: { 
        ...corsHeaders, 
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      },
    });
  } catch (error) {
    console.error("Error in stream-content-generator:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});