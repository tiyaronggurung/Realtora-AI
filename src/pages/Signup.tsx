import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Briefcase, Instagram, ArrowRight, Loader2, Check, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LocationAutocomplete } from "@/components/ui/location-autocomplete";
import { toast } from "sonner";
import { triggerHaptic } from "@/hooks/use-haptic";
import { useMaintenanceMode } from "@/hooks/use-maintenance-mode";
import { supabase } from "@/integrations/supabase/client";
import { MaintenanceGate } from "@/components/maintenance/MaintenanceGate";
import realtoraLogo from "@/assets/realtora-logo.png";

const specialties = [
  { id: "residential", label: "Residential", emoji: "🏠" },
  { id: "luxury", label: "Luxury", emoji: "💎" },
  { id: "commercial", label: "Commercial", emoji: "🏢" },
  { id: "investment", label: "Investment", emoji: "📈" },
  { id: "first-time", label: "First-Time Buyers", emoji: "🔑" },
  { id: "relocation", label: "Relocation", emoji: "✈️" },
  { id: "condos", label: "Condos & Townhomes", emoji: "🏙️" },
  { id: "new-construction", label: "New Construction", emoji: "🏗️" },
  { id: "waterfront", label: "Waterfront", emoji: "🌊" },
  { id: "vacation", label: "Vacation Homes", emoji: "🏖️" },
  { id: "seniors", label: "Senior Living", emoji: "👴" },
  { id: "military", label: "Military & VA", emoji: "🎖️" },
  { id: "foreclosures", label: "Foreclosures & REO", emoji: "🏚️" },
  { id: "land", label: "Land & Lots", emoji: "🌳" },
  { id: "multifamily", label: "Multi-Family", emoji: "🏘️" },
  { id: "rentals", label: "Rentals", emoji: "🔐" },
];

const MAX_SPECIALTIES = 5;

const benefits = [
  "We create your content daily",
  "We post at optimal times",
  "We grow your following",
];

