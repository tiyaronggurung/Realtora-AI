import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Shield, Lock, Eye, Database, Share2, Bell, Trash2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

const PrivacyPolicy = () => {
  const lastUpdated = "January 20, 2025";

  const sections = [
    {
      icon: Database,
      title: "Information We Collect",
      content: [
        {
          subtitle: "Account Information",
          text: "When you create an account, we collect your name, email address, and profile information. If you sign up using Google, we receive basic profile information from your Google account."
        },
        {
          subtitle: "Social Media Data",
          text: "When you connect your Facebook, Instagram, TikTok, or YouTube accounts, we access tokens necessary to post content on your behalf. We do not store your social media passwords."
        },
        {
          subtitle: "Content & Media",
          text: "We store the content you create, including images, videos, captions, and scheduled posts. Property photos and real estate content you upload are stored securely."
        },
        {
          subtitle: "Usage Data",
          text: "We collect information about how you use Realtora AI, including features accessed, content generated, and posting activity to improve our services."
        }
      ]
    },
    {
      icon: Eye,
      title: "How We Use Your Information",
      content: [
        {
          subtitle: "Content Creation & Posting",
          text: "We use your profile information and preferences to generate personalized real estate content and post to your connected social media accounts."
        },
        {
          subtitle: "Service Improvement",
          text: "We analyze usage patterns to improve AI content generation, add new features, and enhance the user experience."
        },
        {
          subtitle: "Communication",
          text: "We may send you service updates, feature announcements, and tips to help you grow your real estate business through social media."
        },
        {
          subtitle: "Analytics & Insights",
          text: "We provide you with analytics about your content performance to help you understand what works best for your audience."
        }
      ]
    },
    {
      icon: Share2,
      title: "Information Sharing",
      content: [
        {
          subtitle: "Social Media Platforms",
          text: "We share your content with Facebook, Instagram, TikTok, and YouTube only when you explicitly choose to post. We act on your behalf with your authorization."
        },
        {
          subtitle: "Service Providers",
          text: "We work with trusted third-party services for hosting, analytics, and AI processing. These providers are bound by confidentiality agreements."
        },
        {
          subtitle: "Legal Requirements",
          text: "We may disclose information if required by law, court order, or to protect the rights and safety of Realtora AI, our users, or others."
        },
        {
          subtitle: "No Selling of Data",
          text: "We do not sell, rent, or trade your personal information to third parties for their marketing purposes."
        }
      ]
    },
    {
      icon: Lock,
      title: "Data Security",
      content: [
        {
          subtitle: "Encryption",
          text: "All data is encrypted in transit using TLS/SSL and at rest using industry-standard encryption. Your social media tokens are stored securely."
        },
        {
          subtitle: "Access Controls",
          text: "We implement strict access controls and authentication measures. Only authorized personnel can access user data for support purposes."
        },
        {
          subtitle: "Regular Audits",
          text: "We conduct regular security assessments and maintain compliance with industry best practices for data protection."
        }
      ]
    },
    {
      icon: Bell,
      title: "Your Rights & Choices",
      content: [
        {
          subtitle: "Access & Portability",
          text: "You can access and export your data at any time through your account settings. We provide your data in a portable format upon request."
        },
        {
          subtitle: "Correction",
          text: "You can update or correct your personal information through your profile settings or by contacting our support team."
        },
        {
          subtitle: "Deletion",
          text: "You can request deletion of your account and associated data. We will remove your information within 30 days, except where retention is required by law."
        },
        {
          subtitle: "Opt-Out",
          text: "You can disconnect social media accounts, disable notifications, and opt-out of non-essential communications at any time."
        }
      ]
    },
    {
      icon: Trash2,
      title: "Data Retention",
      content: [
        {
          subtitle: "Active Accounts",
          text: "We retain your data while your account is active and as needed to provide you with our services."
        },
        {
          subtitle: "Deleted Accounts",
          text: "When you delete your account, we remove your personal data within 30 days. Some information may be retained in backups for up to 90 days."
        },
        {
          subtitle: "Legal Obligations",
          text: "We may retain certain information longer if required for legal, tax, or regulatory compliance purposes."
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <img 
              src="/assets/realtora-logo.png" 
              alt="Realtora AI" 
              className="w-8 h-8 rounded-lg"
            />
            <span className="font-semibold text-foreground">Realtora AI</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center mb-6"
          >
            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
              <Shield className="w-12 h-12 text-primary" />
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-foreground mb-4"
          >
            Privacy Policy
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            Your privacy matters to us. This policy explains how Realtora AI collects, 
            uses, and protects your information.
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-sm text-muted-foreground mt-4"
          >
            Last updated: {lastUpdated}
          </motion.p>
        </div>
      </section>

      {/* Content */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Introduction */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12 p-6 rounded-2xl bg-card border border-border"
          >
            <p className="text-muted-foreground leading-relaxed">
              Realtora AI ("we," "our," or "us") is committed to protecting your privacy. 
              This Privacy Policy describes how we collect, use, and share information when 
              you use our real estate social media automation platform, including our website, 
              mobile applications, and related services (collectively, the "Services").
            </p>
            <p className="text-muted-foreground leading-relaxed mt-4">
              By using Realtora AI, you agree to the collection and use of information in 
              accordance with this policy. If you do not agree with our policies, please do 
              not use our Services.
            </p>
          </motion.div>

          {/* Sections */}
          <div className="space-y-8">
            {sections.map((section, index) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="p-6 rounded-2xl bg-card border border-border"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-xl bg-primary/10">
                    <section.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h2 className="text-xl font-semibold text-foreground">{section.title}</h2>
                </div>
                <div className="space-y-4">
                  {section.content.map((item, i) => (
                    <div key={i}>
                      <h3 className="font-medium text-foreground mb-1">{item.subtitle}</h3>
                      <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Cookies Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-8 p-6 rounded-2xl bg-card border border-border"
          >
            <h2 className="text-xl font-semibold text-foreground mb-4">Cookies & Tracking</h2>
            <p className="text-muted-foreground text-sm leading-relaxed mb-4">
              We use cookies and similar tracking technologies to enhance your experience, 
              analyze usage patterns, and improve our Services. You can control cookie 
              preferences through your browser settings.
            </p>
            <ul className="list-disc list-inside text-muted-foreground text-sm space-y-2">
              <li><strong>Essential Cookies:</strong> Required for the platform to function properly</li>
              <li><strong>Analytics Cookies:</strong> Help us understand how users interact with our Services</li>
              <li><strong>Preference Cookies:</strong> Remember your settings and preferences</li>
            </ul>
          </motion.div>

          {/* Children's Privacy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-8 p-6 rounded-2xl bg-card border border-border"
          >
            <h2 className="text-xl font-semibold text-foreground mb-4">Children's Privacy</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Realtora AI is designed for real estate professionals and is not intended for 
              use by children under 18. We do not knowingly collect personal information from 
              children. If you believe a child has provided us with personal information, 
              please contact us immediately.
            </p>
          </motion.div>

          {/* Updates */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9 }}
            className="mt-8 p-6 rounded-2xl bg-card border border-border"
          >
            <h2 className="text-xl font-semibold text-foreground mb-4">Policy Updates</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you of any 
              significant changes by posting the new policy on this page and updating the 
              "Last updated" date. We encourage you to review this policy periodically.
            </p>
          </motion.div>

          {/* Contact */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="mt-8 p-6 rounded-2xl bg-primary/5 border border-primary/20"
          >
            <div className="flex items-center gap-3 mb-4">
              <Mail className="w-5 h-5 text-primary" />
              <h2 className="text-xl font-semibold text-foreground">Contact Us</h2>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed mb-4">
              If you have any questions about this Privacy Policy or our data practices, 
              please contact us:
            </p>
            <div className="text-sm text-foreground">
              <p><strong>Email:</strong> privacy@realtoraai.com</p>
              <p><strong>Website:</strong> https://realtoraai.com</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Realtora AI. All rights reserved.</p>
          <div className="flex justify-center gap-4 mt-2">
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicy;
