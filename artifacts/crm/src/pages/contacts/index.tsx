import { useState, useEffect } from "react";
import { useGetCrmContacts, useGetCrmDeals } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Search, Download, ChevronLeft, ChevronRight } from "lucide-react";

export default function ContactsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dealSlug, setDealSlug] = useState<string>("all");
  const [source, setSource] = useState<string>("all");
  const [page, setPage] = useState(1);
  const limit = 20;

  // Debounce the search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  const { data: deals } = useGetCrmDeals();
  const { data: contactsData, isLoading } = useGetCrmContacts({
    search: debouncedSearch || undefined,
    dealSlug: dealSlug !== "all" ? dealSlug : undefined,
    source: source !== "all" ? source : undefined,
    limit,
    offset: (page - 1) * limit
  });

  const totalPages = contactsData ? Math.ceil(contactsData.total / limit) : 1;

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            {contactsData ? `${contactsData.total} RECORDS FOUND` : 'SEARCHING...'}
          </p>
        </div>
        <Button
          variant="outline"
          className="font-mono text-xs"
          onClick={() => {
            const params = new URLSearchParams();
            if (debouncedSearch) params.set("search", debouncedSearch);
            if (dealSlug !== "all") params.set("dealSlug", dealSlug);
            if (source !== "all") params.set("source", source);
            const url = `/api/crm/contacts/export${params.toString() ? `?${params.toString()}` : ""}`;
            const a = document.createElement("a");
            a.href = url;
            a.download = "";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          }}
        >
          <Download className="w-4 h-4 mr-2" />
          EXPORT CSV
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 bg-card border border-border p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search email, name, or company..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 font-mono text-sm"
          />
        </div>
        <Select value={dealSlug} onValueChange={(val) => { setDealSlug(val); setPage(1); }}>
          <SelectTrigger className="w-[200px] font-mono text-sm">
            <SelectValue placeholder="FILTER: DEAL" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ALL DEALS</SelectItem>
            {deals?.map(d => (
              <SelectItem key={d.id} value={d.slug}>{d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={source} onValueChange={(val) => { setSource(val); setPage(1); }}>
          <SelectTrigger className="w-[200px] font-mono text-sm">
            <SelectValue placeholder="FILTER: SOURCE" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ALL SOURCES</SelectItem>
            <SelectItem value="form-enquiry">FORM: ENQUIRY</SelectItem>
            <SelectItem value="form-pitch-deck">FORM: PITCH DECK</SelectItem>
            <SelectItem value="surfe">SURFE</SelectItem>
            <SelectItem value="folk">FOLK</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-border flex-1 overflow-auto bg-card">
        <Table>
          <TableHeader className="bg-secondary/50 sticky top-0 z-10 backdrop-blur-sm">
            <TableRow>
              <TableHead className="font-mono text-xs">EMAIL</TableHead>
              <TableHead className="font-mono text-xs">NAME</TableHead>
              <TableHead className="font-mono text-xs">COMPANY</TableHead>
              <TableHead className="font-mono text-xs">DEALS</TableHead>
              <TableHead className="font-mono text-xs">SOURCE</TableHead>
              <TableHead className="font-mono text-xs text-right">CREATED</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">LOADING DATA...</TableCell>
              </TableRow>
            ) : contactsData?.contacts.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-mono">NO RECORDS FOUND.</TableCell>
              </TableRow>
            ) : (
              contactsData?.contacts.map((c) => (
                <TableRow key={c.id} className="hover:bg-secondary/50 cursor-pointer transition-colors group">
                  <TableCell>
                    <Link href={`/contacts/${c.id}`} className="block font-medium group-hover:text-primary transition-colors">{c.email}</Link>
                  </TableCell>
                  <TableCell>
                    <Link href={`/contacts/${c.id}`} className="block text-muted-foreground">
                      {c.firstName || c.lastName ? `${c.firstName || ''} ${c.lastName || ''}` : '--'}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{c.company || '--'}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {c.deals?.map(d => (
                        <Badge key={d.dealSlug} variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono px-1.5 py-0">
                          {d.dealSlug}
                        </Badge>
                      ))}
                      {(!c.deals || c.deals.length === 0) && <span className="text-muted-foreground text-xs">--</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 uppercase">
                      {(c as any).source ?? '--'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">
                    {format(new Date(c.createdAt), 'yyyy-MM-dd')}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between bg-card border border-border p-3">
        <div className="text-sm text-muted-foreground font-mono">
          PAGE {page} OF {totalPages}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || isLoading}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || isLoading || totalPages === 0}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
