/**
 * Browser-based video generator using Canvas + MediaRecorder API
 * Creates videos with slideshow images, text overlays, and smooth transitions
 * 
 * Motion Modes:
 * - 'flat': Standard Ken Burns (uniform zoom + pan)
 * - 'perspective': Cinematic depth with corner-weighted zoom and perspective simulation
 */

export type MotionMode = 'flat' | 'perspective';
export type CornerBias = 'tl' | 'tr' | 'bl' | 'br';
export type MotionIntensity = 'low' | 'medium' | 'high';
export type OverlayPosition = 'tl' | 'tr' | 'bl' | 'br';
export type EndCardTemplate = 'minimal' | 'modern' | 'luxury';

interface BrandingOverlay {
  showLogo?: boolean;
  logoUrl?: string | null;
  logoPosition?: OverlayPosition;
  showAgentBadge?: boolean;
  agentName?: string;
  agentPhone?: string;
  agentEmail?: string;
  badgePosition?: 'bl' | 'br';
}

interface EndCardConfig {
  enabled?: boolean;
  template?: EndCardTemplate;
  agentName?: string;
  title?: string;
  phone?: string;
  email?: string;
  logoUrl?: string | null;
  headshotUrl?: string | null;
  ctaText?: string;
}

interface VideoGeneratorOptions {
  images: string[];
  hook: string;
  caption: string;
  impactScore: number;
  duration?: number; // Total video duration in seconds
  fps?: number;
  width?: number;
  height?: number;
  transition?: 'fade' | 'slide' | 'zoom' | 'blur' | 'wipe';
  motionMode?: MotionMode;
  motionIntensity?: MotionIntensity;
  reduceMotion?: boolean;
  roundedCorners?: boolean;
  cornerRadius?: number;
  blurBackground?: boolean;
  branding?: BrandingOverlay;
  endCard?: EndCardConfig;
  onProgress?: (progress: number) => void;
}

interface TextOverlay {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontWeight: string;
  maxWidth: number;
  color: string;
  shadow?: boolean;
  align?: CanvasTextAlign;
}

