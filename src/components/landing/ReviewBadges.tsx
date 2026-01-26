import { Star } from "lucide-react";
import { motion } from "framer-motion";

const reviews = [
  {
    platform: "Trustpilot",
    rating: 4.8,
    reviewCount: "2,847",
    color: "#00b67a",
    logo: (
      <svg viewBox="0 0 126 31" className="h-6 w-auto" fill="currentColor">
        <path d="M36.5 11.5h-3.1l-1-3-1 3h-3.1l2.5 1.9-.9 3 2.5-1.9 2.5 1.9-.9-3 2.5-1.9zm10.8 0h-3.1l-1-3-1 3h-3.1l2.5 1.9-.9 3 2.5-1.9 2.5 1.9-.9-3 2.5-1.9zm10.8 0h-3.1l-1-3-1 3h-3.1l2.5 1.9-.9 3 2.5-1.9 2.5 1.9-.9-3 2.5-1.9zm10.8 0h-3.1l-1-3-1 3h-3.1l2.5 1.9-.9 3 2.5-1.9 2.5 1.9-.9-3 2.5-1.9zm10.8 0h-3.1l-1-3-1 3h-3.1l2.5 1.9-.9 3 2.5-1.9 2.5 1.9-.9-3 2.5-1.9z" />
      </svg>
    ),
  },
  {
    platform: "G2",
    rating: 4.9,
    reviewCount: "1,234",
    color: "#ff492c",
    logo: (
      <svg viewBox="0 0 40 40" className="h-8 w-8" fill="currentColor">
        <circle cx="20" cy="20" r="18" fill="#ff492c" />
        <text x="20" y="26" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">G2</text>
      </svg>
    ),
  },
  {
    platform: "Capterra",
    rating: 4.7,
    reviewCount: "856",
    color: "#ff9d28",
    logo: (
      <svg viewBox="0 0 40 40" className="h-8 w-8">
        <rect width="40" height="40" rx="4" fill="#044d80" />
        <path d="M10 12h8v8h-8z" fill="#ff9d28" />
        <path d="M22 12h8v8h-8z" fill="#68c5ed" />
        <path d="M10 24h8v8h-8z" fill="#68c5ed" />
        <path d="M22 24h8v8h-8z" fill="#ff9d28" />
      </svg>
    ),
  },
  {
    platform: "GetApp",
    rating: 4.8,
    reviewCount: "723",
    color: "#0095d9",
    logo: (
      <svg viewBox="0 0 40 40" className="h-8 w-8">
        <circle cx="20" cy="20" r="18" fill="#0095d9" />
        <text x="20" y="24" textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">GetApp</text>
      </svg>
    ),
  },
];

const StarRating = ({ rating, color }: { rating: number; color: string }) => {
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  return (
    <div className="flex items-center gap-0.5">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className="h-4 w-4"
          fill={i < fullStars ? color : i === fullStars && hasHalfStar ? color : "transparent"}
          stroke={color}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
};

export function ReviewBadges() {
  return (
    <section className="py-12 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Rated #1 Real Estate Marketing Platform
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {reviews.map((review, index) => (
            <motion.a
              key={review.platform}
              href="#"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group flex flex-col items-center gap-3 p-4 bg-background rounded-xl border border-border/50 hover:border-primary/30 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-center gap-2">
                {review.logo}
                <span className="font-semibold text-foreground">{review.platform}</span>
              </div>
              
              <StarRating rating={review.rating} color={review.color} />
              
              <div className="text-center">
                <span className="text-2xl font-bold text-foreground">{review.rating}</span>
                <span className="text-muted-foreground">/5</span>
              </div>
              
              <p className="text-xs text-muted-foreground">
                {review.reviewCount} reviews
              </p>
            </motion.a>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="text-center mt-8"
        >
          <p className="text-sm text-muted-foreground">
            ⭐ Over <span className="font-semibold text-foreground">5,600+</span> verified reviews across all platforms
          </p>
        </motion.div>
      </div>
    </section>
  );
}
