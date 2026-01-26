import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProfileCompleteness } from "@/hooks/use-profile-completeness";
import { useMaintenanceMode } from "@/hooks/use-maintenance-mode";
import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// Tester account that can bypass maintenance mode
const TESTER_EMAIL = "tester@realtora.ai";

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, signOut } = useAuth();
  const { isComplete, isLoading: profileLoading } = useProfileCompleteness();
  const { isMaintenanceMode, message: maintenanceMessage, loading: maintenanceLoading } = useMaintenanceMode();
  const location = useLocation();
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Check if current user is the tester
  const isTester = user?.email?.toLowerCase() === TESTER_EMAIL;
  const shouldBlockUser = isMaintenanceMode && !isTester && !!user && !maintenanceLoading;

  // Auto sign-out non-tester users after 10 seconds during maintenance
  useEffect(() => {
    if (shouldBlockUser && !isSigningOut) {
      const timer = setTimeout(async () => {
        setIsSigningOut(true);
        toast.info("You've been signed out. We'll notify you when we're back online.");
        await signOut();
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [shouldBlockUser, signOut, isSigningOut]);

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Redirect to landing page when signed out
    return <Navigate to="/" replace />;
  }

  // Show loading while checking maintenance mode
  if (maintenanceLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Block non-tester users during maintenance mode
  if (shouldBlockUser) {
    return <MaintenanceGate message={maintenanceMessage} autoSignOutSeconds={10} />;
  }

  // Show loading while checking profile completeness
  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-muted-foreground">Setting up your experience...</p>
        </div>
      </div>
    );
  }

  // Redirect to onboarding if profile is incomplete (but not if already on welcome page)
  if (!isComplete && location.pathname !== "/welcome") {
    return <Navigate to="/welcome" replace />;
  }

  return <>{children}</>;
}
