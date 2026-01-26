import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface SavedContent {
  id: string;
  user_id: string;
  hook: string | null;
  script: string | null;
  caption: string | null;
  hashtags: string[] | null;
  impact_score: number | null;
  media_url: string | null;
  content_type: string;
  media_source: string | null;
  topic: string | null;
  platforms: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface SaveContentInput {
  hook?: string;
  script?: string;
  caption?: string;
  hashtags?: string[];
  impact_score?: number;
  media_url?: string;
  content_type: string;
  media_source?: string;
  topic?: string;
  platforms?: string[];
}

export function useSavedContent() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch saved content
  const { data: savedContent, isLoading, refetch } = useQuery({
    queryKey: ["saved-content", user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from("saved_content")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as SavedContent[];
    },
    enabled: !!user,
  });

  // Save content mutation
  const saveMutation = useMutation({
    mutationFn: async (input: SaveContentInput) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("saved_content")
        .insert({
          user_id: user.id,
          hook: input.hook,
          script: input.script,
          caption: input.caption,
          hashtags: input.hashtags || [],
          impact_score: input.impact_score,
          media_url: input.media_url,
          content_type: input.content_type,
          media_source: input.media_source,
          topic: input.topic,
          platforms: input.platforms || [],
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-content", user?.id] });
      toast.success("Content saved for later!");
    },
    onError: (error) => {
      console.error("Error saving content:", error);
      toast.error("Failed to save content");
    },
  });

  // Delete saved content mutation
  const deleteMutation = useMutation({
    mutationFn: async (contentId: string) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("saved_content")
        .delete()
        .eq("id", contentId)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-content", user?.id] });
      toast.success("Saved content deleted");
    },
    onError: (error) => {
      console.error("Error deleting saved content:", error);
      toast.error("Failed to delete saved content");
    },
  });

  const saveContent = useCallback(
    (input: SaveContentInput) => saveMutation.mutateAsync(input),
    [saveMutation]
  );

  const deleteContent = useCallback(
    (contentId: string) => deleteMutation.mutateAsync(contentId),
    [deleteMutation]
  );

  return {
    savedContent: savedContent || [],
    isLoading,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
    saveContent,
    deleteContent,
    refetch,
  };
}
