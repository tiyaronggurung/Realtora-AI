import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, Loader2, Palette, ExternalLink, Download } from "lucide-react";
import { toast } from "sonner";
import { setOAuthInProgress } from "@/lib/oauth-grace";
import { CanvaDesignImporter } from "./CanvaDesignImporter";

interface CanvaConnectionData {
  id: string;
  user_display_name: string | null;
  brand_id: string | null;
  expires_at: string | null;
  created_at: string;
}

interface CanvaConnectionProps {
  onImportComplete?: () => void;
}

export function CanvaConnection({ onImportComplete }: CanvaConnectionProps = {}) {
  const { user } = useAuth();
  const [connection, setConnection] = useState<CanvaConnectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [showImporter, setShowImporter] = useState(false);

  useEffect(() => {
    if (user) {
      fetchConnection();
    }
  }, [user]);

  // Check URL for connection status on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('canva_connected') === 'true') {
      toast.success("Canva connected successfully!");
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
      fetchConnection();
    } else if (params.get('canva_cancelled') === 'true') {
      toast.info("Canva connection cancelled");
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('error') === 'canva_auth_failed') {
      toast.error(`Canva connection failed: ${params.get('message') || 'Unknown error'}`);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const fetchConnection = async () => {
    try {
      const { data, error } = await supabase
        .from('canva_connections')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();

      if (error) throw error;
      setConnection(data);
    } catch (error) {
      console.error("Error fetching Canva connection:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!user) {
      toast.error("Please log in first");
      return;
    }

    setConnecting(true);

    try {
      // Generate secure HMAC-signed state from edge function (also returns Canva Client ID and PKCE challenge)
      const { data: stateData, error: stateError } = await supabase.functions.invoke('generate-oauth-state', {
        body: { redirectUrl: `${window.location.origin}/dashboard/media` }
      });

      if (stateError || !stateData?.state || !stateData?.canvaClientId || !stateData?.codeChallenge) {
        throw new Error(stateError?.message || 'Failed to generate OAuth state');
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const redirectUri = `${supabaseUrl}/functions/v1/canva-auth-callback`;

      // Canva OAuth authorization URL with PKCE - request ONLY scopes that are valid for Canva Connect APIs
      // NOTE: Requested scopes must be enabled in your Canva integration settings, otherwise Canva returns a 400.
      // brand:read is required for Brand Templates (Canva for Teams)
      const scopes = "design:content:read design:meta:read profile:read brandtemplate:content:read brandtemplate:meta:read";
      const authUrl = `https://www.canva.com/api/oauth/authorize?` +
        `code_challenge=${encodeURIComponent(stateData.codeChallenge)}` +
        `&code_challenge_method=S256` +
        `&client_id=${stateData.canvaClientId}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&response_type=code` +
        `&scope=${encodeURIComponent(scopes)}` +
        `&state=${encodeURIComponent(stateData.state)}`;

      console.log("Redirecting to Canva OAuth with PKCE:", authUrl);
      setOAuthInProgress();
      window.location.href = authUrl;
    } catch (error) {
      console.error("Error initiating Canva OAuth:", error);
      toast.error("Failed to start Canva connection");
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!connection) return;

    try {
      const { error } = await supabase
        .from('canva_connections')
        .delete()
        .eq('id', connection.id);

      if (error) throw error;

      setConnection(null);
      toast.success("Disconnected from Canva");
    } catch (error) {
      console.error("Error disconnecting Canva:", error);
      toast.error("Failed to disconnect");
    }
  };

  const isExpired = () => {
    if (!connection?.expires_at) return false;
    return new Date(connection.expires_at) < new Date();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const expired = isExpired();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-accent" />
          Canva Integration
        </CardTitle>
        <CardDescription>
          Connect your Canva account to access designs, templates, and brand assets
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 sm:p-4 rounded-lg bg-secondary/50 border border-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Palette className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground text-sm sm:text-base">Canva</p>
              {connection ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm text-muted-foreground truncate max-w-[120px] sm:max-w-none">
                    {connection.user_display_name || "Connected"}
                  </span>
                  {expired && (
                    <Badge variant="destructive" className="text-[10px] sm:text-xs">Expired</Badge>
                  )}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-muted-foreground">Access designs & brand kit</p>
              )}
            </div>
          </div>

          {connection ? (
            <div className="flex items-center gap-2 self-end sm:self-auto">
              {expired ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleConnect}
                  disabled={connecting}
                  className="text-xs sm:text-sm h-8"
                >
                  {connecting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    "Reconnect"
                  )}
                </Button>
              ) : (
                <Badge variant="success" className="gap-1 text-[10px] sm:text-xs">
                  <Check className="w-3 h-3" />
                  Connected
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDisconnect}
                className="h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={handleConnect}
              disabled={connecting}
              className="gap-2 text-xs sm:text-sm h-8 self-end sm:self-auto"
            >
              {connecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5" />
              )}
              Connect
            </Button>
          )}
        </div>

        {connection && !expired && (
          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-lg bg-muted/50 text-sm text-muted-foreground">
              <p className="flex items-center gap-2">
                <Check className="w-4 h-4 text-green-500" />
                You can now import designs and use your brand kit in content creation
              </p>
            </div>
            <Button 
              onClick={() => setShowImporter(true)} 
              variant="outline" 
              className="w-full gap-2"
            >
              <Download className="w-4 h-4" />
              Import Designs from Canva
            </Button>
          </div>
        )}
      </CardContent>

      <CanvaDesignImporter 
        open={showImporter} 
        onOpenChange={setShowImporter}
        onImportComplete={() => {
          onImportComplete?.();
        }}
      />
    </Card>
  );
}
