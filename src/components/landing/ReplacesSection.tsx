import { motion } from "framer-motion";

const competitors = [
  { name: "Canva", logo: "C" },
  { name: "ChatGPT", logo: "G" },
  { name: "Buffer", logo: "B" },
  { name: "Later", logo: "L" },
];

export const ReplacesSection = () => {
  return (
    <section className="py-16 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-center"
        >
          <p className="text-sm uppercase tracking-widest text-muted-foreground mb-6">
            One platform replaces
          </p>
          
          <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10">
            {competitors.map((competitor, index) => (
              <motion.div
                key={competitor.name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ 
                  duration: 0.4, 
                  delay: index * 0.1,
                  ease: [0.16, 1, 0.3, 1] 
                }}
                className="relative group"
              >
                {/* Strikethrough line */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ 
                    duration: 0.5, 
                    delay: 0.3 + index * 0.1,
                    ease: [0.16, 1, 0.3, 1] 
                  }}
                  className="absolute inset-0 flex items-center justify-center z-10"
                >
                  <div className="w-full h-0.5 bg-destructive/70 rotate-[-8deg] origin-left" />
                </motion.div>
                
                {/* Competitor badge */}
                <div className="relative px-5 py-3 rounded-xl bg-background border border-border/50 shadow-sm">
                  <div className="flex items-center gap-3 opacity-50 group-hover:opacity-30 transition-opacity">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                      <span className="text-sm font-semibold text-muted-foreground">
                        {competitor.logo}
                      </span>
                    </div>
                    <span className="text-base font-medium text-muted-foreground">
                      {competitor.name}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          
          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 text-lg text-foreground font-medium"
          >
            Everything you need. <span className="text-primary">Nothing you don't.</span>
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
};
