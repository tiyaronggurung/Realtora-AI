import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface UserSettings {
  user_id: string;
  notify_post_published: boolean;
  notify_post_scheduled: boolean;
  notify_engagement_updates: boolean;
  notify_weekly_summary: boolean;
  notify_tips_and_updates: boolean;
  email_notifications: boolean;
  theme: string;
}

const defaultSettings: Omit<UserSettings, 'user_id'> = {
  notify_post_published: true,
  notify_post_scheduled: true,
  notify_engagement_updates: true,
  notify_weekly_summary: true,
  notify_tips_and_updates: false,
  email_notifications: true,
  theme: 'system',
};

export function useUserSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch user settings
  const fetchSettings = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSettings(data as UserSettings);
      } else {
        // Create default settings if none exist
        const newSettings = { user_id: user.id, ...defaultSettings };
        const { data: created, error: createError } = await supabase
          .from('user_settings')
          .insert(newSettings)
          .select()
          .single();

        if (createError) throw createError;
        setSettings(created as UserSettings);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      // Use default settings on error
      setSettings({ user_id: user.id, ...defaultSettings });
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Update a single setting
  const updateSetting = useCallback(async <K extends keyof Omit<UserSettings, 'user_id'>>(
    key: K,
    value: UserSettings[K]
  ) => {
    if (!user || !settings) return;

    // Optimistic update
    setSettings(prev => prev ? { ...prev, [key]: value } : null);

    try {
      const { error } = await supabase
        .from('user_settings')
        .update({ [key]: value })
        .eq('user_id', user.id);

      if (error) throw error;
    } catch (error) {
      // Revert on error
      setSettings(prev => prev ? { ...prev, [key]: settings[key] } : null);
      console.error('Error updating setting:', error);
      toast.error('Failed to update setting');
    }
  }, [user, settings]);

  // Save all settings
  const saveSettings = useCallback(async (newSettings: Partial<Omit<UserSettings, 'user_id'>>) => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('user_settings')
        .update(newSettings)
        .eq('user_id', user.id);

      if (error) throw error;

      setSettings(prev => prev ? { ...prev, ...newSettings } : null);
      toast.success('Settings saved');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return {
    settings,
    loading,
    saving,
    updateSetting,
    saveSettings,
    refetch: fetchSettings,
  };
}
