// AI Reel Motion Style Presets
// These presets are composed with user additions and safety constraints

export interface AIReelPreset {
  id: string;
  name: string;
  description: string;
  promptBase: string;
  category: 'cinematic' | 'dynamic' | 'minimal' | 'trending';
  recommendedFor: string[];
  icon: string;
  // Quality control additions
  negativeConstraints: string[];
  cameraStyle: string;
}

export type MotionIntensity = 'low' | 'medium' | 'high';

// Negative constraints to avoid common AI video artifacts
export const GLOBAL_NEGATIVE_CONSTRAINTS = [
  'no jitter',
  'no warping',
  'no text artifacts',
  'no shaky camera',
  'no morphing objects',
  'no distortion',
  'no flickering',
  'no unnatural movement'
];

// Intensity modifiers for motion
export const INTENSITY_MODIFIERS: Record<MotionIntensity, { motion: string; speed: string }> = {
  low: { motion: 'very subtle', speed: 'ultra slow' },
  medium: { motion: 'smooth', speed: 'moderate pace' },
  high: { motion: 'dynamic', speed: 'energetic pace' }
};

// Quality improvement prompt additions for retries
export const QUALITY_IMPROVEMENT_PROMPTS = [
  'extra stabilized camera',
  'perfectly smooth motion',
  'professional film quality',
  'no artifacts or glitches'
];

export const AI_REEL_PRESETS: AIReelPreset[] = [
  {
    id: 'cinematic-push-in',
    name: 'Cinematic Push-In',
    description: 'Slow forward dolly with subtle parallax depth',
    promptBase: 'Slow cinematic push-in camera movement, smooth forward dolly motion with subtle parallax depth effect, professional film quality',
    category: 'cinematic',
    recommendedFor: ['living rooms', 'exteriors', 'luxury listings'],
    icon: '🎬',
    negativeConstraints: ['no sudden movements', 'no zoom jumps'],
    cameraStyle: 'stabilized dolly'
  },
  {
    id: 'corner-pull',
    name: 'Corner Pull',
    description: 'Subtle perspective drift revealing the space',
    promptBase: 'Gentle corner pull camera movement, subtle perspective drift that reveals the space gradually, smooth and elegant motion',
    category: 'cinematic',
    recommendedFor: ['interiors', 'kitchens', 'master bedrooms'],
    icon: '↗️',
    negativeConstraints: ['no wobble', 'no speed changes'],
    cameraStyle: 'gimbal locked'
  },
  {
    id: 'smooth-pan',
    name: 'Smooth Pan',
    description: 'Stabilized horizontal pan movement',
    promptBase: 'Smooth horizontal pan camera movement, stabilized and slow, professional real estate video quality',
    category: 'cinematic',
    recommendedFor: ['wide rooms', 'backyards', 'street views'],
    icon: '↔️',
    negativeConstraints: ['no vertical drift', 'no rotation'],
    cameraStyle: 'tripod pan'
  },
  {
    id: 'zoom-out-reveal',
    name: 'Zoom Out Reveal',
    description: 'Starts tight then reveals the full room',
    promptBase: 'Zoom out reveal camera movement, starting close and slowly pulling back to reveal the full space, dramatic and engaging',
    category: 'dynamic',
    recommendedFor: ['feature details', 'fireplaces', 'unique amenities'],
    icon: '🔍',
    negativeConstraints: ['no fish-eye effect', 'no speed ramp'],
    cameraStyle: 'smooth optical zoom'
  },
  {
    id: 'gimbal-walkthrough',
    name: 'Gimbal Walkthrough',
    description: 'Simulated steady forward movement',
    promptBase: 'Gimbal-style walkthrough movement, steady forward motion as if walking through the space, smooth and immersive',
    category: 'dynamic',
    recommendedFor: ['hallways', 'open floor plans', 'property tours'],
    icon: '🚶',
    negativeConstraints: ['no bounce', 'no head bob'],
    cameraStyle: '3-axis gimbal stabilized'
  },
  {
    id: 'luxury-drift',
    name: 'Luxury Slow Drift',
    description: 'Minimal motion with premium feel',
    promptBase: 'Ultra slow luxury drift, minimal subtle movement with premium cinematic feel, elegant and refined',
    category: 'minimal',
    recommendedFor: ['luxury properties', 'hero shots', 'Instagram reels'],
    icon: '✨',
    negativeConstraints: ['no perceptible speed', 'no sudden stops'],
    cameraStyle: 'motorized slider'
  },
  {
    id: 'energetic-pop',
    name: 'Energetic Pop',
    description: 'Faster motion for trendy content',
    promptBase: 'Energetic dynamic camera movement, faster paced with trendy transitions, engaging and attention-grabbing',
    category: 'trending',
    recommendedFor: ['TikTok', 'first-time buyers', 'urban properties'],
    icon: '⚡',
    negativeConstraints: ['no blur', 'no jarring cuts'],
    cameraStyle: 'handheld stabilized'
  },
  {
    id: 'tilt-reveal',
    name: 'Vertical Tilt',
    description: 'Smooth vertical pan from floor to ceiling',
    promptBase: 'Smooth vertical tilt movement, panning from floor to ceiling to reveal height and grandeur, professional quality',
    category: 'cinematic',
    recommendedFor: ['high ceilings', 'atriums', 'grand entrances'],
    icon: '⬆️',
    negativeConstraints: ['no horizontal drift', 'no tilt wobble'],
    cameraStyle: 'fluid head tripod'
  }
];

// Safety constraints appended to all prompts
export const AI_REEL_SAFETY_CONSTRAINTS = 'vertical 9:16 aspect ratio, smooth motion without jitter or shake, photo-realistic quality, no distortion';

// Compose final prompt from preset + user additions + intensity + safety + negatives
export function composeAIReelPrompt(
  preset: AIReelPreset,
  userAdditions?: string,
  intensity: MotionIntensity = 'medium',
  isRetry: boolean = false
): string {
  const parts: string[] = [];
  
  // Add intensity-modified base prompt
  const intensityMod = INTENSITY_MODIFIERS[intensity];
  parts.push(`${intensityMod.motion} ${preset.promptBase}, ${intensityMod.speed}`);
  
  // Add camera style
  parts.push(`${preset.cameraStyle} camera work`);
  
  // Add user additions if present
  if (userAdditions?.trim()) {
    parts.push(userAdditions.trim());
  }
  
  // Add quality improvement prompts for retries
  if (isRetry) {
    parts.push(QUALITY_IMPROVEMENT_PROMPTS.join(', '));
  }
  
  // Add safety constraints
  parts.push(AI_REEL_SAFETY_CONSTRAINTS);
  
  // Add negative constraints (global + preset-specific)
  const allNegatives = [...GLOBAL_NEGATIVE_CONSTRAINTS, ...preset.negativeConstraints];
  parts.push(allNegatives.join(', '));
  
  return parts.join(', ');
}

// Get preset by ID
export function getPresetById(presetId: string): AIReelPreset | undefined {
  return AI_REEL_PRESETS.find(p => p.id === presetId);
}

// Get presets by category
export function getPresetsByCategory(category: AIReelPreset['category']): AIReelPreset[] {
  return AI_REEL_PRESETS.filter(p => p.category === category);
}
