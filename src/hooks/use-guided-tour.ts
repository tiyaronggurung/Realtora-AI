import { useState, useEffect, useCallback } from "react";

const TOUR_STORAGE_KEY = "realtora_guided_tour";

export interface TourStep {
  id: string;
  target: string; // CSS selector for the element to highlight
  title: string;
  description: string;
  emoji: string;
  position?: "top" | "bottom" | "left" | "right";
  action?: {
    label: string;
    path?: string;
  };
}

export const dashboardTourSteps: TourStep[] = [
  {
    id: "welcome",
    target: "[data-tour='create-button']",
    title: "Create Your Content",
    description: "Start here! Click to generate AI-powered posts, reels, and carousels tailored to your brand.",
    emoji: "✨",
    position: "bottom",
  },
  {
    id: "stats",
    target: "[data-tour='stats-grid']",
    title: "Track Your Progress",
    description: "Monitor your content output, scheduled posts, and media library at a glance.",
    emoji: "📊",
    position: "bottom",
  },
  {
    id: "upcoming",
    target: "[data-tour='upcoming-posts']",
    title: "Your Content Queue",
    description: "See all your scheduled posts here. They'll automatically publish at the best times.",
    emoji: "📅",
    position: "right",
  },
  {
    id: "quick-actions",
    target: "[data-tour='quick-actions']",
    title: "Quick Actions",
    description: "Access powerful features like templates, Power-Ups, and more with one click.",
    emoji: "⚡",
    position: "top",
  },
  {
    id: "sidebar",
    target: "[data-tour='sidebar-nav']",
    title: "Navigate the App",
    description: "Explore all features: Calendar, Media Library, Analytics, Settings, and more.",
    emoji: "🧭",
    position: "right",
  },
];

interface TourState {
  hasCompletedTour: boolean;
  currentStep: number;
  isActive: boolean;
}

export function useGuidedTour() {
  const [state, setState] = useState<TourState>({
    hasCompletedTour: false,
    currentStep: 0,
    isActive: false,
  });

  // Load state from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(TOUR_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      setState((prev) => ({
        ...prev,
        hasCompletedTour: parsed.hasCompletedTour || false,
      }));
    }
  }, []);

  const startTour = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isActive: true,
      currentStep: 0,
    }));
  }, []);

  const nextStep = useCallback(() => {
    setState((prev) => {
      const next = prev.currentStep + 1;
      if (next >= dashboardTourSteps.length) {
        // Tour complete
        localStorage.setItem(
          TOUR_STORAGE_KEY,
          JSON.stringify({ hasCompletedTour: true })
        );
        return {
          ...prev,
          isActive: false,
          hasCompletedTour: true,
          currentStep: 0,
        };
      }
      return {
        ...prev,
        currentStep: next,
      };
    });
  }, []);

  const prevStep = useCallback(() => {
    setState((prev) => ({
      ...prev,
      currentStep: Math.max(0, prev.currentStep - 1),
    }));
  }, []);

  const skipTour = useCallback(() => {
    localStorage.setItem(
      TOUR_STORAGE_KEY,
      JSON.stringify({ hasCompletedTour: true })
    );
    setState((prev) => ({
      ...prev,
      isActive: false,
      hasCompletedTour: true,
      currentStep: 0,
    }));
  }, []);

  const resetTour = useCallback(() => {
    localStorage.removeItem(TOUR_STORAGE_KEY);
    setState({
      hasCompletedTour: false,
      currentStep: 0,
      isActive: false,
    });
  }, []);

  const getCurrentStep = useCallback((): TourStep | null => {
    if (!state.isActive) return null;
    return dashboardTourSteps[state.currentStep] || null;
  }, [state.isActive, state.currentStep]);

  return {
    ...state,
    totalSteps: dashboardTourSteps.length,
    startTour,
    nextStep,
    prevStep,
    skipTour,
    resetTour,
    getCurrentStep,
    steps: dashboardTourSteps,
  };
}
