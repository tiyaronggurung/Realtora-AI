import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle2, Copy, Download, Link, 
  Instagram, ChevronDown, ChevronUp, Sparkles, Send,
  BarChart3
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { AIReelRecord } from '@/hooks/use-ai-reels-history';
import { useAIReelsAnalytics } from '@/hooks/use-ai-reels-analytics';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface AIReelsNextStepsProps {
  reel: AIReelRecord;
  onUpdate: (updates: Partial<AIReelRecord>) => void;
  caption?: string;
  hashtags?: string[];
}

export function AIReelsNextSteps({ 
  reel, 
  onUpdate,
  caption = '',
  hashtags = []
}: AIReelsNextStepsProps) {
  const { trackEvent } = useAIReelsAnalytics();
  const [showPlatformTips, setShowPlatformTips] = useState(false);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);
  const hasTrackedRef = useRef(false);

  const isPosted = !!reel.posted_at;
  const hasLeadPage = !!reel.lead_page_slug;
  const hasMp4 = !!reel.mp4_media_id;
  const hasKit = !!reel.publish_kit_media_id;
  const showNextSteps = hasKit || hasLeadPage;

  const leadPageUrl = reel.lead_page_slug 
    ? `${window.location.origin}/l/${reel.lead_page_slug}`
    : '';
  const suggestedCTA = `👉 Learn more + contact me: ${leadPageUrl}`;
  const finalCaption = caption || `✨ Just listed! Check out this amazing property.\n\nDM for details or click the link in bio! 🏡`;
  const finalHashtags = hashtags.length > 0 
    ? hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' ')
    : '#realestate #property #justlisted #realtor #homeforsale';

  // Track view once
  useEffect(() => {
    if (showNextSteps && !hasTrackedRef.current) {
      trackEvent('ai_reels_next_steps_viewed' as any, { reel_id: reel.id });
      hasTrackedRef.current = true;
    }
  }, [showNextSteps, reel.id, trackEvent]);

  const handleCopy = async (text: string, itemKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItem(itemKey);
      toast.success('Copied to clipboard!');
      setTimeout(() => setCopiedItem(null), 2000);
    } catch {
      toast.error('Failed to copy');
    }
  };

  const handleMarkAsPosted = async () => {
    try {
      const now = new Date().toISOString();
      await supabase
        .from('ai_reels_usage')
        .update({ posted_at: now })
        .eq('id', reel.id);
      
      onUpdate({ posted_at: now });
      trackEvent('ai_reels_marked_posted' as any, { reel_id: reel.id, preset_id: reel.preset_id || undefined });
      toast.success('Marked as posted! 🎉');
    } catch (error) {
      console.error('Failed to mark as posted:', error);
      toast.error('Failed to update');
    }
  };

  if (!showNextSteps) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 p-4 rounded-xl border-2 border-primary/20 bg-primary/5"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
            <Send className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h4 className="font-semibold text-sm">Ready to Post</h4>
            <p className="text-xs text-muted-foreground">Follow these steps to share your reel</p>
          </div>
        </div>
        {isPosted && (
          <Badge variant="secondary" className="gap-1 bg-emerald-500/10 text-emerald-600">
            <CheckCircle2 className="h-3 w-3" />
            Posted
          </Badge>
        )}
      </div>

      <div className="space-y-3">
        <StepItem number={1} title="Download your video" description={hasMp4 ? 'MP4 ready for posting' : 'Download publish kit for all files'} completed={hasMp4 || hasKit} icon={<Download className="h-4 w-4" />} />
        
        <StepItem number={2} title="Copy caption + hashtags" description="Click to copy your ready-made caption" completed={copiedItem === 'caption'} icon={<Copy className="h-4 w-4" />}
          action={
            <div className="flex gap-2 mt-2">
              <Button variant="outline" size="sm" onClick={() => handleCopy(finalCaption, 'caption')} className={cn('text-xs gap-1.5', copiedItem === 'caption' && 'bg-emerald-500/10 border-emerald-500')}>
                {copiedItem === 'caption' ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />} Caption
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleCopy(finalHashtags, 'hashtags')} className={cn('text-xs gap-1.5', copiedItem === 'hashtags' && 'bg-emerald-500/10 border-emerald-500')}>
                {copiedItem === 'hashtags' ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />} Hashtags
              </Button>
            </div>
          }
        />

        {hasLeadPage && (
          <StepItem number={3} title="Add your lead capture link" description="Include in your bio or swipe-up" completed={copiedItem === 'leadUrl'} icon={<Link className="h-4 w-4" />}
            action={
              <div className="space-y-2 mt-2">
                <Button variant="outline" size="sm" onClick={() => handleCopy(leadPageUrl, 'leadUrl')} className={cn('text-xs gap-1.5 w-full justify-start', copiedItem === 'leadUrl' && 'bg-emerald-500/10 border-emerald-500')}>
                  {copiedItem === 'leadUrl' ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  <span className="truncate">{leadPageUrl}</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => handleCopy(suggestedCTA, 'cta')} className={cn('text-xs gap-1.5 w-full justify-start text-muted-foreground', copiedItem === 'cta' && 'bg-emerald-500/10')}>
                  {copiedItem === 'cta' ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : <Sparkles className="h-3 w-3" />} Copy suggested CTA text
                </Button>
              </div>
            }
          />
        )}

        <Collapsible open={showPlatformTips} onOpenChange={setShowPlatformTips}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-full justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-2"><Instagram className="h-3 w-3" /> Platform posting tips</span>
              {showPlatformTips ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-2 p-3 rounded-lg bg-muted/50 space-y-3 text-xs">
              <div><h5 className="font-medium mb-1">📱 Instagram Reels</h5><ul className="list-disc list-inside text-muted-foreground pl-1"><li>Best times: 11am-1pm or 7-9pm</li><li>Add trending audio for 2-3x reach</li></ul></div>
              <div><h5 className="font-medium mb-1">🎵 TikTok</h5><ul className="list-disc list-inside text-muted-foreground pl-1"><li>First 3 seconds are crucial</li><li>Engage with comments immediately</li></ul></div>
              <div><h5 className="font-medium mb-1">▶️ YouTube Shorts</h5><ul className="list-disc list-inside text-muted-foreground pl-1"><li>Use descriptive titles with keywords</li><li>Add #Shorts in description</li></ul></div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>

      <Separator />

      {!isPosted ? (
        <Button variant="default" className="w-full gap-2" onClick={handleMarkAsPosted}>
          <CheckCircle2 className="h-4 w-4" /> Mark as Posted
        </Button>
      ) : hasLeadPage ? (
        <Button variant="outline" className="w-full gap-2" onClick={() => document.getElementById('lead-metrics')?.scrollIntoView({ behavior: 'smooth' })}>
          <BarChart3 className="h-4 w-4" /> Check Results
        </Button>
      ) : (
        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Posted {reel.posted_at ? new Date(reel.posted_at).toLocaleDateString() : ''}
        </div>
      )}
    </motion.div>
  );
}

function StepItem({ number, title, description, completed, icon, action }: { number: number; title: string; description: string; completed?: boolean; icon: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className={cn('h-6 w-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0', completed ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground')}>
        {completed ? <CheckCircle2 className="h-3.5 w-3.5" /> : number}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">{icon}<h5 className="font-medium text-sm">{title}</h5></div>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        {action}
      </div>
    </div>
  );
}
