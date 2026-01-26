import { motion } from 'framer-motion';

export function DeviceMockup() {
  return (
    <section className="py-20 md:py-28 bg-gradient-to-b from-background via-secondary/30 to-background overflow-hidden">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className="text-primary font-semibold text-sm uppercase tracking-wider">
            Works Everywhere
          </span>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mt-2 mb-4">
            Create Content on{" "}
            <span className="text-gradient-accent">Any Device</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Whether you're at your desk or showing a property, RealTora AI works seamlessly across all your devices.
          </p>
        </motion.div>

        {/* Device Mockups */}
        <div className="relative max-w-5xl mx-auto">
          {/* Desktop */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative z-10"
          >
            <div className="bg-card rounded-xl border border-border shadow-2xl overflow-hidden">
              {/* Browser Chrome */}
              <div className="bg-secondary/50 px-4 py-3 flex items-center gap-2 border-b border-border">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-destructive/60" />
                  <div className="w-3 h-3 rounded-full bg-warning/60" />
                  <div className="w-3 h-3 rounded-full bg-success/60" />
                </div>
                <div className="flex-1 mx-4">
                  <div className="bg-background/50 rounded-md px-3 py-1 text-xs text-muted-foreground text-center">
                    app.realtora.ai/dashboard
                  </div>
                </div>
              </div>
              {/* Screen Content */}
              <div className="aspect-[16/9] bg-gradient-to-br from-primary/5 to-accent/5 p-6">
                <img 
                  src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&h=675&fit=crop"
                  alt="RealTora AI Dashboard"
                  className="w-full h-full object-cover rounded-lg shadow-lg"
                />
              </div>
            </div>
          </motion.div>

          {/* Tablet - positioned to overlap */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="absolute -left-8 md:-left-16 bottom-0 w-48 md:w-64 z-20"
          >
            <div className="bg-card rounded-2xl border-4 border-foreground/10 shadow-2xl overflow-hidden">
              <div className="aspect-[3/4] bg-gradient-to-br from-accent/10 to-primary/10 p-2">
                <img 
                  src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=533&fit=crop"
                  alt="RealTora AI on Tablet"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </motion.div>

          {/* Phone - positioned to overlap */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="absolute -right-4 md:-right-8 bottom-8 w-28 md:w-36 z-30"
          >
            <div className="bg-card rounded-3xl border-4 border-foreground/10 shadow-2xl overflow-hidden">
              {/* Phone notch */}
              <div className="bg-foreground/10 h-6 flex items-center justify-center">
                <div className="w-16 h-4 bg-foreground/20 rounded-full" />
              </div>
              <div className="aspect-[9/16] bg-gradient-to-br from-primary/10 to-accent/10 p-1">
                <img 
                  src="https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=300&h=533&fit=crop"
                  alt="RealTora AI on Mobile"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Platform badges */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="flex justify-center gap-6 mt-12 text-muted-foreground text-sm"
        >
          <span className="flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
            </svg>
            iOS App
          </span>
          <span className="flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.523 15.341c-.5 0-.908.406-.908.909s.408.908.908.908.909-.405.909-.908-.409-.909-.909-.909m-11.046 0c-.5 0-.908.406-.908.909s.408.908.908.908.909-.405.909-.908-.409-.909-.909-.909m11.4-6.035l1.986-3.44a.413.413 0 00-.151-.563.413.413 0 00-.563.151l-2.011 3.483a12.328 12.328 0 00-5.138-1.104 12.33 12.33 0 00-5.139 1.104L4.85 5.454a.413.413 0 00-.564-.151.413.413 0 00-.15.563l1.985 3.44C2.927 11.3.677 14.665.677 18.472h22.647c0-3.807-2.25-7.172-5.447-9.166"/>
            </svg>
            Android App
          </span>
          <span className="flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
            </svg>
            Web App
          </span>
        </motion.div>
      </div>
    </section>
  );
}
