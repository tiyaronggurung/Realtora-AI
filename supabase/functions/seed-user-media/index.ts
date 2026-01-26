import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// List of starter media files to copy for new users
// These should exist in the 'starter-media' bucket
// 10 high-quality sample property images for new users
const STARTER_MEDIA_FILES = [
  { name: 'sample-property-1.jpg', type: 'image/jpeg', tags: ['sample', 'exterior', 'front'] },
  { name: 'sample-property-2.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'living-room'] },
  { name: 'sample-property-3.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'kitchen'] },
  { name: 'sample-property-4.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'bedroom'] },
  { name: 'sample-property-5.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'bathroom'] },
  { name: 'sample-property-6.jpg', type: 'image/jpeg', tags: ['sample', 'exterior', 'backyard'] },
  { name: 'sample-property-7.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'dining'] },
  { name: 'sample-property-8.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'office'] },
  { name: 'sample-property-9.jpg', type: 'image/jpeg', tags: ['sample', 'exterior', 'pool'] },
  { name: 'sample-property-10.jpg', type: 'image/jpeg', tags: ['sample', 'interior', 'master-suite'] },
];

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json();

    if (!user_id) {
      throw new Error("user_id is required");
    }

    console.log(`Seeding starter media for user: ${user_id}`);

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const copiedFiles = [];
    const errors = [];

    for (const file of STARTER_MEDIA_FILES) {
      try {
        // Download from starter-media bucket
        const { data: fileData, error: downloadError } = await supabase.storage
          .from('starter-media')
          .download(file.name);

        if (downloadError) {
          console.log(`Starter file not found: ${file.name}, skipping...`);
          continue;
        }

        // Generate unique filename for user
        const timestamp = Date.now();
        const userFileName = `${user_id}/${timestamp}-${file.name}`;

        // Upload to user-media bucket
        const { error: uploadError } = await supabase.storage
          .from('user-media')
          .upload(userFileName, fileData, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          console.error(`Failed to upload ${file.name}:`, uploadError);
          errors.push({ file: file.name, error: uploadError.message });
          continue;
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('user-media')
          .getPublicUrl(userFileName);

        // Create media_library entry
        const { error: dbError } = await supabase
          .from('media_library')
          .insert({
            user_id,
            file_name: file.name,
            file_path: userFileName,
            file_type: file.type,
            file_size: fileData.size,
            tags: file.tags,
            is_starter: true, // Mark as starter content
          });

        if (dbError) {
          console.error(`Failed to create media_library entry for ${file.name}:`, dbError);
          errors.push({ file: file.name, error: dbError.message });
          continue;
        }

        copiedFiles.push(file.name);
        console.log(`Successfully seeded: ${file.name}`);

      } catch (fileError) {
        console.error(`Error processing ${file.name}:`, fileError);
        errors.push({ file: file.name, error: String(fileError) });
      }
    }

    console.log(`Seeding complete. Copied: ${copiedFiles.length}, Errors: ${errors.length}`);

    return new Response(
      JSON.stringify({
        success: true,
        copied: copiedFiles,
        errors: errors.length > 0 ? errors : undefined,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error seeding user media:", error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
