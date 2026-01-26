import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Tier limits: reels per week
const TIER_LIMITS = {
  free: 0,
  pro: 5,
  agency: Infinity
};

// Rate limiting config
const RATE_LIMIT = {
  maxGenerations: 3,    // max generations per window
  windowMinutes: 10,    // time window in minutes
  agencyDailyCap: 50    // "fair use" daily cap for agency tier
};

// Error codes for frontend normalization
const ERROR_CODES = {
  RATE_LIMITED: 'RATE_LIMITED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED', 
  RETRY_LIMIT_EXCEEDED: 'RETRY_LIMIT_EXCEEDED',
  LUMA_FAILED: 'LUMA_FAILED',
  TIMEOUT: 'TIMEOUT',
  AUTH_ERROR: 'AUTH_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  SERVER_ERROR: 'SERVER_ERROR'
};

interface LumaGenerationResponse {
  id: string;
  state: string;
  created_at: string;
  video?: {
    url: string;
  };
  // Dream Machine status payloads often return the output URL under assets.video
  // (string URL or occasionally an object with a url field).
  assets?: {
    video?: string | { url?: string } | null;
    [key: string]: unknown;
  };
  failure_reason?: string;
}

function extractLumaVideoUrl(statusData: unknown): string | undefined {
  const s: any = statusData as any;

  const candidates: unknown[] = [
    s?.video?.url,
    s?.assets?.video,
    s?.assets?.video?.url,
    s?.output?.video?.url,
    s?.outputs?.video?.url,
  ];

  for (const c of candidates) {
    if (typeof c === 'string' && c.startsWith('http')) return c;
    if (c && typeof c === 'object' && typeof (c as any).url === 'string') {
      const url = (c as any).url as string;
      if (url.startsWith('http')) return url;
    }
  }

  return undefined;
}

// Check rate limiting
async function checkRateLimit(
  supabase: any,
  userId: string,
  tier: string
): Promise<{ allowed: boolean; retryAfterMinutes?: number; message?: string; code?: string }> {
  const now = new Date();
  
  // Check short-term rate limit (3 per 10 minutes)
  const windowStart = new Date(now.getTime() - RATE_LIMIT.windowMinutes * 60 * 1000);
  
  const { count: recentCount } = await supabase
    .from('ai_reels_usage')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', windowStart.toISOString())
    .in('status', ['pending', 'processing', 'completed']);
  
  if ((recentCount || 0) >= RATE_LIMIT.maxGenerations) {
    // Calculate retry time
    const { data: oldestRecent } = await supabase
      .from('ai_reels_usage')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', windowStart.toISOString())
      .in('status', ['pending', 'processing', 'completed'])
      .order('created_at', { ascending: true })
      .limit(1)
      .single();
    
    const oldestTime = oldestRecent ? new Date(oldestRecent.created_at) : now;
    const unlockTime = new Date(oldestTime.getTime() + RATE_LIMIT.windowMinutes * 60 * 1000);
    const retryAfterMinutes = Math.ceil((unlockTime.getTime() - now.getTime()) / 60000);
    
    return {
      allowed: false,
      retryAfterMinutes: Math.max(1, retryAfterMinutes),
      message: `Rate limit reached. Try again in ${Math.max(1, retryAfterMinutes)} minute${retryAfterMinutes > 1 ? 's' : ''}.`,
      code: ERROR_CODES.RATE_LIMITED
    };
  }
  
  // Check daily cap for agency tier (fair use)
  if (tier === 'agency') {
    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    
    const { count: dailyCount } = await supabase
      .from('ai_reels_usage')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', dayStart.toISOString())
      .in('status', ['pending', 'processing', 'completed']);
    
    if ((dailyCount || 0) >= RATE_LIMIT.agencyDailyCap) {
      return {
        allowed: false,
        message: `Daily fair-use limit reached (${RATE_LIMIT.agencyDailyCap} reels). Limit resets at midnight.`,
        code: ERROR_CODES.RATE_LIMITED
      };
    }
  }
  
  return { allowed: true };
}

