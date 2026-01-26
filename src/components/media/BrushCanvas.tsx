import { useRef, useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface BrushCanvasProps {
  imageUrl: string;
  onMaskChange: (maskDataUrl: string | null) => void;
  disabled?: boolean;
}

export function BrushCanvas({ imageUrl, onMaskChange, disabled }: BrushCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(30);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [imageLoaded, setImageLoaded] = useState(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  // Load and display image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const container = containerRef.current;
      if (!container) return;

      const containerWidth = container.clientWidth;
      const containerHeight = container.clientHeight || 500;
      
      // Calculate scale to fit image in container
      const scale = Math.min(
        containerWidth / img.width,
        containerHeight / img.height,
        1 // Don't upscale
      );
      
      const width = Math.floor(img.width * scale);
      const height = Math.floor(img.height * scale);
      
      setCanvasSize({ width, height });

      // Draw image on image canvas
      const imageCanvas = imageCanvasRef.current;
      if (imageCanvas) {
        imageCanvas.width = width;
        imageCanvas.height = height;
        const ctx = imageCanvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
        }
      }

      // Initialize mask canvas
      const maskCanvas = maskCanvasRef.current;
      if (maskCanvas) {
        maskCanvas.width = width;
        maskCanvas.height = height;
        const ctx = maskCanvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "rgba(0, 0, 0, 0)";
          ctx.fillRect(0, 0, width, height);
        }
      }

      setImageLoaded(true);
      onMaskChange(null);
    };
    img.src = imageUrl;
  }, [imageUrl, onMaskChange]);

  const getCanvasCoordinates = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;

    if ("touches" in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const drawBrush = useCallback((x: number, y: number) => {
    const canvas = maskCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(255, 100, 100, 0.5)"; // Red tint for visibility
    ctx.beginPath();
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw line to last position for smooth strokes
    if (lastPosRef.current) {
      ctx.strokeStyle = "rgba(255, 100, 100, 0.5)";
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    lastPosRef.current = { x, y };
  }, [brushSize]);

  const exportMask = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    if (!maskCanvas) return;

    // Create a new canvas for the mask export (white on black)
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = maskCanvas.width;
    exportCanvas.height = maskCanvas.height;
    const exportCtx = exportCanvas.getContext("2d");
    if (!exportCtx) return;

    // Fill with black background
    exportCtx.fillStyle = "black";
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Get mask data and convert red areas to white
    const maskCtx = maskCanvas.getContext("2d");
    if (!maskCtx) return;
    
    const maskData = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
    const exportData = exportCtx.getImageData(0, 0, exportCanvas.width, exportCanvas.height);
    
    for (let i = 0; i < maskData.data.length; i += 4) {
      // If there's any alpha (painted area), make it white
      if (maskData.data[i + 3] > 0) {
        exportData.data[i] = 255;     // R
        exportData.data[i + 1] = 255; // G
        exportData.data[i + 2] = 255; // B
        exportData.data[i + 3] = 255; // A
      }
    }
    
    exportCtx.putImageData(exportData, 0, 0);
    onMaskChange(exportCanvas.toDataURL("image/png"));
  }, [onMaskChange]);

  const handleStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDrawing(true);
    const pos = getCanvasCoordinates(e);
    if (pos) {
      lastPosRef.current = null;
      drawBrush(pos.x, pos.y);
    }
  }, [disabled, getCanvasCoordinates, drawBrush]);

  const handleMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || disabled) return;
    e.preventDefault();
    const pos = getCanvasCoordinates(e);
    if (pos) {
      drawBrush(pos.x, pos.y);
    }
  }, [isDrawing, disabled, getCanvasCoordinates, drawBrush]);

  const handleEnd = useCallback(() => {
    if (isDrawing) {
      setIsDrawing(false);
      lastPosRef.current = null;
      exportMask();
    }
  }, [isDrawing, exportMask]);

  const clearMask = useCallback(() => {
    const canvas = maskCanvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      onMaskChange(null);
    }
  }, [onMaskChange]);

  return (
    <div className="space-y-4">
      {/* Brush Controls */}
      <div className="flex items-center gap-4 p-3 bg-secondary/50 rounded-lg">
        <span className="text-sm font-medium text-muted-foreground">Brush Size</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setBrushSize(Math.max(10, brushSize - 10))}
          disabled={disabled}
        >
          <Minus className="w-4 h-4" />
        </Button>
        <Slider
          value={[brushSize]}
          onValueChange={([val]) => setBrushSize(val)}
          min={10}
          max={100}
          step={5}
          className="w-32"
          disabled={disabled}
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setBrushSize(Math.min(100, brushSize + 10))}
          disabled={disabled}
        >
          <Plus className="w-4 h-4" />
        </Button>
        <span className="text-sm text-muted-foreground w-8">{brushSize}px</span>
        <Button
          variant="outline"
          size="sm"
          onClick={clearMask}
          disabled={disabled}
          className="ml-auto"
        >
          Clear
        </Button>
      </div>

      {/* Canvas Container */}
      <div
        ref={containerRef}
        className="relative flex items-center justify-center bg-secondary/30 rounded-xl overflow-hidden min-h-[400px]"
      >
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: imageLoaded ? 1 : 0 }}
          className="relative"
          style={{ width: canvasSize.width, height: canvasSize.height }}
        >
          {/* Base image layer */}
          <canvas
            ref={imageCanvasRef}
            className="absolute top-0 left-0 rounded-lg"
            style={{ width: canvasSize.width, height: canvasSize.height }}
          />
          
          {/* Mask layer (interactive) */}
          <canvas
            ref={maskCanvasRef}
            className={`absolute top-0 left-0 rounded-lg ${disabled ? 'cursor-not-allowed' : 'cursor-crosshair'}`}
            style={{ 
              width: canvasSize.width, 
              height: canvasSize.height,
              touchAction: 'none'
            }}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
            onMouseLeave={handleEnd}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
          />
        </motion.div>

        {/* Instruction overlay */}
        {imageLoaded && !disabled && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-background/90 backdrop-blur-sm rounded-full text-sm text-muted-foreground">
            Paint over the area you want to edit
          </div>
        )}
      </div>
    </div>
  );
}
