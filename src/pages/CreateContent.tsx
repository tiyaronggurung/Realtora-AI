import { useState, useEffect } from "react";
import { Sparkles, Bookmark, Palette, Calendar } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ContentCreationFlow } from "@/components/content/ContentCreationFlow";
import { useNavigate, useLocation } from "react-router-dom";
import { useContentGeneration } from "@/contexts/ContentGenerationContext";
import { toast } from "sonner";

interface LocationState {
  prefillHook?: string;
  prefillPrompt?: string;
  prefillMedia?: string[];
  prefillDescription?: string;
  prefillCategory?: string;
  templateId?: string;
  templateStyle?: string;
  templateName?: string;
  templateHashtags?: string[];
  listingContext?: {
    address: string;
    price: string;
    listingType: string;
  };
}

interface ActiveTemplate {
  id?: string;
  name: string;
  style?: string;
}

export default function CreateContent() {
  const [activeTemplate, setActiveTemplate] = useState<ActiveTemplate | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState | null;
  const { resetGeneration } = useContentGeneration();
  
  // Extract prefill data from navigation state
  const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined);
  const [initialMedia, setInitialMedia] = useState<string[] | undefined>(undefined);
  
  useEffect(() => {
    // Handle listing agent prefill
    if (locationState?.prefillPrompt) {
      setInitialPrompt(locationState.prefillPrompt);
      if (locationState.prefillMedia && locationState.prefillMedia.length > 0) {
        setInitialMedia(locationState.prefillMedia);
      }
      
      if (locationState.listingContext) {
        toast.success(`Listing loaded: ${locationState.listingContext.address}`);
      }
      
      // Clear the location state to prevent re-triggering
      navigate(location.pathname, { replace: true, state: null });
      return;
    }
    
    // Handle template/suggestion prefill
    if (locationState?.prefillHook) {
      // Build a prompt from the suggestion/template, including hashtags if present
      let prompt = locationState.prefillHook;
      
      // Append hashtags if available
      if (locationState.templateHashtags && locationState.templateHashtags.length > 0) {
        const hashtagsStr = locationState.templateHashtags.join(" ");
        prompt = `${prompt}\n\n${hashtagsStr}`;
      }
      
      setInitialPrompt(prompt);
      
      // If coming from template, show the template info
      if (locationState.templateName) {
        setActiveTemplate({
          id: locationState.templateId,
          name: locationState.templateName,
          style: locationState.templateStyle,
        });
        toast.success(`Template "${locationState.templateName}" applied!`);
      }
      
      // Clear the location state to prevent re-triggering
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [locationState, navigate, location.pathname]);

  const handleSchedule = (content: any, platforms: string[], date?: Date) => {
    console.log("Content scheduled:", { content, platforms, date });
  };

  return (
    <DashboardLayout>
      <div className="w-full max-w-4xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-6 px-0">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
                <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-accent flex-shrink-0" />
                Create Content
              </h1>
              {activeTemplate && (
                <Badge variant="secondary" className="gap-1 text-xs">
                  <Palette className="w-3 h-3" />
                  {activeTemplate.name}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {activeTemplate 
                ? `Using "${activeTemplate.name}" style` 
                : "Describe your idea — we prepare everything automatically"}
            </p>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            {/* Saved button - navigates to saved page */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate("/dashboard/saved")}
              className="text-xs md:text-sm"
            >
              <Bookmark className="w-4 h-4 md:mr-2" />
              <span className="hidden sm:inline">Saved</span>
            </Button>
            {/* Scheduled button - navigates to scheduled page */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate("/dashboard/scheduled")}
              className="text-xs md:text-sm"
            >
              <Calendar className="w-4 h-4 md:mr-2" />
              <span className="hidden sm:inline">Scheduled</span>
            </Button>
          </div>
        </div>

        {/* Main Content - Always show creation flow */}
        <ContentCreationFlow onSchedule={handleSchedule} initialPrompt={initialPrompt} initialMedia={initialMedia} templateId={activeTemplate?.id} />
      </div>
    </DashboardLayout>
  );
}