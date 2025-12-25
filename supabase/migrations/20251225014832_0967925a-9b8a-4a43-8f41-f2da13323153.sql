-- Create firecrawl_monitors table for automated signal monitoring
CREATE TABLE public.firecrawl_monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE NOT NULL,
  
  -- Monitor Configuration
  monitor_type TEXT NOT NULL CHECK (monitor_type IN (
    'news', 'careers', 'blog', 'pricing_page', 'press_releases'
  )),
  target_url TEXT NOT NULL,
  crawl_frequency TEXT DEFAULT 'daily' CHECK (crawl_frequency IN ('hourly', 'daily', 'weekly')),
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  last_crawl_at TIMESTAMPTZ,
  last_crawl_status TEXT,
  last_crawl_error TEXT,
  
  -- Filters
  keyword_filters TEXT[] DEFAULT '{}',
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.firecrawl_monitors ENABLE ROW LEVEL SECURITY;

-- Allow all access (no auth yet)
CREATE POLICY "Allow all access to firecrawl_monitors" ON public.firecrawl_monitors
  FOR ALL USING (true) WITH CHECK (true);

-- Indexes
CREATE INDEX idx_monitors_account ON public.firecrawl_monitors(account_id);
CREATE INDEX idx_monitors_active ON public.firecrawl_monitors(is_active);
CREATE INDEX idx_monitors_frequency ON public.firecrawl_monitors(crawl_frequency);

-- Trigger for updated_at
CREATE TRIGGER update_firecrawl_monitors_updated_at
  BEFORE UPDATE ON public.firecrawl_monitors
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Also create a research table for storing crawl results
CREATE TABLE public.research (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE NOT NULL,
  
  -- Content
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  
  -- Classification
  research_type TEXT NOT NULL CHECK (research_type IN (
    'news', 'job_posting', 'press_release', 'earnings', 'blog_post', 
    'podcast', 'competitive_intel', 'executive_quote', 'custom_research',
    'perplexity_query', 'firecrawl_scrape', 'skill_output', 'pricing_change'
  )),
  
  -- Source Tracking
  source_url TEXT,
  source_name TEXT,
  source_date DATE,
  
  -- AI Processing
  relevance_score INTEGER CHECK (relevance_score >= 0 AND relevance_score <= 100),
  tags TEXT[] DEFAULT '{}',
  
  -- Status
  is_actionable BOOLEAN DEFAULT false,
  action_taken BOOLEAN DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.research ENABLE ROW LEVEL SECURITY;

-- Allow all access (no auth yet)
CREATE POLICY "Allow all access to research" ON public.research
  FOR ALL USING (true) WITH CHECK (true);

-- Indexes
CREATE INDEX idx_research_account ON public.research(account_id);
CREATE INDEX idx_research_type ON public.research(research_type);
CREATE INDEX idx_research_date ON public.research(source_date DESC);