import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, json, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const investorEnquiries = pgTable("investor_enquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  investmentAmount: text("investment_amount").notNull(),
  message: text("message"),
  browserType: text("browser_type"),
  country: text("country"),
  city: text("city"),
  referralSource: text("referral_source"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  referrer: text("referrer"),
  submittedAt: timestamp("submitted_at").notNull().default(sql`now()`),
});

export const insertInvestorEnquirySchema = createInsertSchema(investorEnquiries).omit({
  id: true,
  submittedAt: true,
}).extend({
  email: z.string()
    .email("Invalid email format")
    .refine((email) => {
      // Block exact disposable email domains (avoid false positives)
      const disposableDomains = [
        'tempmail.com', 'throwaway.email', 'guerrillamail.com', 'mailinator.com', 
        '10minutemail.com', 'fakeinbox.com', 'trashmail.com', 'yopmail.com',
        'sharklasers.com', 'spam4.me', 'grr.la', 'maildrop.com'
      ];
      const domain = email.split('@')[1]?.toLowerCase();
      return !disposableDomains.includes(domain);
    }, "Please use a valid business or personal email address"),
  phone: z.string()
    .transform((val) => val.replace(/[\s\-()]/g, '')) // Strip spaces, dashes, parentheses
    .pipe(
      z.string()
        .regex(
          /^\+[1-9]\d{7,14}$/,
          "Phone must include country code (e.g., +61 for Australia, +1 for USA)"
        )
    ),
});

export type InsertInvestorEnquiry = z.infer<typeof insertInvestorEnquirySchema>;
export type InvestorEnquiry = typeof investorEnquiries.$inferSelect;

export const shareEvents = pgTable("share_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  browserType: text("browser_type"),
  country: text("country"),
  city: text("city"),
  platform: text("platform"),
  sharedAt: timestamp("shared_at").notNull().default(sql`now()`),
});

export const insertShareEventSchema = createInsertSchema(shareEvents).omit({
  id: true,
  sharedAt: true,
});

export type InsertShareEvent = z.infer<typeof insertShareEventSchema>;
export type ShareEvent = typeof shareEvents.$inferSelect;

// Email Marketing Tables
export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  phone: text("phone"),
  mobile: text("mobile"),
  // HubSpot sync fields
  hubspotContactId: text("hubspot_contact_id"),
  lastSyncedAt: timestamp("last_synced_at"),
  marketingEmailsBounced: integer("marketing_emails_bounced").default(0),
  leadStatus: text("lead_status"), // e.g., 'new', 'qualified', 'contacted'
  favoriteContent: text("favorite_content"),
  marketingOptIn: boolean("marketing_opt_in").default(false),
  lastEmailReceived: timestamp("last_email_received"),
  unsubscribed: boolean("unsubscribed").default(false),
  // Resend sync fields
  resendContactId: text("resend_contact_id"),
  resendAudienceId: text("resend_audience_id"),
  bounceStatus: text("bounce_status"), // 'none', 'soft', 'hard'
  deliveryStatus: text("delivery_status"), // 'delivered', 'bounced', 'complained', 'failed'
  lastResendSync: timestamp("last_resend_sync"),
  // Surfe enrichment fields
  surfeEnrichedAt: timestamp("surfe_enriched_at"),
  surfeEnrichmentStatus: text("surfe_enrichment_status"), // 'pending', 'completed', 'failed', 'not_enriched'
  company: text("company"),
  jobTitle: text("job_title"),
  linkedInUrl: text("linkedin_url"),
  address: text("address"),
  country: text("country"), // Derived from phone country code or IP geolocation
  countryCode: text("country_code"), // ISO 2-letter country code (e.g., 'AU', 'US')
  city: text("city"), // City from address or IP geolocation
  // Central-CRM provenance fields
  source: text("source"), // 'surfe' | 'folk' | 'form-spartan' | 'form-ethereal' | ...
  rawData: json("raw_data"), // Raw payload from the external system (Folk/Surfe)
  syncedAt: timestamp("synced_at"), // Last time this contact was synced from an external source
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
}, (table) => [
  index("idx_contacts_source_email").on(sql`(COALESCE(${table.source}, ''))`, table.email),
]);

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
});

