import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { runSeed } from "@/lib/seedAccounts";
import { supabase } from "@/integrations/supabase/client";

export default function SeedData() {
  const [status, setStatus] = useState<string>("");
  const [isSeeding, setIsSeeding] = useState(false);
  const [accountCount, setAccountCount] = useState<number | null>(null);

  const handleSeed = async () => {
    setIsSeeding(true);
    setStatus("Seeding accounts from Clay CSV...");
    
    try {
      await runSeed();
      setStatus("✅ Seeding complete!");
      await checkCount();
    } catch (err) {
      setStatus(`❌ Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsSeeding(false);
    }
  };

  const checkCount = async () => {
    const { count, error } = await supabase
      .from('accounts')
      .select('*', { count: 'exact', head: true });
    
    if (error) {
      setStatus(prev => prev + `\n❌ Count error: ${error.message}`);
    } else {
      setAccountCount(count);
    }
  };

  const clearAccounts = async () => {
    setStatus("Clearing all accounts...");
    const { error } = await supabase.from('accounts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) {
      setStatus(`❌ Error clearing: ${error.message}`);
    } else {
      setStatus("✅ Accounts cleared");
      await checkCount();
    }
  };

  return (
    <div className="container mx-auto p-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Seed Account Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            This will seed your accounts table with data from the Clay CSV export.
          </p>
          
          <div className="flex gap-4">
            <Button onClick={handleSeed} disabled={isSeeding}>
              {isSeeding ? "Seeding..." : "Seed Accounts"}
            </Button>
            <Button variant="outline" onClick={checkCount}>
              Check Count
            </Button>
            <Button variant="destructive" onClick={clearAccounts}>
              Clear All
            </Button>
          </div>

          {accountCount !== null && (
            <p className="text-lg font-medium">
              Current account count: <span className="text-primary">{accountCount}</span>
            </p>
          )}

          {status && (
            <pre className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap">
              {status}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
