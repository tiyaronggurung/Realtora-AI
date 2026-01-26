import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Upload, 
  Image, 
  Video, 
  FileText, 
  Search,
  Grid3X3,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MediaUploader } from "@/components/media/MediaUploader";
import { MediaGrid } from "@/components/media/MediaGrid";

import { SlideshowGenerator } from "@/components/content/SlideshowGenerator";
import { CanvaConnection } from "@/components/media/CanvaConnection";
import { ImageEditorModal } from "@/components/media/ImageEditorModal";
import { AIImageEditorCard } from "@/components/media/AIImageEditorCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface MediaItem {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  tags: string[];
  is_headshot: boolean;
  is_logo: boolean;
  is_property_media: boolean;
  property_address: string | null;
  created_at: string;
}

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function MediaLibrary() {
  const { user } = useAuth();
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploader, setShowUploader] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  // AI Tools always visible - no toggle needed
  
  // AI Image Editor state
  const [editingImage, setEditingImage] = useState<{ url: string; id: string } | null>(null);

  const fetchMedia = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("media_library")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setMediaItems(data || []);
    } catch (error) {
      console.error("Error fetching media:", error);
      toast.error("Failed to load media library");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [user]);

  const handleDelete = (id: string) => {
    setMediaItems(prev => prev.filter(item => item.id !== id));
  };

  const handleEditStart = (imageUrl: string, mediaId: string) => {
    setEditingImage({ url: imageUrl, id: mediaId });
  };

  const handleEditSave = (editedUrl: string, newMediaId?: string) => {
    // Refresh media library to show edited image
    fetchMedia();
    setEditingImage(null);
    toast.success("Edited image saved to library!");
  };

  const filteredItems = mediaItems.filter(item => {
    // Filter by type
    if (activeFilter !== "all" && item.file_type !== activeFilter) {
      return false;
    }
    
    // Filter by search
    if (searchQuery && !item.file_name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    
    return true;
  });

  const stats = {
    total: mediaItems.length,
    images: mediaItems.filter(i => i.file_type === "image").length,
    videos: mediaItems.filter(i => i.file_type === "video").length,
    documents: mediaItems.filter(i => i.file_type === "document").length,
  };

  return (
    <DashboardLayout>
      <div className="w-full max-w-7xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-6 px-0">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold text-foreground truncate">Media Library</h1>
            <p className="text-sm text-muted-foreground line-clamp-2">
              Upload and manage your photos, videos, and documents
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button variant="accent" size="sm" onClick={() => setShowUploader(!showUploader)} className="text-xs md:text-sm">
              <Upload className="w-4 h-4 md:mr-2" />
              <span className="hidden sm:inline">Upload</span>
            </Button>
          </div>
        </motion.div>

        {/* Upload Section */}
        <AnimatePresence>
          {showUploader && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.5, ease: calmEasing }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Upload Files</CardTitle>
                  <CardDescription>
                    Upload your headshots, property photos, videos, and brand assets
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MediaUploader onUploadComplete={fetchMedia} />
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* AI Tools Section - Always visible, responsive grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: calmEasing }}
          className="grid gap-4 sm:gap-6 md:grid-cols-2"
        >
          <AIImageEditorCard onEditStart={handleEditStart} />
          <SlideshowGenerator 
            onVideoGenerated={(url) => {
              toast.success("Slideshow video generated!");
            }}
          />
        </motion.div>

        {/* Canva Integration */}
        <CanvaConnection onImportComplete={fetchMedia} />

        {/* Stats */}
        <div className="grid grid-cols-4 gap-2 md:gap-4">
          {[
            { label: "Total", value: stats.total, icon: Grid3X3, color: "text-foreground" },
            { label: "Images", value: stats.images, icon: Image, color: "text-accent" },
            { label: "Videos", value: stats.videos, icon: Video, color: "text-primary" },
            { label: "Docs", value: stats.documents, icon: FileText, color: "text-success" },
          ].map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.06, duration: 0.6, ease: calmEasing }}
              whileHover={{ y: -3 }}
            >
              <Card className="h-full">
                <CardContent className="p-2 md:p-4">
                  <div className="flex flex-col items-center gap-1 md:flex-row md:gap-3">
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
                      <stat.icon className={`w-4 h-4 md:w-5 md:h-5 ${stat.color}`} />
                    </div>
                    <div className="text-center md:text-left">
                      <p className="text-lg md:text-2xl font-bold text-foreground">{stat.value}</p>
                      <p className="text-[10px] md:text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Filters and Search */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6, ease: calmEasing }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="overflow-x-auto hide-scrollbar-mobile -mx-4 px-4 md:mx-0 md:px-0">
            <Tabs value={activeFilter} onValueChange={setActiveFilter}>
              <TabsList className="inline-flex w-auto">
                <TabsTrigger value="all" className="text-xs md:text-sm">All</TabsTrigger>
                <TabsTrigger value="image" className="gap-1 text-xs md:text-sm">
                  <Image className="w-3 h-3 md:w-3.5 md:h-3.5" />
                  <span className="hidden sm:inline">Images</span>
                </TabsTrigger>
                <TabsTrigger value="video" className="gap-1 text-xs md:text-sm">
                  <Video className="w-3 h-3 md:w-3.5 md:h-3.5" />
                  <span className="hidden sm:inline">Videos</span>
                </TabsTrigger>
                <TabsTrigger value="document" className="gap-1 text-xs md:text-sm">
                  <FileText className="w-3 h-3 md:w-3.5 md:h-3.5" />
                  <span className="hidden sm:inline">Docs</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-4 rounded-lg bg-secondary border-none text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </motion.div>

        {/* Media Grid */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.7, ease: calmEasing }}
        >
          <Card>
            <CardContent className="p-3 md:p-6">
              {loading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 md:gap-4">
                  {[...Array(10)].map((_, i) => (
                    <div 
                      key={i} 
                      className="aspect-square rounded-lg md:rounded-xl bg-secondary animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <MediaGrid 
                  items={filteredItems} 
                  onDelete={handleDelete} 
                  onUploadClick={() => setShowUploader(true)}
                />
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Tips Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6, ease: calmEasing }}
        >
          <Card variant="glass">
            <CardContent className="p-4 sm:p-6">
              <h3 className="font-semibold text-foreground text-sm sm:text-base mb-2 sm:mb-3">📸 Tips for Best Results</h3>
              <div className="grid gap-3 sm:gap-4 sm:grid-cols-3 text-xs sm:text-sm text-muted-foreground">
                <div>
                  <strong className="text-foreground">Headshots</strong>
                  <p className="mt-0.5">Upload a professional photo for video intros and social posts.</p>
                </div>
                <div>
                  <strong className="text-foreground">Property Media</strong>
                  <p className="mt-0.5">Add property photos and videos for AI-generated listing content.</p>
                </div>
                <div>
                  <strong className="text-foreground">Brand Assets</strong>
                  <p className="mt-0.5">Upload your logo for consistent branding across all content.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* AI Image Editor Modal */}
      <ImageEditorModal
        isOpen={!!editingImage}
        imageUrl={editingImage?.url || ""}
        mediaId={editingImage?.id}
        onClose={() => setEditingImage(null)}
        onSave={handleEditSave}
      />
    </DashboardLayout>
  );
}
