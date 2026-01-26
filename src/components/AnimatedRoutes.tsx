import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PageTransition } from "@/components/PageTransition";
import Index from "@/pages/Index";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import VerifyEmail from "@/pages/VerifyEmail";
import Welcome from "@/pages/Welcome";
import Dashboard from "@/pages/Dashboard";
import CreateContent from "@/pages/CreateContent";
import ContentCalendar from "@/pages/ContentCalendar";
import SavedContent from "@/pages/SavedContent";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import Integrations from "@/pages/Integrations";
import Updates from "@/pages/Updates";
import About from "@/pages/About";
import Blog from "@/pages/Blog";
import Careers from "@/pages/Careers";
import Contact from "@/pages/Contact";
import Documentation from "@/pages/Documentation";
import HelpCenter from "@/pages/HelpCenter";
import Community from "@/pages/Community";
import Templates from "@/pages/Templates";
import Security from "@/pages/Security";
import Features from "@/pages/Features";
import Pricing from "@/pages/Pricing";

import Analytics from "@/pages/Analytics";
import NeighborhoodMap from "@/pages/NeighborhoodMap";
import MediaLibrary from "@/pages/MediaLibrary";
import PerformanceHistory from "@/pages/PerformanceHistory";
import SmartAlerts from "@/pages/SmartAlerts";
import TemplateLibrary from "@/pages/TemplateLibrary";
import BulkScheduling from "@/pages/BulkScheduling";
import ContentSuggestions from "@/pages/ContentSuggestions";
import ListingAgent from "@/pages/ListingAgent";
import ZillowIntegration from "@/pages/ZillowIntegration";
import MLSIntegration from "@/pages/MLSIntegration";
import RealtorComIntegration from "@/pages/RealtorComIntegration";
import VideoGenerator from "@/pages/VideoGenerator";
import AIReels from "@/pages/AIReels";
import AIReelsQueue from "@/pages/AIReelsQueue";
import PowerUps from "@/pages/PowerUps";
import BrainPage from "@/pages/Brain";
import Settings from "@/pages/Settings";
import BillingHistory from "@/pages/BillingHistory";
import AdminRatings from "@/pages/AdminRatings";
import AdminUsers from "@/pages/AdminUsers";
import AdminAuditLogs from "@/pages/AdminAuditLogs";
import AdminVideoAnalytics from "@/pages/AdminVideoAnalytics";
import AdminAIReelsOps from "@/pages/AdminAIReelsOps";
import AdminInsightsAnalytics from "@/pages/AdminInsightsAnalytics";
import AdminDataHealth from "@/pages/AdminDataHealth";
import LeadPage from "@/pages/LeadPage";
import NotFound from "@/pages/NotFound";

