import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon, Zap, PartyPopper, Home, DoorOpen, TrendingDown, BarChart3, MapPin, Lightbulb, BadgeDollarSign, Calendar, Rocket, Star, Lock, Crown } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const iconMap: Record<string, LucideIcon> = {
  Zap,
  PartyPopper,
  Home,
  DoorOpen,
  TrendingDown,
  BarChart3,
  MapPin,
  Lightbulb,
  BadgeDollarSign,
  Calendar,
  Rocket,
};

interface PowerUpCardProps {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  onClick: () => void;
  compact?: boolean;
  isPinned?: boolean;
  onTogglePin?: (id: string) => void;
  showPinButton?: boolean;
  isLocked?: boolean;
  lockedReason?: string | null;
  onLockedClick?: () => void;
}

const tierConfig = {
  basic: {
    label: "Quick",
    gradient: "from-primary/20 to-primary/5",
    iconBg: "bg-primary/15",
    iconColor: "text-primary",
    ring: "ring-primary/20",
    glow: "group-hover:shadow-primary/20",
  },
  smart: {
    label: "AI",
    gradient: "from-accent/20 to-accent/5",
    iconBg: "bg-accent/15",
    iconColor: "text-accent",
    ring: "ring-accent/20",
    glow: "group-hover:shadow-accent/20",
  },
  "multi-step": {
    label: "Pro",
    gradient: "from-purple-500/20 to-purple-500/5",
    iconBg: "bg-purple-500/15",
    iconColor: "text-purple-500",
    ring: "ring-purple-500/20",
    glow: "group-hover:shadow-purple-500/20",
  },
};

export function PowerUpCard({ 
  id,
  name, 
  description, 
  icon, 
  tier, 
  onClick, 
  compact = false,
  isPinned = false,
  onTogglePin,
  showPinButton = false,
  isLocked = false,
  lockedReason,
  onLockedClick,
}: PowerUpCardProps) {
  const IconComponent = iconMap[icon] || Zap;
  const config = tierConfig[tier];

  const handlePinClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onTogglePin?.(id);
  };

  const handleClick = () => {
    if (isLocked && onLockedClick) {
      onLockedClick();
    } else if (!isLocked) {
      onClick();
    }
  };

  const cardContent = (
    <motion.button
      onClick={handleClick}
      whileHover={{ scale: isLocked ? 1 : (compact ? 1.03 : 1.02), y: isLocked ? 0 : (compact ? -4 : -2) }}
      whileTap={{ scale: isLocked ? 1 : (compact ? 0.97 : 0.98) }}
      className={cn(
        "group relative flex flex-col items-start gap-3 p-4 rounded-xl",
        "bg-card border border-border/50",
        "text-left transition-all w-full min-h-[88px]",
        isLocked 
          ? "opacity-60 cursor-pointer" 
          : cn(
              "hover:border-transparent hover:ring-2 active:scale-[0.98]",
              config.ring,
              "hover:shadow-lg",
              config.glow
            ),
        compact && "items-center justify-center gap-2 rounded-2xl min-h-[120px] bg-card/80 backdrop-blur-sm"
      )}
    >
      {/* Gradient overlay - only when not locked */}
      {!isLocked && (
        <div className={cn(
          "absolute inset-0 rounded-xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity",
          config.gradient,
          compact && "rounded-2xl"
        )} />
      )}

      {/* Locked overlay */}
      {isLocked && (
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-muted/50 to-muted/30 flex items-center justify-center z-20">
          <div className="flex flex-col items-center gap-1">
            <div className="p-2 rounded-full bg-muted/80">
              {tier === "multi-step" ? (
                <Crown className="w-4 h-4 text-purple-500" />
              ) : (
                <Lock className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            {!compact && (
              <span className="text-xs font-medium text-muted-foreground">
                {tier === "multi-step" ? "Pro" : "Trial"}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Pin button - hide when locked */}
      {showPinButton && !isLocked && (
        <button
          onClick={handlePinClick}
          className={cn(
            "absolute z-20 p-2 rounded-full transition-all min-w-[36px] min-h-[36px] flex items-center justify-center",
            "opacity-0 group-hover:opacity-100 sm:opacity-100",
            compact ? "top-2 left-2" : "top-2 right-2",
            isPinned 
              ? "bg-yellow-500/20 text-yellow-500 opacity-100" 
              : "bg-muted/80 text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          <Star className={cn("w-3.5 h-3.5", isPinned && "fill-current")} />
        </button>
      )}

      {compact ? (
        <>
          {/* Icon */}
          <div className={cn(
            "relative z-10 p-3 rounded-xl transition-transform",
            !isLocked && "group-hover:scale-110",
            config.iconBg
          )}>
            <IconComponent className={cn("w-6 h-6", config.iconColor)} />
          </div>
          
          {/* Name */}
          <span className="relative z-10 text-sm font-semibold text-center leading-tight line-clamp-2 text-foreground">
            {name}
          </span>
          
          {/* Tier indicator dot */}
          <div className={cn(
            "absolute top-2 right-2 w-2 h-2 rounded-full",
            tier === "basic" && "bg-primary",
            tier === "smart" && "bg-accent",
            tier === "multi-step" && "bg-purple-500"
          )} />
        </>
      ) : (
        <>
          <div className="relative z-10 flex items-start justify-between w-full">
            <div className={cn(
              "p-2.5 rounded-lg transition-transform",
              !isLocked && "group-hover:scale-110",
              config.iconBg
            )}>
              <IconComponent className={cn("w-5 h-5", config.iconColor)} />
            </div>
            <span className={cn(
              "text-[10px] font-medium px-2 py-0.5 rounded-full",
              tier === "basic" && "bg-primary/15 text-primary",
              tier === "smart" && "bg-accent/15 text-accent",
              tier === "multi-step" && "bg-purple-500/15 text-purple-500"
            )}>
              {config.label}
            </span>
          </div>

          <div className="relative z-10 space-y-1">
            <h3 className="font-semibold text-foreground">
              {name}
            </h3>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {description}
            </p>
          </div>
        </>
      )}
    </motion.button>
  );

  // Wrap with tooltip when locked
  if (isLocked && lockedReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {cardContent}
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[200px] text-center">
          <p>{lockedReason}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return cardContent;
}
