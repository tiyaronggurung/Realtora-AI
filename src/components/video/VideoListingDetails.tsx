import { motion } from "framer-motion";
import type { Easing } from "framer-motion";
import { MapPin, DollarSign, Bed, Bath, Home, Sparkles } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

export interface ListingDetails {
  address: string;
  price: string;
  bedrooms: string;
  bathrooms: string;
  sqft: string;
  features: string;
}

interface VideoListingDetailsProps {
  details: ListingDetails;
  onChange: (details: ListingDetails) => void;
}

export const defaultListingDetails: ListingDetails = {
  address: "",
  price: "",
  bedrooms: "",
  bathrooms: "",
  sqft: "",
  features: "",
};

export function VideoListingDetails({ details, onChange }: VideoListingDetailsProps) {
  const handleChange = (field: keyof ListingDetails, value: string) => {
    onChange({ ...details, [field]: value });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CALM_EASING }}
      className="space-y-6"
    >
      <div>
        <h3 className="text-lg font-semibold mb-2">Listing Details</h3>
        <p className="text-sm text-muted-foreground">
          Enter your property information for video text overlays
        </p>
      </div>

      <div className="space-y-4">
        {/* Address */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            Property Address
          </Label>
          <Input
            placeholder="123 Main Street, City, State"
            value={details.address}
            onChange={(e) => handleChange("address", e.target.value)}
            className="h-11"
          />
        </div>

        {/* Price */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-muted-foreground" />
            Price
          </Label>
          <Input
            placeholder="$1,250,000"
            value={details.price}
            onChange={(e) => handleChange("price", e.target.value)}
            className="h-11"
          />
        </div>

        {/* Beds / Baths / SqFt Grid */}
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label className="flex items-center gap-1 text-xs">
              <Bed className="w-3 h-3" />
              Beds
            </Label>
            <Input
              placeholder="4"
              value={details.bedrooms}
              onChange={(e) => handleChange("bedrooms", e.target.value)}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1 text-xs">
              <Bath className="w-3 h-3" />
              Baths
            </Label>
            <Input
              placeholder="3"
              value={details.bathrooms}
              onChange={(e) => handleChange("bathrooms", e.target.value)}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1 text-xs">
              <Home className="w-3 h-3" />
              Sq Ft
            </Label>
            <Input
              placeholder="2,500"
              value={details.sqft}
              onChange={(e) => handleChange("sqft", e.target.value)}
              className="h-10"
            />
          </div>
        </div>

        {/* Key Features */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-muted-foreground" />
            Key Features (optional)
          </Label>
          <Textarea
            placeholder="Pool, Chef's Kitchen, Ocean Views, Wine Cellar..."
            value={details.features}
            onChange={(e) => handleChange("features", e.target.value)}
            className="min-h-[80px] resize-none"
          />
          <p className="text-xs text-muted-foreground">
            Features will appear in your video's opening scene
          </p>
        </div>
      </div>
    </motion.div>
  );
}
