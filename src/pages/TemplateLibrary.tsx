import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Layout,
  Search,
  Heart,
  Copy,
  Star,
  TrendingUp,
  Loader2,
  Home,
  Lightbulb,
  DollarSign,
  Users,
  X,
  ArrowRight,
  Hash,
  Sparkles,
  Brain,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useBrain } from "@/hooks/use-brain";
import type { Json } from "@/integrations/supabase/types";

interface DatabaseTemplate {
  id: string;
  name: string;
  description: string | null;
  category: string;
  subcategory: string | null;
  template_type: string;
  image_url: string | null;
  thumbnail_url: string | null;
  style_keywords: string[] | null;
  color_palette: string[] | null;
  is_premium: boolean | null;
  sort_order: number | null;
  example_caption: string | null;
  example_hashtags: string[] | null;
  layout_hints: Json | null;
}

type CategoryFilter = "all" | "Property Listings" | "Tips" | "Investment" | "Engagement";

const categories: { value: CategoryFilter; label: string; icon: typeof Layout }[] = [
  { value: "all", label: "All Templates", icon: Layout },
  { value: "Property Listings", label: "Property Listings", icon: Home },
  { value: "Tips", label: "Tips & Advice", icon: Lightbulb },
  { value: "Investment", label: "Investment", icon: DollarSign },
  { value: "Engagement", label: "Engagement", icon: Users },
];

// Generate gradient based on category
const getCategoryGradient = (category: string, subcategory: string | null): string => {
  if (subcategory?.includes("Just Sold")) {
    return "linear-gradient(135deg, hsl(var(--success)) 0%, hsl(var(--primary)) 100%)";
  }
  if (subcategory?.includes("Seller")) {
    return "linear-gradient(135deg, hsl(var(--accent)) 0%, hsl(var(--primary)) 100%)";
  }
  if (category === "Investment") {
    return "linear-gradient(135deg, hsl(var(--info)) 0%, hsl(var(--accent)) 100%)";
  }
  if (category === "Tips") {
    return "linear-gradient(180deg, hsl(var(--secondary)) 0%, hsl(var(--muted)) 100%)";
  }
  return "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--accent)) 100%)";
};

// Get icon based on category
const getCategoryIcon = (category: string, subcategory: string | null) => {
  if (subcategory?.includes("Just Sold") || subcategory?.includes("Listing")) {
    return Home;
  }
  if (category === "Tips") {
    return Lightbulb;
  }
  if (category === "Investment") {
    return DollarSign;
  }
  return Layout;
};

