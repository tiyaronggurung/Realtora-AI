import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { SlideRole } from "@/types/creative-modes";

export interface CarouselSlide {
  id: number;
  imageUrl?: string;
  headline?: string;
  subheadline?: string;
  slideType?: "cover" | "feature" | "testimonial" | "stats" | "cta";
  role?: SlideRole;
}

// Slide role display configuration
const slideRoleConfig: Record<SlideRole, { label: string; emoji: string }> = {
  hook: { label: "Hook", emoji: "🎯" },
  context: { label: "Context", emoji: "📍" },
  value: { label: "Value", emoji: "💡" },
  proof: { label: "Proof", emoji: "📊" },
  cta: { label: "CTA", emoji: "👉" },
};

// Default slide roles for carousel story mode
const defaultSlideRoles: SlideRole[] = ["hook", "context", "value", "proof", "cta"];

interface ContentCarouselSliderProps {
  slides: CarouselSlide[];
  className?: string;
  aspectRatio?: "square" | "portrait" | "landscape";
  showNavigation?: boolean;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  showSlideRoles?: boolean;
}

export function ContentCarouselSlider({
  slides,
  className,
  aspectRatio = "square",
  showNavigation = true,
  autoPlay = false,
  autoPlayInterval = 4000,
  showSlideRoles = true,
}: ContentCarouselSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);

  const slideCount = slides.length;
  const hasMultipleSlides = slideCount > 1;

  const goToSlide = useCallback((index: number) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
  }, [currentIndex]);

  const goToPrevious = useCallback(() => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev === 0 ? slideCount - 1 : prev - 1));
  }, [slideCount]);

  const goToNext = useCallback(() => {
    setDirection(1);
    setCurrentIndex((prev) => (prev === slideCount - 1 ? 0 : prev + 1));
  }, [slideCount]);

  // Auto-play effect
  // Disabled for now to keep slides manual
  // useEffect(() => {
  //   if (!autoPlay || !hasMultipleSlides) return;
  //   const interval = setInterval(goToNext, autoPlayInterval);
  //   return () => clearInterval(interval);
  // }, [autoPlay, hasMultipleSlides, autoPlayInterval, goToNext]);

  const aspectRatioClass = {
    square: "aspect-square",
    portrait: "aspect-[4/5]",
    landscape: "aspect-video",
  }[aspectRatio];

  const variants = {
    enter: (dir: number) => ({
      x: dir > 0 ? "100%" : "-100%",
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir < 0 ? "100%" : "-100%",
      opacity: 0,
    }),
  };

  const currentSlide = slides[currentIndex];
  
  // Get the role for the current slide (from slide data or default)
  const currentRole = currentSlide?.role || defaultSlideRoles[currentIndex];
  const roleConfig = currentRole ? slideRoleConfig[currentRole] : null;

  return (
    <div className={cn("relative group", className)}>
      {/* Main carousel container - Instagram desktop style */}
      <div className={cn("relative overflow-hidden rounded-xl bg-secondary", aspectRatioClass)}>
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 },
            }}
            className="absolute inset-0"
          >
            {currentSlide?.imageUrl ? (
              <img
                src={currentSlide.imageUrl}
                alt={`Slide ${currentIndex + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = "/placeholder.svg";
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent/20 to-primary/20">
                <div className="text-center p-6">
                  <p className="text-lg font-medium text-foreground mb-1">
                    {currentSlide?.headline || `Slide ${currentIndex + 1}`}
                  </p>
                  {currentSlide?.subheadline && (
                    <p className="text-sm text-muted-foreground">
                      {currentSlide.subheadline}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Slide Role Badge */}
            {showSlideRoles && roleConfig && (
              <Badge 
                variant="secondary" 
                className="absolute top-3 left-3 z-20 bg-background/90 backdrop-blur-sm text-[10px] gap-1 border border-border/50"
              >
                <span>{roleConfig.emoji}</span>
                <span className="font-medium">{roleConfig.label}</span>
              </Badge>
            )}

            {/* Text overlay on image */}
            {currentSlide?.imageUrl && (currentSlide?.headline || currentSlide?.subheadline) && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent">
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  {currentSlide.headline && (
                    <p className="text-white font-semibold text-sm line-clamp-2 mb-1">
                      {currentSlide.headline}
                    </p>
                  )}
                  {currentSlide.subheadline && (
                    <p className="text-white/80 text-xs line-clamp-2">
                      {currentSlide.subheadline}
                    </p>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation arrows - Instagram desktop style */}
        {hasMultipleSlides && showNavigation && (
          <>
            <button
              onClick={goToPrevious}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/90 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background z-10"
              aria-label="Previous slide"
            >
              <ChevronLeft className="w-5 h-5 text-foreground" />
            </button>
            <button
              onClick={goToNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-background/90 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background z-10"
              aria-label="Next slide"
            >
              <ChevronRight className="w-5 h-5 text-foreground" />
            </button>
          </>
        )}

        {/* Slide counter badge - top right */}
        {hasMultipleSlides && (
          <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm rounded-full px-2.5 py-1 text-white text-xs font-medium z-10">
            {currentIndex + 1}/{slideCount}
          </div>
        )}
      </div>

      {/* Dot indicators - Instagram style */}
      {hasMultipleSlides && (
        <div className="flex justify-center gap-1.5 mt-3">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={cn(
                "transition-all duration-200",
                index === currentIndex
                  ? "w-2 h-2 rounded-full bg-accent"
                  : "w-1.5 h-1.5 rounded-full bg-muted-foreground/40 hover:bg-muted-foreground/60"
              )}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Mini preview strip for showing all slides at once
export function CarouselPreviewStrip({
  slides,
  currentIndex,
  onSlideSelect,
  className,
}: {
  slides: CarouselSlide[];
  currentIndex: number;
  onSlideSelect: (index: number) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin", className)}>
      {slides.map((slide, index) => (
        <button
          key={slide.id}
          onClick={() => onSlideSelect(index)}
          className={cn(
            "flex-shrink-0 w-10 h-10 rounded-md overflow-hidden transition-all",
            index === currentIndex
              ? "ring-2 ring-accent ring-offset-1 ring-offset-background"
              : "opacity-60 hover:opacity-100"
          )}
        >
          {slide.imageUrl ? (
            <img
              src={slide.imageUrl}
              alt={`Slide ${index + 1}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-secondary flex items-center justify-center text-xs text-muted-foreground">
              {index + 1}
            </div>
          )}
        </button>
      ))}
    </div>
  );
}
