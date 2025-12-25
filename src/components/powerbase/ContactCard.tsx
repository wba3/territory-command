import { useDraggable } from "@dnd-kit/core";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Maximize2 } from "lucide-react";

export type PersonaType =
  | "economic_buyer" 
  | "champion" 
  | "technical_buyer" 
  | "coach" 
  | "blocker" 
  | "influencer" 
  | "user" 
  | "unknown";

export type SeniorityLevel = 
  | "c_level" 
  | "vp" 
  | "director" 
  | "manager" 
  | "individual_contributor";

export interface Contact {
  id: string;
  account_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  title: string | null;
  department: string | null;
  seniority_level: SeniorityLevel | null;
  persona_type: PersonaType;
  relationship_strength: number;
  last_contact_date: string | null;
  engagement_notes: string | null;
  reports_to: string | null;
  org_chart_position: { x: number; y: number };
  source: string;
  created_at: string;
  updated_at: string;
}

const personaLabels: Record<PersonaType, string> = {
  economic_buyer: "Economic Buyer",
  champion: "Champion",
  technical_buyer: "Technical Buyer",
  coach: "Coach",
  blocker: "Blocker",
  influencer: "Influencer",
  user: "User",
  unknown: "Unknown",
};

const personaColors: Record<PersonaType, string> = {
  economic_buyer: "bg-primary/10 text-primary border-primary/30",
  champion: "bg-status-won/10 text-status-won border-status-won/30",
  technical_buyer: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  coach: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  blocker: "bg-status-at-risk/10 text-status-at-risk border-status-at-risk/30",
  influencer: "bg-status-active/10 text-status-active border-status-active/30",
  user: "bg-muted text-muted-foreground border-border",
  unknown: "bg-muted text-muted-foreground border-border",
};

export const getPersonaLabel = (persona: PersonaType) => personaLabels[persona];
export const getPersonaColor = (persona: PersonaType) => personaColors[persona];

interface ContactCardProps {
  contact: Contact;
  onExpand?: () => void;
  isDragging?: boolean;
  compact?: boolean;
}

export const RelationshipDots = ({ strength }: { strength: number }) => {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((level) => (
        <div
          key={level}
          className={cn(
            "h-2 w-2 rounded-full transition-colors",
            level <= strength 
              ? "bg-primary" 
              : "bg-muted-foreground/20"
          )}
        />
      ))}
    </div>
  );
};

export const ContactCard = ({ contact, onExpand, isDragging, compact }: ContactCardProps) => {
  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(" ") || "Unknown";
  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleExpandClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onExpand?.();
  };

  return (
    <div
      className={cn(
        "relative flex flex-col items-center p-4 rounded-xl border-2 bg-card transition-all hover:shadow-md",
        getPersonaColor(contact.persona_type),
        isDragging && "opacity-50 shadow-lg",
        compact ? "min-w-[140px] p-3" : "min-w-[160px]"
      )}
    >
      {onExpand && (
        <button
          onClick={handleExpandClick}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80 hover:bg-background text-muted-foreground hover:text-foreground transition-colors shadow-sm"
          aria-label="View contact details"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      )}
      <Avatar className={cn("mb-2", compact ? "h-10 w-10" : "h-12 w-12")}>
        <AvatarFallback className="bg-background text-foreground text-sm">
          {initials}
        </AvatarFallback>
      </Avatar>
      <p className={cn("font-medium text-foreground text-center", compact ? "text-xs" : "text-sm")}>
        {fullName}
      </p>
      <p className={cn("text-muted-foreground text-center", compact ? "text-[10px]" : "text-xs")}>
        {contact.title || "No title"}
      </p>
      <div className="mt-2 flex flex-col items-center gap-1.5">
        <Badge variant="outline" className="text-xs">
          {getPersonaLabel(contact.persona_type)}
        </Badge>
        <RelationshipDots strength={contact.relationship_strength} />
      </div>
    </div>
  );
};

interface DraggableContactCardProps {
  contact: Contact;
  onClick?: () => void;
}

export const DraggableContactCard = ({ contact, onClick }: DraggableContactCardProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: contact.id,
    data: contact,
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: isDragging ? 50 : undefined,
      }
    : undefined;

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes}
    >
      <ContactCard contact={contact} onExpand={onClick} isDragging={isDragging} />
    </div>
  );
};

export default ContactCard;
