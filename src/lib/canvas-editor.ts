// Canvas-based image editor for text overlays, brand kit application, and filters

export interface TextOverlay {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  backgroundColor?: string;
  shadowColor?: string;
  shadowBlur?: number;
  maxWidth?: number;
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
}

export interface BrandKit {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
  logoUrl?: string;
}

export interface ImageFilter {
  id: string;
  name: string;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  blur?: number;
  grayscale?: number;
  sepia?: number;
  hueRotate?: number;
  opacity?: number;
}

export const IMAGE_FILTERS: ImageFilter[] = [
  { id: 'none', name: 'Original' },
  { id: 'bright', name: 'Bright', brightness: 1.2, contrast: 1.1 },
  { id: 'vivid', name: 'Vivid', saturation: 1.4, contrast: 1.15 },
  { id: 'warm', name: 'Warm', sepia: 0.3, saturation: 1.1 },
  { id: 'cool', name: 'Cool', hueRotate: 20, saturation: 0.9 },
  { id: 'dramatic', name: 'Dramatic', contrast: 1.4, brightness: 0.9, saturation: 1.2 },
  { id: 'muted', name: 'Muted', saturation: 0.7, contrast: 0.95 },
  { id: 'noir', name: 'Noir', grayscale: 1, contrast: 1.3 },
  { id: 'vintage', name: 'Vintage', sepia: 0.5, contrast: 1.1, brightness: 1.05 },
  { id: 'fade', name: 'Fade', contrast: 0.85, brightness: 1.1, saturation: 0.8 },
  { id: 'sharp', name: 'Sharp', contrast: 1.25, saturation: 1.1 },
  { id: 'soft', name: 'Soft', blur: 1, brightness: 1.05 },
];

export interface CanvasEditorOptions {
  width: number;
  height: number;
  backgroundColor?: string;
}

const DEFAULT_BRAND_KIT: BrandKit = {
  primaryColor: '#1a1a2e',
  secondaryColor: '#16213e',
  accentColor: '#e94560',
  fontFamily: 'Inter, system-ui, sans-serif',
};

