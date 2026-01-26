import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { SavedContentPanel } from "@/components/content/SavedContentPanel";
import { SocialConnections } from "@/components/content/SocialConnections";
import { Button } from "@/components/ui/button";
import { Bookmark, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const calmEasing = [0.16, 1, 0.3, 1] as const;

export default function SavedContent() {
  const navigate = useNavigate();

  const handleUseContent = () => {
    // Navigate to create page when user wants to edit saved content
    navigate("/create");
  };

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Page Header */}
        <motion.div 
          className="flex items-center justify-between gap-2 mb-4 sm:mb-6"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: calmEasing }}
        >
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-accent/10 flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-foreground truncate">Saved Content</h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">
                Drafts ready to post
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => navigate("/dashboard/create")}
            className="text-xs h-8 px-2 sm:px-3 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">Back to Create</span>
          </Button>
        </motion.div>

        {/* Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          <motion.div 
            className="lg:col-span-2"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: calmEasing }}
          >
            <SavedContentPanel onUseContent={handleUseContent} />
          </motion.div>
          <motion.div 
            className="space-y-6"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: calmEasing }}
          >
            <SocialConnections />
          </motion.div>
        </div>
      </div>
    </DashboardLayout>
  );
}
