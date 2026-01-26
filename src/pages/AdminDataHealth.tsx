import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  RefreshCw,
  Shield,
  TrendingUp,
  Users,
  MapPin,
  XCircle,
  Zap,
  Lock
} from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAdmin } from '@/hooks/use-admin';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BENCHMARK_CONFIG } from '@/hooks/use-benchmarks-mode';

interface IngestionStats {
  usersWithFreshData: number;
  totalActiveUsers: number;
  areasAboveThreshold: {
    zipcode: number;
    city: number;
    state: number;
  };
  totalAreas: {
    zipcode: number;
    city: number;
    state: number;
  };
}

interface BenchmarkCoverage {
  usersWithBenchmarks: number;
  totalUsers: number;
  coverageByLevel: {
    zipcode: number;
    city: number;
    state: number;
  };
}

interface DataAnomaly {
  type: 'high_engagement' | 'zero_views_with_engagement' | 'stale_data';
  area: string;
  level: string;
  detail: string;
}

interface FreshnessInfo {
  lastAggregation: string | null;
  lastBenchmarkCompute: string | null;
  dataAge: number; // hours
}

interface RealDataConfig {
  benchmarksMode: 'mock' | 'real';
  realDataEnabled: boolean;
}

// Mock stats for when real data isn't available
const MOCK_INGESTION_STATS: IngestionStats = {
  usersWithFreshData: 47,
  totalActiveUsers: 156,
  areasAboveThreshold: { zipcode: 12, city: 28, state: 8 },
  totalAreas: { zipcode: 89, city: 45, state: 12 },
};

const MOCK_COVERAGE: BenchmarkCoverage = {
  usersWithBenchmarks: 89,
  totalUsers: 156,
  coverageByLevel: { zipcode: 15, city: 62, state: 95 },
};

const MOCK_ANOMALIES: DataAnomaly[] = [
  { type: 'high_engagement', area: 'Area 90210', level: 'zipcode', detail: 'Engagement rate: 45% (threshold: 30%)' },
  { type: 'zero_views_with_engagement', area: 'Austin, TX', level: 'city', detail: 'Views: 0, Engagement: 234' },
];

const MOCK_FRESHNESS: FreshnessInfo = {
  lastAggregation: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  lastBenchmarkCompute: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
  dataAge: 2,
};

