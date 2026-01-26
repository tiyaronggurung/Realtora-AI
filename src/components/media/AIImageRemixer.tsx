import { useState } from "react";
import { motion } from "framer-motion";
import {
  Wand2,
  Sun,
  Crop,
  Sparkles,
  Palette,
  Image,
  Loader2,
  Download,
  RotateCcw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AIImageRemixerProps {
  imageUrl: string;
  brandColors?: { primary?: string; accent?: string };
  onRemixComplete?: (remixedUrl: string) => void;
}

const remixOptions = [
  { id: "smart_crop", label: "Smart Crop", icon: Crop, description: "9:16 vertical for Reels/TikTok" },
  { id: "enhance_lighting", label: "Enhance Lighting", icon: Sun, description: "Brighten and warm up" },
  { id: "golden_hour", label: "Golden Hour", icon: Sparkles, description: "Sunset glow effect" },
  { id: "magazine_style", label: "Magazine Style", icon: Image, description: "Editorial quality" },
  { id: "brand_overlay", label: "Brand Overlay", icon: Palette, description: "Add your branding" },
];

export function AIImageRemixer({ imageUrl, brandColors, onRemixComplete }: AIImageRemixerProps) {
  const [selectedRemix, setSelectedRemix] = useState<string | null>(null);
  const [overlayText, setOverlayText] = useState("");
  const [isRemixing, setIsRemixing] = useState(false);
  const [remixedImage, setRemixedImage] = useState<string | null>(null);

  const handleRemix = async () => {
    if (!selectedRemix) {
      toast.error("Please select a remix style");
      return;
    }

    setIsRemixing(true);
    setRemixedImage(null);

    try {
      const { data, error } = await supabase.functions.invoke('remix-image', {
        body: {
          imageUrl,
          remixType: selectedRemix,
          brandColors,
          overlayText: selectedRemix === 'brand_overlay' ? overlayText : undefined
        }
      });

      if (error) throw error;

      if (data?.remixedImage) {
        setRemixedImage(data.remixedImage);
        toast.success("Image remixed successfully!");
        onRemixComplete?.(data.remixedImage);
      }
    } catch (error) {
      console.error("Remix error:", error);
      toast.error("Failed to remix image. Please try again.");
    } finally {
      setIsRemixing(false);
    }
  };

  const downloadImage = () => {
    if (!remixedImage) return;
    
    const link = document.createElement('a');
    link.href = remixedImage;
    link.download = `remixed-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Image downloaded!");
  };

  const resetRemix = () => {
    setRemixedImage(null);
    setSelectedRemix(null);
    setOverlayText("");
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Wand2 className="w-5 h-5 text-primary" />
          AI Visual Remix
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Before/After Preview */}
        <div className="grid grid-cols-2 gap-3">
          <div className="relative">
            <img 
              src={imageUrl} 
              alt="Original" 
              className="w-full h-32 object-cover rounded-lg"
            />
            <Badge className="absolute bottom-2 left-2 bg-background/80 text-foreground text-xs">
              Original
            </Badge>
          </div>
          <div className="relative">
            {remixedImage ? (
              <img 
                src={remixedImage} 
                alt="Remixed" 
                className="w-full h-32 object-cover rounded-lg"
              />
            ) : (
              <div className="w-full h-32 rounded-lg bg-secondary/50 flex items-center justify-center">
                <span className="text-xs text-muted-foreground">Remixed preview</span>
              </div>
            )}
            <Badge className="absolute bottom-2 left-2 bg-primary/80 text-primary-foreground text-xs">
              Remixed
            </Badge>
          </div>
        </div>

        {/* Remix Options */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {remixOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = selectedRemix === option.id;
            return (
              <motion.button
                key={option.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedRemix(option.id)}
                className={`p-3 rounded-lg text-left transition-all ${
                  isSelected
                    ? "bg-primary/10 border-2 border-primary"
                    : "bg-secondary/50 border-2 border-transparent hover:bg-secondary"
                }`}
              >
                <Icon className={`w-4 h-4 mb-1 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                <p className="text-xs font-medium text-foreground">{option.label}</p>
                <p className="text-[10px] text-muted-foreground">{option.description}</p>
              </motion.button>
            );
          })}
        </div>

        {/* Brand overlay text input */}
        {selectedRemix === 'brand_overlay' && (
          <div>
            <Input
              placeholder="Enter overlay text (optional)"
              value={overlayText}
              onChange={(e) => setOverlayText(e.target.value)}
              className="text-sm"
            />
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2">
          {remixedImage ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={resetRemix}
                className="flex-1"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Try Again
              </Button>
              <Button
                size="sm"
                onClick={downloadImage}
                className="flex-1 bg-gradient-primary"
              >
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            </>
          ) : (
            <Button
              onClick={handleRemix}
              disabled={!selectedRemix || isRemixing}
              className="w-full bg-gradient-primary"
              size="sm"
            >
              {isRemixing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Remixing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Remix Image
                </>
              )}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
