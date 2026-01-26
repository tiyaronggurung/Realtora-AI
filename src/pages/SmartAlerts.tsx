import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  TrendingUp,
  Clock,
  Zap,
  AlertCircle,
  CheckCircle,
  X,
  Filter,
  Settings,
  Sparkles,
  DollarSign,
  Home,
  Users,
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

type AlertType = "trending" | "timing" | "market" | "performance";

interface Alert {
  id: number;
  type: AlertType;
  title: string;
  description: string;
  actionLabel?: string;
  time: string;
  read: boolean;
  priority: "high" | "medium" | "low";
}

const alerts: Alert[] = [
  {
    id: 1,
    type: "trending",
    title: "Trending Hook Alert",
    description: '"Is this the market correction we\'ve been waiting for?" is getting 3x more engagement this week.',
    actionLabel: "Use This Hook",
    time: "2 hours ago",
    read: false,
    priority: "high",
  },
  {
    id: 2,
    type: "timing",
    title: "Best Posting Time",
    description: "Your audience is most active right now! This is a great time to post content.",
    actionLabel: "Create Post",
    time: "Just now",
    read: false,
    priority: "high",
  },
  {
    id: 3,
    type: "market",
    title: "Market Shift Detected",
    description: "Interest rates dropped 0.25% today. Great opportunity for rate-related content!",
    actionLabel: "Generate Content",
    time: "4 hours ago",
    read: false,
    priority: "medium",
  },
  {
    id: 4,
    type: "performance",
    title: "Content Going Viral",
    description: 'Your reel "Luxury Loft Tour" has 2x more views than usual. Consider boosting it!',
    actionLabel: "View Analytics",
    time: "6 hours ago",
    read: true,
    priority: "medium",
  },
  {
    id: 5,
    type: "trending",
    title: "New Trending Topic",
    description: '"First-time buyer tips" content is trending in your area with 45% higher engagement.',
    actionLabel: "Create Content",
    time: "1 day ago",
    read: true,
    priority: "low",
  },
  {
    id: 6,
    type: "market",
    title: "Local Market Update",
    description: "Home prices in Downtown increased 5% this month. Share this update with your audience!",
    actionLabel: "Share Update",
    time: "2 days ago",
    read: true,
    priority: "low",
  },
];

const alertPreferences = [
  { id: "trending", label: "Trending Hooks", description: "Get notified when hooks are performing well", icon: TrendingUp },
  { id: "timing", label: "Best Posting Times", description: "Alerts when your audience is most active", icon: Clock },
  { id: "market", label: "Market Shifts", description: "Interest rate changes, price trends, inventory", icon: DollarSign },
  { id: "performance", label: "Performance Alerts", description: "When your content performs above average", icon: Sparkles },
];

export default function SmartAlerts() {
  const [activeFilter, setActiveFilter] = useState<AlertType | "all">("all");
  const [alertList, setAlertList] = useState(alerts);
  const [preferences, setPreferences] = useState<Record<string, boolean>>({
    trending: true,
    timing: true,
    market: true,
    performance: true,
  });

  const filteredAlerts = alertList.filter(
    (alert) => activeFilter === "all" || alert.type === activeFilter
  );

  const unreadCount = alertList.filter((a) => !a.read).length;

  const getAlertIcon = (type: AlertType) => {
    switch (type) {
      case "trending":
        return TrendingUp;
      case "timing":
        return Clock;
      case "market":
        return DollarSign;
      case "performance":
        return Sparkles;
    }
  };

  const getAlertColor = (type: AlertType) => {
    switch (type) {
      case "trending":
        return "text-accent bg-accent/10";
      case "timing":
        return "text-success bg-success/10";
      case "market":
        return "text-info bg-info/10";
      case "performance":
        return "text-pink-500 bg-pink-500/10";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-l-accent";
      case "medium":
        return "border-l-info";
      default:
        return "border-l-muted";
    }
  };

  const markAsRead = (id: number) => {
    setAlertList((prev) =>
      prev.map((alert) => (alert.id === id ? { ...alert, read: true } : alert))
    );
  };

  const dismissAlert = (id: number) => {
    setAlertList((prev) => prev.filter((alert) => alert.id !== id));
  };

  const markAllAsRead = () => {
    setAlertList((prev) => prev.map((alert) => ({ ...alert, read: true })));
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="relative">
              <Bell className="w-8 h-8 text-accent" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Smart Alerts</h1>
              <p className="text-muted-foreground">AI-powered notifications to boost your content</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={markAllAsRead}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Mark All Read
            </Button>
          </div>
        </motion.div>

        {/* Filter Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            {[
              { value: "all", label: "All", icon: Bell },
              { value: "trending", label: "Trending", icon: TrendingUp },
              { value: "timing", label: "Timing", icon: Clock },
              { value: "market", label: "Market", icon: DollarSign },
              { value: "performance", label: "Performance", icon: Sparkles },
            ].map((filter) => (
              <Button
                key={filter.value}
                variant={activeFilter === filter.value ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveFilter(filter.value as AlertType | "all")}
                className="flex-shrink-0"
              >
                <filter.icon className="w-4 h-4 mr-2" />
                {filter.label}
              </Button>
            ))}
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Alerts List */}
          <div className="lg:col-span-2 space-y-3">
            <AnimatePresence mode="popLayout">
              {filteredAlerts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-12"
                >
                  <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">No alerts</h3>
                  <p className="text-muted-foreground">You're all caught up!</p>
                </motion.div>
              ) : (
                filteredAlerts.map((alert, index) => {
                  const Icon = getAlertIcon(alert.type);
                  return (
                    <motion.div
                      key={alert.id}
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card
                        className={`border-l-4 ${getPriorityColor(alert.priority)} ${
                          !alert.read ? "bg-accent/5" : ""
                        }`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className={`p-2 rounded-lg ${getAlertColor(alert.type)}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-semibold text-foreground">{alert.title}</h3>
                                {!alert.read && (
                                  <span className="w-2 h-2 bg-accent rounded-full" />
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mb-3">{alert.description}</p>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-muted-foreground">{alert.time}</span>
                                <div className="flex items-center gap-2">
                                  {alert.actionLabel && (
                                    <Button
                                      size="sm"
                                      variant="default"
                                      onClick={() => markAsRead(alert.id)}
                                    >
                                      {alert.actionLabel}
                                    </Button>
                                  )}
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onClick={() => dismissAlert(alert.id)}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </div>

          {/* Settings Panel */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Alert Preferences
                </CardTitle>
                <CardDescription>Choose what alerts you want to receive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {alertPreferences.map((pref) => (
                  <div key={pref.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-lg bg-secondary">
                        <pref.icon className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground">{pref.label}</div>
                        <div className="text-xs text-muted-foreground">{pref.description}</div>
                      </div>
                    </div>
                    <Switch
                      checked={preferences[pref.id]}
                      onCheckedChange={(checked) =>
                        setPreferences((prev) => ({ ...prev, [pref.id]: checked }))
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Alert Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: "Trending hooks used", value: "12", color: "text-accent" },
                  { label: "Optimal times caught", value: "8", color: "text-success" },
                  { label: "Market updates shared", value: "5", color: "text-info" },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30">
                    <span className="text-sm text-muted-foreground">{stat.label}</span>
                    <span className={`font-bold ${stat.color}`}>{stat.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