// Intensity multipliers
const INTENSITY_MULTIPLIERS: Record<MotionIntensity, number> = {
  low: 0.6,
  medium: 1.0,
  high: 1.4,
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawTextWithShadow(
  ctx: CanvasRenderingContext2D,
  overlay: TextOverlay
) {
  ctx.font = `${overlay.fontWeight} ${overlay.fontSize}px 'Inter', system-ui, sans-serif`;
  ctx.textAlign = overlay.align || "center";
  ctx.textBaseline = "top";

  const lines = wrapText(ctx, overlay.text, overlay.maxWidth);
  const lineHeight = overlay.fontSize * 1.3;

  lines.forEach((line, i) => {
    const y = overlay.y + i * lineHeight;

    // Shadow
    if (overlay.shadow) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillText(line, overlay.x + 2, y + 2);
    }

    // Main text
    ctx.fillStyle = overlay.color;
    ctx.fillText(line, overlay.x, y);
  });
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/**
 * Deterministic corner bias based on image index
 */
function getCornerBias(slideIndex: number): CornerBias {
  const corners: CornerBias[] = ['tl', 'tr', 'br', 'bl'];
  return corners[slideIndex % 4];
}

/**
 * Get perspective transform offsets with intensity scaling
 */
function getPerspectiveOffsets(
  cornerBias: CornerBias,
  progress: number,
  canvasWidth: number,
  canvasHeight: number,
  intensityMultiplier: number
): { translateX: number; translateY: number; scaleX: number; scaleY: number; skewX: number; skewY: number } {
  const easedProgress = easeInOutCubic(progress);
  
  // Base values scaled by intensity
  const maxTranslateX = canvasWidth * 0.025 * intensityMultiplier;
  const maxTranslateY = canvasHeight * 0.02 * intensityMultiplier;
  const zoomAmount = 0.08 * intensityMultiplier;
  const scaleDiffAmount = 0.015 * intensityMultiplier;
  const maxSkew = (Math.PI / 90) * intensityMultiplier;
  
  const scaleBase = 1 + easedProgress * zoomAmount;
  const scaleDiff = easedProgress * scaleDiffAmount;
  
  switch (cornerBias) {
    case 'tl':
      return {
        translateX: -maxTranslateX * easedProgress,
        translateY: -maxTranslateY * easedProgress,
        scaleX: scaleBase + scaleDiff,
        scaleY: scaleBase,
        skewX: -maxSkew * easedProgress,
        skewY: maxSkew * easedProgress * 0.75,
      };
    case 'tr':
      return {
        translateX: maxTranslateX * easedProgress,
        translateY: -maxTranslateY * easedProgress,
        scaleX: scaleBase + scaleDiff,
        scaleY: scaleBase,
        skewX: maxSkew * easedProgress,
        skewY: maxSkew * easedProgress * 0.75,
      };
    case 'br':
      return {
        translateX: maxTranslateX * easedProgress,
        translateY: maxTranslateY * easedProgress,
        scaleX: scaleBase,
        scaleY: scaleBase + scaleDiff,
        skewX: maxSkew * easedProgress,
        skewY: -maxSkew * easedProgress * 0.75,
      };
    case 'bl':
      return {
        translateX: -maxTranslateX * easedProgress,
        translateY: maxTranslateY * easedProgress,
        scaleX: scaleBase,
        scaleY: scaleBase + scaleDiff,
        skewX: -maxSkew * easedProgress,
        skewY: -maxSkew * easedProgress * 0.75,
      };
  }
}

/**
 * Create a rounded rectangle clipping path
 */
function createRoundedRectClip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draw blurred background (for professional look with mismatched aspect images)
 */
function drawBlurredBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  blurAmount: number = 30
) {
  ctx.save();
  ctx.filter = `blur(${blurAmount}px) brightness(0.6)`;
  
  // Draw image to cover canvas (scaled up to account for blur edge artifacts)
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  
  let drawWidth, drawHeight;
  const overScale = 1.15; // Scale up to hide blur edge artifacts
  
  if (imgRatio > canvasRatio) {
    drawHeight = canvasHeight * overScale;
    drawWidth = drawHeight * imgRatio;
  } else {
    drawWidth = canvasWidth * overScale;
    drawHeight = drawWidth / imgRatio;
  }
  
  const offsetX = (canvasWidth - drawWidth) / 2;
  const offsetY = (canvasHeight - drawHeight) / 2;
  
  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  ctx.filter = 'none';
  ctx.restore();
}

/**
 * Draw logo overlay at specified position
 */
async function drawLogoOverlay(
  ctx: CanvasRenderingContext2D,
  logoUrl: string,
  position: OverlayPosition,
  canvasWidth: number,
  canvasHeight: number,
  margin: number,
  maxSize: number
) {
  try {
    const logo = await loadImage(logoUrl);
    const logoRatio = logo.width / logo.height;
    
    let logoWidth = Math.min(maxSize, logo.width);
    let logoHeight = logoWidth / logoRatio;
    
    if (logoHeight > maxSize) {
      logoHeight = maxSize;
      logoWidth = logoHeight * logoRatio;
    }
    
    let x: number, y: number;
    
    switch (position) {
      case 'tl':
        x = margin;
        y = margin;
        break;
      case 'tr':
        x = canvasWidth - logoWidth - margin;
        y = margin;
        break;
      case 'bl':
        x = margin;
        y = canvasHeight - logoHeight - margin;
        break;
      case 'br':
        x = canvasWidth - logoWidth - margin;
        y = canvasHeight - logoHeight - margin;
        break;
    }
    
    // Draw logo with subtle shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(logo, x, y, logoWidth, logoHeight);
    ctx.restore();
  } catch (e) {
    console.warn('Failed to load logo:', e);
  }
}

