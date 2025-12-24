import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Plus, Users, ZoomIn, ZoomOut } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

// Placeholder org structure
const orgData = {
  ceo: { id: "1", name: "James Miller", title: "CEO", relationship: "Unknown" },
  reports: [
    {
      id: "2",
      name: "Michael Roberts",
      title: "CTO",
      relationship: "Decision Maker",
      reports: [
        { id: "3", name: "Sarah Chen", title: "VP Engineering", relationship: "Champion" },
        { id: "4", name: "Emily Watson", title: "Director IT", relationship: "Influencer" },
      ],
    },
    {
      id: "5",
      name: "Lisa Park",
      title: "CFO",
      relationship: "Blocker",
      reports: [
        { id: "6", name: "David Kim", title: "VP Finance", relationship: "Unknown" },
      ],
    },
    {
      id: "7",
      name: "Tom Wilson",
      title: "COO",
      relationship: "Neutral",
      reports: [],
    },
  ],
};

const getRelationshipColor = (relationship: string) => {
  switch (relationship) {
    case "Champion":
      return "bg-status-won/10 text-status-won border-status-won/30";
    case "Decision Maker":
      return "bg-primary/10 text-primary border-primary/30";
    case "Influencer":
      return "bg-status-active/10 text-status-active border-status-active/30";
    case "Blocker":
      return "bg-status-at-risk/10 text-status-at-risk border-status-at-risk/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const PersonCard = ({ person }: { person: typeof orgData.ceo }) => (
  <div className={`flex flex-col items-center p-4 rounded-xl border-2 bg-card ${getRelationshipColor(person.relationship)} min-w-[160px]`}>
    <Avatar className="h-12 w-12 mb-2">
      <AvatarFallback className="bg-background text-foreground">
        {person.name.split(" ").map((n) => n[0]).join("")}
      </AvatarFallback>
    </Avatar>
    <p className="font-medium text-sm text-foreground text-center">{person.name}</p>
    <p className="text-xs text-muted-foreground text-center">{person.title}</p>
    <Badge variant="outline" className="mt-2 text-xs">
      {person.relationship}
    </Badge>
  </div>
);

const PowerBase = () => {
  const { id } = useParams();

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild className="gap-2">
        <Link to={`/account/${id}`}>
          <ArrowLeft className="h-4 w-4" />
          Back to Account
        </Link>
      </Button>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Power Base Map</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Organizational influence and relationship mapping
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon">
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Legend */}
      <Card className="border-border">
        <CardContent className="pt-4">
          <div className="flex items-center gap-6 text-sm">
            <span className="text-muted-foreground">Relationship:</span>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-status-won" />
              <span>Champion</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-primary" />
              <span>Decision Maker</span>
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
            Click on a person to view details or drag to reposition
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center py-8 overflow-x-auto">
            {/* CEO Level */}
            <PersonCard person={orgData.ceo} />
            
            {/* Connector Line */}
            <div className="w-px h-8 bg-border" />
            <div className="w-1/2 h-px bg-border" />
            
            {/* C-Suite Level */}
            <div className="flex items-start gap-8 mt-4">
              {orgData.reports.map((exec, idx) => (
                <div key={exec.id} className="flex flex-col items-center">
                  {/* Vertical connector */}
                  <div className="w-px h-4 bg-border" />
                  <PersonCard person={exec} />
                  
                  {/* Reports */}
                  {exec.reports.length > 0 && (
                    <>
                      <div className="w-px h-6 bg-border" />
                      <div className="flex items-start gap-4">
                        {exec.reports.map((report) => (
                          <div key={report.id} className="flex flex-col items-center">
                            <div className="w-px h-4 bg-border" />
                            <PersonCard person={report} />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Placeholder for interactive features */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-border">
          <CardHeader>
            <CardTitle>Relationship Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Champions</span>
                <span className="font-medium">1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Decision Makers</span>
                <span className="font-medium">1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Influencers</span>
                <span className="font-medium">1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Blockers</span>
                <span className="font-medium text-status-at-risk">1</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unknown</span>
                <span className="font-medium">3</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle>Recommended Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-lg bg-status-at-risk/10 border border-status-at-risk/20">
                <p className="font-medium text-status-at-risk">Address CFO Concerns</p>
                <p className="text-muted-foreground mt-1">Lisa Park flagged as blocker - schedule ROI discussion</p>
              </div>
              <div className="p-3 rounded-lg bg-muted">
                <p className="font-medium">Map Unknown Relationships</p>
                <p className="text-muted-foreground mt-1">3 contacts need relationship classification</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PowerBase;
