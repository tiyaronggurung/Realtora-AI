import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LucideIcon, Zap, PartyPopper, Home, DoorOpen, TrendingDown, BarChart3, MapPin, Lightbulb, BadgeDollarSign, Calendar, Rocket, Sparkles, Globe, Loader2, AlertCircle } from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  Zap,
  PartyPopper,
  Home,
  DoorOpen,
  TrendingDown,
  BarChart3,
  MapPin,
  Lightbulb,
  BadgeDollarSign,
  Calendar,
  Rocket,
  Globe,
};
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { PowerUpResultScreen } from "./PowerUpResultScreen";
import { WhyThisPanel } from "./WhyThisPanel";
import { SmartInputField } from "./SmartInputField";
import { ExecutionProgress } from "./ExecutionProgress";

// Field validation types
interface FieldValidation {
  isValid: boolean;
  error?: string;
}

// Check if field is a property address field
const isAddressField = (label: string): boolean => {
  const addressKeywords = ["property address", "street address", "listing address", "home address"];
  return addressKeywords.some(keyword => label.toLowerCase().includes(keyword));
};

// Check if field is a price field
const isPriceField = (label: string): boolean => {
  const priceKeywords = ["price", "cost", "amount", "value", "budget"];
  return priceKeywords.some(keyword => label.toLowerCase().includes(keyword));
};

// Validate address field
const validateAddress = (value: string): FieldValidation => {
  if (!value || value.trim() === "") {
    return { isValid: false, error: "Address is required" };
  }
  // Basic address validation: should contain a number and at least 2 words
  const trimmed = value.trim();
  const hasNumber = /\d/.test(trimmed);
  const wordCount = trimmed.split(/\s+/).length;
  
  if (!hasNumber) {
    return { isValid: false, error: "Address should include a street number" };
  }
  if (wordCount < 2) {
    return { isValid: false, error: "Please enter a complete address" };
  }
  // Should have city/state portion (comma or multiple parts)
  if (!trimmed.includes(",") && wordCount < 4) {
    return { isValid: false, error: "Include city and state (e.g., 123 Main St, Austin, TX)" };
  }
  return { isValid: true };
};

// Validate price field
const validatePrice = (value: string): FieldValidation => {
  if (!value || value.trim() === "") {
    return { isValid: false, error: "Price is required" };
  }
  // Extract numeric value
  const numericValue = value.replace(/[^0-9.]/g, "");
  const parsed = parseFloat(numericValue);
  
  if (isNaN(parsed)) {
    return { isValid: false, error: "Please enter a valid price" };
  }
  if (parsed <= 0) {
    return { isValid: false, error: "Price must be greater than $0" };
  }
  if (parsed < 1000) {
    return { isValid: false, error: "Price seems too low. Did you mean $" + (parsed * 1000).toLocaleString() + "?" };
  }
  if (parsed > 1000000000) {
    return { isValid: false, error: "Price exceeds maximum allowed value" };
  }
  return { isValid: true };
};

interface PowerUpDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  action_type: string;
  config: Record<string, unknown>;
}

