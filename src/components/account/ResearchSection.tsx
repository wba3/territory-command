import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Brain, Loader2, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";

interface Research {
  id: string;
  account_id: string;
  research_type: string;
  content: string;
  status: string;
  created_at: string;
}

interface ResearchSectionProps {
  accountId: string;
  accountName: string;
  website?: string | null;
  industry?: string | null;
}

export function ResearchSection({ accountId, accountName, website, industry }: ResearchSectionProps) {
  const queryClient = useQueryClient();
  const [isExpanded, setIsExpanded] = useState(true);

  const { data: research, isLoading } = useQuery({
    queryKey: ["account-research", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_research")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as Research | null;
    },
    enabled: !!accountId,
  });

  const runResearchMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('account-research', {
        body: { 
          accountId, 
          accountName, 
          website, 
          industry 
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || 'Research failed');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-research", accountId] });
      toast({ title: "Research completed", description: "Deep account research has been generated." });
    },
    onError: (error) => {
      console.error('Research error:', error);
      toast({ 
        title: "Research failed", 
        description: error instanceof Error ? error.message : "Failed to generate research",
        variant: "destructive" 
      });
    },
  });

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Brain className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>AI Deep Research</CardTitle>
              <CardDescription>
                {research 
                  ? `Last updated ${format(new Date(research.created_at), "MMM d, yyyy 'at' h:mm a")}`
                  : "Run AI-powered account research"
                }
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {research && (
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
              onClick={() => runResearchMutation.mutate()}
              disabled={runResearchMutation.isPending}
            >
              {runResearchMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Researching...
                </>
              ) : research ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Research
                </>
              ) : (
                <>
                  <Brain className="h-4 w-4 mr-2" />
                  Run Deep Research
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-20">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : research ? (
            <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:text-foreground prose-p:text-muted-foreground prose-li:text-muted-foreground prose-strong:text-foreground">
              <ReactMarkdown>{research.content}</ReactMarkdown>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Brain className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground mb-2">No research generated yet</p>
              <p className="text-sm text-muted-foreground/70 max-w-md">
                Click "Run Deep Research" to generate comprehensive account intelligence including financials, tech stack, pricing analysis, and strategic POV.
              </p>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