export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;

export const emailCampaigns = pgTable("email_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  htmlContent: text("html_content").notNull(),
  textContent: text("text_content"),
  fromName: text("from_name").notNull(),
  fromEmail: text("from_email").notNull(),
  status: text("status").notNull().default("draft"), // draft, scheduled, sending, sent, paused
  isTemplate: boolean("is_template").default(false),
  scheduledAt: timestamp("scheduled_at"),
  sentAt: timestamp("sent_at"),
  // Audience targeting
  audienceId: varchar("audience_id"), // Reference to audiences table (optional - if null, uses default audience)
  // Resend Broadcasts integration
  resendBroadcastId: text("resend_broadcast_id"), // Resend broadcast ID
  resendAudienceId: text("resend_audience_id"), // Resend audience ID used for sending
  // Analytics from Resend
  totalRecipients: integer("total_recipients").default(0),
  delivered: integer("delivered").default(0),
  opened: integer("opened").default(0),
  clicked: integer("clicked").default(0),
  bounced: integer("bounced").default(0),
  complained: integer("complained").default(0),
  lastSyncedAt: timestamp("last_synced_at"), // Last time we fetched stats from Resend
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertEmailCampaignSchema = createInsertSchema(emailCampaigns).omit({
  id: true,
  createdAt: true,
});

export type InsertEmailCampaign = z.infer<typeof insertEmailCampaignSchema>;
export type EmailCampaign = typeof emailCampaigns.$inferSelect;

export const emailSends = pgTable("email_sends", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull(),
  contactId: varchar("contact_id").notNull(),
  status: text("status").notNull().default("pending"), // pending, sent, failed, bounced
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  openedAt: timestamp("opened_at"),
  clickedAt: timestamp("clicked_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertEmailSendSchema = createInsertSchema(emailSends).omit({
  id: true,
  createdAt: true,
});

export type InsertEmailSend = z.infer<typeof insertEmailSendSchema>;
export type EmailSend = typeof emailSends.$inferSelect;

export const emailEvents = pgTable("email_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  emailSendId: varchar("email_send_id").notNull(),
  eventType: text("event_type").notNull(), // open, click, unsubscribe, spam
  clickedUrl: text("clicked_url"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertEmailEventSchema = createInsertSchema(emailEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertEmailEvent = z.infer<typeof insertEmailEventSchema>;
export type EmailEvent = typeof emailEvents.$inferSelect;

export const automations = pgTable("automations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  triggerType: text("trigger_type").notNull(), // email_opened, link_clicked, page_visited, time_delay
  triggerConfig: json("trigger_config"), // e.g., { "campaignId": "...", "url": "...", "delayMinutes": 60 }
  actionType: text("action_type").notNull(), // send_email, tag_contact, update_field
  actionConfig: json("action_config"), // e.g., { "emailCampaignId": "...", "tagName": "..." }
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertAutomationSchema = createInsertSchema(automations).omit({
  id: true,
  createdAt: true,
});

export type InsertAutomation = z.infer<typeof insertAutomationSchema>;
export type Automation = typeof automations.$inferSelect;

// Settings table for admin configuration
export const settings = pgTable("settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertSettingSchema = createInsertSchema(settings).omit({
  id: true,
  updatedAt: true,
});

export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type Setting = typeof settings.$inferSelect;

// Sender Addresses table for multiple email sending domains
export const senderAddresses = pgTable("sender_addresses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Display name (e.g., "VTNAM Sports Management")
  email: text("email").notNull().unique(), // Email address (e.g., "dp@spartancapital.com.au")
  domain: text("domain").notNull(), // Domain extracted from email
  isDefault: boolean("is_default").default(false), // Default sender for campaigns
  isVerified: boolean("is_verified").default(false), // Email domain verified
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertSenderAddressSchema = createInsertSchema(senderAddresses).omit({
  id: true,
  createdAt: true,
});

export type InsertSenderAddress = z.infer<typeof insertSenderAddressSchema>;
export type SenderAddress = typeof senderAddresses.$inferSelect;

// OAuth Connections table for Google and Facebook API authentication
export const oauthConnections = pgTable("oauth_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  provider: text("provider").notNull(), // 'google' or 'facebook'
  accountId: text("account_id"), // External account identifier
  scope: text("scope").notNull(), // OAuth scopes granted
  authStateSecret: text("auth_state_secret"), // PKCE verifier or state token
  accessTokenEncrypted: text("access_token_encrypted").notNull(), // Encrypted access token
  refreshTokenEncrypted: text("refresh_token_encrypted"), // Encrypted refresh token
  expiresAt: timestamp("expires_at").notNull(), // Token expiration time
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  linkedAdminUser: text("linked_admin_user"), // Admin user who connected
});

export const insertOAuthConnectionSchema = createInsertSchema(oauthConnections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertOAuthConnection = z.infer<typeof insertOAuthConnectionSchema>;
export type OAuthConnection = typeof oauthConnections.$inferSelect;

// Contact Lists for segmentation and targeted campaigns
export const contactLists = pgTable("contact_lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  filterCriteria: json("filter_criteria"), // e.g., { "emailDomain": "@gmail.com", "tags": ["investor"] }
  contactCount: integer("contact_count").default(0),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertContactListSchema = createInsertSchema(contactLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertContactList = z.infer<typeof insertContactListSchema>;
export type ContactList = typeof contactLists.$inferSelect;

// Many-to-many relationship between contacts and lists
export const contactListMembers = pgTable("contact_list_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listId: varchar("list_id").notNull(),
  contactId: varchar("contact_id").notNull(),
  addedAt: timestamp("added_at").notNull().default(sql`now()`),
});

export const insertContactListMemberSchema = createInsertSchema(contactListMembers).omit({
  id: true,
  addedAt: true,
});

export type InsertContactListMember = z.infer<typeof insertContactListMemberSchema>;
export type ContactListMember = typeof contactListMembers.$inferSelect;

// Workflow Automation System
export const workflows = pgTable("workflows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  triggerType: text("trigger_type").notNull(), // contact_created, email_sent, email_opened, email_clicked, campaign_sent, time_based
  triggerConfig: json("trigger_config"), // e.g., { "campaignId": "...", "linkUrl": "...", "listId": "..." }
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertWorkflowSchema = createInsertSchema(workflows).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWorkflow = z.infer<typeof insertWorkflowSchema>;
export type Workflow = typeof workflows.$inferSelect;

// Workflow Steps (actions in a sequence)
export const workflowSteps = pgTable("workflow_steps", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowId: varchar("workflow_id").notNull(),
  stepOrder: integer("step_order").notNull(), // 1, 2, 3...
  stepType: text("step_type").notNull(), // send_email, delay, condition, update_contact, add_to_list, remove_from_list
  stepConfig: json("step_config"), // e.g., { "campaignId": "...", "delayDays": 3, "delayHours": 2, "fieldName": "..." }
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertWorkflowStepSchema = createInsertSchema(workflowSteps).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkflowStep = z.infer<typeof insertWorkflowStepSchema>;
export type WorkflowStep = typeof workflowSteps.$inferSelect;

// Workflow Executions (track when workflows are triggered)
export const workflowExecutions = pgTable("workflow_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  workflowId: varchar("workflow_id").notNull(),
  contactId: varchar("contact_id").notNull(),
  status: text("status").notNull().default("running"), // running, completed, failed, cancelled
  currentStepId: varchar("current_step_id"), // Which step is currently executing
  startedAt: timestamp("started_at").notNull().default(sql`now()`),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"),
});

export const insertWorkflowExecutionSchema = createInsertSchema(workflowExecutions).omit({
  id: true,
  startedAt: true,
});

export type InsertWorkflowExecution = z.infer<typeof insertWorkflowExecutionSchema>;
export type WorkflowExecution = typeof workflowExecutions.$inferSelect;

// Workflow Step Executions (track individual step executions with delays)
export const workflowStepExecutions = pgTable("workflow_step_executions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  executionId: varchar("execution_id").notNull(),
  stepId: varchar("step_id").notNull(),
  status: text("status").notNull().default("pending"), // pending, scheduled, completed, failed, skipped
  scheduledFor: timestamp("scheduled_for"), // For delayed steps
  executedAt: timestamp("executed_at"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertWorkflowStepExecutionSchema = createInsertSchema(workflowStepExecutions).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkflowStepExecution = z.infer<typeof insertWorkflowStepExecutionSchema>;
export type WorkflowStepExecution = typeof workflowStepExecutions.$inferSelect;

// Admin Login Logs for security tracking
export const adminLoginLogs = pgTable("admin_login_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  success: boolean("success").notNull(), // Whether login was successful
  ipAddress: text("ip_address"), // IP address of login attempt
  userAgent: text("user_agent"), // Browser/device information
  country: text("country"), // Geographic location
  city: text("city"), // City from IP geolocation
  failureReason: text("failure_reason"), // Reason for failed login (if applicable)
  attemptedAt: timestamp("attempted_at").notNull().default(sql`now()`),
});

export const insertAdminLoginLogSchema = createInsertSchema(adminLoginLogs).omit({
  id: true,
  attemptedAt: true,
});

export type InsertAdminLoginLog = z.infer<typeof insertAdminLoginLogSchema>;
export type AdminLoginLog = typeof adminLoginLogs.$inferSelect;

// Social Media Platform Accounts
export const socialMediaAccounts = pgTable("social_media_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platform: text("platform").notNull(), // 'twitter', 'facebook', 'linkedin'
  accountName: text("account_name").notNull(), // Display name for the account
  accountId: text("account_id"), // Platform-specific account ID
  isActive: boolean("is_active").notNull().default(true),
  // Credentials stored securely in environment variables
  // This table just tracks which accounts are configured
  lastUsed: timestamp("last_used"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertSocialMediaAccountSchema = createInsertSchema(socialMediaAccounts).omit({
  id: true,
  createdAt: true,
});

export type InsertSocialMediaAccount = z.infer<typeof insertSocialMediaAccountSchema>;
export type SocialMediaAccount = typeof socialMediaAccounts.$inferSelect;

// Social Media Posts
export const socialMediaPosts = pgTable("social_media_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  content: text("content").notNull(), // Post text content
  mediaUrls: json("media_urls"), // Array of image/video URLs
  platforms: json("platforms").notNull(), // Array: ['twitter', 'facebook', 'linkedin']
  campaignId: varchar("campaign_id"), // Optional: link to email campaign
  status: text("status").notNull().default("draft"), // draft, scheduled, posted, failed
  // Platform-specific post IDs after posting
  twitterPostId: text("twitter_post_id"),
  facebookPostId: text("facebook_post_id"),
  linkedinPostId: text("linkedin_post_id"),
  // Error tracking
  errorMessage: text("error_message"),
  // Timestamps
  scheduledFor: timestamp("scheduled_for"),
  postedAt: timestamp("posted_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertSocialMediaPostSchema = createInsertSchema(socialMediaPosts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  content: z.string().min(1, "Post content is required").max(3000, "Content too long (max 3000 characters)"),
  platforms: z.array(z.enum(['twitter', 'facebook', 'linkedin'])).min(1, "Select at least one platform"),
});

export type InsertSocialMediaPost = z.infer<typeof insertSocialMediaPostSchema>;
export type SocialMediaPost = typeof socialMediaPosts.$inferSelect;

// Social Media Schedules (for recurring posts)
export const socialMediaSchedules = pgTable("social_media_schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id"), // Optional: link to template post
  content: text("content").notNull(),
  mediaUrls: json("media_urls"),
  platforms: json("platforms").notNull(),
  // Scheduling options
  frequency: text("frequency").notNull(), // 'once', 'daily', 'weekly', 'monthly'
  dayOfWeek: integer("day_of_week"), // 0-6 for weekly (0=Sunday)
  dayOfMonth: integer("day_of_month"), // 1-31 for monthly
  timeOfDay: text("time_of_day").notNull(), // HH:MM format
  timezone: text("timezone").notNull().default("Australia/Sydney"),
  // Active status and limits
  isActive: boolean("is_active").notNull().default(true),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"), // Optional: when to stop recurring
  maxPosts: integer("max_posts"), // Optional: limit number of posts
  postsCreated: integer("posts_created").notNull().default(0),
  // Metadata
  lastRun: timestamp("last_run"),
  nextRun: timestamp("next_run"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

export const insertSocialMediaScheduleSchema = createInsertSchema(socialMediaSchedules).omit({
  id: true,
  createdAt: true,
  postsCreated: true,
}).extend({
  frequency: z.enum(['once', 'daily', 'weekly', 'monthly']),
  content: z.string().min(1, "Post content is required").max(3000, "Content too long"),
  platforms: z.array(z.enum(['twitter', 'facebook', 'linkedin'])).min(1, "Select at least one platform"),
  timeOfDay: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid time format (use HH:MM)"),
});

export type InsertSocialMediaSchedule = z.infer<typeof insertSocialMediaScheduleSchema>;
export type SocialMediaSchedule = typeof socialMediaSchedules.$inferSelect;

// Analytics Cache for storing API responses from advertising platforms
export const analyticsCache = pgTable("analytics_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platform: text("platform").notNull(), // 'google_analytics', 'google_ads', 'facebook_ads', 'linkedin_ads'
  dataType: text("data_type").notNull(), // 'overview', 'campaigns', 'performance', etc.
  dateRange: text("date_range").notNull(), // e.g., 'last_7_days', 'last_30_days', '2024-01-01_2024-01-31'
  data: json("data").notNull(), // Cached API response
  expiresAt: timestamp("expires_at").notNull(), // When this cache entry should be refreshed
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertAnalyticsCacheSchema = createInsertSchema(analyticsCache).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAnalyticsCache = z.infer<typeof insertAnalyticsCacheSchema>;
export type AnalyticsCache = typeof analyticsCache.$inferSelect;

// Resend Audiences for segmentation and targeted campaigns
export const audiences = pgTable("audiences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // Display name (e.g., "VIP Investors", "Newsletter Subscribers")
  description: text("description"),
  resendAudienceId: text("resend_audience_id"), // Resend's audience ID after sync
  contactCount: integer("contact_count").notNull().default(0), // Cached count for performance
  isDefault: boolean("is_default").default(false), // Main audience (backward compatibility)
  lastSyncedAt: timestamp("last_synced_at"), // Last time synced with Resend
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertAudienceSchema = createInsertSchema(audiences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  contactCount: true,
});

export type InsertAudience = z.infer<typeof insertAudienceSchema>;
export type Audience = typeof audiences.$inferSelect;

// Many-to-many relationship between contacts and audiences
export const contactAudiences = pgTable("contact_audiences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contactId: varchar("contact_id").notNull(),
  audienceId: varchar("audience_id").notNull(),
  addedAt: timestamp("added_at").notNull().default(sql`now()`),
});

export const insertContactAudienceSchema = createInsertSchema(contactAudiences).omit({
  id: true,
  addedAt: true,
});

export type InsertContactAudience = z.infer<typeof insertContactAudienceSchema>;
export type ContactAudience = typeof contactAudiences.$inferSelect;

// Pitch Deck View Events
export const pitchDeckViews = pgTable("pitch_deck_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull(),
  slideIndex: integer("slide_index").notNull(),
  timeSpentSeconds: integer("time_spent_seconds"),
  viewedAt: timestamp("viewed_at").notNull().default(sql`now()`),
});

export const insertPitchDeckViewSchema = createInsertSchema(pitchDeckViews).omit({
  id: true,
  viewedAt: true,
});

export type InsertPitchDeckView = z.infer<typeof insertPitchDeckViewSchema>;
export type PitchDeckView = typeof pitchDeckViews.$inferSelect;

// Pitch Deck Access Requests
export const pitchDeckRequests = pgTable("pitch_deck_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  message: text("message"),
  status: text("status").notNull().default("pending"),
  accessToken: text("access_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  emailSent: boolean("email_sent"),
  requestedAt: timestamp("requested_at").notNull().default(sql`now()`),
  reviewedAt: timestamp("reviewed_at"),
});

export const insertPitchDeckRequestSchema = createInsertSchema(pitchDeckRequests).omit({
  id: true,
  status: true,
  accessToken: true,
  requestedAt: true,
  reviewedAt: true,
});

export type InsertPitchDeckRequest = z.infer<typeof insertPitchDeckRequestSchema>;
export type PitchDeckRequest = typeof pitchDeckRequests.$inferSelect;

// Share Application Form Submissions
export const shareApplications = pgTable("share_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Section A — Investment
  investmentAmountUsd: integer("investment_amount_usd").notNull(), // in whole USD
  numberOfUnits: integer("number_of_units").notNull(),
  // Section B — Applicant names
  applicant1Name: text("applicant1_name").notNull(),
  applicant2Name: text("applicant2_name"),
  // Section C — Address
  addressStreet: text("address_street").notNull(),
  addressSuburb: text("address_suburb").notNull(),
  addressCountry: text("address_country").notNull(),
  addressState: text("address_state"),
  addressPostcode: text("address_postcode").notNull(),
  // Section D — Tax
  tfnAbnApplicant1: text("tfn_abn_applicant1"),
  tfnAbnApplicant2: text("tfn_abn_applicant2"),
  // Section F/G — Contact
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  // Declaration
  declarationAccepted: boolean("declaration_accepted").notNull().default(false),
  // Documents (GCS object paths from presigned upload)
  passportPath: text("passport_path"),
  driversLicensePath: text("drivers_license_path"),
  bankTransferPath: text("bank_transfer_path"),
  // Admin
  status: text("status").notNull().default("pending"), // pending | reviewed | approved | rejected
  notes: text("notes"),
  submittedAt: timestamp("submitted_at").notNull().default(sql`now()`),
  reviewedAt: timestamp("reviewed_at"),
});

export const insertShareApplicationSchema = createInsertSchema(shareApplications).omit({
  id: true,
  status: true,
  notes: true,
  submittedAt: true,
  reviewedAt: true,
});

export type InsertShareApplication = z.infer<typeof insertShareApplicationSchema>;
export type ShareApplication = typeof shareApplications.$inferSelect;

// ── Email Templates ───────────────────────────────────────────────────────────
export const emailTemplates = pgTable("email_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;
export type EmailTemplate = typeof emailTemplates.$inferSelect;

// ── Transactional Email Send Log ──────────────────────────────────────────────
export const transactionalEmailSends = pgTable("transactional_email_sends", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  toEmail: text("to_email").notNull(),
  toName: text("to_name"),
  subject: text("subject").notNull(),
  templateId: varchar("template_id"),
  templateName: text("template_name"),
  brevoMessageId: text("brevo_message_id"),
  sentAt: timestamp("sent_at").notNull().default(sql`now()`),
});

export const insertTransactionalEmailSendSchema = createInsertSchema(transactionalEmailSends).omit({
  id: true,
  sentAt: true,
});

export type InsertTransactionalEmailSend = z.infer<typeof insertTransactionalEmailSendSchema>;
export type TransactionalEmailSend = typeof transactionalEmailSends.$inferSelect;

// ── Deals (multi-tenant client registry) ─────────────────────────────────────
export const deals = pgTable("deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  brevoListId: integer("brevo_list_id"),
  brevoAutomationId: text("brevo_automation_id"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});
export type Deal = typeof deals.$inferSelect;
export type InsertDeal = typeof deals.$inferInsert;

// ── Contact–Deal junction ─────────────────────────────────────────────────────
export const contactDeals = pgTable("contact_deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  contactId: varchar("contact_id").notNull(),
  dealId: varchar("deal_id").notNull(),
  source: text("source").notNull().default("form"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});
export type ContactDeal = typeof contactDeals.$inferSelect;
export type InsertContactDeal = typeof contactDeals.$inferInsert;

// ── Ethereal.AI tables ────────────────────────────────────────────────────────

export const etherealEnquiries = pgTable("ethereal_enquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  investmentAmount: text("investment_amount").notNull(),
  message: text("message"),
  browserType: text("browser_type"),
  country: text("country"),
  city: text("city"),
  referralSource: text("referral_source"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  referrer: text("referrer"),
  submittedAt: timestamp("submitted_at").notNull().default(sql`now()`),
});

export const insertEtherealEnquirySchema = createInsertSchema(etherealEnquiries).omit({
  id: true,
  submittedAt: true,
});
export type InsertEtherealEnquiry = z.infer<typeof insertEtherealEnquirySchema>;
export type EtherealEnquiry = typeof etherealEnquiries.$inferSelect;

export const etherealPitchDeckRequests = pgTable("ethereal_pitch_deck_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  company: text("company"),
  message: text("message"),
  status: text("status").notNull().default("pending"),
  accessToken: text("access_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  emailSent: boolean("email_sent"),
  kycData: json("kyc_data").$type<Record<string, unknown>>(),
  kycSubmittedAt: timestamp("kyc_submitted_at"),
  requestedAt: timestamp("requested_at").notNull().default(sql`now()`),
  reviewedAt: timestamp("reviewed_at"),
});

export const insertEtherealPitchDeckRequestSchema = createInsertSchema(etherealPitchDeckRequests).omit({
  id: true,
  status: true,
  accessToken: true,
  requestedAt: true,
  reviewedAt: true,
});
export type InsertEtherealPitchDeckRequest = z.infer<typeof insertEtherealPitchDeckRequestSchema>;
export type EtherealPitchDeckRequest = typeof etherealPitchDeckRequests.$inferSelect;

export const etherealPitchDeckViews = pgTable("ethereal_pitch_deck_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull(),
  slideIndex: integer("slide_index").notNull(),
  timeSpentSeconds: integer("time_spent_seconds"),
  viewedAt: timestamp("viewed_at").notNull().default(sql`now()`),
});

export const insertEtherealPitchDeckViewSchema = createInsertSchema(etherealPitchDeckViews).omit({
  id: true,
  viewedAt: true,
});
export type InsertEtherealPitchDeckView = z.infer<typeof insertEtherealPitchDeckViewSchema>;
export type EtherealPitchDeckView = typeof etherealPitchDeckViews.$inferSelect;

// ── Ethereal Data Room Download Log ──────────────────────────────────────────
export const etherealDataRoomDownloads = pgTable("ethereal_data_room_downloads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requestId: varchar("request_id").notNull(), // FK to ethereal_pitch_deck_requests.id
  investorName: text("investor_name").notNull(),
  investorEmail: text("investor_email").notNull(),
  downloadedAt: timestamp("downloaded_at").notNull().default(sql`now()`),
});

export const insertEtherealDataRoomDownloadSchema = createInsertSchema(etherealDataRoomDownloads).omit({
  id: true,
  downloadedAt: true,
});
export type InsertEtherealDataRoomDownload = z.infer<typeof insertEtherealDataRoomDownloadSchema>;
export type EtherealDataRoomDownload = typeof etherealDataRoomDownloads.$inferSelect;

// ── Client Users (per-deal scoped portal accounts) ───────────────────────────
export const clientUsers = pgTable("client_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name"),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});
export type ClientUser = typeof clientUsers.$inferSelect;
export type InsertClientUser = typeof clientUsers.$inferInsert;

// ── Client User ↔ Deal mapping ────────────────────────────────────────────────
export const clientUserDeals = pgTable("client_user_deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientUserId: varchar("client_user_id").notNull(),
  dealId: varchar("deal_id").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});
export type ClientUserDeal = typeof clientUserDeals.$inferSelect;
export type InsertClientUserDeal = typeof clientUserDeals.$inferInsert;
