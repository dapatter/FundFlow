import { storage } from "./storage";

interface AnalyticsData {
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
  cpa: number;
}

interface GoogleAnalyticsData extends AnalyticsData {
  sessions: number;
  users: number;
  pageviews: number;
  bounceRate: number;
}

interface GoogleAdsData extends AnalyticsData {
  campaigns: Array<{
    name: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
  }>;
}

interface FacebookAdsData extends AnalyticsData {
  campaigns: Array<{
    name: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
  }>;
}

interface LinkedInAdsData extends AnalyticsData {
  campaigns: Array<{
    name: string;
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
  }>;
}

// GA4 API response shapes
interface GA4MetricValue { value?: string }
interface GA4Row { metricValues?: GA4MetricValue[] }
interface GA4RunReportResponse { rows?: GA4Row[] }

// Google Ads API response shapes
interface GoogleAdsCampaignField { name?: string }
interface GoogleAdsMetricsField {
  impressions?: string;
  clicks?: string;
  conversions?: string;
  cost_micros?: string;
}
interface GoogleAdsRow { campaign?: GoogleAdsCampaignField; metrics?: GoogleAdsMetricsField }
interface GoogleAdsSearchResponse { results?: GoogleAdsRow[] }

// Facebook Ads API response shapes
interface FbAdsCampaignRow {
  campaign_name?: string;
  impressions?: string;
  clicks?: string;
  conversions?: string;
  spend?: string;
}
interface FbAdsInsightsResponse { data?: FbAdsCampaignRow[] }

// LinkedIn Ads API response shapes
interface LinkedInAdsElement {
  pivotValue?: string;
  impressions?: string;
  clicks?: string;
  externalWebsiteConversions?: string;
  costInLocalCurrency?: string;
}
interface LinkedInAdsApiResponse { elements?: LinkedInAdsElement[] }

export class AnalyticsService {
  private CACHE_DURATION_HOURS = 1;

  async getGoogleAnalyticsData(dateRange: string = 'last_7_days'): Promise<GoogleAnalyticsData> {
    const platform = 'google_analytics';
    const dataType = 'overview';

    const cached = await storage.getAnalyticsCache(platform, dataType, dateRange);
    if (cached) {
      console.log('[Analytics] Returning cached Google Analytics data');
      return cached.data as GoogleAnalyticsData;
    }

    console.log('[Analytics] Fetching fresh Google Analytics data');
    const data = await this.fetchGoogleAnalytics(dateRange);

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + this.CACHE_DURATION_HOURS);

    await storage.setAnalyticsCache({
      platform,
      dataType,
      dateRange,
      data: data as any,
      expiresAt,
    });

