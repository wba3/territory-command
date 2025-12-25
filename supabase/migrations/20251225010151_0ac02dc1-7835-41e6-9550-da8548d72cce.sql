-- Create account_activities table for logging notes and activities
CREATE TABLE public.account_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  activity_type TEXT NOT NULL DEFAULT 'note',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.account_activities ENABLE ROW LEVEL SECURITY;

-- Create policy for public access (matching accounts table pattern)
CREATE POLICY "Allow all access to account_activities" 
ON public.account_activities 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Add index for faster lookups by account
CREATE INDEX idx_account_activities_account_id ON public.account_activities(account_id);
CREATE INDEX idx_account_activities_created_at ON public.account_activities(created_at DESC);