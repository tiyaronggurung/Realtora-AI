import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface LeadPage {
  id: string;
  slug: string;
  agent_name: string | null;
  agent_title: string | null;
  agent_phone: string | null;
  agent_email: string | null;
  headshot_url: string | null;
  logo_url: string | null;
  brokerage: string | null;
  cta_text: string | null;
  cta_url: string | null;
  property_address: string | null;
  is_active: boolean;
  views_count: number;
  created_at: string;
}

export interface LeadSubmission {
  id: string;
  lead_page_id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  source: string | null;
  created_at: string;
}

interface CreateLeadPageParams {
  videoJobId?: string;
  agentName: string;
  agentTitle?: string;
  agentPhone?: string;
  agentEmail?: string;
  headshotUrl?: string | null;
  logoUrl?: string | null;
  brokerage?: string;
  ctaText?: string;
  ctaUrl?: string;
  propertyAddress?: string;
}

// Generate a short, unique slug
function generateSlug(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function useVideoLeads() {
  const { user } = useAuth();
  const [leadPages, setLeadPages] = useState<LeadPage[]>([]);
  const [submissions, setSubmissions] = useState<LeadSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalLeads, setTotalLeads] = useState(0);

  // Fetch user's lead pages
  const fetchLeadPages = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("video_lead_pages")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      setLeadPages((data || []) as LeadPage[]);
    } catch (err) {
      console.error("Error fetching lead pages:", err);
    }
  }, [user]);

  // Fetch lead submissions for user's pages
  const fetchSubmissions = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error, count } = await supabase
        .from("video_lead_submissions")
        .select("*", { count: "exact" })
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      
      if (error) throw error;
      setSubmissions((data || []) as LeadSubmission[]);
      setTotalLeads(count || 0);
    } catch (err) {
      console.error("Error fetching submissions:", err);
    }
  }, [user]);

  // Create a new lead page
  const createLeadPage = async (params: CreateLeadPageParams): Promise<LeadPage | null> => {
    if (!user) {
      toast.error("Please sign in to create a lead page");
      return null;
    }

    try {
      const slug = generateSlug();
      
      const { data, error } = await supabase
        .from("video_lead_pages")
        .insert({
          user_id: user.id,
          video_job_id: params.videoJobId || null,
          slug,
          agent_name: params.agentName,
          agent_title: params.agentTitle || null,
          agent_phone: params.agentPhone || null,
          agent_email: params.agentEmail || null,
          headshot_url: params.headshotUrl || null,
          logo_url: params.logoUrl || null,
          brokerage: params.brokerage || null,
          cta_text: params.ctaText || "Get in Touch",
          cta_url: params.ctaUrl || null,
          property_address: params.propertyAddress || null,
        })
        .select()
        .single();
      
      if (error) throw error;
      
      await fetchLeadPages();
      return data as LeadPage;
    } catch (err) {
      console.error("Error creating lead page:", err);
      toast.error("Failed to create lead page");
      return null;
    }
  };

  // Submit a lead (public, no auth required)
  const submitLead = async (
    leadPageId: string,
    agentUserId: string,
    data: {
      name?: string;
      email?: string;
      phone?: string;
      message?: string;
      source?: string;
    }
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("video_lead_submissions")
        .insert({
          lead_page_id: leadPageId,
          user_id: agentUserId,
          name: data.name || null,
          email: data.email || null,
          phone: data.phone || null,
          message: data.message || null,
          source: data.source || "video",
        });
      
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Error submitting lead:", err);
      return false;
    }
  };

  // Log analytics events for leads
  const logLeadEvent = async (
    eventName: "lead_click" | "lead_submit" | "lead_page_view",
    props?: Record<string, unknown>
  ) => {
    try {
      // For public events, we still try to log but may not have a user
      const userId = user?.id;
      if (!userId) return; // Can't log without a user for now
      
      await supabase.from("analytics_events").insert([{
        user_id: userId,
        event_name: `video_lite_${eventName}`,
        event_props: (props || {}) as Record<string, string | number | boolean | null>,
      }]);
    } catch (err) {
      // Silently fail for analytics
      console.warn("Analytics event failed:", err);
    }
  };

  // Get lead page by slug (public)
  const getLeadPageBySlug = async (slug: string): Promise<(LeadPage & { user_id: string }) | null> => {
    try {
      const { data, error } = await supabase
        .from("video_lead_pages")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .single();
      
      if (error || !data) return null;
      
      // Increment view count
      await supabase
        .from("video_lead_pages")
        .update({ views_count: (data.views_count || 0) + 1 })
        .eq("id", data.id);
      
      return data as LeadPage & { user_id: string };
    } catch (err) {
      console.error("Error fetching lead page:", err);
      return null;
    }
  };

  // Initial fetch
  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      await Promise.all([fetchLeadPages(), fetchSubmissions()]);
      setIsLoading(false);
    };
    
    if (user) {
      load();
    } else {
      setIsLoading(false);
    }
  }, [user, fetchLeadPages, fetchSubmissions]);

  return {
    leadPages,
    submissions,
    totalLeads,
    isLoading,
    createLeadPage,
    submitLead,
    logLeadEvent,
    getLeadPageBySlug,
    refreshLeadPages: fetchLeadPages,
    refreshSubmissions: fetchSubmissions,
  };
}
