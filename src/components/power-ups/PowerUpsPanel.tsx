import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Zap, ChevronRight, Clock, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PowerUpCard } from "./PowerUpCard";
import { PowerUpExecutionModal } from "./PowerUpExecutionModal";
import { SortablePinnedCard } from "./SortablePinnedCard";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useRecentPowerUps } from "@/hooks/use-recent-power-ups";
import { usePinnedPowerUps } from "@/hooks/use-pinned-power-ups";
import { usePowerUpAccess } from "@/hooks/use-power-up-access";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";

interface PowerUpDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "basic" | "smart" | "multi-step";
  action_type: string;
  config: Record<string, unknown>;
}

export function PowerUpsPanel() {
  const navigate = useNavigate();
  const [powerUps, setPowerUps] = useState<PowerUpDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPowerUp, setSelectedPowerUp] = useState<PowerUpDefinition | null>(null);
  const { recentPowerUps, loading: recentLoading } = useRecentPowerUps(3);
  const { pinnedPowerUps, loading: pinnedLoading, togglePin, isPinned, reorderPinned } = usePinnedPowerUps();
  const { isLocked, getLockedReason } = usePowerUpAccess();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchPowerUps();
  }, []);

  const fetchPowerUps = async () => {
    const { data, error } = await supabase
      .from("power_up_definitions")
      .select("*")
      .order("sort_order", { ascending: true })
      .limit(6);

    if (!error && data) {
      setPowerUps(data as PowerUpDefinition[]);
    }
    setLoading(false);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = pinnedPowerUps.findIndex((p) => p.id === active.id);
      const newIndex = pinnedPowerUps.findIndex((p) => p.id === over.id);
      const reordered = arrayMove(pinnedPowerUps, oldIndex, newIndex);
      reorderPinned(reordered);
    }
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

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Zap className="w-5 h-5 text-accent" />
            Quick Actions
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const hasRecentPowerUps = recentPowerUps.length > 0;
  const hasPinnedPowerUps = pinnedPowerUps.length > 0;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {/* Pinned Favorites Section with Drag & Drop */}
        {!pinnedLoading && hasPinnedPowerUps && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
              <span className="text-sm font-medium text-muted-foreground">
                Pinned Favorites
                <span className="ml-1.5 text-xs opacity-60">(drag to reorder)</span>
              </span>
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={pinnedPowerUps.map((p) => p.id)}
                strategy={horizontalListSortingStrategy}
              >
                <div className="flex gap-3 overflow-x-auto py-1 scrollbar-hide">
                  {pinnedPowerUps.map((powerUp) => (
                    <SortablePinnedCard
                      key={powerUp.id}
                      id={powerUp.id}
                      name={powerUp.name}
                      icon={powerUp.icon}
                      tier={powerUp.tier}
                      onClick={() => handlePowerUpClick(powerUp)}
                      onUnpin={togglePin}
                      isLocked={isLocked(powerUp.tier)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        )}

        {/* Recent Power-Ups Section */}
        {!recentLoading && hasRecentPowerUps && !hasPinnedPowerUps && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Recently Used</span>
            </div>
            <div className="flex gap-3 overflow-x-auto py-1 scrollbar-hide">
              {recentPowerUps.map((powerUp) => (
                <motion.div
                  key={powerUp.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-shrink-0"
                >
                  <PowerUpCard
                    {...powerUp}
                    onClick={() => handlePowerUpClick(powerUp)}
                    compact
                    isPinned={isPinned(powerUp.id)}
                    onTogglePin={togglePin}
                    showPinButton={!isLocked(powerUp.tier)}
                    isLocked={isLocked(powerUp.tier)}
                    lockedReason={getLockedReason(powerUp.tier)}
                    onLockedClick={handleLockedClick}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Main Quick Actions */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Zap className="w-5 h-5 text-accent" />
            Quick Actions
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dashboard/power-ups")}
            className="text-muted-foreground hover:text-foreground"
          >
            View All
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {powerUps.map((powerUp) => (
            <PowerUpCard
              key={powerUp.id}
              {...powerUp}
              onClick={() => handlePowerUpClick(powerUp)}
              isPinned={isPinned(powerUp.id)}
              onTogglePin={togglePin}
              showPinButton={!isLocked(powerUp.tier)}
              isLocked={isLocked(powerUp.tier)}
              lockedReason={getLockedReason(powerUp.tier)}
              onLockedClick={handleLockedClick}
            />
          ))}
        </div>
      </motion.div>

      <PowerUpExecutionModal
        powerUp={selectedPowerUp}
        open={!!selectedPowerUp}
        onOpenChange={(open) => !open && setSelectedPowerUp(null)}
      />
    </>
  );
}
