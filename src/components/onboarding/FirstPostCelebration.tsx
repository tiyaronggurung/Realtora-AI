import { motion } from "framer-motion";
import { PartyPopper, ArrowRight, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";

interface FirstPostCelebrationProps {
  isOpen: boolean;
  onClose: () => void;
  scheduledDate?: Date;
}

export function FirstPostCelebration({ isOpen, onClose, scheduledDate }: FirstPostCelebrationProps) {
  const navigate = useNavigate();

  const handleViewCalendar = () => {
    onClose();
    navigate("/dashboard/scheduled");
  };

  const handleContinue = () => {
    onClose();
    navigate("/dashboard");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md border-none bg-transparent shadow-none">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="relative bg-card rounded-3xl p-8 text-center overflow-hidden border border-border/50"
        >
          {/* Background confetti effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-3 h-3 rounded-full"
                style={{
                  background: ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--success))", "#FFD700"][i % 4],
                  left: `${Math.random() * 100}%`,
                  top: `-10%`,
                }}
                animate={{
                  y: ["0%", "1200%"],
                  x: [0, (Math.random() - 0.5) * 100],
                  rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)],
                  opacity: [1, 0],
                }}
                transition={{
                  duration: 2 + Math.random() * 2,
                  delay: Math.random() * 0.5,
                  repeat: Infinity,
                  repeatDelay: Math.random() * 2,
                }}
              />
            ))}
          </div>

          {/* Icon */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", delay: 0.2, duration: 0.6 }}
            className="w-24 h-24 rounded-full bg-gradient-to-br from-primary via-accent to-success mx-auto mb-6 flex items-center justify-center shadow-xl"
          >
            <PartyPopper className="w-12 h-12 text-white" />
          </motion.div>

          {/* Text */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-2xl font-bold text-foreground mb-2 font-display">
              🎉 Your first post is scheduled!
            </h2>
            <p className="text-muted-foreground mb-6">
              RealTora AI will help you stay consistent from here.
              {scheduledDate && (
                <span className="block mt-2 text-sm font-medium text-primary">
                  Going live {scheduledDate.toLocaleDateString()} at{" "}
                  {scheduledDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </p>
          </motion.div>

          {/* Buttons */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="space-y-3"
          >
            <Button 
              onClick={handleViewCalendar}
              className="w-full bg-gradient-primary text-white shadow-glow"
            >
              <Calendar className="w-4 h-4 mr-2" />
              View in Calendar
            </Button>
            <Button 
              variant="ghost" 
              onClick={handleContinue}
              className="w-full"
            >
              Continue to Dashboard
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </motion.div>

          {/* Unlocked features hint */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-xs text-muted-foreground mt-6"
          >
            ✨ You've unlocked: Brain, Templates, Analytics & more!
          </motion.p>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
