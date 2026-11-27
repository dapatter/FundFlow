import { useGetCrmDeals, useGetCrmStats } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function DealsPage() {
  const { data: deals, isLoading: dealsLoading } = useGetCrmDeals();
  const { data: stats, isLoading: statsLoading } = useGetCrmStats();

  const isLoading = dealsLoading || statsLoading;

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deals</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">PORTFOLIO COMPANIES & FUNDRAISING TARGETS</p>
      </div>

      <div className="border border-border flex-1 bg-card">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow>
              <TableHead className="font-mono text-xs">DEAL NAME</TableHead>
              <TableHead className="font-mono text-xs">SLUG</TableHead>
              <TableHead className="font-mono text-xs">DESCRIPTION</TableHead>
              <TableHead className="font-mono text-xs text-right">CONTACTS</TableHead>
              <TableHead className="font-mono text-xs">STATUS</TableHead>
              <TableHead className="font-mono text-xs text-right">CREATED</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">LOADING DEALS...</TableCell>
              </TableRow>
            ) : deals?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">NO DEALS FOUND.</TableCell>
              </TableRow>
            ) : (
              deals?.map((d) => {
                const count = stats?.byDeal.find(s => s.dealSlug === d.slug)?.count || 0;
                return (
                  <TableRow key={d.id} className="hover:bg-secondary/30">
                    <TableCell className="font-bold">{d.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono bg-primary/5 text-primary border-primary/20 rounded-none text-xs">
                        {d.slug}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[300px] truncate" title={d.description || ""}>
                      {d.description || '--'}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-primary">{count}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`font-mono text-[10px] uppercase rounded-none ${d.active ? 'border-[#E5FF00] text-[#E5FF00]' : 'border-muted text-muted-foreground'}`}>
                        {d.active ? 'ACTIVE' : 'CLOSED'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">
                      {format(new Date(d.createdAt), 'yyyy-MM-dd')}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
