import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eraser,
  Paintbrush,
  Loader2,
  Sparkles,
  Undo2,
  Check,
  AlertCircle,
  Scissors,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BrushCanvas } from "./BrushCanvas";
import { removeBackground, loadImageFromUrl } from "@/lib/background-remover";

type EditMode = "erase" | "inpaint" | "describe";

interface EditRevision {
  id: string;
  imageUrl: string;
  mode: EditMode;
  prompt?: string;
  timestamp: Date;
}

interface AIImageEditorProps {
  imageUrl: string;
  mediaId?: string;
  onSave: (editedImageUrl: string, mediaId?: string) => void;
  onCancel: () => void;
}

const SAFETY_NOTICE = "Note: AI will not generate people, add false property features (pools, rooms), or make misleading structural changes.";

export function AIImageEditor({ imageUrl, mediaId, onSave, onCancel }: AIImageEditorProps) {
  const [mode, setMode] = useState<EditMode>("erase");
  const [maskDataUrl, setMaskDataUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStatus, setProgressStatus] = useState("");
  const [currentImageUrl, setCurrentImageUrl] = useState(imageUrl);
  const [revisions, setRevisions] = useState<EditRevision[]>([
    { id: "original", imageUrl, mode: "erase", timestamp: new Date() }
  ]);
  const [activeRevisionIndex, setActiveRevisionIndex] = useState(0);
  const [isRemovingBg, setIsRemovingBg] = useState(false);

  const handleMaskChange = useCallback((mask: string | null) => {
    setMaskDataUrl(mask);
  }, []);

  const handleModeChange = (newMode: EditMode) => {
    setMode(newMode);
    setPrompt(""); // Clear prompt when switching modes
  };

  const handleGenerate = async () => {
    // For erase/inpaint modes, mask is required
    if ((mode === "erase" || mode === "inpaint") && !maskDataUrl) {
      toast.error("Please paint over the area you want to edit");
      return;
    }

    // For inpaint and describe modes, prompt is required
    if ((mode === "inpaint" || mode === "describe") && !prompt.trim()) {
      toast.error(mode === "describe" ? "Please describe how to edit the image" : "Please describe what you want to add");
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setProgressStatus("Preparing edit...");

    try {
      setProgress(20);
      setProgressStatus("Sending to AI...");

      const { data, error } = await supabase.functions.invoke("edit-image", {
        body: {
          imageUrl: currentImageUrl,
          maskDataUrl: mode !== "describe" ? maskDataUrl : undefined,
          mode,
          prompt: (mode === "inpaint" || mode === "describe") ? prompt.trim() : undefined,
          sourceMediaId: mediaId,
        },
      });

      if (error) throw error;

      setProgress(80);
      setProgressStatus("Finalizing...");

      if (data?.editedImageUrl) {
        const newRevision: EditRevision = {
          id: crypto.randomUUID(),
          imageUrl: data.editedImageUrl,
          mode,
          prompt: mode === "inpaint" ? prompt.trim() : undefined,
          timestamp: new Date(),
        };

        setRevisions((prev) => [...prev.slice(0, activeRevisionIndex + 1), newRevision]);
        setActiveRevisionIndex((prev) => prev + 1);
        setCurrentImageUrl(data.editedImageUrl);
        setMaskDataUrl(null);
        setPrompt("");

        setProgress(100);
        setProgressStatus("Complete!");
        toast.success("Edit applied successfully!");
      } else {
        throw new Error("No edited image returned");
      }
    } catch (error) {
      console.error("Edit error:", error);
      const message = error instanceof Error ? error.message : "Failed to apply edit";
      toast.error(message);
    } finally {
      setIsProcessing(false);
      setProgress(0);
      setProgressStatus("");
    }
  };

  const handleUndo = () => {
    if (activeRevisionIndex > 0) {
      const prevIndex = activeRevisionIndex - 1;
      setActiveRevisionIndex(prevIndex);
      setCurrentImageUrl(revisions[prevIndex].imageUrl);
      setMaskDataUrl(null);
      toast.info("Reverted to previous version");
    }
  };

  const handleRemoveBackground = async () => {
    setIsRemovingBg(true);
    setProgress(0);
    setProgressStatus("Loading AI model...");

    try {
      const img = await loadImageFromUrl(currentImageUrl);
      
      const processedBlob = await removeBackground(img, (progress, status) => {
        setProgress(progress);
        setProgressStatus(status);
      });

      // Convert blob to data URL for preview
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(processedBlob);
      });

      const newRevision: EditRevision = {
        id: crypto.randomUUID(),
        imageUrl: dataUrl,
        mode: "erase",
        prompt: "Background removed",
        timestamp: new Date(),
      };

      setRevisions((prev) => [...prev.slice(0, activeRevisionIndex + 1), newRevision]);
      setActiveRevisionIndex((prev) => prev + 1);
      setCurrentImageUrl(dataUrl);
      
      toast.success("Background removed!");
    } catch (error) {
      console.error("Background removal error:", error);
      toast.error("Failed to remove background. Try using the Erase tool instead.");
    } finally {
      setIsRemovingBg(false);
      setProgress(0);
      setProgressStatus("");
    }
  };

  const handleSave = async () => {
    if (activeRevisionIndex === 0) {
      toast.info("No edits to save");
      return;
    }

    try {
      setIsProcessing(true);
      setProgressStatus("Saving to library...");

      // Save the edited image to media library via edge function
      const { data, error } = await supabase.functions.invoke("edit-image", {
        body: {
          action: "save",
          imageUrl: currentImageUrl,
          sourceMediaId: mediaId,
          editHistory: revisions.slice(1).map((r) => ({
            mode: r.mode,
            prompt: r.prompt,
          })),
        },
      });

      if (error) throw error;

      toast.success("Saved to Media Library!");
      onSave(currentImageUrl, data?.mediaId);
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save. Please try again.");
    } finally {
      setIsProcessing(false);
      setProgressStatus("");
    }
  };

  const hasEdits = activeRevisionIndex > 0;
  const canUndo = activeRevisionIndex > 0;
  const hasMask = !!maskDataUrl;
  const isProcessingAny = isProcessing || isRemovingBg;

  return (
    <div className="flex flex-col h-full">
      {/* Mode Selector */}
      <div className="flex items-center gap-2 p-4 border-b border-border flex-wrap">
        <Button
          variant={mode === "erase" ? "default" : "outline"}
          size="sm"
          onClick={() => handleModeChange("erase")}
          disabled={isProcessingAny}
          className="gap-2"
        >
          <Eraser className="w-4 h-4" />
          Erase
        </Button>
        <Button
          variant={mode === "inpaint" ? "default" : "outline"}
          size="sm"
          onClick={() => handleModeChange("inpaint")}
          disabled={isProcessingAny}
          className="gap-2"
        >
          <Paintbrush className="w-4 h-4" />
          Inpaint
        </Button>
        <Button
          variant={mode === "describe" ? "default" : "outline"}
          size="sm"
          onClick={() => handleModeChange("describe")}
          disabled={isProcessingAny}
          className="gap-2"
        >
          <Wand2 className="w-4 h-4" />
          Describe
        </Button>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Quick Action: Remove Background */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleRemoveBackground}
          disabled={isProcessingAny}
          className="gap-2 border-dashed"
        >
          {isRemovingBg ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Scissors className="w-4 h-4" />
          )}
          Remove BG
        </Button>

        <div className="flex-1" />

        {/* Version History */}
        <div className="flex items-center gap-1">
          {revisions.map((rev, idx) => (
            <button
              key={rev.id}
              onClick={() => {
                setActiveRevisionIndex(idx);
                setCurrentImageUrl(rev.imageUrl);
                setMaskDataUrl(null);
              }}
              disabled={isProcessingAny}
              className={`w-8 h-8 rounded-lg border-2 transition-all ${
                idx === activeRevisionIndex
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <span className="text-xs font-medium">
                {idx === 0 ? "O" : `v${idx}`}
              </span>
            </button>
          ))}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleUndo}
          disabled={!canUndo || isProcessingAny}
        >
          <Undo2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Canvas Area - Hidden for Describe mode, show image preview instead */}
      <div className="flex-1 p-4 overflow-auto">
        {mode === "describe" ? (
          <div className="h-full flex items-center justify-center">
            <div className="relative max-w-full max-h-full">
              <img 
                src={currentImageUrl} 
                alt="Image to edit" 
                className="max-w-full max-h-[400px] object-contain rounded-lg border border-border"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg">
                <p className="text-sm text-muted-foreground px-4 py-2 bg-background rounded-lg shadow-lg">
                  ✨ Describe your edit below - no painting needed
                </p>
              </div>
            </div>
          </div>
        ) : (
          <BrushCanvas
            imageUrl={currentImageUrl}
            onMaskChange={handleMaskChange}
            disabled={isProcessingAny}
          />
        )}
      </div>

      {/* Bottom Controls */}
      <div className="p-4 border-t border-border space-y-4">
        {/* Safety Notice */}
        <div className="flex items-start gap-2 p-3 bg-warning/10 border border-warning/20 rounded-lg">
          <AlertCircle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
          <p className="text-xs text-warning">
            {SAFETY_NOTICE}
          </p>
        </div>

        {/* Prompt Input - For Inpaint and Describe modes */}
        <AnimatePresence mode="wait">
          {(mode === "inpaint" || mode === "describe") && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
              <Textarea
                placeholder={
                  mode === "describe"
                    ? "Describe how to edit the image... (e.g., 'make the sky a warm sunset orange', 'brighten the room', 'make it look like golden hour')"
                    : "Describe what should appear in the painted area... (e.g., 'green grass', 'clear blue sky', 'wooden fence')"
                }
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isProcessingAny}
                className="resize-none"
                rows={2}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress */}
        <AnimatePresence>
          {isProcessingAny && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{progressStatus}</span>
                <span className="font-medium">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onCancel} disabled={isProcessingAny}>
            Cancel
          </Button>
          
          <Button
            onClick={handleGenerate}
            disabled={
              isProcessingAny || 
              (mode === "erase" && !hasMask) ||
              (mode === "inpaint" && (!hasMask || !prompt.trim())) ||
              (mode === "describe" && !prompt.trim())
            }
            className="flex-1 gap-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {mode === "erase" ? "Erase Selection" : mode === "describe" ? "Apply Edit" : "Generate"}
              </>
            )}
          </Button>

          <Button
            onClick={handleSave}
            disabled={!hasEdits || isProcessingAny}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            <Check className="w-4 h-4" />
            Save to Library
          </Button>
        </div>

        {/* Session reminder */}
        {hasEdits && (
          <p className="text-xs text-center text-muted-foreground">
            💡 Edits are temporary until you save. Click "Save to Library" to keep your changes.
          </p>
        )}
      </div>
    </div>
  );
}
