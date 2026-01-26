import { motion } from "framer-motion";
import { Check, Crown, Sparkles } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { EndCardTemplate } from "@/lib/video-generator";

// Extended template definitions
export interface EndCardTemplateInfo {
  id: EndCardTemplate | string;
  label: string;
  desc: string;
  category: 'classic' | 'modern' | 'bold';
  preview: {
    bg: string;
    textColor: string;
    accentColor: string;
  };
  isPremium?: boolean;
}

export const END_CARD_TEMPLATE_OPTIONS: EndCardTemplateInfo[] = [
  // Classic
  { 
    id: 'minimal', 
    label: 'Minimal', 
    desc: 'Clean white background',
    category: 'classic',
    preview: { bg: 'bg-white', textColor: 'text-gray-900', accentColor: 'bg-gray-200' }
  },
  { 
    id: 'modern', 
    label: 'Modern', 
    desc: 'Dark gradient with purple accents',
    category: 'modern',
    preview: { bg: 'bg-gradient-to-br from-slate-900 to-purple-900', textColor: 'text-white', accentColor: 'bg-purple-500' }
  },
  { 
    id: 'luxury', 
    label: 'Luxury', 
    desc: 'Black with gold accents',
    category: 'classic',
    preview: { bg: 'bg-black', textColor: 'text-white', accentColor: 'bg-amber-500' }
  },
  // Bold
  { 
    id: 'bold', 
    label: 'Bold', 
    desc: 'High contrast with pop colors',
    category: 'bold',
    preview: { bg: 'bg-gradient-to-br from-red-600 to-orange-500', textColor: 'text-white', accentColor: 'bg-yellow-400' }
  },
  { 
    id: 'warm', 
    label: 'Warm', 
    desc: 'Earthy tones, inviting feel',
    category: 'modern',
    preview: { bg: 'bg-gradient-to-br from-amber-100 to-orange-100', textColor: 'text-amber-900', accentColor: 'bg-amber-600' }
  },
  { 
    id: 'clean-white', 
    label: 'Clean White', 
    desc: 'Bright and professional',
    category: 'classic',
    preview: { bg: 'bg-gray-50', textColor: 'text-gray-800', accentColor: 'bg-blue-500' }
  },
  { 
    id: 'neon', 
    label: 'Neon', 
    desc: 'Vibrant gradients, modern edge',
    category: 'bold',
    preview: { bg: 'bg-gradient-to-br from-violet-600 via-pink-500 to-cyan-400', textColor: 'text-white', accentColor: 'bg-cyan-300' },
    isPremium: true
  },
  { 
    id: 'coastal', 
    label: 'Coastal', 
    desc: 'Beach vibes, blue tones',
    category: 'modern',
    preview: { bg: 'bg-gradient-to-br from-sky-100 to-blue-200', textColor: 'text-blue-900', accentColor: 'bg-sky-500' }
  },
  { 
    id: 'forest', 
    label: 'Forest', 
    desc: 'Natural greens, organic feel',
    category: 'modern',
    preview: { bg: 'bg-gradient-to-br from-emerald-800 to-green-900', textColor: 'text-white', accentColor: 'bg-emerald-400' }
  },
  { 
    id: 'midnight', 
    label: 'Midnight', 
    desc: 'Deep blues, elegant',
    category: 'classic',
    preview: { bg: 'bg-gradient-to-br from-slate-900 to-blue-950', textColor: 'text-white', accentColor: 'bg-blue-400' }
  },
];

interface EndCardTemplatesProps {
  value: EndCardTemplate | string;
  onChange: (value: EndCardTemplate | string) => void;
  showCategories?: boolean;
}

export function EndCardTemplates({ 
  value, 
  onChange,
  showCategories = true
}: EndCardTemplatesProps) {
  const categories = ['classic', 'modern', 'bold'] as const;
  
  const renderTemplate = (template: EndCardTemplateInfo) => (
    <motion.button
      key={template.id}
      onClick={() => onChange(template.id as EndCardTemplate)}
      className={cn(
        "relative flex flex-col rounded-xl border-2 overflow-hidden transition-all",
        value === template.id
          ? "border-primary ring-2 ring-primary/20"
          : "border-border hover:border-primary/50"
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Preview */}
      <div className={cn(
        "aspect-video flex items-center justify-center",
        template.preview.bg
      )}>
        <div className={cn("text-center px-3", template.preview.textColor)}>
          <div className={cn("w-8 h-1 rounded-full mx-auto mb-2", template.preview.accentColor)} />
          <p className="text-[10px] font-semibold truncate">Agent Name</p>
          <p className="text-[8px] opacity-70">Real Estate</p>
        </div>
      </div>
      
      {/* Label */}
      <div className="p-2 bg-card">
        <div className="flex items-center justify-between">
          <p className="font-medium text-xs truncate">{template.label}</p>
          {value === template.id && (
            <Check className="w-3 h-3 text-primary shrink-0" />
          )}
        </div>
        <p className="text-[9px] text-muted-foreground truncate">{template.desc}</p>
      </div>
      
      {/* Premium badge */}
      {template.isPremium && (
        <div className="absolute top-1 right-1">
          <Badge variant="secondary" className="text-[8px] px-1 py-0 gap-0.5">
            <Crown className="w-2 h-2" />
            PRO
          </Badge>
        </div>
      )}
    </motion.button>
  );

  if (!showCategories) {
    return (
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          End Card Template
        </Label>
        <div className="grid grid-cols-3 gap-2">
          {END_CARD_TEMPLATE_OPTIONS.map(renderTemplate)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Label className="flex items-center gap-2">
        <Sparkles className="w-4 h-4" />
        End Card Style
      </Label>
      
      {categories.map((category) => {
        const templates = END_CARD_TEMPLATE_OPTIONS.filter(t => t.category === category);
        if (templates.length === 0) return null;
        
        return (
          <div key={category} className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground capitalize">
              {category === 'classic' && '🏛️ Classic'}
              {category === 'modern' && '✨ Modern'}
              {category === 'bold' && '🔥 Bold'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {templates.map(renderTemplate)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
