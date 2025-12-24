import { Building2, DollarSign, Users, TrendingUp, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Json } from "@/integrations/supabase/types";

const MEDDICC_KEYS = ["metrics", "economic_buyer", "decision_criteria", "decision_process", "identify_pain", "champion", "competition"];

const getMeddiccCompletion = (scores: Json | null) => {
  if (!scores || typeof scores !== 'object' || Array.isArray(scores)) return 0;
  const scoreObj = scores as Record<string, unknown>;
  const filled = MEDDICC_KEYS.filter(key => scoreObj[key] && String(scoreObj[key]).trim() !== "").length;
  return Math.round((filled / MEDDICC_KEYS.length) * 100);
};

const getHealthBadge = (health: number | null) => {
  if (health === null) health = 50;
  if (health >= 70) {
    return <Badge variant="outline" className="bg-status-won/10 text-status-won border-status-won/20">Healthy</Badge>;
  } else if (health >= 40) {
    return <Badge variant="outline" className="bg-status-inactive/10 text-status-inactive border-status-inactive/20">Neutral</Badge>;
  } else {
    return <Badge variant="outline" className="bg-status-at-risk/10 text-status-at-risk border-status-at-risk/20">At Risk</Badge>;
  }
};

const getPriorityBadge = (priority: string | null) => {
  if (priority === 'high') {
    return <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">High</Badge>;
  }
  return null;
};

const formatCurrency = (amount: number | null) => {
  if (!amount) return "—";
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(0)}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}K`;
  return `$${amount}`;
};

const capitalizeStage = (stage: string | null) => {
  if (!stage) return "—";
  return stage.charAt(0).toUpperCase() + stage.slice(1).replace(/_/g, ' ');
};

const Dashboard = () => {
  const { data: accounts, isLoading, error } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('accounts')
        .select('id, name, website, industry, stage, priority, health, deal_size, annual_revenue, pricing_model, meddicc_scores')
        .order('priority', { ascending: false })
        .order('name');
      
      if (error) throw error;
      return data;
    },
  });

  const stats = [
    {
      title: "Total Accounts",
      value: accounts?.length?.toString() || "0",
      change: "+2",
      changeType: "positive" as const,
      icon: Building2,
    },
    {
      title: "Pipeline Value",
      value: formatCurrency(accounts?.reduce((sum, a) => sum + (a.deal_size || 0), 0) || 0),
      change: "+12%",
      changeType: "positive" as const,
      icon: DollarSign,
    },
    {
      title: "High Priority",
      value: accounts?.filter(a => a.priority === 'high').length?.toString() || "0",
      change: "+1",
      changeType: "positive" as const,
      icon: Users,
    },
    {
      title: "Avg Health",
      value: accounts?.length 
        ? `${Math.round(accounts.reduce((sum, a) => sum + (a.health || 50), 0) / accounts.length)}%`
        : "—",
      change: "+5%",
      changeType: "positive" as const,
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Territory Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Q4 2024 • {accounts?.length || 0} accounts in territory
          </p>
        </div>
        <Button>
          Add Account
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{isLoading ? <Skeleton className="h-8 w-16" /> : stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.changeType === "positive" ? (
                  <ArrowUpRight className="h-3 w-3 text-status-won" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-status-at-risk" />
                )}
                <span
                  className={`text-xs ${
                    stat.changeType === "positive"
                      ? "text-status-won"
                      : "text-status-at-risk"
                  }`}
                >
                  {stat.change} from last quarter
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Accounts Table */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Account Portfolio</CardTitle>
          <CardDescription>
            Your active enterprise accounts and their current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="text-center py-8 text-status-at-risk">
              Error loading accounts: {error.message}
            </div>
          )}
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Account</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Website</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Stage</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">MEDDICC</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Health</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts?.map((account) => (
                    <tr key={account.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Link to={`/account/${account.id}`} className="font-medium text-foreground hover:text-primary transition-colors">
                            {account.name}
                          </Link>
                          {getPriorityBadge(account.priority)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{account.website || "—"}</td>
                      <td className="py-3 px-4 text-sm text-muted-foreground">{capitalizeStage(account.stage)}</td>
                      <td className="py-3 px-4">
                        {(() => {
                          const completion = getMeddiccCompletion(account.meddicc_scores);
                          return (
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-12 rounded-full bg-muted overflow-hidden">
                                <div 
                                  className={`h-full ${
                                    completion === 100 ? "bg-status-won" : 
                                    completion >= 50 ? "bg-status-new" : 
                                    "bg-status-at-risk"
                                  }`}
                                  style={{ width: `${completion}%` }}
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">{completion}%</span>
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4">{getHealthBadge(account.health)}</td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={`/account/${account.id}`}>View</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
