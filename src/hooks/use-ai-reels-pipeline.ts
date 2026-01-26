import { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from './use-user-profile';
import { useVideoLeads } from './use-video-leads';
import { useAIReelsAnalytics } from './use-ai-reels-analytics';
import { AIReelRecord } from './use-ai-reels-history';
import { getPresetById } from '@/lib/ai-reel-presets';
import { toast } from 'sonner';

// Types for publish kit
interface AIReelPublishKitOptions {
  reel: AIReelRecord;
  caption?: string;
  hashtags?: string[];
  listingAddress?: string;
}

interface LeadPageMetrics {
  views: number;
  clicks: number;
  leads: number;
  conversionRate: number;
}

// Generate AI caption based on prompt and agent brand
async function generateAICaption(
  prompt: string | null,
  presetId: string | null,
  brandTone: string,
  emojiUsage: string,
  agentName?: string | null
): Promise<{ caption: string; hashtags: string[] }> {
  const preset = presetId ? getPresetById(presetId) : null;
  const presetName = preset?.name || 'AI Reel';
  
  // Build caption based on brand settings
  const emojiIntro = emojiUsage === 'heavy' ? '✨🏡🎬 ' : emojiUsage === 'moderate' ? '🏡 ' : '';
  const emojiOutro = emojiUsage === 'heavy' ? ' 🔥🏠✨' : '';
  
  // Tone-based hooks
  const hooks: Record<string, string[]> = {
    professional: [
      'Experience this property like never before.',
      'Step inside your future home.',
      'Discover what makes this listing special.',
    ],
    friendly: [
      'Check out this amazing property!',
      'You\'re going to love this one!',
      'Wait until you see inside...',
    ],
    luxury: [
      'Elegance meets modern living.',
      'Where luxury becomes lifestyle.',
      'An extraordinary residence awaits.',
    ],
    bold: [
      'STOP SCROLLING. You need to see this.',
      'This is THE one.',
      'Game changer alert! 🚨',
    ]
  };

  const toneHooks = hooks[brandTone] || hooks.professional;
  const hook = toneHooks[Math.floor(Math.random() * toneHooks.length)];
  
  // Build caption
  let caption = `${emojiIntro}${hook}${emojiOutro}\n\n`;
  
  if (prompt) {
    // Extract key details from prompt
    const cleanPrompt = prompt.replace(/smooth|cinematic|camera|pan|zoom|stabilized/gi, '').trim();
    if (cleanPrompt.length > 10) {
      caption += `${cleanPrompt}\n\n`;
    }
  }
  
  // CTA based on tone
  const ctas: Record<string, string> = {
    professional: 'DM for details or schedule a private showing.',
    friendly: 'Drop a 🏡 in the comments if you want more info!',
    luxury: 'Private viewings available by appointment.',
    bold: 'LINK IN BIO. Don\'t miss out!'
  };
  
  caption += ctas[brandTone] || ctas.professional;
  
  if (agentName) {
    caption += `\n\n📞 ${agentName}`;
  }

  // Generate hashtags based on preset category
  const baseHashtags = ['#realestate', '#property', '#dreamhome', '#realtor'];
  const categoryHashtags: Record<string, string[]> = {
    elegant: ['#luxuryrealestate', '#luxuryhomes', '#modernhome', '#architecture'],
    dynamic: ['#newlisting', '#justlisted', '#homeforsale', '#househunting'],
    smooth: ['#realestatevideo', '#propertytour', '#homestyle', '#interiordesign']
  };
  
  const category = preset?.category || 'smooth';
  const hashtags = [...baseHashtags, ...(categoryHashtags[category] || [])];

  return { caption, hashtags };
}

// Posting instructions for AI Reels
function generateAIReelPostingInstructions(presetName: string): string {
  return [
    '📦 AI Reel Publish Kit',
    `Motion Style: ${presetName}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '',
    'Contents:',
    '• video.mp4 - Your AI-generated reel (9:16)',
    '• cover.jpg - Thumbnail image',
    '• caption.txt - AI-generated caption',
    '• hashtags.txt - Curated hashtags',
    '',
    '📱 Instagram Reels Best Practices:',
    '• Post between 11am-1pm or 7pm-9pm',
    '• Add trending audio for 2-3x more reach',
    '• Use 3-5 hashtags max',
    '• Share to Story for extra visibility',
    '',
    '📱 TikTok Best Practices:',
    '• First 3 seconds are crucial',
    '• Use TikTok\'s built-in sounds',
    '• Engage with comments immediately',
    '',
    '📱 YouTube Shorts Best Practices:',
    '• Use descriptive titles with keywords',
    '• Add #Shorts in description',
    '• Cross-promote on main channel',
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Made with Realtora AI',
    'https://realtora.ai',
  ].join('\n');
}

// Extract frame from video for cover image
async function extractVideoFrame(
  videoUrl: string, 
  position: 'first' | 'middle' = 'first'
): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      const targetTime = position === 'middle' ? video.duration / 2 : 0.5;
      video.currentTime = Math.min(targetTime, video.duration - 0.5);
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      // Use 9:16 aspect ratio for vertical video covers
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        resolve(null);
        return;
      }

      // Draw video frame to canvas (cover mode)
      const videoRatio = video.videoWidth / video.videoHeight;
      const canvasRatio = canvas.width / canvas.height;
      
      let drawWidth, drawHeight, offsetX, offsetY;
      
      if (videoRatio > canvasRatio) {
        drawHeight = canvas.height;
        drawWidth = canvas.height * videoRatio;
        offsetX = (canvas.width - drawWidth) / 2;
        offsetY = 0;
      } else {
        drawWidth = canvas.width;
        drawHeight = canvas.width / videoRatio;
        offsetX = 0;
        offsetY = (canvas.height - drawHeight) / 2;
      }

      ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
      
      canvas.toBlob(
        (blob) => resolve(blob),
        'image/jpeg',
        0.92
      );
    };

    video.onerror = () => resolve(null);
    video.src = videoUrl;
    video.load();
  });
}

// Fetch file as blob
async function fetchAsBlob(url: string): Promise<Blob | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch');
    return await response.blob();
  } catch (err) {
    console.error('Failed to fetch file:', err);
    return null;
  }
}

export function useAIReelsPipeline() {
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const { createLeadPage } = useVideoLeads();
  const { trackEvent } = useAIReelsAnalytics();
  
  const [isSaving, setIsSaving] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isGeneratingKit, setIsGeneratingKit] = useState(false);
  const [isCreatingLeadPage, setIsCreatingLeadPage] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [kitProgress, setKitProgress] = useState(0);

  // 1. Save AI Reel to Media Library (WebM)
  const saveToLibrary = useCallback(async (reel: AIReelRecord): Promise<string | null> => {
    if (!reel.output_video_url || !user) return null;
    if (reel.library_media_id) {
      toast.info('Already saved to library');
      return reel.library_media_id;
    }

    setIsSaving(true);
    try {
      const response = await fetch(reel.output_video_url);
      const blob = await response.blob();
      const fileName = `ai-reels/${reel.id}.webm`;

      const { error: uploadError } = await supabase.storage
        .from('user-media')
        .upload(fileName, blob, { contentType: 'video/webm', upsert: true });

      if (uploadError) throw uploadError;

      const preset = reel.preset_id ? getPresetById(reel.preset_id) : null;
      
      const { data: mediaEntry, error: insertError } = await supabase
        .from('media_library')
        .insert({
          user_id: user.id,
          file_name: reel.title || `AI Reel - ${preset?.name || 'Custom'}`,
          file_path: fileName,
          file_type: 'video',
          mime_type: 'video/webm',
          file_size: blob.size,
          tags: ['ai-reel', preset?.category || 'custom', reel.export_preset || 'reels'],
          ai_metadata: {
            source: 'ai_reels',
            preset_id: reel.preset_id,
            quality_score: reel.quality_score,
            duration_seconds: reel.duration_seconds
          } as any
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Update reel record
      await supabase
        .from('ai_reels_usage')
        .update({ library_media_id: mediaEntry.id })
        .eq('id', reel.id);

      trackEvent('ai_reels_saved_to_library', { 
        reel_id: reel.id, 
        preset_id: reel.preset_id || undefined,
        quality_score: reel.quality_score || undefined
      });
      
      toast.success('Saved to Media Library!');
      return mediaEntry.id;
    } catch (error) {
      console.error('Failed to save to library:', error);
      toast.error('Failed to save to library');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [user, trackEvent]);

  // 2. Convert to MP4 (with idempotency check)
  const convertToMp4 = useCallback(async (
    reel: AIReelRecord, 
    download: boolean = true
  ): Promise<{ url: string; mediaId: string } | null> => {
    if (!reel.output_video_url || !user) return null;

    // Idempotency: If mp4_media_id exists, try to get the existing URL
    if (reel.mp4_media_id) {
      try {
        const { data: existingMedia } = await supabase
          .from('media_library')
          .select('file_path')
          .eq('id', reel.mp4_media_id)
          .single();
        
        if (existingMedia) {
          const { data: urlData } = supabase.storage
            .from('user-media')
            .getPublicUrl(existingMedia.file_path);
          
          if (download && urlData?.publicUrl) {
            const a = document.createElement('a');
            a.href = urlData.publicUrl;
            a.download = `ai-reel-${reel.id}.mp4`;
            a.click();
          }
          
          toast.success('MP4 ready for download!');
          return { url: urlData?.publicUrl || '', mediaId: reel.mp4_media_id };
        }
      } catch (error) {
        console.warn('Existing MP4 not found, will reconvert');
      }
    }

    setIsConverting(true);
    setConversionProgress(10);

    try {
      trackEvent('ai_reels_mp4_conversion_started' as any, { 
        reel_id: reel.id,
        preset_id: reel.preset_id || undefined,
        export_preset: reel.export_preset || 'instagram-reels'
      });

      const { data, error } = await supabase.functions.invoke('convert-video', {
        body: {
          sourceUrl: reel.output_video_url,
          exportPreset: reel.export_preset || 'instagram-reels',
          aspectRatio: '9:16',
          metadata: {
            source: 'ai_reels',
            reel_id: reel.id,
            preset_id: reel.preset_id
          }
        }
      });

      if (error) throw error;
      setConversionProgress(80);

      if (data?.outputUrl) {
        // Update reel with mp4 media id
        if (data.mediaId) {
          await supabase
            .from('ai_reels_usage')
            .update({ mp4_media_id: data.mediaId })
            .eq('id', reel.id);
        }

        if (download) {
          const a = document.createElement('a');
          a.href = data.outputUrl;
          a.download = `ai-reel-${reel.id}.mp4`;
          a.click();
        }

        setConversionProgress(100);
        
        trackEvent('ai_reels_mp4_conversion_succeeded' as any, { 
          reel_id: reel.id,
          preset_id: reel.preset_id || undefined
        });

        toast.success('MP4 ready!');
        return { url: data.outputUrl, mediaId: data.mediaId };
      }

      throw new Error('No output URL received');
    } catch (error) {
      console.error('Failed to convert to MP4:', error);
      trackEvent('ai_reels_mp4_conversion_failed' as any, { 
        reel_id: reel.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      toast.error('Failed to convert to MP4');
      return null;
    } finally {
      setIsConverting(false);
      setConversionProgress(0);
    }
  }, [user, trackEvent]);

  // 3. Generate Publish Kit
  const generatePublishKit = useCallback(async (
    options: AIReelPublishKitOptions
  ): Promise<{ success: boolean; mediaId?: string }> => {
    const { reel, caption: providedCaption, hashtags: providedHashtags, listingAddress } = options;
    
    if (!reel.output_video_url || !user) {
      toast.error('No video available');
      return { success: false };
    }

    // Check if already generated
    if (reel.publish_kit_media_id) {
      toast.info('Publish Kit already generated - downloading again');
    }

    setIsGeneratingKit(true);
    setKitProgress(0);

    try {
      const zip = new JSZip();
      const preset = reel.preset_id ? getPresetById(reel.preset_id) : null;
      
      // Get or convert to MP4
      setKitProgress(10);
      let mp4Url = reel.mp4_media_id ? null : null;
      let videoBlob: Blob | null = null;
      
      // First try to use existing MP4 or convert
      if (!reel.mp4_media_id) {
        const mp4Result = await convertToMp4(reel, false);
        mp4Url = mp4Result?.url || null;
      }
      
      // Fetch the MP4 (or fallback to WebM)
      const videoUrl = mp4Url || reel.output_video_url;
      videoBlob = await fetchAsBlob(videoUrl);
      
      if (!videoBlob) {
        throw new Error('Failed to download video');
      }
      
      const videoExt = mp4Url ? 'mp4' : 'webm';
      zip.file(`video.${videoExt}`, videoBlob);
      setKitProgress(40);

      // Generate cover image from video frame
      const coverBlob = await extractVideoFrame(reel.output_video_url, 'first');
      if (coverBlob) {
        zip.file('cover.jpg', coverBlob);
      }
      setKitProgress(55);

      // Generate or use provided caption/hashtags
      let caption = providedCaption || '';
      let hashtags = providedHashtags || [];
      
      if (!caption || hashtags.length === 0) {
        const generated = await generateAICaption(
          reel.prompt,
          reel.preset_id,
          profile?.brand_tone || 'professional',
          profile?.emoji_usage || 'moderate',
          profile?.display_name
        );
        caption = caption || generated.caption;
        hashtags = hashtags.length > 0 ? hashtags : generated.hashtags;
      }
      
      zip.file('caption.txt', caption);
      zip.file('hashtags.txt', hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' '));
      setKitProgress(70);

      // Posting instructions
      const instructions = generateAIReelPostingInstructions(preset?.name || 'AI Reel');
      zip.file('posting_instructions.txt', instructions);
      setKitProgress(80);

      // Generate zip
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      setKitProgress(90);

      // Download
      const timestamp = new Date().toISOString().slice(0, 10);
      const addressSlug = listingAddress?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'ai-reel';
      const filename = `realtora_ai-reel_${addressSlug}_${timestamp}.zip`;
      
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Save to media library
      const filePath = `${user.id}/kits/ai-reels/${filename}`;
      
      await supabase.storage
        .from('user-media')
        .upload(filePath, zipBlob, { 
          contentType: 'application/zip',
          upsert: true 
        });

      const { data: kitEntry } = await supabase
        .from('media_library')
        .insert({
          user_id: user.id,
          file_name: `AI Reel Publish Kit - ${preset?.name || 'Custom'}`,
          file_path: filePath,
          file_type: 'kit',
          mime_type: 'application/zip',
          file_size: zipBlob.size,
          property_address: listingAddress || null,
          tags: ['publish-kit', 'ai-reels', reel.export_preset || 'reels'],
          ai_metadata: {
            source: 'ai_reels',
            reel_id: reel.id,
            preset_id: reel.preset_id,
            quality_score: reel.quality_score
          } as any
        })
        .select('id')
        .single();

      // Update reel with kit media id
      if (kitEntry) {
        await supabase
          .from('ai_reels_usage')
          .update({ publish_kit_media_id: kitEntry.id })
          .eq('id', reel.id);
      }

      setKitProgress(100);
      
      trackEvent('ai_reels_publish_kit_downloaded', { 
        reel_id: reel.id,
        preset_id: reel.preset_id || undefined,
        quality_score: reel.quality_score || undefined,
        export_preset: reel.export_preset || undefined
      });

      toast.success('Publish Kit downloaded!');
      return { success: true, mediaId: kitEntry?.id };
    } catch (error) {
      console.error('Failed to generate publish kit:', error);
      toast.error('Failed to generate Publish Kit');
      return { success: false };
    } finally {
      setIsGeneratingKit(false);
      setKitProgress(0);
    }
  }, [user, profile, convertToMp4, trackEvent]);

  // 4. Create Lead Capture Page
  const createAIReelLeadPage = useCallback(async (
    reel: AIReelRecord,
    propertyAddress?: string
  ): Promise<{ slug: string; url: string } | null> => {
    if (!user || !profile) {
      toast.error('Please complete your profile first');
      return null;
    }

    // Check if already exists
    if (reel.lead_page_slug) {
      const url = `${window.location.origin}/l/${reel.lead_page_slug}`;
      toast.info('Lead page already exists');
      return { slug: reel.lead_page_slug, url };
    }

    setIsCreatingLeadPage(true);

    try {
      // Fetch full profile for lead page details
      const { data: fullProfile } = await supabase
        .from('profiles')
        .select('display_name, title, avatar_url, logo_url, headshot_url, social_instagram, social_facebook')
        .eq('user_id', user.id)
        .single();

      const page = await createLeadPage({
        agentName: fullProfile?.display_name || profile.display_name || 'Real Estate Agent',
        agentTitle: fullProfile?.title || profile.title || undefined,
        headshotUrl: fullProfile?.headshot_url || fullProfile?.avatar_url || undefined,
        logoUrl: fullProfile?.logo_url || undefined,
        propertyAddress: propertyAddress || undefined,
        ctaText: 'Schedule a Showing',
      });

      if (!page) throw new Error('Failed to create lead page');

      // Update reel with slug
      await supabase
        .from('ai_reels_usage')
        .update({ lead_page_slug: page.slug })
        .eq('id', reel.id);

      const url = `${window.location.origin}/l/${page.slug}`;

      trackEvent('ai_reels_lead_page_created', { 
        reel_id: reel.id,
        preset_id: reel.preset_id || undefined,
        quality_score: reel.quality_score || undefined
      });

      toast.success('Lead capture page created!');
      return { slug: page.slug, url };
    } catch (error) {
      console.error('Failed to create lead page:', error);
      toast.error('Failed to create lead page');
      return null;
    } finally {
      setIsCreatingLeadPage(false);
    }
  }, [user, profile, createLeadPage, trackEvent]);

  // 5. Copy lead page link
  const copyLeadPageLink = useCallback(async (slug: string, reelId: string) => {
    const url = `${window.location.origin}/l/${slug}`;
    await navigator.clipboard.writeText(url);
    
    trackEvent('ai_reels_lead_page_copied' as any, { reel_id: reelId });
    toast.success('Link copied to clipboard!');
  }, [trackEvent]);

  // 6. Get lead page metrics
  const getLeadPageMetrics = useCallback(async (slug: string): Promise<LeadPageMetrics | null> => {
    if (!user) return null;

    try {
      // Get lead page
      const { data: page } = await supabase
        .from('video_lead_pages')
        .select('id, views_count')
        .eq('slug', slug)
        .eq('user_id', user.id)
        .single();

      if (!page) return null;

      // Get submissions count
      const { count: leadsCount } = await supabase
        .from('video_lead_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('lead_page_id', page.id);

      // Get clicks from analytics (approximate)
      const { count: clicksCount } = await supabase
        .from('analytics_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('event_name', 'video_lite_lead_click')
        .filter('event_props->>lead_page_id', 'eq', page.id);

      const views = page.views_count || 0;
      const leads = leadsCount || 0;
      const clicks = clicksCount || 0;
      const conversionRate = views > 0 ? (leads / views) * 100 : 0;

      return { views, clicks, leads, conversionRate };
    } catch (error) {
      console.error('Failed to get lead page metrics:', error);
      return null;
    }
  }, [user]);

  return {
    // Actions
    saveToLibrary,
    convertToMp4,
    generatePublishKit,
    createAIReelLeadPage,
    copyLeadPageLink,
    getLeadPageMetrics,
    // State
    isSaving,
    isConverting,
    isGeneratingKit,
    isCreatingLeadPage,
    conversionProgress,
    kitProgress
  };
}
