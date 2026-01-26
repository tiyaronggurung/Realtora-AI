import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Shield, Lock, Eye, Server, Key, CheckCircle, FileCheck, AlertTriangle, Globe, Database, Users, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import realtoraLogo from "@/assets/realtora-logo.png";

const securityFeatures = [
  {
    icon: Lock,
    title: "End-to-End Encryption",
    description: "All data transmitted between your device and our servers is encrypted using TLS 1.3, the latest security protocol."
  },
  {
    icon: Database,
    title: "Encrypted Data Storage",
    description: "Your data is encrypted at rest using AES-256 encryption, the same standard used by financial institutions."
  },
  {
    icon: Key,
    title: "Secure Authentication",
    description: "Multi-factor authentication (MFA), secure password hashing with bcrypt, and session management protect your account."
  },
  {
    icon: Server,
    title: "SOC 2 Type II Infrastructure",
    description: "Our infrastructure is hosted on SOC 2 Type II compliant cloud providers with 99.99% uptime SLA."
  },
  {
    icon: Eye,
    title: "Privacy by Design",
    description: "We collect only essential data and never sell your information. You control your data and can export or delete it anytime."
  },
  {
    icon: Users,
    title: "Role-Based Access Control",
    description: "Granular permissions ensure team members only access what they need. Full audit logs track all account activity."
  }
];

const certifications = [
  { name: "SOC 2 Type II", status: "Compliant", icon: FileCheck },
  { name: "GDPR", status: "Compliant", icon: Globe },
  { name: "CCPA", status: "Compliant", icon: Shield },
  { name: "HIPAA", status: "Available", icon: Lock },
];

const securityPractices = [
  "Regular third-party penetration testing and security audits",
  "24/7 security monitoring and incident response",
  "Automated vulnerability scanning and patching",
  "Employee security training and background checks",
  "Bug bounty program with responsible disclosure",
  "Regular backup and disaster recovery testing"
];

const dataHandling = [
  {
    title: "Data Collection",
    description: "We collect only the data necessary to provide our services: account information, content you create, and usage analytics to improve our platform."
  },
  {
    title: "Data Retention",
    description: "Your data is retained as long as your account is active. Upon deletion request, all personal data is permanently removed within 30 days."
  },
  {
    title: "Data Location",
    description: "Primary data is stored in secure data centers in the United States with redundant backups across multiple geographic regions."
  },
  {
    title: "Third-Party Access",
    description: "We only share data with third parties when necessary to provide services (e.g., social media posting) and only with your explicit authorization."
  }
];

export default function Security() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> AI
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
          <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-6">
            <Shield className="w-8 h-8 text-accent" />
          </div>
          <Badge variant="secondary" className="mb-4">Enterprise-Grade Security</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Your Security is Our Priority
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            We protect your data with industry-leading security measures, ensuring your content and business information stays safe.
          </p>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-12 border-b border-border/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {certifications.map((cert) => (
              <Card key={cert.name} className="text-center">
                <CardContent className="p-6">
                  <cert.icon className="w-8 h-8 text-accent mx-auto mb-3" />
                  <p className="font-semibold text-foreground">{cert.name}</p>
                  <Badge variant="outline" className="mt-2 text-xs">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    {cert.status}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Security Features */}
      <section className="py-20 container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-4">How We Protect Your Data</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Multiple layers of security ensure your information is protected at every step.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {securityFeatures.map((feature) => (
            <Card key={feature.title} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-accent" />
                </div>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Data Handling */}
      <section className="py-20 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Data Handling Practices</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Transparency in how we collect, store, and manage your data.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {dataHandling.map((item, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center text-sm font-bold text-accent">
                      {index + 1}
                    </div>
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Security Practices */}
      <section className="py-20 container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold text-foreground mb-6">Our Security Practices</h2>
            <p className="text-muted-foreground mb-8">
              We follow industry best practices and continuously improve our security posture to stay ahead of emerging threats.
            </p>
            <ul className="space-y-4">
              {securityPractices.map((practice, index) => (
                <li key={index} className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-foreground">{practice}</span>
                </li>
              ))}
            </ul>
          </div>
          <Card className="bg-accent/5 border-accent/20">
            <CardContent className="p-8">
              <AlertTriangle className="w-10 h-10 text-accent mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-4">Report a Vulnerability</h3>
              <p className="text-muted-foreground mb-6">
                Found a security issue? We appreciate responsible disclosure and offer rewards for valid reports through our bug bounty program.
              </p>
              <Link to="/contact">
                <Button className="bg-accent hover:bg-accent/90">
                  Contact Security Team
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="py-20 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Enterprise Infrastructure</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built on world-class infrastructure designed for security, reliability, and performance.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <Card className="text-center">
              <CardContent className="p-8">
                <div className="text-4xl font-bold text-accent mb-2">99.99%</div>
                <p className="text-muted-foreground">Uptime SLA</p>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-8">
                <div className="text-4xl font-bold text-accent mb-2">256-bit</div>
                <p className="text-muted-foreground">AES Encryption</p>
              </CardContent>
            </Card>
            <Card className="text-center">
              <CardContent className="p-8">
                <div className="text-4xl font-bold text-accent mb-2">24/7</div>
                <p className="text-muted-foreground">Security Monitoring</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-4">Security FAQs</h2>
        </div>
        <div className="max-w-3xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">How is my social media data protected?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                We use OAuth 2.0 for secure authentication with social platforms. Your passwords are never stored. Access tokens are encrypted and can be revoked at any time through your settings.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Who has access to my content?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Only you and team members you explicitly authorize can access your content. Our support team can only access your data with your permission for troubleshooting purposes.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Can I export or delete my data?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Yes. You can export all your data at any time from Settings. To delete your account and all associated data, contact our support team or use the account deletion option in Settings.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-accent/5">
        <div className="container mx-auto px-4 text-center">
          <Zap className="w-12 h-12 text-accent mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-foreground mb-4">Have Security Questions?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Our security team is available to answer questions and address concerns about protecting your data.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact">
              <Button size="lg" className="bg-accent hover:bg-accent/90">
                Contact Security Team
              </Button>
            </Link>
            <Link to="/privacy">
              <Button size="lg" variant="outline">
                View Privacy Policy
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
