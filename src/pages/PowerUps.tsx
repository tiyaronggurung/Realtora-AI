import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Zap, Search, Filter, ArrowLeft, Star, Lock, Crown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PowerUpCard } from "@/components/power-ups/PowerUpCard";
import { PowerUpExecutionModal } from "@/components/power-ups/PowerUpExecutionModal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { usePinnedPowerUps } from "@/hooks/use-pinned-power-ups";
import { usePowerUpAccess } from "@/hooks/use-power-up-access";

interface PowerUpDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  action_type: string;
  config: Record<string, unknown>;
}

const tierFilters = [
  { value: "all", label: "All" },
  { value: "basic", label: "Quick" },
  { value: "smart", label: "AI Smart" },
  { value: "multi-step", label: "Pro" },
];

// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function PowerUps() {
  const navigate = useNavigate();
  const [powerUps, setPowerUps] = useState<PowerUpDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPowerUp, setSelectedPowerUp] = useState<PowerUpDefinition | null>(null);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("all");
  const { isPinned, togglePin, pinnedPowerUps } = usePinnedPowerUps();
  const { isLocked, getLockedReason, getAccessLevel, trialGenerationsUsed, trialGenerationsRemaining, isTrialLimitReached } = usePowerUpAccess();

  useEffect(() => {
    fetchPowerUps();
  }, []);

  const fetchPowerUps = async () => {
    const { data, error } = await supabase
      .from("power_up_definitions")
      .select("*")
      .order("sort_order", { ascending: true });

    if (!error && data) {
      setPowerUps(data as PowerUpDefinition[]);
    }
    setLoading(false);
  };

  const filteredPowerUps = powerUps.filter((pu) => {
    const matchesSearch =
      pu.name.toLowerCase().includes(search.toLowerCase()) ||
      pu.description.toLowerCase().includes(search.toLowerCase());
    const matchesTier = tierFilter === "all" || pu.tier === tierFilter;
    return matchesSearch && matchesTier;
  });

  const groupedPowerUps = {
    basic: filteredPowerUps.filter((pu) => pu.tier === "basic"),
    smart: filteredPowerUps.filter((pu) => pu.tier === "smart"),
    "multi-step": filteredPowerUps.filter((pu) => pu.tier === "multi-step"),
  };

  const handleBack = () => {
    navigate("/dashboard");
  };

  const handleLockedClick = () => {
    navigate("/dashboard/settings?tab=billing");
  };

  const handlePowerUpClick = (powerUp: PowerUpDefinition) => {
    if (isLocked(powerUp.tier)) {
      handleLockedClick();
    } else {
      setSelectedPowerUp(powerUp);
    }
  };

  const accessLevel = getAccessLevel();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
          className="flex flex-col gap-4"
        >
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="shrink-0 -ml-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Zap className="w-6 h-6 text-accent" />
                Power-Ups
              </h1>
              <p className="text-muted-foreground text-sm mt-0.5">
                One-click content generation shortcuts
              </p>
            </div>
          </div>

          {/* Access Level Banner */}
          {accessLevel !== "full" && accessLevel !== "pro" && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6, ease: calmEasing }}
              className={cn(
                "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-lg",
                isTrialLimitReached
                  ? "bg-destructive/10 border border-destructive/20"
                  : accessLevel === "trial" 
                    ? "bg-accent/10 border border-accent/20"
                    : "bg-muted border border-border"
              )}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  {isTrialLimitReached ? (
                    <Lock className="w-4 h-4 text-destructive" />
                  ) : accessLevel === "trial" ? (
                    <Zap className="w-4 h-4 text-accent" />
                  ) : (
                    <Crown className="w-4 h-4 text-purple-500" />
                  )}
                  <span className="text-sm font-medium">
                    {isTrialLimitReached
                      ? "Trial limit reached"
                      : accessLevel === "trial" 
                        ? "Trial Access"
                        : "Free Plan"}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {isTrialLimitReached
                    ? "You've used all 60 trial generations. Upgrade to Pro for unlimited access."
                    : accessLevel === "trial" 
                      ? `${trialGenerationsUsed}/60 generations used · ${trialGenerationsRemaining} remaining`
                      : "Unlock AI-powered actions with a free trial or upgrade to Pro."}
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => navigate("/dashboard/settings?tab=billing")}
                className={cn(
                  isTrialLimitReached || accessLevel === "trial" 
                    ? "bg-purple-500 hover:bg-purple-600"
                    : "bg-accent hover:bg-accent/90"
                )}
              >
                {isTrialLimitReached || accessLevel === "trial" ? "Upgrade to Pro" : "Start Free Trial"}
              </Button>
            </motion.div>
          )}

          {/* Search and Filters */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.6, ease: calmEasing }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search power-ups..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-card"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto py-1 scrollbar-hide">
              {tierFilters.map((filter) => (
                <Button
                  key={filter.value}
                  variant={tierFilter === filter.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTierFilter(filter.value)}
                  className={cn(
                    "whitespace-nowrap",
                    tierFilter === filter.value && "bg-accent hover:bg-accent/90"
                  )}
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* Pinned Favorites */}
        {pinnedPowerUps.length > 0 && tierFilter === "all" && !search && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6, ease: calmEasing }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              <h2 className="font-semibold text-muted-foreground">Your Favorites</h2>
              <span className="text-xs text-muted-foreground/60">({pinnedPowerUps.length}/6)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {pinnedPowerUps.map((powerUp) => (
                <PowerUpCard
                  key={powerUp.id}
                  {...powerUp}
                  compact
                  isPinned
                  onTogglePin={togglePin}
                  showPinButton={!isLocked(powerUp.tier)}
                  onClick={() => handlePowerUpClick(powerUp)}
                  isLocked={isLocked(powerUp.tier)}
                  lockedReason={getLockedReason(powerUp.tier)}
                  onLockedClick={handleLockedClick}
                />
              ))}
            </div>
          </motion.section>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="h-[120px] rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Quick Actions */}
            {groupedPowerUps.basic.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.7, ease: calmEasing }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Quick Actions</h2>
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                    Instant
                  </Badge>
                  <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600 border-green-500/20">
                    Free
                  </Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {groupedPowerUps.basic.map((powerUp) => (
                    <PowerUpCard
                      key={powerUp.id}
                      {...powerUp}
                      compact
                      isPinned={isPinned(powerUp.id)}
                      onTogglePin={togglePin}
                      showPinButton
                      onClick={() => handlePowerUpClick(powerUp)}
                      isLocked={isLocked(powerUp.tier)}
                      lockedReason={getLockedReason(powerUp.tier)}
                      onLockedClick={handleLockedClick}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {/* AI Smart Content */}
            {groupedPowerUps.smart.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35, duration: 0.7, ease: calmEasing }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">AI Smart Content</h2>
                  <Badge variant="outline" className="bg-accent/10 text-accent border-accent/20 text-xs">
                    AI-Powered
                  </Badge>
                  {accessLevel === "free" && (
                    <Badge variant="outline" className="text-xs bg-accent/10 text-accent border-accent/20">
                      <Lock className="w-3 h-3 mr-1" />
                      Trial
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {groupedPowerUps.smart.map((powerUp) => (
                    <PowerUpCard
                      key={powerUp.id}
                      {...powerUp}
                      compact
                      isPinned={isPinned(powerUp.id)}
                      onTogglePin={!isLocked(powerUp.tier) ? togglePin : undefined}
                      showPinButton={!isLocked(powerUp.tier)}
                      onClick={() => handlePowerUpClick(powerUp)}
                      isLocked={isLocked(powerUp.tier)}
                      lockedReason={getLockedReason(powerUp.tier)}
                      onLockedClick={handleLockedClick}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {/* Pro Multi-Step */}
            {groupedPowerUps["multi-step"].length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.7, ease: calmEasing }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">Pro Content Packs</h2>
                  <Badge variant="outline" className="bg-purple-500/10 text-purple-500 border-purple-500/20 text-xs">
                    Multi-Step
                  </Badge>
                  {(accessLevel === "free" || accessLevel === "trial") && (
                    <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-500 border-purple-500/20">
                      <Crown className="w-3 h-3 mr-1" />
                      Pro Only
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {groupedPowerUps["multi-step"].map((powerUp) => (
                    <PowerUpCard
                      key={powerUp.id}
                      {...powerUp}
                      compact
                      isPinned={isPinned(powerUp.id)}
                      onTogglePin={!isLocked(powerUp.tier) ? togglePin : undefined}
                      showPinButton={!isLocked(powerUp.tier)}
                      onClick={() => handlePowerUpClick(powerUp)}
                      isLocked={isLocked(powerUp.tier)}
                      lockedReason={getLockedReason(powerUp.tier)}
                      onLockedClick={handleLockedClick}
                    />
                  ))}
                </div>
              </motion.section>
            )}

            {filteredPowerUps.length === 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.5, ease: calmEasing }}
                className="text-center py-16"
              >
                <Filter className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">No power-ups match your filters</p>
                <Button
                  variant="link"
                  onClick={() => {
                    setSearch("");
                    setTierFilter("all");
                  }}
                  className="mt-2"
                >
                  Clear filters
                </Button>
              </motion.div>
            )}
          </div>
        )}
      </div>

      <PowerUpExecutionModal
        powerUp={selectedPowerUp}
        open={!!selectedPowerUp}
        onOpenChange={(open) => !open && setSelectedPowerUp(null)}
      />
    </div>
  );
}
