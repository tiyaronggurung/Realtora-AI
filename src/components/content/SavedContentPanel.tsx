import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bookmark,
  Trash2,
  Send,
  Calendar,
  Image,
  Video,
  Images,
  Sparkles,
  Clock,
  Loader2,
  ExternalLink,
  Edit,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSavedContent, SavedContent } from "@/hooks/use-saved-content";
import { useContentGeneration } from "@/contexts/ContentGenerationContext";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { PostSuccessCelebration } from "./PostSuccessCelebration";

interface SavedContentPanelProps {
  onUseContent?: (content: SavedContent) => void;
}

export function SavedContentPanel({ onUseContent }: SavedContentPanelProps) {
  const { user } = useAuth();
  const { savedContent, isLoading, deleteContent, isDeleting } = useSavedContent();
  const contentGen = useContentGeneration();
  const [selectedContent, setSelectedContent] = useState<SavedContent | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [postingId, setPostingId] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationPlatforms, setCelebrationPlatforms] = useState<string[]>([]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(id);
    try {
      await deleteContent(id);
    } finally {
      setDeletingId(null);
    }
  };

  const handlePostNow = async (content: SavedContent, e?: React.MouseEvent) => {
    e?.stopPropagation();
    
    if (!user) {
      toast.error("Please sign in to post");
      return;
    }

    const platforms = content.platforms || ["facebook"];
    if (platforms.length === 0) {
      toast.error("Please select at least one platform");
      return;
    }

    setPostingId(content.id);

    try {
      // Create the caption with hashtags
      const fullCaption = (content.caption || "") + 
        (content.hashtags?.length ? "\n\n" + content.hashtags.map(h => `#${h}`).join(" ") : "");

      // Save to scheduled_posts with immediate status
      const { data: post, error: insertError } = await supabase
        .from("scheduled_posts")
        .insert({
          user_id: user.id,
          content: content.hook || "",
          caption: fullCaption,
          hook: content.hook,
          script: content.script,
          topic: content.topic,
          platforms: platforms,
          scheduled_for: new Date().toISOString(),
          status: "processing",
          media_url: content.media_url || null,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Call post-to-social edge function
      const { data: postResult, error: postError } = await supabase.functions.invoke("post-to-social", {
        body: {
          postId: post.id,
          userId: user.id,
          caption: fullCaption,
          platforms: platforms,
          mediaUrl: content.media_url || null,
        },
      });

      if (postError) throw postError;

      // Check results
      const results = postResult?.results || {};
      const successPlatforms = Object.entries(results)
        .filter(([_, result]: [string, any]) => result.success)
        .map(([platform]) => platform);

      if (successPlatforms.length > 0) {
        // Show celebration animation with sound
        setCelebrationPlatforms(successPlatforms);
        setShowCelebration(true);
        toast.success(`Posted to ${successPlatforms.join(", ")}!`);
        // Optionally delete the saved content after successful post
        await deleteContent(content.id);
      } else {
        toast.error("Failed to post. Please try again.");
      }
    } catch (error) {
      console.error("Error posting saved content:", error);
      toast.error("Failed to post content");
    } finally {
      setPostingId(null);
      setSelectedContent(null);
    }
  };

  const handleUseContent = (content: SavedContent) => {
    // Load saved content back into the content generation context
    contentGen.setPrompt(content.topic || "");
    contentGen.setGeneratedContent({
      hook: content.hook || "",
      script: content.script || "",
      caption: content.caption || "",
      hashtags: content.hashtags || [],
      impactScore: content.impact_score || 0,
      mediaUrl: content.media_url || undefined,
      contentType: (content.content_type as "image" | "video" | "carousel") || "image",
      mediaSource: content.media_source as "ai-enhanced" | "ai-generated" | "user-original" | "none" | undefined,
    });
    contentGen.setEditedCaption(
      (content.caption || "") + 
      (content.hashtags?.length ? "\n\n" + content.hashtags.map(h => `#${h}`).join(" ") : "")
    );
    contentGen.setSelectedPlatforms(content.platforms || ["facebook"]);
    contentGen.setSelectedContentType(content.content_type || "image");
    
    toast.success("Content loaded! You can now edit and post it.");
    setSelectedContent(null);
    onUseContent?.(content);
  };

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="w-4 h-4" />;
      case "carousel":
        return <Images className="w-4 h-4" />;
      default:
        return <Image className="w-4 h-4" />;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (savedContent.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Bookmark className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
          <h3 className="font-medium text-foreground mb-2">No saved content</h3>
          <p className="text-sm text-muted-foreground">
            Content you save for later will appear here
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bookmark className="w-5 h-5 text-accent" />
            Saved Content ({savedContent.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {savedContent.map((content) => (
            <motion.div
              key={content.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="group relative"
            >
              <button
                onClick={() => setSelectedContent(content)}
                className="w-full p-2.5 sm:p-3 bg-secondary/50 rounded-xl border border-border hover:border-accent/50 hover:bg-secondary transition-all text-left"
              >
                <div className="flex gap-2 sm:gap-3">
                  {/* Thumbnail */}
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-secondary shrink-0">
                    {content.media_url ? (
                      <img
                        src={content.media_url}
                        alt="Content"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {getContentTypeIcon(content.content_type)}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-xs sm:text-sm line-clamp-1">
                      {content.hook || content.topic || "Untitled content"}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground line-clamp-1 mt-0.5 sm:mt-1">
                      {content.caption?.slice(0, 60) || "No caption"}
                    </p>
                    <div className="flex items-center gap-1 sm:gap-2 mt-1 sm:mt-2 flex-wrap">
                      <Badge variant="outline" className="text-[9px] sm:text-[10px] py-0 px-1 sm:px-1.5">
                        {getContentTypeIcon(content.content_type)}
                        <span className="ml-0.5 sm:ml-1 capitalize">{content.content_type}</span>
                      </Badge>
                      {content.impact_score && (
                        <Badge variant="outline" className="text-[9px] sm:text-[10px] py-0 px-1 sm:px-1.5 bg-accent/10">
                          <Sparkles className="w-2 h-2 sm:w-2.5 sm:h-2.5 mr-0.5" />
                          {content.impact_score}
                        </Badge>
                      )}
                      <span className="text-[9px] sm:text-[10px] text-muted-foreground flex items-center gap-0.5 sm:gap-1">
                        <Clock className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                        <span className="truncate max-w-[60px] sm:max-w-none">
                          {formatDistanceToNow(new Date(content.created_at), { addSuffix: true })}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Delete button - always visible on mobile */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="sm:opacity-0 sm:group-hover:opacity-100 transition-opacity h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground hover:text-destructive shrink-0"
                    onClick={(e) => handleDelete(content.id, e)}
                    disabled={deletingId === content.id}
                  >
                    {deletingId === content.id ? (
                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    )}
                  </Button>
                </div>
              </button>
            </motion.div>
          ))}
        </CardContent>
      </Card>

      {/* Content Detail Dialog */}
      <Dialog open={!!selectedContent} onOpenChange={() => setSelectedContent(null)}>
        <DialogContent className="max-w-2xl mx-2 sm:mx-auto max-h-[90vh] flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Bookmark className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
              Saved Content
            </DialogTitle>
          </DialogHeader>

          {selectedContent && (
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {/* Media Preview - Full size */}
              {selectedContent.media_url && (
                <div className="rounded-xl overflow-hidden bg-secondary">
                  <img
                    src={selectedContent.media_url}
                    alt="Content"
                    className="w-full h-auto max-h-[50vh] object-contain mx-auto"
                  />
                </div>
              )}

              {/* Hook */}
              {selectedContent.hook && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Hook</p>
                  <p className="text-foreground font-medium text-sm">"{selectedContent.hook}"</p>
                </div>
              )}

              {/* Caption - Full display with scroll */}
              {selectedContent.caption && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Caption</p>
                  <div className="bg-muted/30 rounded-lg p-3 max-h-[200px] overflow-y-auto">
                    <p className="text-foreground text-sm whitespace-pre-wrap">{selectedContent.caption}</p>
                  </div>
                </div>
              )}

              {/* Hashtags */}
              {selectedContent.hashtags && selectedContent.hashtags.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Hashtags</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedContent.hashtags.map((tag, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  {getContentTypeIcon(selectedContent.content_type)}
                  <span className="ml-1 capitalize">{selectedContent.content_type}</span>
                </Badge>
                {selectedContent.impact_score && (
                  <Badge variant="outline" className="bg-accent/10">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Impact: {selectedContent.impact_score}
                  </Badge>
                )}
                {selectedContent.platforms && selectedContent.platforms.length > 0 && (
                  <Badge variant="outline">
                    Platforms: {selectedContent.platforms.join(", ")}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Actions - Sticky at bottom */}
          {selectedContent && (
            <div className="flex gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-border shrink-0 mt-4">
              <Button
                variant="hero"
                className="flex-1 h-9 sm:h-10 text-xs sm:text-sm px-2 sm:px-4"
                onClick={() => handlePostNow(selectedContent)}
                disabled={postingId === selectedContent.id}
              >
                {postingId === selectedContent.id ? (
                  <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 sm:mr-2 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 sm:mr-2" />
                )}
                <span className="sm:inline">Post</span>
              </Button>
              <Button
                variant="outline"
                className="flex-1 h-9 sm:h-10 text-xs sm:text-sm px-2 sm:px-4"
                onClick={() => handleUseContent(selectedContent)}
              >
                <Edit className="w-3.5 h-3.5 sm:w-4 sm:h-4 sm:mr-2" />
                <span className="sm:inline">Edit</span>
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="text-destructive hover:bg-destructive/10 h-9 w-9 sm:h-10 sm:w-10 shrink-0"
                onClick={(e) => {
                  handleDelete(selectedContent.id, e);
                  setSelectedContent(null);
                }}
                disabled={isDeleting}
              >
                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Post Success Celebration */}
      <PostSuccessCelebration
        show={showCelebration}
        platforms={celebrationPlatforms}
        onComplete={() => setShowCelebration(false)}
      />
    </>
  );
}
