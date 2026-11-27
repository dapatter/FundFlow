import { useGetCrmStats, useSyncSurfe, useSyncBrevo } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Link } from "wouter";

function formatRecentContactDate(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : format(date, "MMM dd");
}

export default function DashboardPage() {
  const { data: stats, isLoading, isError } = useGetCrmStats();
  const { toast } = useToast();
  
  const surfeMutation = useSyncSurfe();
  const brevoMutation = useSyncBrevo();

  const handleSyncSurfe = () => {
    surfeMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({ title: "Surfe Sync Complete", description: `Synced ${data.synced} contacts. Failed: ${data.failed}` });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Sync Failed", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  const handleSyncBrevo = () => {
    brevoMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({ title: "Brevo Sync Complete", description: `Synced ${data.synced} contacts. Failed: ${data.failed}` });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Sync Failed", description: err instanceof Error ? err.message : "Unknown error" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">Loading telemetry...</div>;
  }

  if (isError || !stats) {
    return <div className="p-8 text-center text-destructive font-mono border border-destructive/20 bg-destructive/10 p-4">SYSTEM ERROR: Failed to retrieve CRM stats. Session expired?</div>;
  }

  // Find most active deal
  const mostActiveDeal = stats.byDeal.length > 0 
    ? stats.byDeal.reduce((prev, current) => (prev.count > current.count) ? prev : current)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">SYSTEM STATUS: ONLINE</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleSyncSurfe} disabled={surfeMutation.isPending} className="font-mono text-xs">
            {surfeMutation.isPending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
            PULL: SURFE
          </Button>
          <Button variant="outline" size="sm" onClick={handleSyncBrevo} disabled={brevoMutation.isPending} className="font-mono text-xs">
            {brevoMutation.isPending ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
            PUSH: BREVO
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TOTAL CONTACTS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold text-primary">{stats.totalContacts.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TOTAL CAMPAIGNS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold">{stats.totalCampaigns.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ACTIVE DEALS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-mono font-bold">{stats.byDeal.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TOP DEAL</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold truncate">{mostActiveDeal?.dealName || 'N/A'}</div>
            <p className="text-xs font-mono text-muted-foreground mt-1">{mostActiveDeal?.count || 0} contacts</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>DEAL DISTRIBUTION</CardTitle>
          </CardHeader>
          <CardContent className="pl-0">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDeal} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <XAxis dataKey="dealName" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}} 
                    contentStyle={{backgroundColor: '#000', border: '1px solid #333', borderRadius: '0'}} 
                  />
                  <Bar dataKey="count" radius={[0, 0, 0, 0]}>
                    {stats.byDeal.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? "#0066FF" : "#333"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>RECENT INGESTS</CardTitle>
            <Link href="/contacts" className="text-xs font-mono text-primary flex items-center hover:underline">
              VIEW ALL <ArrowRight className="w-3 h-3 ml-1" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentContacts.map((contact) => (
                <Link key={contact.id} href={`/contacts/${contact.id}`} className="block border border-border p-3 hover:bg-secondary transition-colors cursor-pointer group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-sm font-medium group-hover:text-primary transition-colors">{contact.email}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">{formatRecentContactDate(contact.createdAt)}</span>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline" className="text-[10px] font-mono px-1 py-0">{(contact as any).source}</Badge>
                    {contact.deals?.[0] && (
                      <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] font-mono px-1 py-0 hover:bg-primary/30">{contact.deals[0].dealSlug}</Badge>
                    )}
                  </div>
                </Link>
              ))}
              {stats.recentContacts.length === 0 && (
                <div className="text-sm text-muted-foreground font-mono">No recent contacts.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
