import React, { useEffect, useRef, useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, Home, CheckCircle2, AlertTriangle, XCircle, Shield, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

type GooglePrediction = {
  description: string;
  place_id: string;
};

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onValidation?: (result: ValidationResult | null) => void;
  placeholder?: string;
  inputClassName?: string;
  showValidation?: boolean;
}

interface ValidationResult {
  isValid: boolean;
  isProperty: boolean;
  confidence: "high" | "medium" | "low";
  formattedAddress: string | null;
  addressComponents: {
    streetNumber?: string;
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
  } | null;
  propertyType: string | null;
  coordinates: { lat: number; lng: number } | null;
  warnings: string[];
}

export function AddressAutocomplete({
  value,
  onChange,
  onValidation,
  placeholder = "Search property address...",
  inputClassName,
  showValidation = true,
}: AddressAutocompleteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [validation, setValidation] = useState<ValidationResult | null>(null);

  const [query, setQuery] = useState(value);
  const [predictions, setPredictions] = useState<GooglePrediction[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const autocompleteServiceRef = useRef<any>(null);
  const placesServiceRef = useRef<any>(null);
  const debounceRef = useRef<number | null>(null);

  // Validate address after selection
  const validateAddress = useCallback(async (address: string) => {
    if (!address || address.length < 5) {
      setValidation(null);
      onValidation?.(null);
      return;
    }

    setIsValidating(true);
    try {
      const { data, error } = await supabase.functions.invoke("validate-address", {
        body: { address },
      });

      if (error) {
        console.error("Address validation error:", error);
        setValidation(null);
        onValidation?.(null);
        return;
      }

      setValidation(data);
      onValidation?.(data);

       // If validated successfully, update to formatted address
       if (data?.isValid && data?.formattedAddress && data.formattedAddress !== address) {
         setQuery(data.formattedAddress);
         onChange(data.formattedAddress);
       }
    } catch (err) {
      console.error("Failed to validate address:", err);
      setValidation(null);
      onValidation?.(null);
    } finally {
      setIsValidating(false);
    }
  }, [onChange, onValidation]);

  // Fetch API key from edge function
  useEffect(() => {
    const fetchApiKey = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-google-places-key");
        
        if (error) {
          console.error("Failed to fetch Google Places API key:", error);
          setError("Address search unavailable");
          setIsLoading(false);
          return;
        }

        if (data?.apiKey) {
          setApiKey(data.apiKey);
        } else {
          setError("Address search not configured");
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Error fetching API key:", err);
        setError("Address search unavailable");
        setIsLoading(false);
      }
    };

    fetchApiKey();
  }, []);

  // Load Google Places script once we have the API key
  useEffect(() => {
    if (!apiKey) return;

    // Check if Google Maps is already available
    if ((window as any).google?.maps?.places) {
      setIsScriptLoaded(true);
      setIsLoading(false);
      return;
    }

    // Check if script is already in the DOM (loading)
    if (document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]')) {
      const checkGoogle = setInterval(() => {
        if ((window as any).google?.maps?.places) {
          setIsScriptLoaded(true);
          setIsLoading(false);
          clearInterval(checkGoogle);
        }
      }, 100);
      return () => clearInterval(checkGoogle);
    }

    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      setIsScriptLoaded(true);
      setIsLoading(false);
    };
    
    script.onerror = () => {
      setError("Failed to load address search");
      setIsLoading(false);
    };

    document.head.appendChild(script);
  }, [apiKey]);

  // Initialize Places services once script is loaded
  useEffect(() => {
    if (!isScriptLoaded || autocompleteServiceRef.current || placesServiceRef.current) return;

    try {
      const google = (window as any).google;
      autocompleteServiceRef.current = new google.maps.places.AutocompleteService();
      placesServiceRef.current = new google.maps.places.PlacesService(
        document.createElement("div")
      );
    } catch (err) {
      console.error("Failed to initialize Google Places autocomplete:", err);
      setError("Failed to initialize address search");
    }
  }, [isScriptLoaded]);

  const fetchPredictions = useCallback((input: string) => {
    const google = (window as any).google;
    if (!autocompleteServiceRef.current || !google?.maps?.places) return;

    if (input.trim().length < 3) {
      setPredictions([]);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    setIsSearching(true);
    autocompleteServiceRef.current.getPlacePredictions(
      {
        input,
        types: ["address"],
        componentRestrictions: { country: "us" },
      },
      (preds: any[] | null, status: string) => {
        setIsSearching(false);
        const ok = google.maps.places.PlacesServiceStatus?.OK;
        if (!preds || (ok && status !== ok)) {
          setPredictions([]);
          setIsOpen(false);
          setActiveIndex(-1);
          return;
        }

        const simplified: GooglePrediction[] = preds
          .slice(0, 6)
          .map((p: any) => ({ description: p.description, place_id: p.place_id }));
        setPredictions(simplified);
        setIsOpen(simplified.length > 0);
        setActiveIndex(-1);
      }
    );
  }, []);

  const handleSelectPrediction = useCallback(
    (prediction: GooglePrediction) => {
      const google = (window as any).google;
      if (!placesServiceRef.current || !google?.maps?.places) return;

      setIsOpen(false);
      setPredictions([]);
      setActiveIndex(-1);

      placesServiceRef.current.getDetails(
        {
          placeId: prediction.place_id,
          fields: ["formatted_address", "address_components", "geometry"],
        },
        (place: any, status: string) => {
          const ok = google.maps.places.PlacesServiceStatus?.OK;
          if (!place || (ok && status !== ok)) {
            // Fallback: at least populate what user clicked
            setQuery(prediction.description);
            onChange(prediction.description);
            return;
          }

          const formatted = place.formatted_address || prediction.description;
          setQuery(formatted);
          onChange(formatted);
          validateAddress(formatted);
        }
      );
    },
    [onChange, validateAddress]
  );

  // Update internal query when external value changes
  useEffect(() => {
    setQuery(value);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setQuery(next);
    onChange(next);
    // Clear validation when typing
    if (validation) {
      setValidation(null);
      onValidation?.(null);
    }

    // Debounce prediction fetch
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      fetchPredictions(next);
    }, 220);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || predictions.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActiveIndex((prev) => (prev < predictions.length - 1 ? prev + 1 : prev));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (activeIndex >= 0 && predictions[activeIndex]) {
          handleSelectPrediction(predictions[activeIndex]);
        }
        break;
      case "Escape":
        setIsOpen(false);
        break;
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Get validation status icon and color
  const getValidationStatus = () => {
    if (!validation) return null;
    
    if (validation.isProperty && validation.confidence === "high") {
      return {
        icon: CheckCircle2,
        color: "text-green-500",
        bgColor: "bg-green-500/10",
        borderColor: "border-green-500/30",
        label: "Verified Property",
      };
    } else if (validation.isValid && validation.confidence === "medium") {
      return {
        icon: Shield,
        color: "text-amber-500",
        bgColor: "bg-amber-500/10",
        borderColor: "border-amber-500/30",
        label: "Address Found",
      };
    } else if (validation.isValid) {
      return {
        icon: AlertTriangle,
        color: "text-amber-500",
        bgColor: "bg-amber-500/10",
        borderColor: "border-amber-500/30",
        label: "Partial Match",
      };
    } else {
      return {
        icon: XCircle,
        color: "text-destructive",
        bgColor: "bg-destructive/10",
        borderColor: "border-destructive/30",
        label: "Not Found",
      };
    }
  };

  const validationStatus = getValidationStatus();

  if (error) {
    return (
      <div className="relative">
        <Input
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={cn(
            "pl-9 transition-all duration-200",
            inputClassName
          )}
        />
        <Home className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <p className="text-xs text-destructive mt-1">{error}</p>
      </div>
    );
  }

  const handleClear = () => {
    setQuery("");
    onChange("");
    setValidation(null);
    onValidation?.(null);
    setPredictions([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="relative">
        <Input
          ref={inputRef}
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => predictions.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          className={cn(
            "pl-9 pr-16 transition-all duration-200",
            validationStatus && `${validationStatus.borderColor} border`,
            inputClassName
          )}
          disabled={isLoading}
          autoComplete="off"
        />
        <Home className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        
        {/* Clear button and Loading/Validation indicator */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {query && !isLoading && !isSearching && !isValidating && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded hover:bg-muted transition-colors"
              aria-label="Clear address"
            >
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
          {isLoading || isSearching || isValidating ? (
            <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
          ) : validationStatus ? (
            <validationStatus.icon className={cn("w-4 h-4", validationStatus.color)} />
          ) : null}
        </div>
      </div>

      {/* Predictions dropdown (rendered inside the modal to remain clickable) */}
      {isOpen && predictions.length > 0 && !isLoading && (
        <div className="relative">
          <div className="absolute z-50 w-full -mt-1 bg-popover border border-border rounded-lg shadow-lg overflow-hidden">
            {predictions.map((p, index) => (
              <button
                key={p.place_id}
                type="button"
                onClick={() => handleSelectPrediction(p)}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn(
                  "w-full px-3 py-2.5 text-left text-sm flex items-center gap-2 transition-colors",
                  index === activeIndex
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted"
                )}
              >
                <Home className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="truncate">{p.description}</span>
              </button>
            ))}
            <div className="px-3 py-2 text-[11px] text-muted-foreground border-t border-border">
              Powered by Google
            </div>
          </div>
        </div>
      )}

      {/* Validation result panel */}
      <AnimatePresence>
        {showValidation && validation && validationStatus && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "rounded-lg border p-3 space-y-2",
              validationStatus.bgColor,
              validationStatus.borderColor
            )}
          >
            <div className="flex items-center gap-2">
              <validationStatus.icon className={cn("w-4 h-4", validationStatus.color)} />
              <span className={cn("text-sm font-medium", validationStatus.color)}>
                {validationStatus.label}
              </span>
              {validation.propertyType && (
                <span className="text-xs text-muted-foreground ml-auto">
                  {validation.propertyType}
                </span>
              )}
            </div>

            {validation.addressComponents && validation.isProperty && (
              <div className="text-xs text-muted-foreground grid grid-cols-2 gap-1">
                {validation.addressComponents.streetNumber && validation.addressComponents.street && (
                  <div>
                    <span className="font-medium">Street:</span>{" "}
                    {validation.addressComponents.streetNumber} {validation.addressComponents.street}
                  </div>
                )}
                {validation.addressComponents.city && (
                  <div>
                    <span className="font-medium">City:</span> {validation.addressComponents.city}
                  </div>
                )}
                {validation.addressComponents.state && (
                  <div>
                    <span className="font-medium">State:</span> {validation.addressComponents.state}
                  </div>
                )}
                {validation.addressComponents.zipCode && (
                  <div>
                    <span className="font-medium">ZIP:</span> {validation.addressComponents.zipCode}
                  </div>
                )}
              </div>
            )}

            {validation.warnings.length > 0 && (
              <div className="space-y-1">
                {validation.warnings.map((warning, idx) => (
                  <p key={idx} className="text-xs text-amber-500 flex items-start gap-1">
                    <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    {warning}
                  </p>
                ))}
              </div>
            )}

            {validation.confidence === "high" && validation.isProperty && (
              <p className="text-xs text-green-500 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                High confidence match — verified property address
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