/**
 * Draw agent badge overlay
 */
function drawAgentBadge(
  ctx: CanvasRenderingContext2D,
  agentName: string,
  agentContact: string | undefined,
  position: 'bl' | 'br',
  canvasWidth: number,
  canvasHeight: number,
  margin: number
) {
  const padding = 16;
  const fontSize = 20;
  const contactFontSize = 16;
  
  ctx.font = `bold ${fontSize}px 'Inter', system-ui, sans-serif`;
  const nameWidth = ctx.measureText(agentName).width;
  
  let contactWidth = 0;
  if (agentContact) {
    ctx.font = `${contactFontSize}px 'Inter', system-ui, sans-serif`;
    contactWidth = ctx.measureText(agentContact).width;
  }
  
  const badgeWidth = Math.max(nameWidth, contactWidth) + padding * 2;
  const badgeHeight = agentContact ? fontSize + contactFontSize + padding * 2 + 8 : fontSize + padding * 2;
  
  const x = position === 'bl' ? margin : canvasWidth - badgeWidth - margin;
  const y = canvasHeight - badgeHeight - margin;
  
  // Draw badge background
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 15;
  roundRect(ctx, x, y, badgeWidth, badgeHeight, 12);
  ctx.fill();
  ctx.restore();
  
  // Draw name
  ctx.font = `bold ${fontSize}px 'Inter', system-ui, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = position === 'bl' ? 'left' : 'right';
  ctx.textBaseline = 'top';
  const textX = position === 'bl' ? x + padding : x + badgeWidth - padding;
  ctx.fillText(agentName, textX, y + padding);
  
  // Draw contact info
  if (agentContact) {
    ctx.font = `${contactFontSize}px 'Inter', system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText(agentContact, textX, y + padding + fontSize + 8);
  }
}

/**
 * Draw end card based on template
 */