export default function TemplateLibrary() {
  const { user } = useAuth();
  const { recordEvent, preferences: brainPreferences } = useBrain();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [templates, setTemplates] = useState<DatabaseTemplate[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [savingFavorite, setSavingFavorite] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<DatabaseTemplate | null>(null);
  const [userSpecialties, setUserSpecialties] = useState<string[]>([]);
  const [templateUsageCounts, setTemplateUsageCounts] = useState<Record<string, number>>({});
  const [templatePerformance, setTemplatePerformance] = useState<Record<string, { posts: number; avgScore: number }>>({});

  // Load templates, favorites, user specialties, and usage data
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        // Fetch templates
        const { data: templatesData, error: templatesError } = await supabase
          .from("content_templates")
          .select("*")
          .eq("is_active", true)
          .order("sort_order");

        if (templatesError) throw templatesError;
        setTemplates(templatesData || []);

        // Fetch user data if logged in
        if (user) {
          const [prefsRes, profileRes, usageRes, performanceRes] = await Promise.all([
            // Favorites and usage
            supabase
              .from("user_template_preferences")
              .select("template_id, is_favorite, usage_count, total_posts, avg_impact_score")
              .eq("user_id", user.id),
            // User specialties
            supabase
              .from("profiles")
              .select("specialties")
              .eq("user_id", user.id)
              .maybeSingle(),
            // Template usage counts
            supabase
              .from("user_template_preferences")
              .select("template_id, usage_count")
              .eq("user_id", user.id)
              .gt("usage_count", 0),
            // Template performance from scheduled posts
            supabase
              .from("scheduled_posts")
              .select("template_id, status")
              .eq("user_id", user.id)
              .not("template_id", "is", null),
          ]);

          if (!prefsRes.error && prefsRes.data) {
            setFavorites(new Set(
              prefsRes.data.filter(p => p.is_favorite).map(p => p.template_id)
            ));
          }

          if (profileRes.data?.specialties) {
            setUserSpecialties(profileRes.data.specialties);
          }

          if (!usageRes.error && usageRes.data) {
            const counts: Record<string, number> = {};
            usageRes.data.forEach(u => {
              if (u.template_id) counts[u.template_id] = u.usage_count || 0;
            });
            setTemplateUsageCounts(counts);
          }

          // Aggregate performance by template
          if (!performanceRes.error && performanceRes.data) {
            const perfMap: Record<string, { posts: number; published: number }> = {};
            performanceRes.data.forEach(p => {
              if (p.template_id) {
                if (!perfMap[p.template_id]) {
                  perfMap[p.template_id] = { posts: 0, published: 0 };
                }
                perfMap[p.template_id].posts++;
                if (p.status === "published" || p.status === "processing") {
                  perfMap[p.template_id].published++;
                }
              }
            });
            // Convert to final format with success rate
            const finalPerf: Record<string, { posts: number; avgScore: number }> = {};
            Object.entries(perfMap).forEach(([tid, data]) => {
              const successRate = data.posts > 0 ? (data.published / data.posts) * 100 : 0;
              finalPerf[tid] = { posts: data.posts, avgScore: successRate };
            });
            setTemplatePerformance(finalPerf);
          }
        }
      } catch (error) {
        console.error("Error loading templates:", error);
        toast.error("Failed to load templates");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [user]);

  // AI "For You" recommendations - score templates based on user profile
  const forYouTemplates = useMemo(() => {
    if (!user || templates.length === 0) return [];

    // Score each template
    const scored = templates.map(template => {
      let score = 0;
      
      // 1. Specialty match (high weight)
      if (userSpecialties.length > 0 && template.style_keywords) {
        const specialtyLower = userSpecialties.map(s => s.toLowerCase());
        const keywordsLower = template.style_keywords.map(k => k.toLowerCase());
        
        // Check category match
        const categoryMatch = specialtyLower.some(s => 
          template.category.toLowerCase().includes(s) ||
          template.subcategory?.toLowerCase().includes(s) ||
          template.name.toLowerCase().includes(s)
        );
        if (categoryMatch) score += 30;
        
        // Check keyword overlap
        const keywordMatches = keywordsLower.filter(k => 
          specialtyLower.some(s => k.includes(s) || s.includes(k))
        ).length;
        score += keywordMatches * 10;
      }

      // 2. Brain category preferences (medium weight)
      if (brainPreferences && brainPreferences.length > 0) {
        const categoryPref = brainPreferences.find(p => 
          p.key === `category:${template.category.toLowerCase()}`
        );
        if (categoryPref && categoryPref.weight) {
          score += Math.min(categoryPref.weight * 5, 20);
        }
      }

      // 3. Usage patterns - recommend similar to what user uses (low weight)
      if (templateUsageCounts[template.id]) {
        score += Math.min(templateUsageCounts[template.id] * 2, 10);
      }

      // 4. Premium templates get slight boost (quality signal)
      if (template.is_premium) score += 5;

      // 5. Not already a favorite (we want to suggest NEW templates)
      if (favorites.has(template.id)) score -= 50;

      return { template, score };
    });

    // Sort by score and take top 4
    return scored
      .filter(s => s.score > 5 && !favorites.has(s.template.id))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map(s => s.template);
  }, [templates, userSpecialties, brainPreferences, templateUsageCounts, favorites, user]);

  // Filter and sort templates - favorites come first!
  const filteredTemplates = templates
    .filter((template) => {
      const matchesCategory = activeCategory === "all" || template.category === activeCategory;
      const matchesSearch =
        template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (template.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
        (template.subcategory?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      const aIsFavorite = favorites.has(a.id);
      const bIsFavorite = favorites.has(b.id);
      if (aIsFavorite && !bIsFavorite) return -1;
      if (!aIsFavorite && bIsFavorite) return 1;
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });

  const toggleFavorite = async (templateId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!user) {
      toast.error("Please log in to save favorites");
      return;
    }

    const template = templates.find((t) => t.id === templateId);
    if (!template) return;

    setSavingFavorite(templateId);
    const isFavorite = favorites.has(templateId);

    try {
      if (isFavorite) {
        const { error } = await supabase
          .from("user_template_preferences")
          .update({ is_favorite: false })
          .eq("user_id", user.id)
          .eq("template_id", templateId);

        if (error) throw error;
        setFavorites((prev) => {
          const next = new Set(prev);
          next.delete(templateId);
          return next;
        });
        toast.success("Removed from favorites");
      } else {
        const { error } = await supabase
          .from("user_template_preferences")
          .upsert({
            user_id: user.id,
            template_id: templateId,
            is_favorite: true,
            usage_count: 0,
          }, { onConflict: "user_id,template_id" });

        if (error) throw error;
        setFavorites((prev) => new Set([...prev, templateId]));
        toast.success("Added to favorites!");

        recordEvent("APPROVED", {
          template_id: templateId,
          template_name: template.name,
          template_category: template.category,
          event_subtype: "template_favorited",
        });
      }
    } catch (error) {
      console.error("Error updating favorite:", error);
      toast.error("Failed to update favorite");
    } finally {
      setSavingFavorite(null);
    }
  };

  const openPreview = (template: DatabaseTemplate) => {
    setPreviewTemplate(template);
  };

  const useTemplate = (template: DatabaseTemplate) => {
    // Track template usage
    recordEvent("APPROVED", {
      template_id: template.id,
      template_name: template.name,
      template_category: template.category,
      event_subtype: "template_used",
    });

    // Navigate to Create with template data pre-filled
    navigate("/dashboard/create", {
      state: {
        prefillHook: template.example_caption || template.description || template.name,
        prefillCategory: template.category,
        templateId: template.id,
        templateStyle: template.style_keywords?.join(", "),
        templateName: template.name,
        templateHashtags: template.example_hashtags || [],
      },
    });
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-64" />
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-9 w-32" />
            ))}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className="h-64 w-full" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-foreground">Template Library</h1>
            <p className="text-muted-foreground">
              {templates.length} templates • {favorites.size} favorited
            </p>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-64"
            />
          </div>
        </motion.div>

        {/* Category Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-2 overflow-x-auto pb-2"
        >
          {categories.map((category) => (
            <Button
              key={category.value}
              variant={activeCategory === category.value ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveCategory(category.value)}
              className="flex-shrink-0"
            >
              <category.icon className="w-4 h-4 mr-2" />
              {category.label}
            </Button>
          ))}
        </motion.div>

        {/* AI "For You" Section */}
        {forYouTemplates.length > 0 && activeCategory === "all" && !searchQuery && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">For You</h2>
              <Badge variant="outline" className="text-xs gap-1">
                <Brain className="w-3 h-3" />
                AI Picks
              </Badge>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {forYouTemplates.map((template, index) => {
                const CategoryIcon = getCategoryIcon(template.category, template.subcategory);
                const gradient = getCategoryGradient(template.category, template.subcategory);
                
                return (
                  <motion.div
                    key={template.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card 
                      className="group overflow-hidden hover:shadow-lg transition-all cursor-pointer border-primary/20 hover:border-primary/40"
                      onClick={() => openPreview(template)}
                    >
                      <div
                        className="relative aspect-[16/10]"
                        style={{ background: gradient }}
                      >
                        {/* AI recommended badge */}
                        <Badge className="absolute top-2 left-2 bg-primary/90 text-primary-foreground text-xs gap-1">
                          <Sparkles className="w-3 h-3" />
                          Matched
                        </Badge>
                        
                        {/* Overlay on Hover */}
                        <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              useTemplate(template);
                            }}
                          >
                            <ArrowRight className="w-4 h-4 mr-1" />
                            Use
                          </Button>
                        </div>

                        {/* Category Icon */}
                        <div className="absolute bottom-2 left-2 p-1 rounded bg-card/80 backdrop-blur-sm">
                          <CategoryIcon className="w-3 h-3 text-muted-foreground" />
                        </div>
                      </div>
                      <CardContent className="p-2">
                        <h3 className="font-medium text-foreground text-xs truncate">
                          {template.name}
                        </h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {template.category}
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Favorites Section */}
        {favorites.size > 0 && activeCategory === "all" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Heart className="w-4 h-4 text-destructive fill-destructive" />
              <h2 className="text-sm font-semibold text-foreground">Your Favorites</h2>
              <Badge variant="secondary" className="text-xs">
                {favorites.size}
              </Badge>
            </div>
          </motion.div>
        )}

        {/* Templates Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTemplates.map((template, index) => {
            const CategoryIcon = getCategoryIcon(template.category, template.subcategory);
            const isFavorite = favorites.has(template.id);
            const gradient = getCategoryGradient(template.category, template.subcategory);
            const perf = templatePerformance[template.id];
            const isTopPerformer = perf && perf.posts >= 2 && perf.avgScore >= 80;

            return (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card 
                  className="group overflow-hidden hover:shadow-lg transition-all cursor-pointer"
                  onClick={() => openPreview(template)}
                >
                  {/* Preview */}
                  <div
                    className="relative aspect-[4/3]"
                    style={{ background: gradient }}
                  >
                    {/* Style keywords as overlay */}
                    {template.style_keywords && template.style_keywords.length > 0 && (
                      <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-1 p-3 opacity-60">
                        {template.style_keywords.slice(0, 3).map((keyword, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-card/30 backdrop-blur-sm rounded text-xs text-primary-foreground font-medium"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Overlay on Hover */}
                    <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          openPreview(template);
                        }}
                      >
                        Preview
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={(e) => {
                          e.stopPropagation();
                          useTemplate(template);
                        }}
                      >
                        <ArrowRight className="w-4 h-4 mr-1" />
                        Use
                      </Button>
                    </div>

                    {/* Premium Badge */}
                    {template.is_premium && (
                      <Badge className="absolute top-2 left-2 bg-accent text-accent-foreground">
                        <Star className="w-3 h-3 mr-1" />
                        Premium
                      </Badge>
                    )}

                    {/* Top Performer Badge - takes priority */}
                    {isTopPerformer && !template.is_premium && (
                      <Badge className="absolute top-2 left-2 bg-success text-success-foreground gap-1">
                        <TrendingUp className="w-3 h-3" />
                        Top Performer
                      </Badge>
                    )}

                    {/* Favorite Badge for seeded templates (only if not top performer) */}
                    {isFavorite && !template.is_premium && !isTopPerformer && (
                      <Badge className="absolute top-2 left-2 bg-primary/90 text-primary-foreground">
                        <TrendingUp className="w-3 h-3 mr-1" />
                        Recommended
                      </Badge>
                    )}

                    {/* Favorite Button */}
                    <button
                      onClick={(e) => toggleFavorite(template.id, e)}
                      disabled={savingFavorite === template.id}
                      className={`absolute top-2 right-2 p-1.5 rounded-full transition-all ${
                        isFavorite
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-card/80 text-muted-foreground hover:text-destructive"
                      } ${savingFavorite === template.id ? "opacity-50" : ""}`}
                    >
                      {savingFavorite === template.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
                      )}
                    </button>

                    {/* Category Icon */}
                    <div className="absolute bottom-2 left-2 p-1.5 rounded bg-card/80 backdrop-blur-sm">
                      <CategoryIcon className="w-4 h-4 text-muted-foreground" />
                    </div>

                    {/* Subcategory */}
                    {template.subcategory && (
                      <div className="absolute bottom-2 right-2">
                        <Badge variant="secondary" className="text-xs bg-card/80 backdrop-blur-sm">
                          {template.subcategory}
                        </Badge>
                      </div>
                    )}
                  </div>

                  <CardContent className="p-3">
                    <h3 className="font-semibold text-foreground text-sm truncate">
                      {template.name}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {template.description || "AI-powered template for social media content"}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <Badge variant="outline" className="text-xs">
                        {template.category}
                      </Badge>
                      {perf && perf.posts > 0 ? (
                        <span className="text-muted-foreground flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          {perf.posts} post{perf.posts > 1 ? "s" : ""}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{template.template_type}</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {filteredTemplates.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <Layout className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">No templates found</h3>
            <p className="text-muted-foreground">Try adjusting your search or category filter</p>
          </motion.div>
        )}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewTemplate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
            onClick={() => setPreviewTemplate(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-card rounded-xl border shadow-2xl overflow-hidden"
            >
              {/* Header with gradient */}
              <div
                className="relative h-32"
                style={{ background: getCategoryGradient(previewTemplate.category, previewTemplate.subcategory) }}
              >
                <button
                  onClick={() => setPreviewTemplate(null)}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-card/80 backdrop-blur-sm hover:bg-card transition-colors"
                >
                  <X className="w-4 h-4 text-foreground" />
                </button>
                <div className="absolute bottom-3 left-4">
                  <Badge className="bg-card/90 text-foreground backdrop-blur-sm">
                    {previewTemplate.category}
                  </Badge>
                </div>
              </div>

              {/* Content */}
              <div className="p-5 space-y-4">
                <div>
                  <h2 className="text-xl font-bold text-foreground">{previewTemplate.name}</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {previewTemplate.description || "AI-powered template for social media content"}
                  </p>
                </div>

                {/* Style Keywords */}
                {previewTemplate.style_keywords && previewTemplate.style_keywords.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Style Keywords</p>
                    <div className="flex flex-wrap gap-1.5">
                      {previewTemplate.style_keywords.map((keyword, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Example Caption */}
                {previewTemplate.example_caption && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">Example Caption</p>
                    <div className="bg-muted/50 rounded-lg p-3 text-sm text-foreground whitespace-pre-wrap">
                      {previewTemplate.example_caption}
                    </div>
                  </div>
                )}

                {/* Example Hashtags */}
                {previewTemplate.example_hashtags && previewTemplate.example_hashtags.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      Hashtags
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {previewTemplate.example_hashtags.map((tag, i) => (
                        <span key={i} className="text-xs text-primary">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => toggleFavorite(previewTemplate.id)}
                  >
                    <Heart className={`w-4 h-4 mr-2 ${favorites.has(previewTemplate.id) ? "fill-current text-destructive" : ""}`} />
                    {favorites.has(previewTemplate.id) ? "Saved" : "Save"}
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setPreviewTemplate(null);
                      useTemplate(previewTemplate);
                    }}
                  >
                    <ArrowRight className="w-4 h-4 mr-2" />
                    Use Template
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}
