import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

// Generate cryptographically secure random string for PKCE
function generateCodeVerifier(): string {
  const array = new Uint8Array(64);
  crypto.getRandomValues(array);
  // Base64url encode (RFC 4648)
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// Create code_challenge from code_verifier using SHA-256
async function generateCodeChallenge(codeVerifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  // Base64url encode
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const stateSecret = Deno.env.get('OAUTH_STATE_SECRET');
    const canvaClientId = Deno.env.get('CANVA_CLIENT_ID');

    if (!stateSecret) {
      throw new Error("OAUTH_STATE_SECRET not configured");
    }

    if (!canvaClientId) {
      throw new Error("CANVA_CLIENT_ID not configured");
    }

    // Verify user from JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const { redirectUrl } = await req.json();

    // Generate PKCE values
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = await generateCodeChallenge(codeVerifier);

    console.log('Generated PKCE - code_verifier length:', codeVerifier.length);
    console.log('Generated PKCE - code_challenge:', codeChallenge.substring(0, 20) + '...');

    // Create signed state with 5 minute expiration
    // IMPORTANT: Include code_verifier in state so callback can use it
    const stateData = {
      userId: user.id,
      redirectUrl,
      codeVerifier, // Include for token exchange
      exp: Date.now() + 5 * 60 * 1000 // 5 minutes
    };

    const encodedData = btoa(JSON.stringify(stateData));
    const signature = await createHmacSignature(encodedData, stateSecret);
    const signedState = `${encodedData}.${signature}`;

    return new Response(JSON.stringify({ 
      state: signedState,
      codeChallenge,
      canvaClientId 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error("Error generating OAuth state:", error);
    return new Response(JSON.stringify({ error: "Failed to generate state" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