    return data;
  }

  async getGoogleAdsData(dateRange: string = 'last_7_days'): Promise<GoogleAdsData> {
    const platform = 'google_ads';
    const dataType = 'overview';

    const cached = await storage.getAnalyticsCache(platform, dataType, dateRange);
    if (cached) {
      console.log('[Analytics] Returning cached Google Ads data');
      return cached.data as GoogleAdsData;
    }

    console.log('[Analytics] Fetching fresh Google Ads data');
    const data = await this.fetchGoogleAds(dateRange);

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + this.CACHE_DURATION_HOURS);

    await storage.setAnalyticsCache({
      platform,
      dataType,
      dateRange,
      data: data as any,
      expiresAt,
    });

    return data;
  }

  async getFacebookAdsData(dateRange: string = 'last_7_days'): Promise<FacebookAdsData> {
    const platform = 'facebook_ads';
    const dataType = 'overview';

    const cached = await storage.getAnalyticsCache(platform, dataType, dateRange);
    if (cached) {
      console.log('[Analytics] Returning cached Facebook Ads data');
      return cached.data as FacebookAdsData;
    }

    console.log('[Analytics] Fetching fresh Facebook Ads data');
    const data = await this.fetchFacebookAds(dateRange);

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + this.CACHE_DURATION_HOURS);

    await storage.setAnalyticsCache({
      platform,
      dataType,
      dateRange,
      data: data as any,
      expiresAt,
    });

    return data;
  }

  async getLinkedInAdsData(dateRange: string = 'last_7_days'): Promise<LinkedInAdsData> {
    const platform = 'linkedin_ads';
    const dataType = 'overview';

    const cached = await storage.getAnalyticsCache(platform, dataType, dateRange);
    if (cached) {
      console.log('[Analytics] Returning cached LinkedIn Ads data');
      return cached.data as LinkedInAdsData;
    }

    console.log('[Analytics] Fetching fresh LinkedIn Ads data');
    const data = await this.fetchLinkedInAds(dateRange);

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + this.CACHE_DURATION_HOURS);

    await storage.setAnalyticsCache({
      platform,
      dataType,
      dateRange,
      data: data as any,
      expiresAt,
    });

    return data;
  }

  private async fetchGoogleAnalytics(dateRange: string): Promise<GoogleAnalyticsData> {
    const propertyId = process.env.GA4_PROPERTY_ID;
    if (!propertyId) {
      throw new Error('GA4_PROPERTY_ID not configured');
    }

    const oauthConnection = await storage.getOAuthConnectionByProvider('google');
    if (!oauthConnection) {
      throw new Error('Google OAuth connection not found. Please connect Google Analytics in Settings.');
    }

    const { startDate, endDate } = this.parseDateRange(dateRange);
    const url = `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`;

    const requestBody = {
      dateRanges: [{ startDate, endDate }],
      metrics: [
        { name: 'sessions' },
        { name: 'totalUsers' },
        { name: 'screenPageViews' },
        { name: 'bounceRate' },
      ],
    };

    const { decryptToken } = await import('./crypto');
    const accessToken = decryptToken(oauthConnection.accessTokenEncrypted);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Google Analytics] API Error:', errorText);
      throw new Error(`Google Analytics API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as GA4RunReportResponse;

    const metrics = result.rows?.[0]?.metricValues || [];
    const sessions = parseInt(metrics[0]?.value || '0');
    const users = parseInt(metrics[1]?.value || '0');
    const pageviews = parseInt(metrics[2]?.value || '0');
    const bounceRate = parseFloat(metrics[3]?.value || '0');

    return {
      sessions,
      users,
      pageviews,
      bounceRate,
      impressions: pageviews,
      clicks: sessions,
      conversions: 0,
      spend: 0,
      ctr: sessions > 0 ? (sessions / pageviews) * 100 : 0,
      cpc: 0,
      cpa: 0,
    };
  }

  private async fetchGoogleAds(dateRange: string): Promise<GoogleAdsData> {
    const customerId = process.env.GOOGLE_ADS_CUSTOMER_ID;
    const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;

    if (!customerId || !developerToken) {
      throw new Error('Google Ads credentials not configured');
    }

    const oauthConnection = await storage.getOAuthConnectionByProvider('google');
    if (!oauthConnection) {
      throw new Error('Google OAuth connection not found. Please connect Google Ads in Settings.');
    }

    const { decryptToken } = await import('./crypto');
    const accessToken = decryptToken(oauthConnection.accessTokenEncrypted);

    const { startDate, endDate } = this.parseDateRange(dateRange);

    const query = `
      SELECT 
        campaign.name,
        metrics.impressions,
        metrics.clicks,
        metrics.conversions,
        metrics.cost_micros
      FROM campaign
      WHERE segments.date BETWEEN '${startDate}' AND '${endDate}'
      ORDER BY metrics.impressions DESC
    `;

    const url = `https://googleads.googleapis.com/v14/customers/${customerId}/googleAds:searchStream`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'developer-token': developerToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Google Ads] API Error:', errorText);
      throw new Error(`Google Ads API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as GoogleAdsSearchResponse;

    const campaigns: Array<{ name: string; impressions: number; clicks: number; conversions: number; spend: number }> = [];
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalConversions = 0;
    let totalSpend = 0;

    for (const row of result.results || []) {
      const campaign = row.campaign;
      const metrics = row.metrics;

      const impressions = parseInt(metrics?.impressions || '0');
      const clicks = parseInt(metrics?.clicks || '0');
      const conversions = parseFloat(metrics?.conversions || '0');
      const spend = parseInt(metrics?.cost_micros || '0') / 1000000;

      campaigns.push({
        name: campaign?.name || '',
        impressions,
        clicks,
        conversions,
        spend,
      });

      totalImpressions += impressions;
      totalClicks += clicks;
      totalConversions += conversions;
      totalSpend += spend;
    }

    return {
      campaigns,
      impressions: totalImpressions,
      clicks: totalClicks,
      conversions: totalConversions,
      spend: totalSpend,
      ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
      cpc: totalClicks > 0 ? totalSpend / totalClicks : 0,
      cpa: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }

  private async fetchFacebookAds(dateRange: string): Promise<FacebookAdsData> {
    const adAccountId = process.env.FACEBOOK_AD_ACCOUNT_ID;

    if (!adAccountId) {
      throw new Error('Facebook Ads account ID not configured');
    }

    const oauthConnection = await storage.getOAuthConnectionByProvider('facebook');
    if (!oauthConnection) {
      throw new Error('Facebook OAuth connection not found. Please connect Facebook Ads in Settings.');
    }

    const { decryptToken } = await import('./crypto');
    const accessToken = decryptToken(oauthConnection.accessTokenEncrypted);

    const { startDate, endDate } = this.parseDateRange(dateRange);
    const url = `https://graph.facebook.com/v18.0/${adAccountId}/insights`;

    const params = new URLSearchParams({
      time_range: JSON.stringify({ since: startDate, until: endDate }),
      fields: 'campaign_name,impressions,clicks,conversions,spend',
      level: 'campaign',
    });

    const response = await fetch(`${url}?${params}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Facebook Ads] API Error:', errorText);
      throw new Error(`Facebook Ads API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as FbAdsInsightsResponse;

    const campaigns: Array<{ name: string; impressions: number; clicks: number; conversions: number; spend: number }> = [];
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalConversions = 0;
    let totalSpend = 0;

    for (const campaign of result.data || []) {
      const impressions = parseInt(campaign.impressions || '0');
      const clicks = parseInt(campaign.clicks || '0');
      const conversions = parseFloat(campaign.conversions || '0');
      const spend = parseFloat(campaign.spend || '0');

      campaigns.push({
        name: campaign.campaign_name || '',
        impressions,
        clicks,
        conversions,
        spend,
      });

      totalImpressions += impressions;
      totalClicks += clicks;
      totalConversions += conversions;
      totalSpend += spend;
    }

    return {
      campaigns,
      impressions: totalImpressions,
      clicks: totalClicks,
      conversions: totalConversions,
      spend: totalSpend,
      ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
      cpc: totalClicks > 0 ? totalSpend / totalClicks : 0,
      cpa: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }

  private async fetchLinkedInAds(dateRange: string): Promise<LinkedInAdsData> {
    const adAccountId = process.env.LINKEDIN_ADS_ACCOUNT_ID;

    if (!adAccountId) {
      throw new Error('LinkedIn Ads account ID not configured');
    }

    const oauthConnection = await storage.getOAuthConnectionByProvider('linkedin-social');
    if (!oauthConnection) {
      throw new Error('Not connected to LinkedIn. Please connect LinkedIn for social media posting first.');
    }

    const { decryptToken } = await import('./crypto');
    const accessToken = decryptToken(oauthConnection.accessTokenEncrypted);

    const { startDate, endDate } = this.parseDateRange(dateRange);

    const url = `https://api.linkedin.com/v2/adAnalyticsV2`;

    const params = new URLSearchParams({
      q: 'analytics',
      pivot: 'CAMPAIGN',
      dateRange: `(start:(day:${new Date(startDate).getDate()},month:${new Date(startDate).getMonth() + 1},year:${new Date(startDate).getFullYear()}),end:(day:${new Date(endDate).getDate()},month:${new Date(endDate).getMonth() + 1},year:${new Date(endDate).getFullYear()}))`,
      timeGranularity: 'DAILY',
      accounts: `urn:li:sponsoredAccount:${adAccountId}`,
      fields: 'impressions,clicks,externalWebsiteConversions,costInLocalCurrency',
    });

    const response = await fetch(`${url}?${params}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[LinkedIn Ads] API Error:', errorText);
      throw new Error(`LinkedIn Ads API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as LinkedInAdsApiResponse;

    const campaigns: Array<{ name: string; impressions: number; clicks: number; conversions: number; spend: number }> = [];
    let totalImpressions = 0;
    let totalClicks = 0;
    let totalConversions = 0;
    let totalSpend = 0;

    for (const element of result.elements || []) {
      const impressions = parseInt(element.impressions || '0');
      const clicks = parseInt(element.clicks || '0');
      const conversions = parseFloat(element.externalWebsiteConversions || '0');
      const spend = parseFloat(element.costInLocalCurrency || '0');

      campaigns.push({
        name: element.pivotValue || 'Campaign',
        impressions,
        clicks,
        conversions,
        spend,
      });

      totalImpressions += impressions;
      totalClicks += clicks;
      totalConversions += conversions;
      totalSpend += spend;
    }

    return {
      campaigns,
      impressions: totalImpressions,
      clicks: totalClicks,
      conversions: totalConversions,
      spend: totalSpend,
      ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
      cpc: totalClicks > 0 ? totalSpend / totalClicks : 0,
      cpa: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }

  private parseDateRange(dateRange: string): { startDate: string; endDate: string } {
    const today = new Date();
    let startDate: Date;
    let endDate: Date = new Date(today);

    switch (dateRange) {
      case 'today':
        startDate = new Date(today);
        break;
      case 'yesterday':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 1);
        endDate = new Date(startDate);
        break;
      case 'last_7_days':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'last_30_days':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 30);
        break;
      case 'last_90_days':
        startDate = new Date(today);
        startDate.setDate(startDate.getDate() - 90);
        break;
      case 'this_month':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case 'last_month':
        startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        endDate = new Date(today.getFullYear(), today.getMonth(), 0);
        break;
      default: {
        const [start, end] = dateRange.split('_');
        startDate = new Date(start);
        endDate = new Date(end);
      }
    }

    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };
  }

  async cleanupExpiredCache(): Promise<void> {
    await storage.deleteExpiredAnalyticsCache();
  }
}

export const analyticsService = new AnalyticsService();
