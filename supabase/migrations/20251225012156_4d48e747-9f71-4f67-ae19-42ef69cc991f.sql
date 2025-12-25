-- Create account_research table to store AI-generated research
CREATE TABLE public.account_research (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  research_type TEXT NOT NULL DEFAULT 'deep_research',
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.account_research ENABLE ROW LEVEL SECURITY;

-- Create policy for public access (matching accounts table pattern)
CREATE POLICY "Allow all access to account_research" 
ON public.account_research 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Add indexes for faster lookups
CREATE INDEX idx_account_research_account_id ON public.account_research(account_id);
CREATE INDEX idx_account_research_created_at ON public.account_research(created_at DESC);

-- Add trigger for updated_at
CREATE TRIGGER update_account_research_updated_at
BEFORE UPDATE ON public.account_research
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();