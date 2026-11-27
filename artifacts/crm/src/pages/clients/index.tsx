import { useState } from "react";
import { 
  useGetClientUsers, 
  useCreateClientUser, 
  useUpdateClientUser, 
  useDeleteClientUser, 
  useGetCrmDeals,
  getGetClientUsersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { Plus, Edit2, Trash2, Shield, MoreHorizontal } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

export default function ClientsPage() {
  const { data: users, isLoading } = useGetClientUsers();
  const { data: deals } = useGetCrmDeals();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useCreateClientUser();
  const updateMutation = useUpdateClientUser();
  const deleteMutation = useDeleteClientUser();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formName, setFormName] = useState("");
  const [formDealSlugs, setFormDealSlugs] = useState<string[]>([]);
  const [formActive, setFormActive] = useState(true);

  const resetForm = () => {
    setFormEmail("");
    setFormPassword("");
    setFormName("");
    setFormDealSlugs([]);
    setFormActive(true);
    setEditingUser(null);
  };

  const openCreate = () => {
    resetForm();
    setIsCreateOpen(true);
  };

  const openEdit = (user: any) => {
    resetForm();
    setFormEmail(user.email);
    setFormName(user.name || "");
    setFormDealSlugs(user.deals?.map((d: any) => typeof d === 'string' ? d : (d.dealSlug || d.slug)) || user.dealSlugs || []);
    setFormActive(user.active !== false);
    setEditingUser(user);
    setIsCreateOpen(true);
  };

  const toggleDeal = (slug: string) => {
    setFormDealSlugs(prev => 
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug]
    );
  };

  const handleSave = () => {
    if (!formEmail) {
      toast({ variant: "destructive", description: "Email is required" });
      return;
    }
    if (!editingUser && !formPassword) {
      toast({ variant: "destructive", description: "Password is required for new users" });
      return;
    }

    const payload: any = {
      email: formEmail,
      name: formName,
      dealSlugs: formDealSlugs,
      active: formActive
    };
    if (formPassword) {
      payload.password = formPassword;
    }

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetClientUsersQueryKey() });
          toast({ title: "User updated" });
          setIsCreateOpen(false);
        },
        onError: (err: any) => toast({ variant: "destructive", title: "Error updating user", description: err.message })
      });
    } else {
      createMutation.mutate({ data: payload }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetClientUsersQueryKey() });
          toast({ title: "User created" });
          setIsCreateOpen(false);
        },
        onError: (err: any) => toast({ variant: "destructive", title: "Error creating user", description: err.message })
      });
    }
  };

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to delete this user?")) return;
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetClientUsersQueryKey() });
        toast({ title: "User deleted" });
      },
      onError: (err: any) => toast({ variant: "destructive", title: "Error deleting user", description: err.message })
    });
  };

  const handleToggleActive = (user: any) => {
    updateMutation.mutate({ id: user.id, data: { active: !user.active } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetClientUsersQueryKey() });
        toast({ title: `User ${!user.active ? 'activated' : 'deactivated'}` });
      }
    });
  };

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Client Accounts</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            {users ? `${users.length} ACCOUNTS CONFIGURED` : 'LOADING...'}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-xs font-mono text-muted-foreground hidden sm:block">
            Portal URL: <span className="text-primary">{window.location.origin}/portal</span>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate} className="font-mono text-xs">
                <Plus className="w-4 h-4 mr-2" />
                NEW CLIENT ACCOUNT
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card">
              <DialogHeader>
                <DialogTitle className="font-mono">{editingUser ? 'EDIT ACCOUNT' : 'NEW CLIENT ACCOUNT'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-muted-foreground">EMAIL</label>
                  <Input 
                    value={formEmail} 
                    onChange={e => setFormEmail(e.target.value)} 
                    placeholder="client@ethereal.ai"
                    className="font-mono"
                    disabled={!!editingUser}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-muted-foreground">PASSWORD {editingUser && "(LEAVE BLANK TO KEEP)"}</label>
                  <Input 
                    type="password"
                    value={formPassword} 
                    onChange={e => setFormPassword(e.target.value)} 
                    placeholder="••••••••"
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-mono text-muted-foreground">NAME / COMPANY (OPTIONAL)</label>
                  <Input 
                    value={formName} 
                    onChange={e => setFormName(e.target.value)} 
                    placeholder="Ethereal.AI Admin"
                    className="font-mono"
                  />
                </div>
                
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-mono text-muted-foreground flex items-center justify-between">
                    ASSIGNED DEALS
                    <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded">{formDealSlugs.length} SELECTED</span>
                  </label>
                  <div className="border border-border rounded-md p-3 space-y-3 max-h-[160px] overflow-y-auto">
                    {deals?.map(deal => (
                      <div key={deal.slug || deal.id} className="flex items-center space-x-2">
                        <Checkbox 
                          id={`deal-${deal.slug}`} 
                          checked={formDealSlugs.includes(deal.slug)}
                          onCheckedChange={() => toggleDeal(deal.slug)}
                        />
                        <label 
                          htmlFor={`deal-${deal.slug}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                        >
                          {deal.name}
                        </label>
                        <Badge variant="outline" className="text-[10px] font-mono px-1 py-0">{deal.slug}</Badge>
                      </div>
                    ))}
                    {!deals?.length && <div className="text-xs text-muted-foreground font-mono">No deals available</div>}
                  </div>
                </div>

                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox 
                    id="active-status" 
                    checked={formActive}
                    onCheckedChange={(c) => setFormActive(!!c)}
                  />
                  <label htmlFor="active-status" className="text-sm font-medium cursor-pointer">
                    Account is active and can log in
                  </label>
                </div>

                <div className="pt-4 flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreateOpen(false)} className="font-mono text-xs">CANCEL</Button>
                  <Button onClick={handleSave} className="font-mono text-xs">
                    {createMutation.isPending || updateMutation.isPending ? "SAVING..." : "SAVE ACCOUNT"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="border border-border flex-1 overflow-auto bg-card">
        <Table>
          <TableHeader className="bg-secondary/50 sticky top-0 z-10 backdrop-blur-sm">
            <TableRow>
              <TableHead className="font-mono text-xs">CLIENT</TableHead>
              <TableHead className="font-mono text-xs">DEALS</TableHead>
              <TableHead className="font-mono text-xs">STATUS</TableHead>
              <TableHead className="font-mono text-xs">LAST LOGIN</TableHead>
              <TableHead className="font-mono text-xs text-right">ACTIONS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono">LOADING DATA...</TableCell>
              </TableRow>
            ) : users?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono">NO CLIENT ACCOUNTS FOUND.</TableCell>
              </TableRow>
            ) : (
              users?.map((u: any) => {
                const userDeals = u.deals || u.dealSlugs || [];
                return (
                  <TableRow key={u.id} className="hover:bg-secondary/50 transition-colors group">
                    <TableCell>
                      <div className="font-medium text-primary">{u.email}</div>
                      {u.name && <div className="text-xs text-muted-foreground">{u.name}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {userDeals.map((d: any, i: number) => {
                          const slug = typeof d === 'string' ? d : (d.dealSlug || d.slug);
                          return (
                            <Badge key={i} variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-mono px-1.5 py-0">
                              {slug}
                            </Badge>
                          );
                        })}
                        {userDeals.length === 0 && <span className="text-muted-foreground text-xs font-mono">NO DEALS</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {u.active ? (
                        <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 border-green-500/30 text-green-500 bg-green-500/10">ACTIVE</Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 border-destructive/30 text-destructive bg-destructive/10">INACTIVE</Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {u.lastLoginAt ? format(new Date(u.lastLoginAt), 'yyyy-MM-dd HH:mm') : 'NEVER'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="font-mono text-xs">
                          <DropdownMenuItem onClick={() => openEdit(u)} className="cursor-pointer">
                            <Edit2 className="w-3 h-3 mr-2" /> EDIT
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleActive(u)} className="cursor-pointer">
                            <Shield className="w-3 h-3 mr-2" /> {u.active ? 'DEACTIVATE' : 'ACTIVATE'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(u.id)} className="cursor-pointer text-destructive focus:text-destructive">
                            <Trash2 className="w-3 h-3 mr-2" /> DELETE
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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