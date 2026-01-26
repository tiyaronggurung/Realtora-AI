import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from './use-subscription';

type AIReelEvent = 
  | 'ai_reels_viewed'
  | 'ai_reels_preset_selected'
  | 'ai_reels_generate_started'
  | 'ai_reels_generate_succeeded'
  | 'ai_reels_generate_failed'
  | 'ai_reels_saved_to_library'
  | 'ai_reels_mp4_converted'
  | 'ai_reels_mp4_conversion_started'
  | 'ai_reels_mp4_conversion_succeeded'
  | 'ai_reels_mp4_conversion_failed'
  | 'ai_reels_publish_kit_downloaded'
  | 'ai_reels_lead_page_created'
  | 'ai_reels_lead_page_copied'
  // New events for next steps + hooks
  | 'ai_reels_marked_posted'
  | 'ai_reels_next_steps_viewed'
  | 'ai_reels_hook_selected'
  | 'ai_reels_cover_selected';

interface AIReelEventProps {
  preset_id?: string;
  duration?: number;
  time_to_complete?: number;
  reel_id?: string;
  error?: string;
  // Quality control additions
  intensity?: string;
  is_retry?: boolean;
  quality_score?: number;
  // Pipeline additions
  export_preset?: string;
  // Hook additions
  hook_id?: string;
  hook_category?: string;
  // Cover additions
  cover_position?: string;
}

export function useAIReelsAnalytics() {
  const { user } = useAuth();
  const { subscription } = useSubscription();

  const trackEvent = useCallback(async (
    eventName: AIReelEvent,
    props?: AIReelEventProps
  ) => {
    if (!user) return;

    try {
      await supabase.from('analytics_events').insert({
        user_id: user.id,
        event_name: eventName,
        event_props: {
          ...props,
          tier: subscription?.tier || 'free',
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to track AI Reels event:', error);
    }
  }, [user, subscription?.tier]);

  return { trackEvent };
}
