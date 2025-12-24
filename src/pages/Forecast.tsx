import { Calendar, DollarSign, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

// Placeholder forecast data
const forecastData = {
  quota: 5000000,
  committed: 2800000,
  bestCase: 4200000,
  pipeline: 6500000,
};

const weeklyDeals = [
  { id: "1", account: "Acme Corporation", value: 450000, closeDate: "2024-01-19", probability: 80, status: "commit" },
  { id: "2", account: "Tech Dynamics", value: 280000, closeDate: "2024-01-22", probability: 60, status: "best-case" },
  { id: "3", account: "Global Industries", value: 320000, closeDate: "2024-01-25", probability: 40, status: "pipeline" },
  { id: "4", account: "Enterprise Solutions", value: 175000, closeDate: "2024-01-18", probability: 90, status: "commit" },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case "commit":
      return <Badge className="bg-status-won text-white">Commit</Badge>;
    case "best-case":
      return <Badge className="bg-status-active text-white">Best Case</Badge>;
    default:
      return <Badge variant="outline">Pipeline</Badge>;
  }
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};

const Forecast = () => {
  const attainmentPercent = (forecastData.committed / forecastData.quota) * 100;
  const bestCasePercent = (forecastData.bestCase / forecastData.quota) * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Weekly Forecast</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Week of January 15, 2024 • Q4 FY2024
        </p>
      </div>

      {/* Forecast Summary */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Quota
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(forecastData.quota)}</p>
            <p className="text-xs text-muted-foreground mt-1">Annual target</p>
          </CardContent>
        </Card>

        <Card className="border-border border-l-4 border-l-status-won">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-status-won" />
              Committed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-status-won">{formatCurrency(forecastData.committed)}</p>
            <p className="text-xs text-muted-foreground mt-1">{attainmentPercent.toFixed(0)}% of quota</p>
          </CardContent>
        </Card>

        <Card className="border-border border-l-4 border-l-status-active">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-status-active" />
              Best Case
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-status-active">{formatCurrency(forecastData.bestCase)}</p>
            <p className="text-xs text-muted-foreground mt-1">{bestCasePercent.toFixed(0)}% of quota</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(forecastData.pipeline)}</p>
            <p className="text-xs text-muted-foreground mt-1">Total opportunity value</p>
          </CardContent>
        </Card>
      </div>

      {/* Attainment Progress */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Quota Attainment</CardTitle>
          <CardDescription>Progress toward annual quota target</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Committed</span>
              <span className="font-medium">{attainmentPercent.toFixed(0)}%</span>
            </div>
            <Progress value={attainmentPercent} className="h-3" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Best Case</span>
              <span className="font-medium">{bestCasePercent.toFixed(0)}%</span>
            </div>
            <Progress value={bestCasePercent} className="h-3 [&>div]:bg-status-active" />
          </div>
        </CardContent>
      </Card>

      {/* This Week's Deals */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Deals Closing This Week</CardTitle>
          <CardDescription>Opportunities with close dates in the next 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Account</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Value</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Close Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Probability</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Category</th>
                </tr>
              </thead>
              <tbody>
                {weeklyDeals.map((deal) => (
                  <tr key={deal.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="py-3 px-4 font-medium">{deal.account}</td>
                    <td className="py-3 px-4">{formatCurrency(deal.value)}</td>
                    <td className="py-3 px-4 text-muted-foreground">{deal.closeDate}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Progress value={deal.probability} className="h-2 w-16" />
                        <span className="text-sm text-muted-foreground">{deal.probability}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(deal.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Alerts */}
      <Card className="border-border border-l-4 border-l-status-active">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-status-active" />
            Forecast Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-muted">
              <p className="font-medium">Gap to Quota: {formatCurrency(forecastData.quota - forecastData.committed)}</p>
              <p className="text-sm text-muted-foreground mt-1">
                Need {formatCurrency(forecastData.quota - forecastData.committed)} more in committed deals to hit quota
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted">
              <p className="font-medium">2 deals at risk this week</p>
              <p className="text-sm text-muted-foreground mt-1">
                Global Industries and Tech Dynamics need attention
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Forecast;
