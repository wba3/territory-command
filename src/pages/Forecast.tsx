import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfWeek, endOfWeek, subWeeks, addWeeks } from "date-fns";
import { 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  FileText,
  Building2
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Link } from "react-router-dom";

const formatCurrency = (value: number | null) => {
  if (!value) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};

const getStageBadgeClass = (stage: string | null) => {
  switch (stage?.toLowerCase()) {
    case "negotiation":
    case "won":
      return "bg-status-won text-white";
    case "discovery":
    case "qualification":
      return "bg-status-new text-white";
    case "proposal":
      return "bg-primary text-primary-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
};

interface ForecastUpdate {
  id: string;
  account_id: string;
  update_date: string;
  week_start: string;
  week_end: string;
  occurred_last_week: string;
  next_steps: string;
  major_activities_remaining: string | null;
  pipeline_value_snapshot: number | null;
  engagement_stage_snapshot: string | null;
  health_score_snapshot: number | null;
  meddicc_snapshot: Record<string, unknown> | null;
  created_at: string;
}

interface Account {
  id: string;
  name: string;
  stage: string | null;
  deal_size: number | null;
  health: number | null;
  priority: string | null;
  close_date: string | null;
  meddicc_scores: Record<string, unknown> | null;
}

const Forecast = () => {
  const queryClient = useQueryClient();
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [formData, setFormData] = useState({
    occurred_last_week: "",
    next_steps: "",
    major_activities_remaining: "",
  });

  const weekStart = startOfWeek(selectedWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(selectedWeek, { weekStartsOn: 1 });

  // Fetch all accounts
  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select("*")
        .order("name");
      if (error) throw error;
      return data as Account[];
    },
  });

  // Fetch forecast updates for selected week
  const { data: forecastUpdates = [], isLoading: loadingUpdates } = useQuery({
    queryKey: ["forecast_updates", format(weekStart, "yyyy-MM-dd")],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forecast_updates")
        .select("*")
        .eq("week_start", format(weekStart, "yyyy-MM-dd"))
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as ForecastUpdate[];
    },
  });

  // Create forecast update
  const createMutation = useMutation({
    mutationFn: async (data: {
      account_id: string;
      occurred_last_week: string;
      next_steps: string;
      major_activities_remaining: string;
    }) => {
      const account = accounts.find((a) => a.id === data.account_id);
      const insertData = {
        account_id: data.account_id,
        week_start: format(weekStart, "yyyy-MM-dd"),
        week_end: format(weekEnd, "yyyy-MM-dd"),
        occurred_last_week: data.occurred_last_week,
        next_steps: data.next_steps,
        major_activities_remaining: data.major_activities_remaining || null,
        pipeline_value_snapshot: account?.deal_size || null,
        engagement_stage_snapshot: account?.stage || null,
        health_score_snapshot: account?.health || null,
        meddicc_snapshot: (account?.meddicc_scores as Record<string, unknown> | null) ?? null,
      };
      const { error } = await supabase.from("forecast_updates").insert([insertData] as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forecast_updates"] });
      setIsDialogOpen(false);
      setSelectedAccountId("");
      setFormData({ occurred_last_week: "", next_steps: "", major_activities_remaining: "" });
      toast({ title: "Forecast update saved" });
    },
    onError: () => {
      toast({ title: "Failed to save update", variant: "destructive" });
    },
  });

  // Calculate summary stats
  const stats = useMemo(() => {
    const totalPipeline = accounts.reduce((sum, a) => sum + (a.deal_size || 0), 0);
    const accountsWithUpdates = new Set(forecastUpdates.map((u) => u.account_id));
    const updatedCount = accountsWithUpdates.size;
    const pendingCount = accounts.length - updatedCount;
    
    // Group accounts by stage
    const byStage = accounts.reduce((acc, a) => {
      const stage = a.stage || "prospect";
      acc[stage] = (acc[stage] || 0) + (a.deal_size || 0);
      return acc;
    }, {} as Record<string, number>);

    return { totalPipeline, updatedCount, pendingCount, byStage };
  }, [accounts, forecastUpdates]);

  // Get accounts without updates this week
  const accountsWithoutUpdates = useMemo(() => {
    const updatedIds = new Set(forecastUpdates.map((u) => u.account_id));
    return accounts.filter((a) => !updatedIds.has(a.id) && a.deal_size && a.deal_size > 0);
  }, [accounts, forecastUpdates]);

  // Map updates to accounts for display
  const updatesWithAccounts = useMemo(() => {
    return forecastUpdates.map((update) => ({
      ...update,
      account: accounts.find((a) => a.id === update.account_id),
    }));
  }, [forecastUpdates, accounts]);

  const handleSubmit = () => {
    if (!selectedAccountId || !formData.occurred_last_week || !formData.next_steps) {
      toast({ title: "Please fill required fields", variant: "destructive" });
      return;
    }
    createMutation.mutate({
      account_id: selectedAccountId,
      ...formData,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Weekly Forecast</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Territory pipeline updates and account status tracking
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Update
        </Button>
      </div>

      {/* Week Selector */}
      <Card className="border-border">
        <CardContent className="pt-4">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="icon" onClick={() => setSelectedWeek(subWeeks(selectedWeek, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="text-lg font-semibold">
                Week of {format(weekStart, "MMMM d, yyyy")}
              </p>
              <p className="text-sm text-muted-foreground">
                {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
              </p>
            </div>
            <Button variant="outline" size="icon" onClick={() => setSelectedWeek(addWeeks(selectedWeek, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Total Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(stats.totalPipeline)}</p>
            <p className="text-xs text-muted-foreground mt-1">{accounts.length} accounts</p>
          </CardContent>
        </Card>

        <Card className="border-border border-l-4 border-l-status-won">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-status-won" />
              Updated
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-status-won">{stats.updatedCount}</p>
            <p className="text-xs text-muted-foreground mt-1">accounts this week</p>
          </CardContent>
        </Card>

        <Card className="border-border border-l-4 border-l-status-active">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-active" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-status-active">{stats.pendingCount}</p>
            <p className="text-xs text-muted-foreground mt-1">need updates</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Completion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {accounts.length > 0 ? Math.round((stats.updatedCount / accounts.length) * 100) : 0}%
            </p>
            <Progress 
              value={accounts.length > 0 ? (stats.updatedCount / accounts.length) * 100 : 0} 
              className="mt-2 h-2" 
            />
          </CardContent>
        </Card>
      </div>

      {/* Pipeline by Stage */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Pipeline by Stage</CardTitle>
          <CardDescription>Current deal value distribution</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-5">
            {["prospect", "discovery", "proposal", "negotiation", "won"].map((stage) => (
              <div key={stage} className="p-3 rounded-lg bg-muted/50">
                <p className="text-xs text-muted-foreground capitalize">{stage}</p>
                <p className="text-lg font-semibold">{formatCurrency(stats.byStage[stage] || 0)}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Weekly Updates */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Weekly Updates
          </CardTitle>
          <CardDescription>
            {forecastUpdates.length} updates for the week of {format(weekStart, "MMM d")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingUpdates ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : updatesWithAccounts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No updates for this week yet</p>
              <Button variant="outline" className="mt-4" onClick={() => setIsDialogOpen(true)}>
                Add First Update
              </Button>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {updatesWithAccounts.map((update) => (
                <AccordionItem key={update.id} value={update.id}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-4 text-left">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-medium">{update.account?.name || "Unknown Account"}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge className={getStageBadgeClass(update.engagement_stage_snapshot)} variant="outline">
                            {update.engagement_stage_snapshot || "Prospect"}
                          </Badge>
                          <span>{formatCurrency(update.pipeline_value_snapshot)}</span>
                          {update.health_score_snapshot && (
                            <span>• {update.health_score_snapshot}% health</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid gap-4 md:grid-cols-2 pl-14 pt-2">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          What Happened Last Week
                        </p>
                        <p className="text-sm bg-muted/50 p-3 rounded-lg">{update.occurred_last_week}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                          Next Steps
                        </p>
                        <p className="text-sm bg-muted/50 p-3 rounded-lg">{update.next_steps}</p>
                      </div>
                      {update.major_activities_remaining && (
                        <div className="space-y-2 md:col-span-2">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                            Major Activities Remaining
                          </p>
                          <p className="text-sm bg-muted/50 p-3 rounded-lg">{update.major_activities_remaining}</p>
                        </div>
                      )}
                      <div className="md:col-span-2">
                        <Link to={`/account/${update.account_id}`}>
                          <Button variant="outline" size="sm">View Account</Button>
                        </Link>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>

      {/* Accounts Needing Updates */}
      {accountsWithoutUpdates.length > 0 && (
        <Card className="border-border border-l-4 border-l-status-active">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-status-active" />
              Accounts Needing Updates
            </CardTitle>
            <CardDescription>
              {accountsWithoutUpdates.length} active accounts without updates this week
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
              {accountsWithoutUpdates.slice(0, 9).map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                  onClick={() => {
                    setSelectedAccountId(account.id);
                    setIsDialogOpen(true);
                  }}
                >
                  <div>
                    <p className="font-medium text-sm">{account.name}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(account.deal_size)}</p>
                  </div>
                  <Button size="sm" variant="ghost">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Update Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Forecast Update</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Account</Label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select an account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name} ({formatCurrency(account.deal_size)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>What happened last week? *</Label>
              <Textarea
                value={formData.occurred_last_week}
                onChange={(e) => setFormData((prev) => ({ ...prev, occurred_last_week: e.target.value }))}
                placeholder="Key activities, meetings, progress made..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Next steps *</Label>
              <Textarea
                value={formData.next_steps}
                onChange={(e) => setFormData((prev) => ({ ...prev, next_steps: e.target.value }))}
                placeholder="Planned activities for the coming week..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Major activities remaining to close</Label>
              <Textarea
                value={formData.major_activities_remaining}
                onChange={(e) => setFormData((prev) => ({ ...prev, major_activities_remaining: e.target.value }))}
                placeholder="Key milestones, blockers, dependencies..."
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Forecast;
