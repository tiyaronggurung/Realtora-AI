import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// HMAC-SHA256 for state validation
async function createHmacSignature(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const dataBytes = encoder.encode(data);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, dataBytes);
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

async function verifyStateSignature(state: string, secret: string): Promise<{ valid: boolean; data?: any }> {
  try {
    const [encodedData, signature] = state.split('.');
    if (!encodedData || !signature) {
      console.error("Invalid state format - missing signature");
      return { valid: false };
    }
    
    const expectedSignature = await createHmacSignature(encodedData, secret);
    
    if (signature !== expectedSignature) {
      console.error("State signature mismatch");
      return { valid: false };
    }
    
    const data = JSON.parse(atob(encodedData));
    
    // Check expiration (5 minute window)
    if (data.exp && Date.now() > data.exp) {
      console.error("State expired");
      return { valid: false };
    }
    
    return { valid: true, data };
  } catch (e) {
    console.error("State verification error:", e);
    return { valid: false };
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const error = url.searchParams.get('error');

    console.log('Canva OAuth callback received');
    console.log('Code present:', !!code);
    console.log('State present:', !!state);
    console.log('Error present:', error);

    // Handle user cancellation or errors from Canva
    if (error || !code) {
      console.log('User cancelled or error occurred:', error);
      
      // Try to extract redirect URL from state if present
      let redirectUrl = null;
      if (state) {
        const stateSecret = Deno.env.get('OAUTH_STATE_SECRET');
        if (stateSecret) {
          try {
            const [encodedData] = state.split('.');
            if (encodedData) {
              const data = JSON.parse(atob(encodedData));
              redirectUrl = data.redirectUrl;
            }
          } catch (e) {
            console.log('Could not parse state for redirect URL');
          }
        }
      }
      
      // Default fallback redirect
      const fallbackUrl = redirectUrl || 'https://realtoraai.lovable.app/dashboard/media';
      
      if (error === 'access_denied') {
        return Response.redirect(`${fallbackUrl}?canva_cancelled=true`, 302);
      }
      
      return Response.redirect(`${fallbackUrl}?error=canva_auth_failed&message=${encodeURIComponent(error || 'Connection cancelled')}`, 302);
    }

    if (!state) {
      console.error('Missing state parameter');
      return Response.redirect('https://realtoraai.lovable.app/dashboard/media?error=canva_auth_failed&message=Missing%20state', 302);
    }

    const stateSecret = Deno.env.get('OAUTH_STATE_SECRET');
    if (!stateSecret) {
      console.error("OAUTH_STATE_SECRET not configured");
      return new Response("Server configuration error", { status: 500 });
    }

    // SECURITY: Verify HMAC-signed state to prevent CSRF and user ID spoofing
    const { valid, data: decodedState } = await verifyStateSignature(state, stateSecret);
    
    if (!valid || !decodedState) {
      console.error('Invalid or expired state parameter');
      return new Response('Invalid state - please try connecting again', { status: 400 });
    }

    const { userId, redirectUrl, codeVerifier } = decodedState;
    
    if (!userId || !redirectUrl) {
      console.error('Missing userId or redirectUrl in state');
      return new Response('Invalid state data', { status: 400 });
    }

    if (!codeVerifier) {
      console.error('Missing codeVerifier in state - PKCE required');
      return new Response('Invalid state data - missing PKCE verifier', { status: 400 });
    }

    console.log('Verified OAuth callback for user:', userId);
    console.log('Redirect URL:', redirectUrl);
    console.log('Code verifier present:', !!codeVerifier);

    // Exchange code for access token
    const clientId = Deno.env.get('CANVA_CLIENT_ID');
    const clientSecret = Deno.env.get('CANVA_CLIENT_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');

    if (!clientId || !clientSecret) {
      console.error('Missing Canva credentials');
      return new Response('Server configuration error', { status: 500 });
    }

    const redirectUri = `${supabaseUrl}/functions/v1/canva-auth-callback`;

    console.log('Exchanging code for token with PKCE...');

    // Canva OAuth token exchange WITH PKCE code_verifier
    const tokenResponse = await fetch('https://api.canva.com/rest/v1/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });

    const tokenData = await tokenResponse.json();
    console.log('Token response status:', tokenResponse.status);

    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', tokenData);
      return Response.redirect(`${redirectUrl}?error=canva_auth_failed&message=${encodeURIComponent(tokenData.error_description || 'Token exchange failed')}`, 302);
    }

    const { access_token, refresh_token, expires_in } = tokenData;
    console.log('Token received, expires in:', expires_in, 'seconds');

    // Get user info from Canva
    let userDisplayName = null;
    let brandId = null;
    
    try {
      const userResponse = await fetch('https://api.canva.com/rest/v1/users/me', {
        headers: {
          'Authorization': `Bearer ${access_token}`,
        },
      });
      
      if (userResponse.ok) {
        const userData = await userResponse.json();
        userDisplayName = userData.display_name || userData.name || null;
        console.log('Canva user display name:', userDisplayName);
      }

      // Try to get brand info
      const brandResponse = await fetch('https://api.canva.com/rest/v1/brands', {
        headers: {
          'Authorization': `Bearer ${access_token}`,
        },
      });
      
      if (brandResponse.ok) {
        const brandData = await brandResponse.json();
        if (brandData.items && brandData.items.length > 0) {
          brandId = brandData.items[0].id;
          console.log('Canva brand ID:', brandId);
        }
      }
    } catch (e) {
      console.log('Could not fetch Canva user/brand info:', e);
    }

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + (expires_in * 1000)).toISOString();

    // Save to database
    const supabase = createClient(
      supabaseUrl!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { error: dbError } = await supabase
      .from('canva_connections')
      .upsert({
        user_id: userId,
        access_token,
        refresh_token,
        expires_at: expiresAt,
        user_display_name: userDisplayName,
        brand_id: brandId,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (dbError) {
      console.error('Database error:', dbError);
      return Response.redirect(`${redirectUrl}?error=database_error`, 302);
    }

    console.log('Canva connection saved successfully');

    // Redirect back to app with success
    return Response.redirect(`${redirectUrl}?canva_connected=true`, 302);

  } catch (error) {
    console.error('Canva auth callback error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
