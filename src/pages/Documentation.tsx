import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Book, Code, Lightbulb, PlayCircle, Search, Zap, FileText, Video, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import realtoraLogo from "@/assets/realtora-logo.png";

const quickStartGuides = [
  {
    icon: PlayCircle,
    title: "Getting Started",
    description: "Set up your account and create your first post in under 5 minutes",
    link: "#getting-started"
  },
  {
    icon: Zap,
    title: "Quick Actions",
    description: "Learn keyboard shortcuts and power features to speed up your workflow",
    link: "#quick-actions"
  },
  {
    icon: Lightbulb,
    title: "Best Practices",
    description: "Tips from top-performing agents on maximizing engagement",
    link: "#best-practices"
  }
];

const docCategories = [
  {
    icon: Book,
    title: "Content Creation",
    description: "Learn how to create engaging posts, captions, and scripts",
    articles: ["AI Caption Generator", "Hook Templates", "Script Writing", "Hashtag Strategy"]
  },
  {
    icon: Code,
    title: "Integrations",
    description: "Connect your social media accounts and third-party tools",
    articles: ["Facebook Setup", "Instagram Business", "TikTok Creator", "Canva Connection"]
  },
  {
    icon: FileText,
    title: "Templates",
    description: "Use and customize templates for consistent branding",
    articles: ["Template Library", "Custom Templates", "Brand Colors", "Font Styles"]
  },
  {
    icon: Video,
    title: "Video & Media",
    description: "Create and edit videos, slideshows, and images",
    articles: ["AI Video Generator", "Slideshow Creator", "Image Editor", "Media Library"]
  }
];

export default function Documentation() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> Docs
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
            Documentation
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Everything you need to master RealTora AI and grow your real estate brand
          </p>
          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search documentation..." 
              className="pl-12 h-12 text-lg"
            />
          </div>
        </div>
      </section>

      {/* Quick Start */}
      <section className="py-16 container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground mb-8">Quick Start Guides</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {quickStartGuides.map((guide) => (
            <Card key={guide.title} className="hover:shadow-lg transition-shadow cursor-pointer group">
              <CardHeader>
                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                  <guide.icon className="w-6 h-6 text-accent" />
                </div>
                <CardTitle className="text-lg">{guide.title}</CardTitle>
                <CardDescription>{guide.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Documentation Categories */}
      <section className="py-16 bg-card/30">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-foreground mb-8">Browse by Category</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {docCategories.map((category) => (
              <Card key={category.title} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                      <category.icon className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <CardTitle className="text-lg mb-1">{category.title}</CardTitle>
                      <CardDescription>{category.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {category.articles.map((article) => (
                      <li key={article}>
                        <a href="#" className="text-sm text-muted-foreground hover:text-accent transition-colors flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          {article}
                        </a>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Help Banner */}
      <section className="py-16 container mx-auto px-4">
        <Card className="bg-accent/5 border-accent/20">
          <CardContent className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <MessageCircle className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Can't find what you're looking for?</h3>
                <p className="text-muted-foreground">Our support team is here to help you 24/7</p>
              </div>
            </div>
            <Link to="/contact">
              <Button className="bg-accent hover:bg-accent/90">
                Contact Support
              </Button>
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
