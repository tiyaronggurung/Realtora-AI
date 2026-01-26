import { useState, useEffect } from "react";

// Track which hints have been shown to the user
const HINTS_STORAGE_KEY = "realtora_seen_hints";

export type FeatureHint = 
  | "impact_score"
  | "power_ups"
  | "brain"
  | "content_types"
  | "media_library"
  | "scheduling";

interface FeatureHintConfig {
  id: FeatureHint;
  title: string;
  description: string;
  emoji: string;
}

export const featureHints: Record<FeatureHint, FeatureHintConfig> = {
  impact_score: {
    id: "impact_score",
    title: "Impact Score",
    description: "AI predicts how well this content will perform (0-100). Higher scores = more likely to get engagement.",
    emoji: "🎯",
  },
  power_ups: {
    id: "power_ups",
    title: "Power-Ups",
    description: "One-click content shortcuts! Just fill in a few details and AI creates ready-to-post content instantly.",
    emoji: "⚡",
  },
  brain: {
    id: "brain",
    title: "Real Estate Brain",
    description: "RealTora AI learns your style over time. The more you use it, the better your content gets!",
    emoji: "🧠",
  },
  content_types: {
    id: "content_types",
    title: "Content Types",
    description: "Image Posts are great for beginners. Try Reels & Carousels once you're comfortable!",
    emoji: "📸",
  },
  media_library: {
    id: "media_library",
    title: "Media Library",
    description: "Upload your photos and videos here. AI uses them to create personalized content!",
    emoji: "🖼️",
  },
  scheduling: {
    id: "scheduling",
    title: "Smart Scheduling",
    description: "Schedule posts for optimal times. We suggest 6 PM when engagement is highest.",
    emoji: "📅",
  },
};

export function useFeatureHints() {
  const [seenHints, setSeenHints] = useState<FeatureHint[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(HINTS_STORAGE_KEY);
    if (stored) {
      setSeenHints(JSON.parse(stored));
    }
  }, []);

  const markHintSeen = (hintId: FeatureHint) => {
    setSeenHints((prev) => {
      if (prev.includes(hintId)) return prev;
      const updated = [...prev, hintId];
      localStorage.setItem(HINTS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const shouldShowHint = (hintId: FeatureHint) => {
    return !seenHints.includes(hintId);
  };

  const resetHints = () => {
    localStorage.removeItem(HINTS_STORAGE_KEY);
    setSeenHints([]);
  };

  return {
    seenHints,
    markHintSeen,
    shouldShowHint,
    resetHints,
  };
}
