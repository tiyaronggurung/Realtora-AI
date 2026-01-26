import { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

// Carousel slide structure for multi-slide content
export interface CarouselSlideContent {
  id: number;
  imageUrl?: string;
  headline?: string;
  subheadline?: string;
  slideType?: "cover" | "feature" | "testimonial" | "stats" | "cta";
  imagePrompt?: string; // AI prompt used to generate the slide image
}

export interface GeneratedContent {
  id?: string;
  hook: string;
  script: string;
  caption: string;
  hashtags: string[];
  impactScore: number;
  mediaUrl?: string;
  thumbnail?: string;
  contentType: "video" | "image" | "carousel" | "ai-reel" | "slideshow";
  mediaSource?: "ai-enhanced" | "ai-generated" | "user-original" | "user-edited" | "none" | "luma-ai";
  // Visual style metadata for filtering/display
  styleName?: string;
  styleId?: string;
  // Carousel slides - 5 slides per content option (1 main cover + 4 additional)
  carouselSlides?: CarouselSlideContent[];
}

export interface SelectedMediaItem {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
}

interface ContentGenerationState {
  // Generation state
  isGenerating: boolean;
  generatedContent: GeneratedContent | null;
  alternatives: GeneratedContent[];
  prompt: string;
  selectedContentType: string;
  selectedPlatforms: string[];
  editedCaption: string;
  selectedMedia: SelectedMediaItem[];
  selectedImageStyle: string;
  mediaSource: "ai" | "library" | "ai-select";
  generatingStep: number;
}

interface ContentGenerationContextValue extends ContentGenerationState {
  // Setters
  setIsGenerating: (value: boolean) => void;
  setGeneratedContent: (content: GeneratedContent | null) => void;
  setAlternatives: (alts: GeneratedContent[]) => void;
  setPrompt: (prompt: string) => void;
  setSelectedContentType: (type: string) => void;
  setSelectedPlatforms: (platforms: string[]) => void;
  setEditedCaption: (caption: string) => void;
  setSelectedMedia: (media: SelectedMediaItem[]) => void;
  setSelectedImageStyle: (style: string) => void;
  setMediaSource: (source: "ai" | "library" | "ai-select") => void;
  setGeneratingStep: (step: number) => void;
  
  // Actions
  resetGeneration: () => void;
  prepareForNewGeneration: () => void;
  hasActiveGeneration: boolean;
}

const defaultState: ContentGenerationState = {
  isGenerating: false,
  generatedContent: null,
  alternatives: [],
  prompt: "",
  selectedContentType: "image",
  selectedPlatforms: ["facebook"],
  editedCaption: "",
  selectedMedia: [],
  selectedImageStyle: "professional",
  mediaSource: "ai",
  generatingStep: 0,
};

const ContentGenerationContext = createContext<ContentGenerationContextValue | null>(null);

const getStorageKey = (userId: string | null) => 
  userId ? `realtora-content-generation-state:${userId}` : null;

export function ContentGenerationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ContentGenerationState>(defaultState);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const initializedRef = useRef(false);

  // Listen for auth changes and reset state when user changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const newUserId = session?.user?.id ?? null;
      
      if (newUserId !== currentUserId) {
        // User changed - reset state and load new user's data
        if (newUserId) {
          const storageKey = getStorageKey(newUserId);
          if (storageKey) {
            try {
              const saved = sessionStorage.getItem(storageKey);
              if (saved) {
                const parsed = JSON.parse(saved);
                setState({ ...parsed, isGenerating: false });
              } else {
                setState(defaultState);
              }
            } catch {
              setState(defaultState);
            }
          }
        } else {
          // Logged out - clear state
          setState(defaultState);
        }
        setCurrentUserId(newUserId);
      }
    });

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      const userId = session?.user?.id ?? null;
      setCurrentUserId(userId);
      
      if (userId && !initializedRef.current) {
        initializedRef.current = true;
        const storageKey = getStorageKey(userId);
        if (storageKey) {
          try {
            const saved = sessionStorage.getItem(storageKey);
            if (saved) {
              const parsed = JSON.parse(saved);
              setState({ ...parsed, isGenerating: false });
            }
          } catch {
            // ignore
          }
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [currentUserId]);

  // Persist state to sessionStorage whenever it changes (user-specific key, excluding large media data)
  useEffect(() => {
    if (typeof window === "undefined" || state.isGenerating || !currentUserId) return;
    
    const storageKey = getStorageKey(currentUserId);
    if (!storageKey) return;

    try {
      // Strip mediaUrl from generated content to avoid quota errors (base64 images are huge)
      const stateToSave = {
        ...state,
        generatedContent: state.generatedContent 
          ? { ...state.generatedContent, mediaUrl: undefined } 
          : null,
        alternatives: state.alternatives.map(alt => ({ ...alt, mediaUrl: undefined })),
      };
      sessionStorage.setItem(storageKey, JSON.stringify(stateToSave));
    } catch (e) {
      // If storage still fails, just clear it - not critical
      console.warn("Failed to save content generation state:", e);
      sessionStorage.removeItem(storageKey);
    }
  }, [state, currentUserId]);

  const setIsGenerating = useCallback((value: boolean) => {
    setState(prev => ({ ...prev, isGenerating: value }));
  }, []);

  const setGeneratedContent = useCallback((content: GeneratedContent | null) => {
    setState(prev => ({ ...prev, generatedContent: content }));
  }, []);

  const setAlternatives = useCallback((alts: GeneratedContent[]) => {
    setState(prev => ({ ...prev, alternatives: alts }));
  }, []);

  const setPrompt = useCallback((prompt: string) => {
    setState(prev => ({ ...prev, prompt }));
  }, []);

  const setSelectedContentType = useCallback((type: string) => {
    setState(prev => ({ ...prev, selectedContentType: type }));
  }, []);

  const setSelectedPlatforms = useCallback((platforms: string[]) => {
    setState(prev => ({ ...prev, selectedPlatforms: platforms }));
  }, []);

  const setEditedCaption = useCallback((caption: string) => {
    setState(prev => ({ ...prev, editedCaption: caption }));
  }, []);

  const setSelectedMedia = useCallback((media: SelectedMediaItem[]) => {
    setState(prev => ({ ...prev, selectedMedia: media }));
  }, []);

  const setSelectedImageStyle = useCallback((style: string) => {
    setState(prev => ({ ...prev, selectedImageStyle: style }));
  }, []);

  const setMediaSource = useCallback((source: "ai" | "library" | "ai-select") => {
    setState(prev => ({ ...prev, mediaSource: source }));
  }, []);

  const setGeneratingStep = useCallback((step: number) => {
    setState(prev => ({ ...prev, generatingStep: step }));
  }, []);

  const resetGeneration = useCallback(() => {
    setState(defaultState);
    if (typeof window !== "undefined" && currentUserId) {
      const storageKey = getStorageKey(currentUserId);
      if (storageKey) sessionStorage.removeItem(storageKey);
    }
  }, [currentUserId]);

  // Clear cached state when starting a fresh generation to prevent stale data issues
  // Does NOT touch isGenerating - that's set separately by the caller
  const prepareForNewGeneration = useCallback(() => {
    setState(prev => ({
      ...prev,
      generatedContent: null,
      alternatives: [],
      generatingStep: 0,
    }));
    if (typeof window !== "undefined" && currentUserId) {
      const storageKey = getStorageKey(currentUserId);
      if (storageKey) sessionStorage.removeItem(storageKey);
    }
  }, [currentUserId]);

  const hasActiveGeneration = state.generatedContent !== null || state.isGenerating;

  return (
    <ContentGenerationContext.Provider
      value={{
        ...state,
        setIsGenerating,
        setGeneratedContent,
        setAlternatives,
        setPrompt,
        setSelectedContentType,
        setSelectedPlatforms,
        setEditedCaption,
        setSelectedMedia,
        setSelectedImageStyle,
        setMediaSource,
        setGeneratingStep,
        resetGeneration,
        prepareForNewGeneration,
        hasActiveGeneration,
      }}
    >
      {children}
    </ContentGenerationContext.Provider>
  );
}

export function useContentGeneration() {
  const context = useContext(ContentGenerationContext);
  if (!context) {
    throw new Error("useContentGeneration must be used within a ContentGenerationProvider");
  }
  return context;
}
