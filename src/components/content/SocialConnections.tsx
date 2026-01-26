import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Facebook, Instagram, Video, Link2, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { setOAuthInProgress } from "@/lib/oauth-grace";
import { FacebookPageSelector } from "./FacebookPageSelector";

interface SocialConnection {
  id: string;
  platform: string;
  page_name: string | null;
  expires_at: string | null;
  created_at: string;
}

interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
}

interface PendingPageSelection {
  pages: FacebookPage[];
  platform: 'facebook' | 'instagram';
  userToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

const platforms = [
  { 
    id: "facebook", 
    name: "Facebook", 
    icon: Facebook, 
    color: "bg-blue-600",
    description: "Post to your Facebook Page"
  },
  { 
    id: "instagram", 
    name: "Instagram", 
    icon: Instagram, 
    color: "bg-gradient-to-br from-purple-600 to-pink-500",
    description: "Share to Instagram Business"
  },
  { 
    id: "tiktok", 
    name: "TikTok", 
    icon: Video, 
    color: "bg-black",
    description: "Upload videos to TikTok"
  },
];

export function SocialConnections() {
  const { user } = useAuth();
  const [connections, setConnections] = useState<SocialConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [pendingPageSelection, setPendingPageSelection] = useState<PendingPageSelection | null>(null);
  const [showPageSelector, setShowPageSelector] = useState(false);

  useEffect(() => {
    if (user) {
      fetchConnections();
      checkForPageSelection();
    }
  }, [user]);

  const checkForPageSelection = () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('select_page') === 'true') {
      const pageData = params.get('page_data');
      if (pageData) {
        try {
          const data = JSON.parse(atob(decodeURIComponent(pageData)));
          setPendingPageSelection({
            pages: data.pages,
            platform: data.platform,
            userToken: data.userToken,
            refreshToken: data.refreshToken,
            expiresIn: data.expiresIn,
          });
          setShowPageSelector(true);
          // Clean up URL
          window.history.replaceState({}, '', window.location.pathname);
        } catch (e) {
          console.error("Error parsing page data:", e);
          toast.error("Failed to load page options");
        }
      }
    }
  };

  const handlePageSelect = async (page: FacebookPage) => {
    if (!user || !pendingPageSelection) return;

    try {
      let pageData = { id: page.id, name: page.name };
      let pageAccessToken = page.access_token;

      // For Instagram, we need to get the IG account linked to this page
      if (pendingPageSelection.platform === 'instagram') {
        const igResponse = await fetch(
          `https://graph.facebook.com/v18.0/${page.id}?fields=instagram_business_account{id,username}&access_token=${page.access_token}`
        );
        
        if (!igResponse.ok) {
          throw new Error("Failed to fetch Instagram account");
        }
        
        const igData = await igResponse.json();
        if (!igData.instagram_business_account) {
          toast.error("This page doesn't have an Instagram Business account linked");
          return;
        }
        
        pageData = {
          id: igData.instagram_business_account.id,
          name: igData.instagram_business_account.username || 'Instagram Business',
        };
      }

      // Save the connection
      const { error } = await supabase
        .from('social_connections')
        .upsert({
          user_id: user.id,
          platform: pendingPageSelection.platform,
          access_token: pageAccessToken,
          refresh_token: pendingPageSelection.refreshToken || null,
          page_id: pageData.id,
          page_name: pageData.name,
          expires_at: pendingPageSelection.expiresIn 
            ? new Date(Date.now() + pendingPageSelection.expiresIn * 1000).toISOString()
            : null,
        }, {
          onConflict: 'user_id,platform'
        });

      if (error) throw error;

      toast.success(`Connected to ${pendingPageSelection.platform === 'instagram' ? 'Instagram' : page.name}!`);
      fetchConnections();
      setPendingPageSelection(null);
    } catch (error) {
      console.error("Error saving connection:", error);
      toast.error("Failed to save connection");
    }
  };

  const fetchConnections = async () => {
    try {
      const { data, error } = await supabase
        .from('social_connections')
        .select('*')
        .eq('user_id', user?.id);

      if (error) throw error;
      setConnections(data || []);
    } catch (error) {
      console.error("Error fetching connections:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (platform: string) => {
    if (!user) {
      toast.error("Please log in first");
      return;
    }
    
    setConnecting(platform);
    
    try {
      // Get signed state from backend to prevent CSRF and user spoofing
      const { data: stateData, error: stateError } = await supabase.functions.invoke('generate-oauth-state', {
        body: { redirectUrl: `${window.location.origin}/dashboard` }
      });

      if (stateError || !stateData?.state) {
        throw new Error("Failed to initialize connection");
      }

      const state = stateData.state;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const redirectUri = `${supabaseUrl}/functions/v1/social-auth-callback?platform=${platform}`;
      
      let authUrl = "";
      
      switch (platform) {
        case "facebook":
          // Facebook OAuth - uses FACEBOOK_APP_ID from secrets
          const fbAppId = import.meta.env.VITE_FACEBOOK_APP_ID || "1222998303079972";
          const fbScopes = "pages_manage_posts,pages_read_engagement,pages_show_list,public_profile";
          console.log("Facebook OAuth - App ID:", fbAppId);
          console.log("Facebook OAuth - Redirect URI:", redirectUri);
          // auth_type=rerequest forces Facebook to show page selection even for returning users
          authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
            `client_id=${fbAppId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&scope=${encodeURIComponent(fbScopes)}` +
            `&state=${state}` +
            `&response_type=code` +
            `&auth_type=rerequest`;
          break;
          
        case "instagram":
          // Instagram uses Facebook's OAuth with instagram_basic scope
          const igAppId = import.meta.env.VITE_FACEBOOK_APP_ID || "1222998303079972";
          const igScopes = "instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement";
          authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
            `client_id=${igAppId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&scope=${encodeURIComponent(igScopes)}` +
            `&state=${state}` +
            `&response_type=code` +
            `&auth_type=rerequest`;
          break;
          
        case "tiktok":
          // TikTok OAuth v2
          const tiktokClientKey = "7584256952222581772";
          const tiktokScopes = "user.info.basic,video.publish";
          authUrl = `https://www.tiktok.com/v2/auth/authorize?` +
            `client_key=${tiktokClientKey}` +
            `&scope=${encodeURIComponent(tiktokScopes)}` +
            `&response_type=code` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&state=${state}`;
          break;
          
        default:
          throw new Error("Unsupported platform");
      }
      
      // Redirect to OAuth provider
      setOAuthInProgress();
      window.location.href = authUrl;
    } catch (error) {
      console.error("Error initiating OAuth:", error);
      toast.error("Failed to start connection process");
      setConnecting(null);
    }
  };

  const handleDisconnect = async (connectionId: string, platform: string) => {
    try {
      const { error } = await supabase
        .from('social_connections')
        .delete()
        .eq('id', connectionId);

      if (error) throw error;
      
      setConnections(prev => prev.filter(c => c.id !== connectionId));
      toast.success(`Disconnected from ${platform}`);
    } catch (error) {
      console.error("Error disconnecting:", error);
      toast.error("Failed to disconnect");
    }
  };

  const isConnected = (platform: string) => {
    return connections.some(c => c.platform === platform);
  };

  const getConnection = (platform: string) => {
    return connections.find(c => c.platform === platform);
  };

  const isExpired = (connection: SocialConnection) => {
    if (!connection.expires_at) return false;
    return new Date(connection.expires_at) < new Date();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-accent" />
          Connected Accounts
        </CardTitle>
        <CardDescription>
          Link your social media accounts for auto-posting
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {platforms.map((platform) => {
          const connection = getConnection(platform.id);
          const connected = !!connection;
          const expired = connection ? isExpired(connection) : false;

          return (
            <div
              key={platform.id}
              className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border"
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg ${platform.color} flex items-center justify-center`}>
                  <platform.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{platform.name}</p>
                  {connected ? (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {connection?.page_name || "Connected"}
                      </span>
                      {expired && (
                        <Badge variant="destructive" className="text-xs">Expired</Badge>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">{platform.description}</p>
                  )}
                </div>
              </div>

              {connected ? (
                <div className="flex items-center gap-2">
                  {expired ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleConnect(platform.id)}
                      disabled={connecting === platform.id}
                    >
                      {connecting === platform.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Reconnect"
                      )}
                    </Button>
                  ) : (
                    <Badge variant="success" className="gap-1">
                      <Check className="w-3 h-3" />
                      Connected
                    </Badge>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDisconnect(connection!.id, platform.name)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleConnect(platform.id)}
                  disabled={connecting === platform.id}
                >
                  {connecting === platform.id ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Connect
                </Button>
              )}
            </div>
          );
        })}
      </CardContent>
      
      {/* Page selector dialog for multi-page accounts */}
      {pendingPageSelection && (
        <FacebookPageSelector
          open={showPageSelector}
          onOpenChange={(open) => {
            setShowPageSelector(open);
            if (!open) setPendingPageSelection(null);
          }}
          pages={pendingPageSelection.pages}
          onSelect={handlePageSelect}
          platform={pendingPageSelection.platform}
        />
      )}
    </Card>
  );
}
