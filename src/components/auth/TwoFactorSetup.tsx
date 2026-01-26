import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, ShieldCheck, ShieldOff, Loader2, Copy, Check, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface MFAFactor {
  id: string;
  friendly_name?: string;
  factor_type: string;
  status: string;
  created_at: string;
}

export function TwoFactorSetup() {
  const [mfaFactors, setMfaFactors] = useState<MFAFactor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const [showDisableDialog, setShowDisableDialog] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [disabling, setDisabling] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [enrollStep, setEnrollStep] = useState<'qr' | 'verify'>('qr');

  useEffect(() => {
    fetchMFAFactors();
  }, []);

  const fetchMFAFactors = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      
      // Filter to only verified TOTP factors
      const verifiedFactors = data.totp.filter(f => f.status === 'verified');
      setMfaFactors(verifiedFactors);
    } catch (error) {
      console.error('Failed to fetch MFA factors:', error);
    } finally {
      setLoading(false);
    }
  };

  const startEnrollment = async () => {
    setEnrolling(true);
    setEnrollStep('qr');
    setVerifyCode("");
    
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Authenticator App'
      });

      if (error) throw error;

      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
      setFactorId(data.id);
      setShowEnrollDialog(true);
    } catch (error: any) {
      console.error('Enrollment error:', error);
      toast.error(error.message || 'Failed to start 2FA enrollment');
    } finally {
      setEnrolling(false);
    }
  };

  const verifyAndEnroll = async () => {
    if (!factorId || verifyCode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setVerifying(true);
    try {
      // Create a challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId
      });

      if (challengeError) throw challengeError;

      // Verify the challenge
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: verifyCode
      });

      if (verifyError) throw verifyError;

      toast.success('Two-factor authentication enabled!');
      setShowEnrollDialog(false);
      resetEnrollState();
      fetchMFAFactors();
    } catch (error: any) {
      console.error('Verification error:', error);
      toast.error(error.message || 'Invalid verification code');
    } finally {
      setVerifying(false);
    }
  };

  const disableMFA = async () => {
    if (mfaFactors.length === 0 || disableCode.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setDisabling(true);
    try {
      const factor = mfaFactors[0];
      
      // Create a challenge to verify user owns the factor
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: factor.id
      });

      if (challengeError) throw challengeError;

      // Verify the code
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: factor.id,
        challengeId: challengeData.id,
        code: disableCode
      });

      if (verifyError) throw verifyError;

      // Unenroll the factor
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({
        factorId: factor.id
      });

      if (unenrollError) throw unenrollError;

      toast.success('Two-factor authentication disabled');
      setShowDisableDialog(false);
      setDisableCode("");
      fetchMFAFactors();
    } catch (error: any) {
      console.error('Disable MFA error:', error);
      toast.error(error.message || 'Invalid code. Please try again.');
    } finally {
      setDisabling(false);
    }
  };

  const resetEnrollState = () => {
    setQrCode(null);
    setSecret(null);
    setFactorId(null);
    setVerifyCode("");
    setEnrollStep('qr');
  };

  const copySecret = () => {
    if (secret) {
      navigator.clipboard.writeText(secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
      toast.success('Secret copied to clipboard');
    }
  };

  const is2FAEnabled = mfaFactors.length > 0;

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="w-4 h-4 text-accent" />
            Two-Factor Authentication
          </CardTitle>
          <CardDescription className="text-sm">
            Add an extra layer of security to your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-2 py-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 ${
                is2FAEnabled 
                  ? 'bg-green-500/20 text-green-600' 
                  : 'bg-secondary text-muted-foreground'
              }`}>
                {is2FAEnabled ? (
                  <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <ShieldOff className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <p className="text-xs sm:text-sm font-medium text-foreground truncate">Authenticator</p>
                  {is2FAEnabled ? (
                    <Badge className="bg-green-500/20 text-green-600 border-green-500/30 text-[10px] px-1.5 py-0">
                      On
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      Off
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {is2FAEnabled 
                    ? 'Protected with 2FA'
                    : 'Extra security'
                  }
                </p>
              </div>
            </div>
            {is2FAEnabled ? (
              <Button 
                variant="outline" 
                size="sm"
                className="text-destructive hover:text-destructive shrink-0 text-xs h-8 px-3"
                onClick={() => setShowDisableDialog(true)}
              >
                Disable
              </Button>
            ) : (
              <Button 
                variant="outline" 
                size="sm"
                onClick={startEnrollment}
                disabled={enrolling}
                className="shrink-0 text-xs h-8 px-3"
              >
                {enrolling ? (
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Shield className="w-3.5 h-3.5 mr-1.5" />
                )}
                Enable
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Enrollment Dialog */}
      <Dialog open={showEnrollDialog} onOpenChange={(open) => {
        setShowEnrollDialog(open);
        if (!open) resetEnrollState();
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-accent" />
              {enrollStep === 'qr' ? 'Set Up Authenticator' : 'Verify Setup'}
            </DialogTitle>
            <DialogDescription>
              {enrollStep === 'qr' 
                ? 'Scan the QR code with your authenticator app'
                : 'Enter the code from your authenticator app'
              }
            </DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">
            {enrollStep === 'qr' ? (
              <motion.div
                key="qr"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-4 py-4"
              >
                {/* QR Code */}
                {qrCode && (
                  <div className="flex justify-center">
                    <div className="p-4 bg-white rounded-xl">
                      <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                    </div>
                  </div>
                )}

                {/* Manual Entry */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center">
                    Can't scan? Enter this code manually:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 p-2 bg-secondary/50 rounded-lg text-xs font-mono text-center break-all">
                      {secret}
                    </code>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={copySecret}
                      className="shrink-0"
                    >
                      {copiedSecret ? (
                        <Check className="w-4 h-4 text-green-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground text-center">
                  Recommended apps: Google Authenticator, Authy, 1Password
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="verify"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4 py-4"
              >
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Enter 6-digit code
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="000000"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ''))}
                    className="text-center text-2xl tracking-widest font-mono"
                    autoFocus
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <DialogFooter>
            {enrollStep === 'qr' ? (
              <>
                <Button variant="outline" onClick={() => setShowEnrollDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={() => setEnrollStep('verify')}>
                  Continue
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setEnrollStep('qr')}>
                  Back
                </Button>
                <Button 
                  onClick={verifyAndEnroll}
                  disabled={verifyCode.length !== 6 || verifying}
                >
                  {verifying ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 mr-2" />
                  )}
                  Verify & Enable
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable 2FA Dialog */}
      <AlertDialog open={showDisableDialog} onOpenChange={setShowDisableDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Disable Two-Factor Authentication?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>
                  This will remove the extra layer of security from your account. 
                  Enter a code from your authenticator app to confirm.
                </p>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Enter 6-digit code
                  </label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    placeholder="000000"
                    value={disableCode}
                    onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
                    className="text-center text-2xl tracking-widest font-mono"
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDisableCode("")}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={disableMFA}
              disabled={disableCode.length !== 6 || disabling}
            >
              {disabling ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <ShieldOff className="w-4 h-4 mr-2" />
              )}
              Disable 2FA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}