async function drawEndCard(
  ctx: CanvasRenderingContext2D,
  config: EndCardConfig,
  canvasWidth: number,
  canvasHeight: number
) {
  const { template = 'modern', agentName, title, phone, email, logoUrl, headshotUrl, ctaText = 'Schedule a Tour' } = config;
  
  // Clear with template-specific background
  switch (template) {
    case 'minimal':
      ctx.fillStyle = '#ffffff';
      break;
    case 'modern':
      const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
      gradient.addColorStop(0, '#1a1a2e');
      gradient.addColorStop(1, '#16213e');
      ctx.fillStyle = gradient;
      break;
    case 'luxury':
      const luxuryGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
      luxuryGradient.addColorStop(0, '#0d0d0d');
      luxuryGradient.addColorStop(0.5, '#1a1a1a');
      luxuryGradient.addColorStop(1, '#0d0d0d');
      ctx.fillStyle = luxuryGradient;
      break;
  }
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  
  const centerX = canvasWidth / 2;
  const isMinimal = template === 'minimal';
  const textColor = isMinimal ? '#1a1a1a' : '#ffffff';
  const subtleColor = isMinimal ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.7)';
  const accentColor = template === 'luxury' ? '#c9a962' : '#8b5cf6';
  
  let currentY = canvasHeight * 0.2;
  
  // Draw logo if available
  if (logoUrl) {
    try {
      const logo = await loadImage(logoUrl);
      const maxLogoWidth = canvasWidth * 0.3;
      const maxLogoHeight = 100;
      const logoRatio = logo.width / logo.height;
      let logoWidth = Math.min(maxLogoWidth, logo.width);
      let logoHeight = logoWidth / logoRatio;
      if (logoHeight > maxLogoHeight) {
        logoHeight = maxLogoHeight;
        logoWidth = logoHeight * logoRatio;
      }
      ctx.drawImage(logo, centerX - logoWidth / 2, currentY, logoWidth, logoHeight);
      currentY += logoHeight + 40;
    } catch (e) {
      console.warn('Failed to load logo for end card:', e);
    }
  }
  
  // Draw headshot if available
  if (headshotUrl) {
    try {
      const headshot = await loadImage(headshotUrl);
      const headshotSize = 150;
      
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, currentY + headshotSize / 2, headshotSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(headshot, centerX - headshotSize / 2, currentY, headshotSize, headshotSize);
      ctx.restore();
      
      // Draw border
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(centerX, currentY + headshotSize / 2, headshotSize / 2 + 2, 0, Math.PI * 2);
      ctx.stroke();
      
      currentY += headshotSize + 30;
    } catch (e) {
      console.warn('Failed to load headshot for end card:', e);
    }
  }
  
  // Draw agent name
  if (agentName) {
    ctx.font = `bold ${template === 'luxury' ? 56 : 48}px 'Inter', system-ui, sans-serif`;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(agentName, centerX, currentY);
    currentY += 60;
  }
  
  // Draw title
  if (title) {
    ctx.font = `${template === 'luxury' ? 28 : 24}px 'Inter', system-ui, sans-serif`;
    ctx.fillStyle = subtleColor;
    ctx.fillText(title, centerX, currentY);
    currentY += 50;
  }
  
  // Draw contact info
  const contactInfo = [phone, email].filter(Boolean).join(' • ');
  if (contactInfo) {
    ctx.font = `${22}px 'Inter', system-ui, sans-serif`;
    ctx.fillStyle = subtleColor;
    ctx.fillText(contactInfo, centerX, currentY);
    currentY += 60;
  }
  
  // Draw CTA button
  const ctaWidth = Math.min(canvasWidth * 0.7, 400);
  const ctaHeight = 70;
  const ctaX = centerX - ctaWidth / 2;
  const ctaY = canvasHeight * 0.75;
  
  // Button background
  ctx.fillStyle = accentColor;
  roundRect(ctx, ctaX, ctaY, ctaWidth, ctaHeight, 35);
  ctx.fill();
  
  // Button text
  ctx.font = `bold 28px 'Inter', system-ui, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(ctaText, centerX, ctaY + ctaHeight / 2);
  
  // Luxury template: add decorative elements
  if (template === 'luxury') {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    
    // Top decorative line
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.2, 60);
    ctx.lineTo(canvasWidth * 0.8, 60);
    ctx.stroke();
    
    // Bottom decorative line
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.2, canvasHeight - 60);
    ctx.lineTo(canvasWidth * 0.8, canvasHeight - 60);
    ctx.stroke();
  }
}

/**
 * Draw image with perspective motion (cinematic depth)
 */
function drawImageWithPerspective(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  slideIndex: number,
  progress: number,
  opacity: number,
  roundedCorners: boolean,
  cornerRadius: number,
  intensityMultiplier: number,
  blurBackground: boolean
) {
  // Draw blurred background first if enabled
  if (blurBackground) {
    drawBlurredBackground(ctx, img, canvasWidth, canvasHeight);
  }
  
  const cornerBias = getCornerBias(slideIndex);
  const offsets = getPerspectiveOffsets(cornerBias, progress, canvasWidth, canvasHeight, intensityMultiplier);
  
  ctx.save();
  ctx.globalAlpha = opacity;
  
  // Apply rounded corner clipping if enabled
  if (roundedCorners) {
    const margin = cornerRadius * 0.5;
    createRoundedRectClip(ctx, margin, margin, canvasWidth - margin * 2, canvasHeight - margin * 2, cornerRadius);
    ctx.clip();
    
    // Draw subtle shadow behind the clipped area
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
  }
  
  // Calculate image dimensions for cover fit
  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;
  
  let drawWidth, drawHeight;
  if (imgRatio > canvasRatio) {
    drawHeight = canvasHeight * offsets.scaleY;
    drawWidth = drawHeight * imgRatio * (offsets.scaleX / offsets.scaleY);
  } else {
    drawWidth = canvasWidth * offsets.scaleX;
    drawHeight = drawWidth / imgRatio * (offsets.scaleY / offsets.scaleX);
  }
  
  // Center and apply translation
  const offsetX = (canvasWidth - drawWidth) / 2 + offsets.translateX;
  const offsetY = (canvasHeight - drawHeight) / 2 + offsets.translateY;
  
  // Apply subtle transform at canvas center for perspective simulation
  ctx.translate(canvasWidth / 2, canvasHeight / 2);
  ctx.transform(1, offsets.skewY, offsets.skewX, 1, 0, 0);
  ctx.translate(-canvasWidth / 2, -canvasHeight / 2);
  
  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
}

/**
 * Draw flat Ken Burns image with optional blur background
 */
function drawFlatKenBurns(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  slideIndex: number,
  progress: number,
  opacity: number,
  roundedCorners: boolean,
  cornerRadius: number,
  intensityMultiplier: number,
  blurBackground: boolean
) {
  // Draw blurred background first if enabled
  if (blurBackground && opacity === 1) {
    drawBlurredBackground(ctx, img, canvasWidth, canvasHeight);
  }
  
  const zoomProgress = easeOutQuart(progress);
  const zoomAmount = 0.08 * intensityMultiplier;
  const panAmount = 20 * intensityMultiplier;
  const scale = 1 + zoomProgress * zoomAmount;
  const panX = zoomProgress * panAmount * (slideIndex % 2 === 0 ? 1 : -1);
  
  if (roundedCorners) {
    ctx.save();
    const margin = cornerRadius * 0.5;
    createRoundedRectClip(ctx, margin, margin, canvasWidth - margin * 2, canvasHeight - margin * 2, cornerRadius);
    ctx.clip();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 20;
    drawImageCoverWithPan(ctx, img, canvasWidth, canvasHeight, scale, opacity, panX, 0);
    ctx.restore();
  } else {
    drawImageCoverWithPan(ctx, img, canvasWidth, canvasHeight, scale, opacity, panX, 0);
  }
}

export async function generateVideo(
  options: VideoGeneratorOptions
): Promise<Blob> {
  const {
    images,
    hook,
    caption,
    impactScore,
    duration = 10,
    fps = 30,
    width = 1080,
    height = 1920,
    transition = 'fade',
    motionMode = 'flat',
    motionIntensity = 'medium',
    reduceMotion = false,
    roundedCorners = false,
    cornerRadius = 24,
    blurBackground = false,
    branding,
    endCard,
    onProgress,
  } = options;

  if (images.length === 0) {
    throw new Error("At least one image is required");
  }

  // Calculate intensity multiplier
  let intensityMultiplier = INTENSITY_MULTIPLIERS[motionIntensity];
  if (reduceMotion) {
    intensityMultiplier = 0.1; // Near-flat when reduce motion is on
  }

  // Scale corner radius based on canvas size
  const scaledRadius = Math.round(cornerRadius * (width / 1080));
  const safeMargin = Math.round(40 * (width / 1080));
  const logoMaxSize = Math.round(80 * (width / 1080));

  // Create offscreen canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Load all images
  onProgress?.(5);
  const loadedImages = await Promise.all(
    images.map((src) => loadImage(src).catch(() => null))
  );
  const validImages = loadedImages.filter(Boolean) as HTMLImageElement[];

  if (validImages.length === 0) {
    throw new Error("Failed to load any images");
  }

  onProgress?.(15);

  // Setup MediaRecorder
  const stream = canvas.captureStream(fps);
  const mediaRecorder = new MediaRecorder(stream, {
    mimeType: "video/webm;codecs=vp9",
    videoBitsPerSecond: 8000000,
  });

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  // Calculate timing - add extra time for end card
  const endCardDuration = endCard?.enabled ? 3 : 0; // 3 seconds for end card
  const slideshowDuration = duration;
  const totalDuration = slideshowDuration + endCardDuration;
  const totalFrames = Math.round(totalDuration * fps);
  const slideshowFrames = Math.round(slideshowDuration * fps);
  const framesPerSlide = Math.floor(slideshowFrames / validImages.length);
  const transitionFrames = Math.min(20, Math.floor(framesPerSlide * 0.4));

  return new Promise((resolve, reject) => {
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      resolve(blob);
    };

    mediaRecorder.onerror = reject;
    mediaRecorder.start();

    let currentFrame = 0;
    let endCardDrawn = false;

    const renderFrame = async () => {
      if (currentFrame >= totalFrames) {
        mediaRecorder.stop();
        onProgress?.(100);
        return;
      }

      // Check if we're in end card section
      if (currentFrame >= slideshowFrames && endCard?.enabled) {
        if (!endCardDrawn) {
          await drawEndCard(ctx, endCard, width, height);
          endCardDrawn = true;
        }
        // End card is static, just keep rendering the same frame
        currentFrame++;
        const progress = 15 + (currentFrame / totalFrames) * 80;
        onProgress?.(Math.round(progress));
        requestAnimationFrame(renderFrame);
        return;
      }

      // Calculate current slide and transition progress
      const slideIndex = Math.min(
        Math.floor(currentFrame / framesPerSlide),
        validImages.length - 1
      );
      const frameInSlide = currentFrame % framesPerSlide;
      const nextSlideIndex = Math.min(slideIndex + 1, validImages.length - 1);
      const slideProgress = frameInSlide / framesPerSlide;

      // Clear canvas
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, width, height);

      // Draw current image based on motion mode
      const currentImg = validImages[slideIndex];
      
      if (motionMode === 'perspective') {
        drawImageWithPerspective(
          ctx, currentImg, width, height, slideIndex, slideProgress, 1,
          roundedCorners, scaledRadius, intensityMultiplier, blurBackground
        );
      } else {
        drawFlatKenBurns(
          ctx, currentImg, width, height, slideIndex, slideProgress, 1,
          roundedCorners, scaledRadius, intensityMultiplier, blurBackground
        );
      }

      // Draw transition to next image
      if (frameInSlide >= framesPerSlide - transitionFrames && slideIndex < validImages.length - 1) {
        const transitionProgress = (frameInSlide - (framesPerSlide - transitionFrames)) / transitionFrames;
        const easedProgress = easeInOutCubic(transitionProgress);
        const nextImg = validImages[nextSlideIndex];

        switch (transition) {
          case 'fade':
            if (motionMode === 'perspective') {
              drawImageWithPerspective(ctx, nextImg, width, height, nextSlideIndex, 0, easedProgress, roundedCorners, scaledRadius, intensityMultiplier, blurBackground);
            } else {
              drawFlatKenBurns(ctx, nextImg, width, height, nextSlideIndex, 0, easedProgress, roundedCorners, scaledRadius, intensityMultiplier, blurBackground);
            }
            break;
          case 'slide':
            const slideOffset = (1 - easedProgress) * width;
            ctx.save();
            ctx.beginPath();
            ctx.rect(width - slideOffset, 0, width, height);
            ctx.clip();
            drawImageCoverWithPan(ctx, nextImg, width, height, 1, 1, 0, 0);
            ctx.restore();
            break;
          case 'zoom':
            const zoomScale = 0.5 + easedProgress * 0.5;
            drawImageCoverWithPan(ctx, nextImg, width, height, zoomScale, easedProgress, 0, 0);
            break;
          case 'blur':
            ctx.globalAlpha = easedProgress;
            drawImageCoverWithPan(ctx, nextImg, width, height, 1, 1, 0, 0);
            ctx.globalAlpha = 1;
            break;
          case 'wipe':
            const wipeY = (1 - easedProgress) * height;
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, height - wipeY, width, height);
            ctx.clip();
            drawImageCoverWithPan(ctx, nextImg, width, height, 1, 1, 0, 0);
            ctx.restore();
            break;
          default:
            drawImageCoverWithPan(ctx, nextImg, width, height, 1, easedProgress, 0, 0);
        }
      }

      // Draw gradient overlays (lighter when blur background is on)
      const gradientOpacity = blurBackground ? 0.3 : 0.5;
      const topGradient = ctx.createLinearGradient(0, 0, 0, height * 0.3);
      topGradient.addColorStop(0, `rgba(0, 0, 0, ${gradientOpacity})`);
      topGradient.addColorStop(1, "transparent");
      ctx.fillStyle = topGradient;
      ctx.fillRect(0, 0, width, height * 0.3);

      const bottomGradient = ctx.createLinearGradient(0, height * 0.5, 0, height);
      bottomGradient.addColorStop(0, "transparent");
      bottomGradient.addColorStop(1, `rgba(0, 0, 0, ${blurBackground ? 0.6 : 0.8})`);
      ctx.fillStyle = bottomGradient;
      ctx.fillRect(0, height * 0.5, width, height * 0.5);

      // Draw logo overlay if enabled
      if (branding?.showLogo && branding.logoUrl) {
        await drawLogoOverlay(
          ctx, branding.logoUrl, branding.logoPosition || 'tr',
          width, height, safeMargin, logoMaxSize
        );
      }

      // Draw agent badge if enabled
      if (branding?.showAgentBadge && branding.agentName) {
        const contact = branding.agentPhone || branding.agentEmail;
        drawAgentBadge(
          ctx, branding.agentName, contact,
          branding.badgePosition || 'br', width, height, safeMargin
        );
      }

      // Draw impact score badge (top left, unless logo is there)
      const badgePosition = branding?.showLogo && branding.logoPosition === 'tl' ? 'tr' : 'tl';
      const badgeWidth = 200;
      const badgeHeight = 50;
      const badgeX = badgePosition === 'tl' ? safeMargin : width - badgeWidth - safeMargin;
      const badgeY = safeMargin + 20;

      ctx.fillStyle = "rgba(139, 92, 246, 0.9)";
      roundRect(ctx, badgeX, badgeY, badgeWidth, badgeHeight, 25);
      ctx.fill();

      ctx.font = "bold 24px 'Inter', system-ui, sans-serif";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`✨ Impact: ${impactScore}`, badgeX + badgeWidth / 2, badgeY + badgeHeight / 2);

      // Draw hook text (bottom area)
      const hookY = height - 350;
      drawTextWithShadow(ctx, {
        text: `"${hook}"`,
        x: width / 2,
        y: hookY,
        fontSize: 48,
        fontWeight: "bold",
        maxWidth: width - 100,
        color: "#ffffff",
        shadow: true,
      });

      // Draw caption (below hook)
      const captionY = hookY + 120;
      drawTextWithShadow(ctx, {
        text: caption.slice(0, 100) + (caption.length > 100 ? "..." : ""),
        x: width / 2,
        y: captionY,
        fontSize: 32,
        fontWeight: "400",
        maxWidth: width - 80,
        color: "rgba(255, 255, 255, 0.85)",
        shadow: true,
      });

      // Update progress
      const progress = 15 + (currentFrame / totalFrames) * 80;
      onProgress?.(Math.round(progress));

      currentFrame++;
      requestAnimationFrame(renderFrame);
    };

    renderFrame();
  });
}

function drawImageCoverWithPan(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  scale: number,
  opacity: number,
  panX: number,
  panY: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;

  const imgRatio = img.width / img.height;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth, drawHeight, offsetX, offsetY;

  if (imgRatio > canvasRatio) {
    drawHeight = canvasHeight * scale;
    drawWidth = drawHeight * imgRatio;
  } else {
    drawWidth = canvasWidth * scale;
    drawHeight = drawWidth / imgRatio;
  }

  offsetX = (canvasWidth - drawWidth) / 2 + panX;
  offsetY = (canvasHeight - drawHeight) / 2 + panY;

  ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
