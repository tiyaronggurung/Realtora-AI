import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  Instagram,
  Facebook,
  Check,
  ChevronRight,
  Sparkles,
  Upload,
  User,
  Palette,
  ArrowRight,
  TrendingUp,
  Lightbulb,
  Target,
  Loader2,
  RefreshCw,
  Home,
  MapPinned,
  Globe,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { LocationAutocomplete } from "@/components/ui/location-autocomplete";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// TikTok icon
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

const specialties = [
  { id: "residential", label: "Residential", emoji: "🏠" },
  { id: "luxury", label: "Luxury", emoji: "💎" },
  { id: "commercial", label: "Commercial", emoji: "🏢" },
  { id: "investment", label: "Investment", emoji: "📈" },
  { id: "first-time", label: "First-Time Buyers", emoji: "🔑" },
  { id: "relocation", label: "Relocation", emoji: "✈️" },
  { id: "condos", label: "Condos & Townhomes", emoji: "🏙️" },
  { id: "new-construction", label: "New Construction", emoji: "🏗️" },
  { id: "waterfront", label: "Waterfront", emoji: "🌊" },
  { id: "vacation", label: "Vacation Homes", emoji: "🏖️" },
  { id: "seniors", label: "Senior Living", emoji: "👴" },
  { id: "military", label: "Military & VA", emoji: "🎖️" },
  { id: "foreclosures", label: "Foreclosures & REO", emoji: "🏚️" },
  { id: "land", label: "Land & Lots", emoji: "🌳" },
  { id: "multifamily", label: "Multi-Family", emoji: "🏘️" },
  { id: "rentals", label: "Rentals", emoji: "🔐" },
];

const brandTones = [
  { id: "professional", label: "Professional", description: "Clean, trustworthy, expert" },
  { id: "friendly", label: "Friendly", description: "Warm, approachable, personal" },
  { id: "luxury", label: "Luxury", description: "Elegant, sophisticated, exclusive" },
  { id: "casual", label: "Casual", description: "Relaxed, fun, relatable" },
];

