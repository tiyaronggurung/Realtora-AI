import { useState, useMemo } from "react";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CreditCard, 
  Lock, 
  CheckCircle2, 
  Loader2, 
  Plus, 
  Trash2, 
  Star,
  ArrowLeft
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Card brand detection based on card number prefix
type CardBrand = "Visa" | "Mastercard" | "Amex" | "Discover" | "Unknown";

const detectCardBrand = (cardNumber: string): CardBrand => {
  const num = cardNumber.replace(/\s/g, "");
  if (/^4/.test(num)) return "Visa";
  if (/^5[1-5]/.test(num) || /^2[2-7]/.test(num)) return "Mastercard";
  if (/^3[47]/.test(num)) return "Amex";
  if (/^6(?:011|5)/.test(num)) return "Discover";
  return "Unknown";
};

// Card brand icons as SVG components
const CardBrandIcon = ({ brand, className = "w-8 h-5" }: { brand: string; className?: string }) => {
  switch (brand) {
    case "Visa":
      return (
        <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="32" rx="4" fill="#1A1F71"/>
          <path d="M19.5 21H17L18.7 11H21.2L19.5 21ZM15.3 11L12.9 17.9L12.6 16.5L11.7 12.1C11.7 12.1 11.6 11 10.2 11H6.1L6 11.2C6 11.2 7.5 11.5 9.3 12.5L11.5 21H14.1L18 11H15.3ZM35.1 21H37.4L35.4 11H33.3C32.1 11 31.8 11.9 31.8 11.9L28 21H30.6L31.1 19.5H34.3L35.1 21ZM31.9 17.5L33.3 13.6L34.1 17.5H31.9ZM28.4 13.8L28.8 11.3C28.8 11.3 27.4 10.8 26 10.8C24.4 10.8 21 11.5 21 14.3C21 16.9 24.7 16.9 24.7 18.3C24.7 19.7 21.4 19.4 20.1 18.4L19.7 21C19.7 21 21.1 21.6 23.1 21.6C25.1 21.6 28.3 20.5 28.3 17.9C28.3 15.2 24.5 15 24.5 13.8C24.5 12.6 27 12.8 28.4 13.8Z" fill="white"/>
        </svg>
      );
    case "Mastercard":
      return (
        <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="32" rx="4" fill="#1A1A1A"/>
          <circle cx="19" cy="16" r="8" fill="#EB001B"/>
          <circle cx="29" cy="16" r="8" fill="#F79E1B"/>
          <path d="M24 10.5C25.9 12 27.1 14.3 27.1 16.9C27.1 19.5 25.9 21.8 24 23.3C22.1 21.8 20.9 19.5 20.9 16.9C20.9 14.3 22.1 12 24 10.5Z" fill="#FF5F00"/>
        </svg>
      );
    case "Amex":
      return (
        <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="32" rx="4" fill="#006FCF"/>
          <path d="M11 16L8 11H10.5L12 14L13.5 11H16L13 16L16 21H13.5L12 18L10.5 21H8L11 16Z" fill="white"/>
          <path d="M17 11H22V13H19V15H22V17H19V19H22V21H17V11Z" fill="white"/>
          <path d="M23 11H26.5C28.4 11 29.5 12 29.5 13.5C29.5 15 28.4 16 26.5 16H25V21H23V11ZM25 14H26.2C26.8 14 27.2 13.8 27.2 13.5C27.2 13.2 26.8 13 26.2 13H25V14Z" fill="white"/>
          <path d="M30 11H35V13H32V15H35V17H32V19H35V21H30V11Z" fill="white"/>
          <path d="M36 11H38.5L40 15L41.5 11H44L41 21H39L36 11Z" fill="white"/>
        </svg>
      );
    case "Discover":
      return (
        <svg className={className} viewBox="0 0 48 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect width="48" height="32" rx="4" fill="#FF6000"/>
          <ellipse cx="28" cy="16" rx="6" ry="6" fill="#FFFFFF"/>
          <path d="M8 13H10.5C12 13 13 14 13 15.5C13 17 12 18 10.5 18H9.5V20H8V13ZM9.5 16.8H10.3C11 16.8 11.4 16.4 11.4 15.7C11.4 15 11 14.6 10.3 14.6H9.5V16.8Z" fill="white"/>
        </svg>
      );
    default:
      return <CreditCard className={className} />;
  }
};

