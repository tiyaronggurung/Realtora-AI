import { motion } from "framer-motion";
import {
  TrendingUp,
  Home,
  MapPin,
  Lightbulb,
  Target,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useMarketResearch } from "@/hooks/use-market-research";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";

export function MarketInsightsCard() {
  const { research, loading, refetch } = useMarketResearch();

  if (loading) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!research) {
    return (
      <Card className="border-border/50 bg-gradient-to-br from-primary/5 to-accent/5">
        <CardContent className="p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
          <h3 className="font-semibold text-foreground mb-1">Get Market Insights</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Complete your profile to get personalized market research
          </p>
          <Button asChild size="sm">
            <Link to="/settings">Complete Profile</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50 overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <div>
              <CardTitle className="text-base">Your Market</CardTitle>
              {research.location && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {research.location}
                </p>
              )}
            </div>
          </div>
          <span className="text-xs text-muted-foreground">
            Updated {formatDistanceToNow(new Date(research.updated_at), { addSuffix: true })}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Market Snapshot */}
        {research.market_snapshot && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {research.market_snapshot}
          </p>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-2 gap-2">
          {research.avg_home_price && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <div className="flex items-center gap-1.5 mb-1">
                <Home className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-xs text-muted-foreground">Avg Price</span>
              </div>
              <p className="font-bold text-sm text-foreground">{research.avg_home_price}</p>
            </div>
          )}
          {research.hot_neighborhoods && research.hot_neighborhoods.length > 0 && (
            <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-orange-500" />
                <span className="text-xs text-muted-foreground">Hot Areas</span>
              </div>
              <p className="font-medium text-sm text-foreground truncate">
                {research.hot_neighborhoods.slice(0, 2).join(", ")}
              </p>
            </div>
          )}
        </div>

        {/* Content Ideas */}
        {research.top_content_ideas && research.top_content_ideas.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium">Content Ideas</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {research.top_content_ideas.slice(0, 3).map((idea, i) => (
                <Badge key={i} variant="secondary" className="text-xs font-normal">
                  {idea.length > 30 ? idea.slice(0, 30) + "..." : idea}
                </Badge>
              ))}
              {research.top_content_ideas.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{research.top_content_ideas.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Unique Angle */}
        {research.unique_angle && (
          <div className="p-3 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20">
            <div className="flex items-center gap-1.5 mb-1">
              <Target className="w-3.5 h-3.5 text-purple-500" />
              <span className="text-xs font-medium">Your Edge</span>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {research.unique_angle}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
