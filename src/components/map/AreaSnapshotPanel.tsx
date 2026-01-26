import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  X, 
  MapPin, 
  FileText, 
  Users, 
  Eye, 
  TrendingUp, 
  Sparkles, 
  AlertTriangle,
  Trophy,
  Info,
  Wand2,
  BookmarkPlus,
  AlertCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useNeighborhoods } from "@/hooks/use-neighborhoods";
import { useBenchmarksMode, BENCHMARK_CONFIG } from "@/hooks/use-benchmarks-mode";
import { useMapAnalytics } from "@/hooks/use-map-analytics";
import type { AreaMapStat, UserOverlay, GeoLevel } from "@/hooks/use-map-performance-data";
import { classifyOpportunityZone } from "@/hooks/use-map-performance-data";
import { toast } from "@/hooks/use-toast";

interface AreaSnapshotPanelProps {
  area: AreaMapStat | null;
  userOverlay?: UserOverlay;
  allAreas: AreaMapStat[];
  periodDays: number;
  onClose: () => void;
  showOpportunities: boolean;
}

const LEVEL_LABELS: Record<GeoLevel, string> = {
  zipcode: "ZIP Code",
  city: "City",
  state: "State",
};

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

function formatPercentage(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

export function AreaSnapshotPanel({ 
  area, 
  userOverlay, 
  allAreas,
  periodDays, 
  onClose,
  showOpportunities 
}: AreaSnapshotPanelProps) {
  const navigate = useNavigate();
  const { addQuickArea } = useNeighborhoods();
  const { isMockMode } = useBenchmarksMode();
  const { trackGenerateClicked, trackSaveAreaClicked } = useMapAnalytics();
  
  if (!area) return null;
  
  const opportunityType = classifyOpportunityZone(area, allAreas);
  const avgEngagement = allAreas.length > 0 
    ? allAreas.reduce((sum, a) => sum + a.avg_engagement_rate, 0) / allAreas.length 
    : 0;
  const isAboveAvg = area.avg_engagement_rate > avgEngagement;
  
  // Check if this is the user's area
  const isUserArea = userOverlay && userOverlay.area_key === area.area_key;
  
  // Check sample size threshold for showing rank
  const sampleSize = area.sample_size || 0;
  const minSampleSize = BENCHMARK_CONFIG.MIN_SAMPLE_SIZE;
  const hasEnoughSamples = sampleSize >= minSampleSize;
  
  // Only show opportunity zones if sample size meets threshold
  const canShowOpportunities = showOpportunities && hasEnoughSamples;
  
  // Handle "Generate content for this area" CTA
  const handleGenerateContent = () => {
    // Build insight string based on opportunity type
    let insight = "";
    if (opportunityType === "opportunity") {
      insight = "high engagement, low competition";
    } else if (opportunityType === "oversaturated") {
      insight = "competitive area, unique content recommended";
    } else {
      insight = `${formatPercentage(area.avg_engagement_rate)} avg engagement`;
    }
    
    // Track analytics
    trackGenerateClicked(area, insight, 'market_map');
    
    // Navigate to create content with pre-filled location context
    navigate("/dashboard/create", {
      state: {
        prefillLocation: area.area_label,
        prefillInsight: insight,
        source: "performance_map"
      }
    });
    
    toast({
      title: "Ready to create",
      description: `Creating content for ${area.area_label}`,
    });
  };
  
  // Handle "Save this area" CTA
  const handleSaveArea = async () => {
    // Extract zip from area_key if zipcode level, otherwise use placeholder
    const zip = area.level === "zipcode" ? area.area_key : "00000";
    const name = area.area_label;
    
    // Track analytics
    trackSaveAreaClicked(area, opportunityType === "opportunity", 'market_map');
    
    try {
      await addQuickArea(name, zip);
      toast({
        title: "Area saved!",
        description: `${name} added to your neighborhoods`,
      });
    } catch (error) {
      toast({
        title: "Couldn't save area",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className="absolute top-3 right-3 z-[1001] w-80"
      >
        <Card className="shadow-xl border-border/50 bg-card/95 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 flex-1 min-w-0">
                <div className="p-2 bg-accent/10 rounded-lg shrink-0">
                  <MapPin className="w-4 h-4 text-accent" />
                </div>
                <div className="min-w-0">
                  <CardTitle className="text-base truncate">{area.area_label}</CardTitle>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge variant="secondary" className="text-[10px]">
                      {LEVEL_LABELS[area.level]}
                    </Badge>
                    {canShowOpportunities && opportunityType === "opportunity" && (
                      <Badge className="text-[10px] bg-green-500/20 text-green-600 border-green-500/30">
                        <Sparkles className="w-2.5 h-2.5 mr-1" />
                        Opportunity
                      </Badge>
                    )}
                    {canShowOpportunities && opportunityType === "oversaturated" && (
                      <Badge className="text-[10px] bg-orange-500/20 text-orange-600 border-orange-500/30">
                        <AlertTriangle className="w-2.5 h-2.5 mr-1" />
                        Saturated
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-4">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-secondary/50 rounded-lg p-3 cursor-help">
                      <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                        <FileText className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium">Posts ({periodDays}d)</span>
                      </div>
                      <div className="text-lg font-bold">{formatNumber(area.posts_count)}</div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs max-w-[180px]">
                    Total posts created by all creators in this area over the last {periodDays} days
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-secondary/50 rounded-lg p-3 cursor-help">
                      <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                        <Users className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium">Creators</span>
                      </div>
                      <div className="text-lg font-bold">{area.active_users}</div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs max-w-[180px]">
                    Number of agents actively posting content in this area
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-secondary/50 rounded-lg p-3 cursor-help">
                      <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium">Avg Views</span>
                      </div>
                      <div className="text-lg font-bold">{formatNumber(area.avg_views)}</div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs max-w-[180px]">
                    Average views per post in this area
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="bg-secondary/50 rounded-lg p-3 cursor-help">
                      <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium">Engagement</span>
                      </div>
                      <div className="text-lg font-bold">{formatPercentage(area.avg_engagement_rate)}</div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="text-xs max-w-[200px]">
                    Engagement rate = (likes + comments + shares) / views
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            {/* Benchmark Badge */}
            <div className="flex items-center justify-between bg-secondary/30 rounded-lg p-3">
              <span className="text-xs text-muted-foreground">vs. Area Average</span>
              <Badge 
                variant={isAboveAvg ? "default" : "secondary"}
                className={isAboveAvg ? "bg-green-500/20 text-green-600 border-green-500/30" : ""}
              >
                {isAboveAvg ? "Above Avg" : "Below Avg"}
              </Badge>
            </div>
            
            {/* User Rank (if applicable and has enough samples) */}
            {isUserArea && userOverlay && (
              <div className="bg-accent/10 border border-accent/30 rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-accent" />
                  <span className="text-sm font-medium">Your Rank</span>
                </div>
                {hasEnoughSamples ? (
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-accent">Top {100 - userOverlay.percentile}%</span>
                    <Progress value={userOverlay.percentile} className="w-24 h-2" />
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>N/A — not enough data yet</span>
                  </div>
                )}
              </div>
            )}
            
            {/* Opportunity Analysis */}
            {canShowOpportunities && opportunityType !== "normal" && (
              <div className={`rounded-lg p-3 text-xs ${
                opportunityType === "opportunity" 
                  ? "bg-green-500/10 border border-green-500/20" 
                  : "bg-orange-500/10 border border-orange-500/20"
              }`}>
                {opportunityType === "opportunity" ? (
                  <p className="text-green-700 dark:text-green-400">
                    <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                    <strong>Low competition, high engagement!</strong> Great opportunity to establish presence.
                  </p>
                ) : (
                  <p className="text-orange-700 dark:text-orange-400">
                    <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                    <strong>High competition, lower engagement.</strong> Stand out with unique content.
                  </p>
                )}
              </div>
            )}
            
            {/* Real-mode zero data warning */}
            {!isMockMode && !hasEnoughSamples && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3 text-xs">
                <p className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Not enough anonymized data yet for detailed insights
                </p>
              </div>
            )}
            
            {/* ACTION CTAs */}
            <div className="flex flex-col gap-2 pt-1">
              <Button
                size="sm"
                className="w-full gap-2"
                onClick={handleGenerateContent}
              >
                <Wand2 className="w-4 h-4" />
                Generate content for this area
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-2"
                onClick={handleSaveArea}
              >
                <BookmarkPlus className="w-4 h-4" />
                Save this area
              </Button>
            </div>
            
            {/* Footer Note */}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground cursor-help">
                    <Info className="w-3 h-3" />
                    <span>Data is anonymized and aggregated</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs max-w-[200px]">
                    Performance data is aggregated from all creators in this area. 
                    Individual data is never shared.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
