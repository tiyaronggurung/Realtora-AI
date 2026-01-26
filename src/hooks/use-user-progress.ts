import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface UserProgress {
  postCount: number;
  hasFirstPost: boolean;
  isLoading: boolean;
}

export function useUserProgress(): UserProgress {
  const { user } = useAuth();
  const [postCount, setPostCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    async function fetchPostCount() {
      try {
        const { count, error } = await supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id);

        if (error) {
          console.error("Error fetching post count:", error);
        } else {
          setPostCount(count || 0);
        }
      } catch (err) {
        console.error("Error:", err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchPostCount();

    // Subscribe to changes for real-time updates
    const channel = supabase
      .channel("user-progress")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "scheduled_posts",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchPostCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    postCount,
    hasFirstPost: postCount >= 1,
    isLoading,
  };
}
