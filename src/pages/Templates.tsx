import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Search, Star, Download, Eye, Filter, Grid, LayoutGrid, Home, Users, TrendingUp, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import realtoraLogo from "@/assets/realtora-logo.png";

const categories = [
  { id: "all", label: "All Templates", count: 150 },
  { id: "listings", label: "Listings", count: 45 },
  { id: "market", label: "Market Updates", count: 32 },
  { id: "tips", label: "Tips & Advice", count: 28 },
  { id: "personal", label: "Personal Brand", count: 25 },
  { id: "video", label: "Video Scripts", count: 20 },
];

const templates = [
  {
    id: 1,
    title: "Just Listed Announcement",
    category: "Listings",
    description: "Eye-catching template for new property listings",
    uses: "12.5k",
    rating: 4.9,
    isPremium: false,
    image: "🏠"
  },
  {
    id: 2,
    title: "Market Update Report",
    category: "Market Updates",
    description: "Professional market statistics template",
    uses: "8.2k",
    rating: 4.8,
    isPremium: false,
    image: "📊"
  },
  {
    id: 3,
    title: "Open House Invite",
    category: "Listings",
    description: "Engaging open house announcement",
    uses: "9.1k",
    rating: 4.7,
    isPremium: false,
    image: "🔑"
  },
  {
    id: 4,
    title: "First-Time Buyer Tips",
    category: "Tips & Advice",
    description: "Helpful tips carousel for new buyers",
    uses: "15.3k",
    rating: 4.9,
    isPremium: true,
    image: "💡"
  },
  {
    id: 5,
    title: "Agent Introduction",
    category: "Personal Brand",
    description: "Professional agent bio template",
    uses: "7.8k",
    rating: 4.6,
    isPremium: false,
    image: "👋"
  },
  {
    id: 6,
    title: "Property Walkthrough Script",
    category: "Video Scripts",
    description: "Engaging video tour script template",
    uses: "6.4k",
    rating: 4.8,
    isPremium: true,
    image: "🎬"
  },
  {
    id: 7,
    title: "Price Reduction Alert",
    category: "Listings",
    description: "Attention-grabbing price drop announcement",
    uses: "5.9k",
    rating: 4.5,
    isPremium: false,
    image: "💰"
  },
  {
    id: 8,
    title: "Neighborhood Spotlight",
    category: "Market Updates",
    description: "Showcase local area highlights",
    uses: "11.2k",
    rating: 4.9,
    isPremium: true,
    image: "🌆"
  },
];

export default function Templates() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> Templates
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
      <section className="py-16 bg-gradient-to-b from-accent/5 to-background">
        <div className="container mx-auto px-4 text-center">
          <Badge variant="secondary" className="mb-4">150+ Professional Templates</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Content Templates Library
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Professional templates designed for real estate agents. Customize and post in seconds.
          </p>
          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search templates..." 
              className="pl-12 h-12 text-lg"
            />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-8 border-b border-border/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-4 gap-4 max-w-3xl mx-auto text-center">
            <div>
              <p className="text-2xl font-bold text-foreground">150+</p>
              <p className="text-sm text-muted-foreground">Templates</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">500k+</p>
              <p className="text-sm text-muted-foreground">Downloads</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">4.8</p>
              <p className="text-sm text-muted-foreground">Avg Rating</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">Weekly</p>
              <p className="text-sm text-muted-foreground">New Additions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Templates Grid */}
      <section className="py-16 container mx-auto px-4">
        <Tabs defaultValue="all" className="w-full">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
            <TabsList className="flex-wrap h-auto gap-2 bg-transparent">
              {categories.map((cat) => (
                <TabsTrigger 
                  key={cat.id} 
                  value={cat.id}
                  className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground"
                >
                  {cat.label}
                  <span className="ml-2 text-xs opacity-70">({cat.count})</span>
                </TabsTrigger>
              ))}
            </TabsList>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>

          <TabsContent value="all" className="mt-0">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {templates.map((template) => (
                <Card key={template.id} className="group hover:shadow-xl transition-all cursor-pointer overflow-hidden">
                  <div className="aspect-square bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center text-6xl relative">
                    {template.image}
                    {template.isPremium && (
                      <Badge className="absolute top-3 right-3 bg-accent">
                        <Sparkles className="w-3 h-3 mr-1" />
                        Pro
                      </Badge>
                    )}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <Button size="sm" variant="secondary">
                        <Eye className="w-4 h-4 mr-1" />
                        Preview
                      </Button>
                      <Button size="sm" className="bg-accent hover:bg-accent/90">
                        Use
                      </Button>
                    </div>
                  </div>
                  <CardHeader className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-base mb-1">{template.title}</CardTitle>
                        <CardDescription className="text-sm line-clamp-2">{template.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Download className="w-4 h-4" />
                        {template.uses}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-accent text-accent" />
                        {template.rating}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
          
          {categories.slice(1).map((cat) => (
            <TabsContent key={cat.id} value={cat.id} className="mt-0">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {templates
                  .filter(t => t.category.toLowerCase().includes(cat.id.toLowerCase()) || cat.id === "all")
                  .map((template) => (
                    <Card key={template.id} className="group hover:shadow-xl transition-all cursor-pointer overflow-hidden">
                      <div className="aspect-square bg-gradient-to-br from-accent/10 to-accent/5 flex items-center justify-center text-6xl relative">
                        {template.image}
                        {template.isPremium && (
                          <Badge className="absolute top-3 right-3 bg-accent">
                            <Sparkles className="w-3 h-3 mr-1" />
                            Pro
                          </Badge>
                        )}
                      </div>
                      <CardHeader className="p-4">
                        <CardTitle className="text-base mb-1">{template.title}</CardTitle>
                        <CardDescription className="text-sm">{template.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 pt-0">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Download className="w-4 h-4" />
                            {template.uses}
                          </span>
                          <span className="flex items-center gap-1">
                            <Star className="w-4 h-4 fill-accent text-accent" />
                            {template.rating}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </section>

      {/* CTA */}
      <section className="py-16 bg-accent/5">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Want access to all templates?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Upgrade to Pro for unlimited access to premium templates and new additions every week.
          </p>
          <Link to="/signup">
            <Button size="lg" className="bg-accent hover:bg-accent/90">
              Start Free Trial
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
