import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  Building2, 
  Globe, 
  MapPin, 
  Users, 
  DollarSign, 
  Calendar,
  ExternalLink,
  Network,
  ArrowLeft,
  Loader2,
  Save,
  X
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
// Placeholder contacts/activities - will be connected to real data later
const contacts = [
  { id: "1", name: "Sarah Chen", title: "VP of Engineering", email: "sarah.chen@acme.com", relationship: "Champion" },
  { id: "2", name: "Michael Roberts", title: "CTO", email: "m.roberts@acme.com", relationship: "Decision Maker" },
  { id: "3", name: "Emily Watson", title: "Director of IT", email: "e.watson@acme.com", relationship: "Influencer" },
];

const activities = [
  { id: "1", type: "Meeting", description: "Discovery call with VP Engineering", date: "2024-01-15" },
  { id: "2", type: "Email", description: "Sent proposal document", date: "2024-01-12" },
  { id: "3", type: "Note", description: "Competitor evaluation in progress", date: "2024-01-10" },
];

const getRelationshipBadge = (relationship: string) => {
  switch (relationship) {
    case "Champion":
      return <Badge variant="outline" className="bg-status-won/10 text-status-won border-status-won/20">{relationship}</Badge>;
    case "Decision Maker":
      return <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">{relationship}</Badge>;
    default:
      return <Badge variant="outline">{relationship}</Badge>;
  }
};

