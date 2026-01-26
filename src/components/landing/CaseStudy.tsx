import { motion } from 'framer-motion';
import { TrendingUp, Clock, DollarSign, Users, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';

export function CaseStudy() {
  return (
    <section className="py-20 md:py-28 bg-card/50 overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center max-w-6xl mx-auto">
          {/* Left: Story */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-6"
          >
            <Badge className="bg-success/20 text-success border-success/30">
              Case Study
            </Badge>
            
            <h2 className="text-3xl md:text-4xl font-bold">
              How The Martinez Team{" "}
              <span className="text-gradient-accent">10x'd Their Social Presence</span>
            </h2>

            <p className="text-lg text-muted-foreground leading-relaxed">
              The Martinez Real Estate Team in Phoenix was posting once a week and getting minimal engagement. 
              After switching to RealTora AI, they transformed their social media strategy completely.
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-sm">1</span>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">The Challenge</h4>
                  <p className="text-muted-foreground text-sm">5 agents, no dedicated marketing person, inconsistent posting, low engagement</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-primary font-bold text-sm">2</span>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">The Solution</h4>
                  <p className="text-muted-foreground text-sm">RealTora AI generates daily content for all 5 agents, scheduled automatically</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-success font-bold text-sm">✓</span>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground">The Result</h4>
                  <p className="text-muted-foreground text-sm">35 posts/week, 1.2M impressions/month, 12 closed deals from social leads</p>
                </div>
              </div>
            </div>

            <Link to="/signup">
              <Button className="bg-gradient-accent text-white mt-4 group">
                Get Similar Results
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </motion.div>

          {/* Right: Metrics */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-2 gap-4"
          >
            {[
              { 
                icon: TrendingUp, 
                value: '1,247%', 
                label: 'Engagement Increase',
                sublabel: 'vs. previous 6 months',
                color: 'text-success'
              },
              { 
                icon: Users, 
                value: '45K', 
                label: 'New Followers',
                sublabel: 'across all platforms',
                color: 'text-primary'
              },
              { 
                icon: Clock, 
                value: '52hrs', 
                label: 'Saved Per Month',
                sublabel: 'team-wide',
                color: 'text-accent'
              },
              { 
                icon: DollarSign, 
                value: '$2.4M', 
                label: 'In Closed Deals',
                sublabel: 'from social leads',
                color: 'text-warning'
              },
            ].map((metric, i) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.1 }}
                whileHover={{ scale: 1.03, y: -5 }}
                className="bg-card border border-border rounded-2xl p-6 shadow-lg"
              >
                <metric.icon className={`w-8 h-8 ${metric.color} mb-3`} />
                <div className={`text-3xl md:text-4xl font-bold ${metric.color}`}>
                  {metric.value}
                </div>
                <div className="font-medium text-foreground text-sm mt-1">
                  {metric.label}
                </div>
                <div className="text-xs text-muted-foreground">
                  {metric.sublabel}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Source Attribution */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="text-center text-xs text-muted-foreground/60 mt-8"
        >
          * Results from October 2024. Individual results may vary. 
          <a href="#" className="underline hover:text-muted-foreground ml-1">
            View full case study →
          </a>
        </motion.p>
      </div>
    </section>
  );
}
