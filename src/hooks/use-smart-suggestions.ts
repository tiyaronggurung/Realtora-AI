import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface SmartSuggestion {
  id: string;
  category: string;
  label: string;
  emoji: string;
  prompt: string;
  keywords: string[];
  specialties: string[];
  trending_score: number;
  is_seasonal: boolean;
  season_months: number[];
  // Computed fields
  personalScore: number;
  matchReason?: string;
  isFavorite?: boolean;
}

interface UserPromptPreference {
  suggestion_id: string;
  weight: number;
  usage_count: number;
  is_favorite: boolean;
}

const MAX_FAVORITES = 5;

export function useSmartSuggestions(limit: number = 10) {
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([]);
  const [favorites, setFavorites] = useState<SmartSuggestion[]>([]);
  const [allSuggestions, setAllSuggestions] = useState<SmartSuggestion[]>([]);
  const [userProfile, setUserProfile] = useState<{ specialties: string[]; service_areas: string[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [shuffleKey, setShuffleKey] = useState(0);

  // Calculate personalized score for a suggestion
  const calculatePersonalScore = useCallback((
    suggestion: any,
    userPrefs: UserPromptPreference[],
    userSpecialties: string[],
    userServiceAreas: string[]
  ): { score: number; reason?: string; isFavorite: boolean } => {
    let score = suggestion.trending_score || 50;
    let reason: string | undefined;
    let isFavorite = false;

    // Check user preference weight
    const pref = userPrefs.find(p => p.suggestion_id === suggestion.id);
    if (pref) {
      score += pref.weight * 10; // Weight has significant impact
      isFavorite = pref.is_favorite || false;
      if (pref.usage_count > 0 && !isFavorite) {
        // Recently used items get a small penalty to encourage variety (unless favorite)
        score -= Math.min(pref.usage_count * 2, 20);
      }
    }

    // Specialty matching - big boost
    const suggestionSpecialties = suggestion.specialties || [];
    const matchingSpecialties = userSpecialties.filter(s => 
      suggestionSpecialties.some((ss: string) => 
        ss.toLowerCase() === 'all' || 
        s.toLowerCase().includes(ss.toLowerCase()) ||
        ss.toLowerCase().includes(s.toLowerCase())
      )
    );
    if (matchingSpecialties.length > 0) {
      score += matchingSpecialties.length * 15;
      reason = `Matches your specialty: ${matchingSpecialties[0]}`;
    }

    // Keyword matching with service areas
    const suggestionKeywords = suggestion.keywords || [];
    const areaMatches = userServiceAreas.some(area =>
      suggestionKeywords.some((kw: string) => 
        area.toLowerCase().includes(kw.toLowerCase())
      )
    );
    if (areaMatches) {
      score += 10;
      if (!reason) reason = 'Relevant to your service areas';
    }

    // Seasonal relevance boost
    if (suggestion.is_seasonal) {
      const currentMonth = new Date().getMonth() + 1; // 1-12
      const seasonMonths = suggestion.season_months || [];
      if (seasonMonths.includes(currentMonth)) {
        score += 25; // Big boost for seasonal relevance
        reason = 'Perfect for this season!';
      } else {
        score -= 30; // Penalty for off-season
      }
    }

    // Add small random factor for variety
    score += Math.random() * 10 - 5;

    return { score: Math.max(0, Math.min(100, score)), reason, isFavorite };
  }, []);

  // Fetch user profile data for matching
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setUserProfile(null);
        return;
      }
      
      const { data } = await supabase
        .from('profiles')
        .select('specialties, service_areas')
        .eq('user_id', user.id)
        .maybeSingle();
      
      setUserProfile({
        specialties: data?.specialties || [],
        service_areas: data?.service_areas || [],
      });
    };
    
    fetchProfile();
  }, [user]);

  // Fetch and rank suggestions
  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch all active suggestions
      const { data: suggestionsData, error: suggestionsError } = await supabase
        .from('brain_prompt_suggestions')
        .select('*')
        .eq('is_active', true)
        .order('trending_score', { ascending: false });

      if (suggestionsError) throw suggestionsError;

      // Fetch user preferences if logged in
      let userPrefs: UserPromptPreference[] = [];
      if (user) {
        const { data: prefsData } = await supabase
          .from('user_prompt_preferences')
          .select('suggestion_id, weight, usage_count, is_favorite')
          .eq('user_id', user.id);
        
        userPrefs = (prefsData || []).map(p => ({
          suggestion_id: p.suggestion_id || '',
          weight: p.weight || 0,
          usage_count: p.usage_count || 0,
          is_favorite: p.is_favorite || false,
        }));
      }

      // Get user specialties and service areas
      const userSpecialties = userProfile?.specialties || [];
      const userServiceAreas = userProfile?.service_areas || [];

      // Calculate personalized scores
      const scoredSuggestions: SmartSuggestion[] = (suggestionsData || []).map(s => {
        const { score, reason, isFavorite } = calculatePersonalScore(
          s, 
          userPrefs, 
          userSpecialties, 
          userServiceAreas
        );
        return {
          ...s,
          keywords: s.keywords || [],
          specialties: s.specialties || [],
          season_months: s.season_months || [],
          personalScore: score,
          matchReason: reason,
          isFavorite,
        };
      });

      // Separate favorites and non-favorites
      const favoriteSuggestions = scoredSuggestions
        .filter(s => s.isFavorite)
        .sort((a, b) => b.personalScore - a.personalScore);
      
      const nonFavorites = scoredSuggestions
        .filter(s => !s.isFavorite)
        .sort((a, b) => b.personalScore - a.personalScore);
      
      setFavorites(favoriteSuggestions);
      setAllSuggestions(nonFavorites);
      
      // Show remaining slots after favorites
      const remainingSlots = Math.max(0, limit - favoriteSuggestions.length);
      setSuggestions(nonFavorites.slice(0, remainingSlots));
    } catch (error) {
      console.error('Error fetching smart suggestions:', error);
      setSuggestions([]);
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, [user, userProfile, limit, calculatePersonalScore]);

  // Shuffle to get different suggestions from the pool
  const shuffle = useCallback(() => {
    const remainingSlots = Math.max(0, limit - favorites.length);
    
    if (allSuggestions.length <= remainingSlots) {
      // If we have fewer than limit, just re-randomize scores slightly
      const reshuffled = [...allSuggestions]
        .map(s => ({ ...s, personalScore: s.personalScore + Math.random() * 20 - 10 }))
        .sort((a, b) => b.personalScore - a.personalScore);
      setSuggestions(reshuffled.slice(0, remainingSlots));
    } else {
      // Get a different slice with some randomization
      const topHalf = allSuggestions.slice(0, Math.floor(allSuggestions.length / 2));
      const bottomHalf = allSuggestions.slice(Math.floor(allSuggestions.length / 2));
      
      // Mix in some variety
      const shuffled = [...topHalf, ...bottomHalf]
        .map(s => ({ ...s, personalScore: s.personalScore + Math.random() * 30 - 15 }))
        .sort((a, b) => b.personalScore - a.personalScore);
      
      setSuggestions(shuffled.slice(0, remainingSlots));
    }
    setShuffleKey(k => k + 1);
  }, [allSuggestions, favorites.length, limit]);

  // Toggle favorite status
  const toggleFavorite = useCallback(async (suggestionId: string) => {
    if (!user) {
      toast.error('Please sign in to save favorites');
      return;
    }

    // Find current state
    const isCurrentlyFavorite = favorites.some(f => f.id === suggestionId);
    
    // Check limit when adding
    if (!isCurrentlyFavorite && favorites.length >= MAX_FAVORITES) {
      toast.error(`Maximum ${MAX_FAVORITES} favorites allowed. Remove one first.`);
      return;
    }

    try {
      const { error } = await supabase
        .from('user_prompt_preferences')
        .upsert({
          user_id: user.id,
          suggestion_id: suggestionId,
          is_favorite: !isCurrentlyFavorite,
          weight: isCurrentlyFavorite ? 0 : 5, // Favorites get high weight
        }, {
          onConflict: 'user_id,suggestion_id',
        });

      if (error) throw error;

      // Update local state immediately
      if (isCurrentlyFavorite) {
        // Remove from favorites
        const removed = favorites.find(f => f.id === suggestionId);
        setFavorites(prev => prev.filter(f => f.id !== suggestionId));
        if (removed) {
          removed.isFavorite = false;
          setAllSuggestions(prev => [...prev, removed].sort((a, b) => b.personalScore - a.personalScore));
        }
        toast.success('Removed from favorites');
      } else {
        // Add to favorites
        const toAdd = allSuggestions.find(s => s.id === suggestionId) || 
                      suggestions.find(s => s.id === suggestionId);
        if (toAdd) {
          toAdd.isFavorite = true;
          setFavorites(prev => [...prev, toAdd].sort((a, b) => b.personalScore - a.personalScore));
          setAllSuggestions(prev => prev.filter(s => s.id !== suggestionId));
          setSuggestions(prev => prev.filter(s => s.id !== suggestionId));
        }
        toast.success('Added to favorites!', { icon: '⭐' });
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      toast.error('Failed to update favorite');
    }
  }, [user, favorites, allSuggestions, suggestions]);

  // Record when user selects a suggestion (positive signal)
  const recordSelection = useCallback(async (suggestionId: string) => {
    if (!user) return;

    try {
      // Upsert preference with positive weight
      const { error } = await supabase
        .from('user_prompt_preferences')
        .upsert({
          user_id: user.id,
          suggestion_id: suggestionId,
          weight: 2, // Positive signal
          usage_count: 1,
          last_used_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,suggestion_id',
        });

      if (error) {
        // If upsert fails, try update
        await supabase
          .from('user_prompt_preferences')
          .update({
            weight: 2,
            usage_count: 1,
            last_used_at: new Date().toISOString(),
          })
          .eq('user_id', user.id)
          .eq('suggestion_id', suggestionId);
      }
    } catch (error) {
      console.error('Error recording suggestion selection:', error);
    }
  }, [user]);

  // Record when user skips suggestions (rotates without selecting)
  const recordSkip = useCallback(async (suggestionIds: string[]) => {
    if (!user || suggestionIds.length === 0) return;

    try {
      // Batch update with slight negative weight for skipped items
      for (const suggestionId of suggestionIds.slice(0, 5)) { // Limit to avoid too many updates
        await supabase
          .from('user_prompt_preferences')
          .upsert({
            user_id: user.id,
            suggestion_id: suggestionId,
            weight: -0.5, // Small negative signal
            usage_count: 0,
          }, {
            onConflict: 'user_id,suggestion_id',
          });
      }
    } catch (error) {
      console.error('Error recording suggestion skip:', error);
    }
  }, [user]);

  // Get suggestions by category
  const getByCategory = useCallback((category: string) => {
    return allSuggestions.filter(s => s.category === category);
  }, [allSuggestions]);

  // Initial fetch
  useEffect(() => {
    fetchSuggestions();
  }, [fetchSuggestions]);

  return {
    suggestions,
    favorites,
    allSuggestions,
    loading,
    shuffle,
    shuffleKey,
    toggleFavorite,
    recordSelection,
    recordSkip,
    getByCategory,
    refetch: fetchSuggestions,
    maxFavorites: MAX_FAVORITES,
  };
}
