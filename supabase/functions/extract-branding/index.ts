import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BrandingResult {
  success: boolean;
  branding?: {
    displayName?: string;
    bio?: string;
    logoUrl?: string;
    headshotUrl?: string;
    brandColors?: {
      primary?: string;
      secondary?: string;
      accent?: string;
    };
    specialties?: string[];
    socialLinks?: {
      instagram?: string;
      facebook?: string;
      tiktok?: string;
      youtube?: string;
    };
    city?: string;
    title?: string;
  };
  error?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url) {
      return new Response(
        JSON.stringify({ success: false, error: 'URL is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const firecrawlApiKey = Deno.env.get('FIRECRAWL_API_KEY');
    if (!firecrawlApiKey) {
      console.error('FIRECRAWL_API_KEY not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Branding extraction service not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Format URL
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = `https://${formattedUrl}`;
    }

    console.log('Extracting branding from:', formattedUrl);

    // Use Firecrawl to scrape with branding extraction
    const scrapeResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firecrawlApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: formattedUrl,
        formats: ['markdown', 'branding'],
        onlyMainContent: true,
        waitFor: 3000,
      }),
    });

    const scrapeData = await scrapeResponse.json();

    if (!scrapeResponse.ok) {
      console.error('Firecrawl API error:', scrapeData);
      return new Response(
        JSON.stringify({ success: false, error: scrapeData.error || 'Failed to scrape website' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Scrape successful, processing branding data...');

    // Extract branding data
    const data = scrapeData.data || scrapeData;
    const brandingData = data.branding || {};
    const markdown = data.markdown || '';
    const metadata = data.metadata || {};

    // Build branding result
    const result: BrandingResult = {
      success: true,
      branding: {
        displayName: extractName(markdown, metadata),
        bio: extractBio(markdown),
        logoUrl: brandingData.images?.logo || brandingData.logo || null,
        headshotUrl: extractHeadshot(markdown, brandingData),
        brandColors: {
          primary: brandingData.colors?.primary || null,
          secondary: brandingData.colors?.secondary || null,
          accent: brandingData.colors?.accent || null,
        },
        specialties: extractSpecialties(markdown),
        socialLinks: extractSocialLinks(markdown),
        city: extractCity(markdown),
        title: extractTitle(markdown),
      },
    };

    console.log('Branding extraction complete');

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error extracting branding:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to extract branding';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Helper functions to extract data from markdown content
function extractName(markdown: string, metadata: any): string | undefined {
  // Try metadata title first
  if (metadata.title) {
    const titleMatch = metadata.title.match(/^([A-Z][a-z]+ [A-Z][a-z]+)/);
    if (titleMatch) return titleMatch[1];
  }
  
  // Look for common patterns in markdown
  const patterns = [
    /(?:Real Estate Agent|Realtor|Broker)[:\s]+([A-Z][a-z]+ [A-Z][a-z]+)/i,
    /(?:About|Meet|I'm|Hi, I'm)\s+([A-Z][a-z]+ [A-Z][a-z]+)/i,
    /^#\s+([A-Z][a-z]+ [A-Z][a-z]+)/m,
  ];
  
  for (const pattern of patterns) {
    const match = markdown.match(pattern);
    if (match) return match[1];
  }
  
  return undefined;
}

function extractBio(markdown: string): string | undefined {
  // Look for about/bio sections
  const patterns = [
    /(?:About|Bio|About Me)[:\s]*\n+(.{50,300}?)(?:\n\n|$)/is,
    /(?:I am|I'm|As a|With over)\s+(.{50,300}?)(?:\n\n|$)/is,
  ];
  
  for (const pattern of patterns) {
    const match = markdown.match(pattern);
    if (match) {
      // Clean up the bio
      return match[1].replace(/\n/g, ' ').trim().slice(0, 300);
    }
  }
  
  return undefined;
}

function extractHeadshot(markdown: string, brandingData: any): string | undefined {
  // Check branding data for profile images
  if (brandingData.images?.favicon && !brandingData.images.favicon.includes('favicon')) {
    return brandingData.images.favicon;
  }
  
  // Look for image URLs in markdown that might be headshots
  const imgPattern = /!\[.*(?:headshot|profile|photo|agent|about).*\]\((https?:\/\/[^\)]+)\)/i;
  const match = markdown.match(imgPattern);
  if (match) return match[1];
  
  return undefined;
}

function extractSpecialties(markdown: string): string[] {
  const specialties: string[] = [];
  const lowercaseMarkdown = markdown.toLowerCase();
  
  const specialtyKeywords = [
    { keyword: 'luxury', id: 'luxury' },
    { keyword: 'residential', id: 'residential' },
    { keyword: 'commercial', id: 'commercial' },
    { keyword: 'investment', id: 'investment' },
    { keyword: 'first-time', id: 'first-time' },
    { keyword: 'first time buyer', id: 'first-time' },
    { keyword: 'relocation', id: 'relocation' },
    { keyword: 'condo', id: 'condos' },
    { keyword: 'townhome', id: 'condos' },
    { keyword: 'waterfront', id: 'waterfront' },
    { keyword: 'vacation', id: 'vacation' },
    { keyword: 'senior', id: 'seniors' },
    { keyword: 'military', id: 'military' },
    { keyword: 'va loan', id: 'military' },
    { keyword: 'foreclosure', id: 'foreclosures' },
    { keyword: 'land', id: 'land' },
    { keyword: 'multi-family', id: 'multifamily' },
    { keyword: 'rental', id: 'rentals' },
    { keyword: 'new construction', id: 'new-construction' },
  ];
  
  for (const { keyword, id } of specialtyKeywords) {
    if (lowercaseMarkdown.includes(keyword) && !specialties.includes(id)) {
      specialties.push(id);
    }
  }
  
  return specialties.slice(0, 5); // Max 5 specialties
}

function extractSocialLinks(markdown: string): { instagram?: string; facebook?: string; tiktok?: string; youtube?: string } {
  const links: { instagram?: string; facebook?: string; tiktok?: string; youtube?: string } = {};
  
  // Instagram
  const igMatch = markdown.match(/(?:instagram\.com|@)([a-zA-Z0-9._]+)/i);
  if (igMatch) links.instagram = `@${igMatch[1].replace(/^@/, '')}`;
  
  // Facebook
  const fbMatch = markdown.match(/facebook\.com\/([a-zA-Z0-9.]+)/i);
  if (fbMatch) links.facebook = fbMatch[1];
  
  // TikTok
  const tiktokMatch = markdown.match(/tiktok\.com\/@?([a-zA-Z0-9._]+)/i);
  if (tiktokMatch) links.tiktok = `@${tiktokMatch[1].replace(/^@/, '')}`;
  
  // YouTube
  const ytMatch = markdown.match(/youtube\.com\/(?:@|c\/|channel\/)?([a-zA-Z0-9_-]+)/i);
  if (ytMatch) links.youtube = ytMatch[1];
  
  return links;
}

function extractCity(markdown: string): string | undefined {
  // Common patterns for real estate agent locations
  const patterns = [
    /(?:serving|based in|located in|specializing in)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?(?:,\s*[A-Z]{2})?)/i,
    /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?),\s*([A-Z]{2})\s+(?:real estate|realtor|agent)/i,
  ];
  
  for (const pattern of patterns) {
    const match = markdown.match(pattern);
    if (match) {
      return match[2] ? `${match[1]}, ${match[2]}` : match[1];
    }
  }
  
  return undefined;
}

function extractTitle(markdown: string): string | undefined {
  const patterns = [
    /(?:Realtor|Real Estate Agent|Broker|Associate Broker|Sales Associate)(?:\s*®)?/i,
  ];
  
  for (const pattern of patterns) {
    const match = markdown.match(pattern);
    if (match) return match[0];
  }
  
  return undefined;
}
