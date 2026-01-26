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
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Processing scheduled posts at:", new Date().toISOString());

    // Find posts that are due (scheduled_for <= now and status = 'pending')
    const { data: duePosts, error: fetchError } = await supabase
      .from('scheduled_posts')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .limit(10); // Process 10 at a time to avoid timeout

    if (fetchError) {
      console.error("Error fetching due posts:", fetchError);
      throw fetchError;
    }

    if (!duePosts || duePosts.length === 0) {
      console.log("No posts due for processing");
      return new Response(JSON.stringify({ processed: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Found ${duePosts.length} posts to process`);

    const results: { postId: string; success: boolean; details: any }[] = [];

    for (const post of duePosts) {
      try {
        // Mark as processing to avoid double-posting
        await supabase
          .from('scheduled_posts')
          .update({ status: 'processing' })
          .eq('id', post.id);

        // Get user's social connections
        const { data: connections } = await supabase
          .from('social_connections')
          .select('*')
          .eq('user_id', post.user_id)
          .in('platform', post.platforms);

        const postResults: Record<string, { success: boolean; message: string }> = {};

        for (const platform of post.platforms) {
          const connection = connections?.find(c => c.platform === platform);
          
          if (!connection) {
            postResults[platform] = { success: false, message: "Not connected" };
            continue;
          }

          // Check if token is expired
          if (connection.expires_at && new Date(connection.expires_at) < new Date()) {
            postResults[platform] = { success: false, message: "Token expired" };
            continue;
          }

          try {
            switch (platform) {
              case 'facebook':
                if (post.media_url) {
                  await postToFacebookWithMedia(connection, post.caption || post.content, post.media_url);
                } else {
                  await postToFacebook(connection, post.caption || post.content);
                }
                postResults[platform] = { success: true, message: "Posted" };
                break;
                
              case 'instagram':
                if (!post.media_url) {
                  postResults[platform] = { success: false, message: "Requires media" };
                } else {
                  await postToInstagram(connection, post.caption || post.content, post.media_url);
                  postResults[platform] = { success: true, message: "Posted" };
                }
                break;
                
              default:
                postResults[platform] = { success: false, message: "Not supported" };
            }
          } catch (platformError: unknown) {
            const msg = platformError instanceof Error ? platformError.message : "Failed";
            postResults[platform] = { success: false, message: msg };
          }
        }

        // Determine final status
        const successCount = Object.values(postResults).filter(r => r.success).length;
        const finalStatus = successCount === post.platforms.length ? 'posted' : 
                           successCount > 0 ? 'partial' : 'failed';

        // Update post with results
        await supabase
          .from('scheduled_posts')
          .update({ 
            status: finalStatus,
            post_results: postResults,
            updated_at: new Date().toISOString()
          })
          .eq('id', post.id);

        results.push({ postId: post.id, success: successCount > 0, details: postResults });
        console.log(`Post ${post.id} processed with status: ${finalStatus}`);

      } catch (postError: unknown) {
        console.error(`Error processing post ${post.id}:`, postError);
        
        await supabase
          .from('scheduled_posts')
          .update({ 
            status: 'failed',
            post_results: { error: postError instanceof Error ? postError.message : "Unknown error" }
          })
          .eq('id', post.id);

        results.push({ postId: post.id, success: false, details: { error: String(postError) } });
      }
    }

    console.log(`Processed ${results.length} posts`);

    return new Response(JSON.stringify({ 
      processed: results.length,
      results 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: unknown) {
    console.error("Error in process-scheduled-posts:", error);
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
    throw new Error(error.error?.message || 'Facebook post failed');
  }
  return response.json();
}

// Facebook post with image
async function postToFacebookWithMedia(connection: any, caption: string, mediaUrl: string) {
  const response = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/photos`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: mediaUrl,
        caption: caption,
        access_token: connection.access_token,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Facebook photo post failed');
  }
  return response.json();
}

// Instagram post with media
async function postToInstagram(connection: any, caption: string, mediaUrl: string) {
  // Step 1: Create media container
  const containerResponse = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/media`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: mediaUrl,
        caption: caption,
        access_token: connection.access_token,
      }),
    }
  );

  if (!containerResponse.ok) {
    const error = await containerResponse.json();
    throw new Error(error.error?.message || 'Instagram container failed');
  }

  const containerData = await containerResponse.json();

  // Step 2: Publish
  const publishResponse = await fetch(
    `https://graph.facebook.com/v18.0/${connection.page_id}/media_publish`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: containerData.id,
        access_token: connection.access_token,
      }),
    }
  );

  if (!publishResponse.ok) {
    const error = await publishResponse.json();
    throw new Error(error.error?.message || 'Instagram publish failed');
  }
  return publishResponse.json();
}
