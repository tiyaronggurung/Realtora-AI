import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get user's Canva connection
    const { data: connection, error: connError } = await supabase
      .from('canva_connections')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (connError || !connection) {
      return new Response(JSON.stringify({ error: 'Canva not connected' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { action, designId, type, pageIndex } = await req.json();

    if (action === 'list') {
      // Fetch user's designs or brand templates from Canva API
      const isTemplates = type === 'templates';
      const endpoint = isTemplates 
        ? 'https://api.canva.com/rest/v1/brand-templates'
        : 'https://api.canva.com/rest/v1/designs';
      
      console.log(`Fetching Canva ${isTemplates ? 'brand templates' : 'designs'}...`);
      
      const response = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${connection.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Canva API error:', errorText);
        
        // If token expired, return specific error
        if (response.status === 401) {
          return new Response(JSON.stringify({ error: 'Canva token expired', needsReauth: true }), {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        
        // Check for missing scopes error
        if (errorText.includes('missing_scope') || errorText.includes('Missing scopes')) {
          return new Response(JSON.stringify({ 
            error: 'Missing required scopes. Please enable brandtemplate:content:read and brandtemplate:meta:read in your Canva Developer Portal, then reconnect Canva.',
            missingScopes: true 
          }), {
            status: 200, // Return 200 so frontend can read the response
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        
        // Brand templates require Canva for Teams
        if (response.status === 403 && isTemplates) {
          return new Response(JSON.stringify({ 
            error: 'Brand Templates require Canva for Teams subscription',
            requiresTeams: true 
          }), {
            status: 200, // Return 200 so frontend can read the response
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        
        throw new Error(`Canva API error: ${response.status}`);
      }

      const data = await response.json();
      console.log(`Found ${data.items?.length || 0} ${isTemplates ? 'templates' : 'designs'}`);

      return new Response(JSON.stringify({ 
        designs: data.items || [],
        isTemplates 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // New action: Get all pages of a design
    if (action === 'get-pages') {
      if (!designId) {
        return new Response(JSON.stringify({ error: 'Design ID required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      console.log(`Fetching pages for Canva design ${designId}...`);

      // Export all pages to get thumbnails - Canva API returns all page URLs on export
      const exportResponse = await fetch(`https://api.canva.com/rest/v1/exports`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${connection.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          design_id: designId,
          format: {
            type: 'png',
            quality: 'regular', // Lower quality for preview
          },
        }),
      });

      if (!exportResponse.ok) {
        const errorText = await exportResponse.text();
        console.error('Canva export error:', errorText);
        throw new Error(`Export failed: ${exportResponse.status}`);
      }

      const exportData = await exportResponse.json();
      const exportId = exportData.job?.id;

      if (!exportId) {
        throw new Error('No export job ID returned');
      }

      console.log(`Preview export job started: ${exportId}`);

      // Poll for export completion
      let pageUrls: string[] = [];
      let attempts = 0;
      const maxAttempts = 15;

      while (pageUrls.length === 0 && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;

        const statusResponse = await fetch(`https://api.canva.com/rest/v1/exports/${exportId}`, {
          headers: {
            'Authorization': `Bearer ${connection.access_token}`,
          },
        });

        if (!statusResponse.ok) {
          console.error('Export status check failed');
          continue;
        }

        const statusData = await statusResponse.json();
        console.log(`Export status: ${statusData.job?.status}, pages: ${statusData.job?.urls?.length || 0}`);

        if (statusData.job?.status === 'success' && statusData.job?.urls?.length > 0) {
          pageUrls = statusData.job.urls;
        } else if (statusData.job?.status === 'failed') {
          throw new Error('Export job failed');
        }
      }

      if (pageUrls.length === 0) {
        throw new Error('Export timed out');
      }

      console.log(`Found ${pageUrls.length} pages`);

      return new Response(JSON.stringify({ 
        pages: pageUrls.map((url, index) => ({
          index,
          previewUrl: url,
        })),
        totalPages: pageUrls.length,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'export') {
      if (!designId) {
        return new Response(JSON.stringify({ error: 'Design ID required' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const selectedPage = typeof pageIndex === 'number' ? pageIndex : null;
      console.log(`Exporting Canva design ${designId}${selectedPage !== null ? ` (page ${selectedPage + 1})` : ''}...`);

      // Start export job - include pages array if specific page requested
      const exportBody: any = {
        design_id: designId,
        format: {
          type: 'png',
          quality: 'professional',
        },
      };

      // If specific page requested, add pages parameter
      if (selectedPage !== null) {
        exportBody.pages = [selectedPage + 1]; // Canva uses 1-based page indexing
      }

      const exportResponse = await fetch(`https://api.canva.com/rest/v1/exports`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${connection.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(exportBody),
      });

      if (!exportResponse.ok) {
        const errorText = await exportResponse.text();
        console.error('Canva export error:', errorText);
        throw new Error(`Export failed: ${exportResponse.status}`);
      }

      const exportData = await exportResponse.json();
      const exportId = exportData.job?.id;
      
      if (!exportId) {
        throw new Error('No export job ID returned');
      }

      console.log(`Export job started: ${exportId}`);

      // Poll for export completion (max 30 seconds)
      let exportUrl = null;
      let attempts = 0;
      const maxAttempts = 15;

      while (!exportUrl && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;

        const statusResponse = await fetch(`https://api.canva.com/rest/v1/exports/${exportId}`, {
          headers: {
            'Authorization': `Bearer ${connection.access_token}`,
          },
        });

        if (!statusResponse.ok) {
          console.error('Export status check failed');
          continue;
        }

        const statusData = await statusResponse.json();
        console.log(`Export status: ${statusData.job?.status}`);

        if (statusData.job?.status === 'success' && statusData.job?.urls?.length > 0) {
          exportUrl = statusData.job.urls[0];
        } else if (statusData.job?.status === 'failed') {
          throw new Error('Export job failed');
        }
      }

      if (!exportUrl) {
        throw new Error('Export timed out');
      }

      console.log('Export completed, downloading image...');

      // Download the exported image
      const imageResponse = await fetch(exportUrl);
      if (!imageResponse.ok) {
        throw new Error('Failed to download exported image');
      }

      const imageBlob = await imageResponse.arrayBuffer();
      const fileName = `canva-${designId}-${Date.now()}.png`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('user-media')
        .upload(filePath, imageBlob, {
          contentType: 'image/png',
          upsert: false,
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('user-media')
        .getPublicUrl(filePath);

      // Save to media library
      const { data: mediaEntry, error: mediaError } = await supabase
        .from('media_library')
        .insert({
          user_id: user.id,
          file_name: fileName,
          file_path: filePath,
          file_type: 'image',
          mime_type: 'image/png',
          file_size: imageBlob.byteLength,
          tags: ['canva', 'imported'],
          description: `Imported from Canva design ${designId}`,
        })
        .select()
        .single();

      if (mediaError) {
        console.error('Media library insert error:', mediaError);
        throw new Error(`Failed to save to media library: ${mediaError.message}`);
      }

      console.log('Design imported successfully:', mediaEntry.id);

      return new Response(JSON.stringify({ 
        success: true, 
        mediaItem: mediaEntry,
        publicUrl: urlData.publicUrl,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
