import { motion } from "framer-motion";
import { Lightbulb } from "lucide-react";

const whyThisContent: Record<string, { title: string; points: string[] }> = {
  market_update: {
    title: "Why Market Updates Work",
    points: [
      "Positions you as a local market expert",
      "Provides value without being salesy",
      "Drives engagement from buyers and sellers",
      "Algorithm-friendly educational content",
    ],
  },
  neighborhood: {
    title: "Why Neighborhood Content Works",
    points: [
      "Attracts relocating buyers researching areas",
      "Shows deep local knowledge and expertise",
      "Highly shareable by local residents",
      "Builds community connection and trust",
    ],
  },
  buyer_tips: {
    title: "Why Buyer Tips Work",
    points: [
      "Attracts potential buyers to your profile",
      "Establishes you as a helpful resource",
      "Creates save-worthy content",
      "Generates DMs from interested buyers",
    ],
  },
  seller_tips: {
    title: "Why Seller Tips Work",
    points: [
      "Attracts homeowners considering selling",
      "Demonstrates your listing expertise",
      "Creates shareable, valuable content",
      "Generates listing appointment inquiries",
    ],
  },
  weekly_pack: {
    title: "Why Weekly Content Packs Work",
    points: [
      "Ensures consistent posting schedule",
      "Balanced mix of content types",
      "Saves hours of content planning",
      "Maintains audience engagement momentum",
    ],
  },
  listing_kit: {
    title: "Why Listing Kits Work",
    points: [
      "Maximizes exposure for new listings",
      "Creates multi-platform presence",
      "Professional, cohesive marketing",
      "Impresses sellers with your marketing plan",
    ],
  },
};

interface WhyThisPanelProps {
  actionType: string;
}

export function WhyThisPanel({ actionType }: WhyThisPanelProps) {
  const content = whyThisContent[actionType];

  if (!content) return null;

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className="p-4 rounded-lg bg-accent/5 border border-accent/20"
    >
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb className="w-4 h-4 text-accent" />
        <span className="font-medium text-sm">{content.title}</span>
      </div>
      <ul className="space-y-2">
        {content.points.map((point, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex items-start gap-2 text-sm text-muted-foreground"
          >
            <span className="text-accent mt-1">•</span>
            {point}
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}
