import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, AlertCircle, ZoomIn } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { AreaMapStat, MapLayer, GeoLevel } from "@/hooks/use-map-performance-data";

interface PerformanceMapViewProps {
  areas: AreaMapStat[];
  layer: MapLayer;
  showOpportunities: boolean;
  onAreaSelect: (area: AreaMapStat) => void;
  selectedArea: AreaMapStat | null;
  isLoading?: boolean;
  fallbackMessage?: string;
  onAutoLevelChange?: (newLevel: GeoLevel) => void;
}

// ========================================
// CONSTANTS & CONFIGS
// ========================================

// Maximum points to render before auto-switching to coarser level
const MAX_POINTS_PER_VIEW = 300;

// Color scales for different layers
const LAYER_COLOR_SCALES: Record<MapLayer, { low: string; mid: string; high: string }> = {
  posting_density: { low: "#93c5fd", mid: "#3b82f6", high: "#1d4ed8" },
  engagement_intensity: { low: "#86efac", mid: "#22c55e", high: "#15803d" },
  active_creators: { low: "#c4b5fd", mid: "#8b5cf6", high: "#6d28d9" },
  your_rank: { low: "#fcd34d", mid: "#f59e0b", high: "#d97706" },
};

// Layer labels for tooltips
const LAYER_LABELS: Record<MapLayer, string> = {
  posting_density: "Posts",
  engagement_intensity: "Engagement",
  active_creators: "Creators",
  your_rank: "Avg Views",
};

// ========================================
// HELPER FUNCTIONS (pure, memoizable)
// ========================================

function getLayerValue(area: AreaMapStat, layer: MapLayer): number {
  switch (layer) {
    case "posting_density":
      return area.posts_count;
    case "engagement_intensity":
      return area.avg_engagement_rate * 100;
    case "active_creators":
      return area.active_users;
    case "your_rank":
      return area.avg_views;
    default:
      return area.posts_count;
  }
}

function getCircleRadius(value: number, maxValue: number, baseRadius: number = 15): number {
  const normalized = Math.min(value / Math.max(maxValue, 1), 1);
  return baseRadius + normalized * 25;
}

function interpolateColor(value: number, maxValue: number, colors: { low: string; mid: string; high: string }): string {
  const ratio = Math.min(value / Math.max(maxValue, 1), 1);
  
  if (ratio < 0.5) {
    return colors.low;
  } else if (ratio < 0.75) {
    return colors.mid;
  }
  return colors.high;
}

// Format numbers with K/M suffix
function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

// ========================================
// MEMOIZED CIRCLE STYLE COMPUTATION
// ========================================

interface CircleStyle {
  radius: number;
  fillColor: string;
  color: string;
  weight: number;
  opacity: number;
  fillOpacity: number;
}

function computeCircleStyles(
  areas: AreaMapStat[],
  layer: MapLayer,
  showOpportunities: boolean,
  selectedAreaKey: string | null
): Map<string, CircleStyle> {
  const styles = new Map<string, CircleStyle>();
  const colors = LAYER_COLOR_SCALES[layer];
  
  if (areas.length === 0) return styles;
  
  // Calculate max value for scaling
  const values = areas.map(a => getLayerValue(a, layer));
  const maxValue = Math.max(...values);
  
  areas.forEach(area => {
    const value = getLayerValue(area, layer);
    const radius = getCircleRadius(value, maxValue);
    const fillColor = interpolateColor(value, maxValue, colors);
    
    let borderColor = fillColor;
    let borderWeight = 2;
    
    if (showOpportunities) {
      if (area.is_opportunity) {
        borderColor = "#22c55e";
        borderWeight = 3;
      } else if (area.is_oversaturated) {
        borderColor = "#f97316";
        borderWeight = 3;
      }
    }
    
    const isSelected = selectedAreaKey === area.area_key;
    
    styles.set(area.area_key, {
      radius: isSelected ? radius + 5 : radius,
      fillColor,
      color: isSelected ? "#000" : borderColor,
      weight: isSelected ? 3 : borderWeight,
      opacity: isSelected ? 1 : 0.8,
      fillOpacity: isSelected ? 0.9 : 0.6,
    });
  });
  
  return styles;
}

// ========================================
// MAIN COMPONENT
// ========================================

