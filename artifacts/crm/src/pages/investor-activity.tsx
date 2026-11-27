import { format } from 'date-fns';
import { FileText, Loader2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShareActivity } from '@/components/share-activity';
import { SlideEngagement } from '@/components/slide-engagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PlatformEnquiries } from '@/components/platform-enquiries';
import {
  useApproveVtnamDeck,
  useDenyVtnamDeck,
  useResendVtnamDeckEmail,
  useRevokeVtnamDeck,
  useVtnamSlideAggregateBreakdown,
  useVtnamPitchDeckRequests,
} from '@/lib/admin-api';

const VTNAM_SLIDE_NAMES = ['Title', 'Opportunity', 'Market', 'Business Model', 'POC Site', 'Financials', 'Rollout', 'Investment Terms', 'Team', 'Call to Action'];

export default function InvestorActivityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">VTNAM Sports</h1>
        <p className="text-sm text-muted-foreground mt-1">Investor enquiries, pitch-deck access and sharing activity for VTNAM Sports.</p>
      </div>
      <Tabs defaultValue="enquiries" className="w-full">
        <TabsList>
          <TabsTrigger value="enquiries" data-testid="tab-investor-enquiries">Enquiries</TabsTrigger>
          <TabsTrigger value="pitch-deck" data-testid="tab-vtnam-pitch-deck">Pitch Deck Requests</TabsTrigger>
          <TabsTrigger value="engagement" data-testid="tab-vtnam-engagement">Slide Engagement</TabsTrigger>
          <TabsTrigger value="shares" data-testid="tab-share-events">Share Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="enquiries" className="mt-6">
          <PlatformEnquiries product="vtnam" emptyMessage="No VTNAM Sports enquiries yet." />
        </TabsContent>
        <TabsContent value="pitch-deck" className="mt-6"><VtnamPitchDeckRequests /></TabsContent>
        <TabsContent value="engagement" className="mt-6"><VtnamSlideEngagement /></TabsContent>
        <TabsContent value="shares" className="mt-6">
          <ShareActivity product="vtnam" emptyMessage="No VTNAM Sports share activity yet." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function VtnamSlideEngagement() {
  const { data: breakdown, isLoading } = useVtnamSlideAggregateBreakdown();
  return <SlideEngagement breakdown={breakdown} isLoading={isLoading} slideNames={VTNAM_SLIDE_NAMES} title="VTNAM slide engagement heatmap" />;
}

const statusVariant: Record<string, string> = {
  pending: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  approved: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  denied: 'bg-destructive/10 text-destructive border-destructive/20',
  revoked: 'bg-muted text-muted-foreground border-border',
};

function VtnamPitchDeckRequests() {
  const { data: requests, isLoading } = useVtnamPitchDeckRequests();
  const approve = useApproveVtnamDeck();
  const deny = useDenyVtnamDeck();
  const revoke = useRevokeVtnamDeck();
  const resend = useResendVtnamDeckEmail();

  if (isLoading) return <Spinner />;

  return (
    <div className="space-y-4">
      {requests?.map((req) => (
        <div key={req.id} className="border border-border bg-card p-6 flex flex-col md:flex-row justify-between items-start gap-6" data-testid={`row-vtnam-deck-${req.id}`}>
          <div className="flex-1 w-full">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <FileText className="w-4 h-4 text-primary" />
              <div className="font-bold text-lg">{req.name}</div>
              <Badge variant="outline" className={statusVariant[req.status] || ''} data-testid={`status-vtnam-deck-${req.id}`}>{req.status}</Badge>
              {req.status === 'approved' && req.emailSent === false && (
                <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">email not sent</Badge>
              )}
            </div>
            <div className="flex flex-col gap-1 text-sm font-mono text-muted-foreground mb-2">
              <span>{req.email}</span>
              {req.company && <span>{req.company}</span>}
            </div>
            {req.message && <div className="bg-secondary/50 border border-border p-4 text-sm italic mt-4">{req.message}</div>}
            <div className="text-xs text-muted-foreground mt-4 font-mono">
              Requested: {format(new Date(req.requestedAt), 'MMM d, HH:mm')}
              {req.tokenExpiresAt && <> · Access expires: {format(new Date(req.tokenExpiresAt), 'MMM d, yyyy')}</>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {req.status === 'pending' && (
              <>
                <Button size="sm" onClick={() => approve.mutate(req.id)} disabled={approve.isPending} data-testid={`button-approve-vtnam-deck-${req.id}`}>
                  {approve.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => deny.mutate(req.id)} disabled={deny.isPending} data-testid={`button-deny-vtnam-deck-${req.id}`}>Deny</Button>
              </>
            )}
            {req.status === 'approved' && (
              <>
                <Button size="sm" variant="outline" onClick={() => resend.mutate(req.id)} disabled={resend.isPending} data-testid={`button-resend-vtnam-deck-${req.id}`}>
                  {resend.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Resend Email'}
                </Button>
                <Button size="sm" variant="outline" className="text-destructive" onClick={() => revoke.mutate(req.id)} disabled={revoke.isPending} data-testid={`button-revoke-vtnam-deck-${req.id}`}>Revoke</Button>
              </>
            )}
            {(req.status === 'denied' || req.status === 'revoked') && (
              <Button size="sm" onClick={() => approve.mutate(req.id)} disabled={approve.isPending} data-testid={`button-reapprove-vtnam-deck-${req.id}`}>Approve</Button>
            )}
          </div>
        </div>
      ))}
      {requests?.length === 0 && <Empty>No pitch deck requests yet.</Empty>}
    </div>
  );
}

function Spinner() {
  return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="p-8 border border-border border-dashed text-center text-muted-foreground font-mono text-sm">{children}</div>;
}
