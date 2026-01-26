import { useState, useEffect, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Briefcase,
  FileText,
  Plus,
  X,
  Check,
  Loader2,
  Sparkles,
  Instagram,
  Youtube,
  AtSign,
  Link2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

// TikTok icon since lucide doesn't have one - using forwardRef to avoid React warnings
const TikTokIcon = forwardRef<SVGSVGElement, { className?: string }>(
  ({ className }, ref) => (
    <svg ref={ref} className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
    </svg>
  )
);
TikTokIcon.displayName = "TikTokIcon";

const SPECIALTY_OPTIONS = [
  { id: "residential", label: "Residential", emoji: "🏠" },
  { id: "luxury", label: "Luxury", emoji: "💎" },
  { id: "commercial", label: "Commercial", emoji: "🏢" },
  { id: "investment", label: "Investment", emoji: "📈" },
  { id: "first-time-buyers", label: "First-Time Buyers", emoji: "🔑" },
  { id: "relocation", label: "Relocation", emoji: "🚚" },
  { id: "new-construction", label: "New Construction", emoji: "🏗️" },
  { id: "condos", label: "Condos & Townhomes", emoji: "🏙️" },
  { id: "waterfront", label: "Waterfront", emoji: "🌊" },
  { id: "land", label: "Land & Lots", emoji: "🌳" },
  { id: "multi-family", label: "Multi-Family", emoji: "🏘️" },
  { id: "seniors", label: "Senior Living", emoji: "👴" },
];

interface BrandIdentityData {
  bio: string | null;
  specialties: string[] | null;
  service_areas: string[] | null;
}

interface BrandIdentityEditorProps {
  onUpdate?: () => void;
}

export function BrandIdentityEditor({ onUpdate }: BrandIdentityEditorProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Bio state
  const [bio, setBio] = useState("");
  const [isEditingBio, setIsEditingBio] = useState(false);
  
  // Specialties state
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [showSpecialtyPicker, setShowSpecialtyPicker] = useState(false);
  
  // Service areas state
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [newArea, setNewArea] = useState("");
  const [isAddingArea, setIsAddingArea] = useState(false);

  // Social handles state
  const [socialHandles, setSocialHandles] = useState({
    instagram: "",
    tiktok: "",
    youtube: "",
    facebook: "",
  });
  const [isEditingSocial, setIsEditingSocial] = useState(false);
  const [savingSocial, setSavingSocial] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('bio, specialties, service_areas, social_instagram, social_tiktok, social_youtube, social_facebook')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setBio(data.bio || "");
          setSpecialties(data.specialties || []);
          setServiceAreas(data.service_areas || []);
          setSocialHandles({
            instagram: data.social_instagram || "",
            tiktok: data.social_tiktok || "",
            youtube: data.social_youtube || "",
            facebook: data.social_facebook || "",
          });
        }
      } catch (error) {
        console.error('Error fetching brand identity:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user]);

  const handleSaveBio = async () => {
    if (!user) return;
    setSaving(true);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ bio: bio.trim() || null })
        .eq('user_id', user.id);

      if (error) throw error;

      setIsEditingBio(false);
      toast.success("Bio saved!");
      onUpdate?.();
    } catch (error) {
      console.error('Error saving bio:', error);
      toast.error("Failed to save bio");
    } finally {
      setSaving(false);
    }
  };

  const toggleSpecialty = async (specialtyId: string) => {
    if (!user) return;
    
    let newSpecialties: string[];
    if (specialties.includes(specialtyId)) {
      newSpecialties = specialties.filter(s => s !== specialtyId);
    } else {
      if (specialties.length >= 5) {
        toast.error("Maximum 5 specialties allowed");
        return;
      }
      newSpecialties = [...specialties, specialtyId];
    }

    setSpecialties(newSpecialties);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ specialties: newSpecialties })
        .eq('user_id', user.id);

      if (error) throw error;
      onUpdate?.();
    } catch (error) {
      console.error('Error updating specialties:', error);
      setSpecialties(specialties); // Revert
      toast.error("Failed to update specialties");
    }
  };

  const addServiceArea = async () => {
    if (!user || !newArea.trim()) return;
    
    const trimmedArea = newArea.trim();
    if (serviceAreas.includes(trimmedArea)) {
      toast.error("Area already added");
      return;
    }
    if (serviceAreas.length >= 10) {
      toast.error("Maximum 10 service areas allowed");
      return;
    }

    const newAreas = [...serviceAreas, trimmedArea];
    setServiceAreas(newAreas);
    setNewArea("");
    setIsAddingArea(false);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ service_areas: newAreas })
        .eq('user_id', user.id);

      if (error) throw error;
      toast.success("Service area added!");
      onUpdate?.();
    } catch (error) {
      console.error('Error adding service area:', error);
      setServiceAreas(serviceAreas); // Revert
      toast.error("Failed to add service area");
    }
  };

  const removeServiceArea = async (area: string) => {
    if (!user) return;
    
    const newAreas = serviceAreas.filter(a => a !== area);
    setServiceAreas(newAreas);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ service_areas: newAreas })
        .eq('user_id', user.id);

      if (error) throw error;
      onUpdate?.();
    } catch (error) {
      console.error('Error removing service area:', error);
      setServiceAreas(serviceAreas); // Revert
      toast.error("Failed to remove service area");
    }
  };

  const handleSaveSocialHandles = async () => {
    if (!user) return;
    setSavingSocial(true);
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          social_instagram: socialHandles.instagram.trim() || null,
          social_tiktok: socialHandles.tiktok.trim() || null,
          social_youtube: socialHandles.youtube.trim() || null,
          social_facebook: socialHandles.facebook.trim() || null,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      setIsEditingSocial(false);
      toast.success("Social handles saved!");
      onUpdate?.();
    } catch (error) {
      console.error('Error saving social handles:', error);
      toast.error("Failed to save social handles");
    } finally {
      setSavingSocial(false);
    }
  };

  const hasSocialHandles = socialHandles.instagram || socialHandles.tiktok || socialHandles.youtube || socialHandles.facebook;

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center gap-2 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Bio Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="w-4 h-4 text-accent" />
              About You
            </CardTitle>
            <CardDescription className="text-sm">
              A brief intro that can be used in your content
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isEditingBio ? (
              <div className="space-y-3">
                <Textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="I'm a passionate real estate agent with 10+ years of experience helping families find their dream homes in the Bay Area..."
                  className="min-h-[100px] resize-none"
                  maxLength={500}
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    {bio.length}/500 characters
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditingBio(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSaveBio}
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4 mr-1" />
                      )}
                      Save
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => setIsEditingBio(true)}
                className="min-h-[60px] p-3 rounded-lg border border-dashed border-border bg-muted/30 cursor-pointer hover:border-accent/50 transition-colors"
              >
                {bio ? (
                  <p className="text-sm text-foreground">{bio}</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    Click to add a bio...
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Specialties Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="w-4 h-4 text-accent" />
              Your Specialties
            </CardTitle>
            <CardDescription className="text-sm">
              Select up to 5 areas you specialize in
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Selected specialties */}
            <div className="flex flex-wrap gap-2">
              {specialties.length > 0 ? (
                specialties.map(id => {
                  const spec = SPECIALTY_OPTIONS.find(s => s.id === id);
                  return spec ? (
                    <Badge 
                      key={id}
                      variant="secondary"
                      className="pl-2 pr-1 py-1 gap-1 bg-accent/10 text-accent border-accent/30"
                    >
                      <span>{spec.emoji}</span>
                      <span className="text-foreground">{spec.label}</span>
                      <button
                        onClick={() => toggleSpecialty(id)}
                        className="ml-1 p-0.5 rounded-full hover:bg-accent/20 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ) : null;
                })
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No specialties selected
                </p>
              )}
            </div>

            {/* Add specialty button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSpecialtyPicker(!showSpecialtyPicker)}
              className="gap-2"
            >
              {showSpecialtyPicker ? (
                <>
                  <Check className="w-4 h-4" />
                  Done
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  {specialties.length > 0 ? 'Edit Specialties' : 'Add Specialties'}
                </>
              )}
            </Button>

            {/* Specialty picker */}
            <AnimatePresence>
              {showSpecialtyPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border">
                    {SPECIALTY_OPTIONS.map((spec) => {
                      const isSelected = specialties.includes(spec.id);
                      return (
                        <button
                          key={spec.id}
                          onClick={() => toggleSpecialty(spec.id)}
                          className={`p-2 rounded-lg border text-left transition-all text-sm flex items-center gap-2 ${
                            isSelected
                              ? 'border-accent bg-accent/10'
                              : 'border-border hover:border-accent/50'
                          }`}
                        >
                          <span>{spec.emoji}</span>
                          <span className="text-foreground truncate">{spec.label}</span>
                          {isSelected && <Check className="w-3 h-3 text-accent ml-auto flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* Service Areas Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="w-4 h-4 text-accent" />
              Service Areas
            </CardTitle>
            <CardDescription className="text-sm">
              Cities and neighborhoods you serve
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Service areas list */}
            <div className="flex flex-wrap gap-2">
              {serviceAreas.length > 0 ? (
                serviceAreas.map(area => (
                  <Badge 
                    key={area}
                    variant="outline"
                    className="pl-2 pr-1 py-1 gap-1"
                  >
                    <MapPin className="w-3 h-3 text-muted-foreground" />
                    <span>{area}</span>
                    <button
                      onClick={() => removeServiceArea(area)}
                      className="ml-1 p-0.5 rounded-full hover:bg-destructive/20 hover:text-destructive transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No service areas added
                </p>
              )}
            </div>

            {/* Add area input */}
            {isAddingArea ? (
              <div className="flex gap-2">
                <Input
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="e.g., Miami Beach, FL"
                  className="flex-1"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addServiceArea();
                    if (e.key === 'Escape') {
                      setIsAddingArea(false);
                      setNewArea("");
                    }
                  }}
                />
                <Button size="sm" onClick={addServiceArea}>
                  <Check className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost"
                  onClick={() => {
                    setIsAddingArea(false);
                    setNewArea("");
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddingArea(true)}
                className="gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Service Area
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Social Handles Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Link2 className="w-4 h-4 text-accent" />
              Social Handles
            </CardTitle>
            <CardDescription className="text-sm">
              Your social media usernames (not OAuth connections)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditingSocial ? (
              <div className="space-y-3">
                {/* Instagram */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                    <Instagram className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <Input
                      value={socialHandles.instagram}
                      onChange={(e) => setSocialHandles(prev => ({ ...prev, instagram: e.target.value }))}
                      placeholder="@yourusername"
                      className="h-9"
                    />
                  </div>
                </div>

                {/* TikTok */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center flex-shrink-0">
                    <TikTokIcon className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <Input
                      value={socialHandles.tiktok}
                      onChange={(e) => setSocialHandles(prev => ({ ...prev, tiktok: e.target.value }))}
                      placeholder="@yourusername"
                      className="h-9"
                    />
                  </div>
                </div>

                {/* YouTube */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center flex-shrink-0">
                    <Youtube className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <Input
                      value={socialHandles.youtube}
                      onChange={(e) => setSocialHandles(prev => ({ ...prev, youtube: e.target.value }))}
                      placeholder="@yourchannel or channel URL"
                      className="h-9"
                    />
                  </div>
                </div>

                {/* Facebook */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
                    <AtSign className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <Input
                      value={socialHandles.facebook}
                      onChange={(e) => setSocialHandles(prev => ({ ...prev, facebook: e.target.value }))}
                      placeholder="facebook.com/yourpage"
                      className="h-9"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={handleSaveSocialHandles}
                    disabled={savingSocial}
                  >
                    {savingSocial ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4 mr-1" />
                    )}
                    Save
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditingSocial(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {hasSocialHandles ? (
                  <div className="flex flex-wrap gap-2">
                    {socialHandles.instagram && (
                      <Badge variant="secondary" className="gap-1.5 py-1 px-2">
                        <Instagram className="w-3 h-3" />
                        <span>{socialHandles.instagram}</span>
                      </Badge>
                    )}
                    {socialHandles.tiktok && (
                      <Badge variant="secondary" className="gap-1.5 py-1 px-2">
                        <TikTokIcon className="w-3 h-3" />
                        <span>{socialHandles.tiktok}</span>
                      </Badge>
                    )}
                    {socialHandles.youtube && (
                      <Badge variant="secondary" className="gap-1.5 py-1 px-2">
                        <Youtube className="w-3 h-3" />
                        <span>{socialHandles.youtube}</span>
                      </Badge>
                    )}
                    {socialHandles.facebook && (
                      <Badge variant="secondary" className="gap-1.5 py-1 px-2">
                        <AtSign className="w-3 h-3" />
                        <span>{socialHandles.facebook}</span>
                      </Badge>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No social handles added yet
                  </p>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingSocial(true)}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  {hasSocialHandles ? 'Edit Handles' : 'Add Social Handles'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Brand Kit Preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <Card className="bg-gradient-to-br from-accent/5 to-primary/5 border-accent/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="w-4 h-4 text-accent" />
              Your Brand at a Glance
            </CardTitle>
            <CardDescription className="text-sm">
              This is how AI understands your brand
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              {specialties.length > 0 && (
                <div className="flex items-start gap-2">
                  <Briefcase className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <span className="text-foreground">
                    Specializes in {specialties.slice(0, 3).map(id => 
                      SPECIALTY_OPTIONS.find(s => s.id === id)?.label
                    ).filter(Boolean).join(", ")}
                    {specialties.length > 3 && ` +${specialties.length - 3} more`}
                  </span>
                </div>
              )}
              {serviceAreas.length > 0 && (
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <span className="text-foreground">
                    Serves {serviceAreas.slice(0, 2).join(", ")}
                    {serviceAreas.length > 2 && ` +${serviceAreas.length - 2} more areas`}
                  </span>
                </div>
              )}
              {bio && (
                <div className="flex items-start gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <span className="text-foreground line-clamp-2">{bio}</span>
                </div>
              )}
              {hasSocialHandles && (
                <div className="flex items-start gap-2">
                  <Link2 className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <span className="text-foreground">
                    Active on {[
                      socialHandles.instagram && 'Instagram',
                      socialHandles.tiktok && 'TikTok',
                      socialHandles.youtube && 'YouTube',
                      socialHandles.facebook && 'Facebook',
                    ].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
              {!specialties.length && !serviceAreas.length && !bio && !hasSocialHandles && (
                <p className="text-muted-foreground italic">
                  Complete your brand identity above to help AI create more personalized content.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
