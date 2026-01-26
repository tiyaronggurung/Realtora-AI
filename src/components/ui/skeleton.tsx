import { cn } from "@/lib/utils"
import { motion } from "framer-motion"

const calmEasing = [0.16, 1, 0.3, 1] as const;

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl bg-muted/40 relative overflow-hidden",
        "after:absolute after:inset-0 after:-translate-x-full",
        "after:bg-gradient-to-r after:from-transparent after:via-muted-foreground/5 after:to-transparent",
        "after:animate-[shimmer_2s_ease-in-out_infinite]",
        className
      )}
      {...props}
    />
  )
}

// Animated skeleton with smooth fade-in
function SkeletonAnimated({
  className,
  delay = 0,
}: { className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay, ease: calmEasing }}
      className={cn(
        "rounded-xl bg-muted/40 relative overflow-hidden",
        "after:absolute after:inset-0 after:-translate-x-full",
        "after:bg-gradient-to-r after:from-transparent after:via-muted-foreground/5 after:to-transparent",
        "after:animate-[shimmer_2.5s_ease-in-out_infinite]",
        className
      )}
    />
  )
}

// Premium card skeleton with luxury aesthetic
function SkeletonCard({ className, animated = true }: { className?: string; animated?: boolean }) {
  const content = (
    <div className={cn(
      "p-6 rounded-2xl bg-card/50 border border-border/30 backdrop-blur-sm",
      className
    )}>
      <div className="flex items-start justify-between mb-4">
        <Skeleton className="w-11 h-11 rounded-xl" />
        <Skeleton className="w-14 h-6 rounded-full" />
      </div>
      <Skeleton className="h-9 w-24 mb-3 rounded-lg" />
      <Skeleton className="h-4 w-20 rounded-lg" />
    </div>
  );

  if (!animated) return content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: calmEasing }}
    >
      {content}
    </motion.div>
  );
}

// Content row skeleton for lists
function SkeletonContent({ className, animated = true }: { className?: string; animated?: boolean }) {
  const content = (
    <div className={cn(
      "flex items-center gap-4 p-5 rounded-2xl bg-muted/20 border border-border/20",
      className
    )}>
      <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <Skeleton className="h-5 w-3/4 mb-2.5 rounded-lg" />
        <Skeleton className="h-4 w-1/2 rounded-lg" />
      </div>
      <Skeleton className="h-7 w-18 rounded-full flex-shrink-0" />
    </div>
  );

  if (!animated) return content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: calmEasing }}
    >
      {content}
    </motion.div>
  );
}

// Stats grid skeleton
function SkeletonStats({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-4 gap-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: i * 0.08, ease: calmEasing }}
        >
          <div className="p-5 rounded-2xl bg-card/50 border border-border/30">
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="w-10 h-10 rounded-xl" />
              <Skeleton className="w-12 h-5 rounded-full" />
            </div>
            <Skeleton className="h-8 w-20 mb-2 rounded-lg" />
            <Skeleton className="h-4 w-16 rounded-lg" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// Page header skeleton
function SkeletonHeader({ className }: { className?: string }) {
  return (
    <motion.div 
      className={cn("mb-8", className)}
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: calmEasing }}
    >
      <div className="flex items-center gap-4 mb-2">
        <Skeleton className="w-12 h-12 rounded-xl" />
        <div>
          <Skeleton className="h-8 w-48 mb-2 rounded-lg" />
          <Skeleton className="h-4 w-64 rounded-lg" />
        </div>
      </div>
    </motion.div>
  );
}

// Table/list skeleton
function SkeletonList({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: i * 0.06, ease: calmEasing }}
        >
          <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/15 border border-border/20">
            <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <Skeleton className="h-4 w-3/4 mb-2 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
            </div>
            <Skeleton className="h-8 w-20 rounded-lg flex-shrink-0" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// Form skeleton
function SkeletonForm({ fields = 3, className }: { fields?: number; className?: string }) {
  return (
    <motion.div 
      className={cn("space-y-6", className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: calmEasing }}
    >
      {Array.from({ length: fields }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 + i * 0.08, ease: calmEasing }}
          className="space-y-2"
        >
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </motion.div>
      ))}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 + fields * 0.08, ease: calmEasing }}
      >
        <Skeleton className="h-12 w-full rounded-full" />
      </motion.div>
    </motion.div>
  );
}

// Media grid skeleton
function SkeletonMediaGrid({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-3 gap-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: i * 0.05, ease: calmEasing }}
        >
          <Skeleton className="aspect-square rounded-2xl" />
        </motion.div>
      ))}
    </div>
  );
}

// Dashboard page skeleton - complete page loading state
function SkeletonDashboard({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      <SkeletonHeader />
      <SkeletonStats count={4} />
      <div className="grid md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: calmEasing }}
        >
          <div className="p-6 rounded-2xl bg-card/50 border border-border/30">
            <Skeleton className="h-6 w-32 mb-4 rounded-lg" />
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/15">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-1.5 rounded" />
                    <Skeleton className="h-3 w-1/2 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5, ease: calmEasing }}
        >
          <div className="p-6 rounded-2xl bg-card/50 border border-border/30">
            <Skeleton className="h-6 w-28 mb-4 rounded-lg" />
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/15">
                  <Skeleton className="w-8 h-8 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-2/3 mb-1.5 rounded" />
                    <Skeleton className="h-3 w-1/3 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// Full page loading overlay with calm animation
function SkeletonPageLoader({ message = "Loading..." }: { message?: string }) {
  return (
    <motion.div 
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: calmEasing }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: calmEasing }}
        className="flex flex-col items-center"
      >
        <div className="relative mb-6">
          <motion.div
            className="w-12 h-12 rounded-full border-2 border-primary/20"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: calmEasing }}
          />
          <motion.div
            className="absolute inset-0 w-12 h-12 rounded-full border-2 border-t-primary border-r-transparent border-b-transparent border-l-transparent"
            animate={{ rotate: 360 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          />
        </div>
        <motion.p
          className="text-sm text-muted-foreground/70 tracking-wide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3, ease: calmEasing }}
        >
          {message}
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

// Inline loading spinner with calm aesthetic
function SkeletonSpinner({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
  };

  return (
    <motion.div
      className={cn("relative", sizeClasses[size], className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: calmEasing }}
    >
      <motion.div
        className={cn("absolute inset-0 rounded-full border-2 border-primary/20", sizeClasses[size])}
      />
      <motion.div
        className={cn(
          "absolute inset-0 rounded-full border-2 border-t-primary border-r-transparent border-b-transparent border-l-transparent",
          sizeClasses[size]
        )}
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

export { 
  Skeleton, 
  SkeletonAnimated,
  SkeletonCard, 
  SkeletonContent,
  SkeletonStats,
  SkeletonHeader,
  SkeletonList,
  SkeletonForm,
  SkeletonMediaGrid,
  SkeletonDashboard,
  SkeletonPageLoader,
  SkeletonSpinner,
}
