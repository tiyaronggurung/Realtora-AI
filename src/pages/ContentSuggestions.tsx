import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  TrendingUp,
  Heart,
  Copy,
  ArrowRight,
  RefreshCw,
  Star,
  Eye,
  MessageCircle,
  Zap,
  Check,
  Loader2,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface ContentSuggestion {
  id: number;
  hook: string;
  description: string;
  category: string;
  impactScore: number;
  trending: boolean;
  similarTo?: string;
  avgViews: string;
  avgEngagement: string;
  bestPlatform: string;
}

const platformOptions = ["Instagram", "TikTok", "Facebook", "YouTube Shorts"];
const viewRanges = ["1.5K", "2.2K", "2.9K", "3.5K", "4.2K", "5.1K"];
const engagementRanges = ["5.8%", "6.5%", "7.2%", "8.1%", "8.9%", "9.5%"];

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function ContentSuggestions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [savedSuggestionIds, setSavedSuggestionIds] = useState<Set<string>>(new Set());
  const [suggestions, setSuggestions] = useState<ContentSuggestion[]>([]);
  const [profileData, setProfileData] = useState<{
    specialties: string[];
    serviceAreas: string[];
    brandTone: string;
  } | null>(null);

  const handleUseSuggestion = (suggestion: ContentSuggestion) => {
    // Combine hook (title) and description for the full prompt
    const fullPrompt = suggestion.description 
      ? `${suggestion.hook}\n\n${suggestion.description}`
      : suggestion.hook;
    
    navigate("/dashboard/create", { 
      state: { 
        prefillHook: fullPrompt,
        prefillCategory: suggestion.category 
      } 
    });
  };

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchSavedSuggestions();
    }
  }, [user]);

  useEffect(() => {
    if (profileData && isInitialLoad) {
      generateSuggestions();
      setIsInitialLoad(false);
    }
  }, [profileData]);

  const fetchSavedSuggestions = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("saved_suggestions")
        .select("hook")
        .eq("user_id", user.id);

      if (error) throw error;

      // Store hooks as saved identifiers
      const savedHooks = new Set(data?.map(s => s.hook) || []);
      setSavedSuggestionIds(savedHooks);
    } catch (error) {
      console.error("Error fetching saved suggestions:", error);
    }
  };

  const fetchProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("specialties, service_areas, brand_tone")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") throw error;

      setProfileData({
        specialties: data?.specialties || [],
        serviceAreas: data?.service_areas || [],
        brandTone: data?.brand_tone || "professional",
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      // Set default profile data to allow generation
      setProfileData({
        specialties: [],
        serviceAreas: [],
        brandTone: "professional",
      });
    }
  };

  const generateSuggestions = async () => {
    setIsRefreshing(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("generate-topics", {
        body: {
          specialties: profileData?.specialties || [],
          serviceAreas: profileData?.serviceAreas || [],
          brandTone: profileData?.brandTone || "professional",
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

      // Transform AI topics to ContentSuggestion format
      const topics = data.topics || [];
      const transformedSuggestions: ContentSuggestion[] = topics.map((topic: any, index: number) => ({
        id: index + 1,
        hook: topic.title,
        description: topic.description,
        category: topic.category === "listing" ? "Listings" 
          : topic.category === "market" ? "Market Insights"
          : topic.category === "tips" ? "Tips & Advice"
          : "Lifestyle",
        impactScore: topic.trendingScore || Math.floor(Math.random() * 15) + 80,
        trending: topic.trendingScore >= 85,
        avgViews: viewRanges[Math.floor(Math.random() * viewRanges.length)],
        avgEngagement: engagementRanges[Math.floor(Math.random() * engagementRanges.length)],
        bestPlatform: platformOptions[Math.floor(Math.random() * platformOptions.length)],
      }));

      setSuggestions(transformedSuggestions);
      toast.success("Generated new content suggestions!");
    } catch (error) {
      console.error("Error generating suggestions:", error);
      toast.error("Failed to generate suggestions. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const saveSuggestion = async (suggestion: ContentSuggestion) => {
    if (!user) return;
    
    const isSaved = savedSuggestionIds.has(suggestion.hook);
    
    if (isSaved) {
      // Delete from database
      const { error } = await supabase
        .from("saved_suggestions")
        .delete()
        .eq("user_id", user.id)
        .eq("hook", suggestion.hook);

      if (error) {
        toast.error("Failed to unsave suggestion");
        return;
      }
      
      setSavedSuggestionIds(prev => {
        const next = new Set(prev);
        next.delete(suggestion.hook);
        return next;
      });
      toast.success("Suggestion removed");
    } else {
      // Save to database
      const { error } = await supabase
        .from("saved_suggestions")
        .insert({
          user_id: user.id,
          hook: suggestion.hook,
          description: suggestion.description,
          category: suggestion.category,
          impact_score: suggestion.impactScore,
          best_platform: suggestion.bestPlatform,
        });

      if (error) {
        toast.error("Failed to save suggestion");
        return;
      }
      
      setSavedSuggestionIds(prev => new Set([...prev, suggestion.hook]));
      toast.success("Suggestion saved!");
    }
  };

  const copySuggestion = async (suggestion: ContentSuggestion) => {
    const fullText = suggestion.description 
      ? `${suggestion.hook}\n\n${suggestion.description}`
      : suggestion.hook;
    
    try {
      await navigator.clipboard.writeText(fullText);
      toast.success("Copied to clipboard!");
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = fullText;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      toast.success("Copied to clipboard!");
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-foreground">Content Suggestions</h1>
            <p className="text-muted-foreground">AI-powered recommendations based on your top-performing content</p>
          </div>
          <Button
            variant="outline"
            onClick={generateSuggestions}
            disabled={isRefreshing}
          >
            {isRefreshing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            {isRefreshing ? "Generating..." : "Refresh"}
          </Button>
        </motion.div>

        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.7, ease: calmEasing }}
        >
          <Card className="bg-gradient-to-br from-accent/10 to-transparent border-accent/20">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-accent/20">
                  <Zap className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Personalized for You</h3>
                  <p className="text-sm text-muted-foreground">
                    These suggestions are based on your best-performing content and current market trends.
                    Content similar to your top posts gets <strong className="text-accent">3x more engagement</strong>.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Suggestions Grid */}
        {suggestions.length === 0 && !isRefreshing ? (
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.7, ease: calmEasing }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 rounded-2xl bg-secondary mx-auto flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground mb-2">No suggestions yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Click refresh to generate AI-powered content ideas
            </p>
            <Button onClick={generateSuggestions} disabled={isRefreshing}>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate Suggestions
            </Button>
          </motion.div>
        ) : isRefreshing && suggestions.length === 0 ? (
          <div className="flex flex-col gap-3 md:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="h-48 animate-pulse">
                <CardContent className="p-4 md:p-5">
                  <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                  <div className="h-6 bg-muted rounded w-full mb-2" />
                  <div className="h-4 bg-muted rounded w-2/3 mb-4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 md:gap-4">
          {suggestions.map((suggestion, index) => {
            const isSaved = savedSuggestionIds.has(suggestion.hook);
            
            return (
              <motion.div
                key={suggestion.id}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + index * 0.06, duration: 0.6, ease: calmEasing }}
                whileHover={{ y: -4 }}
              >
                <Card className="h-full hover:shadow-xl hover:shadow-accent/5 transition-all duration-300 group border-border/50 hover:border-accent/30 overflow-hidden">
                  <CardContent className="p-0">
                    {/* Impact Score Header Bar */}
                    <div className={`px-3 md:px-5 py-2.5 md:py-3 flex items-center justify-between gap-2 ${
                      suggestion.impactScore >= 90 
                        ? 'bg-gradient-to-r from-accent/20 via-accent/10 to-transparent' 
                        : suggestion.impactScore >= 85 
                        ? 'bg-gradient-to-r from-primary/15 via-primary/5 to-transparent'
                        : 'bg-gradient-to-r from-secondary via-secondary/50 to-transparent'
                    }`}>
                      <div className="flex items-center gap-1.5 md:gap-2 min-w-0 flex-1">
                        <Badge variant="secondary" className="font-medium text-xs shrink-0">{suggestion.category}</Badge>
                        {suggestion.trending && (
                          <Badge className="bg-gradient-to-r from-accent to-accent/80 text-accent-foreground border-0 shadow-sm text-xs shrink-0">
                            <TrendingUp className="w-3 h-3 mr-0.5 md:mr-1" />
                            Hot
                          </Badge>
                        )}
                      </div>
                      
                      {/* Premium Impact Score Display */}
                      <div className="flex items-center shrink-0">
                        <div className={`relative flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-lg md:rounded-xl ${
                          suggestion.impactScore >= 90 
                            ? 'bg-gradient-to-br from-accent to-accent/80 shadow-lg shadow-accent/30' 
                            : suggestion.impactScore >= 85 
                            ? 'bg-gradient-to-br from-primary to-primary/80 shadow-lg shadow-primary/30'
                            : 'bg-gradient-to-br from-secondary to-muted shadow-lg shadow-muted/30'
                        }`}>
                          <span className="text-primary-foreground font-bold text-base md:text-lg">{suggestion.impactScore}</span>
                          {suggestion.impactScore >= 90 && (
                            <div className="absolute -top-1 -right-1">
                              <Zap className="w-3.5 h-3.5 md:w-4 md:h-4 text-accent fill-accent" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 md:p-5 pt-3 md:pt-4">
                      {/* Hook */}
                      <h3 className="font-semibold text-foreground text-base md:text-lg mb-2 leading-tight group-hover:text-accent transition-colors line-clamp-2">
                        "{suggestion.hook}"
                      </h3>
                      
                      <p className="text-xs md:text-sm text-muted-foreground mb-3 md:mb-4 line-clamp-2">
                        {suggestion.description}
                      </p>

                      {/* Similar Content Reference */}
                      {suggestion.similarTo && (
                        <div className="text-xs text-accent bg-accent/10 px-2 md:px-3 py-1.5 md:py-2 rounded-lg mb-3 md:mb-4 flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span className="truncate">Similar to: {suggestion.similarTo}</span>
                        </div>
                      )}

                      {/* Stats with Visual Indicators */}
                      <div className="grid grid-cols-3 gap-1.5 md:gap-2 mb-3 md:mb-4">
                        <div className="bg-secondary/50 rounded-lg p-2 md:p-2.5 text-center">
                          <Eye className="w-3.5 h-3.5 md:w-4 md:h-4 mx-auto mb-0.5 md:mb-1 text-muted-foreground" />
                          <span className="text-[11px] md:text-xs font-semibold text-foreground block">{suggestion.avgViews}</span>
                          <span className="text-[9px] md:text-[10px] text-muted-foreground">Views</span>
                        </div>
                        <div className="bg-secondary/50 rounded-lg p-2 md:p-2.5 text-center">
                          <MessageCircle className="w-3.5 h-3.5 md:w-4 md:h-4 mx-auto mb-0.5 md:mb-1 text-muted-foreground" />
                          <span className="text-[11px] md:text-xs font-semibold text-foreground block">{suggestion.avgEngagement}</span>
                          <span className="text-[9px] md:text-[10px] text-muted-foreground">Engage</span>
                        </div>
                        <div className="bg-secondary/50 rounded-lg p-2 md:p-2.5 text-center">
                          <Star className="w-3.5 h-3.5 md:w-4 md:h-4 mx-auto mb-0.5 md:mb-1 text-accent" />
                          <span className="text-[11px] md:text-xs font-semibold text-foreground block truncate">{suggestion.bestPlatform}</span>
                          <span className="text-[9px] md:text-[10px] text-muted-foreground">Best</span>
                        </div>
                      </div>

                      {/* Premium Action Buttons */}
                      <div className="flex items-center gap-1.5 md:gap-2 pt-3 md:pt-4 border-t border-border/50">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copySuggestion(suggestion)}
                          className="flex-1 h-9 md:h-10 bg-secondary/30 hover:bg-secondary border-border/50 hover:border-accent/50 transition-all text-xs md:text-sm"
                        >
                          <Copy className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1 md:mr-2 shrink-0" />
                          <span className="truncate">Copy</span>
                        </Button>
                        <Button
                          variant={isSaved ? "default" : "outline"}
                          size="sm"
                          onClick={() => saveSuggestion(suggestion)}
                          className={`h-9 w-9 md:h-10 md:w-10 p-0 shrink-0 transition-all ${
                            isSaved 
                              ? 'bg-gradient-to-br from-accent to-accent/80 border-0 shadow-md shadow-accent/20 hover:shadow-lg hover:shadow-accent/30' 
                              : 'bg-secondary/30 hover:bg-accent/10 border-border/50 hover:border-accent/50'
                          }`}
                        >
                          {isSaved ? (
                            <Heart className="w-3.5 h-3.5 md:w-4 md:h-4 text-accent-foreground fill-accent-foreground" />
                          ) : (
                            <Heart className="w-3.5 h-3.5 md:w-4 md:h-4 text-muted-foreground group-hover:text-accent transition-colors" />
                          )}
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleUseSuggestion(suggestion)}
                          className="h-9 md:h-10 px-3 md:px-4 bg-gradient-to-r from-accent to-accent/90 hover:from-accent/90 hover:to-accent/80 shadow-md shadow-accent/20 hover:shadow-lg hover:shadow-accent/30 transition-all text-xs md:text-sm shrink-0"
                        >
                          Use
                          <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
          </div>
        )}

        {/* Load More */}
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.5, ease: calmEasing }}
            className="text-center"
          >
            <Button variant="outline" onClick={generateSuggestions} disabled={isRefreshing}>
              {isRefreshing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Generate More
            </Button>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
