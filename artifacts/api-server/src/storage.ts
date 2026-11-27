import { type User, type InsertUser, type InvestorEnquiry, type InsertInvestorEnquiry, type ShareEvent, type InsertShareEvent, type Setting, type InsertSetting, type EmailCampaign, type InsertEmailCampaign, type Contact, type InsertContact, type EmailSend, type InsertEmailSend, type SenderAddress, type InsertSenderAddress, type OAuthConnection, type InsertOAuthConnection, type ContactList, type InsertContactList, type ContactListMember, type InsertContactListMember, type Audience, type InsertAudience, type ContactAudience, type InsertContactAudience, type Workflow, type InsertWorkflow, type WorkflowStep, type InsertWorkflowStep, type WorkflowExecution, type InsertWorkflowExecution, type WorkflowStepExecution, type InsertWorkflowStepExecution, type AdminLoginLog, type InsertAdminLoginLog, type SocialMediaAccount, type InsertSocialMediaAccount, type SocialMediaPost, type InsertSocialMediaPost, type SocialMediaSchedule, type InsertSocialMediaSchedule, type AnalyticsCache, type InsertAnalyticsCache, type PitchDeckRequest, type InsertPitchDeckRequest, type PitchDeckView, type InsertPitchDeckView, type ShareApplication, type InsertShareApplication, type EmailTemplate, type InsertEmailTemplate, type TransactionalEmailSend, type InsertTransactionalEmailSend, type EtherealEnquiry, type InsertEtherealEnquiry, type EtherealPitchDeckRequest, type InsertEtherealPitchDeckRequest, type EtherealPitchDeckView, type InsertEtherealPitchDeckView, type EtherealDataRoomDownload, type InsertEtherealDataRoomDownload, users, investorEnquiries, shareEvents, settings, emailCampaigns, contacts, emailSends, senderAddresses, oauthConnections, contactLists, contactListMembers, audiences, contactAudiences, workflows, workflowSteps, workflowExecutions, workflowStepExecutions, adminLoginLogs, socialMediaAccounts, socialMediaPosts, socialMediaSchedules, analyticsCache, pitchDeckRequests, pitchDeckViews, shareApplications, emailTemplates, transactionalEmailSends, etherealEnquiries, etherealPitchDeckRequests, etherealPitchDeckViews, etherealDataRoomDownloads, deals, contactDeals, clientUsers, clientUserDeals, type ClientUser } from "@workspace/db";
import { db } from "./db";
import { eq, desc, and, or, ne, isNull, getTableColumns } from "drizzle-orm";
import { sql } from "drizzle-orm";

export interface ContactFilters {
  country?: string;
  leadStatus?: string;
  marketingOptIn?: 'all' | 'yes' | 'no' | 'opted-in' | 'opted-out';
  unsubscribed?: 'all' | 'yes' | 'no';
  bounceStatus?: 'all' | 'none' | 'soft' | 'hard';
  deliveryStatus?: 'all' | string;
  domain?: string;
  quickFilter?: 'all' | 'surfe' | 'recent' | 'qualified' | 'new' | 'opted_in' | 'bounced' | 'clean';
}

export type ContactLeadUpsert = {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  company?: string | null;
  country?: string | null;
  city?: string | null;
  jobTitle?: string | null;
  linkedInUrl?: string | null;
  source?: string;
  rawData?: unknown;
  syncedAt?: Date;
};

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  createInvestorEnquiry(enquiry: InsertInvestorEnquiry): Promise<InvestorEnquiry>;
  getAllInvestorEnquiries(): Promise<InvestorEnquiry[]>;
  deleteInvestorEnquiry(id: string): Promise<void>;
  createShareEvent(event: InsertShareEvent): Promise<ShareEvent>;
  getAllShareEvents(): Promise<ShareEvent[]>;
  deleteShareEvent(id: string): Promise<void>;
  getSetting(key: string): Promise<string | undefined>;
  setSetting(key: string, value: string): Promise<Setting>;
  getAllSettings(): Promise<Setting[]>;
  // Email Campaigns
  createEmailCampaign(campaign: InsertEmailCampaign): Promise<EmailCampaign>;
  getAllEmailCampaigns(): Promise<EmailCampaign[]>;
  getEmailCampaignById(id: string): Promise<EmailCampaign | undefined>;
  updateEmailCampaign(id: string, campaign: Partial<InsertEmailCampaign>): Promise<EmailCampaign>;
  deleteEmailCampaign(id: string): Promise<void>;
  // Email Templates
  getAllEmailTemplates(): Promise<EmailTemplate[]>;
  getEmailTemplateById(id: string): Promise<EmailTemplate | undefined>;
  createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate>;
  updateEmailTemplate(id: string, template: Partial<InsertEmailTemplate>): Promise<EmailTemplate>;
  deleteEmailTemplate(id: string): Promise<void>;
  // Transactional Email Send Log
  logTransactionalEmailSend(send: InsertTransactionalEmailSend): Promise<TransactionalEmailSend>;
  getTransactionalEmailSends(limit?: number): Promise<TransactionalEmailSend[]>;
  getTransactionalEmailSendsByEmail(email: string): Promise<TransactionalEmailSend[]>;
  // Contacts
  createContact(contact: InsertContact): Promise<Contact>;
  getAllContacts(limit?: number): Promise<Contact[]>;
  getContactsPaginated(offset: number, limit: number, filters?: ContactFilters, sortField?: string, sortOrder?: 'asc' | 'desc'): Promise<{ contacts: Contact[]; total: number }>;
  searchContacts(query: string, offset: number, limit: number, filters?: ContactFilters, sortField?: string, sortOrder?: 'asc' | 'desc'): Promise<{ contacts: Contact[]; total: number }>;
  getUniqueCountries(): Promise<string[]>;
  getContactCount(): Promise<number>;
  getAllContactIds(): Promise<string[]>;
  getContactById(id: string): Promise<Contact | undefined>;
  getContactByEmail(email: string): Promise<Contact | undefined>;
  updateContact(id: string, contact: Partial<InsertContact>): Promise<Contact>;
  deleteContact(id: string): Promise<void>;
  findDuplicateContacts(): Promise<Array<{ email: string; count: number; contactIds: string[] }>>;
  deleteDuplicateContacts(strategy?: 'keep-newest' | 'keep-oldest'): Promise<{ deleted: number; kept: number }>;
  findInvalidEmailContacts(): Promise<Array<{ id: string; email: string; firstName?: string; lastName?: string; issue: string }>>;
  findInvalidPhoneContacts(): Promise<Array<{ id: string; phone?: string; mobile?: string; firstName?: string; lastName?: string; issue: string; field: 'phone' | 'mobile' }>>;
  // Email Sends
  createEmailSend(send: InsertEmailSend): Promise<EmailSend>;
  getEmailSendsByCampaignId(campaignId: string): Promise<EmailSend[]>;
  updateEmailSend(id: string, send: Partial<InsertEmailSend>): Promise<EmailSend>;
  // Sender Addresses
  createSenderAddress(address: InsertSenderAddress): Promise<SenderAddress>;
  getAllSenderAddresses(): Promise<SenderAddress[]>;
  getSenderAddressById(id: string): Promise<SenderAddress | undefined>;
  getDefaultSenderAddress(): Promise<SenderAddress | undefined>;
  updateSenderAddress(id: string, address: Partial<InsertSenderAddress>): Promise<SenderAddress>;
  deleteSenderAddress(id: string): Promise<void>;
  setDefaultSenderAddress(id: string): Promise<void>;
  // OAuth Connections
  createOAuthConnection(connection: InsertOAuthConnection): Promise<OAuthConnection>;
  getOAuthConnectionByProvider(provider: string): Promise<OAuthConnection | undefined>;
  updateOAuthConnection(id: string, connection: Partial<InsertOAuthConnection>): Promise<OAuthConnection>;
  deleteOAuthConnection(id: string): Promise<void>;
  getAllOAuthConnections(): Promise<OAuthConnection[]>;
  // Contact Lists
  createContactList(list: InsertContactList): Promise<ContactList>;
  getAllContactLists(): Promise<ContactList[]>;
  getContactListById(id: string): Promise<ContactList | undefined>;
  updateContactList(id: string, list: Partial<InsertContactList>): Promise<ContactList>;
  deleteContactList(id: string): Promise<void>;
  addContactToList(listId: string, contactId: string): Promise<ContactListMember>;
  removeContactFromList(listId: string, contactId: string): Promise<void>;
  getContactsByListId(listId: string): Promise<Contact[]>;
  getListsByContactId(contactId: string): Promise<ContactList[]>;
  filterContactsByDomain(domain: string): Promise<Contact[]>;
  // Audiences
  createAudience(audience: InsertAudience): Promise<Audience>;
  getAllAudiences(): Promise<Audience[]>;
  getAudienceById(id: string): Promise<Audience | undefined>;
  getAudienceByResendId(resendAudienceId: string): Promise<Audience | undefined>;
  updateAudience(id: string, audience: Partial<InsertAudience>): Promise<Audience>;
  deleteAudience(id: string): Promise<void>;
  addContactToAudience(contactId: string, audienceId: string): Promise<ContactAudience>;
  removeContactFromAudience(contactId: string, audienceId: string): Promise<void>;
  getContactsByAudienceId(audienceId: string): Promise<Contact[]>;
  getAudiencesByContactId(contactId: string): Promise<Audience[]>;
  updateAudienceContactCount(audienceId: string): Promise<void>;
  // Workflows
  createWorkflow(workflow: InsertWorkflow): Promise<Workflow>;
  getAllWorkflows(): Promise<Workflow[]>;
  getWorkflowById(id: string): Promise<Workflow | undefined>;
  updateWorkflow(id: string, workflow: Partial<InsertWorkflow>): Promise<Workflow>;
  deleteWorkflow(id: string): Promise<void>;
  // Workflow Steps
  createWorkflowStep(step: InsertWorkflowStep): Promise<WorkflowStep>;
  getWorkflowStepsByWorkflowId(workflowId: string): Promise<WorkflowStep[]>;
  updateWorkflowStep(id: string, step: Partial<InsertWorkflowStep>): Promise<WorkflowStep>;
  deleteWorkflowStep(id: string): Promise<void>;
  deleteWorkflowStepsByWorkflowId(workflowId: string): Promise<void>;
  // Workflow Executions
  createWorkflowExecution(execution: InsertWorkflowExecution): Promise<WorkflowExecution>;
  getWorkflowExecutionById(id: string): Promise<WorkflowExecution | undefined>;
  getWorkflowExecutionsByWorkflowId(workflowId: string): Promise<WorkflowExecution[]>;
  getWorkflowExecutionsByContactId(contactId: string): Promise<WorkflowExecution[]>;
  updateWorkflowExecution(id: string, execution: Partial<InsertWorkflowExecution>): Promise<WorkflowExecution>;
  // Workflow Step Executions
  createWorkflowStepExecution(stepExecution: InsertWorkflowStepExecution): Promise<WorkflowStepExecution>;
  getWorkflowStepExecutionsByExecutionId(executionId: string): Promise<WorkflowStepExecution[]>;
  getScheduledWorkflowStepExecutions(): Promise<WorkflowStepExecution[]>;
  updateWorkflowStepExecution(id: string, stepExecution: Partial<InsertWorkflowStepExecution>): Promise<WorkflowStepExecution>;
  // Admin Login Logs
  createAdminLoginLog(log: InsertAdminLoginLog): Promise<AdminLoginLog>;
  getAllAdminLoginLogs(): Promise<AdminLoginLog[]>;
  getRecentFailedLoginAttempts(ipAddress: string, minutes: number): Promise<AdminLoginLog[]>;
  // Social Media Accounts
  createSocialMediaAccount(account: InsertSocialMediaAccount): Promise<SocialMediaAccount>;
  getAllSocialMediaAccounts(): Promise<SocialMediaAccount[]>;
  getSocialMediaAccountById(id: string): Promise<SocialMediaAccount | undefined>;
  updateSocialMediaAccount(id: string, account: Partial<InsertSocialMediaAccount>): Promise<SocialMediaAccount>;
  deleteSocialMediaAccount(id: string): Promise<void>;
  // Social Media Posts
  createSocialMediaPost(post: InsertSocialMediaPost): Promise<SocialMediaPost>;
  getAllSocialMediaPosts(): Promise<SocialMediaPost[]>;
  getSocialMediaPostById(id: string): Promise<SocialMediaPost | undefined>;
  updateSocialMediaPost(id: string, post: Partial<InsertSocialMediaPost>): Promise<SocialMediaPost>;
  deleteSocialMediaPost(id: string): Promise<void>;
  getScheduledSocialMediaPosts(): Promise<SocialMediaPost[]>;
  // Social Media Schedules
  createSocialMediaSchedule(schedule: InsertSocialMediaSchedule): Promise<SocialMediaSchedule>;
  getAllSocialMediaSchedules(): Promise<SocialMediaSchedule[]>;
  getSocialMediaScheduleById(id: string): Promise<SocialMediaSchedule | undefined>;
  updateSocialMediaSchedule(id: string, schedule: Partial<InsertSocialMediaSchedule>): Promise<SocialMediaSchedule>;
  deleteSocialMediaSchedule(id: string): Promise<void>;
  getActiveSocialMediaSchedules(): Promise<SocialMediaSchedule[]>;
  getSchedulesDueForPosting(): Promise<SocialMediaSchedule[]>;
  // Analytics Cache
  getAnalyticsCache(platform: string, dataType: string, dateRange: string): Promise<AnalyticsCache | undefined>;
  setAnalyticsCache(cache: InsertAnalyticsCache): Promise<AnalyticsCache>;
  deleteExpiredAnalyticsCache(): Promise<void>;
  // Pitch Deck Requests
  createPitchDeckRequest(request: InsertPitchDeckRequest): Promise<PitchDeckRequest>;
  getAllPitchDeckRequests(): Promise<PitchDeckRequest[]>;
  getPitchDeckRequestById(id: string): Promise<PitchDeckRequest | undefined>;
  getPitchDeckRequestByEmail(email: string): Promise<PitchDeckRequest | undefined>;
  getPitchDeckRequestByToken(token: string): Promise<PitchDeckRequest | undefined>;
  updatePitchDeckRequest(id: string, data: Partial<PitchDeckRequest>): Promise<PitchDeckRequest>;
  approveIfPending(id: string, data: Pick<PitchDeckRequest, 'accessToken' | 'tokenExpiresAt' | 'reviewedAt'>): Promise<{ row: PitchDeckRequest; claimed: boolean } | null>;
  // Pitch Deck Views
  createPitchDeckView(view: InsertPitchDeckView): Promise<PitchDeckView>;
  getPitchDeckViewsByToken(token: string): Promise<PitchDeckView[]>;
  getPitchDeckViewSummary(token: string): Promise<{ viewCount: number; lastViewedAt: Date | null; maxSlideReached: number }>;
  getSlideBreakdown(token: string): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number }>>;
  getSlideAggregateBreakdown(): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number; investorCount: number }>>;
  // Ethereal.AI Enquiries
  createEtherealEnquiry(enquiry: InsertEtherealEnquiry): Promise<EtherealEnquiry>;
  getAllEtherealEnquiries(): Promise<EtherealEnquiry[]>;
  deleteEtherealEnquiry(id: string): Promise<void>;
  // Ethereal.AI Pitch Deck Requests
  createEtherealPitchDeckRequest(request: InsertEtherealPitchDeckRequest): Promise<EtherealPitchDeckRequest>;
  getAllEtherealPitchDeckRequests(): Promise<EtherealPitchDeckRequest[]>;
  getEtherealPitchDeckRequestById(id: string): Promise<EtherealPitchDeckRequest | undefined>;
  getEtherealPitchDeckRequestByEmail(email: string): Promise<EtherealPitchDeckRequest | undefined>;
  getEtherealPitchDeckRequestByToken(token: string): Promise<EtherealPitchDeckRequest | undefined>;
  updateEtherealPitchDeckRequest(id: string, data: Partial<EtherealPitchDeckRequest>): Promise<EtherealPitchDeckRequest>;
  approveEtherealIfPending(id: string, data: Pick<EtherealPitchDeckRequest, 'accessToken' | 'tokenExpiresAt' | 'reviewedAt'>): Promise<{ row: EtherealPitchDeckRequest; claimed: boolean } | null>;
  // Ethereal.AI Pitch Deck Views
  createEtherealPitchDeckView(view: InsertEtherealPitchDeckView): Promise<EtherealPitchDeckView>;
  getEtherealPitchDeckViewSummary(token: string): Promise<{ viewCount: number; lastViewedAt: Date | null; maxSlideReached: number }>;
  getEtherealSlideBreakdown(token: string): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number }>>;
  getEtherealSlideAggregateBreakdown(): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number; investorCount: number }>>;
  // Ethereal.AI Data Room Downloads
  logEtherealDataRoomDownload(data: InsertEtherealDataRoomDownload): Promise<EtherealDataRoomDownload>;
  getEtherealDataRoomDownloadsByRequestId(requestId: string): Promise<EtherealDataRoomDownload[]>;
  // CRM — Deals
  getAllDeals(): Promise<Array<{ id: string; name: string; slug: string; description: string | null; brevoListId: number | null; brevoAutomationId: string | null; active: boolean; createdAt: Date }>>;
  getDealBySlug(slug: string): Promise<{ id: string; name: string; slug: string; description: string | null; brevoListId: number | null; active: boolean } | undefined>;
  // CRM — Contact upsert & deal tagging
  upsertContactFromLead(data: ContactLeadUpsert): Promise<Contact>;
  upsertContactsFromLeads(data: ContactLeadUpsert[]): Promise<number>;
  tagContactWithDeal(contactId: string, dealId: string, source: string): Promise<void>;
  getContactsWithDeals(opts: { dealSlug?: string; source?: string; search?: string; limit: number; offset: number }): Promise<{ contacts: Array<Contact & { deals: Array<{ dealName: string; dealSlug: string; source: string; taggedAt: Date }> }>; total: number }>;
  getCrmStats(): Promise<{ totalContacts: number; totalCampaigns: number; byDeal: Array<{ dealName: string; dealSlug: string; count: number }>; recentContacts: Contact[] }>;
  // Client portal users
  createClientUser(data: { email: string; passwordHash: string; name?: string | null }): Promise<ClientUser>;
  getClientUserById(id: string): Promise<ClientUser | undefined>;
  getClientUserByEmail(email: string): Promise<ClientUser | undefined>;
  updateClientUser(id: string, data: Partial<Pick<ClientUser, "passwordHash" | "name" | "active" | "lastLoginAt">>): Promise<ClientUser>;
  deleteClientUser(id: string): Promise<void>;
  getAllClientUsers(): Promise<Array<ClientUser & { deals: Array<{ dealName: string; dealSlug: string }> }>>;
  setClientUserDeals(clientUserId: string, dealIds: string[]): Promise<void>;
  getClientUserDeals(clientUserId: string): Promise<Array<{ id: string; name: string; slug: string }>>;
  getClientScopedStats(dealIds: string[]): Promise<{ totalLeads: number; byDeal: Array<{ dealName: string; dealSlug: string; count: number }>; bySource: Array<{ source: string; count: number }>; recentContacts: Contact[] }>;
  getClientScopedContacts(opts: { dealIds: string[]; dealSlug?: string; search?: string; limit: number; offset: number }): Promise<{ contacts: Array<Contact & { deals: Array<{ dealName: string; dealSlug: string; source: string; taggedAt: Date }> }>; total: number }>;
  getClientScopedContactById(dealIds: string[], contactId: string): Promise<(Contact & { deals: Array<{ dealName: string; dealSlug: string; source: string; taggedAt: Date }> }) | undefined>;
}

