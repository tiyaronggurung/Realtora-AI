import { Globe, Sparkles, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const RealtorComIntegration = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-dashed border-2 bg-muted/30">
        <CardContent className="pt-8 pb-8 text-center space-y-6">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Globe className="w-8 h-8 text-primary" />
          </div>
          
          <div className="space-y-2">
            <Badge variant="secondary" className="mb-2">
              <Sparkles className="w-3 h-3 mr-1" />
              Coming Soon
            </Badge>
            <h2 className="text-2xl font-bold">Realtor.com Integration</h2>
            <p className="text-muted-foreground">
              Import your listings directly from Realtor.com to create engaging social media content automatically.
            </p>
          </div>

          <div className="pt-4 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-center gap-2">
              <Search className="w-4 h-4" />
              <span>Search by address or listing ID</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Globe className="w-4 h-4" />
              <span>Pull photos & property details</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>AI generates ready-to-post content</span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground/70 pt-4">
            Use the <span className="font-medium">Listing Agent</span> feature in the meantime to manually enter property details.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealtorComIntegration;