// Validation schema
const cardSchema = z.object({
  cardNumber: z
    .string()
    .min(1, "Card number is required")
    .regex(/^[\d\s]{16,19}$/, "Invalid card number"),
  expiry: z
    .string()
    .min(1, "Expiry date is required")
    .regex(/^(0[1-9]|1[0-2])\/([0-9]{2})$/, "Invalid expiry (MM/YY)"),
  cvc: z
    .string()
    .min(1, "CVC is required")
    .regex(/^[0-9]{3,4}$/, "Invalid CVC"),
  name: z
    .string()
    .min(1, "Cardholder name is required")
    .max(100, "Name too long"),
});

type CardFormData = z.infer<typeof cardSchema>;

interface SavedCard {
  id: string;
  last4: string;
  brand: string;
  expiry: string;
  isDefault: boolean;
}

interface PaymentMethodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PaymentMethodDialog({ open, onOpenChange }: PaymentMethodDialogProps) {
  // Mock saved cards - in real app, fetch from Stripe
  const [savedCards, setSavedCards] = useState<SavedCard[]>([
    { id: "1", last4: "4242", brand: "Visa", expiry: "12/26", isDefault: true },
  ]);
  
  // Start with "add" view if no cards, otherwise show list
  const [view, setView] = useState<"list" | "add">(savedCards.length === 0 ? "add" : "list");
  const [formData, setFormData] = useState<CardFormData>({
    cardNumber: "",
    expiry: "",
    cvc: "",
    name: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CardFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Detect card brand based on input
  const detectedBrand = useMemo(() => detectCardBrand(formData.cardNumber), [formData.cardNumber]);

  // Format card number with spaces
  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length ? parts.join(" ") : v;
  };

  // Format expiry date
  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
    }
    return v;
  };

  const handleChange = (field: keyof CardFormData, value: string) => {
    let formattedValue = value;
    
    if (field === "cardNumber") {
      formattedValue = formatCardNumber(value);
    } else if (field === "expiry") {
      formattedValue = formatExpiry(value.replace("/", ""));
    } else if (field === "cvc") {
      formattedValue = value.replace(/[^0-9]/g, "").substring(0, 4);
    }

    setFormData((prev) => ({ ...prev, [field]: formattedValue }));
    
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const result = cardSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof CardFormData, string>> = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as keyof CardFormData;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    // Add new card to list
    const last4 = formData.cardNumber.replace(/\s/g, "").slice(-4);
    const newCard: SavedCard = {
      id: Date.now().toString(),
      last4,
      brand: detectedBrand !== "Unknown" ? detectedBrand : "Visa",
      expiry: formData.expiry,
      isDefault: savedCards.length === 0,
    };
    
    setSavedCards(prev => [...prev, newCard]);
    setSaving(false);
    setSuccess(true);
    
    toast.success("New payment method added");
    
    setTimeout(() => {
      setSuccess(false);
      setFormData({ cardNumber: "", expiry: "", cvc: "", name: "" });
      setView("list");
    }, 1500);
  };

  const handleSetDefault = async (cardId: string) => {
    setSavedCards(prev => 
      prev.map(card => ({
        ...card,
        isDefault: card.id === cardId,
      }))
    );
    toast.success("Default payment method updated");
  };

  const handleDelete = async (cardId: string) => {
    // Check if this is the only card
    if (savedCards.length === 1) {
      toast.error("You must have at least one payment method. Add a new card before removing this one.");
      return;
    }

    setDeletingId(cardId);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    
    const cardToDelete = savedCards.find(c => c.id === cardId);
    const wasDefault = cardToDelete?.isDefault;
    
    setSavedCards(prev => {
      const filtered = prev.filter(card => card.id !== cardId);
      // If we deleted the default, make the first remaining card default
      if (wasDefault && filtered.length > 0) {
        filtered[0].isDefault = true;
      }
      return filtered;
    });
    
    setDeletingId(null);
    toast.success("Payment method removed");
  };

  const handleClose = (open: boolean) => {
    if (!saving && !deletingId) {
      setSuccess(false);
      setErrors({});
      // Reset to appropriate view based on card count
      setView(savedCards.length === 0 ? "add" : "list");
      onOpenChange(open);
    }
  };

  const canDelete = savedCards.length > 1;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <AnimatePresence mode="wait">
          {/* Success State */}
          {success && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="py-8 flex flex-col items-center gap-3"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.1 }}
                className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center"
              >
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </motion.div>
              <p className="text-lg font-medium text-foreground">Card Added!</p>
              <p className="text-sm text-muted-foreground">Your payment method has been saved</p>
            </motion.div>
          )}

          {/* List View */}
          {!success && view === "list" && (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-accent" />
                  Payment Methods
                </DialogTitle>
                <DialogDescription>
                  Manage your saved payment methods
                </DialogDescription>
              </DialogHeader>

              {/* Saved Cards */}
              <div className="space-y-3">
                {savedCards.map((card) => (
                  <div
                    key={card.id}
                    className={cn(
                      "flex items-center justify-between p-4 rounded-xl border transition-all",
                      card.isDefault 
                        ? "border-accent bg-accent/5" 
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                        <CardBrandIcon brand={card.brand} className="w-8 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">
                            {card.brand} •••• {card.last4}
                          </span>
                          {card.isDefault && (
                            <Badge variant="secondary" className="text-xs bg-accent/20 text-accent border-0">
                              Default
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Expires {card.expiry}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!card.isDefault && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleSetDefault(card.id)}
                          title="Set as default"
                        >
                          <Star className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "h-8 w-8",
                          canDelete 
                            ? "text-destructive hover:text-destructive hover:bg-destructive/10" 
                            : "text-muted-foreground cursor-not-allowed"
                        )}
                        onClick={() => canDelete && handleDelete(card.id)}
                        disabled={deletingId === card.id || !canDelete}
                        title={canDelete ? "Remove card" : "Add another card first to remove this one"}
                      >
                        {deletingId === card.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>


              {/* Add New Card Button */}
              <Button 
                variant="outline" 
                className="w-full gap-2"
                onClick={() => setView("add")}
              >
                <Plus className="w-4 h-4" />
                Add New Card
              </Button>
            </motion.div>
          )}

          {/* Add Card View */}
          {!success && view === "add" && (
            <motion.div
              key="add"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 -ml-2"
                    onClick={() => setView("list")}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  Add Payment Method
                </DialogTitle>
                <DialogDescription>
                  Enter your card details below
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                {/* Card Number */}
                <div className="space-y-2">
                  <Label htmlFor="cardNumber">Card Number</Label>
                  <div className="relative">
                    <Input
                      id="cardNumber"
                      placeholder="1234 5678 9012 3456"
                      value={formData.cardNumber}
                      onChange={(e) => handleChange("cardNumber", e.target.value)}
                      maxLength={19}
                      className={cn("pr-14", errors.cardNumber ? "border-destructive" : "")}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <CardBrandIcon brand={detectedBrand} className="w-8 h-5" />
                    </div>
                  </div>
                  {errors.cardNumber && (
                    <p className="text-xs text-destructive">{errors.cardNumber}</p>
                  )}
                </div>

                {/* Expiry and CVC */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="expiry">Expiry Date</Label>
                    <Input
                      id="expiry"
                      placeholder="MM/YY"
                      value={formData.expiry}
                      onChange={(e) => handleChange("expiry", e.target.value)}
                      maxLength={5}
                      className={errors.expiry ? "border-destructive" : ""}
                    />
                    {errors.expiry && (
                      <p className="text-xs text-destructive">{errors.expiry}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cvc">CVC</Label>
                    <Input
                      id="cvc"
                      placeholder="123"
                      value={formData.cvc}
                      onChange={(e) => handleChange("cvc", e.target.value)}
                      maxLength={4}
                      type="password"
                      className={errors.cvc ? "border-destructive" : ""}
                    />
                    {errors.cvc && (
                      <p className="text-xs text-destructive">{errors.cvc}</p>
                    )}
                  </div>
                </div>

                {/* Cardholder Name */}
                <div className="space-y-2">
                  <Label htmlFor="name">Cardholder Name</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className={errors.name ? "border-destructive" : ""}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                  )}
                </div>

                {/* Security Note */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Your payment information is encrypted and secure</span>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setView("list")}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      "Add Card"
                    )}
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}