// Build a comma-separated parameterized list for SQL IN (...) clauses
function inList(ids: string[]) {
  return sql.join(ids.map((id) => sql`${id}`), sql`, `);
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createInvestorEnquiry(insertEnquiry: InsertInvestorEnquiry): Promise<InvestorEnquiry> {
    const [enquiry] = await db
      .insert(investorEnquiries)
      .values(insertEnquiry)
      .returning();
    return enquiry;
  }

  async getAllInvestorEnquiries(): Promise<InvestorEnquiry[]> {
    return await db
      .select()
      .from(investorEnquiries)
      .orderBy(desc(investorEnquiries.submittedAt));
  }

  async deleteInvestorEnquiry(id: string): Promise<void> {
    await db.delete(investorEnquiries).where(eq(investorEnquiries.id, id));
  }

  async createShareEvent(insertEvent: InsertShareEvent): Promise<ShareEvent> {
    const [event] = await db
      .insert(shareEvents)
      .values(insertEvent)
      .returning();
    return event;
  }

  async getAllShareEvents(): Promise<ShareEvent[]> {
    return await db
      .select()
      .from(shareEvents)
      .orderBy(desc(shareEvents.sharedAt));
  }

  async deleteShareEvent(id: string): Promise<void> {
    await db.delete(shareEvents).where(eq(shareEvents.id, id));
  }

  async getSetting(key: string): Promise<string | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting?.value;
  }

  async setSetting(key: string, value: string): Promise<Setting> {
    const [existing] = await db.select().from(settings).where(eq(settings.key, key));
    
    if (existing) {
      const [updated] = await db
        .update(settings)
        .set({ value, updatedAt: sql`now()` })
        .where(eq(settings.key, key))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(settings)
        .values({ key, value })
        .returning();
      return created;
    }
  }

  async getAllSettings(): Promise<Setting[]> {
    return await db.select().from(settings);
  }

  // Email Campaigns
  async createEmailCampaign(insertCampaign: InsertEmailCampaign): Promise<EmailCampaign> {
    const [campaign] = await db
      .insert(emailCampaigns)
      .values(insertCampaign)
      .returning();
    return campaign;
  }

  async getAllEmailCampaigns(): Promise<EmailCampaign[]> {
    return await db
      .select()
      .from(emailCampaigns)
      .orderBy(desc(emailCampaigns.createdAt));
  }

  async getEmailCampaignById(id: string): Promise<EmailCampaign | undefined> {
    const [campaign] = await db.select().from(emailCampaigns).where(eq(emailCampaigns.id, id));
    return campaign || undefined;
  }

  async updateEmailCampaign(id: string, campaign: Partial<InsertEmailCampaign>): Promise<EmailCampaign> {
    const [updated] = await db
      .update(emailCampaigns)
      .set(campaign)
      .where(eq(emailCampaigns.id, id))
      .returning();
    return updated;
  }

  async deleteEmailCampaign(id: string): Promise<void> {
    await db.delete(emailCampaigns).where(eq(emailCampaigns.id, id));
  }

  // ── Email Templates ─────────────────────────────────────────────────────────
  async getAllEmailTemplates(): Promise<EmailTemplate[]> {
    return await db.select().from(emailTemplates).orderBy(desc(emailTemplates.createdAt));
  }

  async getEmailTemplateById(id: string): Promise<EmailTemplate | undefined> {
    const [t] = await db.select().from(emailTemplates).where(eq(emailTemplates.id, id));
    return t || undefined;
  }

  async createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate> {
    const [t] = await db.insert(emailTemplates).values(template).returning();
    return t;
  }

  async updateEmailTemplate(id: string, template: Partial<InsertEmailTemplate>): Promise<EmailTemplate> {
    const [t] = await db
      .update(emailTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(emailTemplates.id, id))
      .returning();
    return t;
  }

  async deleteEmailTemplate(id: string): Promise<void> {
    await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
  }

  // ── Transactional Email Send Log ────────────────────────────────────────────
  async logTransactionalEmailSend(send: InsertTransactionalEmailSend): Promise<TransactionalEmailSend> {
    const [row] = await db.insert(transactionalEmailSends).values(send).returning();
    return row;
  }

  async getTransactionalEmailSends(limit = 500): Promise<TransactionalEmailSend[]> {
    return await db
      .select()
      .from(transactionalEmailSends)
      .orderBy(desc(transactionalEmailSends.sentAt))
      .limit(limit);
  }

  async getTransactionalEmailSendsByEmail(email: string): Promise<TransactionalEmailSend[]> {
    return await db
      .select()
      .from(transactionalEmailSends)
      .where(eq(transactionalEmailSends.toEmail, email))
      .orderBy(desc(transactionalEmailSends.sentAt));
  }

  // Contacts
  async createContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db
      .insert(contacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  async getAllContacts(limit?: number): Promise<Contact[]> {
    const query = db
      .select()
      .from(contacts)
      .orderBy(desc(contacts.createdAt));
    
    if (limit) {
      return await query.limit(limit);
    }
    
    return await query;
  }

  async getContactsPaginated(offset: number, limit: number, filters?: ContactFilters, sortField: string = 'createdAt', sortOrder: 'asc' | 'desc' = 'desc'): Promise<{ contacts: Contact[]; total: number }> {
    const conditions: any[] = [];
    
    // Apply all filters
    if (filters?.country) {
      conditions.push(eq(contacts.country, filters.country));
    }
    
    if (filters?.leadStatus && filters.leadStatus !== 'all') {
      conditions.push(eq(contacts.leadStatus, filters.leadStatus));
    }
    
    if (filters?.marketingOptIn && filters.marketingOptIn !== 'all') {
      const isOptedIn = filters.marketingOptIn === 'yes' || filters.marketingOptIn === 'opted-in';
      conditions.push(eq(contacts.marketingOptIn, isOptedIn));
    }
    
    if (filters?.unsubscribed && filters.unsubscribed !== 'all') {
      conditions.push(eq(contacts.unsubscribed, filters.unsubscribed === 'yes'));
    }
    
    if (filters?.bounceStatus && filters.bounceStatus !== 'all') {
      conditions.push(eq(contacts.bounceStatus, filters.bounceStatus));
    }
    
    if (filters?.deliveryStatus && filters.deliveryStatus !== 'all') {
      conditions.push(eq(contacts.deliveryStatus, filters.deliveryStatus));
    }
    
    if (filters?.domain) {
      conditions.push(sql`${contacts.email} ILIKE ${'%' + filters.domain}`);
    }
    
    // Quick filters
    if (filters?.quickFilter && filters.quickFilter !== 'all') {
      switch (filters.quickFilter) {
        case 'surfe':
          conditions.push(eq(contacts.surfeEnrichmentStatus, 'completed'));
          break;
        case 'recent':
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          conditions.push(sql`${contacts.createdAt} >= ${sevenDaysAgo.toISOString()}`);
          break;
        case 'qualified':
          conditions.push(eq(contacts.leadStatus, 'qualified'));
          break;
        case 'new':
          conditions.push(eq(contacts.leadStatus, 'new'));
          break;
        case 'opted_in':
          conditions.push(eq(contacts.marketingOptIn, true));
          break;
        case 'bounced':
          // Contacts with any bounces (soft or hard)
          conditions.push(sql`${contacts.bounceStatus} IN ('soft', 'hard')`);
          break;
        case 'clean':
          // Clean list: opted in, not unsubscribed, no bounces, delivered
          conditions.push(eq(contacts.marketingOptIn, true));
          conditions.push(eq(contacts.unsubscribed, false));
          conditions.push(sql`(${contacts.bounceStatus} = 'none' OR ${contacts.bounceStatus} IS NULL)`);
          break;
      }
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    let countQuery = db
      .select({ count: sql<number>`count(*)::int` })
      .from(contacts);
    
    let contactsQuery = db
      .select()
      .from(contacts);
    
    if (whereClause) {
      countQuery = countQuery.where(whereClause) as any;
      contactsQuery = contactsQuery.where(whereClause) as any;
    }
    
    const [countResult] = await countQuery;
    
    // Map sortField to actual column and apply sort order
    const { asc } = await import('drizzle-orm');
    const sortColumn = sortField === 'name' 
      ? sql`COALESCE(${contacts.firstName}, '') || ' ' || COALESCE(${contacts.lastName}, '')`
      : (contacts as any)[sortField] || contacts.createdAt;
    
    const orderByClause = sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn);
    
    const contactsList = await contactsQuery
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);
    
    return {
      contacts: contactsList,
      total: countResult?.count || 0,
    };
  }

  async searchContacts(query: string, offset: number, limit: number, filters?: ContactFilters, sortField: string = 'createdAt', sortOrder: 'asc' | 'desc' = 'desc'): Promise<{ contacts: Contact[]; total: number }> {
    const searchPattern = `%${query}%`;
    
    // Build search conditions
    const searchCondition = sql`(
      ${contacts.email} ILIKE ${searchPattern} OR
      ${contacts.firstName} ILIKE ${searchPattern} OR
      ${contacts.lastName} ILIKE ${searchPattern} OR
      ${contacts.phone} ILIKE ${searchPattern} OR
      ${contacts.mobile} ILIKE ${searchPattern} OR
      ${contacts.hubspotContactId} ILIKE ${searchPattern} OR
      ${contacts.resendContactId} ILIKE ${searchPattern} OR
      ${contacts.leadStatus} ILIKE ${searchPattern} OR
      ${contacts.favoriteContent} ILIKE ${searchPattern}
    )`;
    
    const conditions: any[] = [searchCondition];
    
    // Apply additional filters
    if (filters?.country) {
      conditions.push(eq(contacts.country, filters.country));
    }
    
    if (filters?.leadStatus && filters.leadStatus !== 'all') {
      conditions.push(eq(contacts.leadStatus, filters.leadStatus));
    }
    
    if (filters?.marketingOptIn && filters.marketingOptIn !== 'all') {
      const isOptedIn = filters.marketingOptIn === 'yes' || filters.marketingOptIn === 'opted-in';
      conditions.push(eq(contacts.marketingOptIn, isOptedIn));
    }
    
    if (filters?.unsubscribed && filters.unsubscribed !== 'all') {
      conditions.push(eq(contacts.unsubscribed, filters.unsubscribed === 'yes'));
    }
    
    if (filters?.bounceStatus && filters.bounceStatus !== 'all') {
      conditions.push(eq(contacts.bounceStatus, filters.bounceStatus));
    }
    
    if (filters?.deliveryStatus && filters.deliveryStatus !== 'all') {
      conditions.push(eq(contacts.deliveryStatus, filters.deliveryStatus));
    }
    
    if (filters?.domain) {
      conditions.push(sql`${contacts.email} ILIKE ${'%' + filters.domain}`);
    }
    
    // Quick filters
    if (filters?.quickFilter && filters.quickFilter !== 'all') {
      switch (filters.quickFilter) {
        case 'surfe':
          conditions.push(eq(contacts.surfeEnrichmentStatus, 'completed'));
          break;
        case 'recent':
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          conditions.push(sql`${contacts.createdAt} >= ${sevenDaysAgo.toISOString()}`);
          break;
        case 'qualified':
          conditions.push(eq(contacts.leadStatus, 'qualified'));
          break;
        case 'new':
          conditions.push(eq(contacts.leadStatus, 'new'));
          break;
        case 'opted_in':
          conditions.push(eq(contacts.marketingOptIn, true));
          break;
        case 'bounced':
          // Contacts with any bounces (soft or hard)
          conditions.push(sql`${contacts.bounceStatus} IN ('soft', 'hard')`);
          break;
        case 'clean':
          // Clean list: opted in, not unsubscribed, no bounces, delivered
          conditions.push(eq(contacts.marketingOptIn, true));
          conditions.push(eq(contacts.unsubscribed, false));
          conditions.push(sql`(${contacts.bounceStatus} = 'none' OR ${contacts.bounceStatus} IS NULL)`);
          break;
      }
    }
    
    const whereCondition = and(...conditions);
    
    // Count total matching contacts
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(contacts)
      .where(whereCondition);
    
    // Map sortField to actual column and apply sort order
    const { asc } = await import('drizzle-orm');
    const sortColumn = sortField === 'name' 
      ? sql`COALESCE(${contacts.firstName}, '') || ' ' || COALESCE(${contacts.lastName}, '')`
      : (contacts as any)[sortField] || contacts.createdAt;
    
    const orderByClause = sortOrder === 'asc' ? asc(sortColumn) : desc(sortColumn);
    
    // Get matching contacts with pagination
    const contactsList = await db
      .select()
      .from(contacts)
      .where(whereCondition)
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);
    
    return {
      contacts: contactsList,
      total: countResult?.count || 0,
    };
  }

  async getUniqueCountries(): Promise<string[]> {
    const results = await db
      .selectDistinct({ country: contacts.country })
      .from(contacts)
      .where(sql`${contacts.country} IS NOT NULL AND ${contacts.country} != ''`)
      .orderBy(contacts.country);
    
    return results.map(r => r.country!).filter(Boolean);
  }

  async getContactCount(): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(contacts);
    return result?.count || 0;
  }

  async getAllContactIds(): Promise<string[]> {
    const results = await db
      .select({ id: contacts.id })
      .from(contacts);
    return results.map(r => r.id);
  }

  async getContactById(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact || undefined;
  }

  async getContactByEmail(email: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.email, email));
    return contact || undefined;
  }

  async updateContact(id: string, contact: Partial<InsertContact>): Promise<Contact> {
    const [updated] = await db
      .update(contacts)
      .set(contact)
      .where(eq(contacts.id, id))
      .returning();
    return updated;
  }

  async deleteContact(id: string): Promise<void> {
    await db.delete(contacts).where(eq(contacts.id, id));
  }

  async findDuplicateContacts(): Promise<Array<{ email: string; count: number; contactIds: string[] }>> {
    // Find all emails that appear more than once
    const duplicates = await db
      .select({
        email: contacts.email,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(contacts)
      .groupBy(contacts.email)
      .having(sql`COUNT(*) > 1`)
      .orderBy(desc(sql`COUNT(*)`));

    // For each duplicate email, get all contact IDs and details
    const result = [];
    for (const dup of duplicates) {
      const contactsWithEmail = await db
        .select({
          id: contacts.id,
          createdAt: contacts.createdAt,
        })
        .from(contacts)
        .where(eq(contacts.email, dup.email))
        .orderBy(desc(contacts.createdAt));

      result.push({
        email: dup.email,
        count: dup.count,
        contactIds: contactsWithEmail.map(c => c.id),
      });
    }

    return result;
  }

  async findInvalidEmailContacts(): Promise<Array<{ id: string; email: string; firstName?: string; lastName?: string; issue: string }>> {
    console.log('[ValidateEmails] Starting validation...');
    
    // Use SQL to find invalid emails efficiently (database-side validation)
    // This is much more efficient than loading all contacts into memory
    const invalidEmails: Array<{ id: string; email: string; firstName?: string; lastName?: string; issue: string }> = [];
    
    try {
      // Find contacts with missing emails
      const missingEmails = await db
        .select({
          id: contacts.id,
          email: contacts.email,
          firstName: contacts.firstName,
          lastName: contacts.lastName,
        })
        .from(contacts)
        .where(
          sql`${contacts.email} IS NULL OR TRIM(${contacts.email}) = ''`
        )
        .limit(1000); // Limit to first 1000 issues
      
      for (const contact of missingEmails) {
        invalidEmails.push({
          id: contact.id,
          email: contact.email || '',
          firstName: contact.firstName || undefined,
          lastName: contact.lastName || undefined,
          issue: 'Missing email'
        });
      }
      
      // Find contacts with invalid email format using SQL regex
      // Basic validation: must contain @ and have text before and after it
      const invalidFormats = await db
        .select({
          id: contacts.id,
          email: contacts.email,
          firstName: contacts.firstName,
          lastName: contacts.lastName,
        })
        .from(contacts)
        .where(
          sql`${contacts.email} IS NOT NULL 
              AND TRIM(${contacts.email}) != '' 
              AND (
                ${contacts.email} NOT LIKE '%@%'
                OR ${contacts.email} LIKE '@%'
                OR ${contacts.email} LIKE '%@'
                OR ${contacts.email} NOT LIKE '%.%'
                OR LENGTH(TRIM(${contacts.email})) < 5
              )`
        )
        .limit(1000); // Limit to first 1000 issues
      
      for (const contact of invalidFormats) {
        invalidEmails.push({
          id: contact.id,
          email: contact.email,
          firstName: contact.firstName || undefined,
          lastName: contact.lastName || undefined,
          issue: 'Invalid format'
        });
      }
      
      console.log(`[ValidateEmails] Found ${invalidEmails.length} invalid emails`);
      return invalidEmails;
    } catch (error) {
      console.error('[ValidateEmails] Error during validation:', error);
      throw error;
    }
  }

  async findInvalidPhoneContacts(): Promise<Array<{ id: string; phone?: string; mobile?: string; firstName?: string; lastName?: string; issue: string; field: 'phone' | 'mobile' }>> {
    console.log('[ValidatePhones] Starting validation...');
    const { parsePhoneNumber, isValidPhoneNumber } = await import('libphonenumber-js');
    
    // Get contacts with phone/mobile numbers (limit to avoid memory issues)
    const allContacts = await db.select().from(contacts)
      .where(
        sql`${contacts.phone} IS NOT NULL AND TRIM(${contacts.phone}) != '' 
            OR ${contacts.mobile} IS NOT NULL AND TRIM(${contacts.mobile}) != ''`
      )
      .limit(5000); // Limit to first 5000 contacts with phone numbers
    
    const invalidPhones: Array<{ id: string; phone?: string; mobile?: string; firstName?: string; lastName?: string; issue: string; field: 'phone' | 'mobile' }> = [];
    
    for (const contact of allContacts) {
      // Check phone field
      if (contact.phone && contact.phone.trim()) {
        const phoneNumber = contact.phone.trim();
        try {
          if (!isValidPhoneNumber(phoneNumber)) {
            invalidPhones.push({
              id: contact.id,
              phone: contact.phone,
              mobile: contact.mobile || undefined,
              firstName: contact.firstName || undefined,
              lastName: contact.lastName || undefined,
              issue: 'Invalid format - missing country code or incorrect format',
              field: 'phone'
            });
          } else {
            const parsed = parsePhoneNumber(phoneNumber);
            if (!parsed) {
              invalidPhones.push({
                id: contact.id,
                phone: contact.phone,
                mobile: contact.mobile || undefined,
                firstName: contact.firstName || undefined,
                lastName: contact.lastName || undefined,
                issue: 'Cannot parse phone number',
                field: 'phone'
              });
            } else if (!parsed.country) {
              invalidPhones.push({
                id: contact.id,
                phone: contact.phone,
                mobile: contact.mobile || undefined,
                firstName: contact.firstName || undefined,
                lastName: contact.lastName || undefined,
                issue: 'Missing country code',
                field: 'phone'
              });
            }
          }
        } catch (error) {
          invalidPhones.push({
            id: contact.id,
            phone: contact.phone,
            mobile: contact.mobile || undefined,
            firstName: contact.firstName || undefined,
            lastName: contact.lastName || undefined,
            issue: 'Invalid phone number format',
            field: 'phone'
          });
        }
      }
      
      // Check mobile field
      if (contact.mobile && contact.mobile.trim()) {
        const mobileNumber = contact.mobile.trim();
        try {
          if (!isValidPhoneNumber(mobileNumber)) {
            invalidPhones.push({
              id: contact.id,
              phone: contact.phone || undefined,
              mobile: contact.mobile,
              firstName: contact.firstName || undefined,
              lastName: contact.lastName || undefined,
              issue: 'Invalid format - missing country code or incorrect format',
              field: 'mobile'
            });
          } else {
            const parsed = parsePhoneNumber(mobileNumber);
            if (!parsed) {
              invalidPhones.push({
                id: contact.id,
                phone: contact.phone || undefined,
                mobile: contact.mobile,
                firstName: contact.firstName || undefined,
                lastName: contact.lastName || undefined,
                issue: 'Cannot parse mobile number',
                field: 'mobile'
              });
            } else if (!parsed.country) {
              invalidPhones.push({
                id: contact.id,
                phone: contact.phone || undefined,
                mobile: contact.mobile,
                firstName: contact.firstName || undefined,
                lastName: contact.lastName || undefined,
                issue: 'Missing country code',
                field: 'mobile'
              });
            }
          }
        } catch (error) {
          invalidPhones.push({
            id: contact.id,
            phone: contact.phone || undefined,
            mobile: contact.mobile,
            firstName: contact.firstName || undefined,
            lastName: contact.lastName || undefined,
            issue: 'Invalid mobile number format',
            field: 'mobile'
          });
        }
      }
    }
    
    console.log(`[ValidatePhones] Found ${invalidPhones.length} invalid phone/mobile numbers`);
    return invalidPhones;
  }

  async deleteDuplicateContacts(strategy: 'keep-newest' | 'keep-oldest' = 'keep-newest'): Promise<{ deleted: number; kept: number }> {
    const duplicates = await this.findDuplicateContacts();
    
    let deleted = 0;
    let kept = 0;

    for (const dup of duplicates) {
      // Get all contacts with this email, ordered by creation date
      const contactsWithEmail = await db
        .select()
        .from(contacts)
        .where(eq(contacts.email, dup.email))
        .orderBy(strategy === 'keep-newest' ? desc(contacts.createdAt) : contacts.createdAt);

      // Keep the first one (newest or oldest based on strategy), delete the rest
      const toKeep = contactsWithEmail[0];
      const toDelete = contactsWithEmail.slice(1);

      kept++;

      for (const contact of toDelete) {
        await this.deleteContact(contact.id);
        deleted++;
      }

      console.log(`[Duplicate Cleanup] Email ${dup.email}: kept 1, deleted ${toDelete.length}`);
    }

    return { deleted, kept };
  }

  // Email Sends
  async createEmailSend(insertSend: InsertEmailSend): Promise<EmailSend> {
    const [send] = await db
      .insert(emailSends)
      .values(insertSend)
      .returning();
    return send;
  }

  async getEmailSendsByCampaignId(campaignId: string): Promise<EmailSend[]> {
    return await db
      .select()
      .from(emailSends)
      .where(eq(emailSends.campaignId, campaignId))
      .orderBy(desc(emailSends.createdAt));
  }

  async updateEmailSend(id: string, send: Partial<InsertEmailSend>): Promise<EmailSend> {
    const [updated] = await db
      .update(emailSends)
      .set(send)
      .where(eq(emailSends.id, id))
      .returning();
    return updated;
  }

  // Sender Addresses
  async createSenderAddress(insertAddress: InsertSenderAddress): Promise<SenderAddress> {
    const [address] = await db
      .insert(senderAddresses)
      .values(insertAddress)
      .returning();
    return address;
  }

  async getAllSenderAddresses(): Promise<SenderAddress[]> {
    return await db
      .select()
      .from(senderAddresses)
      .orderBy(desc(senderAddresses.createdAt));
  }

  async getSenderAddressById(id: string): Promise<SenderAddress | undefined> {
    const [address] = await db
      .select()
      .from(senderAddresses)
      .where(eq(senderAddresses.id, id));
    return address || undefined;
  }

  async getDefaultSenderAddress(): Promise<SenderAddress | undefined> {
    const [address] = await db
      .select()
      .from(senderAddresses)
      .where(eq(senderAddresses.isDefault, true));
    return address || undefined;
  }

  async updateSenderAddress(id: string, address: Partial<InsertSenderAddress>): Promise<SenderAddress> {
    const [updated] = await db
      .update(senderAddresses)
      .set(address)
      .where(eq(senderAddresses.id, id))
      .returning();
    return updated;
  }

  async deleteSenderAddress(id: string): Promise<void> {
    await db.delete(senderAddresses).where(eq(senderAddresses.id, id));
  }

  async setDefaultSenderAddress(id: string): Promise<void> {
    // First, unset all other defaults
    await db
      .update(senderAddresses)
      .set({ isDefault: false })
      .where(eq(senderAddresses.isDefault, true));
    
    // Then set the new default
    await db
      .update(senderAddresses)
      .set({ isDefault: true })
      .where(eq(senderAddresses.id, id));
  }

  // OAuth Connections
  async createOAuthConnection(connection: InsertOAuthConnection): Promise<OAuthConnection> {
    const [created] = await db
      .insert(oauthConnections)
      .values(connection)
      .returning();
    return created;
  }

  async getOAuthConnectionByProvider(provider: string): Promise<OAuthConnection | undefined> {
    const [connection] = await db
      .select()
      .from(oauthConnections)
      .where(eq(oauthConnections.provider, provider));
    return connection || undefined;
  }

  async updateOAuthConnection(id: string, connection: Partial<InsertOAuthConnection>): Promise<OAuthConnection> {
    const [updated] = await db
      .update(oauthConnections)
      .set({ ...connection, updatedAt: new Date() })
      .where(eq(oauthConnections.id, id))
      .returning();
    return updated;
  }

  async deleteOAuthConnection(id: string): Promise<void> {
    await db.delete(oauthConnections).where(eq(oauthConnections.id, id));
  }

  async getAllOAuthConnections(): Promise<OAuthConnection[]> {
    return await db
      .select()
      .from(oauthConnections)
      .orderBy(desc(oauthConnections.createdAt));
  }

  // Contact Lists
  async createContactList(list: InsertContactList): Promise<ContactList> {
    const [created] = await db
      .insert(contactLists)
      .values(list)
      .returning();
    return created;
  }

  async getAllContactLists(): Promise<ContactList[]> {
    return await db
      .select()
      .from(contactLists)
      .orderBy(desc(contactLists.createdAt));
  }

  async getContactListById(id: string): Promise<ContactList | undefined> {
    const [list] = await db
      .select()
      .from(contactLists)
      .where(eq(contactLists.id, id));
    return list || undefined;
  }

  async updateContactList(id: string, list: Partial<InsertContactList>): Promise<ContactList> {
    const [updated] = await db
      .update(contactLists)
      .set({ ...list, updatedAt: new Date() })
      .where(eq(contactLists.id, id))
      .returning();
    return updated;
  }

  async deleteContactList(id: string): Promise<void> {
    // Delete all members first
    await db.delete(contactListMembers).where(eq(contactListMembers.listId, id));
    // Then delete the list
    await db.delete(contactLists).where(eq(contactLists.id, id));
  }

  async addContactToList(listId: string, contactId: string): Promise<ContactListMember> {
    const [member] = await db
      .insert(contactListMembers)
      .values({ listId, contactId })
      .returning();
    
    // Update contact count
    await db
      .update(contactLists)
      .set({ 
        contactCount: sql`${contactLists.contactCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(contactLists.id, listId));
    
    return member;
  }

  async removeContactFromList(listId: string, contactId: string): Promise<void> {
    await db
      .delete(contactListMembers)
      .where(
        sql`${contactListMembers.listId} = ${listId} AND ${contactListMembers.contactId} = ${contactId}`
      );
    
    // Update contact count
    await db
      .update(contactLists)
      .set({ 
        contactCount: sql`GREATEST(${contactLists.contactCount} - 1, 0)`,
        updatedAt: new Date()
      })
      .where(eq(contactLists.id, listId));
  }

  async getContactsByListId(listId: string): Promise<Contact[]> {
    const members = await db
      .select()
      .from(contactListMembers)
      .where(eq(contactListMembers.listId, listId));
    
    const contactIds = members.map(m => m.contactId);
    if (contactIds.length === 0) return [];
    
    return await db
      .select()
      .from(contacts)
      .where(sql`${contacts.id} = ANY(${contactIds})`);
  }

  async getListsByContactId(contactId: string): Promise<ContactList[]> {
    const members = await db
      .select()
      .from(contactListMembers)
      .where(eq(contactListMembers.contactId, contactId));
    
    const listIds = members.map(m => m.listId);
    if (listIds.length === 0) return [];
    
    return await db
      .select()
      .from(contactLists)
      .where(sql`${contactLists.id} = ANY(${listIds})`);
  }

  async filterContactsByDomain(domain: string): Promise<Contact[]> {
    return await db
      .select()
      .from(contacts)
      .where(sql`${contacts.email} LIKE ${`%${domain}`}`);
  }

  // Audiences
  async createAudience(insertAudience: InsertAudience): Promise<Audience> {
    const [audience] = await db
      .insert(audiences)
      .values(insertAudience)
      .returning();
    return audience;
  }

  async getAllAudiences(): Promise<Audience[]> {
    return await db
      .select()
      .from(audiences)
      .orderBy(desc(audiences.createdAt));
  }

  async getAudienceById(id: string): Promise<Audience | undefined> {
    const [audience] = await db
      .select()
      .from(audiences)
      .where(eq(audiences.id, id));
    return audience || undefined;
  }

  async getAudienceByResendId(resendAudienceId: string): Promise<Audience | undefined> {
    const [audience] = await db
      .select()
      .from(audiences)
      .where(eq(audiences.resendAudienceId, resendAudienceId));
    return audience || undefined;
  }

  async updateAudience(id: string, audience: Partial<InsertAudience>): Promise<Audience> {
    const [updated] = await db
      .update(audiences)
      .set({ ...audience, updatedAt: new Date() })
      .where(eq(audiences.id, id))
      .returning();
    return updated;
  }

  async deleteAudience(id: string): Promise<void> {
    // Delete all contact-audience relationships first
    await db.delete(contactAudiences).where(eq(contactAudiences.audienceId, id));
    // Then delete the audience
    await db.delete(audiences).where(eq(audiences.id, id));
  }

  async addContactToAudience(contactId: string, audienceId: string): Promise<ContactAudience> {
    const [member] = await db
      .insert(contactAudiences)
      .values({ contactId, audienceId })
      .returning();
    
    // Update contact count
    await db
      .update(audiences)
      .set({ 
        contactCount: sql`${audiences.contactCount} + 1`,
        updatedAt: new Date()
      })
      .where(eq(audiences.id, audienceId));
    
    return member;
  }

  async removeContactFromAudience(contactId: string, audienceId: string): Promise<void> {
    await db
      .delete(contactAudiences)
      .where(
        sql`${contactAudiences.contactId} = ${contactId} AND ${contactAudiences.audienceId} = ${audienceId}`
      );
    
    // Update contact count
    await db
      .update(audiences)
      .set({ 
        contactCount: sql`GREATEST(${audiences.contactCount} - 1, 0)`,
        updatedAt: new Date()
      })
      .where(eq(audiences.id, audienceId));
  }

  async getContactsByAudienceId(audienceId: string): Promise<Contact[]> {
    const members = await db
      .select()
      .from(contactAudiences)
      .where(eq(contactAudiences.audienceId, audienceId));
    
    const contactIds = members.map(m => m.contactId);
    if (contactIds.length === 0) return [];
    
    return await db
      .select()
      .from(contacts)
      .where(sql`${contacts.id} = ANY(${contactIds})`);
  }

  async getAudiencesByContactId(contactId: string): Promise<Audience[]> {
    const members = await db
      .select()
      .from(contactAudiences)
      .where(eq(contactAudiences.contactId, contactId));
    
    const audienceIds = members.map(m => m.audienceId);
    if (audienceIds.length === 0) return [];
    
    return await db
      .select()
      .from(audiences)
      .where(sql`${audiences.id} = ANY(${audienceIds})`);
  }

  async updateAudienceContactCount(audienceId: string): Promise<void> {
    const members = await db
      .select()
      .from(contactAudiences)
      .where(eq(contactAudiences.audienceId, audienceId));
    
    await db
      .update(audiences)
      .set({ 
        contactCount: members.length,
        updatedAt: new Date()
      })
      .where(eq(audiences.id, audienceId));
  }

  // Workflow methods
  async createWorkflow(insertWorkflow: InsertWorkflow): Promise<Workflow> {
    const [workflow] = await db
      .insert(workflows)
      .values(insertWorkflow)
      .returning();
    return workflow;
  }

  async getAllWorkflows(): Promise<Workflow[]> {
    return await db
      .select()
      .from(workflows)
      .orderBy(desc(workflows.createdAt));
  }

  async getWorkflowById(id: string): Promise<Workflow | undefined> {
    const [workflow] = await db.select().from(workflows).where(eq(workflows.id, id));
    return workflow || undefined;
  }

  async updateWorkflow(id: string, updates: Partial<InsertWorkflow>): Promise<Workflow> {
    const [workflow] = await db
      .update(workflows)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(workflows.id, id))
      .returning();
    return workflow;
  }

  async deleteWorkflow(id: string): Promise<void> {
    await db.delete(workflows).where(eq(workflows.id, id));
  }

  // Workflow Steps
  async createWorkflowStep(insertStep: InsertWorkflowStep): Promise<WorkflowStep> {
    const [step] = await db
      .insert(workflowSteps)
      .values(insertStep)
      .returning();
    return step;
  }

  async getWorkflowStepsByWorkflowId(workflowId: string): Promise<WorkflowStep[]> {
    return await db
      .select()
      .from(workflowSteps)
      .where(eq(workflowSteps.workflowId, workflowId))
      .orderBy(workflowSteps.stepOrder);
  }

  async updateWorkflowStep(id: string, updates: Partial<InsertWorkflowStep>): Promise<WorkflowStep> {
    const [step] = await db
      .update(workflowSteps)
      .set(updates)
      .where(eq(workflowSteps.id, id))
      .returning();
    return step;
  }

  async deleteWorkflowStep(id: string): Promise<void> {
    await db.delete(workflowSteps).where(eq(workflowSteps.id, id));
  }

  async deleteWorkflowStepsByWorkflowId(workflowId: string): Promise<void> {
    await db.delete(workflowSteps).where(eq(workflowSteps.workflowId, workflowId));
  }

  // Workflow Executions
  async createWorkflowExecution(insertExecution: InsertWorkflowExecution): Promise<WorkflowExecution> {
    const [execution] = await db
      .insert(workflowExecutions)
      .values(insertExecution)
      .returning();
    return execution;
  }

  async getWorkflowExecutionById(id: string): Promise<WorkflowExecution | undefined> {
    const [execution] = await db.select().from(workflowExecutions).where(eq(workflowExecutions.id, id));
    return execution || undefined;
  }

  async getWorkflowExecutionsByWorkflowId(workflowId: string): Promise<WorkflowExecution[]> {
    return await db
      .select()
      .from(workflowExecutions)
      .where(eq(workflowExecutions.workflowId, workflowId))
      .orderBy(desc(workflowExecutions.startedAt));
  }

  async getWorkflowExecutionsByContactId(contactId: string): Promise<WorkflowExecution[]> {
    return await db
      .select()
      .from(workflowExecutions)
      .where(eq(workflowExecutions.contactId, contactId))
      .orderBy(desc(workflowExecutions.startedAt));
  }

  async updateWorkflowExecution(id: string, updates: Partial<InsertWorkflowExecution>): Promise<WorkflowExecution> {
    const [execution] = await db
      .update(workflowExecutions)
      .set(updates)
      .where(eq(workflowExecutions.id, id))
      .returning();
    return execution;
  }

  // Workflow Step Executions
  async createWorkflowStepExecution(insertStepExecution: InsertWorkflowStepExecution): Promise<WorkflowStepExecution> {
    const [stepExecution] = await db
      .insert(workflowStepExecutions)
      .values(insertStepExecution)
      .returning();
    return stepExecution;
  }

  async getWorkflowStepExecutionsByExecutionId(executionId: string): Promise<WorkflowStepExecution[]> {
    return await db
      .select()
      .from(workflowStepExecutions)
      .where(eq(workflowStepExecutions.executionId, executionId))
      .orderBy(workflowStepExecutions.createdAt);
  }

  async getScheduledWorkflowStepExecutions(): Promise<WorkflowStepExecution[]> {
    return await db
      .select()
      .from(workflowStepExecutions)
      .where(sql`${workflowStepExecutions.status} = 'scheduled' AND ${workflowStepExecutions.scheduledFor} <= now()`);
  }

  async updateWorkflowStepExecution(id: string, updates: Partial<InsertWorkflowStepExecution>): Promise<WorkflowStepExecution> {
    const [stepExecution] = await db
      .update(workflowStepExecutions)
      .set(updates)
      .where(eq(workflowStepExecutions.id, id))
      .returning();
    return stepExecution;
  }

  // Admin Login Logs
  async createAdminLoginLog(insertLog: InsertAdminLoginLog): Promise<AdminLoginLog> {
    const [log] = await db
      .insert(adminLoginLogs)
      .values(insertLog)
      .returning();
    return log;
  }

  async getAllAdminLoginLogs(): Promise<AdminLoginLog[]> {
    return await db
      .select()
      .from(adminLoginLogs)
      .orderBy(desc(adminLoginLogs.attemptedAt));
  }

  async getRecentFailedLoginAttempts(ipAddress: string, minutes: number): Promise<AdminLoginLog[]> {
    return await db
      .select()
      .from(adminLoginLogs)
      .where(
        sql`${adminLoginLogs.success} = false 
            AND ${adminLoginLogs.ipAddress} = ${ipAddress} 
            AND ${adminLoginLogs.attemptedAt} >= NOW() - INTERVAL '${sql.raw(minutes.toString())} minutes'`
      )
      .orderBy(desc(adminLoginLogs.attemptedAt));
  }

  // Social Media Accounts
  async createSocialMediaAccount(insertAccount: InsertSocialMediaAccount): Promise<SocialMediaAccount> {
    const [account] = await db
      .insert(socialMediaAccounts)
      .values(insertAccount)
      .returning();
    return account;
  }

  async getAllSocialMediaAccounts(): Promise<SocialMediaAccount[]> {
    return await db
      .select()
      .from(socialMediaAccounts)
      .orderBy(desc(socialMediaAccounts.createdAt));
  }

  async getSocialMediaAccountById(id: string): Promise<SocialMediaAccount | undefined> {
    const [account] = await db
      .select()
      .from(socialMediaAccounts)
      .where(eq(socialMediaAccounts.id, id));
    return account || undefined;
  }

  async updateSocialMediaAccount(id: string, updates: Partial<InsertSocialMediaAccount>): Promise<SocialMediaAccount> {
    const [account] = await db
      .update(socialMediaAccounts)
      .set(updates)
      .where(eq(socialMediaAccounts.id, id))
      .returning();
    return account;
  }

  async deleteSocialMediaAccount(id: string): Promise<void> {
    await db.delete(socialMediaAccounts).where(eq(socialMediaAccounts.id, id));
  }

  // Social Media Posts
  async createSocialMediaPost(insertPost: InsertSocialMediaPost): Promise<SocialMediaPost> {
    const [post] = await db
      .insert(socialMediaPosts)
      .values(insertPost)
      .returning();
    return post;
  }

  async getAllSocialMediaPosts(): Promise<SocialMediaPost[]> {
    return await db
      .select()
      .from(socialMediaPosts)
      .orderBy(desc(socialMediaPosts.createdAt));
  }

  async getSocialMediaPostById(id: string): Promise<SocialMediaPost | undefined> {
    const [post] = await db
      .select()
      .from(socialMediaPosts)
      .where(eq(socialMediaPosts.id, id));
    return post || undefined;
  }

  async updateSocialMediaPost(id: string, updates: Partial<InsertSocialMediaPost>): Promise<SocialMediaPost> {
    const [post] = await db
      .update(socialMediaPosts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(socialMediaPosts.id, id))
      .returning();
    return post;
  }

  async deleteSocialMediaPost(id: string): Promise<void> {
    await db.delete(socialMediaPosts).where(eq(socialMediaPosts.id, id));
  }

  // Atomically claim a scheduled post for publishing (scheduled -> posting).
  // Returns false if another worker already claimed it, preventing duplicate publishes.
  async claimScheduledSocialMediaPost(id: string): Promise<boolean> {
    const claimed = await db
      .update(socialMediaPosts)
      .set({ status: "posting", updatedAt: new Date() })
      .where(and(eq(socialMediaPosts.id, id), eq(socialMediaPosts.status, "scheduled")))
      .returning({ id: socialMediaPosts.id });
    return claimed.length > 0;
  }

  async getScheduledSocialMediaPosts(): Promise<SocialMediaPost[]> {
    return await db
      .select()
      .from(socialMediaPosts)
      .where(
        sql`${socialMediaPosts.status} = 'scheduled' 
            AND ${socialMediaPosts.scheduledFor} IS NOT NULL 
            AND ${socialMediaPosts.scheduledFor} <= now()`
      );
  }

  // Social Media Schedules
  async createSocialMediaSchedule(insertSchedule: InsertSocialMediaSchedule): Promise<SocialMediaSchedule> {
    const [schedule] = await db
      .insert(socialMediaSchedules)
      .values(insertSchedule)
      .returning();
    return schedule;
  }

  async getAllSocialMediaSchedules(): Promise<SocialMediaSchedule[]> {
    return await db
      .select()
      .from(socialMediaSchedules)
      .orderBy(desc(socialMediaSchedules.createdAt));
  }

  async getSocialMediaScheduleById(id: string): Promise<SocialMediaSchedule | undefined> {
    const [schedule] = await db
      .select()
      .from(socialMediaSchedules)
      .where(eq(socialMediaSchedules.id, id));
    return schedule || undefined;
  }

  async updateSocialMediaSchedule(id: string, updates: Partial<InsertSocialMediaSchedule>): Promise<SocialMediaSchedule> {
    const [schedule] = await db
      .update(socialMediaSchedules)
      .set(updates)
      .where(eq(socialMediaSchedules.id, id))
      .returning();
    return schedule;
  }

  async deleteSocialMediaSchedule(id: string): Promise<void> {
    await db.delete(socialMediaSchedules).where(eq(socialMediaSchedules.id, id));
  }

  async getActiveSocialMediaSchedules(): Promise<SocialMediaSchedule[]> {
    return await db
      .select()
      .from(socialMediaSchedules)
      .where(eq(socialMediaSchedules.isActive, true));
  }

  async getSchedulesDueForPosting(): Promise<SocialMediaSchedule[]> {
    return await db
      .select()
      .from(socialMediaSchedules)
      .where(
        sql`${socialMediaSchedules.isActive} = true 
            AND ${socialMediaSchedules.nextRun} IS NOT NULL 
            AND ${socialMediaSchedules.nextRun} <= now()
            AND (${socialMediaSchedules.endDate} IS NULL OR ${socialMediaSchedules.endDate} >= now())
            AND (${socialMediaSchedules.maxPosts} IS NULL OR ${socialMediaSchedules.postsCreated} < ${socialMediaSchedules.maxPosts})`
      );
  }

  // Image Library Management
  async listDirectory(relativePath: string = ''): Promise<{
    folders: Array<{ name: string; path: string }>;
    files: Array<{ name: string; path: string; size: number; url: string; createdAt: Date }>;
  }> {
    const path = await import('path');
    const fs = await import('fs/promises');
    
    // Base directory for social media images
    const baseDir = path.resolve(import.meta.dirname, 'public', 'images', 'social-media');
    
    // Normalize and validate the requested path
    const targetPath = path.resolve(baseDir, relativePath);
    
    // Security: ensure the target path is within baseDir
    if (!targetPath.startsWith(baseDir)) {
      throw new Error('Invalid path: access denied');
    }
    
    // Ensure directory exists
    try {
      await fs.access(targetPath);
    } catch {
      throw new Error('Directory does not exist');
    }
    
    const entries = await fs.readdir(targetPath, { withFileTypes: true });
    
    const folders: Array<{ name: string; path: string }> = [];
    const files: Array<{ name: string; path: string; size: number; url: string; createdAt: Date }> = [];
    
    for (const entry of entries) {
      const entryPath = path.join(relativePath, entry.name);
      
      if (entry.isDirectory()) {
        folders.push({
          name: entry.name,
          path: entryPath,
        });
      } else if (entry.isFile() && /\.(jpg|jpeg|png|gif|webp)$/i.test(entry.name)) {
        const fullPath = path.join(targetPath, entry.name);
        const stats = await fs.stat(fullPath);
        const url = `/images/social-media/${entryPath.replace(/\\/g, '/')}`;
        
        files.push({
          name: entry.name,
          path: entryPath,
          size: stats.size,
          url,
          createdAt: stats.birthtime,
        });
      }
    }
    
    return { folders, files };
  }

  async createImageFolder(relativePath: string, folderName: string): Promise<void> {
    const path = await import('path');
    const fs = await import('fs/promises');
    
    // Validate folder name (no special chars, no ..)
    if (!/^[a-zA-Z0-9_-]+$/.test(folderName)) {
      throw new Error('Invalid folder name. Use only letters, numbers, hyphens, and underscores.');
    }
    
    const baseDir = path.resolve(import.meta.dirname, 'public', 'images', 'social-media');
    const parentPath = path.resolve(baseDir, relativePath);
    
    // Security check
    if (!parentPath.startsWith(baseDir)) {
      throw new Error('Invalid path: access denied');
    }
    
    const newFolderPath = path.join(parentPath, folderName);
    
    // Check if folder already exists
    try {
      await fs.access(newFolderPath);
      throw new Error('Folder already exists');
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
    
    await fs.mkdir(newFolderPath, { recursive: true });
  }

  async deleteImageLibraryItem(relativePath: string, isFolder: boolean = false): Promise<void> {
    const path = await import('path');
    const fs = await import('fs/promises');
    
    const baseDir = path.resolve(import.meta.dirname, 'public', 'images', 'social-media');
    const targetPath = path.resolve(baseDir, relativePath);
    
    // Security check
    if (!targetPath.startsWith(baseDir) || targetPath === baseDir) {
      throw new Error('Invalid path: cannot delete');
    }
    
    // Ensure item exists
    try {
      await fs.access(targetPath);
    } catch {
      throw new Error('Item does not exist');
    }
    
    if (isFolder) {
      // Check if folder is empty
      const entries = await fs.readdir(targetPath);
      if (entries.length > 0) {
        throw new Error('Folder is not empty. Delete all files first.');
      }
      await fs.rmdir(targetPath);
    } else {
      await fs.unlink(targetPath);
    }
  }

  // Analytics Cache Methods
  async getAnalyticsCache(platform: string, dataType: string, dateRange: string): Promise<AnalyticsCache | undefined> {
    const [cache] = await db
      .select()
      .from(analyticsCache)
      .where(sql`${analyticsCache.platform} = ${platform} AND ${analyticsCache.dataType} = ${dataType} AND ${analyticsCache.dateRange} = ${dateRange} AND ${analyticsCache.expiresAt} > NOW()`);
    return cache;
  }

  async setAnalyticsCache(cache: InsertAnalyticsCache): Promise<AnalyticsCache> {
    // Delete existing cache entry for the same platform, dataType, and dateRange
    await db
      .delete(analyticsCache)
      .where(sql`${analyticsCache.platform} = ${cache.platform} AND ${analyticsCache.dataType} = ${cache.dataType} AND ${analyticsCache.dateRange} = ${cache.dateRange}`);
    
    // Insert new cache entry
    const [newCache] = await db.insert(analyticsCache).values(cache).returning();
    return newCache!;
  }

  async deleteExpiredAnalyticsCache(): Promise<void> {
    await db
      .delete(analyticsCache)
      .where(sql`${analyticsCache.expiresAt} <= NOW()`);
  }

  async createPitchDeckRequest(request: InsertPitchDeckRequest): Promise<PitchDeckRequest> {
    const [result] = await db.insert(pitchDeckRequests).values(request).returning();
    return result!;
  }

  async getAllPitchDeckRequests(): Promise<PitchDeckRequest[]> {
    return db.select().from(pitchDeckRequests).orderBy(desc(pitchDeckRequests.requestedAt));
  }

  async getPitchDeckRequestById(id: string): Promise<PitchDeckRequest | undefined> {
    const [result] = await db.select().from(pitchDeckRequests).where(eq(pitchDeckRequests.id, id));
    return result;
  }

  async getPitchDeckRequestByEmail(email: string): Promise<PitchDeckRequest | undefined> {
    const [result] = await db.select().from(pitchDeckRequests).where(eq(pitchDeckRequests.email, email.toLowerCase()));
    return result;
  }

  async getPitchDeckRequestByToken(token: string): Promise<PitchDeckRequest | undefined> {
    const [result] = await db.select().from(pitchDeckRequests).where(eq(pitchDeckRequests.accessToken, token));
    return result;
  }

  async updatePitchDeckRequest(id: string, data: Partial<PitchDeckRequest>): Promise<PitchDeckRequest> {
    const [result] = await db.update(pitchDeckRequests).set(data).where(eq(pitchDeckRequests.id, id)).returning();
    return result!;
  }

  async approveIfPending(id: string, data: Pick<PitchDeckRequest, 'accessToken' | 'tokenExpiresAt' | 'reviewedAt'>): Promise<{ row: PitchDeckRequest; claimed: boolean } | null> {
    const updated = await db
      .update(pitchDeckRequests)
      .set({ status: "approved", ...data })
      .where(and(
        eq(pitchDeckRequests.id, id),
        or(ne(pitchDeckRequests.status, "approved"), isNull(pitchDeckRequests.accessToken))
      ))
      .returning();
    if (updated.length > 0) {
      return { row: updated[0]!, claimed: true };
    }
    const [existing] = await db.select().from(pitchDeckRequests).where(eq(pitchDeckRequests.id, id));
    if (!existing) return null;
    return { row: existing, claimed: false };
  }

  async createPitchDeckView(view: InsertPitchDeckView): Promise<PitchDeckView> {
    const [result] = await db.insert(pitchDeckViews).values(view).returning();
    return result!;
  }

  async getPitchDeckViewsByToken(token: string): Promise<PitchDeckView[]> {
    return db.select().from(pitchDeckViews).where(eq(pitchDeckViews.token, token)).orderBy(desc(pitchDeckViews.viewedAt));
  }

  async getPitchDeckViewSummary(token: string): Promise<{ viewCount: number; lastViewedAt: Date | null; maxSlideReached: number }> {
    const [row] = await db
      .select({
        viewCount: sql<number>`count(*)::int`,
        lastViewedAt: sql<Date | null>`max(viewed_at)`,
        maxSlideReached: sql<number>`coalesce(max(slide_index), 0)::int`,
      })
      .from(pitchDeckViews)
      .where(eq(pitchDeckViews.token, token));
    return {
      viewCount: row?.viewCount ?? 0,
      lastViewedAt: row?.lastViewedAt ?? null,
      maxSlideReached: row?.maxSlideReached ?? 0,
    };
  }

  async createShareApplication(data: InsertShareApplication): Promise<ShareApplication> {
    const [result] = await db.insert(shareApplications).values(data).returning();
    return result!;
  }

  async getAllShareApplications(): Promise<ShareApplication[]> {
    return db.select().from(shareApplications).orderBy(desc(shareApplications.submittedAt));
  }

  async getShareApplicationById(id: string): Promise<ShareApplication | undefined> {
    const [result] = await db.select().from(shareApplications).where(eq(shareApplications.id, id));
    return result;
  }

  async updateShareApplication(id: string, data: Partial<ShareApplication>): Promise<ShareApplication> {
    const [result] = await db.update(shareApplications).set(data).where(eq(shareApplications.id, id)).returning();
    return result!;
  }

  async deleteShareApplication(id: string): Promise<void> {
    await db.delete(shareApplications).where(eq(shareApplications.id, id));
  }

  async getSlideBreakdown(token: string): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number }>> {
    const TOTAL_SLIDES = 10;
    const rows = await db
      .select({
        slideIndex: pitchDeckViews.slideIndex,
        viewCount: sql<number>`count(*)::int`,
        totalTimeSeconds: sql<number>`coalesce(sum(time_spent_seconds), 0)::int`,
        avgTimeSeconds: sql<number>`coalesce(round(avg(time_spent_seconds)), 0)::int`,
      })
      .from(pitchDeckViews)
      .where(eq(pitchDeckViews.token, token))
      .groupBy(pitchDeckViews.slideIndex)
      .orderBy(pitchDeckViews.slideIndex);

    const byIndex = new Map(rows.map((r) => [r.slideIndex, r]));
    return Array.from({ length: TOTAL_SLIDES }, (_, i) =>
      byIndex.get(i) ?? { slideIndex: i, viewCount: 0, totalTimeSeconds: 0, avgTimeSeconds: 0 }
    );
  }

  async getSlideAggregateBreakdown(): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number; investorCount: number }>> {
    const TOTAL_SLIDES = 10;
    const views = await db.select().from(pitchDeckViews);
    const bySlide = new Map<number, { count: number; total: number; tokens: Set<string> }>();
    for (const view of views) {
      const slide = bySlide.get(view.slideIndex) ?? { count: 0, total: 0, tokens: new Set<string>() };
      slide.count++;
      slide.total += view.timeSpentSeconds ?? 0;
      slide.tokens.add(view.token);
      bySlide.set(view.slideIndex, slide);
    }
    return Array.from({ length: TOTAL_SLIDES }, (_, slideIndex) => {
      const slide = bySlide.get(slideIndex) ?? { count: 0, total: 0, tokens: new Set<string>() };
      return {
        slideIndex,
        viewCount: slide.count,
        totalTimeSeconds: slide.total,
        avgTimeSeconds: slide.count > 0 ? Math.round(slide.total / slide.count) : 0,
        investorCount: slide.tokens.size,
      };
    });
  }

  // ── Ethereal.AI ──────────────────────────────────────────────────────────────

  async createEtherealEnquiry(enquiry: InsertEtherealEnquiry): Promise<EtherealEnquiry> {
    const [row] = await db.insert(etherealEnquiries).values(enquiry).returning();
    return row;
  }

  async getAllEtherealEnquiries(): Promise<EtherealEnquiry[]> {
    return db.select().from(etherealEnquiries).orderBy(desc(etherealEnquiries.submittedAt));
  }

  async deleteEtherealEnquiry(id: string): Promise<void> {
    await db.delete(etherealEnquiries).where(eq(etherealEnquiries.id, id));
  }

  async createEtherealPitchDeckRequest(request: InsertEtherealPitchDeckRequest): Promise<EtherealPitchDeckRequest> {
    const [row] = await db.insert(etherealPitchDeckRequests).values(request).returning();
    return row;
  }

  async getAllEtherealPitchDeckRequests(): Promise<EtherealPitchDeckRequest[]> {
    // This is read-only enrichment for requests created before phone capture was
    // introduced. The scalar lookup keeps one result per request even if legacy
    // contacts contain case-variant duplicate emails. A directly supplied request
    // number always takes precedence over a CRM contact number.
    return db
      .select({
        ...getTableColumns(etherealPitchDeckRequests),
        phone: sql<string | null>`COALESCE(
          ${etherealPitchDeckRequests.phone},
          (
            SELECT ${contacts.phone}
            FROM ${contacts}
            WHERE lower(${contacts.email}) = lower(${etherealPitchDeckRequests.email})
              AND ${contacts.phone} IS NOT NULL
            LIMIT 1
          )
        )`,
      })
      .from(etherealPitchDeckRequests)
      .orderBy(desc(etherealPitchDeckRequests.requestedAt));
  }

  async getEtherealPitchDeckRequestById(id: string): Promise<EtherealPitchDeckRequest | undefined> {
    const [row] = await db.select().from(etherealPitchDeckRequests).where(eq(etherealPitchDeckRequests.id, id));
    return row;
  }

  async getEtherealPitchDeckRequestByEmail(email: string): Promise<EtherealPitchDeckRequest | undefined> {
    const [row] = await db.select().from(etherealPitchDeckRequests)
      .where(eq(etherealPitchDeckRequests.email, email))
      .orderBy(desc(etherealPitchDeckRequests.requestedAt))
      .limit(1);
    return row;
  }

  async getEtherealPitchDeckRequestByToken(token: string): Promise<EtherealPitchDeckRequest | undefined> {
    const [row] = await db.select().from(etherealPitchDeckRequests).where(eq(etherealPitchDeckRequests.accessToken, token));
    return row;
  }

  async updateEtherealPitchDeckRequest(id: string, data: Partial<EtherealPitchDeckRequest>): Promise<EtherealPitchDeckRequest> {
    const [row] = await db.update(etherealPitchDeckRequests).set(data).where(eq(etherealPitchDeckRequests.id, id)).returning();
    return row;
  }

  async approveEtherealIfPending(
    id: string,
    data: Pick<EtherealPitchDeckRequest, 'accessToken' | 'tokenExpiresAt' | 'reviewedAt'>
  ): Promise<{ row: EtherealPitchDeckRequest; claimed: boolean } | null> {
    const existing = await this.getEtherealPitchDeckRequestById(id);
    if (!existing) return null;
    if (!['pending', 'nda_sent', 'kyc_pending', 'kyc_submitted', 'denied', 'revoked'].includes(existing.status)) {
      return { row: existing, claimed: false };
    }
    const [row] = await db.update(etherealPitchDeckRequests)
      .set({ ...data, status: 'approved' })
      .where(eq(etherealPitchDeckRequests.id, id))
      .returning();
    return { row, claimed: true };
  }

  async createEtherealPitchDeckView(view: InsertEtherealPitchDeckView): Promise<EtherealPitchDeckView> {
    const [row] = await db.insert(etherealPitchDeckViews).values(view).returning();
    return row;
  }

  async getEtherealPitchDeckViewSummary(token: string): Promise<{ viewCount: number; lastViewedAt: Date | null; maxSlideReached: number }> {
    const views = await db.select().from(etherealPitchDeckViews).where(eq(etherealPitchDeckViews.token, token));
    if (!views.length) return { viewCount: 0, lastViewedAt: null, maxSlideReached: 0 };
    return {
      viewCount: views.length,
      lastViewedAt: views.reduce((a, b) => (a.viewedAt > b.viewedAt ? a : b)).viewedAt,
      maxSlideReached: Math.max(...views.map((v) => v.slideIndex)),
    };
  }

  async getEtherealSlideBreakdown(token: string): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number }>> {
    const ETHEREAL_TOTAL_SLIDES = 15;
    const views = await db.select().from(etherealPitchDeckViews).where(eq(etherealPitchDeckViews.token, token));
    const bySlide = new Map<number, { count: number; total: number }>();
    for (const v of views) {
      const s = bySlide.get(v.slideIndex) ?? { count: 0, total: 0 };
      s.count++;
      s.total += v.timeSpentSeconds ?? 0;
      bySlide.set(v.slideIndex, s);
    }
    return Array.from({ length: ETHEREAL_TOTAL_SLIDES }, (_, i) => {
      const s = bySlide.get(i) ?? { count: 0, total: 0 };
      return { slideIndex: i, viewCount: s.count, totalTimeSeconds: s.total, avgTimeSeconds: s.count > 0 ? Math.round(s.total / s.count) : 0 };
    });
  }

  async getEtherealSlideAggregateBreakdown(): Promise<Array<{ slideIndex: number; viewCount: number; totalTimeSeconds: number; avgTimeSeconds: number; investorCount: number }>> {
    const ETHEREAL_TOTAL_SLIDES = 15;
    // Aggregate across all views (all tokens/investors)
    const views = await db.select().from(etherealPitchDeckViews);
    // Track per-slide stats and unique investor (token) counts
    const bySlide = new Map<number, { count: number; total: number; tokens: Set<string> }>();
    for (const v of views) {
      const s = bySlide.get(v.slideIndex) ?? { count: 0, total: 0, tokens: new Set<string>() };
      s.count++;
      s.total += v.timeSpentSeconds ?? 0;
      s.tokens.add(v.token);
      bySlide.set(v.slideIndex, s);
    }
    return Array.from({ length: ETHEREAL_TOTAL_SLIDES }, (_, i) => {
      const s = bySlide.get(i) ?? { count: 0, total: 0, tokens: new Set<string>() };
      return {
        slideIndex: i,
        viewCount: s.count,
        totalTimeSeconds: s.total,
        avgTimeSeconds: s.count > 0 ? Math.round(s.total / s.count) : 0,
        investorCount: s.tokens.size,
      };
    });
  }

  // ── Ethereal Data Room Downloads ─────────────────────────────────────────────

  async logEtherealDataRoomDownload(data: InsertEtherealDataRoomDownload): Promise<EtherealDataRoomDownload> {
    const [row] = await db.insert(etherealDataRoomDownloads).values(data).returning();
    return row;
  }

  async getEtherealDataRoomDownloadsByRequestId(requestId: string): Promise<EtherealDataRoomDownload[]> {
    return db.select().from(etherealDataRoomDownloads)
      .where(eq(etherealDataRoomDownloads.requestId, requestId))
      .orderBy(desc(etherealDataRoomDownloads.downloadedAt));
  }

  // ── CRM: Deals ──────────────────────────────────────────────────────────────
  async getAllDeals(): Promise<any[]> {
    const rows = await db.execute(
      sql`SELECT id, name, slug, description, brevo_list_id AS "brevoListId", brevo_automation_id AS "brevoAutomationId", active, created_at AS "createdAt" FROM deals ORDER BY created_at ASC`
    );
    return rows.rows as any[];
  }

  async getDealBySlug(slug: string): Promise<any | undefined> {
    const rows = await db.execute(
      sql`SELECT id, name, slug, description, brevo_list_id AS "brevoListId", active FROM deals WHERE slug = ${slug} LIMIT 1`
    );
    return rows.rows[0] as any | undefined;
  }

  // ── CRM: Contact upsert & deal tagging ──────────────────────────────────────
  async upsertContactFromLead(data: ContactLeadUpsert): Promise<Contact> {
    const existing = await this.getContactByEmail(data.email);
    if (existing) {
      const updates: Partial<InsertContact> = {};
      if (data.firstName && !existing.firstName) updates.firstName = data.firstName;
      if (data.lastName && !existing.lastName) updates.lastName = data.lastName;
      if (data.phone && !existing.phone) updates.phone = data.phone;
      if (data.company && !existing.company) updates.company = data.company;
      if (data.country && !existing.country) updates.country = data.country;
      if (data.city && !existing.city) updates.city = data.city;
      if (data.jobTitle && !existing.jobTitle) updates.jobTitle = data.jobTitle;
      if (data.linkedInUrl && !existing.linkedInUrl) updates.linkedInUrl = data.linkedInUrl;
      // Provenance: first known source wins (a form lead stays a form lead),
      // but contacts with no recorded source get stamped by external syncs.
      if (data.source && !existing.source) updates.source = data.source;
      // Stamp sync metadata only the first time an external sync sees this
      // contact — avoids rewriting raw_data for every row on daily re-syncs.
      if (data.syncedAt && !existing.syncedAt) {
        updates.syncedAt = data.syncedAt;
        if (data.rawData !== undefined) updates.rawData = data.rawData;
      }
      if (Object.keys(updates).length > 0) return this.updateContact(existing.id, updates);
      return existing;
    }
    return this.createContact({
      email: data.email,
      firstName: data.firstName ?? null,
      lastName: data.lastName ?? null,
      phone: data.phone ?? null,
      company: data.company ?? null,
      country: data.country ?? null,
      city: data.city ?? null,
      jobTitle: data.jobTitle ?? null,
      linkedInUrl: data.linkedInUrl ?? null,
      source: data.source ?? null,
      rawData: data.rawData ?? null,
      syncedAt: data.syncedAt ?? null,
      leadStatus: "new",
    });
  }

  async upsertContactsFromLeads(data: ContactLeadUpsert[]): Promise<number> {
    if (data.length === 0) return 0;

    const rows: InsertContact[] = data.map((item) => ({
      email: item.email,
      firstName: item.firstName ?? null,
      lastName: item.lastName ?? null,
      phone: item.phone ?? null,
      company: item.company ?? null,
      country: item.country ?? null,
      city: item.city ?? null,
      jobTitle: item.jobTitle ?? null,
      linkedInUrl: item.linkedInUrl ?? null,
      source: item.source ?? null,
      rawData: item.rawData ?? null,
      syncedAt: item.syncedAt ?? null,
      leadStatus: "new",
    }));

    const changed = await db
      .insert(contacts)
      .values(rows)
      .onConflictDoUpdate({
        target: contacts.email,
        set: {
          firstName: sql`COALESCE(${contacts.firstName}, excluded.first_name)`,
          lastName: sql`COALESCE(${contacts.lastName}, excluded.last_name)`,
          phone: sql`COALESCE(${contacts.phone}, excluded.phone)`,
          company: sql`COALESCE(${contacts.company}, excluded.company)`,
          country: sql`COALESCE(${contacts.country}, excluded.country)`,
          city: sql`COALESCE(${contacts.city}, excluded.city)`,
          jobTitle: sql`COALESCE(${contacts.jobTitle}, excluded.job_title)`,
          linkedInUrl: sql`COALESCE(${contacts.linkedInUrl}, excluded.linkedin_url)`,
          source: sql`COALESCE(${contacts.source}, excluded.source)`,
          rawData: sql`CASE WHEN ${contacts.rawData}::jsonb IS DISTINCT FROM excluded.raw_data::jsonb THEN excluded.raw_data ELSE ${contacts.rawData} END`,
          syncedAt: sql`CASE WHEN ${contacts.rawData}::jsonb IS DISTINCT FROM excluded.raw_data::jsonb THEN excluded.synced_at ELSE ${contacts.syncedAt} END`,
        },
        setWhere: sql`
          (${contacts.firstName} IS NULL AND excluded.first_name IS NOT NULL)
          OR (${contacts.lastName} IS NULL AND excluded.last_name IS NOT NULL)
          OR (${contacts.phone} IS NULL AND excluded.phone IS NOT NULL)
          OR (${contacts.company} IS NULL AND excluded.company IS NOT NULL)
          OR (${contacts.country} IS NULL AND excluded.country IS NOT NULL)
          OR (${contacts.city} IS NULL AND excluded.city IS NOT NULL)
          OR (${contacts.jobTitle} IS NULL AND excluded.job_title IS NOT NULL)
          OR (${contacts.linkedInUrl} IS NULL AND excluded.linkedin_url IS NOT NULL)
          OR (${contacts.source} IS NULL AND excluded.source IS NOT NULL)
          OR ${contacts.rawData}::jsonb IS DISTINCT FROM excluded.raw_data::jsonb
        `,
      })
      .returning({ id: contacts.id });

    return changed.length;
  }

  async tagContactWithDeal(contactId: string, dealId: string, source: string): Promise<void> {
    await db.execute(
      sql`INSERT INTO contact_deals (contact_id, deal_id, source) VALUES (${contactId}, ${dealId}, ${source}) ON CONFLICT (contact_id, deal_id) DO NOTHING`
    );
  }

  async getContactsWithDeals(opts: { dealSlug?: string; source?: string; search?: string; limit: number; offset: number }) {
    const { dealSlug, source, search, limit, offset } = opts;

    // Build base query with drizzle — fetch all matching contacts then paginate in JS
    // for simplicity given admin-only + modest dataset
    let allContacts = await this.getAllContacts(10000);

    // Apply deal-slug filter
    if (dealSlug) {
      const dealQ = await db.execute(
        sql`SELECT cd.contact_id FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE d.slug = ${dealSlug}`
      );
      const ids = new Set((dealQ.rows as any[]).map((r: any) => r.contact_id));
      allContacts = allContacts.filter((c) => ids.has(c.id));
    }

    // Apply source filter
    if (source) {
      const srcQ = await db.execute(
        sql`SELECT DISTINCT contact_id FROM contact_deals WHERE source = ${source}`
      );
      const ids = new Set((srcQ.rows as any[]).map((r: any) => r.contact_id));
      allContacts = allContacts.filter((c) => ids.has(c.id));
    }

    // Apply search filter
    if (search) {
      const q = search.toLowerCase();
      allContacts = allContacts.filter((c) =>
        [c.email, c.firstName, c.lastName, c.company].some((f) => f?.toLowerCase().includes(q))
      );
    }

    const total = allContacts.length;
    const pageContacts = allContacts.slice(offset, offset + limit);
    const contactIds = pageContacts.map((c) => c.id);

    let dealTags: any[] = [];
    if (contactIds.length > 0) {
      const dealsQ = await db.execute(
        sql`SELECT cd.contact_id, d.name AS deal_name, d.slug AS deal_slug, cd.source, cd.created_at AS tagged_at FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE cd.contact_id = ANY(${contactIds})`
      );
      dealTags = dealsQ.rows as any[];
    }

    const contactsWithDeals = pageContacts.map((c) => ({
      ...c,
      deals: dealTags
        .filter((d: any) => d.contact_id === c.id)
        .map((d: any) => ({ dealName: d.deal_name, dealSlug: d.deal_slug, source: d.source, taggedAt: d.tagged_at })),
    }));
    return { contacts: contactsWithDeals, total };
  }

  async getCrmStats() {
    const totalContactsQ = await db.execute(sql`SELECT COUNT(*) as count FROM contacts`);
    const totalCampaignsQ = await db.execute(sql`SELECT COUNT(*) as count FROM email_campaigns`);
    const byDealQ = await db.execute(
      sql`SELECT d.name AS deal_name, d.slug AS deal_slug, COUNT(cd.contact_id) AS count FROM deals d LEFT JOIN contact_deals cd ON cd.deal_id = d.id GROUP BY d.id, d.name, d.slug ORDER BY d.created_at ASC`
    );
    const recentQ = await db.execute(sql`SELECT * FROM contacts ORDER BY created_at DESC LIMIT 5`);
    return {
      totalContacts: parseInt((totalContactsQ.rows[0] as any).count, 10),
      totalCampaigns: parseInt((totalCampaignsQ.rows[0] as any).count, 10),
      byDeal: (byDealQ.rows as any[]).map((r: any) => ({ dealName: r.deal_name, dealSlug: r.deal_slug, count: parseInt(r.count, 10) })),
      recentContacts: (recentQ.rows as any[]).map((r) => this.normalizeContactRow(r)),
    };
  }

  // ── Client portal users ─────────────────────────────────────────────────────
  async createClientUser(data: { email: string; passwordHash: string; name?: string | null }): Promise<ClientUser> {
    const [row] = await db.insert(clientUsers).values({
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      name: data.name ?? null,
    }).returning();
    return row;
  }

  async getClientUserById(id: string): Promise<ClientUser | undefined> {
    const [row] = await db.select().from(clientUsers).where(eq(clientUsers.id, id));
    return row || undefined;
  }

  async getClientUserByEmail(email: string): Promise<ClientUser | undefined> {
    const [row] = await db.select().from(clientUsers).where(eq(clientUsers.email, email.toLowerCase().trim()));
    return row || undefined;
  }

  async updateClientUser(id: string, data: Partial<Pick<ClientUser, "passwordHash" | "name" | "active" | "lastLoginAt">>): Promise<ClientUser> {
    const [row] = await db.update(clientUsers).set(data).where(eq(clientUsers.id, id)).returning();
    return row;
  }

  async deleteClientUser(id: string): Promise<void> {
    await db.delete(clientUserDeals).where(eq(clientUserDeals.clientUserId, id));
    await db.delete(clientUsers).where(eq(clientUsers.id, id));
  }

  async getAllClientUsers(): Promise<Array<ClientUser & { deals: Array<{ dealName: string; dealSlug: string }> }>> {
    const rows = await db.select().from(clientUsers).orderBy(desc(clientUsers.createdAt));
    const mapQ = await db.execute(
      sql`SELECT cud.client_user_id, d.name AS deal_name, d.slug AS deal_slug FROM client_user_deals cud JOIN deals d ON d.id = cud.deal_id`
    );
    const mapRows = mapQ.rows as any[];
    return rows.map((u) => ({
      ...u,
      deals: mapRows
        .filter((m) => m.client_user_id === u.id)
        .map((m) => ({ dealName: m.deal_name, dealSlug: m.deal_slug })),
    }));
  }

  async setClientUserDeals(clientUserId: string, dealIds: string[]): Promise<void> {
    await db.delete(clientUserDeals).where(eq(clientUserDeals.clientUserId, clientUserId));
    if (dealIds.length > 0) {
      await db.insert(clientUserDeals).values(dealIds.map((dealId) => ({ clientUserId, dealId })));
    }
  }

  async getClientUserDeals(clientUserId: string): Promise<Array<{ id: string; name: string; slug: string }>> {
    const q = await db.execute(
      sql`SELECT d.id, d.name, d.slug FROM client_user_deals cud JOIN deals d ON d.id = cud.deal_id WHERE cud.client_user_id = ${clientUserId} ORDER BY d.created_at ASC`
    );
    return (q.rows as any[]).map((r) => ({ id: r.id, name: r.name, slug: r.slug }));
  }

  async getClientScopedStats(dealIds: string[]): Promise<{ totalLeads: number; byDeal: Array<{ dealName: string; dealSlug: string; count: number }>; bySource: Array<{ source: string; count: number }>; recentContacts: Contact[] }> {
    if (dealIds.length === 0) {
      return { totalLeads: 0, byDeal: [], bySource: [], recentContacts: [] };
    }
    const totalQ = await db.execute(
      sql`SELECT COUNT(DISTINCT cd.contact_id) AS count FROM contact_deals cd WHERE cd.deal_id IN (${inList(dealIds)})`
    );
    const byDealQ = await db.execute(
      sql`SELECT d.name AS deal_name, d.slug AS deal_slug, COUNT(DISTINCT cd.contact_id) AS count FROM deals d LEFT JOIN contact_deals cd ON cd.deal_id = d.id WHERE d.id IN (${inList(dealIds)}) GROUP BY d.id, d.name, d.slug ORDER BY d.created_at ASC`
    );
    const bySourceQ = await db.execute(
      sql`SELECT cd.source, COUNT(DISTINCT cd.contact_id) AS count FROM contact_deals cd WHERE cd.deal_id IN (${inList(dealIds)}) GROUP BY cd.source ORDER BY count DESC`
    );
    const recentQ = await db.execute(
      sql`SELECT c.* FROM contacts c WHERE c.id IN (SELECT DISTINCT contact_id FROM contact_deals WHERE deal_id IN (${inList(dealIds)})) ORDER BY c.created_at DESC LIMIT 5`
    );
    return {
      totalLeads: parseInt((totalQ.rows[0] as any).count, 10),
      byDeal: (byDealQ.rows as any[]).map((r) => ({ dealName: r.deal_name, dealSlug: r.deal_slug, count: parseInt(r.count, 10) })),
      bySource: (bySourceQ.rows as any[]).map((r) => ({ source: r.source, count: parseInt(r.count, 10) })),
      recentContacts: (recentQ.rows as any[]).map((r) => this.normalizeContactRow(r)),
    };
  }

  async getClientScopedContacts(opts: { dealIds: string[]; dealSlug?: string; search?: string; limit: number; offset: number }) {
    const { dealIds, dealSlug, search, limit, offset } = opts;
    if (dealIds.length === 0) return { contacts: [], total: 0 };

    // Optional narrowing by one of the client's own deals (validated against permitted set)
    let scopedDealIds = dealIds;
    if (dealSlug) {
      const dq = await db.execute(sql`SELECT id FROM deals WHERE slug = ${dealSlug}`);
      const requested = (dq.rows[0] as any)?.id;
      scopedDealIds = requested && dealIds.includes(requested) ? [requested] : [];
      if (scopedDealIds.length === 0) return { contacts: [], total: 0 };
    }

    // SQL-side scoping, search, count and pagination
    const searchClause = search
      ? sql` AND (c.email ILIKE ${"%" + search + "%"} OR c.first_name ILIKE ${"%" + search + "%"} OR c.last_name ILIKE ${"%" + search + "%"} OR c.company ILIKE ${"%" + search + "%"})`
      : sql``;
    const baseWhere = sql`EXISTS (SELECT 1 FROM contact_deals cd WHERE cd.contact_id = c.id AND cd.deal_id IN (${inList(scopedDealIds)}))${searchClause}`;

    const countQ = await db.execute(sql`SELECT COUNT(*) AS count FROM contacts c WHERE ${baseWhere}`);
    const total = parseInt((countQ.rows[0] as any).count, 10);
    if (total === 0) return { contacts: [], total: 0 };

    const pageQ = await db.execute(
      sql`SELECT c.* FROM contacts c WHERE ${baseWhere} ORDER BY c.created_at DESC LIMIT ${limit} OFFSET ${offset}`
    );
    const page = pageQ.rows as any[];
    const pageIds = page.map((c: any) => c.id);

    let dealTags: any[] = [];
    if (pageIds.length > 0) {
      const dealsQ = await db.execute(
        sql`SELECT cd.contact_id, d.name AS deal_name, d.slug AS deal_slug, cd.source, cd.created_at AS tagged_at FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE cd.contact_id IN (${inList(pageIds)}) AND cd.deal_id IN (${inList(scopedDealIds)})`
      );
      dealTags = dealsQ.rows as any[];
    }

    const contacts = page.map((c: any) => ({
      ...(this.normalizeContactRow(c)),
      deals: dealTags
        .filter((d) => d.contact_id === c.id)
        .map((d) => ({ dealName: d.deal_name, dealSlug: d.deal_slug, source: d.source, taggedAt: d.tagged_at })),
    }));
    return { contacts, total };
  }

  async getClientScopedContactById(dealIds: string[], contactId: string) {
    if (dealIds.length === 0) return undefined;
    const q = await db.execute(
      sql`SELECT c.* FROM contacts c WHERE c.id = ${contactId} AND EXISTS (SELECT 1 FROM contact_deals cd WHERE cd.contact_id = c.id AND cd.deal_id IN (${inList(dealIds)}))`
    );
    const row = q.rows[0] as any;
    if (!row) return undefined;
    const dealsQ = await db.execute(
      sql`SELECT d.name AS deal_name, d.slug AS deal_slug, cd.source, cd.created_at AS tagged_at FROM contact_deals cd JOIN deals d ON d.id = cd.deal_id WHERE cd.contact_id = ${contactId} AND cd.deal_id IN (${inList(dealIds)})`
    );
    return {
      ...this.normalizeContactRow(row),
      deals: (dealsQ.rows as any[]).map((d) => ({ dealName: d.deal_name, dealSlug: d.deal_slug, source: d.source, taggedAt: d.tagged_at })),
    };
  }

  // Raw SQL rows come back snake_case; normalize to the drizzle camelCase Contact shape
  private normalizeContactRow(r: any): Contact {
    if (r.firstName !== undefined || r.first_name === undefined) return r as Contact;
    return {
      ...r,
      firstName: r.first_name,
      lastName: r.last_name,
      hubspotContactId: r.hubspot_contact_id,
      lastSyncedAt: r.last_synced_at,
      marketingEmailsBounced: r.marketing_emails_bounced,
      leadStatus: r.lead_status,
      favoriteContent: r.favorite_content,
      marketingOptIn: r.marketing_opt_in,
      lastEmailReceived: r.last_email_received,
      resendContactId: r.resend_contact_id,
      resendAudienceId: r.resend_audience_id,
      bounceStatus: r.bounce_status,
      deliveryStatus: r.delivery_status,
      lastResendSync: r.last_resend_sync,
      surfeEnrichedAt: r.surfe_enriched_at,
      surfeEnrichmentStatus: r.surfe_enrichment_status,
      jobTitle: r.job_title,
      linkedInUrl: r.linkedin_url,
      countryCode: r.country_code,
      createdAt: r.created_at,
    } as Contact;
  }
}

export const storage = new DatabaseStorage();
