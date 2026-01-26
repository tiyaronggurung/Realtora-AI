import { useState } from "react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock, Check, Loader2, Facebook, Instagram, Video } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface SchedulePostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate?: Date;
  generatedContent?: {
    hook: string;
    script: string;
    caption: string;
    hashtags: string[];
  } | null;
  onSuccess?: () => void;
}

const platforms = [
  { id: "facebook", name: "Facebook", icon: Facebook },
  { id: "instagram", name: "Instagram", icon: Instagram },
  { id: "tiktok", name: "TikTok", icon: Video },
];

export function SchedulePostDialog({ 
  open, 
  onOpenChange, 
  selectedDate, 
  generatedContent,
  onSuccess 
}: SchedulePostDialogProps) {
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(selectedDate);
  const [time, setTime] = useState("12:00");
  const [caption, setCaption] = useState(generatedContent?.caption || "");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["facebook", "instagram"]);
  const [saving, setSaving] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleSchedule = async () => {
    if (!user || !date || !time || !caption || selectedPlatforms.length === 0) {
      toast.error("Please fill in all required fields");
      return;
    }

    const dateStr = format(date, "yyyy-MM-dd");
    const scheduledFor = new Date(`${dateStr}T${time}`);
    
    if (scheduledFor <= new Date()) {
      toast.error("Please select a future date and time");
      return;
    }

    setSaving(true);

    try {
      
      const { error } = await supabase
        .from('scheduled_posts')
        .insert({
          user_id: user.id,
          content: caption,
          caption: caption,
          platforms: selectedPlatforms,
          scheduled_for: scheduledFor.toISOString(),
          status: 'pending',
          hook: generatedContent?.hook,
          script: generatedContent?.script,
        });

      if (error) throw error;

      toast.success("Post scheduled successfully!");
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error("Error scheduling post:", error);
      toast.error("Failed to schedule post");
    } finally {
      setSaving(false);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-accent" />
            Schedule Post
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-4">
          {/* Date and Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "PPP") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(newDate) => {
                      setDate(newDate);
                      setCalendarOpen(false);
                    }}
                    disabled={(date) => date < today}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Time</Label>
              <Input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          {/* Platform Selection */}
          <div className="space-y-2">
            <Label>Post to</Label>
            <div className="flex flex-wrap gap-2">
              {platforms.map((platform) => (
                <button
                  key={platform.id}
                  onClick={() => togglePlatform(platform.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                    selectedPlatforms.includes(platform.id)
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <platform.icon className="w-4 h-4" />
                  <span className="text-sm">{platform.name}</span>
                  {selectedPlatforms.includes(platform.id) && (
                    <Check className="w-4 h-4" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Caption */}
          <div className="space-y-2">
            <Label>Caption</Label>
            <Textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write your post caption..."
              className="min-h-[100px] sm:min-h-[120px] resize-none"
            />
          </div>

          {/* Hashtags Preview */}
          {generatedContent?.hashtags && generatedContent.hashtags.length > 0 && (
            <div className="space-y-2">
              <Label>Hashtags</Label>
              <div className="flex flex-wrap gap-1">
                {generatedContent.hashtags.map((tag, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={handleSchedule} disabled={saving} className="w-full sm:w-auto h-12 sm:h-10">
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              <>
                <Clock className="w-4 h-4 mr-2" />
                Schedule Post
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
