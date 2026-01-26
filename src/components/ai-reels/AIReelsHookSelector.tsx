import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  AIReelHook, 
  AI_REEL_HOOKS, 
  getHooksByCategory,
  getHookCategories 
} from '@/lib/ai-reel-hooks';
import { cn } from '@/lib/utils';

interface AIReelsHookSelectorProps {
  selectedHook: AIReelHook | null;
  onSelect: (hook: AIReelHook | null) => void;
}

export function AIReelsHookSelector({ selectedHook, onSelect }: AIReelsHookSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<AIReelHook['category']>('general');
  
  const categories = getHookCategories();
  const hooks = getHooksByCategory(activeCategory);

  const handleSelect = (hook: AIReelHook) => {
    if (selectedHook?.id === hook.id) {
      onSelect(null);
    } else {
      onSelect(hook);
    }
    setIsOpen(false);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
      <CollapsibleTrigger asChild>
        <Button
          variant={selectedHook ? 'secondary' : 'outline'}
          className="w-full justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            {selectedHook ? (
              <span className="text-left truncate">
                {selectedHook.icon} "{selectedHook.text}"
              </span>
            ) : (
              <span>Add Attention Hook (optional)</span>
            )}
          </div>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0" />
          )}
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 p-4 border rounded-xl bg-card"
        >
          {/* Category tabs */}
          <div className="flex flex-wrap gap-2 mb-4">
            {categories.map((cat) => (
              <Button
                key={cat.category}
                variant={activeCategory === cat.category ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveCategory(cat.category)}
                className="text-xs"
              >
                {cat.label}
                <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">
                  {cat.count}
                </Badge>
              </Button>
            ))}
          </div>

          {/* Hook options */}
          <ScrollArea className="h-[200px]">
            <div className="space-y-2 pr-4">
              {hooks.map((hook) => (
                <motion.button
                  key={hook.id}
                  onClick={() => handleSelect(hook)}
                  className={cn(
                    'w-full p-3 text-left rounded-lg border transition-all',
                    'hover:bg-accent/50 hover:border-primary/30',
                    selectedHook?.id === hook.id
                      ? 'bg-primary/10 border-primary'
                      : 'bg-background border-border'
                  )}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-xl">{hook.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">"{hook.text}"</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[10px]">
                          {hook.emotion}
                        </Badge>
                      </div>
                    </div>
                    {selectedHook?.id === hook.id && (
                      <Sparkles className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </div>
                </motion.button>
              ))}
            </div>
          </ScrollArea>

          {selectedHook && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelect(null)}
              className="mt-3 w-full text-muted-foreground"
            >
              Clear hook selection
            </Button>
          )}
        </motion.div>
      </CollapsibleContent>
    </Collapsible>
  );
}
