import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { 
  Plus, MessageSquare, Phone, Mail, Calendar, FileText, 
  Loader2, Upload, Clock, Users, CheckCircle2, Circle,
  ChevronDown, ChevronUp, Paperclip, X, Video
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ActionItem {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: string;
  assignee?: string;
}

interface Activity {
  id: string;
  account_id: string;
  title: string | null;
  content: string;
  activity_type: string;
  created_at: string;
  scheduled_at: string | null;
  duration_minutes: number | null;
  attendees: string[] | null;
  transcript_url: string | null;
  action_items: ActionItem[] | null;
  completed_at: string | null;
}

const ACTIVITY_TYPES = [
  { value: "note", label: "Note", icon: FileText, color: "bg-gray-500" },
  { value: "call", label: "Call", icon: Phone, color: "bg-blue-500" },
  { value: "email", label: "Email", icon: Mail, color: "bg-purple-500" },
  { value: "meeting", label: "Meeting", icon: Calendar, color: "bg-green-500" },
  { value: "video_call", label: "Video Call", icon: Video, color: "bg-orange-500" },
  { value: "message", label: "Message", icon: MessageSquare, color: "bg-cyan-500" },
];

const getActivityConfig = (type: string) => {
  return ACTIVITY_TYPES.find(t => t.value === type) || ACTIVITY_TYPES[0];
};

interface ActivitiesSectionProps {
  accountId: string;
}

export function ActivitiesSection({ accountId }: ActivitiesSectionProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [expandedActivity, setExpandedActivity] = useState<string | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    activity_type: "meeting",
    duration_minutes: "",
    attendees: "",
    scheduled_at: "",
    transcript_url: null as string | null,
    action_items: [] as ActionItem[],
  });
  const [newActionItem, setNewActionItem] = useState("");

  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["account-activities", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("account_activities")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return (data || []).map(item => ({
        ...item,
        action_items: (item.action_items as unknown) as ActionItem[] | null,
      })) as Activity[];
    },
    enabled: !!accountId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const attendeesArray = formData.attendees
        ? formData.attendees.split(",").map(a => a.trim()).filter(Boolean)
        : null;

      const { error } = await supabase
        .from("account_activities")
        .insert({
          account_id: accountId,
          title: formData.title.trim() || null,
          content: formData.content.trim(),
          activity_type: formData.activity_type,
          duration_minutes: formData.duration_minutes ? parseInt(formData.duration_minutes) : null,
          attendees: attendeesArray,
          scheduled_at: formData.scheduled_at || null,
          transcript_url: formData.transcript_url,
          action_items: formData.action_items.length > 0 ? JSON.parse(JSON.stringify(formData.action_items)) : null,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-activities", accountId] });
      resetForm();
      setIsDialogOpen(false);
      toast({ title: "Activity logged" });
    },
    onError: () => {
      toast({ title: "Failed to log activity", variant: "destructive" });
    },
  });

  const updateActionItemMutation = useMutation({
    mutationFn: async ({ activityId, actionItems }: { activityId: string; actionItems: ActionItem[] }) => {
      const { error } = await supabase
        .from("account_activities")
        .update({ action_items: JSON.parse(JSON.stringify(actionItems)) })
        .eq("id", activityId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-activities", accountId] });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      activity_type: "meeting",
      duration_minutes: "",
      attendees: "",
      scheduled_at: "",
      transcript_url: null,
      action_items: [],
    });
    setNewActionItem("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const fileName = `${accountId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from("transcripts")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("transcripts")
        .getPublicUrl(fileName);

      setFormData(prev => ({ ...prev, transcript_url: fileName }));
      toast({ title: "Transcript uploaded" });
    } catch (error) {
      console.error("Upload error:", error);
      toast({ title: "Failed to upload transcript", variant: "destructive" });
    } finally {
      setUploadingFile(false);
    }
  };

  const addActionItem = () => {
    if (!newActionItem.trim()) return;
    const item: ActionItem = {
      id: crypto.randomUUID(),
      text: newActionItem.trim(),
      completed: false,
    };
    setFormData(prev => ({
      ...prev,
      action_items: [...prev.action_items, item],
    }));
    setNewActionItem("");
  };

  const removeActionItem = (id: string) => {
    setFormData(prev => ({
      ...prev,
      action_items: prev.action_items.filter(item => item.id !== id),
    }));
  };

  const toggleActionItemComplete = async (activity: Activity, itemId: string) => {
    const updatedItems = (activity.action_items || []).map(item =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    await updateActionItemMutation.mutateAsync({
      activityId: activity.id,
      actionItems: updatedItems,
    });
  };

  const handleSubmit = () => {
    if (!formData.content.trim()) {
      toast({ title: "Please enter activity details", variant: "destructive" });
      return;
    }
    addMutation.mutate();
  };

  const getCompletedCount = (items: ActionItem[] | null) => {
    if (!items) return { completed: 0, total: 0 };
    return {
      completed: items.filter(i => i.completed).length,
      total: items.length,
    };
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Activities Timeline</CardTitle>
            <CardDescription>Calls, meetings, and interactions with action items</CardDescription>
          </div>
          <Button size="sm" onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Log Activity
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No activities logged yet</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Log calls, meetings, and notes to track your engagement
            </p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

            <div className="space-y-4">
              {activities.map((activity) => {
                const config = getActivityConfig(activity.activity_type);
                const Icon = config.icon;
                const actionStats = getCompletedCount(activity.action_items);
                const isExpanded = expandedActivity === activity.id;

                return (
                  <Collapsible
                    key={activity.id}
                    open={isExpanded}
                    onOpenChange={() => setExpandedActivity(isExpanded ? null : activity.id)}
                  >
                    <div className="relative pl-10">
                      {/* Timeline dot */}
                      <div className={cn(
                        "absolute left-0 top-4 flex h-8 w-8 items-center justify-center rounded-full text-white",
                        config.color
                      )}>
                        <Icon className="h-4 w-4" />
                      </div>

                      <div className="rounded-lg border border-border bg-card p-4">
                        <CollapsibleTrigger className="w-full text-left">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-foreground">
                                  {activity.title || config.label}
                                </span>
                                <Badge variant="outline" className="text-xs">
                                  {config.label}
                                </Badge>
                                {activity.duration_minutes && (
                                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    {activity.duration_minutes}min
                                  </span>
                                )}
                                {activity.attendees && activity.attendees.length > 0 && (
                                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Users className="h-3 w-3" />
                                    {activity.attendees.length}
                                  </span>
                                )}
                                {activity.transcript_url && (
                                  <Badge variant="secondary" className="text-xs">
                                    <Paperclip className="h-3 w-3 mr-1" />
                                    Transcript
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                {activity.content}
                              </p>
                              <div className="flex items-center gap-4 mt-2">
                                <span className="text-xs text-muted-foreground">
                                  {format(new Date(activity.created_at), "MMM d, yyyy 'at' h:mm a")}
                                </span>
                                {actionStats.total > 0 && (
                                  <span className={cn(
                                    "text-xs flex items-center gap-1",
                                    actionStats.completed === actionStats.total
                                      ? "text-green-600"
                                      : "text-orange-600"
                                  )}>
                                    <CheckCircle2 className="h-3 w-3" />
                                    {actionStats.completed}/{actionStats.total} actions
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="shrink-0">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                          </div>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                          <div className="mt-4 pt-4 border-t border-border space-y-4">
                            {/* Full content */}
                            <div>
                              <Label className="text-xs text-muted-foreground">Details</Label>
                              <p className="text-sm mt-1 whitespace-pre-wrap">{activity.content}</p>
                            </div>

                            {/* Attendees */}
                            {activity.attendees && activity.attendees.length > 0 && (
                              <div>
                                <Label className="text-xs text-muted-foreground">Attendees</Label>
                                <div className="flex flex-wrap gap-2 mt-1">
                                  {activity.attendees.map((attendee, idx) => (
                                    <Badge key={idx} variant="secondary">{attendee}</Badge>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Transcript link */}
                            {activity.transcript_url && (
                              <div>
                                <Label className="text-xs text-muted-foreground">Transcript</Label>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-1"
                                  onClick={async () => {
                                    const { data } = await supabase.storage
                                      .from("transcripts")
                                      .createSignedUrl(activity.transcript_url!, 3600);
                                    if (data?.signedUrl) {
                                      window.open(data.signedUrl, "_blank");
                                    }
                                  }}
                                >
                                  <Paperclip className="h-4 w-4 mr-2" />
                                  View Transcript
                                </Button>
                              </div>
                            )}

                            {/* Action Items */}
                            {activity.action_items && activity.action_items.length > 0 && (
                              <div>
                                <Label className="text-xs text-muted-foreground">Action Items</Label>
                                <div className="space-y-2 mt-2">
                                  {activity.action_items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="flex items-center gap-3 p-2 rounded-md bg-muted/50"
                                    >
                                      <Checkbox
                                        checked={item.completed}
                                        onCheckedChange={() => toggleActionItemComplete(activity, item.id)}
                                      />
                                      <span className={cn(
                                        "text-sm flex-1",
                                        item.completed && "line-through text-muted-foreground"
                                      )}>
                                        {item.text}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </CollapsibleContent>
                      </div>
                    </div>
                  </Collapsible>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>

      {/* Add Activity Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log Activity</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Activity Type */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Activity Type</Label>
                <Select
                  value={formData.activity_type}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, activity_type: v }))}
                >
                  <SelectTrigger>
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
              <div className="space-y-2">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  placeholder="30"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData(prev => ({ ...prev, duration_minutes: e.target.value }))}
                />
              </div>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>Title (optional)</Label>
              <Input
                placeholder="e.g., Discovery call with VP Engineering"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <Label>Details / Notes</Label>
              <Textarea
                placeholder="Key discussion points, outcomes, decisions made..."
                value={formData.content}
                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                className="min-h-[120px]"
              />
            </div>

            {/* Attendees */}
            <div className="space-y-2">
              <Label>Attendees (comma separated)</Label>
              <Input
                placeholder="John Smith, Sarah Chen, Mike Johnson"
                value={formData.attendees}
                onChange={(e) => setFormData(prev => ({ ...prev, attendees: e.target.value }))}
              />
            </div>

            {/* Transcript Upload */}
            <div className="space-y-2">
              <Label>Transcript / Recording</Label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.pdf,.doc,.docx,.vtt,.srt"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFile}
                >
                  {uploadingFile ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 mr-2" />
                  )}
                  Upload Transcript
                </Button>
                {formData.transcript_url && (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      <Paperclip className="h-3 w-3 mr-1" />
                      File uploaded
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setFormData(prev => ({ ...prev, transcript_url: null }))}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Action Items */}
            <div className="space-y-2">
              <Label>Action Items</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add an action item..."
                  value={newActionItem}
                  onChange={(e) => setNewActionItem(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addActionItem())}
                />
                <Button type="button" variant="outline" onClick={addActionItem}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.action_items.length > 0 && (
                <div className="space-y-2 mt-2">
                  {formData.action_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/50"
                    >
                      <div className="flex items-center gap-2">
                        <Circle className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{item.text}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => removeActionItem(item.id)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setIsDialogOpen(false); }}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={addMutation.isPending}>
              {addMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Log Activity
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}