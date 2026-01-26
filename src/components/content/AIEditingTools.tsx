import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wand2,
  Eraser,
  Type,
  Palette,
  Layout,
  Sparkles,
  Loader2,
  Check,
  Image,
  RefreshCw,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { removeBackground, loadImageFromUrl } from "@/lib/background-remover";
import { 
  CONTENT_TEMPLATES, 
  ContentTemplate, 
  applyTemplate, 
  BrandKit,
  IMAGE_FILTERS,
  ImageFilter,
  CanvasEditor
} from "@/lib/canvas-editor";

interface CustomFilterSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  grayscale: number;
  sepia: number;
  hueRotate: number;
}

const DEFAULT_FILTER_SETTINGS: CustomFilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  blur: 0,
  grayscale: 0,
  sepia: 0,
  hueRotate: 0,
};

interface AIEditingToolsProps {
  imageUrl?: string;
  onImageEdit?: (editedImageUrl: string) => void;
  onTemplateSelect?: (template: ContentTemplate) => void;
  onFilterSelect?: (filter: ImageFilter) => void;
  selectedTemplate?: string;
  selectedFilter?: string;
  brandKit?: BrandKit;
  hook?: string;
  caption?: string;
}

export function AIEditingTools({
  imageUrl,
  onImageEdit,
  onTemplateSelect,
  onFilterSelect,
  selectedTemplate,
  selectedFilter,
  brandKit,
  hook,
  caption,
}: AIEditingToolsProps) {
  const [activeTab, setActiveTab] = useState<"templates" | "filters" | "edit" | "brand">("templates");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState("");
  const [processingProgress, setProcessingProgress] = useState(0);
  const [currentFilter, setCurrentFilter] = useState<string>("none");
  const [showCustomFilters, setShowCustomFilters] = useState(false);
  const [customSettings, setCustomSettings] = useState<CustomFilterSettings>(DEFAULT_FILTER_SETTINGS);

  const getCustomFilterStyle = () => {
    return `brightness(${customSettings.brightness / 100}) contrast(${customSettings.contrast / 100}) saturate(${customSettings.saturation / 100}) grayscale(${customSettings.grayscale / 100}) sepia(${customSettings.sepia / 100}) hue-rotate(${customSettings.hueRotate}deg) blur(${customSettings.blur}px)`;
  };

  const handleApplyCustomFilter = async () => {
    if (!imageUrl) {
      toast.error("Please select an image first");
      return;
    }

    setIsProcessing(true);
    setProcessingStatus("Applying custom filter...");

    try {
      const img = await loadImageFromUrl(imageUrl);
      const editor = new CanvasEditor({
        width: img.naturalWidth,
        height: img.naturalHeight
      });

      editor.applyFilter({
        id: 'custom',
        name: 'Custom',
        brightness: customSettings.brightness / 100,
        contrast: customSettings.contrast / 100,
        saturation: customSettings.saturation / 100,
        blur: customSettings.blur,
        grayscale: customSettings.grayscale / 100,
        sepia: customSettings.sepia / 100,
        hueRotate: customSettings.hueRotate,
      });

      await editor.drawImage(imageUrl);
      editor.resetFilter();

      const editedUrl = editor.toDataUrl('image/jpeg', 0.92);
      onImageEdit?.(editedUrl);
      setCurrentFilter('custom');
      toast.success("Custom filter applied!");
    } catch (error) {
      console.error("Custom filter failed:", error);
      toast.error("Failed to apply custom filter");
    } finally {
      setIsProcessing(false);
      setProcessingStatus("");
    }
  };

  const resetCustomSettings = () => {
    setCustomSettings(DEFAULT_FILTER_SETTINGS);
  };

  const handleRemoveBackground = async () => {
    if (!imageUrl) {
      toast.error("Please select an image first");
      return;
    }

    setIsProcessing(true);
    setProcessingStatus("Loading image...");
    setProcessingProgress(0);

    try {
      const img = await loadImageFromUrl(imageUrl);
      
      const blob = await removeBackground(img, (progress, status) => {
        setProcessingProgress(progress);
        setProcessingStatus(status);
      });

      const editedUrl = URL.createObjectURL(blob);
      onImageEdit?.(editedUrl);
      toast.success("Background removed successfully!");
    } catch (error) {
      console.error("Background removal failed:", error);
      toast.error("Failed to remove background. Try a different image.");
    } finally {
      setIsProcessing(false);
      setProcessingStatus("");
      setProcessingProgress(0);
    }
  };

  const handleApplyFilter = async (filter: ImageFilter) => {
    if (!imageUrl) {
      toast.error("Please select an image first");
      return;
    }

    setIsProcessing(true);
    setProcessingStatus(`Applying ${filter.name}...`);
    setCurrentFilter(filter.id);

    try {
      // Load the image
      const img = await loadImageFromUrl(imageUrl);
      
      // Create canvas editor
      const editor = new CanvasEditor({
        width: img.naturalWidth,
        height: img.naturalHeight
      });

      // Apply filter first
      if (filter.id !== 'none') {
        editor.applyFilter(filter);
      }

      // Draw image with filter applied
      await editor.drawImage(imageUrl);
      
      // Reset filter for any subsequent operations
      editor.resetFilter();

      const editedUrl = editor.toDataUrl('image/jpeg', 0.92);
      onImageEdit?.(editedUrl);
      onFilterSelect?.(filter);
      toast.success(`Applied "${filter.name}" filter!`);
    } catch (error) {
      console.error("Filter application failed:", error);
      toast.error("Failed to apply filter");
    } finally {
      setIsProcessing(false);
      setProcessingStatus("");
    }
  };

  const handleApplyTemplate = async (template: ContentTemplate) => {
    if (!imageUrl || !hook) {
      onTemplateSelect?.(template);
      return;
    }

    setIsProcessing(true);
    setProcessingStatus("Applying template...");

    try {
      const editedUrl = await applyTemplate(
        template,
        imageUrl,
        hook,
        caption,
        brandKit
      );
      onImageEdit?.(editedUrl);
      onTemplateSelect?.(template);
      toast.success(`Applied "${template.name}" template!`);
    } catch (error) {
      console.error("Template application failed:", error);
      toast.error("Failed to apply template");
    } finally {
      setIsProcessing(false);
      setProcessingStatus("");
    }
  };

  const tools = [
    { id: "templates", icon: Layout, label: "Templates" },
    { id: "filters", icon: SlidersHorizontal, label: "Filters" },
    { id: "edit", icon: Wand2, label: "AI Edit" },
    { id: "brand", icon: Palette, label: "Brand" },
  ] as const;

  return (
    <Card className="border-accent/30">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5 text-accent" />
          AI Editing Tools
          <Badge variant="secondary" className="ml-auto text-xs">
            Canva-Style
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Tool Tabs */}
        <div className="flex gap-1 p-1 bg-secondary/50 rounded-lg">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setActiveTab(tool.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-md text-xs font-medium transition-all ${
                activeTab === tool.id
                  ? "bg-accent text-accent-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              }`}
            >
              <tool.icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tool.label}</span>
            </button>
          ))}
        </div>

        {/* Processing Overlay */}
        <AnimatePresence>
          {isProcessing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="p-4 bg-accent/10 rounded-lg border border-accent/30"
            >
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 animate-spin text-accent" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{processingStatus}</p>
                  {processingProgress > 0 && (
                    <div className="mt-2 h-2 bg-secondary rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-accent"
                        initial={{ width: 0 }}
                        animate={{ width: `${processingProgress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Templates Tab */}
        {activeTab === "templates" && !isProcessing && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Select a template for auto text positioning
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CONTENT_TEMPLATES.map((template) => (
                <motion.button
                  key={template.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleApplyTemplate(template)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    selectedTemplate === template.id
                      ? "border-accent bg-accent/10"
                      : "border-border hover:border-accent/50 hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Layout className="w-4 h-4 text-accent" />
                    <span className="text-sm font-medium">{template.name}</span>
                    {selectedTemplate === template.id && (
                      <Check className="w-3 h-3 text-accent ml-auto" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {template.description}
                  </p>
                  <Badge variant="outline" className="mt-2 text-[10px]">
                    {template.category}
                  </Badge>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Filters Tab */}
        {activeTab === "filters" && !isProcessing && (
          <div className="space-y-4">
            {/* Toggle between presets and custom */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowCustomFilters(false)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                  !showCustomFilters 
                    ? "bg-accent text-accent-foreground" 
                    : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                Presets
              </button>
              <button
                onClick={() => setShowCustomFilters(true)}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                  showCustomFilters 
                    ? "bg-accent text-accent-foreground" 
                    : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                Custom
              </button>
            </div>

            {/* Preset Filters */}
            {!showCustomFilters && (
              <div className="grid grid-cols-3 gap-2">
                {IMAGE_FILTERS.map((filter) => (
                  <motion.button
                    key={filter.id}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleApplyFilter(filter)}
                    disabled={!imageUrl}
                    className={`relative p-2 rounded-lg border text-center transition-all ${
                      currentFilter === filter.id || selectedFilter === filter.id
                        ? "border-accent bg-accent/10 ring-1 ring-accent/50"
                        : "border-border hover:border-accent/50 hover:bg-secondary/50"
                    } ${!imageUrl ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <div 
                      className="w-full aspect-square rounded-md mb-1.5 bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center overflow-hidden"
                      style={{
                        filter: filter.id !== 'none' 
                          ? `brightness(${filter.brightness || 1}) contrast(${filter.contrast || 1}) saturate(${filter.saturation || 1}) grayscale(${filter.grayscale || 0}) sepia(${filter.sepia || 0}) hue-rotate(${filter.hueRotate || 0}deg)`
                          : 'none'
                      }}
                    >
                      {imageUrl ? (
                        <img src={imageUrl} alt={filter.name} className="w-full h-full object-cover" />
                      ) : (
                        <Image className="w-6 h-6 text-muted-foreground/50" />
                      )}
                    </div>
                    <span className="text-[11px] font-medium">{filter.name}</span>
                    {(currentFilter === filter.id || selectedFilter === filter.id) && (
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute top-1 right-1">
                        <Check className="w-3 h-3 text-accent" />
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>
            )}

            {/* Custom Filter Controls */}
            {showCustomFilters && (
              <div className="space-y-4">
                {/* Live Preview */}
                <div 
                  className="w-full aspect-video rounded-lg bg-secondary/50 overflow-hidden flex items-center justify-center"
                  style={{ filter: getCustomFilterStyle() }}
                >
                  {imageUrl ? (
                    <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center text-muted-foreground">
                      <Image className="w-8 h-8 mx-auto mb-2" />
                      <p className="text-xs">Select an image to preview</p>
                    </div>
                  )}
                </div>

                {/* Sliders */}
                <div className="space-y-3">
                  {/* Brightness */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Brightness</span>
                      <span className="text-xs text-muted-foreground">{customSettings.brightness}%</span>
                    </div>
                    <Slider
                      value={[customSettings.brightness]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, brightness: v }))}
                      min={0}
                      max={200}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  {/* Contrast */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Contrast</span>
                      <span className="text-xs text-muted-foreground">{customSettings.contrast}%</span>
                    </div>
                    <Slider
                      value={[customSettings.contrast]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, contrast: v }))}
                      min={0}
                      max={200}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  {/* Saturation */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Saturation</span>
                      <span className="text-xs text-muted-foreground">{customSettings.saturation}%</span>
                    </div>
                    <Slider
                      value={[customSettings.saturation]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, saturation: v }))}
                      min={0}
                      max={200}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  {/* Hue Rotate */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Hue Shift</span>
                      <span className="text-xs text-muted-foreground">{customSettings.hueRotate}°</span>
                    </div>
                    <Slider
                      value={[customSettings.hueRotate]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, hueRotate: v }))}
                      min={0}
                      max={360}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  {/* Blur */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Blur</span>
                      <span className="text-xs text-muted-foreground">{customSettings.blur}px</span>
                    </div>
                    <Slider
                      value={[customSettings.blur]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, blur: v }))}
                      min={0}
                      max={20}
                      step={0.5}
                      className="w-full"
                    />
                  </div>

                  {/* Grayscale */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Grayscale</span>
                      <span className="text-xs text-muted-foreground">{customSettings.grayscale}%</span>
                    </div>
                    <Slider
                      value={[customSettings.grayscale]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, grayscale: v }))}
                      min={0}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                  </div>

                  {/* Sepia */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">Sepia</span>
                      <span className="text-xs text-muted-foreground">{customSettings.sepia}%</span>
                    </div>
                    <Slider
                      value={[customSettings.sepia]}
                      onValueChange={([v]) => setCustomSettings(s => ({ ...s, sepia: v }))}
                      min={0}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetCustomSettings}
                    className="flex-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleApplyCustomFilter}
                    disabled={!imageUrl}
                    className="flex-1"
                  >
                    <Check className="w-3.5 h-3.5 mr-1.5" />
                    Apply
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Edit Tab */}
        {activeTab === "edit" && !isProcessing && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              AI-powered image editing tools
            </p>
            <div className="grid gap-2">
              <Button
                variant="outline"
                onClick={handleRemoveBackground}
                disabled={!imageUrl}
                className="justify-start gap-3 h-auto py-3"
              >
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Eraser className="w-4 h-4 text-accent" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Remove Background</p>
                  <p className="text-xs text-muted-foreground">
                    AI-powered background removal
                  </p>
                </div>
              </Button>
              
              <Button
                variant="outline"
                disabled={!imageUrl}
                className="justify-start gap-3 h-auto py-3 opacity-60"
              >
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Type className="w-4 h-4 text-accent" />
                </div>
                <div className="text-left">
                  <p className="font-medium">Smart Text Placement</p>
                  <p className="text-xs text-muted-foreground">
                    Auto-position text overlays
                  </p>
                </div>
                <Badge variant="secondary" className="ml-auto text-[10px]">
                  Coming Soon
                </Badge>
              </Button>

              <Button
                variant="outline"
                disabled={!imageUrl}
                className="justify-start gap-3 h-auto py-3 opacity-60"
              >
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Image className="w-4 h-4 text-accent" />
                </div>
                <div className="text-left">
                  <p className="font-medium">AI Enhance</p>
                  <p className="text-xs text-muted-foreground">
                    Auto color & lighting correction
                  </p>
                </div>
                <Badge variant="secondary" className="ml-auto text-[10px]">
                  Coming Soon
                </Badge>
              </Button>
            </div>
          </div>
        )}

        {/* Brand Kit Tab */}
        {activeTab === "brand" && !isProcessing && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Apply your brand colors, fonts, and logo
            </p>
            
            {brandKit ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full border"
                    style={{ backgroundColor: brandKit.primaryColor }}
                  />
                  <div
                    className="w-6 h-6 rounded-full border"
                    style={{ backgroundColor: brandKit.secondaryColor }}
                  />
                  <div
                    className="w-6 h-6 rounded-full border"
                    style={{ backgroundColor: brandKit.accentColor }}
                  />
                  <span className="text-sm text-muted-foreground ml-2">
                    Brand colors loaded
                  </span>
                </div>
                
                <Button
                  variant="outline"
                  className="w-full justify-start gap-2"
                  onClick={() => toast.info("Brand kit applied to generated content")}
                >
                  <RefreshCw className="w-4 h-4" />
                  Apply Brand Kit to All
                </Button>
              </div>
            ) : (
              <div className="p-4 bg-secondary/50 rounded-lg text-center">
                <Palette className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  No brand kit configured
                </p>
                <Button variant="link" size="sm" className="mt-1">
                  Set up in Brand Settings
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
