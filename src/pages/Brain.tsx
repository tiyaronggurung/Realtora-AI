import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Brain as BrainIcon, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  MapPin,
  Edit3,
  Check,
  Loader2,
  FileText,
  Hash,
  Type,
  AlignLeft,
  Globe
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { PerplexityResearch } from "@/components/content/PerplexityResearch";
import { useBrain } from "@/hooks/use-brain";
import { setBrainEnabled, isBrainEnabled } from "@/lib/feature-flags";
import { toast } from "sonner";

const toneOptions = [
  { value: 'professional', label: 'Professional' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'luxury', label: 'Luxury' },
  { value: 'casual', label: 'Casual' },
  { value: 'educational', label: 'Educational' },
  { value: 'inspiring', label: 'Inspiring' }
];

const ctaOptions = [
  { value: 'subtle', label: 'Subtle ("Learn more")' },
  { value: 'direct', label: 'Direct ("DM me now")' },
  { value: 'question', label: 'Question ("Ready to sell?")' },
  { value: 'urgency', label: 'Urgency ("Limited time!")' }
];

const lengthOptions = [
  { value: 'short', label: 'Short (< 100 chars)' },
  { value: 'medium', label: 'Medium (100-200 chars)' },
  { value: 'long', label: 'Long (200+ chars)' }
];

const captionFormatOptions = [
  { value: 'spaced', label: 'Spaced (Instagram)', description: 'Line breaks between paragraphs' },
  { value: 'continuous', label: 'Continuous (Facebook)', description: 'Flowing paragraphs' },
  { value: 'mixed', label: 'Mixed', description: 'Best of both styles' }
];

const captionLengthOptions = [
  { value: 'short', label: 'Short', description: 'Under 150 characters' },
  { value: 'medium', label: 'Medium', description: '150-300 characters' },
  { value: 'long', label: 'Long', description: '300-600 characters' },
  { value: 'very_long', label: 'Very Long', description: '600+ characters' }
];

const platformStyleOptions = [
  { value: 'instagram', label: 'Instagram', icon: '📸' },
  { value: 'facebook', label: 'Facebook', icon: '👥' },
  { value: 'linkedin', label: 'LinkedIn', icon: '💼' },
  { value: 'tiktok', label: 'TikTok', icon: '🎵' },
  { value: 'universal', label: 'Universal', icon: '🌐' }
];

