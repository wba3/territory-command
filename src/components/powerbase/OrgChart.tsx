import { useMemo } from "react";
import { DndContext, DragEndEvent, useDraggable, useDroppable } from "@dnd-kit/core";
import { Contact, DraggableContactCard, ContactCard } from "./ContactCard";
import { cn } from "@/lib/utils";

interface OrgChartProps {
  contacts: Contact[];
  onContactClick: (contact: Contact) => void;
  onDragEnd: (contactId: string, newPosition: { x: number; y: number }) => void;
}

// Build hierarchy from contacts based on reports_to
const buildHierarchy = (contacts: Contact[]) => {
  const contactMap = new Map(contacts.map((c) => [c.id, c]));
  const roots: Contact[] = [];
  const children: Map<string, Contact[]> = new Map();

  contacts.forEach((contact) => {
    if (!contact.reports_to || !contactMap.has(contact.reports_to)) {
      roots.push(contact);
    } else {
      const existing = children.get(contact.reports_to) || [];
      existing.push(contact);
      children.set(contact.reports_to, existing);
    }
  });

  // Sort by seniority
  const seniorityOrder = ["c_level", "vp", "director", "manager", "individual_contributor"];
  const sortBySeniority = (a: Contact, b: Contact) => {
    const aIdx = seniorityOrder.indexOf(a.seniority_level || "individual_contributor");
    const bIdx = seniorityOrder.indexOf(b.seniority_level || "individual_contributor");
    return aIdx - bIdx;
  };

  roots.sort(sortBySeniority);
  children.forEach((childList) => childList.sort(sortBySeniority));

  return { roots, children };
};

interface NodeProps {
  contact: Contact;
  children: Map<string, Contact[]>;
  onContactClick: (contact: Contact) => void;
  depth: number;
}

const OrgNode = ({ contact, children, onContactClick, depth }: NodeProps) => {
  const childContacts = children.get(contact.id) || [];

  return (
    <div className="flex flex-col items-center">
      <DraggableContactCard contact={contact} onClick={() => onContactClick(contact)} />
      
      {childContacts.length > 0 && (
        <>
          {/* Vertical connector */}
          <div className="w-px h-6 bg-border" />
          
          {/* Horizontal line spanning children */}
          {childContacts.length > 1 && (
            <div 
              className="h-px bg-border" 
              style={{ width: `${Math.max(1, childContacts.length - 1) * 180}px` }} 
            />
          )}
          
          {/* Children */}
          <div className="flex items-start gap-4">
            {childContacts.map((child) => (
              <div key={child.id} className="flex flex-col items-center">
                <div className="w-px h-4 bg-border" />
                <OrgNode
                  contact={child}
                  children={children}
                  onContactClick={onContactClick}
                  depth={depth + 1}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const OrgChart = ({ contacts, onContactClick, onDragEnd }: OrgChartProps) => {
  const { roots, children } = useMemo(() => buildHierarchy(contacts), [contacts]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, delta } = event;
    if (!delta) return;

    const contact = contacts.find((c) => c.id === active.id);
    if (!contact) return;

    const newPosition = {
      x: (contact.org_chart_position?.x || 0) + delta.x,
      y: (contact.org_chart_position?.y || 0) + delta.y,
    };

    onDragEnd(contact.id, newPosition);
  };

  if (contacts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <p className="text-lg">No contacts yet</p>
        <p className="text-sm mt-1">Add your first contact to start building the org chart</p>
      </div>
    );
  }

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex flex-col items-center py-8 overflow-x-auto min-h-[400px]">
        {/* Top-level contacts (no manager) */}
        <div className="flex items-start gap-8">
          {roots.map((contact) => (
            <OrgNode
              key={contact.id}
              contact={contact}
              children={children}
              onContactClick={onContactClick}
              depth={0}
            />
          ))}
        </div>
      </div>
    </DndContext>
  );
};

export default OrgChart;
