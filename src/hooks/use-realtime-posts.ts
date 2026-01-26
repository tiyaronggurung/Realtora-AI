import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface PostUpdate {
  id: string;
  status: string;
  post_results: Record<string, any> | null;
  scheduled_for: string;
  platforms: string[];
}

export function useRealtimePosts(onUpdate?: (post: PostUpdate) => void) {
  const { user } = useAuth();
  const [latestUpdate, setLatestUpdate] = useState<PostUpdate | null>(null);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("scheduled-posts-updates")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "scheduled_posts",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const update = payload.new as PostUpdate;
          setLatestUpdate(update);
          onUpdate?.(update);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "scheduled_posts",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const update = payload.new as PostUpdate;
          setLatestUpdate(update);
          onUpdate?.(update);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, onUpdate]);

  return { latestUpdate };
}
