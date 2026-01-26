import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Palette, Pipette, RotateCcw, Sparkles, Eye, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  text: string;
}

interface ColorPreset {
  name: string;
  colors: BrandColors;
  description: string;
}

const colorPresets: ColorPreset[] = [
  {
    name: "Ocean Professional",
    colors: { primary: "#1e3a5f", secondary: "#2d5a87", accent: "#e86c3d", text: "#1a1a2e" },
    description: "Trust & authority",
  },
  {
    name: "Modern Minimalist",
    colors: { primary: "#0f172a", secondary: "#334155", accent: "#3b82f6", text: "#1e293b" },
    description: "Clean & sleek",
  },
  {
    name: "Warm Luxury",
    colors: { primary: "#44403c", secondary: "#78716c", accent: "#d97706", text: "#292524" },
    description: "Premium feel",
  },
  {
    name: "Fresh & Friendly",
    colors: { primary: "#065f46", secondary: "#047857", accent: "#f59e0b", text: "#064e3b" },
    description: "Approachable",
  },
  {
    name: "Bold & Dynamic",
    colors: { primary: "#7c3aed", secondary: "#8b5cf6", accent: "#f43f5e", text: "#1e1b4b" },
    description: "Stand out",
  },
  {
    name: "Classic Elegance",
    colors: { primary: "#1f2937", secondary: "#4b5563", accent: "#ca8a04", text: "#111827" },
    description: "Timeless style",
  },
  {
    name: "Coastal Vibes",
    colors: { primary: "#0e7490", secondary: "#06b6d4", accent: "#fb923c", text: "#164e63" },
    description: "Beach resort",
  },
  {
    name: "Rose Gold",
    colors: { primary: "#831843", secondary: "#be185d", accent: "#f472b6", text: "#500724" },
    description: "Feminine luxury",
  },
];

const defaultColors: BrandColors = {
  primary: "#1e3a5f",
  secondary: "#2d5a87",
  accent: "#e86c3d",
  text: "#1a1a2e",
};

interface BrandColorPickerProps {
  initialColors?: Partial<BrandColors> | null;
  onSave: (colors: BrandColors) => Promise<void>;
}

