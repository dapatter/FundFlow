interface FacebookAdsAnalytics {
  error?: string;
  campaigns?: Array<{
    id: string;
    name: string;
    impressions: number;
    clicks: number;
    spend: number;
    conversions: number;
  }>;
}

interface GoogleAnalyticsData {
  error?: string;
  conversions?: Array<{
    eventName: string;
    count: number;
    date: string;
  }>;
  totalUsers?: number;
  conversionRate?: number;
}

interface FbGraphApiError {
  error?: { message?: string };
}

interface FbCampaignInsight {
  impressions?: string;
  clicks?: string;
  spend?: string;
  conversions?: number;
}

interface FbCampaign {
  id: string;
  name: string;
  insights?: { data?: FbCampaignInsight[] };
}

interface FbCampaignsApiResponse {
  data?: FbCampaign[];
}

interface GaApiError {
  error?: { message?: string };
}

interface GaDimensionValue {
  value?: string;
}

interface GaMetricValue {
  value?: string;
}

interface GaRow {
  dimensionValues?: GaDimensionValue[];
  metricValues?: GaMetricValue[];
}

interface GaReportApiResponse {
  rows?: GaRow[];
}

export async function getFacebookAdsAnalytics(
  accessToken?: string,
  adAccountId?: string
): Promise<FacebookAdsAnalytics> {
  if (!accessToken) {
    return {
      error: 'Facebook Access Token not configured. Please add FACEBOOK_ACCESS_TOKEN to your environment secrets.'
    };
  }
  
  if (!adAccountId) {
    return {
      error: 'Facebook Ad Account ID is required. Please provide your ad account ID (found in Facebook Ads Manager URL: act_XXXXXXXXX)'
    };
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v24.0/act_${adAccountId}/campaigns?fields=name,status,insights{impressions,reach,clicks,spend,conversions,ctr,cpc}&access_token=${accessToken}`
    );
    
    if (!response.ok) {
      const error = await response.json() as FbGraphApiError;
      throw new Error(error.error?.message || 'Facebook API request failed');
    }
    
    const data = await response.json() as FbCampaignsApiResponse;
    
    return {
      campaigns: data.data?.map((campaign) => ({
        id: campaign.id,
        name: campaign.name,
        impressions: Number(campaign.insights?.data?.[0]?.impressions ?? 0),
        clicks: Number(campaign.insights?.data?.[0]?.clicks ?? 0),
        spend: parseFloat(campaign.insights?.data?.[0]?.spend ?? '0'),
        conversions: campaign.insights?.data?.[0]?.conversions ?? 0
      })) || []
    };
  } catch (error: any) {
    console.error('Facebook Ads API Error:', error);
    return {
      error: `Failed to fetch Facebook Ads data: ${error.message}`
    };
  }
}

export async function getGoogleAnalyticsData(
  propertyId?: string,
  accessToken?: string
): Promise<GoogleAnalyticsData> {
  if (!propertyId) {
    return {
      error: 'Google Analytics Property ID not configured. Please add GA4_PROPERTY_ID to your environment secrets (numeric value from GA4 Admin > Property Settings)'
    };
  }
  
  if (!accessToken) {
    return {
      error: 'Google Analytics integration requires OAuth access token or Service Account credentials for the GA4 Data API.\n\nNote: The Measurement ID (G-XXXXXXXXX) is configured for client-side tracking. For server-side reporting, you need OAuth credentials.'
    };
  }

  try {
    const response = await fetch(
      `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          dimensions: [
            { name: 'eventName' },
            { name: 'date' }
          ],
          metrics: [
            { name: 'conversions' },
            { name: 'totalUsers' }
          ],
          dateRanges: [
            {
              startDate: '30daysAgo',
              endDate: 'today'
            }
          ],
          dimensionFilter: {
            filter: {
              fieldName: 'eventName',
              inListFilter: {
                values: ['investor_registration', 'purchase', 'sign_up']
              }
            }
          }
        })
      }
    );

    if (!response.ok) {
      const error = await response.json() as GaApiError;
      throw new Error(error.error?.message || 'Google Analytics API request failed');
    }

    const data = await response.json() as GaReportApiResponse;
    
    const conversions = data.rows?.map((row) => ({
      eventName: row.dimensionValues?.[0]?.value || '',
      date: row.dimensionValues?.[1]?.value || '',
      count: parseInt(row.metricValues?.[0]?.value || '0')
    })) || [];

    const totalUsersRaw = data.rows?.[0]?.metricValues?.[1]?.value || '0';
    const totalUsers = parseInt(totalUsersRaw);
    const totalConversions = conversions.reduce((sum, conv) => sum + conv.count, 0);
    const conversionRate = totalUsers > 0 ? (totalConversions / totalUsers) * 100 : 0;

    return {
      conversions,
      totalUsers,
      conversionRate
    };
  } catch (error: any) {
    console.error('Google Analytics API Error:', error);
    return {
      error: `Failed to fetch Google Analytics data: ${error.message}`
    };
  }
}
