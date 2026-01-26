import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Users, MessageSquare, Trophy, Star, TrendingUp, Calendar, Heart, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import realtoraLogo from "@/assets/realtora-logo.png";

const communityStats = [
  { label: "Active Members", value: "12,500+", icon: Users },
  { label: "Posts Shared", value: "85,000+", icon: MessageSquare },
  { label: "Tips Exchanged", value: "150,000+", icon: TrendingUp },
];

const featuredMembers = [
  { name: "Sarah M.", role: "Top Contributor", posts: 234, avatar: "" },
  { name: "Mike R.", role: "Content Expert", posts: 189, avatar: "" },
  { name: "Lisa K.", role: "Rising Star", posts: 156, avatar: "" },
  { name: "David P.", role: "Mentor", posts: 145, avatar: "" },
];

const discussions = [
  {
    title: "Best hooks for luxury listings",
    author: "Jennifer W.",
    replies: 47,
    likes: 123,
    category: "Content Tips"
  },
  {
    title: "Instagram vs TikTok for new agents",
    author: "Marcus T.",
    replies: 89,
    likes: 256,
    category: "Strategy"
  },
  {
    title: "My first viral post - here's what worked",
    author: "Amanda S.",
    replies: 156,
    likes: 412,
    category: "Success Stories"
  },
  {
    title: "Weekly content planning template",
    author: "Chris H.",
    replies: 34,
    likes: 89,
    category: "Resources"
  }
];

const upcomingEvents = [
  { title: "Content Creation Workshop", date: "Jan 25, 2025", type: "Workshop" },
  { title: "Q&A with Top Agents", date: "Jan 28, 2025", type: "Live Event" },
  { title: "Social Media Trends 2025", date: "Feb 1, 2025", type: "Webinar" },
];

export default function Community() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> Community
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
          <Badge variant="secondary" className="mb-4">Join 12,500+ Real Estate Professionals</Badge>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Connect. Learn. Grow.
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Join the largest community of real estate agents mastering social media with AI
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-accent hover:bg-accent/90">
              <Users className="w-5 h-5 mr-2" />
              Join Community
            </Button>
            <Button size="lg" variant="outline">
              <Share2 className="w-5 h-5 mr-2" />
              Invite Friends
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-b border-border/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-3 gap-8 max-w-3xl mx-auto">
            {communityStats.map((stat) => (
              <div key={stat.label} className="text-center">
                <stat.icon className="w-8 h-8 text-accent mx-auto mb-2" />
                <p className="text-2xl md:text-3xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 container mx-auto px-4">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Discussions */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-foreground">Trending Discussions</h2>
              <Button variant="outline" size="sm">View All</Button>
            </div>
            <div className="space-y-4">
              {discussions.map((discussion, index) => (
                <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <Badge variant="secondary" className="mb-2">{discussion.category}</Badge>
                        <h3 className="font-semibold text-foreground mb-2 hover:text-accent transition-colors">
                          {discussion.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">by {discussion.author}</p>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-4 h-4" />
                          {discussion.replies}
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4" />
                          {discussion.likes}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Featured Members */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-accent" />
                  Top Contributors
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {featuredMembers.map((member, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={member.avatar} />
                      <AvatarFallback className="bg-accent/10 text-accent">
                        {member.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-foreground text-sm">{member.name}</p>
                      <p className="text-xs text-muted-foreground">{member.role}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{member.posts} posts</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Upcoming Events */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-accent" />
                  Upcoming Events
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {upcomingEvents.map((event, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-accent mt-2" />
                    <div>
                      <p className="font-medium text-foreground text-sm">{event.title}</p>
                      <p className="text-xs text-muted-foreground">{event.date} • {event.type}</p>
                    </div>
                  </div>
                ))}
                <Button variant="outline" size="sm" className="w-full mt-4">
                  View Calendar
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-accent/5">
        <div className="container mx-auto px-4 text-center">
          <Star className="w-12 h-12 text-accent mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-foreground mb-4">Ready to level up your content game?</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Join thousands of agents sharing tips, celebrating wins, and growing together.
          </p>
          <Button size="lg" className="bg-accent hover:bg-accent/90">
            Join the Community Free
          </Button>
        </div>
      </section>
    </div>
  );
}