export function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <Routes location={location} key={location.pathname}>
        {/* Public routes */}
        <Route
          path="/"
          element={
            <PageTransition>
              <Index />
            </PageTransition>
          }
        />
        <Route
          path="/login"
          element={
            <PageTransition>
              <Login />
            </PageTransition>
          }
        />
        <Route
          path="/signup"
          element={
            <PageTransition>
              <Signup />
            </PageTransition>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PageTransition>
              <ForgotPassword />
            </PageTransition>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PageTransition>
              <ResetPassword />
            </PageTransition>
          }
        />
        <Route
          path="/verify-email"
          element={
            <PageTransition>
              <VerifyEmail />
            </PageTransition>
          }
        />
        <Route
          path="/privacy"
          element={
            <PageTransition>
              <PrivacyPolicy />
            </PageTransition>
          }
        />
        <Route
          path="/terms"
          element={
            <PageTransition>
              <TermsOfService />
            </PageTransition>
          }
        />
        <Route
          path="/integrations"
          element={
            <PageTransition>
              <Integrations />
            </PageTransition>
          }
        />
        <Route
          path="/updates"
          element={
            <PageTransition>
              <Updates />
            </PageTransition>
          }
        />
        <Route
          path="/about"
          element={
            <PageTransition>
              <About />
            </PageTransition>
          }
        />
        <Route
          path="/blog"
          element={
            <PageTransition>
              <Blog />
            </PageTransition>
          }
        />
        <Route
          path="/careers"
          element={
            <PageTransition>
              <Careers />
            </PageTransition>
          }
        />
        <Route
          path="/contact"
          element={
            <PageTransition>
              <Contact />
            </PageTransition>
          }
        />
        <Route
          path="/docs"
          element={
            <PageTransition>
              <Documentation />
            </PageTransition>
          }
        />
        <Route
          path="/help"
          element={
            <PageTransition>
              <HelpCenter />
            </PageTransition>
          }
        />
        <Route
          path="/community"
          element={
            <PageTransition>
              <Community />
            </PageTransition>
          }
        />
        <Route
          path="/templates"
          element={
            <PageTransition>
              <Templates />
            </PageTransition>
          }
        />
        <Route
          path="/security"
          element={
            <PageTransition>
              <Security />
            </PageTransition>
          }
        />
        <Route
          path="/features"
          element={
            <PageTransition>
              <Features />
            </PageTransition>
          }
        />
        <Route
          path="/pricing"
          element={
            <PageTransition>
              <Pricing />
            </PageTransition>
          }
        />
        {/* Lead page (public, no auth) */}
        <Route
          path="/l/:slug"
          element={
            <PageTransition>
              <LeadPage />
            </PageTransition>
          }
        />
        <Route
          path="/welcome"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Welcome />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Dashboard />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/create"
          element={
            <ProtectedRoute>
              <PageTransition>
                <CreateContent />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/scheduled"
          element={
            <ProtectedRoute>
              <PageTransition>
                <ContentCalendar />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/saved"
          element={
            <ProtectedRoute>
              <PageTransition>
                <SavedContent />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/analytics"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Analytics />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/map"
          element={
            <ProtectedRoute>
              <PageTransition>
                <NeighborhoodMap />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/media"
          element={
            <ProtectedRoute>
              <PageTransition>
                <MediaLibrary />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/performance"
          element={
            <ProtectedRoute>
              <PageTransition>
                <PerformanceHistory />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/alerts"
          element={
            <ProtectedRoute>
              <PageTransition>
                <SmartAlerts />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/templates"
          element={
            <ProtectedRoute>
              <PageTransition>
                <TemplateLibrary />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/bulk"
          element={
            <ProtectedRoute>
              <PageTransition>
                <BulkScheduling />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/suggestions"
          element={
            <ProtectedRoute>
              <PageTransition>
                <ContentSuggestions />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/listing-agent"
          element={
            <ProtectedRoute>
              <PageTransition>
                <ListingAgent />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/zillow"
          element={
            <ProtectedRoute>
              <PageTransition>
                <ZillowIntegration />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/mls"
          element={
            <ProtectedRoute>
              <PageTransition>
                <MLSIntegration />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/realtor"
          element={
            <ProtectedRoute>
              <PageTransition>
                <RealtorComIntegration />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/video"
          element={
            <ProtectedRoute>
              <PageTransition>
                <VideoGenerator />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/ai-reels"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AIReels />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/ai-reels/queue"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AIReelsQueue />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/power-ups"
          element={
            <ProtectedRoute>
              <PageTransition>
                <PowerUps />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/brain"
          element={
            <ProtectedRoute>
              <PageTransition>
                <BrainPage />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/settings"
          element={
            <ProtectedRoute>
              <PageTransition>
                <Settings />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/billing"
          element={
            <ProtectedRoute>
              <PageTransition>
                <BillingHistory />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        {/* Admin routes */}
        <Route
          path="/admin/ratings"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminRatings />
              </PageTransition>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/users"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminUsers />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/audit"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminAuditLogs />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/video-analytics"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminVideoAnalytics />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/ai-reels-ops"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminAIReelsOps />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/insights-analytics"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminInsightsAnalytics />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/data-health"
          element={
            <ProtectedRoute>
              <PageTransition>
                <AdminDataHealth />
              </PageTransition>
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <PageTransition>
              <NotFound />
            </PageTransition>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}
