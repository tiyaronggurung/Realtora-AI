import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface GeocodeResult {
  formatted_address: string;
  address_components: AddressComponent[];
  geometry: {
    location: { lat: number; lng: number };
    location_type: string;
  };
  types: string[];
  place_id: string;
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

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { address } = await req.json();

    if (!address || typeof address !== "string") {
      return new Response(
        JSON.stringify({ error: "Address is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const apiKey = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Google API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Call Google Geocoding API
    const geocodeUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}&components=country:US`;
    
    console.log("Validating address:", address);
    
    const geocodeResponse = await fetch(geocodeUrl);
    const geocodeData = await geocodeResponse.json();

    if (geocodeData.status === "ZERO_RESULTS") {
      const result: ValidationResult = {
        isValid: false,
        isProperty: false,
        confidence: "low",
        formattedAddress: null,
        addressComponents: null,
        propertyType: null,
        coordinates: null,
        warnings: ["Address not found. Please check the address and try again."],
      };
      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (geocodeData.status !== "OK" || !geocodeData.results?.length) {
      console.error("Geocoding error:", geocodeData.status);
      return new Response(
        JSON.stringify({ error: "Failed to validate address" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const topResult: GeocodeResult = geocodeData.results[0];
    const warnings: string[] = [];

    // Extract address components
    const getComponent = (types: string[]): AddressComponent | undefined => {
      return topResult.address_components.find((c) =>
        types.some((t) => c.types.includes(t))
      );
    };

    const streetNumber = getComponent(["street_number"])?.long_name;
    const street = getComponent(["route"])?.long_name;
    const city = getComponent(["locality", "sublocality"])?.long_name;
    const state = getComponent(["administrative_area_level_1"])?.short_name;
    const zipCode = getComponent(["postal_code"])?.long_name;
    const country = getComponent(["country"])?.short_name;

    // Determine if this is a valid property address
    const addressTypes = topResult.types;
    const locationType = topResult.geometry.location_type;

    // Property-related types from Google
    const propertyTypes = ["street_address", "premise", "subpremise"];
    const isStreetLevel = propertyTypes.some((t) => addressTypes.includes(t));
    
    // Check location precision
    const isPrecise = locationType === "ROOFTOP" || locationType === "RANGE_INTERPOLATED";

    // Validate completeness
    const hasStreetNumber = !!streetNumber;
    const hasStreet = !!street;
    const hasCity = !!city;
    const hasState = !!state;
    const hasZip = !!zipCode;

    // Determine property type
    let propertyType: string | null = null;
    if (addressTypes.includes("premise")) {
      propertyType = "Building/Property";
    } else if (addressTypes.includes("subpremise")) {
      propertyType = "Unit/Suite";
    } else if (addressTypes.includes("street_address")) {
      propertyType = "Street Address";
    } else if (addressTypes.includes("route")) {
      propertyType = "Street Only";
      warnings.push("This appears to be a street, not a specific property address.");
    } else if (addressTypes.includes("postal_code")) {
      propertyType = "ZIP Code Only";
      warnings.push("This is a ZIP code area, not a specific property.");
    } else if (addressTypes.includes("locality")) {
      propertyType = "City Only";
      warnings.push("This is a city, not a specific property address.");
    }

    // Build validation warnings
    if (!hasStreetNumber && isStreetLevel) {
      warnings.push("Street number may be missing or approximate.");
    }
    if (!isPrecise) {
      warnings.push("Address location is approximate, not exact.");
    }
    if (geocodeData.results.length > 1) {
      warnings.push("Multiple matches found. Showing best match.");
    }

    // Calculate confidence
    let confidence: "high" | "medium" | "low" = "low";
    if (isStreetLevel && isPrecise && hasStreetNumber && hasStreet && hasCity && hasState) {
      confidence = "high";
    } else if ((isStreetLevel || isPrecise) && hasStreet && hasCity) {
      confidence = "medium";
    }

    // Determine if valid property
    const isProperty = isStreetLevel && hasStreetNumber && hasStreet;
    const isValid = confidence !== "low" || isProperty;

    const result: ValidationResult = {
      isValid,
      isProperty,
      confidence,
      formattedAddress: topResult.formatted_address,
      addressComponents: {
        streetNumber,
        street,
        city,
        state,
        zipCode,
        country,
      },
      propertyType,
      coordinates: {
        lat: topResult.geometry.location.lat,
        lng: topResult.geometry.location.lng,
      },
      warnings,
    };

    console.log("Validation result:", { isValid, isProperty, confidence, propertyType });

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error validating address:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
