import { motion } from 'framer-motion';
import { Gauge, Info } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { MotionIntensity, INTENSITY_MODIFIERS } from '@/lib/ai-reel-presets';
import { cn } from '@/lib/utils';

interface AIReelsIntensitySliderProps {
  value: MotionIntensity;
  onChange: (value: MotionIntensity) => void;
}

const intensityValues: MotionIntensity[] = ['low', 'medium', 'high'];
const intensityLabels: Record<MotionIntensity, { label: string; emoji: string; desc: string }> = {
  low: { label: 'Subtle', emoji: '🎋', desc: 'Very minimal movement, elegant and calm' },
  medium: { label: 'Balanced', emoji: '🎬', desc: 'Smooth cinematic motion, professional feel' },
  high: { label: 'Dynamic', emoji: '⚡', desc: 'Energetic movement, attention-grabbing' }
};

export function AIReelsIntensitySlider({ value, onChange }: AIReelsIntensitySliderProps) {
  const currentIndex = intensityValues.indexOf(value);
  const currentInfo = intensityLabels[value];

  const handleSliderChange = (values: number[]) => {
    const newIndex = Math.round(values[0]);
    onChange(intensityValues[newIndex]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-2 text-sm font-medium">
          <Gauge className="h-4 w-4" />
          Motion Intensity
        </Label>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="text-muted-foreground hover:text-foreground transition-colors">
                <Info className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-[200px]">
              <p className="text-xs">
                Controls how much motion is applied. Lower intensity creates calmer, 
                more subtle videos. Higher intensity creates more dynamic, engaging content.
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="space-y-4">
        <Slider
          value={[currentIndex]}
          onValueChange={handleSliderChange}
          min={0}
          max={2}
          step={1}
          className="w-full"
        />

        <div className="flex justify-between text-xs text-muted-foreground">
          {intensityValues.map((intensity, index) => {
            const info = intensityLabels[intensity];
            const isActive = intensity === value;
            
            return (
              <button
                key={intensity}
                onClick={() => onChange(intensity)}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg transition-all",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "hover:bg-muted"
                )}
              >
                <span className="text-base">{info.emoji}</span>
                <span className={cn(
                  "font-medium",
                  isActive && "text-primary"
                )}>
                  {info.label}
                </span>
              </button>
            );
          })}
        </div>

        <motion.div
          key={value}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-muted-foreground text-center bg-muted/50 p-2 rounded-lg"
        >
          {currentInfo.desc}
        </motion.div>
      </div>
    </div>
  );
}
