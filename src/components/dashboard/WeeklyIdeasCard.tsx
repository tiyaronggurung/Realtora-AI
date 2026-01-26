import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Lightbulb, 
  Home, 
  Calendar, 
  TrendingUp, 
  MapPin, 
  GraduationCap,
  PlayCircle,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useWeeklyIdeas, WeeklyIdea } from '@/hooks/use-weekly-ideas';
import { useNavigate } from 'react-router-dom';

const ideaIcons: Record<string, React.ElementType> = {
  new_listing: Home,
  open_house: Calendar,
  price_change: TrendingUp,
  market_trend: TrendingUp,
  neighborhood: MapPin,
  tip: GraduationCap,
};

const ideaColors: Record<string, string> = {
  new_listing: 'bg-primary/10 text-primary',
  open_house: 'bg-accent/10 text-accent',
  price_change: 'bg-success/10 text-success',
  market_trend: 'bg-info/10 text-info',
  neighborhood: 'bg-warning/10 text-warning',
  tip: 'bg-secondary text-foreground',
};

const calmEasing = [0.16, 1, 0.3, 1] as const;

interface WeeklyIdeasCardProps {
  hasMounted?: boolean;
}

export function WeeklyIdeasCard({ hasMounted = false }: WeeklyIdeasCardProps) {
  const { ideas, loading } = useWeeklyIdeas();
  const navigate = useNavigate();

  const handleCreateVideo = (idea: WeeklyIdea) => {
    // Navigate to video generator with pre-filled context
    const params = new URLSearchParams();
    if (idea.listingId) params.set('listingId', idea.listingId);
    if (idea.suggestedVideoType) params.set('type', idea.suggestedVideoType);
    if (idea.suggestedCta) params.set('cta', idea.suggestedCta);
    
    navigate(`/dashboard/video-generator?${params.toString()}`);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                <Skeleton className="w-10 h-10 rounded-lg" />
                <div className="flex-1">
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (ideas.length === 0) {
    return null;
  }

  return (
    <motion.div
      initial={hasMounted ? false : { opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, duration: 0.7, ease: calmEasing }}
    >
      <Card className="overflow-hidden border-accent/20 bg-gradient-to-br from-accent/5 via-transparent to-primary/5">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-gradient-primary flex items-center justify-center">
                <Lightbulb className="w-3.5 h-3.5 text-white" />
              </div>
              Weekly Ideas
            </h2>
            <Badge variant="outline" className="text-[10px] bg-accent/10 text-accent border-accent/30">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Suggested
            </Badge>
          </div>

          <div className="space-y-3">
            {ideas.map((idea, index) => {
              const Icon = ideaIcons[idea.type] || Lightbulb;
              const colorClass = ideaColors[idea.type] || 'bg-secondary text-foreground';
              
              return (
                <motion.div
                  key={idea.id}
                  initial={hasMounted ? false : { opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.08, duration: 0.5, ease: calmEasing }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-background/60 hover:bg-background/80 border border-border/40 hover:border-border transition-all group"
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">
                      {idea.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {idea.description}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 gap-1 text-accent hover:text-accent hover:bg-accent/10"
                    onClick={() => handleCreateVideo(idea)}
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Create</span>
                  </Button>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-border/40">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground hover:text-foreground"
              onClick={() => navigate('/dashboard/listing-agent')}
            >
              Add listing for more ideas
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
