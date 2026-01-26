import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { RatingDialog } from "@/components/feedback/RatingDialog";
import {
  LayoutDashboard,
  Calendar,
  Palette,
  BarChart3,
  ChevronLeft,
  ArrowLeft,
  ChevronRight,
  LogOut,
  Bell,
  Search,
  Loader2,
  PlusCircle,
  FolderOpen,
  Map,
  TrendingUp,
  Layout,
  Sparkles,
  CalendarPlus,
  Home,
  MoreHorizontal,
  X,
  ChevronUp,
  ChevronDown,
  Video,
  Brain,
  Lock,
  Settings,
  FlaskConical,
  Lightbulb,
  Link2,
  Database,
  Globe,
  User,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { triggerHaptic } from "@/hooks/use-haptic";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { GlobalSearch } from "./GlobalSearch";
import { MobileSearch } from "./MobileSearch";
import { NotificationPanel } from "@/components/notifications/NotificationPanel";
import { PostingStatusToast } from "@/components/content/PostingStatusToast";
import { ProfileCompleteCelebration } from "@/components/onboarding/ProfileCompleteCelebration";
import { TrialActivationBanner, TrialNudges } from "@/components/trial";
import { useUserProgress } from "@/hooks/use-user-progress";
import { useProfileCompleteness } from "@/hooks/use-profile-completeness";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useUserProfile } from "@/hooks/use-user-profile";
import { Progress } from "@/components/ui/progress";
import { isDemoAccount } from "@/hooks/use-subscription";
import realtoraLogo from "@/assets/realtora-logo.png";

// ============================================
// ============================================
// BEST-IN-CLASS 4-ITEM NAVIGATION STRUCTURE
// Cleaner than Buffer, Later, Canva, Hootsuite
// ============================================

// DESKTOP: 4 Core items (always visible)
const coreNavItems = [
  { icon: LayoutDashboard, label: "Home", href: "/dashboard" },
  { icon: PlusCircle, label: "Create", href: "/dashboard/create" },
  { icon: Calendar, label: "Scheduled", href: "/dashboard/scheduled" },
  { icon: BarChart3, label: "Results", href: "/dashboard/analytics" },
];

// DESKTOP: Tools section (collapsible, organized)
const toolsNavItems = [
  { icon: FolderOpen, label: "Media", href: "/dashboard/media" },
  { icon: Video, label: "Video", href: "/dashboard/video" },
  { icon: Brain, label: "Brain", href: "/dashboard/brain", requiresFirstPost: true },
  { icon: Sparkles, label: "Power-Ups", href: "/dashboard/power-ups" },
];

// DESKTOP: Listings section (listing-related tools)
const listingsNavItems = [
  { icon: Home, label: "Listing Agent", href: "/dashboard/listing-agent" },
  { icon: Link2, label: "Zillow Import", href: "/dashboard/zillow" },
  { icon: Database, label: "MLS Import", href: "/dashboard/mls" },
  { icon: Globe, label: "Realtor.com", href: "/dashboard/realtor" },
];

