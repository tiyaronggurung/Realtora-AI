import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import type { Json } from '@/integrations/supabase/types';

export interface VideoLiteDefaults {
  // Step 3: Timing & Style
  motionMode: 'ken-burns' | 'none';
  intensity: 'subtle' | 'medium' | 'dramatic';
  reduceMotion: boolean;
  blurBackground: boolean;
  roundedCorners: boolean;
  aspectRatio: '9:16' | '1:1' | '16:9';
  slideDuration: number;
  transition: 'fade' | 'slide' | 'zoom' | 'none';
  
  // Step 4: Branding
  logoOverlay: boolean;
  logoPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  agentBadge: boolean;
  agentBadgePosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  endCardTemplate: string;
  
  // Step 5: Export
  exportPreset: string;
  coverSource: 'first' | 'best' | 'last' | 'endcard';
}

const DEFAULT_SETTINGS: VideoLiteDefaults = {
  motionMode: 'ken-burns',
  intensity: 'medium',
  reduceMotion: false,
  blurBackground: false,
  roundedCorners: false,
  aspectRatio: '9:16',
  slideDuration: 3,
  transition: 'fade',
  logoOverlay: false,
  logoPosition: 'bottom-right',
  agentBadge: false,
  agentBadgePosition: 'bottom-left',
  endCardTemplate: 'minimal',
  exportPreset: 'instagram-reels',
  coverSource: 'first',
};

const STORAGE_KEY = 'video_lite_defaults';

export function useVideoLiteDefaults() {
  const { user } = useAuth();
  const [defaults, setDefaults] = useState<VideoLiteDefaults>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Load defaults on mount
  useEffect(() => {
    if (!user) {
      // Fallback to localStorage for non-authenticated users
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          setDefaults({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
        } catch (e) {
          console.error('Failed to parse localStorage defaults:', e);
        }
      }
      setIsLoading(false);
      setHasLoaded(true);
      return;
    }

    const loadDefaults = async () => {
      try {
        // First try DB
        const { data, error } = await supabase
          .from('video_lite_defaults')
          .select('settings')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data?.settings) {
          const settings = data.settings as unknown as Partial<VideoLiteDefaults>;
          setDefaults({ ...DEFAULT_SETTINGS, ...settings });
        } else {
          // Fallback to localStorage if no DB record
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            try {
              setDefaults({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
            } catch (e) {
              console.error('Failed to parse localStorage defaults:', e);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load video lite defaults:', error);
        // Fallback to localStorage
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            setDefaults({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
          } catch (e) {
            console.error('Failed to parse localStorage defaults:', e);
          }
        }
      } finally {
        setIsLoading(false);
        setHasLoaded(true);
      }
    };

    loadDefaults();
  }, [user]);

  // Save defaults
  const saveDefaults = useCallback(async (newDefaults: Partial<VideoLiteDefaults>) => {
    const merged = { ...defaults, ...newDefaults };
    setIsSaving(true);

    try {
      if (user) {
        // Check if record exists
        const { data: existing } = await supabase
          .from('video_lite_defaults')
          .select('user_id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (existing) {
          // Update existing
          const { error } = await supabase
            .from('video_lite_defaults')
            .update({
              settings: merged as Json,
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', user.id);

          if (error) throw error;
        } else {
          // Insert new - need to use raw SQL or explicit cast for insert
          const { error } = await supabase
            .from('video_lite_defaults')
            .insert([{
              user_id: user.id,
              settings: merged as Json,
            }]);

          if (error) throw error;
        }
      }

      // Also save to localStorage as backup
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      setDefaults(merged);
      toast.success('Defaults saved!');
    } catch (error) {
      console.error('Failed to save defaults:', error);
      // At least save to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      setDefaults(merged);
      toast.error('Could not save to cloud, saved locally');
    } finally {
      setIsSaving(false);
    }
  }, [user, defaults]);

  // Reset to saved defaults
  const resetToDefaults = useCallback(() => {
    toast.success('Reset to your saved defaults');
    return defaults;
  }, [defaults]);

  // Get initial values for a new draft
  const getInitialValues = useCallback(() => {
    return { ...defaults };
  }, [defaults]);

  return {
    defaults,
    isLoading,
    isSaving,
    hasLoaded,
    saveDefaults,
    resetToDefaults,
    getInitialValues,
    DEFAULT_SETTINGS,
  };
}
