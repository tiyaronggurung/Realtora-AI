import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface MarketResearch {
  id: string;
  location: string | null;
  specialties: string[] | null;
  market_snapshot: string | null;
  avg_home_price: string | null;
  hot_neighborhoods: string[] | null;
  top_content_ideas: string[] | null;
  competitor_insight: string | null;
  unique_angle: string | null;
  created_at: string;
  updated_at: string;
}

export function useMarketResearch() {
  const { user } = useAuth();
  const [research, setResearch] = useState<MarketResearch | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchResearch = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("user_market_research")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error fetching market research:", error);
      } else {
        setResearch(data);
      }
    } catch (error) {
      console.error("Error fetching market research:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResearch();
  }, [user]);

  return { research, loading, refetch: fetchResearch };
}
