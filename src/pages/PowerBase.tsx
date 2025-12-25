import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Plus, Users, ZoomIn, ZoomOut, Loader2, Trash2, Upload, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { OrgChart } from "@/components/powerbase/OrgChart";
import { ContactFormDialog } from "@/components/powerbase/ContactFormDialog";
import { Contact, PersonaType, getPersonaLabel } from "@/components/powerbase/ContactCard";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { RelationshipDots, getPersonaColor } from "@/components/powerbase/ContactCard";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { BulkImportDialog, ParsedContact } from "@/components/powerbase/BulkImportDialog";
const PowerBase = () => {
  const { id: accountId } = useParams();
  const queryClient = useQueryClient();
  const [zoom, setZoom] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Fetch account
  const { data: account } = useQuery({
    queryKey: ["account", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts")
        .select("*")
        .eq("id", accountId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!accountId,
  });

  // Fetch contacts
  const { data: contacts = [], isLoading } = useQuery({
    queryKey: ["contacts", accountId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .eq("account_id", accountId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []).map((c) => ({
        ...c,
        persona_type: c.persona_type as PersonaType,
        org_chart_position: (c.org_chart_position as { x: number; y: number }) || { x: 0, y: 0 },
      })) as Contact[];
    },
    enabled: !!accountId,
  });

  // Create contact
  const createMutation = useMutation({
    mutationFn: async (data: Partial<Contact>) => {
      const { error } = await supabase.from("contacts").insert({
        account_id: accountId,
        ...data,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
      setIsFormOpen(false);
      toast({ title: "Contact added" });
    },
    onError: () => {
      toast({ title: "Failed to add contact", variant: "destructive" });
    },
  });

  // Update contact
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Contact> }) => {
      const { error } = await supabase.from("contacts").update(data).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
      setIsFormOpen(false);
      setSelectedContact(null);
      toast({ title: "Contact updated" });
    },
    onError: () => {
      toast({ title: "Failed to update contact", variant: "destructive" });
    },
  });

  // Delete contact
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("contacts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
      setIsSheetOpen(false);
      setSelectedContact(null);
      toast({ title: "Contact deleted" });
    },
    onError: () => {
      toast({ title: "Failed to delete contact", variant: "destructive" });
    },
  });

  // Update position
  const updatePositionMutation = useMutation({
    mutationFn: async ({ id, position }: { id: string; position: { x: number; y: number } }) => {
      const { error } = await supabase
        .from("contacts")
        .update({ org_chart_position: position })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
    },
  });

  // Enrich contact from LinkedIn
  const enrichMutation = useMutation({
    mutationFn: async (contact: Contact) => {
      if (!contact.linkedin_url) {
        throw new Error("No LinkedIn URL available for this contact");
      }
      const { data, error } = await supabase.functions.invoke("enrich-contact", {
        body: { contactId: contact.id, linkedinUrl: contact.linkedin_url },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
      const enrichedCount = data?.enrichedFields?.length || 0;
      toast({ 
        title: "Contact enriched", 
        description: enrichedCount > 0 
          ? `Updated ${enrichedCount} field(s) from LinkedIn` 
          : "No new information found" 
      });
    },
    onError: (error: Error) => {
      toast({ 
        title: "Enrichment failed", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  // Bulk import
  const handleBulkImport = async (contacts: ParsedContact[]): Promise<{ success: number; errors: string[] }> => {
    const results = { success: 0, errors: [] as string[] };

    for (const contact of contacts) {
      try {
        const { error } = await supabase.from("contacts").insert({
          account_id: accountId,
          ...contact,
          source: "csv_import",
        });
        if (error) {
          results.errors.push(`${contact.first_name || ""} ${contact.last_name || ""}: ${error.message}`);
        } else {
          results.success++;
        }
      } catch (err) {
        results.errors.push(`${contact.first_name || ""} ${contact.last_name || ""}: Unknown error`);
      }
    }

    queryClient.invalidateQueries({ queryKey: ["contacts", accountId] });
    return results;
  };

  const handleFormSubmit = async (data: Partial<Contact>) => {
    if (selectedContact) {
      await updateMutation.mutateAsync({ id: selectedContact.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  const handleContactClick = (contact: Contact) => {
    setSelectedContact(contact);
    setIsSheetOpen(true);
  };

  const handleEditClick = () => {
    setIsSheetOpen(false);
    setIsFormOpen(true);
  };

  const handleDragEnd = (contactId: string, newPosition: { x: number; y: number }) => {
    updatePositionMutation.mutate({ id: contactId, position: newPosition });
  };

  // Calculate summary stats
  const stats = contacts.reduce(
    (acc, c) => {
      acc[c.persona_type] = (acc[c.persona_type] || 0) + 1;
      return acc;
    },
    {} as Record<PersonaType, number>
  );

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild className="gap-2">
        <Link to={`/account/${accountId}`}>
          <ArrowLeft className="h-4 w-4" />
          Back to {account?.name || "Account"}
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Power Base Map</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {account?.name} • {contacts.length} contacts
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => setIsImportOpen(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={() => { setSelectedContact(null); setIsFormOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Legend */}
      <Card className="border-border">
        <CardContent className="pt-4">
          <div className="flex items-center gap-6 text-sm flex-wrap">
            <span className="text-muted-foreground">Persona Type:</span>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-status-won" />
              <span>Champion</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-primary" />
              <span>Economic Buyer</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-purple-500" />
              <span>Technical Buyer</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-status-active" />
              <span>Influencer</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-status-at-risk" />
              <span>Blocker</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-muted-foreground" />
              <span>Unknown</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Org Chart */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Organization Chart
          </CardTitle>
          <CardDescription>
            Click on a person to view details. Drag to reposition.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div style={{ transform: `scale(${zoom})`, transformOrigin: "top center", transition: "transform 0.2s" }}>
              <OrgChart
                contacts={contacts}
                onContactClick={handleContactClick}
                onDragEnd={handleDragEnd}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border">
          <CardHeader>
            <CardTitle>Relationship Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Champions</span>
                <span className="font-medium">{stats.champion || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Economic Buyers</span>
                <span className="font-medium">{stats.economic_buyer || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Technical Buyers</span>
                <span className="font-medium">{stats.technical_buyer || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Influencers</span>
                <span className="font-medium">{stats.influencer || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Blockers</span>
                <span className="font-medium text-status-at-risk">{stats.blocker || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unknown</span>
                <span className="font-medium">{stats.unknown || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Coverage Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              {!stats.champion && (
                <div className="p-3 rounded-lg bg-status-at-risk/10 border border-status-at-risk/20">
                  <p className="font-medium text-status-at-risk">No Champion Identified</p>
                  <p className="text-muted-foreground mt-1">Identify and develop an internal champion</p>
                </div>
              )}
              {!stats.economic_buyer && (
                <div className="p-3 rounded-lg bg-status-active/10 border border-status-active/20">
                  <p className="font-medium text-status-active">No Economic Buyer Mapped</p>
                  <p className="text-muted-foreground mt-1">Identify who controls the budget</p>
                </div>
              )}
              {stats.blocker && stats.blocker > 0 && (
                <div className="p-3 rounded-lg bg-status-at-risk/10 border border-status-at-risk/20">
                  <p className="font-medium text-status-at-risk">Blockers Present</p>
                  <p className="text-muted-foreground mt-1">{stats.blocker} blocker(s) - develop mitigation strategy</p>
                </div>
              )}
              {stats.champion && stats.economic_buyer && !stats.blocker && (
                <div className="p-3 rounded-lg bg-status-won/10 border border-status-won/20">
                  <p className="font-medium text-status-won">Strong Coverage</p>
                  <p className="text-muted-foreground mt-1">Champion and Economic Buyer identified</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Import Dialog */}
      <BulkImportDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        onImport={handleBulkImport}
      />

      {/* Contact Form Dialog */}
      <ContactFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        contact={selectedContact}
        contacts={contacts}
        onSubmit={handleFormSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Contact Detail Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-[400px] sm:w-[540px]">
          {selectedContact && (
            <>
              <SheetHeader>
                <SheetTitle>
                  {[selectedContact.first_name, selectedContact.last_name].filter(Boolean).join(" ") || "Unknown"}
                </SheetTitle>
                <SheetDescription>{selectedContact.title || "No title"}</SheetDescription>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                {/* Persona & Relationship */}
                <div className="flex items-center gap-4">
                  <Badge className={getPersonaColor(selectedContact.persona_type)}>
                    {getPersonaLabel(selectedContact.persona_type)}
                  </Badge>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Relationship:</span>
                    <RelationshipDots strength={selectedContact.relationship_strength} />
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-3">
                  {selectedContact.email && (
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <a href={`mailto:${selectedContact.email}`} className="text-primary hover:underline">
                        {selectedContact.email}
                      </a>
                    </div>
                  )}
                  {selectedContact.phone && (
                    <div>
                      <p className="text-xs text-muted-foreground">Phone</p>
                      <p>{selectedContact.phone}</p>
                    </div>
                  )}
                  {selectedContact.linkedin_url && (
                    <div>
                      <p className="text-xs text-muted-foreground">LinkedIn</p>
                      <a
                        href={selectedContact.linkedin_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        View Profile
                      </a>
                    </div>
                  )}
                  {selectedContact.department && (
                    <div>
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p>{selectedContact.department}</p>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {selectedContact.engagement_notes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Engagement Notes</p>
                    <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedContact.engagement_notes}</p>
                  </div>
                )}
              </div>

              <SheetFooter className="mt-8 flex-wrap gap-2">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Contact?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently remove this contact from the power base.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteMutation.mutate(selectedContact.id)}>
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                {selectedContact.linkedin_url && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => enrichMutation.mutate(selectedContact)}
                    disabled={enrichMutation.isPending}
                  >
                    {enrichMutation.isPending ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    Enrich from LinkedIn
                  </Button>
                )}
                <Button onClick={handleEditClick}>Edit Contact</Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default PowerBase;
