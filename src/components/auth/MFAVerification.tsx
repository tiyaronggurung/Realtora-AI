import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { triggerHaptic } from "@/hooks/use-haptic";

interface MFAVerificationProps {
  factorId: string;
  onSuccess: () => void;
  onBack: () => void;
}

export function MFAVerification({ factorId, onSuccess, onBack }: MFAVerificationProps) {
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async () => {
    if (code.length !== 6) {
      toast.error("Please enter a valid 6-digit code");
      triggerHaptic('error');
      return;
    }

    setVerifying(true);
    try {
      // Create a challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      });

      if (challengeError) throw challengeError;

      // Verify the code
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code
      });

      if (verifyError) throw verifyError;

      triggerHaptic('success');
      onSuccess();
    } catch (error: any) {
      console.error('MFA verification error:', error);
      toast.error("Invalid code. Please try again.");
      triggerHaptic('error');
      setCode("");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
          <Shield className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Two-Factor Authentication</h2>
        <p className="text-muted-foreground">
          Enter the 6-digit code from your authenticator app
        </p>
      </div>

      {/* Code Input */}
      <div className="space-y-4">
        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          placeholder="000000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && code.length === 6) handleVerify();
          }}
          className="text-center text-3xl tracking-[0.5em] font-mono h-16"
          autoFocus
          disabled={verifying}
        />

        <Button
          onClick={handleVerify}
          disabled={code.length !== 6 || verifying}
          className="w-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
          size="lg"
        >
          {verifying ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify"
          )}
        </Button>
      </div>

      {/* Back Button */}
      <div className="text-center">
        <Button
          variant="ghost"
          onClick={onBack}
          disabled={verifying}
          className="text-muted-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to login
        </Button>
      </div>

      {/* Help Text */}
      <p className="text-xs text-center text-muted-foreground">
        Open your authenticator app (Google Authenticator, Authy, etc.) to get your code
      </p>
    </motion.div>
  );
}