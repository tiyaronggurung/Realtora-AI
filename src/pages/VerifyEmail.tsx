import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, ArrowLeft, Loader2, CheckCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { triggerHaptic } from "@/hooks/use-haptic";
import { supabase } from "@/integrations/supabase/client";
import realtoraLogo from "@/assets/realtora-logo.png";

export default function VerifyEmail() {
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const location = useLocation();
  const email = (location.state as { email?: string })?.email || "";

  const handleResend = async () => {
    if (!email) {
      toast.error("No email address found. Please sign up again.");
      return;
    }

    setResending(true);
    triggerHaptic('light');

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      toast.error(error.message);
      triggerHaptic('error');
    } else {
      setResent(true);
      triggerHaptic('success');
      toast.success("Verification email sent!");
      setTimeout(() => setResent(false), 5000);
    }

    setResending(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      {/* Background */}
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-primary/5 to-transparent" />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute -top-20 -right-20 w-64 h-64 bg-accent/20 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md text-center"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <img src={realtoraLogo} alt="RealTora AI" className="w-10 h-10 rounded-xl shadow-lg" />
          <span className="text-xl font-bold text-foreground">
            Real<span className="text-primary">Tora</span> AI
          </span>
        </Link>

        {/* Mail Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", delay: 0.2 }}
          className="w-20 h-20 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center"
        >
          <Mail className="w-10 h-10 text-primary" />
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-2xl font-bold text-foreground mb-2">Check your email</h2>
          <p className="text-muted-foreground mb-2">
            We sent a verification link to
          </p>
          {email && (
            <p className="font-medium text-foreground mb-6">{email}</p>
          )}
          <p className="text-sm text-muted-foreground mb-8">
            Click the link in the email to verify your account and start using RealTora AI.
          </p>
        </motion.div>

        {/* Resend Button */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-4"
        >
          <Button
            variant="outline"
            className="w-full"
            onClick={handleResend}
            disabled={resending || resent}
          >
            {resending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : resent ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2 text-success" />
                Email sent!
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Resend verification email
              </>
            )}
          </Button>

          <Link to="/login">
            <Button variant="ghost" className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to login
            </Button>
          </Link>
        </motion.div>

        {/* Help Text */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-xs text-muted-foreground mt-8"
        >
          Didn't receive the email? Check your spam folder or try a different email address.
        </motion.p>
      </motion.div>
    </div>
  );
}