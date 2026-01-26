import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, TrendingUp, Sparkles, X, Navigation, Map, Loader2, Flame, BarChart3 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PerplexityResearch } from "@/components/content/PerplexityResearch";
import { AreaViralInsights } from "@/components/map/AreaViralInsights";
import { NeighborhoodMapView } from "@/components/map/NeighborhoodMapView";
import { PerformanceMapView } from "@/components/map/PerformanceMapView";
import { MapPerformanceControls } from "@/components/map/MapPerformanceControls";
import { AreaSnapshotPanel } from "@/components/map/AreaSnapshotPanel";
import { TopAreasList } from "@/components/map/TopAreasList";
import { SavedAreasList } from "@/components/map/SavedAreasList";
import { useNeighborhoods, Neighborhood } from "@/hooks/use-neighborhoods";
import { useMapPerformanceData, type GeoLevel, type MapLayer, type AreaMapStat } from "@/hooks/use-map-performance-data";
import { useBenchmarksMode, type BenchmarkPeriod } from "@/hooks/use-benchmarks-mode";
import { useMapAnalytics } from "@/hooks/use-map-analytics";
import { classifyOpportunityZone } from "@/hooks/use-map-performance-data";

type MapMode = "research" | "performance";

// Debounce delay for control changes (ms)
const CONTROL_DEBOUNCE_MS = 200;

