import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, Facebook } from "lucide-react";

interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
}

interface FacebookPageSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: FacebookPage[];
  onSelect: (page: FacebookPage) => void;
  platform: 'facebook' | 'instagram';
}

export function FacebookPageSelector({ 
  open, 
  onOpenChange, 
  pages, 
  onSelect,
  platform 
}: FacebookPageSelectorProps) {
  const [selectedPageId, setSelectedPageId] = useState<string>(pages[0]?.id || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (pages.length > 0 && !selectedPageId) {
      setSelectedPageId(pages[0].id);
    }
  }, [pages]);

  const handleConfirm = async () => {
    const selectedPage = pages.find(p => p.id === selectedPageId);
    if (selectedPage) {
      setSaving(true);
      await onSelect(selectedPage);
      setSaving(false);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Facebook className="w-5 h-5 text-blue-600" />
            Select a {platform === 'instagram' ? 'Facebook Page for Instagram' : 'Facebook Page'}
          </DialogTitle>
          <DialogDescription>
            {platform === 'instagram' 
              ? "Choose which Facebook Page is connected to your Instagram Business account"
              : "Choose which Facebook Page you want to post to"
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <RadioGroup value={selectedPageId} onValueChange={setSelectedPageId}>
            <div className="space-y-3">
              {pages.map((page) => (
                <div key={page.id} className="flex items-center space-x-3 p-3 rounded-lg border border-border hover:bg-secondary/50 cursor-pointer">
                  <RadioGroupItem value={page.id} id={page.id} />
                  <Label htmlFor={page.id} className="flex-1 cursor-pointer">
                    <span className="font-medium">{page.name}</span>
                    <span className="text-xs text-muted-foreground block">Page ID: {page.id}</span>
                  </Label>
                </div>
              ))}
            </div>
          </RadioGroup>
        </div>
        
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={!selectedPageId || saving}>
            {saving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Connect This Page
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}