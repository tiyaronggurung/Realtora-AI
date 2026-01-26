import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isBrainEnabled } from "@/lib/feature-flags";

// Types for Brain data
export interface BrainProfile {
  user_id: string;
  brand_tone: string;
  emoji_level: number;
  cta_style: string;
  sentence_length: string;
  preferred_formats: Record<string, any>;
  updated_at: string;
  // Caption style preferences
  caption_format: 'spaced' | 'continuous' | 'mixed';
  caption_length: 'short' | 'medium' | 'long' | 'very_long';
  platform_style: 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'universal';
  line_breaks: number;
  hashtag_count: number;
  include_hook: boolean;
  include_cta: boolean;
  include_emojis_in_text: boolean;
}

export interface BrainPreference {
  id: string;
  user_id: string;
  key: string;
  weight: number;
  count: number;
  last_used_at: string;
}

export interface BrainEvent {
  id: string;
  user_id: string;
  event_type: 'GENERATED' | 'EDITED' | 'APPROVED' | 'SCHEDULED' | 'POSTED' | 'SKIPPED';
  metadata: Record<string, any>;
  created_at: string;
}

export interface BrainLocalContext {
  user_id: string;
  city: string | null;
  zip_codes: string[];
  topics: Record<string, any>;
  updated_at: string;
}

export interface BrainContext {
  tone: string;
  emoji_level: number;
  cta_style: string;
  sentence_length: string;
  preferred_topics: string[];
  preferred_formats: string[];
  top_post_types: string[];
  top_power_ups: string[];
  local_city: string | null;
  specialties: string[];
  // Caption style preferences
  caption_format: 'spaced' | 'continuous' | 'mixed';
  caption_length: 'short' | 'medium' | 'long' | 'very_long';
  platform_style: 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'universal';
  line_breaks: number;
  hashtag_count: number;
  include_hook: boolean;
  include_cta: boolean;
  include_emojis_in_text: boolean;
  // Template style learning
  preferred_template_styles: string[];
  preferred_categories: string[];
  // Raw preferences for template sorting
  preferences: BrainPreference[];
}

// Weight adjustments for learning
const WEIGHT_APPROVE_NO_EDIT = 2;
const WEIGHT_APPROVE_WITH_EDIT = 1;
const WEIGHT_SKIP = -1;

