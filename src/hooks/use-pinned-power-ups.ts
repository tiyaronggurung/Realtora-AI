import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface PinnedPowerUp {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  action_type: string;
  config: Record<string, unknown>;
  sort_order: number;
}

export function usePinnedPowerUps() {
  const { user } = useAuth();
  const [pinnedPowerUps, setPinnedPowerUps] = useState<PinnedPowerUp[]>([]);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const fetchPinnedPowerUps = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("power_up_favorites")
      .select(`
        power_up_id,
        sort_order,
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
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Error fetching pinned power-ups:", error);
      setLoading(false);
      return;
    }

    const pinned: PinnedPowerUp[] = [];
    const ids = new Set<string>();

    for (const item of data || []) {
      if (!item.power_up_definitions) continue;
      
      const def = item.power_up_definitions as unknown as {
        id: string;
        name: string;
        description: string;
        icon: string;
        tier: string;
        action_type: string;
        config: Record<string, unknown>;
      };

      ids.add(def.id);
      pinned.push({
        id: def.id,
        name: def.name,
        description: def.description,
        icon: def.icon,
        tier: def.tier as "basic" | "smart" | "multi-step",
        action_type: def.action_type,
        config: def.config || {},
        sort_order: item.sort_order,
      });
    }

    setPinnedPowerUps(pinned);
    setPinnedIds(ids);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPinnedPowerUps();
  }, [fetchPinnedPowerUps]);

  const togglePin = useCallback(async (powerUpId: string) => {
    if (!user) return;

    const isPinnedNow = pinnedIds.has(powerUpId);

    if (isPinnedNow) {
      // Unpin
      const { error } = await supabase
        .from("power_up_favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("power_up_id", powerUpId);

      if (error) {
        toast.error("Failed to unpin");
        return;
      }

      setPinnedIds((prev) => {
        const next = new Set(prev);
        next.delete(powerUpId);
        return next;
      });
      setPinnedPowerUps((prev) => prev.filter((p) => p.id !== powerUpId));
      toast.success("Unpinned from favorites");
    } else {
      // Pin (max 6)
      if (pinnedIds.size >= 6) {
        toast.error("Maximum 6 pinned actions allowed");
        return;
      }

      const nextOrder = pinnedPowerUps.length;
      const { error } = await supabase
        .from("power_up_favorites")
        .insert({ user_id: user.id, power_up_id: powerUpId, sort_order: nextOrder });

      if (error) {
        toast.error("Failed to pin");
        return;
      }

      // Refetch to get the full power-up data
      await fetchPinnedPowerUps();
      toast.success("Pinned to favorites");
    }
  }, [user, pinnedIds, pinnedPowerUps.length, fetchPinnedPowerUps]);

  const reorderPinned = useCallback(async (reorderedPowerUps: PinnedPowerUp[]) => {
    if (!user) return;

    // Optimistic update
    setPinnedPowerUps(reorderedPowerUps);

    // Update sort_order in database for each item
    const updates = reorderedPowerUps.map((powerUp, index) => 
      supabase
        .from("power_up_favorites")
        .update({ sort_order: index })
        .eq("user_id", user.id)
        .eq("power_up_id", powerUp.id)
    );

    const results = await Promise.all(updates);
    const hasError = results.some(r => r.error);

    if (hasError) {
      toast.error("Failed to save order");
      // Refetch to restore correct state
      await fetchPinnedPowerUps();
    }
  }, [user, fetchPinnedPowerUps]);

  const isPinned = useCallback((powerUpId: string) => {
    return pinnedIds.has(powerUpId);
  }, [pinnedIds]);

  return { 
    pinnedPowerUps, 
    pinnedIds,
    loading, 
    togglePin, 
    isPinned,
    reorderPinned,
    refetch: fetchPinnedPowerUps 
  };
}
