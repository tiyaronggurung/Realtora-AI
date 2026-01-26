import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const RATING_STORAGE_KEY = "realtora_last_rating_prompt";
const RATING_INTERVAL_DAYS = 30; // Show rating prompt every 30 days

interface RatingDialogProps {
  onRatingSubmit?: (rating: number) => void;
  forceOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function RatingDialog({ onRatingSubmit, forceOpen, onOpenChange }: RatingDialogProps) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Handle forceOpen prop
  useEffect(() => {
    if (forceOpen !== undefined) {
      setOpen(forceOpen);
    }
  }, [forceOpen]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    onOpenChange?.(newOpen);
  };

  useEffect(() => {
    const checkShouldShowRating = () => {
      const lastPrompt = localStorage.getItem(RATING_STORAGE_KEY);
      
      if (!lastPrompt) {
        // First time - wait 7 days before first prompt
        const firstVisit = localStorage.getItem("realtora_first_visit");
        if (!firstVisit) {
          localStorage.setItem("realtora_first_visit", Date.now().toString());
          return;
        }
        
        const daysSinceFirstVisit = (Date.now() - parseInt(firstVisit)) / (1000 * 60 * 60 * 24);
        if (daysSinceFirstVisit >= 7) {
          // Show after 7 days of first use
          setTimeout(() => setOpen(true), 3000); // Delay 3 seconds after page load
        }
        return;
      }

      const lastPromptDate = parseInt(lastPrompt);
      const daysSinceLastPrompt = (Date.now() - lastPromptDate) / (1000 * 60 * 60 * 24);
      
      if (daysSinceLastPrompt >= RATING_INTERVAL_DAYS) {
        setTimeout(() => setOpen(true), 3000);
      }
    };

    checkShouldShowRating();
  }, []);

  const handleSubmit = async () => {
    if (rating === 0 || !user) return;
    
    setSaving(true);
    
    try {
      // Save rating to database
      const { error } = await supabase.from("app_ratings").insert({
        user_id: user.id,
        rating,
      });

      if (error) {
        console.error("Error saving rating:", error);
        toast({
          title: "Error",
          description: "Failed to save your rating. Please try again.",
          variant: "destructive",
        });
        setSaving(false);
        return;
      }

      // Save the rating timestamp to localStorage
      localStorage.setItem(RATING_STORAGE_KEY, Date.now().toString());
      
      // Call the callback if provided
      onRatingSubmit?.(rating);
      
      setSubmitted(true);
      
      setTimeout(() => {
        setOpen(false);
        toast({
          title: "Thank you for your feedback!",
          description: "Your rating helps us improve Realtora.",
        });
        // Reset for next time
        setTimeout(() => {
          setSubmitted(false);
          setRating(0);
          setSaving(false);
        }, 500);
      }, 1500);
    } catch (err) {
      console.error("Error submitting rating:", err);
      setSaving(false);
    }
  };

  const handleDismiss = () => {
    // Save timestamp so we don't ask again for the interval period
    localStorage.setItem(RATING_STORAGE_KEY, Date.now().toString());
    setOpen(false);
  };

  const handleRemindLater = () => {
    // Set a shorter reminder (7 days instead of 30)
    const reminderDate = Date.now() - ((RATING_INTERVAL_DAYS - 7) * 24 * 60 * 60 * 1000);
    localStorage.setItem(RATING_STORAGE_KEY, reminderDate.toString());
    setOpen(false);
  };

  const getRatingLabel = (value: number) => {
    switch (value) {
      case 1: return "Poor";
      case 2: return "Fair";
      case 3: return "Good";
      case 4: return "Very Good";
      case 5: return "Excellent";
      default: return "Tap to rate";
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <button
          onClick={handleDismiss}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </button>
        
        <DialogHeader className="text-center">
          <DialogTitle className="text-xl">
            {submitted ? "Thank You! 🎉" : "Enjoying Realtora?"}
          </DialogTitle>
          <DialogDescription className="text-center">
            {submitted 
              ? "We appreciate your feedback!"
              : "We'd love to hear your feedback. How would you rate your experience?"
            }
          </DialogDescription>
        </DialogHeader>

        {!submitted && (
          <div className="flex flex-col items-center gap-4 py-4">
            {/* Star Rating */}
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="p-1 transition-transform hover:scale-110 focus:outline-none"
                >
                  <Star
                    className={cn(
                      "w-10 h-10 transition-colors",
                      (hoveredRating || rating) >= star
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground/30"
                    )}
                  />
                </button>
              ))}
            </div>
            
            {/* Rating Label */}
            <p className="text-sm text-muted-foreground h-5">
              {getRatingLabel(hoveredRating || rating)}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 w-full mt-2">
              <Button 
                onClick={handleSubmit} 
                disabled={rating === 0 || saving}
                className="w-full"
              >
                {saving ? "Submitting..." : "Submit Rating"}
              </Button>
              <Button 
                variant="ghost" 
                onClick={handleRemindLater}
                className="w-full text-muted-foreground"
                disabled={saving}
              >
                Remind me later
              </Button>
            </div>
          </div>
        )}

        {submitted && (
          <div className="flex justify-center py-6">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={cn(
                    "w-8 h-8 transition-all",
                    star <= rating
                      ? "fill-yellow-400 text-yellow-400 animate-pulse"
                      : "text-muted-foreground/30"
                  )}
                />
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