export class CanvasEditor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private brandKit: BrandKit;

  constructor(options: CanvasEditorOptions, brandKit?: BrandKit) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = options.width;
    this.canvas.height = options.height;
    
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    this.ctx = ctx;
    
    this.brandKit = brandKit || DEFAULT_BRAND_KIT;
    
    if (options.backgroundColor) {
      this.ctx.fillStyle = options.backgroundColor;
      this.ctx.fillRect(0, 0, options.width, options.height);
    }
  }

  async drawImage(
    imageUrl: string,
    x: number = 0,
    y: number = 0,
    width?: number,
    height?: number,
    objectFit: 'cover' | 'contain' | 'fill' = 'cover'
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const targetWidth = width || this.canvas.width;
        const targetHeight = height || this.canvas.height;
        
        if (objectFit === 'cover') {
          const scale = Math.max(targetWidth / img.width, targetHeight / img.height);
          const scaledWidth = img.width * scale;
          const scaledHeight = img.height * scale;
          const offsetX = (targetWidth - scaledWidth) / 2;
          const offsetY = (targetHeight - scaledHeight) / 2;
          this.ctx.drawImage(img, x + offsetX, y + offsetY, scaledWidth, scaledHeight);
        } else if (objectFit === 'contain') {
          const scale = Math.min(targetWidth / img.width, targetHeight / img.height);
          const scaledWidth = img.width * scale;
          const scaledHeight = img.height * scale;
          const offsetX = (targetWidth - scaledWidth) / 2;
          const offsetY = (targetHeight - scaledHeight) / 2;
          this.ctx.drawImage(img, x + offsetX, y + offsetY, scaledWidth, scaledHeight);
        } else {
          this.ctx.drawImage(img, x, y, targetWidth, targetHeight);
        }
        resolve();
      };
      img.onerror = reject;
      img.src = imageUrl;
    });
  }

  drawGradientOverlay(
    type: 'top' | 'bottom' | 'full',
    color1: string = 'rgba(0,0,0,0.7)',
    color2: string = 'rgba(0,0,0,0)'
  ): void {
    const gradient = this.ctx.createLinearGradient(
      0,
      type === 'top' ? 0 : this.canvas.height,
      0,
      type === 'top' ? this.canvas.height * 0.4 : this.canvas.height * 0.6
    );
    
    if (type === 'bottom') {
      gradient.addColorStop(0, color1);
      gradient.addColorStop(1, color2);
    } else {
      gradient.addColorStop(0, color2);
      gradient.addColorStop(1, color1);
    }
    
    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawText(overlay: TextOverlay): void {
    const {
      text,
      x,
      y,
      fontSize,
      fontFamily,
      color,
      backgroundColor,
      shadowColor,
      shadowBlur,
      maxWidth,
      align = 'left',
      bold = false,
    } = overlay;

    this.ctx.save();
    
    const fontWeight = bold ? 'bold' : 'normal';
    this.ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = 'top';

    // Word wrap if maxWidth specified
    const lines = maxWidth ? this.wrapText(text, maxWidth) : [text];
    const lineHeight = fontSize * 1.3;

    lines.forEach((line, index) => {
      const lineY = y + index * lineHeight;
      
      // Background
      if (backgroundColor) {
        const metrics = this.ctx.measureText(line);
        const padding = fontSize * 0.3;
        let bgX = x - padding;
        if (align === 'center') bgX = x - metrics.width / 2 - padding;
        if (align === 'right') bgX = x - metrics.width - padding;
        
        this.ctx.fillStyle = backgroundColor;
        this.ctx.fillRect(bgX, lineY - padding / 2, metrics.width + padding * 2, lineHeight);
      }
      
      // Shadow
      if (shadowColor && shadowBlur) {
        this.ctx.shadowColor = shadowColor;
        this.ctx.shadowBlur = shadowBlur;
        this.ctx.shadowOffsetX = 2;
        this.ctx.shadowOffsetY = 2;
      }
      
      // Text
      this.ctx.fillStyle = color;
      this.ctx.fillText(line, x, lineY);
    });
    
    this.ctx.restore();
  }

  private wrapText(text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = this.ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  drawImpactBadge(score: number, x: number, y: number): void {
    const badgeWidth = 80;
    const badgeHeight = 36;
    
    // Badge background
    const gradient = this.ctx.createLinearGradient(x, y, x + badgeWidth, y + badgeHeight);
    gradient.addColorStop(0, this.brandKit.accentColor);
    gradient.addColorStop(1, this.brandKit.primaryColor);
    
    this.ctx.fillStyle = gradient;
    this.roundRect(x, y, badgeWidth, badgeHeight, 8);
    this.ctx.fill();
    
    // Score text
    this.ctx.font = `bold 14px ${this.brandKit.fontFamily}`;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(`⚡ ${score}`, x + badgeWidth / 2, y + badgeHeight / 2);
  }

  async drawLogo(logoUrl: string, x: number, y: number, size: number = 60): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const scale = Math.min(size / img.width, size / img.height);
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        this.ctx.drawImage(img, x, y, scaledWidth, scaledHeight);
        resolve();
      };
      img.onerror = reject;
      img.src = logoUrl;
    });
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.lineTo(x + w - r, y);
    this.ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    this.ctx.lineTo(x + w, y + h - r);
    this.ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.ctx.lineTo(x + r, y + h);
    this.ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    this.ctx.lineTo(x, y + r);
    this.ctx.quadraticCurveTo(x, y, x + r, y);
    this.ctx.closePath();
  }

  toDataUrl(format: 'image/png' | 'image/jpeg' = 'image/png', quality: number = 1): string {
    return this.canvas.toDataURL(format, quality);
  }

  async toBlob(format: 'image/png' | 'image/jpeg' = 'image/png', quality: number = 1): Promise<Blob> {
    return new Promise((resolve, reject) => {
      this.canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create blob'));
        },
        format,
        quality
      );
    });
  }

  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  applyFilter(filter: ImageFilter): void {
    const filterParts: string[] = [];
    
    if (filter.brightness !== undefined) {
      filterParts.push(`brightness(${filter.brightness})`);
    }
    if (filter.contrast !== undefined) {
      filterParts.push(`contrast(${filter.contrast})`);
    }
    if (filter.saturation !== undefined) {
      filterParts.push(`saturate(${filter.saturation})`);
    }
    if (filter.blur !== undefined && filter.blur > 0) {
      filterParts.push(`blur(${filter.blur}px)`);
    }
    if (filter.grayscale !== undefined) {
      filterParts.push(`grayscale(${filter.grayscale})`);
    }
    if (filter.sepia !== undefined) {
      filterParts.push(`sepia(${filter.sepia})`);
    }
    if (filter.hueRotate !== undefined) {
      filterParts.push(`hue-rotate(${filter.hueRotate}deg)`);
    }
    if (filter.opacity !== undefined) {
      filterParts.push(`opacity(${filter.opacity})`);
    }
    
    if (filterParts.length > 0) {
      this.ctx.filter = filterParts.join(' ');
    }
  }

  resetFilter(): void {
    this.ctx.filter = 'none';
  }
}

// Template presets for quick content creation
export interface ContentTemplate {
  id: string;
  name: string;
  description: string;
  category: 'reel' | 'post' | 'story';
  layout: 'hook-center' | 'hook-bottom' | 'quote-style' | 'minimal' | 'bold';
  textPlacements: {
    hook: { x: string; y: string; align: 'left' | 'center' | 'right'; fontSize: number };
    caption?: { x: string; y: string; align: 'left' | 'center' | 'right'; fontSize: number };
    cta?: { x: string; y: string; align: 'left' | 'center' | 'right'; fontSize: number };
  };
  overlayStyle: 'gradient-bottom' | 'gradient-top' | 'full-dark' | 'none';
}

