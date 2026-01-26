import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Users, Sparkles, MapPin, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { AreaMapStat } from "@/hooks/use-map-performance-data";

interface TopAreasListProps {
  areas: AreaMapStat[];
  onAreaSelect: (area: AreaMapStat, listType: 'engagement' | 'creators' | 'opportunity') => void;
  selectedArea: AreaMapStat | null;
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

function formatPercentage(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

interface AreaItemProps {
  area: AreaMapStat;
  rank: number;
  metric: "engagement" | "creators" | "opportunity";
  isSelected: boolean;
  onClick: () => void;
}

function AreaItem({ area, rank, metric, isSelected, onClick }: AreaItemProps) {
  const getMetricDisplay = () => {
    switch (metric) {
      case "engagement":
        return formatPercentage(area.avg_engagement_rate);
      case "creators":
        return area.active_users.toString();
      case "opportunity":
        return area.is_opportunity ? "High potential" : "Good";
    }
  };

  const getBadgeColor = () => {
    if (metric === "opportunity" && area.is_opportunity) {
      return "bg-green-500/20 text-green-600 border-green-500/30";
    }
    return "";
  };

  return (
    <motion.button
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05 }}
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-2.5 rounded-lg transition-all text-left group ${
        isSelected 
          ? "bg-accent text-accent-foreground" 
          : "hover:bg-secondary/70"
      }`}
    >
      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
        rank <= 3 
          ? "bg-accent/20 text-accent" 
          : "bg-secondary text-muted-foreground"
      }`}>
        {rank}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3 h-3 text-muted-foreground shrink-0" />
          <span className="font-medium text-sm truncate">{area.area_label}</span>
        </div>
        <div className="text-xs text-muted-foreground">
          {formatNumber(area.posts_count)} posts • {formatNumber(area.avg_views)} avg views
        </div>
      </div>
      <Badge variant="secondary" className={`text-[10px] shrink-0 ${getBadgeColor()}`}>
        {getMetricDisplay()}
      </Badge>
      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${
        isSelected ? "" : "opacity-0 group-hover:opacity-100"
      }`} />
    </motion.button>
  );
}

export function TopAreasList({ areas, onAreaSelect, selectedArea }: TopAreasListProps) {
  // Compute top areas for each category
  const topEngagement = useMemo(() => {
    return [...areas]
      .sort((a, b) => b.avg_engagement_rate - a.avg_engagement_rate)
      .slice(0, 5);
  }, [areas]);

  const topCreators = useMemo(() => {
    return [...areas]
      .sort((a, b) => b.active_users - a.active_users)
      .slice(0, 5);
  }, [areas]);

  const opportunityZones = useMemo(() => {
    return areas
      .filter(a => a.is_opportunity)
      .sort((a, b) => b.avg_engagement_rate - a.avg_engagement_rate)
      .slice(0, 5);
  }, [areas]);

  if (areas.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-accent" />
          Top Areas
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <Tabs defaultValue="engagement" className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-8 mb-2">
            <TabsTrigger value="engagement" className="text-[10px] gap-1 px-1">
              <TrendingUp className="w-3 h-3" />
              <span className="hidden sm:inline">Engagement</span>
            </TabsTrigger>
            <TabsTrigger value="creators" className="text-[10px] gap-1 px-1">
              <Users className="w-3 h-3" />
              <span className="hidden sm:inline">Creators</span>
            </TabsTrigger>
            <TabsTrigger value="opportunity" className="text-[10px] gap-1 px-1">
              <Sparkles className="w-3 h-3" />
              <span className="hidden sm:inline">Opportunity</span>
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[200px]">
            <TabsContent value="engagement" className="mt-0 space-y-1">
              {topEngagement.map((area, idx) => (
                <AreaItem
                  key={area.area_key}
                  area={area}
                  rank={idx + 1}
                  metric="engagement"
                  isSelected={selectedArea?.area_key === area.area_key}
                  onClick={() => onAreaSelect(area, 'engagement')}
                />
              ))}
            </TabsContent>

            <TabsContent value="creators" className="mt-0 space-y-1">
              {topCreators.map((area, idx) => (
                <AreaItem
                  key={area.area_key}
                  area={area}
                  rank={idx + 1}
                  metric="creators"
                  isSelected={selectedArea?.area_key === area.area_key}
                  onClick={() => onAreaSelect(area, 'creators')}
                />
              ))}
            </TabsContent>

            <TabsContent value="opportunity" className="mt-0 space-y-1">
              {opportunityZones.length > 0 ? (
                opportunityZones.map((area, idx) => (
                  <AreaItem
                    key={area.area_key}
                    area={area}
                    rank={idx + 1}
                    metric="opportunity"
                    isSelected={selectedArea?.area_key === area.area_key}
                    onClick={() => onAreaSelect(area, 'opportunity')}
                  />
                ))
              ) : (
                <div className="text-center py-6 text-xs text-muted-foreground">
                  <Sparkles className="w-6 h-6 mx-auto mb-2 opacity-50" />
                  <p>Enable "Opportunities" toggle to see zones</p>
                </div>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </CardContent>
    </Card>
  );
}
