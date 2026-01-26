import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const platform = url.searchParams.get('platform');
    
    if (!code || !state) {
      return new Response("Missing code or state", { status: 400 });
    }

    const stateSecret = Deno.env.get('OAUTH_STATE_SECRET');
    if (!stateSecret) {
      console.error("OAUTH_STATE_SECRET not configured");
      return new Response("Server configuration error", { status: 500 });
    }

    // SECURITY: Verify HMAC-signed state to prevent CSRF and user ID spoofing
    const { valid, data: stateData } = await verifyStateSignature(state, stateSecret);
    
    if (!valid || !stateData) {
      console.error("Invalid or expired state parameter");
      return new Response("Invalid state - please try connecting again", { status: 400 });
    }

    const { userId, redirectUrl } = stateData;
    
    if (!userId || !redirectUrl) {
      console.error("Missing userId or redirectUrl in state");
      return new Response("Invalid state data", { status: 400 });
    }

    console.log("Verified OAuth callback for user:", userId, "platform:", platform);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let tokenData;
    let pageData;

    let pageAccessToken: string | undefined;
    
    switch (platform) {
      case 'facebook':
        tokenData = await exchangeFacebookToken(code, supabaseUrl);
        const fbPages = await getFacebookPages(tokenData.access_token);
        
        // If multiple pages, use the first one (user selected pages during OAuth)
        if (fbPages.multiplePages) {
          const firstPage = fbPages.pages[0];
          pageData = { id: firstPage.id, name: firstPage.name };
          pageAccessToken = firstPage.access_token;
          console.log('Multiple pages found, using first:', firstPage.name);
        } else {
          pageData = fbPages;
          pageAccessToken = fbPages.access_token;
        }
        break;
      case 'instagram':
        // Instagram Business uses Facebook OAuth
        tokenData = await exchangeFacebookToken(code, supabaseUrl, 'instagram');
        const igPages = await getFacebookPages(tokenData.access_token);
        
        // Get first page and its Instagram account
        let selectedPage;
        if (igPages.multiplePages) {
          selectedPage = igPages.pages[0];
        } else {
          selectedPage = igPages;
        }
        
        const igResult = await getInstagramBusinessAccount(tokenData.access_token, selectedPage.id, selectedPage.access_token);
        pageData = igResult.pageData;
        pageAccessToken = igResult.pageAccessToken;
        break;
      case 'tiktok':
        tokenData = await exchangeTikTokToken(code, supabaseUrl);
        pageData = { id: tokenData.open_id, name: 'TikTok Account' };
        break;
      default:
        throw new Error('Unsupported platform');
    }

    // Store the connection - use PAGE access token for Facebook/Instagram, user token for others
    const tokenToStore = pageAccessToken || tokenData.access_token;
    
    console.log('Storing connection with page token:', !!pageAccessToken, 'page_id:', pageData?.id);
    
    const { error: upsertError } = await supabase
      .from('social_connections')
      .upsert({
        user_id: userId,
        platform,
        access_token: tokenToStore,
        refresh_token: tokenData.refresh_token,
        page_id: pageData?.id,
        page_name: pageData?.name,
        expires_at: tokenData.expires_in 
          ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
          : null,
      }, {
        onConflict: 'user_id,platform'
      });

    if (upsertError) {
      console.error("Error storing connection:", upsertError);
      throw new Error("Failed to store connection");
    }

    // Redirect back to the app
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${redirectUrl}?success=true&platform=${platform}`,
      },
    });
  } catch (error: unknown) {
    console.error("Error in social-auth-callback:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

async function exchangeFacebookToken(code: string, supabaseUrl: string, platform = 'facebook') {
  const appId = Deno.env.get('FACEBOOK_APP_ID');
  const appSecret = Deno.env.get('FACEBOOK_APP_SECRET');
  const redirectUri = `${supabaseUrl}/functions/v1/social-auth-callback?platform=${platform}`;

  console.log('Exchanging token for platform:', platform);
  console.log('Redirect URI:', redirectUri);

  const response = await fetch(
    `https://graph.facebook.com/v18.0/oauth/access_token?` +
    `client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&` +
    `client_secret=${appSecret}&code=${code}`
  );

  if (!response.ok) {
    const error = await response.json();
    console.error('Facebook token exchange error:', error);
    throw new Error(error.error?.message || 'Failed to exchange Facebook token');
  }

  return response.json();
}

