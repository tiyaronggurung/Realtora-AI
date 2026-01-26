import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useSubscription } from '@/hooks/use-subscription';

export interface ConfidenceMetrics {
  mp4Exports: {
    used: number;
    limit: number;
    percentage: number;
  };
  storageUsed: {
    usedMB: number;
    limitMB: number;
    percentage: number;
  };
  monthlyLeads: {
    count: number;
    trend: 'up' | 'down' | 'stable';
    percentageChange: number;
  };
}

const TIER_LIMITS = {
  free: { mp4PerDay: 3, storageMB: 500 },
  starter: { mp4PerDay: 10, storageMB: 5000 },
  pro: { mp4PerDay: 50, storageMB: 50000 },
  team: { mp4PerDay: 200, storageMB: 200000 },
};

export function useConfidenceMetrics() {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const [metrics, setMetrics] = useState<ConfidenceMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const tier = (subscription?.tier || 'free') as keyof typeof TIER_LIMITS;
    const limits = TIER_LIMITS[tier] || TIER_LIMITS.free;

    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const lastMonthStart = new Date(monthStart);
      lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

      // Run all queries in parallel
      const [mp4Result, storageResult, leadsThisMonthResult, leadsLastMonthResult] = await Promise.all([
        // MP4 exports today
        supabase
          .from('video_jobs')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('lifecycle_state', 'exported')
          .gte('created_at', todayStart.toISOString()),
        
        // Rough storage estimate from media library
        supabase
          .from('media_library')
          .select('file_size')
          .eq('user_id', user.id),
        
        // Leads/clicks this month
        supabase
          .from('video_jobs')
          .select('cta_clicks')
          .eq('user_id', user.id)
          .gte('created_at', monthStart.toISOString()),
        
        // Leads/clicks last month
        supabase
          .from('video_jobs')
          .select('cta_clicks')
          .eq('user_id', user.id)
          .gte('created_at', lastMonthStart.toISOString())
          .lt('created_at', monthStart.toISOString()),
      ]);

      const mp4Used = mp4Result.count || 0;
      
      // Calculate storage (sum of file sizes or estimate)
      const storageBytes = (storageResult.data || []).reduce((sum, item) => {
        return sum + (typeof item.file_size === 'number' ? item.file_size : 0);
      }, 0);
      const storageMB = Math.round(storageBytes / (1024 * 1024));

      // Calculate leads
      const leadsThisMonth = (leadsThisMonthResult.data || []).reduce((sum, item) => {
        return sum + (item.cta_clicks || 0);
      }, 0);
      const leadsLastMonth = (leadsLastMonthResult.data || []).reduce((sum, item) => {
        return sum + (item.cta_clicks || 0);
      }, 0);

      let trend: 'up' | 'down' | 'stable' = 'stable';
      let percentageChange = 0;
      
      if (leadsLastMonth > 0) {
        percentageChange = Math.round(((leadsThisMonth - leadsLastMonth) / leadsLastMonth) * 100);
        trend = percentageChange > 5 ? 'up' : percentageChange < -5 ? 'down' : 'stable';
      } else if (leadsThisMonth > 0) {
        trend = 'up';
        percentageChange = 100;
      }

      setMetrics({
        mp4Exports: {
          used: mp4Used,
          limit: limits.mp4PerDay,
          percentage: Math.min((mp4Used / limits.mp4PerDay) * 100, 100),
        },
        storageUsed: {
          usedMB: storageMB,
          limitMB: limits.storageMB,
          percentage: Math.min((storageMB / limits.storageMB) * 100, 100),
        },
        monthlyLeads: {
          count: leadsThisMonth,
          trend,
          percentageChange,
        },
      });
    } catch (error) {
      console.error('Error fetching confidence metrics:', error);
      // Set defaults on error
      setMetrics({
        mp4Exports: { used: 0, limit: limits.mp4PerDay, percentage: 0 },
        storageUsed: { usedMB: 0, limitMB: limits.storageMB, percentage: 0 },
        monthlyLeads: { count: 0, trend: 'stable', percentageChange: 0 },
      });
    } finally {
      setLoading(false);
    }
  }, [user, subscription?.tier]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return { metrics, loading, refetch: fetchMetrics };
}