export function PerformanceMapView({
  areas,
  layer,
  showOpportunities,
  onAreaSelect,
  selectedArea,
  isLoading = false,
  fallbackMessage,
  onAutoLevelChange,
}: PerformanceMapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const circlesRef = useRef<Map<string, L.CircleMarker>>(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [isOverPointLimit, setIsOverPointLimit] = useState(false);

  // Memoize circle styles to prevent recomputation on every render
  const circleStyles = useMemo(
    () => computeCircleStyles(areas, layer, showOpportunities, selectedArea?.area_key || null),
    [areas, layer, showOpportunities, selectedArea?.area_key]
  );

  // Check if we're over point limit and need to suggest coarser level
  useEffect(() => {
    if (areas.length > MAX_POINTS_PER_VIEW) {
      setIsOverPointLimit(true);
      // Auto-switch suggestion (parent component handles the actual switch)
      if (onAutoLevelChange && areas.length > 0) {
        const currentLevel = areas[0].level;
        if (currentLevel === "zipcode") {
          onAutoLevelChange("city");
        } else if (currentLevel === "city") {
          onAutoLevelChange("state");
        }
      }
    } else {
      setIsOverPointLimit(false);
    }
  }, [areas.length, onAutoLevelChange, areas]);

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [39.8283, -98.5795],
      zoom: 4,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(map);

    mapRef.current = map;
    setMapReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Memoized area click handler
  const handleAreaClick = useCallback((area: AreaMapStat) => {
    onAreaSelect(area);
  }, [onAreaSelect]);

  // Update circles when data, layer, or styles change
  useEffect(() => {
    if (!mapRef.current || !mapReady) return;

    const map = mapRef.current;
    
    // Clear existing circles
    circlesRef.current.forEach(circle => circle.remove());
    circlesRef.current.clear();

    if (areas.length === 0) return;

    // Limit points rendered for performance
    const areasToRender = areas.slice(0, MAX_POINTS_PER_VIEW);

    // Add circles for each area using pre-computed styles
    areasToRender.forEach(area => {
      if (!area.center) return;

      const style = circleStyles.get(area.area_key);
      if (!style) return;

      const circle = L.circleMarker([area.center.lat, area.center.lng], {
        radius: style.radius,
        fillColor: style.fillColor,
        color: style.color,
        weight: style.weight,
        opacity: style.opacity,
        fillOpacity: style.fillOpacity,
      });

      // Format value for tooltip
      const value = getLayerValue(area, layer);
      const formattedValue = layer === "engagement_intensity" 
        ? `${(area.avg_engagement_rate * 100).toFixed(1)}%`
        : formatNumber(value);

      circle.bindTooltip(`
        <div style="text-align: center; min-width: 100px;">
          <div style="font-weight: 600; margin-bottom: 2px;">${area.area_label}</div>
          <div style="font-size: 11px; color: #666;">${LAYER_LABELS[layer]}: ${formattedValue}</div>
        </div>
      `, { 
        direction: 'top',
        offset: [0, -style.radius],
      });

      circle.on('click', () => handleAreaClick(area));

      circle.addTo(map);
      circlesRef.current.set(area.area_key, circle);
    });

    // Fit bounds if we have areas
    const areasWithCoords = areasToRender.filter(a => a.center);
    if (areasWithCoords.length > 0) {
      const bounds = L.latLngBounds(areasWithCoords.map(a => [a.center!.lat, a.center!.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
    }
  }, [areas, layer, circleStyles, mapReady, handleAreaClick]);

  // Update selected circle styling efficiently
  useEffect(() => {
    if (!mapRef.current) return;

    circlesRef.current.forEach((circle, key) => {
      const style = circleStyles.get(key);
      if (!style) return;
      
      circle.setStyle({
        radius: style.radius,
        weight: style.weight,
        color: style.color,
        fillOpacity: style.fillOpacity,
      });
      
      if (selectedArea?.area_key === key) {
        circle.bringToFront();
      }
    });
  }, [selectedArea, circleStyles]);

  return (
    <div className="w-full h-[500px] rounded-xl overflow-hidden shadow-lg border border-border relative">
      <style>{`
        .leaflet-popup-content-wrapper {
          background: hsl(var(--card));
          color: hsl(var(--card-foreground));
          border-radius: 12px;
          box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2);
        }
        .leaflet-popup-tip {
          background: hsl(var(--card));
        }
        .leaflet-tooltip {
          background: hsl(var(--card));
          color: hsl(var(--card-foreground));
          border: 1px solid hsl(var(--border));
          border-radius: 8px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
          padding: 8px 12px;
        }
        .leaflet-tooltip-top:before {
          border-top-color: hsl(var(--border));
        }
        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
      
      {/* Fallback Message */}
      {fallbackMessage && (
        <div className="absolute top-3 left-3 z-[1000] max-w-[280px]">
          <Alert className="bg-amber-500/10 border-amber-500/30">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
              {fallbackMessage}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Point Limit Warning */}
      {isOverPointLimit && (
        <div className="absolute top-3 right-3 z-[1000] max-w-[220px]">
          <Alert className="bg-blue-500/10 border-blue-500/30">
            <ZoomIn className="w-4 h-4 text-blue-500" />
            <AlertDescription className="text-xs text-blue-700 dark:text-blue-400">
              Showing top {MAX_POINTS_PER_VIEW} areas for performance
            </AlertDescription>
          </Alert>
        </div>
      )}
      
      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[1000] bg-card/90 backdrop-blur-sm rounded-lg p-2 border border-border shadow-sm">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>Low</span>
          <div className="flex gap-0.5">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: LAYER_COLOR_SCALES[layer].low }}
            />
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: LAYER_COLOR_SCALES[layer].mid }}
            />
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: LAYER_COLOR_SCALES[layer].high }}
            />
          </div>
          <span>High</span>
          {showOpportunities && (
            <>
              <div className="w-px h-3 bg-border mx-1" />
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-green-500 bg-transparent" />
                <span>Opportunity</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-orange-500 bg-transparent" />
                <span>Saturated</span>
              </div>
            </>
          )}
        </div>
      </div>
      
      <div ref={mapContainerRef} className="w-full h-full" />
      
      {isLoading && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-[1000]">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading performance data...</p>
          </div>
        </div>
      )}
    </div>
  );
}
