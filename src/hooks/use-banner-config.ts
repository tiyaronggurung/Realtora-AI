import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BannerConfig {
  enabled: boolean;
  emoji: string;
  highlight: string;
  message: string;
  showSpots: boolean;
  initialSpots: number;
  minSpots: number;
  gradientPreset: 'default' | 'ocean' | 'sunset' | 'forest' | 'purple' | 'custom';
  customGradientFrom: string;
  customGradientVia: string;
  customGradientTo: string;
}

export const GRADIENT_PRESETS = {
  default: { from: 'hsl(var(--accent))', via: 'hsl(var(--primary))', to: 'hsl(var(--accent))' },
  ocean: { from: '#0ea5e9', via: '#6366f1', to: '#0ea5e9' },
  sunset: { from: '#f97316', via: '#ec4899', to: '#f97316' },
  forest: { from: '#22c55e', via: '#14b8a6', to: '#22c55e' },
  purple: { from: '#8b5cf6', via: '#a855f7', to: '#8b5cf6' },
  custom: { from: '#8b5cf6', via: '#ec4899', to: '#8b5cf6' },
};

const DEFAULT_BANNER_CONFIG: BannerConfig = {
  enabled: false, // Start disabled until we load from DB
  emoji: "🎉",
  highlight: "December Special:",
  message: "50% off Pro for first 3 months",
  showSpots: true,
  initialSpots: 7,
  minSpots: 3,
  gradientPreset: 'default',
  customGradientFrom: '#8b5cf6',
  customGradientVia: '#ec4899',
  customGradientTo: '#8b5cf6',
};

const BANNER_UPDATE_EVENT = "banner-config-updated";

// Map database columns to camelCase
const mapDbToConfig = (row: any): BannerConfig => ({
  enabled: row.enabled,
  emoji: row.emoji,
  highlight: row.highlight,
  message: row.message,
  showSpots: row.show_spots,
  initialSpots: row.initial_spots,
  minSpots: row.min_spots,
  gradientPreset: row.gradient_preset as BannerConfig['gradientPreset'],
  customGradientFrom: row.custom_gradient_from,
  customGradientVia: row.custom_gradient_via,
  customGradientTo: row.custom_gradient_to,
});

// Map camelCase to database columns
const mapConfigToDb = (config: Partial<BannerConfig>) => {
  const mapping: Record<string, string> = {
    enabled: 'enabled',
    emoji: 'emoji',
    highlight: 'highlight',
    message: 'message',
    showSpots: 'show_spots',
    initialSpots: 'initial_spots',
    minSpots: 'min_spots',
    gradientPreset: 'gradient_preset',
    customGradientFrom: 'custom_gradient_from',
    customGradientVia: 'custom_gradient_via',
    customGradientTo: 'custom_gradient_to',
  };

  const dbData: Record<string, any> = {};
  for (const [key, value] of Object.entries(config)) {
    if (mapping[key]) {
      dbData[mapping[key]] = value;
    }
  }
  return dbData;
};

export const useBannerConfig = () => {
  const [config, setConfig] = useState<BannerConfig>(DEFAULT_BANNER_CONFIG);
  const [loading, setLoading] = useState(true);
  const [configId, setConfigId] = useState<string | null>(null);
  const { user } = useAuth();

  // Fetch config from database
  const fetchConfig = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('banner_config')
        .select('*')
        .limit(1)
        .single();

      if (error) {
        console.error('Error fetching banner config:', error);
        return;
      }

      if (data) {
        setConfigId(data.id);
        setConfig(mapDbToConfig(data));
      }
    } catch (err) {
      console.error('Failed to fetch banner config:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  // Listen for local updates from other components
  useEffect(() => {
    const handleUpdate = () => {
      fetchConfig();
    };

    window.addEventListener(BANNER_UPDATE_EVENT, handleUpdate);
    return () => window.removeEventListener(BANNER_UPDATE_EVENT, handleUpdate);
  }, [fetchConfig]);

  const updateConfig = useCallback(async (key: keyof BannerConfig, value: any) => {
    if (!configId) return;

    // Optimistic update
    setConfig(prev => ({ ...prev, [key]: value }));

    const dbData = mapConfigToDb({ [key]: value });
    
    const { error } = await supabase
      .from('banner_config')
      .update({ ...dbData, updated_by: user?.id })
      .eq('id', configId);

    if (error) {
      console.error('Error updating banner config:', error);
      // Revert on error
      fetchConfig();
    }
  }, [configId, user?.id, fetchConfig]);

  const saveConfig = useCallback(async () => {
    if (!configId) return;

    const dbData = mapConfigToDb(config);
    
    const { error } = await supabase
      .from('banner_config')
      .update({ ...dbData, updated_by: user?.id })
      .eq('id', configId);

    if (error) {
      console.error('Error saving banner config:', error);
      throw error;
    }

    window.dispatchEvent(new CustomEvent(BANNER_UPDATE_EVENT));
  }, [configId, config, user?.id]);

  const resetToDefault = useCallback(async () => {
    if (!configId) return;

    const dbData = mapConfigToDb(DEFAULT_BANNER_CONFIG);
    
    const { error } = await supabase
      .from('banner_config')
      .update({ ...dbData, updated_by: user?.id })
      .eq('id', configId);

    if (error) {
      console.error('Error resetting banner config:', error);
      return;
    }

    setConfig(DEFAULT_BANNER_CONFIG);
    window.dispatchEvent(new CustomEvent(BANNER_UPDATE_EVENT));
  }, [configId, user?.id]);

  return { 
    config, 
    updateConfig, 
    saveConfig, 
    resetToDefault, 
    defaultConfig: DEFAULT_BANNER_CONFIG,
    loading,
    refetch: fetchConfig
  };
};