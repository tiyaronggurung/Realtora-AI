import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface WeeklyIdea {
  id: string;
  type: 'new_listing' | 'open_house' | 'price_change' | 'market_trend' | 'neighborhood' | 'tip';
  title: string;
  description: string;
  suggestedVideoType: string;
  suggestedCta: string;
  priority: number;
  listingId?: string;
  listingAddress?: string;
}

interface Listing {
  id: string;
  address: string;
  listing_status: string;
  price: number | null;
  open_house_date: string | null;
  days_on_market: number | null;
  created_at: string;
}

const IDEA_TEMPLATES: Record<string, { title: string; description: string; videoType: string; cta: string }> = {
  new_listing: {
    title: 'First Impression Reel',
    description: 'New listing just dropped! Create a stunning video tour.',
    videoType: 'property_tour',
    cta: 'schedule_tour',
  },
  open_house: {
    title: 'Open House Reminder',
    description: 'Boost attendance with a quick invite video.',
    videoType: 'open_house_invite',
    cta: 'attend_open_house',
  },
  price_change: {
    title: 'Price Update Announcement',
    description: 'Share the exciting news about this price adjustment.',
    videoType: 'price_update',
    cta: 'schedule_tour',
  },
  market_trend: {
    title: 'Market Update',
    description: 'Share your expertise on current market conditions.',
    videoType: 'market_update',
    cta: 'contact_agent',
  },
  neighborhood: {
    title: 'Neighborhood Spotlight',
    description: 'Highlight the best features of your service area.',
    videoType: 'neighborhood_tour',
    cta: 'learn_more',
  },
  tip: {
    title: 'Home Buyer Tip',
    description: 'Share valuable advice for your audience.',
    videoType: 'educational',
    cta: 'follow_for_more',
  },
};

export function useWeeklyIdeas() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<WeeklyIdea[]>([]);
  const [loading, setLoading] = useState(true);
  const [agentType, setAgentType] = useState<string>('listing');

  const generateIdeasFromListings = useCallback((listings: Listing[], type: string): WeeklyIdea[] => {
    const generatedIdeas: WeeklyIdea[] = [];
    const now = new Date();

    for (const listing of listings) {
      // New listing (less than 7 days old)
      const createdAt = new Date(listing.created_at);
      const daysSinceCreated = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysSinceCreated <= 7 && listing.listing_status === 'active') {
        const template = IDEA_TEMPLATES.new_listing;
        generatedIdeas.push({
          id: `new_${listing.id}`,
          type: 'new_listing',
          title: template.title,
          description: `${listing.address} - ${template.description}`,
          suggestedVideoType: template.videoType,
          suggestedCta: template.cta,
          priority: 1,
          listingId: listing.id,
          listingAddress: listing.address,
        });
      }

      // Open house coming up
      if (listing.open_house_date) {
        const openHouseDate = new Date(listing.open_house_date);
        const daysUntilOpenHouse = Math.floor((openHouseDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysUntilOpenHouse >= 0 && daysUntilOpenHouse <= 5) {
          const template = IDEA_TEMPLATES.open_house;
          generatedIdeas.push({
            id: `oh_${listing.id}`,
            type: 'open_house',
            title: template.title,
            description: `${listing.address} - Open house in ${daysUntilOpenHouse} days`,
            suggestedVideoType: template.videoType,
            suggestedCta: template.cta,
            priority: 2,
            listingId: listing.id,
            listingAddress: listing.address,
          });
        }
      }
    }

    // Add generic ideas based on agent type
    if (type === 'listing' || type === 'team_lead') {
      const template = IDEA_TEMPLATES.market_trend;
      generatedIdeas.push({
        id: 'market_trend_weekly',
        type: 'market_trend',
        title: template.title,
        description: template.description,
        suggestedVideoType: template.videoType,
        suggestedCta: template.cta,
        priority: 3,
      });
    }

    if (type === 'buyer' || type === 'new') {
      const template = IDEA_TEMPLATES.tip;
      generatedIdeas.push({
        id: 'tip_weekly',
        type: 'tip',
        title: template.title,
        description: template.description,
        suggestedVideoType: template.videoType,
        suggestedCta: template.cta,
        priority: 3,
      });
    }

    const neighborhoodTemplate = IDEA_TEMPLATES.neighborhood;
    generatedIdeas.push({
      id: 'neighborhood_weekly',
      type: 'neighborhood',
      title: neighborhoodTemplate.title,
      description: neighborhoodTemplate.description,
      suggestedVideoType: neighborhoodTemplate.videoType,
      suggestedCta: neighborhoodTemplate.cta,
      priority: 4,
    });

    return generatedIdeas.sort((a, b) => a.priority - b.priority).slice(0, 4);
  }, []);

  const fetchIdeas = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      // Fetch profile for agent type
      const { data: profile } = await supabase
        .from('profiles')
        .select('agent_type')
        .eq('user_id', user.id)
        .maybeSingle();

      const type = profile?.agent_type || 'listing';
      setAgentType(type);

      // Fetch active listings
      const { data: listings } = await supabase
        .from('listings')
        .select('id, address, listing_status, price, open_house_date, days_on_market, created_at')
        .eq('user_id', user.id)
        .eq('listing_status', 'active')
        .order('created_at', { ascending: false })
        .limit(10);

      const generatedIdeas = generateIdeasFromListings(listings || [], type);
      setIdeas(generatedIdeas);
    } catch (error) {
      console.error('Error fetching weekly ideas:', error);
      // Fallback to generic ideas
      const mt = IDEA_TEMPLATES.market_trend;
      const tp = IDEA_TEMPLATES.tip;
      const nb = IDEA_TEMPLATES.neighborhood;
      setIdeas([
        { id: 'market_1', type: 'market_trend', title: mt.title, description: mt.description, suggestedVideoType: mt.videoType, suggestedCta: mt.cta, priority: 1 },
        { id: 'tip_1', type: 'tip', title: tp.title, description: tp.description, suggestedVideoType: tp.videoType, suggestedCta: tp.cta, priority: 2 },
        { id: 'neighborhood_1', type: 'neighborhood', title: nb.title, description: nb.description, suggestedVideoType: nb.videoType, suggestedCta: nb.cta, priority: 3 },
      ]);
    } finally {
      setLoading(false);
    }
  }, [user, generateIdeasFromListings]);

  useEffect(() => {
    fetchIdeas();
  }, [fetchIdeas]);

  return { ideas, loading, agentType, refetch: fetchIdeas };
}
