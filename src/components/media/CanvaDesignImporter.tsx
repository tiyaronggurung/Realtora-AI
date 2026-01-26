import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Download, Check, AlertCircle, RefreshCw, Palette, Image, LayoutTemplate, Crown, ArrowLeft, FileStack } from "lucide-react";
import { toast } from "sonner";

interface CanvaDesign {
  id: string;
  title: string;
  thumbnail?: {
    url: string;
  };
  created_at: string;
  updated_at: string;
}

interface CanvaPage {
  index: number;
  previewUrl: string;
}

interface CanvaDesignImporterProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: () => void;
}

export function CanvaDesignImporter({ open, onOpenChange, onImportComplete }: CanvaDesignImporterProps) {
  const { user } = useAuth();
  const [designs, setDesigns] = useState<CanvaDesign[]>([]);
  const [templates, setTemplates] = useState<CanvaDesign[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [importing, setImporting] = useState<string | null>(null);
  const [imported, setImported] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [requiresTeams, setRequiresTeams] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("designs");
  
  // Page selection state
  const [selectedDesign, setSelectedDesign] = useState<CanvaDesign | null>(null);
  const [pages, setPages] = useState<CanvaPage[]>([]);
  const [loadingPages, setLoadingPages] = useState(false);
  const [selectedPageIndex, setSelectedPageIndex] = useState<number | null>(null);

  useEffect(() => {
    if (open && user) {
      fetchDesigns();
      fetchTemplates();
    }
    // Reset page selection when modal closes
    if (!open) {
      setSelectedDesign(null);
      setPages([]);
      setSelectedPageIndex(null);
    }
  }, [open, user]);

  const fetchDesigns = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.functions.invoke('canva-designs', {
        body: { action: 'list', type: 'designs' },
      });

      if (error) throw error;

      if (data.needsReauth) {
        setError('Your Canva connection has expired. Please reconnect.');
        return;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setDesigns(data.designs || []);
    } catch (err: any) {
      console.error('Error fetching designs:', err);
      setError(err.message || 'Failed to load designs');
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    setLoadingTemplates(true);
    setTemplatesError(null);
    setRequiresTeams(false);

    try {
      const { data, error } = await supabase.functions.invoke('canva-designs', {
        body: { action: 'list', type: 'templates' },
      });

      if (error) throw error;

      if (data.needsReauth) {
        setTemplatesError('Your Canva connection has expired. Please reconnect.');
        return;
      }

      if (data.requiresTeams) {
        setRequiresTeams(true);
        return;
      }

      if (data.missingScopes) {
        setTemplatesError(data.error || 'Missing required scopes. Enable brandtemplate:content:read and brandtemplate:meta:read in Canva Developer Portal, then reconnect.');
        return;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setTemplates(data.designs || []);
    } catch (err: any) {
      console.error('Error fetching templates:', err);
      setTemplatesError(err.message || 'Failed to load templates');
    } finally {
      setLoadingTemplates(false);
    }
  };

  // Fetch pages for a design (to allow page selection)
  const fetchPages = async (design: CanvaDesign) => {
    setSelectedDesign(design);
    setLoadingPages(true);
    setPages([]);
    setSelectedPageIndex(null);

    try {
      const { data, error } = await supabase.functions.invoke('canva-designs', {
        body: { action: 'get-pages', designId: design.id },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      const fetchedPages = data.pages || [];
      setPages(fetchedPages);

      // If only 1 page, auto-import without page selection
      if (fetchedPages.length === 1) {
        await handleImportPage(design, 0);
      }
    } catch (err: any) {
      console.error('Error fetching pages:', err);
      toast.error(err.message || 'Failed to load pages');
      setSelectedDesign(null);
    } finally {
      setLoadingPages(false);
    }
  };

  const handleImportPage = async (design: CanvaDesign, pageIndex: number) => {
    setImporting(design.id);
    setSelectedPageIndex(pageIndex);

    try {
      const { data, error } = await supabase.functions.invoke('canva-designs', {
        body: { action: 'export', designId: design.id, pageIndex },
      });

      if (error) throw error;

      if (data.error) {
        throw new Error(data.error);
      }

      setImported(prev => new Set([...prev, `${design.id}-${pageIndex}`]));
      toast.success(`Page ${pageIndex + 1} of "${design.title}" imported!`);
      onImportComplete?.();
      
      // Go back to design list after successful import
      setSelectedDesign(null);
      setPages([]);
      setSelectedPageIndex(null);
    } catch (err: any) {
      console.error('Error importing page:', err);
      toast.error(err.message || 'Failed to import page');
    } finally {
      setImporting(null);
    }
  };

  const handleImport = async (design: CanvaDesign) => {
    // First fetch pages to see how many there are
    await fetchPages(design);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const goBackToDesigns = () => {
    setSelectedDesign(null);
    setPages([]);
    setSelectedPageIndex(null);
  };

  const renderGrid = (items: CanvaDesign[], isLoading: boolean, errorMsg: string | null, onRefresh: () => void, emptyMessage: string) => {
    if (errorMsg) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <AlertCircle className="w-12 h-12 text-destructive mb-4" />
          <p className="text-foreground font-medium mb-2">Unable to Load</p>
          <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
          <Button onClick={onRefresh} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Try Again
          </Button>
        </div>
      );
    }

    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-accent mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Image className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-foreground font-medium mb-2">No Items Found</p>
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      );
    }

    return (
      <>
        <div className="flex items-center justify-between py-2">
          <p className="text-sm text-muted-foreground">
            {items.length} item{items.length !== 1 ? 's' : ''} available
          </p>
          <Button onClick={onRefresh} variant="ghost" size="sm" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
        
        <ScrollArea className="h-[400px] pr-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {items.map((design) => {
              const isImporting = importing === design.id;
              const isImported = imported.has(design.id);

              return (
                <div
                  key={design.id}
                  className="group relative rounded-xl border border-border bg-card overflow-hidden hover:border-accent/50 transition-colors"
                >
                  <div className="aspect-square bg-secondary relative">
                    {design.thumbnail?.url ? (
                      <img
                        src={design.thumbnail.url}
                        alt={design.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Palette className="w-12 h-12 text-muted-foreground/30" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      {isImported ? (
                        <Badge variant="success" className="gap-1">
                          <Check className="w-3 h-3" />
                          Imported
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleImport(design)}
                          disabled={isImporting}
                          className="gap-2"
                        >
                          {isImporting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Importing...
                            </>
                          ) : (
                            <>
                              <Download className="w-4 h-4" />
                              Import
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="p-3">
                    <p className="font-medium text-sm text-foreground truncate">
                      {design.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(design.updated_at)}
                    </p>
                  </div>

                  {isImported && (
                    <div className="absolute top-2 right-2">
                      <div className="w-6 h-6 rounded-full bg-success flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </>
    );
  };

  // Render page selection view
  const renderPageSelection = () => {
    if (loadingPages) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
              <Loader2 className="w-8 h-8 animate-spin text-accent" />
            </div>
          </div>
          <p className="text-foreground font-medium mb-1">Loading pages...</p>
          <p className="text-sm text-muted-foreground">Preparing preview for all pages</p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-4 pb-4 border-b border-border">
          <Button variant="ghost" size="sm" onClick={goBackToDesigns} className="gap-2 -ml-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground truncate">{selectedDesign?.title}</p>
            <p className="text-sm text-muted-foreground">
              {pages.length} page{pages.length !== 1 ? 's' : ''} • Click to import
            </p>
          </div>
          <Badge variant="secondary" className="gap-1.5">
            <FileStack className="w-3.5 h-3.5" />
            {pages.length}
          </Badge>
        </div>

        {/* Page Grid */}
        <ScrollArea className="h-[420px]">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pr-4">
            {pages.map((page) => {
              const isImporting = importing === selectedDesign?.id && selectedPageIndex === page.index;
              const isImported = imported.has(`${selectedDesign?.id}-${page.index}`);

              return (
                <div
                  key={page.index}
                  onClick={() => !isImporting && !isImported && selectedDesign && handleImportPage(selectedDesign, page.index)}
                  className={`
                    group relative rounded-xl overflow-hidden transition-all duration-300 cursor-pointer
                    border-2 hover:shadow-lg hover:-translate-y-0.5
                    ${isImported 
                      ? 'border-success bg-success/5' 
                      : isImporting 
                        ? 'border-accent bg-accent/5' 
                        : 'border-border hover:border-accent/60 bg-card'
                    }
                  `}
                >
                  {/* Page Number Badge */}
                  <div className="absolute top-2 left-2 z-10">
                    <div className={`
                      px-2 py-0.5 rounded-full text-xs font-semibold backdrop-blur-sm
                      ${isImported 
                        ? 'bg-success text-success-foreground' 
                        : 'bg-background/90 text-foreground border border-border'
                      }
                    `}>
                      {isImported ? (
                        <span className="flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Done
                        </span>
                      ) : (
                        `Page ${page.index + 1}`
                      )}
                    </div>
                  </div>

                  {/* Image Container */}
                  <div className="aspect-[3/4] bg-muted relative overflow-hidden">
                    <img
                      src={page.previewUrl}
                      alt={`Page ${page.index + 1}`}
                      className="w-full h-full object-contain bg-background p-1"
                      loading="lazy"
                    />

                    {/* Hover Overlay */}
                    <div className={`
                      absolute inset-0 flex items-center justify-center transition-all duration-300
                      ${isImporting ? 'bg-accent/20' : 'bg-background/0 group-hover:bg-background/70'}
                    `}>
                      {!isImported && (
                        <div className={`
                          transform transition-all duration-300
                          ${isImporting ? 'scale-100 opacity-100' : 'scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100'}
                        `}>
                          <Button
                            size="default"
                            disabled={isImporting}
                            className="gap-2 shadow-lg"
                          >
                            {isImporting ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Importing...
                              </>
                            ) : (
                              <>
                                <Download className="w-4 h-4" />
                                Import This Page
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                      
                      {isImported && (
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-12 h-12 rounded-full bg-success flex items-center justify-center">
                            <Check className="w-6 h-6 text-success-foreground" />
                          </div>
                          <span className="text-sm font-medium text-success">Imported</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-accent" />
            {selectedDesign ? 'Select a Page' : 'Import from Canva'}
          </DialogTitle>
          <DialogDescription>
            {selectedDesign 
              ? 'Choose which page you want to import from this design'
              : 'Select designs or brand templates to import into your media library'
            }
          </DialogDescription>
        </DialogHeader>

        {selectedDesign ? (
          renderPageSelection()
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="designs" className="gap-2">
                <Palette className="w-4 h-4" />
                My Designs
              </TabsTrigger>
              <TabsTrigger value="templates" className="gap-2">
                <LayoutTemplate className="w-4 h-4" />
                Brand Templates
              </TabsTrigger>
            </TabsList>

            <TabsContent value="designs" className="mt-4">
              {renderGrid(
                designs, 
                loading, 
                error, 
                fetchDesigns,
                "Create some designs in Canva first, then come back to import them."
              )}
            </TabsContent>

            <TabsContent value="templates" className="mt-4">
              {requiresTeams ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-4">
                    <Crown className="w-8 h-8 text-warning" />
                  </div>
                  <p className="text-foreground font-medium mb-2">Canva for Teams Required</p>
                  <p className="text-sm text-muted-foreground max-w-md">
                    Brand Templates are available with Canva for Teams. Upgrade your Canva subscription to access team templates.
                  </p>
                  <Button 
                    variant="outline" 
                    className="mt-4 gap-2"
                    onClick={() => window.open('https://www.canva.com/teams/', '_blank')}
                  >
                    Learn about Canva for Teams
                  </Button>
                </div>
              ) : (
                renderGrid(
                  templates, 
                  loadingTemplates, 
                  templatesError, 
                  fetchTemplates,
                  "No brand templates found. Create templates in Canva for Teams to see them here."
                )
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
