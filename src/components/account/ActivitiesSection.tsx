import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Plus, MessageSquare, Phone, Mail, Calendar, FileText, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

interface Activity {
  id: string;
  account_id: string;
  content: string;
  activity_type: string;
  created_at: string;
}

const ACTIVITY_TYPES = [
  { value: "note", label: "Note", icon: FileText },
  { value: "call", label: "Call", icon: Phone },
  { value: "email", label: "Email", icon: Mail },
  { value: "meeting", label: "Meeting", icon: Calendar },
  { value: "message", label: "Message", icon: MessageSquare },
];

const getActivityIcon = (type: string) => {
  const activityType = ACTIVITY_TYPES.find(t => t.value === type);
  const Icon = activityType?.icon || FileText;
  return <Icon className="h-4 w-4" />;
};

interface ActivitiesSectionProps {
  accountId: string;
}

export function ActivitiesSection({ accountId }: ActivitiesSectionProps) {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [newType, setNewType] = useState("note");

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["account-activities", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_activities")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Activity[];
    },
    enabled: !!accountId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("account_activities")
        .insert({
          account_id: accountId,
          content: newContent.trim(),
          activity_type: newType,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-activities", accountId] });
      setNewContent("");
      setNewType("note");
      setIsAdding(false);
      toast({ title: "Activity logged" });
    },
    onError: () => {
      toast({ title: "Failed to log activity", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!newContent.trim()) {
      toast({ title: "Please enter activity content", variant: "destructive" });
      return;
    }
    addMutation.mutate();
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Activities</CardTitle>
            <CardDescription>Timeline of interactions with this account</CardDescription>
          </div>
          {!isAdding && (
            <Button size="sm" onClick={() => setIsAdding(true)}>
              <Plus className="h-4 w-4 mr-1" /> Log Activity
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <div className="mb-6 p-4 rounded-lg border border-border bg-muted/30 space-y-3">
            <div className="flex gap-3">
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTIVITY_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex items-center gap-2">
                        <type.icon className="h-4 w-4" />
                        {type.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Textarea
              placeholder="What happened?"
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              className="min-h-[80px]"
            />
            <div className="flex justify-end gap-2">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => { setIsAdding(false); setNewContent(""); }}
                disabled={addMutation.isPending}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={handleSubmit} disabled={addMutation.isPending}>
                {addMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                Save
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center h-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex items-center justify-center h-20 text-muted-foreground">
            No activities logged yet
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary shrink-0">
                  {getActivityIcon(activity.activity_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground whitespace-pre-wrap">{activity.content}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {ACTIVITY_TYPES.find(t => t.value === activity.activity_type)?.label || "Note"} • {format(new Date(activity.created_at), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
