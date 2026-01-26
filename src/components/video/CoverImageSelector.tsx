import { motion } from "framer-motion";
import { Image as ImageIcon, Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { CoverSource } from "@/hooks/use-publish-kit";

interface CoverImageSelectorProps {
  value: CoverSource;
  onChange: (value: CoverSource) => void;
  images: string[];
  showEndCard?: boolean;
}

const COVER_OPTIONS: { id: CoverSource; label: string; desc: string; icon?: string }[] = [
  { id: 'first', label: 'First Slide', desc: 'Opening image', icon: '1️⃣' },
  { id: 'middle', label: 'Best Frame', desc: 'Auto-pick middle', icon: '✨' },
  { id: 'last', label: 'Last Slide', desc: 'Final property shot', icon: '🏠' },
  { id: 'endcard', label: 'End Card', desc: 'CTA overlay', icon: '📞' },
];

export function CoverImageSelector({ 
  value, 
  onChange, 
  images,
  showEndCard = true 
}: CoverImageSelectorProps) {
  const options = showEndCard 
    ? COVER_OPTIONS 
    : COVER_OPTIONS.filter(o => o.id !== 'endcard');

  // Get preview image for selected option
  const getPreviewImage = (source: CoverSource): string | null => {
    if (images.length === 0) return null;
    
    switch (source) {
      case 'first':
        return images[0];
      case 'last':
        return images[images.length - 1];
      case 'middle':
      case 'auto':
        return images[Math.floor(images.length / 2)];
      case 'endcard':
        return images[images.length - 1];
      default:
        return images[0];
    }
  };

  const selectedPreview = getPreviewImage(value);

  return (
    <div className="space-y-3">
      <Label className="flex items-center gap-2">
        <ImageIcon className="w-4 h-4" />
        Cover Image
      </Label>
      
      {/* Preview */}
      {selectedPreview && (
        <div className="relative aspect-video rounded-lg overflow-hidden bg-muted mb-3">
          <img 
            src={selectedPreview} 
            alt="Cover preview" 
            className="w-full h-full object-cover"
          />
          {value === 'endcard' && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-semibold text-lg">Schedule a Tour</span>
            </div>
          )}
          <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
            {options.find(o => o.id === value)?.label}
          </div>
        </div>
      )}

      {/* Options Grid */}
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <motion.button
            key={option.id}
            onClick={() => onChange(option.id)}
            className={cn(
              "relative flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-left",
              value === option.id
                ? "border-primary bg-primary/10 ring-1 ring-primary"
                : "border-border hover:border-muted-foreground/50"
            )}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <span className="text-lg">{option.icon}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{option.label}</p>
              <p className="text-[10px] text-muted-foreground truncate">{option.desc}</p>
            </div>
            {value === option.id && (
              <Check className="w-4 h-4 text-primary shrink-0" />
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
