import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  Instagram,
  Facebook,
  Youtube,
  Check,
  X,
  Plus,
  Trash2,
  Send,
  Image,
  Video,
  FileText,
  Loader2,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

interface ScheduledPost {
  id: string;
  title: string;
  caption: string;
  type: "reel" | "image" | "carousel";
  date: string;
  time: string;
  platforms: string[];
}

const platformOptions = [
  { id: "instagram", label: "Instagram", icon: Instagram, color: "text-accent" },
  { id: "facebook", label: "Facebook", icon: Facebook, color: "text-primary" },
  { id: "tiktok", label: "TikTok", icon: TikTokIcon, color: "text-foreground" },
  { id: "youtube", label: "YouTube Shorts", icon: Youtube, color: "text-destructive" },
];

const contentTypes = [
  { id: "reel", label: "Reel/Video", icon: Video },
  { id: "image", label: "Image Post", icon: Image },
  { id: "carousel", label: "Carousel", icon: FileText },
];

export default function BulkScheduling() {
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [newPost, setNewPost] = useState<Partial<ScheduledPost>>({
    title: "",
    caption: "",
    type: "reel",
    date: "",
    time: "",
    platforms: ["instagram"],
  });

  const addPost = () => {
    if (!newPost.title || !newPost.date || !newPost.time) {
      toast.error("Please fill in all required fields");
      return;
    }

    setPosts((prev) => [
      ...prev,
      {
        ...newPost,
        id: Date.now().toString(),
      } as ScheduledPost,
    ]);

    setNewPost({
      title: "",
      caption: "",
      type: "reel",
      date: "",
      time: "",
      platforms: ["instagram"],
    });

    toast.success("Post added to queue");
  };

  const removePost = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const togglePlatform = (platformId: string) => {
    setNewPost((prev) => ({
      ...prev,
      platforms: prev.platforms?.includes(platformId)
        ? prev.platforms.filter((p) => p !== platformId)
        : [...(prev.platforms || []), platformId],
    }));
  };

  const scheduleAll = async () => {
    if (posts.length === 0) {
      toast.error("Add at least one post to schedule");
      return;
    }

    setIsScheduling(true);
    
    // Simulate scheduling
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    toast.success(`${posts.length} posts scheduled successfully!`);
    setPosts([]);
    setIsScheduling(false);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "reel":
        return Video;
      case "image":
        return Image;
      case "carousel":
        return FileText;
      default:
        return Video;
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">Bulk Scheduling</h1>
            <p className="text-sm text-muted-foreground">Schedule multiple posts at once</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Badge variant="secondary" className="text-xs sm:text-sm whitespace-nowrap">
              {posts.length} post{posts.length !== 1 ? "s" : ""} queued
            </Badge>
            <Button
              onClick={scheduleAll}
              disabled={posts.length === 0 || isScheduling}
              size="sm"
              className="flex-1 sm:flex-none"
            >
              {isScheduling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  <span className="hidden sm:inline">Scheduling...</span>
                  <span className="sm:hidden">Wait...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-1.5" />
                  <span className="hidden sm:inline">Schedule All</span>
                  <span className="sm:hidden">Schedule</span>
                </>
              )}
            </Button>
          </div>
        </motion.div>

        <div className="grid gap-4 md:gap-6 lg:grid-cols-2">
          {/* Add New Post Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                  Add Post
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">Create a new post for the queue</CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-2 sm:pt-0 space-y-3 sm:space-y-4">
                {/* Title */}
                <div>
                  <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                    Post Title *
                  </label>
                  <Input
                    placeholder="e.g., New Listing Announcement"
                    value={newPost.title}
                    onChange={(e) => setNewPost((prev) => ({ ...prev, title: e.target.value }))}
                    className="text-sm"
                  />
                </div>

                {/* Caption */}
                <div>
                  <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                    Caption
                  </label>
                  <Textarea
                    placeholder="Write your caption here..."
                    value={newPost.caption}
                    onChange={(e) => setNewPost((prev) => ({ ...prev, caption: e.target.value }))}
                    rows={3}
                    className="text-sm resize-none"
                  />
                </div>

                {/* Content Type - Scrollable on mobile */}
                <div>
                  <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                    Content Type
                  </label>
                  <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                    {contentTypes.map((type) => (
                      <Button
                        key={type.id}
                        variant={newPost.type === type.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setNewPost((prev) => ({ ...prev, type: type.id as any }))}
                        className="flex-shrink-0 text-xs sm:text-sm h-8 sm:h-9 px-2.5 sm:px-3"
                      >
                        <type.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" />
                        {type.id === 'reel' ? 'Reel' : type.id === 'image' ? 'Image' : 'Carousel'}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-2 gap-2 sm:gap-4">
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                      Date *
                    </label>
                    <Input
                      type="date"
                      value={newPost.date}
                      onChange={(e) => setNewPost((prev) => ({ ...prev, date: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                      Time *
                    </label>
                    <Input
                      type="time"
                      value={newPost.time}
                      onChange={(e) => setNewPost((prev) => ({ ...prev, time: e.target.value }))}
                      className="text-sm"
                    />
                  </div>
                </div>

                {/* Platforms - Wrap on mobile */}
                <div>
                  <label className="text-xs sm:text-sm font-medium text-foreground mb-1.5 sm:mb-2 block">
                    Platforms
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                    {platformOptions.map((platform) => {
                      const isSelected = newPost.platforms?.includes(platform.id);
                      return (
                        <Button
                          key={platform.id}
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          onClick={() => togglePlatform(platform.id)}
                          className="flex items-center justify-center gap-1.5 text-xs sm:text-sm h-8 sm:h-9 px-2 sm:px-3"
                        >
                          <platform.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 ${isSelected ? "" : platform.color}`} />
                          <span className="truncate">{platform.id === 'youtube' ? 'YouTube' : platform.label}</span>
                          {isSelected && <Check className="w-3 h-3 flex-shrink-0" />}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <Button onClick={addPost} className="w-full h-10 sm:h-11 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add to Queue
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Queue */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="h-full">
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                  Scheduling Queue
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {posts.length > 0
                    ? `${posts.length} post${posts.length !== 1 ? "s" : ""} ready to schedule`
                    : "Add posts to build your queue"}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 sm:p-6 pt-2 sm:pt-0">
                <AnimatePresence mode="popLayout">
                  {posts.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-6 sm:py-8"
                    >
                      <Calendar className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground mx-auto mb-3 sm:mb-4" />
                      <p className="text-sm text-muted-foreground">Your queue is empty</p>
                      <p className="text-xs text-muted-foreground mt-1">Add posts using the form</p>
                    </motion.div>
                  ) : (
                    <div className="space-y-2 sm:space-y-3 max-h-[400px] sm:max-h-[500px] overflow-y-auto">
                      {posts.map((post, index) => {
                        const TypeIcon = getTypeIcon(post.type);
                        return (
                          <motion.div
                            key={post.id}
                            layout
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-lg bg-secondary/30 group"
                          >
                            <div className="p-1.5 sm:p-2 rounded-lg bg-accent/10 flex-shrink-0">
                              <TypeIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-accent" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-foreground text-xs sm:text-sm truncate">
                                {post.title}
                              </div>
                              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                                <Calendar className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" />
                                <span className="truncate">{new Date(post.date).toLocaleDateString()}</span>
                                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 flex-shrink-0" />
                                <span>{post.time}</span>
                              </div>
                              <div className="flex gap-1 mt-1">
                                {post.platforms.map((platformId) => {
                                  const platform = platformOptions.find((p) => p.id === platformId);
                                  if (!platform) return null;
                                  return (
                                    <platform.icon
                                      key={platformId}
                                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${platform.color}`}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0"
                              onClick={() => removePost(post.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-destructive" />
                            </Button>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Tips */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="p-1.5 sm:p-2 rounded-lg bg-info/10 flex-shrink-0">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-info" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium text-foreground text-sm sm:text-base mb-0.5 sm:mb-1">Pro Tip: Best Posting Times</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    Based on your audience, the best times to post are <strong>Tuesday at 6:00 PM</strong> and <strong>Thursday at 2:00 PM</strong>. 
                    Consider scheduling your most important content during these windows.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
