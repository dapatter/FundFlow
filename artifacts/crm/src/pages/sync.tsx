import { useSyncSurfe, useSyncBrevo, useSyncFolk } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Database, SendToBack, RefreshCw, AlertCircle } from "lucide-react";

export default function SyncPage() {
  const surfeMutation = useSyncSurfe();
  const folkMutation = useSyncFolk();
  const brevoMutation = useSyncBrevo();
  const { toast } = useToast();

  const handleSyncSurfe = () => {
    surfeMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({ 
          title: "Surfe Sync Complete", 
          description: `Total: ${data.total}. Synced: ${data.synced}. Failed: ${data.failed}` 
        });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Surfe Sync Failed", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  const handleSyncFolk = () => {
    folkMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({
          title: "Folk Sync Started",
          description: data.message ?? `Total: ${data.total}. Synced: ${data.synced}. Failed: ${data.failed}`
        });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Folk Sync Failed", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  const handleSyncBrevo = () => {
    brevoMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({
          title: "Brevo Push Started",
          description: data.message ?? `Total: ${data.total}. Synced: ${data.synced}. Failed: ${data.failed}`
        });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Brevo Sync Failed", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Data Synchronization</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">MANAGE EXTERNAL PIPELINES</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="rounded-none border-border bg-card">
          <CardHeader className="border-b border-border bg-secondary/10 pb-4">
            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <CardTitle>Pull from Surfe</CardTitle>
            <CardDescription className="font-mono text-xs mt-2 text-muted-foreground">
              Retrieves newly enriched contacts from Surfe (and Folk) and ingests them into the central CRM database. Automatically deduplicates by email address.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="bg-secondary/30 p-4 border border-border flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="text-sm font-mono text-muted-foreground">
                <p>This process runs automatically every 24 hours.</p>
                <p className="mt-2">Use manual sync only when immediate ingestion of a new lead is required.</p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-secondary/10 border-t border-border p-4">
            <Button 
              className="w-full font-mono uppercase tracking-widest rounded-none" 
              onClick={handleSyncSurfe}
              disabled={surfeMutation.isPending}
            >
              {surfeMutation.isPending ? (
                <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> EXECUTING...</>
              ) : (
                "TRIGGER SURFE PULL"
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="rounded-none border-border bg-card">
          <CardHeader className="border-b border-border bg-secondary/10 pb-4">
            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              <Database className="w-5 h-5 text-primary" />
            </div>
            <CardTitle>Pull from Folk</CardTitle>
            <CardDescription className="font-mono text-xs mt-2 text-muted-foreground">
              Imports every person from your Folk workspace into the central CRM database. Deduplicates by email; people without an email address are skipped.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="bg-secondary/30 p-4 border border-border flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="text-sm font-mono text-muted-foreground">
                <p>This process runs automatically every 24 hours.</p>
                <p className="mt-2">Use manual sync after adding new people in Folk.</p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-secondary/10 border-t border-border p-4">
            <Button
              className="w-full font-mono uppercase tracking-widest rounded-none"
              onClick={handleSyncFolk}
              disabled={folkMutation.isPending}
            >
              {folkMutation.isPending ? (
                <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> EXECUTING...</>
              ) : (
                "TRIGGER FOLK PULL"
              )}
            </Button>
          </CardFooter>
        </Card>

        <Card className="rounded-none border-border bg-card">
          <CardHeader className="border-b border-border bg-secondary/10 pb-4">
            <div className="w-10 h-10 bg-primary/10 flex items-center justify-center mb-4 border border-primary/20">
              <SendToBack className="w-5 h-5 text-primary" />
            </div>
            <CardTitle>Push to Brevo</CardTitle>
            <CardDescription className="font-mono text-xs mt-2 text-muted-foreground">
              Exports the latest database state to Brevo for email marketing campaigns. Ensures all unsubscribes and new additions are mirrored to mailing lists.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="bg-secondary/30 p-4 border border-border flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
              <div className="text-sm font-mono text-muted-foreground">
                <p>Contacts are assigned to specific Brevo Lists based on their active Deal Tags.</p>
                <p className="mt-2">Ensure data integrity before triggering a mass sync.</p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-secondary/10 border-t border-border p-4">
            <Button 
              className="w-full font-mono uppercase tracking-widest rounded-none" 
              variant="default"
              onClick={handleSyncBrevo}
              disabled={brevoMutation.isPending}
            >
              {brevoMutation.isPending ? (
                <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> EXECUTING...</>
              ) : (
                "TRIGGER BREVO PUSH"
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
