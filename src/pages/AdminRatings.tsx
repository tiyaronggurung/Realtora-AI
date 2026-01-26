import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useAdmin } from "@/hooks/use-admin";
import { Navigate } from "react-router-dom";
import { Star, Users, TrendingUp, Calendar, Loader2, ShieldAlert } from "lucide-react";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface RatingData {
  id: string;
  user_id: string;
  rating: number;
  feedback: string | null;
  created_at: string;
}

interface RatingStats {
  totalRatings: number;
  averageRating: number;
  ratingDistribution: { rating: number; count: number }[];
  recentRatings: RatingData[];
}

const COLORS = ["#ef4444", "#f97316", "#eab308", "#84cc16", "#22c55e"];

export default function AdminRatings() {
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [stats, setStats] = useState<RatingStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAdmin) {
      fetchRatingStats();
    }
  }, [isAdmin]);

  const fetchRatingStats = async () => {
    try {
      // Fetch all ratings - admin policy allows this
      const { data: ratings, error } = await supabase
        .from("app_ratings")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching ratings:", error);
        return;
      }

      if (!ratings || ratings.length === 0) {
        setStats({
          totalRatings: 0,
          averageRating: 0,
          ratingDistribution: [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: 0 })),
          recentRatings: [],
        });
        setLoading(false);
        return;
      }

      // Calculate statistics
      const totalRatings = ratings.length;
      const averageRating = ratings.reduce((acc, r) => acc + r.rating, 0) / totalRatings;

      // Calculate distribution
      const distribution = [1, 2, 3, 4, 5].map((rating) => ({
        rating,
        count: ratings.filter((r) => r.rating === rating).length,
      }));

      setStats({
        totalRatings,
        averageRating,
        ratingDistribution: distribution,
        recentRatings: ratings.slice(0, 10),
      });
    } catch (err) {
      console.error("Error in fetchRatingStats:", err);
    } finally {
      setLoading(false);
    }
  };

  if (adminLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  const getRatingLabel = (rating: number) => {
    switch (rating) {
      case 1: return "Poor";
      case 2: return "Fair";
      case 3: return "Good";
      case 4: return "Very Good";
      case 5: return "Excellent";
      default: return "Unknown";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-primary">
            <ShieldAlert className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Rating Analytics</h1>
            <p className="text-muted-foreground">Admin dashboard for app ratings</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : stats ? (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Total Ratings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-foreground">{stats.totalRatings}</p>
                </CardContent>
              </Card>

              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Star className="w-4 h-4" />
                    Average Rating
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <p className="text-3xl font-bold text-foreground">
                      {stats.averageRating.toFixed(1)}
                    </p>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= Math.round(stats.averageRating)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Satisfaction Rate
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-foreground">
                    {stats.totalRatings > 0
                      ? Math.round(
                          (stats.ratingDistribution
                            .filter((d) => d.rating >= 4)
                            .reduce((acc, d) => acc + d.count, 0) /
                            stats.totalRatings) *
                            100
                        )
                      : 0}
                    %
                  </p>
                  <p className="text-xs text-muted-foreground">4+ star ratings</p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bar Chart */}
              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader>
                  <CardTitle>Rating Distribution</CardTitle>
                  <CardDescription>Number of ratings per star level</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.ratingDistribution}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis
                          dataKey="rating"
                          tickFormatter={(value) => `${value}★`}
                          stroke="hsl(var(--muted-foreground))"
                        />
                        <YAxis stroke="hsl(var(--muted-foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                          labelFormatter={(value) => `${value} Stars`}
                        />
                        <Bar
                          dataKey="count"
                          fill="hsl(var(--primary))"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Pie Chart */}
              <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader>
                  <CardTitle>Rating Breakdown</CardTitle>
                  <CardDescription>Percentage of each rating</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.ratingDistribution.filter((d) => d.count > 0)}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="count"
                          label={({ rating, count }) =>
                            count > 0 ? `${rating}★ (${count})` : ""
                          }
                        >
                          {stats.ratingDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Ratings */}
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Recent Ratings
                </CardTitle>
                <CardDescription>Latest user feedback</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.recentRatings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No ratings yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {stats.recentRatings.map((rating) => (
                      <div
                        key={rating.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-secondary/30"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-4 h-4 ${
                                  star <= rating.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-muted-foreground/30"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-sm font-medium text-foreground">
                            {getRatingLabel(rating.rating)}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(rating.created_at), "MMM d, yyyy 'at' h:mm a")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            Failed to load rating statistics
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