// DESKTOP: More section (settings & extras)
const moreNavItems = [
  { icon: Lightbulb, label: "AI Suggestions", href: "/dashboard/suggestions" },
  { icon: TrendingUp, label: "Performance", href: "/dashboard/performance", requiresFirstPost: true },
  { icon: Bell, label: "Alerts", href: "/dashboard/alerts" },
  { icon: Map, label: "Map", href: "/dashboard/map" },
  { icon: Layout, label: "Templates", href: "/dashboard/templates", requiresFirstPost: true },
  { icon: CalendarPlus, label: "Bulk Schedule", href: "/dashboard/bulk", requiresFirstPost: true },
  { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

// MOBILE: Secondary items in "More" drawer (organized by category)
const mobileToolsCategory = [
  { icon: FolderOpen, label: "Media Library", href: "/dashboard/media", description: "Photos & videos" },
  { icon: Video, label: "Video Generator", href: "/dashboard/video", description: "AI slideshow videos" },
  { icon: Sparkles, label: "Power-Ups", href: "/dashboard/power-ups", description: "Quick AI actions" },
  { icon: Brain, label: "AI Brain", href: "/dashboard/brain", description: "Learning & preferences", requiresFirstPost: true },
];

const mobileInsightsCategory = [
  { icon: Lightbulb, label: "AI Suggestions", href: "/dashboard/suggestions", description: "Content ideas & hooks" },
  { icon: TrendingUp, label: "Performance", href: "/dashboard/performance", description: "Engagement trends", requiresFirstPost: true },
  { icon: Bell, label: "Smart Alerts", href: "/dashboard/alerts", description: "Trending hooks" },
  { icon: Map, label: "Neighborhood Map", href: "/dashboard/map", description: "Local content ideas" },
];

const mobileListingsCategory = [
  { icon: Home, label: "Listing Agent", href: "/dashboard/listing-agent", description: "Generate listing content" },
  { icon: Link2, label: "Zillow Import", href: "/dashboard/zillow", description: "Coming soon" },
  { icon: Database, label: "MLS Import", href: "/dashboard/mls", description: "Coming soon" },
  { icon: Globe, label: "Realtor.com", href: "/dashboard/realtor", description: "Coming soon" },
];

const mobileMoreCategory = [
  { icon: Layout, label: "Templates", href: "/dashboard/templates", description: "Content layouts", requiresFirstPost: true },
  { icon: CalendarPlus, label: "Bulk Schedule", href: "/dashboard/bulk", description: "Schedule multiple", requiresFirstPost: true },
  { icon: Settings, label: "Settings", href: "/dashboard/settings", description: "Account & notifications" },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showCompleteCelebration, setShowCompleteCelebration] = useState(false);
  const [prevPercentage, setPrevPercentage] = useState<number | null>(null);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const isMobile = useIsMobile();
  const { hasFirstPost } = useUserProgress();
  const { profile, loading: loadingProfile } = useUserProfile();
  const { percentage: profilePercentage, missingFields, isLoading: loadingCompleteness } = useProfileCompleteness();

  // Detect when profile reaches 100% completion
  useEffect(() => {
    if (!loadingCompleteness && prevPercentage !== null) {
      // Check if we just went from <100 to 100
      if (prevPercentage < 100 && profilePercentage === 100) {
        // Check if we haven't shown this celebration before
        const hasSeenCelebration = localStorage.getItem('realtora_profile_complete_celebrated');
        if (!hasSeenCelebration) {
          setShowCompleteCelebration(true);
          localStorage.setItem('realtora_profile_complete_celebrated', 'true');
        }
      }
    }
    if (!loadingCompleteness) {
      setPrevPercentage(profilePercentage);
    }
  }, [profilePercentage, loadingCompleteness, prevPercentage]);

  // State for collapsible sections
  const [toolsExpanded, setToolsExpanded] = useState(true);
  const [listingsExpanded, setListingsExpanded] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(false);

  // Close more menu on route change
  useEffect(() => {
    setShowMoreMenu(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const getInitials = () => {
    if (profile?.display_name) {
      return profile.display_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  // Check if any secondary item is active (for mobile More button highlight)
  const allMobileSecondary = [...mobileToolsCategory, ...mobileInsightsCategory, ...mobileListingsCategory, ...mobileMoreCategory];
  const isSecondaryActive = allMobileSecondary.some(item => location.pathname === item.href);

  // Check if a nav item is locked (requires first post but user hasn't posted yet)
  const isItemLocked = (item: { requiresFirstPost?: boolean }) => {
    return item.requiresFirstPost && !hasFirstPost;
  };

  // Helper to render nav items
  const renderNavItem = (item: { icon: any; label: string; href: string; requiresFirstPost?: boolean; badge?: string }) => {
    const isActive = location.pathname === item.href;
    const locked = isItemLocked(item);
    
    if (locked) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>
            <div className="group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 text-muted-foreground/50 cursor-not-allowed">
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="text-sm font-medium whitespace-nowrap overflow-hidden flex items-center gap-2"
                  >
                    {item.label}
                    <Lock className="w-3 h-3" />
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Unlocks after your first post</p>
          </TooltipContent>
        </Tooltip>
      );
    }
    
    return (
      <Link
        key={item.href}
        to={item.href}
        className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
          isActive
            ? "bg-gradient-primary text-white shadow-glow"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary/80"
        }`}
      >
        <item.icon className={`w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110`} />
        <AnimatePresence>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              className="text-sm font-medium whitespace-nowrap overflow-hidden flex items-center gap-2"
            >
              {item.label}
              {item.badge && (
                <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4 bg-accent/20 text-accent">
                  {item.badge}
                </Badge>
              )}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    );
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-background flex relative box-border">
      {/* Subtle background mesh */}
      <div className="fixed inset-0 bg-mesh opacity-30 pointer-events-none z-0" />
      
      {/* Desktop Sidebar */}
      {!isMobile && (
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 80 : 260 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="fixed left-0 top-0 h-screen bg-card/80 backdrop-blur-xl border-r border-border/50 flex flex-col z-40"
        >
          {/* Logo */}
          <div className="p-4 border-b border-border/50">
            <Link to="/" className="flex items-center gap-3">
              <div className="relative">
                <img src={realtoraLogo} alt="RealTora AI" className="w-10 h-10 rounded-xl shadow-lg flex-shrink-0" />
                <div className="absolute inset-0 rounded-xl bg-gradient-primary opacity-0 hover:opacity-20 transition-opacity" />
              </div>
              <AnimatePresence>
                {!collapsed && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="flex flex-col overflow-hidden"
                  >
                    <span className="text-lg font-bold text-foreground whitespace-nowrap font-display">
                      Real<span className="text-gradient-hero">Tora</span> AI
                    </span>
                    <span className="text-[10px] text-success font-medium flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                      Automated
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </Link>
          </div>

          {/* Navigation - Organized Sections */}
          <nav className="flex-1 p-3 overflow-y-auto" data-tour="sidebar-nav">
            {/* MAIN - Always visible, 4 core items */}
            <div className="space-y-1 mb-4">
              {!collapsed && (
                <p className="px-3 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  Main
                </p>
              )}
              {coreNavItems.map(renderNavItem)}
            </div>

            {/* TOOLS - Collapsible section */}
            <div className="mb-4">
              {!collapsed ? (
                <button
                  onClick={() => setToolsExpanded(!toolsExpanded)}
                  className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  <span>Tools</span>
                  <motion.div animate={{ rotate: toolsExpanded ? 180 : 0 }}>
                    <ChevronUp className="w-3 h-3" />
                  </motion.div>
                </button>
              ) : (
                <div className="w-full border-t border-border/30 my-2" />
              )}
              <AnimatePresence initial={false}>
                {(toolsExpanded || collapsed) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {toolsNavItems.map(renderNavItem)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* LISTINGS - Collapsible section */}
            <div className="mb-4">
              {!collapsed ? (
                <button
                  onClick={() => setListingsExpanded(!listingsExpanded)}
                  className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  <span>Listings</span>
                  <motion.div animate={{ rotate: listingsExpanded ? 180 : 0 }}>
                    <ChevronUp className="w-3 h-3" />
                  </motion.div>
                </button>
              ) : (
                <div className="w-full border-t border-border/30 my-2" />
              )}
              <AnimatePresence initial={false}>
                {(listingsExpanded || collapsed) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {listingsNavItems.map(renderNavItem)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* MORE - Collapsible section */}
            <div>
              {!collapsed ? (
                <button
                  onClick={() => setMoreExpanded(!moreExpanded)}
                  className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                >
                  <span>More</span>
                  <motion.div animate={{ rotate: moreExpanded ? 180 : 0 }}>
                    <ChevronUp className="w-3 h-3" />
                  </motion.div>
                </button>
              ) : (
                <div className="w-full border-t border-border/30 my-2" />
              )}
              <AnimatePresence initial={false}>
                {(moreExpanded || collapsed) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="space-y-1 overflow-hidden"
                  >
                    {moreNavItems.map(renderNavItem)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Profile Setup Progress - Only show if not 100% */}
          {!loadingCompleteness && profilePercentage < 100 && (
            <div className="mx-3 mb-3">
              <AnimatePresence>
                {!collapsed ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <Link to="/dashboard/settings">
                      <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors cursor-pointer">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-foreground">Profile Setup</span>
                          <span className="text-xs font-bold text-primary">{profilePercentage}%</span>
                        </div>
                        <Progress value={profilePercentage} className="h-1.5 mb-2" />
                        {missingFields.length > 0 && (
                          <p className="text-[10px] text-muted-foreground">
                            Add {missingFields[0].toLowerCase()} to improve
                          </p>
                        )}
                      </div>
                    </Link>
                  </motion.div>
                ) : (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link to="/dashboard/settings">
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="relative w-10 h-10 mx-auto cursor-pointer"
                        >
                          <svg className="w-10 h-10 -rotate-90">
                            <circle
                              cx="20"
                              cy="20"
                              r="16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                              className="text-muted/30"
                            />
                            <circle
                              cx="20"
                              cy="20"
                              r="16"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="3"
                              strokeDasharray={100}
                              strokeDashoffset={100 - profilePercentage}
                              strokeLinecap="round"
                              className="text-primary transition-all duration-500"
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-primary">
                            {profilePercentage}%
                          </span>
                        </motion.div>
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      <p>Profile {profilePercentage}% complete</p>
                      {missingFields.length > 0 && (
                        <p className="text-xs text-muted-foreground">Add {missingFields[0].toLowerCase()}</p>
                      )}
                    </TooltipContent>
                  </Tooltip>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Sleek Collapse Toggle */}
          <motion.button
            onClick={() => {
              triggerHaptic('light');
              setCollapsed(!collapsed);
            }}
            className="absolute -right-3 top-1/2 -translate-y-1/2 w-5 h-10 bg-gradient-to-b from-secondary to-muted border border-border/30 rounded-full flex items-center justify-center shadow-md hover:shadow-lg hover:from-primary/20 hover:to-primary/10 transition-all duration-200 cursor-pointer group"
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.9 }}
            title={collapsed ? "Expand" : "Collapse"}
          >
            <motion.div
              animate={{ rotate: collapsed ? 0 : 180 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronRight className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
            </motion.div>
          </motion.button>
        </motion.aside>
      )}

      {/* Main Content */}
      <div
        className="flex-1 flex flex-col transition-all duration-300 w-full max-w-full overflow-x-hidden relative z-10 box-border"
        style={{ marginLeft: isMobile ? 0 : (collapsed ? 80 : 260) }}
      >
        {/* Top Header - Optimized for mobile & tablet, no text overlap */}
        <header className="h-14 md:h-16 bg-card/60 backdrop-blur-2xl border-b border-border/50 sticky top-0 z-30 flex items-center justify-between px-3 md:px-4 lg:px-6 pt-[env(safe-area-inset-top,0)] gap-2 w-full max-w-full overflow-hidden box-border">
          {/* Mobile Logo - Constrained width */}
          {isMobile && (
            <Link to="/" className="flex items-center gap-2 flex-shrink-0 min-w-0">
              <img src={realtoraLogo} alt="RealTora AI" className="w-7 h-7 rounded-lg shadow-md flex-shrink-0" />
              <span className="text-sm font-bold text-foreground font-display truncate">
                Real<span className="text-gradient-hero">Tora</span>
              </span>
            </Link>
          )}

          {/* Desktop Search */}
          {!isMobile && (
            <div className="flex items-center gap-4">
              <GlobalSearch />
            </div>
          )}

          {/* Right Actions - Compact on mobile */}
          <div className="flex items-center gap-1 md:gap-2 lg:gap-3 flex-shrink-0 min-w-0">
            
            {/* Mobile Search Button */}
            {isMobile && (
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 flex-shrink-0"
                onClick={() => {
                  triggerHaptic('light');
                  setShowMobileSearch(true);
                }}
              >
                <Search className="w-4 h-4" />
              </Button>
            )}
            <ThemeToggle />
            {/* Notifications - hidden on mobile, shown in dropdown instead */}
            <div className="hidden md:block">
              <NotificationPanel />
            </div>
            <div className="w-px h-6 bg-border/50 hidden md:block" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-1.5 md:gap-2 lg:gap-3 h-auto py-1.5 px-1.5 md:px-2 hover:bg-muted/50 min-w-0">
                  {loadingProfile ? (
                    <div className="flex items-center gap-2 md:gap-3">
                      <Skeleton className="w-7 h-7 md:w-8 md:h-8 rounded-full" />
                      <div className="hidden sm:block space-y-1.5">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  ) : (
                    <>
                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt="Avatar"
                          className="w-7 h-7 md:w-8 md:h-8 rounded-full object-cover ring-2 ring-primary/20"
                        />
                      ) : (
                        <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-gradient-primary flex items-center justify-center text-white text-xs md:text-sm font-semibold shadow-glow">
                          {getInitials()}
                        </div>
                      )}
                      <div className="hidden lg:block text-left min-w-0 max-w-[140px]">
                        <div className="text-sm font-medium text-foreground truncate">
                          {profile?.display_name || user?.email?.split("@")[0] || "Agent"}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {profile?.title || "Real Estate Agent"}
                        </div>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden lg:block flex-shrink-0" />
                    </>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-popover border border-border shadow-lg z-50">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {profile?.display_name || user?.email?.split("@")[0] || "Agent"}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {/* Notifications - mobile only */}
                <DropdownMenuItem asChild className="md:hidden">
                  <Link to="/dashboard/alerts" className="flex items-center cursor-pointer">
                    <Bell className="mr-2 h-4 w-4" />
                    <span>Notifications</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/settings" className="flex items-center cursor-pointer">
                    <User className="mr-2 h-4 w-4" />
                    <span>Profile</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/dashboard/settings" className="flex items-center cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleSignOut}
                  className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className={`flex-1 p-4 md:p-6 ${isMobile ? 'pb-28' : ''}`}>
          {/* Trial Activation Banner & Nudges */}
          <div className="space-y-3 mb-4">
            <TrialActivationBanner />
            <TrialNudges />
          </div>
          {children}
        </main>
      </div>

      {/* Mobile Search Panel */}
      <MobileSearch isOpen={showMobileSearch} onClose={() => setShowMobileSearch(false)} />

      {/* Mobile Bottom Navigation - Clean & Smart */}
      {isMobile && (
        <>
          {/* More Menu Overlay */}
          <AnimatePresence>
            {showMoreMenu && (
              <>
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowMoreMenu(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                />
                
                {/* Menu Panel */}
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  className="fixed bottom-0 left-0 right-0 w-full max-w-[100vw] bg-card rounded-t-3xl z-50 max-h-[70vh] overflow-hidden"
                >
                  {/* Handle */}
                  <div className="flex justify-center py-3">
                    <div className="w-10 h-1 bg-muted-foreground/30 rounded-full" />
                  </div>
                  
                  {/* Header */}
                  <div className="flex items-center justify-between px-5 pb-3 border-b border-border/50">
                    <h3 className="text-lg font-semibold text-foreground">More Features</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowMoreMenu(false)}
                      className="h-8 w-8"
                    >
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                  
                  {/* Menu Items - Organized by Category */}
                  <div className="px-4 pb-4 overflow-y-auto max-h-[50vh] space-y-4">
                    {/* Tools Category */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                        Tools
                      </p>
                      <div className="space-y-2">
                        {mobileToolsCategory.map((item) => {
                          const isActive = location.pathname === item.href;
                          const locked = isItemLocked(item);
                          
                          if (locked) {
                            return (
                              <div
                                key={item.href}
                                className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/30 opacity-60 cursor-not-allowed"
                              >
                                <div className="p-2 rounded-xl bg-muted">
                                  <item.icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-muted-foreground flex items-center gap-2 text-sm">
                                    {item.label}
                                    <Lock className="w-3 h-3" />
                                  </p>
                                  <p className="text-xs text-muted-foreground">Unlocks after first post</p>
                                </div>
                              </div>
                            );
                          }
                          
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              onClick={() => {
                                triggerHaptic('light');
                                setShowMoreMenu(false);
                              }}
                              className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                                isActive
                                  ? "bg-primary/10 border border-primary/30"
                                  : "bg-secondary/50 hover:bg-secondary active:scale-[0.98]"
                              }`}
                            >
                              <div className={`p-2 rounded-xl ${isActive ? "bg-primary text-white" : "bg-muted"}`}>
                                <item.icon className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className={`font-medium text-sm ${isActive ? "text-primary" : "text-foreground"}`}>
                                  {item.label}
                                </p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* Insights Category */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                        Insights
                      </p>
                      <div className="space-y-2">
                        {mobileInsightsCategory.map((item) => {
                          const isActive = location.pathname === item.href;
                          const locked = isItemLocked(item);
                          
                          if (locked) {
                            return (
                              <div
                                key={item.href}
                                className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/30 opacity-60 cursor-not-allowed"
                              >
                                <div className="p-2 rounded-xl bg-muted">
                                  <item.icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-muted-foreground flex items-center gap-2 text-sm">
                                    {item.label}
                                    <Lock className="w-3 h-3" />
                                  </p>
                                  <p className="text-xs text-muted-foreground">Unlocks after first post</p>
                                </div>
                              </div>
                            );
                          }
                          
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              onClick={() => {
                                triggerHaptic('light');
                                setShowMoreMenu(false);
                              }}
                              className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                                isActive
                                  ? "bg-primary/10 border border-primary/30"
                                  : "bg-secondary/50 hover:bg-secondary active:scale-[0.98]"
                              }`}
                            >
                              <div className={`p-2 rounded-xl ${isActive ? "bg-primary text-white" : "bg-muted"}`}>
                                <item.icon className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className={`font-medium text-sm ${isActive ? "text-primary" : "text-foreground"}`}>
                                  {item.label}
                                </p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* Listings Category */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                        Listings
                      </p>
                      <div className="space-y-2">
                        {mobileListingsCategory.map((item) => {
                          const isActive = location.pathname === item.href;
                          
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              onClick={() => {
                                triggerHaptic('light');
                                setShowMoreMenu(false);
                              }}
                              className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                                isActive
                                  ? "bg-primary/10 border border-primary/30"
                                  : "bg-secondary/50 hover:bg-secondary active:scale-[0.98]"
                              }`}
                            >
                              <div className={`p-2 rounded-xl ${isActive ? "bg-primary text-white" : "bg-muted"}`}>
                                <item.icon className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className={`font-medium text-sm ${isActive ? "text-primary" : "text-foreground"}`}>
                                  {item.label}
                                </p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* More Category */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                        More
                      </p>
                      <div className="space-y-2">
                        {mobileMoreCategory.map((item) => {
                          const isActive = location.pathname === item.href;
                          const locked = isItemLocked(item);
                          
                          if (locked) {
                            return (
                              <div
                                key={item.href}
                                className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/30 opacity-60 cursor-not-allowed"
                              >
                                <div className="p-2 rounded-xl bg-muted">
                                  <item.icon className="w-5 h-5" />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-muted-foreground flex items-center gap-2 text-sm">
                                    {item.label}
                                    <Lock className="w-3 h-3" />
                                  </p>
                                  <p className="text-xs text-muted-foreground">Unlocks after first post</p>
                                </div>
                              </div>
                            );
                          }
                          
                          return (
                            <Link
                              key={item.href}
                              to={item.href}
                              onClick={() => {
                                triggerHaptic('light');
                                setShowMoreMenu(false);
                              }}
                              className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${
                                isActive
                                  ? "bg-primary/10 border border-primary/30"
                                  : "bg-secondary/50 hover:bg-secondary active:scale-[0.98]"
                              }`}
                            >
                              <div className={`p-2 rounded-xl ${isActive ? "bg-primary text-white" : "bg-muted"}`}>
                                <item.icon className="w-5 h-5" />
                              </div>
                              <div className="flex-1">
                                <p className={`font-medium text-sm ${isActive ? "text-primary" : "text-foreground"}`}>
                                  {item.label}
                                </p>
                                <p className="text-xs text-muted-foreground">{item.description}</p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Profile Setup Progress - Mobile */}
                  {!loadingCompleteness && profilePercentage < 100 && (
                    <div className="px-4 pb-4">
                      <Link 
                        to="/dashboard/settings"
                        onClick={() => {
                          triggerHaptic('light');
                          setShowMoreMenu(false);
                        }}
                      >
                        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-foreground">Complete Your Profile</span>
                            <span className="text-sm font-bold text-primary">{profilePercentage}%</span>
                          </div>
                          <Progress value={profilePercentage} className="h-2 mb-2" />
                          {missingFields.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              Add {missingFields[0].toLowerCase()} to unlock personalized content
                            </p>
                          )}
                        </div>
                      </Link>
                    </div>
                  )}

                  {/* Sign Out */}
                  <div className="p-4 border-t border-border/50">
                    <Button
                      variant="ghost"
                      onClick={handleSignOut}
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="w-5 h-5 mr-3" />
                      Sign Out
                    </Button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          {/* Bottom Navigation Bar - Optimized spacing, no overlap */}
          <nav className="fixed bottom-0 left-0 right-0 w-full max-w-[100vw] bg-card/95 backdrop-blur-2xl border-t border-border/50 z-30 pb-[env(safe-area-inset-bottom,0)]">
            <div className="flex items-center justify-around h-16 px-1 relative max-w-md mx-auto w-full">
              {/* Contextual Back Button - Shows when not on main dashboard */}
              <AnimatePresence mode="wait">
                {location.pathname !== "/dashboard" ? (
                  <motion.button
                    key="back"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                    onClick={() => {
                      triggerHaptic('light');
                      navigate(-1);
                    }}
                    className="flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-2xl transition-all min-w-[56px] text-muted-foreground active:scale-90"
                    aria-label="Go back"
                  >
                    <div className="p-1.5">
                      <ArrowLeft className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-medium">Back</span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="home"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <Link
                      to="/dashboard"
                      onClick={() => triggerHaptic('light')}
                      className="flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-2xl transition-all min-w-[56px] text-primary"
                    >
                      <motion.div
                        animate={{ scale: 1.1 }}
                        className="p-1.5 rounded-xl bg-primary/10"
                      >
                        <LayoutDashboard className="w-5 h-5" />
                      </motion.div>
                      <span className="text-[10px] font-medium">Home</span>
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scheduled */}
              <Link
                to="/dashboard/scheduled"
                onClick={() => triggerHaptic('light')}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-2xl transition-all min-w-[56px] ${
                  location.pathname === "/dashboard/scheduled"
                    ? "text-primary"
                    : "text-muted-foreground active:scale-90"
                }`}
              >
                <motion.div
                  animate={location.pathname === "/dashboard/scheduled" ? { scale: 1.1 } : { scale: 1 }}
                  className={location.pathname === "/dashboard/scheduled" ? "p-1.5 rounded-xl bg-primary/10" : "p-1.5"}
                >
                  <Calendar className="w-5 h-5" />
                </motion.div>
                <span className="text-[10px] font-medium truncate">Schedule</span>
              </Link>

              {/* Floating Create Button */}
              <div className="relative -mt-6">
                <Link
                  to="/dashboard/create"
                  onClick={() => triggerHaptic('medium')}
                  className="block"
                >
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all ${
                      location.pathname === "/dashboard/create"
                        ? "bg-primary shadow-primary/40"
                        : "bg-gradient-primary shadow-glow"
                    }`}
                  >
                    <PlusCircle className="w-6 h-6 text-white" />
                  </motion.div>
                </Link>
                <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-primary whitespace-nowrap">
                  Create
                </span>
              </div>

              {/* Results */}
              <Link
                to="/dashboard/analytics"
                onClick={() => triggerHaptic('light')}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-2xl transition-all min-w-[56px] ${
                  location.pathname === "/dashboard/analytics"
                    ? "text-primary"
                    : "text-muted-foreground active:scale-90"
                }`}
              >
                <motion.div
                  animate={location.pathname === "/dashboard/analytics" ? { scale: 1.1 } : { scale: 1 }}
                  className={location.pathname === "/dashboard/analytics" ? "p-1.5 rounded-xl bg-primary/10" : "p-1.5"}
                >
                  <BarChart3 className="w-5 h-5" />
                </motion.div>
                <span className="text-[10px] font-medium">Results</span>
              </Link>

              {/* More */}
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setShowMoreMenu(true);
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-2 rounded-2xl transition-all min-w-[56px] ${
                  isSecondaryActive || showMoreMenu
                    ? "text-primary"
                    : "text-muted-foreground active:scale-90"
                }`}
              >
                <motion.div
                  animate={isSecondaryActive || showMoreMenu ? { scale: 1.1 } : { scale: 1 }}
                  className={isSecondaryActive || showMoreMenu ? "p-1.5 rounded-xl bg-primary/10" : "p-1.5"}
                >
                  <MoreHorizontal className="w-5 h-5" />
                </motion.div>
                <span className="text-[10px] font-medium">More</span>
              </button>
            </div>
          </nav>
        </>
      )}

      {/* Real-time posting status toast */}
      <PostingStatusToast />

      {/* Periodic Rating Dialog */}
      <RatingDialog />

      {/* Profile Complete Celebration */}
      <ProfileCompleteCelebration 
        isOpen={showCompleteCelebration} 
        onClose={() => setShowCompleteCelebration(false)} 
      />
    </div>
  );
}
