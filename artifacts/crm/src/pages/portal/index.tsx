import { useState, useEffect } from "react";
import { 
  useClientLogin, 
  useClientLogout, 
  useGetClientSession, 
  getGetClientSessionQueryKey,
  useGetClientStats,
  getGetClientStatsQueryKey,
  useGetClientContacts,
  getGetClientContactsQueryKey,
  useGetClientContact,
  getGetClientContactQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { TerminalSquare, LogOut, Search, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function PortalPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Use session query without global 401 handling
  const { data: session, isLoading: sessionLoading, error: sessionError } = useGetClientSession({
    query: {
      queryKey: getGetClientSessionQueryKey(),
      retry: false
    }
  });

  const isAuthenticated = session?.authenticated === true;
  const user = session;

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const loginMutation = useClientLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetClientSessionQueryKey() });
        toast({ title: "Login successful" });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Login failed", description: err.message || "Invalid credentials" });
      }
    });
  };

  if (sessionLoading) {
    return (
      <div className="min-h-[100dvh] w-full bg-background flex items-center justify-center font-mono text-muted-foreground">
        AUTHENTICATING...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] w-full bg-background dark text-foreground flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-sm border border-border bg-card p-6 shadow-2xl relative overflow-hidden">
          {/* Decorative scanner line */}
          <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/50 animate-pulse" />
          
          <div className="flex flex-col items-center mb-8 mt-2">
            <TerminalSquare className="w-10 h-10 text-primary mb-4" />
            <h1 className="text-xl font-bold tracking-tight uppercase">Client Portal</h1>
            <p className="text-xs font-mono text-muted-foreground mt-1">AUTHORIZED ACCESS ONLY</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-mono text-muted-foreground">EMAIL</label>
              <Input 
                type="email" 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="font-mono bg-background" 
                required 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-mono text-muted-foreground">PASSWORD</label>
              <Input 
                type="password" 
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="font-mono bg-background" 
                required 
              />
            </div>
            <Button type="submit" className="w-full font-mono text-xs mt-4" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? "VERIFYING..." : "AUTHENTICATE"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Dashboard View
  return <PortalDashboard user={user} deals={session?.deals || []} />;
}

