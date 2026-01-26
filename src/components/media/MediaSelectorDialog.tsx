import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Image, Video, FileText, Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { MediaGrid } from "./MediaGrid";
import { MediaUploader } from "./MediaUploader";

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

interface MediaSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (items: MediaItem[]) => void;
  multiple?: boolean;
  filterType?: "image" | "video" | "document" | "all";
  maxSelection?: number;
}

export function MediaSelectorDialog({
  open,
  onOpenChange,
  onSelect,
  multiple = true,
  filterType = "all",
  maxSelection = 10,
}: MediaSelectorDialogProps) {
  const { user } = useAuth();
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string>(filterType === "all" ? "all" : filterType);

  useEffect(() => {
    if (open && user) {
      fetchMedia();
    }
  }, [open, user]);

  useEffect(() => {
    if (!open) {
      setSelectedItems([]);
    }
  }, [open]);

  const fetchMedia = async () => {
    if (!user) return;
    setLoading(true);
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
    } finally {
      setLoading(false);
    }
  };

  const getFilteredItems = () => {
    if (activeTab === "all") return mediaItems;
    return mediaItems.filter((item) => item.file_type === activeTab);
  };

  const handleItemSelect = (item: MediaItem) => {
    if (multiple) {
      const isSelected = selectedItems.find((i) => i.id === item.id);
      if (isSelected) {
        setSelectedItems(selectedItems.filter((i) => i.id !== item.id));
      } else if (selectedItems.length < maxSelection) {
        setSelectedItems([...selectedItems, item]);
      }
    } else {
      setSelectedItems([item]);
    }
  };

  const handleConfirm = () => {
    onSelect(selectedItems);
    onOpenChange(false);
  };

  const handleUploadComplete = () => {
    fetchMedia();
  };

  const filteredItems = getFilteredItems();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Select Media</DialogTitle>
          <DialogDescription>
            Choose {multiple ? `up to ${maxSelection} files` : "a file"} from your library
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="all" className="gap-2">
              All
            </TabsTrigger>
            <TabsTrigger value="image" className="gap-2">
              <Image className="w-4 h-4" />
              Images
            </TabsTrigger>
            <TabsTrigger value="video" className="gap-2">
              <Video className="w-4 h-4" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="document" className="gap-2">
              <FileText className="w-4 h-4" />
              Docs
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-8 space-y-4">
                <p className="text-muted-foreground">No media found. Upload some files first!</p>
                <MediaUploader onUploadComplete={handleUploadComplete} />
              </div>
            ) : (
              <MediaGrid
                items={filteredItems}
                onDelete={() => fetchMedia()}
                selectable
                selectedIds={selectedItems.map((i) => i.id)}
                onSelect={handleItemSelect}
              />
            )}
          </div>
        </Tabs>

        {/* Selected count and actions */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div className="text-sm text-muted-foreground">
            {selectedItems.length} of {maxSelection} selected
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={handleConfirm}
              disabled={selectedItems.length === 0}
            >
              <Check className="w-4 h-4 mr-2" />
              Use Selected ({selectedItems.length})
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
