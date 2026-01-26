import { motion } from 'framer-motion';
import { Shield, Lock, CheckCircle2 } from 'lucide-react';

const badges = [
  { icon: Lock, label: 'SSL Secured', sublabel: '256-bit encryption' },
  { icon: Shield, label: 'GDPR Compliant', sublabel: 'Data protected' },
  { icon: CheckCircle2, label: 'SOC 2 Type II', sublabel: 'Audited security' },
];

export function TrustBadges() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.9 }}
      className="flex flex-wrap justify-center gap-4 md:gap-6 mt-6"
    >
      {badges.map((badge, i) => (
        <motion.div
          key={badge.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1 + i * 0.1 }}
          className="flex items-center gap-2 text-muted-foreground/70 text-xs"
        >
          <badge.icon className="w-4 h-4 text-success" />
          <div>
            <span className="font-medium text-foreground/80">{badge.label}</span>
            <span className="hidden sm:inline text-muted-foreground/60"> · {badge.sublabel}</span>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
