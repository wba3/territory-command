import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { PersonaType, SeniorityLevel } from "./ContactCard";

interface BulkImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (contacts: ParsedContact[]) => Promise<{ success: number; errors: string[] }>;
}

export interface ParsedContact {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  title: string | null;
  department: string | null;
  seniority_level: SeniorityLevel | null;
  persona_type: PersonaType;
}

// Normalize persona from various formats
function normalizePersona(value: string): PersonaType {
  if (!value) return "unknown";
  const lower = value.toLowerCase().trim();
  if (lower.includes("economic") || lower.includes("buyer")) return "economic_buyer";
  if (lower.includes("champion")) return "champion";
  if (lower.includes("technical")) return "technical_buyer";
  if (lower.includes("coach")) return "coach";
  if (lower.includes("blocker")) return "blocker";
  if (lower.includes("influencer")) return "influencer";
  if (lower.includes("user")) return "user";
  return "unknown";
}

// Normalize seniority from various formats
function normalizeSeniority(value: string): SeniorityLevel | null {
  if (!value) return null;
  const lower = value.toLowerCase().trim();
  if (lower.includes("c-level") || lower.includes("c_level") || lower.includes("ceo") || lower.includes("cfo") || lower.includes("cto") || lower.includes("coo") || lower.includes("chief")) return "c_level";
  if (lower.includes("vp") || lower.includes("vice president")) return "vp";
  if (lower.includes("director")) return "director";
  if (lower.includes("manager") || lower.includes("head")) return "manager";
  if (lower.includes("individual") || lower.includes("ic") || lower.includes("contributor")) return "individual_contributor";
  return null;
}

// Parse CSV handling quoted fields
function parseCSV(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if ((char === "\n" || (char === "\r" && nextChar === "\n")) && !inQuotes) {
      if (char === "\r") i++;
      currentRow.push(currentField.trim());
      if (currentRow.length > 1 || currentRow[0] !== "") {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else if (char !== "\r") {
      currentField += char;
    }
  }

  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows;
}

// Detect column mapping from headers
function detectColumnMapping(headers: string[]): Record<string, number> {
  const mapping: Record<string, number> = {};
  const normalized = headers.map((h) => h.toLowerCase().trim());

  // First name
  const firstNameIdx = normalized.findIndex((h) => 
    h === "first name" || h === "firstname" || h === "first_name" || h === "given name"
  );
  if (firstNameIdx >= 0) mapping.first_name = firstNameIdx;

  // Last name
  const lastNameIdx = normalized.findIndex((h) => 
    h === "last name" || h === "lastname" || h === "last_name" || h === "family name" || h === "surname"
  );
  if (lastNameIdx >= 0) mapping.last_name = lastNameIdx;

  // Full name (fallback if no first/last)
  const fullNameIdx = normalized.findIndex((h) => 
    h === "name" || h === "full name" || h === "fullname" || h === "contact name"
  );
  if (fullNameIdx >= 0 && mapping.first_name === undefined) mapping.full_name = fullNameIdx;

  // Email
  const emailIdx = normalized.findIndex((h) => 
    h.includes("email") || h === "e-mail"
  );
  if (emailIdx >= 0) mapping.email = emailIdx;

  // Phone
  const phoneIdx = normalized.findIndex((h) => 
    h.includes("phone") || h.includes("mobile") || h.includes("telephone")
  );
  if (phoneIdx >= 0) mapping.phone = phoneIdx;

  // LinkedIn
  const linkedinIdx = normalized.findIndex((h) => 
    h.includes("linkedin") || h.includes("profile url")
  );
  if (linkedinIdx >= 0) mapping.linkedin_url = linkedinIdx;

  // Title
  const titleIdx = normalized.findIndex((h) => 
    h === "title" || h === "job title" || h === "job_title" || h === "position" || h === "role"
  );
  if (titleIdx >= 0) mapping.title = titleIdx;

  // Department
  const deptIdx = normalized.findIndex((h) => 
    h === "department" || h === "dept" || h === "team" || h === "function"
  );
  if (deptIdx >= 0) mapping.department = deptIdx;

  // Company (for LinkedIn exports - we'll ignore this for now)
  const companyIdx = normalized.findIndex((h) => 
    h === "company" || h === "organization" || h === "company name"
  );
  if (companyIdx >= 0) mapping.company = companyIdx;

  // Seniority
  const seniorityIdx = normalized.findIndex((h) => 
    h.includes("seniority") || h.includes("level")
  );
  if (seniorityIdx >= 0) mapping.seniority_level = seniorityIdx;

  // Persona
  const personaIdx = normalized.findIndex((h) => 
    h.includes("persona") || h.includes("type") || h.includes("role type")
  );
  if (personaIdx >= 0) mapping.persona_type = personaIdx;

  return mapping;
}

// Parse contacts from CSV data
function parseContacts(rows: string[][], mapping: Record<string, number>): ParsedContact[] {
  const contacts: ParsedContact[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => !cell)) continue;

    let firstName: string | null = null;
    let lastName: string | null = null;

    // Handle full name splitting
    if (mapping.full_name !== undefined && row[mapping.full_name]) {
      const parts = row[mapping.full_name].split(" ");
      firstName = parts[0] || null;
      lastName = parts.slice(1).join(" ") || null;
    }

    if (mapping.first_name !== undefined) {
      firstName = row[mapping.first_name] || firstName;
    }
    if (mapping.last_name !== undefined) {
      lastName = row[mapping.last_name] || lastName;
    }

    // Skip rows with no name or email
    if (!firstName && !lastName && mapping.email !== undefined && !row[mapping.email]) {
      continue;
    }

    const contact: ParsedContact = {
      first_name: firstName,
      last_name: lastName,
      email: mapping.email !== undefined ? row[mapping.email] || null : null,
      phone: mapping.phone !== undefined ? row[mapping.phone] || null : null,
      linkedin_url: mapping.linkedin_url !== undefined ? row[mapping.linkedin_url] || null : null,
      title: mapping.title !== undefined ? row[mapping.title] || null : null,
      department: mapping.department !== undefined ? row[mapping.department] || null : null,
      seniority_level: mapping.seniority_level !== undefined 
        ? normalizeSeniority(row[mapping.seniority_level] || "")
        : null,
      persona_type: mapping.persona_type !== undefined 
        ? normalizePersona(row[mapping.persona_type] || "")
        : "unknown",
    };

    contacts.push(contact);
  }

  return contacts;
}

