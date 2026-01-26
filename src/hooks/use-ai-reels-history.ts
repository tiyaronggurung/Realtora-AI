import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface AIReelRecord {
  id: string;
  created_at: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input_image_url: string | null;
  output_video_url: string | null;
  prompt: string | null;
  error: string | null;
  duration_seconds: number | null;
  luma_generation_id: string | null;
  preset_id: string | null;
  export_preset: string | null;
  title: string | null;
  mp4_media_id: string | null;
  library_media_id: string | null;
  publish_kit_media_id: string | null;
  lead_page_slug: string | null;
  status_updated_at: string | null;
  // Quality control fields
  retry_count: number;
  last_retry_at: string | null;
  parent_reel_id: string | null;
  quality_score: number | null;
  quality_issues: string[] | null;
  // Posting & cover fields
  posted_at: string | null;
  preferred_cover_position: string | null;
  hook_id: string | null;
}

export type AIReelFilter = 'all' | 'completed' | 'failed' | 'this_week' | 'pending';

export function useAIReelsHistory() {
  const { user } = useAuth();
  const [reels, setReels] = useState<AIReelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AIReelFilter>('all');

  const fetchReels = useCallback(async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      let query = supabase
        .from('ai_reels_usage')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filter === 'completed') {
        query = query.eq('status', 'completed');
      } else if (filter === 'failed') {
        query = query.eq('status', 'failed');
      } else if (filter === 'pending') {
        query = query.in('status', ['pending', 'processing']);
      } else if (filter === 'this_week') {
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        weekStart.setHours(0, 0, 0, 0);
        query = query.gte('created_at', weekStart.toISOString());
      }

      const { data, error } = await query.limit(50);

      if (error) throw error;
      
      // Cast and add defaults for new fields
      const mappedReels = (data || []).map(r => ({
        ...r,
        retry_count: r.retry_count ?? 0,
        last_retry_at: r.last_retry_at ?? null,
        parent_reel_id: r.parent_reel_id ?? null,
        quality_score: r.quality_score ?? null,
        quality_issues: r.quality_issues ?? null,
        posted_at: r.posted_at ?? null,
        preferred_cover_position: r.preferred_cover_position ?? 'middle',
        hook_id: r.hook_id ?? null
      })) as AIReelRecord[];
      
      setReels(mappedReels);
    } catch (error) {
      console.error('Failed to fetch AI Reels history:', error);
    } finally {
      setLoading(false);
    }
  }, [user, filter]);

  useEffect(() => {
    fetchReels();
  }, [fetchReels]);

  // Find pending/processing reels that need polling
  const pendingReels = reels.filter(r => r.status === 'pending' || r.status === 'processing');

  // Update a single reel in state
  const updateReel = useCallback((id: string, updates: Partial<AIReelRecord>) => {
    setReels(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  }, []);

  // Update reel in database
  const updateReelInDb = useCallback(async (
    id: string, 
    updates: Partial<Pick<AIReelRecord, 
      'title' | 'mp4_media_id' | 'library_media_id' | 'publish_kit_media_id' | 
      'lead_page_slug' | 'quality_score' | 'quality_issues' | 'retry_count' | 'last_retry_at' |
      'posted_at' | 'preferred_cover_position' | 'hook_id'
    >>
  ) => {
    try {
      const { error } = await supabase
        .from('ai_reels_usage')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
      updateReel(id, updates);
      return true;
    } catch (error) {
      console.error('Failed to update reel:', error);
      return false;
    }
  }, [updateReel]);

  return {
    reels,
    loading,
    filter,
    setFilter,
    fetchReels,
    pendingReels,
    updateReel,
    updateReelInDb
  };
}
