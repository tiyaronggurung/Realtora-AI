import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Flame, 
  TrendingUp, 
  Users, 
  Hash, 
  Loader2, 
  RefreshCw,
  Video,
  Instagram,
  PlayCircle,
  Zap,
  Target,
  BarChart3
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AreaViralInsightsProps {
  location: string;
  zipCode?: string;
}

interface ParsedInsights {
  viralPosts: string[];
  competitorActivity: string;
  activityLevel: number; // 0-100
  hotTopics: string[];
  contentGaps: string[];
  rawContent: string;
}

export function AreaViralInsights({ location, zipCode }: AreaViralInsightsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<ParsedInsights | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const fetchViralInsights = async () => {
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke('market-research', {
        body: {
          query: '',
          type: 'viral_content',
          location,
          zipCode: zipCode || '',
        },
      });

      if (error) throw error;
      
      // Parse the response content into structured data
      const parsed = parseInsightsContent(data.content);
      setInsights(parsed);
      setHasLoaded(true);
      toast.success('Viral insights loaded!');
    } catch (error) {
      console.error('Viral insights error:', error);
      toast.error('Failed to fetch viral insights');
    } finally {
      setIsLoading(false);
    }
  };

  const parseInsightsContent = (content: string): ParsedInsights => {
    const sections = content.split(/\*\*([^*]+)\*\*/);
    
    let viralPosts: string[] = [];
    let competitorActivity = "";
    let hotTopics: string[] = [];
    let contentGaps: string[] = [];
    let activityLevel = 50;

    sections.forEach((section, idx) => {
      const lowerSection = section.toLowerCase();
      const nextContent = sections[idx + 1] || "";
      
      if (lowerSection.includes('viral') || lowerSection.includes('trending')) {
        viralPosts = extractBulletPoints(nextContent).slice(0, 4);
      } else if (lowerSection.includes('competitor') || lowerSection.includes('activity')) {
        competitorActivity = nextContent.trim().slice(0, 200);
        // Try to extract an activity level estimate
        const numbers = nextContent.match(/\d+/g);
        if (numbers && numbers.length > 0) {
          const num = parseInt(numbers[0]);
          if (num > 0 && num <= 100) activityLevel = num;
          else if (num > 100) activityLevel = Math.min(100, Math.floor(num / 10));
        }
      } else if (lowerSection.includes('hot topic') || lowerSection.includes('trending topic')) {
        hotTopics = extractBulletPoints(nextContent).slice(0, 5);
      } else if (lowerSection.includes('gap') || lowerSection.includes('opportunit') || lowerSection.includes('missing')) {
        contentGaps = extractBulletPoints(nextContent).slice(0, 3);
      }
    });

    // If parsing didn't work well, extract from raw content
    if (hotTopics.length === 0) {
      const lines = content.split('\n').filter(l => l.trim().length > 10);
      hotTopics = lines.slice(0, 5).map(l => l.replace(/^[-•\d.]+\s*/, '').trim());
    }

    return {
      viralPosts,
      competitorActivity,
      activityLevel,
      hotTopics,
      contentGaps,
      rawContent: content,
    };
  };

  const extractBulletPoints = (text: string): string[] => {
    const lines = text.split('\n');
    return lines
      .map(line => line.replace(/^[-•\d.]+\s*/, '').trim())
      .filter(line => line.length > 10 && line.length < 200);
  };

  // Auto-load on mount
  useEffect(() => {
    if (!hasLoaded && location) {
      fetchViralInsights();
    }
  }, [location, zipCode]);

  return (
    <Card className="border-orange-500/20 bg-gradient-to-br from-background to-orange-500/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-500/10 rounded-lg">
              <Flame className="w-5 h-5 text-orange-500" />
            </div>
            <div>
              <CardTitle className="text-base">Viral Content & Competitors</CardTitle>
              <CardDescription>What's trending in {location}</CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchViralInsights}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <AnimatePresence mode="wait">
          {isLoading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-8"
            >
              <Loader2 className="w-8 h-8 animate-spin text-orange-500 mb-2" />
              <p className="text-sm text-muted-foreground">Scanning social media...</p>
              <p className="text-xs text-muted-foreground mt-1">Finding viral content in {zipCode || location}</p>
            </motion.div>
          )}

          {insights && !isLoading && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Competitor Activity Meter */}
              <div className="bg-secondary/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-orange-500" />
                    <span className="text-sm font-medium">Competitor Activity</span>
                  </div>
                  <Badge 
                    variant={insights.activityLevel > 70 ? "destructive" : insights.activityLevel > 40 ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {insights.activityLevel > 70 ? 'High' : insights.activityLevel > 40 ? 'Medium' : 'Low'}
                  </Badge>
                </div>
                <Progress value={insights.activityLevel} className="h-2" />
                <p className="text-xs text-muted-foreground">
                  {insights.activityLevel > 70 
                    ? 'Many agents actively posting - differentiate with unique content!'
                    : insights.activityLevel > 40 
                    ? 'Moderate activity - good opportunity to stand out'
                    : 'Low competition - great time to dominate this area!'}
                </p>
              </div>

              {/* Hot Topics */}
              {insights.hotTopics.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Hash className="w-4 h-4 text-accent" />
                    <span className="text-sm font-medium">Hot Topics in {zipCode || location}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {insights.hotTopics.map((topic, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                      >
                        <Badge 
                          variant="outline" 
                          className="text-xs py-1.5 px-3 bg-accent/5 border-accent/20 hover:bg-accent/10 cursor-pointer transition-colors"
                        >
                          <TrendingUp className="w-3 h-3 mr-1 text-green-500" />
                          {topic.slice(0, 50)}{topic.length > 50 ? '...' : ''}
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Viral Posts */}
              {insights.viralPosts.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm font-medium">Viral Content Examples</span>
                  </div>
                  <div className="space-y-2">
                    {insights.viralPosts.map((post, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="flex items-start gap-2 bg-secondary/30 rounded-lg p-3"
                      >
                        <div className="mt-0.5">
                          {idx % 3 === 0 ? (
                            <Video className="w-4 h-4 text-red-500" />
                          ) : idx % 3 === 1 ? (
                            <Instagram className="w-4 h-4 text-pink-500" />
                          ) : (
                            <PlayCircle className="w-4 h-4 text-blue-500" />
                          )}
                        </div>
                        <p className="text-xs text-foreground flex-1">{post}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Content Gaps */}
              {insights.contentGaps.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium">Content Opportunities</span>
                  </div>
                  <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3">
                    <ul className="space-y-1">
                      {insights.contentGaps.map((gap, idx) => (
                        <li key={idx} className="text-xs text-foreground flex items-start gap-2">
                          <span className="text-green-500 mt-0.5">•</span>
                          {gap}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Raw Content Expandable */}
              <details className="text-xs">
                <summary className="text-muted-foreground cursor-pointer hover:text-foreground">
                  View full analysis
                </summary>
                <div className="mt-2 bg-secondary/30 rounded-lg p-3 max-h-48 overflow-y-auto">
                  <p className="whitespace-pre-wrap text-muted-foreground">{insights.rawContent}</p>
                </div>
              </details>
            </motion.div>
          )}

          {!insights && !isLoading && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-8"
            >
              <Flame className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Discover viral content in this area</p>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchViralInsights}
                className="mt-3"
              >
                <Zap className="w-4 h-4 mr-2" />
                Scan for Viral Content
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
