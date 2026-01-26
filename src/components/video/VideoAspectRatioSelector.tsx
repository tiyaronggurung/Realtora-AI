import { motion } from "framer-motion";
import { Smartphone, Square, Monitor, Instagram } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface AspectRatio {
  id: string;
  label: string;
  width: number;
  height: number;
  best: string;
}

interface VideoAspectRatioSelectorProps {
  selected: AspectRatio;
  onSelect: (ratio: AspectRatio) => void;
}

const aspectRatios: AspectRatio[] = [
  { id: "9:16", label: "9:16 Vertical", width: 1080, height: 1920, best: "Reels/TikTok" },
  { id: "1:1", label: "1:1 Square", width: 1080, height: 1080, best: "Instagram Feed" },
  { id: "4:5", label: "4:5 Portrait", width: 1080, height: 1350, best: "Instagram" },
  { id: "16:9", label: "16:9 Horizontal", width: 1920, height: 1080, best: "YouTube/Facebook" },
];

const ratioIcons: Record<string, typeof Smartphone> = {
  "9:16": Smartphone,
  "1:1": Square,
  "4:5": Instagram,
  "16:9": Monitor,
};

export function VideoAspectRatioSelector({ selected, onSelect }: VideoAspectRatioSelectorProps) {
  return (
    <div className="space-y-3">
      <Label>Aspect Ratio</Label>
      
      <div className="grid grid-cols-2 gap-2">
        {aspectRatios.map(ratio => {
          const Icon = ratioIcons[ratio.id] || Square;
          const isSelected = selected.id === ratio.id;
          
          return (
            <motion.button
              key={ratio.id}
              onClick={() => onSelect(ratio)}
              className={cn(
                "p-3 rounded-xl border-2 transition-all text-left",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-muted/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-start gap-3">
                {/* Ratio Visual */}
                <div 
                  className={cn(
                    "shrink-0 rounded bg-muted flex items-center justify-center",
                    ratio.id === "9:16" && "w-6 h-10",
                    ratio.id === "1:1" && "w-8 h-8",
                    ratio.id === "4:5" && "w-7 h-9",
                    ratio.id === "16:9" && "w-10 h-6"
                  )}
                >
                  <Icon className={cn(
                    "text-muted-foreground",
                    isSelected && "text-primary"
                  )} style={{ width: '60%', height: '60%' }} />
                </div>
                
                {/* Info */}
                <div className="min-w-0">
                  <p className={cn(
                    "font-medium text-sm",
                    isSelected && "text-primary"
                  )}>
                    {ratio.id}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {ratio.best}
                  </p>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
