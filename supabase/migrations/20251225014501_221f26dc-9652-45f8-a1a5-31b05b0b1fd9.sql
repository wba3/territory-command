-- Create forecast_updates table for weekly pipeline updates
CREATE TABLE public.forecast_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE NOT NULL,
  
  -- Update timing
  update_date DATE NOT NULL DEFAULT CURRENT_DATE,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  
  -- Structured content (matches skill output format)
  occurred_last_week TEXT NOT NULL,
  next_steps TEXT NOT NULL,
  major_activities_remaining TEXT,
  
  -- Snapshot data at time of update
  pipeline_value_snapshot DECIMAL(12,2),
  engagement_stage_snapshot TEXT,
  health_score_snapshot INTEGER,
  meddicc_snapshot JSONB,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.forecast_updates ENABLE ROW LEVEL SECURITY;

-- Allow all access (no auth yet)
CREATE POLICY "Allow all access to forecast_updates" ON public.forecast_updates
  FOR ALL USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_forecast_account ON public.forecast_updates(account_id);
CREATE INDEX idx_forecast_date ON public.forecast_updates(update_date DESC);
CREATE INDEX idx_forecast_week ON public.forecast_updates(week_start, week_end);

-- Trigger for updated_at
CREATE TRIGGER update_forecast_updates_updated_at
  BEFORE UPDATE ON public.forecast_updates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();