import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Film, 
  HardDrive, 
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { useConfidenceMetrics } from '@/hooks/use-confidence-metrics';
import { cn } from '@/lib/utils';

const calmEasing = [0.16, 1, 0.3, 1] as const;

interface ConfidenceMetersProps {
  hasMounted?: boolean;
}

function MeterBar({ 
  percentage, 
  colorClass = 'bg-primary',
}: { 
  percentage: number; 
  colorClass?: string;
}) {
  return (
    <div className="w-full h-1.5 bg-muted/50 rounded-full overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(percentage, 100)}%` }}
        transition={{ duration: 0.8, ease: calmEasing }}
        className={cn('h-full rounded-full', colorClass)}
      />
    </div>
  );
}

function TrendIndicator({ trend, change }: { trend: 'up' | 'down' | 'stable'; change: number }) {
  if (trend === 'up') {
    return (
      <span className="flex items-center gap-0.5 text-success text-xs font-medium">
        <TrendingUp className="w-3 h-3" />
        +{change}%
      </span>
    );
  }
  if (trend === 'down') {
    return (
      <span className="flex items-center gap-0.5 text-destructive text-xs font-medium">
        <TrendingDown className="w-3 h-3" />
        {change}%
      </span>
    );
  }
  return (
    <span className="flex items-center gap-0.5 text-muted-foreground text-xs">
      <Minus className="w-3 h-3" />
      stable
    </span>
  );
}

export function ConfidenceMeters({ hasMounted = false }: ConfidenceMetersProps) {
  const { metrics, loading } = useConfidenceMetrics();

  if (loading) {
    return (
      <div className="grid grid-cols-3 gap-2 md:gap-2.5 lg:gap-3">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="border-border/40">
            <CardContent className="p-3 md:p-3.5 lg:p-4">
              <Skeleton className="h-4 w-16 mb-2" />
              <Skeleton className="h-6 w-10 mb-2" />
              <Skeleton className="h-1.5 w-full rounded-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!metrics) return null;

  const getMeterColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-destructive';
    if (percentage >= 70) return 'bg-warning';
    return 'bg-primary';
  };

  return (
    <motion.div
      initial={hasMounted ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.6, ease: calmEasing }}
      className="grid grid-cols-3 gap-2 md:gap-2.5 lg:gap-3"
    >
      {/* MP4 Exports Today */}
      <motion.div 
        whileHover={{ y: -2 }}
        className="h-full"
      >
        <Card className="border-border/40 hover:border-border transition-colors h-full">
          <CardContent className="p-3 md:p-3.5 lg:p-4">
            <div className="flex items-center gap-1.5 text-muted-foreground/70 mb-1">
              <Film className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0" />
              <span className="text-[10px] md:text-[11px] lg:text-xs font-medium truncate">Exports Today</span>
            </div>
            <div className="flex items-baseline gap-1 mb-1.5 md:mb-2">
              <span className="text-lg md:text-lg lg:text-xl font-bold text-foreground">
                {metrics.mp4Exports.used}
              </span>
              <span className="text-[10px] md:text-[11px] lg:text-xs text-muted-foreground">
                / {metrics.mp4Exports.limit}
              </span>
            </div>
            <MeterBar 
              percentage={metrics.mp4Exports.percentage} 
              colorClass={getMeterColor(metrics.mp4Exports.percentage)}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Storage Used */}
      <motion.div 
        whileHover={{ y: -2 }}
        className="h-full"
      >
        <Card className="border-border/40 hover:border-border transition-colors h-full">
          <CardContent className="p-3 md:p-3.5 lg:p-4">
            <div className="flex items-center gap-1.5 text-muted-foreground/70 mb-1">
              <HardDrive className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0" />
              <span className="text-[10px] md:text-[11px] lg:text-xs font-medium truncate">Storage</span>
            </div>
            <div className="flex items-baseline gap-1 mb-1.5 md:mb-2">
              <span className="text-lg md:text-lg lg:text-xl font-bold text-foreground">
                {metrics.storageUsed.usedMB < 1000 
                  ? `${metrics.storageUsed.usedMB}MB`
                  : `${(metrics.storageUsed.usedMB / 1000).toFixed(1)}GB`
                }
              </span>
              <span className="text-[10px] md:text-[11px] lg:text-xs text-muted-foreground hidden sm:inline">
                / {metrics.storageUsed.limitMB >= 1000 
                  ? `${metrics.storageUsed.limitMB / 1000}GB`
                  : `${metrics.storageUsed.limitMB}MB`
                }
              </span>
            </div>
            <MeterBar 
              percentage={metrics.storageUsed.percentage}
              colorClass={getMeterColor(metrics.storageUsed.percentage)}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Monthly Leads */}
      <motion.div 
        whileHover={{ y: -2 }}
        className="h-full"
      >
        <Card className="border-border/40 hover:border-border transition-colors h-full">
          <CardContent className="p-3 md:p-3.5 lg:p-4">
            <div className="flex items-center gap-1.5 text-muted-foreground/70 mb-1">
              <Users className="w-3.5 h-3.5 md:w-4 md:h-4 flex-shrink-0" />
              <span className="text-[10px] md:text-[11px] lg:text-xs font-medium truncate">Leads</span>
            </div>
            <div className="flex items-baseline gap-1.5 md:gap-2 mb-1.5 md:mb-2">
              <span className="text-lg md:text-lg lg:text-xl font-bold text-foreground">
                {metrics.monthlyLeads.count}
              </span>
              <TrendIndicator 
                trend={metrics.monthlyLeads.trend} 
                change={metrics.monthlyLeads.percentageChange} 
              />
            </div>
            <div className="text-[10px] md:text-[11px] text-muted-foreground">
              this month
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
