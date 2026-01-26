import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Eye, EyeOff, ArrowLeft, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { z } from "zod";
import { triggerHaptic } from "@/hooks/use-haptic";
import { supabase } from "@/integrations/supabase/client";
import realtoraLogo from "@/assets/realtora-logo.png";

const calmEasing = [0.16, 1, 0.3, 1] as const;

const passwordSchema = z.object({
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [validSession, setValidSession] = useState<boolean | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    // Check if we have a valid recovery session
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      // If there's a session from the recovery link, we're good
      setValidSession(!!session);
    };
    
    checkSession();

    // Listen for auth state changes (recovery link clicked)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setValidSession(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    triggerHaptic('light');

    const result = passwordSchema.safeParse({ password, confirmPassword });
    if (!result.success) {
      const fieldErrors: { password?: string; confirmPassword?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === "password") fieldErrors.password = err.message;
        if (err.path[0] === "confirmPassword") fieldErrors.confirmPassword = err.message;
      });
      setErrors(fieldErrors);
      triggerHaptic('error');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      toast.error(error.message);
      triggerHaptic('error');
      setLoading(false);
      return;
    }

    triggerHaptic('success');
    setSuccess(true);
    setLoading(false);

    // Redirect to dashboard after 2 seconds
    setTimeout(() => {
      navigate('/dashboard', { replace: true });
    }, 2000);
  };

  // Password strength indicator
  const getPasswordStrength = (pwd: string) => {
    let strength = 0;
    if (pwd.length >= 6) strength++;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    return strength;
  };

  const passwordStrength = getPasswordStrength(password);
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong', 'Excellent'];
  const strengthColors = ['bg-destructive', 'bg-destructive/70', 'bg-accent', 'bg-primary', 'bg-primary'];

  if (validSession === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: calmEasing }}
        >
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </motion.div>
      </div>
    );
  }

  if (validSession === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        {/* Background */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-muted/30 to-transparent" />
        </div>
        
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: calmEasing }}
          className="w-full max-w-md text-center"
        >
          <motion.div 
            className="w-20 h-20 mx-auto mb-8 rounded-full bg-destructive/10 flex items-center justify-center"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2, ease: calmEasing }}
          >
            <AlertCircle className="w-10 h-10 text-destructive" />
          </motion.div>
          <h2 className="font-serif text-3xl md:text-4xl tracking-tight text-foreground mb-3">
            Invalid or expired link
          </h2>
          <p className="text-muted-foreground/80 mb-10 leading-relaxed">
            This password reset link is invalid or has expired.<br />Please request a new one.
          </p>
          <Link to="/forgot-password">
            <Button size="lg" className="w-full rounded-full">Request new link</Button>
          </Link>
        </motion.div>
      </div>
    );
  }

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
          {success ? (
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
                Password updated!
              </h2>
              <p className="text-muted-foreground/80 mb-8 leading-relaxed">
                Your password has been successfully reset.<br />Redirecting you to the dashboard...
              </p>
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground/70">Redirecting...</span>
              </div>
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
                  Set new password
                </h2>
                <p className="text-muted-foreground/80 text-lg">
                  Your new password must be different from previous passwords
                </p>
              </motion.div>

              {/* Form */}
              <motion.form 
                onSubmit={handleSubmit} 
                className="space-y-5"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3, ease: calmEasing }}
              >
                {/* New Password Field */}
                <div className="space-y-2">
                  <label htmlFor="password" className="text-sm font-medium text-foreground/80 tracking-wide">
                    New password
                  </label>
                  <div className="relative group">
                    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity duration-500 -z-10 ${focusedField === 'password' ? 'opacity-100' : ''}`} />
                    <div className="relative">
                      <Lock className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${focusedField === 'password' ? 'text-primary' : 'text-muted-foreground/50'}`} />
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() => setFocusedField(null)}
                        placeholder="••••••••"
                        className={`w-full h-14 pl-12 pr-14 rounded-2xl bg-muted/30 border text-base transition-all duration-300 focus:outline-none focus:bg-background focus:border-primary/50 focus:shadow-lg focus:shadow-primary/5 ${
                          errors.password ? "border-destructive/50 bg-destructive/5" : "border-border/30 hover:border-border/50"
                        }`}
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowPassword(!showPassword);
                          triggerHaptic('light');
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground p-1 rounded-lg hover:bg-muted/50 transition-colors duration-300"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  
                  {/* Password Strength Indicator */}
                  {password && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: calmEasing }}
                      className="space-y-2 pt-1"
                    >
                      <div className="flex gap-1">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <motion.div
                            key={i}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.3, delay: i * 0.05, ease: calmEasing }}
                            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                              i < passwordStrength ? strengthColors[passwordStrength - 1] : 'bg-muted'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground/70">
                        Password strength: <span className="font-medium text-foreground/70">{strengthLabels[passwordStrength - 1] || 'Too weak'}</span>
                      </p>
                    </motion.div>
                  )}

                  <AnimatePresence>
                    {errors.password && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3, ease: calmEasing }}
                        className="text-sm text-destructive flex items-center gap-2 pl-1"
                      >
                        <span className="inline-block w-1 h-1 rounded-full bg-destructive" />
                        {errors.password}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                {/* Confirm Password Field */}
                <div className="space-y-2">
                  <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground/80 tracking-wide">
                    Confirm password
                  </label>
                  <div className="relative group">
                    <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 opacity-0 group-focus-within:opacity-100 blur-sm transition-opacity duration-500 -z-10 ${focusedField === 'confirmPassword' ? 'opacity-100' : ''}`} />
                    <div className="relative">
                      <Lock className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 transition-colors duration-300 ${focusedField === 'confirmPassword' ? 'text-primary' : 'text-muted-foreground/50'}`} />
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onFocus={() => setFocusedField('confirmPassword')}
                        onBlur={() => setFocusedField(null)}
                        placeholder="••••••••"
                        className={`w-full h-14 pl-12 pr-14 rounded-2xl bg-muted/30 border text-base transition-all duration-300 focus:outline-none focus:bg-background focus:border-primary/50 focus:shadow-lg focus:shadow-primary/5 ${
                          errors.confirmPassword ? "border-destructive/50 bg-destructive/5" : "border-border/30 hover:border-border/50"
                        }`}
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowConfirmPassword(!showConfirmPassword);
                          triggerHaptic('light');
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground p-1 rounded-lg hover:bg-muted/50 transition-colors duration-300"
                      >
                        {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <AnimatePresence>
                    {errors.confirmPassword && (
                      <motion.p
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.3, ease: calmEasing }}
                        className="text-sm text-destructive flex items-center gap-2 pl-1"
                      >
                        <span className="inline-block w-1 h-1 rounded-full bg-destructive" />
                        {errors.confirmPassword}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <motion.div
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.2 }}
                  className="pt-2"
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
                        <span>Updating...</span>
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
