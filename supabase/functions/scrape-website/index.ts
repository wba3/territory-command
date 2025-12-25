import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { accountId, website } = await req.json();

    if (!accountId || !website) {
      return new Response(
        JSON.stringify({ success: false, error: 'Account ID and website are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const firecrawlApiKey = Deno.env.get('FIRECRAWL_API_KEY');
    if (!firecrawlApiKey) {
      console.error('FIRECRAWL_API_KEY not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'Firecrawl API not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Format URL
    let formattedUrl = website.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = `https://${formattedUrl}`;
    }

    console.log(`Starting website scrape for: ${formattedUrl}`);

    // Step 1: Map the website to find key pages
    const mapResponse = await fetch('https://api.firecrawl.dev/v1/map', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firecrawlApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: formattedUrl,
        search: 'pricing about product',
        limit: 20,
      }),
    });

    if (!mapResponse.ok) {
      const errorText = await mapResponse.text();
      console.error('Firecrawl map error:', mapResponse.status, errorText);
      return new Response(
        JSON.stringify({ success: false, error: `Failed to map website: ${mapResponse.status}` }),
        { status: mapResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const mapData = await mapResponse.json();
    const siteLinks = mapData.links || [];
    console.log(`Found ${siteLinks.length} pages on ${formattedUrl}`);

    // Identify key pages to scrape
    const pricingPage = siteLinks.find((url: string) => 
      url.toLowerCase().includes('pricing') || url.toLowerCase().includes('plans')
    );
    const aboutPage = siteLinks.find((url: string) => 
      url.toLowerCase().includes('about') || url.toLowerCase().includes('company')
    );

    // Step 2: Scrape homepage with branding extraction
    console.log('Scraping homepage...');
    const homepageResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${firecrawlApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: formattedUrl,
        formats: ['markdown', 'links'],
        onlyMainContent: true,
      }),
    });

    let homepageData: any = {};
    if (homepageResponse.ok) {
      homepageData = await homepageResponse.json();
    }

    // Step 3: Scrape pricing page if found
    let pricingData: any = {};
    if (pricingPage) {
      console.log(`Scraping pricing page: ${pricingPage}`);
      const pricingResponse = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${firecrawlApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: pricingPage,
          formats: ['markdown'],
          onlyMainContent: true,
        }),
      });
      if (pricingResponse.ok) {
        pricingData = await pricingResponse.json();
      }
    }

    // Step 4: Analyze tech stack from links and content
    const allLinks = homepageData.data?.links || [];
    const techStackIndicators = analyzeTechStack(allLinks, homepageData.data?.markdown || '');
    
    // Step 5: Extract pricing model indicators
    const pricingAnalysis = analyzePricing(pricingData.data?.markdown || '', homepageData.data?.markdown || '');

    // Step 6: Build enrichment data
    const enrichmentData = {
      scraped_at: new Date().toISOString(),
      homepage_content: homepageData.data?.markdown?.substring(0, 5000) || null,
      pricing_content: pricingData.data?.markdown?.substring(0, 5000) || null,
      pricing_page_url: pricingPage || null,
      about_page_url: aboutPage || null,
      site_pages: siteLinks.slice(0, 50),
      tech_stack_indicators: techStackIndicators,
      pricing_analysis: pricingAnalysis,
    };

    // Step 7: Update account with enrichment data
    const { error: updateError } = await supabase
      .from('accounts')
      .update({
        clay_data: enrichmentData,
        clay_last_sync: new Date().toISOString(),
      })
      .eq('id', accountId);

    if (updateError) {
      console.error('Error updating account:', updateError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to save enrichment data' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Website scrape completed for: ${formattedUrl}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: {
          pagesFound: siteLinks.length,
          pricingPageFound: !!pricingPage,
          techStackIndicators,
          pricingAnalysis,
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in scrape-website function:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function analyzeTechStack(links: string[], content: string): string[] {
  const indicators: string[] = [];
  const contentLower = content.toLowerCase();
  const linksStr = links.join(' ').toLowerCase();
  
  // Analytics & Marketing
  if (linksStr.includes('google-analytics') || contentLower.includes('gtag')) indicators.push('Google Analytics');
  if (linksStr.includes('segment.com') || linksStr.includes('segment.io')) indicators.push('Segment');
  if (linksStr.includes('mixpanel')) indicators.push('Mixpanel');
  if (linksStr.includes('amplitude')) indicators.push('Amplitude');
  if (linksStr.includes('heap')) indicators.push('Heap');
  if (linksStr.includes('hotjar')) indicators.push('Hotjar');
  if (linksStr.includes('hubspot')) indicators.push('HubSpot');
  if (linksStr.includes('intercom')) indicators.push('Intercom');
  if (linksStr.includes('drift')) indicators.push('Drift');
  if (linksStr.includes('zendesk')) indicators.push('Zendesk');
  
  // Payments & Billing
  if (linksStr.includes('stripe') || contentLower.includes('stripe')) indicators.push('Stripe');
  if (linksStr.includes('chargebee')) indicators.push('Chargebee');
  if (linksStr.includes('zuora')) indicators.push('Zuora');
  if (linksStr.includes('recurly')) indicators.push('Recurly');
  if (linksStr.includes('paddle')) indicators.push('Paddle');
  if (linksStr.includes('braintree')) indicators.push('Braintree');
  
  // Cloud & Infrastructure
  if (linksStr.includes('aws.amazon') || contentLower.includes('amazon web services')) indicators.push('AWS');
  if (linksStr.includes('cloud.google') || contentLower.includes('google cloud')) indicators.push('Google Cloud');
  if (linksStr.includes('azure.microsoft') || contentLower.includes('microsoft azure')) indicators.push('Azure');
  if (linksStr.includes('cloudflare')) indicators.push('Cloudflare');
  if (linksStr.includes('vercel')) indicators.push('Vercel');
  if (linksStr.includes('netlify')) indicators.push('Netlify');
  
  // Data & Analytics Platforms
  if (contentLower.includes('snowflake')) indicators.push('Snowflake');
  if (contentLower.includes('databricks')) indicators.push('Databricks');
  if (contentLower.includes('bigquery')) indicators.push('BigQuery');
  if (contentLower.includes('redshift')) indicators.push('Redshift');
  
  // CRM & Sales
  if (linksStr.includes('salesforce') || contentLower.includes('salesforce')) indicators.push('Salesforce');
  
  // Auth
  if (linksStr.includes('auth0')) indicators.push('Auth0');
  if (linksStr.includes('okta')) indicators.push('Okta');
  
  return [...new Set(indicators)];
}

function analyzePricing(pricingContent: string, homepageContent: string): {
  model: string;
  indicators: string[];
  tiers: string[];
} {
  const content = (pricingContent + ' ' + homepageContent).toLowerCase();
  const indicators: string[] = [];
  const tiers: string[] = [];
  let model = 'Unknown';
  
  // Pricing model detection
  if (content.includes('per user') || content.includes('per seat') || content.includes('/user')) {
    indicators.push('Per-seat pricing');
    model = 'Seat-based';
  }
  if (content.includes('usage-based') || content.includes('pay as you go') || content.includes('consumption')) {
    indicators.push('Usage-based pricing');
    model = 'Usage-based';
  }
  if (content.includes('per api call') || content.includes('api requests') || content.includes('per request')) {
    indicators.push('API call pricing');
    model = 'Usage-based';
  }
  if (content.includes('credits') || content.includes('credit-based')) {
    indicators.push('Credit-based');
    model = 'Credits';
  }
  if (content.includes('flat rate') || content.includes('flat fee')) {
    indicators.push('Flat-rate');
    model = 'Subscription';
  }
  if (content.includes('subscription') || content.includes('monthly') || content.includes('annually')) {
    indicators.push('Subscription');
    if (model === 'Unknown') model = 'Subscription';
  }
  if (content.includes('enterprise') && content.includes('contact')) {
    indicators.push('Enterprise tier (contact sales)');
  }
  if (content.includes('free tier') || content.includes('free plan') || content.includes('free forever')) {
    indicators.push('Free tier available');
  }
  if (content.includes('free trial') || content.includes('try free') || content.includes('14-day') || content.includes('30-day')) {
    indicators.push('Free trial');
  }
  
  // Tier detection
  const tierPatterns = [
    /\b(free|starter|basic|hobby)\b/gi,
    /\b(pro|professional|growth|plus)\b/gi,
    /\b(team|business|scale)\b/gi,
    /\b(enterprise|custom)\b/gi,
  ];
  
  tierPatterns.forEach(pattern => {
    const matches = content.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const normalized = match.charAt(0).toUpperCase() + match.slice(1).toLowerCase();
        if (!tiers.includes(normalized)) tiers.push(normalized);
      });
    }
  });
  
  // Check for hybrid model
  if (indicators.includes('Subscription') && (indicators.includes('Usage-based pricing') || indicators.includes('API call pricing'))) {
    model = 'Hybrid';
  }
  
  return {
    model,
    indicators: [...new Set(indicators)],
    tiers: tiers.slice(0, 5),
  };
}
