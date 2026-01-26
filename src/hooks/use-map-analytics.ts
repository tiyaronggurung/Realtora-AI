import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from './use-subscription';
import type { GeoLevel, MapLayer } from './use-map-performance-data';
import type { BenchmarkPeriod } from './use-benchmarks-mode';

type MapEventName =
  | 'map_layer_changed'
  | 'map_geo_level_changed'
  | 'map_period_changed'
  | 'map_area_clicked'
  | 'map_top_area_clicked'
  | 'map_generate_clicked'
  | 'map_save_area_clicked'
  | 'map_opportunities_toggled'
  | 'map_mode_switched';

interface MapEventProps {
  // Source for comparing performance page vs map
  source: 'performance_page' | 'market_map';
  // Layer/control values
  layer?: MapLayer;
  geo_level?: GeoLevel;
  period_days?: BenchmarkPeriod;
  // Area info
  area_key?: string;
  area_label?: string;
  area_level?: GeoLevel;
  // Action outcomes
  opportunity_type?: 'opportunity' | 'oversaturated' | 'normal';
  is_opportunity?: boolean;
  show_opportunities?: boolean;
  // Mode info
  data_mode?: 'mock' | 'real';
  map_mode?: 'performance' | 'research';
  // Previous values for change events
  previous_value?: string;
  new_value?: string;
}

/**
 * Hook for tracking map interaction analytics.
 * Uses the same analytics_events table with a `source` field
 * to differentiate between performance_page and market_map usage.
 */
export function useMapAnalytics() {
  const { user } = useAuth();
  const { subscription } = useSubscription();

  const trackEvent = useCallback(async (
    eventName: MapEventName,
    props: MapEventProps
  ) => {
    if (!user?.id) return;

    try {
      await supabase.from('analytics_events').insert({
        user_id: user.id,
        event_name: eventName,
        event_props: {
          ...props,
          tier: subscription?.tier || 'free',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to track map event:', error);
    }
  }, [user?.id, subscription?.tier]);

  // Convenience methods for specific events
  const trackLayerChange = useCallback((
    previousLayer: MapLayer,
    newLayer: MapLayer,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_layer_changed', {
      source,
      previous_value: previousLayer,
      new_value: newLayer,
      layer: newLayer,
    });
  }, [trackEvent]);

  const trackGeoLevelChange = useCallback((
    previousLevel: GeoLevel,
    newLevel: GeoLevel,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_geo_level_changed', {
      source,
      previous_value: previousLevel,
      new_value: newLevel,
      geo_level: newLevel,
    });
  }, [trackEvent]);

  const trackPeriodChange = useCallback((
    previousPeriod: BenchmarkPeriod,
    newPeriod: BenchmarkPeriod,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_period_changed', {
      source,
      previous_value: String(previousPeriod),
      new_value: String(newPeriod),
      period_days: newPeriod,
    });
  }, [trackEvent]);

  const trackAreaClicked = useCallback((
    area: { area_key: string; area_label: string; level: GeoLevel },
    opportunityType: 'opportunity' | 'oversaturated' | 'normal',
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_area_clicked', {
      source,
      area_key: area.area_key,
      area_label: area.area_label,
      area_level: area.level,
      opportunity_type: opportunityType,
    });
  }, [trackEvent]);

  const trackTopAreaClicked = useCallback((
    area: { area_key: string; area_label: string; level: GeoLevel },
    listType: 'engagement' | 'creators' | 'opportunity',
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_top_area_clicked', {
      source,
      area_key: area.area_key,
      area_label: area.area_label,
      area_level: area.level,
      previous_value: listType, // Using previous_value to store list type
    });
  }, [trackEvent]);

  const trackGenerateClicked = useCallback((
    area: { area_key: string; area_label: string; level: GeoLevel },
    insight: string,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_generate_clicked', {
      source,
      area_key: area.area_key,
      area_label: area.area_label,
      area_level: area.level,
      new_value: insight, // Using new_value to store the insight text
    });
  }, [trackEvent]);

  const trackSaveAreaClicked = useCallback((
    area: { area_key: string; area_label: string; level: GeoLevel },
    isOpportunity: boolean,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_save_area_clicked', {
      source,
      area_key: area.area_key,
      area_label: area.area_label,
      area_level: area.level,
      is_opportunity: isOpportunity,
    });
  }, [trackEvent]);

  const trackOpportunitiesToggled = useCallback((
    enabled: boolean,
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_opportunities_toggled', {
      source,
      show_opportunities: enabled,
    });
  }, [trackEvent]);

  const trackModeSwitched = useCallback((
    newMode: 'performance' | 'research',
    source: 'performance_page' | 'market_map' = 'market_map'
  ) => {
    return trackEvent('map_mode_switched', {
      source,
      map_mode: newMode,
    });
  }, [trackEvent]);

  return {
    trackEvent,
    trackLayerChange,
    trackGeoLevelChange,
    trackPeriodChange,
    trackAreaClicked,
    trackTopAreaClicked,
    trackGenerateClicked,
    trackSaveAreaClicked,
    trackOpportunitiesToggled,
    trackModeSwitched,
  };
}
