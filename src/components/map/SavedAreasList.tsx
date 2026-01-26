import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Trash2,
  ChevronRight,
  Zap,
  Bell,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useNeighborhoods, Neighborhood } from '@/hooks/use-neighborhoods';
import { useNavigate } from 'react-router-dom';

interface SavedAreaStats {
  postsChange: number; // percentage change vs last period
  engagementChange: number;
  isOpportunity: boolean;
  isOversaturated: boolean;
  lastUpdated: string;
}

// Generate stable mock stats for saved areas
function getMockAreaStats(areaId: string): SavedAreaStats {
  const seed = areaId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const random = (offset: number) => ((seed + offset) % 100) / 100;
  
  const postsChange = (random(1) - 0.5) * 40; // -20% to +20%
  const engagementChange = (random(2) - 0.5) * 60; // -30% to +30%
  const isOpportunity = random(3) > 0.7 && postsChange < 5 && engagementChange > 10;
  const isOversaturated = random(4) > 0.8 && postsChange > 15 && engagementChange < 0;
  
  return {
    postsChange: Math.round(postsChange * 10) / 10,
    engagementChange: Math.round(engagementChange * 10) / 10,
    isOpportunity,
    isOversaturated,
    lastUpdated: new Date(Date.now() - (seed % 48) * 60 * 60 * 1000).toISOString(),
  };
}

interface SavedAreasListProps {
  onAreaClick?: (area: Neighborhood) => void;
  onGenerateContent?: (area: Neighborhood, insight: string) => void;
  className?: string;
}

