import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Building, 
  Home, 
  GraduationCap, 
  Users,
  Check,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const AGENT_TYPES = [
  {
    id: 'listing',
    label: 'Listing Agent',
    description: 'I primarily represent sellers',
    icon: Building,
    defaultCta: 'schedule_tour',
  },
  {
    id: 'buyer',
    label: 'Buyer Agent',
    description: 'I primarily represent buyers',
    icon: Home,
    defaultCta: 'contact_agent',
  },
  {
    id: 'new',
    label: 'New Agent',
    description: 'I\'m building my business',
    icon: GraduationCap,
    defaultCta: 'follow_for_more',
  },
  {
    id: 'team_lead',
    label: 'Team Lead',
    description: 'I manage a team of agents',
    icon: Users,
    defaultCta: 'schedule_tour',
  },
];

interface AgentTypeSelectorProps {
  onUpdate?: () => void;
}

export function AgentTypeSelector({ onUpdate }: AgentTypeSelectorProps) {
  const { user } = useAuth();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchAgentType() {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await supabase
          .from('profiles')
          .select('agent_type')
          .eq('user_id', user.id)
          .maybeSingle();

        setSelectedType(data?.agent_type || 'listing');
      } catch (error) {
        console.error('Error fetching agent type:', error);
        setSelectedType('listing');
      } finally {
        setLoading(false);
      }
    }

    fetchAgentType();
  }, [user]);

  const handleSelect = async (typeId: string) => {
    if (!user || saving) return;
    
    const previousType = selectedType;
    setSelectedType(typeId);
    setSaving(true);

    try {
      const agentConfig = AGENT_TYPES.find(t => t.id === typeId);
      
      const { error } = await supabase
        .from('profiles')
        .update({ 
          agent_type: typeId,
          default_cta: agentConfig?.defaultCta || 'schedule_tour',
        })
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('Agent type updated');
      onUpdate?.();
    } catch (error) {
      console.error('Error updating agent type:', error);
      setSelectedType(previousType);
      toast.error('Failed to update agent type');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="w-4 h-4 text-accent" />
          Agent Type
        </CardTitle>
        <CardDescription className="text-sm">
          Help us personalize your content suggestions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {AGENT_TYPES.map((type) => {
            const Icon = type.icon;
            const isSelected = selectedType === type.id;
            
            return (
              <motion.button
                key={type.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleSelect(type.id)}
                disabled={saving}
                className={cn(
                  'relative flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all text-center',
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 bg-background'
                )}
              >
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center"
                  >
                    {saving ? (
                      <Loader2 className="w-3 h-3 text-primary-foreground animate-spin" />
                    ) : (
                      <Check className="w-3 h-3 text-primary-foreground" />
                    )}
                  </motion.div>
                )}
                
                <div className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center mb-2',
                  isSelected ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                
                <p className="text-sm font-medium text-foreground">{type.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{type.description}</p>
              </motion.button>
            );
          })}
        </div>
        
        <p className="text-xs text-muted-foreground mt-4 text-center">
          This affects your Weekly Ideas and default CTAs
        </p>
      </CardContent>
    </Card>
  );
}