interface MarketResearchResult {
  marketSnapshot?: string;
  avgHomePrice?: string;
  hotNeighborhoods?: string[];
  topContentIdeas?: string[];
  competitorInsight?: string;
  uniqueAngle?: string;
}

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  
  // Step 1 data
  const [displayName, setDisplayName] = useState("");
  const [city, setCity] = useState("");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  
  // Step 2: Website import (optional)
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importedBranding, setImportedBranding] = useState<any>(null);
  
  // Step 3 data (brand tone)
  const [brandTone, setBrandTone] = useState("professional");
  
  // Step 4 data (social accounts)
  const [socialHandles, setSocialHandles] = useState({
    instagram: "",
    facebook: "",
    tiktok: "",
  });

  // Step 5: Market research
  const [researchLoading, setResearchLoading] = useState(false);
  const [marketResearch, setMarketResearch] = useState<MarketResearchResult | null>(null);
  const [researchError, setResearchError] = useState(false);

  // Load signup data from localStorage on mount
  useEffect(() => {
    const signupData = localStorage.getItem('realtora_signup_data');
    if (signupData) {
      try {
        const parsed = JSON.parse(signupData);
        if (parsed.city) setCity(parsed.city);
        if (parsed.specialties?.length) setSelectedSpecialties(parsed.specialties);
        if (parsed.instagram) setSocialHandles(prev => ({ ...prev, instagram: parsed.instagram }));
        // Clear the data after loading
        localStorage.removeItem('realtora_signup_data');
      } catch (e) {
        console.error('Error parsing signup data:', e);
      }
    }
  }, []);

  const MAX_SPECIALTIES = 5;
  
  const toggleSpecialty = (id: string) => {
    setSelectedSpecialties(prev => {
      if (prev.includes(id)) {
        return prev.filter(s => s !== id);
      }
      if (prev.length >= MAX_SPECIALTIES) {
        return prev; // Don't add more if at limit
      }
      return [...prev, id];
    });
  };

  const isAtLimit = selectedSpecialties.length >= MAX_SPECIALTIES;

  const canProceedStep1 = displayName.trim() && city.trim();
  const canProceedStep3 = brandTone;
  
  const handleNext = () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      onComplete();
    }
  };

  // Extract branding from website
  const handleImportBranding = async () => {
    if (!websiteUrl.trim()) return;
    
    setImportLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('extract-branding', {
        body: { url: websiteUrl },
      });

      if (error) throw error;

      if (data?.success && data?.branding) {
        const branding = data.branding;
        setImportedBranding(branding);
        
        // Auto-fill fields from extracted branding
        if (branding.displayName && !displayName) {
          setDisplayName(branding.displayName);
        }
        if (branding.city && !city) {
          setCity(branding.city);
        }
        if (branding.specialties?.length && selectedSpecialties.length === 0) {
          setSelectedSpecialties(branding.specialties.slice(0, 5));
        }
        if (branding.socialLinks) {
          setSocialHandles(prev => ({
            instagram: branding.socialLinks.instagram || prev.instagram,
            facebook: branding.socialLinks.facebook || prev.facebook,
            tiktok: branding.socialLinks.tiktok || prev.tiktok,
          }));
        }
        
        toast.success("Branding imported successfully!", {
          description: "We've auto-filled your profile with the extracted data.",
        });
      } else {
        toast.error("Couldn't extract branding", {
          description: "We'll set up your profile manually instead.",
        });
      }
    } catch (error) {
      console.error("Error importing branding:", error);
      toast.error("Import failed", {
        description: "We'll set up your profile manually instead.",
      });
    } finally {
      setImportLoading(false);
    }
  };

  const saveResearchToDatabase = async (research: MarketResearchResult) => {
    if (!user) return;
    
    try {
      const researchData = {
        user_id: user.id,
        location: city,
        specialties: selectedSpecialties,
        market_snapshot: research.marketSnapshot || null,
        avg_home_price: research.avgHomePrice || null,
        hot_neighborhoods: research.hotNeighborhoods || [],
        top_content_ideas: research.topContentIdeas || [],
        competitor_insight: research.competitorInsight || null,
        unique_angle: research.uniqueAngle || null,
      };

      // Upsert - insert or update if exists
      const { error } = await supabase
        .from("user_market_research")
        .upsert(researchData, { onConflict: 'user_id' });

      if (error) {
        console.error("Error saving research:", error);
      } else {
        console.log("Market research saved successfully");
      }
    } catch (error) {
      console.error("Error saving research to database:", error);
    }
  };

  const fetchMarketResearch = async () => {
    setResearchLoading(true);
    setResearchError(false);
    
    try {
      const specialtyNames = selectedSpecialties.map(id => 
        specialties.find(s => s.id === id)?.label
      ).filter(Boolean).join(", ");

      const { data, error } = await supabase.functions.invoke('market-research', {
        body: {
          type: 'onboarding_research',
          location: city,
          query: specialtyNames || 'general real estate',
        },
      });

      if (error) throw error;

      // Parse the JSON content from the response
      const content = data?.content || '';
      let parsedResearch: MarketResearchResult;
      
      try {
        // Try to extract JSON from the response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResearch = JSON.parse(jsonMatch[0]);
        } else {
          // Fallback: Create a simple structure from the text
          parsedResearch = {
            marketSnapshot: content.slice(0, 200),
            topContentIdeas: ["Market update videos", "Neighborhood tours", "Home buying tips", "Investment insights", "Behind the scenes"],
          };
        }
      } catch {
        parsedResearch = {
          marketSnapshot: content.slice(0, 200) || "Your local market is active with great opportunities!",
          topContentIdeas: ["Market update videos", "Neighborhood tours", "Home buying tips", "Investment insights", "Behind the scenes"],
        };
      }
      
      setMarketResearch(parsedResearch);
      // Save to database
      await saveResearchToDatabase(parsedResearch);
      
    } catch (error) {
      console.error("Market research error:", error);
      setResearchError(true);
      // Set default data on error
      const fallbackResearch: MarketResearchResult = {
        marketSnapshot: `The ${city} real estate market offers exciting opportunities for agents specializing in your niche.`,
        avgHomePrice: "Varies by neighborhood",
        hotNeighborhoods: ["Downtown", "Suburbs", "Waterfront"],
        topContentIdeas: [
          "Weekly market updates for your area",
          "Neighborhood spotlight videos",
          "First-time buyer tips",
          "Investment property analysis",
          "Behind-the-scenes day in the life",
        ],
        competitorInsight: "The local market has room for agents with unique content strategies.",
        uniqueAngle: "Focus on authentic, educational content that builds trust.",
      };
      setMarketResearch(fallbackResearch);
      await saveResearchToDatabase(fallbackResearch);
    } finally {
      setResearchLoading(false);
    }
  };

  const handleSaveAndResearch = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      const profileData = {
        user_id: user.id,
        display_name: displayName,
        service_areas: city ? [city] : [],
        specialties: selectedSpecialties,
        brand_tone: brandTone,
        social_instagram: socialHandles.instagram || null,
        social_facebook: socialHandles.facebook || null,
        social_tiktok: socialHandles.tiktok || null,
      };

      if (existingProfile) {
        const { error } = await supabase
          .from("profiles")
          .update(profileData)
          .eq("user_id", user.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("profiles")
          .insert(profileData);
        
        if (error) throw error;
      }

      toast.success("Profile saved!");
      
      // Move to step 5 and fetch research
      setStep(5);
      fetchMarketResearch();
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background z-50 flex items-center justify-center p-4 overflow-y-auto">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-mesh opacity-30" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative w-full max-w-lg my-8"
      >
        {/* Progress indicator */}
        <div className="flex items-center justify-center gap-2 mb-6">
          {[1, 2, 3, 4, 5].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                s === step
                  ? "w-8 bg-primary"
                  : s < step
                  ? "w-4 bg-primary/50"
                  : "w-4 bg-muted"
              }`}
            />
          ))}
        </div>

        <Card className="border-border/50 shadow-2xl">
          <CardContent className="p-6 md:p-8">
            <AnimatePresence mode="wait">
              {/* Step 1: Basic Info */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow">
                      <User className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-serif font-normal text-foreground mb-2 tracking-tight">
                      Welcome to RealTora AI
                    </h2>
                    <p className="text-muted-foreground">Let's personalize your content experience</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name" className="text-sm font-medium">Your name</Label>
                      <Input
                        id="name"
                        placeholder="Jane Smith"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label htmlFor="city" className="text-sm font-medium">Your city / market</Label>
                      <LocationAutocomplete
                        value={city}
                        onChange={setCity}
                        placeholder="Miami, FL"
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium">Specialties (optional)</Label>
                        <div className="flex items-center gap-2">
                          {selectedSpecialties.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectedSpecialties([])}
                              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                              Clear all
                            </button>
                          )}
                          <span className={`text-xs font-medium ${isAtLimit ? 'text-primary' : 'text-muted-foreground'}`}>
                            {selectedSpecialties.length}/{MAX_SPECIALTIES}
                          </span>
                        </div>
                      </div>
                      
                      {isAtLimit && (
                        <motion.p
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs text-primary mb-2 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" />
                          Great choices! Max 5 helps us personalize better.
                        </motion.p>
                      )}
                      
                      <div className="flex flex-wrap gap-2">
                        {specialties.map((spec) => {
                          const isSelected = selectedSpecialties.includes(spec.id);
                          const isDisabled = !isSelected && isAtLimit;
                          
                          return (
                            <motion.button
                              key={spec.id}
                              type="button"
                              onClick={() => toggleSpecialty(spec.id)}
                              disabled={isDisabled}
                              whileTap={!isDisabled ? { scale: 0.95 } : undefined}
                              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                                isSelected
                                  ? "bg-primary text-primary-foreground"
                                  : isDisabled
                                  ? "bg-secondary/50 text-muted-foreground/50 cursor-not-allowed"
                                  : "bg-secondary text-foreground hover:bg-secondary/80"
                              }`}
                            >
                              <span className="mr-1">{spec.emoji}</span>
                              {spec.label}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={handleNext}
                    disabled={!canProceedStep1}
                    className="w-full bg-gradient-primary shadow-glow"
                    size="lg"
                  >
                    Continue
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </motion.div>
              )}

              {/* Step 2: Import from Website (Optional) */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
                      <Globe className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-serif font-normal text-foreground mb-2 tracking-tight">
                      Import Your Branding
                    </h2>
                    <p className="text-muted-foreground">
                      Paste your website or Zillow profile to auto-fill your info
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="website" className="text-sm font-medium">Website or Profile URL</Label>
                      <div className="flex gap-2 mt-1.5">
                        <Input
                          id="website"
                          placeholder="zillow.com/profile/yourname"
                          value={websiteUrl}
                          onChange={(e) => setWebsiteUrl(e.target.value)}
                          className="flex-1"
                        />
                        <Button
                          onClick={handleImportBranding}
                          disabled={!websiteUrl.trim() || importLoading}
                          variant="secondary"
                          className="shrink-0"
                        >
                          {importLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Wand2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Works with Zillow, Realtor.com, your personal website, or any agent profile
                      </p>
                    </div>

                    {importedBranding && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-xl bg-primary/10 border border-primary/30"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <Check className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium text-foreground">Branding imported!</span>
                        </div>
                        <div className="space-y-1 text-sm text-muted-foreground">
                          {importedBranding.displayName && (
                            <p>✓ Name: {importedBranding.displayName}</p>
                          )}
                          {importedBranding.city && (
                            <p>✓ Location: {importedBranding.city}</p>
                          )}
                          {importedBranding.specialties?.length > 0 && (
                            <p>✓ {importedBranding.specialties.length} specialties detected</p>
                          )}
                          {importedBranding.brandColors?.primary && (
                            <p>✓ Brand colors extracted</p>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {importLoading && (
                      <div className="flex items-center justify-center gap-3 py-6">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                        <span className="text-sm text-muted-foreground">
                          Analyzing your website...
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep(1)}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleNext}
                      className="flex-1 bg-gradient-primary shadow-glow"
                    >
                      {importedBranding ? "Continue" : "Skip & Set Up Manually"}
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Brand Voice */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                      <Palette className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-serif font-normal text-foreground mb-2 tracking-tight">
                      Your Brand Voice
                    </h2>
                    <p className="text-muted-foreground">How should your content sound?</p>
                  </div>

                  <div className="space-y-3">
                    {brandTones.map((tone) => (
                      <motion.button
                        key={tone.id}
                        type="button"
                        onClick={() => setBrandTone(tone.id)}
                        whileTap={{ scale: 0.98 }}
                        className={`w-full p-4 rounded-xl text-left transition-all ${
                          brandTone === tone.id
                            ? "bg-primary/10 border-2 border-primary"
                            : "bg-secondary/50 border-2 border-transparent hover:bg-secondary"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium text-foreground">{tone.label}</p>
                            <p className="text-sm text-muted-foreground">{tone.description}</p>
                          </div>
                          {brandTone === tone.id && (
                            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                              <Check className="w-4 h-4 text-primary-foreground" />
                            </div>
                          )}
                        </div>
                      </motion.button>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep(2)}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleNext}
                      disabled={!canProceedStep3}
                      className="flex-1 bg-gradient-primary shadow-glow"
                    >
                      Continue
                      <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Social Accounts */}
              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-lg">
                      <Instagram className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-serif font-normal text-foreground mb-2 tracking-tight">
                      Connect Your Socials
                    </h2>
                    <p className="text-muted-foreground">Optional — you can add these later</p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Instagram className="w-4 h-4 text-pink-500" />
                        Instagram handle
                      </Label>
                      <Input
                        placeholder="@yourusername"
                        value={socialHandles.instagram}
                        onChange={(e) => setSocialHandles(prev => ({ ...prev, instagram: e.target.value }))}
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Facebook className="w-4 h-4 text-blue-500" />
                        Facebook page
                      </Label>
                      <Input
                        placeholder="Your page name or URL"
                        value={socialHandles.facebook}
                        onChange={(e) => setSocialHandles(prev => ({ ...prev, facebook: e.target.value }))}
                        className="mt-1.5"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <TikTokIcon className="w-4 h-4" />
                        TikTok handle
                      </Label>
                      <Input
                        placeholder="@yourusername"
                        value={socialHandles.tiktok}
                        onChange={(e) => setSocialHandles(prev => ({ ...prev, tiktok: e.target.value }))}
                        className="mt-1.5"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-foreground">AI Market Research</p>
                        <p className="text-sm text-muted-foreground">
                          We'll analyze your market in {city || "your area"} to give you personalized insights!
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setStep(3)}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button
                      onClick={handleSaveAndResearch}
                      disabled={saving}
                      className="flex-1 bg-gradient-primary shadow-glow"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          Analyze My Market
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 5: Market Research Results */}
              {step === 5 && (
                <motion.div
                  key="step5"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-6"
                >
                  <div className="text-center mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-lg">
                      <TrendingUp className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-2xl md:text-3xl font-serif font-normal text-foreground mb-2 tracking-tight">
                      Your Market Insights
                    </h2>
                    <p className="text-muted-foreground">
                      Personalized for {city}
                      {selectedSpecialties.length > 0 && (
                        <span> • {selectedSpecialties.map(id => specialties.find(s => s.id === id)?.label).join(", ")}</span>
                      )}
                    </p>
                  </div>

                  {researchLoading ? (
                    <div className="py-12 flex flex-col items-center gap-4">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full bg-primary/20 animate-ping absolute inset-0" />
                        <div className="w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center relative">
                          <Sparkles className="w-8 h-8 text-white animate-pulse" />
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="font-medium text-foreground">Researching your market...</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Analyzing trends, competition & content opportunities
                        </p>
                      </div>
                    </div>
                  ) : marketResearch ? (
                    <div className="space-y-4">
                      {/* Market Snapshot */}
                      {marketResearch.marketSnapshot && (
                        <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                          <div className="flex items-center gap-2 mb-2">
                            <MapPinned className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium">Market Snapshot</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{marketResearch.marketSnapshot}</p>
                        </div>
                      )}

                      {/* Avg Price & Hot Areas */}
                      <div className="grid grid-cols-2 gap-3">
                        {marketResearch.avgHomePrice && (
                          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                            <Home className="w-5 h-5 text-emerald-500 mb-2" />
                            <p className="text-xs text-muted-foreground">Avg. Home Price</p>
                            <p className="font-bold text-foreground">{marketResearch.avgHomePrice}</p>
                          </div>
                        )}
                        {marketResearch.hotNeighborhoods && marketResearch.hotNeighborhoods.length > 0 && (
                          <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
                            <TrendingUp className="w-5 h-5 text-orange-500 mb-2" />
                            <p className="text-xs text-muted-foreground">Hot Areas</p>
                            <p className="font-medium text-foreground text-sm truncate">
                              {marketResearch.hotNeighborhoods.slice(0, 2).join(", ")}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Content Ideas */}
                      {marketResearch.topContentIdeas && marketResearch.topContentIdeas.length > 0 && (
                        <div className="p-4 rounded-xl bg-primary/10 border border-primary/30">
                          <div className="flex items-center gap-2 mb-3">
                            <Lightbulb className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium">Content Ideas For You</span>
                          </div>
                          <div className="space-y-2">
                            {marketResearch.topContentIdeas.slice(0, 4).map((idea, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm">
                                <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                                  <span className="text-xs font-medium text-primary">{i + 1}</span>
                                </div>
                                <span className="text-muted-foreground">{idea}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Unique Angle */}
                      {marketResearch.uniqueAngle && (
                        <div className="p-4 rounded-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30">
                          <div className="flex items-center gap-2 mb-2">
                            <Target className="w-4 h-4 text-purple-500" />
                            <span className="text-sm font-medium">Your Unique Edge</span>
                          </div>
                          <p className="text-sm text-muted-foreground">{marketResearch.uniqueAngle}</p>
                        </div>
                      )}

                      {researchError && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={fetchMarketResearch}
                          className="w-full text-muted-foreground"
                        >
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Retry Research
                        </Button>
                      )}
                    </div>
                  ) : null}

                  <Button
                    onClick={onComplete}
                    disabled={researchLoading}
                    className="w-full bg-gradient-primary shadow-glow"
                    size="lg"
                  >
                    {researchLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Please wait...
                      </>
                    ) : (
                      <>
                        Start Creating Content
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Skip option */}
        {step < 4 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mt-4"
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={onComplete}
              className="text-muted-foreground hover:text-foreground"
            >
              Skip for now
            </Button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
