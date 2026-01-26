import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useSubscription } from "@/hooks/use-subscription";
import realtoraLogo from "@/assets/realtora-logo.png";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

interface NavbarProps {
  bannerVisible?: boolean;
}

export function Navbar({ bannerVisible = true }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const { subscription } = useSubscription();
  
  // Scroll progress
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const targetId = href.replace("#", "");
    setIsOpen(false);
    
    // If not on landing page, navigate to landing page first
    if (location.pathname !== "/") {
      navigate("/", { state: { scrollTo: targetId } });
      return;
    }
    
    setTimeout(() => {
      const element = document.getElementById(targetId);
      if (element) {
        const offsetTop = element.offsetTop - 80;
        window.scrollTo({ top: offsetTop, behavior: "smooth" });
      }
    }, 100);
  };

  const handleLogoClick = () => {
    setIsOpen(false);
    // If on landing page, scroll to top. Otherwise, navigate to home.
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate("/");
    }
  };

  const getInitials = () => {
    if (profile?.display_name) {
      return profile.display_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };

  const getTierBadge = () => {
    const tier = subscription?.tier;
    if (!tier || tier === 'free') return null;
    
    if (tier === 'pro') {
      return (
        <Badge className="bg-gradient-to-r from-primary to-accent text-white text-[10px] px-1.5 py-0 h-4 font-semibold">
          PRO
        </Badge>
      );
    }
    if (tier === 'agency') {
      return (
        <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white text-[10px] px-1.5 py-0 h-4 font-semibold">
          AGENCY
        </Badge>
      );
    }
    return null;
  };

  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed left-0 right-0 w-full max-w-[100vw] z-50 transition-all duration-500 ${
        bannerVisible ? "top-10" : "top-0"
      } ${
        scrolled
          ? "bg-background/90 backdrop-blur-2xl border-b border-border/40"
          : bannerVisible
            ? "bg-transparent border-b border-transparent"
            : "bg-background/80 backdrop-blur-xl border-b border-border/30"
      }`}
    >
      {/* Scroll Progress Indicator - More subtle */}
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-primary/60 via-accent/40 to-primary/60 origin-left"
        style={{ scaleX, opacity: 0.6 }}
      />
      
      <div className="container mx-auto px-4 sm:px-6 md:px-8 max-w-full">
        <nav className="flex items-center justify-between h-16 w-full">
          {/* Logo - Left */}
          <button 
            onClick={handleLogoClick}
            className="flex items-center gap-2.5 group cursor-pointer"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <img 
                src={realtoraLogo} 
                alt="RealTora AI" 
                className="w-8 h-8 rounded-lg" 
              />
            </motion.div>
            <span className="text-base font-medium text-foreground tracking-tight">
              RealTora
            </span>
          </button>

          {/* Desktop Navigation - Centered */}
          <div className="hidden md:flex items-center gap-10 absolute left-[46%] -translate-x-1/2">
            {navLinks.map((link, i) => (
              <motion.a
                key={link.label}
                href={link.href}
                onClick={(e) => scrollToSection(e, link.href)}
                className="group relative text-sm text-muted-foreground hover:text-foreground transition-colors duration-300"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              >
                {link.label}
                {/* Subtle underline animation */}
                <span className="absolute -bottom-1 left-0 w-full h-[1px] bg-foreground origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out" />
              </motion.a>
            ))}
          </div>

          {/* CTA Buttons - Right */}
          <div className="hidden md:flex items-center gap-4 ml-auto">
            <ThemeToggle />
            {user ? (
              <motion.button
                onClick={() => navigate("/dashboard")}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/40 hover:bg-secondary/60 transition-colors duration-300"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="w-7 h-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-medium">
                    {getInitials()}
                  </div>
                )}
                <span className="text-sm text-foreground">
                  {profile?.display_name?.split(' ')[0] || "Dashboard"}
                </span>
              </motion.button>
            ) : (
              <>
                <Link to="/login">
                  <motion.span 
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-300 cursor-pointer"
                    whileHover={{ scale: 1.02 }}
                  >
                    Log in
                  </motion.span>
                </Link>
                <Link to="/signup">
                  <motion.div 
                    whileHover={{ scale: 1.03 }} 
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <Button 
                      size="sm" 
                      className="bg-foreground text-background hover:bg-primary hover:text-primary-foreground rounded-full px-5 text-sm font-medium transition-all duration-300"
                    >
                      Get started
                    </Button>
                  </motion.div>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsOpen(!isOpen)}
            >
              <AnimatePresence mode="wait">
                {isOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <X className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Menu className="w-5 h-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </Button>
          </motion.div>
        </nav>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="md:hidden bg-card/95 backdrop-blur-2xl border-b border-border/50 overflow-hidden w-full max-w-[100vw]"
          >
            <div className="container mx-auto px-4 py-4 flex flex-col gap-2 max-w-full">
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.label}
                  href={link.href}
                  className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-xl hover:bg-secondary/50"
                  onClick={(e) => scrollToSection(e, link.href)}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  {link.label}
                </motion.a>
              ))}
              <motion.div 
                className="flex flex-col gap-2 pt-4 border-t border-border/50 mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {user ? (
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      navigate("/dashboard");
                    }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-secondary/40 hover:bg-secondary/60 transition-colors"
                  >
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt="Avatar"
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-medium">
                        {getInitials()}
                      </div>
                    )}
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-foreground">
                        {profile?.display_name || user.email?.split("@")[0] || "User"}
                      </p>
                      <p className="text-xs text-muted-foreground">Go to Dashboard</p>
                    </div>
                  </button>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setIsOpen(false)}>
                      <Button variant="outline" className="w-full rounded-full">
                        Log in
                      </Button>
                    </Link>
                    <Link to="/signup" onClick={() => setIsOpen(false)}>
                      <Button className="w-full bg-foreground text-background hover:bg-primary hover:text-primary-foreground rounded-full">
                        Get started
                      </Button>
                    </Link>
                  </>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}