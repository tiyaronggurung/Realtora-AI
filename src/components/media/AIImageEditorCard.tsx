import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wand2,
  Upload,
  Loader2,
  ImageIcon,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface MediaItem {
  id: string;
  file_name: string;
  file_path: string;
}

interface AIImageEditorCardProps {
  mediaItems?: MediaItem[];
  onEditStart: (imageUrl: string, mediaId: string) => void;
}

export function AIImageEditorCard({ mediaItems = [], onEditStart }: AIImageEditorCardProps) {
  const { user } = useAuth();
  const [selectedImage, setSelectedImage] = useState<{ url: string; id: string; name: string } | null>(null);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [libraryImages, setLibraryImages] = useState<MediaItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      setSelectedImage({ url, id: "upload", name: file.name });
    };
    reader.readAsDataURL(file);
  };

  const loadLibraryImages = async () => {
    if (!user) return;
    
    setIsLoadingLibrary(true);
    try {
      const { data, error } = await supabase
        .from("media_library")
        .select("id, file_name, file_path")
        .eq("user_id", user.id)
        .eq("file_type", "image")
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setLibraryImages(data || []);
      setShowLibraryPicker(true);
    } catch (error) {
      console.error("Error loading library:", error);
      toast.error("Failed to load images");
    } finally {
      setIsLoadingLibrary(false);
    }
  };

  const selectFromLibrary = (item: MediaItem) => {
    const url = getPublicUrl(item.file_path);
    setSelectedImage({ url, id: item.id, name: item.file_name });
    setShowLibraryPicker(false);
  };

  const startEditing = () => {
    if (!selectedImage) return;
    onEditStart(selectedImage.url, selectedImage.id);
  };

  const reset = () => {
    setSelectedImage(null);
    setShowLibraryPicker(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-primary" />
          AI Image Editor
        </CardTitle>
        <CardDescription>
          Erase unwanted objects or add new elements with AI
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Image Selection */}
        {!selectedImage && !showLibraryPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            {/* Upload Option */}
            <div
              className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-secondary mx-auto flex items-center justify-center mb-3">
                <Upload className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium text-foreground mb-1">Upload New Image</h3>
              <p className="text-xs text-muted-foreground">
                Click to select from your device
              </p>
            </div>

            {/* Or Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            {/* Library Option */}
            <Button
              variant="outline"
              className="w-full"
              onClick={loadLibraryImages}
              disabled={isLoadingLibrary}
            >
              {isLoadingLibrary ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4 mr-2" />
              )}
              Choose from Library
            </Button>
          </motion.div>
        )}

        {/* Library Picker */}
        <AnimatePresence>
          {showLibraryPicker && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Select an image</span>
                <Button variant="ghost" size="sm" onClick={() => setShowLibraryPicker(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              {libraryImages.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No images in your library yet
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                  {libraryImages.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => selectFromLibrary(item)}
                      className="aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-primary transition-colors"
                    >
                      <img
                        src={getPublicUrl(item.file_path)}
                        alt={item.file_name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Selected Image Preview */}
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <div className="relative aspect-video rounded-xl overflow-hidden bg-secondary">
              <img
                src={selectedImage.url}
                alt={selectedImage.name}
                className="w-full h-full object-contain"
              />
            </div>
            
            <p className="text-sm text-muted-foreground truncate">
              {selectedImage.name}
            </p>

            <div className="flex items-center gap-3">
              <Button onClick={startEditing} className="flex-1">
                <Wand2 className="w-4 h-4 mr-2" />
                Open Editor
              </Button>
              <Button variant="ghost" onClick={reset}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}