export default function BrainPage() {
  const { 
    profile, 
    localContext,
    loading, 
    enabled,
    initializeBrain,
    updateProfile, 
    updateLocalContext,
    getInsights,
    refetch
  } = useBrain();

  const [brainToggle, setBrainToggle] = useState(() => isBrainEnabled());

  const [isEditing, setIsEditing] = useState(false);
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingCaption, setSavingCaption] = useState(false);
  const [editValues, setEditValues] = useState({
    brand_tone: 'professional',
    emoji_level: 1,
    cta_style: 'subtle',
    sentence_length: 'medium',
    city: ''
  });
  const [captionValues, setCaptionValues] = useState({
    caption_format: 'spaced' as 'spaced' | 'continuous' | 'mixed',
    caption_length: 'medium' as 'short' | 'medium' | 'long' | 'very_long',
    platform_style: 'instagram' as 'instagram' | 'facebook' | 'linkedin' | 'tiktok' | 'universal',
    line_breaks: 2,
    hashtag_count: 7,
    include_hook: true,
    include_cta: true,
    include_emojis_in_text: true
  });

  const insights = getInsights();

  // Initialize brain if needed
  useEffect(() => {
    if (!loading && !profile) {
      initializeBrain();
    }
  }, [loading, profile, initializeBrain]);

  // Sync edit values with profile
  useEffect(() => {
    if (profile) {
      setEditValues({
        brand_tone: profile.brand_tone || 'professional',
        emoji_level: profile.emoji_level ?? 1,
        cta_style: profile.cta_style || 'subtle',
        sentence_length: profile.sentence_length || 'medium',
        city: localContext?.city || ''
      });
      setCaptionValues({
        caption_format: profile.caption_format || 'spaced',
        caption_length: profile.caption_length || 'medium',
        platform_style: profile.platform_style || 'instagram',
        line_breaks: profile.line_breaks ?? 2,
        hashtag_count: profile.hashtag_count ?? 7,
        include_hook: profile.include_hook ?? true,
        include_cta: profile.include_cta ?? true,
        include_emojis_in_text: profile.include_emojis_in_text ?? true
      });
    }
  }, [profile, localContext]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        brand_tone: editValues.brand_tone,
        emoji_level: editValues.emoji_level,
        cta_style: editValues.cta_style,
        sentence_length: editValues.sentence_length
      });
      
      if (editValues.city !== (localContext?.city || '')) {
        await updateLocalContext({ city: editValues.city });
      }
      
      toast.success("Brain preferences saved");
      setIsEditing(false);
    } catch (error) {
      toast.error("Failed to save preferences");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCaptionStyle = async () => {
    setSavingCaption(true);
    try {
      await updateProfile({
        caption_format: captionValues.caption_format,
        caption_length: captionValues.caption_length,
        platform_style: captionValues.platform_style,
        line_breaks: captionValues.line_breaks,
        hashtag_count: captionValues.hashtag_count,
        include_hook: captionValues.include_hook,
        include_cta: captionValues.include_cta,
        include_emojis_in_text: captionValues.include_emojis_in_text
      });
      
      toast.success("Caption style preferences saved");
      setIsEditingCaption(false);
    } catch (error) {
      toast.error("Failed to save caption preferences");
    } finally {
      setSavingCaption(false);
    }
  };

  const getEmojiLabel = (level: number) => {
    switch (level) {
      case 0: return 'None';
      case 1: return 'Minimal (1-2)';
      case 2: return 'Moderate (3-5)';
      case 3: return 'Heavy (6+)';
      default: return 'Minimal';
    }
  };

  const formatPostType = (type: string) => {
    return type
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-4 md:space-y-6 pb-20 md:pb-6 px-0">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2">
              <BrainIcon className="w-5 h-5 md:w-6 md:h-6 text-primary shrink-0" />
              <span className="truncate">Real Estate Brain</span>
            </h1>
            <p className="text-sm text-muted-foreground line-clamp-2">
              Your AI learns from every action — getting smarter over time
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 self-start sm:self-auto shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Switch
                id="brain-toggle"
                checked={brainToggle}
                onCheckedChange={(checked) => {
                  setBrainToggle(checked);
                  setBrainEnabled(checked);
                  toast.success(checked ? "Brain enabled" : "Brain disabled");
                  if (checked) refetch();
                }}
              />
              <Label htmlFor="brain-toggle" className="text-xs sm:text-sm text-muted-foreground whitespace-nowrap">
                {brainToggle ? "On" : "Off"}
              </Label>
            </div>
            <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap px-2 py-0.5">
              Level 1: Learning
            </Badge>
          </div>
        </div>

        {/* Brain Status */}
        {!brainToggle ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-muted/50 rounded-2xl p-4 border border-border"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-muted rounded-xl">
                <BrainIcon className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-muted-foreground">Brain is currently disabled</p>
                <p className="text-sm text-muted-foreground">
                  Enable to start learning from your content actions
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-2xl p-4 border border-primary/20"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-xl">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-foreground">Your AI is observing and learning</p>
                <p className="text-sm text-muted-foreground">
                  {insights.totalEventsRecorded > 0 
                    ? `${insights.totalEventsRecorded} actions recorded — recommendations improving`
                    : "Start creating content to train your AI"}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          {/* Brand DNA Card */}
          <Card className="flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                    <Edit3 className="w-4 h-4 shrink-0" />
                    <span className="truncate">Brand DNA</span>
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm line-clamp-2">
                    How your content sounds and feels
                  </CardDescription>
                </div>
                {!isEditing ? (
                  <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={saving}>
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="space-y-2">
                    <Label>Brand Tone</Label>
                    <Select 
                      value={editValues.brand_tone} 
                      onValueChange={(v) => setEditValues(prev => ({ ...prev, brand_tone: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {toneOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Emoji Level: {getEmojiLabel(editValues.emoji_level)}</Label>
                    <Slider
                      value={[editValues.emoji_level]}
                      onValueChange={([v]) => setEditValues(prev => ({ ...prev, emoji_level: v }))}
                      min={0}
                      max={3}
                      step={1}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>CTA Style</Label>
                    <Select 
                      value={editValues.cta_style} 
                      onValueChange={(v) => setEditValues(prev => ({ ...prev, cta_style: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ctaOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Caption Length</Label>
                    <Select 
                      value={editValues.sentence_length} 
                      onValueChange={(v) => setEditValues(prev => ({ ...prev, sentence_length: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {lengthOptions.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Primary City
                    </Label>
                    <Input
                      placeholder="e.g., Austin, TX"
                      value={editValues.city}
                      onChange={(e) => setEditValues(prev => ({ ...prev, city: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Tone</span>
                    <span className="font-medium capitalize">{profile?.brand_tone || 'Professional'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Emoji Usage</span>
                    <span className="font-medium">{getEmojiLabel(profile?.emoji_level ?? 1)}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">CTA Style</span>
                    <span className="font-medium capitalize">{profile?.cta_style || 'Subtle'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Caption Length</span>
                    <span className="font-medium capitalize">{profile?.sentence_length || 'Medium'}</span>
                  </div>
                  {localContext?.city && (
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">Primary City</span>
                      <span className="font-medium">{localContext.city}</span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* What You Prefer Card */}
          <Card className="flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span className="truncate">What You Prefer</span>
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm line-clamp-2">
                Learned from your content choices
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {insights.topPostTypes.length > 0 ? (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Top Post Types</p>
                    <div className="flex flex-wrap gap-2">
                      {insights.topPostTypes.map((item, i) => (
                        <Badge key={i} variant={i === 0 ? "default" : "secondary"}>
                          {formatPostType(item.type)}
                          <span className="ml-1 opacity-70">×{item.count}</span>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {insights.topPowerUps.length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Favorite Power-Ups</p>
                      <div className="flex flex-wrap gap-2">
                        {insights.topPowerUps.map((item, i) => (
                          <Badge key={i} variant="outline">
                            {formatPostType(item.id)}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {insights.topTopics.length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Top Topics</p>
                      <div className="flex flex-wrap gap-2">
                        {insights.topTopics.map((item, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {item.topic}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {insights.topPlatforms.length > 0 && (
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Preferred Platforms</p>
                      <div className="flex flex-wrap gap-2">
                        {insights.topPlatforms.map((item, i) => (
                          <Badge key={i} variant="secondary" className="capitalize">
                            {item.platform}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No preferences learned yet</p>
                  <p className="text-sm">Create and approve content to train your AI</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Caption Style Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate">Caption Style</span>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm line-clamp-2">
                  Control how your captions are formatted
                </CardDescription>
              </div>
              {!isEditingCaption ? (
                <Button variant="ghost" size="sm" onClick={() => setIsEditingCaption(true)}>
                  Edit
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsEditingCaption(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSaveCaptionStyle} disabled={savingCaption}>
                    {savingCaption ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditingCaption ? (
              <>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2 text-sm">
                    <Type className="w-4 h-4 shrink-0" />
                    <span>Platform Style</span>
                  </Label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {platformStyleOptions.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setCaptionValues(prev => ({ ...prev, platform_style: opt.value as any }))}
                        className={`p-2 sm:p-3 rounded-lg border text-center transition-all ${
                          captionValues.platform_style === opt.value
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        <span className="text-lg sm:text-xl block mb-0.5 sm:mb-1">{opt.icon}</span>
                        <span className="text-[10px] sm:text-xs leading-tight block truncate">{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <AlignLeft className="w-4 h-4" />
                    Caption Format
                  </Label>
                  <Select 
                    value={captionValues.caption_format} 
                    onValueChange={(v) => setCaptionValues(prev => ({ ...prev, caption_format: v as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {captionFormatOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          <div>
                            <span className="font-medium">{opt.label}</span>
                            <span className="text-muted-foreground ml-2 text-xs">{opt.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Caption Length</Label>
                  <Select 
                    value={captionValues.caption_length} 
                    onValueChange={(v) => setCaptionValues(prev => ({ ...prev, caption_length: v as any }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {captionLengthOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          <div>
                            <span className="font-medium">{opt.label}</span>
                            <span className="text-muted-foreground ml-2 text-xs">{opt.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Line Breaks: {captionValues.line_breaks}
                    </Label>
                    <Slider
                      value={[captionValues.line_breaks]}
                      onValueChange={([v]) => setCaptionValues(prev => ({ ...prev, line_breaks: v }))}
                      min={0}
                      max={5}
                      step={1}
                    />
                    <p className="text-xs text-muted-foreground">Blank lines between sections</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Hash className="w-4 h-4" />
                      Hashtags: {captionValues.hashtag_count}
                    </Label>
                    <Slider
                      value={[captionValues.hashtag_count]}
                      onValueChange={([v]) => setCaptionValues(prev => ({ ...prev, hashtag_count: v }))}
                      min={0}
                      max={30}
                      step={1}
                    />
                    <p className="text-xs text-muted-foreground">Number of hashtags to include</p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Include Hook</Label>
                      <p className="text-xs text-muted-foreground">Start with attention-grabbing line</p>
                    </div>
                    <Switch
                      checked={captionValues.include_hook}
                      onCheckedChange={(v) => setCaptionValues(prev => ({ ...prev, include_hook: v }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Include CTA</Label>
                      <p className="text-xs text-muted-foreground">End with call-to-action</p>
                    </div>
                    <Switch
                      checked={captionValues.include_cta}
                      onCheckedChange={(v) => setCaptionValues(prev => ({ ...prev, include_cta: v }))}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Emojis in Text</Label>
                      <p className="text-xs text-muted-foreground">Use emojis throughout caption</p>
                    </div>
                    <Switch
                      checked={captionValues.include_emojis_in_text}
                      onCheckedChange={(v) => setCaptionValues(prev => ({ ...prev, include_emojis_in_text: v }))}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Platform Style</span>
                  <span className="font-medium flex items-center gap-2">
                    {platformStyleOptions.find(p => p.value === profile?.platform_style)?.icon}
                    <span className="capitalize">{profile?.platform_style || 'Instagram'}</span>
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Caption Format</span>
                  <span className="font-medium capitalize">{profile?.caption_format || 'Spaced'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Caption Length</span>
                  <span className="font-medium capitalize">{(profile?.caption_length || 'medium').replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Line Breaks</span>
                  <span className="font-medium">{profile?.line_breaks ?? 2}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Hashtags</span>
                  <span className="font-medium">{profile?.hashtag_count ?? 7}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Include Hook</span>
                  <Badge variant={profile?.include_hook !== false ? "default" : "secondary"}>
                    {profile?.include_hook !== false ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="text-muted-foreground">Include CTA</span>
                  <Badge variant={profile?.include_cta !== false ? "default" : "secondary"}>
                    {profile?.include_cta !== false ? 'Yes' : 'No'}
                  </Badge>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Emojis in Text</span>
                  <Badge variant={profile?.include_emojis_in_text !== false ? "default" : "secondary"}>
                    {profile?.include_emojis_in_text !== false ? 'Yes' : 'No'}
                  </Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* What's Working Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span className="truncate">What's Working</span>
            </CardTitle>
            <CardDescription className="text-xs sm:text-sm line-clamp-2">
              Patterns from your posting activity
            </CardDescription>
          </CardHeader>
          <CardContent>
            {insights.bestPostingTime || insights.bestPostingDay ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {insights.bestPostingTime && (
                  <div className="bg-secondary/50 rounded-xl p-4">
                    <p className="text-sm text-muted-foreground mb-1">Best Time to Post</p>
                    <p className="text-xl font-semibold">{insights.bestPostingTime}</p>
                    <p className="text-xs text-muted-foreground mt-1">Based on your activity</p>
                  </div>
                )}
                {insights.bestPostingDay && (
                  <div className="bg-secondary/50 rounded-xl p-4">
                    <p className="text-sm text-muted-foreground mb-1">Most Active Day</p>
                    <p className="text-xl font-semibold">{insights.bestPostingDay}</p>
                    <p className="text-xs text-muted-foreground mt-1">When you post most often</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>Not enough data yet</p>
                <p className="text-sm">Schedule and post content to see timing insights</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* AI Market Context */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Globe className="w-4 h-4 text-accent shrink-0" />
              <CardTitle className="text-base sm:text-lg">Market Context</CardTitle>
              <Badge variant="secondary" className="text-[10px] sm:text-xs whitespace-nowrap">Perplexity AI</Badge>
            </div>
            <CardDescription className="text-xs sm:text-sm line-clamp-2">
              Real-time market intelligence to inform your content strategy
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PerplexityResearch 
              location={localContext?.city || undefined}
              compact
              defaultType="market_trends"
            />
          </CardContent>
        </Card>

        {/* Learning Notice */}
        <div className="bg-muted/50 rounded-xl p-4 text-center">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">How learning works:</span> Every time you approve, edit, schedule, or skip content, your Brain updates. The more you use RealTora, the better it understands your style.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
