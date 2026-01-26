import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Bug, X, Trash2, LogOut, RotateCcw, Megaphone, ChevronDown, ChevronUp, 
  RefreshCw, Palette, Loader2, Save, Check, Lock, Unlock, Crown, 
  Database, Eye, EyeOff, Copy, Users, Bell, Shield, Wrench
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useSubscription } from "@/hooks/use-subscription";
import { useBannerConfig, GRADIENT_PRESETS, BannerConfig } from "@/hooks/use-banner-config";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

const isDev = import.meta.env.DEV;
const DEV_PIN = "1974";
const PIN_STORAGE_KEY = "realtora:dev_panel_unlocked";

export const AuthDebugPanel = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [resettingTier, setResettingTier] = useState(false);
  const [bannerExpanded, setBannerExpanded] = useState(false);
  const [maintenanceExpanded, setMaintenanceExpanded] = useState(false);
  const [subscriptionExpanded, setSubscriptionExpanded] = useState(false);
  const [dataExpanded, setDataExpanded] = useState(false);
  const [bannerSaved, setBannerSaved] = useState(false);
  const [bannerSaving, setBannerSaving] = useState(false);
  const [showUserId, setShowUserId] = useState(false);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState("We are currently under maintenance. Please check back soon!");
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const { user, session, loading } = useAuth();
  const { subscription, refetch } = useSubscription();
  const { config: bannerConfig, updateConfig, resetToDefault, saveConfig } = useBannerConfig();

  // Fetch maintenance mode on mount
  useEffect(() => {
    const fetchMaintenanceMode = async () => {
      try {
        const { data } = await supabase
          .from('app_settings')
          .select('value')
          .eq('key', 'maintenance_mode')
          .single();
        
        if (data?.value) {
          const value = data.value as { enabled?: boolean; message?: string };
          setMaintenanceMode(value.enabled ?? false);
          setMaintenanceMessage(value.message ?? "We are currently under maintenance. Please check back soon!");
        }
      } catch (err) {
        console.error('Error fetching maintenance mode:', err);
      }
    };
    fetchMaintenanceMode();
  }, []);

  // Check if previously unlocked in this session
  useEffect(() => {
    const unlocked = sessionStorage.getItem(PIN_STORAGE_KEY) === "true";
    setIsUnlocked(unlocked);
  }, []);

  const handlePinSubmit = () => {
    if (pinInput === DEV_PIN) {
      setIsUnlocked(true);
      sessionStorage.setItem(PIN_STORAGE_KEY, "true");
      setPinError(false);
      toast.success("Dev Tools unlocked");
    } else {
      setPinError(true);
      setPinInput("");
      toast.error("Invalid PIN");
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem(PIN_STORAGE_KEY);
    setPinInput("");
    toast.success("Dev Tools locked");
  };

  const handleSaveBanner = async () => {
    setBannerSaving(true);
    try {
      await saveConfig();
      setBannerSaved(true);
      toast.success("Banner settings saved globally");
      setTimeout(() => setBannerSaved(false), 2000);
    } catch (error) {
      toast.error("Failed to save banner settings");
    } finally {
      setBannerSaving(false);
    }
  };

  const saveMaintenanceMode = async () => {
    setMaintenanceSaving(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .update({
          value: { enabled: maintenanceMode, message: maintenanceMessage },
          updated_at: new Date().toISOString()
        })
        .eq('key', 'maintenance_mode');
      
      if (error) throw error;
      toast.success(maintenanceMode ? "Maintenance mode enabled" : "Maintenance mode disabled");
    } catch (error) {
      console.error('Error saving maintenance mode:', error);
      toast.error("Failed to save maintenance mode");
    } finally {
      setMaintenanceSaving(false);
    }
  };

  if (!isDev) return null;

  const provider = session?.user?.app_metadata?.provider || "unknown";
  const lastSignIn = session?.user?.last_sign_in_at;
  const clientSessionId = user ? localStorage.getItem(`realtora:client_session_id:${user.id}`) : null;

  const clearLocalSession = async () => {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('realtora:') || key.startsWith('sb-'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    await supabase.auth.signOut({ scope: 'local' });
    window.location.reload();
  };

  const signOutAllDevices = async () => {
    if (!user) return;
    
    setSigningOutAll(true);
    try {
      const { error: deleteError } = await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id);
      
      if (deleteError) {
        console.error("Error deleting active sessions:", deleteError);
      }
      
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('realtora:') || key.startsWith('sb-'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'global' });
      
      if (signOutError) {
        console.error("Global sign out error:", signOutError);
        throw signOutError;
      }
      
      toast.success("Signed out from all devices");
      window.location.href = '/login';
    } catch (error) {
      console.error("Error signing out all devices:", error);
      toast.error("Failed to sign out all devices");
      setSigningOutAll(false);
    }
  };

  const setTier = async (tier: 'free' | 'pro' | 'agency') => {
    if (!user) return;
    
    setResettingTier(true);
    try {
      const status = tier === 'free' ? 'free' : 'active';
      const { error } = await supabase
        .from('user_subscriptions')
        .update({
          tier,
          status,
          trial_ends_at: null,
          scheduled_tier: null,
          scheduled_change_at: null,
          current_period_ends_at: tier !== 'free' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null
        })
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      await refetch();
      toast.success(`Tier set to ${tier.charAt(0).toUpperCase() + tier.slice(1)}`);
    } catch (error) {
      console.error("Error setting tier:", error);
      toast.error("Failed to set tier");
    } finally {
      setResettingTier(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const clearAllNotifications = async () => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);
      
      if (error) throw error;
      toast.success("All notifications cleared");
    } catch (error) {
      console.error("Error clearing notifications:", error);
      toast.error("Failed to clear notifications");
    }
  };

  const clearAllPosts = async () => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('content_posts')
        .delete()
        .eq('user_id', user.id);
      
      if (error) throw error;
      toast.success("All posts cleared");
    } catch (error) {
      console.error("Error clearing posts:", error);
      toast.error("Failed to clear posts");
    }
  };

  const clearScheduledPosts = async () => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('scheduled_posts')
        .delete()
        .eq('user_id', user.id);
      
      if (error) throw error;
      toast.success("All scheduled posts cleared");
    } catch (error) {
      console.error("Error clearing scheduled posts:", error);
      toast.error("Failed to clear scheduled posts");
    }
  };

  const handleResetBanner = async () => {
    await resetToDefault();
    toast.success("Banner reset to defaults");
  };

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        size="icon"
        className="fixed bottom-4 left-4 z-50 bg-background/80 backdrop-blur"
        onClick={() => setIsOpen(true)}
      >
        <Bug className="h-4 w-4" />
      </Button>
    );
  }

  // PIN Lock Screen
  if (!isUnlocked) {
    return (
      <Card className="fixed bottom-4 left-4 z-50 w-72 bg-background/95 backdrop-blur shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between py-2 px-4">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Dev Tools Locked
          </CardTitle>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0 space-y-4">
          <p className="text-xs text-muted-foreground text-center">
            Enter PIN to access developer tools
          </p>
          <div className="flex justify-center">
            <InputOTP
              maxLength={4}
              value={pinInput}
              onChange={setPinInput}
              onComplete={handlePinSubmit}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} className={pinError ? "border-destructive" : ""} />
                <InputOTPSlot index={1} className={pinError ? "border-destructive" : ""} />
                <InputOTPSlot index={2} className={pinError ? "border-destructive" : ""} />
                <InputOTPSlot index={3} className={pinError ? "border-destructive" : ""} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          {pinError && (
            <p className="text-xs text-destructive text-center">Invalid PIN</p>
          )}
          <Button size="sm" className="w-full" onClick={handlePinSubmit}>
            <Unlock className="h-3 w-3 mr-2" />
            Unlock
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="fixed bottom-4 left-4 z-50 w-80 bg-background/95 backdrop-blur shadow-lg max-h-[80vh] overflow-y-auto">
      <CardHeader className="flex flex-row items-center justify-between py-2 px-4 sticky top-0 bg-background/95 z-10">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Shield className="h-4 w-4 text-green-500" />
          Dev Tools
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleLock} title="Lock panel">
            <Lock className="h-3 w-3" />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setIsOpen(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 space-y-3 text-xs">
        {/* User Info Section */}
        <div className="space-y-1">
          <p className="text-muted-foreground">Status</p>
          <Badge variant={loading ? "secondary" : user ? "default" : "destructive"}>
            {loading ? "Loading..." : user ? "Authenticated" : "Not authenticated"}
          </Badge>
        </div>

        {user && (
          <>
            <div className="space-y-1">
              <p className="text-muted-foreground">Provider</p>
              <Badge variant="outline">{provider}</Badge>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground">User ID</p>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5"
                    onClick={() => setShowUserId(!showUserId)}
                  >
                    {showUserId ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5"
                    onClick={() => copyToClipboard(user.id, "User ID")}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </div>
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded block truncate">
                {showUserId ? user.id : "••••••••••••••••"}
              </code>
            </div>

            <div className="space-y-1">
              <p className="text-muted-foreground">Email</p>
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded block truncate">
                {user.email}
              </code>
            </div>

            <div className="space-y-1">
              <p className="text-muted-foreground">Last Sign In</p>
              <code className="text-[10px] bg-muted px-1 py-0.5 rounded block">
                {lastSignIn ? new Date(lastSignIn).toLocaleString() : "Unknown"}
              </code>
            </div>
          </>
        )}

        {/* Subscription Controls */}
        {user && (
          <div className="space-y-2 pt-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between"
              onClick={() => setSubscriptionExpanded(!subscriptionExpanded)}
            >
              <span className="flex items-center gap-2">
                <Crown className="h-3 w-3" />
                Subscription Controls
              </span>
              {subscriptionExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
            
            {subscriptionExpanded && (
              <div className="space-y-3 p-2 bg-muted/50 rounded-md">
                <div className="space-y-1">
                  <p className="text-muted-foreground">Current Tier</p>
                  <Badge variant="outline" className="capitalize">
                    {subscription?.tier || 'free'} ({subscription?.status || 'free'})
                  </Badge>
                </div>
                
                <div className="space-y-1">
                  <Label className="text-xs">Set Tier</Label>
                  <Select
                    value={subscription?.tier || 'free'}
                    onValueChange={(value) => setTier(value as 'free' | 'pro' | 'agency')}
                    disabled={resettingTier}
                  >
                    <SelectTrigger className="h-7 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="pro">Pro</SelectItem>
                      <SelectItem value="agency">Agency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Banner Controls */}
        <div className="space-y-2 pt-2 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between"
            onClick={() => setBannerExpanded(!bannerExpanded)}
          >
            <span className="flex items-center gap-2">
              <Megaphone className="h-3 w-3" />
              Urgency Banner
            </span>
            {bannerExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
          
          {bannerExpanded && (
            <div className="space-y-3 p-2 bg-muted/50 rounded-md">
              <div className="flex items-center justify-between">
                <Label htmlFor="banner-enabled" className="text-xs">Enabled</Label>
                <Switch
                  id="banner-enabled"
                  checked={bannerConfig.enabled}
                  onCheckedChange={(checked) => updateConfig('enabled', checked)}
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="banner-emoji" className="text-xs">Emoji</Label>
                <Input
                  id="banner-emoji"
                  value={bannerConfig.emoji}
                  onChange={(e) => updateConfig('emoji', e.target.value)}
                  className="h-7 text-xs"
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="banner-highlight" className="text-xs">Highlight Text</Label>
                <Input
                  id="banner-highlight"
                  value={bannerConfig.highlight}
                  onChange={(e) => updateConfig('highlight', e.target.value)}
                  className="h-7 text-xs"
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="banner-message" className="text-xs">Message</Label>
                <Input
                  id="banner-message"
                  value={bannerConfig.message}
                  onChange={(e) => updateConfig('message', e.target.value)}
                  className="h-7 text-xs"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label htmlFor="banner-spots" className="text-xs">Show Spots</Label>
                <Switch
                  id="banner-spots"
                  checked={bannerConfig.showSpots}
                  onCheckedChange={(checked) => updateConfig('showSpots', checked)}
                />
              </div>

              {/* Gradient Presets */}
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1">
                  <Palette className="h-3 w-3" /> Gradient Preset
                </Label>
                <Select
                  value={bannerConfig.gradientPreset}
                  onValueChange={(value) => updateConfig('gradientPreset', value as BannerConfig['gradientPreset'])}
                >
                  <SelectTrigger className="h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default (Theme)</SelectItem>
                    <SelectItem value="ocean">Ocean Blue</SelectItem>
                    <SelectItem value="sunset">Sunset Orange</SelectItem>
                    <SelectItem value="forest">Forest Green</SelectItem>
                    <SelectItem value="purple">Purple Glow</SelectItem>
                    <SelectItem value="custom">Custom Colors</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Custom Color Inputs */}
              {bannerConfig.gradientPreset === 'custom' && (
                <div className="space-y-2 p-2 bg-background/50 rounded border border-border/50">
                  <p className="text-[10px] text-muted-foreground">Custom Gradient Colors</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <Label className="text-[10px]">From</Label>
                      <input
                        type="color"
                        value={bannerConfig.customGradientFrom}
                        onChange={(e) => updateConfig('customGradientFrom', e.target.value)}
                        className="h-7 w-7 rounded cursor-pointer border-0"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px]">Via</Label>
                      <input
                        type="color"
                        value={bannerConfig.customGradientVia}
                        onChange={(e) => updateConfig('customGradientVia', e.target.value)}
                        className="h-7 w-7 rounded cursor-pointer border-0"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px]">To</Label>
                      <input
                        type="color"
                        value={bannerConfig.customGradientTo}
                        onChange={(e) => updateConfig('customGradientTo', e.target.value)}
                        className="h-7 w-7 rounded cursor-pointer border-0"
                      />
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1"
                  onClick={handleSaveBanner}
                  disabled={bannerSaving}
                >
                  {bannerSaving ? (
                    <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  ) : bannerSaved ? (
                    <Check className="h-3 w-3 mr-2" />
                  ) : (
                    <Save className="h-3 w-3 mr-2" />
                  )}
                  {bannerSaving ? "Saving..." : bannerSaved ? "Saved!" : "Save"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={handleResetBanner}
                >
                  <RefreshCw className="h-3 w-3 mr-2" />
                  Reset
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Maintenance Mode Controls */}
        <div className="space-y-2 pt-2 border-t border-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between"
            onClick={() => setMaintenanceExpanded(!maintenanceExpanded)}
          >
            <span className="flex items-center gap-2">
              <Wrench className="h-3 w-3" />
              Maintenance Mode
              {maintenanceMode && (
                <Badge variant="destructive" className="text-[10px] px-1.5 py-0">ON</Badge>
              )}
            </span>
            {maintenanceExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
          
          {maintenanceExpanded && (
            <div className="space-y-3 p-2 bg-muted/50 rounded-md">
              <div className="flex items-center justify-between">
                <Label htmlFor="maintenance-enabled" className="text-xs">Block All Logins</Label>
                <Switch
                  id="maintenance-enabled"
                  checked={maintenanceMode}
                  onCheckedChange={setMaintenanceMode}
                />
              </div>
              
              <div className="space-y-1">
                <Label htmlFor="maintenance-message" className="text-xs">Message</Label>
                <Input
                  id="maintenance-message"
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  className="h-7 text-xs"
                  placeholder="Maintenance message..."
                />
              </div>
              
              <Button
                variant={maintenanceMode ? "destructive" : "default"}
                size="sm"
                className="w-full"
                onClick={saveMaintenanceMode}
                disabled={maintenanceSaving}
              >
                {maintenanceSaving ? (
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                ) : (
                  <Save className="h-3 w-3 mr-2" />
                )}
                {maintenanceSaving ? "Saving..." : maintenanceMode ? "Enable Maintenance" : "Save Settings"}
              </Button>
              
              {maintenanceMode && (
                <p className="text-[10px] text-destructive text-center">
                  ⚠️ Login & Signup are currently blocked
                </p>
              )}
            </div>
          )}
        </div>

        {/* Data Management */}
        {user && (
          <div className="space-y-2 pt-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-between"
              onClick={() => setDataExpanded(!dataExpanded)}
            >
              <span className="flex items-center gap-2">
                <Database className="h-3 w-3" />
                Data Management
              </span>
              {dataExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
            
            {dataExpanded && (
              <div className="space-y-2 p-2 bg-muted/50 rounded-md">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  onClick={clearAllNotifications}
                >
                  <Bell className="h-3 w-3 mr-2" />
                  Clear All Notifications
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  onClick={clearScheduledPosts}
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  Clear Scheduled Posts
                </Button>
                
                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full justify-start"
                  onClick={clearAllPosts}
                >
                  <Trash2 className="h-3 w-3 mr-2" />
                  Clear All Content Posts
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Session Controls */}
        <div className="space-y-2 pt-2 border-t border-border">
          <p className="text-muted-foreground text-[10px] uppercase tracking-wide">Session</p>
          
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={clearLocalSession}
          >
            <Trash2 className="h-3 w-3 mr-2" />
            Clear Local Session
          </Button>
          
          {user && (
            <Button
              variant="destructive"
              size="sm"
              className="w-full"
              onClick={signOutAllDevices}
              disabled={signingOutAll}
            >
              {signingOutAll ? (
                <Loader2 className="h-3 w-3 mr-2 animate-spin" />
              ) : (
                <LogOut className="h-3 w-3 mr-2" />
              )}
              Sign Out All Devices
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};