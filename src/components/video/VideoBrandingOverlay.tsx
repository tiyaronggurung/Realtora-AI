import { motion } from "framer-motion";

interface VideoBrandingOverlayProps {
  logoUrl?: string | null;
  agentName?: string | null;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export function VideoBrandingOverlay({ 
  logoUrl, 
  agentName,
  position = "bottom-right" 
}: VideoBrandingOverlayProps) {
  const positionClasses = {
    "top-left": "top-4 left-4",
    "top-right": "top-4 right-4",
    "bottom-left": "bottom-16 left-4",
    "bottom-right": "bottom-16 right-4",
  };

  if (!logoUrl && !agentName) return null;

  return (
    <motion.div
      className={`absolute ${positionClasses[position]} z-10`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.3, duration: 0.4 }}
    >
      <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2">
        {logoUrl && (
          <img 
            src={logoUrl} 
            alt="Logo" 
            className="w-8 h-8 rounded object-contain"
          />
        )}
        {agentName && (
          <span className="text-white text-sm font-medium max-w-32 truncate">
            {agentName}
          </span>
        )}
      </div>
    </motion.div>
  );
}
