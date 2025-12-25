import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Globe, Loader2, RefreshCw, ExternalLink, Server, CreditCard, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";

interface WebsiteEnrichmentData {
  scraped_at?: string;
  homepage_content?: string;
  pricing_content?: string;
  pricing_page_url?: string;
  about_page_url?: string;
  site_pages?: string[];
  tech_stack_indicators?: string[];
  pricing_analysis?: {
    model: string;
    indicators: string[];
    tiers: string[];
  };
  // Legacy fields from original clay_data
  original_row?: Record<string, unknown>;
  gtm_summary?: string;
  investors?: string;
  free_trial?: string;
}

interface WebsiteEnrichmentSectionProps {
  accountId: string;
  website?: string | null;
  clayData: WebsiteEnrichmentData | null;
  clayLastSync?: string | null;
}

export function WebsiteEnrichmentSection({ 
  accountId, 
  website, 
  clayData, 
  clayLastSync 
}: WebsiteEnrichmentSectionProps) {
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(true);

  const scrapeMutation = useMutation({
    mutationFn: async () => {
      if (!website) throw new Error('No website URL provided');
      
      const { data, error } = await supabase.functions.invoke('scrape-website', {
        body: { accountId, website },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Scrape failed');
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["account", accountId] });
      toast({ 
        title: "Website scraped", 
        description: `Found ${data.data.pagesFound} pages. Tech stack and pricing analysis complete.` 
      });
    },
    onError: (error) => {
      console.error('Scrape error:', error);
      toast({ 
        title: "Scrape failed", 
        description: error instanceof Error ? error.message : "Failed to scrape website",
        variant: "destructive" 
      });
    },
  });

  const hasEnrichmentData = clayData?.scraped_at || clayData?.tech_stack_indicators;
  const techStack = clayData?.tech_stack_indicators || [];
  const pricingAnalysis = clayData?.pricing_analysis;

  if (!website) {
    return null;
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>Website Intelligence</CardTitle>
              <CardDescription>
                {clayLastSync 
                  ? `Last scraped ${format(new Date(clayLastSync), "MMM d, yyyy 'at' h:mm a")}`
                  : "Scrape website for tech stack & pricing insights"
                }
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasEnrichmentData && (
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            )}
            <Button 
              size="sm" 
              onClick={() => scrapeMutation.mutate()}
              disabled={scrapeMutation.isPending}
            >
              {scrapeMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Scraping...
                </>
              ) : hasEnrichmentData ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </>
              ) : (
                <>
                  <Globe className="h-4 w-4 mr-2" />
                  Scrape Website
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent>
          {hasEnrichmentData ? (
            <div className="space-y-6">
              {/* Tech Stack */}
              {techStack.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Server className="h-4 w-4 text-muted-foreground" />
                    <h4 className="text-sm font-medium">Tech Stack Indicators</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {techStack.map((tech, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {tech}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Pricing Analysis */}
              {pricingAnalysis && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    <h4 className="text-sm font-medium">Pricing Analysis</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Model:</span>
                      <Badge variant="outline">{pricingAnalysis.model}</Badge>
                    </div>
                    
                    {pricingAnalysis.indicators.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground">Indicators:</span>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {pricingAnalysis.indicators.map((indicator, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {indicator}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {pricingAnalysis.tiers.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground">Detected Tiers:</span>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {pricingAnalysis.tiers.map((tier, idx) => (
                            <Badge key={idx} className="text-xs bg-primary/10 text-primary border-primary/20">
                              {tier}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Key Pages */}
              <div className="flex flex-wrap gap-3">
                {clayData?.pricing_page_url && (
                  <a 
                    href={clayData.pricing_page_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Pricing Page
                  </a>
                )}
                {clayData?.about_page_url && (
                  <a 
                    href={clayData.about_page_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    About Page
                  </a>
                )}
              </div>

              {/* Page count */}
              {clayData?.site_pages && clayData.site_pages.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {clayData.site_pages.length} pages discovered on website
                </p>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Globe className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground mb-2">No website data yet</p>
              <p className="text-sm text-muted-foreground/70 max-w-md">
                Click "Scrape Website" to analyze {website} for tech stack indicators, pricing model, and key pages.
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
