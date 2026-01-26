import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Check, ArrowRight } from "lucide-react";
import { useState } from "react";

const plans = [
  {
    name: "Basic",
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: "For getting started",
    features: [
      "5 AI posts per month",
      "Basic templates",
      "1 social platform",
      "Community support",
    ],
    cta: "Start free",
    popular: false,
  },
  {
    name: "Pro",
    monthlyPrice: 39.99,
    yearlyPrice: 29.99,
    description: "For growing agents",
    features: [
      "Unlimited posts",
      "All templates",
      "All platforms",
      "Video generation",
      "Auto-posting",
      "Market insights",
      "Priority support",
    ],
    cta: "Start 7-day trial",
    popular: true,
  },
  {
    name: "Agency",
    monthlyPrice: 359.99,
    yearlyPrice: 320,
    description: "For teams",
    features: [
      "Everything in Pro",
      "Up to 10 team members",
      "Shared media library",
      "White-label reports",
      "API access",
      "Dedicated manager",
    ],
    cta: "Contact sales",
    popular: false,
  },
];

export function PricingSection() {
  const [isYearly, setIsYearly] = useState(true);

  return (
    <section id="pricing" className="py-40 md:py-56 relative">
      <div className="container mx-auto px-6 md:px-8">
        {/* Header - Alven style minimal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-20"
        >
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-normal mb-6 tracking-tight">
            Simple, transparent pricing
          </h2>
          <p className="text-lg text-muted-foreground/70 max-w-md mx-auto mb-12">
            Start free. Upgrade when you're ready.
          </p>

          {/* Minimal Toggle - Alven style */}
          <div className="inline-flex items-center gap-1 p-1 bg-muted/50 rounded-full">
            <button
              onClick={() => setIsYearly(false)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                !isYearly 
                  ? "bg-foreground text-background" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 ${
                isYearly 
                  ? "bg-foreground text-background" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Yearly
              <span className={`text-xs px-2 py-0.5 rounded-full transition-all duration-300 ${
                isYearly ? "bg-success text-white" : "bg-success/20 text-success"
              }`}>
                -25%
              </span>
            </button>
          </div>
        </motion.div>

        {/* Cards - Alven style clean boxes */}
        <div className="grid md:grid-cols-3 gap-4 md:gap-6 max-w-5xl mx-auto">
          {plans.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <motion.div
                className={`h-full rounded-2xl p-8 transition-all duration-500 ${
                  plan.popular 
                    ? "bg-foreground text-background" 
                    : "bg-card border border-border/50 hover:border-border"
                }`}
                whileHover={{ y: -8, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
              >
                {/* Popular label */}
                {plan.popular && (
                  <div className="absolute -top-3 left-6">
                    <span className="text-[10px] uppercase tracking-[0.15em] bg-primary text-primary-foreground px-3 py-1 rounded-full font-medium">
                      Most popular
                    </span>
                  </div>
                )}

                {/* Plan name & price */}
                <div className="mb-8">
                  <h3 className={`text-sm font-medium uppercase tracking-[0.1em] mb-4 ${
                    plan.popular ? "text-background/60" : "text-muted-foreground"
                  }`}>
                    {plan.name}
                  </h3>
                  
                  <div className="flex items-baseline gap-1 mb-2">
                    <span className={`text-5xl md:text-6xl font-light tracking-tight ${
                      plan.popular ? "text-background" : "text-foreground"
                    }`}>
                      ${isYearly ? plan.yearlyPrice : plan.monthlyPrice}
                    </span>
                    <span className={`text-sm ${
                      plan.popular ? "text-background/50" : "text-muted-foreground/60"
                    }`}>
                      /mo
                    </span>
                  </div>
                  
                  {isYearly && plan.yearlyPrice > 0 && (
                    <p className={`text-xs ${
                      plan.popular ? "text-background/40" : "text-muted-foreground/50"
                    }`}>
                      Billed annually
                    </p>
                  )}
                </div>

                {/* CTA */}
                <Link to={plan.name === "Agency" ? "/contact" : "/signup"} className="block mb-8">
                  <motion.button
                    className={`w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300 group ${
                      plan.popular 
                        ? "bg-background text-foreground hover:bg-primary hover:text-primary-foreground" 
                        : "bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {plan.cta}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                  </motion.button>
                </Link>

                {/* Features */}
                <div className="space-y-3">
                  {plan.features.map((feature, j) => (
                    <motion.div 
                      key={j} 
                      className="flex items-start gap-3"
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 + j * 0.05 }}
                    >
                      <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        plan.popular ? "text-background/60" : "text-primary"
                      }`} />
                      <span className={`text-sm ${
                        plan.popular ? "text-background/80" : "text-muted-foreground"
                      }`}>
                        {feature}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Footer note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="text-center mt-16"
        >
          <p className="text-sm text-muted-foreground/50">
            7-day free trial on Pro · Card required · Cancel anytime
          </p>
        </motion.div>
      </div>
    </section>
  );
}