export const CONTENT_TEMPLATES: ContentTemplate[] = [
  {
    id: 'hook-center-bold',
    name: 'Bold Center Hook',
    description: 'Eye-catching centered hook text',
    category: 'reel',
    layout: 'hook-center',
    textPlacements: {
      hook: { x: '50%', y: '50%', align: 'center', fontSize: 48 },
      cta: { x: '50%', y: '85%', align: 'center', fontSize: 24 },
    },
    overlayStyle: 'full-dark',
  },
  {
    id: 'story-bottom',
    name: 'Story Style',
    description: 'Hook at bottom with gradient',
    category: 'story',
    layout: 'hook-bottom',
    textPlacements: {
      hook: { x: '50%', y: '75%', align: 'center', fontSize: 36 },
      caption: { x: '50%', y: '85%', align: 'center', fontSize: 18 },
    },
    overlayStyle: 'gradient-bottom',
  },
  {
    id: 'quote-elegant',
    name: 'Elegant Quote',
    description: 'Quote-style with minimal design',
    category: 'post',
    layout: 'quote-style',
    textPlacements: {
      hook: { x: '10%', y: '40%', align: 'left', fontSize: 32 },
      caption: { x: '10%', y: '70%', align: 'left', fontSize: 16 },
    },
    overlayStyle: 'gradient-top',
  },
  {
    id: 'minimal-clean',
    name: 'Minimal Clean',
    description: 'Clean minimal design',
    category: 'post',
    layout: 'minimal',
    textPlacements: {
      hook: { x: '5%', y: '80%', align: 'left', fontSize: 28 },
    },
    overlayStyle: 'gradient-bottom',
  },
  {
    id: 'bold-impact',
    name: 'Bold Impact',
    description: 'Maximum impact with bold styling',
    category: 'reel',
    layout: 'bold',
    textPlacements: {
      hook: { x: '50%', y: '45%', align: 'center', fontSize: 56 },
      cta: { x: '50%', y: '90%', align: 'center', fontSize: 20 },
    },
    overlayStyle: 'full-dark',
  },
];

export async function applyTemplate(
  template: ContentTemplate,
  imageUrl: string,
  hook: string,
  caption?: string,
  brandKit?: BrandKit,
  logoUrl?: string
): Promise<string> {
  const width = template.category === 'reel' || template.category === 'story' ? 1080 : 1080;
  const height = template.category === 'reel' || template.category === 'story' ? 1920 : 1080;
  
  const editor = new CanvasEditor({ width, height }, brandKit);
  
  // Draw background image
  await editor.drawImage(imageUrl);
  
  // Apply overlay
  if (template.overlayStyle === 'gradient-bottom') {
    editor.drawGradientOverlay('bottom');
  } else if (template.overlayStyle === 'gradient-top') {
    editor.drawGradientOverlay('top');
  } else if (template.overlayStyle === 'full-dark') {
    editor.drawGradientOverlay('full', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.3)');
  }
  
  const kit = brandKit || DEFAULT_BRAND_KIT;
  
  // Draw hook text
  const hookPlacement = template.textPlacements.hook;
  const hookX = hookPlacement.x.includes('%') 
    ? (parseFloat(hookPlacement.x) / 100) * width 
    : parseFloat(hookPlacement.x);
  const hookY = hookPlacement.y.includes('%')
    ? (parseFloat(hookPlacement.y) / 100) * height
    : parseFloat(hookPlacement.y);
    
  editor.drawText({
    text: hook,
    x: hookX,
    y: hookY,
    fontSize: hookPlacement.fontSize,
    fontFamily: kit.fontFamily,
    color: '#ffffff',
    shadowColor: 'rgba(0,0,0,0.8)',
    shadowBlur: 10,
    maxWidth: width * 0.8,
    align: hookPlacement.align,
    bold: true,
  });
  
  // Draw caption if provided
  if (caption && template.textPlacements.caption) {
    const capPlacement = template.textPlacements.caption;
    const capX = capPlacement.x.includes('%')
      ? (parseFloat(capPlacement.x) / 100) * width
      : parseFloat(capPlacement.x);
    const capY = capPlacement.y.includes('%')
      ? (parseFloat(capPlacement.y) / 100) * height
      : parseFloat(capPlacement.y);
      
    editor.drawText({
      text: caption.split('\n')[0].substring(0, 100),
      x: capX,
      y: capY,
      fontSize: capPlacement.fontSize,
      fontFamily: kit.fontFamily,
      color: 'rgba(255,255,255,0.9)',
      maxWidth: width * 0.8,
      align: capPlacement.align,
    });
  }
  
  // Draw logo if provided
  if (logoUrl) {
    await editor.drawLogo(logoUrl, width - 80, 20, 60);
  }
  
  return editor.toDataUrl();
}