export default function Signup() {
  const [step, setStep] = useState(1);
  const [city, setCity] = useState("");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [instagram, setInstagram] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  
  const { signUp, signInWithGoogle, user } = useAuth();
  const navigate = useNavigate();
  const { isMaintenanceMode, message: maintenanceMessage, loading: maintenanceLoading } = useMaintenanceMode();

  // Check if email already exists
  const checkEmailExists = async (emailToCheck: string) => {
    if (!emailToCheck || !emailToCheck.includes('@')) {
      setEmailError(null);
      return;
    }
    
    setCheckingEmail(true);
    try {
      // Use signInWithOtp with shouldCreateUser: false to check if user exists
      // This is the recommended way to check email existence without security issues
      const { error } = await supabase.auth.signInWithOtp({
        email: emailToCheck,
        options: {
          shouldCreateUser: false,
        }
      });
      
      // If no error, it means the email exists (OTP was sent)
      // If error says "Signups not allowed", email doesn't exist
      if (!error) {
        setEmailError("This email is already registered. Please sign in instead.");
      } else if (error.message.includes("Signups not allowed") || error.message.includes("Email not allowed")) {
        setEmailError(null); // Email doesn't exist, good to go
      } else {
        setEmailError(null); // Other errors, let signup handle it
      }
    } catch {
      setEmailError(null);
    } finally {
      setCheckingEmail(false);
    }
  };

  // Debounce email check
  useEffect(() => {
    const timer = setTimeout(() => {
      if (email) {
        checkEmailExists(email);
      }
    }, 500);
    
    return () => clearTimeout(timer);
  }, [email]);

  // Redirect if already logged in - use useEffect to avoid calling navigate during render
  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const toggleSpecialty = (id: string) => {
    setSelectedSpecialties(prev => {
      if (prev.includes(id)) {
        return prev.filter(s => s !== id);
      }
      if (prev.length >= MAX_SPECIALTIES) {
        return prev;
      }
      return [...prev, id];
    });
    triggerHaptic('light');
  };

  const isAtLimit = selectedSpecialties.length >= MAX_SPECIALTIES;

  // Block all signups during maintenance - only tester can login
  if (!maintenanceLoading && isMaintenanceMode) {
    return <MaintenanceGate message="We're preparing something special. Signups will open soon." />;
  }

  const handleContinue = () => {
    if (step === 1 && city && selectedSpecialties.length > 0 && instagram) {
      triggerHaptic('light');
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setLoading(true);
    triggerHaptic('light');
    
    const { error } = await signUp(email, password, instagram);
    
    if (error) {
      if (error.message.includes("already registered")) {
        toast.error("This email is already registered. Please sign in instead.");
      } else {
        toast.error(error.message);
      }
      setLoading(false);
      triggerHaptic('error');
      return;
    }

    triggerHaptic('success');
    
    // Store signup data in localStorage to pre-fill onboarding
    localStorage.setItem('realtora_signup_data', JSON.stringify({
      city,
      specialties: selectedSpecialties,
      instagram,
    }));
    
    // Navigate to verify email page with the email
    navigate("/verify-email", { state: { email }, replace: true });
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Side - Promise Panel (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-accent via-accent/90 to-primary">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, white 1px, transparent 0)`,
            backgroundSize: '40px 40px',
          }} />
        </div>
        
        <motion.div
          animate={{ y: [-20, 20, -20], x: [-10, 10, -10] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 left-1/4 w-64 h-64 bg-white/10 rounded-full blur-3xl"
        />

        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <Link to="/" className="flex items-center gap-3 group">
              <img src={realtoraLogo} alt="RealTora AI" className="w-12 h-12 rounded-2xl shadow-lg" />
              <span className="text-2xl font-bold text-white">
                Real<span className="text-primary-foreground/80">Tora</span> AI
              </span>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h1 className="text-4xl xl:text-5xl font-serif font-normal text-white leading-[1.1] mb-6 tracking-tight">
              Tell us about you.
              <br />
              <span className="text-primary-foreground/90 italic">We'll handle the rest.</span>
            </h1>
            <p className="text-lg text-white/80 mb-10 max-w-md leading-relaxed">
              3 questions. 60 seconds. Your first post goes live tomorrow.
            </p>
          </motion.div>

          <div className="space-y-4">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + index * 0.1 }}
                className="flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Check className="w-4 h-4 text-white" />
                </div>
                <span className="text-white/90 text-lg">{benefit}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Simple Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          {/* Mobile Logo */}
          <Link to="/" className="flex lg:hidden items-center justify-center gap-2 mb-8">
            <img src={realtoraLogo} alt="RealTora AI" className="w-10 h-10 rounded-xl shadow-lg" />
            <span className="text-xl font-bold text-foreground">
              Real<span className="text-accent">Tora</span> AI
            </span>
          </Link>

          {/* Progress */}
          <div className="flex gap-2 mb-8">
            <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 1 ? 'bg-accent' : 'bg-secondary'}`} />
            <div className={`h-1 flex-1 rounded-full transition-colors ${step >= 2 ? 'bg-accent' : 'bg-secondary'}`} />
          </div>

          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center lg:text-left mb-8">
                <h2 className="text-3xl lg:text-4xl font-serif font-normal text-foreground mb-3 tracking-tight">
                  Let's get you posting
                </h2>
                <p className="text-muted-foreground text-base">
                  Just 3 quick questions so we know what to create
                </p>
              </div>

              {/* City Field */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  What city do you work in?
                </label>
                <LocationAutocomplete
                  value={city}
                  onChange={setCity}
                  placeholder="e.g., Miami, Los Angeles, Austin"
                  inputClassName="h-14 pl-12 rounded-xl bg-secondary/50 border-2 border-transparent hover:border-border focus:border-accent focus:bg-background text-base transition-all"
                />
              </div>

              {/* Specialty Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-foreground">
                    What are your specialties?
                  </label>
                  <div className="flex items-center gap-2">
                    {selectedSpecialties.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedSpecialties([])}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                    <span className={`text-xs font-medium ${isAtLimit ? 'text-accent' : 'text-muted-foreground'}`}>
                      {selectedSpecialties.length}/{MAX_SPECIALTIES}
                    </span>
                  </div>
                </div>
                
                {isAtLimit && (
                  <p className="text-xs text-accent flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Great choices! Max 5 helps us personalize better.
                  </p>
                )}
                
                <div className="grid grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1">
                  {specialties.map((spec) => {
                    const isSelected = selectedSpecialties.includes(spec.id);
                    const isDisabled = !isSelected && isAtLimit;
                    
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => toggleSpecialty(spec.id)}
                        disabled={isDisabled}
                        className={`p-3 rounded-xl text-sm font-medium transition-all ${
                          isSelected
                            ? 'bg-accent text-accent-foreground'
                            : isDisabled
                            ? 'bg-secondary/30 text-muted-foreground/50 cursor-not-allowed'
                            : 'bg-secondary/50 text-foreground hover:bg-secondary'
                        }`}
                      >
                        <span className="mr-1">{spec.emoji}</span>
                        {spec.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Instagram Handle */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  What's your Instagram handle?
                </label>
                <div className="relative">
                  <Instagram className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value.replace('@', ''))}
                    placeholder="@yourhandle"
                    className="w-full h-14 pl-12 pr-4 rounded-xl bg-secondary/50 border-2 border-transparent hover:border-border focus:border-accent focus:bg-background text-base transition-all focus:outline-none"
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={handleContinue}
                disabled={!city || selectedSpecialties.length === 0 || !instagram}
                className="w-full h-14 text-base font-semibold rounded-xl"
                size="lg"
              >
                Continue
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </motion.div>
          ) : (
            <motion.form
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              <div className="text-center lg:text-left mb-8">
                <h2 className="text-3xl lg:text-4xl font-serif font-normal text-foreground mb-3 tracking-tight">
                  Almost done!
                </h2>
                <p className="text-muted-foreground text-base">
                  Create your login so we can start posting for you
                </p>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Email
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setEmailError(null);
                    }}
                    placeholder="you@example.com"
                    className={`w-full h-14 px-4 rounded-xl bg-secondary/50 border-2 transition-all focus:outline-none ${
                      emailError 
                        ? 'border-destructive focus:border-destructive' 
                        : 'border-transparent hover:border-border focus:border-accent focus:bg-background'
                    } text-base`}
                    required
                  />
                  {checkingEmail && (
                    <Loader2 className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground animate-spin" />
                  )}
                </div>
                {emailError && (
                  <div className="flex items-start gap-2 text-sm text-destructive">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <div>
                      <span>{emailError}</span>
                      <Link 
                        to="/login" 
                        className="ml-1 underline font-medium hover:text-destructive/80"
                      >
                        Sign in here
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-14 px-4 rounded-xl bg-secondary/50 border-2 border-transparent hover:border-border focus:border-accent focus:bg-background text-base transition-all focus:outline-none"
                  minLength={6}
                  required
                />
              </div>

              {/* Promise Card */}
              <div className="p-4 rounded-xl bg-accent/10 border border-accent/20">
                <p className="text-center text-foreground font-medium">
                  We'll start posting tomorrow
                </p>
                <p className="text-center text-sm text-muted-foreground mt-1">
                  Your personalized {city} content will be ready
                </p>
              </div>

              <Button
                type="submit"
                disabled={loading || !email || !password || !!emailError || checkingEmail}
                className="w-full h-14 text-base font-semibold rounded-xl"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Setting up...
                  </>
                ) : (
                  <>
                    Start Free Trial
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Go back
              </button>
            </motion.form>
          )}

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-background text-muted-foreground">or</span>
            </div>
          </div>

          {/* Google Sign Up */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full h-12 touch-scale"
            disabled={googleLoading}
            onClick={async () => {
              setGoogleLoading(true);
              triggerHaptic('light');
              const { error } = await signInWithGoogle();
              if (error) {
                toast.error(error.message);
                triggerHaptic('error');
              }
              setGoogleLoading(false);
            }}
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </Button>

          {/* Login Link */}
          <p className="text-center text-sm text-muted-foreground mt-8">
            Already have an account?{" "}
            <Link to="/login" className="text-accent hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
