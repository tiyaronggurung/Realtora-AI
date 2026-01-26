import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Clock, ArrowRight, TrendingUp, Lightbulb, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const Blog = () => {
  const featuredPost = {
    title: "How AI is Transforming Real Estate Marketing in 2025",
    excerpt: "Discover how top-performing agents are using artificial intelligence to create content, generate leads, and close more deals than ever before.",
    category: "Industry Trends",
    readTime: "8 min read",
    date: "January 15, 2025",
    image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&h=400&fit=crop"
  };

  const posts = [
    {
      title: "10 Instagram Reel Ideas That Get Real Estate Leads",
      excerpt: "Short-form video is dominating social media. Here are 10 proven Reel ideas that will attract potential buyers and sellers.",
      category: "Content Tips",
      readTime: "5 min read",
      date: "January 10, 2025"
    },
    {
      title: "The Perfect Posting Schedule for Real Estate Agents",
      excerpt: "When should you post to maximize engagement? We analyzed millions of posts to find the optimal times for each platform.",
      category: "Strategy",
      readTime: "6 min read",
      date: "January 5, 2025"
    },
    {
      title: "Building Your Personal Brand: A Guide for New Agents",
      excerpt: "Just starting out? Learn how to establish a strong personal brand that sets you apart from other agents in your market.",
      category: "Getting Started",
      readTime: "7 min read",
      date: "December 28, 2024"
    },
    {
      title: "Hashtag Strategy: What Actually Works in 2025",
      excerpt: "Forget what you knew about hashtags. Here's the data-driven approach to hashtag strategy that drives real results.",
      category: "Content Tips",
      readTime: "4 min read",
      date: "December 20, 2024"
    },
    {
      title: "Case Study: How Sarah Increased Her Leads by 300%",
      excerpt: "Sarah was struggling to get traction on social media. Learn how she used Realtora AI to transform her online presence.",
      category: "Case Study",
      readTime: "6 min read",
      date: "December 15, 2024"
    },
    {
      title: "The Psychology of Real Estate Content That Converts",
      excerpt: "Understanding buyer psychology is key to creating content that drives action. Here's what you need to know.",
      category: "Strategy",
      readTime: "8 min read",
      date: "December 10, 2024"
    }
  ];

  const categories = [
    { name: "All Posts", count: 24, icon: BookOpen },
    { name: "Content Tips", count: 8, icon: Lightbulb },
    { name: "Strategy", count: 6, icon: TrendingUp },
    { name: "Case Studies", count: 4, icon: Users }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/#footer">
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
              <BookOpen className="w-12 h-12 text-primary" />
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-foreground mb-4"
          >
            Blog & Resources
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            Tips, strategies, and insights to help you grow your real estate business through social media.
          </motion.p>
        </div>
      </section>

      {/* Categories */}
      <section className="py-8 border-b border-border/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map((category, index) => (
              <motion.button
                key={category.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * index }}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm transition-colors ${
                  index === 0 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                <category.icon className="w-4 h-4" />
                {category.name}
                <span className="text-xs opacity-70">({category.count})</span>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Post */}
      <section className="py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
              <div className="md:flex">
                <div className="md:w-1/2">
                  <img 
                    src={featuredPost.image} 
                    alt={featuredPost.title}
                    className="w-full h-64 md:h-full object-cover"
                  />
                </div>
                <CardContent className="md:w-1/2 p-6 md:p-8 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="secondary">{featuredPost.category}</Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {featuredPost.readTime}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-foreground mb-3">{featuredPost.title}</h2>
                  <p className="text-muted-foreground mb-4">{featuredPost.excerpt}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{featuredPost.date}</span>
                    <Button variant="ghost" size="sm" className="gap-1">
                      Read More <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Posts Grid */}
      <section className="py-12">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post, index) => (
              <motion.div
                key={post.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Badge variant="outline" className="text-xs">{post.category}</Badge>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {post.readTime}
                      </span>
                    </div>
                    <h3 className="font-semibold text-foreground mb-2 line-clamp-2">{post.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-3">{post.excerpt}</p>
                    <div className="flex items-center justify-between mt-auto">
                      <span className="text-xs text-muted-foreground">{post.date}</span>
                      <ArrowRight className="w-4 h-4 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter CTA */}
      <section className="py-16 bg-primary/5">
        <div className="container mx-auto px-4 text-center max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="text-2xl font-bold text-foreground mb-4">Stay in the loop</h2>
            <p className="text-muted-foreground mb-6">
              Get weekly tips and strategies delivered straight to your inbox.
            </p>
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Subscribe for Free
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </Button>
            </Link>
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

export default Blog;