// Check if this is a retry bypassing rate limits
async function checkRetryValidity(
  supabase: any,
  userId: string,
  parentReelId: string | null
): Promise<{ valid: boolean; message?: string; code?: string }> {
  if (!parentReelId) return { valid: true };
  
  // Check if the parent reel exists and belongs to this user
  const { data: parentReel, error } = await supabase
    .from('ai_reels_usage')
    .select('id, retry_count, user_id')
    .eq('id', parentReelId)
    .single();
  
  if (error || !parentReel) {
    return { 
      valid: false, 
      message: 'Invalid parent reel reference.',
      code: ERROR_CODES.INVALID_INPUT
    };
  }
  
  if (parentReel.user_id !== userId) {
    return { 
      valid: false, 
      message: 'Cannot retry another user\'s reel.',
      code: ERROR_CODES.AUTH_ERROR
    };
  }
  
  // Check retry count limit
  const MAX_RETRIES = 2;
  if ((parentReel.retry_count || 0) >= MAX_RETRIES) {
    return { 
      valid: false, 
      message: 'Maximum retries reached for this reel. Please start a new generation.',
      code: ERROR_CODES.RETRY_LIMIT_EXCEEDED
    };
  }
  
  return { valid: true };
}

// Update status with timestamp tracking
async function updateReelStatus(
  supabase: any,
  filter: { luma_generation_id?: string; id?: string; user_id?: string },
  updates: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  console.log('[AI Reel] updateReelStatus: filter=', filter, 'updates=', updates);
  
  let query = supabase.from('ai_reels_usage').update({
    ...updates,
    status_updated_at: new Date().toISOString()
  });
  
  if (filter.luma_generation_id) {
    query = query.eq('luma_generation_id', filter.luma_generation_id);
  }
  if (filter.id) {
    query = query.eq('id', filter.id);
  }
  if (filter.user_id) {
    query = query.eq('user_id', filter.user_id);
  }
  
  const { data, error } = await query.select();
  
  if (error) {
    console.error('[AI Reel] updateReelStatus: FAILED', error);
    return { success: false, error: error.message };
  }
  
  console.log('[AI Reel] updateReelStatus: SUCCESS, updated rows=', data?.length || 0);
  return { success: true };
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID().substring(0, 8);
  console.log(`[${requestId}] generate-ai-reel: Request received, method=${req.method}`);
  
  if (req.method === 'OPTIONS') {
    console.log(`[${requestId}] CORS preflight handled`);
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LUMA_API_KEY = Deno.env.get('LUMA_API_KEY');
    if (!LUMA_API_KEY) {
      console.error(`[${requestId}] LUMA_API_KEY not configured!`);
      throw new Error('LUMA_API_KEY not configured');
    }
    console.log(`[${requestId}] LUMA_API_KEY present (length: ${LUMA_API_KEY.length})`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from JWT
    const authHeader = req.headers.get('Authorization');
    console.log(`[${requestId}] Auth header present: ${!!authHeader}`);
    
    if (!authHeader) {
      console.error(`[${requestId}] No auth header!`);
      return new Response(JSON.stringify({
        error: 'Authentication required',
        code: ERROR_CODES.AUTH_ERROR
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error(`[${requestId}] Auth error:`, authError?.message || 'No user');
      return new Response(JSON.stringify({
        error: 'Invalid token',
        code: ERROR_CODES.AUTH_ERROR
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const userId = user.id;
    console.log(`[${requestId}] Authenticated user: ${userId}`);
    
    const body = await req.json();
    const { action, imageUrl, prompt, generationId, parentReelId, hookId, intensity } = body;
    console.log(`[${requestId}] Action: ${action}, imageUrl: ${imageUrl?.substring(0, 50) || 'none'}..., generationId: ${generationId || 'none'}`);

    // Check user's subscription tier
    const { data: subscription, error: subError } = await supabase
      .from('user_subscriptions')
      .select('tier, status')
      .eq('user_id', userId)
      .single();

    console.log(`[${requestId}] Subscription:`, subscription, 'error:', subError?.message);
    
    const tier = subscription?.tier || 'free';
    const weeklyLimit = TIER_LIMITS[tier as keyof typeof TIER_LIMITS] ?? 0;
    console.log(`[${requestId}] Tier: ${tier}, weeklyLimit: ${weeklyLimit}`);

    if (action === 'check-usage') {
      console.log(`[${requestId}] check-usage: Starting...`);
      
      // Get usage for current week
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const { count, error: countError } = await supabase
        .from('ai_reels_usage')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', weekStart.toISOString())
        .in('status', ['pending', 'processing', 'completed']);

      console.log(`[${requestId}] check-usage: Weekly count=${count}, error=${countError?.message}`);

      // Check for quota overrides (admin-granted credits)
      const now = new Date().toISOString();
      const { data: overrides, error: overrideError } = await supabase
        .from('ai_reels_quota_overrides')
        .select('delta')
        .eq('user_id', userId)
        .or(`expires_at.is.null,expires_at.gt.${now}`);
      
      console.log(`[${requestId}] check-usage: Overrides=`, overrides, 'error=', overrideError?.message);
      
      const overrideBonus = (overrides || []).reduce((sum: number, o: { delta: number }) => sum + o.delta, 0);

      // Also check rate limit status
      const rateCheck = await checkRateLimit(supabase, userId, tier);
      console.log(`[${requestId}] check-usage: Rate limit check=`, rateCheck);

      const effectiveLimit = weeklyLimit === Infinity ? Infinity : weeklyLimit + overrideBonus;
      const used = count || 0;

      const response = {
        used,
        limit: effectiveLimit === Infinity ? -1 : effectiveLimit, // -1 for unlimited
        remaining: effectiveLimit === Infinity ? -1 : Math.max(0, effectiveLimit - used),
        tier,
        rateLimited: !rateCheck.allowed,
        retryAfterMinutes: rateCheck.retryAfterMinutes,
        overrideBonus
      };
      
      console.log(`[${requestId}] check-usage: Response=`, response);

      return new Response(JSON.stringify(response), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'generate') {
      console.log(`[${requestId}] generate: Starting generation flow...`);
      
      // Check rate limiting first
      const rateCheck = await checkRateLimit(supabase, userId, tier);
      console.log(`[${requestId}] generate: Rate limit check=`, rateCheck);
      
      if (!rateCheck.allowed) {
        console.log(`[${requestId}] generate: RATE LIMITED`);
        return new Response(JSON.stringify({
          error: rateCheck.message,
          code: rateCheck.code,
          rateLimited: true,
          retryAfterMinutes: rateCheck.retryAfterMinutes
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Check retry validity
      const retryCheck = await checkRetryValidity(supabase, userId, parentReelId);
      console.log(`[${requestId}] generate: Retry check=`, retryCheck);
      
      if (!retryCheck.valid) {
        console.log(`[${requestId}] generate: RETRY INVALID`);
        return new Response(JSON.stringify({
          error: retryCheck.message,
          code: retryCheck.code,
          rateLimited: retryCheck.code === ERROR_CODES.RETRY_LIMIT_EXCEEDED
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Check weekly quota
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      weekStart.setHours(0, 0, 0, 0);

      const { count } = await supabase
        .from('ai_reels_usage')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', weekStart.toISOString())
        .in('status', ['pending', 'processing', 'completed']);

      const used = count || 0;
      console.log(`[${requestId}] generate: Weekly usage=${used}/${weeklyLimit}`);
      
      if (used >= weeklyLimit) {
        console.log(`[${requestId}] generate: QUOTA EXCEEDED`);
        return new Response(JSON.stringify({
          error: 'Weekly AI Reel limit reached',
          code: ERROR_CODES.QUOTA_EXCEEDED,
          quotaExceeded: true,
          used,
          limit: weeklyLimit
        }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      if (!imageUrl) {
        console.log(`[${requestId}] generate: Missing imageUrl`);
        return new Response(JSON.stringify({
          error: 'Image URL is required',
          code: ERROR_CODES.INVALID_INPUT
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Create Luma AI generation
      console.log(`[${requestId}] generate: Calling Luma API...`);
      const lumaRequestBody = {
        model: 'ray-flash-2',
        prompt: prompt || 'Create a smooth, cinematic video with subtle movement',
        aspect_ratio: '9:16',
        keyframes: {
          frame0: {
            type: 'image',
            url: imageUrl
          }
        }
      };
      console.log(`[${requestId}] generate: Luma request body=`, JSON.stringify(lumaRequestBody));
      
      const lumaResponse = await fetch('https://api.lumalabs.ai/dream-machine/v1/generations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LUMA_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(lumaRequestBody)
      });
      
      console.log(`[${requestId}] generate: Luma response status=${lumaResponse.status}`);

      if (!lumaResponse.ok) {
        const errorText = await lumaResponse.text();
        console.error(`[${requestId}] generate: LUMA API ERROR status=${lumaResponse.status}, body=${errorText}`);
        return new Response(JSON.stringify({
          error: 'AI generation service error. Please try again.',
          code: ERROR_CODES.LUMA_FAILED,
          details: lumaResponse.status
        }), {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const lumaData: LumaGenerationResponse = await lumaResponse.json();
      console.log(`[${requestId}] generate: Luma generation started, id=${lumaData.id}, state=${lumaData.state}`);

      // Record usage with all fields
      const insertData: Record<string, any> = {
        user_id: userId,
        luma_generation_id: lumaData.id,
        status: 'processing',
        status_updated_at: new Date().toISOString(),
        input_image_url: imageUrl,
        prompt: prompt,
        retry_count: 0
      };

      // Add optional fields
      if (parentReelId) {
        insertData.parent_reel_id = parentReelId;
      }
      if (hookId) {
        insertData.hook_id = hookId;
      }

      const { data: usageRecord, error: insertError } = await supabase
        .from('ai_reels_usage')
        .insert(insertData)
        .select()
        .single();

      if (insertError) {
        console.error('[AI Reel] Failed to record usage:', insertError);
        // Don't fail the request, just log
      }

      // If this is a retry, increment retry count on parent
      if (parentReelId) {
        const { data: parentReel } = await supabase
          .from('ai_reels_usage')
          .select('retry_count')
          .eq('id', parentReelId)
          .single();
        
        if (parentReel) {
          await supabase
            .from('ai_reels_usage')
            .update({ 
              retry_count: (parentReel.retry_count || 0) + 1,
              last_retry_at: new Date().toISOString()
            })
            .eq('id', parentReelId);
        }
      }

      return new Response(JSON.stringify({
        generationId: lumaData.id,
        usageId: usageRecord?.id,
        status: lumaData.state,
        used: used + 1,
        limit: weeklyLimit === Infinity ? -1 : weeklyLimit
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (action === 'check-status') {
      console.log(`[${requestId}] check-status: generationId=${generationId}`);
      
      if (!generationId) {
        console.log(`[${requestId}] check-status: Missing generationId`);
        return new Response(JSON.stringify({
          error: 'Generation ID is required',
          code: ERROR_CODES.INVALID_INPUT
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Check Luma generation status
      console.log(`[${requestId}] check-status: Fetching Luma status...`);
      const statusResponse = await fetch(`https://api.lumalabs.ai/dream-machine/v1/generations/${generationId}`, {
        headers: {
          'Authorization': `Bearer ${LUMA_API_KEY}`
        }
      });

      console.log(`[${requestId}] check-status: Luma response status=${statusResponse.status}`);

      if (!statusResponse.ok) {
        const errorText = await statusResponse.text();
        console.error(`[${requestId}] check-status: Luma status check FAILED, status=${statusResponse.status}, body=${errorText}`);
        return new Response(JSON.stringify({
          error: 'Failed to check generation status',
          code: ERROR_CODES.LUMA_FAILED
        }), {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const statusData: LumaGenerationResponse = await statusResponse.json();
      const videoUrl = extractLumaVideoUrl(statusData);
      console.log(`[${requestId}] check-status: Luma state=${statusData.state}, hasVideo=${!!videoUrl}, videoUrl=${videoUrl?.substring(0, 50) || 'none'}...`);

      // Update our record with status transitions
      if (statusData.state === 'completed' && videoUrl) {
        console.log(`[${requestId}] check-status: Updating DB to completed...`);
        const updateResult = await updateReelStatus(supabase, 
          { luma_generation_id: generationId, user_id: userId },
          { status: 'completed', output_video_url: videoUrl }
        );
        console.log(`[${requestId}] check-status: DB update result=`, updateResult);
      } else if (statusData.state === 'completed' && !videoUrl) {
        // Provider says completed but didn't include an output URL; fail fast to avoid endless polling.
        console.warn(`[${requestId}] check-status: Completed but missing video URL. assets keys=`, Object.keys((statusData as any)?.assets ?? {}));
        const updateResult = await updateReelStatus(supabase,
          { luma_generation_id: generationId, user_id: userId },
          { status: 'failed', error: 'Generation completed but no video URL was returned.' }
        );
        console.log(`[${requestId}] check-status: DB update result=`, updateResult);
      } else if (statusData.state === 'failed') {
        console.log(`[${requestId}] check-status: Updating DB to failed...`);
        const updateResult = await updateReelStatus(supabase,
          { luma_generation_id: generationId, user_id: userId },
          { status: 'failed', error: statusData.failure_reason || 'Unknown error' }
        );
        console.log(`[${requestId}] check-status: DB update result=`, updateResult);
      } else if (statusData.state === 'dreaming' || statusData.state === 'queued') {
        // Update status_updated_at to track activity
        await updateReelStatus(supabase,
          { luma_generation_id: generationId, user_id: userId },
          { status: statusData.state === 'dreaming' ? 'processing' : 'pending' }
        );
      }

      console.log(`[${requestId}] check-status: Returning response`);
      return new Response(JSON.stringify({
        status: statusData.state,
        videoUrl,
        error: statusData.failure_reason
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({
      error: 'Invalid action',
      code: ERROR_CODES.INVALID_INPUT
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (error: unknown) {
    console.error('[AI Reel] Error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return new Response(JSON.stringify({
      error: message,
      code: ERROR_CODES.SERVER_ERROR
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
