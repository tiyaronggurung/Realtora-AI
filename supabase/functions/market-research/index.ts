import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MarketResearchRequest {
  query: string;
  type: 'market_trends' | 'neighborhood_info' | 'content_ideas' | 'competitor_analysis' | 'viral_content' | 'onboarding_research';
  location?: string;
  zipCode?: string;
}

interface PerplexityResponse {
  id: string;
  model: string;
  choices: {
    message: {
      role: string;
      content: string;
    };
  }[];
  citations?: string[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('PERPLEXITY_API_KEY');
    if (!apiKey) {
      console.error('PERPLEXITY_API_KEY not configured');
      throw new Error('Perplexity API key not configured');
    }

    const { query, type, location, zipCode } = await req.json() as MarketResearchRequest;
    console.log(`Market research request: type=${type}, location=${location}, zipCode=${zipCode}`);

    // Build contextual system prompt based on research type
    let systemPrompt = 'You are a real estate market research expert. ';
    let userPrompt = query;

    switch (type) {
      case 'market_trends':
        systemPrompt += 'Provide current real estate market trends, price movements, and investment opportunities. Focus on actionable insights for real estate agents.';
        userPrompt = `What are the latest real estate market trends ${location ? `in ${location}` : ''}${zipCode ? ` (ZIP: ${zipCode})` : ''}? Include: current median prices, price trends, days on market, and market predictions. ${query}`;
        break;

      case 'neighborhood_info':
        systemPrompt += 'Provide comprehensive neighborhood information including demographics, amenities, schools, safety, and lifestyle factors. Be specific and data-driven.';
        userPrompt = `Give me detailed neighborhood information for ${location || 'this area'}${zipCode ? ` (ZIP: ${zipCode})` : ''}. Include: schools ratings, crime statistics, nearby amenities, transportation, and lifestyle characteristics. ${query}`;
        break;

      case 'content_ideas':
        systemPrompt += 'Generate viral social media content ideas for real estate agents. Focus on trending topics that resonate with home buyers and sellers.';
        userPrompt = `What are the top trending real estate content topics ${location ? `for ${location}` : 'right now'}? Include: social media hooks, video ideas, and engagement strategies that real estate agents can use. ${query}`;
        break;

      case 'competitor_analysis':
        systemPrompt += 'Analyze real estate marketing strategies and identify what top-performing agents are doing. Provide actionable competitive insights.';
        userPrompt = `What marketing strategies are working best for real estate agents ${location ? `in ${location}` : 'right now'}? Include: content types, platforms, messaging, and differentiation strategies. ${query}`;
        break;

      case 'viral_content':
        systemPrompt += `You are analyzing viral real estate content and competitor activity. Provide structured data about:
1. VIRAL POSTS: What real estate content is going viral right now in this area (TikTok, Instagram, YouTube)
2. COMPETITOR ACTIVITY: Estimate how active real estate agents are posting in this ZIP code area
3. HOT TOPICS: Top 5 trending topics that are getting engagement
4. CONTENT GAPS: What content is missing that agents could create
Format your response with clear sections using ** headers ** and bullet points. Be specific with numbers when possible.`;
        userPrompt = `Analyze real estate social media activity and viral content ${location ? `for ${location}` : ''}${zipCode ? ` (ZIP code: ${zipCode})` : ''}. 

Find:
1. What real estate content is currently viral/trending in this area on TikTok, Instagram Reels, and YouTube Shorts
2. Estimate competitor agent posting activity and engagement levels
3. The top 5 hot topics getting the most engagement
4. Content opportunities other agents are missing

Be specific and include actual examples when possible. ${query}`;
        break;

      case 'onboarding_research':
        systemPrompt += `You are providing a personalized market briefing for a real estate agent who just signed up. Create an exciting, motivating overview that makes them feel confident about their market. 
        
IMPORTANT: The agent has selected specific specialties - tailor ALL insights specifically to these niches. If they selected "Luxury" and "Waterfront", focus on luxury waterfront properties. If they selected "First-Time Buyers" and "Condos", focus on affordable condos for first-time buyers.

Format response as JSON with these fields:
        - marketSnapshot: Brief 2-sentence market overview SPECIFIC to their selected specialties
        - avgHomePrice: Approximate average home price for their specialty niche as a formatted string (e.g. "$450,000")
        - hotNeighborhoods: Array of 3-5 neighborhoods that are best for their specific specialties
        - topContentIdeas: Array of 5 content ideas that combine their location AND all their specialties creatively
        - competitorInsight: One sentence about competition in their specific niche(s)
        - uniqueAngle: A suggested unique positioning angle that leverages ALL their selected specialties together`;
        userPrompt = `Create a personalized real estate market briefing for a new agent in ${location || 'their area'}${zipCode ? ` (ZIP: ${zipCode})` : ''}. 

THEIR SELECTED SPECIALTIES: ${query || 'general real estate'}

Create insights that specifically combine their location with ALL of their specialties. For example, if they're in Miami with Luxury + Waterfront + Investment specialties, focus on luxury waterfront investment properties in Miami.

Return ONLY valid JSON, no markdown.`;
        break;
    }

    console.log('Calling Perplexity API...');
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 1500,
        temperature: 0.3,
        search_recency_filter: 'month', // Get recent data
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Perplexity API error:', errorText);
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const data = await response.json() as PerplexityResponse;
    console.log('Perplexity response received successfully');

    const result = {
      content: data.choices[0]?.message?.content || '',
      citations: data.citations || [],
      type,
      location,
      zipCode,
      timestamp: new Date().toISOString(),
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Market research error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch market research';
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        content: null,
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