function PortalDashboard({ user, deals }: { user: any, deals: any[] }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const logoutMutation = useClientLogout();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [dealSlug, setDealSlug] = useState<string>("all");
  const [page, setPage] = useState(1);
  const limit = 20;
  
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetClientSessionQueryKey() });
        queryClient.clear();
      }
    });
  };

  const { data: stats } = useGetClientStats({
    query: { queryKey: getGetClientStatsQueryKey() }
  });
  
  const contactsParams = {
    search: debouncedSearch || undefined,
    dealSlug: dealSlug !== "all" ? dealSlug : undefined,
    limit,
    offset: (page - 1) * limit
  };
  const { data: contactsData, isLoading: contactsLoading } = useGetClientContacts(contactsParams, {
    query: { queryKey: getGetClientContactsQueryKey(contactsParams) }
  });

  const totalPages = contactsData ? Math.ceil(contactsData.total / limit) : 1;

  return (
    <div className="min-h-[100dvh] w-full bg-background dark text-foreground flex flex-col">
      <header className="h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-10">
        <div className="flex items-center">
          <TerminalSquare className="w-5 h-5 text-primary mr-3" />
          <span className="font-mono font-bold tracking-tight uppercase text-sm mr-4 border-r border-border pr-4">Client Portal</span>
          <div className="hidden sm:flex gap-1">
            {deals?.map((d: any) => (
              <Badge key={d.dealSlug} variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono px-1.5 py-0 uppercase">
                {d.dealName || d.dealSlug}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs font-mono text-muted-foreground hidden md:block">
            {user?.email} {user?.name ? `(${user.name})` : ''}
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} className="font-mono text-xs hover:bg-destructive/10 hover:text-destructive">
            <LogOut className="w-4 h-4 mr-2" />
            DISCONNECT
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6 flex gap-6 overflow-hidden max-w-[1600px] mx-auto w-full">
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto space-y-6 pb-20">
          
          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium uppercase font-mono">Total Leads</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-mono font-bold text-primary">
                  {stats?.totalLeads ?? 0}
                </div>
              </CardContent>
            </Card>
            
            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium uppercase font-mono">Lead Distribution</CardTitle>
              </CardHeader>
              <CardContent className="h-[80px] pt-0">
                {stats?.byDeal && stats.byDeal.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.byDeal} layout="vertical" margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis dataKey="dealName" type="category" hide />
                      <Tooltip 
                        cursor={{fill: 'rgba(255,255,255,0.05)'}} 
                        contentStyle={{backgroundColor: '#000', border: '1px solid #333', borderRadius: '0', fontSize: '12px', fontFamily: 'monospace'}} 
                      />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                        {stats.byDeal.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? "#0066FF" : "#333"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center h-full text-xs font-mono text-muted-foreground">NO DATA AVAILABLE</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium uppercase font-mono">Top Sources</CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2 mt-2">
                  {stats?.bySource?.slice(0, 3).map((src: any, i: number) => (
                    <div key={i} className="flex justify-between items-center text-sm font-mono">
                      <span className="text-muted-foreground uppercase text-[10px]">{src.source || 'UNKNOWN'}</span>
                      <span className="text-primary">{src.count}</span>
                    </div>
                  ))}
                  {(!stats?.bySource || stats.bySource.length === 0) && (
                    <div className="text-xs text-muted-foreground font-mono">No sources</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[400px]">
            {/* Leads Table (occupies 3 cols) */}
            <div className="lg:col-span-3 flex flex-col h-full space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search leads by name, email or company..." 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 font-mono text-sm"
                />
              </div>
              {deals && deals.length > 1 && (
                <Select value={dealSlug} onValueChange={(val) => { setDealSlug(val); setPage(1); }}>
                  <SelectTrigger className="w-[200px] font-mono text-sm">
                    <SelectValue placeholder="FILTER: DEAL" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">ALL DEALS</SelectItem>
                    {deals.map((d: any) => (
                      <SelectItem key={d.dealSlug} value={d.dealSlug}>{d.dealName || d.dealSlug}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="border border-border flex-1 bg-card min-h-[400px]">
              <Table>
                <TableHeader className="bg-secondary/50">
                  <TableRow>
                    <TableHead className="font-mono text-xs">EMAIL</TableHead>
                    <TableHead className="font-mono text-xs">NAME</TableHead>
                    <TableHead className="font-mono text-xs">COMPANY</TableHead>
                    <TableHead className="font-mono text-xs">DEAL(S)</TableHead>
                    <TableHead className="font-mono text-xs text-right">DATE</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contactsLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono">LOADING LEADS...</TableCell>
                    </TableRow>
                  ) : contactsData?.contacts?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono">NO LEADS FOUND.</TableCell>
                    </TableRow>
                  ) : (
                    contactsData?.contacts?.map((c: any) => (
                      <TableRow 
                        key={c.id} 
                        className={`cursor-pointer transition-colors group ${selectedContactId === c.id ? 'bg-primary/10 hover:bg-primary/20' : 'hover:bg-secondary/50'}`}
                        onClick={() => setSelectedContactId(c.id)}
                      >
                        <TableCell>
                          <div className={`font-medium transition-colors ${selectedContactId === c.id ? 'text-primary' : 'group-hover:text-primary'}`}>
                            {c.email}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {c.firstName || c.lastName ? `${c.firstName || ''} ${c.lastName || ''}` : '--'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{c.company || '--'}</TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {c.deals?.map((d: any, idx: number) => (
                              <Badge key={idx} variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono px-1.5 py-0 uppercase">
                                {d.dealSlug}
                              </Badge>
                            ))}
                          </div>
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
                PAGE {page} OF {totalPages || 1}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || contactsLoading}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || contactsLoading || totalPages === 0}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Recent Contacts Column */}
          <div className="lg:col-span-1">
            <Card className="h-full border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium uppercase font-mono">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <div className="flex flex-col space-y-1">
                  {stats?.recentContacts?.slice(0, 8).map((c: any) => (
                    <div 
                      key={c.id} 
                      className="px-4 py-2 border-b border-border/50 hover:bg-secondary/30 cursor-pointer transition-colors"
                      onClick={() => setSelectedContactId(c.id)}
                    >
                      <div className="text-sm font-medium text-primary truncate">{c.email}</div>
                      <div className="flex justify-between items-center mt-1">
                        <div className="text-[10px] text-muted-foreground uppercase">{c.company || '--'}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{format(new Date(c.createdAt), 'MM/dd HH:mm')}</div>
                      </div>
                    </div>
                  ))}
                  {(!stats?.recentContacts || stats.recentContacts.length === 0) && (
                    <div className="px-4 py-4 text-xs text-muted-foreground font-mono">No recent leads</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        </div>

        {/* Detail Panel */}
        {selectedContactId && (
          <ContactDetailPanel 
            id={selectedContactId} 
            onClose={() => setSelectedContactId(null)} 
          />
        )}
      </main>
    </div>
  );
}

function ContactDetailPanel({ id, onClose }: { id: string, onClose: () => void }) {
  const { data: contact, isLoading, error } = useGetClientContact(id, {
    query: { queryKey: getGetClientContactQueryKey(id), enabled: !!id }
  });

  return (
    <div className="w-full md:w-[400px] border border-border bg-card flex flex-col h-full sticky top-0 shrink-0">
      <div className="h-12 border-b border-border flex items-center justify-between px-4">
        <span className="font-mono text-sm font-bold uppercase">Lead Details</span>
        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground font-mono text-sm">LOADING...</div>
        ) : error ? (
          <div className="text-center py-8 text-destructive font-mono text-sm">ERROR LOADING LEAD</div>
        ) : !contact ? (
          <div className="text-center py-8 text-muted-foreground font-mono text-sm">NOT FOUND</div>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-primary break-all">{contact.email}</h2>
              <div className="text-sm text-muted-foreground mt-1">
                {contact.firstName || contact.lastName ? `${contact.firstName || ''} ${contact.lastName || ''}` : 'No Name Provided'}
              </div>
            </div>

            <div className="space-y-3">
              <div className="border border-border p-3 space-y-1">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Company</div>
                <div className="text-sm">{contact.company || '--'}</div>
              </div>
              <div className="border border-border p-3 space-y-1">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Phone</div>
                <div className="text-sm font-mono">{contact.phone || '--'}</div>
              </div>
              <div className="border border-border p-3 space-y-1">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Country</div>
                <div className="text-sm">{contact.country || '--'}</div>
              </div>
              <div className="border border-border p-3 space-y-1">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">Ingest Source</div>
                <div className="text-sm font-mono uppercase">{(contact as any).deals?.[0]?.source || '--'}</div>
              </div>
              <div className="border border-border p-3 space-y-1">
                <div className="text-[10px] font-mono text-muted-foreground uppercase">First Seen</div>
                <div className="text-sm font-mono">{format(new Date(contact.createdAt), 'yyyy-MM-dd HH:mm')}</div>
              </div>
            </div>

            <div>
              <div className="text-xs font-mono text-muted-foreground uppercase mb-2">Deal Context</div>
              <div className="flex flex-col gap-2">
                {contact.deals?.map((d: any, i: number) => (
                  <div key={i} className="border border-border bg-secondary/20 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono uppercase">
                        {d.dealSlug}
                      </Badge>
                    </div>
                    {d.status && (
                      <div className="text-xs font-mono mb-1">
                        STATUS: <span className="text-foreground">{d.status}</span>
                      </div>
                    )}
                    {d.notes && (
                      <div className="text-xs text-muted-foreground italic mt-2">"{d.notes}"</div>
                    )}
                  </div>
                ))}
                {(!contact.deals || contact.deals.length === 0) && (
                  <div className="text-xs text-muted-foreground font-mono">No specific deal context available.</div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}