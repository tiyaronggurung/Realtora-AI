import { useState, useCallback } from "react";
import { Upload, X, Loader2, Image, Video, FileText, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface MediaUploaderProps {
  onUploadComplete: () => void;
  acceptedTypes?: string;
  maxFiles?: number;
}

interface UploadingFile {
  file: File;
  progress: number;
  status: "pending" | "uploading" | "analyzing" | "complete" | "error";
  mediaId?: string;
}

export function MediaUploader({ 
  onUploadComplete, 
  acceptedTypes = "image/*,video/*,application/pdf",
  maxFiles = 10 
}: MediaUploaderProps) {
  const { user } = useAuth();
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);

  const getFileType = (mimeType: string): "image" | "video" | "document" => {
    if (mimeType.startsWith("image/")) return "image";
    if (mimeType.startsWith("video/")) return "video";
    return "document";
  };

  const getFileIcon = (mimeType: string) => {
    const type = getFileType(mimeType);
    if (type === "image") return Image;
    if (type === "video") return Video;
    return FileText;
  };

  // AI analyze media after upload
  const analyzeMedia = async (mediaId: string, publicUrl: string, index: number) => {
    try {
      setUploadingFiles(prev => 
        prev.map((f, i) => i === index ? { ...f, status: "analyzing" as const, progress: 85 } : f)
      );

      const { data, error } = await supabase.functions.invoke('analyze-media', {
        body: {
          imageUrl: publicUrl,
          mediaId,
          userId: user?.id
        }
      });

      if (error) {
        console.warn("AI analysis failed (continuing):", error);
      } else {
        console.log("AI metadata generated:", data?.metadata);
      }
    } catch (err) {
      console.warn("AI analysis error (continuing):", err);
    }
  };

  const uploadFile = async (file: File, index: number) => {
    if (!user) return;

    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    setUploadingFiles(prev => 
      prev.map((f, i) => i === index ? { ...f, status: "uploading" as const, progress: 10 } : f)
    );

    try {
      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from("user-media")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      setUploadingFiles(prev => 
        prev.map((f, i) => i === index ? { ...f, progress: 50 } : f)
      );

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("user-media")
        .getPublicUrl(filePath);

      // Create media library entry
      const { data: mediaData, error: dbError } = await supabase.from("media_library").insert({
        user_id: user.id,
        file_name: file.name,
        file_path: filePath,
        file_type: getFileType(file.type),
        mime_type: file.type,
        file_size: file.size,
      }).select('id').single();

      if (dbError) throw dbError;

      setUploadingFiles(prev => 
        prev.map((f, i) => i === index ? { ...f, progress: 70, mediaId: mediaData.id } : f)
      );

      // AI analyze for images (async, don't block)
      if (file.type.startsWith("image/") && mediaData?.id) {
        analyzeMedia(mediaData.id, urlData.publicUrl, index);
      }

      setUploadingFiles(prev => 
        prev.map((f, i) => i === index ? { ...f, status: "complete" as const, progress: 100 } : f)
      );
    } catch (error) {
      console.error("Upload error:", error);
      setUploadingFiles(prev => 
        prev.map((f, i) => i === index ? { ...f, status: "error" as const } : f)
      );
    }
  };

  const handleFiles = useCallback(async (files: FileList) => {
    const fileArray = Array.from(files).slice(0, maxFiles);
    
    const newFiles: UploadingFile[] = fileArray.map(file => ({
      file,
      progress: 0,
      status: "pending" as const,
    }));

    setUploadingFiles(prev => [...prev, ...newFiles]);

    const startIndex = uploadingFiles.length;
    
    // Upload files in parallel
    await Promise.all(
      fileArray.map((file, i) => uploadFile(file, startIndex + i))
    );

    toast.success(`${fileArray.length} file(s) uploaded successfully!`);
    onUploadComplete();
    
    // Clear completed uploads after a delay
    setTimeout(() => {
      setUploadingFiles(prev => prev.filter(f => f.status !== "complete"));
    }, 2000);
  }, [user, maxFiles, onUploadComplete, uploadingFiles.length]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeFile = (index: number) => {
    setUploadingFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
          isDragging 
            ? "border-accent bg-accent/5" 
            : "border-border hover:border-accent/50"
        }`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            isDragging ? "bg-accent/20" : "bg-secondary"
          }`}>
            <Upload className={`w-6 h-6 ${isDragging ? "text-accent" : "text-muted-foreground"}`} />
          </div>
          <div>
            <p className="font-medium text-foreground">
              {isDragging ? "Drop files here" : "Drag & drop files here"}
            </p>
            <p className="text-sm text-muted-foreground">
              or click to browse
            </p>
          </div>
          <input
            type="file"
            multiple
            accept={acceptedTypes}
            onChange={(e) => e.target.files && handleFiles(e.target.files)}
            className="absolute inset-0 opacity-0 cursor-pointer"
            style={{ display: "none" }}
            id="file-upload"
          />
          <Button variant="outline" size="sm" asChild>
            <label htmlFor="file-upload" className="cursor-pointer">
              Browse Files
            </label>
          </Button>
          <p className="text-xs text-muted-foreground">
            Photos, videos, or PDFs up to 50MB each
          </p>
        </div>
      </div>

      {/* Uploading Files List */}
      {uploadingFiles.length > 0 && (
        <div className="space-y-2">
          {uploadingFiles.map((item, index) => {
            const FileIcon = getFileIcon(item.file.type);
            return (
              <div
                key={index}
                className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border"
              >
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                  <FileIcon className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.file.name}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    {(item.status === "uploading" || item.status === "analyzing") && (
                      <>
                        <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-300 ${
                              item.status === "analyzing" ? "bg-primary" : "bg-accent"
                            }`}
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {item.status === "analyzing" ? "AI analyzing..." : `${item.progress}%`}
                        </span>
                      </>
                    )}
                    {item.status === "complete" && (
                      <span className="text-xs text-success flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        AI tagged!
                      </span>
                    )}
                    {item.status === "error" && (
                      <span className="text-xs text-destructive">Failed</span>
                    )}
                  </div>
                </div>
                {(item.status === "uploading" || item.status === "analyzing") ? (
                  <Loader2 className={`w-4 h-4 animate-spin ${item.status === "analyzing" ? "text-primary" : "text-accent"}`} />
                ) : (
                  <button
                    onClick={() => removeFile(index)}
                    className="p-1 hover:bg-muted rounded"
                  >
                    <X className="w-4 h-4 text-muted-foreground" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
