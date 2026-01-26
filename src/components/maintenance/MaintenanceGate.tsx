import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface MaintenanceGateProps {
  message?: string;
  autoSignOutSeconds?: number;
}

export function MaintenanceGate({ 
  message = "We sincerely apologize for any inconvenience. We're making important improvements to serve you better.",
  autoSignOutSeconds
}: MaintenanceGateProps) {
  const [countdown, setCountdown] = useState(autoSignOutSeconds || 0);

  // Countdown timer
  useEffect(() => {
    if (!autoSignOutSeconds || countdown <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [autoSignOutSeconds, countdown]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-lg w-full text-center space-y-8"
      >
        {/* Status indicator */}
        <div className="flex items-center justify-center gap-2">
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="w-2.5 h-2.5 rounded-full bg-amber-500"
          />
          <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Maintenance in progress
          </span>
        </div>

        {/* Main heading */}
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-serif font-medium text-foreground tracking-tight">
            We'll be back shortly
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-md mx-auto">
            {message}
          </p>
        </div>

        {/* Auto sign-out countdown */}
        {autoSignOutSeconds && countdown > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-muted-foreground"
          >
            Signing you out in <span className="font-medium text-foreground">{countdown}</span> seconds...
          </motion.div>
        )}

        {/* Divider */}
        <div className="w-16 h-px bg-border mx-auto" />

        {/* Additional info */}
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            Our team is working to improve your experience. 
            This shouldn't take long.
          </p>
          <p className="text-xs opacity-70">
            For urgent matters, reach out at{' '}
            <a 
              href="mailto:support@realtora.ai" 
              className="text-foreground hover:underline underline-offset-4"
            >
              support@realtora.ai
            </a>
          </p>
        </div>

        {/* Logo/Brand */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="pt-8"
        >
          <span className="text-xs font-medium text-muted-foreground/50 uppercase tracking-widest">
            RealTora AI
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