export const BulkImportDialog = ({ open, onOpenChange, onImport }: BulkImportDialogProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"upload" | "preview" | "importing" | "complete">("upload");
  const [parsedContacts, setParsedContacts] = useState<ParsedContact[]>([]);
  const [detectedMapping, setDetectedMapping] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{ success: number; errors: string[] } | null>(null);
  const [fileName, setFileName] = useState<string>("");

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const text = await file.text();
    const rows = parseCSV(text);
    
    if (rows.length < 2) {
      return;
    }

    const mapping = detectColumnMapping(rows[0]);
    setDetectedMapping(mapping);
    
    const contacts = parseContacts(rows, mapping);
    setParsedContacts(contacts);
    setStep("preview");
  };

  const handleImport = async () => {
    setStep("importing");
    setProgress(0);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 10, 90));
    }, 200);

    try {
      const result = await onImport(parsedContacts);
      clearInterval(interval);
      setProgress(100);
      setResults(result);
      setStep("complete");
    } catch (error) {
      clearInterval(interval);
      setResults({ success: 0, errors: ["Import failed"] });
      setStep("complete");
    }
  };

  const handleClose = () => {
    setStep("upload");
    setParsedContacts([]);
    setDetectedMapping({});
    setProgress(0);
    setResults(null);
    setFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onOpenChange(false);
  };

  const downloadTemplate = () => {
    const headers = [
      "First Name",
      "Last Name", 
      "Email",
      "Phone",
      "LinkedIn URL",
      "Title",
      "Department",
      "Seniority Level",
      "Persona Type",
    ];
    const example = [
      "John",
      "Smith",
      "john.smith@example.com",
      "+1 555-0123",
      "https://linkedin.com/in/johnsmith",
      "VP of Engineering",
      "Engineering",
      "VP",
      "Technical Buyer",
    ];
    
    const csv = [headers.join(","), example.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contacts-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Bulk Import Contacts
          </DialogTitle>
          <DialogDescription>
            Import contacts from a CSV file or LinkedIn Sales Navigator export.
          </DialogDescription>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">Click to upload or drag and drop</p>
              <p className="text-sm text-muted-foreground mt-1">
                CSV files from LinkedIn Sales Navigator or custom exports
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div>
                <p className="text-sm font-medium">Need a template?</p>
                <p className="text-xs text-muted-foreground">Download our CSV template to get started</p>
              </div>
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download className="h-4 w-4 mr-2" />
                Template
              </Button>
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Supported columns:</strong></p>
              <p>First Name, Last Name, Email, Phone, LinkedIn URL, Title, Department, Seniority Level, Persona Type</p>
              <p className="mt-2"><strong>LinkedIn exports:</strong> We automatically map common LinkedIn Sales Navigator column names.</p>
            </div>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{fileName}</p>
                <p className="text-sm text-muted-foreground">{parsedContacts.length} contacts found</p>
              </div>
              <Badge variant="outline" className="text-status-won border-status-won">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Ready
              </Badge>
            </div>

            <div className="text-xs text-muted-foreground">
              <p><strong>Detected columns:</strong> {Object.keys(detectedMapping).join(", ") || "None"}</p>
            </div>

            <ScrollArea className="h-[200px] border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted sticky top-0">
                  <tr>
                    <th className="p-2 text-left font-medium">Name</th>
                    <th className="p-2 text-left font-medium">Title</th>
                    <th className="p-2 text-left font-medium">Email</th>
                    <th className="p-2 text-left font-medium">Persona</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedContacts.slice(0, 50).map((contact, idx) => (
                    <tr key={idx} className="border-t border-border">
                      <td className="p-2">
                        {[contact.first_name, contact.last_name].filter(Boolean).join(" ") || "-"}
                      </td>
                      <td className="p-2 text-muted-foreground">{contact.title || "-"}</td>
                      <td className="p-2 text-muted-foreground">{contact.email || "-"}</td>
                      <td className="p-2">
                        <Badge variant="outline" className="text-xs">
                          {contact.persona_type}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedContacts.length > 50 && (
                <p className="p-2 text-xs text-muted-foreground text-center">
                  ...and {parsedContacts.length - 50} more
                </p>
              )}
            </ScrollArea>
          </div>
        )}

        {step === "importing" && (
          <div className="py-8 space-y-4">
            <div className="flex flex-col items-center">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="font-medium">Importing contacts...</p>
              <p className="text-sm text-muted-foreground">
                {Math.round((progress / 100) * parsedContacts.length)} of {parsedContacts.length}
              </p>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {step === "complete" && results && (
          <div className="py-6 space-y-4">
            <div className="flex flex-col items-center">
              {results.success > 0 ? (
                <CheckCircle2 className="h-12 w-12 text-status-won mb-3" />
              ) : (
                <AlertCircle className="h-12 w-12 text-status-at-risk mb-3" />
              )}
              <p className="text-lg font-medium">
                {results.success} contacts imported
              </p>
              {results.errors.length > 0 && (
                <p className="text-sm text-status-at-risk">
                  {results.errors.length} errors
                </p>
              )}
            </div>

            {results.errors.length > 0 && (
              <ScrollArea className="h-[100px] border border-status-at-risk/20 rounded-lg bg-status-at-risk/5">
                <div className="p-3 space-y-1">
                  {results.errors.map((error, idx) => (
                    <p key={idx} className="text-xs text-status-at-risk">{error}</p>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        )}

        <DialogFooter>
          {step === "upload" && (
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
          )}
          {step === "preview" && (
            <>
              <Button variant="outline" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button onClick={handleImport}>
                Import {parsedContacts.length} Contacts
              </Button>
            </>
          )}
          {step === "complete" && (
            <Button onClick={handleClose}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BulkImportDialog;