export function BrandColorPicker({ initialColors, onSave }: BrandColorPickerProps) {
  const [colors, setColors] = useState<BrandColors>(() => ({
    ...defaultColors,
    ...(initialColors || {}),
  }));
  const [activeColor, setActiveColor] = useState<keyof BrandColors>("primary");
  const [hexInput, setHexInput] = useState(colors.primary);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState<"presets" | "custom">("presets");
  const [hasChanges, setHasChanges] = useState(false);
  const [originalColors, setOriginalColors] = useState<BrandColors>(() => ({
    ...defaultColors,
    ...(initialColors || {}),
  }));

  // Sync with initialColors when they change (e.g., profile loads)
  useEffect(() => {
    if (initialColors) {
      const newColors = {
        ...defaultColors,
        ...initialColors,
      };
      setColors(newColors);
      setOriginalColors(newColors);
      setHasChanges(false);
    }
  }, [initialColors?.primary, initialColors?.secondary, initialColors?.accent, initialColors?.text]);

  useEffect(() => {
    setHexInput(colors[activeColor]);
  }, [activeColor, colors]);

  // Track changes
  useEffect(() => {
    const changed = 
      colors.primary !== originalColors.primary ||
      colors.secondary !== originalColors.secondary ||
      colors.accent !== originalColors.accent ||
      colors.text !== originalColors.text;
    setHasChanges(changed);
  }, [colors, originalColors]);

  const isValidHex = (hex: string): boolean => {
    return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex);
  };

  const handleColorChange = (color: string, type: keyof BrandColors) => {
    setColors((prev) => ({ ...prev, [type]: color }));
    if (type === activeColor) {
      setHexInput(color);
    }
  };

  const handleHexInputChange = (value: string) => {
    // Auto-add # if not present
    let hex = value.startsWith("#") ? value : `#${value}`;
    setHexInput(hex);
    
    if (isValidHex(hex)) {
      setColors((prev) => ({ ...prev, [activeColor]: hex }));
    }
  };

  const handlePresetSelect = async (preset: ColorPreset) => {
    setColors(preset.colors);
    setHexInput(preset.colors[activeColor]);
    
    // Auto-save when selecting a preset for better UX
    setSaving(true);
    try {
      await onSave(preset.colors);
      setOriginalColors(preset.colors);
      setSaved(true);
      setHasChanges(false);
      toast.success(`"${preset.name}" theme applied!`);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      toast.error("Failed to save preset");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setColors(originalColors);
    setHexInput(originalColors[activeColor]);
    setHasChanges(false);
    toast.info("Reset to saved colors");
  };

  const handleSave = async () => {
    if (!hasChanges && !saved) {
      toast.info("No changes to save");
      return;
    }
    
    setSaving(true);
    try {
      await onSave(colors);
      setOriginalColors(colors);
      setSaved(true);
      setHasChanges(false);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      // Error handled by parent
    } finally {
      setSaving(false);
    }
  };

  const copyColor = (color: string) => {
    navigator.clipboard.writeText(color);
    toast.success("Color copied to clipboard");
  };

  const colorLabels: Record<keyof BrandColors, { label: string; description: string }> = {
    primary: { label: "Primary", description: "Main brand color for headers & backgrounds" },
    secondary: { label: "Secondary", description: "Supporting color for gradients & cards" },
    accent: { label: "Accent", description: "CTAs, buttons & highlights" },
    text: { label: "Text", description: "Headings & important text" },
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Palette className="w-4 h-4 text-accent" />
          Brand Colors
        </CardTitle>
        <CardDescription className="text-sm">
          Customize colors for your content graphics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Live Preview */}
        <div className="relative rounded-xl overflow-hidden border border-border">
          <div className="absolute top-2 right-2 z-10">
            <div className="flex items-center gap-1 px-2 py-1 bg-background/80 backdrop-blur-sm rounded-full text-xs text-muted-foreground">
              <Eye className="w-3 h-3" />
              Preview
            </div>
          </div>
          <div 
            className="p-6 transition-colors duration-300"
            style={{ backgroundColor: colors.primary }}
          >
            <div className="flex items-center gap-3 mb-4">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: colors.accent }}
              >
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 
                  className="font-semibold text-white"
                  style={{ color: '#ffffff' }}
                >
                  Your Brand
                </h3>
                <p 
                  className="text-sm"
                  style={{ color: 'rgba(255,255,255,0.7)' }}
                >
                  Looking great!
                </p>
              </div>
            </div>
            <div 
              className="rounded-lg p-4 transition-colors duration-300"
              style={{ backgroundColor: colors.secondary }}
            >
              <p 
                className="text-sm font-medium mb-2"
                style={{ color: '#ffffff' }}
              >
                Sample Caption
              </p>
              <p 
                className="text-xs mb-3"
                style={{ color: 'rgba(255,255,255,0.8)' }}
              >
                This is how your colors will look in generated graphics and social posts.
              </p>
              <button
                className="px-4 py-2 rounded-lg text-white text-sm font-medium transition-transform hover:scale-105"
                style={{ backgroundColor: colors.accent }}
              >
                Contact Me
              </button>
            </div>
          </div>
        </div>

        {/* Color Selection Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "presets" | "custom")}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="presets" className="text-sm">
              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
              Presets
            </TabsTrigger>
            <TabsTrigger value="custom" className="text-sm">
              <Pipette className="w-3.5 h-3.5 mr-1.5" />
              Custom
            </TabsTrigger>
          </TabsList>

          {/* Presets Tab */}
          <TabsContent value="presets" className="mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {colorPresets.map((preset) => {
                const isSelected = 
                  colors.primary === preset.colors.primary &&
                  colors.accent === preset.colors.accent;
                
                return (
                  <motion.button
                    key={preset.name}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handlePresetSelect(preset)}
                    className={`group relative p-3 rounded-xl border-2 text-left transition-all ${
                      isSelected 
                        ? 'border-accent bg-accent/5' 
                        : 'border-border hover:border-accent/50'
                    }`}
                  >
                    {/* Color Swatches */}
                    <div className="flex gap-1 mb-2">
                      {Object.values(preset.colors).map((color, i) => (
                        <div
                          key={i}
                          className="w-5 h-5 rounded-md shadow-sm transition-transform group-hover:scale-110"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-medium text-foreground truncate">{preset.name}</p>
                    <p className="text-[10px] text-muted-foreground">{preset.description}</p>
                    
                    {isSelected && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-accent rounded-full flex items-center justify-center shadow-lg"
                      >
                        <Check className="w-3 h-3 text-accent-foreground" />
                      </motion.div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </TabsContent>

          {/* Custom Tab */}
          <TabsContent value="custom" className="mt-4 space-y-4">
            {/* Color Type Selector */}
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(colorLabels) as Array<keyof BrandColors>).map((key) => (
                <button
                  key={key}
                  onClick={() => setActiveColor(key)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                    activeColor === key
                      ? 'border-accent bg-accent/10'
                      : 'border-border hover:border-accent/50'
                  }`}
                >
                  <div
                    className="w-4 h-4 rounded-full shadow-inner"
                    style={{ backgroundColor: colors[key] }}
                  />
                  <span className="text-sm font-medium">{colorLabels[key].label}</span>
                </button>
              ))}
            </div>

            {/* Active Color Editor */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeColor}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="p-4 rounded-xl bg-secondary/30 border border-border">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <Label className="text-sm font-medium">{colorLabels[activeColor].label}</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {colorLabels[activeColor].description}
                      </p>
                    </div>
                    <button
                      onClick={() => copyColor(colors[activeColor])}
                      className="p-1.5 rounded-md hover:bg-secondary transition-colors"
                      title="Copy color"
                    >
                      <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Native Color Picker */}
                    <div className="relative">
                      <input
                        type="color"
                        value={colors[activeColor]}
                        onChange={(e) => handleColorChange(e.target.value, activeColor)}
                        className="w-14 h-14 rounded-xl cursor-pointer border-2 border-border overflow-hidden"
                        style={{ backgroundColor: colors[activeColor] }}
                      />
                      <div 
                        className="absolute inset-0 rounded-xl pointer-events-none border-2 border-white/20"
                      />
                    </div>

                    {/* HEX Input */}
                    <div className="flex-1">
                      <Label className="text-xs text-muted-foreground mb-1 block">HEX Value</Label>
                      <div className="flex gap-2">
                        <Input
                          value={hexInput}
                          onChange={(e) => handleHexInputChange(e.target.value)}
                          placeholder="#1e3a5f"
                          className={`font-mono text-sm uppercase ${
                            !isValidHex(hexInput) && hexInput.length > 1 
                              ? 'border-destructive focus-visible:ring-destructive' 
                              : ''
                          }`}
                          maxLength={7}
                        />
                      </div>
                      {!isValidHex(hexInput) && hexInput.length > 1 && (
                        <p className="text-xs text-destructive mt-1">
                          Enter a valid HEX color (e.g., #1e3a5f)
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quick Color Suggestions */}
                  <div className="mt-3 pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-2">Quick picks:</p>
                    <div className="flex gap-2 flex-wrap">
                      {[
                        "#1e3a5f", "#0f172a", "#44403c", "#065f46", 
                        "#7c3aed", "#1f2937", "#0e7490", "#831843",
                        "#dc2626", "#ea580c", "#16a34a", "#2563eb",
                      ].map((color) => (
                        <button
                          key={color}
                          onClick={() => handleColorChange(color, activeColor)}
                          className={`w-6 h-6 rounded-md shadow-sm transition-transform hover:scale-110 ${
                            colors[activeColor] === color ? 'ring-2 ring-accent ring-offset-2 ring-offset-background' : ''
                          }`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </TabsContent>
        </Tabs>

        {/* Actions - Only show for custom tab since presets auto-save */}
        <div className="flex items-center justify-between pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={!hasChanges || saving}
            className="text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Reset
          </Button>
          
          {activeTab === "custom" && (
            <Button
              variant={hasChanges ? "accent" : "secondary"}
              onClick={handleSave}
              disabled={saving || !hasChanges}
              className="min-w-[120px]"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : saved ? (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Saved!
                </>
              ) : hasChanges ? (
                "Save Colors"
              ) : (
                "No Changes"
              )}
            </Button>
          )}
          
          {activeTab === "presets" && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Presets auto-save when selected
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
