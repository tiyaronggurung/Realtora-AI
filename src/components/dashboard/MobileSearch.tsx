import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, FileText, Image, Calendar, Video, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { triggerHaptic } from "@/hooks/use-haptic";

interface SearchResult {
  id: string;
  type: "content" | "media" | "scheduled";
  title: string;
  subtitle: string;
  icon: typeof FileText;
  href: string;
  thumbnail?: string;
}

interface MobileSearchProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileSearch({ isOpen, onClose }: MobileSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  // Search when query changes
  useEffect(() => {
    const searchTimeout = setTimeout(async () => {
      if (!query.trim() || !user) {
        setResults([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const searchTerm = `%${query.toLowerCase()}%`;
      const allResults: SearchResult[] = [];

      try {
        // Search content posts
        const { data: contentPosts } = await supabase
          .from("content_posts")
          .select("id, topic, caption, type, created_at")
          .eq("user_id", user.id)
          .or(`topic.ilike.${searchTerm},caption.ilike.${searchTerm},hook.ilike.${searchTerm}`)
          .limit(3);

        if (contentPosts) {
          contentPosts.forEach((post) => {
            allResults.push({
              id: post.id,
              type: "content",
              title: post.topic || post.caption?.slice(0, 50) || "Untitled Content",
              subtitle: `${post.type} • ${format(new Date(post.created_at), "MMM d")}`,
              icon: post.type === "video" ? Video : FileText,
              href: "/dashboard/create",
            });
          });
        }

        // Search media library
        const { data: mediaItems } = await supabase
          .from("media_library")
          .select("id, file_name, file_type, file_path, description, created_at")
          .eq("user_id", user.id)
          .or(`file_name.ilike.${searchTerm},description.ilike.${searchTerm}`)
          .limit(3);

        if (mediaItems) {
          for (const item of mediaItems) {
            let thumbnailUrl: string | undefined;
            if (item.file_type === "image") {
              const { data } = supabase.storage.from("user-media").getPublicUrl(item.file_path);
              thumbnailUrl = data.publicUrl;
            }
            allResults.push({
              id: item.id,
              type: "media",
              title: item.file_name,
              subtitle: `${item.file_type} • ${format(new Date(item.created_at), "MMM d")}`,
              icon: item.file_type === "video" ? Video : Image,
              href: "/dashboard/media",
              thumbnail: thumbnailUrl,
            });
          }
        }

        // Search scheduled posts
        const { data: scheduledPosts } = await supabase
          .from("scheduled_posts")
          .select("id, topic, content, caption, scheduled_for, status, media_url")
          .eq("user_id", user.id)
          .or(`topic.ilike.${searchTerm},content.ilike.${searchTerm},caption.ilike.${searchTerm}`)
          .limit(3);

        if (scheduledPosts) {
          scheduledPosts.forEach((post) => {
            allResults.push({
              id: post.id,
              type: "scheduled",
              title: post.topic || post.content.slice(0, 50) || "Scheduled Post",
              subtitle: `${post.status} • ${format(new Date(post.scheduled_for), "MMM d, h:mm a")}`,
              icon: Calendar,
              href: "/dashboard/scheduled",
              thumbnail: post.media_url || undefined,
            });
          });
        }

        setResults(allResults);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query, user]);

  const handleResultClick = (result: SearchResult) => {
    triggerHaptic("light");
    navigate(result.href);
    onClose();
  };

  const getTypeColor = (type: SearchResult["type"]) => {
    switch (type) {
      case "content":
        return "bg-primary/10 text-primary";
      case "media":
        return "bg-accent/10 text-accent";
      case "scheduled":
        return "bg-green-500/10 text-green-500";
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />

          {/* Search Panel */}
          <motion.div
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed top-0 left-0 right-0 bg-card z-50 rounded-b-3xl shadow-xl max-h-[80vh] overflow-hidden"
          >
            {/* Search Input */}
            <div className="p-4 border-b border-border/50">
              <div className="relative">
                <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search content, media, posts..."
                  className="w-full h-12 pl-12 pr-12 rounded-2xl bg-secondary/60 border border-border/50 text-base focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground"
                />
                <button
                  onClick={onClose}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-secondary transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Results */}
            <div className="overflow-y-auto max-h-[60vh]">
              {isLoading ? (
                <div className="p-8 flex items-center justify-center gap-2 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Searching...</span>
                </div>
              ) : results.length > 0 ? (
                <div className="py-2">
                  {results.map((result) => (
                    <button
                      key={`${result.type}-${result.id}`}
                      onClick={() => handleResultClick(result)}
                      className="w-full px-4 py-3 flex items-center gap-3 hover:bg-secondary/50 active:bg-secondary transition-colors text-left"
                    >
                      {result.thumbnail ? (
                        <img
                          src={result.thumbnail}
                          alt=""
                          className="w-12 h-12 rounded-xl object-cover"
                        />
                      ) : (
                        <div className={`p-3 rounded-xl ${getTypeColor(result.type)}`}>
                          <result.icon className="w-5 h-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{result.title}</p>
                        <p className="text-sm text-muted-foreground truncate">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : query ? (
                <div className="p-8 text-center">
                  <p className="text-muted-foreground">No results for "{query}"</p>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-muted-foreground">Start typing to search</p>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
