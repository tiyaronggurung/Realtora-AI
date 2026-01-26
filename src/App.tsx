import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { ContentGenerationProvider } from "@/contexts/ContentGenerationContext";
import { AnimatedRoutes } from "@/components/AnimatedRoutes";
import { ScrollRestoration } from "@/components/ScrollRestoration";
import { AuthDebugPanel } from "@/components/auth/AuthDebugPanel";
import { ScrollToTop } from "@/components/ui/scroll-to-top";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <AuthProvider>
        <ContentGenerationProvider>
          <TooltipProvider>
            <div className="min-h-screen w-full max-w-[100vw] overflow-x-hidden">
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <ScrollRestoration />
                <AnimatedRoutes />
                <AuthDebugPanel />
                <ScrollToTop />
              </BrowserRouter>
            </div>
          </TooltipProvider>
        </ContentGenerationProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
