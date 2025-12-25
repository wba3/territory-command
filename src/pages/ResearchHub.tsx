import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  Filter,
  ExternalLink,
  Calendar,
  Building2,
  TrendingUp,
  Briefcase,
  DollarSign,
  Newspaper,
  FileText,
  Star,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { format, subDays, isAfter } from "date-fns";
import { cn } from "@/lib/utils";

type ResearchType = "news" | "job_posting" | "pricing_change" | "leadership_change" | "product_update" | "earnings" | "partnership";

const researchTypeConfig: Record<ResearchType, { label: string; icon: typeof Newspaper; color: string }> = {
  news: { label: "News", icon: Newspaper, color: "bg-blue-500/10 text-blue-500 border-blue-500/20" },
  job_posting: { label: "Job Posting", icon: Briefcase, color: "bg-purple-500/10 text-purple-500 border-purple-500/20" },
  pricing_change: { label: "Pricing Change", icon: DollarSign, color: "bg-green-500/10 text-green-500 border-green-500/20" },
  leadership_change: { label: "Leadership", icon: TrendingUp, color: "bg-orange-500/10 text-orange-500 border-orange-500/20" },
  product_update: { label: "Product Update", icon: FileText, color: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20" },
  earnings: { label: "Earnings", icon: TrendingUp, color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" },
  partnership: { label: "Partnership", icon: Building2, color: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20" },
};

const dateFilterOptions = [
  { value: "all", label: "All Time" },
  { value: "7", label: "Last 7 Days" },
  { value: "30", label: "Last 30 Days" },
  { value: "90", label: "Last 90 Days" },
];

const relevanceOptions = [
  { value: "all", label: "All Scores" },
  { value: "high", label: "High (80+)" },
  { value: "medium", label: "Medium (50-79)" },
  { value: "low", label: "Low (<50)" },
];

export default function ResearchHub() {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [relevanceFilter, setRelevanceFilter] = useState<string>("all");
  const [actionableFilter, setActionableFilter] = useState<string>("all");

  // Fetch all research with account names
  const { data: research, isLoading } = useQuery({
    queryKey: ["research-hub"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("research")
        .select(`
          *,
          accounts:account_id (
            id,
            name,
            industry
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // Fetch account list for filtering
  const { data: accounts } = useQuery({
    queryKey: ["accounts-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select("id, name")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Apply filters
  const filteredResearch = research?.filter((item) => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = item.title?.toLowerCase().includes(query);
      const matchesContent = item.content?.toLowerCase().includes(query);
      const matchesAccount = (item.accounts as any)?.name?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesContent && !matchesAccount) return false;
    }

    // Type filter
    if (typeFilter !== "all" && item.research_type !== typeFilter) return false;

    // Date filter
    if (dateFilter !== "all") {
      const daysAgo = parseInt(dateFilter);
      const cutoffDate = subDays(new Date(), daysAgo);
      if (!isAfter(new Date(item.created_at), cutoffDate)) return false;
    }

    // Relevance filter
    if (relevanceFilter !== "all") {
      const score = item.relevance_score || 0;
      if (relevanceFilter === "high" && score < 80) return false;
      if (relevanceFilter === "medium" && (score < 50 || score >= 80)) return false;
      if (relevanceFilter === "low" && score >= 50) return false;
    }

    // Actionable filter
    if (actionableFilter === "actionable" && !item.is_actionable) return false;
    if (actionableFilter === "actioned" && !item.action_taken) return false;

    return true;
  });

  // Stats
  const stats = {
    total: research?.length || 0,
    actionable: research?.filter((r) => r.is_actionable).length || 0,
    highRelevance: research?.filter((r) => (r.relevance_score || 0) >= 80).length || 0,
    thisWeek: research?.filter((r) => isAfter(new Date(r.created_at), subDays(new Date(), 7))).length || 0,
  };

  const getTypeConfig = (type: string) => {
    return researchTypeConfig[type as ResearchType] || researchTypeConfig.news;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Research Hub</h1>
        <p className="text-muted-foreground mt-1">
          All signals and research collected across your accounts
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Signals</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <FileText className="h-8 w-8 text-muted-foreground/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Actionable</p>
                <p className="text-2xl font-bold">{stats.actionable}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-orange-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">High Relevance</p>
                <p className="text-2xl font-bold">{stats.highRelevance}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">This Week</p>
                <p className="text-2xl font-bold">{stats.thisWeek}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-500/30" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search signals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.entries(researchTypeConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Date" />
              </SelectTrigger>
              <SelectContent>
                {dateFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={relevanceFilter} onValueChange={setRelevanceFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Relevance" />
              </SelectTrigger>
              <SelectContent>
                {relevanceOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={actionableFilter} onValueChange={setActionableFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="actionable">Actionable</SelectItem>
                <SelectItem value="actioned">Actioned</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Filter className="h-4 w-4" />
            Showing {filteredResearch?.length || 0} of {research?.length || 0} signals
          </div>
        </CardContent>
      </Card>

      {/* Research List */}
      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : filteredResearch?.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">No signals found</h3>
              <p className="text-muted-foreground">
                {research?.length === 0
                  ? "Set up monitors on your accounts to start collecting signals"
                  : "Try adjusting your filters to see more results"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredResearch?.map((item) => {
            const typeConfig = getTypeConfig(item.research_type);
            const TypeIcon = typeConfig.icon;
            const account = item.accounts as any;

            return (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className={cn("p-2 rounded-lg border", typeConfig.color)}>
                      <TypeIcon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className={typeConfig.color}>
                              {typeConfig.label}
                            </Badge>
                            {item.is_actionable && (
                              <Badge variant="outline" className="bg-orange-500/10 text-orange-500 border-orange-500/20">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                Actionable
                              </Badge>
                            )}
                            {item.action_taken && (
                              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Actioned
                              </Badge>
                            )}
                            {item.relevance_score && (
                              <Badge
                                variant="outline"
                                className={cn(
                                  item.relevance_score >= 80
                                    ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20"
                                    : item.relevance_score >= 50
                                    ? "bg-gray-500/10 text-gray-500 border-gray-500/20"
                                    : "bg-gray-500/10 text-gray-400 border-gray-500/20"
                                )}
                              >
                                <Star className="h-3 w-3 mr-1" />
                                {item.relevance_score}
                              </Badge>
                            )}
                          </div>

                          <h3 className="font-semibold text-foreground line-clamp-1">
                            {item.title}
                          </h3>

                          {item.summary && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {item.summary}
                            </p>
                          )}

                          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                            {account && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {account.name}
                              </span>
                            )}
                            {item.source_name && (
                              <span className="flex items-center gap-1">
                                <Newspaper className="h-3 w-3" />
                                {item.source_name}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(item.created_at), "MMM d, yyyy")}
                            </span>
                            {item.tags && item.tags.length > 0 && (
                              <div className="flex gap-1">
                                {item.tags.slice(0, 3).map((tag) => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {item.source_url && (
                          <Button variant="ghost" size="icon" asChild>
                            <a href={item.source_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
