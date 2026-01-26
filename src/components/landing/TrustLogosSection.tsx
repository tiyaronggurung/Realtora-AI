import { motion } from "framer-motion";

// Real brokerage logos as SVG-style representations
const trustedLogos = [
  { 
    name: "Keller Williams", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-[#B5121B] rounded flex items-center justify-center text-white font-bold text-xs">KW</div>
        <span className="hidden md:block text-sm font-semibold">Keller Williams</span>
      </div>
    )
  },
  { 
    name: "RE/MAX", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-b from-[#DC1C2E] to-[#003DA5] flex items-center justify-center">
          <div className="w-6 h-6 bg-white rounded-full" />
        </div>
        <span className="hidden md:block text-sm font-bold text-[#003DA5] dark:text-blue-400">RE/MAX</span>
      </div>
    )
  },
  { 
    name: "Century 21", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-[#B59759] rounded flex items-center justify-center text-black font-bold text-xs">C21</div>
        <span className="hidden md:block text-sm font-semibold">Century 21</span>
      </div>
    )
  },
  { 
    name: "Coldwell Banker", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-[#012169] rounded flex items-center justify-center text-white font-bold text-xs">CB</div>
        <span className="hidden md:block text-sm font-semibold">Coldwell Banker</span>
      </div>
    )
  },
  { 
    name: "eXp Realty", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-black dark:bg-white rounded flex items-center justify-center text-white dark:text-black font-bold text-xs">eXp</div>
        <span className="hidden md:block text-sm font-semibold">eXp Realty</span>
      </div>
    )
  },
  { 
    name: "Compass", 
    logo: (
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-black dark:bg-white rounded-full flex items-center justify-center">
          <div className="w-4 h-4 border-2 border-white dark:border-black rounded-full" />
        </div>
        <span className="hidden md:block text-sm font-semibold">Compass</span>
      </div>
    )
  },
];

export function TrustLogosSection() {
  return (
    <section className="py-12 md:py-16 border-t border-border/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="text-center"
        >
          <p className="text-sm uppercase tracking-[0.15em] text-muted-foreground mb-8 font-medium">
            Agents from top brokerages trust RealTora AI
          </p>
          
          <div className="flex flex-wrap justify-center items-center gap-6 md:gap-10">
            {trustedLogos.map((logo, i) => (
              <motion.div
                key={logo.name}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                whileHover={{ scale: 1.05 }}
                className="text-foreground/60 hover:text-foreground transition-colors duration-300 cursor-pointer"
              >
                {logo.logo}
              </motion.div>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.6 }}
            className="text-xs text-muted-foreground/50 mt-6"
          >
            *Individual agents at these brokerages use RealTora AI. Logos shown for illustration purposes.
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}

