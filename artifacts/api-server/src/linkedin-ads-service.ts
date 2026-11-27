/**
 * LinkedIn Ads Analytics Service
 * Handles LinkedIn Ads API integration for campaign performance data
 */

import type { IStorage } from "./storage";

interface LinkedInTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

interface LinkedInTokenRefreshResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

interface LinkedInAdsAnalyticsElement {
  pivotValue?: string;
  impressions?: number;
  clicks?: number;
  costInLocalCurrency?: number;
  externalWebsiteConversions?: number;
}

interface LinkedInAdsAnalyticsResponse {
  elements?: LinkedInAdsAnalyticsElement[];
}

interface LinkedInCampaign {
  name?: string;
}

interface LinkedInCampaignNamesResponse {
  results?: Record<string, LinkedInCampaign>;
}

interface LinkedInAdAccount {
  name?: string;
}

export function getLinkedInAdsAccountId(): string | null {
  return process.env.LINKEDIN_ADS_ACCOUNT_ID || null;
}

async function getLinkedInTokens(storage: IStorage): Promise<LinkedInTokens | null> {
  try {
    const accessToken = await storage.getSetting('linkedin_access_token');
    const refreshToken = await storage.getSetting('linkedin_refresh_token');
    const expiresAt = await storage.getSetting('linkedin_token_expires_at');

    if (!accessToken) {
      return null;
    }

    return {
      accessToken,
      refreshToken: refreshToken || undefined,
      expiresAt: expiresAt ? parseInt(expiresAt) : 0
    };
  } catch (error) {
    console.error('[LinkedIn] Error getting tokens:', error);
    return null;
  }
}

async function refreshLinkedInAccessToken(storage: IStorage, refreshToken: string): Promise<LinkedInTokens | null> {
  try {
    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('LinkedIn client credentials not configured');
    }

    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[LinkedIn] Token refresh failed:', response.status, errorText);
      return null;
    }

    const data = await response.json() as LinkedInTokenRefreshResponse;
    const expiresAt = Date.now() + (data.expires_in * 1000);

    await storage.setSetting('linkedin_access_token', data.access_token);
    if (data.refresh_token) {
      await storage.setSetting('linkedin_refresh_token', data.refresh_token);
    }
    await storage.setSetting('linkedin_token_expires_at', expiresAt.toString());

    console.log('[LinkedIn] Access token refreshed successfully');

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt
    };
  } catch (error) {
    console.error('[LinkedIn] Error refreshing token:', error);
    return null;
  }
}

async function getValidAccessToken(storage: IStorage): Promise<string | null> {
  const tokens = await getLinkedInTokens(storage);
  
  if (!tokens) {
    return null;
  }

  const now = Date.now();
  const fiveMinutes = 5 * 60 * 1000;
  
  if (tokens.expiresAt - now < fiveMinutes && tokens.refreshToken) {
    console.log('[LinkedIn] Token expired or expiring soon, refreshing...');
    const refreshedTokens = await refreshLinkedInAccessToken(storage, tokens.refreshToken);
    return refreshedTokens?.accessToken || null;
  }

  return tokens.accessToken;
}

