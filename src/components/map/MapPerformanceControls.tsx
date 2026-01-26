import { FileText, Heart, Users, Trophy, Sparkles, Info, Clock, Calendar, Database } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { BenchmarkPeriod } from "@/hooks/use-benchmarks-mode";
import type { GeoLevel, MapLayer } from "@/hooks/use-map-performance-data";

interface MapPerformanceControlsProps {
  periodDays: BenchmarkPeriod;
  onPeriodChange: (period: BenchmarkPeriod) => void;
  geoLevel: GeoLevel;
  onGeoLevelChange: (level: GeoLevel) => void;
  layer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
  showOpportunities: boolean;
  onShowOpportunitiesChange: (show: boolean) => void;
  isMockMode?: boolean;
  lastUpdated?: string; // ISO date string for real mode
}

const PERIOD_OPTIONS: { value: BenchmarkPeriod; label: string }[] = [
  { value: 7, label: "7d" },
  { value: 30, label: "30d" },
  { value: 90, label: "90d" },
];

const GEO_LEVEL_OPTIONS: { value: GeoLevel; label: string }[] = [
  { value: "zipcode", label: "Zip" },
  { value: "city", label: "City" },
  { value: "state", label: "State" },
];

// Layer options with tooltips for clarity
const LAYER_OPTIONS: { 
  value: MapLayer; 
  label: string; 
  icon: React.ReactNode;
  tooltip: string;
}[] = [
  { 
    value: "posting_density", 
    label: "Posts", 
    icon: <FileText className="w-3.5 h-3.5" />,
    tooltip: "Total posts created in each area during the selected period"
  },
  { 
    value: "engagement_intensity", 
    label: "Engagement", 
    icon: <Heart className="w-3.5 h-3.5" />,
    tooltip: "Engagement rate = (likes + comments + shares) / views"
  },
  { 
    value: "active_creators", 
    label: "Creators", 
    icon: <Users className="w-3.5 h-3.5" />,
    tooltip: "Number of agents actively posting content"
  },
  { 
    value: "your_rank", 
    label: "Your Rank", 
    icon: <Trophy className="w-3.5 h-3.5" />,
    tooltip: "Your percentile compared to other creators in the area"
  },
];

export function MapPerformanceControls({
  periodDays,
  onPeriodChange,
  geoLevel,
  onGeoLevelChange,
  layer,
  onLayerChange,
  showOpportunities,
  onShowOpportunitiesChange,
  isMockMode = true,
  lastUpdated,
}: MapPerformanceControlsProps) {
  // Get current layer tooltip
  const currentLayerTooltip = LAYER_OPTIONS.find(l => l.value === layer)?.tooltip || "";
  
  // Format the last updated date
  const formatLastUpdated = (isoDate?: string) => {
    if (!isoDate) return null;
    try {
      const date = new Date(isoDate);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
    } catch {
      return null;
    }
  };
  
  const formattedLastUpdated = formatLastUpdated(lastUpdated);
  return (
    <div className="space-y-3">
      {/* Main Controls Row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Time Range */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Period:</span>
          <div className="flex bg-secondary rounded-lg p-0.5">
            {PERIOD_OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant={periodDays === option.value ? "default" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => onPeriodChange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Geo Level */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-medium">Level:</span>
          <div className="flex bg-secondary rounded-lg p-0.5">
            {GEO_LEVEL_OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant={geoLevel === option.value ? "default" : "ghost"}
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => onGeoLevelChange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
        
        {/* Opportunity Toggle */}
        <div className="flex items-center gap-2 ml-auto">
          <Switch
            id="opportunities"
            checked={showOpportunities}
            onCheckedChange={onShowOpportunitiesChange}
            className="scale-90"
          />
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Label htmlFor="opportunities" className="text-xs font-medium flex items-center gap-1 cursor-pointer">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
                  Opportunities
                </Label>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-[200px] text-xs">
                <p><strong>Opportunity Zone:</strong> Low posts + high engagement = room to grow</p>
                <p className="mt-1"><strong>Oversaturated:</strong> High posts + low engagement = tough competition</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      
      {/* Layer Selector Tabs with Tooltips */}
      <div className="space-y-1.5">
        <Tabs value={layer} onValueChange={(v) => onLayerChange(v as MapLayer)}>
          <TabsList className="grid w-full grid-cols-4 h-9">
            {LAYER_OPTIONS.map((option) => (
              <TooltipProvider key={option.value} delayDuration={300}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <TabsTrigger
                      value={option.value}
                      className="text-xs gap-1.5 px-2"
                    >
                      {option.icon}
                      <span className="hidden sm:inline">{option.label}</span>
                    </TabsTrigger>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-[180px] text-xs">
                    {option.tooltip}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </TabsList>
        </Tabs>
        
        {/* Current Layer Info */}
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Info className="w-3 h-3" />
          <span>{currentLayerTooltip}</span>
        </div>
      </div>
      
      {/* Data Freshness Bar - Time window, Mode, Last Updated */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/50">
        {/* Time Window */}
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>Last {periodDays} days</span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Last Updated (real mode only) */}
          {!isMockMode && formattedLastUpdated && (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground cursor-help">
                    <Clock className="w-3 h-3" />
                    <span>Updated: {formattedLastUpdated}</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  Data last synchronized from all creators
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          
          {/* Data Mode Badge */}
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                {isMockMode ? (
                  <Badge variant="outline" className="text-[10px] bg-amber-500/10 border-amber-500/30 text-amber-600 cursor-help">
                    <Database className="w-2.5 h-2.5 mr-1" />
                    Simulated
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] bg-green-500/10 border-green-500/30 text-green-600 cursor-help">
                    <Database className="w-2.5 h-2.5 mr-1" />
                    Live
                  </Badge>
                )}
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs max-w-[200px]">
                {isMockMode 
                  ? "Showing simulated data for demo. Real data coming soon as more agents join."
                  : "Live aggregated data from all creators in the platform."}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  );
}
