import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, History, ChevronDown, MapPin, Lightbulb, Home, DollarSign } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LocationAutocomplete } from "@/components/ui/location-autocomplete";
import { AddressAutocomplete } from "@/components/ui/address-autocomplete";
import { cn } from "@/lib/utils";

interface SmartInputFieldProps {
  label: string;
  placeholder: string;
  type: "text" | "textarea";
  value: string;
  onChange: (value: string) => void;
  suggestions?: string[];
  recentHistory?: string[];
  autoFillValue?: string;
  aiSuggestion?: string;
  required?: boolean;
}

// Check if field is a property address field (street-level)
const isAddressField = (label: string): boolean => {
  const addressKeywords = [
    "property address",
    "street address",
    "listing address",
    "home address",
    "property location"
  ];
  const labelLower = label.toLowerCase();
  return addressKeywords.some(keyword => labelLower.includes(keyword));
};

// Check if field is location-related (city/neighborhood level)
const isLocationField = (label: string): boolean => {
  const locationKeywords = [
    "location",
    "city",
    "neighborhood",
    "market",
    "area",
    "region",
    "zip"
  ];
  const labelLower = label.toLowerCase();
  // Exclude if it's a specific address field
  if (isAddressField(label)) return false;
  return locationKeywords.some(keyword => labelLower.includes(keyword));
};

// Check if field is a price field
const isPriceField = (label: string): boolean => {
  const priceKeywords = [
    "price",
    "cost",
    "amount",
    "value",
    "budget"
  ];
  const labelLower = label.toLowerCase();
  return priceKeywords.some(keyword => labelLower.includes(keyword));
};

// Format number as currency (e.g., 500000 → $500,000)
const formatPrice = (value: string): string => {
  // Remove all non-digit characters except decimal point
  const digitsOnly = value.replace(/[^\d.]/g, "");
  
  // Handle empty input
  if (!digitsOnly) return "";
  
  // Split by decimal point
  const parts = digitsOnly.split(".");
  const wholePart = parts[0];
  const decimalPart = parts[1];
  
  // Add commas to whole part
  const formattedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  
  // Combine with dollar sign
  let result = "$" + formattedWhole;
  
  // Add decimal part if exists (limit to 2 decimal places)
  if (decimalPart !== undefined) {
    result += "." + decimalPart.slice(0, 2);
  }
  
  return result;
};

// Parse formatted price back to raw value for storage
const parsePrice = (formatted: string): string => {
  return formatted.replace(/[^\d.]/g, "");
};