export async function getLinkedInAdsAnalytics(storage: IStorage): Promise<{
  campaigns: Array<{
    campaignId: string;
    campaignName: string;
    impressions: number;
    clicks: number;
    spend: number;
    conversions: number;
    ctr: number;
    cpc: number;
  }>;
} | { error: string }> {
  try {
    const accessToken = await getValidAccessToken(storage);
    
    if (!accessToken) {
      return { error: 'Not connected to LinkedIn Ads. Please authenticate in Settings.' };
    }

    const accountId = getLinkedInAdsAccountId();
    if (!accountId) {
      return { error: 'LinkedIn Ads Account ID not configured' };
    }

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const dateRange = `(start:(year:${startDate.getFullYear()},month:${startDate.getMonth() + 1},day:${startDate.getDate()}),end:(year:${endDate.getFullYear()},month:${endDate.getMonth() + 1},day:${endDate.getDate()}))`;

    const url = `https://api.linkedin.com/rest/adAnalytics?q=analytics&dateRange=${encodeURIComponent(dateRange)}&timeGranularity=ALL&pivot=CAMPAIGN&accounts=List(urn:li:sponsoredAccount:${accountId})&fields=impressions,clicks,costInLocalCurrency,externalWebsiteConversions`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'LinkedIn-Version': '202502',
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[LinkedIn Ads] API request failed:', response.status, errorText);
      
      if (response.status === 401) {
        return { error: 'LinkedIn authentication expired. Please re-authenticate in Settings.' };
      }
      
      return { error: `LinkedIn API error: ${response.status}` };
    }

    const data = await response.json() as LinkedInAdsAnalyticsResponse;
    console.log('[LinkedIn Ads] Raw API response:', JSON.stringify(data, null, 2));

    const campaignIds = data.elements?.map((el) => el.pivotValue?.replace('urn:li:sponsoredCampaign:', '') ?? '') ?? [];
    const campaignNames = await fetchCampaignNames(accessToken, campaignIds);

    const campaigns = (data.elements || []).map((element) => {
      const campaignUrn = element.pivotValue || '';
      const campaignId = campaignUrn.replace('urn:li:sponsoredCampaign:', '');
      const impressions = element.impressions || 0;
      const clicks = element.clicks || 0;
      const spend = element.costInLocalCurrency || 0;
      const conversions = element.externalWebsiteConversions || 0;
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const cpc = clicks > 0 ? spend / clicks : 0;

      return {
        campaignId,
        campaignName: campaignNames[campaignId] || `Campaign ${campaignId}`,
        impressions,
        clicks,
        spend: Math.round(spend * 100) / 100,
        conversions,
        ctr: Math.round(ctr * 100) / 100,
        cpc: Math.round(cpc * 100) / 100,
      };
    });

    console.log('[LinkedIn Ads] Processed campaigns:', campaigns);

    return { campaigns };
  } catch (error: any) {
    console.error('[LinkedIn Ads] Error fetching analytics:', error);
    return { error: error.message || 'Failed to fetch LinkedIn Ads analytics' };
  }
}

async function fetchCampaignNames(accessToken: string, campaignIds: string[]): Promise<Record<string, string>> {
  if (campaignIds.length === 0) {
    return {};
  }

  try {
    const campaignUrns = campaignIds.map(id => `urn:li:sponsoredCampaign:${id}`);
    const url = `https://api.linkedin.com/rest/adCampaignsV2?ids=List(${encodeURIComponent(campaignUrns.join(','))})&fields=name`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'LinkedIn-Version': '202502',
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });

    if (!response.ok) {
      console.error('[LinkedIn Ads] Failed to fetch campaign names:', response.status);
      return {};
    }

    const data = await response.json() as LinkedInCampaignNamesResponse;
    const names: Record<string, string> = {};

    if (data.results) {
      for (const [urn, campaignData] of Object.entries(data.results)) {
        const id = urn.replace('urn:li:sponsoredCampaign:', '');
        names[id] = campaignData.name || `Campaign ${id}`;
      }
    }

    return names;
  } catch (error) {
    console.error('[LinkedIn Ads] Error fetching campaign names:', error);
    return {};
  }
}

export async function testLinkedInAdsConnection(storage: IStorage): Promise<{ success: boolean; message: string }> {
  try {
    const accessToken = await getValidAccessToken(storage);
    
    if (!accessToken) {
      return {
        success: false,
        message: 'No LinkedIn access token found. Please authenticate first.'
      };
    }

    const accountId = getLinkedInAdsAccountId();
    if (!accountId) {
      return {
        success: false,
        message: 'LinkedIn Ads Account ID not configured in environment variables'
      };
    }

    const url = `https://api.linkedin.com/rest/adAccounts/${encodeURIComponent(`urn:li:sponsoredAccount:${accountId}`)}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'LinkedIn-Version': '202502',
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        return {
          success: false,
          message: 'LinkedIn authentication expired. Please re-authenticate.'
        };
      }
      
      return {
        success: false,
        message: `LinkedIn API error: ${response.status}`
      };
    }

    const data = await response.json() as LinkedInAdAccount;
    
    return {
      success: true,
      message: `Successfully connected to LinkedIn Ads account: ${data.name || accountId}`
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Failed to test LinkedIn Ads connection'
    };
  }
}
