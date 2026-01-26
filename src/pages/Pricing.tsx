import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, X, Crown, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { PricingSection } from "@/components/landing/PricingSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import realtoraLogo from "@/assets/realtora-logo.png";

const comparisonFeatures = [
  {
    category: "Content Creation",
    features: [
      { name: "AI-generated posts", basic: "5/month", pro: "Unlimited", agency: "Unlimited" },
      { name: "Content templates", basic: "Basic", pro: "All", agency: "All + Custom" },
      { name: "AI caption generation", basic: true, pro: true, agency: true },
      { name: "Hashtag suggestions", basic: true, pro: true, agency: true },
      { name: "Video slideshows", basic: false, pro: true, agency: true },
      { name: "AI video scripts", basic: false, pro: true, agency: true },
    ]
  },
  {
    category: "Publishing & Scheduling",
    features: [
      { name: "Connected platforms", basic: "1", pro: "All", agency: "All" },
      { name: "Post scheduling", basic: false, pro: true, agency: true },
      { name: "Auto-posting", basic: false, pro: true, agency: true },
      { name: "Optimal time suggestions", basic: false, pro: true, agency: true },
      { name: "Content calendar", basic: false, pro: true, agency: true },
      { name: "Bulk scheduling", basic: false, pro: true, agency: true },
    ]
  },
  {
    category: "Analytics & Insights",
    features: [
      { name: "Basic analytics", basic: true, pro: true, agency: true },
      { name: "Advanced analytics", basic: false, pro: true, agency: true },
      { name: "Impact scores", basic: false, pro: true, agency: true },
      { name: "Market reports", basic: false, pro: true, agency: true },
      { name: "Performance tracking", basic: false, pro: true, agency: true },
    ]
  },
  {
    category: "Team & Collaboration",
    features: [
      { name: "Team members", basic: "1", pro: "1", agency: "Up to 10" },
      { name: "Shared media library", basic: false, pro: false, agency: true },
      { name: "Brand guidelines", basic: false, pro: true, agency: true },
      { name: "White-label options", basic: false, pro: false, agency: true },
    ]
  },
  {
    category: "Support & Access",
    features: [
      { name: "Email support", basic: true, pro: true, agency: true },
      { name: "Priority support", basic: false, pro: true, agency: true },
      { name: "Dedicated account manager", basic: false, pro: false, agency: true },
      { name: "API access", basic: false, pro: false, agency: true },
      { name: "Custom integrations", basic: false, pro: false, agency: true },
    ]
  },
];

const renderFeatureValue = (value: boolean | string) => {
  if (typeof value === "boolean") {
    return value ? (
      <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-success/20">
        <Check className="w-4 h-4 text-success" />
      </div>
    ) : (
      <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-muted">
        <X className="w-4 h-4 text-muted-foreground" />
      </div>
    );
  }
  return <span className="text-sm font-medium text-foreground">{value}</span>;
};

