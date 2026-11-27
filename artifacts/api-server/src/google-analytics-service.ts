import { googleOAuthService } from './oauth-service';

export interface CampaignMetrics {
  id: string;
  name: string;
  impressions: number;
  clicks: number;
  spend: number;
  conversions: number;
  ctr: number; // Click-through rate
  cpc: number; // Cost per click
}

export interface AnalyticsTraffic {
  date: string;
  users: number;
  sessions: number;
  pageviews: number;
  source: string;
  medium: string;
  campaign?: string;
}

export class GoogleAnalyticsService {
  /**
   * Fetch Google Ads campaign performance
   */
  async getGoogleAdsCampaigns(startDate: string, endDate: string): Promise<CampaignMetrics[]> {
    const accessToken = await googleOAuthService.getValidAccessToken();
    
    if (!accessToken) {
      throw new Error('Google OAuth not connected');
    }

    // Google Ads API v17 - Get campaigns
    const customerIdRaw = process.env.GOOGLE_ADS_CUSTOMER_ID;
    if (!customerIdRaw) {
      throw new Error('GOOGLE_ADS_CUSTOMER_ID not configured');
    }

    // Remove dashes from customer ID (Google Ads API requires format: 1234567890, not 123-456-7890)
    const customerId = customerIdRaw.replace(/-/g, '');
    
    // For Manager Accounts (MCC): Use manager account ID in login-customer-id header
    // If you have a Manager Account, set GOOGLE_ADS_MANAGER_CUSTOMER_ID to the manager account ID
    // Otherwise, we'll use the same customer ID for both
    const managerCustomerIdRaw = process.env.GOOGLE_ADS_MANAGER_CUSTOMER_ID;
    const loginCustomerId = managerCustomerIdRaw 
      ? managerCustomerIdRaw.replace(/-/g, '') 
      : customerId;
    
    console.log(`[Google Ads] Ad Account Customer ID: ${customerId} (cleaned from: ${customerIdRaw})`);
    if (managerCustomerIdRaw) {
      console.log(`[Google Ads] Manager Account ID (login-customer-id): ${loginCustomerId} (cleaned from: ${managerCustomerIdRaw})`);
      console.log(`[Google Ads] Using Manager Account mode - querying ad account ${customerId} via manager ${loginCustomerId}`);
    } else {
      console.log(`[Google Ads] Using direct account mode (no manager account)`);
    }

    const query = `
      SELECT 
        campaign.id,
        campaign.name,
        metrics.impressions,
        metrics.clicks,
        metrics.cost_micros,
        metrics.conversions,
        metrics.ctr,
        metrics.average_cpc
      FROM campaign
      WHERE segments.date BETWEEN '${startDate}' AND '${endDate}'
      ORDER BY metrics.impressions DESC
    `;

    const url = `https://googleads.googleapis.com/v17/customers/${customerId}/googleAds:searchStream`;
    console.log(`[Google Ads] Making request to: ${url}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
        'login-customer-id': loginCustomerId, // Manager account ID if using MCC, otherwise ad account ID
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('[Google Ads] API error:', error);
      throw new Error(`Google Ads API failed: ${error}`);
    }

    const data = await response.json() as any;
    
    // Transform to our format
    return data.results?.map((row: any) => ({
      id: row.campaign.id,
      name: row.campaign.name,
      impressions: parseInt(row.metrics.impressions || '0'),
      clicks: parseInt(row.metrics.clicks || '0'),
      spend: parseFloat(row.metrics.costMicros || '0') / 1000000, // Convert micros to dollars
      conversions: parseFloat(row.metrics.conversions || '0'),
      ctr: parseFloat(row.metrics.ctr || '0') * 100, // Convert to percentage
      cpc: parseFloat(row.metrics.averageCpc || '0') / 1000000, // Convert micros to dollars
    })) || [];
  }

  /**
   * Fetch Google Analytics 4 traffic data
   */
  async getGA4Traffic(startDate: string, endDate: string): Promise<AnalyticsTraffic[]> {
    const accessToken = await googleOAuthService.getValidAccessToken();
    
    if (!accessToken) {
      throw new Error('Google OAuth not connected');
    }

    const propertyId = process.env.GA4_PROPERTY_ID;
    if (!propertyId) {
      throw new Error('GA4_PROPERTY_ID not configured');
    }

    // GA4 Data API
    const response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate, endDate }],
          dimensions: [
            { name: 'date' },
            { name: 'sessionSource' },
            { name: 'sessionMedium' },
            { name: 'sessionCampaignName' },
          ],
          metrics: [
            { name: 'activeUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
          ],
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('GA4 API error:', error);
      throw new Error(`GA4 API failed: ${error}`);
    }

    const data = await response.json() as any;
    
    // Transform to our format
    return data.rows?.map((row: any) => ({
      date: row.dimensionValues[0].value,
      source: row.dimensionValues[1].value,
      medium: row.dimensionValues[2].value,
      campaign: row.dimensionValues[3].value,
      users: parseInt(row.metricValues[0].value || '0'),
      sessions: parseInt(row.metricValues[1].value || '0'),
      pageviews: parseInt(row.metricValues[2].value || '0'),
    })) || [];
  }

  /**
   * Get summary metrics
   */
  async getSummaryMetrics(startDate: string, endDate: string) {
    try {
      const [adsCampaigns, traffic] = await Promise.all([
        this.getGoogleAdsCampaigns(startDate, endDate).catch((): CampaignMetrics[] => []),
        this.getGA4Traffic(startDate, endDate).catch((): AnalyticsTraffic[] => []),
      ]);

      const totalAdSpend = adsCampaigns.reduce((sum, c) => sum + c.spend, 0);
      const totalImpressions = adsCampaigns.reduce((sum, c) => sum + c.impressions, 0);
      const totalClicks = adsCampaigns.reduce((sum, c) => sum + c.clicks, 0);
      const totalConversions = adsCampaigns.reduce((sum, c) => sum + c.conversions, 0);
      const totalUsers = traffic.reduce((sum, t) => sum + t.users, 0);
      const totalSessions = traffic.reduce((sum, t) => sum + t.sessions, 0);

      return {
        adSpend: totalAdSpend,
        impressions: totalImpressions,
        clicks: totalClicks,
        conversions: totalConversions,
        users: totalUsers,
        sessions: totalSessions,
        ctr: totalClicks > 0 ? (totalClicks / totalImpressions) * 100 : 0,
        conversionRate: totalSessions > 0 ? (totalConversions / totalSessions) * 100 : 0,
      };
    } catch (error) {
      console.error('Error getting Google summary metrics:', error);
      return null;
    }
  }
}

export const googleAnalyticsService = new GoogleAnalyticsService();
