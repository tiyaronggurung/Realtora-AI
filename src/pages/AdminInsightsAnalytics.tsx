import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  Eye, 
  MousePointerClick, 
  XCircle, 
  Sparkles,
  TrendingUp,
  RefreshCw,
  Calendar,
  MessageCircle,
  Zap,
  Target
} from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAdmin } from '@/hooks/use-admin';
import { Navigate } from 'react-router-dom';

interface InsightAnalytics {
  tip_type: string;
  impressions: number;
  cta_clicks: number;
  dismissals: number;
  posts_after_insight: number;
  ctr: number;
  dismiss_rate: number;
  conversion_rate: number;
}

// Mock analytics data (used until real data accumulates)
const MOCK_ANALYTICS: InsightAnalytics[] = [
  {
    tip_type: 'frequency',
    impressions: 1247,
    cta_clicks: 312,
    dismissals: 89,
    posts_after_insight: 156,
    ctr: 25.0,
    dismiss_rate: 7.1,
    conversion_rate: 12.5,
  },
  {
    tip_type: 'hooks',
    impressions: 892,
    cta_clicks: 178,
    dismissals: 67,
    posts_after_insight: 89,
    ctr: 20.0,
    dismiss_rate: 7.5,
    conversion_rate: 10.0,
  },
  {
    tip_type: 'distribution',
    impressions: 634,
    cta_clicks: 95,
    dismissals: 45,
    posts_after_insight: 63,
    ctr: 15.0,
    dismiss_rate: 7.1,
    conversion_rate: 9.9,
  },
  {
    tip_type: 'diversify',
    impressions: 423,
    cta_clicks: 127,
    dismissals: 21,
    posts_after_insight: 84,
    ctr: 30.0,
    dismiss_rate: 5.0,
    conversion_rate: 19.9,
  },
  {
    tip_type: 'celebrate',
    impressions: 289,
    cta_clicks: 98,
    dismissals: 12,
    posts_after_insight: 72,
    ctr: 33.9,
    dismiss_rate: 4.2,
    conversion_rate: 24.9,
  },
];

const TIP_TYPE_CONFIG: Record<string, { label: string; icon: typeof Calendar; color: string }> = {
  frequency: { label: 'Post Frequency', icon: Calendar, color: 'text-blue-500' },
  hooks: { label: 'Improve Hooks', icon: MessageCircle, color: 'text-purple-500' },
  distribution: { label: 'Distribution', icon: Eye, color: 'text-green-500' },
  diversify: { label: 'Diversify', icon: Sparkles, color: 'text-orange-500' },
  celebrate: { label: 'Celebrate', icon: Zap, color: 'text-yellow-500' },
};

