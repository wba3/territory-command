-- Create contacts table for Power Base mapping
CREATE TABLE public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE NOT NULL,
  
  -- Identity
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  linkedin_url TEXT,
  
  -- Role Information
  title TEXT,
  department TEXT,
  seniority_level TEXT CHECK (seniority_level IN ('c_level', 'vp', 'director', 'manager', 'individual_contributor')),
  
  -- MEDDICC Role Classification
  persona_type TEXT CHECK (persona_type IN (
    'economic_buyer', 'champion', 'technical_buyer', 'coach', 'blocker', 'influencer', 'user', 'unknown'
  )) DEFAULT 'unknown',
  
  -- Relationship Status (0-5 scale)
  relationship_strength INTEGER DEFAULT 0 CHECK (relationship_strength >= 0 AND relationship_strength <= 5),
  
  last_contact_date TIMESTAMPTZ,
  engagement_notes TEXT,
  
  -- Org Chart Positioning (for visual org chart)
  reports_to UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  org_chart_position JSONB DEFAULT '{"x": 0, "y": 0}',
  
  -- Metadata
  source TEXT DEFAULT 'manual',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

-- Allow all access for now (no auth yet)
CREATE POLICY "Allow all access to contacts" ON public.contacts
  FOR ALL USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_contacts_account ON public.contacts(account_id);
CREATE INDEX idx_contacts_persona ON public.contacts(persona_type);
CREATE INDEX idx_contacts_reports_to ON public.contacts(reports_to);

-- Trigger for updated_at
CREATE TRIGGER update_contacts_updated_at
  BEFORE UPDATE ON public.contacts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();