-- Add new columns to account_activities for enhanced activity tracking
ALTER TABLE public.account_activities 
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER,
ADD COLUMN IF NOT EXISTS attendees TEXT[],
ADD COLUMN IF NOT EXISTS transcript_url TEXT,
ADD COLUMN IF NOT EXISTS action_items JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ;

-- Create storage bucket for transcripts
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('transcripts', 'transcripts', false, 52428800)
ON CONFLICT (id) DO NOTHING;

-- Storage policy for transcript uploads (allow all for now, no auth)
CREATE POLICY "Allow all transcript access"
ON storage.objects FOR ALL
USING (bucket_id = 'transcripts')
WITH CHECK (bucket_id = 'transcripts');

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_activities_scheduled ON public.account_activities(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_activities_type ON public.account_activities(activity_type);