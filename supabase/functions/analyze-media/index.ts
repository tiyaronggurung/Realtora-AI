import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageUrl, mediaId, userId } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Analyzing media:", { mediaId, imageUrl: imageUrl?.substring(0, 50) + "..." });

    // Use Gemini Vision to analyze the image
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a real estate media analyst. Analyze images and return structured metadata.

Return ONLY valid JSON with this exact structure:
{
  "location_type": "interior" | "exterior" | "aerial" | "mixed",
  "room_type": "kitchen" | "living_room" | "bedroom" | "bathroom" | "dining_room" | "office" | "garage" | "pool" | "backyard" | "front_yard" | "entrance" | "hallway" | "basement" | "attic" | "balcony" | "patio" | "full_home" | "neighborhood" | "other",
  "orientation": "horizontal" | "vertical" | "square",
  "people_present": true | false,
  "quality_score": 1-100,
  "lighting": "natural" | "artificial" | "mixed" | "golden_hour" | "dusk",
  "staging": "staged" | "lived_in" | "vacant" | "under_construction",
  "architectural_style": "modern" | "traditional" | "contemporary" | "farmhouse" | "colonial" | "mediterranean" | "craftsman" | "industrial" | "minimalist" | "luxury" | "other",
  "key_features": ["feature1", "feature2"],
  "mood": "warm" | "bright" | "cozy" | "elegant" | "inviting" | "professional" | "dramatic",
  "best_for_platforms": ["instagram", "facebook", "tiktok", "youtube"],
  "suggested_content_types": ["reel", "post", "story", "carousel", "listing_tour", "market_update"],
  "suggested_hooks": ["hook idea 1", "hook idea 2"]
}`
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this real estate image and provide detailed metadata for content creation."
              },
              {
                type: "image_url",
                image_url: { url: imageUrl }
              }
            ]
          }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI analysis error:", response.status, errorText);
      
      if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please try again later.");
      }
      if (response.status === 402) {
        throw new Error("Payment required. Please add credits.");
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    console.log("AI analysis response received");

    // Parse the JSON response
    let aiMetadata;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiMetadata = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Return fallback metadata
      aiMetadata = {
        location_type: "interior",
        room_type: "other",
        orientation: "horizontal",
        people_present: false,
        quality_score: 70,
        lighting: "natural",
        staging: "staged",
        architectural_style: "modern",
        key_features: [],
        mood: "professional",
        best_for_platforms: ["instagram", "facebook"],
        suggested_content_types: ["post", "story"],
        suggested_hooks: []
      };
    }

    // Update the media library entry with AI metadata
    if (mediaId && userId) {
      const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);
      
      const { error: updateError } = await supabase
        .from('media_library')
        .update({ ai_metadata: aiMetadata })
        .eq('id', mediaId)
        .eq('user_id', userId);

      if (updateError) {
        console.error("Failed to update media metadata:", updateError);
      } else {
        console.log("Media metadata updated successfully");
      }
    }

    return new Response(JSON.stringify({ 
      success: true, 
      metadata: aiMetadata 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in analyze-media function:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
