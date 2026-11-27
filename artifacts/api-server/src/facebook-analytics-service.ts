import { facebookOAuthService } from './oauth-service';

export interface FacebookCampaignMetrics {
  campaignId: string;
  campaignName: string;
  impressions: number;
  clicks: number;
  spend: number;
  reach: number;
  ctr: number;
  cpc: number;
  conversions?: number;
}

export class FacebookAnalyticsService {
  /**
   * Fetch Facebook Ads campaign performance
   */
  async getFacebookAdsCampaigns(startDate: string, endDate: string): Promise<FacebookCampaignMetrics[]> {
    const accessToken = await facebookOAuthService.getValidAccessToken();
    
    if (!accessToken) {
      throw new Error('Facebook OAuth not connected');
    }

    const adAccountId = process.env.FACEBOOK_AD_ACCOUNT_ID;
    if (!adAccountId) {
      throw new Error('FACEBOOK_AD_ACCOUNT_ID not configured');
    }

    // Facebook Marketing API - Get campaigns with insights
    const fields = [
      'id',
      'name',
      'insights.date_preset(maximum).fields(impressions,clicks,spend,reach,ctr,cpc,conversions)',
    ].join(',');

    const response = await fetch(
      `https://graph.facebook.com/v18.0/act_${adAccountId}/campaigns?fields=${fields}&time_range={'since':'${startDate}','until':'${endDate}'}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Facebook Ads API error:', error);
      throw new Error(`Facebook Ads API failed: ${error}`);
    }

    const data = await response.json() as any;
    
    // Transform to our format
    return data.data?.map((campaign: any) => {
      const insights = campaign.insights?.data?.[0] || {};
      
      return {
        campaignId: campaign.id,
        campaignName: campaign.name,
        impressions: parseInt(insights.impressions || '0'),
        clicks: parseInt(insights.clicks || '0'),
        spend: parseFloat(insights.spend || '0'),
        reach: parseInt(insights.reach || '0'),
        ctr: parseFloat(insights.ctr || '0'),
        cpc: parseFloat(insights.cpc || '0'),
        conversions: parseInt(insights.conversions || '0'),
      };
    }) || [];
  }

  /**
   * Fetch Facebook Page insights (organic + paid)
   */
  async getPageInsights(startDate: string, endDate: string) {
    const accessToken = await facebookOAuthService.getValidAccessToken();
    
    if (!accessToken) {
      throw new Error('Facebook OAuth not connected');
    }

    const pageId = process.env.FACEBOOK_PAGE_ID;
    if (!pageId) {
      throw new Error('FACEBOOK_PAGE_ID not configured');
    }

    // Get page insights
    const metrics = [
      'page_impressions',
      'page_impressions_unique',
      'page_engaged_users',
      'page_post_engagements',
    ].join(',');

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${pageId}/insights?metric=${metrics}&since=${startDate}&until=${endDate}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Facebook Page Insights API error:', error);
      throw new Error(`Facebook Page Insights API failed: ${error}`);
    }

    const data = await response.json() as any;
    
    // Transform to summary
    const summary: any = {};
    data.data?.forEach((metric: any) => {
      const values = metric.values || [];
      const total = values.reduce((sum: number, v: any) => sum + (v.value || 0), 0);
      summary[metric.name] = total;
    });

    return {
      impressions: summary.page_impressions || 0,
      uniqueImpressions: summary.page_impressions_unique || 0,
      engagedUsers: summary.page_engaged_users || 0,
      postEngagements: summary.page_post_engagements || 0,
    };
  }

  /**
   * Get summary metrics
   */
  async getSummaryMetrics(startDate: string, endDate: string) {
    try {
      const [campaigns, pageInsights] = await Promise.all([
        this.getFacebookAdsCampaigns(startDate, endDate).catch((): FacebookCampaignMetrics[] => []),
        this.getPageInsights(startDate, endDate).catch(() => ({ 
          impressions: 0, 
          uniqueImpressions: 0, 
          engagedUsers: 0, 
          postEngagements: 0 
        })),
      ]);

      const totalSpend = campaigns.reduce((sum, c) => sum + c.spend, 0);
      const totalImpressions = campaigns.reduce((sum, c) => sum + c.impressions, 0);
      const totalClicks = campaigns.reduce((sum, c) => sum + c.clicks, 0);
      const totalReach = campaigns.reduce((sum, c) => sum + c.reach, 0);
      const totalConversions = campaigns.reduce((sum, c) => sum + (c.conversions || 0), 0);

      return {
        adSpend: totalSpend,
        impressions: totalImpressions,
        clicks: totalClicks,
        reach: totalReach,
        conversions: totalConversions,
        ctr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
        organicImpressions: pageInsights.impressions,
        engagedUsers: pageInsights.engagedUsers,
        postEngagements: pageInsights.postEngagements,
      };
    } catch (error) {
      console.error('Error getting Facebook summary metrics:', error);
      return null;
    }
  }
}

export const facebookAnalyticsService = new FacebookAnalyticsService();
