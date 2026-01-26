import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Mail,
  User,
  Check,
  Megaphone,
  Calendar,
  TrendingUp,
  Sparkles,
  Lightbulb,
  LogOut,
  Upload,
  Palette,
  Type,
  Camera,
  Heart,
  Loader2,
  X,
  CreditCard,
  FileText,
  Pencil,
  Key,
  Smartphone,
  Download,
  Trash2,
  AlertTriangle,
  Monitor,
  Globe,
  Clock,
  Shield,
  Star,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useUserSettings } from "@/hooks/use-user-settings";
import { useSubscription } from "@/hooks/use-subscription";
import { useUserProfile } from "@/hooks/use-user-profile";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import { compressImage } from "@/lib/image-compression";
import { removeBackground, loadImageFromBlob } from "@/lib/background-remover";
import { PaymentMethodDialog } from "@/components/billing/PaymentMethodDialog";
import { PlanSelectionDialog } from "@/components/billing/PlanSelectionDialog";
import { CancellationDialog } from "@/components/billing/CancellationDialog";
import { TwoFactorSetup } from "@/components/auth/TwoFactorSetup";
import { BrandColorPicker } from "@/components/settings/BrandColorPicker";
import { BrandIdentityEditor } from "@/components/settings/BrandIdentityEditor";
import { AgentTypeSelector } from "@/components/settings/AgentTypeSelector";
import { RatingDialog } from "@/components/feedback/RatingDialog";
import { SocialConnections } from "@/components/content/SocialConnections";

interface NotificationToggleProps {
  icon: React.ElementType;
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  iconColor?: string;
}

