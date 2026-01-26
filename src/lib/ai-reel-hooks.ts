// Real Estate Hook Library for AI Reels
// Hooks are engaging opening lines that grab attention

export interface AIReelHook {
  id: string;
  text: string;
  category: 'luxury' | 'family' | 'first-time' | 'investor' | 'general';
  emotion: 'curiosity' | 'excitement' | 'urgency' | 'exclusivity';
  icon: string;
}

export const AI_REEL_HOOKS: AIReelHook[] = [
  // Luxury category
  {
    id: 'luxury-kitchen',
    text: 'Wait till you see the kitchen…',
    category: 'luxury',
    emotion: 'curiosity',
    icon: '🍳'
  },
  {
    id: 'luxury-backyard',
    text: 'This backyard is unreal…',
    category: 'luxury',
    emotion: 'excitement',
    icon: '🌳'
  },
  {
    id: 'luxury-view',
    text: 'The view from the master is insane…',
    category: 'luxury',
    emotion: 'excitement',
    icon: '🌅'
  },
  {
    id: 'luxury-closet',
    text: 'This walk-in closet is a dream…',
    category: 'luxury',
    emotion: 'curiosity',
    icon: '👗'
  },
  {
    id: 'luxury-pool',
    text: 'Resort-style living in your own backyard…',
    category: 'luxury',
    emotion: 'exclusivity',
    icon: '🏊'
  },
  
  // Family category
  {
    id: 'family-space',
    text: 'Perfect space for family movie nights…',
    category: 'family',
    emotion: 'excitement',
    icon: '🎬'
  },
  {
    id: 'family-schools',
    text: 'Walk to top-rated schools from here…',
    category: 'family',
    emotion: 'curiosity',
    icon: '🎓'
  },
  {
    id: 'family-yard',
    text: 'Kids are going to love this yard…',
    category: 'family',
    emotion: 'excitement',
    icon: '⚽'
  },
  {
    id: 'family-neighborhood',
    text: 'The kind of neighborhood where kids still play outside…',
    category: 'family',
    emotion: 'curiosity',
    icon: '🏡'
  },
  
  // First-time buyer category
  {
    id: 'first-price',
    text: 'Under $X and you get all this…',
    category: 'first-time',
    emotion: 'excitement',
    icon: '💰'
  },
  {
    id: 'first-starter',
    text: 'Perfect starter home alert…',
    category: 'first-time',
    emotion: 'urgency',
    icon: '🏠'
  },
  {
    id: 'first-value',
    text: 'This is what smart money looks like…',
    category: 'first-time',
    emotion: 'curiosity',
    icon: '📈'
  },
  {
    id: 'first-hidden',
    text: 'Most buyers miss this feature…',
    category: 'first-time',
    emotion: 'curiosity',
    icon: '🔍'
  },
  
  // Investor category
  {
    id: 'investor-roi',
    text: 'Cash flow opportunity right here…',
    category: 'investor',
    emotion: 'urgency',
    icon: '💵'
  },
  {
    id: 'investor-growth',
    text: 'This neighborhood is about to explode…',
    category: 'investor',
    emotion: 'exclusivity',
    icon: '🚀'
  },
  {
    id: 'investor-rental',
    text: 'Turn-key rental ready to go…',
    category: 'investor',
    emotion: 'urgency',
    icon: '🔑'
  },
  
  // General category
  {
    id: 'general-wait',
    text: 'Wait for it…',
    category: 'general',
    emotion: 'curiosity',
    icon: '👀'
  },
  {
    id: 'general-spot',
    text: 'Can you spot the hidden feature?',
    category: 'general',
    emotion: 'curiosity',
    icon: '🔎'
  },
  {
    id: 'general-rare',
    text: 'You don\'t see these often…',
    category: 'general',
    emotion: 'exclusivity',
    icon: '💎'
  },
  {
    id: 'general-listed',
    text: 'Just listed and already turning heads…',
    category: 'general',
    emotion: 'urgency',
    icon: '🔥'
  },
  {
    id: 'general-dream',
    text: 'Dream home loading…',
    category: 'general',
    emotion: 'excitement',
    icon: '✨'
  }
];

// Get hooks by category
export function getHooksByCategory(category: AIReelHook['category']): AIReelHook[] {
  return AI_REEL_HOOKS.filter(h => h.category === category);
}

// Get hook by ID
export function getHookById(hookId: string): AIReelHook | undefined {
  return AI_REEL_HOOKS.find(h => h.id === hookId);
}

// Get all hook categories with counts
export function getHookCategories(): { category: AIReelHook['category']; label: string; count: number }[] {
  const categories: { category: AIReelHook['category']; label: string }[] = [
    { category: 'general', label: 'General' },
    { category: 'luxury', label: 'Luxury' },
    { category: 'family', label: 'Family' },
    { category: 'first-time', label: 'First-Time Buyer' },
    { category: 'investor', label: 'Investor' }
  ];
  
  return categories.map(c => ({
    ...c,
    count: AI_REEL_HOOKS.filter(h => h.category === c.category).length
  }));
}

// Compose hook into motion prompt (prepends to user additions)
export function composeHookPrompt(hook: AIReelHook, userAdditions?: string): string {
  // The hook influences the visual storytelling
  const hookContext = `Opening shot suggests "${hook.text}" - create anticipation and reveal`;
  
  if (userAdditions?.trim()) {
    return `${hookContext}, ${userAdditions.trim()}`;
  }
  return hookContext;
}
