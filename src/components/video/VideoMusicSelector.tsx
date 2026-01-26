import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Music, Play, Pause, Volume2, VolumeX, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

export interface MusicTrack {
  id: string;
  name: string;
  category: string;
  duration: string;
  mood: string;
  preview?: string; // Audio preview URL
}

interface VideoMusicSelectorProps {
  selected: MusicTrack | null;
  onSelect: (track: MusicTrack | null) => void;
}

// Expanded music categories matching ListingAI
const musicCategories = [
  { id: "all", label: "All" },
  { id: "guitar", label: "Guitar" },
  { id: "country", label: "Country" },
  { id: "folk", label: "Folk" },
  { id: "electronic", label: "Electronic" },
  { id: "jazz", label: "Jazz" },
  { id: "piano", label: "Piano" },
];

// Expanded royalty-free music library (20+ tracks)
const musicTracks: MusicTrack[] = [
  // Guitar
  { id: "guitar-1", name: "Guitar 1", category: "guitar", duration: "2:45", mood: "Warm & Inviting" },
  { id: "guitar-2", name: "Guitar 2", category: "guitar", duration: "3:00", mood: "Acoustic Warmth" },
  { id: "guitar-3", name: "Guitar 3", category: "guitar", duration: "2:30", mood: "Gentle Strums" },
  { id: "guitar-4", name: "Guitar 4", category: "guitar", duration: "2:15", mood: "Melodic Flow" },
  { id: "guitar-5", name: "Guitar 5", category: "guitar", duration: "2:50", mood: "Fingerpick Style" },
  { id: "guitar-6", name: "Guitar 6", category: "guitar", duration: "3:10", mood: "Spanish Flair" },
  
  // Country
  { id: "country-1", name: "Country 1", category: "country", duration: "2:40", mood: "Heartland Feel" },
  { id: "country-2", name: "Country 2", category: "country", duration: "2:55", mood: "Open Roads" },
  { id: "country-3", name: "Country 3", category: "country", duration: "3:05", mood: "Southern Charm" },
  
  // Folk
  { id: "folk-1", name: "Folk 1", category: "folk", duration: "2:35", mood: "Rustic & Organic" },
  
  // Electronic
  { id: "house-1", name: "House 1", category: "electronic", duration: "2:50", mood: "Modern & Upbeat" },
  { id: "house-2", name: "House 2", category: "electronic", duration: "3:00", mood: "Deep Vibes" },
  { id: "house-3", name: "House 3", category: "electronic", duration: "2:45", mood: "Smooth Groove" },
  { id: "pulse-1", name: "Pulse 1", category: "electronic", duration: "2:30", mood: "Energetic" },
  { id: "pulse-2", name: "Pulse 2", category: "electronic", duration: "2:40", mood: "Driving Beat" },
  { id: "techno-1", name: "Techno 1", category: "electronic", duration: "2:55", mood: "Bold & Dynamic" },
  { id: "techno-2", name: "Techno 2", category: "electronic", duration: "3:10", mood: "Industrial Edge" },
  
  // Jazz
  { id: "jazz-1", name: "Jazz 1", category: "jazz", duration: "3:15", mood: "Sophisticated" },
  { id: "jazz-2", name: "Jazz 2", category: "jazz", duration: "2:50", mood: "Smooth & Classy" },
  { id: "jazz-3", name: "Jazz 3", category: "jazz", duration: "3:00", mood: "Late Night Vibes" },
  
  // Piano
  { id: "piano-1", name: "Piano 1", category: "piano", duration: "3:20", mood: "Elegant & Refined" },
  { id: "piano-2", name: "Piano 2", category: "piano", duration: "2:45", mood: "Emotional" },
  { id: "piano-3", name: "Piano 3", category: "piano", duration: "3:00", mood: "Classical Touch" },
];

export function VideoMusicSelector({ selected, onSelect }: VideoMusicSelectorProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [playingTrack, setPlayingTrack] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const filteredTracks = activeCategory === "all" 
    ? musicTracks 
    : musicTracks.filter(t => t.category === activeCategory);

  const handlePlayPause = (trackId: string) => {
    if (playingTrack === trackId) {
      setPlayingTrack(null);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    } else {
      setPlayingTrack(trackId);
      // In production, this would play the actual audio preview
      // For now, we simulate the play state
    }
  };

  const handleSelectTrack = (track: MusicTrack) => {
    if (selected?.id === track.id) {
      onSelect(null); // Deselect
    } else {
      onSelect(track);
    }
  };

  const handleDownloadList = () => {
    // Generate CSV of track metadata
    const headers = ["Name", "Category", "Duration", "Mood"];
    const rows = musicTracks.map(t => [t.name, t.category, t.duration, t.mood]);
    const csv = [headers, ...rows].map(row => row.join(",")).join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "realtora-music-tracks.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-2">
          <Music className="w-4 h-4" />
          Background Music
        </Label>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDownloadList}
          className="text-xs gap-1"
        >
          <Download className="w-3 h-3" />
          Download List
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1">
        {musicCategories.map((cat) => (
          <Button
            key={cat.id}
            variant={activeCategory === cat.id ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveCategory(cat.id)}
            className="text-xs h-7 px-2"
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {/* Track List */}
      <ScrollArea className="h-48 rounded-lg border border-border">
        <div className="p-2 space-y-1">
          {/* No Music Option */}
          <motion.button
            onClick={() => onSelect(null)}
            className={cn(
              "w-full p-3 rounded-lg flex items-center gap-3 transition-all text-left",
              !selected
                ? "bg-primary/10 border border-primary"
                : "hover:bg-muted/50 border border-transparent"
            )}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
              <VolumeX className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">No Music</p>
              <p className="text-xs text-muted-foreground">Silent video</p>
            </div>
            {!selected && (
              <Badge variant="secondary" className="text-xs">Selected</Badge>
            )}
          </motion.button>

          {/* Music Tracks */}
          <AnimatePresence mode="popLayout">
            {filteredTracks.map((track, idx) => (
              <motion.button
                key={track.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ delay: idx * 0.02 }}
                onClick={() => handleSelectTrack(track)}
                className={cn(
                  "w-full p-3 rounded-lg flex items-center gap-3 transition-all text-left",
                  selected?.id === track.id
                    ? "bg-primary/10 border border-primary"
                    : "hover:bg-muted/50 border border-transparent"
                )}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
              >
                {/* Play/Pause Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayPause(track.id);
                  }}
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                    playingTrack === track.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted hover:bg-muted/80"
                  )}
                >
                  {playingTrack === track.id ? (
                    <Pause className="w-3 h-3" />
                  ) : (
                    <Play className="w-3 h-3 ml-0.5" />
                  )}
                </button>

                {/* Track Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{track.name}</p>
                  <p className="text-xs text-muted-foreground capitalize truncate">
                    {track.category} • {track.mood}
                  </p>
                </div>

                {/* Duration */}
                <span className="text-xs text-muted-foreground">{track.duration}</span>

                {/* Selected Badge */}
                {selected?.id === track.id && (
                  <Badge variant="secondary" className="text-xs">Selected</Badge>
                )}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      </ScrollArea>

      {/* Footer Note */}
      <p className="text-xs text-muted-foreground text-center">
        All tracks are royalty-free and we're always growing our library
      </p>
    </div>
  );
}
