import { motion } from "framer-motion";
import type { Easing } from "framer-motion";
import { Play, Home, MapPin, DollarSign, Bed, Bath } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ListingDetails } from "./VideoListingDetails";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

export interface OpeningSceneConfig {
  style: "highlight" | "overlay" | "minimal" | "bold";
  heading: string;
  showDetails: boolean;
  showPrice: boolean;
}

interface VideoOpeningSceneProps {
  config: OpeningSceneConfig;
  listingDetails: ListingDetails;
  onChange: (config: OpeningSceneConfig) => void;
}

export const defaultOpeningConfig: OpeningSceneConfig = {
  style: "highlight",
  heading: "Welcome Home",
  showDetails: true,
  showPrice: true,
};

const openingStyles = [
  { 
    id: "highlight", 
    name: "Highlight", 
    desc: "Clean with accent bar",
    preview: "bg-gradient-to-r from-primary/20 to-transparent"
  },
  { 
    id: "overlay", 
    name: "Overlay", 
    desc: "Full-screen gradient overlay",
    preview: "bg-gradient-to-t from-black/60 to-transparent"
  },
  { 
    id: "minimal", 
    name: "Minimal", 
    desc: "Simple text, maximum impact",
    preview: "bg-transparent border-2 border-dashed border-muted"
  },
  { 
    id: "bold", 
    name: "Bold", 
    desc: "Large typography, high contrast",
    preview: "bg-black/80"
  },
];

export function VideoOpeningScene({ 
  config, 
  listingDetails, 
  onChange 
}: VideoOpeningSceneProps) {
  const updateConfig = (updates: Partial<OpeningSceneConfig>) => {
    onChange({ ...config, ...updates });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CALM_EASING }}
      className="space-y-6"
    >
      <div>
        <h3 className="text-lg font-semibold mb-2">Opening Scene</h3>
        <p className="text-sm text-muted-foreground">
          Design an attention-grabbing introduction for your video
        </p>
      </div>

      {/* Style Selection */}
      <div className="space-y-3">
        <Label>Opening Style</Label>
        <div className="grid grid-cols-2 gap-3">
          {openingStyles.map((style) => (
            <motion.button
              key={style.id}
              onClick={() => updateConfig({ style: style.id as OpeningSceneConfig["style"] })}
              className={cn(
                "relative p-4 rounded-xl border-2 transition-all text-left overflow-hidden",
                config.style === style.id
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              {/* Preview Background */}
              <div className={cn(
                "absolute inset-0 opacity-50",
                style.preview
              )} />
              
              <div className="relative">
                <p className="font-medium text-sm">{style.name}</p>
                <p className="text-xs text-muted-foreground">{style.desc}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Custom Heading */}
      <div className="space-y-2">
        <Label>Heading Text</Label>
        <Input
          placeholder="Welcome Home"
          value={config.heading}
          onChange={(e) => updateConfig({ heading: e.target.value })}
          className="h-11"
        />
        <p className="text-xs text-muted-foreground">
          This appears as the main text in your opening scene
        </p>
      </div>

      {/* Toggle Options */}
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">Show Property Details</span>
          </div>
          <input
            type="checkbox"
            checked={config.showDetails}
            onChange={(e) => updateConfig({ showDetails: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300"
          />
        </div>
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">Show Price</span>
          </div>
          <input
            type="checkbox"
            checked={config.showPrice}
            onChange={(e) => updateConfig({ showPrice: e.target.checked })}
            className="h-4 w-4 rounded border-gray-300"
          />
        </div>
      </div>

      {/* Live Preview */}
      <div className="space-y-2">
        <Label>Preview</Label>
        <div className={cn(
          "relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-muted to-muted/50",
          config.style === "overlay" && "bg-gradient-to-t from-black/80 via-black/40 to-transparent",
          config.style === "bold" && "bg-black/90"
        )}>
          {/* Mock Property Image Background */}
          <div className="absolute inset-0 opacity-30 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0iIzAwMCIgZmlsbC1vcGFjaXR5PSIuMSIvPjwvc3ZnPg==')]" />
          
          {/* Content */}
          <div className={cn(
            "absolute inset-0 flex flex-col justify-end p-6",
            config.style === "highlight" && "border-l-4 border-primary",
            config.style === "minimal" && "justify-center items-center text-center"
          )}>
            {config.style === "overlay" && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
            )}
            
            <div className="relative z-10 space-y-3">
              <h2 className={cn(
                "font-serif font-medium text-foreground",
                config.style === "bold" ? "text-3xl text-white" : "text-2xl",
                config.style === "minimal" && "text-3xl"
              )}>
                {config.heading || "Welcome Home"}
              </h2>
              
              {config.showDetails && listingDetails.address && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{listingDetails.address}</span>
                </div>
              )}
              
              <div className="flex items-center gap-4 flex-wrap">
                {config.showPrice && listingDetails.price && (
                  <Badge variant="secondary" className="text-base px-3 py-1">
                    {listingDetails.price}
                  </Badge>
                )}
                
                {config.showDetails && (
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    {listingDetails.bedrooms && (
                      <span className="flex items-center gap-1">
                        <Bed className="w-4 h-4" />
                        {listingDetails.bedrooms} Beds
                      </span>
                    )}
                    {listingDetails.bathrooms && (
                      <span className="flex items-center gap-1">
                        <Bath className="w-4 h-4" />
                        {listingDetails.bathrooms} Baths
                      </span>
                    )}
                    {listingDetails.sqft && (
                      <span>{listingDetails.sqft} Sq Ft</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
