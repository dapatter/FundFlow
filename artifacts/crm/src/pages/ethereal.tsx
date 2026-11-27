import { useState } from 'react';
import { format } from 'date-fns';
import {
  BarChart3,
  CheckCircle,
  Clock,
  Copy,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SlideEngagement } from '@/components/slide-engagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { PlatformEnquiries } from '@/components/platform-enquiries';
import { ShareActivity } from '@/components/share-activity';
import {
  useApproveDeck,
  useDeckViews,
  useDeckViewsBreakdown,
  useDeleteEtherealEnquiry,
  useDenyDeck,
  useEtherealEnquiries,
  useExtendDeckAccess,
  usePitchDeckRequests,
  useResendDeckEmail,
  useSendNda,
  useStartKyc,
  useRevokeDeck,
  useSlideAggregateBreakdown,
} from '@/lib/admin-api';

const SLIDE_NAMES = ['Cover', 'The Problem', 'The Solution', 'Product: The Megacluster', 'Market Opportunity', 'Business Model', 'Traction & Validation', 'Competitive Advantage', 'Go-to-Market', 'Growth Trajectory', 'The Team', 'The Investment Opportunity', 'Use of Funds', 'Vision & Milestones', 'Closing'];

const ETHEREAL_SITE = 'https://etherealai.spartancapital.com.au';

