import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Easing } from "framer-motion";
import { 
  ChevronLeft, 
  ChevronRight, 
  X, 
  Type, 
  Zap, 
  Sparkles,
  GripVertical,
  Wand2,
  Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

export interface SceneConfig {
  imageUrl: string;
  caption: string;
  showCaption: boolean;
  useAIMode: boolean; // Per-image AI toggle
  transitionType: string;
  duration: number;
}

interface VideoSceneConfigProps {
  scenes: SceneConfig[];
  onScenesChange: (scenes: SceneConfig[]) => void;
  onGenerateCaptions?: () => Promise<void>;
  isGeneratingCaptions?: boolean;
}

const transitionTypes = [
  { id: "fade", name: "Fade", desc: "Smooth crossfade" },
  { id: "slide", name: "Slide", desc: "Slide transition" },
  { id: "zoom", name: "Zoom", desc: "Zoom in/out" },
  { id: "wipe", name: "Wipe", desc: "Horizontal wipe" },
];

const captionStyles = [
  { id: "shadow", name: "Clean Shadow", desc: "Subtle shadow for easy reading" },
  { id: "lower-third", name: "Lower Third", desc: "Professional broadcast-style" },
  { id: "banner", name: "Banner", desc: "Bold background banner" },
];

export function VideoSceneConfig({ 
  scenes, 
  onScenesChange,
  onGenerateCaptions,
  isGeneratingCaptions = false
}: VideoSceneConfigProps) {
  const [selectedScene, setSelectedScene] = useState<number>(0);
  const [captionStyle, setCaptionStyle] = useState("shadow");

  const updateScene = (index: number, updates: Partial<SceneConfig>) => {
    const newScenes = [...scenes];
    newScenes[index] = { ...newScenes[index], ...updates };
    onScenesChange(newScenes);
  };

  const removeScene = (index: number) => {
    const newScenes = scenes.filter((_, i) => i !== index);
    onScenesChange(newScenes);
    if (selectedScene >= newScenes.length) {
      setSelectedScene(Math.max(0, newScenes.length - 1));
    }
  };

  const moveScene = (from: number, to: number) => {
    if (to < 0 || to >= scenes.length) return;
    const newScenes = [...scenes];
    const [moved] = newScenes.splice(from, 1);
    newScenes.splice(to, 0, moved);
    onScenesChange(newScenes);
    setSelectedScene(to);
  };

  const toggleAllCaptions = (show: boolean) => {
    const newScenes = scenes.map(scene => ({ ...scene, showCaption: show }));
    onScenesChange(newScenes);
  };

  const currentScene = scenes[selectedScene];

  if (scenes.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Type className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>Add photos first to configure scenes</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CALM_EASING }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Configure Scenes</h3>
          <p className="text-sm text-muted-foreground">
            Arrange photos and add captions to highlight features
          </p>
        </div>
        
        {/* Generate Captions Button */}
        {onGenerateCaptions && (
          <Button
            variant="outline"
            size="sm"
            onClick={onGenerateCaptions}
            disabled={isGeneratingCaptions}
            className="gap-2"
          >
            {isGeneratingCaptions ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            AI Captions
          </Button>
        )}
      </div>

      {/* Scene Thumbnails - Horizontal Scroll */}
      <ScrollArea className="w-full">
        <div className="flex gap-2 pb-2">
          {scenes.map((scene, idx) => (
            <motion.div
              key={`scene-${idx}`}
              className={cn(
                "relative shrink-0 w-20 h-20 rounded-lg overflow-hidden cursor-pointer border-2 transition-all group",
                selectedScene === idx
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-transparent hover:border-primary/50"
              )}
              onClick={() => setSelectedScene(idx)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <img 
                src={scene.imageUrl} 
                alt={`Scene ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              
              {/* Scene Number */}
              <div className="absolute top-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                {idx + 1}
              </div>
              
              {/* AI Mode Badge */}
              {scene.useAIMode && (
                <div className="absolute top-1 right-1">
                  <Sparkles className="w-3 h-3 text-primary" />
                </div>
              )}
              
              {/* Caption indicator */}
              {scene.showCaption && scene.caption && (
                <div className="absolute bottom-1 left-1">
                  <Type className="w-3 h-3 text-white drop-shadow" />
                </div>
              )}
              
              {/* Reorder handles on hover */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-center gap-1 py-1">
                <button
                  onClick={(e) => { e.stopPropagation(); moveScene(idx, idx - 1); }}
                  disabled={idx === 0}
                  className="p-0.5 rounded bg-white/20 hover:bg-white/40 disabled:opacity-30"
                >
                  <ChevronLeft className="w-3 h-3 text-white" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); removeScene(idx); }}
                  className="p-0.5 rounded bg-red-500/80 hover:bg-red-500"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); moveScene(idx, idx + 1); }}
                  disabled={idx === scenes.length - 1}
                  className="p-0.5 rounded bg-white/20 hover:bg-white/40 disabled:opacity-30"
                >
                  <ChevronRight className="w-3 h-3 text-white" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      {/* Selected Scene Details */}
      {currentScene && (
        <motion.div
          key={selectedScene}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-4 bg-muted/50 rounded-xl space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">Scene {selectedScene + 1}</span>
            <Badge variant={currentScene.useAIMode ? "default" : "secondary"}>
              {currentScene.useAIMode ? (
                <><Sparkles className="w-3 h-3 mr-1" /> Full AI</>
              ) : (
                <><Zap className="w-3 h-3 mr-1" /> AI Lite</>
              )}
            </Badge>
          </div>

          {/* AI Mode Toggle per scene */}
          <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
            <div className="flex items-center gap-3">
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center",
                currentScene.useAIMode ? "bg-primary/10" : "bg-amber-500/10"
              )}>
                {currentScene.useAIMode ? (
                  <Sparkles className="w-4 h-4 text-primary" />
                ) : (
                  <Zap className="w-4 h-4 text-amber-500" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium">
                  {currentScene.useAIMode ? "Full AI Mode" : "AI Lite Mode"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currentScene.useAIMode 
                    ? "Cinematic motion (uses 1 credit)" 
                    : "Ken Burns effect (free)"}
                </p>
              </div>
            </div>
            <Switch
              checked={currentScene.useAIMode}
              onCheckedChange={(checked) => updateScene(selectedScene, { useAIMode: checked })}
            />
          </div>

          {/* Caption Toggle & Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                Caption
              </Label>
              <Switch
                checked={currentScene.showCaption}
                onCheckedChange={(checked) => updateScene(selectedScene, { showCaption: checked })}
              />
            </div>
            
            <AnimatePresence>
              {currentScene.showCaption && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <Input
                    placeholder="e.g., Custom Chef's Kitchen, Panoramic Ocean Views..."
                    value={currentScene.caption}
                    onChange={(e) => updateScene(selectedScene, { caption: e.target.value })}
                    className="h-10"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Transition Type */}
          <div className="space-y-2">
            <Label>Transition</Label>
            <Select
              value={currentScene.transitionType}
              onValueChange={(value) => updateScene(selectedScene, { transitionType: value })}
            >
              <SelectTrigger className="h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {transitionTypes.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    <div>
                      <span className="font-medium">{t.name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">{t.desc}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Scene Duration */}
          <div className="space-y-2">
            <Label>Duration</Label>
            <div className="flex gap-2">
              {[2, 3, 4, 5].map((d) => (
                <Button
                  key={d}
                  variant={currentScene.duration === d ? "default" : "outline"}
                  size="sm"
                  onClick={() => updateScene(selectedScene, { duration: d })}
                  className="flex-1"
                >
                  {d}s
                </Button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Caption Style Selector */}
      <div className="space-y-2">
        <Label>Caption Style (all scenes)</Label>
        <div className="grid grid-cols-3 gap-2">
          {captionStyles.map((style) => (
            <motion.button
              key={style.id}
              onClick={() => setCaptionStyle(style.id)}
              className={cn(
                "p-2 rounded-lg border text-left transition-all",
                captionStyle === style.id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <p className="text-xs font-medium">{style.name}</p>
              <p className="text-[10px] text-muted-foreground">{style.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => toggleAllCaptions(true)}
          className="flex-1 text-xs"
        >
          Show All Captions
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => toggleAllCaptions(false)}
          className="flex-1 text-xs"
        >
          Hide All Captions
        </Button>
      </div>
    </motion.div>
  );
}

export function createScenesFromImages(images: string[]): SceneConfig[] {
  return images.map((url) => ({
    imageUrl: url,
    caption: "",
    showCaption: false,
    useAIMode: false,
    transitionType: "fade",
    duration: 3,
  }));
}
