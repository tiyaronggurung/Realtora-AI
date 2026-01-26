import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, ArrowLeft, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { z } from "zod";
import { triggerHaptic } from "@/hooks/use-haptic";
import { supabase } from "@/integrations/supabase/client";
import realtoraLogo from "@/assets/realtora-logo.png";

const calmEasing = [0.16, 1, 0.3, 1] as const;

const emailSchema = z.object({
  email: z.string().trim().email({ message: "Please enter a valid email address" }),
});

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    triggerHaptic('light');

    const result = emailSchema.safeParse({ email });
    if (!result.success) {
      setError(result.error.errors[0].message);
      triggerHaptic('error');
      return;
    }

    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (resetError) {
      toast.error(resetError.message);
      triggerHaptic('error');
      setLoading(false);
      return;
    }

    triggerHaptic('success');
    setSent(true);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      {/* Refined Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-muted/30 to-transparent" />
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 12, repeat: Infinity, ease: calmEasing }}
          className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 15, repeat: Infinity, ease: calmEasing, delay: 2 }}
          className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent/10 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: calmEasing }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: calmEasing }}
        >
          <Link to="/" className="flex items-center justify-center gap-3 mb-12">
            <img src={realtoraLogo} alt="RealTora AI" className="w-11 h-11 rounded-xl shadow-lg" />
            <span className="text-xl font-medium tracking-tight text-foreground">
              Real<span className="text-primary">Tora</span> AI
            </span>
          </Link>
        </motion.div>

        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.6, ease: calmEasing }}
              className="text-center"
            >
              <motion.div 
                className="w-20 h-20 mx-auto mb-8 rounded-full bg-primary/10 flex items-center justify-center"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.2, ease: calmEasing }}
              >
                <CheckCircle className="w-10 h-10 text-primary" />
              </motion.div>
              <h2 className="font-serif text-3xl md:text-4xl tracking-tight text-foreground mb-3">
                Check your email
              </h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                We sent a password reset link to<br />
                <span className="font-medium text-foreground">{email}</span>
              </p>
              <p className="text-sm text-muted-foreground/70 mb-10">
                Didn't receive the email? Check your spam folder or{" "}
                <button
                  onClick={() => setSent(false)}
                  className="text-primary hover:underline font-medium transition-colors"
                >
                  try again
                </button>
              </p>
              <Link to="/login">
                <Button variant="outline" size="lg" className="w-full rounded-full border-border/50 hover:bg-muted/50">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to login
                </Button>
              </Link>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.6, ease: calmEasing }}
            >
              {/* Header with serif typography */}
              <motion.div 
                className="text-center mb-10"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.2, ease: calmEasing }}
              >
                <h2 className="font-serif text-4xl md:text-5xl tracking-tight text-foreground mb-3">
                  Forgot password?
                </h2>
                <p className="text-muted-foreground/80 text-lg">
                  No worries, we'll send you reset instructions
                </p>
              </motion.div>

              {/* Form */}
              <motion.form 
                onSubmit={handleSubmit} 
                className="space-y-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3, ease: calmEasing }}
              >
                <div className="space-y-2">
                  <label htmlFor="email" className="text-sm font-medium text-foreground/80 tracking-wide">
                    Email address
                  </label>
                  <div className="relative group">
                    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity duration-500 -z-10 ${focusedField === 'email' ? 'opacity-100' : ''}`} />
                    <div className="relative">
                      <Mail className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${focusedField === 'email' ? 'text-primary' : 'text-muted-foreground/50'}`} />
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setFocusedField('email')}
                        onBlur={() => setFocusedField(null)}
                        placeholder="you@example.com"
                        className={`w-full h-14 pl-12 pr-4 rounded-2xl bg-muted/30 border text-base transition-all duration-300 focus:outline-none focus:bg-background focus:border-primary/50 focus:shadow-lg focus:shadow-primary/5 ${
                          error ? "border-destructive/50 bg-destructive/5" : "border-border/30 hover:border-border/50"
                        }`}
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <AnimatePresence>
                    {error && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3, ease: calmEasing }}
                        className="text-sm text-destructive flex items-center gap-2 pl-1"
                      >
                        <span className="inline-block w-1 h-1 rounded-full bg-destructive" />
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.2 }}
                >
                  <Button
                    type="submit"
                    size="xl"
                    className="w-full h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25 transition-all duration-300"
                    disabled={loading}
                  >
                    {loading ? (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center gap-2"
                      >
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Sending...</span>
                      </motion.div>
                    ) : (
                      <span className="font-medium">Reset password</span>
                    )}
                  </Button>
                </motion.div>
              </motion.form>

              {/* Back to login */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.4, ease: calmEasing }}
              >
                <Link
                  to="/login"
                  className="flex items-center justify-center gap-2 mt-8 text-sm text-muted-foreground/70 hover:text-foreground transition-colors duration-300"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to login
                </Link>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
