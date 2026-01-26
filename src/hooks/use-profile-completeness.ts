import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface ProfileField {
  key: string;
  label: string;
  completed: boolean;
}

interface ProfileCompleteness {
  isComplete: boolean;
  isLoading: boolean;
  hasProfile: boolean;
  percentage: number;
  fields: ProfileField[];
  missingFields: string[];
}

export function useProfileCompleteness(): ProfileCompleteness {
  const { user } = useAuth();
  const [isComplete, setIsComplete] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [percentage, setPercentage] = useState(100);
  const [fields, setFields] = useState<ProfileField[]>([]);
  const [missingFields, setMissingFields] = useState<string[]>([]);

  useEffect(() => {
    async function checkProfile() {
      if (!user) {
        setIsLoading(false);
        return;
      }

      try {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("display_name, service_areas, specialties, brand_tone, headshot_url, social_instagram, social_facebook, social_tiktok")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) {
          console.error("Error checking profile:", error);
          setIsComplete(true);
          setIsLoading(false);
          return;
        }

        // Define all profile fields to check
        const fieldChecks: ProfileField[] = [
          { 
            key: "name", 
            label: "Display name", 
            completed: !!profile?.display_name?.trim() 
          },
          { 
            key: "location", 
            label: "Service area", 
            completed: !!(profile?.service_areas && profile.service_areas.length > 0) 
          },
          { 
            key: "specialties", 
            label: "Specialties", 
            completed: !!(profile?.specialties && profile.specialties.length > 0) 
          },
          { 
            key: "brand_tone", 
            label: "Brand voice", 
            completed: !!profile?.brand_tone 
          },
          { 
            key: "headshot", 
            label: "Profile photo", 
            completed: !!profile?.headshot_url 
          },
          { 
            key: "social", 
            label: "Social account", 
            completed: !!(profile?.social_instagram || profile?.social_facebook || profile?.social_tiktok) 
          },
        ];

        setFields(fieldChecks);
        
        const completedCount = fieldChecks.filter(f => f.completed).length;
        const totalFields = fieldChecks.length;
        const pct = Math.round((completedCount / totalFields) * 100);
        
        setPercentage(pct);
        setMissingFields(fieldChecks.filter(f => !f.completed).map(f => f.label));
        setHasProfile(!!profile);
        
        // Core requirements: name and location
        const hasName = !!profile?.display_name?.trim();
        const hasLocation = profile?.service_areas && profile.service_areas.length > 0;
        setIsComplete(hasName && hasLocation);
        
      } catch (error) {
        console.error("Error checking profile completeness:", error);
        setIsComplete(true);
      } finally {
        setIsLoading(false);
      }
    }

    checkProfile();
  }, [user]);

  return { isComplete, isLoading, hasProfile, percentage, fields, missingFields };
}
