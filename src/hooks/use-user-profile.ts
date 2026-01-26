import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface UserProfile {
  display_name: string | null;
  title: string | null;
  avatar_url: string | null;
  logo_url: string | null;
  brand_tone: string | null;
  emoji_usage: string | null;
  brand_colors: any;
  // Extended brand voice settings
  cta_style: string | null;
  hook_style: string | null;
  hashtag_style: string | null;
  primary_city: string | null;
  content_focus: string[] | null;
}

export interface BrandVoiceSettings {
  tone: string;
  emojiLevel: string;
  ctaStyle: string;
  hookStyle: string;
  hashtagStyle: string;
  primaryCity: string | null;
  contentFocus: string[];
}

// Global state to share profile across components - keyed by user ID
let globalProfile: UserProfile | null = null;
let globalUserId: string | null = null;
let globalListeners: Set<(profile: UserProfile | null) => void> = new Set();

const notifyListeners = (profile: UserProfile | null, userId: string | null) => {
  globalProfile = profile;
  globalUserId = userId;
  globalListeners.forEach(listener => listener(profile));
};

// Clear profile when user changes
const clearGlobalProfile = () => {
  globalProfile = null;
  globalUserId = null;
  globalListeners.forEach(listener => listener(null));
};

export function useUserProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const lastUserIdRef = useRef<string | null>(null);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!userId) {
      notifyListeners(null, null);
      setLoading(false);
      return;
    }

    setLoading(true);
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, title, avatar_url, logo_url, brand_tone, emoji_usage, brand_colors, cta_style, hook_style, hashtag_style, primary_city, content_focus")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        console.error("Error fetching profile:", error);
        notifyListeners(null, userId);
      } else {
        notifyListeners(data, userId);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      notifyListeners(null, userId);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    if (globalProfile && globalUserId === user?.id) {
      const newProfile = { ...globalProfile, ...updates };
      notifyListeners(newProfile, globalUserId);
    }
  }, [user?.id]);

  const refetch = useCallback(() => {
    if (user?.id) {
      fetchProfile(user.id);
    }
  }, [user?.id, fetchProfile]);

  // Handle user changes - clear and refetch when user ID changes
  useEffect(() => {
    const currentUserId = user?.id ?? null;
    
    // User changed - clear old profile immediately
    if (lastUserIdRef.current !== currentUserId) {
      if (lastUserIdRef.current !== null) {
        // Different user or logged out - clear profile immediately
        clearGlobalProfile();
        setProfile(null);
      }
      lastUserIdRef.current = currentUserId;
    }

    if (!currentUserId) {
      setLoading(false);
      return;
    }

    // Check if cached profile matches current user
    if (globalProfile && globalUserId === currentUserId) {
      setProfile(globalProfile);
      setLoading(false);
    } else {
      // Fetch fresh profile for new user
      fetchProfile(currentUserId);
    }
  }, [user?.id, fetchProfile]);

  // Register listener for profile updates
  useEffect(() => {
    const listener = (newProfile: UserProfile | null) => {
      // Only update if it's for the current user
      if (globalUserId === user?.id || (globalUserId === null && user === null)) {
        setProfile(newProfile);
      }
    };
    globalListeners.add(listener);

    return () => {
      globalListeners.delete(listener);
    };
  }, [user?.id]);

  // Set up realtime subscription for profile changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.new && user?.id) {
            const newData = payload.new as any;
            notifyListeners({
              display_name: newData.display_name,
              title: newData.title,
              avatar_url: newData.avatar_url,
              logo_url: newData.logo_url,
              brand_tone: newData.brand_tone,
              emoji_usage: newData.emoji_usage,
              brand_colors: newData.brand_colors,
              cta_style: newData.cta_style,
              hook_style: newData.hook_style,
              hashtag_style: newData.hashtag_style,
              primary_city: newData.primary_city,
              content_focus: newData.content_focus,
            }, user.id);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Helper to get brand voice settings for AI content generation
  const getBrandVoiceSettings = useCallback((): BrandVoiceSettings => {
    return {
      tone: profile?.brand_tone || 'professional',
      emojiLevel: profile?.emoji_usage || 'minimal',
      ctaStyle: profile?.cta_style || 'subtle',
      hookStyle: profile?.hook_style || 'question',
      hashtagStyle: profile?.hashtag_style || 'moderate',
      primaryCity: profile?.primary_city || null,
      contentFocus: profile?.content_focus || ['listings', 'market_updates', 'tips'],
    };
  }, [profile]);

  return {
    profile,
    loading,
    updateProfile,
    refetch,
    getBrandVoiceSettings,
  };
}
