import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Draft state for video generator - auto-saved to localStorage
export interface VideoLiteDraft {
  // Step 1: Details
  listingDetails: {
    address?: string;
    price?: string;
    bedrooms?: string;
    bathrooms?: string;
    sqft?: string;
    description?: string;
  };
  
  // Step 2: Photos
  images: string[];
  
  // Step 3: Timing & Style
  slideDuration: number;
  aspectRatio: string;
  transition: string;
  motionMode: string;
  motionIntensity: string;
  reduceMotion: boolean;
  roundedCorners: boolean;
  blurBackground: boolean;
  
  // Step 4: Branding
  showEndCard: boolean;
  endCardTemplate: string;
  showLogoOverlay: boolean;
  logoPosition: string;
  showAgentBadge: boolean;
  badgePosition: string;
  endConfig: {
    agentName: string;
    title: string;
    phone: string;
    email: string;
    brokerage: string;
    headshotUrl: string | null;
    logoUrl: string | null;
    callToAction: string;
    ctaUrl: string;
  };
  
  // Step 5: Export
  selectedPreset: string;
  coverSource: string;
  
  // Meta
  currentStep: number;
  lastSaved: string;
}

const STORAGE_KEY = 'video_lite_draft';
const DEBOUNCE_MS = 500;

export function useVideoLiteDraft() {
  const { user } = useAuth();
  const [draft, setDraft] = useState<VideoLiteDraft | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Get storage key (user-specific if logged in)
  const getStorageKey = useCallback(() => {
    return user ? `${STORAGE_KEY}_${user.id}` : STORAGE_KEY;
  }, [user]);

  // Load draft on mount
  useEffect(() => {
    const key = getStorageKey();
    const stored = localStorage.getItem(key);
    
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as VideoLiteDraft;
        // Check if draft is less than 24 hours old
        const lastSaved = new Date(parsed.lastSaved);
        const now = new Date();
        const hoursDiff = (now.getTime() - lastSaved.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff < 24) {
          setDraft(parsed);
        } else {
          // Clear stale draft
          localStorage.removeItem(key);
        }
      } catch (e) {
        console.error('Failed to parse draft:', e);
        localStorage.removeItem(key);
      }
    }
    
    setHasLoaded(true);
  }, [getStorageKey]);

  // Auto-save draft with debounce
  const saveDraft = useCallback((newDraft: Partial<VideoLiteDraft>) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      const key = getStorageKey();
      const merged: VideoLiteDraft = {
        ...draft,
        ...newDraft,
        lastSaved: new Date().toISOString(),
      } as VideoLiteDraft;
      
      try {
        localStorage.setItem(key, JSON.stringify(merged));
        setDraft(merged);
      } catch (e) {
        console.error('Failed to save draft:', e);
      }
    }, DEBOUNCE_MS);
  }, [draft, getStorageKey]);

  // Clear draft (after successful video generation or manual clear)
  const clearDraft = useCallback(() => {
    const key = getStorageKey();
    localStorage.removeItem(key);
    setDraft(null);
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
  }, [getStorageKey]);

  // Check if there's a resumable draft
  const hasDraft = draft !== null && (draft.images?.length > 0 || draft.listingDetails?.address);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  return {
    draft,
    hasLoaded,
    hasDraft,
    saveDraft,
    clearDraft,
  };
}