export default function EtherealPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Ethereal.AI</h1>
        <p className="text-sm text-muted-foreground mt-1">Pitch deck access, slide engagement and investor enquiries for the Ethereal.AI raise.</p>
      </div>
      <Tabs defaultValue="enquiries" className="w-full">
        <TabsList>
          <TabsTrigger value="pitch-deck" data-testid="tab-pitch-deck">Pitch Deck Access</TabsTrigger>
          <TabsTrigger value="engagement" data-testid="tab-engagement">Slide Engagement</TabsTrigger>
          <TabsTrigger value="shares" data-testid="tab-ethereal-shares">Share Activity</TabsTrigger>
          <TabsTrigger value="enquiries" data-testid="tab-enquiries">Enquiries</TabsTrigger>
        </TabsList>
        <TabsContent value="pitch-deck" className="mt-6"><PitchDeckAdmin /></TabsContent>
        <TabsContent value="engagement" className="mt-6"><SlideEngagementAdmin /></TabsContent>
        <TabsContent value="shares" className="mt-6">
          <ShareActivity product="ethereal" emptyMessage="No Ethereal.AI share activity yet." />
        </TabsContent>
        <TabsContent value="enquiries" className="mt-6 space-y-10">
          <section>
            <h3 className="font-mono font-bold text-sm uppercase tracking-wider mb-4 border-l-2 border-primary pl-3">
              Ethereal.AI site enquiries
            </h3>
            <EnquiriesAdmin />
          </section>
          <section>
            <h3 className="font-mono font-bold text-sm uppercase tracking-wider mb-4 border-l-2 border-primary pl-3">
              Spartan investor platform enquiries
            </h3>
            <PlatformEnquiries product="ethereal" emptyMessage="No Ethereal.AI enquiries from the Spartan investor platform yet." />
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PitchDeckAdmin() {
  const { data: requests, isLoading } = usePitchDeckRequests();
  const approve = useApproveDeck();
  const sendNda = useSendNda();
  const startKyc = useStartKyc();
  const deny = useDenyDeck();
  const revoke = useRevokeDeck();
  const extend = useExtendDeckAccess();
  const resend = useResendDeckEmail();
  const { toast } = useToast();
  const [analyticsRequestId, setAnalyticsRequestId] = useState<string | null>(null);

  if (isLoading) return <Spinner />;

  const activeStatuses = ['pending', 'nda_sent', 'kyc_pending', 'kyc_submitted'];
  const pending = requests?.filter((r) => activeStatuses.includes(r.status)) || [];
  const reviewed = requests?.filter((r) => !activeStatuses.includes(r.status)) || [];

  const handleCopyLink = (token: string) => {
    navigator.clipboard.writeText(`${ETHEREAL_SITE}/pitch-deck?token=${token}`);
    toast({ title: 'Link copied to clipboard' });
  };

  const handleExtend = (id: string) => {
    extend.mutate(id, {
      onSuccess: (data: any) => {
        toast({
          title: 'Access extended by 7 days',
          description: `New expiry: ${format(new Date(data.tokenExpiresAt), 'MMM d, yyyy, HH:mm')}`,
        });
      },
      onError: (error: any) => {
        toast({
          variant: 'destructive',
          title: 'Could not extend access',
          description: error?.message || 'Please try again.',
        });
      },
    });
  };

  return (
    <div className="space-y-10">
      <section>
        <h3 className="font-mono font-bold text-sm uppercase tracking-wider mb-4 border-l-2 border-primary pl-3">
          Pending requests ({pending.length})
        </h3>
        {pending.length === 0 ? (
          <Empty>No pending requests.</Empty>
        ) : (
          <div className="grid gap-4">
            {pending.map((req) => (
              <div key={req.id} className="border border-border bg-card p-5 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center" data-testid={`row-pending-${req.id}`}>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <div className="font-bold text-lg">{req.name}</div>
                    {req.status !== 'pending' && (
                      <Badge className="font-mono text-[10px]">{req.status.replace('_', ' ').toUpperCase()}</Badge>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 text-sm font-mono text-muted-foreground mb-2">
                    <a href={`mailto:${req.email}`} className="hover:text-foreground">{req.email}</a>
                    {req.phone ? (
                      <a href={`tel:${req.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                        <Phone className="h-3 w-3" /> {req.phone}
                      </a>
                    ) : <span className="text-xs">Mobile not recorded</span>}
                    {req.company && <span>{req.company}</span>}
                  </div>
                  {req.message && <p className="text-sm border-l border-border pl-3 italic mt-3">"{req.message}"</p>}
                  <div className="text-xs text-muted-foreground mt-3 font-mono">Requested: {format(new Date(req.requestedAt), 'MMM d, HH:mm')}</div>
                  {req.status === 'kyc_submitted' && req.kycData && (
                    <div className="mt-4 border-t border-border pt-4 space-y-3" data-testid={`kyc-details-${req.id}`}>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div><span className="block text-muted-foreground uppercase">Applicant 1</span>{String(req.kycData.applicant1Name || '')}</div>
                        <div><span className="block text-muted-foreground uppercase">Applicant 2</span>{String(req.kycData.applicant2Name || '—')}</div>
                        <div><span className="block text-muted-foreground uppercase">Country</span>{String(req.kycData.addressCountry || '')}</div>
                        <div><span className="block text-muted-foreground uppercase">City / suburb</span>{String(req.kycData.addressCity || '')}</div>
                        <div><span className="block text-muted-foreground uppercase">TFN / ABN 1</span>{String(req.kycData.tfnAbnApplicant1 || '—')}</div>
                        <div><span className="block text-muted-foreground uppercase">TFN / ABN 2</span>{String(req.kycData.tfnAbnApplicant2 || '—')}</div>
                        <div><span className="block text-muted-foreground uppercase">Contact</span>{String(req.kycData.phone || req.phone || '')}</div>
                        <div><span className="block text-muted-foreground uppercase">Submitted</span>{req.kycSubmittedAt ? format(new Date(req.kycSubmittedAt), 'MMM d, HH:mm') : '—'}</div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {req.kycData.passportPath && (
                          <a className="text-xs border border-border px-3 py-2 hover:border-primary" target="_blank" rel="noreferrer" href={`/api/storage/object?path=${encodeURIComponent(String(req.kycData.passportPath))}`}>Review passport</a>
                        )}
                        {req.kycData.driversLicensePath && (
                          <a className="text-xs border border-border px-3 py-2 hover:border-primary" target="_blank" rel="noreferrer" href={`/api/storage/object?path=${encodeURIComponent(String(req.kycData.driversLicensePath))}`}>Review driver's licence</a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex gap-3 shrink-0 w-full md:w-auto">
                  <Button onClick={() => deny.mutate(req.id)} disabled={deny.isPending} variant="outline" className="flex-1 md:flex-none border-destructive/50 text-destructive hover:bg-destructive/10" data-testid={`button-deny-${req.id}`}>
                    Deny
                  </Button>
                  {req.status === 'pending' ? (
                    <div className="flex flex-1 flex-wrap gap-2 md:flex-none">
                      <Button
                        onClick={() => sendNda.mutate(req.id)}
                        disabled={sendNda.isPending}
                        className="flex-1 md:flex-none"
                        data-testid={`button-send-nda-${req.id}`}
                      >
                        <Mail className="w-4 h-4 mr-2" /> Send NDA
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => startKyc.mutate(req.id)}
                        disabled={startKyc.isPending}
                        data-testid={`button-start-kyc-${req.id}`}
                      >
                        <ShieldCheck className="w-4 h-4 mr-2" /> Send AML/KYC
                      </Button>
                      <Button
                        onClick={() => approve.mutate(req.id)}
                        disabled={approve.isPending}
                        data-testid={`button-approve-${req.id}`}
                      >
                        Approve Pitch Deck
                      </Button>
                    </div>
                  ) : req.status === 'nda_sent' ? (
                    <div className="flex flex-1 flex-wrap gap-2 md:flex-none">
                      <Button
                        onClick={() => sendNda.mutate(req.id)}
                        disabled={sendNda.isPending}
                        variant="outline"
                        data-testid={`button-resend-nda-${req.id}`}
                      >
                        Resend NDA
                      </Button>
                      <Button
                        onClick={() => startKyc.mutate(req.id)}
                        disabled={startKyc.isPending}
                        data-testid={`button-start-kyc-${req.id}`}
                      >
                        Confirm signed & send AML/KYC
                      </Button>
                      <Button
                        onClick={() => approve.mutate(req.id)}
                        disabled={approve.isPending}
                        data-testid={`button-approve-${req.id}`}
                      >
                        Approve Pitch Deck
                      </Button>
                    </div>
                  ) : req.status === 'kyc_pending' ? (
                    <div className="flex flex-1 flex-wrap gap-2 md:flex-none">
                      <Button
                        onClick={() => startKyc.mutate(req.id)}
                        disabled={startKyc.isPending}
                        data-testid={`button-resend-kyc-${req.id}`}
                      >
                        <Mail className="w-4 h-4 mr-2" /> Resend AML/KYC
                      </Button>
                      <Button
                        onClick={() => approve.mutate(req.id)}
                        disabled={approve.isPending}
                        data-testid={`button-approve-${req.id}`}
                      >
                        Approve Pitch Deck
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={() => approve.mutate(req.id)}
                      disabled={approve.isPending}
                      data-testid={`button-approve-${req.id}`}
                    >
                      <ShieldCheck className="w-4 h-4 mr-2" /> Approve Pitch Deck
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="font-mono font-bold text-sm uppercase tracking-wider mb-4 border-l-2 border-border pl-3">Reviewed requests</h3>
        {reviewed.length === 0 ? (
          <Empty>No reviewed requests yet.</Empty>
        ) : (
          <div className="grid gap-4">
            {reviewed.map((req) => (
              <div key={req.id} className="border border-border bg-card/50 p-5 flex flex-col md:flex-row gap-6 justify-between items-start md:items-center" data-testid={`row-reviewed-${req.id}`}>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <div className="font-bold text-lg">{req.name}</div>
                    <Badge variant={req.status === 'approved' ? 'default' : 'destructive'} className="font-mono text-[10px]">
                      {req.status.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1 text-sm font-mono text-muted-foreground mb-2">
                    <a href={`mailto:${req.email}`} className="hover:text-foreground">{req.email}</a>
                    {req.phone ? (
                      <a href={`tel:${req.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                        <Phone className="h-3 w-3" /> {req.phone}
                      </a>
                    ) : <span className="text-xs">Mobile not recorded</span>}
                  </div>
                  {req.status === 'approved' && (
                    <div className="flex gap-4 text-xs font-mono mt-3 text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Expires: {req.tokenExpiresAt ? format(new Date(req.tokenExpiresAt), 'MMM d, HH:mm') : 'N/A'}</span>
                      <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> Email: {req.emailSent ? 'Sent' : 'Failed'}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2 shrink-0 items-end">
                  <div className="flex flex-wrap gap-2 justify-end">
                    {req.status === 'approved' && (
                      <>
                        {req.accessToken && (
                          <Button size="sm" variant="outline" className="text-xs" onClick={() => handleCopyLink(req.accessToken!)}>
                            <Copy className="w-3 h-3 mr-2" /> Copy link
                          </Button>
                        )}
                        {!req.emailSent && (
                          <Button size="sm" variant="outline" className="text-xs" onClick={() => resend.mutate(req.id)}>
                            <Mail className="w-3 h-3 mr-2" /> Resend email
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => handleExtend(req.id)}
                          disabled={extend.isPending}
                          data-testid={`button-extend-${req.id}`}
                        >
                          {extend.isPending && extend.variables === req.id
                            ? <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                            : <RefreshCw className="w-3 h-3 mr-2" />}
                          Extend 7 days
                        </Button>
                        <Button size="sm" variant="outline" className="text-xs border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => revoke.mutate(req.id)}>
                          <XCircle className="w-3 h-3 mr-2" /> Revoke
                        </Button>
                      </>
                    )}
                    {(req.status === 'denied' || req.status === 'revoked') && (
                      <Button size="sm" variant="outline" className="text-xs" onClick={() => approve.mutate(req.id)}>
                        <CheckCircle className="w-3 h-3 mr-2" /> Re-approve
                      </Button>
                    )}
                  </div>
                  {(req.status === 'approved' || req.status === 'revoked') && (
                    <Button size="sm" variant="ghost" className="text-xs text-muted-foreground" onClick={() => setAnalyticsRequestId(req.id)} data-testid={`button-analytics-${req.id}`}>
                      <BarChart3 className="w-3 h-3 mr-2" /> View analytics
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Dialog open={!!analyticsRequestId} onOpenChange={(o) => !o && setAnalyticsRequestId(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-mono tracking-wider">
              <BarChart3 className="w-5 h-5 text-primary" /> Engagement analytics
            </DialogTitle>
          </DialogHeader>
          {analyticsRequestId && <AnalyticsView requestId={analyticsRequestId} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AnalyticsView({ requestId }: { requestId: string }) {
  const { data: summary, isLoading: loadingSummary } = useDeckViews(requestId);
  const { data: breakdown, isLoading: loadingBreakdown } = useDeckViewsBreakdown(requestId);

  if (loadingSummary || loadingBreakdown) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4 border-b border-border pb-6">
        <Stat value={summary?.viewCount || 0} label="Total views" />
        <Stat value={summary?.maxSlideReached !== undefined ? summary.maxSlideReached + 1 : 0} label="Max slide reached" accent />
        <Stat value={summary?.lastViewedAt ? format(new Date(summary.lastViewedAt), 'MMM d, HH:mm') : 'Never'} label="Last viewed" small />
      </div>
      <div className="max-h-[400px] overflow-y-auto pr-2">
        <table className="w-full text-sm text-left">
          <thead className="font-mono text-xs text-muted-foreground sticky top-0 bg-background">
            <tr>
              <th className="p-3 border-b border-border">Slide</th>
              <th className="p-3 border-b border-border text-right">Views</th>
              <th className="p-3 border-b border-border text-right">Total time</th>
              <th className="p-3 border-b border-border text-right">Avg time</th>
            </tr>
          </thead>
          <tbody>
            {breakdown?.map((b, i) => (
              <tr key={i} className="border-b border-border/50 hover:bg-secondary/50">
                <td className="p-3">
                  <span className="font-mono text-xs text-muted-foreground inline-block w-6">{b.slideIndex + 1}.</span>
                  {SLIDE_NAMES[b.slideIndex] || `Slide ${b.slideIndex + 1}`}
                </td>
                <td className="p-3 text-right font-mono text-muted-foreground">{b.viewCount}</td>
                <td className="p-3 text-right font-mono text-muted-foreground">{b.totalTimeSeconds}s</td>
                <td className="p-3 text-right font-mono text-primary">{b.avgTimeSeconds}s</td>
              </tr>
            ))}
            {(!breakdown || breakdown.length === 0) && (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground font-mono text-xs">No slide data available yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SlideEngagementAdmin() {
  const { data: breakdown, isLoading } = useSlideAggregateBreakdown();
  return <SlideEngagement breakdown={breakdown} isLoading={isLoading} slideNames={SLIDE_NAMES} />;
}

function EnquiriesAdmin() {
  const {
    data: enquiries = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useEtherealEnquiries();
  const deleteMutation = useDeleteEtherealEnquiry();

  if (isLoading) return <Spinner />;
  if (isError) {
    return (
      <div className="border border-destructive/40 bg-destructive/5 p-6" data-testid="enquiries-error">
        <div className="flex items-start gap-3">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="flex-1">
            <div className="font-mono text-sm font-bold uppercase tracking-wider">Could not load enquiries</div>
            <p className="mt-1 text-sm text-muted-foreground">
              {(error as Error)?.message || 'The enquiries request failed. Please try again.'}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              disabled={isFetching}
              onClick={() => refetch()}
              data-testid="button-retry-enquiries"
            >
              {isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground" data-testid="enquiries-count">
        {enquiries.length} {enquiries.length === 1 ? 'enquiry' : 'enquiries'}
      </div>
      {enquiries.map((enq) => (
        <div key={enq.id} className="border border-border bg-card p-6 flex flex-col md:flex-row justify-between items-start gap-6" data-testid={`row-enquiry-${enq.id}`}>
          <div className="flex-1 w-full">
            <div className="flex items-center justify-between w-full mb-2">
              <div className="font-bold text-lg">{enq.name}</div>
              {enq.investmentAmount && <div className="font-mono text-primary font-bold bg-primary/10 px-3 py-1 border border-primary/20">{enq.investmentAmount}</div>}
            </div>
            <div className="flex flex-col gap-1 text-sm font-mono text-muted-foreground mb-2">
              <span>{enq.email}</span>
              {enq.phone && <span>{enq.phone}</span>}
            </div>
            {enq.message && <div className="bg-secondary/50 border border-border p-4 text-sm italic mt-4">{enq.message}</div>}
            <div className="text-xs text-muted-foreground mt-4 font-mono">Submitted: {format(new Date(enq.submittedAt), 'MMM d, HH:mm')}</div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(enq.id)} className="text-muted-foreground hover:text-destructive" data-testid={`button-delete-enquiry-${enq.id}`}>
            <Trash2 className="w-5 h-5" />
          </Button>
        </div>
      ))}
      {enquiries.length === 0 && <Empty>No enquiries yet.</Empty>}
    </div>
  );
}

function Spinner() {
  return <div className="p-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="p-8 border border-border border-dashed text-center text-muted-foreground font-mono text-sm">{children}</div>;
}

function Stat({ value, label, accent, small }: { value: React.ReactNode; label: string; accent?: boolean; small?: boolean }) {
  return (
    <div className="border border-border bg-card p-4 text-center">
      <div className={`font-mono font-bold ${small ? 'text-sm py-1' : 'text-2xl'} ${accent ? 'text-primary' : ''}`}>{value}</div>
      <div className="text-xs font-mono text-muted-foreground mt-1 uppercase">{label}</div>
    </div>
  );
}
