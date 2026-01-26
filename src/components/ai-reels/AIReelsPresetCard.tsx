import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { AIReelPreset } from '@/lib/ai-reel-presets';
import { cn } from '@/lib/utils';

interface AIReelsPresetCardProps {
  preset: AIReelPreset;
  selected: boolean;
  onSelect: (preset: AIReelPreset) => void;
}

const categoryColors = {
  cinematic: 'from-violet-500/20 to-purple-500/20 border-violet-500/30',
  dynamic: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
  minimal: 'from-amber-500/20 to-orange-500/20 border-amber-500/30',
  trending: 'from-pink-500/20 to-rose-500/20 border-pink-500/30'
};

const categoryBadgeColors = {
  cinematic: 'bg-violet-500/20 text-violet-600 dark:text-violet-400',
  dynamic: 'bg-blue-500/20 text-blue-600 dark:text-blue-400',
  minimal: 'bg-amber-500/20 text-amber-600 dark:text-amber-400',
  trending: 'bg-pink-500/20 text-pink-600 dark:text-pink-400'
};

export function AIReelsPresetCard({ preset, selected, onSelect }: AIReelsPresetCardProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(preset)}
      className={cn(
        'relative w-full p-4 rounded-xl border text-left transition-all duration-200',
        'bg-gradient-to-br',
        categoryColors[preset.category],
        selected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:border-primary/50'
      )}
    >
      {selected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-2 right-2 h-5 w-5 rounded-full bg-primary flex items-center justify-center"
        >
          <Check className="h-3 w-3 text-primary-foreground" />
        </motion.div>
      )}

      <div className="flex items-start gap-3">
        <span className="text-2xl">{preset.icon}</span>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-foreground truncate">{preset.name}</h4>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
            {preset.description}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className={cn(
              'text-xs px-2 py-0.5 rounded-full capitalize',
              categoryBadgeColors[preset.category]
            )}>
              {preset.category}
            </span>
          </div>
        </div>
      </div>
    </motion.button>
  );
}
