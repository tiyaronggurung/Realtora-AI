import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface RecentPowerUp {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  action_type: string;
  config: Record<string, unknown>;
  last_used_at: string;
}

export function useRecentPowerUps(limit = 3) {
  const { user } = useAuth();
  const [recentPowerUps, setRecentPowerUps] = useState<RecentPowerUp[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchRecentPowerUps();
  }, [user]);

  const fetchRecentPowerUps = async () => {
    if (!user) return;

    // Get recent unique power-up usages with their definitions
    const { data, error } = await supabase
      .from("power_ups_usage")
      .select(`
        power_up_id,
        created_at,
        power_up_definitions (
          id,
          name,
          description,
          icon,
          tier,
          action_type,
          config
        )
      `)
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(20); // Fetch more to get unique ones

    if (error) {
      console.error("Error fetching recent power-ups:", error);
      setLoading(false);
      return;
    }

    // Deduplicate by power_up_id, keeping most recent
    const seen = new Set<string>();
    const unique: RecentPowerUp[] = [];

    for (const usage of data || []) {
      if (!usage.power_up_definitions || seen.has(usage.power_up_id)) continue;
      seen.add(usage.power_up_id);
      
      const def = usage.power_up_definitions as unknown as {
        id: string;
        name: string;
        description: string;
        icon: string;
        tier: string;
        action_type: string;
        config: Record<string, unknown>;
      };

      unique.push({
        id: def.id,
        name: def.name,
        description: def.description,
        icon: def.icon,
        tier: def.tier as "basic" | "smart" | "multi-step",
        action_type: def.action_type,
        config: def.config || {},
        last_used_at: usage.created_at,
      });

      if (unique.length >= limit) break;
    }

    setRecentPowerUps(unique);
    setLoading(false);
  };

  return { recentPowerUps, loading, refetch: fetchRecentPowerUps };
}