const getStageBadgeClass = (stage: string | null) => {
  switch (stage?.toLowerCase()) {
    case "negotiation":
    case "won":
      return "bg-status-won/10 text-status-won border-status-won/20";
    case "discovery":
    case "qualification":
      return "bg-status-new/10 text-status-new border-status-new/20";
    case "proposal":
      return "bg-primary/10 text-primary border-primary/20";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const formatCurrency = (value: number | null) => {
  if (!value) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatEmployeeCount = (count: number | null) => {
  if (!count) return "—";
  if (count >= 10000) return `${Math.round(count / 1000)}K+`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toLocaleString();
};

const MEDDICC_FIELDS = [
  { key: "metrics", label: "Metrics", description: "What are the quantified business benefits?" },
  { key: "economic_buyer", label: "Economic Buyer", description: "Who has the authority to spend?" },
  { key: "decision_criteria", label: "Decision Criteria", description: "What requirements must be met?" },
  { key: "decision_process", label: "Decision Process", description: "What are the steps to a decision?" },
  { key: "identify_pain", label: "Identify Pain", description: "What problems are they trying to solve?" },
  { key: "champion", label: "Champion", description: "Who is your internal advocate?" },
  { key: "competition", label: "Competition", description: "Who else are they considering?" },
];

const MeddiccSection = ({ accountId, meddiccScores }: { accountId: string; meddiccScores: Record<string, string> | null }) => {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedScores, setEditedScores] = useState<Record<string, string>>(
    meddiccScores || MEDDICC_FIELDS.reduce((acc, field) => ({ ...acc, [field.key]: "" }), {})
  );

  const updateMutation = useMutation({
    mutationFn: async (scores: Record<string, string>) => {
      const { error } = await supabase
        .from("accounts")
        .update({ meddicc_scores: scores })
        .eq("id", accountId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", accountId] });
      setIsEditing(false);
      toast({ title: "MEDDICC notes saved" });
    },
    onError: () => {
      toast({ title: "Failed to save", variant: "destructive" });
    },
  });

  const handleSave = () => {
    updateMutation.mutate(editedScores);
  };

  const handleCancel = () => {
    setEditedScores(meddiccScores || MEDDICC_FIELDS.reduce((acc, field) => ({ ...acc, [field.key]: "" }), {}));
    setIsEditing(false);
  };

  const filledCount = MEDDICC_FIELDS.filter(
    (field) => meddiccScores?.[field.key] && String(meddiccScores[field.key]).trim() !== ""
  ).length;
  const completionPercent = Math.round((filledCount / MEDDICC_FIELDS.length) * 100);

  return (
    <Card className="border-border">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <CardTitle className="text-sm font-medium">MEDDICC</CardTitle>
              <CardDescription>Sales qualification methodology</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-24 rounded-full bg-muted overflow-hidden">
                <div 
                  className={`h-full transition-all ${
                    completionPercent === 100 ? "bg-status-won" : 
                    completionPercent >= 50 ? "bg-status-new" : 
                    "bg-status-at-risk"
                  }`}
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground">{filledCount}/{MEDDICC_FIELDS.length}</span>
            </div>
          </div>
          {isEditing ? (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={handleCancel} disabled={updateMutation.isPending}>
                <X className="h-4 w-4 mr-1" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={updateMutation.isPending}>
                <Save className="h-4 w-4 mr-1" /> Save
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {MEDDICC_FIELDS.map((field) => (
            <div key={field.key} className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">{field.label}</label>
              {isEditing ? (
                <Textarea
                  placeholder={field.description}
                  value={editedScores[field.key] || ""}
                  onChange={(e) => setEditedScores((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  className="min-h-[80px] text-sm resize-none"
                />
              ) : (
                <div className="min-h-[80px] p-2 rounded-md bg-muted/50 text-sm text-muted-foreground">
                  {(meddiccScores?.[field.key] as string) || <span className="italic">{field.description}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const AccountDetail = () => {
  const { id } = useParams();

  const { data: account, isLoading, error } = useQuery({
    queryKey: ["account", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" asChild className="gap-2">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive">Account not found or error loading data.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Extract clay_data fields
  const clayData = account.clay_data as Record<string, unknown> | null;
  const locality = clayData?.original_row && typeof clayData.original_row === 'object' 
    ? (clayData.original_row as Record<string, unknown>)?.Locality as string | undefined
    : undefined;
  const description = clayData?.original_row && typeof clayData.original_row === 'object'
    ? (clayData.original_row as Record<string, unknown>)?.Description as string | undefined
    : undefined;
  const gtmSummary = clayData?.gtm_summary as string | undefined;
  const investors = clayData?.investors as string | undefined;
  const freeTrial = clayData?.free_trial as string | undefined;

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild className="gap-2">
        <Link to="/dashboard">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </Button>

      {/* Account Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Building2 className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-foreground">{account.name}</h1>
              <Badge variant="outline" className={getStageBadgeClass(account.stage)}>
                {account.stage || "Prospect"}
              </Badge>
              {account.priority && (
                <Badge variant="outline" className={
                  account.priority === "high" ? "bg-status-at-risk/10 text-status-at-risk border-status-at-risk/20" :
                  account.priority === "medium" ? "bg-status-new/10 text-status-new border-status-new/20" :
                  "bg-muted text-muted-foreground border-border"
                }>
                  {account.priority} priority
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
              {account.website && (
                <a 
                  href={`https://${account.website}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 hover:text-primary transition-colors"
                >
                  <Globe className="h-3 w-3" />
                  {account.website}
                </a>
              )}
              {locality && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {locality}
                </span>
              )}
              {account.industry && (
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {account.industry}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to={`/account/${id}/powerbase`}>
              <Network className="h-4 w-4 mr-2" />
              Power Base
            </Link>
          </Button>
          <Button>Edit Account</Button>
        </div>
      </div>

      {/* Description */}
      {description && (
        <Card className="border-border">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground whitespace-pre-line">{description}</p>
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <DollarSign className="h-4 w-4" />
              Deal Size
            </div>
            <p className="text-xl font-semibold mt-1">{formatCurrency(account.deal_size)}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <DollarSign className="h-4 w-4" />
              Annual Revenue
            </div>
            <p className="text-xl font-semibold mt-1">{formatCurrency(account.annual_revenue)}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Building2 className="h-4 w-4" />
              Employees
            </div>
            <p className="text-xl font-semibold mt-1">{formatEmployeeCount(account.employee_count)}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="h-4 w-4" />
              Health Score
            </div>
            <p className="text-xl font-semibold mt-1">{account.health ?? 50}%</p>
          </CardContent>
        </Card>
      </div>

      {/* MEDDICC Notes */}
      <MeddiccSection accountId={account.id} meddiccScores={account.meddicc_scores as Record<string, string> | null} />

      {/* Additional Info Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {gtmSummary && (
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">GTM Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{gtmSummary}</p>
            </CardContent>
          </Card>
        )}
        {investors && (
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Investors</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{investors}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Entry Points & Value Drivers */}
      <div className="grid gap-4 md:grid-cols-2">
        {account.entry_points && account.entry_points.length > 0 && (
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Entry Points</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {account.entry_points.map((point, idx) => (
                  <Badge key={idx} variant="secondary">{point}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        {account.value_drivers && account.value_drivers.length > 0 && (
          <Card className="border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Value Drivers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {account.value_drivers.map((driver, idx) => (
                  <Badge key={idx} variant="outline">{driver}</Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Hypothesis */}
      {account.hypothesis && (
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Hypothesis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{account.hypothesis}</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="contacts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="contacts">Contacts</TabsTrigger>
          <TabsTrigger value="activities">Activities</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="contacts" className="space-y-4">
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Key Contacts</CardTitle>
              <CardDescription>Stakeholders and decision makers at this account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {contacts.map((contact) => (
                  <div key={contact.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary text-sm">
                          {contact.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">{contact.name}</p>
                        <p className="text-sm text-muted-foreground">{contact.title}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getRelationshipBadge(contact.relationship)}
                      <Button variant="ghost" size="sm">
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activities" className="space-y-4">
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
              <CardDescription>Timeline of interactions with this account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-4 p-3 rounded-lg bg-muted/50">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium">
                      {activity.type[0]}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{activity.description}</p>
                      <p className="text-sm text-muted-foreground">{activity.type} • {activity.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <Card className="border-border">
            <CardHeader>
              <CardTitle>Account Insights</CardTitle>
              <CardDescription>AI-powered research and recommendations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-40 text-muted-foreground">
                Insights will be available after connecting to backend
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AccountDetail;
