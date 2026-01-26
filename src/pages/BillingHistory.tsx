import { motion } from "framer-motion";
import { 
  ArrowLeft, 
  FileText, 
  CheckCircle2, 
  Clock,
  CreditCard,
  Receipt,
  Sparkles,
  XCircle,
  PlayCircle,
  PauseCircle,
  RotateCcw,
  AlertCircle,
  Inbox
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

interface BillingEvent {
  id: string;
  user_id: string;
  event_type: string;
  description: string;
  amount: number;
  currency: string;
  tier: string | null;
  status: string;
  invoice_id: string | null;
  payment_method: string | null;
  metadata: any;
  created_at: string;
}

// Map event types to icons
const getEventIcon = (eventType: string) => {
  switch (eventType) {
    case 'trial_started':
      return PlayCircle;
    case 'subscription_cancelled':
      return XCircle;
    case 'subscription_paused':
      return PauseCircle;
    case 'subscription_reactivated':
      return RotateCcw;
    case 'payment_success':
      return CheckCircle2;
    case 'payment_failed':
      return AlertCircle;
    default:
      return Sparkles;
  }
};

// Map event types to colors
const getEventColor = (eventType: string) => {
  switch (eventType) {
    case 'trial_started':
    case 'subscription_reactivated':
      return 'bg-primary/10 text-primary';
    case 'subscription_cancelled':
      return 'bg-destructive/10 text-destructive';
    case 'subscription_paused':
      return 'bg-accent/10 text-accent';
    case 'payment_success':
      return 'bg-primary/10 text-primary';
    case 'payment_failed':
      return 'bg-destructive/10 text-destructive';
    default:
      return 'bg-accent/10 text-accent';
  }
};

// Get status badge
const getStatusBadge = (status: string) => {
  switch (status) {
    case 'completed':
      return { color: 'bg-primary/10 text-primary', icon: CheckCircle2, label: 'Completed' };
    case 'pending':
      return { color: 'bg-accent/10 text-accent', icon: Clock, label: 'Pending' };
    case 'failed':
      return { color: 'bg-destructive/10 text-destructive', icon: AlertCircle, label: 'Failed' };
    default:
      return { color: 'bg-secondary text-muted-foreground', icon: Clock, label: status };
  }
};

export default function BillingHistory() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [events, setEvents] = useState<BillingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBillingEvents() {
      if (!user?.id) return;

      try {
        const { data, error } = await supabase
          .from('billing_events' as any)
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setEvents((data as unknown as BillingEvent[]) || []);
      } catch (error) {
        console.error('Error fetching billing events:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchBillingEvents();
  }, [user?.id]);

  // Calculate total amount paid
  const totalPaid = events
    .filter(e => e.event_type === 'payment_success')
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-4"
        >
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/dashboard/settings")}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Billing History</h1>
            <p className="text-muted-foreground text-sm">
              View your subscription changes and billing events
            </p>
          </div>
        </motion.div>

        {/* Summary Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/20">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center">
                    <Receipt className="w-6 h-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Paid</p>
                    <p className="text-2xl font-bold text-foreground">
                      ${totalPaid.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <CreditCard className="w-4 h-4" />
                  <span>{events.length} events</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Events List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="w-4 h-4 text-accent" />
                Billing Events
              </CardTitle>
              <CardDescription>
                Your subscription and billing activity
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-4 space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="w-10 h-10 rounded-lg" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : events.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                    <Inbox className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="font-medium text-foreground mb-1">No billing history yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Your subscription changes and payments will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {events.map((event, index) => {
                    const IconComponent = getEventIcon(event.event_type);
                    const iconColor = getEventColor(event.event_type);
                    const statusBadge = getStatusBadge(event.status);
                    const StatusIcon = statusBadge.icon;

                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * index }}
                        className="flex items-center justify-between p-4 hover:bg-secondary/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconColor}`}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-foreground">
                                {event.description}
                              </span>
                              <Badge 
                                variant="secondary" 
                                className={`text-xs border-0 ${statusBadge.color}`}
                              >
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {statusBadge.label}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(event.created_at), 'MMM d, yyyy • h:mm a')}
                              {event.invoice_id && ` • ${event.invoice_id}`}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {event.amount > 0 ? (
                            <p className="font-semibold text-foreground">
                              ${event.amount.toFixed(2)}
                            </p>
                          ) : (
                            <p className="text-sm text-muted-foreground">$0.00</p>
                          )}
                          {event.tier && (
                            <p className="text-xs text-muted-foreground capitalize">
                              {event.tier === 'pro' ? 'Pro Agent' : event.tier === 'agency' ? 'Agency' : event.tier}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Help Text */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-center text-sm text-muted-foreground"
        >
          Need help with billing? <a href="mailto:support@realtora.ai" className="text-accent hover:underline">Contact support</a>
        </motion.p>
      </div>
    </DashboardLayout>
  );
}
