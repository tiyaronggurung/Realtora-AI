import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Home, 
  DollarSign, 
  Bed, 
  Bath, 
  Square, 
  MapPin, 
  Calendar,
  Sparkles,
  Image as ImageIcon,
  X,
  ChevronDown
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { MediaSelectorDialog } from "@/components/media/MediaSelectorDialog";
import { supabase } from "@/integrations/supabase/client";

export interface PropertyDetails {
  address: string;
  city: string;
  state: string;
  zipCode: string;
  price: string;
  bedrooms: string;
  bathrooms: string;
  squareFeet: string;
  yearBuilt: string;
  propertyType: string;
  listingType: "new" | "just_sold" | "price_reduced" | "open_house" | "coming_soon";
  highlights: string;
  neighborhood: string;
}

interface SelectedMedia {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
}

interface PropertyDetailsFormProps {
  onGenerate: (details: PropertyDetails, mediaUrls: string[]) => void;
  isGenerating?: boolean;
}

const propertyTypes = [
  "Single Family Home",
  "Condo",
  "Townhouse",
  "Multi-Family",
  "Land",
  "Commercial",
];

const listingTypes = [
  { value: "new", label: "New Listing", emoji: "🏠" },
  { value: "just_sold", label: "Just Sold", emoji: "🎉" },
  { value: "price_reduced", label: "Price Reduced", emoji: "💰" },
  { value: "open_house", label: "Open House", emoji: "🚪" },
  { value: "coming_soon", label: "Coming Soon", emoji: "⏳" },
];

