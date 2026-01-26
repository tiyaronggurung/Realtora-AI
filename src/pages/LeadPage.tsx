import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Mail, Phone, MessageSquare, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useVideoLeads, LeadPage as LeadPageType } from "@/hooks/use-video-leads";

export default function LeadPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getLeadPageBySlug, submitLead, logLeadEvent } = useVideoLeads();
  
  const [leadPage, setLeadPage] = useState<(LeadPageType & { user_id: string }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [notFound, setNotFound] = useState(false);
  
  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchPage = async () => {
      if (!slug) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      const page = await getLeadPageBySlug(slug);
      if (page) {
        setLeadPage(page);
        // Log page view
        logLeadEvent("lead_page_view", { slug, page_id: page.id });
      } else {
        setNotFound(true);
      }
      setIsLoading(false);
    };

    fetchPage();
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!leadPage || (!email && !phone)) return;

    setIsSubmitting(true);

    const success = await submitLead(
      leadPage.id,
      leadPage.user_id,
      { name, email, phone, message, source: "landing_page" }
    );

    if (success) {
      logLeadEvent("lead_submit", { 
        slug, 
        page_id: leadPage.id,
        has_email: !!email,
        has_phone: !!phone,
      });
      setIsSubmitted(true);
    }

    setIsSubmitting(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound || !leadPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-8 pb-6 text-center">
            <h1 className="text-2xl font-bold text-foreground mb-2">Page Not Found</h1>
            <p className="text-muted-foreground">This lead page doesn't exist or has been deactivated.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <Card className="max-w-md w-full">
            <CardContent className="pt-8 pb-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-foreground">Thank You!</h1>
              <p className="text-muted-foreground">
                {leadPage.agent_name || "The agent"} will be in touch with you shortly.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/50 py-12 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-lg mx-auto space-y-6"
      >
        {/* Agent Card */}
        <Card className="overflow-hidden border-border/50 bg-card/80 backdrop-blur-sm">
          <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-6">
            <div className="flex items-center gap-4">
              {leadPage.headshot_url ? (
                <img
                  src={leadPage.headshot_url}
                  alt={leadPage.agent_name || "Agent"}
                  className="w-20 h-20 rounded-full object-cover border-4 border-background shadow-lg"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center border-4 border-background">
                  <User className="w-10 h-10 text-primary" />
                </div>
              )}
              
              <div className="flex-1">
                <h1 className="text-xl font-bold text-foreground">
                  {leadPage.agent_name || "Real Estate Agent"}
                </h1>
                {leadPage.agent_title && (
                  <p className="text-sm text-muted-foreground">{leadPage.agent_title}</p>
                )}
                {leadPage.brokerage && (
                  <p className="text-sm text-muted-foreground">{leadPage.brokerage}</p>
                )}
              </div>
            </div>
          </div>

          {/* Contact Info */}
          {(leadPage.agent_phone || leadPage.agent_email) && (
            <div className="px-6 py-4 border-t border-border/50 flex flex-wrap gap-4">
              {leadPage.agent_phone && (
                <a
                  href={`tel:${leadPage.agent_phone}`}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  onClick={() => logLeadEvent("lead_click", { type: "phone", slug })}
                >
                  <Phone className="w-4 h-4" />
                  {leadPage.agent_phone}
                </a>
              )}
              {leadPage.agent_email && (
                <a
                  href={`mailto:${leadPage.agent_email}`}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                  onClick={() => logLeadEvent("lead_click", { type: "email", slug })}
                >
                  <Mail className="w-4 h-4" />
                  {leadPage.agent_email}
                </a>
              )}
            </div>
          )}
        </Card>

        {/* Lead Capture Form */}
        <Card className="border-border/50 bg-card/80 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="text-center mb-6">
              <h2 className="text-lg font-semibold text-foreground">
                {leadPage.cta_text || "Get in Touch"}
              </h2>
              {leadPage.property_address && (
                <p className="text-sm text-muted-foreground mt-1">
                  Interested in: {leadPage.property_address}
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Your Name</Label>
                <Input
                  id="name"
                  placeholder="John Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11"
                  required={!phone}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="(555) 123-4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="I'd like to schedule a showing..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                />
              </div>

              <Button
                type="submit"
                className="w-full h-12 text-base"
                disabled={isSubmitting || (!email && !phone)}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                By submitting, you agree to be contacted by this agent.
              </p>
            </form>
          </CardContent>
        </Card>

        {/* Logo */}
        {leadPage.logo_url && (
          <div className="flex justify-center">
            <img
              src={leadPage.logo_url}
              alt={leadPage.brokerage || "Brokerage"}
              className="h-10 object-contain opacity-60"
            />
          </div>
        )}
      </motion.div>
    </div>
  );
}
