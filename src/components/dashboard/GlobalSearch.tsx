import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Search, FileText, Image, Calendar, Video, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBrain } from "@/hooks/use-brain";
import { format } from "date-fns";

interface SearchResult {
  id: string;
  type: "content" | "media" | "scheduled";
  title: string;
  subtitle: string;
  icon: typeof FileText;
  href: string;
  thumbnail?: string;
}

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { recordEvent } = useBrain();

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
              subtitle: `${post.type} • ${format(new Date(post.created_at), "MMM d, yyyy")}`,
              icon: post.type === "video" ? Video : FileText,
              href: "/dashboard/create",
            });
          });
        }

        // Search media library with thumbnails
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
              subtitle: `${item.file_type} • ${format(new Date(item.created_at), "MMM d, yyyy")}`,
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
        setSelectedIndex(0);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setIsLoading(false);
      }
    }, 300);

    return () => clearTimeout(searchTimeout);
  }, [query, user]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      handleResultClick(results[selectedIndex]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleResultClick = (result: SearchResult) => {
    // Silent brain tracking for search selection
    recordEvent('GENERATED', { 
      search_query: query,
      result_type: result.type,
      result_title: result.title,
      event_subtype: 'search_selected' 
    });
    navigate(result.href);
    setQuery("");
    setIsOpen(false);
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

  const getTypeLabel = (type: SearchResult["type"]) => {
    switch (type) {
      case "content":
        return "Content";
      case "media":
        return "Media";
      case "scheduled":
        return "Scheduled";
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative group">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => query && setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search content, media, posts..."
          className="h-9 pl-9 pr-8 rounded-xl bg-secondary/60 border border-border/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 w-72 transition-all placeholder:text-muted-foreground"
        />
        {query && (
          <button
            onClick={() => {
              setQuery("");
              setResults([]);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (query || isLoading) && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-2 bg-card border border-border/50 rounded-xl shadow-xl overflow-hidden z-50"
          >
            {isLoading ? (
              <div className="p-4 flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Searching...</span>
              </div>
            ) : results.length > 0 ? (
              <div className="py-2">
                {results.map((result, index) => (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleResultClick(result)}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`w-full px-3 py-2.5 flex items-center gap-3 transition-colors text-left ${
                      selectedIndex === index ? "bg-secondary" : "hover:bg-secondary/50"
                    }`}
                  >
                    {result.thumbnail ? (
                      <img
                        src={result.thumbnail}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className={`p-2 rounded-lg ${getTypeColor(result.type)}`}>
                        <result.icon className="w-4 h-4" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {result.title}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {result.subtitle}
                      </p>
                    </div>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${getTypeColor(result.type)}`}>
                      {getTypeLabel(result.type)}
                    </span>
                  </button>
                ))}
                <div className="px-3 py-2 border-t border-border/50">
                  <p className="text-xs text-muted-foreground">
                    Press <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px] font-mono">↑↓</kbd> to navigate, <kbd className="px-1.5 py-0.5 bg-secondary rounded text-[10px] font-mono">Enter</kbd> to select
                  </p>
                </div>
              </div>
            ) : query ? (
              <div className="p-4 text-center">
                <p className="text-sm text-muted-foreground">No results for "{query}"</p>
                <p className="text-xs text-muted-foreground mt-1">Try searching for topics, captions, or file names</p>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