export function PropertyDetailsForm({ onGenerate, isGenerating }: PropertyDetailsFormProps) {
  const [details, setDetails] = useState<PropertyDetails>({
    address: "",
    city: "",
    state: "",
    zipCode: "",
    price: "",
    bedrooms: "",
    bathrooms: "",
    squareFeet: "",
    yearBuilt: "",
    propertyType: "Single Family Home",
    listingType: "new",
    highlights: "",
    neighborhood: "",
  });

  const [selectedMedia, setSelectedMedia] = useState<SelectedMedia[]>([]);
  const [mediaSelectorOpen, setMediaSelectorOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleChange = (field: keyof PropertyDetails, value: string) => {
    setDetails(prev => ({ ...prev, [field]: value }));
  };

  const handleMediaSelect = (items: SelectedMedia[]) => {
    setSelectedMedia(items);
    setMediaSelectorOpen(false);
  };

  const removeMedia = (id: string) => {
    setSelectedMedia(prev => prev.filter(m => m.id !== id));
  };

  const getMediaUrl = (path: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = () => {
    const mediaUrls = selectedMedia.map(m => getMediaUrl(m.file_path));
    onGenerate(details, mediaUrls);
  };

  const isValid = details.address && details.price && details.listingType;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="w-5 h-5 text-primary" />
            Property Details
          </CardTitle>
          <CardDescription>
            Enter your listing information to generate AI-powered content
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Listing Type Selection */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Content Type</Label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {listingTypes.map((type) => (
                <motion.button
                  key={type.value}
                  type="button"
                  onClick={() => handleChange("listingType", type.value as PropertyDetails["listingType"])}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-3 rounded-lg border text-center transition-all ${
                    details.listingType === type.value
                      ? "border-primary bg-primary/10"
                      : "border-border bg-muted/30 hover:border-primary/50"
                  }`}
                >
                  <span className="text-xl block mb-1">{type.emoji}</span>
                  <span className="text-xs font-medium">{type.label}</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Address */}
          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              Property Address *
            </Label>
            <Input
              id="address"
              placeholder="123 Main Street"
              value={details.address}
              onChange={(e) => handleChange("address", e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <Input
                placeholder="City"
                value={details.city}
                onChange={(e) => handleChange("city", e.target.value)}
              />
              <Input
                placeholder="State"
                value={details.state}
                onChange={(e) => handleChange("state", e.target.value)}
              />
              <Input
                placeholder="ZIP"
                value={details.zipCode}
                onChange={(e) => handleChange("zipCode", e.target.value)}
              />
            </div>
          </div>

          {/* Price */}
          <div className="space-y-2">
            <Label htmlFor="price" className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              Price *
            </Label>
            <Input
              id="price"
              placeholder="$450,000"
              value={details.price}
              onChange={(e) => handleChange("price", e.target.value)}
            />
          </div>

          {/* Key Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm">
                <Bed className="w-4 h-4 text-muted-foreground" />
                Beds
              </Label>
              <Input
                type="number"
                placeholder="3"
                value={details.bedrooms}
                onChange={(e) => handleChange("bedrooms", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm">
                <Bath className="w-4 h-4 text-muted-foreground" />
                Baths
              </Label>
              <Input
                type="number"
                step="0.5"
                placeholder="2"
                value={details.bathrooms}
                onChange={(e) => handleChange("bathrooms", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm">
                <Square className="w-4 h-4 text-muted-foreground" />
                Sq Ft
              </Label>
              <Input
                type="number"
                placeholder="1,800"
                value={details.squareFeet}
                onChange={(e) => handleChange("squareFeet", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                Year
              </Label>
              <Input
                type="number"
                placeholder="2020"
                value={details.yearBuilt}
                onChange={(e) => handleChange("yearBuilt", e.target.value)}
              />
            </div>
          </div>

          {/* Property Type */}
          <div className="space-y-2">
            <Label>Property Type</Label>
            <Select
              value={details.propertyType}
              onValueChange={(value) => handleChange("propertyType", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {propertyTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Property Photos */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-muted-foreground" />
              Listing Photos
            </Label>
            
            {selectedMedia.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {selectedMedia.map((media) => (
                  <div key={media.id} className="relative aspect-square rounded-lg overflow-hidden group">
                    <img
                      src={getMediaUrl(media.file_path)}
                      alt={media.file_name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeMedia(media.id)}
                      className="absolute top-1 right-1 p-1 bg-destructive rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3 text-destructive-foreground" />
                    </button>
                  </div>
                ))}
                <motion.button
                  type="button"
                  onClick={() => setMediaSelectorOpen(true)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="aspect-square rounded-lg border-2 border-dashed border-border flex items-center justify-center hover:border-primary/50 transition-colors"
                >
                  <span className="text-2xl text-muted-foreground">+</span>
                </motion.button>
              </div>
            ) : (
              <motion.button
                type="button"
                onClick={() => setMediaSelectorOpen(true)}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                className="w-full p-6 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors text-center"
              >
                <ImageIcon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  Click to select photos from your library
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Add property photos for better AI-generated content
                </p>
              </motion.button>
            )}
          </div>

          {/* Advanced Options */}
          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="w-full justify-between">
                <span className="text-sm text-muted-foreground">Advanced Options</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="neighborhood">Neighborhood Name</Label>
                <Input
                  id="neighborhood"
                  placeholder="Downtown, West Side, etc."
                  value={details.neighborhood}
                  onChange={(e) => handleChange("neighborhood", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="highlights">Property Highlights</Label>
                <Textarea
                  id="highlights"
                  placeholder="Pool, renovated kitchen, walk-in closets, mountain views..."
                  value={details.highlights}
                  onChange={(e) => handleChange("highlights", e.target.value)}
                  rows={3}
                />
                <p className="text-xs text-muted-foreground">
                  Add unique selling points for more personalized content
                </p>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Generate Button */}
          <Button
            onClick={handleSubmit}
            disabled={!isValid || isGenerating}
            className="w-full"
            size="lg"
          >
            {isGenerating ? (
              <>
                <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                Generating Content...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Listing Content
              </>
            )}
          </Button>

          {!isValid && (
            <p className="text-xs text-center text-muted-foreground">
              * Address and price are required
            </p>
          )}
        </CardContent>
      </Card>

      <MediaSelectorDialog
        open={mediaSelectorOpen}
        onOpenChange={setMediaSelectorOpen}
        onSelect={handleMediaSelect}
        multiple
        filterType="image"
        maxSelection={8}
      />
    </>
  );
}
