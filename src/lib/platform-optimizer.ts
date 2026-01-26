// Platform-specific caption optimization rules
// IMPORTANT: We preserve the original caption formatting (line breaks, paragraphs)
// and only adjust hashtag counts per platform. Top agents use spaced, readable captions.

export interface PlatformConfig {
  name: string;
  maxCaptionLength: number;
  maxHashtags: number;
  optimalHashtags: number;
  hashtagPlacement: "end" | "inline" | "first-comment";
}

export const PLATFORM_CONFIGS: Record<string, PlatformConfig> = {
  instagram: {
    name: "Instagram",
    maxCaptionLength: 2200,
    maxHashtags: 30,
    optimalHashtags: 8,
    hashtagPlacement: "end",
  },
  facebook: {
    name: "Facebook",
    maxCaptionLength: 63206,
    maxHashtags: 10,
    optimalHashtags: 2, // Facebook users don't use many hashtags
    hashtagPlacement: "end",
  },
  tiktok: {
    name: "TikTok",
    maxCaptionLength: 4000,
    maxHashtags: 5,
    optimalHashtags: 4,
    hashtagPlacement: "end",
  },
  youtube: {
    name: "YouTube Shorts",
    maxCaptionLength: 100, // Shorts title limit
    maxHashtags: 3,
    optimalHashtags: 3,
    hashtagPlacement: "end",
  },
};

// Extract parts from a full caption - preserves all formatting
export interface CaptionParts {
  mainContent: string; // Everything before hashtags, preserved exactly
  hashtags: string[];
}

export function parseCaptionParts(fullCaption: string): CaptionParts {
  // Find where hashtags start (usually after a line break with hashtags)
  const hashtagBlockMatch = fullCaption.match(/\n\n(#[\w]+(?:\s+#[\w]+)*)\s*$/);
  
  let mainContent = fullCaption;
  let hashtags: string[] = [];
  
  if (hashtagBlockMatch) {
    // Separate main content from hashtag block
    mainContent = fullCaption.slice(0, hashtagBlockMatch.index || 0);
    const hashtagString = hashtagBlockMatch[1];
    hashtags = (hashtagString.match(/#[\w]+/g) || []).map(h => h.replace("#", ""));
  } else {
    // Extract inline hashtags but keep the content structure
    const allHashtags = fullCaption.match(/#[\w]+/g) || [];
    hashtags = allHashtags.map(h => h.replace("#", ""));
    // Remove hashtags from content for cleaner main content
    mainContent = fullCaption.replace(/#[\w]+/g, "").replace(/\s+/g, " ").trim();
    // Actually, let's preserve original - just extract hashtags for counting
    mainContent = fullCaption.replace(/\n\n#[\w]+(?:\s+#[\w]+)*\s*$/, "").trim();
  }
  
  return { mainContent, hashtags: [...new Set(hashtags)] };
}

// Optimize caption for a specific platform
// PRESERVES all original formatting - only adjusts hashtag count
export function optimizeForPlatform(
  fullCaption: string,
  platform: string
): string {
  const config = PLATFORM_CONFIGS[platform.toLowerCase()];
  if (!config) return fullCaption;
  
  const parts = parseCaptionParts(fullCaption);
  
  // Keep the main content EXACTLY as-is (preserving all line breaks, paragraphs, emojis)
  let optimized = parts.mainContent;
  
  // Only limit hashtags per platform
  const limitedHashtags = parts.hashtags.slice(0, config.optimalHashtags);
  
  if (limitedHashtags.length > 0) {
    const hashtagString = limitedHashtags.map(h => `#${h}`).join(" ");
    optimized += "\n\n" + hashtagString;
  }
  
  // Final length check (rare - only for YouTube Shorts)
  if (optimized.length > config.maxCaptionLength) {
    // For YouTube, we need to truncate - keep first line as title
    const firstLine = optimized.split("\n")[0];
    optimized = firstLine.slice(0, config.maxCaptionLength - 3) + "...";
  }
  
  return optimized;
}

// Get optimized captions for all selected platforms
export function getOptimizedCaptionsForPlatforms(
  fullCaption: string,
  platforms: string[]
): Record<string, string> {
  const result: Record<string, string> = {};
  
  platforms.forEach(platform => {
    result[platform] = optimizeForPlatform(fullCaption, platform);
  });
  
  return result;
}

// Get caption preview with character count and optimization status
export interface CaptionPreview {
  platform: string;
  optimizedCaption: string;
  charCount: number;
  maxChars: number;
  hashtagCount: number;
  optimalHashtags: number;
  isOptimal: boolean;
  warnings: string[];
}

export function getCaptionPreviews(
  fullCaption: string,
  platforms: string[]
): CaptionPreview[] {
  return platforms.map(platform => {
    const config = PLATFORM_CONFIGS[platform.toLowerCase()];
    if (!config) {
      return {
        platform,
        optimizedCaption: fullCaption,
        charCount: fullCaption.length,
        maxChars: 2200,
        hashtagCount: 0,
        optimalHashtags: 5,
        isOptimal: true,
        warnings: [],
      };
    }
    
    const optimized = optimizeForPlatform(fullCaption, platform);
    const hashtagMatches = optimized.match(/#[\w]+/g) || [];
    const charCount = optimized.length;
    
    const warnings: string[] = [];
    
    // Only warn about hashtag count - we preserve full caption formatting
    if (hashtagMatches.length > config.optimalHashtags) {
      warnings.push(`Hashtags adjusted to ${config.optimalHashtags} for ${config.name}`);
    }
    
    if (hashtagMatches.length === 0 && platform !== "facebook") {
      warnings.push("Add hashtags for better reach");
    }
    
    if (charCount > config.maxCaptionLength) {
      warnings.push(`Caption exceeds ${config.name} limit (${charCount}/${config.maxCaptionLength})`);
    }
    
    return {
      platform,
      optimizedCaption: optimized,
      charCount,
      maxChars: config.maxCaptionLength,
      hashtagCount: hashtagMatches.length,
      optimalHashtags: config.optimalHashtags,
      isOptimal: warnings.length === 0,
      warnings,
    };
  });
}

// Get platform icon color
export function getPlatformColor(platform: string): string {
  const colors: Record<string, string> = {
    instagram: "#E4405F",
    facebook: "#1877F2",
    tiktok: "#000000",
    youtube: "#FF0000",
  };
  return colors[platform.toLowerCase()] || "#6B7280";
}

// Format character count display
export function formatCharCount(current: number, max: number, optimal: number): string {
  if (current <= optimal) {
    return `${current} chars (optimal)`;
  } else if (current <= max) {
    return `${current}/${max} chars`;
  } else {
    return `${current}/${max} (over limit!)`;
  }
}
