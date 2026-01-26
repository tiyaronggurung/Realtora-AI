-- Video Lite Lead Generation Tables

-- 1. Landing pages table - stores auto-generated lead capture pages
CREATE TABLE public.video_lead_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  video_job_id UUID REFERENCES public.video_jobs(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  agent_name TEXT,
  agent_title TEXT,
  agent_phone TEXT,
  agent_email TEXT,
  headshot_url TEXT,
  logo_url TEXT,
  brokerage TEXT,
  cta_text TEXT DEFAULT 'Get in Touch',
  cta_url TEXT,
  property_address TEXT,
  is_active BOOLEAN DEFAULT true,
  views_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Lead submissions table - stores form submissions from landing pages
CREATE TABLE public.video_lead_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_page_id UUID NOT NULL REFERENCES public.video_lead_pages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL, -- agent who owns the lead
  name TEXT,
  email TEXT,
  phone TEXT,
  message TEXT,
  source TEXT DEFAULT 'video', -- 'video', 'qr_code', 'direct'
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.video_lead_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_lead_submissions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for video_lead_pages
CREATE POLICY "Users can view their own lead pages"
  ON public.video_lead_pages FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own lead pages"
  ON public.video_lead_pages FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lead pages"
  ON public.video_lead_pages FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lead pages"
  ON public.video_lead_pages FOR DELETE
  USING (auth.uid() = user_id);

-- Public can view active lead pages (for landing page access)
CREATE POLICY "Public can view active lead pages"
  ON public.video_lead_pages FOR SELECT
  USING (is_active = true);

-- RLS Policies for video_lead_submissions
CREATE POLICY "Users can view submissions for their lead pages"
  ON public.video_lead_submissions FOR SELECT
  USING (auth.uid() = user_id);

-- Anyone can submit leads (no auth required)
CREATE POLICY "Public can submit leads"
  ON public.video_lead_submissions FOR INSERT
  WITH CHECK (true);

-- Admins can view all submissions
CREATE POLICY "Admins can view all lead submissions"
  ON public.video_lead_submissions FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Indexes for performance
CREATE INDEX idx_video_lead_pages_user ON public.video_lead_pages(user_id);
CREATE INDEX idx_video_lead_pages_slug ON public.video_lead_pages(slug);
CREATE INDEX idx_video_lead_pages_active ON public.video_lead_pages(is_active) WHERE is_active = true;
CREATE INDEX idx_video_lead_submissions_page ON public.video_lead_submissions(lead_page_id);
CREATE INDEX idx_video_lead_submissions_user ON public.video_lead_submissions(user_id);
CREATE INDEX idx_video_lead_submissions_created ON public.video_lead_submissions(created_at);

-- Add trigger for updated_at
CREATE TRIGGER update_video_lead_pages_updated_at
  BEFORE UPDATE ON public.video_lead_pages
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();