async function getFacebookPages(accessToken: string, selectedPageId?: string) {
  const response = await fetch(
    `https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}`
  );

  if (!response.ok) {
    throw new Error('Failed to fetch Facebook pages');
  }

  const data = await response.json();
  console.log('Facebook pages found:', data.data?.length || 0);
  console.log('Facebook pages:', JSON.stringify(data.data?.map((p: any) => ({ id: p.id, name: p.name })) || []));
  
  if (!data.data || data.data.length === 0) {
    throw new Error('No Facebook Pages found. You need a Facebook Page to post content. Create one at facebook.com/pages/create');
  }
  
  // If user selected a specific page, use that one
  if (selectedPageId) {
    const selectedPage = data.data.find((p: any) => p.id === selectedPageId);
    if (selectedPage) {
      console.log('Using selected page:', selectedPage.name, selectedPage.id);
      return {
        id: selectedPage.id,
        name: selectedPage.name,
        access_token: selectedPage.access_token,
      };
    }
  }
  
  // If multiple pages exist, return them all for the user to choose
  if (data.data.length > 1) {
    console.log('Multiple pages found, returning all for selection');
    return {
      multiplePages: true,
      pages: data.data.map((p: any) => ({
        id: p.id,
        name: p.name,
        access_token: p.access_token,
      })),
    };
  }
  
  // Single page - use it directly
  const page = data.data[0];
  return {
    id: page.id,
    name: page.name,
    access_token: page.access_token,
  };
}

async function getInstagramBusinessAccount(accessToken: string, pageId?: string, pageToken?: string) {
  let page: any;
  
  if (pageId && pageToken) {
    // Use provided page info
    page = { id: pageId, access_token: pageToken };
  } else {
    // Fallback: fetch pages
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}`
    );

    if (!pagesResponse.ok) {
      throw new Error('Failed to fetch Facebook pages for Instagram');
    }

    const pagesData = await pagesResponse.json();
    page = pagesData.data?.[0];
  }
  
  if (!page) {
    throw new Error('No Facebook page found. Instagram Business requires a linked Facebook page.');
  }

  // Get Instagram account connected to the page
  const igResponse = await fetch(
    `https://graph.facebook.com/v18.0/${page.id}?fields=instagram_business_account{id,username}&access_token=${page.access_token}`
  );

  if (!igResponse.ok) {
    throw new Error('Failed to fetch Instagram business account');
  }

  const igData = await igResponse.json();
  console.log('Instagram data:', igData);
  
  if (!igData.instagram_business_account) {
    throw new Error('No Instagram Business account linked to your Facebook page');
  }

  return { 
    pageData: {
      id: igData.instagram_business_account.id, 
      name: igData.instagram_business_account.username || 'Instagram Business'
    },
    pageAccessToken: page.access_token,
  };
}

async function exchangeTikTokToken(code: string, supabaseUrl: string) {
  const clientKey = Deno.env.get('TIKTOK_CLIENT_KEY');
  const clientSecret = Deno.env.get('TIKTOK_CLIENT_SECRET');
  const redirectUri = `${supabaseUrl}/functions/v1/social-auth-callback?platform=tiktok`;

  console.log('Exchanging TikTok token');
  console.log('Redirect URI:', redirectUri);

  const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cache-Control': 'no-cache'
    },
    body: new URLSearchParams({
      client_key: clientKey!,
      client_secret: clientSecret!,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code,
    }),
  });

  const data = await response.json();
  console.log('TikTok token response:', JSON.stringify(data));

  if (data.error) {
    console.error('TikTok token exchange error:', data);
    throw new Error(data.error_description || data.error || 'Failed to exchange TikTok token');
  }

  // TikTok returns tokens in a nested structure
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_in: data.expires_in,
    open_id: data.open_id,
  };
}
