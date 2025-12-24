import { useParams, Link } from "react-router-dom";
import { 
  Building2, 
  Globe, 
  MapPin, 
  Users, 
  DollarSign, 
  Calendar,
  ExternalLink,
  Network,
  ArrowLeft
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

// Placeholder data
const accountData = {
  id: "1",
  name: "Acme Corporation",
  website: "www.acme.com",
  industry: "Technology",
  employees: "5,000-10,000",
  revenue: "$500M - $1B",
  location: "San Francisco, CA",
  stage: "Negotiation",
  value: "$450,000",
  health: "healthy",
  description: "Acme Corporation is a leading technology company specializing in enterprise software solutions.",
};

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

const AccountDetail = () => {
  const { id } = useParams();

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
              <h1 className="text-2xl font-semibold text-foreground">{accountData.name}</h1>
              <Badge variant="outline" className="bg-status-won/10 text-status-won border-status-won/20">
                {accountData.stage}
              </Badge>
            </div>
            <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {accountData.website}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {accountData.location}
              </span>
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

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <DollarSign className="h-4 w-4" />
              Pipeline Value
            </div>
            <p className="text-xl font-semibold mt-1">{accountData.value}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Users className="h-4 w-4" />
              Contacts
            </div>
            <p className="text-xl font-semibold mt-1">{contacts.length}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Building2 className="h-4 w-4" />
              Employees
            </div>
            <p className="text-xl font-semibold mt-1">{accountData.employees}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="h-4 w-4" />
              Last Activity
            </div>
            <p className="text-xl font-semibold mt-1">2 days ago</p>
          </CardContent>
        </Card>
      </div>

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
