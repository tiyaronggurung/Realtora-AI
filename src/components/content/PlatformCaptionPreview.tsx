import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  getCaptionPreviews, 
  PLATFORM_CONFIGS,
  type CaptionPreview 
} from "@/lib/platform-optimizer";
import { Instagram, Facebook, AlertCircle, CheckCircle2 } from "lucide-react";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
  </svg>
);

const PLATFORM_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  facebook: Facebook,
  tiktok: TikTokIcon,
};

const PLATFORM_COLORS: Record<string, string> = {
  instagram: "text-pink-500",
  facebook: "text-blue-600",
  tiktok: "text-foreground",
};

interface PlatformCaptionPreviewProps {
  caption: string;
  selectedPlatforms: string[];
  onCaptionChange?: (platform: string, newCaption: string) => void;
}

export function PlatformCaptionPreview({ 
  caption, 
  selectedPlatforms,
}: PlatformCaptionPreviewProps) {
  const [activeTab, setActiveTab] = useState(selectedPlatforms[0] || "instagram");
  
  if (selectedPlatforms.length === 0) {
    return null;
  }
  
  const previews = getCaptionPreviews(caption, selectedPlatforms);
  
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-foreground">Platform Preview</p>
        <Badge variant="secondary" className="text-[10px]">
          Auto-optimized
        </Badge>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${selectedPlatforms.length}, 1fr)` }}>
          {selectedPlatforms.map(platform => {
            const Icon = PLATFORM_ICONS[platform] || Instagram;
            const preview = previews.find(p => p.platform === platform);
            
            return (
              <TabsTrigger 
                key={platform} 
                value={platform}
                className="flex items-center gap-1.5 text-xs"
              >
                <Icon className={`w-3.5 h-3.5 ${PLATFORM_COLORS[platform]}`} />
                <span className="capitalize hidden sm:inline">{platform}</span>
                {preview?.isOptimal ? (
                  <CheckCircle2 className="w-3 h-3 text-success" />
                ) : (
                  <AlertCircle className="w-3 h-3 text-warning" />
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>
        
        <AnimatePresence mode="wait">
          {selectedPlatforms.map(platform => {
            const preview = previews.find(p => p.platform === platform);
            if (!preview) return null;
            
            return (
              <TabsContent key={platform} value={platform} className="mt-3">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <PlatformPreviewCard preview={preview} />
                </motion.div>
              </TabsContent>
            );
          })}
        </AnimatePresence>
      </Tabs>
    </div>
  );
}

function PlatformPreviewCard({ preview }: { preview: CaptionPreview }) {
  const config = PLATFORM_CONFIGS[preview.platform.toLowerCase()];
  const maxChars = config?.maxCaptionLength || 2200;
  const charPercentage = Math.min((preview.charCount / maxChars) * 100, 100);
  const isOverLimit = preview.charCount > maxChars;
  
  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-3">
      {/* Stats Row */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span>Characters:</span>
          <span className={isOverLimit ? "text-destructive font-medium" : "text-foreground"}>
            {preview.charCount}
          </span>
          <span>/</span>
          <span>{maxChars} max</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Hashtags:</span>
          <span className={preview.hashtagCount > preview.optimalHashtags ? "text-warning font-medium" : "text-foreground"}>
            {preview.hashtagCount}
          </span>
          <span>/</span>
          <span>{preview.optimalHashtags} for {config?.name || preview.platform}</span>
        </div>
      </div>
      
      {/* Character Progress Bar */}
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full ${
            isOverLimit ? "bg-destructive" : "bg-success"
          }`}
          initial={{ width: 0 }}
          animate={{ width: `${charPercentage}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
      
      {/* Warnings */}
      {preview.warnings.length > 0 && (
        <div className="space-y-1">
          {preview.warnings.map((warning, i) => (
            <p key={i} className="text-xs text-warning flex items-center gap-1">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              {warning}
            </p>
          ))}
        </div>
      )}
      
      {/* Optimized Preview */}
      <div className="bg-muted/50 rounded-md p-3">
        <p className="text-xs text-muted-foreground mb-1.5 font-medium">
          Optimized for {config?.name || preview.platform}:
        </p>
        <p className="text-sm whitespace-pre-wrap leading-relaxed">
          {preview.optimizedCaption}
        </p>
      </div>
      
      {/* Platform Tips */}
      <div className="flex items-start gap-2 text-[11px] text-muted-foreground bg-secondary/50 rounded-md p-2">
        <span className="text-accent">💡</span>
        <span>
          {getPlatformTip(preview.platform)}
        </span>
      </div>
    </div>
  );
}

function getPlatformTip(platform: string): string {
  const tips: Record<string, string> = {
    instagram: "Instagram shows ~125 chars before 'more'. Front-load your hook and use 8-10 relevant hashtags.",
    facebook: "Short posts (under 80 chars) get 2x more engagement. Use 1-2 hashtags max.",
    tiktok: "Keep it punchy! TikTok users scroll fast. 3-4 trending hashtags work best.",
    youtube: "First 70 characters appear in search. Include key terms and keep it concise.",
  };
  return tips[platform] || "Optimize your caption for maximum engagement.";
}

// Compact version for inline display
export function PlatformOptimizationBadges({ 
  caption, 
  platforms 
}: { 
  caption: string; 
  platforms: string[];
}) {
  const previews = getCaptionPreviews(caption, platforms);
  const allOptimal = previews.every(p => p.isOptimal);
  
  return (
    <div className="flex items-center gap-1.5">
      {allOptimal ? (
        <Badge variant="secondary" className="text-[10px] bg-success/10 text-success border-success/20">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Optimized for all platforms
        </Badge>
      ) : (
        <>
          {previews.map(preview => {
            const Icon = PLATFORM_ICONS[preview.platform] || Instagram;
            return (
              <Badge 
                key={preview.platform}
                variant="secondary" 
                className={`text-[10px] ${
                  preview.isOptimal 
                    ? "bg-success/10 text-success border-success/20" 
                    : "bg-warning/10 text-warning border-warning/20"
                }`}
              >
                <Icon className="w-3 h-3 mr-1" />
                {preview.isOptimal ? "✓" : "!"}
              </Badge>
            );
          })}
        </>
      )}
    </div>
  );
}
