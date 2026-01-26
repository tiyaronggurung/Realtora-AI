import { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type CoverSource = 'first' | 'middle' | 'last' | 'endcard' | 'auto';

interface PublishKitOptions {
  mp4Url: string;
  mp4Filename: string;
  coverSource: CoverSource;
  images: string[];
  aspectRatio: { width: number; height: number };
  caption?: string;
  hashtags?: string[];
  listingAddress?: string;
  agentName?: string;
  phone?: string;
  email?: string;
  exportPreset?: string;
  endCardTemplate?: string;
  showEndCard?: boolean;
}

interface PublishKitResult {
  success: boolean;
  filename?: string;
  error?: string;
}

// Posting instructions template
const generatePostingInstructions = (preset: string, platform: string): string => {
  const tips: Record<string, string[]> = {
    'instagram-reels': [
      '📱 Instagram Reels Best Practices:',
      '• Post between 11am-1pm or 7pm-9pm for max engagement',
      '• Add trending audio after upload for 2-3x more reach',
      '• Use 3-5 hashtags max (Instagram now prefers fewer)',
      '• Write your caption with the hook in the first line',
      '• Add a call-to-action at the end',
      '',
      '🎵 Suggested Music:',
      '• Search "trending sounds" in Instagram',
      '• Use instrumental versions for professional look',
      '• Match the vibe: upbeat for family homes, elegant for luxury',
      '',
      '⚡ Pro Tips:',
      '• Reply to comments within the first hour',
      '• Share to your Story for extra visibility',
      '• Pin your best comment',
    ],
    'tiktok': [
      '📱 TikTok Best Practices:',
      '• Post 1-4x daily for algorithm favor',
      '• Use trending sounds (check Discover page)',
      '• First 3 seconds are crucial - hook viewers fast',
      '• Add captions/text overlay for accessibility',
      '',
      '🎵 Music Tips:',
      '• Use TikTok\'s built-in sounds for better reach',
      '• Check "viral sounds" in the audio library',
      '• Match energy to the property type',
      '',
      '⚡ Pro Tips:',
      '• Use 3-5 relevant hashtags',
      '• Engage with comments immediately',
      '• Duet/stitch popular real estate content',
    ],
    'youtube-shorts': [
      '📱 YouTube Shorts Best Practices:',
      '• Upload during peak hours (2pm-6pm)',
      '• Use descriptive titles with keywords',
      '• First frame should be eye-catching',
      '• Add end screen for channel growth',
      '',
      '🎵 Music Tips:',
      '• Use YouTube Audio Library for copyright-free music',
      '• Add background music in YouTube Studio',
      '',
      '⚡ Pro Tips:',
      '• Cross-promote on your main channel',
      '• Use #Shorts in description',
      '• Respond to every comment',
    ],
    'square': [
      '📱 Instagram/Facebook Square Post Tips:',
      '• Great for carousel posts and grid aesthetics',
      '• Works well on both Instagram and Facebook feeds',
      '• Add to a saved collection for potential buyers',
      '',
      '⚡ Pro Tips:',
      '• Tag location for local reach',
      '• Use Stories to drive traffic to the post',
    ],
    'landscape': [
      '📱 YouTube/LinkedIn Landscape Tips:',
      '• Perfect for YouTube uploads and LinkedIn',
      '• Add to a playlist for organization',
      '• Use as intro/outro for longer videos',
      '',
      '⚡ Pro Tips:',
      '• Great for website embeds',
      '• Share on LinkedIn for professional network',
    ],
  };

  const instructions = tips[preset] || tips['instagram-reels'];
  
  return [
    `📦 Publish Kit - ${platform}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '',
    'Contents:',
    '• video.mp4 - Your social-ready video',
    '• cover.jpg - Thumbnail/cover image',
    '• caption.txt - Ready-to-paste caption',
    '• hashtags.txt - Curated hashtags',
    '',
    ...instructions,
    '',
    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
    'Made with Realtora AI',
    'https://realtora.ai',
  ].join('\n');
};

// Generate cover image from source
async function generateCoverImage(
  source: CoverSource,
  images: string[],
  width: number,
  height: number,
  showEndCard?: boolean,
  endCardTemplate?: string
): Promise<Blob | null> {
  if (images.length === 0) return null;

  let sourceUrl: string;
  
  switch (source) {
    case 'first':
      sourceUrl = images[0];
      break;
    case 'last':
      sourceUrl = images[images.length - 1];
      break;
    case 'middle':
    case 'auto':
      sourceUrl = images[Math.floor(images.length / 2)];
      break;
    case 'endcard':
      // For end card, we'll use the last image with an overlay
      sourceUrl = images[images.length - 1];
      break;
    default:
      sourceUrl = images[0];
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        resolve(null);
        return;
      }

      // Draw image to fit canvas (cover mode)
      const imgRatio = img.width / img.height;
      const canvasRatio = width / height;
      
      let drawWidth, drawHeight, offsetX, offsetY;
      
      if (imgRatio > canvasRatio) {
        drawHeight = height;
        drawWidth = height * imgRatio;
        offsetX = (width - drawWidth) / 2;
        offsetY = 0;
      } else {
        drawWidth = width;
        drawHeight = width / imgRatio;
        offsetX = 0;
        offsetY = (height - drawHeight) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

      // If end card source, add overlay
      if (source === 'endcard') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(0, 0, width, height);
        
        ctx.font = 'bold 48px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Schedule a Tour', width / 2, height / 2);
      }

      canvas.toBlob(
        (blob) => resolve(blob),
        'image/jpeg',
        0.9
      );
    };
    img.onerror = () => resolve(null);
    img.src = sourceUrl;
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

export function usePublishKit() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const generateKit = useCallback(async (options: PublishKitOptions): Promise<PublishKitResult> => {
    const {
      mp4Url,
      mp4Filename,
      coverSource,
      images,
      aspectRatio,
      caption = '',
      hashtags = [],
      listingAddress,
      agentName,
      phone,
      email,
      exportPreset = 'instagram-reels',
      endCardTemplate,
      showEndCard,
    } = options;

    setIsGenerating(true);
    setProgress(0);

    try {
      const zip = new JSZip();
      
      // 1. Fetch MP4 video
      setProgress(10);
      const mp4Blob = await fetchAsBlob(mp4Url);
      if (!mp4Blob) {
        throw new Error('Failed to download video');
      }
      zip.file('video.mp4', mp4Blob);
      setProgress(40);

      // 2. Generate cover image
      const coverBlob = await generateCoverImage(
        coverSource,
        images,
        aspectRatio.width,
        aspectRatio.height,
        showEndCard,
        endCardTemplate
      );
      if (coverBlob) {
        zip.file('cover.jpg', coverBlob);
      }
      setProgress(60);

      // 3. Create caption.txt
      let captionContent = caption;
      if (!captionContent) {
        captionContent = listingAddress 
          ? `✨ ${listingAddress}\n\nYour dream home awaits! DM for details or click the link in bio.\n\n${agentName ? `📞 ${agentName}` : ''}`
          : '✨ New Listing Alert!\n\nYour dream home awaits! DM for details or click the link in bio.';
      }
      if (agentName) {
        captionContent += `\n\n👤 ${agentName}`;
      }
      if (phone) {
        captionContent += `\n📱 ${phone}`;
      }
      if (email) {
        captionContent += `\n📧 ${email}`;
      }
      zip.file('caption.txt', captionContent);
      setProgress(70);

      // 4. Create hashtags.txt
      let hashtagContent = hashtags.length > 0 
        ? hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' ')
        : '#realestate #property #dreamhome #homeforsale #realtor #justlisted #househunting #newhome #luxuryrealestate #realestateagent';
      zip.file('hashtags.txt', hashtagContent);
      setProgress(80);

      // 5. Create posting_instructions.txt
      const presetInfo: Record<string, string> = {
        'instagram-reels': 'Instagram Reels',
        'tiktok': 'TikTok',
        'youtube-shorts': 'YouTube Shorts',
        'square': 'Instagram/Facebook',
        'landscape': 'YouTube/LinkedIn',
      };
      const instructions = generatePostingInstructions(
        exportPreset,
        presetInfo[exportPreset] || 'Social Media'
      );
      zip.file('posting_instructions.txt', instructions);
      setProgress(90);

      // 6. Generate zip file
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      setProgress(100);

      // 7. Create download
      const timestamp = new Date().toISOString().slice(0, 10);
      const addressSlug = listingAddress?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'property';
      const filename = `realtora_${addressSlug}_publish-kit_${timestamp}.zip`;
      
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // 8. Save kit reference to media library
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const filePath = `${user.id}/kits/${filename}`;
        
        await supabase.storage
          .from('user-media')
          .upload(filePath, zipBlob, { 
            contentType: 'application/zip',
            upsert: true 
          });

        await supabase
          .from('media_library')
          .insert({
            user_id: user.id,
            file_name: `Publish Kit - ${listingAddress || 'Property'} - ${new Date().toLocaleDateString()}`,
            file_path: filePath,
            file_type: 'kit',
            mime_type: 'application/zip',
            file_size: zipBlob.size,
            property_address: listingAddress || null,
            tags: ['publish-kit', 'video_lite', exportPreset],
            ai_metadata: {
              source: 'video_lite',
              exportPreset,
              coverSource,
              photoCount: images.length,
              dimensions: aspectRatio,
            } as any,
          });
      }

      toast.success('Publish Kit downloaded!');
      return { success: true, filename };

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate kit';
      console.error('[usePublishKit] Error:', message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  }, []);

  return {
    generateKit,
    isGenerating,
    progress,
  };
}