export function SavedAreasList({ 
  onAreaClick, 
  onGenerateContent,
  className = '' 
}: SavedAreasListProps) {
  const { neighborhoods, isLoading, removeNeighborhood } = useNeighborhoods();
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Compute stats for each area
  const areasWithStats = useMemo(() => {
    return neighborhoods
      .filter(n => n.isCustom) // Only show user-saved areas
      .map(area => ({
        ...area,
        stats: getMockAreaStats(area.id),
      }));
  }, [neighborhoods]);

  // Sort by opportunity status, then by engagement change
  const sortedAreas = useMemo(() => {
    return [...areasWithStats].sort((a, b) => {
      if (a.stats.isOpportunity && !b.stats.isOpportunity) return -1;
      if (!a.stats.isOpportunity && b.stats.isOpportunity) return 1;
      return b.stats.engagementChange - a.stats.engagementChange;
    });
  }, [areasWithStats]);

  const handleGenerateClick = (area: Neighborhood & { stats: SavedAreaStats }) => {
    const insight = area.stats.isOpportunity 
      ? `Opportunity zone with ${area.stats.engagementChange.toFixed(1)}% engagement growth`
      : area.stats.engagementChange > 0
        ? `Trending area with positive engagement`
        : `Established market with steady activity`;
    
    if (onGenerateContent) {
      onGenerateContent(area, insight);
    } else {
      navigate('/dashboard/create', { 
        state: { 
          prefillLocation: `${area.name} ${area.zip}`,
          prefillInsight: insight,
        } 
      });
    }
  };

  if (isLoading) {
    return (
      <div className={`p-4 text-center text-muted-foreground ${className}`}>
        Loading saved areas...
      </div>
    );
  }

  if (sortedAreas.length === 0) {
    return (
      <div className={`p-4 text-center space-y-2 ${className}`}>
        <MapPin className="w-8 h-8 mx-auto text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">No saved areas yet</p>
        <p className="text-xs text-muted-foreground/70">
          Click "Save this area" on the map to track locations
        </p>
      </div>
    );
  }

  const opportunityCount = sortedAreas.filter(a => a.stats.isOpportunity).length;

  return (
    <div className={className}>
      {/* Header */}
      <div className="px-3 py-2 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Saved Areas</span>
          <Badge variant="secondary" className="text-[10px]">
            {sortedAreas.length}
          </Badge>
        </div>
        {opportunityCount > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] gap-1">
                  <Bell className="w-2.5 h-2.5" />
                  {opportunityCount} opportunity
                </Badge>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">{opportunityCount} of your saved areas are opportunity zones</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>

      {/* List */}
      <ScrollArea className="h-[300px]">
        <div className="p-2 space-y-1">
          <AnimatePresence mode="popLayout">
            {sortedAreas.map((area) => {
              const isExpanded = expandedId === area.id;
              const TrendIcon = area.stats.engagementChange > 0 
                ? TrendingUp 
                : area.stats.engagementChange < 0 
                  ? TrendingDown 
                  : Minus;
              const trendColor = area.stats.engagementChange > 0 
                ? 'text-green-500' 
                : area.stats.engagementChange < 0 
                  ? 'text-red-500' 
                  : 'text-muted-foreground';

              return (
                <motion.div
                  key={area.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`rounded-lg border transition-colors ${
                    area.stats.isOpportunity 
                      ? 'bg-emerald-500/5 border-emerald-500/30' 
                      : area.stats.isOversaturated
                        ? 'bg-orange-500/5 border-orange-500/30'
                        : 'bg-card hover:bg-muted/50'
                  }`}
                >
                  {/* Main row */}
                  <button
                    onClick={() => {
                      setExpandedId(isExpanded ? null : area.id);
                      onAreaClick?.(area);
                    }}
                    className="w-full p-2.5 flex items-center gap-2 text-left"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-sm truncate">{area.name}</span>
                        {area.stats.isOpportunity && (
                          <Sparkles className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                        )}
                        {area.stats.isOversaturated && (
                          <Zap className="w-3 h-3 text-orange-500 flex-shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-muted-foreground">{area.zip}</span>
                        <span className="text-[10px] text-muted-foreground">•</span>
                        <div className={`flex items-center gap-0.5 text-[10px] ${trendColor}`}>
                          <TrendIcon className="w-2.5 h-2.5" />
                          <span>{Math.abs(area.stats.engagementChange).toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${
                      isExpanded ? 'rotate-90' : ''
                    }`} />
                  </button>

                  {/* Expanded content */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-2.5 pb-2.5 space-y-2">
                          {/* Stats */}
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <div className="p-1.5 rounded bg-muted/50">
                              <span className="text-muted-foreground">Posts</span>
                              <span className={`ml-1 font-medium ${
                                area.stats.postsChange > 0 ? 'text-green-500' : 'text-red-500'
                              }`}>
                                {area.stats.postsChange > 0 ? '+' : ''}{area.stats.postsChange}%
                              </span>
                            </div>
                            <div className="p-1.5 rounded bg-muted/50">
                              <span className="text-muted-foreground">Engagement</span>
                              <span className={`ml-1 font-medium ${
                                area.stats.engagementChange > 0 ? 'text-green-500' : 'text-red-500'
                              }`}>
                                {area.stats.engagementChange > 0 ? '+' : ''}{area.stats.engagementChange}%
                              </span>
                            </div>
                          </div>

                          {/* Badges */}
                          {(area.stats.isOpportunity || area.stats.isOversaturated) && (
                            <div className="flex gap-1">
                              {area.stats.isOpportunity && (
                                <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[9px]">
                                  Opportunity Zone
                                </Badge>
                              )}
                              {area.stats.isOversaturated && (
                                <Badge className="bg-orange-500/20 text-orange-600 dark:text-orange-400 text-[9px]">
                                  Oversaturated
                                </Badge>
                              )}
                            </div>
                          )}

                          {/* Actions */}
                          <div className="flex gap-1.5">
                            <Button
                              size="sm"
                              variant="default"
                              className="flex-1 h-7 text-xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleGenerateClick(area);
                              }}
                            >
                              <Sparkles className="w-3 h-3 mr-1" />
                              Generate content
                            </Button>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      removeNeighborhood(area.id);
                                    }}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Remove from saved</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </ScrollArea>
    </div>
  );
}
