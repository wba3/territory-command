import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  Radar, 
  Plus, 
  Trash2, 
  Play, 
  Loader2, 
  ExternalLink,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

interface Monitor {
  id: string;
  account_id: string;
  monitor_type: string;
  target_url: string;
  crawl_frequency: string;
  is_active: boolean;
  last_crawl_at: string | null;
  last_crawl_status: string | null;
  last_crawl_error: string | null;
  keyword_filters: string[];
  created_at: string;
}

interface SignalMonitorsSectionProps {
  accountId: string;
  website: string | null;
}

const monitorTypeLabels: Record<string, string> = {
  news: "News & Press",
  careers: "Careers Page",
  blog: "Company Blog",
  pricing_page: "Pricing Page",
  press_releases: "Press Releases",
};

const frequencyLabels: Record<string, string> = {
  hourly: "Every Hour",
  daily: "Daily",
  weekly: "Weekly",
};

export const SignalMonitorsSection = ({ accountId, website }: SignalMonitorsSectionProps) => {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    monitor_type: "news",
    target_url: "",
    crawl_frequency: "daily",
    keyword_filters: "",
  });

  // Fetch monitors for this account
  const { data: monitors = [], isLoading } = useQuery({
    queryKey: ["monitors", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("firecrawl_monitors")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Monitor[];
    },
  });

  // Create monitor
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase.from("firecrawl_monitors").insert([{
        account_id: accountId,
        monitor_type: data.monitor_type,
        target_url: data.target_url,
        crawl_frequency: data.crawl_frequency,
        keyword_filters: data.keyword_filters ? data.keyword_filters.split(",").map(k => k.trim()) : [],
      }]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors", accountId] });
      setIsDialogOpen(false);
      setFormData({ monitor_type: "news", target_url: "", crawl_frequency: "daily", keyword_filters: "" });
      toast({ title: "Monitor created" });
    },
    onError: () => {
      toast({ title: "Failed to create monitor", variant: "destructive" });
    },
  });

  // Toggle monitor active state
  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("firecrawl_monitors")
        .update({ is_active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors", accountId] });
    },
  });

  // Delete monitor
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("firecrawl_monitors").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitors", accountId] });
      toast({ title: "Monitor deleted" });
    },
  });

  // Run monitor now
  const runMutation = useMutation({
    mutationFn: async (monitorId: string) => {
      const { data, error } = await supabase.functions.invoke("process-monitors", {
        body: { monitorId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["monitors", accountId] });
      queryClient.invalidateQueries({ queryKey: ["research", accountId] });
      const result = data?.results?.[0];
      if (result?.success) {
        toast({ title: "Monitor ran successfully", description: `Found ${result.itemsFound} items` });
      } else {
        toast({ title: "Monitor completed with issues", variant: "destructive" });
      }
    },
    onError: () => {
      toast({ title: "Failed to run monitor", variant: "destructive" });
    },
  });

  const getDefaultUrl = (type: string) => {
    if (!website) return "";
    const base = website.startsWith("http") ? website : `https://${website}`;
    switch (type) {
      case "careers": return `${base}/careers`;
      case "blog": return `${base}/blog`;
      case "pricing_page": return `${base}/pricing`;
      case "press_releases": return `${base}/press`;
      case "news": return `https://news.google.com/search?q=${encodeURIComponent(website)}`;
      default: return base;
    }
  };

  const handleTypeChange = (type: string) => {
    setFormData(prev => ({
      ...prev,
      monitor_type: type,
      target_url: getDefaultUrl(type),
    }));
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Radar className="h-5 w-5" />
              Signal Monitors
            </CardTitle>
            <CardDescription>
              Automated tracking for news, job postings, and updates
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => {
            setFormData(prev => ({ ...prev, target_url: getDefaultUrl(prev.monitor_type) }));
            setIsDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Monitor
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : monitors.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Radar className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No monitors configured</p>
            <p className="text-sm mt-1">Add monitors to automatically track signals</p>
          </div>
        ) : (
          <div className="space-y-3">
            {monitors.map((monitor) => (
              <div
                key={monitor.id}
                className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Switch
                    checked={monitor.is_active}
                    onCheckedChange={(checked) => toggleMutation.mutate({ id: monitor.id, is_active: checked })}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{monitorTypeLabels[monitor.monitor_type]}</p>
                      <Badge variant="outline" className="text-xs">
                        {frequencyLabels[monitor.crawl_frequency]}
                      </Badge>
                    </div>
                    <a
                      href={monitor.target_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      {monitor.target_url.length > 50 
                        ? monitor.target_url.slice(0, 50) + "..." 
                        : monitor.target_url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {/* Status indicator */}
                  {monitor.last_crawl_at && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {monitor.last_crawl_status === "success" ? (
                        <CheckCircle className="h-3.5 w-3.5 text-status-won" />
                      ) : monitor.last_crawl_status === "error" ? (
                        <XCircle className="h-3.5 w-3.5 text-status-at-risk" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {formatDistanceToNow(new Date(monitor.last_crawl_at), { addSuffix: true })}
                    </div>
                  )}

                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => runMutation.mutate(monitor.id)}
                    disabled={runMutation.isPending}
                  >
                    {runMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>

                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => deleteMutation.mutate(monitor.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Add Monitor Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Signal Monitor</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Monitor Type</Label>
              <Select value={formData.monitor_type} onValueChange={handleTypeChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="news">News & Press</SelectItem>
                  <SelectItem value="careers">Careers Page</SelectItem>
                  <SelectItem value="blog">Company Blog</SelectItem>
                  <SelectItem value="pricing_page">Pricing Page</SelectItem>
                  <SelectItem value="press_releases">Press Releases</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Target URL</Label>
              <Input
                value={formData.target_url}
                onChange={(e) => setFormData(prev => ({ ...prev, target_url: e.target.value }))}
                placeholder="https://example.com/page"
              />
            </div>

            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select 
                value={formData.crawl_frequency} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, crawl_frequency: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="hourly">Every Hour</SelectItem>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Keyword Filters (optional)</Label>
              <Input
                value={formData.keyword_filters}
                onChange={(e) => setFormData(prev => ({ ...prev, keyword_filters: e.target.value }))}
                placeholder="pricing, billing, revenue (comma-separated)"
              />
              <p className="text-xs text-muted-foreground">
                Only save results containing these keywords
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => createMutation.mutate(formData)} 
              disabled={createMutation.isPending || !formData.target_url}
            >
              {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add Monitor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default SignalMonitorsSection;
