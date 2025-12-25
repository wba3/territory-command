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

    const perplexityApiKey = Deno.env.get("PERPLEXITY_API_KEY");
    if (!perplexityApiKey) {
      console.error("PERPLEXITY_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Enrichment service not configured. Please connect Perplexity in Settings." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the existing contact to use their name in the search
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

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

    // Extract LinkedIn username from URL
    const linkedinUsername = linkedinUrl.replace(/\/$/, "").split("/").pop() || "";
    
    // Build a search query using available information
    const contactName = [existingContact.first_name, existingContact.last_name].filter(Boolean).join(" ");
    const searchQuery = contactName 
      ? `${contactName} LinkedIn profile ${linkedinUsername} professional background job title company`
      : `LinkedIn ${linkedinUsername} professional background job title company`;

    console.log(`Enriching contact ${contactId} using Perplexity search: ${searchQuery}`);

    // Use Perplexity to search for profile information
    const perplexityResponse = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${perplexityApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-sonar-small-128k-online",
        messages: [
          {
            role: "system",
            content: `You are a professional profile researcher. Extract structured information about a person from their LinkedIn profile. Return ONLY a JSON object with these fields (use null for unknown values):
{
  "firstName": "string or null",
  "lastName": "string or null", 
  "title": "current job title string or null",
  "company": "current company name or null",
  "department": "one of: Engineering, Sales, Marketing, Product, Finance, Human Resources, Operations, Legal, Customer Success, Strategy, C-Suite, or null",
  "seniorityLevel": "one of: c_level, vp, director, manager, individual_contributor, or null",
  "summary": "brief 1-2 sentence professional summary or null"
}
Do not include any explanation, just the JSON.`
          },
          {
            role: "user",
            content: `Find professional information about the person with LinkedIn URL: ${linkedinUrl}. Their name might be: ${contactName || linkedinUsername}`
          }
        ],
        max_tokens: 500,
        temperature: 0.1,
      }),
    });

    if (!perplexityResponse.ok) {
      const errorText = await perplexityResponse.text();
      console.error("Perplexity error:", perplexityResponse.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to search for profile", details: errorText }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const perplexityData = await perplexityResponse.json();
    console.log("Perplexity response received");

    const responseContent = perplexityData.choices?.[0]?.message?.content || "";
    
    // Parse the JSON response from Perplexity
    let enrichedData = {
      firstName: null as string | null,
      lastName: null as string | null,
      title: null as string | null,
      department: null as string | null,
      seniorityLevel: null as string | null,
      summary: null as string | null,
    };

    try {
      // Extract JSON from the response (handle markdown code blocks)
      const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        enrichedData = {
          firstName: parsed.firstName || null,
          lastName: parsed.lastName || null,
          title: parsed.title || null,
          department: parsed.department || null,
          seniorityLevel: parsed.seniorityLevel || null,
          summary: parsed.summary || null,
        };
      }
    } catch (parseError) {
      console.error("Error parsing Perplexity response:", parseError);
      console.log("Raw response:", responseContent);
    }

    console.log("Parsed profile data:", JSON.stringify(enrichedData));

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
