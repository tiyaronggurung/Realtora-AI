import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RefreshCw, TrendingUp, Brain, Star } from 'lucide-react';
import { useSmartSuggestions, SmartSuggestion } from '@/hooks/use-smart-suggestions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface SmartQuickActionsProps {
  onSelectPrompt: (prompt: string) => void;
  selectedPrompt?: string;
  maxVisible?: number;
}

export function SmartQuickActions({ 
  onSelectPrompt, 
  selectedPrompt,
  maxVisible = 6 
}: SmartQuickActionsProps) {
  const { 
    suggestions, 
    favorites,
    loading, 
    shuffle, 
    shuffleKey, 
    toggleFavorite,
    recordSelection, 
    recordSkip,
    maxFavorites,
  } = useSmartSuggestions(maxVisible);
  
  const [isShuffling, setIsShuffling] = useState(false);

  // Auto-shuffle on mount with slight delay for smooth animation
  useEffect(() => {
    const timer = setTimeout(() => {
      if (suggestions.length > 0 && favorites.length === 0) {
        shuffle();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []); // Only on mount

  const handleShuffle = async () => {
    if (isShuffling) return;
    
    setIsShuffling(true);
    
    // Record skip for currently visible suggestions
    const currentIds = suggestions.map(s => s.id);
    recordSkip(currentIds);
    
    // Shuffle with animation
    setTimeout(() => {
      shuffle();
      setIsShuffling(false);
    }, 300);
  };

  const handleSelect = (suggestion: SmartSuggestion) => {
    recordSelection(suggestion.id);
    onSelectPrompt(suggestion.prompt);
  };

  const handleFavoriteClick = (e: React.MouseEvent, suggestionId: string) => {
    e.stopPropagation();
    toggleFavorite(suggestionId);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Loading smart ideas...</span>
        <div className="flex gap-2">
          {[1, 2, 3].map(i => (
            <div 
              key={i} 
              className="h-8 w-24 rounded-full bg-secondary/50 animate-pulse" 
            />
          ))}
        </div>
      </div>
    );
  }

  const renderSuggestionPill = (
    suggestion: SmartSuggestion, 
    index: number, 
    isFavoriteSection: boolean
  ) => {
    const isSelected = selectedPrompt === suggestion.prompt;
    const hasTrending = suggestion.trending_score >= 85;
    const hasMatch = !!suggestion.matchReason;
    const isFavorite = suggestion.isFavorite;

    return (
      <div
        key={`${suggestion.id}-${shuffleKey}-${isFavoriteSection ? 'fav' : 'reg'}`}
      >
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
              <motion.button
                type="button"
                onClick={() => handleSelect(suggestion)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "group relative px-2 py-1.5 sm:px-3 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all",
                  "flex items-center gap-1 sm:gap-1.5",
                  isSelected
                    ? "bg-accent text-accent-foreground shadow-lg ring-2 ring-accent/30"
                    : isFavorite
                    ? "bg-warning/10 text-foreground hover:bg-warning/20 border border-warning/30"
                    : "bg-secondary/70 text-foreground hover:bg-secondary border border-border hover:border-accent/50",
                  hasMatch && !isSelected && !isFavorite && "ring-1 ring-accent/20 bg-accent/5"
                )}
              >
                {/* Favorite star button - hidden on mobile for space */}
                <button
                  type="button"
                  onClick={(e) => handleFavoriteClick(e, suggestion.id)}
                  className={cn(
                    "transition-all hidden sm:block",
                    isFavorite 
                      ? "text-warning" 
                      : "text-muted-foreground/50 opacity-0 group-hover:opacity-100 hover:text-warning"
                  )}
                >
                  <Star 
                    className={cn(
                      "w-3 h-3 sm:w-3.5 sm:h-3.5 transition-all",
                      isFavorite && "fill-warning"
                    )} 
                  />
                </button>
                
                <span className="text-sm sm:text-base">{suggestion.emoji}</span>
                <span className="truncate max-w-[80px] sm:max-w-[120px]">{suggestion.label}</span>
                
                {/* Trending indicator - hidden on mobile */}
                {hasTrending && !isFavorite && (
                  <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-success ml-0.5 hidden sm:block" />
                )}
                
                {/* Personalization dot */}
                {hasMatch && !isSelected && !isFavorite && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-accent animate-pulse" />
                )}
              </motion.button>
            </TooltipTrigger>
            <TooltipContent 
              side="bottom" 
              align="center"
              sideOffset={5}
              collisionPadding={16}
              className="max-w-[200px] sm:max-w-[280px] p-2 sm:p-3 z-50 bg-popover border border-border shadow-lg"
            >
              <p className="text-xs sm:text-sm font-medium mb-1 break-words">{suggestion.prompt}</p>
              {isFavorite && (
                <p className="text-[10px] sm:text-xs text-warning flex items-center gap-1 mb-1">
                  <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-warning shrink-0" />
                  Your favorite
                </p>
              )}
              {suggestion.matchReason && !isFavorite && (
                <p className="text-[10px] sm:text-xs text-accent flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                  {suggestion.matchReason}
                </p>
              )}
              {!suggestion.matchReason && hasTrending && !isFavorite && (
                <p className="text-[10px] sm:text-xs text-success flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                  Trending
                </p>
              )}
              <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-1.5 sm:mt-2 hidden sm:block">
                {isFavorite ? 'Click ⭐ to remove from favorites' : 'Click ⭐ to add to favorites'}
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    );
  };

  return (
    <div className="space-y-2 sm:space-y-3">
      {/* Favorites Section */}
      {favorites.length > 0 && (
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-warning fill-warning" />
            <span className="text-[10px] sm:text-xs font-medium text-muted-foreground">
              Favorites ({favorites.length}/{maxFavorites})
            </span>
          </div>
          <div className="flex gap-1.5 sm:gap-2 overflow-x-auto py-1 scrollbar-hide">
            <AnimatePresence mode="popLayout">
              {favorites.map((suggestion, index) => 
                renderSuggestionPill(suggestion, index, true)
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Smart Suggestions Section */}
      <div className="space-y-1.5 sm:space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Brain className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-accent" />
            <span className="text-[10px] sm:text-xs font-medium text-muted-foreground">
              {favorites.length > 0 ? 'More ideas' : 'Smart ideas'}
            </span>
            {suggestions.some(s => s.matchReason) && (
              <Badge variant="outline" className="text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 h-3.5 sm:h-4 bg-accent/10 text-accent border-accent/30">
                <Sparkles className="w-2 h-2 sm:w-2.5 sm:h-2.5 mr-0.5 sm:mr-1" />
                <span className="hidden sm:inline">Personalized</span>
                <span className="sm:hidden">AI</span>
              </Badge>
            )}
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleShuffle}
                  disabled={isShuffling}
                  className="h-5 sm:h-6 px-1.5 sm:px-2 text-[10px] sm:text-xs text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className={cn(
                    "w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1 transition-transform",
                    isShuffling && "animate-spin"
                  )} />
                  <span className="hidden sm:inline">Shuffle</span>
                  <span className="sm:hidden">New</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                Get different ideas
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="flex gap-1.5 sm:gap-2 overflow-x-auto py-1 scrollbar-hide">
          <AnimatePresence mode="popLayout">
            {suggestions.map((suggestion, index) => 
              renderSuggestionPill(suggestion, index, false)
            )}
          </AnimatePresence>

          {suggestions.length === 0 && favorites.length > 0 && (
            <p className="text-xs text-muted-foreground italic">
              All slots used by favorites. Remove a favorite to see more ideas.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
