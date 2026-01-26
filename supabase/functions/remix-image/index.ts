import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageUrl, remixType, brandColors, overlayText } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log("Remixing image:", { remixType, imageUrl: imageUrl?.substring(0, 50) + "..." });

    // Build the remix instruction based on type
    let remixInstruction = "";
    switch (remixType) {
      case "smart_crop":
        remixInstruction = "Intelligently crop this image for optimal social media composition. Focus on the most visually interesting area. Create a 9:16 vertical crop perfect for Instagram Reels and TikTok.";
        break;
      case "enhance_lighting":
        remixInstruction = "Enhance the lighting of this real estate photo. Brighten dark areas, add warmth, make it look more inviting and professional. Keep it natural-looking.";
        break;
      case "background_blur":
        remixInstruction = "Add a professional depth-of-field effect. Slightly blur the background while keeping the main subject sharp. This creates a cinematic, high-end real estate photography look.";
        break;
      case "brand_overlay":
        const colorText = brandColors?.primary ? `using brand color ${brandColors.primary}` : "";
        const textContent = overlayText ? `Add text overlay: "${overlayText}"` : "Add a subtle professional watermark area in the corner";
        remixInstruction = `Transform this into a branded real estate marketing image ${colorText}. ${textContent}. Keep it elegant and professional.`;
        break;
      case "golden_hour":
        remixInstruction = "Transform this image to have golden hour lighting. Add warm, golden tones as if shot during sunset. Make it feel aspirational and dreamy.";
        break;
      case "magazine_style":
        remixInstruction = "Transform this into a magazine-quality real estate photo. Enhance colors, add subtle HDR effect, make it look like it belongs in Architectural Digest.";
        break;
      default:
        remixInstruction = "Enhance this real estate image to look more professional and eye-catching for social media marketing.";
    }

    // Use Gemini Image model to remix
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: remixInstruction
              },
              {
                type: "image_url",
                image_url: { url: imageUrl }
              }
            ]
          }
        ],
        modalities: ["image", "text"]
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI remix error:", response.status, errorText);
      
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
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const remixedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (!remixedImageUrl) {
      throw new Error("No image generated in response");
    }

    console.log("Image remixed successfully");

    return new Response(JSON.stringify({ 
      success: true, 
      remixedImage: remixedImageUrl,
      remixType
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in remix-image function:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