interface PowerUpExecutionModalProps {
  powerUp: PowerUpDefinition | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ProfileData {
  display_name: string | null;
  service_areas: string[] | null;
  specialties: string[] | null;
}

// Parse location into components (city, state)
const parseLocation = (location: string): { city: string; state: string; full: string } => {
  const parts = location.split(",").map(p => p.trim());
  if (parts.length >= 2) {
    return { city: parts[0], state: parts[1], full: location };
  }
  return { city: location, state: "", full: location };
};

// Smart suggestions based on field label
const getSmartSuggestions = (label: string, profile: ProfileData | null): string[] => {
  const suggestions: Record<string, string[]> = {
    "Target Audience": ["First-time home buyers", "Empty nesters downsizing", "Relocating families", "Real estate investors"],
    "Focus Area (optional)": ["Inventory levels & days on market", "Price trends & appreciation", "Buyer demand & competition"],
    "Highlights (optional)": ["Top-rated schools nearby", "Walking distance to restaurants", "New development projects", "Low crime rates"],
    "Specific Topic (optional)": ["How to prepare for inspection", "Understanding closing costs", "Negotiation strategies", "Mortgage pre-approval tips"],
  };
  
  // Add location-based suggestions if profile has service areas
  if (profile?.service_areas && profile.service_areas.length > 0) {
    const locationFields = ["Location/Neighborhood", "City/Region", "Location/Market", "Neighborhood Name"];
    if (locationFields.some(f => label.includes(f.split("/")[0]) || label.includes(f.split("/")[1] || ""))) {
      return profile.service_areas.slice(0, 4);
    }
  }
  
  return suggestions[label] || [];
};

// Auto-fill values based on profile data and field label
const getAutoFillValue = (label: string, profile: ProfileData | null): string | undefined => {
  if (!profile?.service_areas || profile.service_areas.length === 0) return undefined;
  
  const primaryLocation = profile.service_areas[0];
  const parsed = parseLocation(primaryLocation);
  const labelLower = label.toLowerCase();
  
  // Full location fields
  if (labelLower.includes("location") || 
      labelLower.includes("market") ||
      labelLower.includes("city/region")) {
    return primaryLocation;
  }
  
  // Neighborhood/City only
  if (labelLower.includes("neighborhood") || 
      labelLower.includes("city")) {
    return parsed.city;
  }
  
  // State field
  if (labelLower.includes("state")) {
    return parsed.state || undefined;
  }
  
  // Address fields - provide city/state suffix for convenience
  if (labelLower.includes("address")) {
    // Don't auto-fill full address, but could suggest the city/state part
    return undefined;
  }
  
  return undefined;
};

// Define which fields are required for each action type
const requiredFields: Record<string, string[]> = {
  just_sold: ["Property Address", "Sale Price"],
  new_listing: ["Property Address", "Listing Price"],
  open_house: ["Property Address", "Date & Time"],
  price_drop: ["Property Address", "Original Price", "New Price"],
  market_update: ["Location/Neighborhood"],
  neighborhood: ["Neighborhood Name", "City/Region"],
  buyer_tips: ["Target Audience"],
  seller_tips: ["Target Audience"],
  weekly_pack: ["Focus Areas"],
  listing_kit: ["Property Address", "Listing Price"],
  market_research: ["Location/Market"],
};

// Input fields for each action type
const actionInputs: Record<string, { label: string; placeholder: string; type: "text" | "textarea"; required?: boolean }[]> = {
  just_sold: [
    { label: "Property Address", placeholder: "123 Main St, City, State", type: "text", required: true },
    { label: "Sale Price", placeholder: "$500,000", type: "text", required: true },
    { label: "Additional Details (optional)", placeholder: "First-time buyers, quick sale, etc.", type: "textarea" },
  ],
  new_listing: [
    { label: "Property Address", placeholder: "123 Main St, City, State", type: "text", required: true },
    { label: "Listing Price", placeholder: "$450,000", type: "text", required: true },
    { label: "Key Features", placeholder: "3 bed, 2 bath, updated kitchen, large backyard", type: "textarea" },
  ],
  open_house: [
    { label: "Property Address", placeholder: "123 Main St, City, State", type: "text", required: true },
    { label: "Date & Time", placeholder: "Saturday, Jan 15th, 1-4 PM", type: "text", required: true },
    { label: "Special Notes (optional)", placeholder: "Refreshments provided, street parking available", type: "textarea" },
  ],
  price_drop: [
    { label: "Property Address", placeholder: "123 Main St, City, State", type: "text", required: true },
    { label: "Original Price", placeholder: "$500,000", type: "text", required: true },
    { label: "New Price", placeholder: "$475,000", type: "text", required: true },
  ],
  market_update: [
    { label: "Location/Neighborhood", placeholder: "Downtown Austin, TX", type: "text", required: true },
    { label: "Focus Area (optional)", placeholder: "Inventory levels, price trends, buyer demand", type: "textarea" },
  ],
  neighborhood: [
    { label: "Neighborhood Name", placeholder: "West Village", type: "text", required: true },
    { label: "City/Region", placeholder: "Dallas, TX", type: "text", required: true },
    { label: "Highlights (optional)", placeholder: "Parks, restaurants, walkability", type: "textarea" },
  ],
  buyer_tips: [
    { label: "Target Audience", placeholder: "First-time buyers, investors, relocating families", type: "text", required: true },
    { label: "Specific Topic (optional)", placeholder: "Negotiation tips, mortgage process, inspection checklist", type: "textarea" },
  ],
  seller_tips: [
    { label: "Target Audience", placeholder: "Downsizers, upgraders, relocating", type: "text", required: true },
    { label: "Specific Topic (optional)", placeholder: "Staging tips, pricing strategy, timing", type: "textarea" },
  ],
  weekly_pack: [
    { label: "Focus Areas", placeholder: "Market updates, tips, listings, motivation", type: "textarea", required: true },
    { label: "Any Specific Properties to Feature", placeholder: "123 Main St, 456 Oak Ave", type: "textarea" },
  ],
  listing_kit: [
    { label: "Property Address", placeholder: "123 Main St, City, State", type: "text", required: true },
    { label: "Listing Price", placeholder: "$450,000", type: "text", required: true },
    { label: "Key Features & Selling Points", placeholder: "3 bed, 2 bath, renovated, pool, mountain views", type: "textarea" },
  ],
  market_research: [
    { label: "Location/Market", placeholder: "Austin, TX or ZIP code 78701", type: "text", required: true },
    { label: "Research Focus", placeholder: "Market trends, competitor analysis, content ideas, neighborhood info", type: "text" },
  ],
};

const tierConfig = {
  basic: { label: "Quick", color: "bg-muted text-muted-foreground" },
  smart: { label: "Smart", color: "bg-accent/10 text-accent" },
  "multi-step": { label: "Pro", color: "bg-primary/10 text-primary" },
};

export function PowerUpExecutionModal({ powerUp, open, onOpenChange }: PowerUpExecutionModalProps) {
  const { user } = useAuth();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [executing, setExecuting] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [recentUsage, setRecentUsage] = useState<Record<string, string[]>>({});

  // Get action type safely (for hooks that run before early return)
  const actionType = powerUp?.action_type || "";

  // Validate all fields and return errors - MUST be before early return
  const fieldValidations = useMemo(() => {
    if (!actionType) return {};
    
    const validations: Record<string, FieldValidation> = {};
    const fields = actionInputs[actionType] || [];
    
    fields.forEach((field) => {
      const value = inputs[field.label] || "";
      
      if (isAddressField(field.label)) {
        validations[field.label] = validateAddress(value);
      } else if (isPriceField(field.label)) {
        validations[field.label] = validatePrice(value);
      } else if (field.required && (!value || value.trim() === "")) {
        validations[field.label] = { isValid: false, error: `${field.label} is required` };
      } else {
        validations[field.label] = { isValid: true };
      }
    });
    
    return validations;
  }, [inputs, actionType]);

  // Get all validation errors - MUST be before early return
  const validationErrors = useMemo(() => {
    return Object.entries(fieldValidations)
      .filter(([_, validation]) => !validation.isValid && validation.error)
      .map(([fieldLabel, validation]) => ({ field: fieldLabel, error: validation.error! }));
  }, [fieldValidations]);

  // Fetch profile data for auto-fill
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user || !open) return;
      