export function SmartInputField({
  label,
  placeholder,
  type,
  value,
  onChange,
  suggestions = [],
  recentHistory = [],
  autoFillValue,
  aiSuggestion,
  required = false,
}: SmartInputFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isAddress = isAddressField(label);
  const isLocation = isLocationField(label);
  const isPrice = isPriceField(label);

  // For price fields, maintain display value separately
  const [displayValue, setDisplayValue] = useState(() => 
    isPrice && value ? formatPrice(value) : value
  );

  // Sync display value when external value changes
  useEffect(() => {
    if (isPrice) {
      setDisplayValue(value ? formatPrice(value) : "");
    }
  }, [value, isPrice]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const allSuggestions = [
    ...(autoFillValue && !value ? [{ type: "autofill", value: autoFillValue, icon: MapPin }] : []),
    ...(aiSuggestion && !value ? [{ type: "ai", value: aiSuggestion, icon: Sparkles }] : []),
    ...recentHistory.slice(0, 3).map((h) => ({ type: "history", value: h, icon: History })),
    ...suggestions.map((s) => ({ type: "suggestion", value: s, icon: Lightbulb })),
  ];

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setShowSuggestions(false);
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (allSuggestions.length > 0 && !value) {
      setShowSuggestions(true);
    }
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawInput = e.target.value;
    const formatted = formatPrice(rawInput);
    setDisplayValue(formatted);
    // Store the raw numeric value
    onChange(formatted);
  };

  const inputClassName = cn(
    "transition-all duration-200",
    isFocused && "ring-2 ring-accent/30 border-accent"
  );

  // For property address fields, use Google Places AddressAutocomplete
  if (isAddress && type === "text") {
    return (
      <div ref={containerRef} className="space-y-2 relative">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 text-accent" />
            {label}
            {required && <span className="text-destructive">*</span>}
          </Label>
        </div>
        <AddressAutocomplete
          value={value}
          onChange={onChange}
          placeholder={placeholder || "Search property address..."}
          inputClassName={inputClassName}
        />
      </div>
    );
  }

  // For location fields (city/neighborhood), use LocationAutocomplete
  if (isLocation && type === "text") {
    return (
      <div ref={containerRef} className="space-y-2 relative">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-accent" />
            {label}
            {required && <span className="text-destructive">*</span>}
          </Label>
          {autoFillValue && !value && (
            <button
              type="button"
              onClick={() => onChange(autoFillValue)}
              className="text-xs text-accent hover:text-accent/80 flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              Use profile location
            </button>
          )}
        </div>
        <LocationAutocomplete
          value={value}
          onChange={onChange}
          placeholder={placeholder || "Search city, neighborhood..."}
          inputClassName={inputClassName}
        />
        {autoFillValue && !value && (
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            From profile: {autoFillValue}
          </p>
        )}
      </div>
    );
  }

  // For price fields, use formatted input with dollar sign
  if (isPrice && type === "text") {
    return (
      <div ref={containerRef} className="space-y-2 relative">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-accent" />
            {label}
            {required && <span className="text-destructive">*</span>}
          </Label>
        </div>
        <div className="relative">
          <Input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            placeholder={placeholder}
            value={displayValue}
            onChange={handlePriceChange}
            onFocus={handleFocus}
            onBlur={() => setIsFocused(false)}
            className={cn("pl-3 font-medium", inputClassName)}
            inputMode="numeric"
          />
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-2 relative">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </Label>
        {allSuggestions.length > 0 && !value && (
          <button
            type="button"
            onClick={() => setShowSuggestions(!showSuggestions)}
            className="text-xs text-accent hover:text-accent/80 flex items-center gap-1 transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            Smart fill
            <ChevronDown className={cn("w-3 h-3 transition-transform", showSuggestions && "rotate-180")} />
          </button>
        )}
      </div>

      <div className="relative">
        {type === "textarea" ? (
          <Textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={handleFocus}
            onBlur={() => setIsFocused(false)}
            rows={3}
            className={inputClassName}
          />
        ) : (
          <Input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={handleFocus}
            onBlur={() => setIsFocused(false)}
            className={inputClassName}
          />
        )}

        <AnimatePresence>
          {showSuggestions && allSuggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50 w-full mt-1 bg-background border border-border rounded-lg shadow-lg overflow-hidden"
            >
              {allSuggestions.map((item, idx) => (
                <motion.button
                  key={`${item.type}-${idx}`}
                  type="button"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => handleSelect(item.value)}
                  className={cn(
                    "w-full px-3 py-2.5 text-left text-sm flex items-center gap-2.5 hover:bg-muted/50 transition-colors",
                    item.type === "autofill" && "bg-accent/5 hover:bg-accent/10",
                    item.type === "ai" && "bg-primary/5 hover:bg-primary/10"
                  )}
                >
                  <div
                    className={cn(
                      "p-1 rounded",
                      item.type === "autofill" && "bg-accent/10 text-accent",
                      item.type === "ai" && "bg-primary/10 text-primary",
                      item.type === "history" && "bg-muted text-muted-foreground",
                      item.type === "suggestion" && "bg-muted text-muted-foreground"
                    )}
                  >
                    <item.icon className="w-3 h-3" />
                  </div>
                  <span className="truncate flex-1">{item.value}</span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {item.type === "autofill" ? "From profile" : item.type === "ai" ? "AI suggested" : item.type}
                  </span>
                </motion.button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
