import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect, useState, useMemo } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { InvestorEnquiry, ShareEvent, EmailCampaign, Contact, ContactList, AdminLoginLog } from "@workspace/db";
import { LogOut, Download, Trash2, Share2, TrendingUp, Users, DollarSign, Globe, Monitor, MapPin, Link2, Copy, Check, Mail, Search, Plus, Edit, Send, Eye, Trash, UserPlus, BarChart3, RefreshCw, ArrowUpDown, List, Upload, X, Settings, FileDown, Shield, AlertTriangle, MessageSquare, Phone, ExternalLink, AlertCircle, Sparkles, Clock, ImagePlus, BookOpen } from "lucide-react";
import { RichTextEditor } from "@/components/RichTextEditor";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from "xlsx";

export default function Admin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // URL Builder state
  const [baseUrl, setBaseUrl] = useState("");
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [copied, setCopied] = useState(false);

  // Social Media state
  const [socialContent, setSocialContent] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [socialMediaUrls, setSocialMediaUrls] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [scheduleType, setScheduleType] = useState("immediate");
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>();
  const [scheduledTime, setScheduledTime] = useState("12:00");
  const [recurringFrequency, setRecurringFrequency] = useState("daily");
  const [importCampaignDialogOpen, setImportCampaignDialogOpen] = useState(false);

  const { data: session, isLoading: sessionLoading } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/session"],
  });

  const { data: enquiries, isLoading: enquiriesLoading } = useQuery<InvestorEnquiry[]>({
    queryKey: ["/api/investor-enquiries"],
    enabled: !!session?.isAdmin,
  });

  type ShareApplication = {
    id: string;
    applicant1Name: string;
    applicant2Name?: string | null;
    email: string;
    phone: string;
    investmentAmountUsd: number;
    numberOfUnits: number;
    addressStreet: string;
    addressSuburb: string;
    addressState?: string | null;
    addressPostcode: string;
    addressCountry: string;
    tfnAbnApplicant1?: string | null;
    tfnAbnApplicant2?: string | null;
    declarationAccepted: boolean;
    passportPath?: string | null;
    driversLicensePath?: string | null;
    bankTransferPath?: string | null;
    status: string;
    notes?: string | null;
    submittedAt: string;
    reviewedAt?: string | null;
  };

  const { data: shareApplications, isLoading: shareApplicationsLoading, refetch: refetchApplications } = useQuery<ShareApplication[]>({
    queryKey: ["/api/share-applications"],
    enabled: !!session?.isAdmin,
  });

  const updateApplicationMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status?: string; notes?: string }) => {
      const res = await fetch(`/api/share-applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update application");
      return res.json();
    },
    onSuccess: () => { refetchApplications(); },
  });

  const deleteApplicationMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/share-applications/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete application");
      return res.json();
    },
    onSuccess: () => { refetchApplications(); },
  });

  const { data: pitchDeckRequests } = useQuery<{ id: string; status: string }[]>({
    queryKey: ["/api/pitch-deck/requests"],
    enabled: !!session?.isAdmin,
    refetchInterval: 30000,
    select: (data) => data.filter((r) => r.status === "pending"),
  });

  const { data: shareEvents, isLoading: shareEventsLoading } = useQuery<ShareEvent[]>({
    queryKey: ["/api/share-events"],
    enabled: !!session?.isAdmin,
  });



  // Fetch Facebook Ads analytics
  const { data: facebookAnalytics, isLoading: facebookLoading } = useQuery<{
    error?: string;
    campaigns?: Array<{
      id: string;
      name: string;
      impressions: number;
      clicks: number;
      spend: number;
      conversions: number;
    }>;
  }>({
    queryKey: ["/api/analytics/facebook"],
    enabled: !!session?.isAdmin,
    retry: false,
  });

  // Fetch Google Analytics data
  const { data: googleAnalytics, isLoading: googleLoading } = useQuery<{
    error?: string;
    campaigns?: Array<{
      id: string;
      name: string;
      impressions: number;
      clicks: number;
      spend: number;
      conversions: number;
    }>;
    traffic?: Array<{
      date: string;
      users: number;
      sessions: number;
      pageViews: number;
    }>;
    summary?: {
      totalUsers: number;
      sessions: number;
      pageViews: number;
      bounceRate: number;
      avgSessionDuration: number;
      conversions: number;
      conversionRate: number;
      impressions: number;
      clicks: number;
      adSpend: number;
    };
  }>({
    queryKey: ["/api/analytics/google"],
    enabled: !!session?.isAdmin,
    retry: false,
  });

  // Fetch LinkedIn Ads analytics
  const { data: linkedInAnalytics, isLoading: linkedInLoading } = useQuery<{
    error?: string;
    campaigns?: Array<{
      id: string;
      name: string;
      status: string;
      impressions: number;
      clicks: number;
      spend: number;
      conversions: number;
    }>;
    adAccounts?: Array<{
      id: string;
      name: string;
    }>;
  }>({
    queryKey: ["/api/analytics/linkedin"],
    enabled: !!session?.isAdmin,
    retry: false,
  });

  // Fetch OAuth debug info
  const { data: oauthDebug, isLoading: oauthDebugLoading, refetch: refetchOauthDebug } = useQuery<{
    timestamp: string;
    environment: string;
    host: string;
    databaseConnections: Array<{
      provider: string;
      accountId: string | null;
      hasAccessToken: boolean;
      accessTokenLength: number;
      hasRefreshToken: boolean;
      expiresAt: string | null;
      createdAt: string;
      updatedAt: string;
    }>;
    platformStatus: {
      twitter: boolean;
      facebook: boolean;
      linkedin: boolean;
    };
    legacySettings: {
      facebook: {
        hasPageId: boolean;
        hasPageToken: boolean;
        pageTokenLength: number;
      };
      linkedin: {
        hasAccessToken: boolean;
        hasPersonUrn: boolean;
        accessTokenLength: number;
      };
    };
    secrets: {
      facebookAppId: boolean;
      facebookAppSecret: boolean;
      linkedinClientId: boolean;
      linkedinClientSecret: boolean;
    };
  }>({
    queryKey: ["/api/oauth/debug"],
    enabled: !!session?.isAdmin,
    retry: false,
  });

  // Fetch settings
  const { data: settings } = useQuery<Record<string, string>>({
    queryKey: ["/api/settings"],
    enabled: !!session?.isAdmin,
  });

  // Fetch email campaigns
  const { data: campaigns } = useQuery<EmailCampaign[]>({
    queryKey: ["/api/email-campaigns"],
    enabled: !!session?.isAdmin,
  });

  // Brevo CRM state
  const [brevoContactSearch, setBrevoContactSearch] = useState("");
  const [brevoCampaignStatus, setBrevoCampaignStatus] = useState("all");

  const { data: brevoStats, refetch: refetchBrevoStats } = useQuery<any>({
    queryKey: ["/api/admin/brevo/stats"],
    enabled: !!session?.isAdmin,
  });
  const { data: brevoContacts, isLoading: brevoContactsLoading } = useQuery<any>({
    queryKey: ["/api/admin/brevo/contacts", brevoContactSearch],
    enabled: !!session?.isAdmin,
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "50" });
      if (brevoContactSearch) params.set("search", brevoContactSearch);
      const res = await fetch(`/api/admin/brevo/contacts?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch Brevo contacts");
      return res.json();
    },
  });
  const { data: brevoCampaigns, isLoading: brevoCampaignsLoading } = useQuery<any>({
    queryKey: ["/api/admin/brevo/campaigns", brevoCampaignStatus],
    enabled: !!session?.isAdmin,
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "30" });
      if (brevoCampaignStatus !== "all") params.set("status", brevoCampaignStatus);
      const res = await fetch(`/api/admin/brevo/campaigns?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch Brevo campaigns");
      return res.json();
    },
  });
  const { data: brevoLists } = useQuery<any>({
    queryKey: ["/api/admin/brevo/lists"],
    enabled: !!session?.isAdmin,
  });

  // Brevo email dialog state
  const [brevoEmailOpen, setBrevoEmailOpen] = useState(false);
  const [brevoEmailTo, setBrevoEmailTo] = useState("");
  const [brevoEmailToName, setBrevoEmailToName] = useState("");
  const [brevoEmailSubject, setBrevoEmailSubject] = useState("");
  const [brevoEmailBody, setBrevoEmailBody] = useState("");
  const [brevoEmailPreview, setBrevoEmailPreview] = useState(false);

  function buildBrevoPreviewHtml(subject: string, toName: string, bodyText: string): string {
    const firstName = toName ? toName.split(" ")[0] : "Investor";
    const greeting = `Dear ${firstName},`;
    const bodyHtml = bodyText.replace(/\n/g, "<br>");
    const year = new Date().getFullYear();
    return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>body{margin:0;padding:0;background:#0f172a;font-family:Arial,Helvetica,sans-serif;}
.wrap{background:#0f172a;padding:32px 16px;}
.card{max-width:580px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.4);}
.hdr{background:linear-gradient(135deg,#0f172a 0%,#1e293b 50%,#0f172a 100%);padding:40px 40px 32px;text-align:center;}
.brand{font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;color:#c9a84c;margin-bottom:12px;}
.divider-sm{width:60px;height:2px;background:linear-gradient(90deg,transparent,#c9a84c,transparent);margin:0 auto 20px;}
.hdr h1{margin:0;font-size:22px;font-weight:300;color:#f8fafc;letter-spacing:1px;line-height:1.3;}
.divider-lg{width:80px;height:1px;background:linear-gradient(90deg,transparent,#c9a84c,transparent);margin:20px auto 0;}
.body{padding:36px 40px 0;color:#334155;font-size:15px;line-height:1.8;}
.sig-wrap{padding:24px 40px 0;}
.sig-name{font-size:14px;font-weight:700;color:#1e293b;margin:0;}
.sig-title{font-size:12px;color:#c9a84c;font-weight:600;letter-spacing:.5px;margin:2px 0;}
.sig-contact{font-size:12px;color:#64748b;margin:6px 0 0;line-height:1.9;}
.sig-contact a{color:#c9a84c;text-decoration:none;}
.sig-logo{margin-top:16px;}
.ftr{background:#f8fafc;padding:24px 40px;margin-top:28px;font-size:11px;color:#94a3b8;text-align:center;line-height:1.6;}
</style></head>
<body>
<div class="wrap">
<div class="card">
  <div class="hdr">
    <img src="https://vtnamsports.spartancapital.com.au/logo-email.png" alt="Spartan Capital Management" width="160" style="display:block;margin:0 auto 16px auto;max-width:160px;" />
    <div class="divider-sm"></div>
    <h1>${subject || "(No Subject)"}</h1>
    <div class="divider-lg"></div>
  </div>
  <div class="body">
    <p style="margin:0 0 16px">${greeting}</p>
    <div>${bodyHtml || '<span style="color:#94a3b8">(Your message will appear here)</span>'}</div>
  </div>
  <div style="padding:28px 40px 0"><div style="height:1px;background:linear-gradient(90deg,transparent,#e2e8f0,transparent)"></div></div>
  <div class="sig-wrap">
    <p class="sig-name">Darren Patterson</p>
    <p class="sig-title">Director</p>
    <p class="sig-contact">
      Email: <a href="mailto:contact@spartancapital.com.au">contact@spartancapital.com.au</a><br>
      Level 26, 1 Bligh St, Sydney NSW 2000<br>
      Phone: +61(02) 8226 8592<br>
      M (AU): +61 427 534 959<br>
      M (UK): +4477 4100 3145<br>
      M (UAE): +971 528944604<br>
      Web: <a href="https://www.spartancapital.com.au">www.spartancapital.com.au</a>
    </p>
    <div class="sig-logo">
      <img src="https://vtnamsports.spartancapital.com.au/logo-email.png" alt="Spartan Capital Management" width="120" style="display:block;max-width:120px;" />
    </div>
  </div>
  <div style="padding:16px 40px 0">
    <div style="height:1px;background:linear-gradient(90deg,transparent,#e2e8f0,transparent)"></div>
    <p style="font-size:10px;color:#94a3b8;line-height:1.7;margin:12px 0 0 0;">NOTICE: If received in error, please destroy, and notify sender. Sender does not intend to waive confidentiality or privilege. Use of this email is prohibited when received in error. "Spartan" refers to Spartan Capital Management Pty Ltd (ABN: 43 626 331 217) (Australian Financial Services Licence No: 514394). Because this document has been prepared without consideration of any specific client's investment objectives, financial situation or needs, a Spartan Capital investment adviser should be consulted before any investment decision is made. While this document is based on the information from sources which are considered reliable, Spartan, its directors, employees and consultants do not represent, warrant or guarantee, expressly or impliedly, that the information contained in this document is complete or accurate. Spartan does not accept any responsibility to inform you of any matter that subsequently comes to its notice, which may affect any of the information contained in this document. This document is a private communication to clients and is not intended for public circulation or for the use of any third party, without the prior approval of Spartan. Disclosure of Interest: Spartan receives commission from dealing in securities and its authorised representatives, or introducers of business, may directly share in this commission. Spartan and its associates may hold shares in the companies recommended.</p>
  </div>
  <div class="ftr">
    &copy; ${year} Spartan Capital Management Pty Ltd &middot; ABN: 43 626 331 217 &middot; AFSL: 514394<br>
    You are receiving this email because you expressed interest in Spartan Capital investment opportunities.<br>
    <a href="#" style="color:#c9a84c;text-decoration:underline;font-size:11px;">Unsubscribe</a>
  </div>
</div>
</div>
</body></html>`;
  }

  const sendBrevoEmailMutation = useMutation({
    mutationFn: async (data: { to: string; toName: string; subject: string; htmlContent: string }) =>
      apiRequest("POST", "/api/admin/brevo/send-email", data),
    onSuccess: () => {
      toast({ title: "Email sent", description: "Delivered via Brevo with tracking enabled." });
      setBrevoEmailOpen(false);
      setBrevoEmailSubject("");
      setBrevoEmailBody("");
    },
    onError: (err: any) => toast({ title: "Send failed", description: err.message, variant: "destructive" }),
  });

  const syncEnquiriesMutation = useMutation({
    mutationFn: async () => apiRequest("POST", "/api/admin/brevo/sync-enquiries", {}),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brevo/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/brevo/contacts"] });
      toast({ title: "Sync complete", description: `${data.synced} enquiries synced to Brevo (${data.failed} failed).` });
    },
    onError: (err: any) => toast({ title: "Sync failed", description: err.message, variant: "destructive" }),
  });

  // ── Email Templates ──────────────────────────────────────────────────────────
  const { data: savedEmailTemplates = [], refetch: refetchEmailTemplates } = useQuery<any[]>({
    queryKey: ["/api/admin/email-templates"],
    enabled: !!session?.isAdmin,
  });

  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [templateName, setTemplateName] = useState("");
  const [templateSubject, setTemplateSubject] = useState("");
  const [templateBody, setTemplateBody] = useState("");
  const [templatePreviewOpen, setTemplatePreviewOpen] = useState(false);

  const createTemplateMutation = useMutation({
    mutationFn: (data: { name: string; subject: string; body: string }) =>
      apiRequest("POST", "/api/admin/email-templates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-templates"] });
      setTemplateDialogOpen(false);
      toast({ title: "Template saved" });
    },
    onError: (err: any) => toast({ title: "Failed to save", description: err.message, variant: "destructive" }),
  });

  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; name: string; subject: string; body: string }) =>
      apiRequest("PUT", `/api/admin/email-templates/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-templates"] });
      setTemplateDialogOpen(false);
      toast({ title: "Template updated" });
    },
    onError: (err: any) => toast({ title: "Failed to update", description: err.message, variant: "destructive" }),
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/email-templates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-templates"] });
      toast({ title: "Template deleted" });
    },
    onError: (err: any) => toast({ title: "Failed to delete", description: err.message, variant: "destructive" }),
  });

  function openNewTemplate() {
    setEditingTemplate(null);
    setTemplateName("");
    setTemplateSubject("");
    setTemplateBody("");
    setTemplatePreviewOpen(false);
    setTemplateDialogOpen(true);
  }

  function openEditTemplate(t: any) {
    setEditingTemplate(t);
    setTemplateName(t.name);
    setTemplateSubject(t.subject);
    setTemplateBody(t.body);
    setTemplatePreviewOpen(false);
    setTemplateDialogOpen(true);
  }

  function saveTemplate() {
    if (editingTemplate) {
      updateTemplateMutation.mutate({ id: editingTemplate.id, name: templateName, subject: templateSubject, body: templateBody });
    } else {
      createTemplateMutation.mutate({ name: templateName, subject: templateSubject, body: templateBody });
    }
  }

  // ── Send History ─────────────────────────────────────────────────────────────
  const { data: sendHistory = [], refetch: refetchSendHistory } = useQuery<any[]>({
    queryKey: ["/api/admin/email-sends"],
    enabled: !!session?.isAdmin,
  });

  // ── Bulk Send ────────────────────────────────────────────────────────────────
  const [bulkSendOpen, setBulkSendOpen] = useState(false);
  const [bulkSendSubject, setBulkSendSubject] = useState("");
  const [bulkSendBody, setBulkSendBody] = useState("");
  const [bulkSendTemplateId, setBulkSendTemplateId] = useState("");
  const [bulkSendSource, setBulkSendSource] = useState<"enquiries" | "brevo">("enquiries");
  const [bulkSendPreview, setBulkSendPreview] = useState(false);
  const [bulkSendFilterSent, setBulkSendFilterSent] = useState(false);
  const [bulkSendSelected, setBulkSendSelected] = useState<Set<string>>(new Set());

  const { data: enquiriesForBulk } = useQuery<any[]>({
    queryKey: ["/api/investor-enquiries"],
    enabled: bulkSendOpen && !!session?.isAdmin,
  });

  const { data: allBrevoContactsForBulk, isLoading: allBrevoContactsLoading } = useQuery<any>({
    queryKey: ["/api/admin/brevo/contacts/all"],
    enabled: bulkSendOpen && bulkSendSource === "brevo" && !!session?.isAdmin,
    staleTime: 5 * 60 * 1000,
  });

  // Already-sent emails from send history (for filter)
  const alreadySentEmails = useMemo(() => new Set((sendHistory || []).map((s: any) => s.toEmail?.toLowerCase())), [sendHistory]);

  // Full candidate list for current source (before manual selection)
  const bulkSendCandidates = useMemo(() => {
    let list: { email: string; name: string }[] = [];
    if (bulkSendSource === "enquiries") {
      list = (enquiriesForBulk || []).map((e: any) => ({ email: e.email, name: e.name || e.email }));
    } else {
      list = (allBrevoContactsForBulk?.contacts || [])
        .filter((c: any) => !c.emailBlacklisted)
        .map((c: any) => ({
          email: c.email,
          name: [c.attributes?.FIRSTNAME, c.attributes?.LASTNAME].filter(Boolean).join(" ") || c.email,
        }));
    }
    if (bulkSendFilterSent) list = list.filter(r => !alreadySentEmails.has(r.email?.toLowerCase()));
    return list;
  }, [bulkSendSource, enquiriesForBulk, allBrevoContactsForBulk, bulkSendFilterSent, alreadySentEmails]);

  // Auto-select all candidates when list changes
  useEffect(() => {
    setBulkSendSelected(new Set(bulkSendCandidates.map(r => r.email)));
  }, [bulkSendCandidates.length, bulkSendSource, bulkSendFilterSent]);

  const bulkSendMutation = useMutation({
    mutationFn: async (data: { recipients: any[]; subject: string; htmlContent: string; templateId?: string; templateName?: string }) =>
      apiRequest("POST", "/api/admin/brevo/bulk-send", data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/email-sends"] });
      toast({ title: "Bulk send complete", description: `${data.sent} sent, ${data.failed} failed.` });
      setBulkSendOpen(false);
    },
    onError: (err: any) => toast({ title: "Bulk send failed", description: err.message, variant: "destructive" }),
  });

  function startBulkSend() {
    const selectedTemplate = savedEmailTemplates.find((t: any) => t.id === bulkSendTemplateId);
    const recipients = bulkSendCandidates.filter(r => bulkSendSelected.has(r.email));
    bulkSendMutation.mutate({
      recipients,
      subject: bulkSendSubject,
      htmlContent: bulkSendBody.replace(/\n/g, "<br>"),
      templateId: selectedTemplate?.id,
      templateName: selectedTemplate?.name,
    });
  }

  // Template selection in compose dialog
  const [brevoSelectedTemplateId, setBrevoSelectedTemplateId] = useState("");

  // Fetch social media posts
  const { data: socialPosts, isLoading: socialPostsLoading } = useQuery<any[]>({
    queryKey: ["/api/social-media/posts"],
    enabled: !!session?.isAdmin,
  });

  // Fetch platform status
  const { data: platformStatus, refetch: refetchPlatformStatus } = useQuery<{
    twitter: boolean;
    facebook: boolean;
    linkedin: boolean;
  }>({
    queryKey: ["/api/social-media/platforms/status"],
    enabled: !!session?.isAdmin,
  });

  // Fetch OAuth connection status
  const { data: oauthStatus, refetch: refetchOAuthStatus } = useQuery<{
    google: { connected: boolean; accountId: string | null; expiresAt: Date | null; hasRefreshToken: boolean };
    facebook: { connected: boolean; accountId: string | null; expiresAt: Date | null; hasRefreshToken: boolean };
    linkedin: { connected: boolean };
    gmail: { connected: boolean; email: string | null };
  }>({
    queryKey: ["/api/oauth/status"],
    enabled: !!session?.isAdmin,
  });

  // Fetch OAuth redirect URIs
  const { data: oauthConfig } = useQuery<{
    google: { redirectUri: string };
    facebook: { redirectUri: string };
    linkedin: { redirectUri: string };
  }>({
    queryKey: ["/api/oauth/config"],
    enabled: !!session?.isAdmin,
  });

  // Pagination state for contacts
  const [contactsPage, setContactsPage] = useState(1);
  const [contactsPageSize, setContactsPageSize] = useState(100);
  
  // Contact search state (declared early for use in queries)
  const [contactSearchQuery, setContactSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedCountryFilter, setSelectedCountryFilter] = useState<string>("");
  
  // Active tab state
  const [activeTab, setActiveTab] = useState("metrics");
  
  // Handle OAuth callback success/error
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthResult = params.get('oauth');
    const provider = params.get('provider');
    const tab = params.get('tab');
    
    if (oauthResult && provider) {
      if (oauthResult === 'success') {
        // Invalidate platform status and OAuth status caches to refetch
        queryClient.invalidateQueries({ queryKey: ["/api/social-media/platforms/status"] });
        queryClient.invalidateQueries({ queryKey: ["/api/oauth/status"] });
        
        const providerName = provider === 'facebook-social' ? 'Facebook' :
                            provider === 'linkedin-social' ? 'LinkedIn' :
                            provider === 'google' ? 'Google' : provider;
        
        toast({
          title: "Connected Successfully",
          description: `${providerName} has been connected to your account.`,
        });
        
        // Switch to the appropriate tab if specified
        if (tab) {
          setActiveTab(tab);
        }
      } else if (oauthResult === 'error') {
        const providerName = provider === 'facebook-social' ? 'Facebook' :
                            provider === 'linkedin-social' ? 'LinkedIn' :
                            provider === 'google' ? 'Google' : provider;
        
        toast({
          title: "Connection Failed",
          description: `Failed to connect ${providerName}. Please try again.`,
          variant: "destructive",
        });
      }
      
      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, [toast]);
  
  // Debounce search query to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(contactSearchQuery);
      setContactsPage(1); // Reset to page 1 when search changes
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearchQuery]);

  // Fetch unique countries for filter dropdown
  const { data: countriesData } = useQuery<{ countries: string[] }>({
    queryKey: ["/api/contacts/countries"],
    enabled: !!session?.isAdmin,
  });

  const uniqueCountries = countriesData?.countries || [];

  // Fetch sender addresses
  const { data: senderAddresses } = useQuery<any[]>({
    queryKey: ["/api/sender-addresses"],
    enabled: !!session?.isAdmin,
  });

  // Fetch Resend metrics
  const { data: resendMetrics, isLoading: resendMetricsLoading } = useQuery<{
    database: {
      totalContacts: number;
      syncedContacts: number;
      pendingSync: number;
      hardBounces: number;
      softBounces: number;
      delivered: number;
      unsubscribed: number;
      marketingOptIn: number;
      syncRate: string;
      deliveryRate: string;
      bounceRate: string;
    };
    audience: {
      id: string;
      name: string;
      created_at: string;
    } | null;
    lastUpdated: string;
  }>({
    queryKey: ["/api/resend/metrics"],
    enabled: !!session?.isAdmin,
    refetchInterval: 60000, // Refresh every minute
  });

  // Fetch admin login logs
  const { data: loginLogs, isLoading: loginLogsLoading } = useQuery<AdminLoginLog[]>({
    queryKey: ["/api/admin/login-logs"],
    enabled: !!session?.isAdmin,
  });

  // Local state for settings
  const [facebookAdsAccountId, setFacebookAdsAccountId] = useState("");
  const [googlePropertyId, setGooglePropertyId] = useState("");
  
  // Campaign management state
  const [campaignDialogOpen, setCampaignDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<EmailCampaign | null>(null);
  const [campaignName, setCampaignName] = useState("");
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignHtmlContent, setCampaignHtmlContent] = useState("");
  const [campaignFromName, setCampaignFromName] = useState("Spartan Capital Management");
  const [campaignFromEmail, setCampaignFromEmail] = useState("dp@spartancapital.com.au");
  const [campaignAudienceId, setCampaignAudienceId] = useState<string>("");
  const [showPreview, setShowPreview] = useState(false);
  const [campaignIsTemplate, setCampaignIsTemplate] = useState(false);
  
  // Contact management state
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [newContactEmail, setNewContactEmail] = useState("");
  const [newContactFirstName, setNewContactFirstName] = useState("");
  const [newContactLastName, setNewContactLastName] = useState("");
  const [newContactMobile, setNewContactMobile] = useState("");
  const [newContactCompany, setNewContactCompany] = useState("");
  const [newContactAddress, setNewContactAddress] = useState("");
  
  // Campaign send state
  const [sendCampaignDialogOpen, setSendCampaignDialogOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<EmailCampaign | null>(null);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);

  // Sender address state
  const [senderDialogOpen, setSenderDialogOpen] = useState(false);
  const [newSenderName, setNewSenderName] = useState("");
  const [newSenderEmail, setNewSenderEmail] = useState("");

  // Contact sorting state
  const [sortField, setSortField] = useState<string>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Searchable fields state - controls which fields to search
  const [searchableFields, setSearchableFields] = useState({
    name: true,
    email: true,
    phone: true,
    mobile: true,
    leadStatus: true,
    favoriteContent: true,
    resendContactId: true,
  });
  
  // Advanced filter state
  const [advancedFilters, setAdvancedFilters] = useState({
    marketingOptIn: 'all', // 'all', 'yes', 'no'
    unsubscribed: 'all', // 'all', 'yes', 'no'
    bounceStatus: 'all', // 'all', 'none', 'soft', 'hard'
    deliveryStatus: 'all', // 'all', 'delivered', 'bounced', 'complained', 'failed'
    hasBounces: 'all', // 'all', 'yes', 'no'
  });
  
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(100);
  
  // Bulk selection state
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [selectAllMode, setSelectAllMode] = useState(false); // Select all contacts across all pages
  
  // Column visibility state
  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    email: true,
    phone: true,
    mobile: true,
    marketingEmailsBounced: true,
    leadStatus: true,
    favoriteContent: true,
    marketingOptIn: true,
    lastEmailReceived: true,
    createdAt: true,
  });
  
  // Advanced filters state
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>("all");
  const [marketingOptInFilter, setMarketingOptInFilter] = useState<string>("all");
  
  // Editing contact state
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [filterDomain, setFilterDomain] = useState("");
  const [activeQuickFilter, setActiveQuickFilter] = useState<string | null>(null);
  
  // Fetch contacts with pagination and search (moved here to be after filter state declarations)
  const { data: contactsData, isLoading: contactsLoading } = useQuery<{
    contacts: Contact[];
    total: number;
  }>({
    queryKey: ["/api/contacts", contactsPage, contactsPageSize, debouncedSearchQuery, selectedCountryFilter, leadStatusFilter, marketingOptInFilter, filterDomain, advancedFilters, activeQuickFilter, sortField, sortDirection],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: contactsPage.toString(),
        pageSize: contactsPageSize.toString(),
        sortField: sortField,
        sortOrder: sortDirection,
      });
      if (debouncedSearchQuery) {
        params.append('q', debouncedSearchQuery);
      }
      if (selectedCountryFilter) {
        params.append('country', selectedCountryFilter);
      }
      if (leadStatusFilter && leadStatusFilter !== 'all') {
        params.append('leadStatus', leadStatusFilter);
      }
      if (marketingOptInFilter && marketingOptInFilter !== 'all') {
        params.append('marketingOptIn', marketingOptInFilter);
      }
      if (filterDomain) {
        params.append('domain', filterDomain);
      }
      if (advancedFilters.unsubscribed && advancedFilters.unsubscribed !== 'all') {
        params.append('unsubscribed', advancedFilters.unsubscribed);
      }
      if (advancedFilters.bounceStatus && advancedFilters.bounceStatus !== 'all') {
        params.append('bounceStatus', advancedFilters.bounceStatus);
      }
      if (advancedFilters.deliveryStatus && advancedFilters.deliveryStatus !== 'all') {
        params.append('deliveryStatus', advancedFilters.deliveryStatus);
      }
      if (activeQuickFilter && activeQuickFilter !== 'all') {
        params.append('quickFilter', activeQuickFilter);
      }
      const res = await fetch(`/api/contacts?${params}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to fetch contacts: ${res.statusText}`);
      return res.json();
    },
    enabled: !!session?.isAdmin,
  });

  const contacts = contactsData?.contacts || [];
  const totalContacts = contactsData?.total || 0;
  const contactsTotalPages = Math.ceil(totalContacts / contactsPageSize);
  
  // Messaging state (SMS/WhatsApp)
  const [messagingDialogOpen, setMessagingDialogOpen] = useState(false);
  const [messagingContact, setMessagingContact] = useState<Contact | null>(null);
  const [messagingType, setMessagingType] = useState<'sms' | 'whatsapp'>('sms');
  const [messagingPhoneType, setMessagingPhoneType] = useState<'phone' | 'mobile'>('mobile');
  const [messagingContent, setMessagingContent] = useState("");
  
  // Quick filter presets
  const applyQuickFilter = (preset: string) => {
    setActiveQuickFilter(preset);
    // Reset all filters and apply preset
    setContactSearchQuery("");
    setFilterDomain("");
    setSelectedCountryFilter("");
    setSortField('createdAt');
    setSortDirection('desc');
    
    switch (preset) {
      case 'recent':
        // Filter contacts from last 7 days
        setLeadStatusFilter("all");
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'all',
        });
        setSortDirection('desc'); // Most recent first
        break;
      case 'qualified':
        setLeadStatusFilter('qualified');
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'all',
        });
        break;
      case 'new':
        setLeadStatusFilter('new');
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'all',
        });
        break;
      case 'opted_in':
        setLeadStatusFilter("all");
        setMarketingOptInFilter('opted-in');
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'all',
        });
        break;
      case 'bounced':
        setLeadStatusFilter("all");
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'yes', // Only this filter is active
        });
        break;
      case 'clean':
        setLeadStatusFilter("all");
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'yes',
          unsubscribed: 'no',
          bounceStatus: 'none',
          deliveryStatus: 'delivered',
          hasBounces: 'no',
        });
        break;
      case 'surfe':
        setLeadStatusFilter("all");
        setMarketingOptInFilter("all");
        setAdvancedFilters({
          marketingOptIn: 'all',
          unsubscribed: 'all',
          bounceStatus: 'all',
          deliveryStatus: 'all',
          hasBounces: 'all',
        });
        // Surfe filtering will be handled in the client-side filter logic
        break;
    }
  };
  
  const clearAllFilters = () => {
    setContactSearchQuery("");
    setLeadStatusFilter("all");
    setMarketingOptInFilter("all");
    setFilterDomain("");
    setSelectedCountryFilter("");
    setActiveQuickFilter(null);
    setAdvancedFilters({
      marketingOptIn: 'all',
      unsubscribed: 'all',
      bounceStatus: 'all',
      deliveryStatus: 'all',
      hasBounces: 'all',
    });
    setSortField('createdAt');
    setSortDirection('desc');
    toast({ title: "Filters Cleared" });
  };
  
  // Check if any filters are active
  const hasActiveFilters = useMemo(() => {
    return contactSearchQuery !== "" ||
           leadStatusFilter !== "all" ||
           marketingOptInFilter !== "all" ||
           filterDomain !== "" ||
           (selectedCountryFilter !== "" && selectedCountryFilter !== "all") ||
           Object.values(advancedFilters).some(f => f !== 'all');
  }, [contactSearchQuery, leadStatusFilter, marketingOptInFilter, filterDomain, selectedCountryFilter, advancedFilters]);

  // Contact list state
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListDescription, setNewListDescription] = useState("");

  // Workflow state
  const [workflowDialogOpen, setWorkflowDialogOpen] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<any>(null);
  const [workflowName, setWorkflowName] = useState("");
  const [workflowDescription, setWorkflowDescription] = useState("");
  const [workflowTrigger, setWorkflowTrigger] = useState<string>("contact_created");
  const [workflowSteps, setWorkflowSteps] = useState<any[]>([]);

  // Contact import state
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const [importMapping, setImportMapping] = useState<any>({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    mobile: ''
  });
  const [importTab, setImportTab] = useState<'excel' | 'surfe'>('excel');
  const [surfeImportData, setSurfeImportData] = useState('');

  // Fetch contact lists
  const { data: contactLists } = useQuery<ContactList[]>({
    queryKey: ["/api/contact-lists"],
    enabled: !!session?.isAdmin,
  });

  // Fetch workflows
  const { data: workflows } = useQuery<any[]>({
    queryKey: ["/api/workflows"],
    enabled: !!session?.isAdmin,
  });

  // Update local state when settings are loaded
  useEffect(() => {
    if (settings?.facebook_ads_account_id) {
      setFacebookAdsAccountId(settings.facebook_ads_account_id);
    }
    if (settings?.google_analytics_property_id) {
      setGooglePropertyId(settings.google_analytics_property_id);
    }
  }, [settings]);

  const updateSettingMutation = useMutation({
    mutationFn: async ({ key, value, label }: { key: string; value: string; label: string }) => {
      return await apiRequest("PUT", `/api/settings/${key}`, { value });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/facebook"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/google"] });
      toast({
        title: "Settings Updated",
        description: `Your ${variables.label} has been saved successfully.`,
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update settings. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveFacebookAccountId = () => {
    if (!facebookAdsAccountId.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a Facebook Ads Account ID.",
        variant: "destructive",
      });
      return;
    }
    updateSettingMutation.mutate({ 
      key: "facebook_ads_account_id", 
      value: facebookAdsAccountId,
      label: "Facebook Ads Account ID"
    });
  };

  const handleSaveGooglePropertyId = () => {
    if (!googlePropertyId.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a Google Analytics Property ID.",
        variant: "destructive",
      });
      return;
    }
    updateSettingMutation.mutate({ 
      key: "google_analytics_property_id", 
      value: googlePropertyId,
      label: "Google Analytics Property ID"
    });
  };

  // Campaign mutations
  const createCampaignMutation = useMutation({
    mutationFn: async (campaignData: any) => {
      return await apiRequest("POST", "/api/email-campaigns", campaignData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-campaigns"] });
      toast({
        title: "Campaign Created",
        description: "Your email campaign has been created successfully.",
      });
      setCampaignDialogOpen(false);
      resetCampaignForm();
    },
    onError: () => {
      toast({
        title: "Creation Failed",
        description: "Failed to create campaign. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateCampaignMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return await apiRequest("PUT", `/api/email-campaigns/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-campaigns"] });
      toast({
        title: "Campaign Updated",
        description: "Your campaign has been updated successfully.",
      });
      setCampaignDialogOpen(false);
      resetCampaignForm();
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update campaign. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteCampaignMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/email-campaigns/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-campaigns"] });
      toast({
        title: "Campaign Deleted",
        description: "Campaign has been deleted successfully.",
      });
    },
  });

  const sendCampaignMutation = useMutation({
    mutationFn: async ({ campaignId, scheduledAt }: { campaignId: string; scheduledAt?: string }) => {
      return await apiRequest("POST", `/api/email-campaigns/${campaignId}/send`, { 
        scheduledAt 
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/email-campaigns"] });
      toast({
        title: "Campaign Sent via Resend",
        description: data.message || "Your campaign is being sent to all synced contacts in your Resend audience.",
      });
      setSendCampaignDialogOpen(false);
      setSelectedContactIds([]);
      setSelectedContacts([]);
      setSelectAllMode(false);
    },
    onError: (error: any) => {
      toast({
        title: "Send Failed",
        description: error.message || "Failed to send campaign. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Contact mutations
  const createContactMutation = useMutation({
    mutationFn: async (contactData: any) => {
      return await apiRequest("POST", "/api/contacts", contactData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      toast({
        title: "Contact Added",
        description: "Contact has been added successfully.",
      });
      setContactDialogOpen(false);
      setNewContactEmail("");
      setNewContactFirstName("");
      setNewContactLastName("");
      setNewContactMobile("");
      setNewContactCompany("");
      setNewContactAddress("");
    },
    onError: () => {
      toast({
        title: "Failed to Add Contact",
        description: "Failed to add contact. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/contacts/${id}`);
    },
    onSuccess: (_data, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      setSelectedContacts(prev => prev.filter(id => id !== deletedId));
      // Clear search to show full contact table after deletion
      setContactSearchQuery("");
      setDebouncedSearchQuery("");
      toast({
        title: "Contact Deleted",
        description: "Contact has been deleted successfully.",
      });
    },
  });

  // Resend sync configuration state
  const [resendSyncDialogOpen, setResendSyncDialogOpen] = useState(false);
  const [resendSyncConfig, setResendSyncConfig] = useState({
    maxContacts: 10000,
    onlyOptedIn: true,
    skipBounced: true,
  });

  // Audiences management state
  const [audiencesDialogOpen, setAudiencesDialogOpen] = useState(false);
  const [newAudienceName, setNewAudienceName] = useState("");
  const [assignAudienceDialogOpen, setAssignAudienceDialogOpen] = useState(false);
  const [selectedAudienceForAssignment, setSelectedAudienceForAssignment] = useState("");

  // Fetch audiences
  const { data: audiences, isLoading: audiencesLoading } = useQuery<any[]>({
    queryKey: ["/api/audiences"],
    enabled: !!session?.isAdmin,
  });

  // Sync contacts to Resend
  const syncResendMutation = useMutation({
    mutationFn: async (config: { maxContacts?: number; onlyOptedIn?: boolean; skipBounced?: boolean }) => {
      return await apiRequest("POST", "/api/contacts/sync-resend", config);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      setResendSyncDialogOpen(false);
      toast({
        title: "Resend Sync Complete ✅",
        description: `Synced: ${data.synced} | Errors: ${data.errors} | Skipped: ${data.skipped} | Filtered: ${data.filtered}`,
      });
    },
    onError: () => {
      toast({
        title: "Sync Failed",
        description: "Failed to sync contacts to Resend. Check your API key.",
        variant: "destructive",
      });
    },
  });

  // Audience management mutations
  const createAudienceMutation = useMutation({
    mutationFn: async (name: string) => {
      return await apiRequest("POST", "/api/audiences", { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/audiences"] });
      setNewAudienceName("");
      toast({
        title: "Audience Created",
        description: "The audience has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Create Audience",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteAudienceMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/audiences/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/audiences"] });
      toast({
        title: "Audience Deleted",
        description: "The audience has been deleted successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Delete Audience",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const assignContactsToAudienceMutation = useMutation({
    mutationFn: async ({ audienceId, contactIds }: { audienceId: string; contactIds: string[] }) => {
      return await apiRequest("POST", `/api/audiences/${audienceId}/contacts`, { contactIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/audiences"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      setAssignAudienceDialogOpen(false);
      setSelectedContacts([]);
      setSelectedContactIds([]);
      toast({
        title: "Contacts Assigned",
        description: "Selected contacts have been assigned to the audience.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Assign Contacts",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Social Media mutations
  const createSocialPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      return await apiRequest("POST", "/api/social-media/posts", postData);
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-media/posts"] });
      
      // Check if post failed or had partial success
      if (data.status === 'failed') {
        const successPlatforms = [];
        if (data.twitterPostId) successPlatforms.push('Twitter');
        if (data.facebookPostId) successPlatforms.push('Facebook');
        if (data.linkedinPostId) successPlatforms.push('LinkedIn');
        
        if (successPlatforms.length > 0) {
          toast({
            title: "Partial Success",
            description: `✅ Posted to ${successPlatforms.join(', ')}. ❌ ${data.errorMessage}`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Post Failed",
            description: data.errorMessage || "Failed to post to any platform.",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Post Published",
          description: "Your social media post has been published successfully!",
        });
      }
      
      // Reset form
      setSocialContent("");
      setSelectedPlatforms([]);
      setSocialMediaUrls([]);
      setNewImageUrl("");
      setScheduleType("immediate");
    },
    onError: (error: any) => {
      toast({
        title: "Post Failed",
        description: error?.message || "Failed to publish post. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteSocialPostMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/social-media/posts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-media/posts"] });
      toast({
        title: "Post Deleted",
        description: "Social media post has been deleted successfully.",
      });
    },
  });

  // Test Google OAuth connection
  const testGoogleConnectionMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/oauth/google/test", {});
    },
    onSuccess: (data: any) => {
      if (data.success) {
        toast({
          title: "✅ Google Connection Working!",
          description: `${data.googleAnalytics?.success ? '✓ Analytics' : ''} ${data.googleAds?.success ? '✓ Ads' : ''}`,
        });
      } else {
        toast({
          title: "Connection Test Failed",
          description: data.error || "Check the details below",
          variant: "destructive",
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Duplicate detection state
  const [duplicatesDialogOpen, setDuplicatesDialogOpen] = useState(false);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'keep-newest' | 'keep-oldest'>('keep-newest');

  // Find duplicate contacts
  const findDuplicatesMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/contacts/duplicates", {
        credentials: "include",
      });
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Find duplicates error:', res.status, errorText);
        throw new Error(`${res.status}: ${errorText}`);
      }
      const data = await res.json();
      console.log('Find duplicates response:', data);
      return data;
    },
    onSuccess: (data: any) => {
      console.log('Find duplicates success:', data);
      if (data.summary.totalDuplicateEmails === 0) {
        toast({
          title: "No Duplicates Found",
          description: "Your contact database is clean! No duplicate emails detected.",
        });
      } else {
        setDuplicatesDialogOpen(true);
      }
    },
    onError: (error: any) => {
      console.error('Find duplicates mutation error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to find duplicates. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete duplicate contacts
  const deleteDuplicatesMutation = useMutation({
    mutationFn: async (strategy: 'keep-newest' | 'keep-oldest') => {
      return await apiRequest("POST", "/api/contacts/duplicates/delete", { strategy });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      setDuplicatesDialogOpen(false);
      setSelectedContacts([]);
      setSelectAllMode(false);
      toast({
        title: "Duplicates Removed",
        description: `Deleted ${data.deleted} duplicate records, kept ${data.kept} unique contacts.`,
      });
      // Trigger a new search to confirm they're gone
      findDuplicatesMutation.mutate();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete duplicates. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Auto-populate country for contacts
  const autoPopulateCountriesMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/contacts/auto-populate-countries", {});
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      toast({
        title: "Countries Populated",
        description: data.message || `Updated ${data.updated} contacts with country information from phone numbers.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to auto-populate countries. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Invalid email detection state
  const [invalidEmailsDialogOpen, setInvalidEmailsDialogOpen] = useState(false);

  // Enrichment state
  const [enrichDialogOpen, setEnrichDialogOpen] = useState(false);
  const [enrichmentMode, setEnrichmentMode] = useState<'selected' | 'all' | 'incomplete' | 'custom'>('custom');
  const [enrichContactsToProcess, setEnrichContactsToProcess] = useState<string[]>([]);
  const [enrichDialogPage, setEnrichDialogPage] = useState(1);
  const [enrichDialogPageSize, setEnrichDialogPageSize] = useState(100);
  const [enrichSearchQuery, setEnrichSearchQuery] = useState("");

  // Bulk enrich contacts with Surfe
  const enrichContactsMutation = useMutation({
    mutationFn: async (contactIds: string[]) => {
      return await apiRequest("POST", "/api/contacts/enrich/bulk", { contactIds });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      toast({
        title: "Enrichment Complete",
        description: `Successfully enriched ${data.success} contacts. ${data.failed} failed.`,
      });
      setEnrichDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Enrichment Failed",
        description: "Failed to enrich contacts. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Find contacts with invalid email formats
  const findInvalidEmailsMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/contacts/invalid-emails", {
        credentials: "include",
      });
      if (!res.ok) {
        const errorText = await res.text();
        console.error('Check emails error:', res.status, errorText);
        throw new Error(`${res.status}: ${errorText}`);
      }
      const data = await res.json();
      console.log('Check emails response:', data);
      return data;
    },
    onSuccess: (data: any) => {
      console.log('Check emails success:', data);
      if (data.summary.totalInvalidEmails === 0) {
        toast({
          title: "All Emails Valid",
          description: "Great! All contact email addresses are properly formatted.",
        });
      } else {
        setInvalidEmailsDialogOpen(true);
      }
    },
    onError: (error: any) => {
      console.error('Check emails mutation error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to validate email addresses. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Sender Address mutations
  const createSenderMutation = useMutation({
    mutationFn: async (senderData: any) => {
      return await apiRequest("POST", "/api/sender-addresses", senderData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sender-addresses"] });
      toast({
        title: "Sender Address Added",
        description: "Remember to verify the domain in your Resend dashboard with DNS records (SPF, DKIM, DMARC).",
      });
      setSenderDialogOpen(false);
      setNewSenderName("");
      setNewSenderEmail("");
    },
    onError: (error: any) => {
      const errorMessage = error?.message || error?.toString() || "Failed to add sender address";
      const isDuplicate = errorMessage.toLowerCase().includes('unique') || errorMessage.toLowerCase().includes('duplicate') || errorMessage.toLowerCase().includes('already exists');
      
      toast({
        title: isDuplicate ? "Duplicate Email Address" : "Failed to Add Sender",
        description: isDuplicate 
          ? "This email address is already added. Each sender email must be unique."
          : "Failed to add sender address. Make sure the email format is valid and try again.",
        variant: "destructive",
      });
    },
  });

  const deleteSenderMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/sender-addresses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sender-addresses"] });
      toast({
        title: "Sender Deleted",
        description: "Sender address has been deleted successfully.",
      });
    },
  });

  const setDefaultSenderMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PUT", `/api/sender-addresses/${id}/set-default`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sender-addresses"] });
      toast({
        title: "Default Sender Set",
        description: "Default sender address has been updated.",
      });
    },
  });

  // Contact List mutations
  const createListMutation = useMutation({
    mutationFn: async (listData: any) => {
      return await apiRequest("POST", "/api/contact-lists", listData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({
        title: "List Created",
        description: "Contact list has been created successfully.",
      });
      setListDialogOpen(false);
      setNewListName("");
      setNewListDescription("");
    },
    onError: () => {
      toast({
        title: "Failed to Create List",
        description: "Failed to create contact list. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/contact-lists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({
        title: "List Deleted",
        description: "Contact list has been deleted successfully.",
      });
    },
  });

  const addToListMutation = useMutation({
    mutationFn: async ({ listId, contactId }: { listId: string; contactId: string }) => {
      return await apiRequest("POST", `/api/contact-lists/${listId}/contacts`, { contactId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contact-lists"] });
      toast({
        title: "Contact Added to List",
        description: "Contact has been added to the list successfully.",
      });
    },
  });

  // Workflow mutations
  const createWorkflowMutation = useMutation({
    mutationFn: async (workflowData: any) => {
      return await apiRequest("POST", "/api/workflows", workflowData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      toast({
        title: "Workflow Created",
        description: "Automation workflow has been created successfully.",
      });
      setWorkflowDialogOpen(false);
      setWorkflowName("");
      setWorkflowDescription("");
      setWorkflowTrigger("contact_created");
      setWorkflowSteps([]);
    },
    onError: () => {
      toast({
        title: "Failed to Create Workflow",
        description: "Failed to create workflow. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteWorkflowMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/workflows/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      toast({
        title: "Workflow Deleted",
        description: "Workflow has been deleted successfully.",
      });
    },
  });

  const updateWorkflowMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return await apiRequest("PUT", `/api/workflows/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/workflows"] });
      toast({
        title: "Workflow Updated",
        description: "Workflow status has been updated successfully.",
      });
    },
  });

  // All filtering is now done server-side, so just use contacts directly
  const filteredContacts = useMemo(() => {
    return contacts || [];
  }, [contacts]);

  const sortedContacts = [...filteredContacts].sort((a, b) => {
    let comparison = 0;
    
    switch (sortField) {
      case 'email':
        comparison = a.email.localeCompare(b.email);
        break;
      case 'name':
        const aName = `${a.firstName || ''} ${a.lastName || ''}`.trim();
        const bName = `${b.firstName || ''} ${b.lastName || ''}`.trim();
        comparison = aName.localeCompare(bName);
        break;
      case 'phone':
        comparison = (a.phone || '').localeCompare(b.phone || '');
        break;
      case 'mobile':
        comparison = ((a as any).mobile || '').localeCompare((a as any).mobile || '');
        break;
      case 'marketingEmailsBounced':
        comparison = ((a as any).marketingEmailsBounced || 0) - ((b as any).marketingEmailsBounced || 0);
        break;
      case 'leadStatus':
        comparison = ((a as any).leadStatus || '').localeCompare((b as any).leadStatus || '');
        break;
      case 'createdAt':
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case 'lastEmailReceived':
        const aDate = (a as any).lastEmailReceived ? new Date((a as any).lastEmailReceived).getTime() : 0;
        const bDate = (b as any).lastEmailReceived ? new Date((b as any).lastEmailReceived).getTime() : 0;
        comparison = aDate - bDate;
        break;
      default:
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    
    return sortDirection === 'asc' ? comparison : -comparison;
  });
  
  // Pagination logic
  const totalPages = Math.ceil(sortedContacts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedContacts = sortedContacts.slice(startIndex, endIndex);

  const toggleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // Bulk selection handlers
  const toggleSelectAll = () => {
    if (selectedContacts.length === paginatedContacts.length) {
      setSelectedContacts([]);
      setSelectAllMode(false);
    } else {
      setSelectedContacts(paginatedContacts.map(c => c.id));
      setSelectAllMode(false);
    }
  };
  
  const selectAllContacts = () => {
    setSelectAllMode(true);
    setSelectedContacts([]);
  };
  
  const deselectAll = () => {
    setSelectAllMode(false);
    setSelectedContacts([]);
  };
  
  const toggleSelectContact = (contactId: string) => {
    setSelectAllMode(false); // Disable select all mode when manually toggling
    if (selectedContacts.includes(contactId)) {
      setSelectedContacts(selectedContacts.filter(id => id !== contactId));
    } else {
      setSelectedContacts([...selectedContacts, contactId]);
    }
  };
  
  // Toggle column visibility
  const toggleColumn = (columnKey: string) => {
    setVisibleColumns(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey as keyof typeof prev]
    }));
  };
  
  // Toggle searchable field
  const toggleSearchableField = (fieldKey: string) => {
    setSearchableFields(prev => ({
      ...prev,
      [fieldKey]: !prev[fieldKey as keyof typeof prev]
    }));
  };
  
  // Export contacts to Excel
  const exportContacts = () => {
    // Use filtered and sorted contacts for export
    const exportData = sortedContacts.map(contact => ({
      'First Name': contact.firstName,
      'Last Name': contact.lastName,
      'Email': contact.email,
      'Phone': contact.phone || '',
      'Mobile': (contact as any).mobile || '',
      'Lead Status': (contact as any).leadStatus || '',
      'Favorite Content': (contact as any).favoriteContent || '',
      'Marketing Opt-In': (contact as any).marketingOptIn ? 'Yes' : 'No',
      'Bounced Emails': (contact as any).marketingEmailsBounced || 0,
      'Last Email Received': (contact as any).lastEmailReceived 
        ? new Date((contact as any).lastEmailReceived).toLocaleDateString() 
        : '',
      'Resend ID': (contact as any).resendContactId || '',
      'Created At': new Date(contact.createdAt).toLocaleDateString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
    XLSX.writeFile(workbook, `contacts-export-${new Date().toISOString().split('T')[0]}.xlsx`);
    
    toast({
      title: "Export Complete",
      description: `Exported ${exportData.length} contacts to Excel.`,
    });
  };
  
  // Aliases for function names used in template
  const handleSelectAll = toggleSelectAll;
  const toggleContactSelection = toggleSelectContact;
  
  // Bulk action handlers
  const handleBulkEmail = () => {
    if (selectedContacts.length === 0 && !selectAllMode) {
      toast({
        title: "No Contacts Selected",
        description: "Please select contacts to send a campaign.",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedContactIds(selectAllMode ? [] : selectedContacts);
    setSendCampaignDialogOpen(true);
  };
  
  const handleBulkDelete = () => {
    if (selectedContacts.length === 0) {
      toast({
        title: "No Contacts Selected",
        description: "Please select contacts to delete.",
        variant: "destructive",
      });
      return;
    }
    
    if (confirm(`Are you sure you want to delete ${selectedContacts.length} contact(s)? This cannot be undone.`)) {
      Promise.all(selectedContacts.map(id => apiRequest("DELETE", `/api/contacts/${id}`)))
        .then(() => {
          queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
          queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
          setSelectedContacts([]);
          // Clear search to show full contact table after bulk deletion
          setContactSearchQuery("");
          setDebouncedSearchQuery("");
          setSelectAllMode(false);
          toast({
            title: "Contacts Deleted",
            description: `Successfully deleted ${selectedContacts.length} contact(s).`,
          });
        })
        .catch(error => {
          console.error("Error deleting contacts:", error);
          toast({
            title: "Error",
            description: "Failed to delete some contacts.",
            variant: "destructive",
          });
        });
    }
  };
  
  const addWorkflowStep = (stepType: string) => {
    const newStep: any = {
      stepOrder: workflowSteps.length + 1,
      stepType,
      stepConfig: {}
    };

    if (stepType === 'delay') {
      newStep.stepConfig = { delayDays: 1, delayHours: 0, delayMinutes: 0 };
    } else if (stepType === 'send_email') {
      newStep.stepConfig = { campaignId: '' };
    }

    setWorkflowSteps([...workflowSteps, newStep]);
  };

  const removeWorkflowStep = (index: number) => {
    const updated = workflowSteps.filter((_, i) => i !== index);
    // Renumber steps
    updated.forEach((step, i) => {
      step.stepOrder = i + 1;
    });
    setWorkflowSteps(updated);
  };

  const updateWorkflowStep = (index: number, updates: any) => {
    const updated = [...workflowSteps];
    updated[index] = { ...updated[index], ...updates };
    setWorkflowSteps(updated);
  };

  const handleCreateWorkflow = () => {
    if (!workflowName.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a workflow name.",
        variant: "destructive",
      });
      return;
    }

    createWorkflowMutation.mutate({
      name: workflowName,
      description: workflowDescription,
      triggerType: workflowTrigger,
      triggerConfig: {},
      isActive: true,
      steps: workflowSteps
    });
  };

  // Import contacts from Excel/CSV
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFile(file);

    try {
      const XLSX = await import('xlsx');
      const reader = new FileReader();

      reader.onload = (e) => {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        setImportPreview(jsonData.slice(0, 5)); // Show first 5 rows as preview
        
        // Auto-detect column mapping
        if (jsonData.length > 0) {
          const firstRow: any = jsonData[0];
          const columns = Object.keys(firstRow);
          
          const mapping: any = {
            email: '',
            firstName: '',
            lastName: '',
            phone: '',
            mobile: ''
          };

          // Auto-detect common column names
          columns.forEach(col => {
            const lower = col.toLowerCase();
            if (lower.includes('email') || lower.includes('e-mail')) {
              mapping.email = col;
            } else if (lower.includes('first') && lower.includes('name')) {
              mapping.firstName = col;
            } else if (lower.includes('last') && lower.includes('name')) {
              mapping.lastName = col;
            } else if (lower.includes('mobile') || lower.includes('cell')) {
              // Mobile takes priority for mobile-specific columns
              mapping.mobile = col;
            } else if (lower.includes('phone') || lower.includes('tel')) {
              // Only map to phone if not already mapped to mobile
              if (!mapping.phone) {
                mapping.phone = col;
              }
            }
          });

          setImportMapping(mapping);
        }
      };

      reader.readAsBinaryString(file);
    } catch (error) {
      console.error("Error reading file:", error);
      toast({
        title: "Import Error",
        description: "Failed to read the file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const surfeImportMutation = useMutation({
    mutationFn: async (csvData: string) => {
      return await apiRequest("POST", "/api/surfe/import-csv", { csvData });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      toast({
        title: "Surfe Import Complete",
        description: `Successfully imported ${data.imported} contacts, updated ${data.updated}, failed ${data.failed}.`,
      });
      setImportDialogOpen(false);
      setSurfeImportData('');
    },
    onError: (error: any) => {
      toast({
        title: "Import Failed",
        description: error.message || "Failed to import Surfe contacts. Please check your CSV format.",
        variant: "destructive",
      });
    },
  });

  const importContactsMutation = useMutation({
    mutationFn: async (contacts: any[]) => {
      const results = [];
      for (const contact of contacts) {
        try {
          const result = await apiRequest("POST", "/api/contacts", contact);
          results.push(result);
        } catch (error) {
          console.error("Error importing contact:", contact, error);
        }
      }
      return results;
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ["/api/contacts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/resend/metrics"] });
      toast({
        title: "Import Complete",
        description: `Successfully imported ${results.length} contacts.`,
      });
      setImportDialogOpen(false);
      setImportFile(null);
      setImportPreview([]);
      setImportMapping({ email: '', firstName: '', lastName: '', phone: '', mobile: '' });
    },
    onError: () => {
      toast({
        title: "Import Failed",
        description: "Failed to import contacts. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleImportContacts = async () => {
    if (!importFile || !importMapping.email) {
      toast({
        title: "Validation Error",
        description: "Please select a file and map the email column.",
        variant: "destructive",
      });
      return;
    }

    try {
      const XLSX = await import('xlsx');
      const reader = new FileReader();

      reader.onload = (e) => {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);
        
        // Map and prepare contacts
        const contactsToImport = jsonData
          .filter((row: any) => row[importMapping.email]) // Must have email
          .map((row: any) => ({
            email: row[importMapping.email],
            firstName: (importMapping.firstName && importMapping.firstName !== 'none') ? row[importMapping.firstName] : null,
            lastName: (importMapping.lastName && importMapping.lastName !== 'none') ? row[importMapping.lastName] : null,
            phone: (importMapping.phone && importMapping.phone !== 'none') ? row[importMapping.phone] : null,
            mobile: (importMapping.mobile && importMapping.mobile !== 'none') ? row[importMapping.mobile] : null,
          }));

        importContactsMutation.mutate(contactsToImport);
      };

      reader.readAsBinaryString(importFile);
    } catch (error) {
      console.error("Error importing contacts:", error);
      toast({
        title: "Import Error",
        description: "Failed to import contacts. Please try again.",
        variant: "destructive",
      });
    }
  };

  const resetCampaignForm = () => {
    setCampaignName("");
    setCampaignSubject("");
    setCampaignHtmlContent("");
    setCampaignAudienceId("");
    setEditingCampaign(null);
    setShowPreview(false);
    setCampaignIsTemplate(false);
  };

  // Email templates
  const emailTemplates = {
    welcome: `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f5f5f5;">
  <tr>
    <td align="center" style="padding: 40px 20px;">
      <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <tr>
          <td style="background-image: url('https://vtnamsports.spartancapital.com.au/images/email-bg.jpg'); background-size: cover; background-position: center; padding: 60px 40px; text-align: center; position: relative;">
            <div style="background: rgba(0,0,0,0.6); padding: 30px; border-radius: 10px;">
              <div style="text-align: center; margin-bottom: 20px; padding: 20px; border: 2px dashed rgba(255,255,255,0.5); background: rgba(255,255,255,0.1); border-radius: 5px;">
                <p style="margin: 0; color: rgba(255,255,255,0.9); font-size: 14px; font-weight: 600;">LOGO PLACEHOLDER</p>
                <p style="margin: 5px 0 0 0; color: rgba(255,255,255,0.7); font-size: 12px;">Replace this with your company logo</p>
              </div>
              <h1 style="color: white; margin: 0; font-size: 32px;">Welcome to Spartan Capital</h1>
              <p style="color: rgba(255,255,255,0.9); font-size: 18px; margin: 10px 0 0 0;">Management</p>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding: 40px; font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <p style="font-size: 16px; margin-bottom: 20px;">Dear Investor,</p>
            <p style="font-size: 16px; margin-bottom: 20px;">Thank you for your interest in our exclusive investment opportunities.</p>
            <p style="font-size: 16px; margin-bottom: 20px;">We're excited to share this journey with you.</p>
            <div style="margin: 30px 0 20px 0; padding: 20px; border: 2px dashed #ccc; background: #f9f9f9; border-radius: 5px;">
              <p style="margin: 0; color: #666; font-size: 14px; font-weight: 600;">SIGNATURE PLACEHOLDER</p>
              <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">Replace with your signature (name, title, contact info)</p>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
    newsletter: `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f5f5f5;">
  <tr>
    <td align="center" style="padding: 40px 20px;">
      <table width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <tr>
          <td style="background-image: url('https://vtnamsports.spartancapital.com.au/images/email-bg.jpg'); background-size: cover; background-position: center; padding: 60px 40px; text-align: center;">
            <div style="background: rgba(30,64,175,0.9); padding: 30px; border-radius: 10px;">
              <div style="text-align: center; margin-bottom: 20px; padding: 20px; border: 2px dashed rgba(255,255,255,0.5); background: rgba(255,255,255,0.1); border-radius: 5px;">
                <p style="margin: 0; color: rgba(255,255,255,0.9); font-size: 14px; font-weight: 600;">LOGO PLACEHOLDER</p>
                <p style="margin: 5px 0 0 0; color: rgba(255,255,255,0.7); font-size: 12px;">Replace this with your company logo</p>
              </div>
              <h2 style="color: white; margin: 0; font-size: 28px; border-bottom: 3px solid #f97316; padding-bottom: 15px; display: inline-block;">Investment Newsletter</h2>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding: 40px; font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <h3 style="color: #1e40af; font-size: 22px; margin-bottom: 15px;">Latest Updates</h3>
            <p style="font-size: 16px; margin-bottom: 20px;">This month's highlights...</p>
            <ul style="font-size: 16px; line-height: 1.8; color: #555;">
              <li>Project milestone achieved</li>
              <li>New facility opening</li>
              <li>Financial performance update</li>
            </ul>
            <p style="font-size: 16px; margin-top: 20px; color: #666;">For more information, contact us at <a href="mailto:contact@spartancapital.com.au" style="color: #1e40af; text-decoration: none;">contact@spartancapital.com.au</a></p>
            <div style="margin: 30px 0 20px 0; padding: 20px; border: 2px dashed #ccc; background: #f9f9f9; border-radius: 5px;">
              <p style="margin: 0; color: #666; font-size: 14px; font-weight: 600;">SIGNATURE PLACEHOLDER</p>
              <p style="margin: 5px 0 0 0; color: #999; font-size: 12px;">Replace with your signature (name, title, contact info)</p>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`,
    promotional: `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f5f5f5;">
  <tr>
    <td align="center" style="padding: 40px 20px;">
      <table width="600" cellpadding="0" cellspacing="0" border="0" style="border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <tr>
          <td style="background-image: url('https://vtnamsports.spartancapital.com.au/images/email-bg.jpg'); background-size: cover; background-position: center; padding: 0;">
            <div style="background: linear-gradient(135deg, rgba(30,64,175,0.95) 0%, rgba(249,115,22,0.95) 100%); padding: 50px 40px; text-align: center;">
              <div style="text-align: center; margin-bottom: 20px; padding: 20px; border: 2px dashed rgba(255,255,255,0.4); background: rgba(255,255,255,0.1); border-radius: 5px;">
                <p style="margin: 0; color: rgba(255,255,255,0.95); font-size: 14px; font-weight: 600;">LOGO PLACEHOLDER</p>
                <p style="margin: 5px 0 0 0; color: rgba(255,255,255,0.8); font-size: 12px;">Replace this with your company logo</p>
              </div>
              <h1 style="color: white; font-size: 36px; margin: 20px 0;">Exclusive Investment Opportunity</h1>
              <p style="color: rgba(255,255,255,0.95); font-size: 20px; margin: 0 0 30px 0;">Limited time offer for early investors</p>
              <div style="background: white; color: #1e40af; padding: 30px; border-radius: 10px; margin: 30px 0; box-shadow: 0 4px 6px rgba(0,0,0,0.2);">
                <h2 style="margin: 0 0 15px 0; font-size: 32px; color: #1e40af;">20.41% Minimum IRR</h2>
                <p style="font-size: 18px; color: #555; margin: 0;">Invest in Vietnam's fastest growing padel tennis market</p>
              </div>
              <a href="https://vtnamsports.spartancapital.com.au" style="display: inline-block; background: white; color: #1e40af; padding: 18px 40px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 18px; box-shadow: 0 4px 6px rgba(0,0,0,0.2); margin: 20px 0;">Learn More</a>
              <div style="margin: 40px 0 20px 0; padding: 20px; border: 2px dashed rgba(255,255,255,0.4); background: rgba(255,255,255,0.1); border-radius: 5px;">
                <p style="margin: 0; color: rgba(255,255,255,0.95); font-size: 14px; font-weight: 600;">SIGNATURE PLACEHOLDER</p>
                <p style="margin: 5px 0 0 0; color: rgba(255,255,255,0.8); font-size: 12px;">Replace with your signature (name, title, contact info)</p>
              </div>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`
  };

  const loadTemplate = (templateName: keyof typeof emailTemplates) => {
    setCampaignHtmlContent(emailTemplates[templateName]);
  };

  const insertFormatting = (tag: string, closeTag?: string) => {
    const textarea = document.getElementById('campaign-content') as HTMLTextAreaElement;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = campaignHtmlContent.substring(start, end);
    const before = campaignHtmlContent.substring(0, start);
    const after = campaignHtmlContent.substring(end);
    
    if (closeTag) {
      setCampaignHtmlContent(before + tag + selectedText + closeTag + after);
    } else {
      setCampaignHtmlContent(before + tag + after);
    }
  };

  const handleCreateCampaign = () => {
    setEditingCampaign(null);
    resetCampaignForm();
    setCampaignDialogOpen(true);
  };

  const handleEditCampaign = (campaign: EmailCampaign) => {
    setEditingCampaign(campaign);
    setCampaignName(campaign.name);
    setCampaignSubject(campaign.subject);
    setCampaignHtmlContent(campaign.htmlContent);
    setCampaignFromName(campaign.fromName);
    setCampaignFromEmail(campaign.fromEmail);
    setCampaignAudienceId(campaign.audienceId || "");
    setCampaignIsTemplate(campaign.isTemplate || false);
    setCampaignDialogOpen(true);
  };

  const handleSaveCampaign = () => {
    const campaignData = {
      name: campaignName,
      subject: campaignSubject,
      htmlContent: campaignHtmlContent,
      textContent: campaignHtmlContent.replace(/<[^>]*>/g, ''),
      fromName: campaignFromName,
      fromEmail: campaignFromEmail,
      audienceId: campaignAudienceId || null,
      status: 'draft',
      isTemplate: campaignIsTemplate
    };

    if (editingCampaign) {
      updateCampaignMutation.mutate({ id: editingCampaign.id, data: campaignData });
    } else {
      createCampaignMutation.mutate(campaignData);
    }
  };

  const handleSendCampaign = (campaign: EmailCampaign) => {
    setSelectedCampaign(campaign);
    setSelectedContactIds([]);
    setSendCampaignDialogOpen(true);
  };

  const handleToggleContact = (contactId: string) => {
    setSelectedContactIds(prev => 
      prev.includes(contactId) 
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  const handleConfirmSendCampaign = () => {
    if (selectedCampaign) {
      // Resend Broadcasts sends to entire audience, no need to select individual contacts
      sendCampaignMutation.mutate({
        campaignId: selectedCampaign.id,
        scheduledAt: undefined // Can add scheduling later
      });
    }
  };

  const handleCreateContact = () => {
    if (!newContactEmail.trim()) {
      toast({
        title: "Validation Error",
        description: "Email is required.",
        variant: "destructive",
      });
      return;
    }

    createContactMutation.mutate({
      email: newContactEmail,
      firstName: newContactFirstName,
      lastName: newContactLastName,
      mobile: newContactMobile,
      company: newContactCompany,
      address: newContactAddress
    });
  };

  const logoutMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/admin/logout", {});
    },
    onSuccess: () => {
      setLocation("/login");
    },
  });

  const deleteEnquiryMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/investor-enquiries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investor-enquiries"] });
      toast({
        title: "Enquiry Deleted",
        description: "The investor enquiry has been successfully removed.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the enquiry. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteShareEventMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/share-events/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/share-events"] });
      toast({
        title: "Share Event Deleted",
        description: "The share event has been successfully removed.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the share event. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleExportEnquiriesToExcel = () => {
    if (!enquiries || enquiries.length === 0) {
      toast({
        title: "No Data",
        description: "There are no enquiries to export.",
        variant: "destructive",
      });
      return;
    }

    const exportData = enquiries.map((enquiry) => ({
      "Name": enquiry.name,
      "Email": enquiry.email,
      "Phone": enquiry.phone,
      "Investment Amount": enquiry.investmentAmount,
      "Message": enquiry.message || "",
      "Referral Source": enquiry.referralSource || "Direct",
      "UTM Medium": enquiry.utmMedium || "",
      "UTM Campaign": enquiry.utmCampaign || "",
      "Referrer URL": enquiry.referrer || "",
      "Browser": enquiry.browserType || "",
      "Country": enquiry.country || "",
      "City": enquiry.city || "",
      "Submitted At": new Date(enquiry.submittedAt).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Investor Enquiries");
    
    const timestamp = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `investor-enquiries-${timestamp}.xlsx`);

    toast({
      title: "Export Successful",
      description: "Investor enquiries have been exported to Excel.",
    });
  };

  const handleExportShareEventsToExcel = () => {
    if (!shareEvents || shareEvents.length === 0) {
      toast({
        title: "No Data",
        description: "There are no share events to export.",
        variant: "destructive",
      });
      return;
    }

    const exportData = shareEvents.map((event) => ({
      "Browser": event.browserType || "",
      "Platform": event.platform || "",
      "Country": event.country || "",
      "City": event.city || "",
      "Shared At": new Date(event.sharedAt).toLocaleString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Share Events");
    
    const timestamp = new Date().toISOString().split('T')[0];
    XLSX.writeFile(workbook, `share-events-${timestamp}.xlsx`);

    toast({
      title: "Export Successful",
      description: "Share events have been exported to Excel.",
    });
  };

  // Calculate metrics from enquiries
  const calculateMetrics = () => {
    if (!enquiries || enquiries.length === 0) {
      return {
        totalEnquiries: 0,
        totalInvestment: 0,
        avgInvestment: 0,
        sourceBreakdown: {},
        browserBreakdown: {},
        countryBreakdown: {},
        campaignBreakdown: {},
      };
    }

    const totalInvestment = enquiries.reduce((sum, e) => {
      // Extract numeric value from currency formats: "$50,000", "USD 50,000", "AUD 50,000" etc.
      // Note: Does not handle magnitude suffixes (K/M/B) - amounts should be stored as full numbers
      const cleaned = e.investmentAmount.replace(/[^0-9.]/g, '');
      const amount = parseFloat(cleaned) || 0;
      return sum + amount;
    }, 0);

    const sourceBreakdown: Record<string, number> = {};
    const browserBreakdown: Record<string, number> = {};
    const countryBreakdown: Record<string, number> = {};
    const campaignBreakdown: Record<string, number> = {};

    enquiries.forEach(e => {
      const source = e.referralSource || 'Direct';
      sourceBreakdown[source] = (sourceBreakdown[source] || 0) + 1;

      const browser = e.browserType || 'Unknown';
      browserBreakdown[browser] = (browserBreakdown[browser] || 0) + 1;

      const country = e.country || 'Unknown';
      countryBreakdown[country] = (countryBreakdown[country] || 0) + 1;

      if (e.utmCampaign) {
        campaignBreakdown[e.utmCampaign] = (campaignBreakdown[e.utmCampaign] || 0) + 1;
      }
    });

    return {
      totalEnquiries: enquiries.length,
      totalInvestment,
      avgInvestment: totalInvestment / enquiries.length,
      sourceBreakdown,
      browserBreakdown,
      countryBreakdown,
      campaignBreakdown,
    };
  };

  const metrics = calculateMetrics();

  // URL Builder helper functions
  const generateTrackingUrl = () => {
    if (!baseUrl) return "";
    
    try {
      const url = new URL(baseUrl);
      const params = new URLSearchParams(url.search);
      
      if (utmSource) params.set('utm_source', utmSource);
      if (utmMedium) params.set('utm_medium', utmMedium);
      if (utmCampaign) params.set('utm_campaign', utmCampaign);
      
      url.search = params.toString();
      return url.toString();
    } catch (error) {
      // Invalid URL format - return empty string
      return "";
    }
  };

  const copyToClipboard = async () => {
    const trackingUrl = generateTrackingUrl();
    if (!trackingUrl) return;
    
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Tracking URL copied to clipboard",
      });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy URL to clipboard",
        variant: "destructive",
      });
    }
  };

  const loadPreset = (preset: string) => {
    const currentUrl = window.location.origin;
    setBaseUrl(currentUrl);
    
    switch (preset) {
      case 'google':
        setUtmSource('google');
        setUtmMedium('cpc');
        setUtmCampaign('padel_vietnam_investors');
        break;
      case 'facebook':
        setUtmSource('facebook');
        setUtmMedium('social');
        setUtmCampaign('padel_launch_oct');
        break;
      case 'instagram':
        setUtmSource('instagram');
        setUtmMedium('social');
        setUtmCampaign('padel_launch_oct');
        break;
      case 'email':
        setUtmSource('newsletter');
        setUtmMedium('email');
        setUtmCampaign('investor_update');
        break;
      case 'linkedin':
        setUtmSource('linkedin');
        setUtmMedium('social');
        setUtmCampaign('professional_network');
        break;
    }
  };

  useEffect(() => {
    if (!sessionLoading && !session?.isAdmin) {
      setLocation("/login");
    }
  }, [session, sessionLoading, setLocation]);

  if (sessionLoading || enquiriesLoading || shareEventsLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Loading...</h1>
        </div>
      </div>
    );
  }

  if (!session?.isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold" data-testid="text-admin-title">
            Spartan Capital Management - Capital Raising Platform
          </h1>
          <Button
            variant="outline"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-7xl grid-cols-11">
            <TabsTrigger value="metrics">
              Metrics
            </TabsTrigger>
            <TabsTrigger value="enquiries">
              Enquiries ({enquiries?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="applications">
              Applications
              {!!shareApplications?.length && (
                <span className="ml-1.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {shareApplications.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="shares">
              Shares ({shareEvents?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="brevo">
              Brevo
            </TabsTrigger>
            <TabsTrigger value="workflows">
              Workflows
            </TabsTrigger>
            <TabsTrigger value="analytics">
              Analytics
            </TabsTrigger>
            <TabsTrigger value="pitchdeck">
              Pitch Deck
              {!!pitchDeckRequests?.length && (
                <span className="ml-1.5 rounded-full bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 leading-none">
                  {pitchDeckRequests.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="social" data-testid="tab-social">
              Social Media
            </TabsTrigger>
            <TabsTrigger value="security" data-testid="tab-security">
              <Shield className="w-4 h-4 mr-1" />
              Security
            </TabsTrigger>
            <TabsTrigger value="urlbuilder">
              URL Builder
            </TabsTrigger>
          </TabsList>

          <TabsContent value="metrics" className="mt-6">
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card data-testid="card-total-enquiries">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Enquiries
                    </CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.totalEnquiries}</div>
                    <p className="text-xs text-muted-foreground">
                      Investor registrations
                    </p>
                  </CardContent>
                </Card>

                <Card data-testid="card-total-investment">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Total Investment
                    </CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono">
                      ${metrics.totalInvestment.toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Potential capital raised
                    </p>
                  </CardContent>
                </Card>

                <Card data-testid="card-avg-investment">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Average Investment
                    </CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold font-mono">
                      ${Math.round(metrics.avgInvestment).toLocaleString()}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Per investor
                    </p>
                  </CardContent>
                </Card>

                <Card data-testid="card-share-events">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      Share Events
                    </CardTitle>
                    <Share2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{shareEvents?.length || 0}</div>
                    <p className="text-xs text-muted-foreground">
                      Social shares tracked
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Card data-testid="card-traffic-sources">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5" />
                      Traffic Sources
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.entries(metrics.sourceBreakdown).length === 0 ? (
                      <p className="text-sm text-muted-foreground">No data available</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(metrics.sourceBreakdown)
                          .sort(([, a], [, b]) => b - a)
                          .map(([source, count]) => (
                            <div key={source} className="flex items-center justify-between">
                              <span className="text-sm font-medium">{source}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{count}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({Math.round((count / metrics.totalEnquiries) * 100)}%)
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card data-testid="card-browser-breakdown">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Monitor className="h-5 w-5" />
                      Browser Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.entries(metrics.browserBreakdown).length === 0 ? (
                      <p className="text-sm text-muted-foreground">No data available</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(metrics.browserBreakdown)
                          .sort(([, a], [, b]) => b - a)
                          .map(([browser, count]) => (
                            <div key={browser} className="flex items-center justify-between">
                              <span className="text-sm font-medium">{browser}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{count}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({Math.round((count / metrics.totalEnquiries) * 100)}%)
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card data-testid="card-geographic-breakdown">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <MapPin className="h-5 w-5" />
                      Geographic Breakdown
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.entries(metrics.countryBreakdown).length === 0 ? (
                      <p className="text-sm text-muted-foreground">No data available</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(metrics.countryBreakdown)
                          .sort(([, a], [, b]) => b - a)
                          .map(([country, count]) => (
                            <div key={country} className="flex items-center justify-between">
                              <span className="text-sm font-medium">{country}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{count}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({Math.round((count / metrics.totalEnquiries) * 100)}%)
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card data-testid="card-campaign-breakdown">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      Campaign Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {Object.entries(metrics.campaignBreakdown).length === 0 ? (
                      <p className="text-sm text-muted-foreground">No campaign data available</p>
                    ) : (
                      <div className="space-y-3">
                        {Object.entries(metrics.campaignBreakdown)
                          .sort(([, a], [, b]) => b - a)
                          .map(([campaign, count]) => (
                            <div key={campaign} className="flex items-center justify-between">
                              <span className="text-sm font-medium">{campaign}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm text-muted-foreground">{count}</span>
                                <span className="text-xs text-muted-foreground">
                                  ({Math.round((count / metrics.totalEnquiries) * 100)}%)
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Brevo Email Summary */}
              <div className="mt-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Brevo Email Summary
                  </h3>
                  <Button variant="outline" size="sm" onClick={() => { refetchBrevoStats(); refetchSendHistory(); }}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Brevo Contacts</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{brevoStats?.totalContacts?.toLocaleString() ?? "—"}</div>
                      <p className="text-xs text-muted-foreground">In Brevo CRM</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Campaigns Sent</CardTitle>
                      <Mail className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{brevoStats?.totalCampaignsSent?.toLocaleString() ?? "—"}</div>
                      <p className="text-xs text-muted-foreground">Via Brevo campaigns</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Transactional Sent</CardTitle>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{sendHistory.length}</div>
                      <p className="text-xs text-muted-foreground">Individual emails logged</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">Unique Recipients</CardTitle>
                      <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{new Set(sendHistory.map((s: any) => s.recipientEmail)).size}</div>
                      <p className="text-xs text-muted-foreground">Distinct emails reached</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="enquiries" className="mt-6">
            <div className="flex justify-end mb-4">
              <Button
                variant="default"
                onClick={handleExportEnquiriesToExcel}
                disabled={!enquiries || enquiries.length === 0}
                data-testid="button-export-excel"
              >
                <Download className="w-4 h-4 mr-2" />
                Export to Excel
              </Button>
            </div>

            {!enquiries || enquiries.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <p className="text-muted-foreground text-center">No enquiries yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {enquiries.map((enquiry) => (
                  <Card key={enquiry.id} data-testid={`card-enquiry-${enquiry.id}`}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>{enquiry.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-normal text-muted-foreground">
                            {new Date(enquiry.submittedAt).toLocaleString()}
                          </span>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteEnquiryMutation.mutate(enquiry.id)}
                            disabled={deleteEnquiryMutation.isPending}
                            data-testid={`button-delete-${enquiry.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Email</p>
                          <p className="text-foreground">{enquiry.email}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Phone</p>
                          <p className="text-foreground">{enquiry.phone}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Investment Amount</p>
                          <p className="text-foreground font-mono">{enquiry.investmentAmount}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Referral Source</p>
                          <p className="text-foreground font-semibold text-primary">{enquiry.referralSource || 'Direct'}</p>
                        </div>
                        {enquiry.utmMedium && (
                          <div>
                            <p className="text-sm font-semibold text-muted-foreground">UTM Medium</p>
                            <p className="text-foreground">{enquiry.utmMedium}</p>
                          </div>
                        )}
                        {enquiry.utmCampaign && (
                          <div>
                            <p className="text-sm font-semibold text-muted-foreground">UTM Campaign</p>
                            <p className="text-foreground">{enquiry.utmCampaign}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Browser</p>
                          <p className="text-foreground">{enquiry.browserType || 'Unknown'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Location</p>
                          <p className="text-foreground">
                            {enquiry.city && enquiry.country 
                              ? `${enquiry.city}, ${enquiry.country}`
                              : enquiry.country || 'Unknown'}
                          </p>
                        </div>
                        {enquiry.referrer && (
                          <div className="md:col-span-2">
                            <p className="text-sm font-semibold text-muted-foreground">Referrer URL</p>
                            <p className="text-foreground text-sm truncate">{enquiry.referrer}</p>
                          </div>
                        )}
                        {enquiry.message && (
                          <div className="md:col-span-2">
                            <p className="text-sm font-semibold text-muted-foreground">Message</p>
                            <p className="text-foreground">{enquiry.message}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="applications" className="mt-6">
            <div className="space-y-4">
              {shareApplicationsLoading ? (
                <Card><CardContent className="p-8 text-center text-muted-foreground">Loading applications…</CardContent></Card>
              ) : !shareApplications || shareApplications.length === 0 ? (
                <Card><CardContent className="p-8 text-center text-muted-foreground">No applications submitted yet.</CardContent></Card>
              ) : (
                shareApplications.map((app) => (
                  <Card key={app.id} className="overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <CardTitle className="text-lg">{app.applicant1Name}</CardTitle>
                          {app.applicant2Name && (
                            <p className="text-sm text-muted-foreground">Joint: {app.applicant2Name}</p>
                          )}
                          <p className="text-sm text-muted-foreground mt-1">
                            Submitted {new Date(app.submittedAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={app.status}
                            onChange={(e) => updateApplicationMutation.mutate({ id: app.id, status: e.target.value })}
                            className="text-sm border rounded px-2 py-1 bg-background"
                          >
                            <option value="pending">Pending</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                          </select>
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                            app.status === "approved" ? "bg-emerald-500/20 text-emerald-400" :
                            app.status === "rejected" ? "bg-rose-500/20 text-rose-400" :
                            app.status === "reviewing" ? "bg-amber-500/20 text-amber-400" :
                            "bg-slate-500/20 text-slate-400"
                          }`}>
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </span>
                          <button
                            onClick={() => {
                              if (confirm(`Delete application from ${app.applicant1Name}? This cannot be undone.`)) {
                                deleteApplicationMutation.mutate(app.id);
                              }
                            }}
                            disabled={deleteApplicationMutation.isPending}
                            title="Delete application"
                            className="ml-1 p-1.5 rounded text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors disabled:opacity-40"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wide">Investment</p>
                          <p className="text-lg font-bold text-emerald-400">USD ${app.investmentAmountUsd.toLocaleString()}</p>
                          <p className="text-xs text-muted-foreground">{app.numberOfUnits.toLocaleString()} units</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wide">Email</p>
                          <a href={`mailto:${app.email}`} className="text-sm text-blue-400 hover:underline break-all">{app.email}</a>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wide">Phone</p>
                          <p className="text-sm">{app.phone}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wide">Country</p>
                          <p className="text-sm">{app.addressCountry}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Address</p>
                          <p className="text-sm">{app.addressStreet}</p>
                          <p className="text-sm">{app.addressSuburb}{app.addressState ? `, ${app.addressState}` : ""} {app.addressPostcode}</p>
                          <p className="text-sm">{app.addressCountry}</p>
                        </div>
                        {(app.tfnAbnApplicant1 || app.tfnAbnApplicant2) && (
                          <div>
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">TFN / ABN</p>
                            {app.tfnAbnApplicant1 && <p className="text-sm">Applicant 1: {app.tfnAbnApplicant1}</p>}
                            {app.tfnAbnApplicant2 && <p className="text-sm">Applicant 2: {app.tfnAbnApplicant2}</p>}
                          </div>
                        )}
                      </div>
                      {(app.passportPath || app.driversLicensePath || app.bankTransferPath) && (
                        <div className="pt-2 border-t">
                          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Documents</p>
                          <div className="flex flex-wrap gap-2">
                            {app.passportPath && (
                              <a
                                href={`/api/storage/object?path=${encodeURIComponent(app.passportPath)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs px-3 py-1.5 rounded border border-slate-600 text-emerald-400 hover:border-emerald-500 transition-colors"
                              >
                                📄 Passport
                              </a>
                            )}
                            {app.driversLicensePath && (
                              <a
                                href={`/api/storage/object?path=${encodeURIComponent(app.driversLicensePath)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs px-3 py-1.5 rounded border border-slate-600 text-emerald-400 hover:border-emerald-500 transition-colors"
                              >
                                📄 Driver's Licence
                              </a>
                            )}
                            {app.bankTransferPath && (
                              <a
                                href={`/api/storage/object?path=${encodeURIComponent(app.bankTransferPath)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs px-3 py-1.5 rounded border border-slate-600 text-emerald-400 hover:border-emerald-500 transition-colors"
                              >
                                📄 Bank Transfer
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Notes</p>
                        <textarea
                          defaultValue={app.notes ?? ""}
                          onBlur={(e) => {
                            if (e.target.value !== (app.notes ?? "")) {
                              updateApplicationMutation.mutate({ id: app.id, notes: e.target.value });
                            }
                          }}
                          rows={2}
                          placeholder="Add internal notes…"
                          className="w-full text-sm border rounded px-3 py-2 bg-background resize-none"
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="shares" className="mt-6">
            <div className="flex justify-end mb-4">
              <Button
                variant="default"
                onClick={handleExportShareEventsToExcel}
                disabled={!shareEvents || shareEvents.length === 0}
                data-testid="button-export-share-events"
              >
                <Download className="w-4 h-4 mr-2" />
                Export to Excel
              </Button>
            </div>

            {!shareEvents || shareEvents.length === 0 ? (
              <Card>
                <CardContent className="p-8">
                  <p className="text-muted-foreground text-center">No share events yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {shareEvents.map((event) => (
                  <Card key={event.id} data-testid={`card-share-${event.id}`}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Share2 className="w-5 h-5" />
                          <span>{event.platform || 'Native'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-normal text-muted-foreground">
                            {new Date(event.sharedAt).toLocaleString()}
                          </span>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deleteShareEventMutation.mutate(event.id)}
                            disabled={deleteShareEventMutation.isPending}
                            data-testid={`button-delete-share-${event.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Browser</p>
                          <p className="text-foreground">{event.browserType || 'Unknown'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Platform</p>
                          <p className="text-foreground">{event.platform || 'Native'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-muted-foreground">Location</p>
                          <p className="text-foreground">
                            {event.city && event.country 
                              ? `${event.city}, ${event.country}`
                              : event.country || 'Unknown'}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>


          <TabsContent value="brevo" className="mt-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <Mail className="h-6 w-6 text-blue-500" />
                    Brevo CRM
                  </h2>
                  <p className="text-muted-foreground">Live contacts, campaigns and metrics from Brevo</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => syncEnquiriesMutation.mutate()}
                    disabled={syncEnquiriesMutation.isPending}
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${syncEnquiriesMutation.isPending ? "animate-spin" : ""}`} />
                    {syncEnquiriesMutation.isPending ? "Syncing…" : "Sync Enquiries"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => refetchBrevoStats()}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Contacts</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{brevoStats?.totalContacts?.toLocaleString() ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1">In Brevo database</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Campaigns Sent</CardTitle>
                    <Send className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{brevoStats?.totalCampaignsSent?.toLocaleString() ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1">Classic email campaigns</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Account</CardTitle>
                    <Globe className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm font-bold truncate">{brevoStats?.account?.companyName ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1 truncate">{brevoStats?.account?.email ?? ""}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Contact Lists</CardTitle>
                    <List className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{brevoLists?.lists?.length ?? "—"}</p>
                    <p className="text-xs text-muted-foreground mt-1">Subscriber lists</p>
                  </CardContent>
                </Card>
              </div>

              {/* Contacts */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Contacts</CardTitle>
                    <div className="relative w-72">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search by email..."
                        value={brevoContactSearch}
                        onChange={e => setBrevoContactSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {brevoContactsLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Email</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Company</TableHead>
                          <TableHead>Lists</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-16"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {brevoContacts?.contacts?.length > 0 ? brevoContacts.contacts.map((c: any) => {
                          const fullName = [c.attributes?.FIRSTNAME, c.attributes?.LASTNAME].filter(Boolean).join(" ");
                          return (
                            <TableRow key={c.id}>
                              <TableCell className="font-mono text-sm">{c.email}</TableCell>
                              <TableCell>{fullName || "—"}</TableCell>
                              <TableCell className="text-muted-foreground">
                                {c.attributes?.COMPANY || c.attributes?.COMP || "—"}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-xs">{c.listIds?.length || 0} lists</Badge>
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}
                              </TableCell>
                              <TableCell>
                                {c.emailBlacklisted ? (
                                  <Badge variant="destructive" className="text-xs">Unsubscribed</Badge>
                                ) : (
                                  <Badge className="text-xs bg-emerald-600">Active</Badge>
                                )}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={c.emailBlacklisted}
                                  onClick={() => {
                                    setBrevoEmailTo(c.email);
                                    setBrevoEmailToName(fullName);
                                    setBrevoEmailSubject("");
                                    setBrevoEmailBody("");
                                    setBrevoEmailOpen(true);
                                  }}
                                  title="Send email"
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        }) : (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                              No contacts found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              {/* Campaigns */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Email Campaigns</CardTitle>
                    <Select value={brevoCampaignStatus} onValueChange={setBrevoCampaignStatus}>
                      <SelectTrigger className="w-36">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="sent">Sent</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="queued">Queued</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {brevoCampaignsLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Campaign</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Sent</TableHead>
                          <TableHead className="text-right">Open %</TableHead>
                          <TableHead className="text-right">Click %</TableHead>
                          <TableHead className="text-right">Unsubs</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {brevoCampaigns?.campaigns?.length > 0 ? brevoCampaigns.campaigns.map((c: any) => {
                          const global = c.statistics?.globalStats || {};
                          const delivered = global.delivered || 0;
                          const openRate = delivered && global.uniqueViews ? Math.round((global.uniqueViews / delivered) * 100) : null;
                          const clickRate = delivered && global.uniqueClicks ? Math.round((global.uniqueClicks / delivered) * 100) : null;
                          return (
                            <TableRow key={c.id}>
                              <TableCell className="font-medium max-w-[150px] truncate">{c.name}</TableCell>
                              <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{c.subject}</TableCell>
                              <TableCell>
                                <Badge className={`text-xs ${
                                  c.status === "sent" ? "bg-emerald-600" :
                                  c.status === "draft" ? "bg-slate-500" :
                                  c.status === "queued" ? "bg-blue-600" : "bg-amber-600"
                                }`}>{c.status}</Badge>
                              </TableCell>
                              <TableCell className="text-right font-mono text-sm">{global.sent?.toLocaleString() ?? "—"}</TableCell>
                              <TableCell className="text-right">
                                {openRate !== null ? <span className="text-sm font-medium text-emerald-600">{openRate}%</span> : "—"}
                              </TableCell>
                              <TableCell className="text-right">
                                {clickRate !== null ? <span className="text-sm font-medium text-blue-600">{clickRate}%</span> : "—"}
                              </TableCell>
                              <TableCell className="text-right text-sm text-red-500">{global.unsubscriptions ?? "—"}</TableCell>
                              <TableCell className="text-muted-foreground text-sm">
                                {c.sentDate ? new Date(c.sentDate).toLocaleDateString() : c.scheduledAt ? new Date(c.scheduledAt).toLocaleDateString() : "—"}
                              </TableCell>
                            </TableRow>
                          );
                        }) : (
                          <TableRow>
                            <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                              No campaigns found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              {/* Lists */}
              {brevoLists?.lists?.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Subscriber Lists</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {brevoLists.lists.map((list: any) => (
                        <div key={list.id} className="border rounded-lg p-3 space-y-1">
                          <p className="font-medium text-sm">{list.name}</p>
                          <p className="text-2xl font-bold">{list.uniqueSubscribers?.toLocaleString() ?? 0}</p>
                          <p className="text-xs text-muted-foreground">subscribers</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Email Templates */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Email Templates</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Save reusable message bodies — pick one in the compose dialog to auto-fill subject &amp; body</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setBulkSendOpen(true)}>
                        <Send className="h-4 w-4 mr-2" />
                        Bulk Send
                      </Button>
                      <Button size="sm" onClick={openNewTemplate}>
                        <Plus className="h-4 w-4 mr-2" />
                        New Template
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {savedEmailTemplates.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Mail className="h-10 w-10 mx-auto mb-3 opacity-30" />
                      <p className="font-medium">No templates yet</p>
                      <p className="text-sm">Create your first template to speed up transactional sends</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Updated</TableHead>
                          <TableHead className="w-24"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {savedEmailTemplates.map((t: any) => (
                          <TableRow key={t.id}>
                            <TableCell className="font-medium">{t.name}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">{t.subject}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {new Date(t.updatedAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" onClick={() => openEditTemplate(t)} title="Edit">
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => deleteTemplateMutation.mutate(t.id)} title="Delete" className="text-red-500 hover:text-red-700">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>

              {/* Send History */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Transactional Send History</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Every individual email sent via the admin — who got what and when</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => refetchSendHistory()}>
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {sendHistory.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground text-sm">No emails sent yet — use the ✈ button on any contact to send your first one</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>To</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Template</TableHead>
                          <TableHead>Sent</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sendHistory.map((s: any) => (
                          <TableRow key={s.id}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">{s.toName || s.toEmail}</p>
                                {s.toName && <p className="text-xs text-muted-foreground font-mono">{s.toEmail}</p>}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm max-w-[240px] truncate">{s.subject}</TableCell>
                            <TableCell>
                              {s.templateName
                                ? <Badge variant="outline" className="text-xs">{s.templateName}</Badge>
                                : <span className="text-muted-foreground text-xs">—</span>}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                              {new Date(s.sentAt).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="workflows" className="mt-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Email Automation Workflows</h2>
                  <p className="text-muted-foreground">Create automated email sequences based on triggers and conditions</p>
                </div>
                <Button onClick={() => setWorkflowDialogOpen(true)} data-testid="button-create-workflow">
                  <Plus className="h-4 w-4 mr-2" />
                  Create Workflow
                </Button>
              </div>

              {/* Workflows List */}
              <div className="grid gap-4">
                {workflows && workflows.length > 0 ? (
                  workflows.map((workflow: any) => (
                    <Card key={workflow.id}>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="flex items-center gap-2">
                              {workflow.name}
                              <Badge variant={workflow.isActive ? "default" : "secondary"}>
                                {workflow.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">{workflow.description}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                updateWorkflowMutation.mutate({ id: workflow.id, isActive: !workflow.isActive });
                              }}
                              data-testid={`button-toggle-workflow-${workflow.id}`}
                            >
                              {workflow.isActive ? "Deactivate" : "Activate"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditingWorkflow(workflow);
                                setWorkflowName(workflow.name);
                                setWorkflowDescription(workflow.description || '');
                                setWorkflowTrigger(workflow.triggerType);
                                setWorkflowSteps(workflow.steps || []);
                                setWorkflowDialogOpen(true);
                              }}
                              data-testid={`button-edit-workflow-${workflow.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (confirm(`Delete workflow "${workflow.name}"?`)) {
                                  deleteWorkflowMutation.mutate(workflow.id);
                                }
                              }}
                              data-testid={`button-delete-workflow-${workflow.id}`}
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-sm">
                            <Badge variant="outline">Trigger: {workflow.triggerType.replace(/_/g, ' ')}</Badge>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-muted-foreground">
                              {workflow.steps?.length || 0} step{workflow.steps?.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          
                          {/* Workflow Steps Preview */}
                          {workflow.steps && workflow.steps.length > 0 && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {workflow.steps.map((step: any, idx: number) => (
                                <div key={idx} className="flex items-center gap-1">
                                  <Badge variant="secondary" className="text-xs">
                                    {idx + 1}. {step.stepType.replace(/_/g, ' ')}
                                  </Badge>
                                  {idx < workflow.steps.length - 1 && (
                                    <span className="text-muted-foreground">→</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <Settings className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                      <p className="font-medium mb-2">No Workflows Yet</p>
                      <p className="text-sm text-muted-foreground mb-4">
                        Create automated email sequences triggered by contact actions or time-based events
                      </p>
                      <Button onClick={() => setWorkflowDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Create Your First Workflow
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <div className="space-y-6">

              {/* Brevo Overview KPIs */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Brevo Contacts</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{brevoStats?.totalContacts?.toLocaleString() ?? "—"}</div>
                    <p className="text-xs text-muted-foreground">In Brevo CRM</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Campaigns Sent</CardTitle>
                    <Mail className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{brevoStats?.totalCampaignsSent?.toLocaleString() ?? "—"}</div>
                    <p className="text-xs text-muted-foreground">Via Brevo campaigns</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Transactional Sent</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{sendHistory.length}</div>
                    <p className="text-xs text-muted-foreground">Individual emails logged</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Unique Recipients</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{new Set(sendHistory.map((s: any) => s.recipientEmail)).size}</div>
                    <p className="text-xs text-muted-foreground">Distinct emails reached</p>
                  </CardContent>
                </Card>
              </div>

              {/* Brevo Account Info */}
              {brevoStats?.account && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Mail className="h-5 w-5" />
                      Brevo Account
                    </CardTitle>
                    <Button variant="outline" size="sm" onClick={() => refetchBrevoStats()}>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 md:grid-cols-3">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Company</p>
                        <p className="text-sm font-medium">{brevoStats.account.companyName ?? "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Email</p>
                        <p className="text-sm font-medium">{brevoStats.account.email ?? "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Plan</p>
                        <Badge variant="outline">{brevoStats.account.plan?.[0]?.type ?? "—"}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Brevo Campaigns */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Recent Brevo Campaigns
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => queryClient.invalidateQueries({ queryKey: ["/api/admin/brevo/campaigns", brevoCampaignStatus] })}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent>
                  {brevoCampaignsLoading ? (
                    <p className="text-sm text-muted-foreground">Loading campaigns...</p>
                  ) : !brevoCampaigns?.campaigns?.length ? (
                    <p className="text-sm text-muted-foreground">No campaigns found. Campaigns created in Brevo will appear here.</p>
                  ) : (
                    <div className="space-y-3">
                      {brevoCampaigns.campaigns.slice(0, 10).map((c: any) => (
                        <div key={c.id} className="flex items-center justify-between p-3 border rounded-md">
                          <div className="flex-1 min-w-0 mr-4">
                            <p className="text-sm font-medium truncate">{c.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{c.subject}</p>
                          </div>
                          <div className="flex items-center gap-4 text-right shrink-0">
                            <div className="text-xs text-muted-foreground">
                              <p>{c.statistics?.globalStats?.sent?.toLocaleString() ?? "—"} sent</p>
                              <p>{c.statistics?.globalStats?.uniqueOpens?.toLocaleString() ?? "—"} opens</p>
                            </div>
                            <Badge variant={c.status === "sent" ? "default" : "secondary"}>{c.status}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Transactional Email Send History */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5" />
                    Recent Transactional Emails
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={() => refetchSendHistory()}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </CardHeader>
                <CardContent>
                  {sendHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No emails sent yet. Use the Brevo tab to send emails.</p>
                  ) : (
                    <div className="space-y-2">
                      {[...sendHistory].reverse().slice(0, 15).map((s: any) => (
                        <div key={s.id} className="flex items-center justify-between p-2 border rounded-md text-sm">
                          <div className="flex-1 min-w-0 mr-4">
                            <p className="font-medium truncate">{s.recipientEmail}</p>
                            <p className="text-xs text-muted-foreground truncate">{s.subject}</p>
                          </div>
                          <p className="text-xs text-muted-foreground whitespace-nowrap">
                            {new Date(s.sentAt).toLocaleDateString("en-AU")}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Social Media Posts */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Share2 className="h-5 w-5" />
                    Recent Social Media Posts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {socialPostsLoading ? (
                    <p className="text-sm text-muted-foreground">Loading posts...</p>
                  ) : !socialPosts?.length ? (
                    <p className="text-sm text-muted-foreground">No social posts yet. Use the Social Media tab to create and schedule posts.</p>
                  ) : (
                    <div className="space-y-3">
                      {[...socialPosts].reverse().slice(0, 10).map((post: any) => (
                        <div key={post.id} className="flex items-start justify-between p-3 border rounded-md">
                          <div className="flex-1 min-w-0 mr-4">
                            <p className="text-sm text-muted-foreground line-clamp-2">{post.content}</p>
                            <div className="flex items-center gap-2 mt-1">
                              {(post.platforms || []).map((p: string) => (
                                <Badge key={p} variant="outline" className="text-xs">{p}</Badge>
                              ))}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <Badge variant={post.status === "published" ? "default" : "secondary"}>{post.status}</Badge>
                            <p className="text-xs text-muted-foreground mt-1">{new Date(post.createdAt).toLocaleDateString("en-AU")}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Admin Login Security
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    Monitor all admin login attempts, including successful and failed authentications
                  </p>
                </CardHeader>
                <CardContent>
                  {loginLogsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Loading security logs...
                    </div>
                  ) : !loginLogs || loginLogs.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No login attempts recorded yet
                    </div>
                  ) : (
                    <>
                      {/* Security Stats */}
                      <div className="grid gap-4 md:grid-cols-4 mb-6">
                        <div className="p-4 border border-border rounded-md">
                          <p className="text-sm text-muted-foreground">Total Attempts</p>
                          <p className="text-2xl font-semibold">{loginLogs.length}</p>
                        </div>
                        <div className="p-4 border border-border rounded-md">
                          <p className="text-sm text-muted-foreground">Successful</p>
                          <p className="text-2xl font-semibold text-green-600">
                            {loginLogs.filter(log => log.success).length}
                          </p>
                        </div>
                        <div className="p-4 border border-border rounded-md">
                          <p className="text-sm text-muted-foreground">Failed</p>
                          <p className="text-2xl font-semibold text-red-600">
                            {loginLogs.filter(log => !log.success).length}
                          </p>
                        </div>
                        <div className="p-4 border border-border rounded-md">
                          <p className="text-sm text-muted-foreground">Unique IPs</p>
                          <p className="text-2xl font-semibold">
                            {new Set(loginLogs.map(log => log.ipAddress)).size}
                          </p>
                        </div>
                      </div>

                      {/* Failed Login Warning */}
                      {loginLogs.filter(log => !log.success).length > 0 && (
                        <div className="flex items-center gap-2 p-4 border border-yellow-500/50 bg-yellow-500/10 rounded-md mb-6">
                          <AlertTriangle className="h-5 w-5 text-yellow-500" />
                          <div>
                            <p className="font-semibold text-yellow-600 dark:text-yellow-500">Security Alert</p>
                            <p className="text-sm text-muted-foreground">
                              {loginLogs.filter(log => !log.success).length} failed login attempt{loginLogs.filter(log => !log.success).length !== 1 ? 's' : ''} detected
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Export Button */}
                      <div className="flex justify-end mb-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const ws = XLSX.utils.json_to_sheet(
                              loginLogs.map(log => ({
                                'Date & Time': new Date(log.attemptedAt).toLocaleString(),
                                'Status': log.success ? 'SUCCESS' : 'FAILED',
                                'IP Address': log.ipAddress || 'Unknown',
                                'Country': log.country || 'Unknown',
                                'City': log.city || 'Unknown',
                                'User Agent': log.userAgent || 'Unknown',
                                'Failure Reason': log.failureReason || 'N/A',
                              }))
                            );
                            const wb = XLSX.utils.book_new();
                            XLSX.utils.book_append_sheet(wb, ws, 'Login Logs');
                            XLSX.writeFile(wb, `admin-login-logs-${new Date().toISOString().split('T')[0]}.xlsx`);
                          }}
                          data-testid="button-export-login-logs"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Export to Excel
                        </Button>
                      </div>

                      {/* Login Logs Table */}
                      <div className="border border-border rounded-md overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Status</TableHead>
                              <TableHead>Date & Time</TableHead>
                              <TableHead>IP Address</TableHead>
                              <TableHead>Location</TableHead>
                              <TableHead>Browser</TableHead>
                              <TableHead>Failure Reason</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {loginLogs.map((log, index) => (
                              <TableRow key={log.id || index} data-testid={`row-login-log-${index}`}>
                                <TableCell>
                                  {log.success ? (
                                    <Badge variant="default" className="bg-green-600">
                                      <Check className="w-3 h-3 mr-1" />
                                      Success
                                    </Badge>
                                  ) : (
                                    <Badge variant="destructive">
                                      <X className="w-3 h-3 mr-1" />
                                      Failed
                                    </Badge>
                                  )}
                                </TableCell>
                                <TableCell className="font-mono text-sm">
                                  {new Date(log.attemptedAt).toLocaleString()}
                                </TableCell>
                                <TableCell className="font-mono text-sm">
                                  {log.ipAddress || 'Unknown'}
                                </TableCell>
                                <TableCell>
                                  {log.city && log.country ? (
                                    <div className="flex items-center gap-1">
                                      <Globe className="w-3 h-3 text-muted-foreground" />
                                      <span>{log.city}, {log.country}</span>
                                    </div>
                                  ) : log.country ? (
                                    <div className="flex items-center gap-1">
                                      <Globe className="w-3 h-3 text-muted-foreground" />
                                      <span>{log.country}</span>
                                    </div>
                                  ) : (
                                    <span className="text-muted-foreground">Unknown</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                                  {log.userAgent ? (
                                    <span title={log.userAgent}>
                                      {log.userAgent.length > 50 ? log.userAgent.substring(0, 50) + '...' : log.userAgent}
                                    </span>
                                  ) : (
                                    'Unknown'
                                  )}
                                </TableCell>
                                <TableCell>
                                  {log.failureReason ? (
                                    <span className="text-red-600 dark:text-red-400">{log.failureReason}</span>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="urlbuilder" className="mt-6">
            <div className="max-w-4xl">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Link2 className="h-5 w-5" />
                    Campaign URL Builder
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="baseUrl">Base URL</Label>
                      <Input
                        id="baseUrl"
                        placeholder="https://your-landing-page.com"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        data-testid="input-base-url"
                      />
                      <p className="text-xs text-muted-foreground">
                        The landing page URL where investors will arrive
                      </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="utmSource">UTM Source</Label>
                        <Input
                          id="utmSource"
                          placeholder="google, facebook, newsletter"
                          value={utmSource}
                          onChange={(e) => setUtmSource(e.target.value)}
                          data-testid="input-utm-source"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="utmMedium">UTM Medium</Label>
                        <Input
                          id="utmMedium"
                          placeholder="cpc, social, email"
                          value={utmMedium}
                          onChange={(e) => setUtmMedium(e.target.value)}
                          data-testid="input-utm-medium"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="utmCampaign">UTM Campaign</Label>
                        <Input
                          id="utmCampaign"
                          placeholder="padel_launch_q4"
                          value={utmCampaign}
                          onChange={(e) => setUtmCampaign(e.target.value)}
                          data-testid="input-utm-campaign"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label>Quick Presets</Label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset('google')}
                        data-testid="button-preset-google"
                      >
                        Google Ads
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset('facebook')}
                        data-testid="button-preset-facebook"
                      >
                        Facebook
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset('instagram')}
                        data-testid="button-preset-instagram"
                      >
                        Instagram
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset('email')}
                        data-testid="button-preset-email"
                      >
                        Email Newsletter
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadPreset('linkedin')}
                        data-testid="button-preset-linkedin"
                      >
                        LinkedIn
                      </Button>
                    </div>
                  </div>

                  {generateTrackingUrl() && (
                    <div className="space-y-3">
                      <Label>Generated Tracking URL</Label>
                      <div className="flex gap-2">
                        <Input
                          value={generateTrackingUrl()}
                          readOnly
                          className="font-mono text-sm"
                          data-testid="input-generated-url"
                        />
                        <Button
                          onClick={copyToClipboard}
                          variant="default"
                          data-testid="button-copy-url"
                        >
                          {copied ? (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4 mr-2" />
                              Copy
                            </>
                          )}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Use this URL in your marketing campaigns to track investor sources
                      </p>
                    </div>
                  )}

                  <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                    <h3 className="font-semibold text-sm">How to use:</h3>
                    <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                      <li>Enter your landing page URL (or click a preset to auto-fill)</li>
                      <li>Fill in UTM parameters to identify the campaign source</li>
                      <li>Copy the generated URL and use it in your marketing</li>
                      <li>Track performance in the Metrics tab when investors submit enquiries</li>
                    </ol>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="pitchdeck" className="mt-6">
            <PitchDeckTab session={session} />
          </TabsContent>

          <TabsContent value="social" className="mt-6">
            <div className="space-y-6">
              {/* Setup Guide Link */}
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                      Need Help Setting Up?
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                      Follow our step-by-step guide to connect Twitter, LinkedIn, and Facebook with all required callback URIs and credentials.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open('/social-media-setup-guide.html', '_blank')}
                      className="bg-white dark:bg-gray-900"
                      data-testid="button-setup-guide"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View Setup Guide
                    </Button>
                  </div>
                </div>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Platform Connection Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>Twitter (X)</span>
                        {platformStatus?.twitter ? (
                          <Badge variant="outline" className="bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/social-media/test-twitter');
                            const result = await response.json();
                            if (result.status === 'success') {
                              toast({
                                title: "Twitter Connected ✓",
                                description: `Logged in as @${result.username}`,
                              });
                            } else {
                              toast({
                                title: "Twitter Connection Failed",
                                description: result.message || 'Unknown error',
                                variant: "destructive",
                              });
                            }
                          } catch (error) {
                            toast({
                              title: "Test Failed",
                              description: "Could not test Twitter connection",
                              variant: "destructive",
                            });
                          }
                        }}
                        data-testid="button-test-twitter"
                      >
                        Test Connection
                      </Button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>LinkedIn</span>
                        {platformStatus?.linkedin ? (
                          <Badge variant="outline" className="bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {!platformStatus?.linkedin ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.location.href = '/api/oauth/linkedin-social/start'}
                            data-testid="button-connect-linkedin-social"
                          >
                            Connect
                          </Button>
                        ) : (
                          <>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={async () => {
                                if (confirm('Disconnect LinkedIn? You will need to reconnect to post again.')) {
                                  try {
                                    const response = await fetch('/api/social-media/disconnect-linkedin', {
                                      method: 'POST',
                                      credentials: 'include',
                                    });
                                    if (response.ok) {
                                      toast({ title: "Disconnected from LinkedIn" });
                                      await queryClient.invalidateQueries({ queryKey: ['/api/social-media/platforms/status'] });
                                    } else {
                                      toast({ title: "Failed to disconnect", variant: "destructive" });
                                    }
                                  } catch (error) {
                                    toast({ title: "Error disconnecting", variant: "destructive" });
                                  }
                                }
                              }}
                              data-testid="button-disconnect-linkedin"
                            >
                              Disconnect
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = '/api/oauth/linkedin-social/start'}
                              data-testid="button-reconnect-linkedin"
                            >
                              Reconnect
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const response = await fetch('/api/social-media/test-linkedin', {
                                    method: 'POST',
                                    credentials: 'include',
                                  });
                                  const result = await response.json();
                                  if (result.success) {
                                    toast({
                                      title: "LinkedIn Connected ✓",
                                      description: `Connected as ${result.details.name}`,
                                    });
                                  } else {
                                    toast({
                                      title: "LinkedIn Connection Failed",
                                      description: result.error || 'Unknown error',
                                      variant: "destructive",
                                    });
                                  }
                                } catch (error) {
                                  toast({
                                    title: "Test Failed",
                                    description: "Could not test LinkedIn connection",
                                    variant: "destructive",
                                  });
                                }
                              }}
                              data-testid="button-test-linkedin"
                            >
                              Test
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>Facebook</span>
                        {platformStatus?.facebook ? (
                          <Badge variant="outline" className="bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {!platformStatus?.facebook ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.location.href = '/api/oauth/facebook-social/start'}
                            data-testid="button-connect-facebook-social"
                          >
                            Connect
                          </Button>
                        ) : (
                          <>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={async () => {
                                if (confirm('Disconnect Facebook? You will need to reconnect to post again.')) {
                                  try {
                                    const response = await fetch('/api/social-media/disconnect-facebook', {
                                      method: 'POST',
                                      credentials: 'include',
                                    });
                                    if (response.ok) {
                                      toast({ title: "Disconnected from Facebook" });
                                      await queryClient.invalidateQueries({ queryKey: ['/api/social-media/platforms/status'] });
                                    } else {
                                      toast({ title: "Failed to disconnect", variant: "destructive" });
                                    }
                                  } catch (error) {
                                    toast({ title: "Error disconnecting", variant: "destructive" });
                                  }
                                }
                              }}
                              data-testid="button-disconnect-facebook"
                            >
                              Disconnect
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.location.href = '/api/oauth/facebook-social/start'}
                              data-testid="button-reconnect-facebook"
                            >
                              Reconnect
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  const response = await fetch('/api/social-media/test-facebook', {
                                    method: 'POST',
                                    credentials: 'include',
                                  });
                                  const result = await response.json();
                                  if (result.success) {
                                    toast({
                                      title: "Facebook Connected ✓",
                                      description: `Connected to page: ${result.details.pageName}`,
                                    });
                                  } else {
                                    toast({
                                      title: "Facebook Connection Failed",
                                      description: result.error || 'Unknown error',
                                      variant: "destructive",
                                    });
                                  }
                                } catch (error) {
                                  toast({
                                    title: "Test Failed",
                                    description: "Could not test Facebook connection",
                                    variant: "destructive",
                                  });
                                }
                              }}
                              data-testid="button-test-facebook"
                            >
                              Test
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Create Social Media Post</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="social-content">Post Content</Label>
                    <Textarea
                      id="social-content"
                      placeholder="What would you like to share?"
                      value={socialContent}
                      onChange={(e) => setSocialContent(e.target.value)}
                      rows={5}
                      data-testid="input-social-content"
                      className={selectedPlatforms.includes('twitter') && socialContent.length > 280 ? 'border-destructive' : ''}
                    />
                    <div className="flex items-center justify-between text-xs">
                      <span className={socialContent.length > 280 && selectedPlatforms.includes('twitter') ? 'text-destructive font-medium' : 'text-muted-foreground'}>
                        {socialContent.length} characters
                        {selectedPlatforms.includes('twitter') && socialContent.length > 280 && (
                          <span className="ml-2">• Exceeds Twitter limit by {socialContent.length - 280} chars</span>
                        )}
                      </span>
                      <span className="text-muted-foreground">
                        Max: 280 (Twitter), 3,000 (LinkedIn), 63,206 (Facebook)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="social-image-url">Images (optional)</Label>
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Input
                          id="social-image-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            const formData = new FormData();
                            formData.append('image', file);

                            try {
                              const response = await fetch('/api/social-media/upload-image', {
                                method: 'POST',
                                body: formData,
                              });

                              if (!response.ok) throw new Error('Upload failed');

                              const data = await response.json();
                              setSocialMediaUrls([...socialMediaUrls, data.imageUrl]);
                              toast({
                                title: "Image uploaded",
                                description: "Image has been uploaded and added to your post"
                              });
                              
                              // Reset file input
                              e.target.value = '';
                            } catch (error) {
                              toast({
                                title: "Upload failed",
                                description: "Failed to upload image. Please try again.",
                                variant: "destructive"
                              });
                            }
                          }}
                          data-testid="input-image-file"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => document.getElementById('social-image-upload')?.click()}
                          data-testid="button-upload-image"
                        >
                          <ImagePlus className="h-4 w-4 mr-2" />
                          Upload Image
                        </Button>
                        <Input
                          id="social-image-url"
                          type="url"
                          placeholder="Or paste image URL"
                          value={newImageUrl}
                          onChange={(e) => setNewImageUrl(e.target.value)}
                          data-testid="input-image-url"
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!newImageUrl.trim()}
                          onClick={() => {
                            if (newImageUrl.trim()) {
                              setSocialMediaUrls([...socialMediaUrls, newImageUrl.trim()]);
                              setNewImageUrl("");
                              toast({
                                title: "Image added",
                                description: "Image URL has been added to your post"
                              });
                            }
                          }}
                          data-testid="button-add-image"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add
                        </Button>
                      </div>
                      {socialMediaUrls.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs text-muted-foreground">{socialMediaUrls.length} image(s) added:</p>
                          <div className="grid grid-cols-2 gap-2">
                            {socialMediaUrls.map((url, index) => (
                              <div key={index} className="relative group border rounded-md overflow-hidden">
                                <img 
                                  src={url} 
                                  alt={`Preview ${index + 1}`} 
                                  className="w-full h-32 object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23ddd"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23999">Invalid URL</text></svg>';
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="icon"
                                  className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => {
                                    setSocialMediaUrls(socialMediaUrls.filter((_, i) => i !== index));
                                  }}
                                  data-testid={`button-remove-image-${index}`}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Select Platforms</Label>
                    <div className="flex gap-3">
                      <div className="flex items-center gap-2">
                        <Checkbox 
                          id="platform-twitter" 
                          checked={selectedPlatforms.includes('twitter')}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedPlatforms([...selectedPlatforms, 'twitter']);
                            } else {
                              setSelectedPlatforms(selectedPlatforms.filter(p => p !== 'twitter'));
                            }
                          }}
                          data-testid="checkbox-platform-twitter" 
                        />
                        <Label htmlFor="platform-twitter" className="font-normal">
                          X (Twitter) {platformStatus?.twitter ? '✓' : '⚠️'}
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox 
                          id="platform-facebook" 
                          checked={selectedPlatforms.includes('facebook')}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedPlatforms([...selectedPlatforms, 'facebook']);
                            } else {
                              setSelectedPlatforms(selectedPlatforms.filter(p => p !== 'facebook'));
                            }
                          }}
                          data-testid="checkbox-platform-facebook" 
                        />
                        <Label htmlFor="platform-facebook" className="font-normal">
                          Facebook {platformStatus?.facebook ? '✓' : '⚠️'}
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Checkbox 
                          id="platform-linkedin" 
                          checked={selectedPlatforms.includes('linkedin')}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedPlatforms([...selectedPlatforms, 'linkedin']);
                            } else {
                              setSelectedPlatforms(selectedPlatforms.filter(p => p !== 'linkedin'));
                            }
                          }}
                          data-testid="checkbox-platform-linkedin" 
                        />
                        <Label htmlFor="platform-linkedin" className="font-normal">
                          LinkedIn {platformStatus?.linkedin ? '✓' : '⚠️'}
                        </Label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Scheduling</Label>
                    <Select value={scheduleType} onValueChange={setScheduleType}>
                      <SelectTrigger data-testid="select-schedule-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">Post Immediately</SelectItem>
                        <SelectItem value="schedule">Schedule for Later</SelectItem>
                        <SelectItem value="recurring">Recurring Post</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => setImportCampaignDialogOpen(true)}
                      data-testid="button-import-campaign"
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Import from Email Campaign
                    </Button>
                    <Button 
                      className="ml-auto" 
                      onClick={() => {
                        if (!socialContent.trim()) {
                          toast({
                            title: "Content Required",
                            description: "Please enter content for your post.",
                            variant: "destructive",
                          });
                          return;
                        }
                        if (selectedPlatforms.length === 0) {
                          toast({
                            title: "Platform Required",
                            description: "Please select at least one platform.",
                            variant: "destructive",
                          });
                          return;
                        }
                        if (selectedPlatforms.includes('twitter') && socialContent.length > 280) {
                          toast({
                            title: "Content Too Long for Twitter",
                            description: `Your post is ${socialContent.length - 280} characters over Twitter's 280-character limit. Please shorten your content or unselect Twitter.`,
                            variant: "destructive",
                          });
                          return;
                        }
                        createSocialPostMutation.mutate({
                          content: socialContent,
                          platforms: selectedPlatforms,
                          mediaUrls: socialMediaUrls.length > 0 ? socialMediaUrls : undefined,
                          status: 'draft',
                        });
                      }}
                      disabled={createSocialPostMutation.isPending}
                      data-testid="button-post-now"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      {createSocialPostMutation.isPending ? 'Posting...' : 'Post Now'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Platform Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">X (Twitter)</span>
                      <Badge variant={platformStatus?.twitter ? 'default' : 'outline'}>
                        {platformStatus?.twitter ? 'Connected' : 'Not Configured'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Facebook</span>
                      <Badge variant={platformStatus?.facebook ? 'default' : 'outline'}>
                        {platformStatus?.facebook ? 'Connected' : 'Not Configured'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">LinkedIn</span>
                      <Badge variant={platformStatus?.linkedin ? 'default' : 'outline'}>
                        {platformStatus?.linkedin ? 'Connected' : 'Not Configured'}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-4">
                    Configure platform credentials in your environment variables to enable posting
                  </p>
                </CardContent>
              </Card>

              {/* Platform Connection Status */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0">
                  <CardTitle className="flex items-center gap-2">
                    <Monitor className="h-5 w-5" />
                    Platform Connections
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      refetchPlatformStatus();
                      refetchOAuthStatus();
                      toast({ title: "Status refreshed" });
                    }}
                    data-testid="button-refresh-status"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Status
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    {/* Twitter */}
                    <div className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">X (Twitter)</h4>
                        {platformStatus?.twitter ? (
                          <Badge variant="default" className="bg-green-600">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      {!platformStatus?.twitter && (
                        <div className="space-y-2 text-xs text-muted-foreground">
                          <p>Required secrets in Replit:</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>TWITTER_CONSUMER_KEY</li>
                            <li>TWITTER_CONSUMER_SECRET</li>
                            <li>TWITTER_ACCESS_TOKEN</li>
                            <li>TWITTER_ACCESS_TOKEN_SECRET</li>
                          </ul>
                          <p className="mt-2">
                            Get these from <a href="https://developer.twitter.com/en/portal/dashboard" target="_blank" rel="noopener noreferrer" className="text-primary underline">Twitter Developer Portal</a>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Facebook */}
                    <div className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">Facebook</h4>
                        {platformStatus?.facebook ? (
                          <Badge variant="default" className="bg-green-600">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      {!platformStatus?.facebook && (
                        <div className="space-y-3">
                          <Button 
                            onClick={() => window.location.href = '/api/oauth/facebook-social/start'}
                            className="w-full"
                            data-testid="button-connect-facebook"
                          >
                            Connect Facebook
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Click to authorize Facebook posting via OAuth
                          </p>
                        </div>
                      )}
                    </div>

                    {/* LinkedIn */}
                    <div className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">LinkedIn</h4>
                        {platformStatus?.linkedin ? (
                          <Badge variant="default" className="bg-green-600">Connected</Badge>
                        ) : (
                          <Badge variant="destructive">Not Connected</Badge>
                        )}
                      </div>
                      {!platformStatus?.linkedin && (
                        <div className="space-y-3">
                          <Button 
                            onClick={() => window.location.href = '/api/oauth/linkedin-social/start'}
                            className="w-full"
                            data-testid="button-connect-linkedin"
                          >
                            Connect LinkedIn
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Click to authorize LinkedIn posting via OAuth
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {(!platformStatus?.twitter || !platformStatus?.facebook || !platformStatus?.linkedin) && (
                    <div className="p-4 bg-muted rounded-md space-y-2">
                      <h4 className="font-semibold text-sm">How to Add Credentials:</h4>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-muted-foreground ml-2">
                        <li>Open the Replit Secrets panel (Tools → Secrets or 🔒 icon in sidebar)</li>
                        <li>Click "New Secret" for each required credential above</li>
                        <li>Enter the exact key name and paste the value from the developer portal</li>
                        <li>Click "Add Secret" and refresh this page</li>
                      </ol>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Production Diagnostics Panel */}
              <Card className="border-yellow-500/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
                    <AlertTriangle className="h-5 w-5" />
                    Production Diagnostics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {oauthDebugLoading ? (
                    <p className="text-sm text-muted-foreground">Loading diagnostic data...</p>
                  ) : oauthDebug ? (
                    <div className="space-y-4">
                      <div className="grid gap-3 text-sm">
                        <div className="flex justify-between items-center p-2 bg-muted rounded">
                          <span className="font-semibold">Environment:</span>
                          <Badge variant="outline">{oauthDebug.environment}</Badge>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-muted rounded">
                          <span className="font-semibold">Host:</span>
                          <code className="text-xs">{oauthDebug.host}</code>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-muted rounded">
                          <span className="font-semibold">Last Updated:</span>
                          <span className="text-xs">{new Date(oauthDebug.timestamp).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="border-t pt-4">
                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          Database OAuth Connections
                        </h4>
                        {oauthDebug.databaseConnections.length === 0 ? (
                          <p className="text-sm text-muted-foreground italic">No connections in database</p>
                        ) : (
                          <div className="space-y-2">
                            {oauthDebug.databaseConnections.map((conn, idx) => (
                              <div key={idx} className="p-3 bg-muted rounded space-y-1">
                                <div className="flex items-center justify-between">
                                  <Badge>{conn.provider}</Badge>
                                  <Badge variant={conn.hasAccessToken ? "default" : "destructive"}>
                                    {conn.hasAccessToken ? "Has Token" : "Missing Token"}
                                  </Badge>
                                </div>
                                <div className="text-xs space-y-1 text-muted-foreground">
                                  <div>Account ID: {conn.accountId || 'N/A'}</div>
                                  <div>Token Length: {conn.accessTokenLength} chars</div>
                                  <div>Created: {new Date(conn.createdAt).toLocaleString()}</div>
                                  <div>Updated: {new Date(conn.updatedAt).toLocaleString()}</div>
                                  {conn.expiresAt && <div>Expires: {new Date(conn.expiresAt).toLocaleString()}</div>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="border-t pt-4">
                        <h4 className="font-semibold mb-3">Platform Status Check</h4>
                        <div className="grid gap-2 text-sm">
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>Twitter:</span>
                            <Badge variant={oauthDebug.platformStatus.twitter ? "default" : "destructive"}>
                              {oauthDebug.platformStatus.twitter ? "✓ Connected" : "✗ Not Connected"}
                            </Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>Facebook:</span>
                            <Badge variant={oauthDebug.platformStatus.facebook ? "default" : "destructive"}>
                              {oauthDebug.platformStatus.facebook ? "✓ Connected" : "✗ Not Connected"}
                            </Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>LinkedIn:</span>
                            <Badge variant={oauthDebug.platformStatus.linkedin ? "default" : "destructive"}>
                              {oauthDebug.platformStatus.linkedin ? "✓ Connected" : "✗ Not Connected"}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="border-t pt-4">
                        <h4 className="font-semibold mb-3">Environment Secrets</h4>
                        <div className="grid gap-2 text-sm">
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>Facebook App ID:</span>
                            <Badge variant={oauthDebug.secrets.facebookAppId ? "default" : "outline"}>
                              {oauthDebug.secrets.facebookAppId ? "✓" : "✗"}
                            </Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>Facebook App Secret:</span>
                            <Badge variant={oauthDebug.secrets.facebookAppSecret ? "default" : "outline"}>
                              {oauthDebug.secrets.facebookAppSecret ? "✓" : "✗"}
                            </Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>LinkedIn Client ID:</span>
                            <Badge variant={oauthDebug.secrets.linkedinClientId ? "default" : "outline"}>
                              {oauthDebug.secrets.linkedinClientId ? "✓" : "✗"}
                            </Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-muted rounded">
                            <span>LinkedIn Client Secret:</span>
                            <Badge variant={oauthDebug.secrets.linkedinClientSecret ? "default" : "outline"}>
                              {oauthDebug.secrets.linkedinClientSecret ? "✓" : "✗"}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          refetchOauthDebug();
                          refetchPlatformStatus();
                          refetchOAuthStatus();
                          toast({ title: "Diagnostics refreshed" });
                        }}
                        className="w-full"
                        data-testid="button-refresh-diagnostics"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Refresh Diagnostics
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-destructive">Failed to load diagnostics</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Post History ({socialPosts?.length || 0})</CardTitle>
                </CardHeader>
                <CardContent>
                  {socialPostsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p className="text-sm">Loading posts...</p>
                    </div>
                  ) : !socialPosts || socialPosts.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <p className="text-sm">No posts yet. Create your first social media post above!</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {socialPosts.map((post: any) => (
                        <div key={post.id} className="border rounded-lg p-4 space-y-2">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="text-sm">{post.content}</p>
                              <div className="flex gap-2 mt-2">
                                {(post.platforms as string[]).map((platform: string) => (
                                  <Badge key={platform} variant="outline" className="text-xs">
                                    {platform}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            <div className="flex gap-1">
                              {(post.status === 'draft' || post.status === 'failed') && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSocialContent(post.content);
                                    setSelectedPlatforms(post.platforms);
                                    setSocialMediaUrls(post.mediaUrls || []);
                                    toast({
                                      title: "Post loaded",
                                      description: "You can edit and repost this draft"
                                    });
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  data-testid={`button-edit-resend-${post.id}`}
                                >
                                  <Edit className="w-4 h-4 mr-1" />
                                  Edit & Resend
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  navigator.clipboard.writeText(post.content);
                                  toast({
                                    title: "Post copied",
                                    description: "Post content copied to clipboard"
                                  });
                                }}
                                data-testid={`button-share-${post.id}`}
                              >
                                <Share2 className="w-4 h-4 mr-1" />
                                Share
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteSocialPostMutation.mutate(post.id)}
                                disabled={deleteSocialPostMutation.isPending}
                                data-testid={`button-delete-${post.id}`}
                              >
                                <Trash className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>Status: <Badge variant={post.status === 'posted' ? 'default' : post.status === 'failed' ? 'destructive' : 'outline'}>{post.status}</Badge></span>
                            {post.postedAt && <span>Posted: {new Date(post.postedAt).toLocaleString()}</span>}
                            {post.errorMessage && <span className="text-red-600">{post.errorMessage}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Workflow Create/Edit Dialog */}
        <Dialog open={workflowDialogOpen} onOpenChange={(open) => {
          setWorkflowDialogOpen(open);
          if (!open) {
            setEditingWorkflow(null);
            setWorkflowName('');
            setWorkflowDescription('');
            setWorkflowTrigger('contact_created');
            setWorkflowSteps([]);
          }
        }}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingWorkflow ? 'Edit Workflow' : 'Create Workflow'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="workflow-name">Workflow Name</Label>
                  <Input
                    id="workflow-name"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                    placeholder="e.g., Welcome Series"
                    data-testid="input-workflow-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="workflow-trigger">Trigger</Label>
                  <Select value={workflowTrigger} onValueChange={setWorkflowTrigger}>
                    <SelectTrigger data-testid="select-trigger">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contact_created">Contact Created</SelectItem>
                      <SelectItem value="email_opened">Email Opened</SelectItem>
                      <SelectItem value="email_clicked">Email Link Clicked</SelectItem>
                      <SelectItem value="campaign_sent">Campaign Sent</SelectItem>
                      <SelectItem value="time_based">Time-Based</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="workflow-description">Description</Label>
                <Textarea
                  id="workflow-description"
                  value={workflowDescription}
                  onChange={(e) => setWorkflowDescription(e.target.value)}
                  placeholder="Describe what this workflow does..."
                  rows={2}
                  data-testid="input-workflow-description"
                />
              </div>

              {/* Workflow Steps */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Workflow Steps</Label>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const newStep = {
                        stepOrder: workflowSteps.length + 1,
                        stepType: 'send_email',
                        stepConfig: {}
                      };
                      setWorkflowSteps([...workflowSteps, newStep]);
                    }}
                    data-testid="button-add-step"
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Step
                  </Button>
                </div>

                {workflowSteps.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-md">
                    <p className="text-sm">No steps yet. Click "Add Step" to begin building your workflow.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {workflowSteps.map((step, index) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="mt-1">{index + 1}</Badge>
                            <div className="flex-1 space-y-3">
                              <Select
                                value={step.stepType}
                                onValueChange={(value) => {
                                  const updated = [...workflowSteps];
                                  updated[index].stepType = value;
                                  setWorkflowSteps(updated);
                                }}
                              >
                                <SelectTrigger data-testid={`select-step-type-${index}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="send_email">Send Email</SelectItem>
                                  <SelectItem value="delay">Wait/Delay</SelectItem>
                                  <SelectItem value="condition">Condition</SelectItem>
                                  <SelectItem value="update_contact">Update Contact</SelectItem>
                                  <SelectItem value="add_to_list">Add to List</SelectItem>
                                  <SelectItem value="remove_from_list">Remove from List</SelectItem>
                                </SelectContent>
                              </Select>
                              
                              {step.stepType === 'delay' && (
                                <div className="space-y-3">
                                  <div className="text-sm text-muted-foreground">
                                    Wait for a specific amount of time before continuing
                                  </div>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div>
                                      <Label htmlFor={`delay-days-${index}`} className="text-xs">Days</Label>
                                      <Input
                                        id={`delay-days-${index}`}
                                        type="number"
                                        min="0"
                                        placeholder="0"
                                        value={step.stepConfig?.delayDays || ''}
                                        onChange={(e) => {
                                          const updated = [...workflowSteps];
                                          updated[index].stepConfig = { ...step.stepConfig, delayDays: parseInt(e.target.value) || 0 };
                                          setWorkflowSteps(updated);
                                        }}
                                        data-testid={`input-delay-days-${index}`}
                                      />
                                    </div>
                                    <div>
                                      <Label htmlFor={`delay-hours-${index}`} className="text-xs">Hours</Label>
                                      <Input
                                        id={`delay-hours-${index}`}
                                        type="number"
                                        min="0"
                                        max="23"
                                        placeholder="0"
                                        value={step.stepConfig?.delayHours || ''}
                                        onChange={(e) => {
                                          const updated = [...workflowSteps];
                                          updated[index].stepConfig = { ...step.stepConfig, delayHours: parseInt(e.target.value) || 0 };
                                          setWorkflowSteps(updated);
                                        }}
                                        data-testid={`input-delay-hours-${index}`}
                                      />
                                    </div>
                                    <div>
                                      <Label htmlFor={`delay-minutes-${index}`} className="text-xs">Minutes</Label>
                                      <Input
                                        id={`delay-minutes-${index}`}
                                        type="number"
                                        min="0"
                                        max="59"
                                        placeholder="0"
                                        value={step.stepConfig?.delayMinutes || ''}
                                        onChange={(e) => {
                                          const updated = [...workflowSteps];
                                          updated[index].stepConfig = { ...step.stepConfig, delayMinutes: parseInt(e.target.value) || 0 };
                                          setWorkflowSteps(updated);
                                        }}
                                        data-testid={`input-delay-minutes-${index}`}
                                      />
                                    </div>
                                  </div>
                                  {(step.stepConfig?.delayDays > 0 || step.stepConfig?.delayHours > 0 || step.stepConfig?.delayMinutes > 0) && (
                                    <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                                      Total wait time: {
                                        [
                                          step.stepConfig?.delayDays > 0 && `${step.stepConfig.delayDays} day${step.stepConfig.delayDays !== 1 ? 's' : ''}`,
                                          step.stepConfig?.delayHours > 0 && `${step.stepConfig.delayHours} hour${step.stepConfig.delayHours !== 1 ? 's' : ''}`,
                                          step.stepConfig?.delayMinutes > 0 && `${step.stepConfig.delayMinutes} minute${step.stepConfig.delayMinutes !== 1 ? 's' : ''}`
                                        ].filter(Boolean).join(', ')
                                      }
                                    </div>
                                  )}
                                </div>
                              )}
                              
                              {step.stepType === 'send_email' && campaigns && (
                                <Select
                                  value={step.stepConfig?.campaignId || ''}
                                  onValueChange={(value) => {
                                    const updated = [...workflowSteps];
                                    updated[index].stepConfig = { ...step.stepConfig, campaignId: value };
                                    setWorkflowSteps(updated);
                                  }}
                                >
                                  <SelectTrigger data-testid={`select-campaign-${index}`}>
                                    <SelectValue placeholder="Select campaign template" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {campaigns.filter(c => c.isTemplate).map(campaign => (
                                      <SelectItem key={campaign.id} value={campaign.id}>
                                        {campaign.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                const updated = workflowSteps.filter((_, i) => i !== index);
                                setWorkflowSteps(updated);
                              }}
                              data-testid={`button-remove-step-${index}`}
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setWorkflowDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateWorkflow}
                disabled={!workflowName.trim() || createWorkflowMutation.isPending}
                data-testid="button-save-workflow"
              >
                {createWorkflowMutation.isPending ? "Saving..." : editingWorkflow ? "Update Workflow" : "Create Workflow"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Brevo Email Compose Dialog */}
        <Dialog open={brevoEmailOpen} onOpenChange={(open) => { setBrevoEmailOpen(open); if (!open) setBrevoEmailPreview(false); }}>
          <DialogContent className="sm:max-w-[640px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <DialogTitle>Send Email via Brevo</DialogTitle>
                <div className="flex items-center rounded-md border bg-muted p-0.5 text-xs">
                  <button
                    className={`px-3 py-1 rounded transition-colors ${!brevoEmailPreview ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => setBrevoEmailPreview(false)}
                  >Compose</button>
                  <button
                    className={`px-3 py-1 rounded transition-colors ${brevoEmailPreview ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => setBrevoEmailPreview(true)}
                  >Preview</button>
                </div>
              </div>
            </DialogHeader>

            {!brevoEmailPreview ? (
              <div className="space-y-4 py-2 overflow-y-auto flex-1">
                <div className="space-y-1">
                  <Label>To</Label>
                  <p className="text-sm font-mono bg-muted px-3 py-2 rounded-md">
                    {brevoEmailToName ? `${brevoEmailToName} <${brevoEmailTo}>` : brevoEmailTo}
                  </p>
                </div>
                {savedEmailTemplates.length > 0 && (
                  <div className="space-y-1">
                    <Label>Use a template</Label>
                    <Select
                      value={brevoSelectedTemplateId}
                      onValueChange={(id) => {
                        setBrevoSelectedTemplateId(id);
                        if (id) {
                          const t = savedEmailTemplates.find((t: any) => t.id === id);
                          if (t) { setBrevoEmailSubject(t.subject); setBrevoEmailBody(t.body); }
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Pick a saved template…" />
                      </SelectTrigger>
                      <SelectContent>
                        {savedEmailTemplates.map((t: any) => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor="brevo-subject">Subject</Label>
                  <Input
                    id="brevo-subject"
                    value={brevoEmailSubject}
                    onChange={e => setBrevoEmailSubject(e.target.value)}
                    placeholder="Enter subject…"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="brevo-body">Message body</Label>
                  <Textarea
                    id="brevo-body"
                    value={brevoEmailBody}
                    onChange={e => setBrevoEmailBody(e.target.value)}
                    placeholder={"Write your message here…\n\nThe Spartan Capital branded template (header, signature, footer) is added automatically."}
                    rows={10}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Sent from <span className="font-medium">dp@spartancapital.com.au</span> · Branded template applied automatically · Opens &amp; clicks tracked by Brevo
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-hidden rounded-md border bg-muted min-h-[480px]">
                <iframe
                  title="Email preview"
                  className="w-full h-full min-h-[480px] rounded-md"
                  srcDoc={buildBrevoPreviewHtml(brevoEmailSubject, brevoEmailToName, brevoEmailBody)}
                  sandbox="allow-same-origin"
                />
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => { setBrevoEmailOpen(false); setBrevoEmailPreview(false); }}>Cancel</Button>
              <Button variant="outline" onClick={() => setBrevoEmailPreview(v => !v)}>
                {brevoEmailPreview ? "← Edit" : "Preview →"}
              </Button>
              <Button
                onClick={() => {
                  const selectedTemplate = savedEmailTemplates.find((t: any) => t.id === brevoSelectedTemplateId);
                  sendBrevoEmailMutation.mutate({
                    to: brevoEmailTo,
                    toName: brevoEmailToName,
                    subject: brevoEmailSubject,
                    htmlContent: brevoEmailBody.replace(/\n/g, "<br>"),
                    templateId: selectedTemplate?.id,
                    templateName: selectedTemplate?.name,
                  } as any);
                }}
                disabled={sendBrevoEmailMutation.isPending || !brevoEmailSubject.trim() || !brevoEmailBody.trim()}
              >
                {sendBrevoEmailMutation.isPending ? "Sending…" : "Send Email"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Email Template Create/Edit Dialog */}
        <Dialog open={templateDialogOpen} onOpenChange={(o) => { setTemplateDialogOpen(o); if (!o) setTemplatePreviewOpen(false); }}>
          <DialogContent className="sm:max-w-[640px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <DialogTitle>{editingTemplate ? "Edit Template" : "New Email Template"}</DialogTitle>
                <div className="flex items-center rounded-md border bg-muted p-0.5 text-xs">
                  <button
                    className={`px-3 py-1 rounded transition-colors ${!templatePreviewOpen ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => setTemplatePreviewOpen(false)}
                  >Compose</button>
                  <button
                    className={`px-3 py-1 rounded transition-colors ${templatePreviewOpen ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => setTemplatePreviewOpen(true)}
                  >Preview</button>
                </div>
              </div>
            </DialogHeader>
            {!templatePreviewOpen ? (
              <div className="space-y-4 py-2 overflow-y-auto flex-1">
                <div className="space-y-1">
                  <Label htmlFor="tmpl-name">Template name <span className="text-muted-foreground">(internal label)</span></Label>
                  <Input id="tmpl-name" value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="e.g. Initial investor outreach" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tmpl-subject">Subject line</Label>
                  <Input id="tmpl-subject" value={templateSubject} onChange={e => setTemplateSubject(e.target.value)} placeholder="e.g. Investment Opportunity — VTNAM Padel" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="tmpl-body">Message body</Label>
                  <Textarea
                    id="tmpl-body"
                    value={templateBody}
                    onChange={e => setTemplateBody(e.target.value)}
                    placeholder={"Write the message here. Use plain text — the branded Spartan Capital template (header, signature, footer) is wrapped around it automatically when sent."}
                    rows={12}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-hidden rounded-md border bg-muted min-h-[480px]">
                <iframe
                  title="Template preview"
                  className="w-full h-full min-h-[480px] rounded-md"
                  srcDoc={buildBrevoPreviewHtml(templateSubject, "Investor Name", templateBody)}
                  sandbox="allow-same-origin"
                />
              </div>
            )}
            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => setTemplateDialogOpen(false)}>Cancel</Button>
              <Button variant="outline" onClick={() => setTemplatePreviewOpen(v => !v)}>
                {templatePreviewOpen ? "← Edit" : "Preview →"}
              </Button>
              <Button
                onClick={saveTemplate}
                disabled={createTemplateMutation.isPending || updateTemplateMutation.isPending || !templateName.trim() || !templateSubject.trim() || !templateBody.trim()}
              >
                {createTemplateMutation.isPending || updateTemplateMutation.isPending ? "Saving…" : "Save Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Bulk Send Dialog */}
        <Dialog open={bulkSendOpen} onOpenChange={(o) => { setBulkSendOpen(o); if (!o) setBulkSendPreview(false); }}>
          <DialogContent className="sm:max-w-[680px] max-h-[90vh] flex flex-col">
            <DialogHeader>
              <div className="flex items-center justify-between pr-6">
                <div>
                  <DialogTitle>Bulk Transactional Send</DialogTitle>
                  <p className="text-sm text-muted-foreground mt-1">Send individually via Brevo's transactional API — no campaign fees</p>
                </div>
                <div className="flex items-center rounded-md border bg-muted p-0.5 text-xs">
                  <button className={`px-3 py-1 rounded transition-colors ${!bulkSendPreview ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`} onClick={() => setBulkSendPreview(false)}>Compose</button>
                  <button className={`px-3 py-1 rounded transition-colors ${bulkSendPreview ? "bg-background shadow-sm font-medium" : "text-muted-foreground hover:text-foreground"}`} onClick={() => setBulkSendPreview(true)}>Preview</button>
                </div>
              </div>
            </DialogHeader>
            {!bulkSendPreview ? (
              <div className="space-y-4 py-2 overflow-y-auto flex-1">
                <div className="space-y-2">
                  <Label>Recipient list</Label>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant={bulkSendSource === "enquiries" ? "default" : "outline"} onClick={() => setBulkSendSource("enquiries")}>
                      Investor Enquiries ({enquiriesForBulk?.length ?? "…"})
                    </Button>
                    <Button size="sm" variant={bulkSendSource === "brevo" ? "default" : "outline"} onClick={() => setBulkSendSource("brevo")}>
                      Brevo Contacts ({allBrevoContactsLoading && bulkSendSource === "brevo" ? "loading…" : (allBrevoContactsForBulk?.contacts || []).filter((c: any) => !c.emailBlacklisted).length})
                    </Button>
                    <Button size="sm" variant={bulkSendFilterSent ? "default" : "outline"} onClick={() => setBulkSendFilterSent(v => !v)} className={bulkSendFilterSent ? "bg-green-600 hover:bg-green-700" : ""}>
                      {bulkSendFilterSent ? "✓ Hiding already sent" : "Hide already sent"}
                    </Button>
                  </div>
                  {/* Recipient checklist */}
                  <div className="border rounded-md overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-muted border-b text-xs font-medium">
                      <span>{bulkSendSelected.size} / {bulkSendCandidates.length} selected</span>
                      <div className="flex gap-3">
                        <button className="text-primary hover:underline" onClick={() => setBulkSendSelected(new Set(bulkSendCandidates.map(r => r.email)))}>Select all</button>
                        <button className="text-muted-foreground hover:underline" onClick={() => setBulkSendSelected(new Set())}>Deselect all</button>
                      </div>
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y">
                      {(allBrevoContactsLoading && bulkSendSource === "brevo") ? (
                        <div className="px-3 py-4 text-sm text-muted-foreground text-center">Loading contacts…</div>
                      ) : bulkSendCandidates.length === 0 ? (
                        <div className="px-3 py-4 text-sm text-muted-foreground text-center">No recipients available</div>
                      ) : bulkSendCandidates.map(r => {
                        const checked = bulkSendSelected.has(r.email);
                        const wasSent = alreadySentEmails.has(r.email?.toLowerCase());
                        return (
                          <label key={r.email} className={`flex items-center gap-3 px-3 py-1.5 cursor-pointer hover:bg-muted/50 ${!checked ? "opacity-50" : ""}`}>
                            <input type="checkbox" checked={checked} onChange={() => {
                              setBulkSendSelected(prev => {
                                const next = new Set(prev);
                                if (next.has(r.email)) next.delete(r.email); else next.add(r.email);
                                return next;
                              });
                            }} className="h-3.5 w-3.5 shrink-0" />
                            <span className="text-sm truncate flex-1">{r.name && r.name !== r.email ? <><span className="font-medium">{r.name}</span> <span className="text-muted-foreground text-xs">{r.email}</span></> : <span className="font-mono text-xs">{r.email}</span>}</span>
                            {wasSent && !bulkSendFilterSent && <span className="text-xs text-amber-600 shrink-0">sent</span>}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {savedEmailTemplates.length > 0 && (
                  <div className="space-y-1">
                    <Label>Use a template</Label>
                    <Select value={bulkSendTemplateId} onValueChange={(id) => {
                      setBulkSendTemplateId(id);
                      const t = savedEmailTemplates.find((t: any) => t.id === id);
                      if (t) { setBulkSendSubject(t.subject); setBulkSendBody(t.body); }
                    }}>
                      <SelectTrigger><SelectValue placeholder="Pick a saved template (optional)…" /></SelectTrigger>
                      <SelectContent>
                        {savedEmailTemplates.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-1">
                  <Label>Subject</Label>
                  <Input value={bulkSendSubject} onChange={e => setBulkSendSubject(e.target.value)} placeholder="Subject line…" />
                </div>
                <div className="space-y-1">
                  <Label>Message body</Label>
                  <Textarea value={bulkSendBody} onChange={e => setBulkSendBody(e.target.value)} placeholder="Write your message…" rows={9} />
                </div>
                <div className="rounded-md bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
                  <strong>About to send to {bulkSendSelected.size} recipient{bulkSendSelected.size !== 1 ? "s" : ""}</strong> via Brevo transactional API. Each is an individual send — logged in Send History. Throttled to 10/sec.
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-hidden rounded-md border bg-muted min-h-[480px]">
                <iframe title="Bulk preview" className="w-full h-full min-h-[480px] rounded-md" srcDoc={buildBrevoPreviewHtml(bulkSendSubject, "Investor Name", bulkSendBody)} sandbox="allow-same-origin" />
              </div>
            )}
            <DialogFooter className="pt-2">
              <Button variant="outline" onClick={() => setBulkSendOpen(false)}>Cancel</Button>
              <Button variant="outline" onClick={() => setBulkSendPreview(v => !v)}>{bulkSendPreview ? "← Edit" : "Preview →"}</Button>
              <Button
                onClick={startBulkSend}
                disabled={bulkSendMutation.isPending || !bulkSendSubject.trim() || !bulkSendBody.trim() || bulkSendSelected.size === 0}
                className="bg-amber-600 hover:bg-amber-700"
              >
                {bulkSendMutation.isPending ? "Sending…" : `Send to ${bulkSendSelected.size}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Campaign Create/Edit Dialog */}
        <Dialog open={campaignDialogOpen} onOpenChange={setCampaignDialogOpen}>
          <DialogContent className="sm:max-w-[1000px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCampaign ? 'Edit Campaign' : 'Create Email Campaign'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="campaign-name">Campaign Name</Label>
                  <Input
                    id="campaign-name"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="e.g., Q4 Investor Update"
                    data-testid="input-campaign-name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="campaign-subject">Email Subject</Label>
                  <Input
                    id="campaign-subject"
                    value={campaignSubject}
                    onChange={(e) => setCampaignSubject(e.target.value)}
                    placeholder="e.g., Exciting Investment Opportunity"
                    data-testid="input-campaign-subject"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="campaign-from-name">From Name</Label>
                  <Input
                    id="campaign-from-name"
                    value={campaignFromName}
                    onChange={(e) => setCampaignFromName(e.target.value)}
                    placeholder="e.g., Spartan Capital Management"
                    data-testid="input-campaign-from-name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="campaign-from-email">From Email</Label>
                  <Input
                    id="campaign-from-email"
                    value={campaignFromEmail}
                    onChange={(e) => setCampaignFromEmail(e.target.value)}
                    placeholder="e.g., dp@spartancapital.com.au"
                    data-testid="input-campaign-from-email"
                  />
                </div>
              </div>

              {/* Audience Selector */}
              <div className="space-y-2">
                <Label htmlFor="campaign-audience">Target Audience (Optional)</Label>
                <Select value={campaignAudienceId} onValueChange={setCampaignAudienceId}>
                  <SelectTrigger id="campaign-audience" data-testid="select-campaign-audience">
                    <SelectValue placeholder="All contacts (default)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All contacts (default)</SelectItem>
                    {audiences && audiences.map((audience: any) => (
                      <SelectItem key={audience.id} value={audience.id}>
                        {audience.name} ({audience.contactCount || 0} contacts)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose a specific audience or leave blank to send to all contacts
                </p>
              </div>

              {/* Save as Template Checkbox */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="save-as-template"
                  checked={campaignIsTemplate}
                  onCheckedChange={(checked) => setCampaignIsTemplate(checked as boolean)}
                  data-testid="checkbox-save-as-template"
                />
                <Label htmlFor="save-as-template" className="text-sm font-normal cursor-pointer">
                  Save as reusable template (won't appear in campaigns list, only in templates)
                </Label>
              </div>

              {/* Load from Saved Templates */}
              {campaigns && campaigns.filter(c => c.isTemplate).length > 0 && (
                <div className="space-y-2">
                  <Label>Load from Saved Template</Label>
                  <Select onValueChange={(value) => {
                    const template = campaigns.find(c => c.id === value);
                    if (template) {
                      setCampaignName(template.name + " (Copy)");
                      setCampaignSubject(template.subject);
                      setCampaignHtmlContent(template.htmlContent);
                      setCampaignFromName(template.fromName);
                      setCampaignFromEmail(template.fromEmail);
                      setCampaignIsTemplate(false);
                    }
                  }}>
                    <SelectTrigger data-testid="select-template">
                      <SelectValue placeholder="Select a template to clone..." />
                    </SelectTrigger>
                    <SelectContent>
                      {campaigns.filter(c => c.isTemplate).map((template) => (
                        <SelectItem key={template.id} value={template.id} data-testid={`template-${template.id}`}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Email Templates */}
              <div className="space-y-2">
                <Label>Starter Email Templates (Optional - Start from a Basic Template)</Label>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => loadTemplate('welcome')}
                    data-testid="button-template-welcome"
                  >
                    Welcome Email
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => loadTemplate('newsletter')}
                    data-testid="button-template-newsletter"
                  >
                    Newsletter
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={() => loadTemplate('promotional')}
                    data-testid="button-template-promotional"
                  >
                    Promotional
                  </Button>
                </div>
              </div>

              {/* Visual Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Email Content - Visual Editor</Label>
                  <Button 
                    type="button"
                    variant={showPreview ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowPreview(!showPreview)}
                    data-testid="button-toggle-preview"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    {showPreview ? 'Hide Preview' : 'Show Preview'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Type or paste content directly. You can paste images from clipboard (Ctrl+V or Cmd+V).
                </p>
                {!showPreview ? (
                  <RichTextEditor
                    value={campaignHtmlContent}
                    onChange={setCampaignHtmlContent}
                    placeholder="Start typing or paste your email content here. You can paste images directly!"
                  />
                ) : (
                  <div className="border border-border rounded-md p-4 min-h-[400px] bg-background overflow-auto" data-testid="campaign-preview">
                    <div dangerouslySetInnerHTML={{ __html: campaignHtmlContent }} />
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCampaignDialogOpen(false)} data-testid="button-cancel-campaign">
                Cancel
              </Button>
              <Button 
                onClick={handleSaveCampaign}
                disabled={!campaignName.trim() || !campaignSubject.trim() || !campaignHtmlContent.trim()}
                data-testid="button-save-campaign"
              >
                {editingCampaign ? 'Update Campaign' : 'Create Campaign'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Duplicates Detection Dialog */}
        <Dialog open={duplicatesDialogOpen} onOpenChange={setDuplicatesDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Duplicate Contacts Found</DialogTitle>
            </DialogHeader>
            {findDuplicatesMutation.data && (
              <div className="space-y-4">
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1">
                        Duplicates Detected
                      </h4>
                      <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-2">
                        Found <strong>{findDuplicatesMutation.data.summary.totalDuplicateEmails}</strong> email addresses with multiple contacts 
                        (<strong>{findDuplicatesMutation.data.summary.totalRecordsToDelete}</strong> duplicate records to remove).
                      </p>
                      
                      {/* Show first few duplicates */}
                      {findDuplicatesMutation.data.duplicates.length > 0 && (
                        <div className="mt-3 space-y-1 text-sm">
                          <p className="font-medium text-yellow-800 dark:text-yellow-200">Examples:</p>
                          {findDuplicatesMutation.data.duplicates.slice(0, 5).map((dup: any) => (
                            <div key={dup.email} className="flex items-center gap-2 text-yellow-700 dark:text-yellow-300">
                              <span className="font-mono">{dup.email}</span>
                              <Badge variant="secondary" className="text-xs">
                                {dup.count} copies
                              </Badge>
                            </div>
                          ))}
                          {findDuplicatesMutation.data.duplicates.length > 5 && (
                            <p className="text-yellow-600 dark:text-yellow-400 italic">
                              ...and {findDuplicatesMutation.data.duplicates.length - 5} more
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Cleanup Strategy</Label>
                  <Select value={duplicateStrategy} onValueChange={(value: any) => setDuplicateStrategy(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="keep-newest">Keep Newest (Delete Older)</SelectItem>
                      <SelectItem value="keep-oldest">Keep Oldest (Delete Newer)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {duplicateStrategy === 'keep-newest' 
                      ? 'For each duplicate email, keep the most recently created contact and delete all older ones.'
                      : 'For each duplicate email, keep the oldest contact and delete all newer ones.'}
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDuplicatesDialogOpen(false)}
                disabled={deleteDuplicatesMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => deleteDuplicatesMutation.mutate(duplicateStrategy)}
                disabled={deleteDuplicatesMutation.isPending}
                data-testid="button-confirm-delete-duplicates"
              >
                {deleteDuplicatesMutation.isPending && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                Delete {findDuplicatesMutation.data?.summary.totalRecordsToDelete || 0} Duplicates
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Invalid Emails Dialog */}
        <Dialog open={invalidEmailsDialogOpen} onOpenChange={setInvalidEmailsDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Invalid Email Addresses Found</DialogTitle>
            </DialogHeader>
            {findInvalidEmailsMutation.data && (
              <div className="space-y-4">
                <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-orange-800 dark:text-orange-200 mb-1">
                        Email Format Issues Detected
                      </h4>
                      <p className="text-sm text-orange-700 dark:text-orange-300 mb-2">
                        Found <strong>{findInvalidEmailsMutation.data.summary.totalInvalidEmails}</strong> contacts with email formatting errors.
                      </p>
                      
                      {/* Issue breakdown */}
                      <div className="mt-3 space-y-1 text-sm">
                        <p className="font-medium text-orange-800 dark:text-orange-200">Issues by Type:</p>
                        {Object.entries(findInvalidEmailsMutation.data.summary.issueBreakdown).map(([issue, count]: [string, any]) => (
                          <div key={issue} className="flex items-center gap-2 text-orange-700 dark:text-orange-300">
                            <Badge variant="secondary" className="text-xs">
                              {count}
                            </Badge>
                            <span>{issue}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* List of invalid emails */}
                <div className="space-y-2">
                  <Label className="text-base font-semibold">Invalid Email Contacts ({findInvalidEmailsMutation.data.invalidEmails.length})</Label>
                  <div className="border rounded-lg overflow-hidden">
                    <div className="max-h-96 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-muted sticky top-0">
                          <tr>
                            <th className="text-left p-2 font-medium">Name</th>
                            <th className="text-left p-2 font-medium">Email</th>
                            <th className="text-left p-2 font-medium">Issue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {findInvalidEmailsMutation.data.invalidEmails.map((item: any) => (
                            <tr key={item.id} className="hover:bg-muted/50">
                              <td className="p-2">
                                {item.firstName || item.lastName 
                                  ? `${item.firstName || ''} ${item.lastName || ''}`.trim()
                                  : <span className="text-muted-foreground italic">No name</span>
                                }
                              </td>
                              <td className="p-2">
                                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                  {item.email || <span className="text-muted-foreground italic">(empty)</span>}
                                </code>
                              </td>
                              <td className="p-2">
                                <Badge variant="destructive" className="text-xs">
                                  {item.issue}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    💡 Tip: Review and manually correct these email addresses in the contact list, or delete invalid contacts.
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setInvalidEmailsDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Resend Sync Configuration Dialog */}
        <Dialog open={resendSyncDialogOpen} onOpenChange={setResendSyncDialogOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>Sync Contacts to Resend</DialogTitle>
              <p className="text-sm text-muted-foreground mt-2">
                Configure which contacts to sync to your Resend audience for email campaigns.
              </p>
            </DialogHeader>
            
            <div className="space-y-6 py-4">
              {/* Database Stats */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-1">
                      Database Overview
                    </h4>
                    <div className="space-y-1 text-sm text-blue-700 dark:text-blue-300">
                      <p>Total Contacts: <strong>{resendMetrics?.database.totalContacts?.toLocaleString() || 0}</strong></p>
                      <p>Currently in Resend: <strong>{resendMetrics?.database.syncedContacts?.toLocaleString() || 0}</strong></p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Max Contacts */}
              <div className="space-y-2">
                <Label htmlFor="maxContacts" className="text-base font-semibold">
                  Maximum Contacts to Sync
                </Label>
                <input
                  id="maxContacts"
                  type="number"
                  value={resendSyncConfig.maxContacts}
                  onChange={(e) => setResendSyncConfig({ ...resendSyncConfig, maxContacts: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                  placeholder="e.g. 10000"
                  min="0"
                />
                <p className="text-xs text-muted-foreground">
                  Limit the number of contacts to sync (based on your Resend plan limit).
                </p>
              </div>

              {/* Filter Options */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Filter Options</Label>
                
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="onlyOptedIn"
                    checked={resendSyncConfig.onlyOptedIn}
                    onChange={(e) => setResendSyncConfig({ ...resendSyncConfig, onlyOptedIn: e.target.checked })}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <Label htmlFor="onlyOptedIn" className="cursor-pointer font-medium">
                      Only Opted-In Contacts
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Skip contacts who have unsubscribed from emails
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="skipBounced"
                    checked={resendSyncConfig.skipBounced}
                    onChange={(e) => setResendSyncConfig({ ...resendSyncConfig, skipBounced: e.target.checked })}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <Label htmlFor="skipBounced" className="cursor-pointer font-medium">
                      Skip Hard Bounces
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Don't sync contacts with hard-bounced email addresses
                    </p>
                  </div>
                </div>
              </div>

              {/* Estimated Time */}
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-1">
                      Estimated Sync Time
                    </h4>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      {resendSyncConfig.maxContacts > 0 
                        ? `~${Math.ceil(resendSyncConfig.maxContacts / 2 / 60)} minutes for ${resendSyncConfig.maxContacts.toLocaleString()} contacts`
                        : 'Configure max contacts to see estimate'
                      }
                    </p>
                    <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                      Rate limited to 2 contacts/second (Resend API limit)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setResendSyncDialogOpen(false)}
                disabled={syncResendMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => syncResendMutation.mutate(resendSyncConfig)}
                disabled={syncResendMutation.isPending || resendSyncConfig.maxContacts <= 0}
                data-testid="button-confirm-sync-resend"
              >
                {syncResendMutation.isPending && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                {syncResendMutation.isPending ? 'Syncing...' : `Sync ${resendSyncConfig.maxContacts.toLocaleString()} Contacts`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Enrich Contacts Dialog */}
        <Dialog open={enrichDialogOpen} onOpenChange={(open) => {
          setEnrichDialogOpen(open);
          if (open) {
            // Reset state when opening
            setEnrichSearchQuery("");
            setEnrichDialogPage(1);
            // Pre-select contacts with missing data from current page
            const incompleteContacts = contacts?.filter(c => !c.jobTitle || !c.company || !c.mobile).map(c => c.id) || [];
            setEnrichContactsToProcess(incompleteContacts);
          }
        }}>
          <DialogContent className="sm:max-w-[900px] max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Enrich Contacts with Surfe</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Auto-fill missing job titles, companies, LinkedIn profiles, and phone numbers
              </p>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search contacts..."
                  value={enrichSearchQuery}
                  onChange={(e) => {
                    setEnrichSearchQuery(e.target.value);
                    setEnrichDialogPage(1);
                  }}
                  className="flex-1"
                />
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => {
                    // Select ALL contacts from entire dataset
                    const allContactIds = contacts?.map(c => c.id) || [];
                    setEnrichContactsToProcess(allContactIds);
                    toast({
                      title: "Selected All Contacts",
                      description: `${allContactIds.length} contacts selected.`,
                    });
                  }}
                >
                  Select All Contacts
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    // Select ALL incomplete contacts from entire dataset
                    const incompleteContacts = contacts?.filter(c => !c.jobTitle || !c.company || !c.mobile).map(c => c.id) || [];
                    setEnrichContactsToProcess(incompleteContacts);
                    toast({
                      title: "Selected All Incomplete",
                      description: `${incompleteContacts.length} contacts with missing data selected.`,
                    });
                  }}
                >
                  Select Incomplete
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEnrichContactsToProcess([])}
                >
                  Clear All
                </Button>
              </div>

              <div className="border rounded-lg overflow-hidden">
                <div className="max-h-[400px] overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted sticky top-0 z-10">
                      <tr>
                        <th className="p-2 text-left w-12">
                          <input
                            type="checkbox"
                            checked={filteredContacts.slice((enrichDialogPage - 1) * enrichDialogPageSize, enrichDialogPage * enrichDialogPageSize).every(c => enrichContactsToProcess.includes(c.id))}
                            onChange={(e) => {
                              const pageContacts = filteredContacts.slice((enrichDialogPage - 1) * enrichDialogPageSize, enrichDialogPage * enrichDialogPageSize);
                              if (e.target.checked) {
                                const pageIds = pageContacts.map(c => c.id);
                                const newSelected = Array.from(new Set([...enrichContactsToProcess, ...pageIds]));
                                setEnrichContactsToProcess(newSelected);
                              } else {
                                const pageIdsSet = new Set(pageContacts.map(c => c.id));
                                setEnrichContactsToProcess(enrichContactsToProcess.filter(id => !pageIdsSet.has(id)));
                              }
                            }}
                            className="h-4 w-4"
                          />
                        </th>
                        <th className="p-2 text-left font-medium">Name</th>
                        <th className="p-2 text-left font-medium">Email</th>
                        <th className="p-2 text-left font-medium">Missing Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredContacts
                        .slice((enrichDialogPage - 1) * enrichDialogPageSize, enrichDialogPage * enrichDialogPageSize)
                        .map((contact) => {
                        const missingFields = [];
                        if (!contact.jobTitle) missingFields.push('Job Title');
                        if (!contact.company) missingFields.push('Company');
                        if (!contact.mobile) missingFields.push('Mobile');
                        if (!contact.linkedInUrl) missingFields.push('LinkedIn');
                        
                        return (
                          <tr key={contact.id} className="hover:bg-muted/50">
                            <td className="p-2">
                              <input
                                type="checkbox"
                                checked={enrichContactsToProcess.includes(contact.id)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setEnrichContactsToProcess([...enrichContactsToProcess, contact.id]);
                                  } else {
                                    setEnrichContactsToProcess(enrichContactsToProcess.filter(id => id !== contact.id));
                                  }
                                }}
                                className="h-4 w-4"
                              />
                            </td>
                            <td className="p-2">
                              {contact.firstName || contact.lastName
                                ? `${contact.firstName || ''} ${contact.lastName || ''}`.trim()
                                : <span className="text-muted-foreground italic">No name</span>
                              }
                            </td>
                            <td className="p-2">
                              <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                {contact.email}
                              </code>
                            </td>
                            <td className="p-2">
                              {missingFields.length > 0 ? (
                                <div className="flex gap-1 flex-wrap">
                                  {missingFields.map((field) => (
                                    <Badge key={field} variant="secondary" className="text-xs">
                                      {field}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 text-xs">✓ Complete</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {enrichContactsToProcess.length} selected
                  </span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-sm text-muted-foreground">
                    Page {enrichDialogPage} of {Math.ceil(filteredContacts.length / enrichDialogPageSize)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEnrichDialogPage(Math.max(1, enrichDialogPage - 1))}
                    disabled={enrichDialogPage === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEnrichDialogPage(Math.min(Math.ceil(filteredContacts.length / enrichDialogPageSize), enrichDialogPage + 1))}
                    disabled={enrichDialogPage >= Math.ceil(filteredContacts.length / enrichDialogPageSize)}
                  >
                    Next
                  </Button>
                </div>
              </div>

              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded text-sm">
                <p className="text-blue-800 dark:text-blue-200">
                  <strong>Note:</strong> This process may take a few minutes. Surfe API has rate limits (10 requests/second).
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEnrichDialogOpen(false)}
                disabled={enrichContactsMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (enrichContactsToProcess.length === 0) {
                    toast({
                      title: "No Contacts Selected",
                      description: "Please select at least one contact to enrich.",
                      variant: "destructive",
                    });
                    return;
                  }
                  
                  enrichContactsMutation.mutate(enrichContactsToProcess);
                }}
                disabled={enrichContactsMutation.isPending}
                data-testid="button-confirm-enrich"
              >
                {enrichContactsMutation.isPending && <RefreshCw className="h-4 w-4 mr-2 animate-spin" />}
                Enrich {enrichContactsToProcess.length} Contact{enrichContactsToProcess.length !== 1 ? 's' : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Contact Dialog */}
        <Dialog open={contactDialogOpen} onOpenChange={setContactDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add New Contact</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contact-email">Email *</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={newContactEmail}
                  onChange={(e) => setNewContactEmail(e.target.value)}
                  placeholder="contact@example.com"
                  data-testid="input-contact-email"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact-first-name">First Name</Label>
                  <Input
                    id="contact-first-name"
                    value={newContactFirstName}
                    onChange={(e) => setNewContactFirstName(e.target.value)}
                    placeholder="John"
                    data-testid="input-contact-first-name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-last-name">Last Name</Label>
                  <Input
                    id="contact-last-name"
                    value={newContactLastName}
                    onChange={(e) => setNewContactLastName(e.target.value)}
                    placeholder="Doe"
                    data-testid="input-contact-last-name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-mobile">Mobile</Label>
                <Input
                  id="contact-mobile"
                  type="tel"
                  value={newContactMobile}
                  onChange={(e) => setNewContactMobile(e.target.value)}
                  placeholder="+61 400 000 000"
                  data-testid="input-contact-mobile"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-company">Company</Label>
                <Input
                  id="contact-company"
                  value={newContactCompany}
                  onChange={(e) => setNewContactCompany(e.target.value)}
                  placeholder="Company Name"
                  data-testid="input-contact-company"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact-address">Address</Label>
                <Input
                  id="contact-address"
                  value={newContactAddress}
                  onChange={(e) => setNewContactAddress(e.target.value)}
                  placeholder="123 Main St, Sydney NSW 2000"
                  data-testid="input-contact-address"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setContactDialogOpen(false)} data-testid="button-cancel-contact">
                Cancel
              </Button>
              <Button onClick={handleCreateContact} data-testid="button-create-contact">
                Add Contact
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Sender Address Dialog */}
        <Dialog open={senderDialogOpen} onOpenChange={setSenderDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Sender Address</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 space-y-2">
                <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-100">Domain Verification Required (DNS Setup)</h4>
                <p className="text-xs text-blue-800 dark:text-blue-200">
                  Before sending from a new domain, you must verify it in your <strong>Resend dashboard</strong> by adding DNS records for SPF, DKIM, and DMARC authentication.
                </p>
                <div className="mt-2 space-y-1 text-xs text-blue-700 dark:text-blue-300">
                  <p><strong>Steps to verify a domain:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Log into <a href="https://resend.com/dashboard" target="_blank" rel="noopener noreferrer" className="underline font-medium">Resend Dashboard</a></li>
                    <li>Navigate to <strong>Domains</strong> → <strong>Add Domain</strong></li>
                    <li>Enter your domain (e.g., spartancapital.com.au)</li>
                    <li>Copy the provided <strong>SPF</strong>, <strong>DKIM</strong>, and <strong>MX</strong> DNS records</li>
                    <li>Add these records to your DNS provider (Cloudflare, Vercel, etc.)</li>
                    <li>Return to Resend and click <strong>Verify DNS Records</strong></li>
                    <li>Wait for verification (usually 5-30 minutes)</li>
                  </ol>
                </div>
                <p className="text-xs text-blue-800 dark:text-blue-200 mt-2">
                  <strong>Note:</strong> Resend automatically configures SPF and DKIM. Add DMARC separately for better email deliverability.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sender-name">Sender Name *</Label>
                <Input
                  id="sender-name"
                  value={newSenderName}
                  onChange={(e) => setNewSenderName(e.target.value)}
                  placeholder="Spartan Capital Management"
                  data-testid="input-sender-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="sender-email">Email Address *</Label>
                <Input
                  id="sender-email"
                  type="email"
                  value={newSenderEmail}
                  onChange={(e) => setNewSenderEmail(e.target.value)}
                  placeholder="noreply@spartancapital.com.au"
                  data-testid="input-sender-email"
                />
                <p className="text-xs text-muted-foreground">
                  Domain: <strong>{newSenderEmail.includes('@') ? newSenderEmail.split('@')[1] : '(enter email to see domain)'}</strong> - Must be verified in Resend
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSenderDialogOpen(false)} data-testid="button-cancel-sender">
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  console.log("[Sender Address] Button clicked", { 
                    name: newSenderName, 
                    email: newSenderEmail,
                    nameValid: !!newSenderName.trim(),
                    emailValid: !!newSenderEmail.trim()
                  });
                  
                  if (newSenderName.trim() && newSenderEmail.trim()) {
                    const senderData = {
                      name: newSenderName,
                      email: newSenderEmail,
                      domain: newSenderEmail.split('@')[1],
                      isDefault: false,
                      isVerified: false,
                    };
                    console.log("[Sender Address] Submitting mutation with data:", senderData);
                    createSenderMutation.mutate(senderData);
                  } else {
                    console.log("[Sender Address] Validation failed - fields are empty");
                  }
                }}
                disabled={!newSenderName.trim() || !newSenderEmail.trim() || createSenderMutation.isPending}
                data-testid="button-create-sender"
              >
                {createSenderMutation.isPending ? "Adding..." : "Add Sender"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Contact List Dialog */}
        <Dialog open={listDialogOpen} onOpenChange={setListDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Contact List</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="list-name">List Name *</Label>
                <Input
                  id="list-name"
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="Gmail Users"
                  data-testid="input-list-name"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="list-description">Description</Label>
                <Textarea
                  id="list-description"
                  value={newListDescription}
                  onChange={(e) => setNewListDescription(e.target.value)}
                  placeholder="All contacts with Gmail addresses"
                  data-testid="input-list-description"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setListDialogOpen(false)} data-testid="button-cancel-list">
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  if (newListName.trim()) {
                    createListMutation.mutate({
                      name: newListName,
                      description: newListDescription,
                    });
                  }
                }}
                disabled={!newListName.trim()}
                data-testid="button-create-list-submit"
              >
                Create List
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Contacts Dialog */}
        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Import Contacts</DialogTitle>
            </DialogHeader>
            
            {/* Tabs */}
            <div className="flex gap-2 border-b">
              <Button
                variant={importTab === 'excel' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setImportTab('excel')}
                className="rounded-b-none"
              >
                Excel/CSV
              </Button>
              <Button
                variant={importTab === 'surfe' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setImportTab('surfe')}
                className="rounded-b-none"
              >
                Surfe Export
              </Button>
            </div>

            <>
            {/* Excel/CSV Tab */}
            {importTab === 'excel' && (
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Supported formats:</strong> .xlsx, .xls, .csv
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-2">
                  <strong>Required column:</strong> Email (must be present in your file)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="import-file">Select File</Label>
                <Input
                  id="import-file"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  data-testid="input-import-file"
                />
              </div>

              {importPreview.length > 0 && (
                <>
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold">Column Mapping</h4>
                    <p className="text-xs text-muted-foreground">
                      Map your Excel columns to contact fields (Email is required)
                    </p>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="map-email">Email Column *</Label>
                        <Select 
                          value={importMapping.email} 
                          onValueChange={(value) => setImportMapping({ ...importMapping, email: value })}
                        >
                          <SelectTrigger id="map-email">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.keys(importPreview[0] || {}).map((col) => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="map-first-name">First Name Column</Label>
                        <Select 
                          value={importMapping.firstName} 
                          onValueChange={(value) => setImportMapping({ ...importMapping, firstName: value })}
                        >
                          <SelectTrigger id="map-first-name">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {Object.keys(importPreview[0] || {}).map((col) => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="map-last-name">Last Name Column</Label>
                        <Select 
                          value={importMapping.lastName} 
                          onValueChange={(value) => setImportMapping({ ...importMapping, lastName: value })}
                        >
                          <SelectTrigger id="map-last-name">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {Object.keys(importPreview[0] || {}).map((col) => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="map-phone">Phone Column</Label>
                        <Select 
                          value={importMapping.phone} 
                          onValueChange={(value) => setImportMapping({ ...importMapping, phone: value })}
                        >
                          <SelectTrigger id="map-phone">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {Object.keys(importPreview[0] || {}).map((col) => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="map-mobile">Mobile Column</Label>
                        <Select 
                          value={importMapping.mobile} 
                          onValueChange={(value) => setImportMapping({ ...importMapping, mobile: value })}
                        >
                          <SelectTrigger id="map-mobile">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {Object.keys(importPreview[0] || {}).map((col) => (
                              <SelectItem key={col} value={col}>{col}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold">Preview (First 5 rows)</h4>
                    <div className="border rounded-md p-3 bg-muted max-h-[200px] overflow-auto">
                      <pre className="text-xs">
                        {JSON.stringify(importPreview, null, 2)}
                      </pre>
                    </div>
                  </div>
                </>
              )}
            </div>
            )}

            {/* Surfe Tab */}
            {importTab === 'surfe' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 space-y-3">
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                  📋 How to export from Surfe:
                </p>
                <ol className="text-sm text-emerald-800 dark:text-emerald-200 space-y-2 list-decimal list-inside">
                  <li>Log into <a href="https://app.surfe.com" target="_blank" rel="noopener noreferrer" className="underline">app.surfe.com</a></li>
                  <li>Navigate to your saved contacts</li>
                  <li>Export as CSV</li>
                  <li>Copy all CSV content below (including headers)</li>
                </ol>
              </div>

              <div className="space-y-2">
                <Label htmlFor="surfe-csv-data">Paste Surfe CSV Export</Label>
                <Textarea
                  id="surfe-csv-data"
                  placeholder="email,firstName,lastName,mobile,phone,jobTitle,companyName,linkedinUrl&#10;john@example.com,John,Doe,+61400000000,,CEO,Example Corp,https://linkedin.com/in/johndoe"
                  value={surfeImportData}
                  onChange={(e) => setSurfeImportData(e.target.value)}
                  rows={12}
                  className="font-mono text-xs"
                  data-testid="textarea-surfe-import"
                />
                <p className="text-xs text-muted-foreground">
                  Required: CSV must include header row with at least "email" column
                </p>
              </div>

              {surfeImportData && (
                <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    ✓ Ready to import {surfeImportData.split('\n').length - 1} contacts
                  </p>
                </div>
              )}
            </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setImportDialogOpen(false);
                setSurfeImportData('');
                setImportFile(null);
                setImportPreview([]);
              }} data-testid="button-cancel-import">
                Cancel
              </Button>
              
              {importTab === 'excel' ? (
                <Button 
                  onClick={handleImportContacts}
                  disabled={!importFile || !importMapping.email || importContactsMutation.isPending}
                  data-testid="button-import-submit"
                >
                  {importContactsMutation.isPending ? "Importing..." : "Import Contacts"}
                </Button>
              ) : (
                <Button 
                  onClick={() => surfeImportMutation.mutate(surfeImportData)}
                  disabled={!surfeImportData.trim() || surfeImportMutation.isPending}
                  data-testid="button-import-surfe"
                >
                  {surfeImportMutation.isPending ? "Importing..." : "Import from Surfe"}
                </Button>
              )}
            </DialogFooter>
            </>
          </DialogContent>
        </Dialog>

        {/* Advanced Filters Dialog */}
        <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Advanced Filters</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Marketing Opt-In</Label>
                <Select value={advancedFilters.marketingOptIn} onValueChange={(value) => setAdvancedFilters({...advancedFilters, marketingOptIn: value})}>
                  <SelectTrigger data-testid="select-filter-marketing-opt-in">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unsubscribed</Label>
                <Select value={advancedFilters.unsubscribed} onValueChange={(value) => setAdvancedFilters({...advancedFilters, unsubscribed: value})}>
                  <SelectTrigger data-testid="select-filter-unsubscribed">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="yes">Unsubscribed</SelectItem>
                    <SelectItem value="no">Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Bounce Status</Label>
                <Select value={advancedFilters.bounceStatus} onValueChange={(value) => setAdvancedFilters({...advancedFilters, bounceStatus: value})}>
                  <SelectTrigger data-testid="select-filter-bounce-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="none">No Bounces</SelectItem>
                    <SelectItem value="soft">Soft Bounce</SelectItem>
                    <SelectItem value="hard">Hard Bounce</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Delivery Status</Label>
                <Select value={advancedFilters.deliveryStatus} onValueChange={(value) => setAdvancedFilters({...advancedFilters, deliveryStatus: value})}>
                  <SelectTrigger data-testid="select-filter-delivery-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="bounced">Bounced</SelectItem>
                    <SelectItem value="complained">Complained</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Has Email Bounces</Label>
                <Select value={advancedFilters.hasBounces} onValueChange={(value) => setAdvancedFilters({...advancedFilters, hasBounces: value})}>
                  <SelectTrigger data-testid="select-filter-has-bounces">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="yes">Has Bounces</SelectItem>
                    <SelectItem value="no">No Bounces</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="bg-muted p-3 rounded-md">
                <p className="text-sm">
                  <strong>{filteredContacts.length}</strong> contacts match these filters
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setFilterDialogOpen(false)} data-testid="button-close-filters">
                Close
              </Button>
              <Button onClick={() => {
                setAdvancedFilters({
                  marketingOptIn: 'all',
                  unsubscribed: 'all',
                  bounceStatus: 'all',
                  deliveryStatus: 'all',
                  hasBounces: 'all',
                });
                toast({ title: "Filters Cleared" });
              }} variant="outline" data-testid="button-clear-filters">
                Clear All
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Send Campaign Dialog */}
        <Dialog open={sendCampaignDialogOpen} onOpenChange={setSendCampaignDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Send Campaign: {selectedCampaign?.name}</DialogTitle>
              <p className="text-sm text-muted-foreground mt-2">
                This campaign will be sent via Resend Broadcasts to all contacts in your audience.
              </p>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 p-4 rounded-md">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-100 mb-1">
                      Powered by Resend Broadcasts
                    </h4>
                    <p className="text-xs text-blue-800 dark:text-blue-200">
                      Your campaign will be sent to all synced contacts in your Resend audience: <strong>"Spartan Capital Management - Investors"</strong>
                    </p>
                    <p className="text-xs text-blue-700 dark:text-blue-300 mt-2">
                      Resend will automatically track opens, clicks, bounces, and complaints for this campaign.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-muted p-3 rounded-md">
                <p className="text-sm">
                  <strong>Estimated Recipients:</strong> All contacts synced to Resend (opted-in, non-bounced)
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSendCampaignDialogOpen(false)} data-testid="button-cancel-send">
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmSendCampaign}
                disabled={!selectedCampaign || sendCampaignMutation.isPending}
                data-testid="button-confirm-send"
              >
                {sendCampaignMutation.isPending ? 'Sending via Resend...' : 'Send Campaign'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Import Campaign Dialog for Social Media */}
        <Dialog open={importCampaignDialogOpen} onOpenChange={setImportCampaignDialogOpen}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Import Content from Email Campaign</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Select an email campaign to import its content into your social media post
              </p>
              
              {campaigns && campaigns.length > 0 ? (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {campaigns.map((campaign) => (
                    <div
                      key={campaign.id}
                      className="p-3 border rounded-md hover-elevate cursor-pointer"
                      onClick={() => {
                        // Extract plain text from HTML content
                        const plainText = campaign.textContent || campaign.htmlContent?.replace(/<[^>]*>/g, '') || '';
                        setSocialContent(plainText.substring(0, 280)); // Limit to Twitter's max length
                        setImportCampaignDialogOpen(false);
                        toast({
                          title: "Content Imported",
                          description: `Content from "${campaign.name}" has been imported.`,
                        });
                      }}
                      data-testid={`import-campaign-${campaign.id}`}
                    >
                      <div className="font-medium">{campaign.name}</div>
                      <div className="text-sm text-muted-foreground mt-1">{campaign.subject}</div>
                      {campaign.textContent && (
                        <div className="text-xs text-muted-foreground mt-2 line-clamp-2">
                          {campaign.textContent.substring(0, 200)}...
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No email campaigns found. Create a campaign first.</p>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setImportCampaignDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Audiences Management Dialog */}
        <Dialog open={audiencesDialogOpen} onOpenChange={setAudiencesDialogOpen}>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle>Manage Audiences</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Organize your contacts into targeted audiences for email campaigns
              </p>
            </DialogHeader>
            <div className="space-y-4">
              {/* Create New Audience */}
              <div className="flex gap-2">
                <Input
                  placeholder="Enter audience name (e.g., VIP Investors, Monthly Newsletter)"
                  value={newAudienceName}
                  onChange={(e) => setNewAudienceName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newAudienceName.trim()) {
                      createAudienceMutation.mutate(newAudienceName.trim());
                    }
                  }}
                  data-testid="input-audience-name"
                />
                <Button 
                  onClick={() => newAudienceName.trim() && createAudienceMutation.mutate(newAudienceName.trim())}
                  disabled={!newAudienceName.trim() || createAudienceMutation.isPending}
                  data-testid="button-create-audience"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create
                </Button>
              </div>

              {/* Audiences List */}
              <div className="space-y-2">
                {audiencesLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Loading audiences...</p>
                  </div>
                ) : audiences && audiences.length > 0 ? (
                  audiences.map((audience: any) => (
                    <Card key={audience.id} className="hover-elevate">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium">{audience.name}</h4>
                            <p className="text-sm text-muted-foreground">
                              {audience.contactCount || 0} contacts
                              {audience.resendAudienceId && (
                                <Badge variant="secondary" className="ml-2 text-xs">
                                  Synced to Resend
                                </Badge>
                              )}
                            </p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => {
                              if (confirm(`Delete audience "${audience.name}"? This won't delete contacts.`)) {
                                deleteAudienceMutation.mutate(audience.id);
                              }
                            }}
                            disabled={deleteAudienceMutation.isPending}
                            data-testid={`button-delete-audience-${audience.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No audiences created yet</p>
                    <p className="text-sm mt-1">Create your first audience to organize contacts</p>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAudiencesDialogOpen(false)} data-testid="button-close-audiences">
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assign to Audience Dialog */}
        <Dialog open={assignAudienceDialogOpen} onOpenChange={setAssignAudienceDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Assign to Audience</DialogTitle>
              <p className="text-sm text-muted-foreground">
                Assign {selectedContactIds.length} selected contact(s) to an audience
              </p>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Select Audience</Label>
                <Select value={selectedAudienceForAssignment} onValueChange={setSelectedAudienceForAssignment}>
                  <SelectTrigger data-testid="select-audience">
                    <SelectValue placeholder="Choose an audience" />
                  </SelectTrigger>
                  <SelectContent>
                    {audiences && audiences.length > 0 ? (
                      audiences.map((audience: any) => (
                        <SelectItem key={audience.id} value={audience.id}>
                          {audience.name} ({audience.contactCount || 0} contacts)
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>
                        No audiences available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAssignAudienceDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => {
                  if (selectedAudienceForAssignment && selectedContactIds.length > 0) {
                    assignContactsToAudienceMutation.mutate({
                      audienceId: selectedAudienceForAssignment,
                      contactIds: selectedContactIds,
                    });
                  }
                }}
                disabled={!selectedAudienceForAssignment || selectedContactIds.length === 0 || assignContactsToAudienceMutation.isPending}
                data-testid="button-assign-contacts"
              >
                {assignContactsToAudienceMutation.isPending ? 'Assigning...' : 'Assign Contacts'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

type PitchDeckRequest = {
  id: string;
  name: string;
  email: string;
  company?: string | null;
  message?: string | null;
  status: string;
  accessToken?: string | null;
  emailSent?: boolean | null;
  requestedAt: string;
  reviewedAt?: string | null;
  tokenExpiresAt?: string | null;
};

type ViewSummary = { viewCount: number; lastViewedAt: string | null; maxSlideReached: number };

type SlideBreakdownRow = { slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number };


const SLIDE_NAMES: Record<number, string> = {
  0: "Title",
  1: "Opportunity",
  2: "Market",
  3: "Business Model",
  4: "POC Site",
  5: "Financials",
  6: "Rollout",
  7: "Investment Terms",
  8: "Team",
  9: "Call to Action",
};

function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function PitchDeckTab({ session }: { session: { isAdmin: boolean } | undefined }) {
  const { toast } = useToast();
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);
  const [breakdownRequestId, setBreakdownRequestId] = useState<string | null>(null);
  const [breakdownInvestorName, setBreakdownInvestorName] = useState<string>("");
  const [approvalDialog, setApprovalDialog] = useState<{
    open: boolean;
    requestId: string;
    name: string;
    email: string;
    accessUrl: string;
    emailSent: boolean;
    linkCopied: boolean;
  }>({ open: false, requestId: "", name: "", email: "", accessUrl: "", emailSent: true, linkCopied: false });

  const { data: requests, isLoading, refetch } = useQuery<PitchDeckRequest[]>({
    queryKey: ["/api/pitch-deck/requests"],
    enabled: !!session?.isAdmin,
    refetchInterval: 30000,
  });


  const approvedIds = requests?.filter(r => r.status === "approved").map(r => r.id) ?? [];

  const viewSummaries = useQuery<Record<string, ViewSummary>>({
    queryKey: ["/api/pitch-deck/view-summaries", approvedIds],
    enabled: !!session?.isAdmin && approvedIds.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        approvedIds.map(async (id) => {
          const res = await fetch(`/api/pitch-deck/views/${id}`, { credentials: "include" });
          const data = (await res.json()) as ViewSummary;
          return [id, data] as const;
        })
      );
      return Object.fromEntries(results);
    },
  });

  const slideBreakdown = useQuery<SlideBreakdownRow[]>({
    queryKey: ["/api/pitch-deck/breakdown", breakdownRequestId],
    enabled: !!breakdownRequestId,
    queryFn: async () => {
      const res = await fetch(`/api/pitch-deck/views/${breakdownRequestId}/breakdown`, { credentials: "include" });
      return res.json() as Promise<SlideBreakdownRow[]>;
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/pitch-deck/approve/${id}`, {
        method: "POST",
        credentials: "include",
      });
      const body = await res.json() as { success?: boolean; token: string; emailSent: boolean; name?: string; email?: string; alreadyApproved?: boolean; error?: string };
      if (res.status === 409 && body.alreadyApproved) {
        return body;
      }
      if (!res.ok) {
        throw new Error(body.error ?? `${res.status}`);
      }
      return body;
    },
    onSuccess: (data, id) => {
      const cachedRequest = requests?.find(r => r.id === id);
      const accessUrl = `${window.location.origin}/pitch-deck?token=${data.token}`;
      setApprovalDialog({
        open: true,
        requestId: id,
        name: data.name ?? cachedRequest?.name ?? "",
        email: data.email ?? cachedRequest?.email ?? "",
        accessUrl,
        emailSent: data.emailSent,
        linkCopied: false,
      });
      refetch();
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message || "Failed to approve request.", variant: "destructive" }),
  });

  const denyMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pitch-deck/deny/${id}`);
      return res.json() as Promise<{ success: boolean }>;
    },
    onSuccess: () => {
      toast({ title: "Request denied" });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to deny request.", variant: "destructive" }),
  });

  const resendMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pitch-deck/resend/${id}`);
      return res.json() as Promise<{ success: boolean; emailSent: boolean }>;
    },
    onSuccess: (data, id) => {
      const request = requests?.find(r => r.id === id);
      const accessUrl = `${window.location.origin}/pitch-deck?token=${request?.accessToken ?? ""}`;
      setApprovalDialog({
        open: true,
        requestId: id,
        name: request?.name ?? "",
        email: request?.email ?? "",
        accessUrl,
        emailSent: data.emailSent,
        linkCopied: false,
      });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to resend email.", variant: "destructive" }),
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pitch-deck/revoke/${id}`);
      return res.json() as Promise<{ success: boolean }>;
    },
    onSuccess: () => {
      toast({ title: "Access revoked", description: "The investor's link has been invalidated." });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to revoke access.", variant: "destructive" }),
  });

  const extendMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/pitch-deck/extend/${id}`);
      return res.json() as Promise<{ success: boolean; token: string; emailSent: boolean }>;
    },
    onSuccess: (data, id) => {
      const request = requests?.find(r => r.id === id);
      const accessUrl = `${window.location.origin}/pitch-deck?token=${data.token}`;
      setApprovalDialog({
        open: true,
        requestId: id,
        name: request?.name ?? "",
        email: request?.email ?? "",
        accessUrl,
        emailSent: data.emailSent,
        linkCopied: false,
      });
      refetch();
    },
    onError: () => toast({ title: "Error", description: "Failed to extend access.", variant: "destructive" }),
  });

  const copyToken = async (req: PitchDeckRequest) => {
    if (!req.accessToken) return;
    const url = `${window.location.origin}/pitch-deck?token=${req.accessToken}`;
    await navigator.clipboard.writeText(url);
    setCopiedTokenId(req.id);
    setTimeout(() => setCopiedTokenId(null), 2000);
  };

  const pending = requests?.filter((r) => r.status === "pending") ?? [];
  const reviewed = requests?.filter((r) => r.status !== "pending") ?? [];

  const statusBadge = (status: string) => {
    if (status === "approved") return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Approved</Badge>;
    if (status === "denied") return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Denied</Badge>;
    if (status === "revoked") return <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">Revoked</Badge>;
    return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">Pending</Badge>;
  };

  const emailStatusBadge = (req: PitchDeckRequest) => {
    if (req.status !== "approved") return null;
    if (req.emailSent === true) return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs"><Mail className="w-3 h-3 mr-1" />Sent</Badge>;
    if (req.emailSent === false) return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs"><AlertCircle className="w-3 h-3 mr-1" />Failed</Badge>;
    return <Badge className="bg-zinc-500/20 text-zinc-400 border-zinc-500/30 text-xs">Unknown</Badge>;
  };

  if (isLoading) {
    return <div className="text-center py-12 text-muted-foreground">Loading pitch deck requests…</div>;
  }

  return (
    <div className="space-y-6">
      <Dialog open={!!breakdownRequestId} onOpenChange={(open) => { if (!open) setBreakdownRequestId(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-400" />
              Slide Breakdown — {breakdownInvestorName}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {slideBreakdown.isLoading ? (
              <p className="text-sm text-muted-foreground text-center py-6">Loading breakdown…</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Slide</TableHead>
                    <TableHead className="text-right">Views</TableHead>
                    <TableHead className="text-right">Total time</TableHead>
                    <TableHead className="text-right">Avg time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(slideBreakdown.data ?? []).map((row) => {
                    const skipped = row.viewCount === 0;
                    return (
                      <TableRow key={row.slideIndex} className={skipped ? "opacity-40" : ""}>
                        <TableCell className="text-muted-foreground text-sm">{row.slideIndex + 1}</TableCell>
                        <TableCell className="font-medium">
                          {SLIDE_NAMES[row.slideIndex] ?? `Slide ${row.slideIndex + 1}`}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="flex items-center justify-end gap-1">
                            <Eye className={`w-3 h-3 ${skipped ? "text-muted-foreground" : "text-emerald-400"}`} />
                            <span className={`font-semibold text-sm ${skipped ? "text-muted-foreground" : "text-emerald-400"}`}>
                              {row.viewCount}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="flex items-center justify-end gap-1 text-sm">
                            <Clock className="w-3 h-3 text-muted-foreground" />
                            {skipped ? "—" : formatSeconds(row.totalTimeSeconds)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">
                          {skipped ? "—" : `${formatSeconds(row.avgTimeSeconds)} / view`}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            <Button
              variant="outline"
              className="gap-2"
              disabled={!slideBreakdown.data || slideBreakdown.data.length === 0}
              onClick={() => {
                const rows = slideBreakdown.data ?? [];
                const headers = ["Investor Name", "Slide #", "Slide Name", "View Count", "Total Time (s)", "Avg Time (s)"];
                const lines = rows.map((row) => {
                  const slideName = SLIDE_NAMES[row.slideIndex] ?? `Slide ${row.slideIndex + 1}`;
                  return [
                    `"${breakdownInvestorName.replace(/"/g, '""')}"`,
                    row.slideIndex + 1,
                    `"${slideName.replace(/"/g, '""')}"`,
                    row.viewCount,
                    row.totalTimeSeconds,
                    row.avgTimeSeconds,
                  ].join(",");
                });
                const csv = [headers.join(","), ...lines].join("\n");
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `slide-engagement-${breakdownInvestorName.replace(/\s+/g, "-").toLowerCase()}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => setBreakdownRequestId(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={approvalDialog.open}
        onOpenChange={(open) => {
          if (!open && !approvalDialog.emailSent && !approvalDialog.linkCopied) return;
          setApprovalDialog(prev => ({ ...prev, open }));
        }}
      >
        <DialogContent
          className="max-w-md"
          onEscapeKeyDown={(e) => { if (!approvalDialog.emailSent && !approvalDialog.linkCopied) e.preventDefault(); }}
          onInteractOutside={(e) => { if (!approvalDialog.emailSent && !approvalDialog.linkCopied) e.preventDefault(); }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {approvalDialog.emailSent ? (
                <><Check className="w-5 h-5 text-green-400" />Access Granted</>
              ) : (
                <><AlertCircle className="w-5 h-5 text-amber-400" />Access Granted — Email Failed</>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {approvalDialog.name && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{approvalDialog.name}</span>
                {approvalDialog.email && <> ({approvalDialog.email})</>} has been approved.
              </p>
            )}
            {!approvalDialog.emailSent && (
              <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                The access email could not be sent. Share the link below via another channel.
              </div>
            )}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Investor Access Link</p>
              <div className="flex items-center gap-2 rounded-md border bg-muted/50 px-3 py-2">
                <span className="flex-1 text-xs font-mono break-all select-all">{approvalDialog.accessUrl}</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 shrink-0"
                  onClick={async () => {
                    await navigator.clipboard.writeText(approvalDialog.accessUrl);
                    setApprovalDialog(prev => ({ ...prev, linkCopied: true }));
                  }}
                >
                  {approvalDialog.linkCopied ? (
                    <><Check className="w-3 h-3 text-green-400 mr-1" />Copied</>
                  ) : (
                    <><Copy className="w-3 h-3 mr-1" />Copy</>
                  )}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between sm:items-end">
            <a
              href={`/api/pitch-deck/deck/${approvalDialog.requestId}`}
              download={`VTNAM-Deck-${approvalDialog.name?.replace(/\s+/g, "-") || "Investor"}.pdf`}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-600 bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Download PDF with Link
            </a>
            <div className="flex flex-col items-end gap-1">
              {!approvalDialog.emailSent && !approvalDialog.linkCopied && (
                <p className="text-xs text-amber-400">Copy the link above before closing</p>
              )}
              <Button
                variant="outline"
                disabled={!approvalDialog.emailSent && !approvalDialog.linkCopied}
                onClick={() => setApprovalDialog(prev => ({ ...prev, open: false }))}
              >
                {!approvalDialog.emailSent && !approvalDialog.linkCopied ? "Copy link to close" : "Close"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Pitch Deck Access Requests</h2>
          <p className="text-muted-foreground text-sm mt-1">
            Review and approve investor requests for the full slide deck.
          </p>
        </div>
        <div className="flex gap-3">
          <Card className="px-4 py-2 text-center">
            <p className="text-2xl font-black text-amber-500">{pending.length}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </Card>
          <Card className="px-4 py-2 text-center">
            <p className="text-2xl font-black text-green-500">{requests?.filter(r => r.status === "approved").length ?? 0}</p>
            <p className="text-xs text-muted-foreground">Approved</p>
          </Card>
        </div>
      </div>

      {pending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Review ({pending.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((req) => (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium">{req.name}</TableCell>
                    <TableCell>{req.email}</TableCell>
                    <TableCell className="text-muted-foreground">{req.company || "—"}</TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate">{req.message || "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(req.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => approveMutation.mutate(req.id)}
                          disabled={approveMutation.isPending}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                          onClick={() => denyMutation.mutate(req.id)}
                          disabled={denyMutation.isPending}
                        >
                          Deny
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {pending.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <p className="text-4xl mb-3">✅</p>
            <p className="font-medium">No pending requests</p>
            <p className="text-sm mt-1">All pitch deck requests have been reviewed.</p>
          </CardContent>
        </Card>
      )}

      {reviewed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Previously Reviewed ({reviewed.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Access Link</TableHead>
                  <TableHead>Link Expires</TableHead>
                  <TableHead>Views</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Reviewed</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviewed.map((req) => {
                  const summary = viewSummaries.data?.[req.id];
                  return (
                  <TableRow key={req.id}>
                    <TableCell className="font-medium">{req.name}</TableCell>
                    <TableCell>{req.email}</TableCell>
                    <TableCell className="text-muted-foreground">{req.company || "—"}</TableCell>
                    <TableCell>{statusBadge(req.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {emailStatusBadge(req)}
                        {req.status === "approved" && req.emailSent === false && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-xs border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                            onClick={() => resendMutation.mutate(req.id)}
                            disabled={resendMutation.isPending}
                          >
                            <Send className="w-3 h-3 mr-1" />Resend
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {req.status === "approved" && req.accessToken ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={() => copyToken(req)}
                        >
                          {copiedTokenId === req.id ? (
                            <><Check className="w-3 h-3 text-green-400" />Copied</>
                          ) : (
                            <><Copy className="w-3 h-3" />Copy link</>
                          )}
                        </Button>
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {req.status === "approved" && req.tokenExpiresAt ? (() => {
                        const expiry = new Date(req.tokenExpiresAt);
                        const now = new Date();
                        const msUntilExpiry = expiry.getTime() - now.getTime();
                        const daysUntilExpiry = msUntilExpiry / (1000 * 60 * 60 * 24);
                        if (msUntilExpiry <= 0) {
                          return (
                            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                              Expired
                            </Badge>
                          );
                        }
                        if (daysUntilExpiry <= 7) {
                          return (
                            <div className="space-y-1">
                              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs flex items-center gap-1 w-fit">
                                <AlertTriangle className="w-3 h-3" />
                                Expiring soon
                              </Badge>
                              <p className="text-xs text-muted-foreground">{expiry.toLocaleDateString()}</p>
                            </div>
                          );
                        }
                        return <span className="text-sm text-muted-foreground">{expiry.toLocaleDateString()}</span>;
                      })() : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {req.status === "approved" ? (
                        summary ? (
                          summary.viewCount > 0 ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1">
                                <Eye className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-400 font-semibold text-xs">{summary.viewCount} views</span>
                              </div>
                              <p className="text-muted-foreground text-xs">
                                Slide {summary.maxSlideReached + 1} reached
                              </p>
                              {summary.lastViewedAt && (
                                <p className="text-muted-foreground text-xs">
                                  {new Date(summary.lastViewedAt).toLocaleDateString()}
                                </p>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 px-2 text-xs gap-1 mt-0.5"
                                onClick={() => {
                                  setBreakdownInvestorName(req.name);
                                  setBreakdownRequestId(req.id);
                                }}
                              >
                                <BarChart3 className="w-3 h-3" />Details
                              </Button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs">Not viewed</span>
                          )
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )
                      ) : (
                        <span className="text-muted-foreground text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(req.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {req.reviewedAt ? new Date(req.reviewedAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {req.status === "approved" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                              onClick={() => extendMutation.mutate(req.id)}
                              disabled={extendMutation.isPending}
                            >
                              Extend Access
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                              onClick={() => revokeMutation.mutate(req.id)}
                              disabled={revokeMutation.isPending}
                            >
                              Revoke
                            </Button>
                          </>
                        )}
                        {req.status === "revoked" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs border-green-500/30 text-green-400 hover:bg-green-500/10"
                            onClick={() => approveMutation.mutate(req.id)}
                            disabled={approveMutation.isPending}
                          >
                            Re-approve
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
