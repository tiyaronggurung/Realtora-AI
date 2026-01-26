import { motion } from "framer-motion";
import { Palette, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useNavigate } from "react-router-dom";

interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

interface BrandColorsPreviewProps {
  colors: BrandColors | null;
  showLabel?: boolean;
  size?: "sm" | "md";
}

const defaultColors: BrandColors = {
  primary: "#1e3a5f",
  secondary: "#2d5a87",
  accent: "#e86c3d",
  text: "#1a1a2e",
};

export function BrandColorsPreview({ colors, showLabel = true, size = "md" }: BrandColorsPreviewProps) {
  const navigate = useNavigate();
  const activeColors = colors || defaultColors;
  const isDefault = !colors;
  
  const swatchSize = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2"
          >
            {showLabel && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Palette className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Brand:</span>
              </div>
            )}
            <div className="flex items-center gap-1 p-1.5 rounded-lg bg-secondary/50 border border-border">
              {Object.entries(activeColors).map(([key, color]) => (
                <motion.div
                  key={key}
                  whileHover={{ scale: 1.15 }}
                  className={`${swatchSize} rounded-full shadow-sm ring-1 ring-white/20`}
                  style={{ backgroundColor: color }}
                  title={`${key}: ${color}`}
                />
              ))}
            </div>
            {isDefault && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/settings')}
              >
                <Settings2 className="w-3 h-3 mr-1" />
                Customize
              </Button>
            )}
          </motion.div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="p-3">
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {isDefault ? "Default Brand Colors" : "Your Brand Colors"}
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(activeColors).map(([key, color]) => (
                <div key={key} className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full shadow-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="capitalize text-muted-foreground">{key}</span>
                </div>
              ))}
            </div>
            {isDefault && (
              <p className="text-xs text-muted-foreground pt-1 border-t border-border">
                Set custom colors in Settings
              </p>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Compact inline preview for content cards
export function BrandColorsInline({ colors }: { colors: BrandColors | null }) {
  const activeColors = colors || defaultColors;
  
  return (
    <div className="flex items-center gap-0.5">
      {Object.values(activeColors).map((color, i) => (
        <div
          key={i}
          className="w-2.5 h-2.5 rounded-full first:rounded-l-full last:rounded-r-full"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

// Full preview card for content generation
export function BrandColorsCard({ colors }: { colors: BrandColors | null }) {
  const activeColors = colors || defaultColors;
  const navigate = useNavigate();
  const isDefault = !colors;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl overflow-hidden border border-border"
    >
      {/* Preview header */}
      <div 
        className="p-4 transition-colors"
        style={{ backgroundColor: activeColors.primary }}
      >
        <div className="flex items-center gap-3">
          <div 
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: activeColors.accent }}
          >
            <Palette className="w-4 h-4 text-white" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white">Your Brand Style</h4>
            <p className="text-xs text-white/70">
              {isDefault ? "Using defaults" : "Custom colors applied"}
            </p>
          </div>
        </div>
      </div>
      
      {/* Color swatches */}
      <div 
        className="p-3 flex items-center justify-between"
        style={{ backgroundColor: activeColors.secondary }}
      >
        <div className="flex gap-2">
          {Object.entries(activeColors).map(([key, color]) => (
            <div key={key} className="text-center">
              <div
                className="w-8 h-8 rounded-lg shadow-md ring-2 ring-white/20 mb-1"
                style={{ backgroundColor: color }}
              />
              <span className="text-[10px] text-white/80 capitalize">{key}</span>
            </div>
          ))}
        </div>
        {isDefault && (
          <Button
            size="sm"
            variant="secondary"
            className="bg-white/20 hover:bg-white/30 text-white border-0 text-xs"
            onClick={() => navigate('/settings')}
          >
            <Settings2 className="w-3 h-3 mr-1" />
            Customize
          </Button>
        )}
      </div>
    </motion.div>
  );
}
