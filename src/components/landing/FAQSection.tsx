import { motion } from "framer-motion";
import { useState } from "react";
import { Plus } from "lucide-react";
import { ContactDialog } from "./ContactDialog";

const faqs = [
  {
    question: "What is RealTora AI?",
    answer: "RealTora AI is an AI-powered social media automation platform built specifically for real estate agents. With one click, you can activate Auto-Pilot mode which creates and schedules content across all your social platforms automatically. The AI understands real estate marketing and generates posts that actually resonate with home buyers and sellers.\n\nUnlike generic social media tools, RealTora learns your brand voice, your market, and your style. It creates content that sounds like you wrote it—professional, authentic, and engaging. Whether you need listing promotions, market updates, or personal branding content, RealTora handles it all while you focus on what you do best: closing deals."
  },
  {
    question: "Who should use RealTora?",
    answer: "RealTora is perfect for new agents who want easy, professional social media marketing without the learning curve. It's also ideal for busy top producers who don't have time to plan and create content every day, as well as agents who are uncomfortable on camera or struggle with what to post.\n\nTeams and brokerages love RealTora because it ensures consistent branding and messaging across all agents. Whether you're posting once a week or multiple times a day, RealTora adapts to your schedule and goals. If you've ever felt overwhelmed by social media or wished you could just focus on selling homes, RealTora was built for you."
  },
  {
    question: "What makes RealTora different from other tools?",
    answer: "RealTora was built from the ground up for real estate, not retrofitted from a generic marketing tool. Key differentiators include our Content Impact Score (0–100) that predicts engagement before you post, neighborhood-aware content ideas based on your farm areas, and auto-triggered posts when listings go live or prices change.\n\nWe're also video-first with AI that generates scripts, slideshows, and even short-form video content. Most importantly, RealTora learns from your performance—it tracks what works and continuously improves its recommendations. Other tools give you templates; RealTora gives you a marketing partner that gets smarter over time."
  },
  {
    question: "How much content can I create?",
    answer: "Unlimited. There are no caps on content generation, no limits on scheduling, and no restrictions on how many platforms you connect. When Auto-Pilot is active, RealTora creates continuously—morning market updates, afternoon listing features, evening engagement posts—all while you're out showing homes or meeting clients.\n\nMost agents find they can maintain a professional social presence with zero daily effort. The AI handles the creative work, the scheduling, and even the optimal timing for each platform. You just approve what you like and let the system do the rest. It's truly set-it-and-forget-it social media marketing."
  },
  {
    question: "Which social platforms are supported?",
    answer: "RealTora currently supports Facebook, Instagram, and TikTok with full auto-posting capabilities. You can connect your business pages and personal profiles, schedule content in advance, and let the AI optimize posting times for maximum engagement on each platform.\n\nYouTube Shorts and LinkedIn are coming soon, and we're constantly expanding based on user feedback. All platforms are included in every plan—we don't charge extra for additional connections. One subscription, all your social media, completely automated."
  },
  {
    question: "How much does RealTora cost?",
    answer: "Pro is $39.99/month or $29.99/month when billed annually (that's 25% savings). This includes unlimited content generation, all templates, all platforms, video creation, auto-posting, market insights, and priority support. There are no add-ons, no hidden fees, and no surprises on your bill.\n\nWe also offer a free Basic plan with 5 AI posts per month so you can try the platform risk-free. When you're ready to upgrade, Pro comes with a 7-day free trial and a 30-day money-back guarantee. We're confident RealTora will transform your marketing, and we want you to feel completely secure in trying it."
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-32 md:py-40 relative bg-muted/30">
      <div className="container mx-auto px-6 md:px-8">
        {/* Header - Alven style */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-20"
        >
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-normal mb-4 tracking-tight">
            Questions & answers
          </h2>
        </motion.div>

        {/* FAQ List - Foldable with plus sign */}
        <div className="max-w-3xl mx-auto space-y-0">
          {faqs.map((faq, i) => (
            <motion.div
              key={faq.question}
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
                <h3 className="text-base sm:text-lg font-medium text-foreground group-hover:text-primary transition-colors pr-4">
                  {faq.question}
                </h3>
                <motion.div
                  animate={{ rotate: openIndex === i ? 45 : 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="flex-shrink-0"
                >
                  <Plus className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </motion.div>
              </button>
              
              <motion.div
                initial={false}
                animate={{
                  height: openIndex === i ? "auto" : 0,
                  opacity: openIndex === i ? 1 : 0,
                }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="pb-6 text-muted-foreground/80 leading-relaxed space-y-4">
                  {faq.answer.split('\n\n').map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>

        {/* Contact */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="text-center mt-16"
        >
          <p className="text-sm text-muted-foreground/50">
            More questions?{" "}
            <ContactDialog>
              <button className="text-foreground hover:text-primary transition-colors font-medium">
                Contact us
              </button>
            </ContactDialog>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
