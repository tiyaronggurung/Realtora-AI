import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  Image, 
  Video, 
  FileText, 
  MoreVertical, 
  Trash2, 
  Tag, 
  Download,
  Star,
  Check,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { supabase } from "@/integrations/supabase/client";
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

interface MediaGridProps {
  items: MediaItem[];
  onDelete: (id: string) => void;
  onSelect?: (item: MediaItem) => void;
  selectable?: boolean;
  selectedIds?: string[];
}

export function MediaGrid({ 
  items, 
  onDelete, 
  onSelect, 
  selectable = false,
  selectedIds = [],
  onUploadClick,
}: MediaGridProps & { onUploadClick?: () => void }) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();

  const getFileIcon = (fileType: string) => {
    if (fileType === "image") return Image;
    if (fileType === "video") return Video;
    return FileText;
  };

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleDelete = async (item: MediaItem) => {
    setDeletingId(item.id);
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from("user-media")
        .remove([item.file_path]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from("media_library")
        .delete()
        .eq("id", item.id);

      if (dbError) throw dbError;

      onDelete(item.id);
      toast.success("File deleted successfully");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete file");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetAsHeadshot = async (item: MediaItem) => {
    try {
      // First, unset any existing headshot
      await supabase
        .from("media_library")
        .update({ is_headshot: false })
        .eq("is_headshot", true);

      // Set this as headshot
      await supabase
        .from("media_library")
        .update({ is_headshot: true })
        .eq("id", item.id);

      toast.success("Set as profile headshot!");
    } catch (error) {
      console.error("Error setting headshot:", error);
      toast.error("Failed to set as headshot");
    }
  };

  const handleSetAsLogo = async (item: MediaItem) => {
    try {
      // First, unset any existing logo
      await supabase
        .from("media_library")
        .update({ is_logo: false })
        .eq("is_logo", true);

      // Set this as logo
      await supabase
        .from("media_library")
        .update({ is_logo: true })
        .eq("id", item.id);

      toast.success("Set as brand logo!");
    } catch (error) {
      console.error("Error setting logo:", error);
      toast.error("Failed to set as logo");
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Image}
        title="No media uploaded yet"
        description="Upload your photos, videos, and brand assets to create AI-powered content"
        variant="media"
        action={onUploadClick ? {
          label: "Upload Media",
          onClick: onUploadClick
        } : undefined}
      />
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {items.map((item, index) => {
        const FileIcon = getFileIcon(item.file_type);
        const isSelected = selectedIds.includes(item.id);
        const publicUrl = getPublicUrl(item.file_path);

        return (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className={`group relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
              isSelected 
                ? "border-accent ring-2 ring-accent/30" 
                : "border-border hover:border-accent/50"
            }`}
            onClick={() => selectable && onSelect?.(item)}
          >
            {/* Thumbnail */}
            {item.file_type === "image" ? (
              <img
                src={publicUrl}
                alt={item.file_name}
                className="w-full h-full object-cover"
              />
            ) : item.file_type === "video" ? (
              <video
                src={publicUrl}
                className="w-full h-full object-cover"
                muted
              />
            ) : (
              <div className="w-full h-full bg-secondary flex items-center justify-center">
                <FileIcon className="w-12 h-12 text-muted-foreground" />
              </div>
            )}

            {/* Selection Overlay */}
            {selectable && isSelected && (
              <div className="absolute inset-0 bg-accent/20 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center">
                  <Check className="w-5 h-5 text-accent-foreground" />
                </div>
              </div>
            )}

            {/* Badges */}
            <div className="absolute top-2 left-2 flex flex-wrap gap-1">
              {item.is_headshot && (
                <Badge variant="accent" className="text-xs px-1.5 py-0.5">
                  Headshot
                </Badge>
              )}
              {item.is_logo && (
                <Badge variant="accent" className="text-xs px-1.5 py-0.5">
                  Logo
                </Badge>
              )}
            </div>

            {/* Actions Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <p className="text-xs text-white truncate mb-1">{item.file_name}</p>
                <p className="text-xs text-white/70">{formatFileSize(item.file_size)}</p>
              </div>
            </div>

            {/* Menu */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="icon" className="h-7 w-7">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {item.file_type === "image" && (
                    <>
                      <DropdownMenuItem onClick={() => handleSetAsHeadshot(item)}>
                        <Star className="w-4 h-4 mr-2" />
                        Set as Headshot
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleSetAsLogo(item)}>
                        <Tag className="w-4 h-4 mr-2" />
                        Set as Logo
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem asChild>
                    <a href={publicUrl} download={item.file_name}>
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => handleDelete(item)}
                    className="text-destructive"
                    disabled={deletingId === item.id}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
