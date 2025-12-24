import { supabase } from "@/integrations/supabase/client";

interface ClayRow {
  "re:Invent": string;
  "Company": string;
  "Enrich Company": string;
  "Pricing Model Pricing Model": string;
  "Total Funding Amount Range Usd": string;
  "Locality": string;
  "Description": string;
  "Website Tech Stack": string;
  "Use AI": string;
  "Pricing Model": string;
  "Pricing Model Description": string;
  "Finance/Operations Jobs": string;
  "Quote about pricing": string;
  "4-Sentence GTM Summary": string;
  "Senior Leader LinkedIn URL (2)": string;
  "Email to Verify": string;
  "Validate Email": string;
  "Company Investors": string;
  "Monetization-Focused Job": string;
  "Enterprise Systems Detected": string;
  "Payment/Billing": string;
  "Data Warehouse": string;
  "ERP": string;
  "CRM": string;
  "Top Business Strategies": string;
  "Formula (2)": string;
  "Executive Commentary": string;
  "Strategic Account Research": string;
  "Strategic Account Research Response": string;
  "Free Trial Availability": string;
  "Free Trial Availability Trial Status": string;
}

function parseFundingRange(range: string): number | null {
  if (!range) return null;
  
  // Parse ranges like "$25M - $50M", "$1M - $5M", etc.
  const match = range.match(/\$(\d+(?:\.\d+)?)(M|B)/i);
  if (match) {
    const value = parseFloat(match[1]);
    const multiplier = match[2].toUpperCase() === 'B' ? 1_000_000_000 : 1_000_000;
    return Math.round(value * multiplier);
  }
  return null;
}

function parseStrategies(strategies: string): string[] {
  if (!strategies) return [];
  // Split by comma and clean up
  return strategies.split(',').map(s => s.trim()).filter(Boolean);
}

function normalizePricingModel(model: string): string {
  if (!model) return 'unknown';
  const lower = model.toLowerCase().trim();
  if (lower.includes('usage')) return 'usage_based';
  if (lower.includes('seat')) return 'seat_based';
  if (lower.includes('hybrid')) return 'hybrid';
  if (lower.includes('freemium')) return 'freemium';
  if (lower.includes('flat')) return 'flat_rate';
  return lower.replace(/\s+/g, '_');
}

// Parse entire CSV handling multi-line quoted fields
function parseCSV(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  
  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++; // Skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\n' || (char === '\r' && nextChar === '\n')) && !inQuotes) {
      if (char === '\r') i++; // Skip \r in \r\n
      currentRow.push(currentField);
      if (currentRow.length > 1 || currentRow[0] !== '') {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else if (char !== '\r') {
      currentField += char;
    }
  }
  
  // Don't forget last field/row
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }
  
  return rows;
}

export async function seedAccountsFromCSV(csvText: string): Promise<{ success: number; errors: string[] }> {
  const rows = parseCSV(csvText);
  const headers = rows[0];
  
  const results = { success: 0, errors: [] as string[] };
  
  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];
    if (values.length < 3) continue; // Skip invalid rows
    
    try {
      const row: Record<string, string> = {};
      headers.forEach((header, idx) => {
        row[header] = values[idx] || '';
      });
      
      const companyName = row["Enrich Company"]?.trim();
      if (!companyName) continue;
      
      // Build the clay_data object with all original fields
      const clayData = {
        original_row: row,
        reinvent_flag: row["re:Invent"],
        tech_stack: row["Website Tech Stack"],
        use_ai: row["Use AI"],
        pricing_description: row["Pricing Model Description"],
        finance_ops_jobs: row["Finance/Operations Jobs"],
        pricing_quote: row["Quote about pricing"],
        gtm_summary: row["4-Sentence GTM Summary"],
        executive_linkedin_urls: row["Senior Leader LinkedIn URL (2)"],
        email_to_verify: row["Email to Verify"],
        validate_email: row["Validate Email"],
        investors: row["Company Investors"],
        monetization_job: row["Monetization-Focused Job"],
        enterprise_systems: {
          detected: row["Enterprise Systems Detected"],
          payment_billing: row["Payment/Billing"],
          data_warehouse: row["Data Warehouse"],
          erp: row["ERP"],
          crm: row["CRM"],
        },
        executive_commentary: row["Executive Commentary"],
        strategic_research: row["Strategic Account Research"],
        strategic_research_response: row["Strategic Account Research Response"],
        free_trial: row["Free Trial Availability"],
        free_trial_status: row["Free Trial Availability Trial Status"],
      };
      
      const account = {
        name: companyName,
        website: row["Company"]?.trim() || null,
        industry: null, // Will be enriched later
        pricing_model: normalizePricingModel(row["Pricing Model"] || row["Pricing Model Pricing Model"]),
        annual_revenue: parseFundingRange(row["Total Funding Amount Range Usd"]),
        hypothesis: row["Description"]?.trim() || null,
        value_drivers: parseStrategies(row["Top Business Strategies"]),
        stage: 'prospect',
        priority: row["re:Invent"] === 'BIG' ? 'high' : 'medium',
        health: 50,
        clay_data: clayData,
        clay_last_sync: new Date().toISOString(),
      };
      
      const { error } = await supabase.from('accounts').insert(account);
      
      if (error) {
        results.errors.push(`${companyName}: ${error.message}`);
      } else {
        results.success++;
      }
    } catch (err) {
      results.errors.push(`Line ${i}: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }
  
  return results;
}

// Parse a CSV line handling quoted fields with commas
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // Skip next quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current.trim());
  return result;
}

export async function runSeed(): Promise<void> {
  console.log('Fetching CSV...');
  const response = await fetch('/data/clay-accounts.csv');
  const csvText = await response.text();
  
  console.log('Seeding accounts...');
  const results = await seedAccountsFromCSV(csvText);
  
  console.log(`✅ Seeded ${results.success} accounts`);
  if (results.errors.length > 0) {
    console.log(`⚠️ ${results.errors.length} errors:`);
    results.errors.forEach(e => console.log(`  - ${e}`));
  }
}
