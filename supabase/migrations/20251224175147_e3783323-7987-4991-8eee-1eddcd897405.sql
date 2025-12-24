-- Create accounts table (no RLS for development)
CREATE TABLE public.accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  website TEXT,
  industry TEXT,
  employee_count INTEGER,
  annual_revenue BIGINT,
  
  -- Pipeline fields
  stage TEXT DEFAULT 'prospect',
  priority TEXT DEFAULT 'medium',
  pricing_model TEXT,
  deal_size BIGINT,
  close_date DATE,
  
  -- Health & scoring
  health INTEGER DEFAULT 50 CHECK (health >= 0 AND health <= 100),
  meddicc_scores JSONB DEFAULT '{"metrics": 0, "economic_buyer": 0, "decision_criteria": 0, "decision_process": 0, "identify_pain": 0, "champion": 0, "competition": 0}'::jsonb,
  
  -- Strategy fields
  hypothesis TEXT,
  value_drivers TEXT[],
  entry_points TEXT[],
  risk_factors TEXT[],
  next_steps TEXT[],
  
  -- Clay enrichment data
  clay_data JSONB DEFAULT '{}'::jsonb,
  clay_last_sync TIMESTAMP WITH TIME ZONE,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Index on common filter columns for performance
CREATE INDEX idx_accounts_stage ON public.accounts(stage);
CREATE INDEX idx_accounts_priority ON public.accounts(priority);
CREATE INDEX idx_accounts_pricing_model ON public.accounts(pricing_model);

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();