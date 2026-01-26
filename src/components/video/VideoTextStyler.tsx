import { useState } from "react";
import { motion } from "framer-motion";
import { Type, Palette, Check } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export interface TextStyle {
  fontFamily: string;
  primaryColor: string;
  secondaryColor: string;
  transitionDuration: number; // seconds per slide
}

interface VideoTextStylerProps {
  style: TextStyle;
  onStyleChange: (style: TextStyle) => void;
}

// Professional font options matching ListingAI
const fontOptions = [
  { id: "playfair", name: "Playfair Display", family: "'Playfair Display', serif", style: "Elegant" },
  { id: "montserrat", name: "Montserrat", family: "'Montserrat', sans-serif", style: "Modern" },
  { id: "lora", name: "Lora", family: "'Lora', serif", style: "Classic" },
  { id: "raleway", name: "Raleway", family: "'Raleway', sans-serif", style: "Clean" },
  { id: "cormorant", name: "Cormorant", family: "'Cormorant Garamond', serif", style: "Luxury" },
  { id: "opensans", name: "Open Sans", family: "'Open Sans', sans-serif", style: "Professional" },
];

// Color presets for real estate videos
const colorPresets = [
  { id: "classic", name: "Classic", primary: "#FFFFFF", secondary: "#1a1a1a" },
  { id: "gold", name: "Gold Luxury", primary: "#D4AF37", secondary: "#1a1a1a" },
  { id: "navy", name: "Navy Blue", primary: "#1e3a5f", secondary: "#FFFFFF" },
  { id: "forest", name: "Forest", primary: "#2d5016", secondary: "#FFFFFF" },
  { id: "burgundy", name: "Burgundy", primary: "#722F37", secondary: "#FFFFFF" },
  { id: "slate", name: "Slate", primary: "#475569", secondary: "#FFFFFF" },
];

export function VideoTextStyler({ style, onStyleChange }: VideoTextStylerProps) {
  const [showCustomColor, setShowCustomColor] = useState(false);

  const handleFontChange = (fontFamily: string) => {
    onStyleChange({ ...style, fontFamily });
  };

  const handleColorPreset = (preset: typeof colorPresets[0]) => {
    onStyleChange({
      ...style,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
    });
    setShowCustomColor(false);
  };

  const handleTransitionChange = (value: number[]) => {
    onStyleChange({ ...style, transitionDuration: value[0] });
  };

  return (
    <div className="space-y-6">
      {/* Font Selection */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <Type className="w-4 h-4" />
          Font Style
        </Label>
        <div className="grid grid-cols-2 gap-2">
          {fontOptions.map((font) => (
            <motion.button
              key={font.id}
              onClick={() => handleFontChange(font.family)}
              className={cn(
                "p-3 rounded-lg border text-left transition-all",
                style.fontFamily === font.family
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <span 
                className="block text-base font-medium truncate"
                style={{ fontFamily: font.family }}
              >
                {font.name}
              </span>
              <span className="text-xs text-muted-foreground">{font.style}</span>
              {style.fontFamily === font.family && (
                <Check className="absolute top-2 right-2 w-4 h-4 text-primary" />
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Color Selection */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <Palette className="w-4 h-4" />
          Color Theme
        </Label>
        <div className="grid grid-cols-3 gap-2">
          {colorPresets.map((preset) => (
            <motion.button
              key={preset.id}
              onClick={() => handleColorPreset(preset)}
              className={cn(
                "relative p-3 rounded-lg border transition-all",
                style.primaryColor === preset.primary
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="flex items-center gap-2 mb-1">
                <div 
                  className="w-4 h-4 rounded-full border border-border"
                  style={{ backgroundColor: preset.primary }}
                />
                <div 
                  className="w-4 h-4 rounded-full border border-border"
                  style={{ backgroundColor: preset.secondary }}
                />
              </div>
              <span className="text-xs font-medium">{preset.name}</span>
              {style.primaryColor === preset.primary && (
                <Check className="absolute top-1 right-1 w-3 h-3 text-primary" />
              )}
            </motion.button>
          ))}
        </div>

        {/* Custom Color Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowCustomColor(!showCustomColor)}
          className="text-xs"
        >
          {showCustomColor ? "Hide" : "Custom Colors"}
        </Button>

        {showCustomColor && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="grid grid-cols-2 gap-3"
          >
            <div className="space-y-1">
              <Label className="text-xs">Primary</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={style.primaryColor}
                  onChange={(e) => onStyleChange({ ...style, primaryColor: e.target.value })}
                  className="w-10 h-8 p-0 border-0"
                />
                <Input
                  type="text"
                  value={style.primaryColor}
                  onChange={(e) => onStyleChange({ ...style, primaryColor: e.target.value })}
                  className="flex-1 h-8 text-xs"
                  placeholder="#FFFFFF"
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Secondary</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={style.secondaryColor}
                  onChange={(e) => onStyleChange({ ...style, secondaryColor: e.target.value })}
                  className="w-10 h-8 p-0 border-0"
                />
                <Input
                  type="text"
                  value={style.secondaryColor}
                  onChange={(e) => onStyleChange({ ...style, secondaryColor: e.target.value })}
                  className="flex-1 h-8 text-xs"
                  placeholder="#1a1a1a"
                />
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Transition Duration */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Transition Duration</Label>
          <span className="text-sm text-muted-foreground">
            {style.transitionDuration}s per slide
          </span>
        </div>
        <Slider
          value={[style.transitionDuration]}
          onValueChange={handleTransitionChange}
          min={2}
          max={6}
          step={0.5}
          className="py-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Fast (2s)</span>
          <span>Slow (6s)</span>
        </div>
      </div>
    </div>
  );
}

export const defaultTextStyle: TextStyle = {
  fontFamily: "'Montserrat', sans-serif",
  primaryColor: "#FFFFFF",
  secondaryColor: "#1a1a1a",
  transitionDuration: 3,
};