export function useBrain() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<BrainProfile | null>(null);
  const [preferences, setPreferences] = useState<BrainPreference[]>([]);
  const [localContext, setLocalContext] = useState<BrainLocalContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [recentEvents, setRecentEvents] = useState<BrainEvent[]>([]);
  const [enabled, setEnabled] = useState(() => isBrainEnabled());
  const [userSpecialties, setUserSpecialties] = useState<string[]>([]);

  // Fetch brain data (skip if disabled)
  const fetchBrainData = useCallback(async () => {
    if (!user || !enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      // Fetch profile, preferences, local context, events, AND user specialties in parallel
      const [profileRes, prefsRes, localRes, eventsRes, userProfileRes] = await Promise.all([
        supabase
          .from('brain_profile')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('brain_preferences')
          .select('*')
          .eq('user_id', user.id)
          .order('weight', { ascending: false }),
        supabase
          .from('brain_local_context')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('brain_events')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('profiles')
          .select('specialties')
          .eq('user_id', user.id)
          .maybeSingle()
      ]);

      if (profileRes.data) setProfile(profileRes.data as BrainProfile);
      if (prefsRes.data) setPreferences(prefsRes.data as BrainPreference[]);
      if (localRes.data) setLocalContext(localRes.data as BrainLocalContext);
      if (eventsRes.data) setRecentEvents(eventsRes.data as BrainEvent[]);
      if (userProfileRes.data?.specialties) setUserSpecialties(userProfileRes.data.specialties);
    } catch (error) {
      console.error('Error fetching brain data:', error);
    } finally {
      setLoading(false);
    }
  }, [user, enabled]);

  useEffect(() => {
    fetchBrainData();
  }, [fetchBrainData]);

  // Initialize brain profile if it doesn't exist
  const initializeBrain = useCallback(async () => {
    if (!user || profile) return;
    
    try {
      const { error } = await supabase
        .from('brain_profile')
        .insert({
          user_id: user.id,
          brand_tone: 'professional',
          emoji_level: 1,
          cta_style: 'subtle',
          sentence_length: 'medium',
          preferred_formats: {},
          caption_format: 'spaced',
          caption_length: 'medium',
          platform_style: 'instagram',
          line_breaks: 2,
          hashtag_count: 7,
          include_hook: true,
          include_cta: true,
          include_emojis_in_text: true
        });
      
      if (!error) {
        await fetchBrainData();
      }
    } catch (error) {
      console.error('Error initializing brain:', error);
    }
  }, [user, profile, fetchBrainData]);

  // Update brain profile
  const updateProfile = useCallback(async (updates: Partial<BrainProfile>) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('brain_profile')
      .upsert({
        user_id: user.id,
        ...updates,
        updated_at: new Date().toISOString()
      });
    
    if (!error) {
      setProfile(prev => prev ? { ...prev, ...updates } : null);
    }
    return !error;
  }, [user]);

  // Update local context
  const updateLocalContext = useCallback(async (updates: Partial<BrainLocalContext>) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('brain_local_context')
      .upsert({
        user_id: user.id,
        ...updates,
        updated_at: new Date().toISOString()
      });
    
    if (!error) {
      setLocalContext(prev => prev ? { ...prev, ...updates } : null);
    }
    return !error;
  }, [user]);

  // Record a brain event and update preferences
  const recordEvent = useCallback(async (
    eventType: BrainEvent['event_type'],
    metadata: Record<string, any>
  ) => {
    if (!user) return;
    
    // Insert event to audit log
    const { error: eventError } = await supabase
      .from('brain_events')
      .insert({
        user_id: user.id,
        event_type: eventType,
        metadata
      });
    
    if (eventError) {
      console.error('Error recording brain event:', eventError);
      return;
    }

    // Calculate weight adjustment
    let weightDelta = 0;
    switch (eventType) {
      case 'APPROVED':
        weightDelta = metadata.edited ? WEIGHT_APPROVE_WITH_EDIT : WEIGHT_APPROVE_NO_EDIT;
        break;
      case 'SCHEDULED':
      case 'POSTED':
        weightDelta = WEIGHT_APPROVE_NO_EDIT;
        break;
      case 'SKIPPED':
        weightDelta = WEIGHT_SKIP;
        break;
      default:
        weightDelta = 0;
    }

    // Update preferences based on metadata keys
    const keysToUpdate: string[] = [];
    
    if (metadata.post_type) keysToUpdate.push(`post_type:${metadata.post_type}`);
    if (metadata.power_up_id) keysToUpdate.push(`powerup:${metadata.power_up_id}`);
    if (metadata.template_id) keysToUpdate.push(`template:${metadata.template_id}`);
    if (metadata.topic) keysToUpdate.push(`topic:${metadata.topic}`);
    if (metadata.platform) keysToUpdate.push(`platform:${metadata.platform}`);
    if (metadata.format) keysToUpdate.push(`format:${metadata.format}`);
    if (metadata.template_category) keysToUpdate.push(`category:${metadata.template_category}`);
    
    // Track template styles for learning user's preferred aesthetic
    if (metadata.template_styles && Array.isArray(metadata.template_styles)) {
      for (const style of metadata.template_styles) {
        if (style && typeof style === 'string') {
          keysToUpdate.push(`template_style:${style.toLowerCase()}`);
        }
      }
    }
    
    // For selection events (no approval), use small positive weight
    const selectionWeight = 1;
    const isSelectionEvent = metadata.event_subtype === 'format_selected' || 
                             metadata.event_subtype === 'topic_selected' ||
                             metadata.event_subtype === 'template_favorited' ||
                             metadata.event_subtype === 'search_selected';
    
    // Update each preference key
    for (const key of keysToUpdate) {
      await updatePreference(key, isSelectionEvent ? selectionWeight : weightDelta);
    }
  }, [user]);

  // Update a specific preference weight
  const updatePreference = useCallback(async (key: string, weightDelta: number) => {
    if (!user) return;
    
    // Check if preference exists
    const existing = preferences.find(p => p.key === key);
    
    if (existing) {
      await supabase
        .from('brain_preferences')
        .update({
          weight: existing.weight + weightDelta,
          count: existing.count + 1,
          last_used_at: new Date().toISOString()
        })
        .eq('id', existing.id);
    } else {
      await supabase
        .from('brain_preferences')
        .insert({
          user_id: user.id,
          key,
          weight: Math.max(0, weightDelta),
          count: 1,
          last_used_at: new Date().toISOString()
        });
    }
    
    // Refresh preferences
    const { data } = await supabase
      .from('brain_preferences')
      .select('*')
      .eq('user_id', user.id)
      .order('weight', { ascending: false });
    
    if (data) setPreferences(data as BrainPreference[]);
  }, [user, preferences]);

  // Get brain context for content generation
  const getBrainContext = useCallback((): BrainContext => {
    const topPrefs = preferences.slice(0, 20);
    
    const getTopByPrefix = (prefix: string, limit = 5) => 
      topPrefs
        .filter(p => p.key.startsWith(prefix) && p.weight > 0)
        .slice(0, limit)
        .map(p => p.key.replace(`${prefix}.`, ''));

    return {
      tone: profile?.brand_tone || 'professional',
      emoji_level: profile?.emoji_level ?? 1,
      cta_style: profile?.cta_style || 'subtle',
      sentence_length: profile?.sentence_length || 'medium',
      preferred_topics: getTopByPrefix('topic'),
      preferred_formats: Object.keys(profile?.preferred_formats || {}),
      top_post_types: getTopByPrefix('post_type'),
      top_power_ups: getTopByPrefix('powerup'),
      local_city: localContext?.city || null,
      specialties: userSpecialties,
      caption_format: profile?.caption_format || 'spaced',
      caption_length: profile?.caption_length || 'medium',
      platform_style: profile?.platform_style || 'instagram',
      line_breaks: profile?.line_breaks ?? 2,
      hashtag_count: profile?.hashtag_count ?? 7,
      include_hook: profile?.include_hook ?? true,
      include_cta: profile?.include_cta ?? true,
      include_emojis_in_text: profile?.include_emojis_in_text ?? true,
      // Template style learning - pass learned preferences
      preferred_template_styles: getTopByPrefix('template_style', 10),
      preferred_categories: getTopByPrefix('category', 5),
      // Raw preferences for template sorting on backend
      preferences: preferences.filter(p => p.weight > 0).slice(0, 50)
    };
  }, [profile, preferences, localContext, userSpecialties]);

  // Get insights for display
  const getInsights = useCallback(() => {
    const topPostTypes = preferences
      .filter(p => p.key.startsWith('post_type.') && p.weight > 0)
      .slice(0, 3)
      .map(p => ({
        type: p.key.replace('post_type.', ''),
        weight: p.weight,
        count: p.count
      }));

    const topPowerUps = preferences
      .filter(p => p.key.startsWith('powerup.') && p.weight > 0)
      .slice(0, 3)
      .map(p => ({
        id: p.key.replace('powerup.', ''),
        weight: p.weight,
        count: p.count
      }));

    const topTopics = preferences
      .filter(p => p.key.startsWith('topic.') && p.weight > 0)
      .slice(0, 5)
      .map(p => ({
        topic: p.key.replace('topic.', ''),
        weight: p.weight,
        count: p.count
      }));

    const topPlatforms = preferences
      .filter(p => p.key.startsWith('platform.') && p.weight > 0)
      .slice(0, 3)
      .map(p => ({
        platform: p.key.replace('platform.', ''),
        weight: p.weight,
        count: p.count
      }));

    // Analyze posting times from events
    const postingTimes = recentEvents
      .filter(e => e.event_type === 'POSTED' || e.event_type === 'SCHEDULED')
      .map(e => {
        const date = new Date(e.created_at);
        return {
          hour: date.getHours(),
          day: date.getDay()
        };
      });

    const hourCounts: Record<number, number> = {};
    const dayCounts: Record<number, number> = {};
    
    postingTimes.forEach(({ hour, day }) => {
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });

    const bestHour = Object.entries(hourCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0];
    const bestDay = Object.entries(dayCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0];

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    return {
      topPostTypes,
      topPowerUps,
      topTopics,
      topPlatforms,
      bestPostingTime: bestHour ? `${parseInt(bestHour) > 12 ? parseInt(bestHour) - 12 : bestHour}:00 ${parseInt(bestHour) >= 12 ? 'PM' : 'AM'}` : null,
      bestPostingDay: bestDay ? dayNames[parseInt(bestDay)] : null,
      totalEventsRecorded: recentEvents.length
    };
  }, [preferences, recentEvents]);

  // No-op recordEvent when disabled
  const safeRecordEvent = useCallback(async (
    eventType: BrainEvent['event_type'],
    metadata: Record<string, any>
  ) => {
    if (!enabled) return; // Skip when brain disabled
    return recordEvent(eventType, metadata);
  }, [enabled, recordEvent]);

  // Empty context when disabled
  const safeBrainContext = useCallback((): BrainContext => {
    if (!enabled) {
      return {
        tone: 'professional',
        emoji_level: 1,
        cta_style: 'subtle',
        sentence_length: 'medium',
        preferred_topics: [],
        preferred_formats: [],
        top_post_types: [],
        top_power_ups: [],
        local_city: null,
        specialties: [],
        caption_format: 'spaced',
        caption_length: 'medium',
        platform_style: 'instagram',
        line_breaks: 2,
        hashtag_count: 7,
        include_hook: true,
        include_cta: true,
        include_emojis_in_text: true,
        preferred_template_styles: [],
        preferred_categories: [],
        preferences: []
      };
    }
    return getBrainContext();
  }, [enabled, getBrainContext]);

  return {
    profile,
    preferences,
    localContext,
    recentEvents,
    loading,
    enabled, // Expose flag state
    initializeBrain,
    updateProfile,
    updateLocalContext,
    recordEvent: safeRecordEvent,
    getBrainContext: safeBrainContext,
    getInsights,
    refetch: fetchBrainData
  };
}