      const { data } = await supabase
        .from("profiles")
        .select("display_name, service_areas, specialties")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (data) {
        setProfile(data);
      }
    };
    
    fetchProfile();
  }, [user, open]);

  // Fetch recent usage for history suggestions
  useEffect(() => {
    const fetchRecentUsage = async () => {
      if (!user || !powerUp || !open) return;
      
      const { data } = await supabase
        .from("power_ups_usage")
        .select("input_data")
        .eq("user_id", user.id)
        .eq("power_up_id", powerUp.id)
        .order("created_at", { ascending: false })
        .limit(5);
      
      if (data && data.length > 0) {
        const historyByField: Record<string, string[]> = {};
        data.forEach((usage) => {
          const inputData = usage.input_data as Record<string, string> | null;
          if (inputData) {
            Object.entries(inputData).forEach(([key, value]) => {
              if (value && typeof value === "string") {
                if (!historyByField[key]) {
                  historyByField[key] = [];
                }
                if (!historyByField[key].includes(value)) {
                  historyByField[key].push(value);
                }
              }
            });
          }
        });
        setRecentUsage(historyByField);
      }
    };
    
    fetchRecentUsage();
  }, [user, powerUp, open]);

  // Early return after all hooks
  if (!powerUp) return null;

  const IconComponent = iconMap[powerUp.icon] || Zap;
  const fields = actionInputs[powerUp.action_type] || [];
  const tier = tierConfig[powerUp.tier];

  // Check if all required fields are filled
  const getRequiredFieldsForAction = (actionType: string): string[] => {
    return requiredFields[actionType] || [];
  };

  const getMissingRequiredFields = (): string[] => {
    const required = getRequiredFieldsForAction(powerUp.action_type);
    return required.filter((fieldLabel) => {
      const value = inputs[fieldLabel];
      return !value || value.trim() === "";
    });
  };

  const missingFields = getMissingRequiredFields();
  const hasValidationErrors = validationErrors.length > 0;
  const canExecute = missingFields.length === 0 && !hasValidationErrors;

  const handleExecute = async () => {
    if (!user) {
      toast.error("Please log in to use Power-Ups");
      return;
    }

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(", ")}`);
      return;
    }

    if (hasValidationErrors) {
      const firstError = validationErrors[0];
      toast.error(`${firstError.field}: ${firstError.error}`);
      return;
    }

    setExecuting(true);
    let retryCount = 0;
    const maxRetries = 3;
    
    while (retryCount <= maxRetries) {
      try {
        const { data, error } = await supabase.functions.invoke("execute-power-up", {
          body: {
            powerUpId: powerUp.id,
            actionType: powerUp.action_type,
            inputs,
            userId: user.id,
          },
        });

        if (error) throw error;

        setResult(data);
        toast.success("Content generated successfully!");
        return;
      } catch (error) {
        retryCount++;
        console.warn(`[Power-up] Attempt ${retryCount}/${maxRetries} failed:`, error);
        
        if (retryCount > maxRetries) {
          console.error("Power-up execution error after retries:", error);
          toast.error("Failed to generate content", {
            description: "Please check your connection and try again.",
          });
          setExecuting(false);
          return;
        }
        
        // Show retry toast
        toast.info(`Retrying... (${retryCount}/${maxRetries})`);
        
        // Exponential backoff
        const delay = Math.min(1000 * Math.pow(2, retryCount - 1), 5000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  };

  const handleClose = () => {
    setInputs({});
    setResult(null);
    setExecuting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-2.5 rounded-xl bg-gradient-to-br from-accent/20 to-primary/10"
            >
              <IconComponent className="w-5 h-5 text-accent" />
            </motion.div>
            <div className="flex flex-col">
              <span>{powerUp.name}</span>
              <Badge variant="secondary" className={`w-fit text-xs mt-0.5 ${tier.color}`}>
                {tier.label}
              </Badge>
            </div>
          </DialogTitle>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {result ? (
            <PowerUpResultScreen
              result={result}
              powerUp={powerUp}
              onClose={handleClose}
              onCreateAnother={() => {
                setResult(null);
                setInputs({});
                setExecuting(false);
              }}
            />
          ) : executing ? (
            <motion.div
              key="executing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ExecutionProgress isExecuting={executing} />
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="flex-1 overflow-y-auto space-y-5 pb-4">
              <p className="text-sm text-muted-foreground">{powerUp.description}</p>

              {/* Smart input fields */}
              <div className="space-y-4">
                {fields.map((field, index) => {
                  const validation = fieldValidations[field.label];
                  const hasError = validation && !validation.isValid && validation.error && inputs[field.label];
                  
                  return (
                    <motion.div
                      key={field.label}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="space-y-1"
                    >
                      <SmartInputField
                        label={field.label}
                        placeholder={field.placeholder}
                        type={field.type}
                        value={inputs[field.label] || ""}
                        onChange={(value) =>
                          setInputs((prev) => ({ ...prev, [field.label]: value }))
                        }
                        suggestions={getSmartSuggestions(field.label, profile)}
                        recentHistory={recentUsage[field.label] || []}
                        autoFillValue={getAutoFillValue(field.label, profile)}
                        required={field.required}
                      />
                      {hasError && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-xs text-destructive flex items-center gap-1 pl-1"
                        >
                          <AlertCircle className="w-3 h-3" />
                          {validation.error}
                        </motion.p>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {(powerUp.tier === "smart" || powerUp.tier === "multi-step") && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <WhyThisPanel actionType={powerUp.action_type} />
                </motion.div>
              )}

              {/* Required fields hint */}
              {missingFields.length > 0 && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-muted-foreground"
                >
                  <span className="text-destructive">*</span> Required fields: {missingFields.join(", ")}
                </motion.p>
              )}
              </div>

              {/* Sticky action buttons for mobile */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex gap-3 pt-4 mt-auto sticky bottom-0 bg-background border-t border-border -mx-6 px-6 pb-2"
              >
                <Button variant="outline" onClick={handleClose} className="flex-1 h-12">
                  Cancel
                </Button>
                <Button
                  onClick={handleExecute}
                  disabled={executing || !canExecute}
                  className="flex-1 h-12 bg-gradient-to-r from-accent to-accent/80 hover:from-accent/90 hover:to-accent/70 text-accent-foreground shadow-lg shadow-accent/20 disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
