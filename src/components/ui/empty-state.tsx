import { motion } from "framer-motion";
import { LucideIcon, Sparkles } from "lucide-react";
import { Button } from "./button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  variant?: "default" | "media" | "calendar" | "content" | "results" | "activity";
  compact?: boolean;
}

export function EmptyState({ icon: Icon, title, description, action, variant = "default", compact = false }: EmptyStateProps) {
  const getGradient = () => {
    switch (variant) {
      case "media":
        return "from-accent/30 to-orange-500/20";
      case "calendar":
        return "from-emerald-500/30 to-teal-500/20";
      case "content":
        return "from-primary/30 to-blue-500/20";
      case "results":
        return "from-success/30 to-emerald-500/20";
      case "activity":
        return "from-violet-500/30 to-purple-500/20";
      default:
        return "from-primary/30 to-accent/20";
    }
  };

  const getIconBg = () => {
    switch (variant) {
      case "media":
        return "bg-gradient-to-br from-accent/20 to-orange-500/10 text-accent";
      case "calendar":
        return "bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-emerald-500";
      case "content":
        return "bg-gradient-to-br from-primary/20 to-blue-500/10 text-primary";
      case "results":
        return "bg-gradient-to-br from-success/20 to-emerald-500/10 text-success";
      case "activity":
        return "bg-gradient-to-br from-violet-500/20 to-purple-500/10 text-violet-500";
      default:
        return "bg-gradient-to-br from-primary/20 to-accent/10 text-primary";
    }
  };

  const getAccentColor = () => {
    switch (variant) {
      case "media": return "bg-accent/60";
      case "calendar": return "bg-emerald-500/60";
      case "content": return "bg-primary/60";
      case "results": return "bg-success/60";
      case "activity": return "bg-violet-500/60";
      default: return "bg-primary/60";
    }
  };

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-center justify-center py-8 px-4"
      >
        <div className="relative mb-4">
          <div className={`absolute inset-0 bg-gradient-to-br ${getGradient()} rounded-full blur-xl scale-150 opacity-40`} />
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className={`relative p-4 rounded-xl ${getIconBg()}`}
          >
            <Icon className="w-8 h-8" strokeWidth={1.5} />
          </motion.div>
        </div>
        <h3 className="text-sm font-medium text-foreground mb-1 text-center">{title}</h3>
        <p className="text-xs text-muted-foreground text-center max-w-[200px] mb-4">{description}</p>
        {action && (
          <Button size="sm" onClick={action.onClick} variant="outline" className="text-xs">
            {action.label}
          </Button>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center py-12 px-4"
    >
      {/* Decorative background */}
      <div className="relative mb-6">
        <div className={`absolute inset-0 bg-gradient-to-br ${getGradient()} rounded-full blur-3xl scale-[2] opacity-40`} />
        <motion.div
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, delay: 0.1, type: "spring" }}
          className={`relative p-6 rounded-2xl ${getIconBg()} shadow-lg`}
        >
          <Icon className="w-12 h-12" strokeWidth={1.5} />
        </motion.div>
        
        {/* Floating dots decoration */}
        <motion.div
          animate={{ y: [-5, 5, -5], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute -top-2 -right-2 w-3 h-3 rounded-full ${getAccentColor()}`}
        />
        <motion.div
          animate={{ y: [5, -5, 5], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute -bottom-1 -left-3 w-2 h-2 rounded-full ${getAccentColor()}`}
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute top-1/2 -right-4 w-1.5 h-1.5 rounded-full ${getAccentColor()}`}
        />
      </div>

      <motion.h3
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-xl font-semibold text-foreground mb-2 text-center"
      >
        {title}
      </motion.h3>
      
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-muted-foreground text-center max-w-sm mb-6 leading-relaxed"
      >
        {description}
      </motion.p>

      {action && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Button onClick={action.onClick} className="shadow-glow gap-2">
            <Sparkles className="w-4 h-4" />
            {action.label}
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
