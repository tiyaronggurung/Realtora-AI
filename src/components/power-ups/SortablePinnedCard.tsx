import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon, Zap, PartyPopper, Home, DoorOpen, TrendingDown, BarChart3, MapPin, Lightbulb, BadgeDollarSign, Calendar, Rocket, Star, GripVertical, Lock, Crown } from "lucide-react";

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

const tierConfig = {
  basic: {
    gradient: "from-primary/20 to-primary/5",
    iconBg: "bg-primary/15",
    iconColor: "text-primary",
    ring: "ring-primary/20",
    glow: "group-hover:shadow-primary/20",
    dot: "bg-primary",
  },
  smart: {
    gradient: "from-accent/20 to-accent/5",
    iconBg: "bg-accent/15",
    iconColor: "text-accent",
    ring: "ring-accent/20",
    glow: "group-hover:shadow-accent/20",
    dot: "bg-accent",
  },
  "multi-step": {
    gradient: "from-purple-500/20 to-purple-500/5",
    iconBg: "bg-purple-500/15",
    iconColor: "text-purple-500",
    ring: "ring-purple-500/20",
    glow: "group-hover:shadow-purple-500/20",
    dot: "bg-purple-500",
  },
};

interface SortablePinnedCardProps {
  id: string;
  name: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  onClick: () => void;
  onUnpin: (id: string) => void;
  isLocked?: boolean;
}

export function SortablePinnedCard({ id, name, icon, tier, onClick, onUnpin, isLocked = false }: SortablePinnedCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const IconComponent = iconMap[icon] || Zap;
  const config = tierConfig[tier];

  const handleUnpin = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUnpin(id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex-shrink-0 touch-none",
        isDragging && "z-50"
      )}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ 
          opacity: isDragging ? 0.8 : (isLocked ? 0.6 : 1), 
          scale: isDragging ? 1.05 : 1,
        }}
        className={cn(
          "group relative flex flex-col items-center justify-center gap-2 p-4",
          "bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl",
          "transition-all duration-200 w-[140px] min-h-[120px]",
          isLocked 
            ? "cursor-pointer"
            : cn(
                "hover:border-transparent hover:ring-2",
                config.ring,
                "hover:shadow-xl",
                config.glow
              ),
          isDragging && "shadow-2xl ring-2 ring-primary/50"
        )}
      >
        {/* Gradient background on hover - only when not locked */}
        {!isLocked && (
          <div className={cn(
            "absolute inset-0 rounded-2xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity",
            config.gradient
          )} />
        )}

        {/* Locked overlay */}
        {isLocked && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-muted/50 to-muted/30 flex items-center justify-center z-20">
            <div className="p-2 rounded-full bg-muted/80">
              {tier === "multi-step" ? (
                <Crown className="w-4 h-4 text-purple-500" />
              ) : (
                <Lock className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
          </div>
        )}

        {/* Drag handle - hide when locked */}
        {!isLocked && (
          <div
            {...attributes}
            {...listeners}
            className={cn(
              "absolute top-2 left-2 z-20 p-1 rounded cursor-grab active:cursor-grabbing",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        )}

        {/* Unpin button - hide when locked */}
        {!isLocked && (
          <button
            onClick={handleUnpin}
            className="absolute top-2 right-2 z-20 p-1.5 rounded-full transition-all bg-yellow-500/20 text-yellow-500"
          >
            <Star className="w-3.5 h-3.5 fill-current" />
          </button>
        )}

        {/* Clickable content area */}
        <button
          onClick={onClick}
          className="relative z-10 flex flex-col items-center gap-2 w-full"
        >
          {/* Icon */}
          <div className={cn(
            "p-3 rounded-xl transition-transform",
            !isLocked && "group-hover:scale-110",
            config.iconBg
          )}>
            <IconComponent className={cn("w-6 h-6", config.iconColor)} />
          </div>

          {/* Name */}
          <span className="text-sm font-semibold text-center leading-tight line-clamp-2 text-foreground">
            {name}
          </span>
        </button>

        {/* Tier indicator dot */}
        <div className={cn(
          "absolute bottom-2 right-2 w-2 h-2 rounded-full",
          config.dot
        )} />
      </motion.div>
    </div>
  );
}
