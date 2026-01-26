import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, Loader2, ExternalLink, RefreshCw, TrendingUp, MapPin, Lightbulb, Users, ArrowRight, Wand2, Copy, Check, ChevronDown, ChevronUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ResearchType = 'market_trends' | 'neighborhood_info' | 'content_ideas' | 'competitor_analysis';

interface MarketResearchResult {
  content: string;
  citations: string[];
  type: ResearchType;
  location?: string;
  zipCode?: string;
  timestamp: string;
}

interface PerplexityResearchProps {
  onInsightSelect?: (insight: string) => void;
  location?: string;
  zipCode?: string;
  compact?: boolean;
  defaultType?: ResearchType;
}

const researchTypes = [
  { type: 'market_trends' as ResearchType, label: 'Market Trends', icon: TrendingUp },
  { type: 'neighborhood_info' as ResearchType, label: 'Area Info', icon: MapPin },
  { type: 'content_ideas' as ResearchType, label: 'Content Ideas', icon: Lightbulb },
  { type: 'competitor_analysis' as ResearchType, label: 'Competitors', icon: Users },
];

export function PerplexityResearch({ 
  onInsightSelect, 
  location, 
  zipCode,
  compact = false,
  defaultType = 'content_ideas'
}: PerplexityResearchProps) {
  const navigate = useNavigate();
  const [isResearching, setIsResearching] = useState(false);
  const [researchResult, setResearchResult] = useState<MarketResearchResult | null>(null);
  const [selectedResearchType, setSelectedResearchType] = useState<ResearchType>(defaultType);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set());

  const handleCopy = async (text: string, idx: number) => {
    const cleanText = text
      .replace(/\*\*/g, '')
      .replace(/^\s*[-•]\s*/gm, '')
      .replace(/^\d+\.\s*/gm, '')
      .trim();
    
    await navigator.clipboard.writeText(cleanText);
    setCopiedIdx(idx);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const toggleExpand = (idx: number) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(idx)) {
        newSet.delete(idx);
      } else {
        newSet.add(idx);
      }
      return newSet;
    });
  };

  const fetchMarketResearch = async (type: ResearchType) => {
    setIsResearching(true);
    setResearchResult(null);
    setSelectedResearchType(type);
    
    try {
      const { data, error } = await supabase.functions.invoke('market-research', {
        body: {
          query: '',
          type,
          location: location || 'your local market',
          zipCode: zipCode || '',
        },
      });

      if (error) throw error;
      
      setResearchResult(data);
      toast.success('Research loaded!');
    } catch (error) {
      console.error('Market research error:', error);
      toast.error('Failed to fetch research');
    } finally {
      setIsResearching(false);
    }
  };

  // Extract key points from content for quick selection
  const extractKeyPoints = (content: string): string[] => {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 20);
    return sentences.slice(0, 5).map(s => s.trim());
  };

  // Parse content into sections for better display with "Use as Prompt" buttons
  const parseContentSections = (content: string): { title: string; content: string }[] => {
    const sections: { title: string; content: string }[] = [];
    
    const lines = content.split('\n');
    let currentSection = { title: '', content: '' };
    
    for (const line of lines) {
      // Check for ### headers first (most common from Perplexity)
      const hashHeaderMatch = line.match(/^###\s*(.+?)\s*$/);
      // Also check for **Title** style headers (with optional content after colon)
      const boldHeaderMatch = line.match(/^\*\*(.+?)\*\*:?\s*(.*)$/);
      
      if (hashHeaderMatch) {
        // Save the previous section if it has content
        if (currentSection.title || currentSection.content.trim()) {
          sections.push({ ...currentSection });
        }
        currentSection = { 
          title: hashHeaderMatch[1], 
          content: '' 
        };
      } else if (boldHeaderMatch) {
        // Save the previous section if it has content
        if (currentSection.title || currentSection.content.trim()) {
          sections.push({ ...currentSection });
        }
        // Check if there's content after the bold header on the same line
        const inlineContent = boldHeaderMatch[2]?.trim() || '';
        currentSection = { 
          title: boldHeaderMatch[1], 
          content: inlineContent
        };
      } else if (line.trim()) {
        currentSection.content += (currentSection.content ? '\n' : '') + line;
      }
    }
    
    // Add the last section
    if (currentSection.title || currentSection.content.trim()) {
      sections.push(currentSection);
    }
    
    // If no sections were parsed, return the whole content as one section
    if (sections.length === 0) {
      return [{ title: '', content: content.trim() }];
    }
    
    return sections;
  };

  // Navigate to content creation with the research text as prompt
  const handleUseAsPrompt = (title: string, content: string) => {
    console.log('[PerplexityResearch] handleUseAsPrompt called:', { title, content });
    
    // Clean up the content - remove markdown formatting and excess whitespace
    const cleanContent = (content || '')
      .replace(/\*\*/g, '')
      .replace(/^\s*[-•]\s*/gm, '')
      .replace(/^\d+\.\s*/gm, '')
      .trim();
    
    // Clean title but keep it as a clear headline
    const cleanTitle = (title || '').replace(/\*\*/g, '').replace(/^#+\s*/, '').trim();
    
    console.log('[PerplexityResearch] After cleaning:', { cleanTitle, cleanContent });
    
    // Combine title and content - ensure we always have something
    let fullPrompt = '';
    if (cleanTitle && cleanContent) {
      fullPrompt = `${cleanTitle}\n\n${cleanContent}`;
    } else if (cleanTitle) {
      fullPrompt = cleanTitle;
    } else if (cleanContent) {
      fullPrompt = cleanContent;
    }
    
    console.log('[PerplexityResearch] fullPrompt:', fullPrompt);
    
    if (!fullPrompt) {
      toast.error('No content to use');
      return;
    }
    
    navigate('/dashboard/create', {
      state: { prefillHook: fullPrompt }
    });
    
    toast.success('Taking you to create content...', {
      icon: '✨',
    });
  };

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium">AI Research</span>
          <Badge variant="secondary" className="text-xs">Perplexity</Badge>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {researchTypes.map(({ type, label, icon: Icon }) => (
            <Button
              key={type}
              variant={selectedResearchType === type && researchResult ? "default" : "outline"}
              size="sm"
              onClick={() => fetchMarketResearch(type)}
              disabled={isResearching}
              className="text-xs h-8"
            >
              {isResearching && selectedResearchType === type ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <Icon className="w-3 h-3 mr-1" />
              )}
              {label}
            </Button>
          ))}
        </div>

        <AnimatePresence>
          {isResearching && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-4"
            >
              <Loader2 className="w-5 h-5 animate-spin text-accent mr-2" />
              <span className="text-sm text-muted-foreground">Searching live data...</span>
            </motion.div>
          )}

          {researchResult && !isResearching && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <div className="bg-secondary/50 rounded-lg p-3 max-h-48 overflow-y-auto space-y-3">
                {parseContentSections(researchResult.content.slice(0, 800)).map((section, idx) => (
                  <div key={idx} className="group">
                    {section.title && (
                      <p className="text-xs font-semibold text-accent mb-1">{section.title}</p>
                    )}
                    <div className="flex items-start gap-2">
                      <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed flex-1">
                        {section.content.slice(0, 200)}{section.content.length > 200 ? '...' : ''}
                      </p>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={() => handleUseAsPrompt(section.title || '', section.content)}
                      >
                        <Wand2 className="w-3 h-3 mr-1" />
                        <span className="text-[10px]">Use</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              {onInsightSelect && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">Click to use as topic:</p>
                  <div className="flex flex-wrap gap-1">
                    {extractKeyPoints(researchResult.content).slice(0, 3).map((point, idx) => (
                      <button
                        key={idx}
                        onClick={() => onInsightSelect(point)}
                        className="text-xs bg-accent/10 text-accent px-2 py-1 rounded hover:bg-accent/20 transition-colors text-left max-w-full truncate"
                      >
                        {point.slice(0, 60)}...
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3 px-3 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0" />
            <CardTitle className="text-sm sm:text-base truncate">AI Market Research</CardTitle>
          </div>
          <Badge variant="secondary" className="text-[10px] sm:text-xs px-2 py-0.5 w-fit shrink-0">
            Powered by Perplexity
          </Badge>
        </div>
        <CardDescription className="text-xs sm:text-sm">Real-time market insights and trending topics</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-3 sm:px-6">
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
          {researchTypes.map(({ type, label, icon: Icon }) => (
            <Button
              key={type}
              variant={selectedResearchType === type && researchResult ? "default" : "outline"}
              size="sm"
              onClick={() => fetchMarketResearch(type)}
              disabled={isResearching}
              className="text-[10px] sm:text-xs h-8 sm:h-9 px-2 sm:px-3"
            >
              {isResearching && selectedResearchType === type ? (
                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <Icon className="w-3 h-3 mr-1 shrink-0" />
              )}
              <span className="truncate">{label}</span>
            </Button>
          ))}
        </div>

        <AnimatePresence>
          {isResearching && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center py-8"
            >
              <div className="text-center space-y-2">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" />
                <p className="text-sm text-muted-foreground">Searching real-time data...</p>
              </div>
            </motion.div>
          )}

          {researchResult && !isResearching && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              <div className="rounded-xl max-h-[400px] overflow-y-auto space-y-3 p-1">
                {parseContentSections(researchResult.content).map((section, idx) => {
                  const isExpanded = expandedSections.has(idx);
                  const isLongContent = section.content.length > 200;
                  const displayContent = isLongContent && !isExpanded 
                    ? section.content.slice(0, 200) + '...' 
                    : section.content;
                  
                  return (
                    <motion.div 
                      key={idx} 
                      className={`group rounded-xl border overflow-hidden transition-all ${
                        idx % 2 === 0 
                          ? 'bg-card border-border/50 shadow-sm' 
                          : 'bg-muted/40 border-border/30'
                      } hover:border-primary/40 hover:shadow-md`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.06, duration: 0.3 }}
                    >
                      {/* Header */}
                      <div className={`flex items-center justify-between gap-1.5 sm:gap-2 p-2 sm:p-3 ${section.title ? 'border-b border-border/30' : ''}`}>
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
                          <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${idx % 2 === 0 ? 'bg-primary' : 'bg-accent'}`} />
                          {section.title && (
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate">{section.title}</p>
                          )}
                          {!section.title && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground">Research Insight</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 sm:h-7 sm:w-7 p-0 opacity-70 hover:opacity-100 hover:bg-muted transition-all"
                            onClick={() => handleCopy(section.title ? section.title + '\n' + section.content : section.content, idx)}
                          >
                            {copiedIdx === idx ? (
                              <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-green-500" />
                            ) : (
                              <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 sm:h-7 px-1.5 sm:px-2.5 opacity-90 hover:opacity-100 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                            onClick={() => handleUseAsPrompt(section.title || '', section.content)}
                          >
                            <Wand2 className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                            <span className="text-[10px] sm:text-xs font-medium">Use</span>
                          </Button>
                        </div>
                      </div>
                      
                      {/* Content */}
                      <div className="p-2 sm:p-3 pt-1.5 sm:pt-2">
                        <p className="text-xs sm:text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                          {displayContent}
                        </p>
                        
                        {/* Expand/Collapse for long content */}
                        {isLongContent && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 mt-2 text-xs text-primary hover:text-primary hover:bg-primary/10"
                            onClick={() => toggleExpand(idx)}
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3 h-3 mr-1" />
                                Show less
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3 h-3 mr-1" />
                                Read more
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              

              {onInsightSelect && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground">Quick select as topic:</p>
                  <div className="space-y-1">
                    {extractKeyPoints(researchResult.content).map((point, idx) => (
                      <button
                        key={idx}
                        onClick={() => onInsightSelect(point)}
                        className="w-full text-left text-xs bg-accent/10 text-accent px-3 py-2 rounded-lg hover:bg-accent/20 transition-colors"
                      >
                        {point}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchMarketResearch(selectedResearchType)}
                className="w-full text-xs"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Refresh Research
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {!researchResult && !isResearching && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Select a research type to get real-time market insights
          </p>
        )}
      </CardContent>
    </Card>
  );
}
