import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SceneImage {
  imageUrl: string;
  index: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { images, listingAddress, listingFeatures } = await req.json() as {
      images: SceneImage[];
      listingAddress?: string;
      listingFeatures?: string;
    };

    if (!images || images.length === 0) {
      throw new Error("No images provided");
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Generating captions for ${images.length} images`);

    // Process images in parallel batches of 3 to avoid rate limits
    const batchSize = 3;
    const allCaptions: { index: number; caption: string }[] = [];

    for (let i = 0; i < images.length; i += batchSize) {
      const batch = images.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async ({ imageUrl, index }) => {
        try {
          const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${LOVABLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [
                {
                  role: "system",
                  content: `You are a professional real estate copywriter. Generate a SHORT, punchy video caption for a property photo. 

RULES:
- Maximum 5-6 words
- Use title case
- Be specific to what you see (room type, standout feature)
- Sound premium but not over the top
- No emojis
- No quotes

EXAMPLES OF GOOD CAPTIONS:
"Gourmet Kitchen with Marble Counters"
"Spa-Like Master Bath Retreat"
"Open Concept Living Space"
"Chef's Kitchen Island Seating"
"Resort-Style Pool & Cabana"
"Grand Two-Story Foyer"
"Covered Patio Entertainment Area"
"Private Backyard Oasis"
"Stunning Mountain Views"
"Cozy Fireplace Living Room"

${listingAddress ? `Property: ${listingAddress}` : ''}
${listingFeatures ? `Features to highlight: ${listingFeatures}` : ''}

Return ONLY the caption text, nothing else.`
                },
                {
                  role: "user",
                  content: [
                    {
                      type: "text",
                      text: "Generate a short, professional video caption for this property photo."
                    },
                    {
                      type: "image_url",
                      image_url: { url: imageUrl }
                    }
                  ]
                }
              ],
              max_tokens: 50,
              temperature: 0.7,
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error(`AI error for image ${index}:`, response.status, errorText);
            
            if (response.status === 429) {
              return { index, caption: "Beautiful Space" };
            }
            if (response.status === 402) {
              return { index, caption: "Stunning Feature" };
            }
            return { index, caption: "Property Highlight" };
          }

          const data = await response.json();
          let caption = data.choices?.[0]?.message?.content?.trim() || "Beautiful Space";
          
          // Clean up the caption - remove quotes if present
          caption = caption.replace(/^["']|["']$/g, '').trim();
          
          // Limit length
          if (caption.length > 45) {
            caption = caption.split(' ').slice(0, 6).join(' ');
          }
          
          console.log(`Image ${index}: "${caption}"`);
          return { index, caption };
        } catch (error) {
          console.error(`Error processing image ${index}:`, error);
          return { index, caption: "Property Feature" };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      allCaptions.push(...batchResults);
      
      // Small delay between batches to avoid rate limits
      if (i + batchSize < images.length) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    // Sort by index to maintain order
    allCaptions.sort((a, b) => a.index - b.index);

    return new Response(JSON.stringify({ 
      success: true, 
      captions: allCaptions.map(c => c.caption)
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in generate-scene-captions:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
