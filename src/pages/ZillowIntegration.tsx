import { Building2, Sparkles, Link2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ZillowIntegration = () => {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="max-w-md w-full border-dashed border-2 bg-muted/30">
        <CardContent className="pt-8 pb-8 text-center space-y-6">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Link2 className="w-8 h-8 text-primary" />
          </div>
          
          <div className="space-y-2">
            <Badge variant="secondary" className="mb-2">
              <Sparkles className="w-3 h-3 mr-1" />
              Coming Soon
            </Badge>
            <h2 className="text-2xl font-bold">Zillow Integration</h2>
            <p className="text-muted-foreground">
              Automatically import listing details from Zillow URLs to generate stunning social media content in seconds.
            </p>
          </div>

          <div className="pt-4 space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center justify-center gap-2">
              <Building2 className="w-4 h-4" />
              <span>Paste any Zillow listing URL</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>AI extracts property details automatically</span>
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

export default ZillowIntegration;