// Custom hook for debounced state
function useDebouncedState<T>(initialValue: T, delay: number): [T, T, (value: T) => void] {
  const [immediateValue, setImmediateValue] = useState<T>(initialValue);
  const [debouncedValue, setDebouncedValue] = useState<T>(initialValue);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const setValue = useCallback((value: T) => {
    setImmediateValue(value);
    
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
  }, [delay]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return [immediateValue, debouncedValue, setValue];
}

export default function NeighborhoodMap() {
  // Research mode state (existing)
  const [selectedArea, setSelectedArea] = useState<Neighborhood | null>(null);
  const { neighborhoods, isLoading, addNeighborhood, removeNeighborhood, addQuickArea } = useNeighborhoods();

  // Performance mode state with debouncing for smooth interactions
  const [mapMode, setMapMode] = useState<MapMode>("performance");
  const [periodDays, debouncedPeriodDays, setPeriodDays] = useDebouncedState<BenchmarkPeriod>(30, CONTROL_DEBOUNCE_MS);
  const [geoLevel, debouncedGeoLevel, setGeoLevel] = useDebouncedState<GeoLevel>("city", CONTROL_DEBOUNCE_MS);
  const [layer, debouncedLayer, setLayer] = useDebouncedState<MapLayer>("posting_density", CONTROL_DEBOUNCE_MS);
  const [showOpportunities, setShowOpportunities] = useState(false);
  const [selectedPerformanceArea, setSelectedPerformanceArea] = useState<AreaMapStat | null>(null);

  const { isMockMode } = useBenchmarksMode();
  
  // Analytics tracking
  const {
    trackLayerChange,
    trackGeoLevelChange,
    trackPeriodChange,
    trackAreaClicked,
    trackTopAreaClicked,
    trackOpportunitiesToggled,
    trackModeSwitched,
  } = useMapAnalytics();

  // Fetch performance data using debounced values
  const { data: performanceData, isLoading: performanceLoading } = useMapPerformanceData({
    periodDays: debouncedPeriodDays,
    level: debouncedGeoLevel,
    layer: debouncedLayer,
    showOpportunities,
  });

  // Handle auto level change when too many points
  const handleAutoLevelChange = useCallback((newLevel: GeoLevel) => {
    setGeoLevel(newLevel);
  }, [setGeoLevel]);
  
  // Tracked control change handlers
  const handlePeriodChange = useCallback((newPeriod: BenchmarkPeriod) => {
    trackPeriodChange(periodDays, newPeriod, 'market_map');
    setPeriodDays(newPeriod);
  }, [periodDays, setPeriodDays, trackPeriodChange]);
  
  const handleGeoLevelChange = useCallback((newLevel: GeoLevel) => {
    trackGeoLevelChange(geoLevel, newLevel, 'market_map');
    setGeoLevel(newLevel);
  }, [geoLevel, setGeoLevel, trackGeoLevelChange]);
  
  const handleLayerChange = useCallback((newLayer: MapLayer) => {
    trackLayerChange(layer, newLayer, 'market_map');
    setLayer(newLayer);
  }, [layer, setLayer, trackLayerChange]);
  
  const handleOpportunitiesChange = useCallback((enabled: boolean) => {
    trackOpportunitiesToggled(enabled, 'market_map');
    setShowOpportunities(enabled);
  }, [trackOpportunitiesToggled]);
  
  const handleModeSwitch = useCallback((newMode: MapMode) => {
    trackModeSwitched(newMode, 'market_map');
    setMapMode(newMode);
  }, [trackModeSwitched]);
  
  // Handle area selection with analytics
  const handlePerformanceAreaSelect = useCallback((area: AreaMapStat) => {
    const opportunityType = classifyOpportunityZone(area, performanceData?.areas || []);
    trackAreaClicked(area, opportunityType, 'market_map');
    setSelectedPerformanceArea(area);
  }, [performanceData?.areas, trackAreaClicked]);
  
  // Handle top area click with analytics
  const handleTopAreaClick = useCallback((area: AreaMapStat, listType: 'engagement' | 'creators' | 'opportunity') => {
    trackTopAreaClicked(area, listType, 'market_map');
    setSelectedPerformanceArea(area);
  }, [trackTopAreaClicked]);

  const handleAddArea = async (city: string, zip: string) => {
    const newArea = await addNeighborhood(city, zip);
    if (newArea) {
      setSelectedArea(newArea);
    }
  };

  const handleRemoveArea = async (id: string) => {
    await removeNeighborhood(id);
    if (selectedArea?.id === id) {
      setSelectedArea(null);
    }
  };

  const handleQuickAdd = async (name: string, zip: string) => {
    const exists = neighborhoods.find(n => n.zip === zip);
    if (exists) {
      setSelectedArea(exists);
    } else {
      const newArea = await addQuickArea(name, zip);
      if (newArea) {
        setSelectedArea(newArea);
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {mapMode === "performance" ? "Performance Intelligence Map" : "Neighborhood Research"}
            </h1>
            <p className="text-muted-foreground">
              {mapMode === "performance" 
                ? "Visualize posting activity and engagement across areas" 
                : "Get real-time market insights for any zip code"}
            </p>
          </div>
          
          {/* Mode Toggle */}
          <div className="flex bg-secondary rounded-lg p-1">
            <Button
              variant={mapMode === "performance" ? "default" : "ghost"}
              size="sm"
              className="gap-2"
              onClick={() => handleModeSwitch("performance")}
            >
              <BarChart3 className="w-4 h-4" />
              Performance
            </Button>
            <Button
              variant={mapMode === "research" ? "default" : "ghost"}
              size="sm"
              className="gap-2"
              onClick={() => handleModeSwitch("research")}
            >
              <Map className="w-4 h-4" />
              Research
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {mapMode === "performance" ? (
            <motion.div
              key="performance"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Performance Controls */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <BarChart3 className="w-5 h-5 text-accent" />
                    Performance Layers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <MapPerformanceControls
                    periodDays={periodDays}
                    onPeriodChange={handlePeriodChange}
                    geoLevel={geoLevel}
                    onGeoLevelChange={handleGeoLevelChange}
                    layer={layer}
                    onLayerChange={handleLayerChange}
                    showOpportunities={showOpportunities}
                    onShowOpportunitiesChange={handleOpportunitiesChange}
                    isMockMode={isMockMode}
                    lastUpdated={performanceData?.areas[0]?.updated_at}
                  />
                </CardContent>
              </Card>

              {/* Map + Top Areas Side by Side on larger screens */}
              <div className="grid lg:grid-cols-4 gap-4">
                {/* Performance Map */}
                <Card className="relative lg:col-span-3">
                  <CardContent className="p-0">
                    <PerformanceMapView
                      areas={performanceData?.areas || []}
                      layer={debouncedLayer}
                      showOpportunities={showOpportunities}
                      onAreaSelect={handlePerformanceAreaSelect}
                      selectedArea={selectedPerformanceArea}
                      isLoading={performanceLoading}
                      fallbackMessage={performanceData?.meta.fallbackReason}
                      onAutoLevelChange={handleAutoLevelChange}
                    />
                    
                    {/* Area Snapshot Panel */}
                    <AreaSnapshotPanel
                      area={selectedPerformanceArea}
                      userOverlay={performanceData?.userOverlay}
                      allAreas={performanceData?.areas || []}
                      periodDays={debouncedPeriodDays}
                      onClose={() => setSelectedPerformanceArea(null)}
                      showOpportunities={showOpportunities}
                    />
                  </CardContent>
                </Card>

                {/* Top Areas List + Saved Areas */}
                <div className="lg:col-span-1 space-y-4">
                  <TopAreasList
                    areas={performanceData?.areas || []}
                    onAreaSelect={handleTopAreaClick}
                    selectedArea={selectedPerformanceArea}
                  />
                  
                  {/* Saved Areas with trends */}
                  <Card>
                    <SavedAreasList
                      onAreaClick={(area) => {
                        // Find matching performance area if exists
                        const matchingArea = performanceData?.areas.find(
                          a => a.area_key === area.zip || a.area_label.toLowerCase().includes(area.name.toLowerCase())
                        );
                        if (matchingArea) {
                          handlePerformanceAreaSelect(matchingArea);
                        }
                      }}
                    />
                  </Card>
                </div>
              </div>

              {/* Quick Stats Summary */}
              {performanceData && performanceData.areas.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-foreground">
                        {performanceData.areas.length}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Areas Tracked ({debouncedGeoLevel === "zipcode" ? "Zip Codes" : debouncedGeoLevel === "city" ? "Cities" : "States"})
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-foreground">
                        {performanceData.areas.reduce((sum, a) => sum + a.posts_count, 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-muted-foreground">Total Posts ({debouncedPeriodDays}d)</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-foreground">
                        {performanceData.areas.reduce((sum, a) => sum + a.active_users, 0).toLocaleString()}
                      </div>
                      <p className="text-xs text-muted-foreground">Active Creators</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-foreground">
                        {showOpportunities 
                          ? performanceData.areas.filter(a => a.is_opportunity).length
                          : `${(performanceData.areas.reduce((sum, a) => sum + a.avg_engagement_rate, 0) / performanceData.areas.length * 100).toFixed(1)}%`
                        }
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {showOpportunities ? "Opportunity Zones" : "Avg Engagement"}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="research"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Map Visualization */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <Map className="w-5 h-5 text-accent" />
                    Your Markets
                  </CardTitle>
                  <CardDescription>Use the search box on the map to add areas, click markers to select</CardDescription>
                </CardHeader>
                <CardContent>
                  <NeighborhoodMapView
                    neighborhoods={neighborhoods}
                    selectedArea={selectedArea}
                    onSelectArea={setSelectedArea}
                    onAddArea={handleAddArea}
                  />
                </CardContent>
              </Card>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Areas List */}
                <div className="lg:col-span-1 space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Navigation className="w-4 h-4 text-accent" />
                        Your Areas
                      </CardTitle>
                      <CardDescription>Select an area to research</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2 max-h-[500px] overflow-y-auto">
                      {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                          <Loader2 className="w-6 h-6 animate-spin text-accent" />
                        </div>
                      ) : (
                        <>
                          {neighborhoods.map((area) => (
                            <motion.div
                              key={area.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="group"
                            >
                              <button
                                onClick={() => setSelectedArea(area)}
                                className={`w-full flex items-center justify-between p-3 rounded-lg transition-all ${
                                  selectedArea?.id === area.id
                                    ? "bg-accent text-accent-foreground shadow-md"
                                    : "bg-secondary/50 hover:bg-secondary text-foreground"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                    selectedArea?.id === area.id
                                      ? "bg-accent-foreground/20"
                                      : "bg-accent/10"
                                  }`}>
                                    <MapPin className={`w-5 h-5 ${
                                      selectedArea?.id === area.id ? "text-accent-foreground" : "text-accent"
                                    }`} />
                                  </div>
                                  <div className="text-left">
                                    <div className="font-medium">{area.name}</div>
                                    <div className={`text-xs ${
                                      selectedArea?.id === area.id ? "text-accent-foreground/70" : "text-muted-foreground"
                                    }`}>
                                      ZIP: {area.zip || "N/A"}
                                    </div>
                                  </div>
                                </div>
                                {area.isCustom && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveArea(area.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/20 rounded transition-all"
                                  >
                                    <X className="w-4 h-4 text-destructive" />
                                  </button>
                                )}
                              </button>
                            </motion.div>
                          ))}

                          {neighborhoods.length === 0 && (
                            <div className="text-center py-8">
                              <MapPin className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                              <p className="text-sm text-muted-foreground">No areas yet</p>
                              <p className="text-xs text-muted-foreground">Use the search box on the map to add areas</p>
                            </div>
                          )}
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Quick Add Popular Areas */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm">Quick Add Popular Markets</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-2">
                        {[
                          { name: "Los Angeles", zip: "90001" },
                          { name: "New York", zip: "10001" },
                          { name: "Chicago", zip: "60601" },
                          { name: "Houston", zip: "77001" },
                          { name: "Phoenix", zip: "85001" },
                          { name: "San Diego", zip: "92101" },
                        ].map((city) => (
                          <Button
                            key={city.zip}
                            variant="outline"
                            size="sm"
                            className="text-xs"
                            onClick={() => handleQuickAdd(city.name, city.zip)}
                          >
                            {city.name}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Research Panel */}
                <div className="lg:col-span-2 space-y-6">
                  {selectedArea ? (
                    <motion.div
                      key={selectedArea.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                      {/* Area Header */}
                      <Card variant="accent">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div>
                              <CardTitle className="flex items-center gap-2 text-xl">
                                <MapPin className="w-6 h-6" />
                                {selectedArea.name}
                              </CardTitle>
                              <CardDescription className="text-base">
                                ZIP Code: {selectedArea.zip || "Not specified"}
                              </CardDescription>
                            </div>
                            <Badge variant="secondary" className="text-sm">
                              <TrendingUp className="w-3 h-3 mr-1" />
                              Live Data
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <Button variant="accent" className="w-full">
                            <Sparkles className="w-4 h-4 mr-2" />
                            Generate Content for {selectedArea.name}
                          </Button>
                        </CardContent>
                      </Card>

                      {/* Tabbed Research Panels */}
                      <Tabs defaultValue="viral" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-4">
                          <TabsTrigger value="viral" className="flex items-center gap-2">
                            <Flame className="w-4 h-4" />
                            Viral & Competitors
                          </TabsTrigger>
                          <TabsTrigger value="research" className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" />
                            Market Research
                          </TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="viral">
                          <AreaViralInsights 
                            location={selectedArea.name}
                            zipCode={selectedArea.zip}
                          />
                        </TabsContent>
                        
                        <TabsContent value="research">
                          <PerplexityResearch 
                            location={selectedArea.name}
                            zipCode={selectedArea.zip}
                            defaultType="market_trends"
                          />
                        </TabsContent>
                      </Tabs>
                    </motion.div>
                  ) : (
                    <Card className="h-full min-h-[400px] flex items-center justify-center">
                      <CardContent className="text-center py-16">
                        <div className="w-20 h-20 rounded-2xl bg-secondary mx-auto flex items-center justify-center mb-6">
                          <MapPin className="w-10 h-10 text-muted-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">Select an Area to Research</h3>
                        <p className="text-muted-foreground max-w-md mx-auto">
                          Click on a marker on the map or use the search box to add and select areas for real-time market insights
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
