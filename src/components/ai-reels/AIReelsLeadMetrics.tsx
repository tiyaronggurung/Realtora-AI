import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Eye, MousePointer, Users, TrendingUp, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAIReelsPipeline } from '@/hooks/use-ai-reels-pipeline';

interface LeadMetrics {
  views: number;
  clicks: number;
  leads: number;
  conversionRate: number;
}

interface AIReelsLeadMetricsProps {
  slug: string;
  reelId: string;
  onCopy: () => void;
}

export function AIReelsLeadMetrics({ slug, reelId, onCopy }: AIReelsLeadMetricsProps) {
  const { getLeadPageMetrics, copyLeadPageLink } = useAIReelsPipeline();
  const [metrics, setMetrics] = useState<LeadMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      setLoading(true);
      const data = await getLeadPageMetrics(slug);
      setMetrics(data);
      setLoading(false);
    };
    fetchMetrics();
  }, [slug, getLeadPageMetrics]);

  const handleCopy = async () => {
    await copyLeadPageLink(slug, reelId);
    onCopy();
  };

  const leadPageUrl = `${window.location.origin}/l/${slug}`;

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-muted rounded w-24" />
        <div className="grid grid-cols-4 gap-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const statItems = [
    { 
      icon: Eye, 
      label: 'Views', 
      value: metrics.views,
      tooltip: 'Total page views'
    },
    { 
      icon: MousePointer, 
      label: 'Clicks', 
      value: metrics.clicks,
      tooltip: 'CTA button clicks'
    },
    { 
      icon: Users, 
      label: 'Leads', 
      value: metrics.leads,
      tooltip: 'Form submissions'
    },
    { 
      icon: TrendingUp, 
      label: 'Rate', 
      value: `${metrics.conversionRate.toFixed(1)}%`,
      tooltip: 'Conversion rate (leads/views)'
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          Lead Performance
        </h4>
        {metrics.leads > 0 && (
          <span className="px-2 py-0.5 text-xs font-medium bg-green-500/10 text-green-600 dark:text-green-400 rounded-full">
            Active
          </span>
        )}
      </div>

      <TooltipProvider>
        <div className="grid grid-cols-4 gap-2">
          {statItems.map((item) => (
            <Tooltip key={item.label}>
              <TooltipTrigger asChild>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="p-2 rounded-lg bg-muted/50 text-center cursor-default"
                >
                  <item.icon className="h-3.5 w-3.5 mx-auto mb-1 text-muted-foreground" />
                  <div className="text-sm font-semibold">{item.value}</div>
                  <div className="text-[10px] text-muted-foreground">{item.label}</div>
                </motion.div>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>{item.tooltip}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </TooltipProvider>

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 gap-2"
          onClick={handleCopy}
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Link
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2"
          asChild
        >
          <a href={leadPageUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
