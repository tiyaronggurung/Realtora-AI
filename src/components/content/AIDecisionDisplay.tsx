import { motion } from "framer-motion";
import { Brain, Target, Palette, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CreativeMode, getCreativeModeDisplayName, SlideRole } from "@/types/creative-modes";

interface AIDecisionDisplayProps {
  intent?: string;
  confidence?: number;
  creativeMode?: CreativeMode;
  slideRoles?: SlideRole[];
  className?: string;
}

const intentDisplayNames: Record<string, string> = {
  listing: "Listing Promotion",
  "listing-promotion": "Listing Promotion",
  market: "Market Update",
  "market-update": "Market Update",
  tips: "Tips & Education",
  "tips-education": "Tips & Education",
  engagement: "Engagement",
  branding: "Personal Brand",
  "personal-branding": "Personal Brand",
  general: "General Content",
};

const slideRoleLabels: Record<SlideRole, { label: string; emoji: string; description: string }> = {
  hook: { label: "Hook", emoji: "🎯", description: "Stop the scroll" },
  context: { label: "Context", emoji: "📍", description: "Set the scene" },
  value: { label: "Value", emoji: "💡", description: "Core insight" },
  proof: { label: "Proof", emoji: "📊", description: "Social proof" },
  cta: { label: "CTA", emoji: "👉", description: "Call to action" },
};

export function AIDecisionDisplay({
  intent,
  confidence,
  creativeMode,
  slideRoles,
  className,
}: AIDecisionDisplayProps) {
  const hasAnyData = intent || creativeMode || (slideRoles && slideRoles.length > 0);
  
  if (!hasAnyData) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      <TooltipProvider delayDuration={300}>
        {/* Intent Badge */}
        {intent && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                variant="outline" 
                className="bg-background/80 backdrop-blur-sm border-border/50 text-xs gap-1.5 cursor-help"
              >
                <Target className="w-3 h-3 text-primary" />
                <span className="text-foreground/80">
                  {intentDisplayNames[intent] || intent}
                </span>
                {confidence !== undefined && confidence > 0 && (
                  <span className="text-primary font-medium">
                    {Math.round(confidence)}%
                  </span>
                )}
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[200px]">
              <p className="text-xs">
                AI detected this as <strong>{intentDisplayNames[intent] || intent}</strong> content
                {confidence !== undefined && confidence > 0 && ` with ${Math.round(confidence)}% confidence`}
              </p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Creative Mode Badge */}
        {creativeMode && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                variant="outline" 
                className="bg-background/80 backdrop-blur-sm border-border/50 text-xs gap-1.5 cursor-help"
              >
                <Palette className="w-3 h-3 text-accent" />
                <span className="text-foreground/80">
                  {getCreativeModeDisplayName(creativeMode)}
                </span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[220px]">
              <p className="text-xs">
                {creativeMode === "ai-originals" && "Generating brand-new AI images with system templates"}
                {creativeMode === "style-my-media" && "Applying 5 design styles to your selected photo"}
                {creativeMode === "carousel-story" && "Creating a 5-slide narrative story"}
              </p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Carousel Slide Roles */}
        {slideRoles && slideRoles.length > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge 
                variant="outline" 
                className="bg-background/80 backdrop-blur-sm border-border/50 text-xs gap-1 cursor-help"
              >
                <Layers className="w-3 h-3 text-success" />
                <span className="text-foreground/80 flex items-center gap-0.5">
                  {slideRoles.map((role, i) => (
                    <span key={role}>
                      {slideRoleLabels[role]?.emoji}
                      {i < slideRoles.length - 1 && <span className="text-muted-foreground mx-0.5">→</span>}
                    </span>
                  ))}
                </span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[250px]">
              <p className="text-xs font-medium mb-1">Carousel Story Flow:</p>
              <div className="space-y-0.5">
                {slideRoles.map((role, i) => (
                  <p key={role} className="text-xs text-muted-foreground">
                    <span className="text-foreground">Slide {i + 1}:</span>{" "}
                    {slideRoleLabels[role]?.label} – {slideRoleLabels[role]?.description}
                  </p>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </TooltipProvider>
    </motion.div>
  );
}

// Carousel slide role indicator for individual slides
export function SlideRoleBadge({ role, position }: { role: SlideRole; position: number }) {
  const roleInfo = slideRoleLabels[role];
  
  return (
    <Badge 
      variant="secondary" 
      className="absolute top-2 left-2 z-10 bg-background/90 backdrop-blur-sm text-[10px] gap-1"
    >
      <span>{roleInfo.emoji}</span>
      <span className="font-medium">{roleInfo.label}</span>
    </Badge>
  );
}
