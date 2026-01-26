import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { specialties, serviceAreas, brandTone, favoriteCategories } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const specialtiesText = specialties?.length > 0 
      ? `Specialties: ${specialties.join(", ")}` 
      : "General real estate";
    
    const areasText = serviceAreas?.length > 0 
      ? `Service areas: ${serviceAreas.join(", ")}` 
      : "Various markets";

    // Build personalized focus based on favorite template categories
    const favoritesText = favoriteCategories?.length > 0
      ? `\n\nIMPORTANT: This user has shown preference for these content types: ${favoriteCategories.join(", ")}. 
Prioritize generating topics that match these categories. For example:
- If they like "2026" templates: focus more on 2026 planning, predictions, market forecasts
- If they like "reel" templates: suggest topics perfect for short video content
- If they like "carousel" templates: suggest topics that work well as multi-slide content
- If they like "image" templates: suggest topics that work for single image posts`
      : "";

    const systemPrompt = `You are a real estate content strategist who creates viral, engaging content ideas for real estate agents. 
Generate topic suggestions focused on 2026 planning, predictions, and strategies.
Consider upcoming market trends, new year goals, and forward-thinking content that resonates with home buyers and sellers planning for 2026.
${favoritesText}`;

    const userPrompt = `Generate 6 unique, creative content topic ideas for a real estate agent with this profile:
${specialtiesText}
${areasText}
Brand tone: ${brandTone || "professional"}
${favoriteCategories?.length > 0 ? `\nPreferred content styles: ${favoriteCategories.join(", ")} (weight these categories more heavily)` : ""}

For each topic, provide:
1. A compelling title (hook-style, under 60 characters)
2. A brief description of what the content should cover (1-2 sentences)
3. Category: one of "listing", "market", "tips", or "lifestyle"
4. Trending score: 1-100 based on likely engagement potential

Return as JSON array with objects containing: title, description, category, trendingScore

Focus specifically on 2026 PLANNING content such as:
- 2026 real estate market predictions
- New Year property investment strategies
- 2026 home buying/selling timelines
- Mortgage rate forecasts for 2026
- Best time to buy/sell in 2026
- 2026 housing market outlook
- Planning your move in 2026
- 2026 home renovation trends
- Real estate goals for the new year
- 2026 neighborhood growth predictions

Make topics specific to 2026 planning and actionable, not generic.`;

    console.log("Calling Lovable AI for topic generation...");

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
          { role: "user", content: userPrompt },
        ],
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

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content in AI response");
    }

    console.log("AI Response:", content);

    // Parse JSON from response
    let topics;
    try {
      // Handle markdown-wrapped JSON
      let jsonStr = content;
      if (content.includes("```json")) {
        jsonStr = content.split("```json")[1].split("```")[0].trim();
      } else if (content.includes("```")) {
        jsonStr = content.split("```")[1].split("```")[0].trim();
      }
      topics = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Error parsing AI response:", parseError);
      // Fallback topics
      topics = [
        {
          title: "2026 Market Predictions You Need to Know",
          description: "Breaking down expert forecasts for home prices, inventory, and buyer demand in 2026.",
          category: "market",
          trendingScore: 92,
        },
        {
          title: "Best Month to Buy a Home in 2026",
          description: "Timing your purchase for maximum savings and selection based on 2026 market cycles.",
          category: "tips",
          trendingScore: 88,
        },
        {
          title: "2026 Mortgage Rate Outlook: What to Expect",
          description: "Expert predictions on interest rates and how to plan your financing strategy.",
          category: "market",
          trendingScore: 85,
        },
        {
          title: "Planning Your 2026 Home Sale Timeline",
          description: "Month-by-month guide to preparing, listing, and selling your home in the new year.",
          category: "tips",
          trendingScore: 82,
        },
        {
          title: "Hot Neighborhoods to Watch in 2026",
          description: "Up-and-coming areas with strong growth potential and investment opportunities.",
          category: "lifestyle",
          trendingScore: 78,
        },
        {
          title: "2026 Home Renovation Trends Worth Investing In",
          description: "Updates that will add the most value and appeal to your property this year.",
          category: "lifestyle",
          trendingScore: 75,
        },
      ];
    }

    return new Response(
      JSON.stringify({ topics }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in generate-topics function:", error);
    const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
