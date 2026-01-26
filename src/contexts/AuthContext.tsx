import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";
import { isOAuthInProgress, setOAuthInProgress } from "@/lib/oauth-grace";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Get device info for session tracking
const getDeviceInfo = () => {
  const ua = navigator.userAgent;
  const isMobile = /Mobile|Android|iPhone|iPad/.test(ua);
  const browser = ua.match(/(Chrome|Safari|Firefox|Edge|Opera)/)?.[0] || "Unknown";
  return `${isMobile ? "Mobile" : "Desktop"} - ${browser}`;
};

const sessionKeyForUser = (userId: string) => `realtora:client_session_id:${userId}`;

const getLocalClientSessionId = (userId: string) => {
  try {
    return window.localStorage.getItem(sessionKeyForUser(userId));
  } catch {
    return null;
  }
};

const setLocalClientSessionId = (userId: string, id: string) => {
  try {
    window.localStorage.setItem(sessionKeyForUser(userId), id);
  } catch {
    // ignore
  }
};

const clearLocalClientSessionId = (userId: string) => {
  try {
    window.localStorage.removeItem(sessionKeyForUser(userId));
  } catch {
    // ignore
  }
};

const createClientSessionId = () => {
  // crypto.randomUUID is supported in all modern browsers
  return crypto.randomUUID();
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const userRef = useRef<User | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const initializedRef = useRef(false);
  // Prevent single-device validation from firing while we are (re)registering the current session id
  const sessionRekeyingRef = useRef(false);

  // Register the current *device session id* as the active one.
  // IMPORTANT: do NOT store access_token as "session_id" because tokens rotate.
  // This enforces SINGLE DEVICE login - only one device can be active at a time.
  const registerActiveSession = useCallback(async (userId: string) => {
    if (!userId) return;

    const clientSessionId = getLocalClientSessionId(userId);
    if (!clientSessionId) return;

    try {
      // Use upsert to replace any existing session - this ensures only one device is active
      // Other devices will detect the session_id mismatch and be signed out
      await supabase
        .from("active_sessions" as any)
        .upsert(
          {
            user_id: userId,
            session_id: clientSessionId,
            device_info: getDeviceInfo(),
          },
          {
            onConflict: "user_id",
          }
        );
    } catch {
      // Silently fail - don't block auth flow for session tracking
    }
  }, []);

  // Check if the current device session is still the active one
  const validateSession = useCallback(async (userId: string): Promise<boolean> => {
    if (!userId) return true;

    const clientSessionId = getLocalClientSessionId(userId);
    if (!clientSessionId) {
      // If we don't have a local session id yet, treat it as valid.
      // We'll create one on SIGNED_IN / initial session bootstrap.
      return true;
    }

    try {
      const { data, error } = await supabase
        .from("active_sessions" as any)
        .select("session_id")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) return true;

      const row = data as unknown as { session_id: string } | null;

      // No record yet => valid (first device) ; matching => valid
      if (!row || row.session_id === clientSessionId) return true;

      // Another device overwrote the active session id
      return false;
    } catch {
      return true;
    }
  }, []);

  const handleSessionInvalidated = useCallback(async (userId?: string) => {
    toast.error("You've been signed out because you logged in on another device");

    if (userId) clearLocalClientSessionId(userId);

    // Local-only sign out avoids noisy server logout loops
    await supabase.auth.signOut({ scope: "local" });
    setSession(null);
    setUser(null);
    userRef.current = null;
    sessionRef.current = null;
  }, []);

  // Inactivity timeout (20 minutes)
  const INACTIVITY_TIMEOUT = 20 * 60 * 1000;
  const WARNING_BEFORE_LOGOUT = 2 * 60 * 1000;

  useEffect(() => {
    let sessionCheckInterval: ReturnType<typeof setInterval> | null = null;
    let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
    let warningTimer: ReturnType<typeof setTimeout> | null = null;

    const clearTimers = () => {
      if (sessionCheckInterval) {
        clearInterval(sessionCheckInterval);
        sessionCheckInterval = null;
      }
      if (inactivityTimer) {
        clearTimeout(inactivityTimer);
        inactivityTimer = null;
      }
      if (warningTimer) {
        clearTimeout(warningTimer);
        warningTimer = null;
      }
    };

    const resetInactivityTimer = (isSignedIn: boolean) => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      if (warningTimer) clearTimeout(warningTimer);

      if (!isSignedIn) return;

      warningTimer = setTimeout(() => {
        toast.warning("You'll be logged out in 2 minutes due to inactivity", {
          duration: 60000,
          action: {
            label: "Stay signed in",
            onClick: () => resetInactivityTimer(true),
          },
        });
      }, INACTIVITY_TIMEOUT - WARNING_BEFORE_LOGOUT);

      inactivityTimer = setTimeout(async () => {
        const currentUser = userRef.current;
        if (currentUser) clearLocalClientSessionId(currentUser.id);

        toast.info("You've been logged out due to inactivity");
        await supabase.auth.signOut({ scope: "local" });
      }, INACTIVITY_TIMEOUT);
    };

    const startSessionValidationLoop = () => {
      if (sessionCheckInterval) clearInterval(sessionCheckInterval);

      // Check frequently to detect when another device logs in
      // This enforces single-device login by kicking out this device quickly
      sessionCheckInterval = setInterval(async () => {
        const currentUser = userRef.current;
        if (!currentUser) return;

        // Skip validation during OAuth grace period (user is redirecting to/from external provider)
        if (isOAuthInProgress()) {
          return;
        }

        // Skip validation while we're registering a (new) local client session id
        if (sessionRekeyingRef.current) {
          return;
        }

        const stillValid = await validateSession(currentUser.id);
        if (!stillValid) {
          await handleSessionInvalidated(currentUser.id);
        }
      }, 10000); // every 10 seconds for faster detection
    };

    // Activity events
    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ] as const;

    const handleActivity = () => {
      if (userRef.current) resetInactivityTimer(true);
    };

    // When users leave the app to an external site and later return via back/forward,
    // browsers can restore the page from cache. Set a short grace window so our
    // single-device validation doesn't incorrectly sign them out on return.
    const handlePageHide = () => {
      setOAuthInProgress(5 * 60 * 1000);
    };

    activityEvents.forEach((event) => {
      window.addEventListener(event, handleActivity, { passive: true });
    });
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);

    // IMPORTANT: keep callback synchronous to avoid auth deadlocks
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      // Capture previous user before refs are overwritten (needed to reliably clear client session id)
      const previousUserId = userRef.current?.id;

      setSession(newSession);
      setUser(newSession?.user ?? null);
      setLoading(false);

      userRef.current = newSession?.user ?? null;
      sessionRef.current = newSession;

      if (event === "SIGNED_IN" && newSession?.user) {
        const userId = newSession.user.id;

        // IMPORTANT: Do NOT rotate the client session id if one already exists.
        // Some external OAuth flows (Canva/social connects) can trigger auth events;
        // rotating here can cause a brief DB/local mismatch and log the user out.
        const existingId = getLocalClientSessionId(userId);
        if (!existingId) {
          sessionRekeyingRef.current = true;
          setLocalClientSessionId(userId, createClientSessionId());
        }

        // Defer backend calls
        setTimeout(async () => {
          await registerActiveSession(userId);
          sessionRekeyingRef.current = false;
          startSessionValidationLoop();
          resetInactivityTimer(true);
        }, 0);
      }

      if (event === "SIGNED_OUT") {
        clearTimers();

        if (previousUserId) clearLocalClientSessionId(previousUserId);

        userRef.current = null;
        sessionRef.current = null;
      }
    });

    // Bootstrap existing session
    supabase.auth.getSession().then(async ({ data: { session: existingSession } }) => {
      setSession(existingSession);
      setUser(existingSession?.user ?? null);
      setLoading(false);

      userRef.current = existingSession?.user ?? null;
      sessionRef.current = existingSession;

      if (!existingSession?.user) return;

      const userId = existingSession.user.id;

      // Check if we already have a client session ID (preserve across OAuth redirects)
      const existingClientSessionId = getLocalClientSessionId(userId);
      
      if (!existingClientSessionId) {
        // Only create new session ID if we don't have one
        // This prevents creating a new ID when returning from OAuth flows
        setLocalClientSessionId(userId, createClientSessionId());
        // New session - register it
        await registerActiveSession(userId);
      }
      
      // Detect OAuth return via URL params or grace flag
      // The grace flag persists for 5 minutes, allowing reloads without logout
      const urlParams = new URLSearchParams(window.location.search);
      const oauthGraceActive = isOAuthInProgress();
      const isOAuthReturn = oauthGraceActive ||
                           window.location.href.includes('access_token') || 
                           window.location.href.includes('code=') ||
                           urlParams.has('canva_connected') ||
                           urlParams.has('success') ||
                           urlParams.has('error');
      
      // Don't clear the grace flag here - let it expire naturally after 5 minutes
      // This allows users to reload or navigate back multiple times without logout
      
      // Skip validation during OAuth grace period or immediate OAuth return
      if (!isOAuthReturn) {
        const isValid = await validateSession(userId);
        if (!isValid) {
          await handleSessionInvalidated(userId);
          return;
        }
      }

      startSessionValidationLoop();
      resetInactivityTimer(true);
    });

    return () => {
      subscription.unsubscribe();
      clearTimers();
      activityEvents.forEach((event) => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [handleSessionInvalidated, registerActiveSession, validateSession]);

  const signUp = async (email: string, password: string, displayName?: string) => {
    const redirectUrl = `${window.location.origin}/`;

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          display_name: displayName,
        },
      },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    return { error };
  };

  const signOut = async () => {
    const userId = userRef.current?.id;

    try {
      if (userId) {
        // Clear active session record for this user (optional; doesn't affect other devices)
        await supabase.from("active_sessions" as any).delete().eq("user_id", userId);
      }
    } catch {
      // ignore
    }

    if (userId) clearLocalClientSessionId(userId);

    await supabase.auth.signOut({ scope: "local" });

    setSession(null);
    setUser(null);
    userRef.current = null;
    sessionRef.current = null;
  };

  // Don't show loading screen on auth pages
  const isAuthPage = typeof window !== 'undefined' && 
    ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email'].some(
      path => window.location.pathname.startsWith(path)
    );

  return (
    <AuthContext.Provider
      value={{ user, session, loading, signUp, signIn, signInWithGoogle, signOut }}
    >
      <AnimatePresence>
        {loading && !isAuthPage && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-background"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-primary rounded-full blur-xl opacity-30 animate-pulse" />
                <div className="relative w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-white animate-spin" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                Verifying your session...
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
