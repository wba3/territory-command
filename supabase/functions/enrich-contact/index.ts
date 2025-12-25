import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { contactId, linkedinUrl } = await req.json();
    
    if (!contactId || !linkedinUrl) {
      return new Response(
        JSON.stringify({ error: "contactId and linkedinUrl are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const firecrawlApiKey = Deno.env.get("FIRECRAWL_API_KEY");
    if (!firecrawlApiKey) {
      console.error("FIRECRAWL_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Enrichment service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Enriching contact ${contactId} from LinkedIn: ${linkedinUrl}`);

    // Scrape the LinkedIn profile using Firecrawl
    const scrapeResponse = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${firecrawlApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: linkedinUrl,
        formats: ["markdown"],
      }),
    });

    if (!scrapeResponse.ok) {
      const errorText = await scrapeResponse.text();
      console.error("Firecrawl error:", scrapeResponse.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to fetch LinkedIn profile", details: errorText }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const scrapeData = await scrapeResponse.json();
    console.log("Scrape successful, parsing profile data");

    // Extract profile information from the scraped markdown
    const markdown = scrapeData.data?.markdown || "";
    const enrichedData = parseLinkedInProfile(markdown, linkedinUrl);

    console.log("Parsed profile data:", JSON.stringify(enrichedData));

    // Update the contact in the database
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Only update fields that are empty in the contact
    const { data: existingContact, error: fetchError } = await supabase
      .from("contacts")
      .select("*")
      .eq("id", contactId)
      .single();

    if (fetchError) {
      console.error("Error fetching contact:", fetchError);
      return new Response(
        JSON.stringify({ error: "Contact not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build update object - only update fields that are missing
    const updates: Record<string, string | null> = {};
    
    if (!existingContact.title && enrichedData.title) {
      updates.title = enrichedData.title;
    }
    if (!existingContact.department && enrichedData.department) {
      updates.department = enrichedData.department;
    }
    if (!existingContact.first_name && enrichedData.firstName) {
      updates.first_name = enrichedData.firstName;
    }
    if (!existingContact.last_name && enrichedData.lastName) {
      updates.last_name = enrichedData.lastName;
    }
    if (!existingContact.seniority_level && enrichedData.seniorityLevel) {
      updates.seniority_level = enrichedData.seniorityLevel;
    }

    // Add a note about the enrichment
    const enrichmentNote = `[Enriched from LinkedIn on ${new Date().toLocaleDateString()}] ${enrichedData.summary || ""}`;
    if (existingContact.engagement_notes) {
      updates.engagement_notes = `${existingContact.engagement_notes}\n\n${enrichmentNote}`;
    } else {
      updates.engagement_notes = enrichmentNote;
    }

    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase
        .from("contacts")
        .update(updates)
        .eq("id", contactId);

      if (updateError) {
        console.error("Error updating contact:", updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update contact" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        enrichedFields: Object.keys(updates),
        data: enrichedData 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error in enrich-contact:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function parseLinkedInProfile(markdown: string, url: string): {
  firstName: string | null;
  lastName: string | null;
  title: string | null;
  department: string | null;
  seniorityLevel: string | null;
  summary: string | null;
} {
  const result = {
    firstName: null as string | null,
    lastName: null as string | null,
    title: null as string | null,
    department: null as string | null,
    seniorityLevel: null as string | null,
    summary: null as string | null,
  };

  // Try to extract name from the profile
  // LinkedIn profiles often have the name as a heading
  const nameMatch = markdown.match(/^#\s*([^\n]+)/m) || 
                    markdown.match(/^##\s*([^\n]+)/m) ||
                    markdown.match(/\*\*([A-Z][a-z]+\s+[A-Z][a-z]+)\*\*/);
  
  if (nameMatch) {
    const fullName = nameMatch[1].trim();
    const nameParts = fullName.split(/\s+/);
    if (nameParts.length >= 2) {
      result.firstName = nameParts[0];
      result.lastName = nameParts.slice(1).join(" ");
    }
  }

  // Extract title - look for common patterns
  const titlePatterns = [
    /(?:^|\n)([A-Z][^|\n]*(?:Director|Manager|VP|President|CEO|CTO|CFO|CMO|COO|Engineer|Developer|Designer|Lead|Head|Chief|Officer|Analyst|Consultant|Specialist|Coordinator|Executive)[^|\n]*)/mi,
    /(?:title|position|role)[\s:]+([^\n|]+)/i,
    /^##?\s*(?:About|Experience)\s*\n+([^\n]+)/mi,
  ];
  
  for (const pattern of titlePatterns) {
    const match = markdown.match(pattern);
    if (match && match[1]) {
      const title = match[1].trim().replace(/\*\*/g, "").slice(0, 100);
      if (title.length > 3 && title.length < 100) {
        result.title = title;
        break;
      }
    }
  }

  // Detect seniority level from title
  if (result.title) {
    const titleLower = result.title.toLowerCase();
    if (titleLower.includes("ceo") || titleLower.includes("cto") || titleLower.includes("cfo") || 
        titleLower.includes("cmo") || titleLower.includes("coo") || titleLower.includes("chief") ||
        titleLower.includes("founder") || titleLower.includes("president")) {
      result.seniorityLevel = "c_level";
    } else if (titleLower.includes("vp") || titleLower.includes("vice president")) {
      result.seniorityLevel = "vp";
    } else if (titleLower.includes("director")) {
      result.seniorityLevel = "director";
    } else if (titleLower.includes("manager") || titleLower.includes("lead") || titleLower.includes("head of")) {
      result.seniorityLevel = "manager";
    } else {
      result.seniorityLevel = "individual_contributor";
    }
  }

  // Try to detect department from title or content
  const deptPatterns = [
    /(?:engineering|development|software|tech|it|technology)/i,
    /(?:sales|business development|revenue)/i,
    /(?:marketing|brand|growth|demand gen)/i,
    /(?:product|ux|design)/i,
    /(?:finance|accounting|fp&a)/i,
    /(?:hr|human resources|people|talent)/i,
    /(?:operations|ops)/i,
    /(?:legal|compliance)/i,
    /(?:customer success|cs|support)/i,
  ];

  const deptLabels = [
    "Engineering", "Sales", "Marketing", "Product", 
    "Finance", "Human Resources", "Operations", "Legal", "Customer Success"
  ];

  const searchText = (result.title || "") + " " + markdown.slice(0, 2000);
  for (let i = 0; i < deptPatterns.length; i++) {
    if (deptPatterns[i].test(searchText)) {
      result.department = deptLabels[i];
      break;
    }
  }

  // Extract a summary - first paragraph after about section or first substantive text
  const summaryMatch = markdown.match(/(?:about|summary)\s*\n+([^\n]{50,300})/i) ||
                       markdown.match(/\n\n([A-Z][^\n]{50,300})/);
  if (summaryMatch) {
    result.summary = summaryMatch[1].trim().slice(0, 200);
  }

  return result;
}
