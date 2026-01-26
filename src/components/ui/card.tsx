import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Calm luxury hover animation styles
const calmHoverStyles = "hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:shadow-md";
const calmTransition = "transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]";

const cardVariants = cva(
  cn("rounded-xl border bg-card text-card-foreground", calmTransition),
  {
    variants: {
      variant: {
        default: cn("shadow-sm", calmHoverStyles),
        glass: cn("bg-card/80 backdrop-blur-xl border-border/50 shadow-sm", calmHoverStyles),
        elevated: cn("shadow-lg hover:shadow-xl", calmHoverStyles),
        flat: "shadow-none border-border/50",
        interactive: cn("shadow-sm hover:shadow-md hover:border-primary/20 cursor-pointer", calmHoverStyles),
        gradient: cn("shadow-sm", calmHoverStyles),
        accent: cn("border-accent/20 bg-accent/5", calmHoverStyles),
        success: cn("border-success/20 bg-success/5", calmHoverStyles),
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ variant, className }))}
      {...props}
    />
  )
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-xl font-semibold leading-none tracking-tight", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />,
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, cardVariants };