export default function AdminInsightsAnalytics() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [analytics, setAnalytics] = useState<InsightAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [useMock, setUseMock] = useState(true);
  const [timePeriod, setTimePeriod] = useState<'7' | '30' | '90'>('30');

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        // Try to fetch real data using the RPC function
        const { data, error } = await supabase
          .rpc('get_insight_analytics', { _days: parseInt(timePeriod) });

        if (error) throw error;

        if (data && data.length > 0) {
          setAnalytics(data.map((d: Record<string, unknown>) => ({
            tip_type: d.tip_type as string,
            impressions: Number(d.impressions),
            cta_clicks: Number(d.cta_clicks),
            dismissals: Number(d.dismissals),
            posts_after_insight: Number(d.posts_after_insight),
            ctr: Number(d.ctr),
            dismiss_rate: Number(d.dismiss_rate),
            conversion_rate: Number(d.conversion_rate),
          })));
          setUseMock(false);
        } else {
          // Fall back to mock data
          setAnalytics(MOCK_ANALYTICS);
          setUseMock(true);
        }
      } catch (error) {
        console.error('Failed to fetch insight analytics:', error);
        setAnalytics(MOCK_ANALYTICS);
        setUseMock(true);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [timePeriod]);

  if (adminLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // Calculate totals
  const totals = analytics.reduce(
    (acc, curr) => ({
      impressions: acc.impressions + curr.impressions,
      cta_clicks: acc.cta_clicks + curr.cta_clicks,
      dismissals: acc.dismissals + curr.dismissals,
      posts_after: acc.posts_after + curr.posts_after_insight,
    }),
    { impressions: 0, cta_clicks: 0, dismissals: 0, posts_after: 0 }
  );

  const overallCTR = totals.impressions > 0 
    ? ((totals.cta_clicks / totals.impressions) * 100).toFixed(1)
    : '0';
  const overallDismissRate = totals.impressions > 0 
    ? ((totals.dismissals / totals.impressions) * 100).toFixed(1)
    : '0';
  const overallConversion = totals.impressions > 0 
    ? ((totals.posts_after / totals.impressions) * 100).toFixed(1)
    : '0';

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Insights Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Track tip impressions, CTR, and conversion rates
            </p>
          </div>
          <div className="flex items-center gap-3">
            {useMock && (
              <Badge variant="secondary" className="text-xs">
                Using Mock Data
              </Badge>
            )}
            <Select value={timePeriod} onValueChange={(v) => setTimePeriod(v as '7' | '30' | '90')}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Eye className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Impressions</p>
                  <p className="text-2xl font-bold">{totals.impressions.toLocaleString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <MousePointerClick className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Overall CTR</p>
                  <p className="text-2xl font-bold">{overallCTR}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Dismiss Rate</p>
                  <p className="text-2xl font-bold">{overallDismissRate}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10">
                  <Target className="w-5 h-5 text-purple-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Conversion Rate</p>
                  <p className="text-2xl font-bold">{overallConversion}%</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Per-Tip Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Tip Performance Breakdown
            </CardTitle>
            <CardDescription>
              Detailed metrics for each insight type
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center h-48">
                <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="space-y-6">
                {analytics.map((tip) => {
                  const config = TIP_TYPE_CONFIG[tip.tip_type] || {
                    label: tip.tip_type,
                    icon: Sparkles,
                    color: 'text-gray-500',
                  };
                  const Icon = config.icon;

                  return (
                    <div key={tip.tip_type} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${config.color}`} />
                          <span className="font-medium">{config.label}</span>
                          <Badge variant="secondary" className="text-xs">
                            {tip.impressions.toLocaleString()} views
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-muted-foreground">
                            CTR: <span className="text-foreground font-medium">{tip.ctr}%</span>
                          </span>
                          <span className="text-muted-foreground">
                            Conv: <span className="text-foreground font-medium">{tip.conversion_rate}%</span>
                          </span>
                          <span className="text-muted-foreground">
                            Dismiss: <span className="text-foreground font-medium">{tip.dismiss_rate}%</span>
                          </span>
                        </div>
                      </div>
                      
                      {/* Visual bars */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>CTA Clicks</span>
                            <span>{tip.cta_clicks}</span>
                          </div>
                          <Progress value={tip.ctr} className="h-2" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Posts Created</span>
                            <span>{tip.posts_after_insight}</span>
                          </div>
                          <Progress value={tip.conversion_rate} className="h-2 [&>div]:bg-green-500" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Dismissals</span>
                            <span>{tip.dismissals}</span>
                          </div>
                          <Progress value={tip.dismiss_rate} className="h-2 [&>div]:bg-red-400" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Insights Quality Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Insights Quality Score
            </CardTitle>
            <CardDescription>
              Actionable metrics: Net Score = CTR − Dismiss Rate
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Ranked by Net Score */}
              {analytics.length > 0 && (
                <div className="space-y-3">
                  {[...analytics]
                    .map(tip => ({
                      ...tip,
                      netScore: tip.ctr - tip.dismiss_rate,
                    }))
                    .sort((a, b) => b.netScore - a.netScore)
                    .map((tip, index) => {
                      const config = TIP_TYPE_CONFIG[tip.tip_type] || {
                        label: tip.tip_type,
                        icon: Sparkles,
                        color: 'text-muted-foreground',
                      };
                      const Icon = config.icon;
                      const isPositive = tip.netScore > 0;
                      
                      return (
                        <div 
                          key={tip.tip_type}
                          className={`flex items-center justify-between p-3 rounded-lg border ${
                            index === 0 
                              ? 'bg-green-500/5 border-green-500/20' 
                              : tip.netScore < 0 
                                ? 'bg-red-500/5 border-red-500/20'
                                : 'bg-muted/30 border-border'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-1.5 rounded-lg ${
                              index === 0 ? 'bg-green-500/10' : 'bg-muted'
                            }`}>
                              <Icon className={`w-4 h-4 ${config.color}`} />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{config.label}</p>
                              <p className="text-xs text-muted-foreground">
                                CTR {tip.ctr}% · Dismiss {tip.dismiss_rate}%
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={`font-bold ${
                              isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                            }`}>
                              {isPositive ? '+' : ''}{tip.netScore.toFixed(1)}
                            </p>
                            <p className="text-xs text-muted-foreground">net score</p>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                {/* Best by CTR */}
                {analytics.length > 0 && (
                  <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
                    <p className="text-xs font-medium text-green-600 dark:text-green-400 mb-1">
                      🎯 Highest CTR
                    </p>
                    <p className="text-sm text-foreground font-medium">
                      {TIP_TYPE_CONFIG[analytics.reduce((a, b) => 
                        a.ctr > b.ctr ? a : b
                      ).tip_type]?.label || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {Math.max(...analytics.map(a => a.ctr))}% click-through
                    </p>
                  </div>
                )}
                
                {/* Worst by Dismiss */}
                {analytics.length > 0 && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                    <p className="text-xs font-medium text-red-600 dark:text-red-400 mb-1">
                      ⚠️ Highest Dismiss
                    </p>
                    <p className="text-sm text-foreground font-medium">
                      {TIP_TYPE_CONFIG[analytics.reduce((a, b) => 
                        a.dismiss_rate > b.dismiss_rate ? a : b
                      ).tip_type]?.label || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {Math.max(...analytics.map(a => a.dismiss_rate))}% dismissed
                    </p>
                  </div>
                )}

                {/* Best Conversion */}
                {analytics.length > 0 && (
                  <div className="p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <p className="text-xs font-medium text-purple-600 dark:text-purple-400 mb-1">
                      🏆 Best Conversion
                    </p>
                    <p className="text-sm text-foreground font-medium">
                      {TIP_TYPE_CONFIG[analytics.reduce((a, b) => 
                        a.conversion_rate > b.conversion_rate ? a : b
                      ).tip_type]?.label || 'Unknown'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {Math.max(...analytics.map(a => a.conversion_rate))}% → post created
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
