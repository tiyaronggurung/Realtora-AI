import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Search, HelpCircle, MessageCircle, Mail, Clock, CheckCircle, AlertCircle, BookOpen, Video } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import realtoraLogo from "@/assets/realtora-logo.png";

const popularTopics = [
  { icon: HelpCircle, title: "Account Setup", count: 12 },
  { icon: CheckCircle, title: "Billing & Plans", count: 8 },
  { icon: AlertCircle, title: "Troubleshooting", count: 15 },
  { icon: BookOpen, title: "Getting Started", count: 6 },
];

const faqs = [
  {
    question: "How do I connect my Instagram account?",
    answer: "Navigate to Settings > Integrations, click 'Connect Instagram', and follow the authentication steps. Make sure you have an Instagram Business or Creator account."
  },
  {
    question: "Why isn't my scheduled post publishing?",
    answer: "Check that your social media connection is still active and hasn't expired. Also verify your scheduled time is in the future and the platform's API is operational."
  },
  {
    question: "How do I cancel my subscription?",
    answer: "Go to Settings > Billing > Manage Plan and click 'Cancel Subscription'. Your access will continue until the end of your current billing period."
  },
  {
    question: "Can I download my content for use elsewhere?",
    answer: "Yes! All content you create is yours. You can download captions, scripts, and media from your Content Library or directly after generation."
  },
  {
    question: "How does the AI learn my style?",
    answer: "Our AI Brain learns from your preferences over time - the topics you choose, edits you make, and content performance. The more you use it, the better it understands your brand voice."
  },
  {
    question: "What's the difference between Pro and Agency plans?",
    answer: "Pro is designed for individual agents with advanced features. Agency includes multi-user management, team collaboration, white-label options, and priority support."
  }
];

const contactOptions = [
  {
    icon: MessageCircle,
    title: "Live Chat",
    description: "Chat with our support team in real-time",
    action: "Start Chat",
    available: true
  },
  {
    icon: Mail,
    title: "Email Support",
    description: "Get a response within 24 hours",
    action: "Send Email",
    available: true
  },
  {
    icon: Video,
    title: "Video Call",
    description: "Schedule a screen-share session",
    action: "Book Call",
    available: true
  }
];

export default function HelpCenter() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> Help
              </span>
            </Link>
          </div>
          <Link to="/#footer">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 bg-gradient-to-b from-accent/5 to-background">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            How can we help you?
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Find answers, get support, and make the most of RealTora AI
          </p>
          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search for help articles..." 
              className="pl-12 h-12 text-lg"
            />
          </div>
        </div>
      </section>

      {/* Popular Topics */}
      <section className="py-16 container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground mb-8">Popular Topics</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {popularTopics.map((topic) => (
            <Card key={topic.title} className="hover:shadow-lg transition-shadow cursor-pointer group">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-accent/20 transition-colors">
                  <topic.icon className="w-6 h-6 text-accent" />
                </div>
                <h3 className="font-semibold text-foreground mb-1">{topic.title}</h3>
                <p className="text-sm text-muted-foreground">{topic.count} articles</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 bg-card/30">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-foreground mb-8">Frequently Asked Questions</h2>
          <div className="max-w-3xl mx-auto">
            <Accordion type="single" collapsible className="space-y-4">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="bg-background rounded-lg border px-6">
                  <AccordionTrigger className="text-left font-medium hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Contact Options */}
      <section className="py-16 container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground mb-8 text-center">Still need help?</h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {contactOptions.map((option) => (
            <Card key={option.title} className="hover:shadow-lg transition-shadow">
              <CardHeader className="text-center">
                <div className="w-14 h-14 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                  <option.icon className="w-7 h-7 text-accent" />
                </div>
                <CardTitle className="text-lg">{option.title}</CardTitle>
                <CardDescription>{option.description}</CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button variant="outline" className="w-full">
                  {option.action}
                </Button>
                {option.available && (
                  <p className="text-xs text-accent mt-2 flex items-center justify-center gap-1">
                    <Clock className="w-3 h-3" />
                    Available now
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
