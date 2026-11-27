import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

// Admin API helpers for the central admin portal.
// Same-origin: /api is routed to the shared api-server in dev and prod.

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    cache: 'no-store',
    headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    ...init,
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    const err = new Error(body?.error ?? `Request failed (${res.status})`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return res.json() as Promise<T>;
}

// ---- Admin session ----

export interface AdminSession {
  isAdmin: boolean;
}

export function useAdminSession() {
  return useQuery<AdminSession>({
    queryKey: ['admin-session'],
    queryFn: () => apiFetch('/api/admin/session'),
    staleTime: 60_000,
    retry: false,
  });
}

export function useAdminLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (password: string) =>
      apiFetch('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-session'] }),
  });
}

export function useAdminLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch('/api/admin/logout', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

// ---- Ethereal ----

export interface EtherealEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  investmentAmount?: string | null;
  message?: string | null;
  submittedAt: string;
}

export interface PitchDeckRequest {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  message?: string | null;
  status: 'pending' | 'nda_sent' | 'kyc_pending' | 'kyc_submitted' | 'approved' | 'denied' | 'revoked';
  requestedAt: string;
  accessToken?: string | null;
  tokenExpiresAt?: string | null;
  emailSent?: boolean;
  kycData?: Record<string, unknown> | null;
  kycSubmittedAt?: string | null;
}

export interface DeckViewSummary {
  viewCount: number;
  maxSlideReached?: number;
  lastViewedAt?: string | null;
}

export interface SlideBreakdownRow {
  slideIndex: number;
  viewCount: number;
  totalTimeSeconds: number;
  avgTimeSeconds: number;
}

export interface AggregateSlideRow extends SlideBreakdownRow {
  investorCount: number;
}

export const useEtherealEnquiries = () =>
  useQuery<EtherealEnquiry[]>({ queryKey: ['ethereal-enquiries'], queryFn: () => apiFetch('/api/ethereal/enquiries') });

export function useDeleteEtherealEnquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/ethereal/enquiry/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ethereal-enquiries'] }),
  });
}

export const usePitchDeckRequests = () =>
  useQuery<PitchDeckRequest[]>({ queryKey: ['pitch-deck-requests'], queryFn: () => apiFetch('/api/ethereal/pitch-deck/requests') });

function deckAction(action: 'approve' | 'deny' | 'revoke' | 'extend' | 'resend' | 'send-nda' | 'start-kyc') {
  return function useDeckAction() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => apiFetch(`/api/ethereal/pitch-deck/${action}/${id}`, { method: 'POST' }),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['pitch-deck-requests'] }),
    });
  };
}

export const useApproveDeck = deckAction('approve');
export const useSendNda = deckAction('send-nda');
export const useStartKyc = deckAction('start-kyc');
export const useDenyDeck = deckAction('deny');
export const useRevokeDeck = deckAction('revoke');
export const useExtendDeckAccess = deckAction('extend');
export const useResendDeckEmail = deckAction('resend');

export const useDeckViews = (requestId: string) =>
  useQuery<DeckViewSummary>({
    queryKey: ['deck-views', requestId],
    queryFn: () => apiFetch(`/api/ethereal/pitch-deck/views/${requestId}`),
  });

export const useDeckViewsBreakdown = (requestId: string) =>
  useQuery<SlideBreakdownRow[]>({
    queryKey: ['deck-views-breakdown', requestId],
    queryFn: () => apiFetch(`/api/ethereal/pitch-deck/views/${requestId}/breakdown`),
  });

export const useSlideAggregateBreakdown = () =>
  useQuery<AggregateSlideRow[]>({
    queryKey: ['slide-aggregate-breakdown'],
    queryFn: () => apiFetch('/api/ethereal/pitch-deck/aggregate-breakdown'),
  });

export const useVtnamSlideAggregateBreakdown = () =>
  useQuery<AggregateSlideRow[]>({
    queryKey: ['vtnam-slide-aggregate-breakdown'],
    queryFn: () => apiFetch('/api/pitch-deck/aggregate-breakdown'),
  });

// ---- Investor portal ----

export interface InvestorEnquiry {
  id: string | number;
  name: string;
  email: string;
  phone?: string | null;
  investmentAmount?: string | null;
  message?: string | null;
  referralSource?: string | null;
  submittedAt: string;
}

export interface ShareEvent {
  id: string | number;
  product: 'spartan' | 'vtnam' | 'ethereal';
  platform: string;
  browserType?: string | null;
  city?: string | null;
  country?: string | null;
  sharedAt: string;
}

export const useInvestorEnquiries = () =>
  useQuery<InvestorEnquiry[]>({ queryKey: ['investor-enquiries'], queryFn: () => apiFetch('/api/investor-enquiries') });

export function useDeleteInvestorEnquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => apiFetch(`/api/investor-enquiries/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investor-enquiries'] }),
  });
}

export const useShareEvents = () =>
  useQuery<ShareEvent[]>({ queryKey: ['share-events'], queryFn: () => apiFetch('/api/share-events') });

// ---- VTNAM (Spartan Capital) pitch deck requests ----

export const useVtnamPitchDeckRequests = () =>
  useQuery<PitchDeckRequest[]>({ queryKey: ['vtnam-pitch-deck-requests'], queryFn: () => apiFetch('/api/pitch-deck/requests') });

function vtnamDeckAction(action: 'approve' | 'deny' | 'revoke' | 'resend') {
  return function useVtnamDeckAction() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: (id: string) => apiFetch(`/api/pitch-deck/${action}/${id}`, { method: 'POST' }),
      onSuccess: () => qc.invalidateQueries({ queryKey: ['vtnam-pitch-deck-requests'] }),
    });
  };
}

export const useApproveVtnamDeck = vtnamDeckAction('approve');
export const useDenyVtnamDeck = vtnamDeckAction('deny');
export const useRevokeVtnamDeck = vtnamDeckAction('revoke');
export const useResendVtnamDeckEmail = vtnamDeckAction('resend');

// ---- Email campaigns (segmented, safety-filtered) ----

export interface AudiencePreview {
  total: number;
  excluded: number;
  eligible: number;
  hardCap: number;
}

export interface ContactSource {
  source: string;
  count: number;
}

export function useAudiencePreview(params: { dealSlug?: string; source?: string; engagedOnly?: boolean }) {
  const q = new URLSearchParams();
  if (params.dealSlug) q.set('dealSlug', params.dealSlug);
  if (params.source) q.set('source', params.source);
  if (params.engagedOnly) q.set('engagedOnly', 'true');
  const enabled = !!(params.dealSlug || params.source || params.engagedOnly);
  return useQuery<AudiencePreview>({
    queryKey: ['audience-preview', params.dealSlug ?? '', params.source ?? '', !!params.engagedOnly],
    queryFn: () => apiFetch(`/api/crm/campaigns/audience-preview?${q.toString()}`),
    enabled,
  });
}

export const useContactSources = () =>
  useQuery<ContactSource[]>({ queryKey: ['contact-sources'], queryFn: () => apiFetch('/api/crm/campaigns/sources') });

export interface SendCampaignInput {
  name: string;
  subject: string;
  htmlContent: string;
  dealSlug?: string;
  source?: string;
  engagedOnly?: boolean;
  fromName?: string;
  fromEmail?: string;
  maxRecipients?: number;
}

export function useSendCampaign() {
  const qc = useQueryClient();
  return useMutation<{ success: boolean; campaignId: string; queued: number }, Error, SendCampaignInput>({
    mutationFn: (data) => apiFetch('/api/crm/campaigns', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/crm/campaigns'] }),
  });
}
