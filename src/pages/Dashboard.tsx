import { Building2, DollarSign, Users, TrendingUp, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

// Placeholder data
const stats = [
  {
    title: "Total Accounts",
    value: "40",
    change: "+2",
    changeType: "positive" as const,
    icon: Building2,
  },
  {
    title: "Pipeline Value",
    value: "$4.2M",
    change: "+12%",
    changeType: "positive" as const,
    icon: DollarSign,
  },
  {
    title: "Active Contacts",
    value: "156",
    change: "+8",
    changeType: "positive" as const,
    icon: Users,
  },
  {
    title: "Win Rate",
    value: "34%",
    change: "-2%",
    changeType: "negative" as const,
    icon: TrendingUp,
  },
];

const accounts = [
  { id: "1", name: "Acme Corporation", industry: "Technology", stage: "Negotiation", value: "$450K", health: "healthy" },
  { id: "2", name: "Global Industries", industry: "Manufacturing", stage: "Discovery", value: "$320K", health: "at-risk" },
  { id: "3", name: "Tech Dynamics", industry: "Software", stage: "Proposal", value: "$280K", health: "healthy" },
  { id: "4", name: "Enterprise Solutions", industry: "Consulting", stage: "Qualified", value: "$175K", health: "neutral" },
  { id: "5", name: "Pacific Holdings", industry: "Finance", stage: "Closed Won", value: "$520K", health: "won" },
];

const getHealthBadge = (health: string) => {
  switch (health) {
    case "healthy":
      return <Badge variant="outline" className="bg-status-won/10 text-status-won border-status-won/20">Healthy</Badge>;
    case "at-risk":
      return <Badge variant="outline" className="bg-status-at-risk/10 text-status-at-risk border-status-at-risk/20">At Risk</Badge>;
    case "won":
      return <Badge variant="outline" className="bg-status-won/10 text-status-won border-status-won/20">Won</Badge>;
    default:
      return <Badge variant="outline" className="bg-status-inactive/10 text-status-inactive border-status-inactive/20">Neutral</Badge>;
  }
};

const Dashboard = () => {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Territory Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Q4 2024 • 40 accounts in territory
          </p>
        </div>
        <Button>
          Add Account
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-border">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {stat.changeType === "positive" ? (
                  <ArrowUpRight className="h-3 w-3 text-status-won" />
                ) : (
                  <ArrowDownRight className="h-3 w-3 text-status-at-risk" />
                )}
                <span
                  className={`text-xs ${
                    stat.changeType === "positive"
                      ? "text-status-won"
                      : "text-status-at-risk"
                  }`}
                >
                  {stat.change} from last quarter
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Accounts Table */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Account Portfolio</CardTitle>
          <CardDescription>
            Your active enterprise accounts and their current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Account</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Industry</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Stage</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Value</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Health</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 px-4">
                      <Link to={`/account/${account.id}`} className="font-medium text-foreground hover:text-primary transition-colors">
                        {account.name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{account.industry}</td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">{account.stage}</td>
                    <td className="py-3 px-4 text-sm font-medium">{account.value}</td>
                    <td className="py-3 px-4">{getHealthBadge(account.health)}</td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/account/${account.id}`}>View</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