export default function Pricing() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const faqs = [
    {
      q: "How does the 7-day free trial work?",
      a: "When you sign up for Pro, you get full access to every feature for 7 days at no cost. We require a payment method upfront to prevent abuse and ensure seamless service continuation, but you won't be charged a single dollar until your trial ends. During this week, you can create unlimited posts, connect all your social platforms, use video generation, and experience everything RealTora has to offer.\n\nIf you decide RealTora isn't the right fit for your business, simply cancel before day 7 and you'll never be billed. There's no catch, no hidden fees, and no awkward phone calls required. We believe in earning your business through results, not through tricky trial terms. Most agents see real value within the first few days, which is why we're confident offering this risk-free trial."
    },
    {
      q: "Can I cancel my subscription at any time?",
      a: "Absolutely. There are no long-term contracts, no cancellation fees, and no hoops to jump through. You can cancel your subscription directly from your account settings in just a few clicks, any time you want. When you cancel, you'll retain full access to all premium features until the end of your current billing period, so you always get what you paid for.\n\nWe don't believe in locking customers in with complicated terms or making cancellation intentionally difficult. If RealTora isn't delivering value for your real estate business, you should be free to leave. That said, we're always here to help if you're facing challenges—sometimes a quick chat with our support team can resolve issues you didn't know had solutions."
    },
    {
      q: "What payment methods do you accept?",
      a: "We accept all major credit cards including Visa, Mastercard, American Express, and Discover. We also support debit cards and PayPal for your convenience. All payments are processed securely through Stripe, the industry-leading payment processor trusted by millions of businesses worldwide, from startups to Fortune 500 companies.\n\nYour payment information is encrypted using bank-level security and never stored on our servers. Stripe handles all sensitive data, which means your financial information is protected by the same infrastructure that powers companies like Amazon, Google, and Shopify. We take your security seriously because we know trust is the foundation of any business relationship."
    },
    {
      q: "Can I switch between plans?",
      a: "Yes, you can upgrade or downgrade your plan at any time with no penalties or waiting periods. When you upgrade from Basic to Pro or from Pro to Agency, you'll get immediate access to all additional features and we'll prorate the cost difference so you only pay for what you use. It's seamless and happens instantly.\n\nWhen you downgrade, the change takes effect at the start of your next billing cycle so you can continue using premium features until then—we never cut you off mid-month. Switching plans is completely self-service and takes just a few clicks in your account settings. Many agents start with Pro and upgrade to Agency as their team grows, and we've made that transition as smooth as possible."
    },
    {
      q: "Do you offer refunds?",
      a: "We offer a 30-day money-back guarantee for all paid plans, no questions asked. If you're not satisfied with RealTora for any reason within your first 30 days as a paying customer, simply contact our support team and we'll issue a full refund. We don't require you to explain why or jump through any hoops—we'll process your refund promptly and professionally.\n\nWe're confident in our product because we've seen it transform how real estate agents approach social media marketing. But we also understand that every business is different, and what works for one agent might not work for another. The 30-day guarantee exists so you can try RealTora with complete peace of mind, knowing your investment is protected."
    },
    {
      q: "What happens to my content if I downgrade or cancel?",
      a: "Your generated content, saved posts, and media library remain fully accessible even if you downgrade to the free plan. We never hold your content hostage or delete your work. However, some premium features like auto-posting, scheduled posts, and advanced analytics will be paused or limited based on your new plan level.\n\nIf you cancel your account entirely, you'll have 30 days to export all your data before your account is deactivated. During this grace period, you can download your content, save your captions, and backup your media library. We believe your content belongs to you, and we never delete it without giving you ample time and clear instructions to save everything you've created."
    },
    {
      q: "Is there a discount for annual billing?",
      a: "Yes, when you choose annual billing you save 25% compared to monthly payments—that's like getting 3 months free every year. For Pro, that's $29.99/month billed annually ($359.88/year) instead of $39.99/month. For Agency, it's $320/month billed annually ($3,840/year) instead of $359.99/month. The savings add up quickly, especially for teams.\n\nAnnual plans are billed as a single payment at the start of each year, and you can switch to annual billing at any time from your account settings. Many agents prefer annual billing because it simplifies their business expenses and locks in the lower rate. If you start monthly and later decide to switch to annual, we'll credit any unused portion of your current month toward your annual plan."
    },
    {
      q: "What kind of support do you offer?",
      a: "All users receive email support with typical response times under 24 hours on business days. Our support team consists of real humans who understand real estate marketing, not generic customer service representatives reading from scripts. Pro subscribers get priority support with faster response times, typically within a few hours, plus access to our comprehensive knowledge base with video tutorials and best practices.\n\nAgency customers receive white-glove treatment including a dedicated account manager for personalized onboarding, quarterly strategy calls to review performance and optimize your approach, and direct phone support during business hours. Your account manager learns your business and becomes a true partner in your social media success. We believe great support is a competitive advantage, and we invest heavily in making sure you never feel stuck or alone."
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-6 md:px-8 py-5 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
            <span className="text-base font-medium text-foreground tracking-tight">
              RealTora
            </span>
          </Link>
          <Link 
            to="/" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      {/* Spacer for fixed header */}
      <div className="h-20" />

      {/* Reuse exact PricingSection from landing page - with reduced top padding */}
      <div className="-mt-20">
        <PricingSection />
      </div>

      {/* Comparison Table */}
      <section className="py-32 md:py-40 border-t border-border/30">
        <div className="container mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-normal mb-4 tracking-tight">
              Compare plans
            </h2>
            <p className="text-muted-foreground/70">See exactly what's included in each plan</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-5xl mx-auto overflow-x-auto"
          >
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left py-4 px-4 font-medium text-foreground">Features</th>
                  <th className="text-center py-4 px-4">
                    <div className="text-sm font-medium uppercase tracking-[0.1em] text-muted-foreground">Basic</div>
                    <div className="text-xs text-muted-foreground/60 mt-1">Free</div>
                  </th>
                  <th className="text-center py-4 px-4 bg-foreground/5 rounded-t-xl">
                    <div className="text-sm font-medium uppercase tracking-[0.1em] text-foreground flex items-center justify-center gap-2">
                      Pro <Crown className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="text-xs text-muted-foreground/60 mt-1">$29.99/mo</div>
                  </th>
                  <th className="text-center py-4 px-4">
                    <div className="text-sm font-medium uppercase tracking-[0.1em] text-muted-foreground">Agency</div>
                    <div className="text-xs text-muted-foreground/60 mt-1">$320/mo</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonFeatures.map((category, catIndex) => (
                  <>
                    <tr key={`cat-${catIndex}`} className="bg-muted/30">
                      <td colSpan={4} className="py-3 px-4 font-medium text-foreground text-sm">
                        {category.category}
                      </td>
                    </tr>
                    {category.features.map((feature, featIndex) => (
                      <tr key={`feat-${catIndex}-${featIndex}`} className="border-b border-border/20 hover:bg-muted/10 transition-colors">
                        <td className="py-3 px-4 text-sm text-muted-foreground">{feature.name}</td>
                        <td className="py-3 px-4 text-center">
                          {renderFeatureValue(feature.basic)}
                        </td>
                        <td className="py-3 px-4 text-center bg-foreground/5">
                          {renderFeatureValue(feature.pro)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {renderFeatureValue(feature.agency)}
                        </td>
                      </tr>
                    ))}
                  </>
                ))}
              </tbody>
            </table>
          </motion.div>
        </div>
      </section>

      {/* Testimonials Section */}
      <TestimonialsSection />

      {/* FAQ Section */}
      <section className="py-32 md:py-40 border-t border-border/30">
        <div className="container mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl md:text-5xl font-normal mb-4 tracking-tight">
              Questions & answers
            </h2>
          </motion.div>

          <div className="max-w-3xl mx-auto space-y-0">
            {faqs.map((faq, i) => (
              <motion.div
                key={faq.q}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="border-b border-border/30"
              >
                <button
                  onClick={() => toggleFaq(i)}
                  className="w-full py-6 flex items-center justify-between text-left group"
                >
                  <h3 className="text-lg font-medium text-foreground group-hover:text-primary transition-colors pr-4">
                    {faq.q}
                  </h3>
                  <motion.div
                    animate={{ rotate: openFaqIndex === i ? 45 : 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="flex-shrink-0"
                  >
                    <Plus className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </motion.div>
                </button>
                
                <motion.div
                  initial={false}
                  animate={{
                    height: openFaqIndex === i ? "auto" : 0,
                    opacity: openFaqIndex === i ? 1 : 0,
                  }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pb-6 text-muted-foreground/80 leading-relaxed space-y-4">
                    {faq.a.split('\n\n').map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-24 md:py-32">
        <div className="container mx-auto px-6 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl mx-auto text-center"
          >
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-normal tracking-tight mb-6">
              Ready to transform your marketing?
            </h2>
            <p className="text-lg text-muted-foreground/70 mb-10">
              Join thousands of agents saving 10+ hours every week.
            </p>
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 bg-foreground text-background px-8 py-4 rounded-full text-base font-medium hover:opacity-90 transition-opacity"
            >
              Start your free trial
              <ArrowRight className="w-4 h-4" />
            </Link>
            <p className="text-sm text-muted-foreground/50 mt-6">
              7-day trial · No credit card required
            </p>
          </motion.div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="py-12 border-t border-border/30">
        <div className="container mx-auto px-6 md:px-8 text-center">
          <p className="text-sm text-muted-foreground/50">
            © {new Date().getFullYear()} RealTora AI
          </p>
          <div className="flex justify-center gap-6 mt-4">
            <Link to="/privacy" className="text-sm text-muted-foreground/50 hover:text-foreground transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="text-sm text-muted-foreground/50 hover:text-foreground transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
