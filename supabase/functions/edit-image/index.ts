import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Safety constraints for real estate image editing
const SAFETY_CONSTRAINTS = `
CRITICAL SAFETY RULES - You MUST follow these:
1. NEVER generate, add, or modify people in any way
2. NEVER add false property features (pools, extra rooms, garages, basements, decks that don't exist)
3. NEVER make structural changes that misrepresent the property (adding floors, expanding rooms)
4. NEVER add luxury features that don't exist (hot tubs, fireplaces, built-in appliances)
5. ONLY remove unwanted objects (trash, vehicles, clutter, personal items, lawn equipment)
6. ONLY add natural elements (grass, sky, landscaping improvements within existing space)
7. ONLY enhance existing features (clean up, repair visual imperfections)
8. Keep all edits realistic and truthful to the actual property
`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action, imageUrl, maskDataUrl, mode, prompt, sourceMediaId, editHistory } = body;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Handle save action separately
    if (action === "save") {
      return await handleSave(
        imageUrl,
        sourceMediaId,
        editHistory,
        SUPABASE_URL!,
        SUPABASE_SERVICE_ROLE_KEY!,
        req
      );
    }

    // Validate inputs for edit action
    // For "describe" mode, mask is not required
    if (!imageUrl || !mode) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: imageUrl, mode" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // For erase/inpaint modes, mask is required
    if ((mode === "erase" || mode === "inpaint") && !maskDataUrl) {
      return new Response(
        JSON.stringify({ error: "Mask is required for erase/inpaint modes" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // For describe and inpaint modes, prompt is required
    if ((mode === "describe" || mode === "inpaint") && !prompt) {
      return new Response(
        JSON.stringify({ error: "Prompt is required for this mode" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Processing image edit:", { mode, hasPrompt: !!prompt, hasMask: !!maskDataUrl });

    // Build the edit instruction based on mode
    let editInstruction = "";
    if (mode === "erase") {
      editInstruction = `
${SAFETY_CONSTRAINTS}

TASK: Look at the white areas in the mask image - these indicate what the user wants REMOVED.
Remove the objects/elements in the masked area and fill with appropriate background that matches the surrounding area naturally.
Make the edit seamless and undetectable. The result should look like those objects were never there.
Do NOT add anything new - only remove and fill naturally.
`;
    } else if (mode === "inpaint") {
      editInstruction = `
${SAFETY_CONSTRAINTS}

TASK: Look at the white areas in the mask image - these indicate where the user wants to ADD or REPLACE content.
The user wants to add: "${prompt}"

Replace the masked area with what the user described, making sure it:
1. Follows all safety rules above (no people, no false features)
2. Blends naturally with the surrounding image
3. Has correct lighting, perspective, and scale
4. Looks realistic and professional

If the user's request violates safety rules, instead just clean up the masked area naturally.
`;
    } else if (mode === "describe") {
      editInstruction = `
${SAFETY_CONSTRAINTS}

TASK: Apply the following edit to the ENTIRE image based on the user's description:
"${prompt}"

Guidelines:
1. Follow all safety rules above (no people, no false property features)
2. Apply the edit naturally across the whole image
3. Maintain the original composition and perspective
4. Make changes look realistic and professional
5. If the request is for lighting/color changes (e.g., "make it brighter", "golden hour"), apply uniformly
6. If the request is for style changes (e.g., "make it look warmer"), adjust colors/tones appropriately

If the user's request violates safety rules, return the image with only safe enhancements applied.
`;
    }

    // Build message content - include mask only for erase/inpaint modes
    const messageContent: Array<{ type: string; text?: string; image_url?: { url: string } }> = [
      { type: "text", text: editInstruction },
      { type: "image_url", image_url: { url: imageUrl } },
    ];

    // Add mask for erase/inpaint modes
    if (maskDataUrl && (mode === "erase" || mode === "inpaint")) {
      messageContent.push({ type: "image_url", image_url: { url: maskDataUrl } });
    }

    // Call Gemini with image (+ optional mask) for editing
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
            content: messageContent,
          },
        ],
        modalities: ["image", "text"],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI edit error:", response.status, errorText);

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Credits required. Please add credits to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const editedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!editedImageUrl) {
      console.error("No image in response:", JSON.stringify(data).substring(0, 500));
      throw new Error("No edited image generated");
    }

    console.log("Image edited successfully");

    return new Response(
      JSON.stringify({
        success: true,
        editedImageUrl,
        mode,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in edit-image function:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function handleSave(
  imageUrl: string,
  sourceMediaId: string | undefined,
  editHistory: Array<{ mode: string; prompt?: string }>,
  supabaseUrl: string,
  serviceRoleKey: string,
  req: Request
) {
  try {
    // Get user from auth header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    
    // Decode JWT to get user ID
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid auth token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Convert base64 to blob and upload to storage
    let storagePath: string;
    let uploadedUrl: string;

    if (imageUrl.startsWith("data:")) {
      // It's base64, upload to storage
      const base64Data = imageUrl.split(",")[1];
      const mimeMatch = imageUrl.match(/data:([^;]+);/);
      const mimeType = mimeMatch?.[1] || "image/png";
      const extension = mimeType.split("/")[1] || "png";
      
      const binaryData = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));
      const fileName = `ai-edit-${Date.now()}.${extension}`;
      storagePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("user-media")
        .upload(storagePath, binaryData, {
          contentType: mimeType,
          upsert: false,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        throw new Error("Failed to upload edited image");
      }

      const { data: urlData } = supabase.storage.from("user-media").getPublicUrl(storagePath);
      uploadedUrl = urlData.publicUrl;
    } else {
      // It's already a URL, use as-is
      uploadedUrl = imageUrl;
      storagePath = imageUrl;
    }

    // Calculate file size from base64 if available
    const fileSize = imageUrl.startsWith("data:")
      ? Math.round((imageUrl.length * 3) / 4)
      : 0;

    // Insert into media_library with parent reference and AI Generated category tag
    const { data: mediaRecord, error: insertError } = await supabase
      .from("media_library")
      .insert({
        user_id: user.id,
        file_name: `AI Edit - ${new Date().toLocaleDateString()}`,
        file_path: storagePath,
        file_type: "image",
        mime_type: "image/png",
        file_size: fileSize,
        tags: ["ai-generated", "ai-edit"],
        ai_metadata: {
          source_type: "ai_editor",
          category: "AI Generated",
          parent_media_id: sourceMediaId || null,
          edit_history: editHistory,
          edited_at: new Date().toISOString(),
        },
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Media insert error:", insertError);
      throw new Error("Failed to save to media library");
    }

    console.log("Saved edited image to media library:", mediaRecord.id);

    return new Response(
      JSON.stringify({
        success: true,
        mediaId: mediaRecord.id,
        imageUrl: uploadedUrl,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Save error:", error);
    const message = error instanceof Error ? error.message : "Failed to save";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
}
