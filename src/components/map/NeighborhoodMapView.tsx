import { useEffect, useState, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Fix for default marker icons in Leaflet with Vite
const defaultIcon = L.icon({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const selectedIcon = L.icon({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [35, 57],
  iconAnchor: [17, 57],
  popupAnchor: [1, -45],
  shadowSize: [57, 57]
});

interface Neighborhood {
  id: string;
  name: string;
  zip: string;
  isCustom?: boolean;
}

interface GeocodedNeighborhood extends Neighborhood {
  lat: number;
  lng: number;
}

interface NeighborhoodMapViewProps {
  neighborhoods: Neighborhood[];
  selectedArea: Neighborhood | null;
  onSelectArea: (area: Neighborhood) => void;
  onAddArea?: (city: string, zip: string) => void;
}

// Simple geocoding using Nominatim (free, no API key)
async function geocodeLocation(name: string, zip: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const query = zip ? `${zip}, USA` : `${name}, USA`;
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
      {
        headers: {
          'User-Agent': 'RealtoraApp/1.0'
        }
      }
    );
    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      };
    }
    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}

export function NeighborhoodMapView({ neighborhoods, selectedArea, onSelectArea, onAddArea }: NeighborhoodMapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const [geocodedAreas, setGeocodedAreas] = useState<GeocodedNeighborhood[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const geocodeCache = useRef<Map<string, { lat: number; lng: number }>>(new Map());
  
  // Search state
  const [searchCity, setSearchCity] = useState("");
  const [searchZip, setSearchZip] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = () => {
    if ((!searchCity.trim() && !searchZip.trim()) || !onAddArea) return;
    setIsSearching(true);
    onAddArea(searchCity.trim(), searchZip.trim());
    setSearchCity("");
    setSearchZip("");
    setShowSearch(false);
    setIsSearching(false);
  };

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [39.8283, -98.5795], // Center of US
      zoom: 4,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Geocode neighborhoods
  useEffect(() => {
    async function geocodeAll() {
      setIsLoading(true);
      const results: GeocodedNeighborhood[] = [];
      
      for (const neighborhood of neighborhoods) {
        const cacheKey = `${neighborhood.name}-${neighborhood.zip}`;
        
        // Check cache first
        if (geocodeCache.current.has(cacheKey)) {
          const cached = geocodeCache.current.get(cacheKey)!;
          results.push({ ...neighborhood, ...cached });
          continue;
        }
        
        // Rate limit: wait 1 second between requests (Nominatim policy)
        if (results.length > 0) {
          await new Promise(resolve => setTimeout(resolve, 1100));
        }
        
        const coords = await geocodeLocation(neighborhood.name, neighborhood.zip);
        if (coords) {
          geocodeCache.current.set(cacheKey, coords);
          results.push({ ...neighborhood, ...coords });
        }
      }
      
      setGeocodedAreas(results);
      setIsLoading(false);
    }

    geocodeAll();
  }, [neighborhoods]);

  // Update markers when geocoded areas change
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current.clear();

    // Add new markers
    geocodedAreas.forEach(area => {
      const isSelected = selectedArea?.id === area.id;
      const marker = L.marker([area.lat, area.lng], {
        icon: isSelected ? selectedIcon : defaultIcon,
      });

      marker.bindPopup(`
        <div style="text-align: center; min-width: 120px;">
          <h3 style="font-weight: 600; margin: 0 0 4px 0;">${area.name}</h3>
          <p style="color: #666; font-size: 12px; margin: 0;">ZIP: ${area.zip}</p>
        </div>
      `);

      marker.on('click', () => {
        onSelectArea(area);
      });

      marker.addTo(map);
      markersRef.current.set(area.id, marker);
    });

    // Fit bounds if we have markers
    if (geocodedAreas.length > 0) {
      const bounds = L.latLngBounds(geocodedAreas.map(a => [a.lat, a.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
    }
  }, [geocodedAreas, selectedArea, onSelectArea]);

  // Fly to selected area
  useEffect(() => {
    if (!mapRef.current || !selectedArea) return;

    const geo = geocodedAreas.find(g => g.id === selectedArea.id);
    if (geo) {
      mapRef.current.flyTo([geo.lat, geo.lng], 12, { duration: 1 });
      
      // Update marker icons
      markersRef.current.forEach((marker, id) => {
        marker.setIcon(id === selectedArea.id ? selectedIcon : defaultIcon);
      });
    }
  }, [selectedArea, geocodedAreas]);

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
        .leaflet-popup-content {
          margin: 12px;
        }
        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
      
      {/* Search box overlay inside map - centered at top */}
      {onAddArea && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000]">
          {showSearch ? (
            <div className="bg-card/95 backdrop-blur-sm rounded-xl shadow-lg p-3 border border-border min-w-[320px] sm:min-w-[450px]">
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder="City or neighborhood..."
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="flex-1 bg-background"
                  autoFocus
                />
                <Input
                  placeholder="ZIP code"
                  value={searchZip}
                  onChange={(e) => setSearchZip(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full sm:w-28 bg-background"
                />
                <div className="flex gap-2">
                  <Button onClick={handleSearch} disabled={isSearching} size="sm">
                    {isSearching ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Search className="w-4 h-4 mr-1" />
                        Add
                      </>
                    )}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowSearch(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Enter any US city or zip code to add it to your markets
              </p>
            </div>
          ) : (
            <Button 
              onClick={() => setShowSearch(true)}
              className="bg-card/95 backdrop-blur-sm hover:bg-card text-foreground shadow-lg border border-border"
            >
              <Search className="w-4 h-4 mr-2" />
              Search location
            </Button>
          )}
        </div>
      )}
      
      <div ref={mapContainerRef} className="w-full h-full" />
      
      {isLoading && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-[1000]">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-accent mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading locations...</p>
          </div>
        </div>
      )}
    </div>
  );
}
