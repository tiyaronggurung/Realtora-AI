import { motion, AnimatePresence } from "framer-motion";
import { X, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AIImageEditor } from "./AIImageEditor";

interface ImageEditorModalProps {
  isOpen: boolean;
  imageUrl: string;
  mediaId?: string;
  onClose: () => void;
  onSave: (editedImageUrl: string, mediaId?: string) => void;
}

export function ImageEditorModal({
  isOpen,
  imageUrl,
  mediaId,
  onClose,
  onSave,
}: ImageEditorModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-start justify-center p-4 pt-[calc(env(safe-area-inset-top,0)+1rem)] md:absolute md:inset-0 md:z-50 md:pt-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-background/98 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Modal Content - Top-aligned and constrained */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-4xl max-h-[calc(100%-2rem)] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Wand2 className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold">AI Image Editor</h2>
                  <p className="text-sm text-muted-foreground">
                    Erase unwanted objects or add new elements
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Editor */}
            <div className="flex-1 overflow-hidden">
              <AIImageEditor
                imageUrl={imageUrl}
                mediaId={mediaId}
                onSave={(url, id) => {
                  onSave(url, id);
                  onClose();
                }}
                onCancel={onClose}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
