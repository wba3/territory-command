import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Loader2, Users } from "lucide-react";
import { Contact, PersonaType, SeniorityLevel, RelationshipDots } from "./ContactCard";

interface ContactFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
  contacts?: Contact[]; // All contacts for "Reports To" dropdown
  onSubmit: (data: Partial<Contact>) => Promise<void>;
  isLoading?: boolean;
}

const personaOptions: { value: PersonaType; label: string }[] = [
  { value: "economic_buyer", label: "Economic Buyer" },
  { value: "champion", label: "Champion" },
  { value: "technical_buyer", label: "Technical Buyer" },
  { value: "coach", label: "Coach" },
  { value: "blocker", label: "Blocker" },
  { value: "influencer", label: "Influencer" },
  { value: "user", label: "User" },
  { value: "unknown", label: "Unknown" },
];

const seniorityOptions: { value: SeniorityLevel; label: string }[] = [
  { value: "c_level", label: "C-Level" },
  { value: "vp", label: "VP" },
  { value: "director", label: "Director" },
  { value: "manager", label: "Manager" },
  { value: "individual_contributor", label: "Individual Contributor" },
];

export const ContactFormDialog = ({
  open,
  onOpenChange,
  contact,
  contacts = [],
  onSubmit,
  isLoading,
}: ContactFormDialogProps) => {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    linkedin_url: "",
    title: "",
    department: "",
    seniority_level: "" as SeniorityLevel | "",
    persona_type: "unknown" as PersonaType,
    relationship_strength: 0,
    engagement_notes: "",
    reports_to: null as string | null,
  });

  // Filter out current contact from the "Reports To" options to prevent self-reference
  const reportsToOptions = contacts.filter((c) => c.id !== contact?.id);

  useEffect(() => {
    if (contact) {
      setFormData({
        first_name: contact.first_name || "",
        last_name: contact.last_name || "",
        email: contact.email || "",
        phone: contact.phone || "",
        linkedin_url: contact.linkedin_url || "",
        title: contact.title || "",
        department: contact.department || "",
        seniority_level: contact.seniority_level || "",
        persona_type: contact.persona_type || "unknown",
        relationship_strength: contact.relationship_strength || 0,
        engagement_notes: contact.engagement_notes || "",
        reports_to: contact.reports_to || null,
      });
    } else {
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        linkedin_url: "",
        title: "",
        department: "",
        seniority_level: "",
        persona_type: "unknown",
        relationship_strength: 0,
        engagement_notes: "",
        reports_to: null,
      });
    }
  }, [contact, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      ...formData,
      seniority_level: formData.seniority_level || null,
      reports_to: formData.reports_to || null,
    });
  };

  const getContactDisplayName = (c: Contact) => {
    const name = [c.first_name, c.last_name].filter(Boolean).join(" ");
    return name || "Unknown";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{contact ? "Edit Contact" : "Add Contact"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Name Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">First Name</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                placeholder="John"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                placeholder="Doe"
              />
            </div>
          </div>

          {/* Title & Department */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="VP of Engineering"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={formData.department}
                onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
                placeholder="Engineering"
              />
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="john@company.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+1 (555) 123-4567"
              />
            </div>
          </div>

          {/* LinkedIn */}
          <div className="space-y-2">
            <Label htmlFor="linkedin_url">LinkedIn URL</Label>
            <Input
              id="linkedin_url"
              value={formData.linkedin_url}
              onChange={(e) => setFormData((prev) => ({ ...prev, linkedin_url: e.target.value }))}
              placeholder="https://linkedin.com/in/johndoe"
            />
          </div>

          {/* Seniority & Persona */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Seniority Level</Label>
              <Select
                value={formData.seniority_level}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, seniority_level: value as SeniorityLevel }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  {seniorityOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Persona Type (MEDDICC)</Label>
              <Select
                value={formData.persona_type}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, persona_type: value as PersonaType }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select persona" />
                </SelectTrigger>
                <SelectContent>
                  {personaOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Reports To */}
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Reports To
            </Label>
            <Select
              value={formData.reports_to || "none"}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, reports_to: value === "none" ? null : value }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select manager (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  <span className="text-muted-foreground">No manager (top of hierarchy)</span>
                </SelectItem>
                {reportsToOptions.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center gap-2">
                      <span>{getContactDisplayName(c)}</span>
                      {c.title && (
                        <span className="text-muted-foreground text-xs">• {c.title}</span>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Select who this contact reports to in order to build the org hierarchy
            </p>
          </div>

          {/* Relationship Strength */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Relationship Strength</Label>
              <RelationshipDots strength={formData.relationship_strength} />
            </div>
            <Slider
              value={[formData.relationship_strength]}
              onValueChange={([value]) =>
                setFormData((prev) => ({ ...prev, relationship_strength: value }))
              }
              max={5}
              min={0}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Unknown</span>
              <span>Aware</span>
              <span>Engaged</span>
              <span>Supporter</span>
              <span>Advocate</span>
              <span>Champion</span>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="engagement_notes">Engagement Notes</Label>
            <Textarea
              id="engagement_notes"
              value={formData.engagement_notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, engagement_notes: e.target.value }))}
              placeholder="Key insights, history, preferences..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {contact ? "Save Changes" : "Add Contact"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ContactFormDialog;