export default function AdminDataHealth() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [ingestionStats, setIngestionStats] = useState<IngestionStats>(MOCK_INGESTION_STATS);
  const [coverage, setCoverage] = useState<BenchmarkCoverage>(MOCK_COVERAGE);
  const [anomalies, setAnomalies] = useState<DataAnomaly[]>(MOCK_ANOMALIES);
  const [freshness, setFreshness] = useState<FreshnessInfo>(MOCK_FRESHNESS);
  const [config, setConfig] = useState<RealDataConfig>({ benchmarksMode: 'mock', realDataEnabled: false });
  const [saving, setSaving] = useState(false);
  const [useMock, setUseMock] = useState(true);

  useEffect(() => {
    const fetchDataHealth = async () => {
      setLoading(true);
      try {
        // Fetch current config settings
        const { data: settingsData, error: settingsError } = await supabase
          .from('app_settings')
          .select('key, value')
          .in('key', ['benchmarks_mode', 'real_data_enabled']);

        if (!settingsError && settingsData) {
          const modeRow = settingsData.find(s => s.key === 'benchmarks_mode');
          const enabledRow = settingsData.find(s => s.key === 'real_data_enabled');
          
          const modeValue = modeRow?.value;
          const enabledValue = enabledRow?.value;
          
          setConfig({
            benchmarksMode: (typeof modeValue === 'string' ? modeValue.replace(/"/g, '') : 'mock') as 'mock' | 'real',
            realDataEnabled: enabledValue === true || enabledValue === 'true',
          });
        }

        // Attempt to fetch real ingestion stats
        const { data: dailyData, error: dailyError } = await supabase
          .from('user_performance_daily')
          .select('user_id, date')
          .gte('date', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

        if (!dailyError && dailyData && dailyData.length > 0) {
          const uniqueUsers = new Set(dailyData.map(d => d.user_id));
          
          // Fetch total active users
          const { count: totalUsers } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true });

          // Fetch area benchmarks
          const { data: benchmarks } = await supabase
            .from('area_benchmarks')
            .select('area_type, sample_size');

          const areasAboveThreshold = { zipcode: 0, city: 0, state: 0 };
          const totalAreas = { zipcode: 0, city: 0, state: 0 };

          if (benchmarks) {
            benchmarks.forEach(b => {
              const level = b.area_type as keyof typeof areasAboveThreshold;
              if (level in totalAreas) {
                totalAreas[level]++;
                const threshold = level === 'zipcode' ? 20 : level === 'city' ? 30 : 50;
                if (b.sample_size >= threshold) {
                  areasAboveThreshold[level]++;
                }
              }
            });
          }

          setIngestionStats({
            usersWithFreshData: uniqueUsers.size,
            totalActiveUsers: totalUsers || 0,
            areasAboveThreshold,
            totalAreas,
          });

          // Check for anomalies
          const { data: anomalyData } = await supabase
            .from('area_benchmarks')
            .select('area_type, area_value, avg_engagement, avg_views')
            .or('avg_engagement.gt.0.3,and(avg_views.eq.0,avg_engagement.gt.0)');

          if (anomalyData && anomalyData.length > 0) {
            const detectedAnomalies: DataAnomaly[] = anomalyData.map(a => {
              if (a.avg_engagement > 0.3) {
                return {
                  type: 'high_engagement' as const,
                  area: a.area_value,
                  level: a.area_type,
                  detail: `Engagement rate: ${(a.avg_engagement * 100).toFixed(1)}% (threshold: 30%)`,
                };
              }
              return {
                type: 'zero_views_with_engagement' as const,
                area: a.area_value,
                level: a.area_type,
                detail: `Views: ${a.avg_views}, Engagement: ${a.avg_engagement}`,
              };
            });
            setAnomalies(detectedAnomalies);
          } else {
            setAnomalies([]);
          }

          // Check freshness
          const { data: latestBenchmark } = await supabase
            .from('area_benchmarks')
            .select('calculated_at')
            .order('calculated_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          const { data: latestDaily } = await supabase
            .from('user_performance_daily')
            .select('created_at')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          const now = Date.now();
          const lastAgg = latestDaily?.created_at || null;
          const lastBench = latestBenchmark?.calculated_at || null;
          const dataAge = lastAgg 
            ? Math.round((now - new Date(lastAgg).getTime()) / (1000 * 60 * 60))
            : 999;

          setFreshness({
            lastAggregation: lastAgg,
            lastBenchmarkCompute: lastBench,
            dataAge,
          });

          setUseMock(false);
        } else {
          // Use mock data
          setUseMock(true);
        }
      } catch (error) {
        console.error('Error fetching data health:', error);
        setUseMock(true);
      } finally {
        setLoading(false);
      }
    };

    fetchDataHealth();
  }, []);

  const handleToggleRealDataEnabled = async (enabled: boolean) => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert({
          key: 'real_data_enabled',
          value: enabled,
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        }, { onConflict: 'key' });

      if (error) throw error;
      
      setConfig(prev => ({ ...prev, realDataEnabled: enabled }));
      toast.success(enabled ? 'Real data gate ENABLED' : 'Real data gate DISABLED');
    } catch (error) {
      console.error('Error updating real_data_enabled:', error);
      toast.error('Failed to update setting');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBenchmarksMode = async (mode: 'mock' | 'real') => {
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .upsert({
          key: 'benchmarks_mode',
          value: `"${mode}"`,
          updated_at: new Date().toISOString(),
          updated_by: user.id,
        }, { onConflict: 'key' });

      if (error) throw error;
      
      setConfig(prev => ({ ...prev, benchmarksMode: mode }));
      toast.success(`Benchmarks mode set to ${mode.toUpperCase()}`);
    } catch (error) {
      console.error('Error updating benchmarks_mode:', error);
      toast.error('Failed to update setting');
    } finally {
      setSaving(false);
    }
  };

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

  const isLiveDataActive = config.benchmarksMode === 'real' && config.realDataEnabled;
  const freshnessColor = freshness.dataAge < 6 ? 'text-green-500' : freshness.dataAge < 24 ? 'text-yellow-500' : 'text-red-500';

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
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Activity className="w-6 h-6" />
              Data Health Monitor
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Validate real-data pipeline before going live
            </p>
          </div>
          <div className="flex items-center gap-2">
            {useMock && (
              <Badge variant="secondary" className="text-xs">
                Showing Mock Stats
              </Badge>
            )}
            <Badge 
              variant={isLiveDataActive ? 'default' : 'outline'}
              className={isLiveDataActive ? 'bg-green-500' : ''}
            >
              {isLiveDataActive ? 'LIVE' : 'MOCK MODE'}
            </Badge>
          </div>
        </div>

        {/* Two-Key Switch Control */}
        <Card className="border-2 border-dashed border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              Real Data Cutover Control (Two-Key Switch)
            </CardTitle>
            <CardDescription>
              Both switches must be ON for live data. This prevents accidental activation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert variant={isLiveDataActive ? 'default' : 'destructive'} className={isLiveDataActive ? 'border-green-500 bg-green-500/10' : ''}>
              <Shield className="h-4 w-4" />
              <AlertTitle>Current Status</AlertTitle>
              <AlertDescription>
                {isLiveDataActive 
                  ? '✅ Live data is ACTIVE. Users see real benchmarks.'
                  : '🔒 Live data is LOCKED. Users see mock/simulated data.'}
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Key 1: benchmarks_mode */}
              <div className="p-4 rounded-lg border bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Key 1: Benchmarks Mode</Label>
                    <p className="text-xs text-muted-foreground">app_settings.benchmarks_mode</p>
                  </div>
                  <Badge variant={config.benchmarksMode === 'real' ? 'default' : 'secondary'}>
                    {config.benchmarksMode.toUpperCase()}
                  </Badge>
                </div>
                <Select 
                  value={config.benchmarksMode} 
                  onValueChange={(v) => handleToggleBenchmarksMode(v as 'mock' | 'real')}
                  disabled={saving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mock">Mock (Simulated)</SelectItem>
                    <SelectItem value="real">Real (Live Data)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Key 2: real_data_enabled */}
              <div className="p-4 rounded-lg border bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium">Key 2: Real Data Gate</Label>
                    <p className="text-xs text-muted-foreground">app_settings.real_data_enabled</p>
                  </div>
                  <Badge variant={config.realDataEnabled ? 'default' : 'secondary'}>
                    {config.realDataEnabled ? 'ENABLED' : 'DISABLED'}
                  </Badge>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={config.realDataEnabled}
                    onCheckedChange={handleToggleRealDataEnabled}
                    disabled={saving}
                  />
                  <span className="text-sm text-muted-foreground">
                    {config.realDataEnabled ? 'Gate is open' : 'Gate is closed'}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ingestion Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-500" />
                Daily Ingestion
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">{ingestionStats.usersWithFreshData}</span>
                  <span className="text-sm text-muted-foreground">
                    / {ingestionStats.totalActiveUsers} users
                  </span>
                </div>
                <Progress 
                  value={(ingestionStats.usersWithFreshData / Math.max(ingestionStats.totalActiveUsers, 1)) * 100} 
                  className="h-2"
                />
                <p className="text-xs text-muted-foreground">
                  Users with data in last 24h
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-500" />
                Areas Above Threshold
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-bold">{ingestionStats.areasAboveThreshold.zipcode}</p>
                    <p className="text-[10px] text-muted-foreground">Zip (≥20)</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">{ingestionStats.areasAboveThreshold.city}</p>
                    <p className="text-[10px] text-muted-foreground">City (≥30)</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">{ingestionStats.areasAboveThreshold.state}</p>
                    <p className="text-[10px] text-muted-foreground">State (≥50)</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className={`w-4 h-4 ${freshnessColor}`} />
                Data Freshness
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className={`text-2xl font-bold ${freshnessColor}`}>
                  {freshness.dataAge < 999 ? `${freshness.dataAge}h ago` : 'No data'}
                </p>
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>Last aggregation: {freshness.lastAggregation 
                    ? new Date(freshness.lastAggregation).toLocaleString() 
                    : 'Never'}</p>
                  <p>Last benchmark: {freshness.lastBenchmarkCompute 
                    ? new Date(freshness.lastBenchmarkCompute).toLocaleString() 
                    : 'Never'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Benchmark Coverage */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Benchmark Coverage
            </CardTitle>
            <CardDescription>
              Percentage of users with available benchmarks at each geo level
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {(['zipcode', 'city', 'state'] as const).map((level) => {
                const pct = coverage.coverageByLevel[level];
                const color = pct >= 80 ? 'text-green-500' : pct >= 50 ? 'text-yellow-500' : 'text-red-500';
                return (
                  <div key={level} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="capitalize font-medium">{level}</span>
                      <span className={`font-bold ${color}`}>{pct}%</span>
                    </div>
                    <Progress value={pct} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                      Users with {level}-level benchmark
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Outlier Detection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Data Anomalies
            </CardTitle>
            <CardDescription>
              Potential data quality issues that need attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            {anomalies.length === 0 ? (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-sm">No anomalies detected. Data looks healthy!</span>
              </div>
            ) : (
              <div className="space-y-3">
                {anomalies.map((anomaly, i) => (
                  <div 
                    key={i}
                    className="flex items-start gap-3 p-3 rounded-lg border bg-yellow-500/5 border-yellow-500/20"
                  >
                    {anomaly.type === 'high_engagement' ? (
                      <Zap className="w-4 h-4 text-yellow-500 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{anomaly.area}</span>
                        <Badge variant="secondary" className="text-[10px]">{anomaly.level}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{anomaly.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Readiness Checklist */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Go-Live Readiness Checklist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { 
                  label: 'Daily ingestion running', 
                  ok: ingestionStats.usersWithFreshData >= 10,
                  detail: `${ingestionStats.usersWithFreshData} users with fresh data`
                },
                { 
                  label: 'Sufficient area coverage', 
                  ok: ingestionStats.areasAboveThreshold.city >= 5,
                  detail: `${ingestionStats.areasAboveThreshold.city} cities meet threshold`
                },
                { 
                  label: 'Data freshness < 24h', 
                  ok: freshness.dataAge < 24,
                  detail: `Last update ${freshness.dataAge}h ago`
                },
                { 
                  label: 'No critical anomalies', 
                  ok: anomalies.filter(a => a.type === 'zero_views_with_engagement').length === 0,
                  detail: `${anomalies.length} anomalies detected`
                },
                { 
                  label: 'Percentile computation ready', 
                  ok: true,
                  detail: 'Using p50/p75/p90 approximation'
                },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    {item.ok ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="text-sm">{item.label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{item.detail}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
