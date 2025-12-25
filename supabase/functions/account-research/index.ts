import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MASTER_PROMPT = `Act as a senior enterprise strategist and revenue researcher. Your job: produce a research-grade account brief and a directional POV + hypothesis on how we can help the target company hit its business and monetization goals.

OUTPUT REQUIREMENTS:
- Concise, skimmable sections with bullets; evidence-backed where possible.
- Use clear labels for stack/pricing items.
- For each inferred item: add (Hypothesis — Confidence %).
- End with a POV of 5–10 bullets plus a 30-second elevator pitch.
- Provide 3 outreach snippets (CFO/COO, VP Eng/Platform, VP Product/Monetization).
- Keep quotes short (1–2 sentences) and attribute the source.
- Tone: analytical, neutral, executive-ready.

DELIVERABLE STRUCTURE:

## 1) Company Overview & Financials
- Revenue trajectory & profitability signals
- Strategic initiatives (growth levers, AI, expansion, cost optimization)
- Stated risks/gaps, esp. around monetization, data, finance transformation

## 2) Website & Product Analysis
- Product lines & ICPs; how pricing/packaging is described
- Any explicit "consumption/usage/metering" language

## 3) Recent News & Press
- New launches, geo expansions, partnerships, funding
- 3–5 exec quotes that reveal strategy or pain (cite source & date)

## 4) Industry Context
- Market trends affecting monetization (AI workloads, cloud cost/FinOps)
- Competitor moves in billing/packaging

## 5) Tech Stack (Inferred)
- Known or inferred systems touching monetization, data, and finance
- CRM, CPQ, Billing, Tax, RevRec, ERP, Payment systems

## 6) Pricing & Packaging
- Primary model: Subscription / Usage / Hybrid
- Monetization objects: Seats, MAUs, API calls, compute hrs, storage, etc.
- Regional/segment variance if known

## 7) Key Stakeholders to Target
- Relevant leadership roles (CFO, CPO, VP Eng/Platform, Monetization)
- Any recent org changes

## 8) POV & Hypothesis (5-10 bullets)
Each bullet pairs an Insight with a POV:
- Insight: [Concrete observation]
- POV: [How we can help]

## 9) Elevator Pitch (≤120 words)
30-second summary for CFO/CPO/VP Eng tying strategy, pain, and outcomes.

## 10) Outreach Snippets
1. CFO/COO (outcomes: revenue recognition, close speed, auditability)
2. VP Eng/Platform (outcomes: low-latency metering, reliability, scale)
3. VP Product/Monetization (outcomes: pricing experimentation, packaging control)`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { accountId, accountName, website, industry } = await req.json();

    if (!accountId || !accountName) {
      return new Response(
        JSON.stringify({ success: false, error: 'Account ID and name are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const perplexityApiKey = Deno.env.get('PERPLEXITY_API_KEY');
    if (!perplexityApiKey) {
      console.error('PERPLEXITY_API_KEY not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Perplexity API not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Starting deep research for account: ${accountName}`);

    const userPrompt = `Research the following company and provide a comprehensive analysis:

Target Company: ${accountName}
Website: ${website || 'Unknown'}
Industry: ${industry || 'Unknown'}

Use all publicly available sources including:
- Financial reports (10-K, 10-Q, investor presentations, earnings calls)
- Company website, pricing pages, documentation
- Press releases, news articles, podcasts
- LinkedIn company page and executive profiles
- Job postings (Finance, Engineering, Product roles)
- Analyst reports, G2, Crunchbase

Provide the complete analysis following the deliverable structure.`;

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${perplexityApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [
          { role: 'system', content: MASTER_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        search_recency_filter: 'month',
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Perplexity API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ success: false, error: `Perplexity API error: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();
    const researchContent = data.choices?.[0]?.message?.content;
    const citations = data.citations || [];

    if (!researchContent) {
      console.error('No content in Perplexity response');
      return new Response(
        JSON.stringify({ success: false, error: 'No research content generated' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Append citations if available
    let fullContent = researchContent;
    if (citations.length > 0) {
      fullContent += '\n\n## Sources\n';
      citations.forEach((url: string, index: number) => {
        fullContent += `${index + 1}. ${url}\n`;
      });
    }

    // Save to database
    const { data: savedResearch, error: saveError } = await supabase
      .from('account_research')
      .insert({
        account_id: accountId,
        research_type: 'deep_research',
        content: fullContent,
        status: 'completed',
      })
      .select()
      .single();

    if (saveError) {
      console.error('Error saving research:', saveError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to save research' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Research completed and saved for account: ${accountName}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: savedResearch,
        citations 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in account-research function:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
