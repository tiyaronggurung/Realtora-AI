import { motion } from "framer-motion";
import type { Easing } from "framer-motion";
import { User, Mail, Phone, Building, Upload, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

export interface EndSceneConfig {
  style: "traditional" | "modern" | "minimal" | "card";
  agentName: string;
  title: string;
  phone: string;
  email: string;
  brokerage: string;
  headshotUrl: string | null;
  logoUrl: string | null;
  callToAction: string;
  ctaUrl: string; // CTA link for lead generation
}

interface VideoEndSceneProps {
  config: EndSceneConfig;
  onChange: (config: EndSceneConfig) => void;
  profileHeadshot?: string | null;
  profileLogo?: string | null;
  profileName?: string | null;
  profileTitle?: string | null;
}

export const defaultEndConfig: EndSceneConfig = {
  style: "modern",
  agentName: "",
  title: "",
  phone: "",
  email: "",
  brokerage: "",
  headshotUrl: null,
  logoUrl: null,
  callToAction: "Schedule Your Private Showing",
  ctaUrl: "",
};

const endStyles = [
  { 
    id: "traditional", 
    name: "Traditional", 
    desc: "Classic real estate layout"
  },
  { 
    id: "modern", 
    name: "Modern", 
    desc: "Clean, contemporary design"
  },
  { 
    id: "minimal", 
    name: "Minimal", 
    desc: "Simple, elegant finish"
  },
  { 
    id: "card", 
    name: "Card", 
    desc: "Business card style overlay"
  },
];

export function VideoEndScene({ 
  config, 
  onChange,
  profileHeadshot,
  profileLogo,
  profileName,
  profileTitle
}: VideoEndSceneProps) {
  const updateConfig = (updates: Partial<EndSceneConfig>) => {
    onChange({ ...config, ...updates });
  };

  // Auto-fill from profile on first render if empty
  const agentName = config.agentName || profileName || "";
  const title = config.title || profileTitle || "";
  const headshotUrl = config.headshotUrl || profileHeadshot || null;
  const logoUrl = config.logoUrl || profileLogo || null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: CALM_EASING }}
      className="space-y-6"
    >
      <div>
        <h3 className="text-lg font-semibold mb-2">End Scene</h3>
        <p className="text-sm text-muted-foreground">
          Add your branding and contact information
        </p>
      </div>

      {/* Style Selection */}
      <div className="space-y-3">
        <Label>End Style</Label>
        <div className="grid grid-cols-2 gap-2">
          {endStyles.map((style) => (
            <motion.button
              key={style.id}
              onClick={() => updateConfig({ style: style.id as EndSceneConfig["style"] })}
              className={cn(
                "p-3 rounded-xl border-2 transition-all text-left",
                config.style === style.id
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <p className="font-medium text-sm">{style.name}</p>
              <p className="text-xs text-muted-foreground">{style.desc}</p>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Headshot & Logo */}
      <div className="grid grid-cols-2 gap-4">
        {/* Headshot */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <User className="w-4 h-4" />
            Headshot
          </Label>
          <div className="relative aspect-square rounded-xl border-2 border-dashed border-muted-foreground/30 overflow-hidden bg-muted/50 flex items-center justify-center">
            {headshotUrl ? (
              <>
                <img 
                  src={headshotUrl} 
                  alt="Agent headshot" 
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => updateConfig({ headshotUrl: null })}
                  className="absolute top-2 right-2 p-1 bg-black/50 rounded-full hover:bg-black/70"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </>
            ) : (
              <div className="text-center p-4">
                <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  Set in Settings → Brand
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Logo */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Building className="w-4 h-4" />
            Logo
          </Label>
          <div className="relative aspect-square rounded-xl border-2 border-dashed border-muted-foreground/30 overflow-hidden bg-muted/50 flex items-center justify-center">
            {logoUrl ? (
              <>
                <img 
                  src={logoUrl} 
                  alt="Brokerage logo" 
                  className="w-full h-full object-contain p-4"
                />
                <button
                  onClick={() => updateConfig({ logoUrl: null })}
                  className="absolute top-2 right-2 p-1 bg-black/50 rounded-full hover:bg-black/70"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </>
            ) : (
              <div className="text-center p-4">
                <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">
                  Set in Settings → Brand
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Contact Information */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Your Name</Label>
            <Input
              placeholder="Jane Smith"
              value={agentName}
              onChange={(e) => updateConfig({ agentName: e.target.value })}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              placeholder="Luxury Real Estate Agent"
              value={title}
              onChange={(e) => updateConfig({ title: e.target.value })}
              className="h-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Phone className="w-3 h-3" />
              Phone
            </Label>
            <Input
              placeholder="(555) 123-4567"
              value={config.phone}
              onChange={(e) => updateConfig({ phone: e.target.value })}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Mail className="w-3 h-3" />
              Email
            </Label>
            <Input
              placeholder="agent@example.com"
              value={config.email}
              onChange={(e) => updateConfig({ email: e.target.value })}
              className="h-10"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Brokerage Name</Label>
          <Input
            placeholder="Luxury Real Estate Co."
            value={config.brokerage}
            onChange={(e) => updateConfig({ brokerage: e.target.value })}
            className="h-10"
          />
        </div>

        <div className="space-y-2">
          <Label>Call to Action</Label>
          <Input
            placeholder="Schedule Your Private Showing"
            value={config.callToAction}
            onChange={(e) => updateConfig({ callToAction: e.target.value })}
            className="h-10"
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            CTA Link
            <span className="text-xs text-muted-foreground">(optional)</span>
          </Label>
          <Input
            placeholder="https://yoursite.com/contact or leave empty for auto-generated"
            value={config.ctaUrl}
            onChange={(e) => updateConfig({ ctaUrl: e.target.value })}
            className="h-10"
          />
          <p className="text-xs text-muted-foreground">
            Add a link for lead capture. Leave empty to auto-generate a landing page.
          </p>
        </div>
      </div>

      {/* Live Preview */}
      <div className="space-y-2">
        <Label>Preview</Label>
        <div className={cn(
          "relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-muted to-muted/50"
        )}>
          <div className={cn(
            "absolute inset-0 flex items-center justify-center p-6",
            config.style === "modern" && "bg-gradient-to-t from-black/90 via-black/60 to-black/40",
            config.style === "traditional" && "bg-black/70",
            config.style === "minimal" && "bg-black/50",
            config.style === "card" && "bg-black/60"
          )}>
            <div className={cn(
              "text-center text-white space-y-4",
              config.style === "card" && "bg-white/10 backdrop-blur-md rounded-2xl p-6"
            )}>
              {/* Headshot for certain styles */}
              {(config.style === "modern" || config.style === "card") && headshotUrl && (
                <img 
                  src={headshotUrl}
                  alt=""
                  className="w-20 h-20 mx-auto rounded-full object-cover border-2 border-white/30"
                />
              )}
              
              {/* CTA */}
              <p className="text-lg font-medium text-white/90">
                {config.callToAction || "Schedule Your Private Showing"}
              </p>
              
              {/* Agent Info */}
              <div className="space-y-1">
                <h3 className="text-xl font-semibold">
                  {agentName || "Agent Name"}
                </h3>
                {title && (
                  <p className="text-sm text-white/70">{title}</p>
                )}
              </div>
              
              {/* Contact */}
              <div className="flex items-center justify-center gap-4 text-sm text-white/80">
                {config.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {config.phone}
                  </span>
                )}
                {config.email && (
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {config.email}
                  </span>
                )}
              </div>
              
              {/* Logo */}
              {logoUrl && (
                <img 
                  src={logoUrl}
                  alt=""
                  className="h-8 mx-auto object-contain opacity-80"
                />
              )}
              
              {config.brokerage && !logoUrl && (
                <p className="text-xs text-white/60">{config.brokerage}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
