import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lightbulb, Sparkles, RefreshCw, ChevronRight, Loader2, TrendingUp, Home, Users, DollarSign, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { PerplexityResearch } from "./PerplexityResearch";

interface TopicSuggestion {
  title: string;
  description: string;
  category: "listing" | "market" | "tips" | "lifestyle";
  trendingScore: number;
}

interface TopicGeneratorProps {
  onSelectTopic: (topic: string) => void;
}

const categoryIcons = {
  listing: Home,
  market: TrendingUp,
  tips: Users,
  lifestyle: DollarSign,
};

const categoryColors = {
  listing: "bg-blue-500/10 text-blue-500",
  market: "bg-green-500/10 text-green-500",
  tips: "bg-purple-500/10 text-purple-500",
  lifestyle: "bg-orange-500/10 text-orange-500",
};

export function TopicGenerator({ onSelectTopic }: TopicGeneratorProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<TopicSuggestion[]>([]);
  const [profileData, setProfileData] = useState<{
    specialties: string[];
    serviceAreas: string[];
    brandTone: string;
  } | null>(null);
  const [favoriteCategories, setFavoriteCategories] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchFavoriteCategories();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("specialties, service_areas, brand_tone")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;

      if (data) {
        setProfileData({
          specialties: data.specialties || [],
          serviceAreas: data.service_areas || [],
          brandTone: data.brand_tone || "professional",
        });
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  // Fetch user's favorite template categories to personalize suggestions
  const fetchFavoriteCategories = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("template_favorites")
        .select("template_category")
        .eq("user_id", user.id);

      if (error) throw error;

      // Get unique categories and count occurrences
      const categoryCounts = (data || []).reduce((acc, item) => {
        acc[item.template_category] = (acc[item.template_category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Sort by frequency and get top categories
      const sortedCategories = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([category]) => category);

      setFavoriteCategories(sortedCategories);
    } catch (error) {
      console.error("Error fetching favorite categories:", error);
    }
  };

  const generateTopics = async () => {
    setLoading(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("generate-topics", {
        body: {
          specialties: profileData?.specialties || [],
          serviceAreas: profileData?.serviceAreas || [],
          brandTone: profileData?.brandTone || "professional",
          favoriteCategories: favoriteCategories,
        },
      });

      if (error) throw error;

      if (data.error) {
        if (data.error.includes("Rate limit")) {
          toast.error("Rate limit exceeded. Please wait a moment and try again.");
        } else if (data.error.includes("Payment")) {
          toast.error("Please add credits to continue using AI generation.");
        } else {
          throw new Error(data.error);
        }
        return;
      }

      setSuggestions(data.topics || []);
      toast.success("Generated new topic ideas!");
    } catch (error) {
      console.error("Error generating topics:", error);
      toast.error("Failed to generate topics. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-accent" />
            <CardTitle className="text-lg">AI Topic Generator</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={generateTopics}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
        <CardDescription>
          Personalized content ideas based on your profile
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="ai" className="w-full">
          <TabsList className="w-full mb-4">
            <TabsTrigger value="ai" className="flex-1">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Generated
            </TabsTrigger>
            <TabsTrigger value="live" className="flex-1">
              <Globe className="w-3 h-3 mr-1" />
              Live Trends
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="ai" className="mt-0">
            {suggestions.length === 0 ? (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-xl bg-secondary mx-auto flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  Get AI-powered topic suggestions tailored to your specialties and market
                </p>
                <Button variant="accent" onClick={generateTopics} disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Ideas
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <AnimatePresence>
                  {suggestions.map((suggestion, index) => {
                    const CategoryIcon = categoryIcons[suggestion.category];
                    return (
                      <motion.button
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.1 }}
                        onClick={() => onSelectTopic(suggestion.title)}
                        className="w-full text-left p-3 rounded-lg border border-border bg-secondary/30 hover:bg-secondary/60 hover:border-accent/50 transition-all group"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${categoryColors[suggestion.category]}`}>
                            <CategoryIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm font-medium text-foreground truncate">
                                {suggestion.title}
                              </p>
                              {suggestion.trendingScore >= 80 && (
                                <Badge variant="success" className="text-xs px-1.5 py-0">
                                  Hot
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {suggestion.description}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-accent transition-colors flex-shrink-0 mt-1" />
                        </div>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="live" className="mt-0">
            <PerplexityResearch 
              onInsightSelect={onSelectTopic}
              compact={true}
              defaultType="content_ideas"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
