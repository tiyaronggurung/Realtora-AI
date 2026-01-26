import { useState, useRef, useEffect, useCallback } from "react";
import * as fabric from "fabric";
import { motion, AnimatePresence } from "framer-motion";
import {
  Type,
  Move,
  Trash2,
  Download,
  Save,
  Undo,
  Redo,
  Image as ImageIcon,
  User,
  Palette,
  Plus,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  ChevronDown,
  Layers,
  Square,
  Circle,
  Triangle,
  Minus,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Copy,
  Clipboard,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Sparkles,
  SunMedium,
  Contrast,
  Droplets,
  Thermometer,
  Moon,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

// Font options
const fontFamilies = [
  { id: "inter", name: "Inter", family: "Inter, sans-serif" },
  { id: "montserrat", name: "Montserrat", family: "Montserrat, sans-serif" },
  { id: "playfair", name: "Playfair Display", family: "Playfair Display, serif" },
  { id: "oswald", name: "Oswald", family: "Oswald, sans-serif" },
  { id: "nunito", name: "Nunito", family: "Nunito, sans-serif" },
  { id: "bebas", name: "Bebas Neue", family: "Bebas Neue, cursive" },
  { id: "georgia", name: "Georgia", family: "Georgia, serif" },
  { id: "arial", name: "Arial", family: "Arial, sans-serif" },
  { id: "roboto", name: "Roboto", family: "Roboto, sans-serif" },
  { id: "lato", name: "Lato", family: "Lato, sans-serif" },
  { id: "poppins", name: "Poppins", family: "Poppins, sans-serif" },
  { id: "raleway", name: "Raleway", family: "Raleway, sans-serif" },
];

// Color presets - expanded
const colorPresets = [
  "#ffffff", "#000000", "#1a5f5f", "#0f172a", "#00d4aa",
  "#f5f0e6", "#fef9ef", "#1f2937", "#ef4444", "#f59e0b",
  "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#06b6d4",
  "#84cc16", "#f97316", "#6366f1", "#14b8a6", "#a855f7",
];

// Shape presets
const shapePresets = [
  { id: "rectangle", icon: Square, name: "Rectangle" },
  { id: "circle", icon: Circle, name: "Circle" },
  { id: "triangle", icon: Triangle, name: "Triangle" },
  { id: "line", icon: Minus, name: "Line" },
];

// Instagram-style filter presets
const filterPresets = [
  { id: "original", name: "Original", brightness: 100, contrast: 100, saturation: 100, warmth: 0, vignette: 0 },
  { id: "clarendon", name: "Clarendon", brightness: 110, contrast: 120, saturation: 130, warmth: 5, vignette: 10 },
  { id: "gingham", name: "Gingham", brightness: 105, contrast: 95, saturation: 85, warmth: -5, vignette: 0 },
  { id: "moon", name: "Moon", brightness: 110, contrast: 110, saturation: 0, warmth: 0, vignette: 20 },
  { id: "lark", name: "Lark", brightness: 110, contrast: 95, saturation: 105, warmth: 10, vignette: 0 },
  { id: "reyes", name: "Reyes", brightness: 115, contrast: 85, saturation: 75, warmth: 15, vignette: 10 },
  { id: "juno", name: "Juno", brightness: 105, contrast: 115, saturation: 135, warmth: 10, vignette: 15 },
  { id: "slumber", name: "Slumber", brightness: 105, contrast: 95, saturation: 65, warmth: -10, vignette: 25 },
  { id: "crema", name: "Crema", brightness: 105, contrast: 90, saturation: 90, warmth: 8, vignette: 5 },
  { id: "ludwig", name: "Ludwig", brightness: 105, contrast: 105, saturation: 110, warmth: -5, vignette: 10 },
  { id: "aden", name: "Aden", brightness: 115, contrast: 85, saturation: 80, warmth: 20, vignette: 20 },
  { id: "perpetua", name: "Perpetua", brightness: 110, contrast: 100, saturation: 110, warmth: -10, vignette: 15 },
];

interface CanvasEditorProps {
  imageUrl: string;
  hookText?: string;
  logoUrl?: string | null;
  headshotUrl?: string | null;
  onSave?: (dataUrl: string) => void;
  onClose?: () => void;
}

export function CanvasEditor({
  imageUrl,
  hookText = "",
  logoUrl,
  headshotUrl,
  onSave,
  onClose,
}: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [selectedFont, setSelectedFont] = useState("montserrat");
  const [selectedColor, setSelectedColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(48);
  const [isBold, setIsBold] = useState(true);
  const [isItalic, setIsItalic] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(true);
  const [opacity, setOpacity] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [shadowEnabled, setShadowEnabled] = useState(true);
  const [shadowBlur, setShadowBlur] = useState(10);
  const [strokeWidth, setStrokeWidth] = useState(0);
  const [strokeColor, setStrokeColor] = useState("#000000");
  const [clipboard, setClipboard] = useState<fabric.Object | null>(null);
  const [layers, setLayers] = useState<fabric.Object[]>([]);
  const [activeTab, setActiveTab] = useState("style");
  
  // Filter states
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [vignette, setVignette] = useState(0);
  const [activeFilter, setActiveFilter] = useState("original");
  const [showFilters, setShowFilters] = useState(false);
  const originalImageRef = useRef<HTMLImageElement | null>(null);

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 1080,
      height: 1920,
      backgroundColor: "#1a1a1a",
      selection: true,
      preserveObjectStacking: true,
    });

    // Ensure Fabric's wrapper + upper/lower canvases scale to the responsive container.
    // (Prevents the "only a slice of the image" issue caused by mismatched CSS sizing.)
    try {
      const wrapper = canvas.wrapperEl as HTMLDivElement | undefined;
      if (wrapper) {
        wrapper.style.width = "100%";
        wrapper.style.height = "100%";
      }

      const lower = canvas.getElement();
      lower.style.width = "100%";
      lower.style.height = "100%";
      lower.style.display = "block";

      if (canvas.upperCanvasEl) {
        canvas.upperCanvasEl.style.width = "100%";
        canvas.upperCanvasEl.style.height = "100%";
        canvas.upperCanvasEl.style.display = "block";
      }
    } catch {
      // ignore
    }

    fabricCanvasRef.current = canvas;

    // Load background image
    const loadImage = async () => {
      try {
        // Create an HTML image first to get proper dimensions
        const htmlImg = new Image();
        htmlImg.crossOrigin = "anonymous";
        
        await new Promise<void>((resolve, reject) => {
          htmlImg.onload = () => resolve();
          htmlImg.onerror = () => reject(new Error("Failed to load image"));
          htmlImg.src = imageUrl;
        });

        // Store original image reference for filter processing
        originalImageRef.current = htmlImg;

        // Now create fabric image from the loaded HTML image
        const img = new fabric.FabricImage(htmlImg);
        
        if (!fabricCanvasRef.current) return;
        
        // Calculate scale to show the full image (contain)
        const canvasWidth = canvas.width!;
        const canvasHeight = canvas.height!;
        const imgWidth = img.width || 1;
        const imgHeight = img.height || 1;
        
        const scaleX = canvasWidth / imgWidth;
        const scaleY = canvasHeight / imgHeight;
        const scale = Math.min(scaleX, scaleY);
        
        img.set({
          scaleX: scale,
          scaleY: scale,
          originX: "center",
          originY: "center",
          left: canvasWidth / 2,
          top: canvasHeight / 2,
          selectable: false,
          evented: false,
        });
        
        canvas.backgroundImage = img;
        canvas.renderAll();
        setIsLoading(false);

        // Add initial hook text if provided with smart placement
        if (hookText) {
          addTextElement(hookText, true);
        }

        // Save initial state
        saveToHistory();
      } catch (err) {
        console.error("Error loading image:", err);
        setIsLoading(false);
        toast.error("Failed to load image");
      }
    };
    
    loadImage();

    // Selection events
    canvas.on("selection:created", (e) => {
      setSelectedObject(e.selected?.[0] || null);
      updateToolbarFromObject(e.selected?.[0]);
    });

    canvas.on("selection:updated", (e) => {
      setSelectedObject(e.selected?.[0] || null);
      updateToolbarFromObject(e.selected?.[0]);
    });

    canvas.on("selection:cleared", () => {
      setSelectedObject(null);
    });

    canvas.on("object:modified", () => {
      saveToHistory();
    });

    return () => {
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, [imageUrl]);

  const updateToolbarFromObject = (obj: fabric.Object | undefined) => {
    if (!obj) return;
    
    // Common properties
    setOpacity(Math.round((obj.opacity || 1) * 100));
    setRotation(Math.round(obj.angle || 0));
    
    if (obj.type === "i-text" || obj.type === "textbox") {
      const textObj = obj as fabric.IText;
      setSelectedColor(textObj.fill as string || "#ffffff");
      setFontSize(textObj.fontSize || 48);
      setIsBold(textObj.fontWeight === "bold");
      setIsItalic(textObj.fontStyle === "italic");
      if (textObj.shadow) {
        setShadowEnabled(true);
        setShadowBlur((textObj.shadow as fabric.Shadow).blur || 10);
      }
    }
    
    // Stroke properties
    setStrokeWidth(obj.strokeWidth || 0);
    setStrokeColor(obj.stroke as string || "#000000");
  };

  const updateLayers = useCallback(() => {
    if (!fabricCanvasRef.current) return;
    const objects = fabricCanvasRef.current.getObjects().filter(obj => obj !== fabricCanvasRef.current?.backgroundImage);
    setLayers([...objects].reverse());
  }, []);

  // Apply filters to background image
  const applyFiltersToBackground = useCallback((
    newBrightness: number,
    newContrast: number,
    newSaturation: number,
    newWarmth: number,
    newVignette: number
  ) => {
    if (!fabricCanvasRef.current || !originalImageRef.current) return;

    const canvas = fabricCanvasRef.current;
    const originalImg = originalImageRef.current;

    // Create an offscreen canvas for filter processing
    const offCanvas = document.createElement("canvas");
    offCanvas.width = originalImg.width;
    offCanvas.height = originalImg.height;
    const ctx = offCanvas.getContext("2d");
    if (!ctx) return;

    // Draw original image
    ctx.drawImage(originalImg, 0, 0);

    // Apply CSS-like filters
    const brightnessVal = newBrightness / 100;
    const contrastVal = newContrast / 100;
    const saturationVal = newSaturation / 100;
    
    // Build filter string
    let filterString = `brightness(${brightnessVal}) contrast(${contrastVal}) saturate(${saturationVal})`;
    
    // Apply warmth via sepia and hue-rotate
    if (newWarmth !== 0) {
      const warmthSepia = Math.abs(newWarmth) / 100 * 0.3;
      const warmthHue = newWarmth > 0 ? -10 : 10;
      filterString += ` sepia(${warmthSepia}) hue-rotate(${warmthHue}deg)`;
    }

    // Clear and re-draw with filters
    ctx.clearRect(0, 0, offCanvas.width, offCanvas.height);
    ctx.filter = filterString;
    ctx.drawImage(originalImg, 0, 0);
    ctx.filter = "none";

    // Apply vignette overlay
    if (newVignette > 0) {
      const vignetteStrength = newVignette / 100;
      const gradient = ctx.createRadialGradient(
        offCanvas.width / 2, offCanvas.height / 2, offCanvas.width * 0.2,
        offCanvas.width / 2, offCanvas.height / 2, offCanvas.width * 0.7
      );
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(1, `rgba(0,0,0,${vignetteStrength * 0.7})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);
    }

    // Create new fabric image from processed canvas
    const processedImg = new Image();
    processedImg.crossOrigin = "anonymous";
    processedImg.onload = () => {
      const fabricImg = new fabric.FabricImage(processedImg);
      
      const canvasWidth = canvas.width!;
      const canvasHeight = canvas.height!;
      const scaleX = canvasWidth / (fabricImg.width || 1);
      const scaleY = canvasHeight / (fabricImg.height || 1);
      const scale = Math.min(scaleX, scaleY);
      
      fabricImg.set({
        scaleX: scale,
        scaleY: scale,
        originX: "center",
        originY: "center",
        left: canvasWidth / 2,
        top: canvasHeight / 2,
        selectable: false,
        evented: false,
      });
      
      canvas.backgroundImage = fabricImg;
      canvas.renderAll();
    };
    processedImg.src = offCanvas.toDataURL("image/png");
  }, []);

  // Apply preset filter
  const applyFilterPreset = useCallback((presetId: string) => {
    const preset = filterPresets.find(p => p.id === presetId);
    if (!preset) return;

    setActiveFilter(presetId);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
    setWarmth(preset.warmth);
    setVignette(preset.vignette);
    
    applyFiltersToBackground(preset.brightness, preset.contrast, preset.saturation, preset.warmth, preset.vignette);
  }, [applyFiltersToBackground]);

  // Update individual filter
  const updateFilter = useCallback((type: string, value: number) => {
    let newBrightness = brightness;
    let newContrast = contrast;
    let newSaturation = saturation;
    let newWarmth = warmth;
    let newVignette = vignette;

    switch (type) {
      case "brightness": newBrightness = value; setBrightness(value); break;
      case "contrast": newContrast = value; setContrast(value); break;
      case "saturation": newSaturation = value; setSaturation(value); break;
      case "warmth": newWarmth = value; setWarmth(value); break;
      case "vignette": newVignette = value; setVignette(value); break;
    }

    setActiveFilter("custom");
    applyFiltersToBackground(newBrightness, newContrast, newSaturation, newWarmth, newVignette);
  }, [brightness, contrast, saturation, warmth, vignette, applyFiltersToBackground]);

  const saveToHistory = useCallback(() => {
    if (!fabricCanvasRef.current) return;
    const json = JSON.stringify(fabricCanvasRef.current.toJSON());
    setHistory((prev) => {
      const newHistory = prev.slice(0, historyIndex + 1);
      newHistory.push(json);
      return newHistory.slice(-20); // Keep last 20 states
    });
    setHistoryIndex((prev) => Math.min(prev + 1, 19));
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex <= 0 || !fabricCanvasRef.current) return;
    const newIndex = historyIndex - 1;
    setHistoryIndex(newIndex);
    fabricCanvasRef.current.loadFromJSON(JSON.parse(history[newIndex]));
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1 || !fabricCanvasRef.current) return;
    const newIndex = historyIndex + 1;
    setHistoryIndex(newIndex);
    fabricCanvasRef.current.loadFromJSON(JSON.parse(history[newIndex]));
  }, [history, historyIndex]);

  const addTextElement = (text: string = "Your Text Here", isHookText: boolean = false) => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    const canvasWidth = canvas.width!;
    const canvasHeight = canvas.height!;
    
    // Smart text sizing based on text length and canvas size
    let smartFontSize = fontSize;
    let textTop = canvasHeight / 2;
    let maxWidth = canvasWidth * 0.85;
    
    if (isHookText && text.length > 0) {
      // Calculate optimal font size based on text length
      if (text.length <= 30) {
        smartFontSize = 72; // Short text - larger
      } else if (text.length <= 60) {
        smartFontSize = 60; // Medium text
      } else if (text.length <= 100) {
        smartFontSize = 52; // Longer text
      } else {
        smartFontSize = 44; // Very long text
      }
      
      // Position at bottom third with padding for social posts
      textTop = canvasHeight * 0.75;
    }

    const fontFamily = fontFamilies.find((f) => f.id === "montserrat")?.family || "Montserrat, sans-serif";

    // Create textbox for better text wrapping
    const textObj = new fabric.Textbox(text, {
      left: canvasWidth / 2,
      top: textTop,
      originX: "center",
      originY: "center",
      fontSize: smartFontSize,
      fontFamily: fontFamily,
      fill: "#ffffff",
      fontWeight: "bold",
      textAlign: "center",
      width: maxWidth,
      lineHeight: 1.2,
      shadow: new fabric.Shadow({
        color: "rgba(0,0,0,0.7)",
        blur: 15,
        offsetX: 0,
        offsetY: 4,
      }),
      padding: 20,
      charSpacing: -20,
    });

    canvas.add(textObj);
    canvas.setActiveObject(textObj);
    canvas.renderAll();
    saveToHistory();
  };
  
  // Add simple text element for manual additions
  const addSimpleTextElement = () => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    const fontFamily = fontFamilies.find((f) => f.id === selectedFont)?.family || "Inter, sans-serif";

    const textObj = new fabric.IText("Your Text Here", {
      left: canvas.width! / 2,
      top: canvas.height! / 2,
      originX: "center",
      originY: "center",
      fontSize: fontSize,
      fontFamily: fontFamily,
      fill: selectedColor,
      fontWeight: isBold ? "bold" : "normal",
      fontStyle: isItalic ? "italic" : "normal",
      textAlign: "center",
      shadow: new fabric.Shadow({
        color: "rgba(0,0,0,0.5)",
        blur: 10,
        offsetX: 2,
        offsetY: 2,
      }),
      padding: 10,
    });

    canvas.add(textObj);
    canvas.setActiveObject(textObj);
    canvas.renderAll();
    saveToHistory();
  };

  const addLogoElement = async () => {
    if (!fabricCanvasRef.current || !logoUrl) return;

    try {
      const img = await fabric.FabricImage.fromURL(logoUrl, { crossOrigin: "anonymous" });
      if (!img) return;

      const canvas = fabricCanvasRef.current;
      const maxSize = 200;
      const scale = Math.min(maxSize / (img.width || 1), maxSize / (img.height || 1));
      
      img.scale(scale);
      img.set({
        left: canvas.width! - 120,
        top: 60,
        originX: "center",
        originY: "center",
      });

      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
      saveToHistory();
      toast.success("Logo added!");
    } catch (err) {
      console.error("Error adding logo:", err);
      toast.error("Failed to add logo");
    }
  };

  const addHeadshotElement = async () => {
    if (!fabricCanvasRef.current || !headshotUrl) return;

    try {
      const img = await fabric.FabricImage.fromURL(headshotUrl, { crossOrigin: "anonymous" });
      if (!img) return;

      const canvas = fabricCanvasRef.current;
      const size = 150;
      const scale = Math.min(size / (img.width || 1), size / (img.height || 1));

      // Create circular clip path
      const circle = new fabric.Circle({
        radius: size / 2,
        originX: "center",
        originY: "center",
      });

      img.scale(scale);
      img.set({
        left: 100,
        top: canvas.height! - 100,
        originX: "center",
        originY: "center",
        clipPath: circle,
      });

      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
      updateLayers();
      saveToHistory();
      toast.success("Headshot added!");
    } catch (err) {
      console.error("Error adding headshot:", err);
      toast.error("Failed to add headshot");
    }
  };

  // Add shape elements
  const addShapeElement = (shapeType: string) => {
    if (!fabricCanvasRef.current) return;
    const canvas = fabricCanvasRef.current;
    
    let shape: fabric.Object;
    const commonProps = {
      left: canvas.width! / 2,
      top: canvas.height! / 2,
      originX: "center" as const,
      originY: "center" as const,
      fill: selectedColor,
      stroke: strokeColor,
      strokeWidth: strokeWidth,
    };
    
    switch (shapeType) {
      case "rectangle":
        shape = new fabric.Rect({ ...commonProps, width: 200, height: 150, rx: 10, ry: 10 });
        break;
      case "circle":
        shape = new fabric.Circle({ ...commonProps, radius: 100 });
        break;
      case "triangle":
        shape = new fabric.Triangle({ ...commonProps, width: 200, height: 175 });
        break;
      case "line":
        shape = new fabric.Line([0, 0, 300, 0], {
          ...commonProps,
          stroke: selectedColor,
          strokeWidth: 4,
        });
        break;
      default:
        return;
    }
    
    canvas.add(shape);
    canvas.setActiveObject(shape);
    canvas.renderAll();
    updateLayers();
    saveToHistory();
    toast.success(`${shapeType} added!`);
  };

  const updateSelectedText = (property: string, value: any) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    if (selectedObject.type !== "i-text" && selectedObject.type !== "textbox") return;

    const textObj = selectedObject as fabric.IText;
    
    if (property === "fontFamily") {
      const font = fontFamilies.find((f) => f.id === value);
      textObj.set("fontFamily", font?.family || "Inter, sans-serif");
      setSelectedFont(value);
    } else if (property === "fill") {
      textObj.set("fill", value);
      setSelectedColor(value);
    } else if (property === "fontSize") {
      textObj.set("fontSize", value);
      setFontSize(value);
    } else if (property === "fontWeight") {
      const newWeight = textObj.fontWeight === "bold" ? "normal" : "bold";
      textObj.set("fontWeight", newWeight);
      setIsBold(newWeight === "bold");
    } else if (property === "fontStyle") {
      const newStyle = textObj.fontStyle === "italic" ? "normal" : "italic";
      textObj.set("fontStyle", newStyle);
      setIsItalic(newStyle === "italic");
    } else if (property === "textAlign") {
      textObj.set("textAlign", value);
    }

    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  // Layer ordering functions
  const bringToFront = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.bringObjectToFront(selectedObject);
    fabricCanvasRef.current.renderAll();
    updateLayers();
    saveToHistory();
  };

  const sendToBack = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.sendObjectToBack(selectedObject);
    fabricCanvasRef.current.renderAll();
    updateLayers();
    saveToHistory();
  };

  const bringForward = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.bringObjectForward(selectedObject);
    fabricCanvasRef.current.renderAll();
    updateLayers();
    saveToHistory();
  };

  const sendBackward = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.sendObjectBackwards(selectedObject);
    fabricCanvasRef.current.renderAll();
    updateLayers();
    saveToHistory();
  };

  // Transform functions
  const updateOpacity = (value: number) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set("opacity", value / 100);
    setOpacity(value);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  const updateRotation = (value: number) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set("angle", value);
    setRotation(value);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  const flipHorizontal = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set("flipX", !selectedObject.flipX);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  const flipVertical = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set("flipY", !selectedObject.flipY);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  // Copy/Paste
  const copyObject = () => {
    if (!selectedObject) return;
    selectedObject.clone().then((cloned: fabric.Object) => {
      setClipboard(cloned);
      toast.success("Copied!");
    });
  };

  const pasteObject = () => {
    if (!fabricCanvasRef.current || !clipboard) return;
    clipboard.clone().then((cloned: fabric.Object) => {
      cloned.set({
        left: (cloned.left || 0) + 20,
        top: (cloned.top || 0) + 20,
      });
      fabricCanvasRef.current?.add(cloned);
      fabricCanvasRef.current?.setActiveObject(cloned);
      fabricCanvasRef.current?.renderAll();
      updateLayers();
      saveToHistory();
      toast.success("Pasted!");
    });
  };

  const duplicateObject = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.clone().then((cloned: fabric.Object) => {
      cloned.set({
        left: (cloned.left || 0) + 30,
        top: (cloned.top || 0) + 30,
      });
      fabricCanvasRef.current?.add(cloned);
      fabricCanvasRef.current?.setActiveObject(cloned);
      fabricCanvasRef.current?.renderAll();
      updateLayers();
      saveToHistory();
      toast.success("Duplicated!");
    });
  };

  // Update shadow
  const updateShadow = (enabled: boolean, blur?: number) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    
    if (enabled) {
      selectedObject.set("shadow", new fabric.Shadow({
        color: "rgba(0,0,0,0.5)",
        blur: blur ?? shadowBlur,
        offsetX: 2,
        offsetY: 2,
      }));
    } else {
      selectedObject.set("shadow", undefined);
    }
    
    setShadowEnabled(enabled);
    if (blur !== undefined) setShadowBlur(blur);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  // Update stroke
  const updateStroke = (width: number, color?: string) => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    selectedObject.set("strokeWidth", width);
    if (color) selectedObject.set("stroke", color);
    setStrokeWidth(width);
    if (color) setStrokeColor(color);
    fabricCanvasRef.current.renderAll();
    saveToHistory();
  };

  // Lock/Unlock
  const toggleLock = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    const isLocked = !selectedObject.selectable;
    selectedObject.set({
      selectable: isLocked,
      evented: isLocked,
    });
    fabricCanvasRef.current.renderAll();
    toast.success(isLocked ? "Unlocked!" : "Locked!");
  };

  const deleteSelected = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    fabricCanvasRef.current.remove(selectedObject);
    setSelectedObject(null);
    fabricCanvasRef.current.renderAll();
    updateLayers();
    saveToHistory();
  };

  const exportImage = () => {
    if (!fabricCanvasRef.current) return;

    const dataUrl = fabricCanvasRef.current.toDataURL({
      format: "png",
      quality: 1,
      multiplier: 1,
    });

    // Download
    const link = document.createElement("a");
    link.download = "realtora-design.png";
    link.href = dataUrl;
    link.click();

    toast.success("Image downloaded!");
  };

  const saveAndClose = () => {
    if (!fabricCanvasRef.current) return;

    const dataUrl = fabricCanvasRef.current.toDataURL({
      format: "png",
      quality: 1,
      multiplier: 1,
    });

    onSave?.(dataUrl);
    toast.success("Design saved!");
  };

  const isTextSelected = selectedObject?.type === "i-text" || selectedObject?.type === "textbox";

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
      {/* Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-card">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-primary" />
          <span className="font-semibold">Design Editor</span>
          <Badge variant="secondary" className="ml-2">Beta</Badge>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={undo} disabled={historyIndex <= 0}>
            <Undo className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={historyIndex >= history.length - 1}>
            <Redo className="h-4 w-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-2" />
          <Button variant="outline" size="sm" onClick={exportImage}>
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <Button size="sm" onClick={saveAndClose}>
            <Save className="h-4 w-4 mr-2" />
            Save & Use
          </Button>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Toolbar - Add Elements */}
        <div className="w-20 border-r bg-card flex flex-col items-center py-4 gap-1 overflow-y-auto">
          <span className="text-[10px] text-muted-foreground mb-2 uppercase tracking-wider">Add</span>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="w-14 h-14 flex-col gap-1"
                onClick={() => addSimpleTextElement()}
              >
                <Type className="h-5 w-5" />
                <span className="text-[10px]">Text</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Add text element</TooltipContent>
          </Tooltip>
          
          <Separator className="my-2 w-10" />
          <span className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Shapes</span>
          
          {shapePresets.map((shape) => (
            <Tooltip key={shape.id}>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-14 h-10 flex-col gap-0.5"
                  onClick={() => addShapeElement(shape.id)}
                >
                  <shape.icon className="h-4 w-4" />
                  <span className="text-[9px]">{shape.name}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Add {shape.name.toLowerCase()}</TooltipContent>
            </Tooltip>
          ))}
          
          <Separator className="my-2 w-10" />
          <span className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Brand</span>
          
          {logoUrl && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-14 h-10 flex-col gap-0.5"
                  onClick={addLogoElement}
                >
                  <ImageIcon className="h-4 w-4" />
                  <span className="text-[9px]">Logo</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Add your logo</TooltipContent>
            </Tooltip>
          )}
          
          {headshotUrl && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-14 h-10 flex-col gap-0.5"
                  onClick={addHeadshotElement}
                >
                  <User className="h-4 w-4" />
                  <span className="text-[9px]">Photo</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Add your headshot</TooltipContent>
            </Tooltip>
          )}
          
          <Separator className="my-2 w-10" />
          <span className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider">Adjust</span>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={showFilters ? "secondary" : "ghost"}
                size="icon"
                className="w-14 h-14 flex-col gap-1"
                onClick={() => setShowFilters(!showFilters)}
              >
                <Sparkles className="h-5 w-5" />
                <span className="text-[10px]">Filters</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Instagram-style filters</TooltipContent>
          </Tooltip>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 overflow-auto bg-muted/50 flex items-center justify-center p-4">
          <div 
            className="relative shadow-2xl rounded-lg overflow-hidden"
            style={{ 
              width: "min(calc(100vh - 200px) * 0.5625, 100%)",
              maxWidth: "500px",
              aspectRatio: "9/16"
            }}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            )}
            <canvas
              ref={canvasRef}
              style={{
                width: "100%",
                height: "100%",
                display: "block",
              }}
            />
          </div>
        </div>

        {/* Right Panel - Properties */}
        <AnimatePresence>
          {selectedObject && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="w-72 border-l bg-card p-4 overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-sm">Properties</span>
                <div className="flex items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={copyObject}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Copy</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={pasteObject} disabled={!clipboard}>
                        <Clipboard className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Paste</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={duplicateObject}>
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Duplicate</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={deleteSelected}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </div>
              </div>

              {/* Layer Controls */}
              <div className="mb-4">
                <label className="text-xs text-muted-foreground mb-2 block">Layer Order</label>
                <div className="flex gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={bringToFront}>
                        <ChevronsUp className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Bring to Front</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={bringForward}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Bring Forward</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={sendBackward}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Send Backward</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={sendToBack}>
                        <ChevronsDown className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Send to Back</TooltipContent>
                  </Tooltip>
                </div>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="w-full grid grid-cols-3 h-8">
                  <TabsTrigger value="style" className="text-xs">Style</TabsTrigger>
                  <TabsTrigger value="transform" className="text-xs">Transform</TabsTrigger>
                  <TabsTrigger value="effects" className="text-xs">Effects</TabsTrigger>
                </TabsList>

                <TabsContent value="style" className="space-y-4 mt-4">
                  {isTextSelected && (
                    <>
                      {/* Font Family */}
                      <div>
                        <label className="text-xs text-muted-foreground mb-1.5 block">Font</label>
                        <Select value={selectedFont} onValueChange={(v) => updateSelectedText("fontFamily", v)}>
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {fontFamilies.map((font) => (
                              <SelectItem key={font.id} value={font.id}>
                                <span style={{ fontFamily: font.family }}>{font.name}</span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Font Size */}
                      <div>
                        <label className="text-xs text-muted-foreground mb-1.5 block">
                          Size: {fontSize}px
                        </label>
                        <Slider
                          value={[fontSize]}
                          onValueChange={([v]) => updateSelectedText("fontSize", v)}
                          min={12}
                          max={200}
                          step={2}
                        />
                      </div>

                      {/* Style Buttons */}
                      <div className="flex gap-1 flex-wrap">
                        <Button
                          variant={isBold ? "default" : "outline"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateSelectedText("fontWeight", null)}
                        >
                          <Bold className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant={isItalic ? "default" : "outline"}
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateSelectedText("fontStyle", null)}
                        >
                          <Italic className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateSelectedText("textAlign", "left")}
                        >
                          <AlignLeft className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateSelectedText("textAlign", "center")}
                        >
                          <AlignCenter className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateSelectedText("textAlign", "right")}
                        >
                          <AlignRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </>
                  )}

                  {/* Color */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">
                      {isTextSelected ? "Text Color" : "Fill Color"}
                    </label>
                    <div className="grid grid-cols-7 gap-1">
                      {colorPresets.map((color) => (
                        <button
                          key={color}
                          className={`w-7 h-7 rounded border-2 transition-all ${
                            selectedColor === color
                              ? "border-primary scale-110"
                              : "border-transparent hover:border-muted-foreground/50"
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => {
                            if (isTextSelected) {
                              updateSelectedText("fill", color);
                            } else if (selectedObject) {
                              selectedObject.set("fill", color);
                              setSelectedColor(color);
                              fabricCanvasRef.current?.renderAll();
                              saveToHistory();
                            }
                          }}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => {
                          if (isTextSelected) {
                            updateSelectedText("fill", e.target.value);
                          } else if (selectedObject) {
                            selectedObject.set("fill", e.target.value);
                            setSelectedColor(e.target.value);
                            fabricCanvasRef.current?.renderAll();
                            saveToHistory();
                          }
                        }}
                        className="w-9 h-9 p-0 border-0"
                      />
                      <Input
                        type="text"
                        value={selectedColor}
                        onChange={(e) => {
                          if (isTextSelected) {
                            updateSelectedText("fill", e.target.value);
                          } else if (selectedObject) {
                            selectedObject.set("fill", e.target.value);
                            setSelectedColor(e.target.value);
                            fabricCanvasRef.current?.renderAll();
                            saveToHistory();
                          }
                        }}
                        className="flex-1 font-mono text-xs h-9"
                        placeholder="#ffffff"
                      />
                    </div>
                  </div>

                  {/* Stroke/Border */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">
                      Border: {strokeWidth}px
                    </label>
                    <Slider
                      value={[strokeWidth]}
                      onValueChange={([v]) => updateStroke(v)}
                      min={0}
                      max={20}
                      step={1}
                    />
                    {strokeWidth > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <Input
                          type="color"
                          value={strokeColor}
                          onChange={(e) => updateStroke(strokeWidth, e.target.value)}
                          className="w-9 h-9 p-0 border-0"
                        />
                        <span className="text-xs text-muted-foreground">Border color</span>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="transform" className="space-y-4 mt-4">
                  {/* Opacity */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">
                      Opacity: {opacity}%
                    </label>
                    <Slider
                      value={[opacity]}
                      onValueChange={([v]) => updateOpacity(v)}
                      min={0}
                      max={100}
                      step={5}
                    />
                  </div>

                  {/* Rotation */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">
                      Rotation: {rotation}°
                    </label>
                    <Slider
                      value={[rotation]}
                      onValueChange={([v]) => updateRotation(v)}
                      min={0}
                      max={360}
                      step={5}
                    />
                    <div className="flex gap-1 mt-2">
                      <Button variant="outline" size="sm" className="flex-1 h-8" onClick={() => updateRotation(0)}>
                        0°
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 h-8" onClick={() => updateRotation(45)}>
                        45°
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 h-8" onClick={() => updateRotation(90)}>
                        90°
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 h-8" onClick={() => updateRotation(180)}>
                        180°
                      </Button>
                    </div>
                  </div>

                  {/* Flip */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Flip</label>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={flipHorizontal}>
                        <FlipHorizontal className="h-4 w-4 mr-1" />
                        Horizontal
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1" onClick={flipVertical}>
                        <FlipVertical className="h-4 w-4 mr-1" />
                        Vertical
                      </Button>
                    </div>
                  </div>

                  {/* Position hint */}
                  <div className="text-center text-muted-foreground py-4 border-t">
                    <Move className="h-6 w-6 mx-auto mb-1.5 opacity-50" />
                    <p className="text-xs">Drag to reposition</p>
                    <p className="text-[10px] mt-0.5">Use corners to resize</p>
                  </div>
                </TabsContent>

                <TabsContent value="effects" className="space-y-4 mt-4">
                  {/* Shadow */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs text-muted-foreground">Drop Shadow</label>
                      <Button
                        variant={shadowEnabled ? "default" : "outline"}
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => updateShadow(!shadowEnabled)}
                      >
                        {shadowEnabled ? "On" : "Off"}
                      </Button>
                    </div>
                    {shadowEnabled && (
                      <div>
                        <label className="text-[10px] text-muted-foreground mb-1 block">
                          Blur: {shadowBlur}px
                        </label>
                        <Slider
                          value={[shadowBlur]}
                          onValueChange={([v]) => updateShadow(true, v)}
                          min={0}
                          max={50}
                          step={2}
                        />
                      </div>
                    )}
                  </div>

                  {/* Effect presets */}
                  <div>
                    <label className="text-xs text-muted-foreground mb-1.5 block">Quick Effects</label>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => {
                          updateShadow(true, 20);
                          updateOpacity(100);
                        }}
                      >
                        <Sparkles className="h-3 w-3 mr-1" />
                        Pop
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => {
                          updateShadow(false);
                          updateOpacity(80);
                        }}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Subtle
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => {
                          updateShadow(true, 40);
                          updateStroke(3, "#000000");
                        }}
                      >
                        <Square className="h-3 w-3 mr-1" />
                        Bold
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9"
                        onClick={() => {
                          updateShadow(false);
                          updateStroke(0);
                          updateOpacity(100);
                        }}
                      >
                        <Minus className="h-3 w-3 mr-1" />
                        Clean
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="w-80 border-l bg-card overflow-y-auto"
            >
              <div className="p-4 border-b sticky top-0 bg-card z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-semibold text-sm">Filters</span>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setShowFilters(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Filter Presets Grid */}
              <div className="p-4">
                <label className="text-xs text-muted-foreground mb-3 block">Presets</label>
                <div className="grid grid-cols-3 gap-2 mb-6">
                  {filterPresets.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => applyFilterPreset(preset.id)}
                      className={`relative rounded-lg overflow-hidden transition-all ${
                        activeFilter === preset.id
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                          : "hover:ring-1 hover:ring-border"
                      }`}
                    >
                      <div 
                        className="aspect-square bg-gradient-to-br from-muted to-muted-foreground/20"
                        style={{
                          filter: `brightness(${preset.brightness / 100}) contrast(${preset.contrast / 100}) saturate(${preset.saturation / 100})`,
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-1.5">
                        <span className="text-[10px] font-medium text-white">{preset.name}</span>
                      </div>
                    </button>
                  ))}
                </div>

                <Separator className="my-4" />

                {/* Manual Adjustments */}
                <label className="text-xs text-muted-foreground mb-3 block">Adjustments</label>
                <div className="space-y-5">
                  {/* Brightness */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <SunMedium className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs">Brightness</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{brightness}%</span>
                    </div>
                    <Slider
                      value={[brightness]}
                      onValueChange={([v]) => updateFilter("brightness", v)}
                      min={50}
                      max={150}
                      step={1}
                    />
                  </div>

                  {/* Contrast */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Contrast className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs">Contrast</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{contrast}%</span>
                    </div>
                    <Slider
                      value={[contrast]}
                      onValueChange={([v]) => updateFilter("contrast", v)}
                      min={50}
                      max={150}
                      step={1}
                    />
                  </div>

                  {/* Saturation */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Droplets className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs">Saturation</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{saturation}%</span>
                    </div>
                    <Slider
                      value={[saturation]}
                      onValueChange={([v]) => updateFilter("saturation", v)}
                      min={0}
                      max={200}
                      step={1}
                    />
                  </div>

                  {/* Warmth */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Thermometer className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs">Warmth</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{warmth > 0 ? `+${warmth}` : warmth}</span>
                    </div>
                    <Slider
                      value={[warmth]}
                      onValueChange={([v]) => updateFilter("warmth", v)}
                      min={-50}
                      max={50}
                      step={1}
                    />
                  </div>

                  {/* Vignette */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Moon className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs">Vignette</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{vignette}%</span>
                    </div>
                    <Slider
                      value={[vignette]}
                      onValueChange={([v]) => updateFilter("vignette", v)}
                      min={0}
                      max={100}
                      step={1}
                    />
                  </div>
                </div>

                <Separator className="my-4" />

                {/* Reset Button */}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => applyFilterPreset("original")}
                >
                  <Zap className="h-3.5 w-3.5 mr-2" />
                  Reset to Original
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom hint */}
      <div className="px-4 py-2 border-t bg-card text-center text-sm text-muted-foreground">
        Click elements to select • Drag to move • Use corners to resize • Double-click text to edit
      </div>
    </div>
  );
}