import { motion } from "framer-motion";

const publications = [
  {
    name: "Inman",
    logo: (
      <svg viewBox="0 0 120 40" className="h-8 w-auto">
        <text x="10" y="28" fontSize="24" fontWeight="bold" fill="currentColor" fontFamily="Georgia, serif">
          INMAN
        </text>
      </svg>
    ),
  },
  {
    name: "RealTrends",
    logo: (
      <svg viewBox="0 0 140 40" className="h-8 w-auto">
        <text x="5" y="26" fontSize="18" fontWeight="600" fill="currentColor" fontFamily="system-ui">
          RealTrends
        </text>
        <rect x="100" y="10" width="30" height="20" rx="2" fill="currentColor" opacity="0.2" />
        <text x="107" y="24" fontSize="10" fill="currentColor">500</text>
      </svg>
    ),
  },
  {
    name: "HousingWire",
    logo: (
      <svg viewBox="0 0 150 40" className="h-8 w-auto">
        <path d="M5 20 L15 10 L25 20 L25 30 L5 30 Z" fill="currentColor" opacity="0.8" />
        <text x="30" y="26" fontSize="16" fontWeight="600" fill="currentColor" fontFamily="system-ui">
          HousingWire
        </text>
      </svg>
    ),
  },
  {
    name: "Forbes",
    logo: (
      <svg viewBox="0 0 100 40" className="h-8 w-auto">
        <text x="10" y="28" fontSize="22" fontWeight="bold" fill="currentColor" fontFamily="Georgia, serif" fontStyle="italic">
          Forbes
        </text>
      </svg>
    ),
  },
  {
    name: "TechCrunch",
    logo: (
      <svg viewBox="0 0 140 40" className="h-8 w-auto">
        <text x="5" y="26" fontSize="18" fontWeight="bold" fill="currentColor" fontFamily="system-ui">
          TechCrunch
        </text>
      </svg>
    ),
  },
  {
    name: "NAR",
    logo: (
      <svg viewBox="0 0 120 40" className="h-8 w-auto">
        <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="14" y="25" fontSize="12" fontWeight="bold" fill="currentColor">R</text>
        <text x="40" y="26" fontSize="14" fontWeight="600" fill="currentColor" fontFamily="system-ui">
          NAR
        </text>
      </svg>
    ),
  },
];

export function PressLogos() {
  return (
    <section className="py-10 border-y border-border/30 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="text-center mb-6"
        >
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-[0.2em]">
            As Seen In
          </p>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-8 md:gap-12">
          {publications.map((pub, index) => (
            <motion.div
              key={pub.name}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="text-muted-foreground/60 hover:text-foreground transition-colors duration-300 cursor-pointer"
              title={pub.name}
            >
              {pub.logo}
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="text-center text-xs text-muted-foreground/50 mt-6"
        >
          Featured in leading real estate & technology publications
        </motion.p>
      </div>
    </section>
  );
}