function NotificationToggle({ 
  icon: Icon, 
  title, 
  description, 
  checked, 
  onCheckedChange,
  iconColor = "text-accent"
}: NotificationToggleProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg bg-secondary flex items-center justify-center ${iconColor}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

const toneOptions = [
  { id: "professional", label: "Professional", description: "Formal, trustworthy, expert", example: '"Your dream home awaits. Let\'s discuss your options."' },
  { id: "friendly", label: "Friendly", description: "Warm, approachable, personable", example: '"Hey! Just found the perfect spot for you 🏡"' },
  { id: "luxury", label: "Luxury", description: "Sophisticated, exclusive, premium", example: '"An extraordinary residence for the discerning buyer."' },
  { id: "casual", label: "Casual", description: "Relaxed, fun, conversational", example: '"This place is seriously amazing, you gotta see it!"' },
];

const emojiOptions = [
  { id: "none", label: "None", icon: "🚫", description: "Clean, text-only posts" },
  { id: "minimal", label: "Subtle", icon: "✨", description: "1-2 emojis max" },
  { id: "moderate", label: "Balanced", icon: "🏠✨", description: "3-5 well-placed" },
  { id: "expressive", label: "Fun", icon: "🔥🏡💯", description: "Emoji-rich style" },
];

const ctaOptions = [
  { id: "none", label: "No CTA", description: "Pure storytelling" },
  { id: "subtle", label: "Soft Ask", description: '"Link in bio" or "DM me"' },
  { id: "direct", label: "Clear Action", description: '"Call today" or "Book a tour"' },
  { id: "urgent", label: "Urgency", description: '"Don\'t miss out!" style' },
];

const hookOptions = [
  { id: "question", label: "Question", description: '"What if you could...?"', icon: "❓" },
  { id: "statistic", label: "Stat/Fact", description: '"Did you know 78% of..."', icon: "📊" },
  { id: "story", label: "Story", description: '"Last week, a client..."', icon: "📖" },
  { id: "bold", label: "Bold Claim", description: '"This is THE best..."', icon: "💥" },
];

const hashtagOptions = [
  { id: "none", label: "None", description: "No hashtags" },
  { id: "minimal", label: "Few", description: "3-5 targeted" },
  { id: "moderate", label: "Standard", description: "8-12 mixed" },
  { id: "heavy", label: "Maximum", description: "20+ for reach" },
];

const contentFocusOptions = [
  { id: "listings", label: "Listings", icon: "🏠" },
  { id: "market_updates", label: "Market Updates", icon: "📈" },
  { id: "tips", label: "Tips & Advice", icon: "💡" },
  { id: "neighborhood", label: "Neighborhoods", icon: "🏘️" },
  { id: "lifestyle", label: "Lifestyle", icon: "✨" },
  { id: "behind_scenes", label: "Behind Scenes", icon: "🎬" },
];

interface ProfileData {
  display_name: string | null;
  title: string | null;
  brand_tone: string | null;
  emoji_usage: string | null;
  brand_colors: any;
  avatar_url: string | null;
  logo_url: string | null;
  cta_style: string | null;
  hook_style: string | null;
  hashtag_style: string | null;
  primary_city: string | null;
  content_focus: string[] | null;
}

export default function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "profile");
  const { settings, loading, updateSetting } = useUserSettings();
  const { updateProfile: updateGlobalProfile } = useUserProfile();
  const { 
    subscription, 
    loading: subscriptionLoading, 
    getTrialDaysRemaining, 
    reactivateSubscription,
    scheduleDowngrade,
    cancelScheduledDowngrade,
    hasScheduledDowngrade,
    getScheduledDowngrade,
    getDaysUntilPlanChange,
    openCustomerPortal,
    TIER_PRICING,
  } = useSubscription();
  const [downgrading, setDowngrading] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  
  // Edit mode state
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editName, setEditName] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingTitle, setSavingTitle] = useState(false);
  
  // Password change state
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  
  // Active sessions state
  const [sessions, setSessions] = useState<any[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [terminatingSession, setTerminatingSession] = useState<string | null>(null);
  
  // Export data state
  const [exportingData, setExportingData] = useState(false);
  
  // Delete account state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteStep, setDeleteStep] = useState<'confirm' | 'verify'>('confirm');
  
  // Brand settings state
  const [selectedTone, setSelectedTone] = useState("professional");
  const [selectedEmoji, setSelectedEmoji] = useState("minimal");
  const [selectedCta, setSelectedCta] = useState("subtle");
  const [selectedHook, setSelectedHook] = useState("question");
  const [selectedHashtag, setSelectedHashtag] = useState("moderate");
  const [primaryCity, setPrimaryCity] = useState("");
  const [selectedContentFocus, setSelectedContentFocus] = useState<string[]>(["listings", "market_updates", "tips"]);
  const [brandSaved, setBrandSaved] = useState(false);
  const [savingBrandVoice, setSavingBrandVoice] = useState(false);
  const [hasVoiceChanges, setHasVoiceChanges] = useState(false);
  const [originalVoiceSettings, setOriginalVoiceSettings] = useState<any>(null);
  
  // Upload state
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProcessingStatus, setLogoProcessingStatus] = useState<string | null>(null);
  const [skipBgRemoval, setSkipBgRemoval] = useState(false);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  
  // Rating dialog state
  const [showRatingDialog, setShowRatingDialog] = useState(false);

  // Fetch active sessions
  const fetchSessions = async () => {
    if (!user) return;
    setLoadingSessions(true);
    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('updated_at', { ascending: false });
      
      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    async function fetchProfile() {
      if (!user) return;
      
      const { data } = await supabase
        .from('profiles')
        .select('display_name, title, brand_tone, emoji_usage, brand_colors, avatar_url, logo_url, cta_style, hook_style, hashtag_style, primary_city, content_focus')
        .eq('user_id', user.id)
        .maybeSingle();
      
      setProfile(data);
      if (data?.brand_tone) setSelectedTone(data.brand_tone);
      if (data?.emoji_usage) setSelectedEmoji(data.emoji_usage);
      if (data?.cta_style) setSelectedCta(data.cta_style);
      if (data?.hook_style) setSelectedHook(data.hook_style);
      if (data?.hashtag_style) setSelectedHashtag(data.hashtag_style);
      if (data?.primary_city) setPrimaryCity(data.primary_city);
      if (data?.content_focus) setSelectedContentFocus(data.content_focus);
      
      // Store original settings to track changes
      setOriginalVoiceSettings({
        brand_tone: data?.brand_tone || 'professional',
        emoji_usage: data?.emoji_usage || 'minimal',
        cta_style: data?.cta_style || 'subtle',
        hook_style: data?.hook_style || 'question',
        hashtag_style: data?.hashtag_style || 'moderate',
        primary_city: data?.primary_city || '',
        content_focus: data?.content_focus || ['listings', 'market_updates', 'tips'],
      });
      
      setProfileLoading(false);
    }
    fetchProfile();
  }, [user]);

  // Track voice changes
  useEffect(() => {
    if (!originalVoiceSettings) return;
    const hasChanges = 
      selectedTone !== originalVoiceSettings.brand_tone ||
      selectedEmoji !== originalVoiceSettings.emoji_usage ||
      selectedCta !== originalVoiceSettings.cta_style ||
      selectedHook !== originalVoiceSettings.hook_style ||
      selectedHashtag !== originalVoiceSettings.hashtag_style ||
      primaryCity !== originalVoiceSettings.primary_city ||
      JSON.stringify(selectedContentFocus.sort()) !== JSON.stringify((originalVoiceSettings.content_focus || []).sort());
    setHasVoiceChanges(hasChanges);
  }, [selectedTone, selectedEmoji, selectedCta, selectedHook, selectedHashtag, primaryCity, selectedContentFocus, originalVoiceSettings]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/');
    } catch (error) {
      toast.error('Failed to sign out');
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploadingAvatar(true);

    try {
      const compressedFile = await compressImage(file, {
        maxWidth: 400,
        maxHeight: 400,
        quality: 0.85,
      });

      const fileName = `${Date.now()}.jpg`;
      const filePath = `avatars/${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-media')
        .upload(filePath, compressedFile, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-media')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      setProfile(prev => prev ? { ...prev, avatar_url: publicUrl } : null);
      toast.success('Photo uploaded successfully!');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error('Failed to upload photo');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploadingLogo(true);
    setLogoProcessingStatus('Preparing image...');

    try {
      // First compress the image
      const compressedFile = await compressImage(file, {
        maxWidth: 600,
        maxHeight: 600,
        quality: 0.9,
        outputType: 'image/png',
      });

      let transparentBlob: Blob = compressedFile;
      
      // Only remove background if toggle is off
      if (!skipBgRemoval) {
        setLogoProcessingStatus('Loading AI model...');
        const imageElement = await loadImageFromBlob(compressedFile);

        // Remove background with progress updates
        try {
          transparentBlob = await removeBackground(imageElement, (progress, status) => {
            setLogoProcessingStatus(status);
          });
        } catch (bgError) {
          console.warn('Background removal failed, using original:', bgError);
          // Fallback to compressed image if background removal fails
          transparentBlob = compressedFile;
          toast.info('Using original image (background removal unavailable)');
        }
      }

      setLogoProcessingStatus('Uploading...');
      
      const fileName = `logo_${Date.now()}.png`;
      const filePath = `avatars/${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-media')
        .upload(filePath, transparentBlob, { 
          upsert: true,
          contentType: 'image/png'
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-media')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ logo_url: publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      setProfile(prev => prev ? { ...prev, logo_url: publicUrl } : null);
      toast.success(skipBgRemoval ? 'Logo uploaded successfully!' : 'Logo uploaded with transparent background!');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error('Failed to upload logo');
    } finally {
      setUploadingLogo(false);
      setLogoProcessingStatus(null);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user || !profile?.avatar_url) return;

    try {
      const urlParts = profile.avatar_url.split('/user-media/');
      if (urlParts.length > 1) {
        const filePath = urlParts[1];
        await supabase.storage.from('user-media').remove([filePath]);
      }

      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, avatar_url: null } : null);
      toast.success('Photo removed');
    } catch (error) {
      console.error('Remove error:', error);
      toast.error('Failed to remove photo');
    }
  };

  const handleRemoveLogo = async () => {
    if (!user || !profile?.logo_url) return;

    try {
      const urlParts = profile.logo_url.split('/user-media/');
      if (urlParts.length > 1) {
        const filePath = urlParts[1];
        await supabase.storage.from('user-media').remove([filePath]);
      }

      const { error } = await supabase
        .from('profiles')
        .update({ logo_url: null })
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, logo_url: null } : null);
      toast.success('Logo removed');
    } catch (error) {
      console.error('Remove error:', error);
      toast.error('Failed to remove logo');
    }
  };

  const handleBrandVoiceSave = async () => {
    if (!user) return;
    
    setSavingBrandVoice(true);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          brand_tone: selectedTone,
          emoji_usage: selectedEmoji,
          cta_style: selectedCta,
          hook_style: selectedHook,
          hashtag_style: selectedHashtag,
          primary_city: primaryCity.trim() || null,
          content_focus: selectedContentFocus,
        })
        .eq('user_id', user.id);

      if (error) throw error;
      
      // Update original settings after successful save
      setOriginalVoiceSettings({
        brand_tone: selectedTone,
        emoji_usage: selectedEmoji,
        cta_style: selectedCta,
        hook_style: selectedHook,
        hashtag_style: selectedHashtag,
        primary_city: primaryCity.trim() || '',
        content_focus: selectedContentFocus,
      });
      
      setHasVoiceChanges(false);
      setBrandSaved(true);
      toast.success("Brand voice saved! AI will use these settings.");
      setTimeout(() => setBrandSaved(false), 2000);
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save brand voice settings');
    } finally {
      setSavingBrandVoice(false);
    }
  };

  const toggleContentFocus = (focusId: string) => {
    setSelectedContentFocus(prev => {
      if (prev.includes(focusId)) {
        // Don't allow removing if it's the last one
        if (prev.length === 1) {
          toast.error("Select at least one content focus");
          return prev;
        }
        return prev.filter(id => id !== focusId);
      }
      return [...prev, focusId];
    });
  };

  const handleBrandColorsSave = async (colors: { primary: string; secondary: string; accent: string; text: string }) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('profiles')
      .upsert({
        user_id: user.id,
        brand_colors: colors,
      });

    if (error) {
      toast.error('Failed to save brand colors');
      throw error;
    }
    
    // Update local profile state
    setProfile(prev => prev ? { ...prev, brand_colors: colors } : null);
    // Update global profile state for immediate sync across app
    updateGlobalProfile({ brand_colors: colors });
    
    toast.success("Brand colors saved!");
  };

  const handleSaveName = async () => {
    if (!user) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      toast.error("Name cannot be empty");
      return;
    }
    
    setSavingName(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: trimmedName })
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, display_name: trimmedName } : null);
      updateGlobalProfile({ display_name: trimmedName });
      setIsEditingName(false);
      toast.success("Name updated!");
    } catch (error) {
      console.error('Update error:', error);
      toast.error("Failed to update name");
    } finally {
      setSavingName(false);
    }
  };

  const handleSaveTitle = async () => {
    if (!user) return;
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      toast.error("Title cannot be empty");
      return;
    }
    
    setSavingTitle(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ title: trimmedTitle })
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, title: trimmedTitle } : null);
      updateGlobalProfile({ title: trimmedTitle });
      setIsEditingTitle(false);
      toast.success("Title updated!");
    } catch (error) {
      console.error('Update error:', error);
      toast.error("Failed to update title");
    } finally {
      setSavingTitle(false);
    }
  };

  const startEditingName = () => {
    setEditName(profile?.display_name || "");
    setIsEditingName(true);
  };

  const startEditingTitle = () => {
    setEditTitle(profile?.title || "Real Estate Agent");
    setIsEditingTitle(true);
  };

  const handleChangePassword = async () => {
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      toast.success("Password updated successfully!");
      setShowPasswordDialog(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error('Password change error:', error);
      toast.error(error.message || "Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleTerminateSession = async (sessionId: string) => {
    if (!user) return;
    setTerminatingSession(sessionId);
    try {
      const { error } = await supabase
        .from('active_sessions')
        .delete()
        .eq('session_id', sessionId)
        .eq('user_id', user.id);

      if (error) throw error;

      setSessions(prev => prev.filter(s => s.session_id !== sessionId));
      toast.success("Session terminated");
    } catch (error) {
      console.error('Terminate session error:', error);
      toast.error("Failed to terminate session");
    } finally {
      setTerminatingSession(null);
    }
  };

  const handleExportData = async () => {
    if (!user) return;
    setExportingData(true);
    
    try {
      const [profileData, postsData, mediaData, settingsData, subscriptionData] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('content_posts').select('*').eq('user_id', user.id),
        supabase.from('media_library').select('*').eq('user_id', user.id),
        supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('user_subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
      ]);

      const exportData = {
        exportedAt: new Date().toISOString(),
        account: {
          email: user.email,
          createdAt: user.created_at,
        },
        profile: profileData.data,
        settings: settingsData.data,
        subscription: subscriptionData.data,
        posts: postsData.data || [],
        media: (mediaData.data || []).map(m => ({
          fileName: m.file_name,
          fileType: m.file_type,
          createdAt: m.created_at,
          tags: m.tags,
        })),
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `realtora-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Data exported successfully!");
    } catch (error) {
      console.error('Export error:', error);
      toast.error("Failed to export data");
    } finally {
      setExportingData(false);
    }
  };

  const handleDeleteStep1 = () => {
    if (deleteConfirmText !== "DELETE") {
      toast.error("Please type DELETE to confirm");
      return;
    }
    setDeleteStep('verify');
  };

  const handleDeleteAccount = async () => {
    if (!user || !deletePassword) {
      toast.error("Please enter your password");
      return;
    }

    setDeletingAccount(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: user.email!,
        password: deletePassword,
      });

      if (authError) {
        toast.error("Incorrect password. Please try again.");
        setDeletingAccount(false);
        return;
      }

      await Promise.all([
        supabase.from('profiles').delete().eq('user_id', user.id),
        supabase.from('user_settings').delete().eq('user_id', user.id),
        supabase.from('content_posts').delete().eq('user_id', user.id),
        supabase.from('scheduled_posts').delete().eq('user_id', user.id),
        supabase.from('media_library').delete().eq('user_id', user.id),
        supabase.from('notifications').delete().eq('user_id', user.id),
        supabase.from('active_sessions').delete().eq('user_id', user.id),
      ]);

      await signOut();
      toast.success("Account deleted. We're sorry to see you go.");
      navigate('/');
    } catch (error: any) {
      console.error('Delete account error:', error);
      toast.error("Failed to delete account. Please contact support.");
    } finally {
      setDeletingAccount(false);
    }
  };

  const resetDeleteDialog = () => {
    setDeleteConfirmText("");
    setDeletePassword("");
    setDeleteStep('confirm');
  };

  const getDeviceIcon = (deviceInfo: string | null) => {
    if (!deviceInfo) return <Monitor className="w-4 h-4" />;
    const info = deviceInfo.toLowerCase();
    if (info.includes('mobile') || info.includes('iphone') || info.includes('android')) {
      return <Smartphone className="w-4 h-4" />;
    }
    return <Monitor className="w-4 h-4" />;
  };

  const formatSessionTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${diffDays} days ago`;
  };

  const calmEasing = [0.16, 1, 0.3, 1] as const;

  return (
    <DashboardLayout>
      <div className="w-full max-w-2xl mx-auto space-y-4 sm:space-y-6 pb-20 md:pb-6 px-0">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
          className="text-center mb-4 sm:mb-8"
        >
          <h1 className="text-lg sm:text-xl font-bold text-foreground mb-0.5 sm:mb-1">Settings</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Manage your account and preferences</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: calmEasing }}
        >
          <Tabs value={activeTab} onValueChange={(value) => {
            setActiveTab(value);
            setSearchParams({ tab: value });
          }} className="w-full">
            {/* Mobile-optimized tabs with horizontal scroll */}
            <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 mb-4 sm:mb-6">
              <TabsList className="inline-flex w-auto min-w-full md:grid md:w-full md:grid-cols-5">
                <TabsTrigger value="profile" className="text-[10px] md:text-sm px-2 md:px-4 gap-1 md:gap-2 flex-shrink-0">
                  <User className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Profile
                </TabsTrigger>
                <TabsTrigger value="brand" className="text-[10px] md:text-sm px-2 md:px-4 gap-1 md:gap-2 flex-shrink-0">
                  <Palette className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Brand
                </TabsTrigger>
                <TabsTrigger value="security" className="text-[10px] md:text-sm px-2 md:px-4 gap-1 md:gap-2 flex-shrink-0">
                  <Shield className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Security
                </TabsTrigger>
                <TabsTrigger value="billing" className="text-[10px] md:text-sm px-2 md:px-4 gap-1 md:gap-2 flex-shrink-0">
                  <CreditCard className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Billing
                </TabsTrigger>
                <TabsTrigger value="notifications" className="text-[10px] md:text-sm px-2 md:px-4 gap-1 md:gap-2 flex-shrink-0">
                  <Bell className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  Alerts
                </TabsTrigger>
              </TabsList>
            </div>

            {/* ============ PROFILE & BRAND TAB ============ */}
            <TabsContent value="profile" className="space-y-6">
              {/* Account Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <User className="w-4 h-4 text-accent" />
                    Account Information
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Your account details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {profileLoading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">Name</p>
                          {isEditingName ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Enter name"
                                className="h-8 text-sm flex-1 min-w-0"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveName();
                                  if (e.key === 'Escape') setIsEditingName(false);
                                }}
                              />
                              <Button
                                size="sm"
                                onClick={handleSaveName}
                                disabled={savingName}
                                className="h-8 px-2 shrink-0"
                              >
                                {savingName ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setIsEditingName(false)}
                                className="h-8 px-2 shrink-0"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground truncate">{profile?.display_name || 'Not set'}</p>
                          )}
                        </div>
                        {!isEditingName && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={startEditingName}
                            className="h-8 px-2 shrink-0 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">Email</p>
                          <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                        </div>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">Title</p>
                          {isEditingTitle ? (
                            <div className="flex items-center gap-1.5 mt-1">
                              <Input
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                placeholder="Enter title"
                                className="h-8 text-sm flex-1 min-w-0"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveTitle();
                                  if (e.key === 'Escape') setIsEditingTitle(false);
                                }}
                              />
                              <Button
                                size="sm"
                                onClick={handleSaveTitle}
                                disabled={savingTitle}
                                className="h-8 px-2 shrink-0"
                              >
                                {savingTitle ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setIsEditingTitle(false)}
                                className="h-8 px-2 shrink-0"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground truncate">{profile?.title || 'Real Estate Agent'}</p>
                          )}
                        </div>
                        {!isEditingTitle && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={startEditingTitle}
                            className="h-8 px-2 shrink-0 text-muted-foreground hover:text-foreground"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

            {/* Your Look - Photo & Logo */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Camera className="w-4 h-4 text-accent" />
                    Your Look
                  </CardTitle>
                  <CardDescription className="text-sm">
                    We'll use this in your posts
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 sm:space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4 sm:gap-6">
                    {/* Photo */}
                    <div className="space-y-2 sm:space-y-3">
                      <label className="text-sm font-medium text-foreground">Your photo</label>
                      <div className="flex items-center gap-3">
                        {profile?.avatar_url ? (
                          <div className="relative group shrink-0">
                            <div 
                              className="w-14 h-14 sm:w-20 sm:h-20 rounded-full p-[2px] sm:p-[3px] bg-gradient-to-tr from-accent via-primary to-primary/80 cursor-pointer hover:scale-105 transition-transform"
                              onClick={() => setShowAvatarPreview(true)}
                            >
                              <img 
                                src={profile.avatar_url} 
                                alt="Profile" 
                                className="w-full h-full rounded-full object-cover bg-background p-[2px]"
                              />
                            </div>
                            <button
                              onClick={handleRemoveAvatar}
                              className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-destructive/90"
                              title="Remove photo"
                            >
                              <X className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => avatarInputRef.current?.click()}
                            className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 rounded-full bg-gradient-to-tr from-accent via-primary to-primary/80 p-[2px] sm:p-[3px] cursor-pointer hover:scale-105 transition-transform"
                          >
                            <div className="w-full h-full rounded-full bg-secondary flex items-center justify-center text-muted-foreground text-lg sm:text-2xl font-bold">
                              {profile?.display_name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                          </div>
                        )}
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarUpload}
                          className="hidden"
                        />
                        <div className="flex items-center gap-1.5 sm:flex-col sm:gap-2 sm:items-start">
                          <Button 
                            variant="outline" 
                            size="sm"
                            disabled={uploadingAvatar}
                            onClick={() => avatarInputRef.current?.click()}
                            className="h-8 text-xs px-2.5 sm:px-3 shrink-0"
                          >
                            {uploadingAvatar ? (
                              <Loader2 className="w-3.5 h-3.5 sm:mr-2 animate-spin" />
                            ) : (
                              <Camera className="w-3.5 h-3.5 sm:mr-2" />
                            )}
                            <span className="hidden sm:inline">{uploadingAvatar ? 'Uploading...' : profile?.avatar_url ? 'Change' : 'Add'}</span>
                          </Button>
                          {profile?.avatar_url && (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="h-8 text-xs px-2 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                              onClick={handleRemoveAvatar}
                            >
                              <X className="w-3.5 h-3.5 sm:mr-1" />
                              <span className="hidden sm:inline">Remove</span>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Logo */}
                    <div className="space-y-2 sm:space-y-3 flex flex-col">
                      <label className="text-sm font-medium text-foreground">Your logo</label>
                      <div className="flex items-center gap-3 flex-1">
                        {profile?.logo_url ? (
                          <div className="relative group shrink-0">
                            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-xl bg-background border-2 border-border flex items-center justify-center overflow-hidden">
                              <img 
                                src={profile.logo_url} 
                                alt="Logo" 
                                className="w-full h-full object-contain p-1.5 sm:p-2"
                              />
                            </div>
                            <button
                              onClick={handleRemoveLogo}
                              className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-destructive/90"
                              title="Remove logo"
                            >
                              <X className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => logoInputRef.current?.click()}
                            className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 rounded-xl bg-secondary border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:border-accent transition-colors"
                          >
                            <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground mb-0.5 sm:mb-1" />
                            <span className="text-[9px] sm:text-[10px] text-muted-foreground">Add Logo</span>
                          </div>
                        )}
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                        <div className="flex flex-col gap-1.5 sm:gap-2 sm:items-start min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Button 
                              variant="outline" 
                              size="sm"
                              disabled={uploadingLogo}
                              onClick={() => logoInputRef.current?.click()}
                              className="h-8 text-xs px-2.5 sm:px-3 shrink-0"
                            >
                              {uploadingLogo ? (
                                <Loader2 className="w-3.5 h-3.5 sm:mr-2 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 sm:mr-2" />
                              )}
                              <span className="hidden sm:inline">{uploadingLogo ? 'Processing...' : profile?.logo_url ? 'Change' : 'Add'}</span>
                            </Button>
                            {profile?.logo_url && !uploadingLogo && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-8 text-xs px-2 text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                                onClick={handleRemoveLogo}
                              >
                                <X className="w-3.5 h-3.5 sm:mr-1" />
                                <span className="hidden sm:inline">Remove</span>
                              </Button>
                            )}
                          </div>
                          {uploadingLogo && logoProcessingStatus && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground animate-pulse">
                              {logoProcessingStatus}
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-0.5">
                            <Switch
                              id="skip-bg-removal"
                              checked={skipBgRemoval}
                              onCheckedChange={setSkipBgRemoval}
                              className="scale-75"
                            />
                            <label 
                              htmlFor="skip-bg-removal" 
                              className="text-[10px] sm:text-xs text-muted-foreground cursor-pointer leading-tight"
                            >
                              Skip BG removal
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Agent Type Selector */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
            >
              <AgentTypeSelector />
            </motion.div>

            {/* Connected Accounts */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <SocialConnections />
            </motion.div>
          </TabsContent>

          {/* ============ BRAND TAB ============ */}
          <TabsContent value="brand" className="space-y-6">
            {/* Brand Voice - Enhanced */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-accent/5 to-primary/5 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Type className="w-4 h-4 text-accent" />
                        Brand Voice
                        {hasVoiceChanges && (
                          <Badge variant="outline" className="ml-2 text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30">
                            Unsaved
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-sm mt-1">
                        Control how AI writes your content
                      </CardDescription>
                    </div>
                    <Sparkles className="w-8 h-8 text-accent/30" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  {/* Tone Options */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <span>Your Tone</span>
                      <span className="text-xs text-muted-foreground font-normal">- How you want to sound</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {toneOptions.map((tone) => (
                        <button
                          key={tone.id}
                          onClick={() => setSelectedTone(tone.id)}
                          className={`p-3 rounded-xl border-2 text-left transition-all group ${
                            selectedTone === tone.id 
                              ? 'border-accent bg-accent/10 shadow-sm' 
                              : 'border-border hover:border-accent/50 hover:bg-secondary/50'
                          }`}
                        >
                          <p className="text-sm font-medium text-foreground">{tone.label}</p>
                          <p className="text-xs text-muted-foreground">{tone.description}</p>
                          {selectedTone === tone.id && (
                            <p className="text-[10px] text-accent mt-1 italic">{tone.example}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hook Style */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <span>Opening Hook</span>
                      <span className="text-xs text-muted-foreground font-normal">- How to grab attention</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {hookOptions.map((hook) => (
                        <button
                          key={hook.id}
                          onClick={() => setSelectedHook(hook.id)}
                          className={`p-3 rounded-xl border-2 text-center transition-all ${
                            selectedHook === hook.id 
                              ? 'border-accent bg-accent/10 shadow-sm' 
                              : 'border-border hover:border-accent/50'
                          }`}
                        >
                          <span className="text-lg mb-1 block">{hook.icon}</span>
                          <p className="text-xs font-medium text-foreground">{hook.label}</p>
                          {selectedHook === hook.id && (
                            <p className="text-[10px] text-muted-foreground mt-1">{hook.description}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CTA Style */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <span>Call-to-Action</span>
                      <span className="text-xs text-muted-foreground font-normal">- How to close</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {ctaOptions.map((cta) => (
                        <button
                          key={cta.id}
                          onClick={() => setSelectedCta(cta.id)}
                          className={`p-3 rounded-xl border-2 text-center transition-all ${
                            selectedCta === cta.id 
                              ? 'border-accent bg-accent/10 shadow-sm' 
                              : 'border-border hover:border-accent/50'
                          }`}
                        >
                          <p className="text-xs font-medium text-foreground">{cta.label}</p>
                          <p className="text-[10px] text-muted-foreground mt-1">{cta.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Row: Emoji + Hashtags */}
                  <div className="grid sm:grid-cols-2 gap-6">
                    {/* Emoji Usage */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-foreground">Emoji Style</label>
                      <div className="grid grid-cols-2 gap-2">
                        {emojiOptions.map((emoji) => (
                          <button
                            key={emoji.id}
                            onClick={() => setSelectedEmoji(emoji.id)}
                            className={`px-3 py-2 rounded-lg border-2 transition-all text-left ${
                              selectedEmoji === emoji.id 
                                ? 'border-accent bg-accent/10' 
                                : 'border-border hover:border-accent/50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{emoji.icon}</span>
                              <span className="text-xs font-medium text-foreground">{emoji.label}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-0.5">{emoji.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hashtag Style */}
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-foreground">Hashtags</label>
                      <div className="grid grid-cols-2 gap-2">
                        {hashtagOptions.map((hashtag) => (
                          <button
                            key={hashtag.id}
                            onClick={() => setSelectedHashtag(hashtag.id)}
                            className={`px-3 py-2 rounded-lg border-2 transition-all text-left ${
                              selectedHashtag === hashtag.id 
                                ? 'border-accent bg-accent/10' 
                                : 'border-border hover:border-accent/50'
                            }`}
                          >
                            <p className="text-xs font-medium text-foreground">{hashtag.label}</p>
                            <p className="text-[10px] text-muted-foreground">{hashtag.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Content Focus */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <span>Content Focus</span>
                      <span className="text-xs text-muted-foreground font-normal">- What you post about most</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {contentFocusOptions.map((focus) => (
                        <button
                          key={focus.id}
                          onClick={() => toggleContentFocus(focus.id)}
                          className={`px-3 py-2 rounded-full border-2 transition-all flex items-center gap-1.5 ${
                            selectedContentFocus.includes(focus.id)
                              ? 'border-accent bg-accent/10 text-accent' 
                              : 'border-border hover:border-accent/50 text-muted-foreground'
                          }`}
                        >
                          <span className="text-sm">{focus.icon}</span>
                          <span className="text-xs font-medium">{focus.label}</span>
                          {selectedContentFocus.includes(focus.id) && (
                            <Check className="w-3 h-3 ml-0.5" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Primary City */}
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-foreground flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>Primary Market</span>
                      <span className="text-xs text-muted-foreground font-normal">- For local content</span>
                    </label>
                    <Input
                      value={primaryCity}
                      onChange={(e) => setPrimaryCity(e.target.value)}
                      placeholder="e.g., Miami, FL or Downtown Seattle"
                      className="max-w-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      AI will reference local landmarks, neighborhoods, and market trends
                    </p>
                  </div>

                  {/* Save Button - Inside Card */}
                  <div className="pt-4 border-t border-border/50 flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {hasVoiceChanges ? "You have unsaved changes" : "All changes saved"}
                    </p>
                    <Button 
                      variant="accent" 
                      onClick={handleBrandVoiceSave} 
                      disabled={savingBrandVoice || (!hasVoiceChanges && !brandSaved)}
                      className="min-w-[140px]"
                    >
                      {savingBrandVoice ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : brandSaved ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Saved!
                        </>
                      ) : hasVoiceChanges ? (
                        "Save Brand Voice"
                      ) : (
                        "No Changes"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Brand Colors */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              <BrandColorPicker
                initialColors={profile?.brand_colors}
                onSave={handleBrandColorsSave}
              />
            </motion.div>

            {/* Brand Identity - Bio, Specialties, Service Areas, Social Handles */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <BrandIdentityEditor />
            </motion.div>
          </TabsContent>

          {/* ============ ACCOUNT & SECURITY TAB ============ */}
          <TabsContent value="security" className="space-y-6">
            {/* Password */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Key className="w-4 h-4 text-accent" />
                    Password
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Manage your password
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">Password</p>
                      <p className="text-xs text-muted-foreground truncate">Last changed: Unknown</p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowPasswordDialog(true)}
                      className="shrink-0 text-xs h-8 px-3"
                    >
                      Change
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Two-Factor Authentication */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              <TwoFactorSetup />
            </motion.div>

            {/* Active Sessions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Smartphone className="w-4 h-4 text-accent" />
                    Active Sessions
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Manage devices where you're logged in
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={fetchSessions}
                    disabled={loadingSessions}
                  >
                    {loadingSessions ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Globe className="w-4 h-4 mr-2" />
                    )}
                    View Active Sessions
                  </Button>
                  
                  <AnimatePresence>
                    {sessions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-2"
                      >
                        {sessions.map((session) => (
                          <div 
                            key={session.session_id}
                            className="flex items-center justify-between gap-2 p-3 bg-secondary/30 rounded-lg"
                          >
                            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground shrink-0">
                                {getDeviceIcon(session.device_info)}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                                  {session.device_info || 'Unknown Device'}
                                </p>
                                <p className="text-[10px] sm:text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{formatSessionTime(session.updated_at)}</span>
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0 h-8 w-8 p-0"
                              disabled={terminatingSession === session.session_id}
                              onClick={() => handleTerminateSession(session.session_id)}
                            >
                              {terminatingSession === session.session_id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <X className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>

            {/* Feedback */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Star className="w-4 h-4 text-accent" />
                    Feedback
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Help us improve Realtora
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">Rate Our App</p>
                      <p className="text-xs text-muted-foreground truncate">Share your experience</p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => setShowRatingDialog(true)}
                      className="shrink-0 text-xs h-8 px-3"
                    >
                      <Star className="w-3.5 h-3.5 mr-1.5" />
                      Rate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Data & Privacy */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Download className="w-4 h-4 text-accent" />
                    Data & Privacy
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Export or manage your personal data
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">Export My Data</p>
                      <p className="text-xs text-muted-foreground truncate">Download as JSON</p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleExportData}
                      disabled={exportingData}
                      className="shrink-0 text-xs h-8 px-3"
                    >
                      {exportingData ? (
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 mr-1.5" />
                      )}
                      Export
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Danger Zone */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-destructive/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base text-destructive">
                    <AlertTriangle className="w-4 h-4" />
                    Danger Zone
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Irreversible actions
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">Delete Account</p>
                      <p className="text-xs text-muted-foreground truncate">Permanently delete all data</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => setShowDeleteDialog(true)}
                      className="shrink-0 text-xs h-8 px-3"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Sign Out */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Button 
                variant="outline" 
                className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={handleSignOut}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </motion.div>
          </TabsContent>

          {/* ============ BILLING TAB ============ */}
          <TabsContent value="billing" className="space-y-8">
            {/* Current Plan Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="rounded-2xl border border-border/50 bg-card p-6 md:p-8">
                <div className="mb-6">
                  <h3 className="text-xl md:text-2xl font-normal tracking-tight text-foreground mb-2">
                    Your Plan
                  </h3>
                  <p className="text-sm text-muted-foreground/70">
                    Manage your subscription
                  </p>
                </div>

                {subscriptionLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-20 w-full rounded-2xl" />
                    <Skeleton className="h-16 w-full rounded-2xl" />
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Trial Countdown Banner - Calm luxury style */}
                    {subscription?.status === 'trialing' && getTrialDaysRemaining() > 0 && (
                      <motion.div 
                        className="rounded-2xl bg-foreground text-background p-4 sm:p-6"
                        whileHover={{ y: -2, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="flex items-center justify-center w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-background/10 shrink-0">
                              <span className="text-lg sm:text-2xl font-light tracking-tight">{getTrialDaysRemaining()}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm sm:text-lg font-normal tracking-tight truncate">
                                {getTrialDaysRemaining() === 1 ? 'Last day' : `${getTrialDaysRemaining()} days left`}
                              </p>
                              <p className="text-xs sm:text-sm text-background/60 truncate">
                                Ends {subscription.trial_ends_at 
                                  ? new Date(subscription.trial_ends_at).toLocaleDateString('en-US', { 
                                      month: 'short', 
                                      day: 'numeric'
                                    })
                                  : 'soon'}
                              </p>
                            </div>
                          </div>
                          <motion.button
                            className="px-3 sm:px-6 py-2 rounded-full text-xs sm:text-sm font-medium bg-background text-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-300 shrink-0"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowPlanDialog(true)}
                          >
                            Subscribe
                          </motion.button>
                        </div>
                      </motion.div>
                    )}

                    {/* Current Plan Display - Clean minimal card */}
                    <div className="flex items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl border border-border/50 bg-muted/30">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 flex-wrap">
                            <span className="text-sm sm:text-lg font-normal tracking-tight text-foreground truncate">
                              {subscription?.status === 'cancelled' && !hasScheduledDowngrade()
                                ? 'Cancelled' 
                                : subscription?.tier === 'pro' 
                                ? 'Pro' 
                                : subscription?.tier === 'agency' 
                                ? 'Agency' 
                                : 'Basic'}
                            </span>
                            <span className={`text-[9px] sm:text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${
                              hasScheduledDowngrade()
                                ? 'bg-muted text-muted-foreground'
                                : subscription?.status === 'cancelled'
                                ? 'bg-muted text-muted-foreground'
                                : subscription?.status === 'active' && subscription?.tier !== 'free'
                                ? 'bg-success/20 text-success' 
                                : subscription?.status === 'trialing'
                                ? 'bg-primary/20 text-primary'
                                : 'bg-muted text-muted-foreground'
                            }`}>
                              {hasScheduledDowngrade()
                                ? `${getDaysUntilPlanChange()}d`
                                : subscription?.status === 'cancelled'
                                ? 'Off'
                                : subscription?.status === 'trialing' 
                                ? 'Trial'
                                : subscription?.status === 'active' && subscription?.tier !== 'free'
                                ? 'Active'
                                : 'Free'}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-0.5">
                            <span className="text-lg sm:text-2xl font-light tracking-tight text-foreground">
                              {subscription?.status === 'cancelled' && !hasScheduledDowngrade()
                                ? '$0'
                                : subscription?.status === 'trialing'
                                ? '$0'
                                : subscription?.tier === 'pro' 
                                ? '$39.99' 
                                : subscription?.tier === 'agency' 
                                ? '$99.99' 
                                : '$0'}
                            </span>
                            <span className="text-xs sm:text-sm text-muted-foreground/60">/mo</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1.5 sm:gap-2 shrink-0">
                        {(!subscription || subscription.tier === 'free' || subscription.status === 'cancelled') && !hasScheduledDowngrade() && (
                          <motion.button
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium bg-foreground text-background hover:bg-primary hover:text-primary-foreground transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowPlanDialog(true)}
                          >
                            Upgrade
                          </motion.button>
                        )}
                        {subscription && subscription.tier !== 'free' && subscription.status !== 'cancelled' && subscription.status !== 'trialing' && !hasScheduledDowngrade() && (
                          <motion.button
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium border border-border/50 text-foreground hover:bg-muted transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setShowPlanDialog(true)}
                          >
                            Change
                          </motion.button>
                        )}
                        {subscription && subscription.tier !== 'free' && (subscription.status === 'active' || subscription.status === 'trialing') && (
                          <motion.button
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium border border-border/50 text-foreground hover:bg-muted transition-all duration-300 flex items-center gap-1.5"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => openCustomerPortal()}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Billing</span>
                          </motion.button>
                        )}
                      </div>
                    </div>

                    {/* Scheduled Downgrade Notice */}
                    {hasScheduledDowngrade() && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-muted/30 border border-border/50">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                                Changing to {getScheduledDowngrade()?.tierName || 'Free'}
                              </p>
                              <p className="text-xs text-muted-foreground/70 truncate">
                                {getScheduledDowngrade()?.changeAt 
                                  ? getScheduledDowngrade()!.changeAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                  : 'Next billing'}
                              </p>
                            </div>
                          </div>
                          <motion.button
                            className="px-3 py-1.5 rounded-full text-xs font-medium border border-border/50 text-foreground hover:bg-muted transition-all duration-300 shrink-0"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={async () => {
                              setReactivating(true);
                              await cancelScheduledDowngrade();
                              setReactivating(false);
                            }}
                            disabled={reactivating}
                          >
                            {reactivating ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : 'Keep'}
                          </motion.button>
                        </div>
                      </div>
                    )}

                    {/* Cancelled Reactivation */}
                    {subscription?.status === 'cancelled' && !hasScheduledDowngrade() && (
                      <div className="p-4 sm:p-5 rounded-2xl bg-muted/30 border border-border/50">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs sm:text-sm text-muted-foreground/70 min-w-0 flex-1">
                            Cancelled. Reactivate for premium features.
                          </p>
                          <motion.button
                            className="px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium bg-foreground text-background hover:bg-primary hover:text-primary-foreground transition-all duration-300 shrink-0"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={reactivating}
                            onClick={async () => {
                              setReactivating(true);
                              await reactivateSubscription(subscription?.tier === 'agency' ? 'agency' : 'pro');
                              setReactivating(false);
                            }}
                          >
                            {reactivating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : 'Reactivate'}
                          </motion.button>
                        </div>
                      </div>
                    )}

                    {/* Upgrade Options for Free - Inverted Pro card style */}
                    {(!subscription || subscription.tier === 'free') && (
                      <div className="space-y-3 sm:space-y-4">
                        <p className="text-xs sm:text-sm text-muted-foreground/70">Available plans</p>
                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                          <motion.button 
                            onClick={() => setShowPlanDialog(true)}
                            className="relative rounded-xl sm:rounded-2xl bg-foreground text-background p-3 sm:p-5 text-left"
                            whileHover={{ y: -4, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                          >
                            <span className="absolute -top-2 left-3 sm:left-5 text-[8px] sm:text-[10px] uppercase tracking-[0.1em] bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-medium">
                              Popular
                            </span>
                            <p className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.1em] text-background/60 mb-2 pt-1">Pro</p>
                            <div className="flex items-baseline gap-0.5 mb-1">
                              <span className="text-xl sm:text-3xl font-light tracking-tight">$39.99</span>
                              <span className="text-[10px] sm:text-sm text-background/50">/mo</span>
                            </div>
                            <p className="text-[10px] sm:text-xs text-background/60 truncate">Unlimited AI</p>
                          </motion.button>
                          <motion.button 
                            onClick={() => setShowPlanDialog(true)}
                            className="rounded-xl sm:rounded-2xl border border-border/50 bg-card p-3 sm:p-5 text-left hover:border-border transition-all duration-300"
                            whileHover={{ y: -4, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                          >
                            <p className="text-[10px] sm:text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground mb-2">Agency</p>
                            <div className="flex items-baseline gap-0.5 mb-1">
                              <span className="text-xl sm:text-3xl font-light tracking-tight text-foreground">$99.99</span>
                              <span className="text-[10px] sm:text-sm text-muted-foreground/60">/mo</span>
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Team features</p>
                          </motion.button>
                        </div>
                      </div>
                    )}

                    {/* Downgrade Options for Paid */}
                    {subscription && subscription.tier !== 'free' && subscription.status !== 'cancelled' && !hasScheduledDowngrade() && (
                      <div className="pt-4 border-t border-border/30">
                        <p className="text-sm text-muted-foreground/70 mb-4">Change plan</p>
                        <div className="flex flex-wrap gap-2">
                          {subscription.tier === 'agency' && (
                            <motion.button 
                              className="px-4 py-2 rounded-full text-xs font-medium border border-border/50 text-muted-foreground hover:bg-muted transition-all duration-300"
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              disabled={downgrading}
                              onClick={async () => {
                                setDowngrading(true);
                                await scheduleDowngrade('pro');
                                setDowngrading(false);
                              }}
                            >
                              {downgrading ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2 inline" /> : null}
                              Downgrade to Pro
                            </motion.button>
                          )}
                          <motion.button 
                            className="px-4 py-2 rounded-full text-xs font-medium border border-border/50 text-muted-foreground hover:bg-muted transition-all duration-300"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            disabled={downgrading}
                            onClick={async () => {
                              setDowngrading(true);
                              await scheduleDowngrade('free');
                              setDowngrading(false);
                            }}
                          >
                            {downgrading ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2 inline" /> : null}
                            Downgrade to Free
                          </motion.button>
                        </div>
                        <p className="text-xs text-muted-foreground/50 mt-3">
                          You'll keep your current features until your billing period ends.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Payment Methods */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-6 md:p-8">
                <div className="mb-3 sm:mb-4">
                  <h3 className="text-base sm:text-lg font-normal tracking-tight text-foreground mb-0.5 sm:mb-1">
                    Payment Methods
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/70">
                    Manage payments
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 py-3 border-t border-border/30">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">Add payment method</p>
                    <p className="text-xs text-muted-foreground/70 truncate">Card or bank</p>
                  </div>
                  <motion.button
                    className="px-3 py-1.5 rounded-full text-xs font-medium border border-border/50 text-foreground hover:bg-muted transition-all duration-300 flex items-center gap-1.5 shrink-0"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowPaymentDialog(true)}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Add
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Billing History */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="rounded-2xl border border-border/50 bg-card p-4 sm:p-6 md:p-8">
                <div className="mb-3 sm:mb-4">
                  <h3 className="text-base sm:text-lg font-normal tracking-tight text-foreground mb-0.5 sm:mb-1">
                    Billing History
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground/70">
                    Invoices & receipts
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 py-3 border-t border-border/30">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">View transactions</p>
                    <p className="text-xs text-muted-foreground/70 truncate">All payments</p>
                  </div>
                  <motion.button
                    className="px-3 py-1.5 rounded-full text-xs font-medium border border-border/50 text-foreground hover:bg-muted transition-all duration-300 flex items-center gap-1.5 shrink-0"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate('/dashboard/billing')}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    View
                  </motion.button>
                </div>
              </div>
            </motion.div>

            {/* Cancel Subscription */}
            {subscription && subscription.tier !== 'free' && subscription.status !== 'cancelled' && !hasScheduledDowngrade() && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="rounded-2xl border border-destructive/20 bg-card p-4 sm:p-6 md:p-8">
                  <div className="mb-3 sm:mb-4">
                    <h3 className="text-base sm:text-lg font-normal tracking-tight text-destructive mb-0.5 sm:mb-1">
                      Cancel Subscription
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground/70">
                      Cancel immediately
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-3 border-t border-border/30">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">Cancel now</p>
                      <p className="text-xs text-muted-foreground/70 truncate">Lose premium access</p>
                    </div>
                    <motion.button
                      className="px-3 py-1.5 rounded-full text-xs font-medium text-destructive hover:bg-destructive/10 transition-all duration-300 shrink-0"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowCancelDialog(true)}
                    >
                      Cancel
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            )}
          </TabsContent>

          {/* ============ NOTIFICATIONS TAB ============ */}
          <TabsContent value="notifications" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Bell className="w-4 h-4 text-accent" />
                    Notifications
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Choose what you want to be notified about
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1">
                  {loading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex items-center justify-between py-3">
                          <div className="flex items-center gap-3">
                            <Skeleton className="w-9 h-9 rounded-lg" />
                            <div>
                              <Skeleton className="h-4 w-32 mb-1" />
                              <Skeleton className="h-3 w-48" />
                            </div>
                          </div>
                          <Skeleton className="h-5 w-10 rounded-full" />
                        </div>
                      ))}
                    </div>
                  ) : settings ? (
                    <>
                      <NotificationToggle
                        icon={Megaphone}
                        title="Post Published"
                        description="Get notified when your posts go live"
                        iconColor="text-green-500"
                        checked={settings.notify_post_published}
                        onCheckedChange={(checked) => updateSetting('notify_post_published', checked)}
                      />
                      <Separator />
                      <NotificationToggle
                        icon={Calendar}
                        title="Post Scheduled"
                        description="Confirmation when posts are scheduled"
                        iconColor="text-orange-500"
                        checked={settings.notify_post_scheduled}
                        onCheckedChange={(checked) => updateSetting('notify_post_scheduled', checked)}
                      />
                      <Separator />
                      <NotificationToggle
                        icon={TrendingUp}
                        title="Engagement Updates"
                        description="When your posts get significant engagement"
                        iconColor="text-blue-500"
                        checked={settings.notify_engagement_updates}
                        onCheckedChange={(checked) => updateSetting('notify_engagement_updates', checked)}
                      />
                      <Separator />
                      <NotificationToggle
                        icon={Sparkles}
                        title="Weekly Summary"
                        description="Your weekly content performance report"
                        iconColor="text-purple-500"
                        checked={settings.notify_weekly_summary}
                        onCheckedChange={(checked) => updateSetting('notify_weekly_summary', checked)}
                      />
                      <Separator />
                      <NotificationToggle
                        icon={Lightbulb}
                        title="Tips & Updates"
                        description="New features and content tips"
                        iconColor="text-accent"
                        checked={settings.notify_tips_and_updates}
                        onCheckedChange={(checked) => updateSetting('notify_tips_and_updates', checked)}
                      />
                    </>
                  ) : null}
                </CardContent>
              </Card>
            </motion.div>

            {/* Email Preferences */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Mail className="w-4 h-4 text-accent" />
                    Email Preferences
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Control email notifications
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <Skeleton className="w-9 h-9 rounded-lg" />
                        <div>
                          <Skeleton className="h-4 w-32 mb-1" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                      </div>
                      <Skeleton className="h-5 w-10 rounded-full" />
                    </div>
                  ) : settings ? (
                    <NotificationToggle
                      icon={Mail}
                      title="Email Notifications"
                      description="Receive notifications via email"
                      checked={settings.email_notifications}
                      onCheckedChange={(checked) => updateSetting('email_notifications', checked)}
                    />
                  ) : null}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
        </motion.div>
      </div>

      {/* Profile Photo Preview Modal */}
      <Dialog open={showAvatarPreview} onOpenChange={setShowAvatarPreview}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-black/90 border-none">
          <div className="relative flex items-center justify-center p-4">
            {profile?.avatar_url && (
              <img 
                src={profile.avatar_url} 
                alt="Profile Preview" 
                className="max-w-full max-h-[70vh] rounded-lg object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Payment Method Dialog */}
      <PaymentMethodDialog 
        open={showPaymentDialog} 
        onOpenChange={setShowPaymentDialog} 
      />

      {/* Plan Selection Dialog */}
      <PlanSelectionDialog 
        open={showPlanDialog} 
        onOpenChange={setShowPlanDialog}
      />

      {/* Cancellation Dialog */}
      <CancellationDialog 
        open={showCancelDialog} 
        onOpenChange={setShowCancelDialog}
      />

      {/* Change Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Enter your new password below. Make sure it's at least 6 characters.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="new-password" className="text-sm font-medium text-foreground">
                New Password
              </label>
              <Input
                id="new-password"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">
                Confirm Password
              </label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleChangePassword} disabled={changingPassword}>
              {changingPassword ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Key className="w-4 h-4 mr-2" />
              )}
              Update Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={(open) => {
        setShowDeleteDialog(open);
        if (!open) resetDeleteDialog();
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              {deleteStep === 'confirm' ? 'Delete Account' : 'Verify Your Identity'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                {deleteStep === 'confirm' ? (
                  <>
                    <p>
                      This action is <strong>permanent and irreversible</strong>. All your data will be deleted including:
                    </p>
                    <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
                      <li>Your profile and settings</li>
                      <li>All content posts and scheduled posts</li>
                      <li>Media library files</li>
                      <li>Social connections</li>
                      <li>Subscription and billing history</li>
                    </ul>
                    <div className="pt-2">
                      <label htmlFor="delete-confirm" className="text-sm font-medium text-foreground">
                        Type <strong>DELETE</strong> to confirm:
                      </label>
                      <Input
                        id="delete-confirm"
                        className="mt-2"
                        placeholder="Type DELETE"
                        value={deleteConfirmText}
                        onChange={(e) => setDeleteConfirmText(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      For your security, please enter your password to confirm account deletion.
                    </p>
                    <div className="p-3 bg-secondary/50 rounded-lg flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                        {user?.email?.[0].toUpperCase()}
                      </div>
                      <div className="text-sm text-foreground">{user?.email}</div>
                    </div>
                    <div className="pt-2">
                      <label htmlFor="delete-password" className="text-sm font-medium text-foreground">
                        Enter your password:
                      </label>
                      <Input
                        id="delete-password"
                        type="password"
                        className="mt-2"
                        placeholder="Your password"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && deletePassword) handleDeleteAccount();
                        }}
                      />
                    </div>
                  </>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {deleteStep === 'confirm' ? (
              <>
                <AlertDialogCancel onClick={resetDeleteDialog}>
                  Cancel
                </AlertDialogCancel>
                <Button
                  variant="destructive"
                  onClick={handleDeleteStep1}
                  disabled={deleteConfirmText !== "DELETE"}
                >
                  Continue
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setDeleteStep('confirm')}>
                  Back
                </Button>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={handleDeleteAccount}
                  disabled={!deletePassword || deletingAccount}
                >
                  {deletingAccount ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4 mr-2" />
                  )}
                  Delete My Account
                </AlertDialogAction>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rating Dialog */}
      <RatingDialog 
        forceOpen={showRatingDialog} 
        onOpenChange={setShowRatingDialog} 
      />
    </DashboardLayout>
  );
}
