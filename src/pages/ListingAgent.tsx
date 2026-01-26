import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Home,
  Sparkles,
  FileText,
  Share2,
  TrendingUp,
  CheckCircle,
  Zap,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PropertyDetailsForm, PropertyDetails } from "@/components/listing/PropertyDetailsForm";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const benefits = [
  {
    icon: Zap,
    title: "Instant Content",
    description: "Generate captions, hooks, and hashtags in seconds",
  },
  {
    icon: Share2,
    title: "Multi-Platform",
    description: "Optimized for Instagram, Facebook, TikTok & more",
  },
  {
    icon: TrendingUp,
    title: "High Engagement",
    description: "AI-crafted content designed to attract buyers",
  },
  {
    icon: FileText,
    title: "Your Brand Voice",
    description: "Matches your tone, style, and CTA preferences",
  },
];

function buildListingPrompt(details: PropertyDetails): string {
  const listingTypeLabels: Record<PropertyDetails["listingType"], string> = {
    new: "New Listing",
    just_sold: "Just Sold",
    price_reduced: "Price Reduced",
    open_house: "Open House",
    coming_soon: "Coming Soon",
  };

  const parts: string[] = [];

  // Core listing info
  parts.push(`${listingTypeLabels[details.listingType]} post`);
  
  if (details.address) {
    const fullAddress = [details.address, details.city, details.state, details.zipCode]
      .filter(Boolean)
      .join(", ");
    parts.push(`for ${fullAddress}`);
  }

  if (details.price) {
    parts.push(`listed at ${details.price}`);
  }

  // Property specs
  const specs: string[] = [];
  if (details.bedrooms) specs.push(`${details.bedrooms} bed`);
  if (details.bathrooms) specs.push(`${details.bathrooms} bath`);
  if (details.squareFeet) specs.push(`${details.squareFeet} sq ft`);
  if (details.yearBuilt) specs.push(`built in ${details.yearBuilt}`);
  if (specs.length > 0) {
    parts.push(`(${specs.join(", ")})`);
  }

  if (details.propertyType && details.propertyType !== "Single Family Home") {
    parts.push(`- ${details.propertyType}`);
  }

  if (details.neighborhood) {
    parts.push(`in ${details.neighborhood}`);
  }

  if (details.highlights) {
    parts.push(`- Key features: ${details.highlights}`);
  }

  return parts.join(" ");
}

export default function ListingAgent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async (details: PropertyDetails, mediaUrls: string[]) => {
    if (!user) {
      toast.error("Please sign in to generate content");
      return;
    }

    setIsGenerating(true);
    
    try {
      const prompt = buildListingPrompt(details);
      
      // Navigate to create page with the listing context
      navigate("/dashboard/create", {
        state: {
          prefillPrompt: prompt,
          prefillMedia: mediaUrls,
          listingContext: details,
        },
      });

      toast.success("Listing details loaded! Generating content...");
    } catch (error) {
      console.error("Error preparing listing content:", error);
      toast.error("Failed to prepare listing content");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <Badge className="mb-4 bg-gradient-to-r from-primary to-accent text-primary-foreground">
            <Sparkles className="w-3 h-3 mr-1" />
            AI-Powered
          </Badge>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Listing Agent
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Turn your property details into scroll-stopping social media content. 
            Enter your listing info and let AI do the rest.
          </p>
        </motion.div>

        {/* Benefits Row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          {benefits.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + index * 0.05 }}
              className="p-3 rounded-lg bg-secondary/30 text-center"
            >
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center mx-auto mb-2">
                <benefit.icon className="w-4 h-4 text-primary" />
              </div>
              <h3 className="text-sm font-medium text-foreground">{benefit.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{benefit.description}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Property Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <PropertyDetailsForm 
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
          />
        </motion.div>

        {/* How It Works */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-gradient-to-br from-accent/5 to-transparent">
            <CardHeader>
              <CardTitle className="text-base">How It Works</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { step: "1", title: "Enter Details", desc: "Add your property info and photos" },
                  { step: "2", title: "AI Generates", desc: "Get 5 content variations instantly" },
                  { step: "3", title: "Post & Win", desc: "Edit, schedule, and publish" },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-primary">{item.step}</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-foreground">{item.title}</h4>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Legal Note */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-xs text-center text-muted-foreground"
        >
          <CheckCircle className="w-3 h-3 inline mr-1" />
          Your data stays private. No third-party listing services required.
        </motion.p>
      </div>
    </DashboardLayout>
  );
}
