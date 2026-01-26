import { motion } from 'framer-motion';
import { Wrench, Clock } from 'lucide-react';

interface MaintenanceBannerProps {
  message?: string;
}

export function MaintenanceBanner({ message = "We are currently under maintenance. Please check back soon!" }: MaintenanceBannerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-0 left-0 right-0 z-[100] bg-gradient-to-r from-warning via-destructive to-warning text-warning-foreground py-4 px-4 shadow-lg"
    >
      <div className="container mx-auto flex items-center justify-center gap-3">
        <motion.div
          animate={{ rotate: [0, 15, -15, 0] }}
          transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        >
          <Wrench className="w-5 h-5" />
        </motion.div>
        <span className="font-semibold text-center">{message}</span>
        <Clock className="w-4 h-4 opacity-75" />
      </div>
    </motion.div>
  );
}
