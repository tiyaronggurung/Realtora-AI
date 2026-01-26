import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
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

    // Note: userId from request body is ignored - we use the authenticated user's ID
    const { postId, caption, platformCaptions, platforms, mediaUrl } = await req.json();

    // Helper to get platform-specific caption (falls back to base caption)
    const getCaptionForPlatform = (platform: string): string => {
      if (platformCaptions && platformCaptions[platform]) {
        return platformCaptions[platform];
      }
      return caption;
    };

    console.log("Posting to social media:", { 
      postId, 
      platforms, 
      hasMedia: !!mediaUrl, 
      userId,
      hasPlatformCaptions: !!platformCaptions 
    });

    // Get user's social connections
    const { data: connections, error: connError } = await supabase
      .from('social_connections')
      .select('*')
      .eq('user_id', userId)
      .in('platform', platforms);

    if (connError) {
      console.error("Error fetching connections:", connError);
      throw new Error("Failed to fetch social connections");
    }

    const results: Record<string, { success: boolean; message: string }> = {};

    for (const platform of platforms) {
      const connection = connections?.find(c => c.platform === platform);
      
      console.log(`Processing platform: ${platform}`, {
        hasConnection: !!connection,
        page_id: connection?.page_id,
        hasToken: !!connection?.access_token,
      });
      
      if (!connection) {
        results[platform] = { success: false, message: "Not connected - please connect your account in Settings" };
        continue;
      }

      // Validate that we have a page_id for Facebook/Instagram
      if ((platform === 'facebook' || platform === 'instagram') && !connection.page_id) {
        console.error(`No page_id found for ${platform}. Connection:`, { 
          platform: connection.platform,
          page_id: connection.page_id,
          page_name: connection.page_name 
        });
        results[platform] = { success: false, message: "No page connected - please reconnect and select a page" };
        continue;
      }

      try {
        // Check if token is expired and refresh if needed
        if (connection.expires_at && new Date(connection.expires_at) < new Date()) {
          results[platform] = { success: false, message: "Token expired - please reconnect your account" };
          continue;
        }

        console.log(`Attempting to post to ${platform} with page_id: ${connection.page_id}`);

        // Post to the platform based on type - use platform-specific caption
        const platformCaption = getCaptionForPlatform(platform);
        console.log(`Using caption for ${platform}:`, platformCaption.substring(0, 100) + '...');
        
        switch (platform) {
          case 'facebook':
            if (mediaUrl) {
              const fbMediaResult = await postToFacebookWithMedia(connection, platformCaption, mediaUrl, supabase, userId);
              console.log('Facebook media post result:', fbMediaResult);
            } else {
              const fbResult = await postToFacebook(connection, platformCaption);
              console.log('Facebook text post result:', fbResult);
            }
            results[platform] = { success: true, message: "Posted successfully" };
            break;
            
          case 'instagram':
            if (!mediaUrl) {
              results[platform] = { success: false, message: "Instagram requires an image or video" };
            } else {
              const igResult = await postToInstagram(connection, platformCaption, mediaUrl, supabase, userId);
              console.log('Instagram post result:', igResult);
              results[platform] = { success: true, message: "Posted successfully" };
            }
            break;
            
          case 'tiktok':
            if (!mediaUrl) {
              results[platform] = { success: false, message: "TikTok requires video content" };
            } else {
              results[platform] = { success: false, message: "TikTok direct posting coming soon - download video and upload manually" };
            }
            break;
            
          case 'youtube':
            results[platform] = { success: false, message: "YouTube Shorts posting coming soon" };
            break;
            
          default:
            results[platform] = { success: false, message: "Platform not supported yet" };
        }
      } catch (platformError: unknown) {
        console.error(`Error posting to ${platform}:`, platformError);
        const msg = platformError instanceof Error ? platformError.message : "Unknown error";
        results[platform] = { success: false, message: msg };
      }
    }

    // Update the scheduled post status if postId provided
    if (postId) {
      const successCount = Object.values(results).filter(r => r.success).length;
      const status = successCount === platforms.length ? 'posted' : successCount > 0 ? 'partial' : 'failed';
      
      await supabase
        .from('scheduled_posts')
        .update({ 
          status,
          post_results: results
        })
        .eq('id', postId);
    }

    console.log("Posting results:", results);

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Error in post-to-social function:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Facebook text-only post
async function postToFacebook(connection: any, caption: string) {
  const response = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/feed`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: caption,
        access_token: connection.access_token,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    console.error("Facebook API error:", error);
    throw new Error(error.error?.message || 'Facebook post failed');
  }

  return response.json();
}

// Helper to convert base64 to public URL by uploading to Supabase storage
async function ensurePublicUrl(mediaUrl: string, supabase: any, userId: string): Promise<string> {
  // If it's already a public URL, return it
  if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
    console.log("Media is already a public URL");
    return mediaUrl;
  }
  
  // If it's a base64 data URL, upload to storage
  if (mediaUrl.startsWith('data:')) {
    console.log("Converting base64 to public URL via storage upload...");
    
    // Extract the base64 data and mime type
    const matches = mediaUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      throw new Error("Invalid base64 data URL format");
    }
    
    const mimeType = matches[1];
    const base64Data = matches[2];
    
    // Convert base64 to Uint8Array
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Generate unique filename
    const extension = mimeType.split('/')[1] || 'png';
    const fileName = `social-posts/${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${extension}`;
    
    // Upload to storage (use user-media bucket which exists)
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('user-media')
      .upload(fileName, bytes, {
        contentType: mimeType,
        upsert: true
      });
    
    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('user-media')
      .getPublicUrl(fileName);
    
    console.log("Image uploaded successfully, public URL:", publicUrl);
    return publicUrl;
  }
  
  throw new Error("Unsupported media URL format");
}

// Facebook post with image
async function postToFacebookWithMedia(connection: any, caption: string, mediaUrl: string, supabase: any, userId: string) {
  // Ensure we have a public URL (convert base64 if needed)
  const publicMediaUrl = await ensurePublicUrl(mediaUrl, supabase, userId);
  
  const response = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/photos`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: publicMediaUrl,
        caption: caption,
        access_token: connection.access_token,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    console.error("Facebook photo API error:", error);
    throw new Error(error.error?.message || 'Facebook photo post failed');
  }

  return response.json();
}

// Instagram post with media (requires Business Account)
async function postToInstagram(connection: any, caption: string, mediaUrl: string, supabase: any, userId: string) {
  // Ensure we have a public URL (convert base64 if needed)
  const publicMediaUrl = await ensurePublicUrl(mediaUrl, supabase, userId);
  
  // Step 1: Create media container
  const containerResponse = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/media`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: publicMediaUrl,
        caption: caption,
        access_token: connection.access_token,
      }),
    }
  );

  if (!containerResponse.ok) {
    const error = await containerResponse.json();
    console.error("Instagram container API error:", error);
    throw new Error(error.error?.message || 'Instagram media container creation failed');
  }

  const containerData = await containerResponse.json();
  const containerId = containerData.id;

  // Step 2: Publish the media
  const publishResponse = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/media_publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: containerId,
        access_token: connection.access_token,
      }),
    }
  );

  if (!publishResponse.ok) {
    const error = await publishResponse.json();
    console.error("Instagram publish API error:", error);
    throw new Error(error.error?.message || 'Instagram publish failed');
  }

  return publishResponse.json();
}
