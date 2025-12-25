import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Monitor {
  id: string;
  account_id: string;
  monitor_type: string;
  target_url: string;
  keyword_filters: string[];
}

interface CrawlResult {
  title: string;
  content: string;
  url: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");

    if (!firecrawlKey) {
      console.error("FIRECRAWL_API_KEY not configured");
      return new Response(
        JSON.stringify({ success: false, error: "Firecrawl not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Parse request body for optional filters
    let frequency = "daily";
    let monitorId: string | null = null;
    
    try {
      const body = await req.json();
      frequency = body.frequency || "daily";
      monitorId = body.monitorId || null;
    } catch {
      // No body, use defaults
    }

    // Fetch active monitors
    let query = supabase
      .from("firecrawl_monitors")
      .select("*")
      .eq("is_active", true);
    
    if (monitorId) {
      query = query.eq("id", monitorId);
    } else {
      query = query.eq("crawl_frequency", frequency);
    }

    const { data: monitors, error: monitorError } = await query;

    if (monitorError) {
      console.error("Error fetching monitors:", monitorError);
      throw monitorError;
    }

    console.log(`Processing ${monitors?.length || 0} monitors`);

    const results: { monitorId: string; success: boolean; itemsFound: number; error?: string }[] = [];

    for (const monitor of monitors || []) {
      try {
        console.log(`Crawling ${monitor.monitor_type} for account ${monitor.account_id}: ${monitor.target_url}`);

        // Call Firecrawl API
        const crawlResponse = await fetch("https://api.firecrawl.dev/v1/scrape", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${firecrawlKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: monitor.target_url,
            formats: ["markdown"],
            onlyMainContent: true,
          }),
        });

        if (!crawlResponse.ok) {
          const errorText = await crawlResponse.text();
          console.error(`Firecrawl error for ${monitor.id}:`, errorText);
          
          // Update monitor status
          await supabase
            .from("firecrawl_monitors")
            .update({
              last_crawl_at: new Date().toISOString(),
              last_crawl_status: "error",
              last_crawl_error: `HTTP ${crawlResponse.status}: ${errorText.slice(0, 200)}`,
            })
            .eq("id", monitor.id);

          results.push({ monitorId: monitor.id, success: false, itemsFound: 0, error: errorText });
          continue;
        }

        const crawlData = await crawlResponse.json();
        const markdown = crawlData.data?.markdown || crawlData.markdown || "";
        const title = crawlData.data?.metadata?.title || crawlData.metadata?.title || monitor.target_url;

        // Check if content matches keyword filters
        let isRelevant = true;
        if (monitor.keyword_filters && monitor.keyword_filters.length > 0) {
          const lowerContent = markdown.toLowerCase();
          isRelevant = monitor.keyword_filters.some((kw: string) => 
            lowerContent.includes(kw.toLowerCase())
          );
        }

        if (isRelevant && markdown.length > 100) {
          // Map monitor_type to research_type
          const researchTypeMap: Record<string, string> = {
            news: "news",
            careers: "job_posting",
            blog: "blog_post",
            pricing_page: "pricing_change",
            press_releases: "press_release",
          };

          // Save to research table
          const { error: insertError } = await supabase.from("research").insert({
            account_id: monitor.account_id,
            title: title,
            content: markdown.slice(0, 10000), // Limit content size
            research_type: researchTypeMap[monitor.monitor_type] || "firecrawl_scrape",
            source_url: monitor.target_url,
            source_date: new Date().toISOString().split("T")[0],
            tags: monitor.keyword_filters || [],
          });

          if (insertError) {
            console.error("Error saving research:", insertError);
          }
        }

        // Update monitor status
        await supabase
          .from("firecrawl_monitors")
          .update({
            last_crawl_at: new Date().toISOString(),
            last_crawl_status: "success",
            last_crawl_error: null,
          })
          .eq("id", monitor.id);

        results.push({ monitorId: monitor.id, success: true, itemsFound: isRelevant ? 1 : 0 });

      } catch (err) {
        console.error(`Error processing monitor ${monitor.id}:`, err);
        results.push({ 
          monitorId: monitor.id, 
          success: false, 
          itemsFound: 0, 
          error: err instanceof Error ? err.message : "Unknown error" 
        });
      }
    }

    console.log("Monitor processing complete:", results);

    return new Response(
      JSON.stringify({ 
        success: true, 
        processed: results.length,
        results 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in process-monitors:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
