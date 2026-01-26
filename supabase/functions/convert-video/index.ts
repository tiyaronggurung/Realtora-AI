import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Export preset definitions with target dimensions
type ExportPreset = 'instagram-reels' | 'tiktok' | 'youtube-shorts' | 'square' | 'landscape';

const PRESET_DIMENSIONS: Record<ExportPreset, { width: number; height: number; label: string }> = {
  'instagram-reels': { width: 1080, height: 1920, label: 'Instagram Reels' },
  'tiktok': { width: 1080, height: 1920, label: 'TikTok' },
  'youtube-shorts': { width: 1080, height: 1920, label: 'YouTube Shorts' },
  'square': { width: 1080, height: 1080, label: 'Square' },
  'landscape': { width: 1920, height: 1080, label: 'Landscape' },
};

interface ConversionRequest {
  sourceUrl: string;
  aspectRatio: string;
  exportPreset?: ExportPreset;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Generate a deterministic hash for idempotency
 * Now includes exportPreset to allow different presets for same source
 */
async function generateHash(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

/**
 * Map Cloudinary errors to user-friendly messages
 */
function mapCloudinaryError(error: string): string {
  const errorLower = error.toLowerCase();
  
  if (errorLower.includes('invalid api_key') || errorLower.includes('invalid signature')) {
    return 'Video service configuration error. Please contact support.';
  }
  if (errorLower.includes('file is too large') || errorLower.includes('resource_size')) {
    return 'Video file is too large. Try a shorter video or fewer photos.';
  }
  if (errorLower.includes('invalid video') || errorLower.includes('unsupported')) {
    return 'Video format not supported. Please try again.';
  }
  if (errorLower.includes('timeout') || errorLower.includes('timed out')) {
    return 'Video processing timed out. Please try again with a shorter video.';
  }
  if (errorLower.includes('rate limit') || errorLower.includes('too many')) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  if (errorLower.includes('network') || errorLower.includes('connection')) {
    return 'Network error during processing. Please check your connection and retry.';
  }
  
  return 'Video conversion failed. Please try again.';
}

/**
 * Generate a sanitized, human-friendly filename
 */
function generateFilename(metadata: Record<string, unknown> | undefined, preset: ExportPreset): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  
  // Try to get listing ID or address
  const listingId = metadata?.listingId as string;
  const address = metadata?.address as string;
  
  let identifier = 'video';
  if (listingId) {
    identifier = listingId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  } else if (address) {
    // Sanitize address: remove special chars, replace spaces with dashes
    identifier = address
      .toLowerCase()
      .replace(/[^a-zA-Z0-9\s]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 30);
  }
  
  return `realtora_${identifier}_${preset}_${date}.mp4`;
}

/**
 * Check if user is over their daily quota
 */
async function checkQuota(
  // deno-lint-ignore no-explicit-any
  adminClient: any,
  userId: string
): Promise<{ allowed: boolean; used: number; limit: number; resetTime: string }> {
  // Get user's subscription tier
  const { data: subscription } = await adminClient
    .from('user_subscriptions')
    .select('tier')
    .eq('user_id', userId)
    .maybeSingle();
  
  const plan = (subscription as { tier?: string })?.tier || 'free';
  
  // Get limit for plan
  const { data: limitData } = await adminClient
    .from('usage_limits')
    .select('daily_mp4_limit')
    .eq('plan', plan)
    .maybeSingle();
  
  const limit = (limitData as { daily_mp4_limit?: number })?.daily_mp4_limit ?? 3;
  
  // Count today's successful conversions
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  
  const { count } = await adminClient
    .from('video_jobs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'completed')
    .gte('created_at', todayStart.toISOString());
  
  const used = count ?? 0;
  
  // Calculate next reset time (midnight UTC)
  const tomorrow = new Date(todayStart);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  
  return {
    allowed: used < limit,
    used,
    limit,
    resetTime: tomorrow.toISOString(),
  };
}

/**
 * Upload video to Cloudinary and transcode to MP4 with:
 * - Target dimensions from preset
 * - H.264 codec with yuv420p pixel format
 * - Silent AAC audio track if source has no audio
 * - Faststart/moov atom optimization
 */
async function uploadAndTranscode(
  sourceUrl: string,
  cloudName: string,
  apiKey: string,
  apiSecret: string,
  preset: ExportPreset
): Promise<{ mp4Url: string; publicId: string }> {
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'video-lite';
  const dims = PRESET_DIMENSIONS[preset];
  
  // Cloudinary transformation chain:
  // - f_mp4: Output format
  // - vc_h264:main:3.1: H.264 Main profile Level 3.1 (great compatibility)
  // - c_pad,ar_${w}:${h},w_${w},h_${h}: Scale to exact dimensions with padding
  // - fps_30: Constant 30fps
  // - ac_1,af_48000: Audio codec settings - ensures AAC audio track
  // - q_auto:good: Auto quality (good balance)
  // Note: Cloudinary automatically adds silent audio track if source has none when ac_ is specified
  // Note: Cloudinary handles moov atom optimization by default for streaming
  
  // Build transformation with dimensions, audio, and codec settings
  // Using c_pad,ar_X:Y ensures correct aspect ratio with letterboxing if needed
  // ac_1 ensures mono audio track (adds silent if missing)
  // af_48000 sets 48kHz sample rate
  const eagerTransform = `f_mp4,vc_h264:main:3.1,c_pad,ar_${dims.width}:${dims.height},w_${dims.width},h_${dims.height},fps_30,ac_1,af_48000,q_auto:good`;
  
  // Generate signature for authenticated upload
  const signatureString = `eager=${eagerTransform}&folder=${folder}&resource_type=video&timestamp=${timestamp}${apiSecret}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(signatureString);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const signature = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  // Build form data for upload
  const formData = new FormData();
  formData.append('file', sourceUrl);
  formData.append('resource_type', 'video');
  formData.append('folder', folder);
  formData.append('timestamp', timestamp.toString());
  formData.append('api_key', apiKey);
  formData.append('signature', signature);
  formData.append('eager', eagerTransform);
  formData.append('eager_async', 'false'); // Wait for transformation

  console.log(`[convert-video] Uploading to Cloudinary with preset ${preset} (${dims.width}x${dims.height})...`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('[convert-video] Cloudinary error:', errorText);
    throw new Error(`Cloudinary upload failed: ${response.status} - ${errorText}`);
  }

  const result = await response.json();
  console.log('[convert-video] Cloudinary response:', JSON.stringify(result, null, 2));

  // Get the MP4 URL from eager transformations or construct it
  let mp4Url: string;
  if (result.eager && result.eager.length > 0 && result.eager[0].secure_url) {
    mp4Url = result.eager[0].secure_url;
  } else {
    // Fallback: construct MP4 URL from public_id with transformation
    mp4Url = `https://res.cloudinary.com/${cloudName}/video/upload/${eagerTransform}/${result.public_id}.mp4`;
  }

  return {
    mp4Url,
    publicId: result.public_id,
  };
}

/**
 * Ensure MP4 is saved to media library with proper filename and metadata (idempotent)
 */
async function ensureMediaLibraryRecord(
  // deno-lint-ignore no-explicit-any
  adminClient: any,
  userId: string,
  mp4Url: string,
  jobId: string,
  publicId: string,
  preset: ExportPreset,
  filename: string,
  metadata?: Record<string, unknown>
): Promise<{ success: boolean; mediaId?: string; error?: string }> {
  try {
    const dims = PRESET_DIMENSIONS[preset];
    
    // Check if record already exists for this job (by file_path)
    const { data: existing } = await adminClient
      .from('media_library')
      .select('id')
      .eq('user_id', userId)
      .eq('file_path', mp4Url)
      .maybeSingle();

    if (existing) {
      const existingRecord = existing as { id: string };
      console.log(`[convert-video] Media library record already exists: ${existingRecord.id}`);
      return { success: true, mediaId: existingRecord.id };
    }

    // Create new record with enriched metadata
    const { data: newMedia, error: mediaError } = await adminClient
      .from('media_library')
      .insert({
        user_id: userId,
        file_name: filename,
        file_path: mp4Url,
        file_type: 'video',
        mime_type: 'video/mp4',
        file_size: 0, // Unknown size for external URL
        property_address: (metadata as Record<string, unknown>)?.address as string || null,
        tags: ['generated', 'video', 'mp4', 'video-lite', 'exported', preset],
        ai_metadata: {
          exportPreset: preset,
          dimensions: dims,
          cloudinaryPublicId: publicId,
          jobId,
          motionMode: metadata?.motionMode,
          motionIntensity: metadata?.motionIntensity,
          transition: metadata?.transition,
          photoCount: metadata?.photoCount,
          endCardTemplate: metadata?.endCardTemplate,
        },
      })
      .select('id')
      .single();

    if (mediaError) {
      console.error('[convert-video] Failed to create media library entry:', mediaError);
      return { success: false, error: mediaError.message };
    }

    const newMediaRecord = newMedia as { id: string };
    console.log(`[convert-video] Created media library record: ${newMediaRecord.id}`);
    return { success: true, mediaId: newMediaRecord.id };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[convert-video] Media library save error:', errMsg);
    return { success: false, error: errMsg };
  }
}

/**
 * Get default preset based on aspect ratio
 */
function getDefaultPreset(aspectRatio: string): ExportPreset {
  switch (aspectRatio) {
    case '9:16':
      return 'instagram-reels';
    case '1:1':
      return 'square';
    case '16:9':
      return 'landscape';
    default:
      return 'instagram-reels';
  }
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate auth
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Get user from JWT
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    const userId = claimsData.claims.sub as string;

    // Parse request
    const { sourceUrl, aspectRatio, exportPreset, idempotencyKey, metadata }: ConversionRequest = await req.json();

    if (!sourceUrl) {
      return new Response(
        JSON.stringify({ error: 'Missing sourceUrl' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine export preset (use provided or default based on aspect ratio)
    const preset: ExportPreset = exportPreset || getDefaultPreset(aspectRatio);
    const dims = PRESET_DIMENSIONS[preset];

    // Admin client for DB operations
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // ===== QUOTA CHECK =====
    const quotaCheck = await checkQuota(adminClient, userId);
    console.log(`[convert-video] Quota check for user ${userId}: used=${quotaCheck.used}, limit=${quotaCheck.limit}`);
    
    if (!quotaCheck.allowed) {
      console.log(`[convert-video] User ${userId} is over quota`);
      return new Response(
        JSON.stringify({
          error: 'quota_exceeded',
          message: `You've reached your daily limit of ${quotaCheck.limit} MP4 conversions. Resets at ${quotaCheck.resetTime}.`,
          quota: {
            used: quotaCheck.used,
            limit: quotaCheck.limit,
            resetTime: quotaCheck.resetTime,
          },
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate idempotency key including preset to allow different presets for same source
    const idemKey = idempotencyKey || await generateHash(`${userId}:${sourceUrl}:${preset}`);

    // Generate human-friendly filename
    const filename = generateFilename(metadata, preset);

    console.log(`[convert-video] Processing with preset=${preset}, dims=${dims.width}x${dims.height}, filename=${filename}`);

    // ===== IDEMPOTENCY CHECK =====
    // Look for existing job with same source URL AND preset
    const { data: existingJobs } = await adminClient
      .from('video_jobs')
      .select('id, status, progress, output_url, error, metadata')
      .eq('user_id', userId)
      .eq('source_url', sourceUrl)
      .in('status', ['processing', 'completed'])
      .order('created_at', { ascending: false })
      .limit(10);

    // Find job with matching preset
    const matchingJob = existingJobs?.find(job => {
      const jobMetadata = job.metadata as Record<string, unknown>;
      return jobMetadata?.exportPreset === preset;
    });

    if (matchingJob) {
      console.log(`[convert-video] Found existing job ${matchingJob.id} with matching preset ${preset}, status ${matchingJob.status}`);

      if (matchingJob.status === 'completed' && matchingJob.output_url) {
        // Already completed - ensure media library record exists
        const jobMetadata = matchingJob.metadata as Record<string, unknown>;
        const cloudinaryPublicId = jobMetadata?.cloudinaryPublicId as string || '';
        
        await ensureMediaLibraryRecord(
          adminClient,
          userId,
          matchingJob.output_url,
          matchingJob.id,
          cloudinaryPublicId,
          preset,
          filename,
          metadata
        );

        return new Response(
          JSON.stringify({
            success: true,
            jobId: matchingJob.id,
            status: 'completed',
            mp4Url: matchingJob.output_url,
            filename,
            exportPreset: preset,
            dimensions: dims,
            reused: true,
            quota: {
              used: quotaCheck.used,
              limit: quotaCheck.limit,
              remaining: quotaCheck.limit - quotaCheck.used,
            },
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (matchingJob.status === 'processing') {
        // Still processing - return existing job
        return new Response(
          JSON.stringify({
            success: true,
            jobId: matchingJob.id,
            status: 'processing',
            progress: matchingJob.progress,
            filename,
            exportPreset: preset,
            dimensions: dims,
            reused: true,
            quota: {
              used: quotaCheck.used,
              limit: quotaCheck.limit,
              remaining: quotaCheck.limit - quotaCheck.used,
            },
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Get Cloudinary credentials
    const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
    const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
    const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      console.error('[convert-video] Missing Cloudinary credentials');
      return new Response(
        JSON.stringify({ error: 'Video service not configured. Please contact support.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create new job record
    const { data: job, error: jobError } = await adminClient
      .from('video_jobs')
      .insert({
        user_id: userId,
        source_url: sourceUrl,
        status: 'processing',
        progress: 10,
        metadata: {
          idempotencyKey: idemKey,
          aspectRatio,
          exportPreset: preset,
          dimensions: dims,
          filename,
          ...metadata,
        },
      })
      .select()
      .single();

    if (jobError) {
      console.error('[convert-video] Failed to create job:', jobError);
      return new Response(
        JSON.stringify({ error: 'Failed to start conversion. Please try again.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[convert-video] Created job ${job.id} for user ${userId}`);

    // Update progress
    await adminClient
      .from('video_jobs')
      .update({ progress: 30 })
      .eq('id', job.id);

    try {
      // Upload and transcode via Cloudinary with preset dimensions
      const { mp4Url, publicId } = await uploadAndTranscode(
        sourceUrl,
        cloudName,
        apiKey,
        apiSecret,
        preset
      );

      console.log(`[convert-video] Transcoding complete: ${mp4Url}`);

      // Update job as complete
      await adminClient
        .from('video_jobs')
        .update({
          status: 'completed',
          progress: 100,
          output_url: mp4Url,
          metadata: {
            ...(job.metadata as object),
            cloudinaryPublicId: publicId,
          },
        })
        .eq('id', job.id);

      // Ensure media library record exists (idempotent) with proper filename
      const mediaResult = await ensureMediaLibraryRecord(
        adminClient,
        userId,
        mp4Url,
        job.id,
        publicId,
        preset,
        filename,
        metadata
      );

      return new Response(
        JSON.stringify({
          success: true,
          jobId: job.id,
          status: 'completed',
          mp4Url,
          filename,
          exportPreset: preset,
          dimensions: dims,
          mediaId: mediaResult.mediaId,
          mediaSaved: mediaResult.success,
          mediaSaveError: mediaResult.error,
          quota: {
            used: quotaCheck.used + 1,
            limit: quotaCheck.limit,
            remaining: quotaCheck.limit - quotaCheck.used - 1,
          },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );

    } catch (transcodeError) {
      const rawError = transcodeError instanceof Error ? transcodeError.message : 'Unknown error';
      const userError = mapCloudinaryError(rawError);
      console.error('[convert-video] Transcoding failed:', rawError);

      await adminClient
        .from('video_jobs')
        .update({
          status: 'failed',
          progress: 0,
          error: userError,
          metadata: {
            ...(job.metadata as object),
            rawError, // Keep raw error for debugging
          },
        })
        .eq('id', job.id);

      return new Response(
        JSON.stringify({
          success: false,
          jobId: job.id,
          status: 'failed',
          error: userError,
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error: unknown) {
    const rawError = error instanceof Error ? error.message : 'Unknown error';
    const userError = mapCloudinaryError(rawError);
    console.error('[convert-video] Error:', rawError);
    return new Response(
      JSON.stringify({ error: userError }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
